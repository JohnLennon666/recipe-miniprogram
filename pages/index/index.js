const store = require('../../utils/cloudStore.js')
const calorie = require('../../utils/calorie.js')

Page({
  data: {
    dateLabel: '',
    todayDishes: [],
    summary: { total: 0, have: 0, missing: 0 },
    activeTab: 'daily',
    cards: [],
    cuisineImages: store.getCuisineImages(),
    dishImages: store.getDishImages(),
    detail: null,
    detailClosing: false,
    calorieTotal: 0,
    calorieGoal: 1700,
    caloriePercent: 0,
    calorieHint: ''
  },

  onShow() {
    const self = this
    store.cloud.whenReady().then(() => self.load())
  },

  onUnload() {
    clearTimeout(this._detailTimer)
  },

  load() {
    const key = store.todayKey()
    const state = store.getState()
    const summary = store.getSummary(state, key)
    const calorieStats = calorie.getDayStats(state, key)
    const ids = summary.ids
    const todayDishes = summary.dishes.map(dish => {
      const status = dish.status || {}
      return Object.assign(store.decorateDish(dish, true), {
        done: !!status.done,
        orderLabel: status.orderedBy === 'partner' ? '爱人点的' : '我点的',
        cookLabel: status.cook === 'partner' ? '爱人做' : (status.cook === 'me' ? '我做' : ''),
        doneTimeText: status.doneTimeText || ''
      })
    })

    let cards = []
    if (this.data.activeTab === 'daily') {
      cards = store.getDailyRecommendations(state, key).map(dish =>
        store.decorateDish(dish, ids.indexOf(dish.id) >= 0, '每日精选 · 每天轮换')
      )
    } else if (this.data.activeTab === 'personal') {
      cards = store.getPersonalized(state, key).map(dish =>
        store.decorateDish(dish, ids.indexOf(dish.id) >= 0, dish.reason)
      )
    } else {
      const seen = {}
      const favorites = state.favorites
        .map(id => store.getDish(id, state))
        .filter(Boolean)
        .map(dish => store.decorateDish(dish, ids.indexOf(dish.id) >= 0, '我的收藏'))
      const customs = (state.customDishes || []).map(dish =>
        store.decorateDish(dish, ids.indexOf(dish.id) >= 0, '我的菜谱')
      )
      cards = favorites.concat(customs).filter(dish => {
        if (seen[dish.id]) return false
        seen[dish.id] = true
        return true
      })
    }

    this.setData({
      dateLabel: store.dateLabel(key),
      todayDishes,
      summary: {
        total: summary.ingredients.length,
        have: summary.haveList.length,
        missing: summary.missingList.length
      },
      cuisineImages: store.getCuisineImages(),
      dishImages: store.getDishImages(),
      calorieTotal: calorieStats.total,
      calorieGoal: calorieStats.goal,
      caloriePercent: calorieStats.percent,
      calorieHint: calorieStats.hasEntries ? calorieStats.compareText : '今天还没点菜，去菜谱页选几道',
      cards,
      detail: this.data.detail ? this.refreshDetail(this.data.detail.id, state, ids) : null
    })
  },

  refreshDetail(id, state, ids) {
    const dish = store.getDish(id, state)
    if (!dish) return null
    return Object.assign({}, dish, {
      selected: ids.indexOf(id) >= 0,
      favorite: state.favorites.indexOf(id) >= 0,
      image: (state.dishImages || {})[id] || '',
      ingredients: (dish.ingredients || []).map(ing => {
        const stock = store.getStockInfo(state, ing.name, ing.qty)
        return Object.assign({}, ing, {
          have: !stock.need,
          icon: store.getIngredientIcon(state, ing.name),
          remainingText: stock.remainingText,
          needText: stock.need ? '需补货' : '库存充足'
        })
      })
    })
  },

  switchTab(event) {
    this.setData({ activeTab: event.currentTarget.dataset.tab }, () => this.load())
  },

  onCardAdd(event) {
    const id = event.detail.id
    const wasSelected = event.detail.selected
    store.toggleDish(id)
    wx.showToast({ title: wasSelected ? '已从今日菜单移除' : '已加入今日菜单', icon: 'none' })
    this.load()
  },

  onCardDetail(event) {
    const state = store.getState()
    const ids = store.getSummary(state).ids
    this.setData({ detail: this.refreshDetail(event.detail.id, state, ids) })
  },

  closeDetail() {
    if (this.data.detailClosing) return
    this.setData({ detailClosing: true })
    clearTimeout(this._detailTimer)
    this._detailTimer = setTimeout(() => {
      this.setData({ detailClosing: false, detail: null })
    }, 220)
  },

  previewDishImage() {
    if (!this.data.detail || !this.data.detail.image) return
    wx.previewImage({ current: this.data.detail.image, urls: [this.data.detail.image] })
  },

  noop() {},

  addFromDetail() {
    if (!this.data.detail) return
    const added = store.toggleDish(this.data.detail.id)
    wx.showToast({ title: added ? '已加入今日菜单' : '已从今日菜单移除', icon: 'none' })
    this.load()
  },

  toggleFavorite() {
    if (!this.data.detail) return
    store.toggleFavorite(this.data.detail.id)
    this.load()
  },

  removeDish(event) {
    const id = event.currentTarget.dataset.id
    store.toggleDish(id)
    wx.showToast({ title: '已移除', icon: 'none' })
    this.load()
  },

  markDone(event) {
    const id = event.currentTarget.dataset.id
    wx.showActionSheet({
      itemList: ['我做', '爱人做'],
      success: res => {
        const cook = res.tapIndex === 0 ? 'me' : 'partner'
        if (store.markDishDone(id, cook)) {
          wx.showToast({ title: '已记录完成并扣减食材', icon: 'none' })
        }
        this.load()
      },
      fail: () => {}
    })
  },

  undoDone(event) {
    const id = event.currentTarget.dataset.id
    store.undoDishDone(id)
    wx.showToast({ title: '已撤销，食材已退回', icon: 'none' })
    this.load()
  },

  clearToday() {
    wx.showModal({
      title: '清空今日菜单',
      content: '确定要清空今天点的所有菜吗？',
      confirmText: '清空',
      confirmColor: '#e2623c',
      success: res => {
        if (res.confirm) {
          store.clearDay()
          wx.showToast({ title: '已清空', icon: 'none' })
          this.load()
        }
      }
    })
  },

  goDishes() {
    wx.switchTab({ url: '/pages/dishes/dishes' })
  },

  goShopping() {
    wx.switchTab({ url: '/pages/shopping/shopping' })
  },

  goCalories() {
    wx.navigateTo({ url: '/pages/calories/calories' })
  },

  onShareAppMessage() {
    return {
      title: '今晚吃什么？看看我们家的菜单',
      path: '/pages/index/index'
    }
  }
})
