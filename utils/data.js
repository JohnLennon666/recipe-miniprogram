const CUISINES = ['家常菜', '川菜', '粤菜', '湘菜', '江浙菜', '汤羹', '轻食', '早餐']

const CATEGORY_ORDER = ['蔬菜菌菇', '肉蛋水产', '豆制品', '主食', '调味料', '其他']

const INGREDIENT_CATEGORIES = {
  番茄: '蔬菜菌菇', 葱: '蔬菜菌菇', 姜: '蔬菜菌菇', 蒜: '蔬菜菌菇', 青蒜: '蔬菜菌菇',
  豆芽: '蔬菜菌菇', 青椒: '蔬菜菌菇', 红椒: '蔬菜菌菇', 洋葱: '蔬菜菌菇', 冬瓜: '蔬菜菌菇',
  西兰花: '蔬菜菌菇', 生菜: '蔬菜菌菇', 圣女果: '蔬菜菌菇', 青菜: '蔬菜菌菇',
  香菇: '蔬菜菌菇', 金针菇: '蔬菜菌菇',
  鸡蛋: '肉蛋水产', 猪肋排: '肉蛋水产', 排骨: '肉蛋水产', 牛肉末: '肉蛋水产',
  草鱼: '肉蛋水产', 鱼头: '肉蛋水产', 鸡胸肉: '肉蛋水产', 五花肉: '肉蛋水产',
  三黄鸡: '肉蛋水产', 鲈鱼: '肉蛋水产', 虾仁: '肉蛋水产', 黄牛肉: '肉蛋水产',
  牛腩: '肉蛋水产', 鸡腿: '肉蛋水产', 腊肠: '肉蛋水产', 腊肉: '肉蛋水产', 猪油: '肉蛋水产',
  嫩豆腐: '豆制品',
  大米: '主食', 面条: '主食', 面粉: '主食', 藜麦: '主食', 花生米: '主食',
  盐: '调味料', 白糖: '调味料', 冰糖: '调味料', 生抽: '调味料', 老抽: '调味料',
  料酒: '调味料', 醋: '调味料', 香油: '调味料', 蒸鱼豉油: '调味料', 郫县豆瓣: '调味料',
  豆瓣酱: '调味料', 豆豉: '调味料', 剁椒: '调味料', 干辣椒: '调味料', 花椒: '调味料',
  花椒粉: '调味料', 甜面酱: '调味料', 橄榄油: '调味料', 黑胡椒: '调味料',
  食用油: '调味料', 龙井茶叶: '调味料',
  牛油果: '其他'
}

const SEED_INVENTORY = [
  '鸡蛋', '盐', '食用油', '生抽', '葱', '姜', '蒜', '大米',
  '白糖', '料酒', '醋', '香油', '老抽'
]

const i = (name, qty) => ({ name, qty })

