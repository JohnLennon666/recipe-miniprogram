const store = require('../../utils/cloudStore.js')

Page({
  data: {
    role: 'me',
    cuisines: store.getCuisines(),
    tastes: store.getTastes(),
    tasteList: [],
    customTastes: [],
    newTaste: '',
    cuisineImages: store.getCuisineImages(),
    preferred: [],
    favorites: [],
    spoonList: [],
    customUnits: [],
    newUnit: '',
    deletedDishes: [],
    deletedCuisines: [],
    stats: { orders: 0, custom: 0, today: 0 }
  },

  onShow() {
    const self = this
    store.cloud.whenReady().then(() => self.load())
  },

  load() {
    const state = store.getState()
    const orderCount = Object.keys(state.history).reduce((sum, id) => sum + (state.history[id] || 0), 0)
    const spoonKeys = ['default', '盐', '白糖', '食用油', '生抽', '醋']
    const spoonList = spoonKeys.map(key => ({
      key,
      label: key === 'default' ? '通用一勺' : key,
      grams: state.spoonGrams[key] || 5
    }))
    const tasteList = store.getTastes().map(name => ({
      name,
      selected: state.preferredCuisines.indexOf(name) >= 0
    }))
    this.setData({
      role: state.role,
      cuisines: store.getCuisines(),
      tastes: store.getTastes(),
      tasteList,
      customTastes: store.getState().customTastes || [],
      cuisineImages: store.getCuisineImages(),
      preferred: state.preferredCuisines,
      spoonList,
      customUnits: state.customUnits || [],
      deletedDishes: store.getDeletedDishes(),
      deletedCuisines: store.getDeletedCuisines(),
      favorites: state.favorites
        .map(id => store.getDish(id, state))
        .filter(Boolean),
      stats: {
        orders: orderCount,
        custom: (state.customDishes || []).length,
        today: store.getSummary(state).dishes.length
      }
    })
  },

  goFamily() {
    wx.navigateTo({ url: '/pages/family/family' })
  },

  goCalories() {
    wx.navigateTo({ url: '/pages/calories/calories' })
  },

  chooseRole(event) {
    store.setRole(event.currentTarget.dataset.role)
    wx.showToast({ title: '已切换使用者', icon: 'none' })
    this.load()
  },

  togglePreference(event) {
    store.togglePreference(event.currentTarget.dataset.cuisine)
    this.load()
  },

  removeFavorite(event) {
    store.toggleFavorite(event.currentTarget.dataset.id)
    this.load()
  },

  onSpoonInput(event) {
    const key = event.currentTarget.dataset.key
    const value = String(event.detail.value || '').trim()
    if (!value) return
    store.setSpoonGrams(key, value)
    this.load()
  },

  onUnitInput(event) {
    this.setData({ newUnit: event.detail.value })
  },

  addCustomUnit() {
    const unit = String(this.data.newUnit || '').trim()
    if (!unit) {
      wx.showToast({ title: '请输入单位名称', icon: 'none' })
      return
    }
    if (!store.addCustomUnit(unit)) {
      wx.showToast({ title: '这个单位已存在', icon: 'none' })
      return
    }
    this.setData({ newUnit: '' })
    wx.showToast({ title: '单位已添加', icon: 'none' })
    this.load()
  },

  restoreDish(event) {
    store.restoreDishById(event.currentTarget.dataset.id)
    wx.showToast({ title: '菜谱已恢复', icon: 'none' })
    this.load()
  },

  restoreCuisine(event) {
    store.restoreCuisine(event.currentTarget.dataset.name)
    wx.showToast({ title: '菜系已恢复', icon: 'none' })
    this.load()
  },

  onTasteInput(event) {
    this.setData({ newTaste: event.detail.value })
  },

  addTaste() {
    const name = String(this.data.newTaste || '').trim()
    if (!name) {
      wx.showToast({ title: '请输入口味名称', icon: 'none' })
      return
    }
    if (!store.addCustomTaste(name)) {
      wx.showToast({ title: '这个口味已存在', icon: 'none' })
      return
    }
    store.togglePreference(name)
    this.setData({ newTaste: '' })
    wx.showToast({ title: '已添加口味', icon: 'none' })
    this.load()
  },

  deleteTaste(event) {
    const name = event.currentTarget.dataset.name
    wx.showModal({
      title: '删除口味',
      content: '删除「' + name + '」吗？',
      confirmText: '删除',
      confirmColor: '#e2623c',
      success: res => {
        if (!res.confirm) return
        const state = store.getState()
        const customTastes = (state.customTastes || []).filter(item => item !== name)
        store.saveState(Object.assign({}, state, {
          customTastes,
          preferredCuisines: state.preferredCuisines.filter(item => item !== name)
        }))
        this.load()
      }
    })
  },

  clearAllData() {
    wx.showModal({
      title: '删除所有数据',
      content: '会清空所有点菜记录、食材、菜谱、图片和设置，且不可恢复。确定继续吗？',
      confirmText: '全部删除',
      confirmColor: '#e2623c',
      success: res => {
        if (res.confirm) {
          store.clearAllData()
          wx.showToast({ title: '已清空所有数据', icon: 'none' })
          this.load()
        }
      }
    })
  },

  resetData() {
    wx.showModal({
      title: '恢复默认数据',
      content: '会清空点菜记录、食材状态和自建菜谱，确定继续吗？',
      confirmText: '恢复',
      confirmColor: '#e2623c',
      success: res => {
        if (res.confirm) {
          store.resetAll()
          wx.showToast({ title: '已恢复默认', icon: 'none' })
          this.load()
        }
      }
    })
  },

  onShareAppMessage() {
    return {
      title: '一起用家庭点菜小助手',
      path: '/pages/index/index'
    }
  }
})
