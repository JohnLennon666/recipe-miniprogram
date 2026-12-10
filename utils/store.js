const {
  CUISINES,
  SEED_INVENTORY,
  SEED_STOCK,
  CATEGORY_ORDER,
  UNITS,
  DEFAULT_SPOON_GRAMS,
  SPOON_GRAMS,
  BUILTIN_DISHES,
  CATEGORY_ICONS,
  INGREDIENT_ICONS,
  guessCategory
} = require('./data.js')

const STORAGE_KEY = 'family_menu_state_v1'
const RESET_KEY = 'family_menu_reset_at'
const MEAL_NAMES = ['早餐', '午餐', '晚餐', '加餐']

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function normalizeName(name) {
  return String(name || '').trim().replace(/\s+/g, '')
}

function round2(value) {
  return Math.round(Number(value || 0) * 100) / 100
}

function normalizeUnit(unit) {
  const value = String(unit || '').trim()
  if (!value) return '份'
  if (value === '克') return 'g'
  if (value === '毫升') return 'ml'
  if (value === '块') return '片'
  return value
}

const INGREDIENT_DEFAULT_UNITS = {
  鸡蛋: '个', 葱: '根', 姜: '片', 蒜: '瓣', 番茄: '个', 青椒: '个', 红椒: '个',
  洋葱: '个', 冬瓜: 'g', 西兰花: '个', 生菜: '把', 青菜: '把', 豆芽: 'g',
  香菇: '朵', 金针菇: '把', 圣女果: '个', 牛油果: '个',
  猪肋排: 'g', 排骨: 'g', 牛肉末: 'g', 草鱼: '条', 鱼头: '个', 鸡胸肉: 'g',
  五花肉: 'g', 三黄鸡: '只', 鲈鱼: '条', 虾仁: 'g', 黄牛肉: 'g', 牛腩: 'g',
  鸡腿: '个', 腊肠: '根', 腊肉: 'g', 猪油: 'g',
  嫩豆腐: '盒', 大米: '杯', 面条: '把', 面粉: 'g', 藜麦: 'g', 花生米: 'g',
  盐: 'g', 白糖: 'g', 冰糖: 'g', 生抽: 'g', 老抽: 'g', 料酒: 'g', 醋: 'g',
  香油: 'g', 蒸鱼豉油: 'g', 郫县豆瓣: 'g', 豆瓣酱: 'g', 豆豉: 'g', 剁椒: 'g',
  干辣椒: '个', 花椒: 'g', 花椒粉: 'g', 甜面酱: 'g', 橄榄油: 'g', 黑胡椒: 'g',
  食用油: 'g', 龙井茶叶: 'g'
}

function defaultUnitForIngredient(name, category) {
  const key = normalizeName(name)
  if (INGREDIENT_DEFAULT_UNITS[key]) return INGREDIENT_DEFAULT_UNITS[key]
  const cat = category || guessCategory(key)
  if (cat === '调味料' || cat === '肉蛋水产' || cat === '主食') return 'g'
  if (cat === '豆制品') return '盒'
  if (cat === '蔬菜菌菇') return '个'
  return '份'
}

function normalizeDishTime(value) {
  const text = String(value || '').trim()
  if (!text) return '自定义'
  if (/^\d+(?:\.\d+)?$/.test(text)) return `${text} 分钟`
  if (/^\d+(?:\.\d+)?\s*分$/.test(text)) return text.replace(/\s*分$/, ' 分钟')
  return text
}

function normalizeDishCalories(value) {
  const number = Math.round(Number(value))
  if (!Number.isFinite(number) || number < 0) return 0
  return Math.min(5000, number)
}

function normalizeTags(tags) {
  const raw = Array.isArray(tags) ? tags.join(' ') : String(tags || '')
  return raw
    .replace(/[，、,]/g, ' ')
    .split(/\s+/)
    .map(item => item.trim())
    .filter(Boolean)
    .slice(0, 4)
}

function getSpoonGrams(state, name) {
  const s = state || getState()
  const key = normalizeName(name)
  const spoon = s.spoonGrams || {}
  return Number(spoon[key] || spoon.default || DEFAULT_SPOON_GRAMS) || DEFAULT_SPOON_GRAMS
}

function parseRequirement(qty, state, name) {
  const text = String(qty || '').trim()
  const match = text.match(/^(\d+(?:\.\d+)?)\s*(g|ml|克|毫升|个|根|瓣|片|勺|把|盒|只|条|杯|朵|颗)?/i)
  let amount = match ? Number(match[1]) : 1
  let unit = normalizeUnit(match ? (match[2] || '份') : '勺')
  let display = text || formatAmount(amount, unit)

  if (unit === '勺' && state) {
    const inv = state.inventory[normalizeName(name)]
    if (inv && (inv.unit === 'g' || inv.unit === 'ml')) {
      const grams = getSpoonGrams(state, name)
      amount = round2(amount * grams)
      unit = inv.unit
      display = `${text || '1 勺'}（约 ${formatAmount(amount, unit)}）`
    }
  }
  return { amount, unit, display }
}

function formatAmount(amount, unit) {
  return `${round2(amount)} ${unit || '份'}`
}

function saveImage(tempFilePath) {
  if (!tempFilePath) return ''
  try {
    return wx.getFileSystemManager().saveFileSync(tempFilePath)
  } catch (e) {
    return tempFilePath
  }
}

function defaultState() {
  const inventory = {}
  SEED_INVENTORY.forEach(name => {
    const stock = SEED_STOCK[name] || {}
    inventory[name] = {
      have: true,
      category: guessCategory(name),
      amount: typeof stock.amount === 'number' ? stock.amount : null,
      unit: stock.unit || '份',
      seeded: true
    }
  })
  return {
    seeded: true,
    role: 'me',
    days: {},
    shopping: {},
    inventory,
    history: {},
    favorites: ['fanqiechaodan', 'hongshaopaigu'],
    preferredCuisines: ['家常菜', '川菜'],
    customDishes: [],
    customCuisines: [],
    deletedCuisines: [],
    cuisineRenames: {},
    deletedDishIds: [],
    customUnits: [],
    customCategories: [],
    deletedCategories: [],
    categoryRenames: {},
    customTastes: [],
    spoonGrams: Object.assign({ default: DEFAULT_SPOON_GRAMS }, SPOON_GRAMS),
    unitMigrated: true,
    flowMigrated: true,
    dataCleared: false,
    cuisineImages: {},
    dishImages: {},
    ingredientImages: {},
    dishOverrides: {},
    calorieGoal: 1700,
    calorieBaseline: 2000,
    calorieEntries: {},
    calorieCelebrated: ''
  }
}

