const store = require('../../utils/cloudStore.js')

function parseQtyInput(qty) {
  const text = String(qty || '适量').trim()
  if (text === '适量' || text === '少许') {
    return { value: '', unit: text, preset: true, qty: text }
  }
  const match = text.match(/^(\d+(?:\.\d+)?)\s*(.*)$/)
  if (match) {
    return { value: match[1], unit: match[2] || '份', preset: false, qty: text }
  }
  return { value: '', unit: '适量', preset: true, qty: '适量' }
}

function buildQty(item) {
  if (item.preset) return item.unit
  return `${item.value || '适量'} ${item.unit || '份'}`.trim()
}

function normalizeList(list) {
  return (list || []).map(item => Object.assign({}, item, { qty: buildQty(item) }))
}

function defaultCuisine() {
  const list = store.getCuisines()
  return list.length ? list[0] : ''
}

Page({
  data: {
    keyword: '',
    activeCuisine: '全部',
    cuisines: ['全部'].concat(store.getCuisines()),
    formCuisines: store.getCuisines(),
    cuisineImages: store.getCuisineImages(),
    dishImages: store.getDishImages(),
    dishes: [],
    dishImage: '',
    editImage: '',
    detail: null,
    createOpen: false,
    cuisineAddOpen: false,
    cuisineEditOpen: false,
    cuisineEditForm: { oldName: '', name: '', image: '' },
    cuisineEditImage: '',
    newCuisine: '',
    cuisineImage: '',
    editOpen: false,
    ingredientPickerOpen: false,
    detailClosing: false,
    createClosing: false,
    cuisineAddClosing: false,
    cuisineEditClosing: false,
    editClosing: false,
    ingredientPickerClosing: false,
    ingredientKeyword: '',
    ingredientUnits: store.getUnits().concat(['适量', '少许']),
    pickerSelected: {},
    allIngredients: [],
    pickerIngredients: [],
    newIngredientName: '',
    resetAt: 0,
    editForm: { id: '', name: '', cuisine: '', time: '', calories: '', desc: '', tags: '', ingredientList: [] },
    form: { name: '', cuisine: '', time: '', calories: '', desc: '', tags: '', ingredientList: [] }
  },

  onShow() {
    const self = this
    const patch = {}
    let resetAt = 0
    try {
      resetAt = Number(wx.getStorageSync(store.RESET_KEY) || 0)
    } catch (e) {}
    if (resetAt && resetAt !== this.data.resetAt) {
      patch.activeCuisine = '全部'
      patch.keyword = ''
      patch.resetAt = resetAt
    }
    this.setData(patch, () => {
      store.cloud.whenReady().then(() => self.load())
    })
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
    const ids = store.getSummary(state).ids
    const keyword = this.data.keyword.trim()
    const allCuisines = store.getCuisines()
    const cuisine = this.data.activeCuisine !== '全部' && allCuisines.indexOf(this.data.activeCuisine) < 0
      ? '全部'
      : this.data.activeCuisine
    const dishes = store.allDishes(state).filter(dish => {
      const matchCuisine = cuisine === '全部' || dish.cuisine === cuisine
      const matchKeyword = !keyword ||
        dish.name.indexOf(keyword) >= 0 ||
        dish.cuisine.indexOf(keyword) >= 0 ||
        (dish.ingredients || []).some(item => item.name.indexOf(keyword) >= 0)
      return matchCuisine && matchKeyword
    }).map(dish => store.decorateDish(dish, ids.indexOf(dish.id) >= 0))

    let detail = null
    if (this.data.detail) {
      detail = this.refreshDetail(this.data.detail.id, state, ids)
    }

    this.setData({
      cuisines: ['全部'].concat(store.getCuisines()),
      formCuisines: store.getCuisines(),
      activeCuisine: cuisine,
      cuisineImages: store.getCuisineImages(),
      dishImages: store.getDishImages(),
      allIngredients: store.getAllIngredients(state),
      ingredientUnits: store.getUnits().concat(['适量', '少许']),
      dishes,
      detail
    }, () => this.applyIngredientFilter())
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

  onSearch(event) {
    this.setData({ keyword: event.detail.value }, () => this.load())
  },

  chooseCuisine(event) {
    this.setData({ activeCuisine: event.currentTarget.dataset.cuisine }, () => this.load())
  },

  onCardDetail(event) {
    const state = store.getState()
    const ids = store.getSummary(state).ids
    this.setData({ detail: this.refreshDetail(event.detail.id, state, ids) })
  },

  onCardAdd(event) {
    const id = event.detail.id
    const wasSelected = event.detail.selected
    store.toggleDish(id)
    wx.showToast({ title: wasSelected ? '已从今日菜单移除' : '已加入今日菜单', icon: 'none' })
    this.load()
  },

  closeDetail() {
    this.closeSheet('detail', { detail: null })
  },

  previewDishImage() {
    if (!this.data.detail || !this.data.detail.image) return
    wx.previewImage({ current: this.data.detail.image, urls: [this.data.detail.image] })
  },

  noop() {},

  closeAll() {
    this.setData({
      detail: null,
      createOpen: false,
      cuisineAddOpen: false,
      cuisineEditOpen: false,
      editOpen: false,
      ingredientPickerOpen: false
    })
  },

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

  deleteDish() {
    if (!this.data.detail) return
    const id = this.data.detail.id
    const name = this.data.detail.name
    wx.showModal({
      title: '删除这道菜',
      content: '确定删除菜谱「' + name + '」吗？可以在「我的」页恢复。',
      confirmText: '删除',
      confirmColor: '#e2623c',
      success: res => {
        if (res.confirm) {
          store.deleteDish(id)
          this.closeSheet('detail', { detail: null }, () => this.load())
          wx.showToast({ title: '已删除', icon: 'none' })
        }
      }
    })
  },

  openCreate() {
    this.setData({
      createOpen: true,
      dishImage: '',
      form: { name: '', cuisine: defaultCuisine(), time: '', calories: '', desc: '', tags: '', ingredientList: [] }
    })
  },

  closeCreate() {
    this.closeSheet('create', { createOpen: false })
  },

  onFormInput(event) {
    const field = event.currentTarget.dataset.field
    const form = Object.assign({}, this.data.form)
    form[field] = event.detail.value
    this.setData({ form })
  },

  onEditInput(event) {
    const field = event.currentTarget.dataset.field
    const editForm = Object.assign({}, this.data.editForm)
    editForm[field] = event.detail.value
    this.setData({ editForm })
  },

  getIngredientTarget() {
    return this.data.editOpen ? 'editForm' : 'form'
  },

  applyIngredientFilter() {
    const keyword = String(this.data.ingredientKeyword || '').trim()
    const list = (this.data.allIngredients || []).filter(item =>
      !keyword || item.name.indexOf(keyword) >= 0
    )
    this.setData({ pickerIngredients: list })
  },

  openIngredientPicker() {
    const target = this.getIngredientTarget()
    const selected = {}
    ;(this.data[target].ingredientList || []).forEach(item => {
      selected[item.name] = true
    })
    this.setData({
      ingredientPickerOpen: true,
      ingredientKeyword: '',
      newIngredientName: '',
      pickerSelected: selected
    }, () => this.applyIngredientFilter())
  },

  closeIngredientPicker() {
    this.closeSheet('ingredientPicker', { ingredientPickerOpen: false })
  },

  onIngredientSearch(event) {
    this.setData({ ingredientKeyword: event.detail.value }, () => this.applyIngredientFilter())
  },

  onNewIngredientInput(event) {
    this.setData({ newIngredientName: event.detail.value })
  },

  togglePickerIngredient(event) {
    const name = event.currentTarget.dataset.name
    const target = this.getIngredientTarget()
    const form = Object.assign({}, this.data[target])
    const list = (form.ingredientList || []).slice()
    const index = list.findIndex(item => item.name === name)
    if (index >= 0) list.splice(index, 1)
    else list.push(Object.assign({ name }, parseQtyInput('适量')))
    form.ingredientList = list
    const pickerSelected = Object.assign({}, this.data.pickerSelected)
    pickerSelected[name] = index < 0
    const patch = { pickerSelected }
    patch[target] = form
    this.setData(patch)
  },

  setIngredientValue(event) {
    const index = Number(event.currentTarget.dataset.index)
    const target = this.getIngredientTarget()
    const form = Object.assign({}, this.data[target])
    const list = (form.ingredientList || []).slice()
    if (!list[index]) return
    list[index] = Object.assign({}, list[index], {
      value: event.detail.value,
      preset: false,
      qty: ''
    })
    list[index].qty = buildQty(list[index])
    form.ingredientList = list
    const patch = {}
    patch[target] = form
    this.setData(patch)
  },

  onIngredientUnitChange(event) {
    const index = Number(event.currentTarget.dataset.index)
    const unit = this.data.ingredientUnits[Number(event.detail.value)]
    const target = this.getIngredientTarget()
    const form = Object.assign({}, this.data[target])
    const list = (form.ingredientList || []).slice()
    if (!list[index] || !unit) return
    const preset = unit === '适量' || unit === '少许'
    list[index] = Object.assign({}, list[index], {
      unit,
      preset,
      value: preset ? '' : (list[index].value || '1')
    })
    list[index].qty = buildQty(list[index])
    form.ingredientList = list
    const patch = {}
    patch[target] = form
    this.setData(patch)
  },

  setPresetQty(event) {
    const index = Number(event.currentTarget.dataset.index)
    const preset = event.currentTarget.dataset.preset
    const target = this.getIngredientTarget()
    const form = Object.assign({}, this.data[target])
    const list = (form.ingredientList || []).slice()
    if (!list[index]) return
    list[index] = Object.assign({}, list[index], { unit: preset, preset: true, value: '', qty: preset })
    form.ingredientList = list
    const patch = {}
    patch[target] = form
    this.setData(patch)
  },

  removeIngredient(event) {
    const index = Number(event.currentTarget.dataset.index)
    const target = this.getIngredientTarget()
    const form = Object.assign({}, this.data[target])
    const list = (form.ingredientList || []).slice()
    list.splice(index, 1)
    form.ingredientList = list
    const patch = {}
    patch[target] = form
    this.setData(patch)
  },

  addPickerIngredient() {
    const name = String(this.data.newIngredientName || '').trim()
    if (!name) {
      wx.showToast({ title: '请输入食材名称', icon: 'none' })
      return
    }
    if (store.hasIngredient(name)) {
      wx.showModal({
        title: '食材已存在',
        content: '「' + name + '」已经在食材库里，可到「食材」页编辑。',
        showCancel: false,
        confirmText: '知道了'
      })
      return
    }
    store.addCustomIngredient(name, '', '', '')
    const target = this.getIngredientTarget()
    const form = Object.assign({}, this.data[target])
    const list = (form.ingredientList || []).slice()
    if (!list.some(item => item.name === name)) list.push(Object.assign({ name }, parseQtyInput('适量')))
    form.ingredientList = list
    const pickerSelected = Object.assign({}, this.data.pickerSelected)
    pickerSelected[name] = true
    const patch = {
      allIngredients: store.getAllIngredients(),
      newIngredientName: '',
      pickerSelected
    }
    patch[target] = form
    this.setData(patch, () => this.applyIngredientFilter())
  },

  openCuisineEdit(event) {
    const name = event.currentTarget.dataset.cuisine
    if (!name || name === '全部') return
    const images = store.getCuisineImages()
    this.setData({
      cuisineEditOpen: true,
      cuisineEditForm: { oldName: name, name, image: images[name] || '' },
      cuisineEditImage: ''
    })
  },

  closeCuisineEdit() {
    this.closeSheet('cuisineEdit', { cuisineEditOpen: false })
  },

  onCuisineEditInput(event) {
    const form = Object.assign({}, this.data.cuisineEditForm)
    form.name = event.detail.value
    this.setData({ cuisineEditForm: form })
  },

  chooseCuisineEditImage() {
    this.pickImage(path => this.setData({ cuisineEditImage: path }))
  },

  saveCuisineEdit() {
    const form = this.data.cuisineEditForm
    const name = String(form.name || '').trim()
    if (!name) {
      wx.showToast({ title: '请输入菜系名称', icon: 'none' })
      return
    }
    if (!store.renameCuisine(form.oldName, name, this.data.cuisineEditImage)) {
      wx.showToast({ title: '名称重复或菜系不存在', icon: 'none' })
      return
    }
    this.closeSheet('cuisineEdit', {
      cuisineEditOpen: false,
      activeCuisine: this.data.activeCuisine === form.oldName ? name : this.data.activeCuisine
    }, () => this.load())
    wx.showToast({ title: '菜系已更新', icon: 'none' })
  },

  deleteCuisineFromEdit() {
    const name = this.data.cuisineEditForm.oldName
    wx.showModal({
      title: '删除菜系',
      content: '删除「' + name + '」后，属于它的菜会移到其他菜系，可以在「我的」页恢复。',
      confirmText: '删除',
      confirmColor: '#e2623c',
      success: res => {
        if (res.confirm) {
          store.deleteCuisine(name)
          this.closeSheet('cuisineEdit', { cuisineEditOpen: false, activeCuisine: '全部' }, () => this.load())
          wx.showToast({ title: '菜系已删除', icon: 'none' })
        }
      }
    })
  },

  chooseEditCuisine() {
    const cuisines = store.getCuisines()
    if (!cuisines.length) {
      wx.showToast({ title: '请先添加菜系', icon: 'none' })
      this.openCuisineAdd()
      return
    }
    wx.showActionSheet({
      itemList: cuisines,
      success: res => {
        const editForm = Object.assign({}, this.data.editForm)
        editForm.cuisine = cuisines[res.tapIndex]
        this.setData({ editForm })
      },
      fail: () => {}
    })
  },

  openEdit() {
    if (!this.data.detail) return
    const dish = this.data.detail
    this.setData({
      editOpen: true,
      editImage: '',
      editForm: {
        id: dish.id,
        name: dish.name,
        cuisine: dish.cuisine,
        time: String(dish.time || '').replace(/\s*分钟$/, ''),
        calories: dish.calories > 0 ? String(dish.calories) : '',
        desc: dish.desc || '',
        tags: (dish.tags || []).join(' '),
        ingredientList: (dish.ingredients || []).map(ing => Object.assign({ name: ing.name }, parseQtyInput(ing.qty)))
      }
    })
  },

  closeEdit() {
    this.closeSheet('edit', { editOpen: false })
  },

  saveEdit() {
    const form = Object.assign({}, this.data.editForm, { ingredientList: normalizeList(this.data.editForm.ingredientList) })
    if (form.calories !== '' && (!/^\d+$/.test(String(form.calories)) || Number(form.calories) < 1 || Number(form.calories) > 5000)) {
      wx.showToast({ title: '热量请填 1-5000 千卡', icon: 'none' })
      return
    }
    const updated = store.updateDish(form.id, form, this.data.editImage)
    if (!updated) {
      wx.showToast({ title: '菜谱不存在', icon: 'none' })
      return
    }
    this.closeSheet('edit', { editOpen: false }, () => this.load())
    wx.showToast({ title: '菜谱已更新', icon: 'none' })
  },

  pickImage(callback) {
    const handle = files => {
      const path = files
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

  chooseCuisineImage() {
    this.pickImage(path => this.setData({ cuisineImage: path }))
  },

  chooseDishImage() {
    this.pickImage(path => this.setData({ dishImage: path }))
  },

  chooseEditImage() {
    this.pickImage(path => this.setData({ editImage: path }))
  },

  editCuisineImage(event) {
    const cuisine = event.currentTarget.dataset.cuisine
    if (cuisine === '全部') return
    this.pickImage(path => {
      store.setCuisineImage(cuisine, path)
      wx.showToast({ title: '菜系图片已更新', icon: 'none' })
      this.load()
    })
  },

  onFormCuisineChange(event) {
    const cuisine = this.data.formCuisines[Number(event.detail.value)]
    if (!cuisine) return
    const form = Object.assign({}, this.data.form, { cuisine })
    this.setData({ form })
  },

  onEditCuisineChange(event) {
    const cuisine = this.data.formCuisines[Number(event.detail.value)]
    if (!cuisine) return
    const editForm = Object.assign({}, this.data.editForm, { cuisine })
    this.setData({ editForm })
  },

  chooseFormCuisine() {
    const cuisines = store.getCuisines()
    if (!cuisines.length) {
      wx.showToast({ title: '请先添加菜系', icon: 'none' })
      this.openCuisineAdd()
      return
    }
    wx.showActionSheet({
      itemList: cuisines,
      success: res => {
        const form = Object.assign({}, this.data.form)
        form.cuisine = cuisines[res.tapIndex]
        this.setData({ form })
      },
      fail: () => {}
    })
  },

  openCuisineAdd() {
    this.setData({ cuisineAddOpen: true, newCuisine: '', cuisineImage: '' })
  },

  closeCuisineAdd() {
    this.closeSheet('cuisineAdd', { cuisineAddOpen: false })
  },

  onCuisineInput(event) {
    this.setData({ newCuisine: event.detail.value })
  },

  saveCuisine() {
    const name = String(this.data.newCuisine || '').trim()
    if (!name) {
      wx.showToast({ title: '请输入菜系名称', icon: 'none' })
      return
    }
    const imagePath = this.data.cuisineImage
    if (!store.addCustomCuisine(name, imagePath)) {
      wx.showToast({ title: '这个菜系已存在', icon: 'none' })
      return
    }
    const patch = { cuisineAddOpen: false, activeCuisine: name, cuisineImage: '' }
    if (this.data.createOpen) {
      patch.form = Object.assign({}, this.data.form, { cuisine: name })
    }
    if (this.data.editOpen) {
      patch.editForm = Object.assign({}, this.data.editForm, { cuisine: name })
    }
    this.closeSheet('cuisineAdd', patch, () => this.load())
    wx.showToast({ title: '已添加菜系', icon: 'none' })
  },

  saveCustom() {
    const form = Object.assign({}, this.data.form, { ingredientList: normalizeList(this.data.form.ingredientList) })
    if (!String(form.name || '').trim()) {
      wx.showToast({ title: '请填写菜名', icon: 'none' })
      return
    }
    if (!form.cuisine) {
      if (!store.getCuisines().length) {
        wx.showToast({ title: '请先添加菜系', icon: 'none' })
        this.openCuisineAdd()
      } else {
        wx.showToast({ title: '请选择菜系', icon: 'none' })
      }
      return
    }
    if (form.calories !== '' && (!/^\d+$/.test(String(form.calories)) || Number(form.calories) < 1 || Number(form.calories) > 5000)) {
      wx.showToast({ title: '热量请填 1-5000 千卡', icon: 'none' })
      return
    }
    const dish = store.addCustomDish(form, this.data.dishImage)
    if (!dish) {
      wx.showToast({ title: '请填写菜名', icon: 'none' })
      return
    }
    this.closeSheet('create', { createOpen: false }, () => this.load())
    wx.showToast({ title: '已添加到我的菜谱', icon: 'none' })
  }
})
