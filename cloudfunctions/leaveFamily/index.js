const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

function makeCode() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

async function uniqueCode() {
  let code = makeCode()
  for (let i = 0; i < 5; i++) {
    const repeat = await db.collection('families').where({ inviteCode: code }).count()
    if (!repeat.total) break
    code = makeCode()
  }
  return code
}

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
    return { ok: true, alreadyLeft: true }
  }

  const family = res.data
  if (!family) {
    return { ok: true, alreadyLeft: true }
  }

  const members = Array.isArray(family.members) ? family.members : []
  if (members.indexOf(OPENID) < 0) {
    return { ok: true, alreadyLeft: true }
  }

  const nextMembers = members.filter(id => id !== OPENID)

  if (!nextMembers.length) {
    await db.collection('families').doc(familyId).remove()
    return { ok: true, deleted: true }
  }

  const roles = Object.assign({}, family.roles || {})
  delete roles[OPENID]

  const inviteCode = await uniqueCode()

  await db.collection('families').doc(familyId).update({
    data: {
      members: nextMembers,
      roles,
      inviteCode,
      inviteActive: nextMembers.length < 2,
      updatedAt: Date.now()
    }
  })

  return { ok: true, inviteCode }
}