function normalizeState(raw) {
  const defaults = defaultState()
  if (!isObject(raw)) return defaults
  const state = Object.assign({}, defaults, raw)
  state.days = isObject(state.days) ? state.days : {}
  state.shopping = isObject(state.shopping) ? state.shopping : {}
  state.inventory = isObject(state.inventory) ? state.inventory : defaults.inventory
  state.history = isObject(state.history) ? state.history : {}
  state.favorites = Array.isArray(state.favorites) ? state.favorites : defaults.favorites
  state.preferredCuisines = Array.isArray(state.preferredCuisines) ? state.preferredCuisines : defaults.preferredCuisines
  state.customDishes = Array.isArray(state.customDishes) ? state.customDishes : []
  state.customCuisines = Array.isArray(state.customCuisines) ? state.customCuisines : []
  state.deletedCuisines = Array.isArray(state.deletedCuisines) ? state.deletedCuisines : []
  state.cuisineRenames = isObject(state.cuisineRenames) ? state.cuisineRenames : {}
  state.deletedDishIds = Array.isArray(state.deletedDishIds) ? state.deletedDishIds : []
  state.customUnits = Array.isArray(state.customUnits) ? state.customUnits : []
  state.customCategories = Array.isArray(state.customCategories) ? state.customCategories : []
  state.deletedCategories = Array.isArray(state.deletedCategories) ? state.deletedCategories : []
  state.categoryRenames = isObject(state.categoryRenames) ? state.categoryRenames : {}
  state.customTastes = Array.isArray(state.customTastes) ? state.customTastes : []
  state.spoonGrams = Object.assign({ default: DEFAULT_SPOON_GRAMS }, SPOON_GRAMS, isObject(raw.spoonGrams) ? raw.spoonGrams : {})
  state.unitMigrated = raw.unitMigrated === true
  state.flowMigrated = raw.flowMigrated === true
  state.dataCleared = raw.dataCleared === true
  state.cuisineImages = isObject(state.cuisineImages) ? state.cuisineImages : {}
  state.dishImages = isObject(state.dishImages) ? state.dishImages : {}
  state.ingredientImages = isObject(state.ingredientImages) ? state.ingredientImages : {}
  state.dishOverrides = isObject(state.dishOverrides) ? state.dishOverrides : {}
  state.calorieGoal = Math.min(5000, Math.max(800, Math.round(Number(state.calorieGoal) || 1700)))
  state.calorieBaseline = Math.min(6000, Math.max(800, Math.round(Number(state.calorieBaseline) || 2000)))
  state.calorieEntries = isObject(state.calorieEntries) ? state.calorieEntries : {}
  Object.keys(state.calorieEntries).forEach(key => {
    const list = state.calorieEntries[key]
    if (!Array.isArray(list)) {
      delete state.calorieEntries[key]
      return
    }
    state.calorieEntries[key] = list
      .filter(item => item && item.name)
      .map(item => ({
        id: String(item.id || `cal_${key}_${Math.random().toString(36).slice(2, 7)}`),
        name: String(item.name).trim(),
        calories: Math.min(5000, Math.max(1, Math.round(Number(item.calories) || 0))),
        cuisine: String(item.cuisine || ''),
        source: 'extra',
        kind: 'extra',
        meal: MEAL_NAMES.indexOf(item.meal) >= 0 ? item.meal : '午餐',
        createdAt: String(item.createdAt || ''),
        date: key
      }))
  })
  state.calorieCelebrated = String(state.calorieCelebrated || '')
  if (state.role !== 'partner') state.role = 'me'

  Object.keys(state.inventory).forEach(name => {
    const item = state.inventory[name]
    if (!isObject(item)) {
      state.inventory[name] = { have: false, category: guessCategory(name), amount: null, unit: '' }
      return
    }
    if (item.amount === undefined) {
      const seed = SEED_STOCK[name]
      if (seed && item.seeded) {
        item.amount = seed.amount
        item.unit = seed.unit
      } else {
        item.amount = null
        item.unit = item.unit || ''
      }
    }
    if (item.have === undefined) {
      item.have = typeof item.amount === 'number' ? item.amount > 0 : false
    }
  })

  if (!state.unitMigrated) {
    Object.keys(state.inventory).forEach(name => {
      const item = state.inventory[name]
      if (item && item.seeded && item.unit === '勺') {
        const grams = state.spoonGrams[name] || state.spoonGrams.default || DEFAULT_SPOON_GRAMS
        item.amount = round2((item.amount || 0) * grams)
        item.unit = 'g'
      }
    })
    state.unitMigrated = true
  }

  Object.keys(state.days).forEach(dayKey => {
    const day = state.days[dayKey]
    if (!isObject(day)) return
    if (!isObject(day.ledger)) day.ledger = {}
    if (!isObject(day.status)) day.status = {}
    ;(day.dishIds || []).forEach(id => {
      if (!isObject(day.status[id])) {
        day.status[id] = {
          orderedBy: 'me',
          done: state.flowMigrated ? false : true,
          cook: state.flowMigrated ? '' : 'me',
          doneAt: ''
        }
      }
    })
  })
  if (!state.flowMigrated) state.flowMigrated = true
  return state
}

function getState() {
  let raw = ''
  try {
    raw = wx.getStorageSync(STORAGE_KEY)
  } catch (e) {
    raw = ''
  }
  return normalizeState(raw)
}

function saveState(state) {
  try {
    wx.setStorageSync(STORAGE_KEY, state)
  } catch (e) {
    console.error('保存数据失败', e)
  }
}

function updateState(updater) {
  const state = getState()
  updater(state)
  saveState(state)
  return state
}

