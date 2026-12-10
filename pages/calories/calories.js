const store = require('../../utils/cloudStore.js')
const calorie = require('../../utils/calorie.js')

Page({
  data: {
    todayKey: '',
    entryDate: '',
    entryDateLabel: '',
    mealOptions: calorie.MEALS,
    mealIndex: 3,
    entryName: '',
    entryCalories: '',
    todayTotal: 0,
    todayGoal: calorie.DEFAULT_GOAL,
    todayBadgeText: '',
    todayBadgeClass: 'ok',
    todayCompareText: '',
    todayPercent: 0,
    todayHasEntries: false,
    dishTitle: '今日菜谱热量',
    dishEntries: [],
    dishCount: 0,
    dishTotal: 0,
    missingCalories: 0,
    extraEntries: [],
    extraTotal: 0,
    chartBars: [],
    goalLine: 0,
    weekReport: { label: '本周', avg: 0, savedText: '暂无记录', recordedDays: 0, isEmpty: true },
    monthReport: { label: '本月', avg: 0, savedText: '暂无记录', recordedDays: 0, isEmpty: true },
    goalInput: '',
    baselineInput: ''
  },

  onLoad() {
    const today = calorie.dateKey()
    this.setData({
      todayKey: today,
      entryDate: today,
      entryDateLabel: calorie.shortDate(new Date())
    })
  },

  onShow() {
    this.load()
    setTimeout(() => this.maybeCelebrate(), 500)
    store.cloud.whenReady().then(() => {
      this.load()
      this.maybeCelebrate()
    }).catch(() => {})
  },

  load() {
    const state = store.getState()
    const today = calorie.dateKey()
    const selected = this.data.entryDate || today
    const todayStats = calorie.getDayStats(state, today)
    const selectedStats = calorie.getDayStats(state, selected)
    const weekReport = calorie.getReport(state, 'week')
    const monthReport = calorie.getReport(state, 'month')
    const chart = calorie.getWeekChart(state)
    const parts = selected.split('-')
    const selectedLabel = `${Number(parts[1])}月${Number(parts[2])}日`
    const dishTotal = selectedStats.dishEntries.reduce((sum, item) => sum + item.calories, 0)
    const extraTotal = selectedStats.extraEntries.reduce((sum, item) => sum + item.calories, 0)

    this.setData({
      todayKey: today,
      todayTotal: todayStats.total,
      todayGoal: todayStats.goal,
      todayBadgeText: todayStats.badgeText,
      todayBadgeClass: todayStats.badgeClass,
      todayCompareText: todayStats.compareText,
      todayPercent: todayStats.percent,
      todayHasEntries: todayStats.hasEntries,
      dishTitle: selected === today ? '今日菜谱热量' : `${selectedLabel} 菜谱热量`,
      dishEntries: selectedStats.dishEntries,
      dishCount: selectedStats.dishEntries.length,
      dishTotal,
      missingCalories: selectedStats.missingCalories,
      extraEntries: selectedStats.extraEntries,
      extraTotal,
      chartBars: chart.bars,
      goalLine: chart.goalLine,
      weekReport,
      monthReport,
      goalInput: String(state.calorieGoal),
      baselineInput: String(state.calorieBaseline)
    })
  },

  goDishes() {
    wx.switchTab({ url: '/pages/dishes/dishes' })
  },

  onNameInput(event) {
    this.setData({ entryName: event.detail.value })
  },

  onCaloriesInput(event) {
    this.setData({ entryCalories: event.detail.value })
  },

  onMealChange(event) {
    this.setData({ mealIndex: Number(event.detail.value) })
  },

  onDateChange(event) {
    const value = event.detail.value
    const parts = value.split('-')
    this.setData({
      entryDate: value,
      entryDateLabel: `${Number(parts[1])}月${Number(parts[2])}日`
    }, () => this.load())
  },

  onGoalInput(event) {
    this.setData({ goalInput: event.detail.value })
  },

  onBaselineInput(event) {
    this.setData({ baselineInput: event.detail.value })
  },

  saveEntry() {
    const name = String(this.data.entryName || '').trim()
    const calories = parseInt(this.data.entryCalories, 10)
    if (!name) {
      wx.showToast({ title: '请填写名称', icon: 'none' })
      return
    }
    if (!calories || calories < 1) {
      wx.showToast({ title: '请填写热量', icon: 'none' })
      return
    }
    const result = store.addCalorieEntry({
      name,
      calories,
      meal: this.data.mealOptions[this.data.mealIndex],
      date: this.data.entryDate
    })
    if (!result.ok) {
      wx.showToast({ title: result.message || '记录失败', icon: 'none' })
      return
    }
    this.setData({ entryName: '', entryCalories: '' })
    wx.showToast({ title: '已记录', icon: 'none' })
    this.load()
    if (this.data.entryDate === this.data.todayKey) {
      setTimeout(() => this.maybeCelebrate(), 350)
    }
  },

  removeEntry(event) {
    const id = event.currentTarget.dataset.id
    const date = event.currentTarget.dataset.date
    wx.showModal({
      title: '删除这条记录？',
      content: '删除后当天统计会同步更新。',
      confirmText: '删除',
      confirmColor: '#cf5233',
      success: res => {
        if (!res.confirm) return
        if (store.removeCalorieEntry(date, id)) {
          wx.showToast({ title: '已删除', icon: 'none' })
          this.load()
        }
      }
    })
  },

  maybeCelebrate() {
    if (this._celebrating) return
    const state = store.getState()
    const today = calorie.dateKey()
    if (state.calorieCelebrated === today) return
    const stats = calorie.getDayStats(state, today)
    if (!stats.hasEntries || stats.total <= 0 || stats.saved <= 0 || stats.missingCalories > 0) return
    const week = calorie.getReport(state, 'week')
    this._celebrating = true
    store.markCalorieCelebrated(today)
    wx.showModal({
      title: '🎉 今天又轻了一点',
      content: `今天又少摄入了 ${stats.saved} 千卡，距离减肥成功又进一步啦！` +
        (week.recordedDays > 1 ? `\n本周已记录 ${week.recordedDays} 天，日均 ${week.avg} 千卡。` : ''),
      showCancel: false,
      confirmText: '继续加油',
      confirmColor: '#2b7c61',
      complete: () => {
        this._celebrating = false
        this.load()
      }
    })
  },

  showWeekReport() {
    this.showReport('week')
  },

  showMonthReport() {
    this.showReport('month')
  },

  showReport(type) {
    const report = calorie.getReport(store.getState(), type)
    if (report.isEmpty) {
      wx.showToast({ title: `${report.label}还没有热量记录`, icon: 'none' })
      return
    }
    const lines = [
      `${report.label}已记录 ${report.recordedDays} 天，日均 ${report.avg} 千卡。`,
      report.saved >= 0
        ? `比日常基线少摄入 ${report.saved} 千卡。`
        : `比日常基线多摄入 ${report.saveAbs} 千卡。`
    ]
    if (report.bestDayLabel) {
      lines.push(`最轻盈的一天：${report.bestDayLabel}（${report.bestDayValue} 千卡）。`)
    }
    if (report.topDish) {
      lines.push(`最常做：${report.topDish}。`)
    }
    lines.push('距离减肥成功又进一步啦，继续加油！')
    wx.showModal({
      title: `🎉 ${report.label}热量报告`,
      content: lines.join('\n'),
      showCancel: false,
      confirmText: '继续加油',
      confirmColor: '#2b7c61'
    })
  },

  saveSettings() {
    const result = store.setCalorieSettings(this.data.goalInput, this.data.baselineInput)
    if (!result.ok) {
      wx.showToast({ title: result.message || '保存失败', icon: 'none' })
      return
    }
    wx.showToast({ title: '设置已保存', icon: 'none' })
    this.load()
  }
})