const BUILTIN_DISHES = [
  {
    id: 'fanqiechaodan', name: '番茄炒蛋', cuisine: '家常菜', time: '15 分钟',
    desc: '酸甜下饭，家里常备食材就能做。', tags: ['快手', '下饭'],
    ingredients: [i('番茄', '2 个'), i('鸡蛋', '3 个'), i('葱', '1 根'), i('盐', '少许'), i('白糖', '少许')]
  },
  {
    id: 'hongshaopaigu', name: '红烧排骨', cuisine: '家常菜', time: '50 分钟',
    desc: '周末硬菜，色泽红亮。', tags: ['硬菜', '宴客'],
    ingredients: [i('猪肋排', '500 g'), i('姜', '4 片'), i('蒜', '3 瓣'), i('生抽', '2 勺'), i('老抽', '1 勺'), i('料酒', '2 勺'), i('冰糖', '20 g')]
  },
  {
    id: 'mapodoufu', name: '麻婆豆腐', cuisine: '川菜', time: '25 分钟',
    desc: '麻辣鲜香，米饭杀手。', tags: ['麻辣', '下饭'],
    ingredients: [i('嫩豆腐', '1 盒'), i('牛肉末', '100 g'), i('豆瓣酱', '1 勺'), i('花椒粉', '少许'), i('葱', '1 根'), i('蒜', '3 瓣')]
  },
  {
    id: 'shuizhuyu', name: '水煮鱼', cuisine: '川菜', time: '45 分钟',
    desc: '热油一泼，香气扑鼻。', tags: ['麻辣', '硬菜'],
    ingredients: [i('草鱼', '1 条'), i('豆芽', '300 g'), i('郫县豆瓣', '2 勺'), i('干辣椒', '10 个'), i('花椒', '1 把'), i('姜', '5 片'), i('蒜', '5 瓣')]
  },
  {
    id: 'gongbaojiding', name: '宫保鸡丁', cuisine: '川菜', time: '30 分钟',
    desc: '酸甜微辣，花生香脆。', tags: ['下饭', '经典'],
    ingredients: [i('鸡胸肉', '300 g'), i('花生米', '80 g'), i('干辣椒', '6 个'), i('葱', '2 根'), i('生抽', '2 勺'), i('醋', '1 勺'), i('白糖', '1 勺')]
  },
  {
    id: 'huiguorou', name: '回锅肉', cuisine: '川菜', time: '35 分钟',
    desc: '灯盏窝，蒜香浓郁。', tags: ['下饭', '经典'],
    ingredients: [i('五花肉', '400 g'), i('青蒜', '3 根'), i('豆瓣酱', '2 勺'), i('豆豉', '1 勺'), i('姜', '3 片')]
  },
  {
    id: 'baiqieji', name: '白切鸡', cuisine: '粤菜', time: '40 分钟',
    desc: '皮爽肉滑，蘸姜葱蓉。', tags: ['清淡', '宴客'],
    ingredients: [i('三黄鸡', '1 只'), i('姜', '4 片'), i('葱', '3 根'), i('生抽', '3 勺'), i('香油', '少许')]
  },
  {
    id: 'qingzhengluyu', name: '清蒸鲈鱼', cuisine: '粤菜', time: '25 分钟',
    desc: '鲜嫩少油，蒸鱼豉油提味。', tags: ['清淡', '快手'],
    ingredients: [i('鲈鱼', '1 条'), i('姜', '5 片'), i('葱', '3 根'), i('蒸鱼豉油', '3 勺'), i('食用油', '2 勺')]
  },
  {
    id: 'xiarenhuadan', name: '虾仁滑蛋', cuisine: '粤菜', time: '20 分钟',
    desc: '滑嫩鲜甜，老少皆宜。', tags: ['快手', '清淡'],
    ingredients: [i('虾仁', '200 g'), i('鸡蛋', '4 个'), i('葱', '1 根'), i('盐', '少许'), i('料酒', '1 勺')]
  },
  {
    id: 'baizaifan', name: '腊味煲仔饭', cuisine: '粤菜', time: '45 分钟',
    desc: '锅巴焦香，腊味油润。', tags: ['主食', '一人食'],
    ingredients: [i('大米', '2 杯'), i('腊肠', '2 根'), i('腊肉', '100 g'), i('青菜', '1 把'), i('生抽', '2 勺'), i('香油', '少许')]
  },
  {
    id: 'duojiaoyutou', name: '剁椒鱼头', cuisine: '湘菜', time: '35 分钟',
    desc: '鲜辣开胃，下饭神器。', tags: ['香辣', '硬菜'],
    ingredients: [i('鱼头', '1 个'), i('剁椒', '3 勺'), i('姜', '5 片'), i('蒜', '5 瓣'), i('葱', '2 根'), i('料酒', '2 勺')]
  },
  {
    id: 'xiaochaoniurou', name: '小炒黄牛肉', cuisine: '湘菜', time: '25 分钟',
    desc: '猛火快炒，锅气十足。', tags: ['香辣', '下饭'],
    ingredients: [i('黄牛肉', '300 g'), i('青椒', '3 个'), i('红椒', '2 个'), i('蒜', '5 瓣'), i('生抽', '2 勺'), i('料酒', '1 勺')]
  },
  {
    id: 'lajiaochaorou', name: '辣椒炒肉', cuisine: '湘菜', time: '20 分钟',
    desc: '家常湘味，简单又过瘾。', tags: ['香辣', '快手'],
    ingredients: [i('五花肉', '300 g'), i('青椒', '4 个'), i('蒜', '4 瓣'), i('生抽', '2 勺'), i('豆豉', '1 勺')]
  },
  {
    id: 'xihucuoyu', name: '西湖醋鱼', cuisine: '江浙菜', time: '35 分钟',
    desc: '酸甜鲜嫩，江南经典。', tags: ['酸甜', '经典'],
    ingredients: [i('草鱼', '1 条'), i('醋', '4 勺'), i('白糖', '3 勺'), i('姜', '4 片'), i('生抽', '1 勺')]
  },
  {
    id: 'hongshaorou', name: '红烧肉', cuisine: '江浙菜', time: '60 分钟',
    desc: '肥而不腻，入口即化。', tags: ['硬菜', '宴客'],
    ingredients: [i('五花肉', '500 g'), i('姜', '5 片'), i('冰糖', '30 g'), i('生抽', '3 勺'), i('老抽', '1 勺'), i('料酒', '3 勺')]
  },
  {
    id: 'longjingxiaren', name: '龙井虾仁', cuisine: '江浙菜', time: '25 分钟',
    desc: '茶香清雅，虾仁弹嫩。', tags: ['清淡', '宴客'],
    ingredients: [i('虾仁', '250 g'), i('龙井茶叶', '1 小把'), i('鸡蛋', '1 个'), i('料酒', '1 勺'), i('盐', '少许')]
  },
  {
    id: 'dongguapaigutang', name: '冬瓜排骨汤', cuisine: '汤羹', time: '50 分钟',
    desc: '清润解腻，适合晚餐。', tags: ['清淡', '暖胃'],
    ingredients: [i('排骨', '400 g'), i('冬瓜', '500 g'), i('姜', '4 片'), i('盐', '少许')]
  },
  {
    id: 'fanqieniunanitang', name: '番茄牛腩汤', cuisine: '汤羹', time: '70 分钟',
    desc: '酸甜浓郁，汤汁拌饭一绝。', tags: ['暖胃', '硬菜'],
    ingredients: [i('牛腩', '500 g'), i('番茄', '3 个'), i('洋葱', '1 个'), i('姜', '4 片'), i('盐', '少许')]
  },
  {
    id: 'jigutang', name: '菌菇鸡汤', cuisine: '汤羹', time: '55 分钟',
    desc: '鲜味来自菌菇，无需过多调料。', tags: ['清淡', '暖胃'],
    ingredients: [i('鸡腿', '3 个'), i('香菇', '6 朵'), i('金针菇', '1 把'), i('姜', '4 片'), i('盐', '少许')]
  },
  {
    id: 'suanrongxilanhua', name: '蒜蓉西兰花', cuisine: '轻食', time: '12 分钟',
    desc: '脆嫩清爽，补充蔬菜。', tags: ['快手', '清淡'],
    ingredients: [i('西兰花', '1 颗'), i('蒜', '5 瓣'), i('盐', '少许'), i('食用油', '1 勺')]
  },
  {
    id: 'niuyougujidan', name: '牛油果鸡蛋沙拉', cuisine: '轻食', time: '15 分钟',
    desc: '饱腹低负担，午餐刚好。', tags: ['轻食', '快手'],
    ingredients: [i('牛油果', '1 个'), i('鸡蛋', '2 个'), i('生菜', '1 把'), i('圣女果', '8 个'), i('橄榄油', '1 勺'), i('黑胡椒', '少许')]
  },
  {
    id: 'jixiongliquan', name: '鸡胸藜麦碗', cuisine: '轻食', time: '30 分钟',
    desc: '高蛋白组合，健身日首选。', tags: ['轻食', '高蛋白'],
    ingredients: [i('鸡胸肉', '250 g'), i('藜麦', '100 g'), i('生菜', '1 把'), i('圣女果', '8 个'), i('橄榄油', '1 勺')]
  },
  {
    id: 'yangchunmian', name: '阳春面', cuisine: '早餐', time: '10 分钟',
    desc: '一碗热汤面，简单又舒服。', tags: ['快手', '主食'],
    ingredients: [i('面条', '1 把'), i('葱', '2 根'), i('生抽', '2 勺'), i('猪油', '1 勺'), i('盐', '少许')]
  },
  {
    id: 'jiguanbing', name: '鸡蛋灌饼', cuisine: '早餐', time: '20 分钟',
    desc: '外酥里嫩，边做边吃。', tags: ['早餐', '主食'],
    ingredients: [i('面粉', '150 g'), i('鸡蛋', '2 个'), i('生菜', '3 片'), i('甜面酱', '2 勺'), i('食用油', '2 勺')]
  }
]

