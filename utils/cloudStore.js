const store = require('./store.js')
const cloud = require('./cloud.js')

const api = Object.assign({}, store)

const MUTATIONS = [
  'toggleDish',
  'clearDay',
  'markDishDone',
  'undoDishDone',
  'toggleIngredientHave',
  'setHave',
  'adjustIngredientAmount',
  'setIngredientAmount',
  'setIngredientUnit',
  'addCustomIngredient',
  'updateIngredient',
  'deleteIngredient',
  'setIngredientImage',
  'setBuyer',
  'toggleBought',
  'addExtra',
  'removeExtra',
  'toggleFavorite',
  'togglePreference',
  'addCustomCuisine',
  'renameCuisine',
  'deleteCuisine',
  'restoreCuisine',
  'setCuisineImage',
  'addCustomCategory',
  'renameCategory',
  'deleteCategory',
  'restoreCategory',
  'addCustomDish',
  'updateDish',
  'removeCustomDish',
  'deleteDish',
  'restoreDishById',
  'setDishImage',
  'addCustomUnit',
  'addCustomTaste',
  'setSpoonGrams',
  'addCalorieEntry',
  'removeCalorieEntry',
  'setCalorieSettings',
  'markCalorieCelebrated',
  'resetAll',
  'clearAllData'
]

MUTATIONS.forEach(name => {
  api[name] = function () {
    const args = Array.prototype.slice.call(arguments)
    const result = store[name].apply(store, args)

    cloud.pushMutation(name, args).then(res => {
      if (res && !res.ok && !res.skipped && res.code === 'CONFLICT') {
        wx.showToast({ title: res.message || '数据已更新，请稍后重试', icon: 'none' })
      }
    })

    return result
  }
})

api.setRole = function (role) {
  const normalized = role === 'partner' ? 'partner' : 'me'
  cloud.setLocalRole(normalized)
  return store.setRole(normalized)
}

api.cloud = cloud

module.exports = api
