const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const code = String(event.code || '').replace(/\s/g, '')

  if (!code) {
    return { ok: false, message: '请输入邀请码' }
  }

  const res = await db.collection('families')
    .where({
      inviteCode: code,
      inviteActive: true
    })
    .limit(1)
    .get()

  if (!res.data.length) {
    return { ok: false, message: '邀请码无效或已失效' }
  }

  const family = res.data[0]

  if (family.members.indexOf(OPENID) >= 0) {
    return {
      ok: true,
      familyId: family._id,
      role: family.roles[OPENID] || 'partner',
      inviteCode: family.inviteCode
    }
  }

  if (family.members.length >= 2) {
    return { ok: false, message: '家庭成员已满' }
  }

  const roles = Object.assign({}, family.roles || {}, { [OPENID]: 'partner' })

  await db.collection('families').doc(family._id).update({
    data: {
      members: _.push([OPENID]),
      roles,
      inviteActive: false,
      updatedAt: Date.now()
    }
  })

  return {
    ok: true,
    familyId: family._id,
    role: 'partner',
    inviteCode: family.inviteCode
  }
}
