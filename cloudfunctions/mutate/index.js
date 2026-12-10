const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const { familyId, state, baseUpdatedAt, action } = event

  if (!familyId || !state) {
    return { ok: false, message: '参数错误' }
  }

  let res
  try {
    res = await db.collection('families').doc(familyId).get()
  } catch (e) {
    return { ok: false, message: '家庭不存在' }
  }

  if (!res.data || (res.data.members || []).indexOf(OPENID) < 0) {
    return { ok: false, code: 'DENIED', message: '无权修改' }
  }

  if (baseUpdatedAt && res.data.updatedAt !== baseUpdatedAt) {
    return {
      ok: false,
      code: 'CONFLICT',
      message: '数据已更新，请刷新后重试',
      state: res.data.state || {},
      updatedAt: res.data.updatedAt
    }
  }

  const updatedAt = Date.now()

  await db.collection('families').doc(familyId).update({
    data: {
      state,
      updatedAt,
      lastAction: action || '',
      lastUser: OPENID
    }
  })

  return { ok: true, updatedAt }
}