function todayKey(date) {
  const d = date || new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function dateLabel(key) {
  const parts = String(key).split('-')
  if (parts.length !== 3) return ''
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${Number(parts[1])}月${Number(parts[2])}日 ${weeks[d.getDay()]}`
}

function allDishes(state) {
  const s = state || getState()
  const overrides = s.dishOverrides || {}
  const deleted = s.deletedDishIds || []
  const builtins = BUILTIN_DISHES
    .filter(dish => deleted.indexOf(dish.id) < 0)
    .map(dish => Object.assign({}, dish, overrides[dish.id] || {}))
  return builtins
    .concat((s.customDishes || []).filter(dish => deleted.indexOf(dish.id) < 0))
    .map(dish => Object.assign({}, dish, {
      calories: normalizeDishCalories(dish.calories)
    }))
}

function getDish(id, state) {
  return allDishes(state).find(dish => dish.id === id) || null
}

function ensureDay(state, key) {
  const dayKey = key || todayKey()
  if (!isObject(state.days[dayKey])) {
    state.days[dayKey] = { dishIds: [], ledger: {}, status: {} }
  }
  const day = state.days[dayKey]
  if (!Array.isArray(day.dishIds)) day.dishIds = []
  if (!isObject(day.ledger)) day.ledger = {}
  if (!isObject(day.status)) day.status = {}
  return day
}

function ensureShopping(state, key) {
  const dayKey = key || todayKey()
  if (!isObject(state.shopping[dayKey])) {
    state.shopping[dayKey] = { assignments: {}, bought: {}, extras: [] }
  }
  const record = state.shopping[dayKey]
  if (!isObject(record.assignments)) record.assignments = {}
  if (!isObject(record.bought)) record.bought = {}
  if (!Array.isArray(record.extras)) record.extras = []
  return record
}

function consumeDish(state, day, dish) {
  if (!dish) return
  const ledger = {}
  ;(dish.ingredients || []).forEach(ing => {
    const name = normalizeName(ing.name)
    if (!name) return
    const required = parseRequirement(ing.qty, state, name)
    const inv = state.inventory[name]
    let covered = 0
    let shortfall = required.amount
    let untracked = false

    if (inv && typeof inv.amount === 'number' && inv.unit === required.unit) {
      covered = Math.min(inv.amount, required.amount)
      inv.amount = round2(inv.amount - covered)
      inv.have = inv.amount > 0
      shortfall = round2(required.amount - covered)
    } else if (inv && inv.have && typeof inv.amount !== 'number') {
      shortfall = 0
      untracked = true
    }

    ledger[name] = {
      amount: round2(covered),
      required: required.amount,
      unit: required.unit,
      shortfall: round2(shortfall),
      untracked
    }
  })
  day.ledger[dish.id] = ledger
}

function restoreDish(state, day, dishId) {
  const ledger = day.ledger && day.ledger[dishId]
  if (!ledger) return
  Object.keys(ledger).forEach(name => {
    const record = ledger[name]
    const inv = state.inventory[name]
    if (inv && typeof inv.amount === 'number' && inv.unit === record.unit && record.amount > 0) {
      inv.amount = round2(inv.amount + record.amount)
      inv.have = inv.amount > 0
    }
  })
  delete day.ledger[dishId]
}

function allocateRestock(state, name, amount, unit) {
  let remaining = amount
  Object.keys(state.days).forEach(dayKey => {
    const day = state.days[dayKey]
    if (!isObject(day) || !isObject(day.ledger)) return
    Object.keys(day.ledger).forEach(dishId => {
      const record = day.ledger[dishId][name]
      if (!record || record.shortfall <= 0 || record.unit !== unit) return
      const used = Math.min(record.shortfall, remaining)
      record.shortfall = round2(record.shortfall - used)
      record.covered = round2((record.covered || 0) + used)
      remaining = round2(remaining - used)
    })
  })
}

function isHave(state, name) {
  const item = state.inventory[normalizeName(name)]
  return !!(item && item.have)
}

function setIngredientAmount(name, amount, unit) {
  const key = normalizeName(name)
  if (!key) return
  updateState(state => {
    const current = state.inventory[key] || {}
    const oldAmount = typeof current.amount === 'number' ? current.amount : 0
    const nextAmount = Math.max(0, Number(amount) || 0)
    const nextUnit = normalizeUnit(unit || current.unit || '份')
    state.inventory[key] = Object.assign({}, current, {
      have: nextAmount > 0,
      amount: round2(nextAmount),
      unit: nextUnit,
      category: current.category || guessCategory(key)
    })
    const added = round2(nextAmount - oldAmount)
    if (added > 0) allocateRestock(state, key, added, nextUnit)
  })
}

function setIngredientUnit(name, unit) {
  const key = normalizeName(name)
  if (!key) return
  updateState(state => {
    const current = state.inventory[key]
    if (!current) return
    current.unit = normalizeUnit(unit || '份')
  })
}

function toggleIngredientHave(name, category) {
  const key = normalizeName(name)
  if (!key) return
  const state = getState()
  const current = state.inventory[key] || {}
  const hasStock = isHave(state, key)
  if (typeof current.amount === 'number') {
    setIngredientAmount(key, hasStock ? 0 : 1, current.unit || '份')
  } else {
    updateState(s => {
      s.inventory[key] = Object.assign({}, current, {
        have: !hasStock,
        category: current.category || category || guessCategory(key),
        amount: null,
        unit: current.unit || ''
      })
    })
  }
}

function setHave(name, have, category) {
  const key = normalizeName(name)
  const state = getState()
  const current = state.inventory[key] || {}
  if (have === isHave(state, key)) return
  if (typeof current.amount === 'number') {
    setIngredientAmount(key, have ? 1 : 0, current.unit || '份')
  } else {
    toggleIngredientHave(key, category)
  }
}

function addCustomIngredient(name, category, amount, unit, imagePath) {
  const key = normalizeName(name)
  if (!key) return false
  const targetCategory = normalizeName(category) || guessCategory(key)
  if (getCategories().indexOf(targetCategory) < 0) addCustomCategory(targetCategory)
  const state = getState()
  const parsedAmount = amount === '' || amount === undefined || amount === null
    ? null
    : Math.max(0, Number(amount) || 0)
  if (state.inventory[key]) {
    if (parsedAmount !== null) setIngredientAmount(key, parsedAmount, unit)
    else setHave(key, true, targetCategory)
    if (imagePath) setIngredientImage(key, imagePath)
    return false
  }
  updateState(s => {
    s.inventory[key] = {
      have: parsedAmount !== null ? parsedAmount > 0 : false,
      category: targetCategory,
      amount: parsedAmount === null ? null : round2(parsedAmount),
      unit: normalizeUnit(unit || defaultUnitForIngredient(key, targetCategory)),
      custom: true
    }
    if (imagePath) s.ingredientImages[key] = saveImage(imagePath)
  })
  return true
}

function replaceIngredientInDish(dish, oldName, newName) {
  return Object.assign({}, dish, {
    ingredients: (dish.ingredients || []).map(ing =>
      ing.name === oldName ? Object.assign({}, ing, { name: newName }) : ing
    )
  })
}

function updateIngredient(oldName, form, imagePath) {
  const oldKey = normalizeName(oldName)
  if (!oldKey) return false
  const state = getState()
  const newKey = normalizeName(form.name) || oldKey
  if (newKey !== oldKey && state.inventory[newKey]) return false
  const targetCategory = normalizeName(form.category) || (state.inventory[oldKey] || {}).category
  if (targetCategory && getCategories().indexOf(targetCategory) < 0) addCustomCategory(targetCategory)

  updateState(s => {
    const current = s.inventory[oldKey] || {}
    const hasAmount = form.amount !== '' && form.amount !== undefined && form.amount !== null
    const amount = hasAmount ? Math.max(0, Number(form.amount) || 0) : current.amount
    const unit = normalizeUnit(form.unit || current.unit || '份')
    const updated = Object.assign({}, current, {
      category: form.category || current.category || guessCategory(newKey),
      amount: typeof amount === 'number' ? round2(amount) : null,
      unit,
      have: typeof amount === 'number' ? amount > 0 : !!current.have
    })

    delete s.inventory[oldKey]
    s.inventory[newKey] = updated

    if (s.ingredientImages[oldKey]) {
      s.ingredientImages[newKey] = s.ingredientImages[oldKey]
      delete s.ingredientImages[oldKey]
    }
    if (imagePath) s.ingredientImages[newKey] = saveImage(imagePath)

    if (newKey !== oldKey) {
      Object.keys(s.days).forEach(dayKey => {
        const day = s.days[dayKey]
        if (!isObject(day) || !isObject(day.ledger)) return
        Object.keys(day.ledger).forEach(dishId => {
          const ledger = day.ledger[dishId]
          if (ledger[oldKey]) {
            ledger[newKey] = ledger[oldKey]
            delete ledger[oldKey]
          }
        })
      })
      Object.keys(s.shopping).forEach(dayKey => {
        const record = s.shopping[dayKey]
        if (!isObject(record)) return
        record.extras = (record.extras || []).map(item => item === oldKey ? newKey : item)
        if (record.assignments[oldKey] !== undefined) {
          record.assignments[newKey] = record.assignments[oldKey]
          delete record.assignments[oldKey]
        }
        if (record.bought[oldKey] !== undefined) {
          record.bought[newKey] = record.bought[oldKey]
          delete record.bought[oldKey]
        }
      })
      BUILTIN_DISHES.forEach(dish => {
        if ((dish.ingredients || []).some(ing => ing.name === oldKey) && (s.deletedDishIds || []).indexOf(dish.id) < 0) {
          const currentDish = s.dishOverrides[dish.id] || dish
          s.dishOverrides[dish.id] = replaceIngredientInDish(currentDish, oldKey, newKey)
        }
      })
      ;(s.customDishes || []).forEach((dish, index) => {
        if ((dish.ingredients || []).some(ing => ing.name === oldKey)) {
          s.customDishes[index] = replaceIngredientInDish(dish, oldKey, newKey)
        }
      })
      Object.keys(s.dishOverrides || {}).forEach(id => {
        const override = s.dishOverrides[id]
        if ((override.ingredients || []).some(ing => ing.name === oldKey)) {
          s.dishOverrides[id] = replaceIngredientInDish(override, oldKey, newKey)
        }
      })
    }
  })
  return true
}

function getStockInfo(state, name, qty) {
  const s = state || getState()
  const key = normalizeName(name)
  const required = parseRequirement(qty, s, name)
  const inv = s.inventory[key]
  const remaining = inv && typeof inv.amount === 'number' ? inv.amount : null
  const unit = (inv && inv.unit) || required.unit
  const untracked = !!(inv && inv.have && remaining === null)
  const need = remaining === null ? !untracked : remaining < required.amount
  return {
    required: required.amount,
    unit,
    remaining,
    untracked,
    need,
    requiredText: required.display || formatAmount(required.amount, required.unit),
    remainingText: remaining === null
      ? (untracked ? '有库存（未记数量）' : '未记录')
      : formatAmount(remaining, unit)
  }
}

function getSummary(state, key) {
  const s = state || getState()
  const dayKey = key || todayKey()
  const day = ensureDay(s, dayKey)
  const ids = day.dishIds.filter(id => !!getDish(id, s))
  const statuses = getDayStatus(s, dayKey)
  const dishes = ids.map(id => Object.assign({}, getDish(id, s), {
    status: statuses[id] || {
      orderedBy: 'me',
      done: false,
      cook: '',
      doneAt: '',
      doneTimeText: ''
    }
  }))
  const plannedIds = ids.filter(id => !statuses[id] || !statuses[id].done)
  const plannedDishes = plannedIds.map(id => getDish(id, s))
  const map = {}

  const addIngredient = (name, qty, category, from) => {
    const id = normalizeName(name)
    if (!id) return
    const requirement = parseRequirement(qty, s, name)
    if (!map[id]) {
      const inv = s.inventory[id]
      map[id] = {
        id,
        name: id,
        category: (inv && inv.category) || category || guessCategory(id),
        qty: '',
        unit: requirement.unit,
        requiredAmount: 0,
        from: []
      }
    }
    if (map[id].unit === requirement.unit) {
      map[id].requiredAmount += requirement.amount
    } else if (!map[id].requiredAmount) {
      map[id].unit = requirement.unit
      map[id].requiredAmount = requirement.amount
    }
    if (qty && map[id].qty.indexOf(qty) < 0) {
      map[id].qty += (map[id].qty ? '、' : '') + qty
    }
    if (from && map[id].from.indexOf(from) < 0) map[id].from.push(from)
  }

  plannedDishes.forEach(dish => {
    (dish.ingredients || []).forEach(ing => {
      addIngredient(ing.name, ing.qty, ing.category, dish.name)
    })
  })

  const ingredients = Object.keys(map).map(id => {
    const item = map[id]
    const inv = s.inventory[id]
    const remaining = inv && typeof inv.amount === 'number' ? inv.amount : null
    const unit = (inv && inv.unit) || item.unit || '份'
    const required = round2(item.requiredAmount)
    const untracked = !!(inv && inv.have && remaining === null)
    const need = !inv ? true : (remaining === null ? !inv.have : remaining < required)
    const shortfall = need && remaining !== null ? round2(Math.max(0, required - remaining)) : (need ? required : 0)
    return Object.assign({}, item, {
      have: !need,
      need,
      required,
      shortfall,
      remaining,
      unit,
      untracked,
      requiredText: formatAmount(required, unit),
      remainingText: remaining === null ? (untracked ? '有库存（未记数量）' : '未记录') : formatAmount(remaining, unit),
      shortfallText: shortfall > 0 ? `缺 ${formatAmount(shortfall, unit)}` : ''
    })
  })

  return {
    dateKey: dayKey,
    ids,
    dishes,
    statuses,
    ingredientMap: map,
    ingredients,
    haveList: ingredients.filter(item => !item.need),
    missingList: ingredients.filter(item => item.need)
  }
}

function getShoppingItems(state, key) {
  const s = state || getState()
  const dayKey = key || todayKey()
  const summary = getSummary(s, dayKey)
  const record = ensureShopping(s, dayKey)
  const items = summary.missingList.map(item => Object.assign({}, item, {
    assigned: record.assignments[item.id] || '',
    bought: !!record.bought[item.id],
    extra: false
  }))
  record.extras.forEach(name => {
    const id = normalizeName(name)
    if (!id) return
    items.push({
      id,
      name: id,
      category: (s.inventory[id] && s.inventory[id].category) || guessCategory(id),
      qty: '临时添加',
      from: ['临时添加'],
      have: false,
      need: true,
      shortfall: 0,
      shortfallText: '',
      remainingText: '',
      assigned: record.assignments[id] || '',
      bought: !!record.bought[id],
      extra: true
    })
  })
  return { items, haveList: summary.haveList, dishes: summary.dishes }
}

function toggleDish(dishId, key) {
  const dayKey = key || todayKey()
  const dish = getDish(dishId)
  if (!dish) return false
  let added = false
  updateState(state => {
    const day = ensureDay(state, dayKey)
    const index = day.dishIds.indexOf(dishId)
    if (index >= 0) {
      day.dishIds.splice(index, 1)
      restoreDish(state, day, dishId)
      delete day.status[dishId]
    } else {
      day.dishIds.push(dishId)
      day.status[dishId] = {
        orderedBy: state.role,
        done: false,
        cook: '',
        doneAt: ''
      }
      state.history[dishId] = (state.history[dishId] || 0) + 1
      added = true
    }
  })
  return added
}

function clearDay(key) {
  const dayKey = key || todayKey()
  updateState(state => {
    const day = ensureDay(state, dayKey)
    day.dishIds.forEach(dishId => restoreDish(state, day, dishId))
    day.dishIds = []
    day.ledger = {}
    day.status = {}
  })
}

function markDishDone(dishId, cook, key) {
  const dayKey = key || todayKey()
  if (!getDish(dishId)) return false
  let changed = false
  updateState(state => {
    const day = ensureDay(state, dayKey)
    if (day.dishIds.indexOf(dishId) < 0) return
    const status = day.status[dishId] || (day.status[dishId] = { orderedBy: state.role })
    if (status.done) return
    consumeDish(state, day, getDish(dishId, state))
    status.done = true
    status.cook = cook === 'partner' || cook === 'me' ? cook : state.role
    status.doneAt = new Date().toISOString()
    changed = true
  })
  return changed
}

function undoDishDone(dishId, key) {
  const dayKey = key || todayKey()
  let changed = false
  updateState(state => {
    const day = ensureDay(state, dayKey)
    const status = day.status[dishId]
    if (!status || !status.done) return
    restoreDish(state, day, dishId)
    status.done = false
    status.cook = ''
    status.doneAt = ''
    changed = true
  })
  return changed
}

function getDayStatus(state, key) {
  const s = state || getState()
  const day = ensureDay(s, key || todayKey())
  const result = {}
  Object.keys(day.status).forEach(id => {
    const status = day.status[id]
    result[id] = {
      orderedBy: status.orderedBy || 'me',
      done: !!status.done,
      cook: status.cook || '',
      doneAt: status.doneAt || '',
      doneTimeText: status.doneAt
        ? `${String(new Date(status.doneAt).getHours()).padStart(2, '0')}:${String(new Date(status.doneAt).getMinutes()).padStart(2, '0')}`
        : ''
    }
  })
  return result
}

function roleLabel(role) {
  return role === 'partner' ? '爱人' : '我'
}

function setBuyer(name, buyer, key) {
  const id = normalizeName(name)
  if (!id) return
  updateState(state => {
    ensureShopping(state, key || todayKey()).assignments[id] = buyer || ''
  })
}

function toggleBought(name, key) {
  const id = normalizeName(name)
  if (!id) return
  updateState(state => {
    const record = ensureShopping(state, key || todayKey())
    record.bought[id] = !record.bought[id]
  })
}

function addExtra(name, key) {
  const id = normalizeName(name)
  if (!id) return false
  let added = false
  updateState(state => {
    const record = ensureShopping(state, key || todayKey())
    if (record.extras.indexOf(id) < 0) {
      record.extras.push(id)
      added = true
    }
  })
  return added
}

function removeExtra(name, key) {
  const id = normalizeName(name)
  updateState(state => {
    const record = ensureShopping(state, key || todayKey())
    record.extras = record.extras.filter(item => item !== id)
    delete record.assignments[id]
    delete record.bought[id]
  })
}

function toggleFavorite(dishId) {
  updateState(state => {
    const index = state.favorites.indexOf(dishId)
    if (index >= 0) state.favorites.splice(index, 1)
    else state.favorites.push(dishId)
  })
}

function getCuisines() {
  const state = getState()
  const deleted = state.deletedCuisines || []
  const renames = state.cuisineRenames || {}
  const builtins = CUISINES
    .filter(cuisine => deleted.indexOf(cuisine) < 0)
    .map(cuisine => renames[cuisine] || cuisine)
  const customs = (state.customCuisines || []).filter(cuisine => deleted.indexOf(cuisine) < 0)
  const result = []
  builtins.concat(customs).forEach(cuisine => {
    if (result.indexOf(cuisine) < 0) result.push(cuisine)
  })
  return result
}

function setDishCuisine(state, oldName, newName) {
  const deleted = state.deletedDishIds || []
  BUILTIN_DISHES.forEach(dish => {
    if (dish.cuisine === oldName && deleted.indexOf(dish.id) < 0) {
      const current = state.dishOverrides[dish.id] || dish
      state.dishOverrides[dish.id] = Object.assign({}, current, { cuisine: newName })
    }
  })
  ;(state.customDishes || []).forEach(dish => {
    if (dish.cuisine === oldName) dish.cuisine = newName
  })
  Object.keys(state.dishOverrides || {}).forEach(id => {
    if (state.dishOverrides[id].cuisine === oldName) {
      state.dishOverrides[id].cuisine = newName
    }
  })
}

function renameCuisine(oldName, newName, imagePath) {
  const from = normalizeName(oldName)
  const to = normalizeName(newName)
  if (!from || !to || getCuisines().indexOf(from) < 0) return false
  if (from !== to && getCuisines().indexOf(to) >= 0) return false
  updateState(state => {
    if (CUISINES.indexOf(from) >= 0) {
      state.cuisineRenames[from] = to
    } else {
      state.customCuisines = (state.customCuisines || []).map(cuisine => cuisine === from ? to : cuisine)
    }
    setDishCuisine(state, from, to)
    state.preferredCuisines = state.preferredCuisines.map(cuisine => cuisine === from ? to : cuisine)
    if (state.cuisineImages[from]) {
      state.cuisineImages[to] = state.cuisineImages[from]
      delete state.cuisineImages[from]
    }
    if (imagePath) state.cuisineImages[to] = saveImage(imagePath)
  })
  return true
}

function deleteCuisine(name) {
  const cuisine = normalizeName(name)
  if (!cuisine || getCuisines().indexOf(cuisine) < 0) return false
  const remaining = getCuisines().filter(item => item !== cuisine)
  const fallback = remaining[0] || '家常菜'
  updateState(state => {
    if (CUISINES.indexOf(cuisine) >= 0) {
      const deleted = state.deletedCuisines || (state.deletedCuisines = [])
      if (deleted.indexOf(cuisine) < 0) deleted.push(cuisine)
    } else {
      state.customCuisines = (state.customCuisines || []).filter(item => item !== cuisine)
    }
    Object.keys(state.cuisineRenames || {}).forEach(key => {
      if (state.cuisineRenames[key] === cuisine) {
        const deleted = state.deletedCuisines || (state.deletedCuisines = [])
        if (deleted.indexOf(key) < 0) deleted.push(key)
      }
    })
    setDishCuisine(state, cuisine, fallback)
    state.preferredCuisines = state.preferredCuisines.filter(item => item !== cuisine)
    delete state.cuisineImages[cuisine]
  })
  return true
}

function restoreCuisine(name) {
  const cuisine = normalizeName(name)
  updateState(state => {
    state.deletedCuisines = (state.deletedCuisines || []).filter(item => item !== cuisine)
  })
}

function getDeletedCuisines() {
  const state = getState()
  if (state.dataCleared) return []
  return state.deletedCuisines || []
}

function getDeletedDishes() {
  const state = getState()
  if (state.dataCleared) return []
  return (state.deletedDishIds || []).map(id => {
    const dish = BUILTIN_DISHES.find(item => item.id === id)
    const custom = (state.customDishes || []).find(item => item.id === id)
    return dish || custom || null
  }).filter(Boolean)
}

function getCuisineImages() {
  return getState().cuisineImages || {}
}

function setCuisineImage(name, imagePath) {
  const cuisine = normalizeName(name)
  if (!cuisine || getCuisines().indexOf(cuisine) < 0) return
  updateState(state => {
    state.cuisineImages[cuisine] = saveImage(imagePath)
  })
}

function addCustomCuisine(name, imagePath) {
  const cuisine = normalizeName(name)
  if (!cuisine || getCuisines().indexOf(cuisine) >= 0) return false
  updateState(state => {
    state.deletedCuisines = (state.deletedCuisines || []).filter(item => item !== cuisine)
    state.customCuisines.push(cuisine)
    if (imagePath) state.cuisineImages[cuisine] = saveImage(imagePath)
  })
  return true
}

function getDishImages() {
  return getState().dishImages || {}
}

function setDishImage(id, imagePath) {
  if (!id || !getDish(id)) return
  updateState(state => {
    state.dishImages[id] = saveImage(imagePath)
  })
}

function getIngredientImages() {
  return getState().ingredientImages || {}
}

function setIngredientImage(name, imagePath) {
  const key = normalizeName(name)
  if (!key) return
  updateState(state => {
    state.ingredientImages[key] = saveImage(imagePath)
  })
}

function getIngredientIcon(state, name, category) {
  const s = state || getState()
  const key = normalizeName(name)
  const custom = (s.ingredientImages || {})[key]
  if (custom) return custom
  if (INGREDIENT_ICONS[key]) return INGREDIENT_ICONS[key]
  return CATEGORY_ICONS[category || guessCategory(key)] || ''
}

function getCategories() {
  const state = getState()
  const deleted = state.deletedCategories || []
  const renames = state.categoryRenames || {}
  const builtins = CATEGORY_ORDER
    .filter(category => deleted.indexOf(category) < 0)
    .map(category => renames[category] || category)
  const customs = (state.customCategories || []).filter(category => deleted.indexOf(category) < 0)
  const result = []
  builtins.concat(customs).forEach(category => {
    if (result.indexOf(category) < 0) result.push(category)
  })
  return result
}

function setInventoryCategory(state, oldName, newName) {
  Object.keys(state.inventory).forEach(name => {
    const item = state.inventory[name]
    if (item && item.category === oldName) item.category = newName
  })
}

function addCustomCategory(name) {
  const category = normalizeName(name)
  if (!category || getCategories().indexOf(category) >= 0) return false
  updateState(state => {
    state.deletedCategories = (state.deletedCategories || []).filter(item => item !== category)
    state.customCategories.push(category)
  })
  return true
}

function renameCategory(oldName, newName) {
  const from = normalizeName(oldName)
  const to = normalizeName(newName)
  if (!from || !to || getCategories().indexOf(from) < 0) return false
  if (from !== to && getCategories().indexOf(to) >= 0) return false
  updateState(state => {
    if (CATEGORY_ORDER.indexOf(from) >= 0) state.categoryRenames[from] = to
    else state.customCategories = state.customCategories.map(item => item === from ? to : item)
    setInventoryCategory(state, from, to)
  })
  return true
}

function deleteCategory(name) {
  const category = normalizeName(name)
  if (!category || getCategories().indexOf(category) < 0) return false
  const remaining = getCategories().filter(item => item !== category)
  const fallback = remaining[0] || '其他'
  updateState(state => {
    if (CATEGORY_ORDER.indexOf(category) >= 0) {
      const deleted = state.deletedCategories || (state.deletedCategories = [])
      if (deleted.indexOf(category) < 0) deleted.push(category)
    } else {
      state.customCategories = state.customCategories.filter(item => item !== category)
    }
    Object.keys(state.categoryRenames || {}).forEach(key => {
      if (state.categoryRenames[key] === category) {
        const deleted = state.deletedCategories || (state.deletedCategories = [])
        if (deleted.indexOf(key) < 0) deleted.push(key)
      }
    })
    setInventoryCategory(state, category, fallback)
  })
  return true
}

function restoreCategory(name) {
  const category = normalizeName(name)
  updateState(state => {
    state.deletedCategories = (state.deletedCategories || []).filter(item => item !== category)
  })
}

function getDeletedCategories() {
  const state = getState()
  if (state.dataCleared) return []
  return state.deletedCategories || []
}

function getAllIngredients(state) {
  const s = state || getState()
  return Object.keys(s.inventory || {}).map(name => {
    const inv = s.inventory[name]
    return {
      name,
      category: inv.category || guessCategory(name),
      icon: getIngredientIcon(s, name, inv.category)
    }
  }).sort((a, b) => {
    const left = CATEGORY_ORDER.indexOf(a.category)
    const right = CATEGORY_ORDER.indexOf(b.category)
    return left === right ? 0 : left - right
  })
}

function deleteIngredient(name) {
  const key = normalizeName(name)
  if (!key) return false
  updateState(state => {
    delete state.inventory[key]
    delete state.ingredientImages[key]
    Object.keys(state.days).forEach(dayKey => {
      const day = state.days[dayKey]
      if (!isObject(day)) return
      Object.keys(day.ledger || {}).forEach(dishId => {
        delete day.ledger[dishId][key]
      })
    })
    Object.keys(state.shopping).forEach(dayKey => {
      const record = state.shopping[dayKey]
      if (!isObject(record)) return
      record.extras = (record.extras || []).filter(item => item !== key)
      delete record.assignments[key]
      delete record.bought[key]
    })
  })
  return true
}

function getUnitStep(unit) {
  return unit === 'g' || unit === 'ml' ? 10 : 1
}

function adjustIngredientAmount(name, delta, unit) {
  const key = normalizeName(name)
  if (!key) return
  const state = getState()
  const inv = state.inventory[key]
  if (!inv) return
  const nextUnit = normalizeUnit(unit || inv.unit || '份')
  const current = typeof inv.amount === 'number' ? inv.amount : 0
  setIngredientAmount(key, current + Number(delta || 0) * getUnitStep(nextUnit), nextUnit)
}

function getUnits() {
  const state = getState()
  const result = UNITS.slice()
  ;(state.customUnits || []).forEach(unit => {
    if (result.indexOf(unit) < 0) result.push(unit)
  })
  return result
}

function hasIngredient(name) {
  const key = normalizeName(name)
  return !!getState().inventory[key]
}

function getTastes() {
  const state = getState()
  const result = getCuisines()
  ;(state.customTastes || []).forEach(taste => {
    if (result.indexOf(taste) < 0) result.push(taste)
  })
  return result
}

function addCustomTaste(name) {
  const taste = normalizeName(name)
  if (!taste || getTastes().indexOf(taste) >= 0) return false
  updateState(state => {
    state.customTastes.push(taste)
  })
  return true
}

function clearAllData() {
  const empty = defaultState()
  empty.dataCleared = true
  empty.inventory = {}
  empty.history = {}
  empty.favorites = []
  empty.preferredCuisines = []
  empty.days = {}
  empty.shopping = {}
  empty.customDishes = []
  empty.customCuisines = []
  empty.customCategories = []
  empty.customTastes = []
  empty.customUnits = []
  empty.deletedCuisines = CUISINES.slice()
  empty.deletedDishIds = BUILTIN_DISHES.map(dish => dish.id)
  empty.deletedCategories = CATEGORY_ORDER.slice()
  empty.cuisineRenames = {}
  empty.categoryRenames = {}
  empty.dishOverrides = {}
  empty.cuisineImages = {}
  empty.dishImages = {}
  empty.ingredientImages = {}
  saveState(empty)
}

function addCustomUnit(unit) {
  const value = normalizeUnit(unit)
  if (!value || getUnits().indexOf(value) >= 0) return false
  updateState(state => {
    state.customUnits.push(value)
  })
  return true
}

function setSpoonGrams(name, grams) {
  const key = normalizeName(name) || 'default'
  const value = Math.max(0.1, Number(grams) || DEFAULT_SPOON_GRAMS)
  updateState(state => {
    state.spoonGrams[key] = Math.round(value * 10) / 10
  })
}

function togglePreference(cuisine) {
  if (getTastes().indexOf(cuisine) < 0) return
  updateState(state => {
    const index = state.preferredCuisines.indexOf(cuisine)
    if (index >= 0) state.preferredCuisines.splice(index, 1)
    else state.preferredCuisines.push(cuisine)
  })
}

function setRole(role) {
  updateState(state => {
    state.role = role === 'partner' ? 'partner' : 'me'
  })
}

function parseIngredients(input) {
  let parts = []
  if (Array.isArray(input)) {
    parts = input.map(item => {
      if (typeof item === 'string') return { name: item, qty: '适量' }
      return { name: item && item.name, qty: (item && item.qty) || '适量' }
    })
  } else {
    parts = String(input || '')
      .split(/[,，、\n]/)
      .map(part => part.trim())
      .filter(Boolean)
      .map(part => {
        const match = part.match(/^(.+?)\s+(\d+(?:\.\d+)?\s*(?:g|ml|克|毫升|个|根|瓣|勺|把|盒|只|条|杯|颗|片|朵|份)(\s*左右)?)$/i)
        if (match) return { name: match[1], qty: match[2] }
        return { name: part, qty: '适量' }
      })
  }
  return parts
    .map(item => ({
      name: normalizeName(item.name),
      qty: String(item.qty || '适量').trim() || '适量'
    }))
    .filter(item => item.name)
}

function addCustomDish(form, imagePath) {
  const name = normalizeName(form.name)
  if (!name) return null
  const cuisine = normalizeName(form.cuisine) || '未分类'
  if (getCuisines().indexOf(cuisine) < 0) addCustomCuisine(cuisine)
  const tags = normalizeTags(form.tags)
  const dish = {
    id: `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    name,
    cuisine,
    time: normalizeDishTime(form.time),
    desc: form.desc || '你添加的专属菜谱。',
    tags: tags.length ? tags : ['自定义'],
    ingredients: parseIngredients(form.ingredientList || form.ingredients),
    calories: normalizeDishCalories(form.calories),
    custom: true
  }
  updateState(state => {
    state.customDishes.unshift(dish)
    if (imagePath) state.dishImages[dish.id] = saveImage(imagePath)
  })
  return dish
}

