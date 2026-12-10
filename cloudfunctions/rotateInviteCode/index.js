const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

function makeCode() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext()
  const familyId = event.familyId

  let res
  try {
    res = await db.collection('families').doc(familyId).get()
  } catch (e) {
    return { ok: false, message: '家庭不存在' }
  }

  if (!res.data || (res.data.members || []).indexOf(OPENID) < 0) {
    return { ok: false, message: '无权操作' }
  }

  if ((res.data.members || []).length >= 2) {
    return { ok: false, message: '家庭成员已满，无需重新生成' }
  }

  const inviteCode = makeCode()

  await db.collection('families').doc(familyId).update({
    data: {
      inviteCode,
      inviteActive: true,
      updatedAt: Date.now()
    }
  })

  return { ok: true, inviteCode }
}
