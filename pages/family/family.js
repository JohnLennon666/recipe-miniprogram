const cloud = require('../../utils/cloud.js')

Page({
  data: {
    joined: false,
    role: '',
    inviteCode: '',
    memberCount: 0,
    codeInput: '',
    busy: false,
    busyText: ''
  },

  onShow() {
    const self = this
    cloud.whenReady().then(() => self.load())
  },

  load() {
    const meta = cloud.getFamilyInfo()
    const role = meta.localRole || meta.role
    this.setData({
      joined: !!meta.joined,
      role: role === 'partner' ? '爱人' : '我',
      inviteCode: meta.inviteCode || '',
      memberCount: meta.memberCount || 0
    })
  },

  startBusy(text) {
    this.setData({ busy: true, busyText: text || '处理中…' })
  },

  stopBusy() {
    this.setData({ busy: false, busyText: '' })
  },

  noop() {},

  onCodeInput(event) {
    this.setData({ codeInput: event.detail.value })
  },

  createFamily() {
    if (this.data.busy) return
    wx.showModal({
      title: '创建家庭',
      content: '会把当前设备上的菜谱、食材和点菜数据上传到云端，作为家庭共享数据。',
      confirmText: '创建',
      confirmColor: '#e2623c',
      success: res => {
        if (!res.confirm) return
        this.startBusy('正在创建家庭并上传数据…')
        cloud.createFamily('我们的小厨房').then(result => {
          this.stopBusy()
          if (!result.ok) {
            wx.showToast({ title: result.message || '创建失败', icon: 'none' })
            return
          }
          wx.showToast({ title: '家庭已创建', icon: 'none' })
          this.load()
        }).catch(() => {
          this.stopBusy()
          wx.showToast({ title: '创建失败，请稍后重试', icon: 'none' })
        })
      }
    })
  },

  joinFamily() {
    if (this.data.busy) return
    const code = String(this.data.codeInput || '').trim()
    if (!code) {
      wx.showToast({ title: '请输入邀请码', icon: 'none' })
      return
    }
    this.startBusy('正在加入家庭…')
    cloud.joinFamily(code).then(result => {
      this.stopBusy()
      if (!result.ok) {
        wx.showToast({ title: result.message || '加入失败', icon: 'none' })
        return
      }
      wx.showToast({ title: '已加入家庭', icon: 'none' })
      this.setData({ codeInput: '' })
      this.load()
    }).catch(() => {
      this.stopBusy()
      wx.showToast({ title: '加入失败，请稍后重试', icon: 'none' })
    })
  },

  copyCode() {
    if (!this.data.inviteCode) return
    wx.setClipboardData({
      data: this.data.inviteCode,
      success: () => wx.showToast({ title: '邀请码已复制', icon: 'none' })
    })
  },

  rotateCode() {
    if (this.data.busy) return
    wx.showModal({
      title: '重新生成邀请码',
      content: '生成后旧邀请码立即失效；如果第二位成员已加入，则不能重新生成。',
      confirmText: '生成',
      confirmColor: '#e2623c',
      success: res => {
        if (!res.confirm) return
        this.startBusy('正在生成新邀请码…')
        cloud.rotateInviteCode().then(result => {
          this.stopBusy()
          wx.showToast({ title: result.ok ? '已更新' : (result.message || '失败'), icon: 'none' })
          this.load()
        }).catch(() => {
          this.stopBusy()
          wx.showToast({ title: '生成失败，请稍后重试', icon: 'none' })
        })
      }
    })
  },

  refreshCloud() {
    if (this.data.busy) return
    this.startBusy('正在同步云端数据…')
    cloud.refresh().then(result => {
      this.stopBusy()
      wx.showToast({ title: result.ok ? '已同步最新数据' : (result.message || '同步失败'), icon: 'none' })
      this.load()
    }).catch(() => {
      this.stopBusy()
      wx.showToast({ title: '同步失败，请稍后重试', icon: 'none' })
    })
  },

  exitFamily() {
    if (this.data.busy) return
    wx.showModal({
      title: '退出当前家庭',
      content: '会解除本机与家庭的绑定；如果家庭里还有其他成员，云端数据会保留给他们。',
      confirmText: '退出',
      confirmColor: '#e2623c',
      success: res => {
        if (!res.confirm) return
        this.startBusy('正在退出家庭…')
        cloud.logoutFamily().then(result => {
          this.stopBusy()
          if (!result.ok) {
            wx.showToast({ title: result.message || '退出失败', icon: 'none' })
            return
          }
          wx.showToast({
            title: result.localOnly ? '已退出本机，云端未解除' : '已退出家庭',
            icon: 'none',
            duration: result.localOnly ? 3000 : 1500
          })
          this.load()
        }).catch(() => {
          this.stopBusy()
          wx.showToast({ title: '退出失败，请稍后重试', icon: 'none' })
        })
      }
    })
  }
})