function updateDish(id, form, imagePath) {
  const existing = getDish(id)
  if (!existing) return null
  const name = normalizeName(form.name) || existing.name
  const cuisine = normalizeName(form.cuisine) || existing.cuisine
  if (cuisine && getCuisines().indexOf(cuisine) < 0) addCustomCuisine(cuisine)
  const tags = form.tags !== undefined ? normalizeTags(form.tags) : existing.tags
  const updated = Object.assign({}, existing, {
    id,
    name,
    cuisine,
    time: normalizeDishTime(form.time || existing.time),
    desc: form.desc || existing.desc,
    tags,
    calories: form.calories !== undefined
      ? normalizeDishCalories(form.calories)
      : normalizeDishCalories(existing.calories),
    ingredients: parseIngredients(form.ingredientList || form.ingredients)
  })

  updateState(state => {
    const day = ensureDay(state)
    const selected = day.dishIds.indexOf(id) >= 0
    const wasDone = !!(day.status[id] && day.status[id].done)
    if (wasDone) restoreDish(state, day, id)
    if (existing.custom) {
      state.customDishes = (state.customDishes || []).map(dish => dish.id === id ? updated : dish)
    } else {
      state.dishOverrides[id] = Object.assign({}, updated, { custom: false })
    }
    if (wasDone) consumeDish(state, day, Object.assign({}, updated, { id }))
    if (imagePath) state.dishImages[id] = saveImage(imagePath)
  })
  return updated
}

