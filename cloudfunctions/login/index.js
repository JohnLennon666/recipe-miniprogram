const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async () => {
  const { OPENID } = cloud.getWXContext()

  const res = await db.collection('families')
    .where({ members: OPENID })
    .limit(1)
    .get()

  if (!res.data.length) {
    return { joined: false, openid: OPENID }
  }

  const family = res.data[0]

  return {
    joined: true,
    openid: OPENID,
    familyId: family._id,
    role: family.roles[OPENID] || 'partner',
    inviteCode: family.inviteCode,
    inviteActive: !!family.inviteActive,
    memberCount: family.members.length
  }
}
