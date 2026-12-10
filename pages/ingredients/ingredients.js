const store = require('../../utils/cloudStore.js')
const {
  CATEGORY_ORDER,
  CATEGORY_ICONS,
  INGREDIENT_ICONS,
  guessCategory
} = require('../../utils/data.js')

const FIXED_ICONS = Object.keys(INGREDIENT_ICONS)
  .map(name => ({ label: name, path: INGREDIENT_ICONS[name] }))
  .concat(CATEGORY_ORDER.map(name => ({ label: name + '类', path: CATEGORY_ICONS[name] })))

function defaultCategory() {
  return store.getCategories()[0] || ''
}

function categoryIndex(list, category) {
  const index = list.indexOf(category)
  return index < 0 ? 0 : index
}

Page({
  data: {
    keyword: '',
    groups: [],
    total: 0,
    haveCount: 0,
    progressWidth: '0%',
    progressText: '暂无食材',
    addOpen: false,
    editOpen: false,
    addClosing: false,
    categoryManageClosing: false,
    editClosing: false,
    unitPickerClosing: false,
    editForm: { oldName: '', name: '', category: '', amount: '', unit: '份' },
    editCategoryIndex: 0,
    editImage: '',
    ingredientImage: '',
    fixedIcons: FIXED_ICONS,
    categories: store.getCategories(),
    categoryManageOpen: false,
    categoryInput: '',
    units: store.getUnits(),
    unitPickerOpen: false,
    unitTarget: '',
    unitName: '',
    unitOptions: store.getUnits(),
    customUnitInput: '',
    formAutoUnit: true,
    formAutoCategory: true,
    formCategoryIndex: 0,
    form: { name: '', category: defaultCategory(), amount: '', unit: '份' }
  },

  onShow() {
    const self = this
    store.cloud.whenReady().then(() => self.load())
  },

  onUnload() {
    const timers = this._sheetTimers || {}
    Object.keys(timers).forEach(key => clearTimeout(timers[key]))
  },

  closeSheet(key, patch, callback) {
    const closingKey = key + 'Closing'
    if (this.data[closingKey]) return
    const loading = {}
    loading[closingKey] = true
    this.setData(loading)
    this._sheetTimers = this._sheetTimers || {}
    clearTimeout(this._sheetTimers[key])
    this._sheetTimers[key] = setTimeout(() => {
      const done = Object.assign({}, patch)
      done[closingKey] = false
      this.setData(done, callback)
    }, 220)
  },

  load() {
    const state = store.getState()
    const summary = store.getSummary(state)
    const usedMap = {}
    summary.dishes.forEach(dish => {
      (dish.ingredients || []).forEach(ing => {
        const name = ing.name
        if (!usedMap[name]) usedMap[name] = []
        if (usedMap[name].indexOf(dish.name) < 0) usedMap[name].push(dish.name)
      })
    })

    const allMap = {}
    Object.keys(state.inventory).forEach(name => {
      const inv = state.inventory[name]
      const amount = typeof inv.amount === 'number' ? inv.amount : null
      allMap[name] = {
        name,
        category: inv.category || guessCategory(name),
        have: !!inv.have,
        amountText: amount === null ? '' : String(amount),
        unit: inv.unit || '份',
        icon: store.getIngredientIcon(state, name, inv.category),
        usedBy: usedMap[name] || [],
        usedByText: usedMap[name] && usedMap[name].length ? '今日菜单：' + usedMap[name].join('、') : ''
      }
    })
    summary.ingredients.forEach(item => {
      allMap[item.id] = {
        name: item.name,
        category: item.category,
        have: item.have,
        amountText: item.remaining === null ? '' : String(item.remaining),
        unit: item.unit,
        icon: store.getIngredientIcon(state, item.name, item.category),
        usedBy: usedMap[item.name] || [],
        usedByText: usedMap[item.name] && usedMap[item.name].length ? '今日菜单：' + usedMap[item.name].join('、') : ''
      }
    })

    const keyword = this.data.keyword.trim()
    const groups = store.getCategories().map(category => ({
      name: category,
      items: Object.keys(allMap)
        .map(name => allMap[name])
        .filter(item => item.category === category)
        .filter(item => !keyword || item.name.indexOf(keyword) >= 0)
        .sort((a, b) => (a.have === b.have ? 0 : a.have ? -1 : 1))
    })).filter(group => group.items.length)

    const all = Object.keys(allMap).map(name => allMap[name])
    const haveCount = all.filter(item => item.have).length
    const categories = store.getCategories()
    this.setData({
      groups,
      progressWidth: all.length ? `${Math.round(haveCount * 100 / all.length)}%` : '0%',
      progressText: all.length ? `${haveCount} / ${all.length} 已有` : '暂无食材',
      categories,
      formCategoryIndex: categoryIndex(categories, this.data.form.category),
      editCategoryIndex: categoryIndex(categories, this.data.editForm.category),
      units: store.getUnits(),
      unitOptions: store.getUnits(),
      total: all.length,
      haveCount
    })
  },

  onSearch(event) {
    this.setData({ keyword: event.detail.value }, () => this.load())
  },

  stepAmount(event) {
    const name = event.currentTarget.dataset.name
    const unit = event.currentTarget.dataset.unit
    const delta = Number(event.currentTarget.dataset.delta || 0)
    store.adjustIngredientAmount(name, delta, unit)
    this.load()
  },

  deleteIngredient(event) {
    const name = event.currentTarget.dataset.name
    wx.showModal({
      title: '删除食材',
      content: '确定从食材库删除「' + name + '」吗？菜谱里用到它时会重新提示购买。',
      confirmText: '删除',
      confirmColor: '#e2623c',
      success: res => {
        if (res.confirm) {
          store.deleteIngredient(name)
          wx.showToast({ title: '已删除', icon: 'none' })
          this.load()
        }
      }
    })
  },

  onAmountBlur(event) {
    const name = event.currentTarget.dataset.name
    const unit = event.currentTarget.dataset.unit
    const value = String(event.detail.value || '').trim()
    if (value === '') return
    store.setIngredientAmount(name, value, unit)
    wx.showToast({ title: '库存已更新', icon: 'none' })
    this.load()
  },

  chooseItemUnit(event) {
    const name = event.currentTarget.dataset.name
    wx.showActionSheet({
      itemList: this.data.units,
      success: res => {
        store.setIngredientUnit(name, this.data.units[res.tapIndex])
        this.load()
      },
      fail: () => {}
    })
  },

  chooseFormUnit() {
    wx.showActionSheet({
      itemList: this.data.units,
      success: res => {
        const form = Object.assign({}, this.data.form)
        form.unit = this.data.units[res.tapIndex]
        this.setData({ form })
      },
      fail: () => {}
    })
  },

  pickImage(callback) {
    const handle = path => {
      if (path) callback(path)
    }
    if (wx.chooseMedia) {
      wx.chooseMedia({
        count: 1,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        success: res => {
          const file = res.tempFiles && res.tempFiles[0]
          handle(file && file.tempFilePath)
        },
        fail: () => {}
      })
    } else {
      wx.chooseImage({
        count: 1,
        sourceType: ['album', 'camera'],
        success: res => handle(res.tempFilePaths && res.tempFilePaths[0]),
        fail: () => {}
      })
    }
  },

  chooseIngredientImage(event) {
    const name = event.currentTarget.dataset.name
    this.pickImage(path => {
      store.setIngredientImage(name, path)
      wx.showToast({ title: '图标已更新', icon: 'none' })
      this.load()
    })
  },

  chooseFormImage() {
    this.pickImage(path => this.setData({ ingredientImage: path }))
  },

  selectFixedIcon(event) {
    this.setData({ ingredientImage: event.currentTarget.dataset.path })
  },

  openAdd() {
    const categories = store.getCategories()
    const category = categories[0] || ''
    this.setData({
      addOpen: true,
      ingredientImage: '',
      formAutoUnit: true,
      formAutoCategory: true,
      formCategoryIndex: categoryIndex(categories, category),
      form: { name: '', category, amount: '', unit: '份' }
    })
  },

  closeAdd() {
    this.closeSheet('add', { addOpen: false })
  },

  noop() {},

  closeAll() {
    this.setData({ addOpen: false, categoryManageOpen: false, editOpen: false })
  },

  openUnitPicker(event) {
    const target = event.currentTarget.dataset.target
    const name = event.currentTarget.dataset.name || ''
    this.setData({
      unitPickerOpen: true,
      unitTarget: target,
      unitName: name,
      customUnitInput: '',
      unitOptions: store.getUnits()
    })
  },

  closeUnitPicker() {
    this.closeSheet('unitPicker', { unitPickerOpen: false })
  },

  applyUnit(unit) {
    const target = this.data.unitTarget
    const value = String(unit || '').trim()
    if (!value) return
    if (target === 'row') {
      store.setIngredientUnit(this.data.unitName, value)
      this.load()
    } else if (target === 'form') {
      const form = Object.assign({}, this.data.form, { unit: value })
      this.setData({ form, formAutoUnit: false })
    } else if (target === 'edit') {
      const editForm = Object.assign({}, this.data.editForm, { unit: value })
      this.setData({ editForm })
    }
    this.closeSheet('unitPicker', { unitPickerOpen: false, unitOptions: store.getUnits() })
  },

  selectUnitOption(event) {
    this.applyUnit(event.currentTarget.dataset.unit)
  },

  onCustomUnitInput(event) {
    this.setData({ customUnitInput: event.detail.value })
  },

  addCustomUnitFromPicker() {
    const name = String(this.data.customUnitInput || '').trim()
    if (!name) {
      wx.showToast({ title: '请输入单位名称', icon: 'none' })
      return
    }
    store.addCustomUnit(name)
    this.applyUnit(name)
  },

  openIngredientEdit(event) {
    const name = event.currentTarget.dataset.name
    const state = store.getState()
    const item = state.inventory[name]
    if (!item) return
    const categories = store.getCategories()
    const category = item.category || categories[0] || ''
    this.setData({
      editOpen: true,
      editImage: '',
      editCategoryIndex: categoryIndex(categories, category),
      editForm: {
        oldName: name,
        name,
        category,
        amount: typeof item.amount === 'number' ? String(item.amount) : '',
        unit: item.unit || '份'
      }
    })
  },

  closeEdit() {
    this.closeSheet('edit', { editOpen: false })
  },

  onEditFormInput(event) {
    const field = event.currentTarget.dataset.field
    const form = Object.assign({}, this.data.editForm)
    form[field] = event.detail.value
    this.setData({ editForm: form })
  },

  onEditCategoryChange(event) {
    const index = Number(event.detail.value) || 0
    const category = this.data.categories[index] || ''
    const editForm = Object.assign({}, this.data.editForm, { category })
    this.setData({ editForm, editCategoryIndex: index })
  },

  createCategoryFor(target) {
    wx.showModal({
      title: '新建分类',
      editable: true,
      placeholderText: '例如：冷冻食品',
      success: res => {
        if (!res.confirm) return
        const name = String(res.content || '').trim().replace(/\s+/g, '')
        if (!name) {
          wx.showToast({ title: '请输入分类名称', icon: 'none' })
          return
        }
        const added = store.addCustomCategory(name)
        const categories = store.getCategories()
        if (categories.indexOf(name) < 0) {
          wx.showToast({ title: '分类名称无效', icon: 'none' })
          return
        }
        if (target === 'edit') {
          const editForm = Object.assign({}, this.data.editForm, { category: name })
          this.setData({
            categories,
            editForm,
            editCategoryIndex: categoryIndex(categories, name)
          })
        } else {
          const form = Object.assign({}, this.data.form, { category: name })
          if (this.data.formAutoUnit && form.name) {
            form.unit = store.defaultUnitForIngredient(form.name, name)
          }
          this.setData({
            categories,
            form,
            formCategoryIndex: categoryIndex(categories, name),
            formAutoCategory: false
          })
        }
        wx.showToast({ title: added ? '分类已添加' : '已选择该分类', icon: 'none' })
      }
    })
  },

  createFormCategory() {
    this.createCategoryFor('form')
  },

  createEditCategory() {
    this.createCategoryFor('edit')
  },

  chooseEditUnit() {
    wx.showActionSheet({
      itemList: this.data.units,
      success: res => {
        const form = Object.assign({}, this.data.editForm)
        form.unit = this.data.units[res.tapIndex]
        this.setData({ editForm: form })
      },
      fail: () => {}
    })
  },

  selectEditFixedIcon(event) {
    this.setData({ editImage: event.currentTarget.dataset.path })
  },

  chooseEditImage() {
    this.pickImage(path => this.setData({ editImage: path }))
  },

  saveIngredientEdit() {
    const form = this.data.editForm
    const name = String(form.name || '').trim()
    if (!name) {
      wx.showToast({ title: '请输入食材名称', icon: 'none' })
      return
    }
    if (!store.updateIngredient(form.oldName, form, this.data.editImage)) {
      wx.showModal({
        title: '名称重复',
        content: '食材库里已经有「' + name + '」，请换一个名字。',
        showCancel: false
      })
      return
    }
    this.closeSheet('edit', { editOpen: false }, () => this.load())
    wx.showToast({ title: '食材已更新', icon: 'none' })
  },

  openCategoryManage() {
    this.setData({ categoryManageOpen: true, categoryInput: '' })
  },

  closeCategoryManage() {
    this.closeSheet('categoryManage', { categoryManageOpen: false })
  },

  onCategoryInput(event) {
    this.setData({ categoryInput: event.detail.value })
  },

  addCategory() {
    const name = String(this.data.categoryInput || '').trim()
    if (!name) {
      wx.showToast({ title: '请输入分类名称', icon: 'none' })
      return
    }
    if (!store.addCustomCategory(name)) {
      wx.showToast({ title: '分类已存在', icon: 'none' })
      return
    }
    this.setData({ categoryInput: '' })
    wx.showToast({ title: '分类已添加', icon: 'none' })
    this.load()
  },

  editCategory(event) {
    const oldName = event.currentTarget.dataset.name
    wx.showModal({
      title: '编辑分类',
      content: '修改分类名称，食材会自动移到新分类。',
      editable: true,
      placeholderText: oldName,
      confirmText: '保存',
      confirmColor: '#e2623c',
      success: res => {
        if (!res.confirm || !res.content) return
        if (!store.renameCategory(oldName, res.content.trim())) {
          wx.showToast({ title: '名称重复或不存在', icon: 'none' })
          return
        }
        this.load()
      }
    })
  },

  removeCategory(event) {
    const name = event.currentTarget.dataset.name
    wx.showModal({
      title: '删除分类',
      content: '删除「' + name + '」后，食材会移到其他分类。',
      confirmText: '删除',
      confirmColor: '#e2623c',
      success: res => {
        if (res.confirm) {
          store.deleteCategory(name)
          this.load()
        }
      }
    })
  },

  onFormInput(event) {
    const field = event.currentTarget.dataset.field
    const form = Object.assign({}, this.data.form)
    form[field] = event.detail.value
    if (field === 'name') {
      const name = String(form.name || '').trim()
      if (this.data.formAutoCategory) form.category = name ? guessCategory(name) : ''
      if (this.data.formAutoUnit) {
        form.unit = name ? store.defaultUnitForIngredient(name, form.category) : ''
      }
    }
    this.setData({
      form,
      formCategoryIndex: categoryIndex(this.data.categories, form.category)
    })
  },

  onFormCategoryChange(event) {
    const index = Number(event.detail.value) || 0
    const category = this.data.categories[index] || ''
    const form = Object.assign({}, this.data.form, { category })
    if (this.data.formAutoUnit && form.name) {
      form.unit = store.defaultUnitForIngredient(form.name, category)
    }
    this.setData({ form, formCategoryIndex: index, formAutoCategory: false })
  },

  saveIngredient() {
    const name = String(this.data.form.name || '').trim()
    if (!name) {
      wx.showToast({ title: '请填写食材名称', icon: 'none' })
      return
    }
    if (store.hasIngredient(name)) {
      wx.showModal({
        title: '食材已存在',
        content: '「' + name + '」已经在食材库里，可以直接在列表里编辑数量、单位和图标。',
        showCancel: false,
        confirmText: '知道了'
      })
      return
    }
    const added = store.addCustomIngredient(
      name,
      this.data.form.category,
      this.data.form.amount,
      this.data.form.unit,
      this.data.ingredientImage
    )
    this.closeSheet('add', { addOpen: false }, () => this.load())
    wx.showToast({ title: added ? '已添加到食材库' : '库存已更新', icon: 'none' })
  }
})
