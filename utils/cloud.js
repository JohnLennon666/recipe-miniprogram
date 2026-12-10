const store = require('./store.js')

const META_KEY = 'family_cloud_meta_v1'
let readyPromise = null
let mutationQueue = Promise.resolve()

function getMeta() {
  try {
    return wx.getStorageSync(META_KEY) || {}
  } catch (e) {
    return {}
  }
}

function setMeta(patch) {
  const meta = Object.assign({}, getMeta(), patch || {})
  try {
    wx.setStorageSync(META_KEY, meta)
  } catch (e) {
    console.error('保存云同步信息失败', e)
  }
  return meta
}

function call(name, data) {
  if (!wx.cloud) {
    return Promise.resolve({ ok: false, message: '当前基础库不支持云开发' })
  }
  return wx.cloud.callFunction({ name, data: data || {} })
    .then(res => res.result || {})
    .catch(err => {
      const code = err && (err.errCode !== undefined ? err.errCode : err.errcode)
      const raw = (err && (err.errMsg || err.message)) || '网络错误'
      const missing = code === -505005 || /-505005/.test(raw)
      return {
        ok: false,
        code,
        missingFunction: missing,
        message: missing ? '云函数 ' + name + ' 未部署或环境不匹配，请上传并部署' : raw
      }
    })
}

function applyRole(role) {
  if (!role) return
  const effective = getMeta().localRole || role
  const state = store.getState()
  if (state.role === effective) return
  state.role = effective
  store.saveState(state)
}

function setLocalRole(role) {
  const normalized = role === 'partner' ? 'partner' : 'me'
  setMeta({ localRole: normalized })
  return normalized
}

function refresh() {
  const meta = getMeta()
  if (!meta.familyId) return Promise.resolve({ ok: false, message: '尚未加入家庭' })

  return call('getFamilyData', { familyId: meta.familyId }).then(res => {
    if (!res.ok) return res
    store.replaceState(res.state || {})
    applyRole(res.role)
    setMeta({
      joined: true,
      familyId: res.familyId,
      role: res.role,
      inviteCode: res.inviteCode,
      inviteActive: res.inviteActive,
      memberCount: res.memberCount,
      updatedAt: res.updatedAt || 0
    })
    return res
  })
}

function pushInitialState() {
  const meta = getMeta()
  if (!meta.familyId) return Promise.resolve({ ok: false, message: '尚未加入家庭' })
  return call('mutate', {
    familyId: meta.familyId,
    action: 'init',
    state: store.getState(),
    baseUpdatedAt: 0
  }).then(res => {
    if (res.ok) setMeta({ updatedAt: res.updatedAt })
    return res
  })
}

function init() {
  if (readyPromise) return readyPromise

  readyPromise = call('login').then(res => {
    const meta = getMeta()
    if (res.joined && meta.leftFamilyId && meta.leftFamilyId === res.familyId) {
      setMeta({ joined: false, openid: res.openid, familyId: '', role: '', inviteCode: '', memberCount: 0, updatedAt: 0 })
      return call('leaveFamily', { familyId: res.familyId }).then(() => ({ joined: false, openid: res.openid }))
    }
    if (!res.joined) {
      setMeta({ joined: false, openid: res.openid })
      return res
    }
    setMeta({
      joined: true,
      openid: res.openid,
      familyId: res.familyId,
      role: res.role,
      inviteCode: res.inviteCode,
      inviteActive: res.inviteActive,
      memberCount: res.memberCount
    })
    return refresh()
  }).catch(err => {
    setMeta({ joined: false })
    return { ok: false, message: (err && err.message) || '云同步初始化失败' }
  })

  return readyPromise
}

function whenReady() {
  return init()
}

function createFamily(name, retried) {
  return call('createFamily', { name }).then(res => {
    if (!res.ok) return res
    if (res.alreadyJoined && getMeta().leftFamilyId === res.familyId) {
      if (retried) {
        return { ok: false, message: '云端家庭仍未解除，请确认 leaveFamily 已部署到当前环境' }
      }
      return call('leaveFamily', { familyId: res.familyId }).then(leave => {
        if (!leave.ok) return { ok: false, message: leave.message || '解除原家庭失败' }
        return createFamily(name, true)
      })
    }
    setMeta({
      joined: true,
      familyId: res.familyId,
      role: res.role,
      inviteCode: res.inviteCode,
      inviteActive: true,
      memberCount: 1,
      updatedAt: 0,
      leftFamilyId: '',
      localRole: ''
    })
    applyRole(res.role)
    return pushInitialState().then(() => refresh())
  })
}

function joinFamily(code) {
  return call('joinFamily', { code }).then(res => {
    if (!res.ok) return res
    setMeta({
      joined: true,
      familyId: res.familyId,
      role: res.role,
      inviteCode: res.inviteCode,
      inviteActive: false,
      memberCount: 2,
      updatedAt: 0,
      leftFamilyId: '',
      localRole: ''
    })
    applyRole(res.role)
    return refresh()
  })
}

function rotateInviteCode() {
  const meta = getMeta()
  if (!meta.familyId) return Promise.resolve({ ok: false, message: '尚未加入家庭' })
  return call('rotateInviteCode', { familyId: meta.familyId }).then(res => {
    if (res.ok) setMeta({ inviteCode: res.inviteCode, inviteActive: true })
    return res
  })
}

function pushMutation(action, args) {
  const meta = getMeta()
  if (!meta.joined || !meta.familyId) return Promise.resolve({ ok: true, skipped: true })

  mutationQueue = mutationQueue.then(() => {
    const current = getMeta()
    if (!current.joined || !current.familyId) return { ok: true, skipped: true }

    const localState = store.getState()
    return call('mutate', {
      familyId: current.familyId,
      action,
      args: args || [],
      state: localState,
      baseUpdatedAt: current.updatedAt || 0
    }).then(res => {
      if (!res.ok) {
        if (res.code === 'CONFLICT') {
          return refresh().then(() => {
            if (action !== 'clearAllData' && action !== 'resetAll') return res
            return call('mutate', {
              familyId: current.familyId,
              action,
              args: args || [],
              state: localState,
              baseUpdatedAt: getMeta().updatedAt || 0
            }).then(retry => {
              if (retry.ok) setMeta({ updatedAt: retry.updatedAt })
              return retry
            })
          })
        }
        return res
      }
      setMeta({ updatedAt: res.updatedAt })
      return res
    })
  }).catch(err => ({ ok: false, message: (err && err.message) || '同步失败' }))

  return mutationQueue
}

function isJoined() {
  return !!getMeta().joined
}

function getFamilyInfo() {
  return getMeta()
}

function logoutFamily() {
  const meta = getMeta()
  const familyId = meta.familyId
  const finish = result => {
    setMeta({
      joined: false,
      familyId: '',
      inviteCode: '',
      role: '',
      memberCount: 0,
      updatedAt: 0,
      localRole: '',
      leftFamilyId: familyId || meta.leftFamilyId || ''
    })
    readyPromise = null
    return {
      ok: true,
      serverLeft: !!(result && result.ok),
      localOnly: !!(result && result.localOnly)
    }
  }
  if (!familyId) return Promise.resolve(finish())
  return call('leaveFamily', { familyId }).then(res => {
    if (res.ok) return finish(res)
    if (res.missingFunction) return finish({ localOnly: true })
    return res
  })
}

module.exports = {
  init,
  whenReady,
  refresh,
  createFamily,
  joinFamily,
  rotateInviteCode,
  pushMutation,
  getMeta,
  getFamilyInfo,
  isJoined,
  setLocalRole,
  logoutFamily
}
