const store = require('../../utils/cloudStore.js')
const { CATEGORY_ORDER } = require('../../utils/data.js')

Page({
  data: {
    dateLabel: '',
    filter: 'pending',
    groups: [],
    pendingCount: 0,
    boughtCount: 0,
    dishNames: '',
    haveList: [],
    showHave: false,
    extraName: '',
    checkAnimName: '',
    checkAnimClass: ''
  },

  onShow() {
    const self = this
    store.cloud.whenReady().then(() => self.load())
  },

  onUnload() {
    clearTimeout(this._checkTimer)
  },

  load() {
    const key = store.todayKey()
    const state = store.getState()
    const result = store.getShoppingItems(state, key)
    const items = result.items.map(item => {
      const from = Array.isArray(item.from) ? item.from : []
      const fromText = item.extra
        ? '临时添加'
        : (from.length ? '用于 ' + from.join('、') : '暂无来源')
      return Object.assign({}, item, {
        from,
        fromText,
        assignedText: store.buyerLabel(item.assigned),
        icon: store.getIngredientIcon(state, item.name, item.category)
      })
    })
    const filtered = items.filter(item => {
      if (this.data.filter === 'bought') return item.bought
      if (this.data.filter === 'pending') return !item.bought
      return true
    })

    const groups = CATEGORY_ORDER.map(category => ({
      name: category,
      items: filtered.filter(item => item.category === category)
    })).filter(group => group.items.length)

    this.setData({
      dateLabel: store.dateLabel(key),
      groups,
      pendingCount: items.filter(item => !item.bought).length,
      boughtCount: items.filter(item => item.bought).length,
      dishNames: result.dishes.length ? result.dishes.map(dish => dish.name).join('、') : '还没点菜',
      haveList: result.haveList.map(item => ({
        name: item.name,
        icon: store.getIngredientIcon(state, item.name, item.category)
      }))
    })
  },

  switchFilter(event) {
    this.setData({ filter: event.currentTarget.dataset.filter }, () => this.load())
  },

  toggleShowHave() {
    this.setData({ showHave: !this.data.showHave })
  },

  toggleBought(event) {
    const name = event.currentTarget.dataset.name
    const bought = Number(event.currentTarget.dataset.bought) === 1
    if (this._checkLock) return

    if (!bought) {
      this._checkLock = true
      this.setData({ checkAnimName: name, checkAnimClass: 'check-in' })
      clearTimeout(this._checkTimer)
      this._checkTimer = setTimeout(() => {
        wx.showModal({
          title: '确认已买？',
          content: '「' + name + '」会移到已买到清单。',
          confirmText: '已买到',
          confirmColor: '#2b7c61',
          cancelText: '还没买',
          success: res => {
            if (!res.confirm) {
              this.setData({ checkAnimName: '' })
              this._checkLock = false
              return
            }
            store.toggleBought(name)
            this.setData({ checkAnimName: '' })
            this._checkLock = false
            this.load()
          },
          fail: () => {
            this.setData({ checkAnimName: '' })
            this._checkLock = false
          }
        })
      }, 300)
      return
    }

    this._checkLock = true
    this.setData({ checkAnimName: name, checkAnimClass: 'check-pulse' })
    clearTimeout(this._checkTimer)
    this._checkTimer = setTimeout(() => {
      this.setData({ checkAnimName: '' })
      wx.showModal({
        title: '移回待买清单？',
        content: '「' + name + '」已经标记为买到，确认要取消吗？',
        confirmText: '移回待买',
        confirmColor: '#e85d3d',
        cancelText: '已买好',
        success: res => {
          if (!res.confirm) {
            this._checkLock = false
            return
          }
          this.setData({ checkAnimName: name, checkAnimClass: 'check-out' })
          this._checkTimer = setTimeout(() => {
            store.toggleBought(name)
            this.setData({ checkAnimName: '' })
            this._checkLock = false
            this.load()
          }, 240)
        },
        fail: () => {
          this._checkLock = false
        }
      })
    }, 170)
  },

  chooseBuyer(event) {
    const name = event.currentTarget.dataset.name
    wx.showActionSheet({
      itemList: ['我来买', '爱人买', '暂不指定'],
      success: res => {
        const buyers = ['me', 'partner', '']
        store.setBuyer(name, buyers[res.tapIndex])
        wx.showToast({ title: '已更新', icon: 'none' })
        this.load()
      },
      fail: () => {}
    })
  },

  onExtraInput(event) {
    this.setData({ extraName: event.detail.value })
  },

  addExtra() {
    const name = String(this.data.extraName || '').trim()
    if (!name) {
      wx.showToast({ title: '请输入物品名称', icon: 'none' })
      return
    }
    if (!store.addExtra(name)) {
      wx.showToast({ title: '已经在清单里了', icon: 'none' })
    }
    this.setData({ extraName: '' })
    this.load()
  },

  removeExtra(event) {
    store.removeExtra(event.currentTarget.dataset.name)
    this.load()
  },

  copyShare() {
    wx.setClipboardData({
      data: store.buildShareText(),
      success: () => wx.showToast({ title: '菜单已复制，可发给爱人', icon: 'none' })
    })
  },

  goDishes() {
    wx.switchTab({ url: '/pages/dishes/dishes' })
  },

  goIngredients() {
    wx.switchTab({ url: '/pages/ingredients/ingredients' })
  },

  onShareAppMessage() {
    const state = store.getState()
    const items = store.getShoppingItems(state).items
    return {
      title: `今晚菜单：${this.data.dishNames}｜还缺 ${items.length} 样食材`,
      path: '/pages/shopping/shopping'
    }
  }
})