function removeCustomDish(id) {
  updateState(state => {
    Object.keys(state.days).forEach(dayKey => {
      const day = state.days[dayKey]
      if (isObject(day) && (day.dishIds || []).indexOf(id) >= 0) {
        restoreDish(state, day, id)
      }
      if (isObject(day)) {
        day.dishIds = (day.dishIds || []).filter(item => item !== id)
        if (isObject(day.status)) delete day.status[id]
      }
    })
    state.customDishes = (state.customDishes || []).filter(dish => dish.id !== id)
    state.favorites = state.favorites.filter(item => item !== id)
    delete state.dishOverrides[id]
  })
}

function deleteDish(id) {
  if (!id || !getDish(id)) return false
  updateState(state => {
    Object.keys(state.days).forEach(dayKey => {
      const day = state.days[dayKey]
      if (isObject(day)) {
        restoreDish(state, day, id)
        day.dishIds = (day.dishIds || []).filter(item => item !== id)
        if (isObject(day.status)) delete day.status[id]
      }
    })
    const deleted = state.deletedDishIds || (state.deletedDishIds = [])
    if (deleted.indexOf(id) < 0) deleted.push(id)
    state.favorites = state.favorites.filter(item => item !== id)
    delete state.dishOverrides[id]
    delete state.dishImages[id]
  })
  return true
}

