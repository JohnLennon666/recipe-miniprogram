const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const familyId = event.familyId

  if (!familyId) {
    return { ok: false, message: '缺少家庭编号' }
  }

  let res
  try {
    res = await db.collection('families').doc(familyId).get()
  } catch (e) {
    return { ok: false, message: '家庭不存在' }
  }

  if (!res.data || (res.data.members || []).indexOf(OPENID) < 0) {
    return { ok: false, message: '无权访问' }
  }

  return {
    ok: true,
    familyId,
    state: res.data.state || {},
    role: (res.data.roles || {})[OPENID] || 'partner',
    inviteCode: res.data.inviteCode,
    inviteActive: !!res.data.inviteActive,
    memberCount: (res.data.members || []).length,
    updatedAt: res.data.updatedAt || 0
  }
}