const DISH_CALORIES = {
  fanqiechaodan: 320,
  hongshaopaigu: 680,
  mapodoufu: 420,
  shuizhuyu: 760,
  gongbaojiding: 520,
  huiguorou: 650,
  baiqieji: 560,
  qingzhengluyu: 360,
  xiarenhuadan: 320,
  baizaifan: 780,
  duojiaoyutou: 520,
  xiaochaoniurou: 480,
  lajiaochaorou: 540,
  xihucuoyu: 420,
  hongshaorou: 720,
  longjingxiaren: 380,
  dongguapaigutang: 220,
  fanqieniunanitang: 320,
  jigutang: 260,
  suanrongxilanhua: 140,
  niuyougujidan: 320,
  jixiongliquan: 420,
  yangchunmian: 380,
  jiguanbing: 350
}

BUILTIN_DISHES.forEach(dish => {
  dish.calories = DISH_CALORIES[dish.id] || 400
})

const UNITS = ['个', '根', '瓣', '片', '勺', '把', '盒', '只', '条', '杯', '朵', 'g', 'ml', '份']

const CATEGORY_ICONS = {
  蔬菜菌菇: '/assets/ingredients/vegetable.png',
  肉蛋水产: '/assets/ingredients/meat.png',
  豆制品: '/assets/ingredients/bean.png',
  主食: '/assets/ingredients/staple.png',
  调味料: '/assets/ingredients/seasoning.png',
  其他: '/assets/ingredients/other.png'
}