function restoreDishById(id) {
  updateState(state => {
    state.deletedDishIds = (state.deletedDishIds || []).filter(item => item !== id)
  })
}

function getDailyRecommendations(state, key) {
  const s = state || getState()
  const dayKey = key || todayKey()
  const pool = allDishes(s)
  const dayNumber = Number(dayKey.replace(/-/g, '')) || 1
  const start = dayNumber % pool.length
  const result = []
  for (let step = 0; step < Math.min(6, pool.length); step++) {
    result.push(Object.assign({}, pool[(start + step) % pool.length], { reason: '每日轮换' }))
  }
  return result
}

function hashId(id) {
  let hash = 0
  for (let index = 0; index < id.length; index++) {
    hash = (hash * 31 + id.charCodeAt(index)) % 1000
  }
  return hash
}

function getPersonalized(state, key) {
  const s = state || getState()
  const dayKey = key || todayKey()
  const summary = getSummary(s, dayKey)
  const pool = allDishes(s).filter(dish => summary.ids.indexOf(dish.id) < 0)

  const scored = pool.map(dish => {
    let score = hashId(dish.id) % 3
    let reason = '换个口味试试'
    if (s.favorites.indexOf(dish.id) >= 0) {
      score += 8
      reason = '你收藏的菜'
    } else if (s.preferredCuisines.indexOf(dish.cuisine) >= 0) {
      score += 5
      reason = `偏爱${dish.cuisine}`
    } else if ((s.history[dish.id] || 0) >= 2) {
      score += 4
      reason = '你常点的菜'
    }
    score += Math.min(s.history[dish.id] || 0, 5)
    const missing = (dish.ingredients || []).filter(ing => {
      const item = summary.ingredientMap[normalizeName(ing.name)]
      if (item) return item.need
      return !isHave(s, ing.name)
    }).length
    if (missing <= 1) {
      score += 3
      if (reason === '换个口味试试') reason = '家里食材基本齐全'
    }
    if (String(dish.time).indexOf('分钟') >= 0) {
      const minutes = parseInt(dish.time, 10)
      if (!isNaN(minutes) && minutes <= 20) score += 1
    }
    return Object.assign({}, dish, { reason, score })
  })

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, 6)
}

