const store = require('./store.js')

const DEFAULT_GOAL = 1700
const DEFAULT_BASELINE = 2000
const MEALS = ['早餐', '午餐', '晚餐', '加餐']
const TAKEOUT_FACTOR = 1.32

function number(value, fallback) {
  const n = Number(value)
  return isNaN(n) ? (fallback || 0) : n
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function pad(n) {
  return String(n).padStart(2, '0')
}

function dateKey(date) {
  const d = date || new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function addDays(date, days) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  next.setDate(next.getDate() + days)
  return next
}

function startOfWeek(date) {
  const day = (date.getDay() + 6) % 7
  return addDays(date, -day)
}

function shortDate(date) {
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

function weekdayLabel(date) {
  return ['日', '一', '二', '三', '四', '五', '六'][date.getDay()]
}

function normalizeCalories(value) {
  return Math.min(5000, Math.max(0, Math.round(number(value, 0))))
}

function takeoutCalories(calories) {
  return calories > 0 ? Math.round(calories * TAKEOUT_FACTOR) : 0
}

function compareTakeout(calories) {
  const takeout = takeoutCalories(calories)
  const savedTakeout = Math.max(takeout - calories, 0)
  return {
    takeout,
    savedTakeout,
    vsTakeoutText: calories > 0
      ? `外卖约 ${takeout} 千卡，少 ${savedTakeout} 千卡`
      : ''
  }
}

function getDishEntries(state, key) {
  const s = state || {}
  const dayKey = key || dateKey()
  const day = s.days && s.days[dayKey]
  const ids = day && Array.isArray(day.dishIds) ? day.dishIds : []
  return ids.map(id => store.getDish(id, s)).filter(Boolean).map(dish => {
    const calories = normalizeCalories(dish.calories)
    return Object.assign({
      id: `dish_${dayKey}_${dish.id}`,
      dishId: dish.id,
      name: dish.name,
      cuisine: dish.cuisine || '',
      meal: '菜谱',
      kind: 'dish',
      sourceLabel: '菜谱',
      calories,
      calorieText: calories > 0 ? `${calories} 千卡` : '热量待填',
      hasCalories: calories > 0,
      date: dayKey
    }, compareTakeout(calories))
  })
}

function getExtraEntries(state, key) {
  const entries = state && state.calorieEntries && state.calorieEntries[key]
  if (!Array.isArray(entries)) return []
  return entries
    .filter(item => item && item.name)
    .map(item => {
      const calories = normalizeCalories(item.calories)
      return Object.assign({}, item, {
        calories,
        date: key,
        meal: MEALS.indexOf(item.meal) >= 0 ? item.meal : '加餐',
        kind: 'extra',
        sourceLabel: '额外'
      })
    })
}

function getEntries(state, key) {
  const dayKey = key || dateKey()
  return getDishEntries(state, dayKey).concat(getExtraEntries(state, dayKey))
}

function compareEntry(entry) {
  return compareTakeout(normalizeCalories(entry && entry.calories))
}

function getDayStats(state, key) {
  const s = state || {}
  const dayKey = key || dateKey()
  const goal = clamp(Math.round(number(s.calorieGoal, DEFAULT_GOAL)), 800, 5000)
  const baseline = clamp(Math.round(number(s.calorieBaseline, DEFAULT_BASELINE)), 800, 6000)
  const dishEntries = getDishEntries(s, dayKey)
  const extraEntries = getExtraEntries(s, dayKey)
  const entries = dishEntries.concat(extraEntries)
  const total = entries.reduce((sum, item) => sum + item.calories, 0)
  const hasEntries = entries.length > 0
  const missingCalories = dishEntries.filter(item => !item.hasCalories).length
  const saved = hasEntries ? baseline - total : 0
  const savedAbs = Math.abs(saved)
  const remaining = goal - total
  const over = total > goal

  let compareText = '今天还没点菜，去菜谱页选几道'
  if (missingCalories > 0) {
    compareText = `已选 ${dishEntries.length} 道菜，${missingCalories} 道还没填热量`
  } else if (hasEntries) {
    compareText = saved >= 0
      ? `比日常基线少 ${saved} 千卡`
      : `比日常基线多 ${savedAbs} 千卡`
  }

  let badgeText = `目标 ${goal} 千卡`
  if (missingCalories > 0) {
    badgeText = `还有 ${missingCalories} 道待填热量`
  } else if (hasEntries) {
    badgeText = over ? `超出目标 ${total - goal} 千卡` : `还可吃 ${Math.max(remaining, 0)} 千卡`
  }

  return {
    key: dayKey,
    entries,
    dishEntries,
    extraEntries,
    total,
    goal,
    baseline,
    remaining,
    over,
    percent: goal > 0 ? clamp(Math.round(total / goal * 100), 0, 100) : 0,
    hasEntries,
    hasDishes: dishEntries.length > 0,
    missingCalories,
    saved,
    savedAbs,
    compareText,
    badgeText,
    badgeClass: hasEntries && over ? 'over' : 'ok'
  }
}

function getReport(state, type, refDate) {
  const s = state || {}
  const now = refDate ? new Date(refDate) : new Date()
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const start = type === 'month'
    ? new Date(end.getFullYear(), end.getMonth(), 1)
    : startOfWeek(end)
  const goal = clamp(Math.round(number(s.calorieGoal, DEFAULT_GOAL)), 800, 5000)
  const baseline = clamp(Math.round(number(s.calorieBaseline, DEFAULT_BASELINE)), 800, 6000)
  const days = []
  const dishMap = {}
  let total = 0
  let recordedDays = 0
  let targetHitDays = 0
  let overDays = 0
  let best = null

  for (let cursor = new Date(start); cursor <= end; cursor = addDays(cursor, 1)) {
    const key = dateKey(cursor)
    const stats = getDayStats(s, key)
    const recorded = stats.total > 0
    if (recorded) {
      total += stats.total
      recordedDays += 1
      if (stats.total <= goal) targetHitDays += 1
      else overDays += 1
      if (!best || stats.total < best.total) {
        best = { key, total: stats.total, label: shortDate(cursor) }
      }
      stats.dishEntries.forEach(item => {
        if (!dishMap[item.name]) dishMap[item.name] = { count: 0, total: 0 }
        dishMap[item.name].count += 1
        dishMap[item.name].total += item.calories
      })
    }
    days.push({
      key,
      label: shortDate(cursor),
      total: stats.total,
      recorded
    })
  }

  const avg = recordedDays ? Math.round(total / recordedDays) : 0
  const saved = recordedDays ? Math.round(baseline * recordedDays - total) : 0
  const saveAbs = Math.abs(saved)
  let topDish = ''
  Object.keys(dishMap).forEach(name => {
    if (!topDish) {
      topDish = name
      return
    }
    const current = dishMap[name]
    const bestDish = dishMap[topDish]
    if (current.count > bestDish.count || (current.count === bestDish.count && current.total > bestDish.total)) {
      topDish = name
    }
  })

  return {
    type,
    label: type === 'month' ? '本月' : '本周',
    rangeText: shortDate(start) + (start.getTime() === end.getTime() ? '' : ' - ' + shortDate(end)),
    total,
    avg,
    saved,
    saveAbs,
    savedText: recordedDays
      ? (saved >= 0 ? `少摄入 ${saved} 千卡` : `多摄入 ${saveAbs} 千卡`)
      : '暂无记录',
    recordedDays,
    targetHitDays,
    overDays,
    bestDayLabel: best ? best.label : '',
    bestDayValue: best ? best.total : 0,
    topDish,
    isEmpty: recordedDays === 0,
    days
  }
}

function getWeekChart(state, refDate) {
  const now = refDate ? new Date(refDate) : new Date()
  const today = dateKey(now)
  const bars = []
  for (let i = 6; i >= 0; i -= 1) {
    const date = addDays(now, -i)
    const key = dateKey(date)
    const stats = getDayStats(state, key)
    bars.push({
      key,
      label: weekdayLabel(date),
      value: stats.total,
      valueText: stats.total ? String(stats.total) : '',
      isToday: key === today
    })
  }
  const goal = clamp(Math.round(number(state && state.calorieGoal, DEFAULT_GOAL)), 800, 5000)
  const max = Math.max(goal, bars.reduce((m, item) => Math.max(m, item.value), 0), 1)
  bars.forEach(item => {
    item.height = Math.max(4, Math.round(item.value / max * 100))
  })
  return {
    bars,
    goalLine: clamp(Math.round(goal / max * 100), 6, 96),
    goal
  }
}

module.exports = {
  DEFAULT_GOAL,
  DEFAULT_BASELINE,
  MEALS,
  dateKey,
  shortDate,
  getDayStats,
  getReport,
  getWeekChart,
  getEntries,
  getDishEntries,
  getExtraEntries,
  normalizeCalories,
  takeoutCalories,
  compareEntry
}