const INGREDIENT_ICONS = {
  鸡蛋: '/assets/ingredients/egg.png',
  番茄: '/assets/ingredients/tomato.png',
  葱: '/assets/ingredients/scallion.png',
  蒜: '/assets/ingredients/garlic.png',
  盐: '/assets/ingredients/salt.png',
  白糖: '/assets/ingredients/sugar.png',
  大米: '/assets/ingredients/rice.png',
  姜: '/assets/ingredients/ginger.png',
  食用油: '/assets/ingredients/oil.png',
  生抽: '/assets/ingredients/soy.png'
}

const DEFAULT_SPOON_GRAMS = 5

const SPOON_GRAMS = {
  盐: 5,
  白糖: 4,
  冰糖: 8,
  食用油: 10,
  生抽: 10,
  老抽: 10,
  料酒: 10,
  醋: 10,
  香油: 8,
  豆瓣酱: 15,
  郫县豆瓣: 15,
  豆豉: 10,
  剁椒: 15,
  甜面酱: 15,
  蒸鱼豉油: 10,
  橄榄油: 10,
  黑胡椒: 2,
  花椒粉: 2,
  花椒: 3
}

const SEED_STOCK = {
  鸡蛋: { amount: 6, unit: '个' },
  盐: { amount: 100, unit: 'g' },
  食用油: { amount: 400, unit: 'g' },
  生抽: { amount: 300, unit: 'g' },
  葱: { amount: 5, unit: '根' },
  姜: { amount: 20, unit: '片' },
  蒜: { amount: 20, unit: '瓣' },
  大米: { amount: 10, unit: '杯' },
  白糖: { amount: 80, unit: 'g' },
  料酒: { amount: 300, unit: 'g' },
  醋: { amount: 200, unit: 'g' },
  香油: { amount: 100, unit: 'g' },
  老抽: { amount: 150, unit: 'g' }
}

function guessCategory(name) {
  return INGREDIENT_CATEGORIES[name] || '其他'
}

module.exports = {
  CUISINES,
  CATEGORY_ORDER,
  SEED_INVENTORY,
  SEED_STOCK,
  DEFAULT_SPOON_GRAMS,
  SPOON_GRAMS,
  UNITS,
  CATEGORY_ICONS,
  INGREDIENT_ICONS,
  BUILTIN_DISHES,
  guessCategory
}