function buyerLabel(buyer) {
  if (buyer === 'me') return '我来买'
  if (buyer === 'partner') return '爱人买'
  return '待安排'
}

function buildShareText(state, key) {
  const s = state || getState()
  const dayKey = key || todayKey()
  const summary = getSummary(s, dayKey)
  const shopping = getShoppingItems(s, dayKey)
  const lines = []
  lines.push(`【今晚菜单 · ${dateLabel(dayKey)}】`)
  lines.push(summary.dishes.length ? summary.dishes.map(dish => `· ${dish.name}`).join('\n') : '· 还没点菜')
  lines.push('')
  if (shopping.items.length) {
    lines.push(`还缺 ${shopping.items.length} 样食材：`)
    shopping.items.forEach(item => {
      const qty = [item.qty, item.shortfallText].filter(Boolean).join('，')
      lines.push(`· ${item.name}${qty ? '（' + qty + '）' : ''} — ${buyerLabel(item.assigned)}`)
    })
  } else {
    lines.push(summary.dishes.length ? '食材都在家，不用买！' : '先点菜再看采购清单')
  }
  return lines.join('\n')
}

function addCalorieEntry(input) {
  const data = input || {}
  const name = String(data.name || '').trim()
  const calories = Math.round(Number(data.calories))
  if (!name) return { ok: false, message: '请填写菜名' }
  if (!calories || calories < 1 || calories > 5000) {
    return { ok: false, message: '热量请填写 1-5000 千卡' }
  }
  const dayKey = /^\d{4}-\d{2}-\d{2}$/.test(String(data.date || ''))
    ? String(data.date)
    : todayKey()
  const entry = {
    id: `cal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    calories,
    cuisine: String(data.cuisine || ''),
    source: 'extra',
    kind: 'extra',
    meal: MEAL_NAMES.indexOf(data.meal) >= 0 ? data.meal : '午餐',
    createdAt: new Date().toISOString(),
    date: dayKey
  }
  updateState(state => {
    if (!isObject(state.calorieEntries)) state.calorieEntries = {}
    if (!Array.isArray(state.calorieEntries[dayKey])) state.calorieEntries[dayKey] = []
    state.calorieEntries[dayKey].unshift(entry)
  })
  return { ok: true, id: entry.id, date: dayKey }
}

function removeCalorieEntry(dayKey, id) {
  const date = String(dayKey || '')
  const entryId = String(id || '')
  if (!date || !entryId) return false
  let removed = false
  updateState(state => {
    const list = state.calorieEntries && state.calorieEntries[date]
    if (!Array.isArray(list)) return
    const next = list.filter(item => item.id !== entryId)
    removed = next.length !== list.length
    if (next.length) state.calorieEntries[date] = next
    else delete state.calorieEntries[date]
  })
  return removed
}

function setCalorieSettings(goal, baseline) {
  const nextGoal = Math.round(Number(goal))
  const nextBaseline = Math.round(Number(baseline))
  if (!nextGoal || nextGoal < 800 || nextGoal > 5000) {
    return { ok: false, message: '每日目标请填写 800-5000 千卡' }
  }
  if (!nextBaseline || nextBaseline < 800 || nextBaseline > 6000) {
    return { ok: false, message: '日常基线请填写 800-6000 千卡' }
  }
  updateState(state => {
    state.calorieGoal = nextGoal
    state.calorieBaseline = nextBaseline
  })
  return { ok: true }
}

function markCalorieCelebrated(dayKey) {
  const key = dayKey || todayKey()
  updateState(state => {
    state.calorieCelebrated = key
  })
  return true
}

function resetAll() {
  saveState(defaultState())
  try {
    wx.setStorageSync(RESET_KEY, Date.now())
  } catch (e) {}
}

function replaceState(next) {
  saveState(normalizeState(next))
}

function decorateDish(dish, selected, reason) {
  const ingredients = dish.ingredients || []
  const names = ingredients.map(item => item.name)
  const preview = names.slice(0, 4).join(' · ') + (names.length > 4 ? ' …' : '')
  const calories = normalizeDishCalories(dish.calories)
  return Object.assign({}, dish, {
    calories,
    calorieText: calories > 0 ? `${calories} 千卡` : '热量待填',
    hasCalories: calories > 0,
    takeoutCalories: calories > 0 ? Math.round(calories * 1.32) : 0,
    selected: !!selected,
    reason: reason || '',
    ingredientPreview: preview,
    ingredientCount: ingredients.length
  })
}

module.exports = {
  STORAGE_KEY,
  RESET_KEY,
  CUISINES,
  todayKey,
  dateLabel,
  getState,
  saveState,
  getCuisines,
  addCustomCuisine,
  renameCuisine,
  deleteCuisine,
  restoreCuisine,
  getDeletedCuisines,
  getCuisineImages,
  setCuisineImage,
  getDishImages,
  setDishImage,
  getIngredientImages,
  setIngredientImage,
  getIngredientIcon,
  getAllIngredients,
  deleteIngredient,
  adjustIngredientAmount,
  getUnitStep,
  defaultUnitForIngredient,
  getCategories,
  addCustomCategory,
  renameCategory,
  deleteCategory,
  restoreCategory,
  getDeletedCategories,
  getUnits,
  addCustomUnit,
  hasIngredient,
  getTastes,
  addCustomTaste,
  clearAllData,
  setSpoonGrams,
  getSpoonGrams,
  saveImage,
  allDishes,
  getDish,
  normalizeDishCalories,
  getSummary,
  getShoppingItems,
  toggleDish,
  clearDay,
  markDishDone,
  undoDishDone,
  getDayStatus,
  roleLabel,
  isHave,
  getStockInfo,
  setIngredientAmount,
  setIngredientUnit,
  toggleIngredientHave,
  setHave,
  addCustomIngredient,
  updateIngredient,
  setBuyer,
  toggleBought,
  addExtra,
  removeExtra,
  toggleFavorite,
  togglePreference,
  setRole,
  addCustomDish,
  updateDish,
  removeCustomDish,
  deleteDish,
  restoreDishById,
  getDeletedDishes,
  getDailyRecommendations,
  getPersonalized,
  buildShareText,
  buyerLabel,
  addCalorieEntry,
  removeCalorieEntry,
  setCalorieSettings,
  markCalorieCelebrated,
  decorateDish,
  replaceState,
  resetAll
}
