const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

function makeCode() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const now = Date.now()

  const exists = await db.collection('families')
    .where({ members: OPENID })
    .limit(1)
    .get()

  if (exists.data.length) {
    const family = exists.data[0]
    return {
      ok: true,
      alreadyJoined: true,
      familyId: family._id,
      role: family.roles[OPENID] || 'me',
      inviteCode: family.inviteCode
    }
  }

  let inviteCode = makeCode()
  for (let i = 0; i < 5; i++) {
    const repeat = await db.collection('families').where({ inviteCode }).count()
    if (!repeat.total) break
    inviteCode = makeCode()
  }

  const res = await db.collection('families').add({
    data: {
      name: event.name || '我们的小厨房',
      inviteCode,
      inviteActive: true,
      members: [OPENID],
      roles: {
        [OPENID]: 'me'
      },
      state: {},
      createdBy: OPENID,
      createdAt: now,
      updatedAt: now
    }
  })

  return {
    ok: true,
    alreadyJoined: false,
    familyId: res._id,
    role: 'me',
    inviteCode
  }
}
