// Pitasan Farm Fresh Groceries — Store Catalog, Helpers, Delivery Rates & Recipes (Pure ES Module JS)

export const PRIMARY_ADMIN_EMAIL = 'sanchez.zairagrace.sabado@gmail.com';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeImageUrl(url, fallback = './assets/extracted/veg-talong.png') {
  const s = String(url ?? '').trim();
  if (!s) return fallback;
  if (
    s.startsWith('./assets/') ||
    s.startsWith('/assets/') ||
    s.startsWith('data:image/') ||
    s.startsWith('https://') ||
    s.startsWith('http://')
  ) {
    return s;
  }
  return fallback;
}

export function normalizePhoneNumber(raw) {
  return String(raw ?? '').trim().replace(/\s+/g, ' ');
}

export function validatePhoneNumber(raw) {
  const clean = normalizePhoneNumber(raw);
  const digits = clean.replace(/\D/g, '');
  if (!clean) {
    return {
      ok: false,
      clean: '',
      error: 'Contact number is required so the delivery person can contact you.',
    };
  }
  if (
    clean.length < 7 ||
    clean.length > 20 ||
    digits.length < 7 ||
    !/^[0-9+\-() ]+$/.test(clean)
  ) {
    return {
      ok: false,
      clean,
      error: 'Please enter a valid contact number (7–20 digits, e.g. 0917 123 4567).',
    };
  }
  return { ok: true, clean, error: null };
}

export function formatPeso(num) {
  const n = Number(num || 0);
  if (n > 0 && n < 10) return ` ${n.toFixed(2)}`;
  return n.toFixed(2);
}

export const DELIVERY_AREAS = [
  {
    key: 'victoria-tarlac',
    name: 'Victoria, Tarlac',
    startingPoint: 'Victoria town area',
    defaultCity: 'Victoria',
    defaultProvince: 'Tarlac',
    tiers: [
      { id: '0-3', rangeLabel: '0–3 km', minKm: 0, maxKm: 3, fee: 40 },
      { id: '4-6', rangeLabel: '4–6 km', minKm: 4, maxKm: 6, fee: 50 },
      { id: '7-10', rangeLabel: '7–10 km', minKm: 7, maxKm: 10, fee: 70 },
      { id: '11-15', rangeLabel: '11–15 km', minKm: 11, maxKm: 15, fee: 90 },
      { id: '16-20', rangeLabel: '16–20 km', minKm: 16, maxKm: 20, fee: 110 },
    ],
  },
  {
    key: 'batangas',
    name: 'Tanauan, Batangas',
    startingPoint: 'Tanauan city area',
    defaultCity: 'Tanauan City',
    defaultProvince: 'Batangas',
    tiers: [
      { id: '0-3', rangeLabel: '0–3 km', minKm: 0, maxKm: 3, fee: 40 },
      { id: '4-6', rangeLabel: '4–6 km', minKm: 4, maxKm: 6, fee: 50 },
      { id: '7-10', rangeLabel: '7–10 km', minKm: 7, maxKm: 10, fee: 70 },
      { id: '11-15', rangeLabel: '11–15 km', minKm: 11, maxKm: 15, fee: 90 },
      { id: '16-20', rangeLabel: '16–20 km', minKm: 16, maxKm: 20, fee: 110 },
    ],
  },
  {
    key: 'quezon-city',
    name: 'Quezon City',
    startingPoint: 'Commonwealth, Quezon City',
    defaultCity: 'Quezon City',
    defaultProvince: 'Metro Manila',
    tiers: [
      { id: '0-3', rangeLabel: '0–3 km', minKm: 0, maxKm: 3, fee: 50 },
      { id: '4-6', rangeLabel: '4–6 km', minKm: 4, maxKm: 6, fee: 60 },
      { id: '7-10', rangeLabel: '7–10 km', minKm: 7, maxKm: 10, fee: 80 },
      { id: '11-15', rangeLabel: '11–15 km', minKm: 11, maxKm: 15, fee: 100 },
      { id: '16-20', rangeLabel: '16–20 km', minKm: 16, maxKm: 20, fee: 120 },
      { id: '21-25', rangeLabel: '21–25 km', minKm: 21, maxKm: 25, fee: 140 },
    ],
  },
  {
    key: 'general-luna',
    name: 'General Luna, Quezon Province',
    startingPoint: 'General Luna town area',
    defaultCity: 'General Luna',
    defaultProvince: 'Quezon Province',
    tiers: [
      { id: '0-3', rangeLabel: '0–3 km', minKm: 0, maxKm: 3, fee: 40 },
      { id: '4-6', rangeLabel: '4–6 km', minKm: 4, maxKm: 6, fee: 50 },
      { id: '7-10', rangeLabel: '7–10 km', minKm: 7, maxKm: 10, fee: 70 },
      { id: '11-15', rangeLabel: '11–15 km', minKm: 11, maxKm: 15, fee: 90 },
      { id: '16-20', rangeLabel: '16–20 km', minKm: 16, maxKm: 20, fee: 110 },
    ],
  },
];

export function getDeliveryAreaConfig(key) {
  return DELIVERY_AREAS.find((a) => a.key === key) || DELIVERY_AREAS[0];
}

export function detectDeliveryAreaFromText(city = '', province = '') {
  const combined = `${city} ${province}`.toLowerCase();
  if (combined.includes('victoria') || combined.includes('tarlac')) return 'victoria-tarlac';
  if (combined.includes('tanauan') || combined.includes('batangas')) return 'batangas';
  if (
    combined.includes('quezon city') ||
    combined.includes('commonwealth') ||
    combined.includes('metro manila') ||
    combined.includes('qc')
  ) {
    return 'quezon-city';
  }
  if (
    combined.includes('general luna') ||
    combined.includes('quezon province') ||
    combined.includes('quezon')
  ) {
    return 'general-luna';
  }
  return null;
}

export const LOCATION_OPTIONS = [
  { key: 'victoria-tarlac', label: 'Victoria, Tarlac' },
  { key: 'batangas', label: 'Tanauan, Batangas' },
  { key: 'quezon-city', label: 'Quezon City, Metro Manila' },
  { key: 'general-luna', label: 'General Luna, Quezon Province' },
];

export function resolveLocationKey(raw) {
  const q = String(raw || '').trim().toLowerCase();
  if (!q) return null;
  if (q.includes('victoria') || q.includes('tarlac')) return 'victoria-tarlac';
  if (q.includes('batangas') || q.includes('tanauan')) return 'batangas';
  if (q.includes('quezon city') || q === 'qc' || q.includes(' qc') || q.includes('qc ')) {
    return 'quezon-city';
  }
  if (q.includes('general luna') || q.includes('quezon province') || q.includes('quezon')) {
    return 'general-luna';
  }
  return null;
}

export const CORE_VEGETABLES_ORDER = [
  'Kangkong',
  'Repolyo',
  'Pechay',
  'Lettuce',
  'Carrots',
  'Labanos',
  'Talong',
  'Ampalaya',
  'Kamote',
  'Bawang',
  'Sibuyas',
  'Kamatis',
];

export const LOCATION_POPULAR_LISTS = {
  'victoria-tarlac': {
    label: 'Victoria, Tarlac',
    vegetables: ['Talong', 'Kamatis', 'Ampalaya', 'Pechay', 'Repolyo', 'Labanos', 'Bawang', 'Sibuyas', 'Carrots'],
  },
  batangas: {
    label: 'Batangas',
    vegetables: [
      'Ampalaya', 'Talong', 'Sitaw', 'Kamatis', 'Okra', 'Kalabasa', 'Pechay', 'Kangkong',
      'Sayote', 'Repolyo', 'Patatas', 'Carrots', 'Labanos', 'Upo', 'Baguio Beans', 'Malunggay',
      'Mustasa', 'Sibuyas', 'Bawang', 'Luya', 'Pipino', 'Siling Haba', 'Sili Labuyo', 'Gabi',
      'Patola', 'Alugbati', 'Kulitis', 'Talbos ng Kamote', 'Spring Onion', 'Lettuce',
    ],
  },
  'quezon-city': {
    label: 'Quezon City (QC)',
    vegetables: [
      'Ampalaya', 'Talong', 'Sitaw', 'Kamatis', 'Okra', 'Kalabasa', 'Pechay', 'Kangkong',
      'Sayote', 'Repolyo', 'Patatas', 'Carrots', 'Labanos', 'Upo', 'Baguio Beans', 'Malunggay',
      'Mustasa', 'Sibuyas', 'Bawang', 'Luya', 'Pipino', 'Siling Haba', 'Sili Labuyo', 'Gabi',
      'Patola', 'Alugbati', 'Talbos ng Kamote', 'Lettuce', 'Broccoli', 'Cauliflower',
      'Bell Pepper', 'Celery', 'Spring Onion', 'Leeks', 'Kinchay', 'Corn',
    ],
  },
  'general-luna': {
    label: 'General Luna, Quezon Province',
    vegetables: [
      'Talong', 'Ampalaya', 'Sitaw', 'Kamatis', 'Okra', 'Kalabasa', 'Pechay', 'Kangkong',
      'Sayote', 'Repolyo', 'Patatas', 'Carrots', 'Labanos', 'Upo', 'Baguio Beans', 'Malunggay',
      'Mustasa', 'Sibuyas', 'Bawang', 'Luya', 'Pipino', 'Siling Haba', 'Sili Labuyo', 'Gabi',
      'Patola', 'Alugbati', 'Talbos ng Kamote', 'Mais', 'Kamote', 'Mani', 'Puso ng Saging',
      'Dahon ng Sili', 'Dahon ng Gabi', 'Spring Onion', 'Kinchay',
    ],
    extraCrops: ['Pinya', 'Saging', 'Buko'],
  },
};

function makeVeg(name, price, image, unit, popularityDefaultRank, options = {}) {
  return {
    id: options.id || `veg-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name,
    displayLabel: name,
    price,
    image,
    unit,
    category: options.category || 'veggie',
    description: `Farm-fresh ${name} sourced directly from local partner growers.`,
    popularityDefaultRank,
    isLocalExtraCrop: Boolean(options.isLocalExtraCrop),
  };
}

export const ALL_VEGETABLE_ITEMS = [
  makeVeg('Kangkong', 10.0, './assets/extracted/veg-kangkong.png', 'per bundle', 4),
  makeVeg('Repolyo', 75.0, './assets/extracted/veg-repolyo.png', 'per head', 12),
  makeVeg('Pechay', 24.0, './assets/extracted/veg-pechay.png', 'per bundle', 5),
  makeVeg('Lettuce', 40.0, './assets/extracted/veg-lettuce.png', 'per head', 11),
  makeVeg('Carrots', 16.0, './assets/extracted/veg-carrots.png', 'per pack', 8),
  makeVeg('Labanos', 20.0, './assets/extracted/veg-labanos.png', 'per bundle', 9),
  makeVeg('Talong', 17.0, './assets/extracted/veg-talong.png', 'per pack', 1),
  makeVeg('Ampalaya', 22.0, './assets/extracted/veg-ampalaya.png', 'per pack', 3),
  makeVeg('Kamote', 13.0, './assets/extracted/veg-kamote.png', 'per pack', 10),
  makeVeg('Bawang', 10.0, './assets/extracted/veg-bawang.png', 'per pack', 7),
  makeVeg('Sibuyas', 10.0, './assets/extracted/veg-sibuyas.png', 'per pack', 6),
  makeVeg('Kamatis', 7.0, './assets/extracted/veg-kamatis.png', 'per pack', 2),
  makeVeg('Sitaw', 18.0, './assets/extracted/veg-sitaw.png', 'per bundle', 13),
  makeVeg('Okra', 15.0, './assets/extracted/veg-okra.png', 'per pack', 14),
  makeVeg('Kalabasa', 28.0, './assets/extracted/veg-kalabasa.png', 'per slice', 15),
  makeVeg('Sayote', 18.0, './assets/extracted/veg-sayote.png', 'per pack', 16),
  makeVeg('Patatas', 30.0, './assets/extracted/veg-patatas.png', 'per pack', 17),
  makeVeg('Upo', 22.0, './assets/extracted/veg-upo.png', 'per piece', 18),
  makeVeg('Baguio Beans', 28.0, './assets/extracted/veg-baguio-beans.png', 'per pack', 19),
  makeVeg('Malunggay', 10.0, './assets/extracted/veg-malunggay.png', 'per bundle', 20),
  makeVeg('Mustasa', 15.0, './assets/extracted/veg-mustasa.png', 'per bundle', 21),
  makeVeg('Luya', 25.0, './assets/extracted/veg-luya.png', 'per pack', 22),
  makeVeg('Pipino', 18.0, './assets/extracted/veg-pipino.png', 'per piece', 23),
  makeVeg('Siling Haba', 15.0, './assets/extracted/veg-siling-haba.png', 'per pack', 24),
  makeVeg('Sili Labuyo', 15.0, './assets/extracted/veg-sili-labuyo.png', 'per pack', 25),
  makeVeg('Gabi', 25.0, './assets/extracted/veg-gabi.png', 'per pack', 26),
  makeVeg('Patola', 22.0, './assets/extracted/veg-patola.png', 'per piece', 27),
  makeVeg('Alugbati', 10.0, './assets/extracted/veg-alugbati.png', 'per bundle', 28),
  makeVeg('Kulitis', 10.0, './assets/extracted/veg-kulitis.png', 'per bundle', 29),
  makeVeg('Talbos ng Kamote', 10.0, './assets/extracted/veg-talbos-ng-kamote.png', 'per bundle', 30),
  makeVeg('Spring Onion', 12.0, './assets/extracted/veg-spring-onion.png', 'per bundle', 31),
  makeVeg('Broccoli', 60.0, './assets/extracted/veg-broccoli.png', 'per head', 32),
  makeVeg('Cauliflower', 55.0, './assets/extracted/veg-cauliflower.png', 'per head', 33),
  makeVeg('Bell Pepper', 35.0, './assets/extracted/veg-bell-pepper.png', 'per pack', 34),
  makeVeg('Celery', 35.0, './assets/extracted/veg-celery.png', 'per bunch', 35),
  makeVeg('Leeks', 32.0, './assets/extracted/veg-leeks.png', 'per bundle', 36),
  makeVeg('Kinchay', 10.0, './assets/extracted/veg-kinchay.png', 'per bundle', 37),
  makeVeg('Corn', 20.0, './assets/extracted/veg-corn.png', 'per piece', 39),
  makeVeg('Mais', 20.0, './assets/extracted/veg-corn.png', 'per piece', 40),
  makeVeg('Mani', 30.0, './assets/extracted/veg-mani.png', 'per pack', 41),
  makeVeg('Puso ng Saging', 25.0, './assets/extracted/veg-puso-ng-saging.png', 'per piece', 42),
  makeVeg('Dahon ng Sili', 12.0, './assets/extracted/veg-dahon-ng-sili.png', 'per bundle', 43),
  makeVeg('Dahon ng Gabi', 12.0, './assets/extracted/veg-dahon-ng-gabi.png', 'per bundle', 44),
  makeVeg('Pinya', 50.0, './assets/extracted/fruit-pinya.png', 'per piece', 45, {
    category: 'fruit',
    isLocalExtraCrop: true,
  }),
  makeVeg('Saging', 9.0, './assets/extracted/fruit-saging.png', 'per bunch', 46, {
    category: 'fruit',
    isLocalExtraCrop: true,
  }),
  makeVeg('Buko', 30.0, './assets/extracted/fruit-buko.png', 'per piece', 47, {
    category: 'fruit',
    isLocalExtraCrop: true,
  }),
];

export const CORE_FRUITS_ORDER = [
  'Mangga',
  'Saging',
  'Papaya',
  'Pinya',
  'Kalamansi',
  'Melon',
  'Pakwan',
  'Orange',
  'Mansanas',
  'Buko',
  'Avocado',
  'Dragon Fruit',
];

export const LOCATION_POPULAR_FRUITS = {
  'victoria-tarlac': {
    label: 'Victoria, Tarlac',
    fruits: [
      'Mangga', 'Saging', 'Papaya', 'Pinya', 'Kalamansi', 'Pakwan', 'Melon',
      'Dalandan', 'Orange', 'Mansanas', 'Buko', 'Avocado', 'Bayabas', 'Chico', 'Langka',
    ],
  },
  batangas: {
    label: 'Tanauan, Batangas',
    fruits: [
      'Saging', 'Mangga', 'Kalamansi', 'Pinya', 'Papaya', 'Pakwan', 'Melon',
      'Lanzones', 'Rambutan', 'Dalandan', 'Orange', 'Mansanas', 'Buko', 'Avocado', 'Langka',
    ],
  },
  'quezon-city': {
    label: 'Quezon City (QC)',
    fruits: [
      'Saging', 'Mangga', 'Papaya', 'Pinya', 'Kalamansi', 'Pakwan', 'Melon',
      'Dalandan', 'Orange', 'Mansanas', 'Peras', 'Ubas', 'Buko', 'Avocado', 'Dragon Fruit',
    ],
  },
  'general-luna': {
    label: 'General Luna, Quezon Province',
    fruits: [
      'Saging', 'Mangga', 'Kalamansi', 'Pinya', 'Papaya', 'Buko', 'Langka',
      'Rambutan', 'Lanzones', 'Santol', 'Bayabas', 'Avocado', 'Chico', 'Guyabano', 'Duhat',
    ],
  },
};

function makeFruit(name, price, image, unit, popularityDefaultRank) {
  return {
    id: `fruit-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name,
    displayLabel: name,
    price,
    image,
    unit,
    category: 'fruit',
    description: `Sweet, farm-fresh ${name} harvested at peak ripeness by local partner growers.`,
    popularityDefaultRank,
  };
}

export const ALL_FRUIT_ITEMS = [
  makeFruit('Mangga', 40.0, './assets/extracted/fruit-mangga.png', 'per pack', 2),
  makeFruit('Saging', 9.0, './assets/extracted/fruit-saging.png', 'per bunch', 1),
  makeFruit('Papaya', 32.0, './assets/extracted/fruit-papaya.png', 'per piece', 3),
  makeFruit('Pinya', 50.0, './assets/extracted/fruit-pinya.png', 'per piece', 4),
  makeFruit('Kalamansi', 2.0, './assets/extracted/fruit-kalamansi.png', 'per pack', 5),
  makeFruit('Melon', 60.0, './assets/extracted/fruit-melon.png', 'per piece', 7),
  makeFruit('Pakwan', 53.0, './assets/extracted/fruit-pakwan.png', 'per piece', 6),
  makeFruit('Orange', 25.0, './assets/extracted/fruit-orange.png', 'per piece', 9),
  makeFruit('Mansanas', 28.0, './assets/extracted/fruit-mansanas.png', 'per piece', 10),
  makeFruit('Buko', 30.0, './assets/extracted/fruit-buko.png', 'per piece', 8),
  makeFruit('Avocado', 30.0, './assets/extracted/fruit-avocado.png', 'per pack', 11),
  makeFruit('Dragon Fruit', 30.0, './assets/extracted/fruit-dragon-fruit.png', 'per piece', 12),
  makeFruit('Dalandan', 25.0, './assets/extracted/fruit-dalandan.png', 'per pack', 13),
  makeFruit('Bayabas', 20.0, './assets/extracted/fruit-bayabas.png', 'per pack', 14),
  makeFruit('Chico', 35.0, './assets/extracted/fruit-chico.png', 'per pack', 15),
  makeFruit('Langka', 45.0, './assets/extracted/fruit-langka.png', 'per pack', 16),
  makeFruit('Lanzones', 55.0, './assets/extracted/fruit-lanzones.png', 'per pack', 17),
  makeFruit('Rambutan', 50.0, './assets/extracted/fruit-rambutan.png', 'per pack', 18),
  makeFruit('Peras', 35.0, './assets/extracted/fruit-peras.png', 'per pack', 19),
  makeFruit('Ubas', 75.0, './assets/extracted/fruit-ubas.png', 'per bunch', 20),
  makeFruit('Santol', 30.0, './assets/extracted/fruit-santol.png', 'per pack', 21),
  makeFruit('Guyabano', 55.0, './assets/extracted/fruit-guyabano.png', 'per piece', 22),
  makeFruit('Duhat', 40.0, './assets/extracted/fruit-duhat.png', 'per pack', 23),
];

export const BEST_SELLERS = [
  {
    id: 'sibuyas',
    name: 'Sibuyas',
    displayLabel: 'Sibuyas',
    price: 10.0,
    image: './assets/extracted/veg-sibuyas.png',
    unit: 'per pack',
    category: 'veggie',
    description: 'Fresh, aromatic red onions harvested directly from local partner farms.',
  },
  {
    id: 'talong-1',
    name: 'Talong',
    displayLabel: 'Talong',
    price: 15.0,
    image: './assets/extracted/veg-talong.png',
    unit: 'per pack',
    category: 'veggie',
    description: 'Glossy, tender purple eggplants ideal for grilling, tortang talong, and pinakbet.',
  },
  {
    id: 'veg-repolyo',
    name: 'Repolyo',
    displayLabel: 'Repolyo',
    price: 75.0,
    image: './assets/extracted/veg-repolyo.png',
    unit: 'per head',
    category: 'veggie',
    description: 'Crisp, tightly packed green cabbage freshly picked for soups and stir-fries.',
  },
  {
    id: 'fruit-saging',
    name: 'Saging',
    displayLabel: 'Saging',
    price: 9.0,
    image: './assets/extracted/fruit-saging.png',
    unit: 'per bunch',
    category: 'fruit',
    description: 'Naturally sweet ripe bananas packed with potassium and everyday energy.',
  },
  {
    id: 'veg-pechay',
    name: 'Pechay',
    displayLabel: 'Pechay',
    price: 24.0,
    image: './assets/extracted/veg-pechay.png',
    unit: 'per bundle',
    category: 'veggie',
    description: 'Crunchy, leafy green bok choy / pechay rich in vitamins and minerals.',
  },
];

export const RECIPES = [
  {
    id: 'pinakbet',
    name: 'Pinakbet',
    image: './assets/extracted/recipe-pinakbet.png',
    cookingTime: '25–30 minutes',
    servings: '4 servings',
    ingredients: [
      '2 pcs Talong (eggplant), sliced',
      '1 pc Sibuyas (red onion), chopped',
      '1 cup squash (kalabasa), cubed',
      '1 cup string beans (sitaw), cut',
      '1 cup bitter melon (ampalaya), sliced',
      '2 tbsp shrimp paste (bagoong alamang)',
      '150g pork belly, sliced (optional)',
    ],
    steps: [
      'Sauté garlic, sibuyas, and tomatoes in a pan until softened.',
      'Add pork belly and cook until lightly browned, then stir in bagoong alamang.',
      'Pour in a splash of water and simmer squash until half-tender.',
      'Add talong, sitaw, okra, and ampalaya; cook covered for 6–8 minutes without over-stirring.',
      'Serve hot with steamed rice.',
    ],
  },
  {
    id: 'chopsuey',
    name: 'Chopsuey',
    image: './assets/extracted/recipe-chopsuey.png',
    cookingTime: '10–15 minutes',
    servings: '4 servings',
    ingredients: [
      '1/2 head crisp cabbage, chopped',
      '1 bundle pechay, separated',
      '1 pc Sibuyas, sliced',
      '1 carrot, sliced thinly',
      '1 red bell pepper, strips',
      '100g shrimp or chicken strips',
      '2 tbsp oyster sauce & 1 tsp cornstarch slurry',
    ],
    steps: [
      'Stir-fry garlic and sibuyas in hot oil until fragrant.',
      'Add shrimp or chicken and cook for 2–3 minutes.',
      'Toss in carrots and bell peppers, then add cabbage and pechay.',
      'Pour oyster sauce and cornstarch slurry; toss quickly until veggies are crisp-tender and glossy.',
    ],
  },
  {
    id: 'munggo',
    name: 'Munggo',
    image: './assets/extracted/recipe-munggo.png',
    cookingTime: '40–50 minutes',
    servings: '5 servings',
    ingredients: [
      '1 cup mung beans (monggo), rinsed',
      '1 pc Sibuyas, diced',
      '2 cloves garlic & 2 ripe tomatoes',
      '1 bunch malunggay or pechay leaves',
      '4 cups water or broth',
      'Fish sauce (patis) to taste',
    ],
    steps: [
      'Simmer mung beans in water for 30–35 minutes until soft and tender.',
      'In a separate pan, sauté garlic, sibuyas, and tomatoes.',
      'Add the sautéed aromatics and fish sauce into the softened mung beans.',
      'Stir in fresh leafy greens just before turning off the heat.',
    ],
  },
  {
    id: 'ensaladang-talong',
    name: 'Ensaladang Talong',
    image: './assets/extracted/recipe-ensalada.png',
    cookingTime: '10–15 minutes',
    servings: '3 servings',
    ingredients: [
      '3 pcs Talong (eggplant)',
      '1 pc Sibuyas, finely diced',
      '2 ripe tomatoes, diced',
      '2 salted eggs (itlog na maalat), chopped',
      '2 tbsp calamansi juice or vinegar',
      'Bagoong or chili on the side',
    ],
    steps: [
      'Grill or char the talong over open flame until the skin blisters and the flesh softens.',
      'Peel off the charred skin gently and flatten the eggplants on a serving platter.',
      'Top generously with diced sibuyas, tomatoes, and chopped salted eggs.',
      'Drizzle with calamansi juice and serve with shrimp paste.',
    ],
  },
];

export const WEEKLY_DEALS = [
  {
    id: 'deal-basket',
    title: 'Farm Harvest Veggie Basket',
    price: 199.0,
    originalPrice: 260.0,
    badge: '23% OFF',
    details: 'Includes sibuyas, talong, cabbage, tomatoes, carrots & leafy greens.',
  },
  {
    id: 'deal-sibuyas',
    title: 'Sibuyas Saver Bundle (10 pcs)',
    price: 85.0,
    originalPrice: 100.0,
    badge: '15% OFF',
    details: 'Sweet and pungent red onions straight from Nueva Ecija farms.',
  },
  {
    id: 'deal-talong',
    title: 'Pinakbet Family Pack',
    price: 120.0,
    originalPrice: 150.0,
    badge: '20% OFF',
    details: 'Fresh talong, sitaw, kalabasa, okra & ampalaya pre-packed for Pinakbet.',
  },
];

export const HEALTHY_PICKS = [
  {
    id: 'pick-ensalada',
    title: 'Ensaladang Talong Ready Kit',
    price: 75.0,
    details: 'Farm-fresh talong, red sibuyas, ripe tomatoes, and calamansi.',
  },
  {
    id: 'pick-banana',
    title: 'Sweet Lakatan Banana Bunch',
    price: 65.0,
    details: 'Naturally ripened bananas, great for smoothies and snacks.',
  },
  {
    id: 'pick-pechay',
    title: 'Organic Hydro-Fresh Pechay Trio',
    price: 45.0,
    details: 'Zero-pesticide crisp green pechay harvested early morning.',
  },
];

export const RECIPE_CATEGORIES = [
  { key: 'quick-and-easy', label: 'Quick and Easy' },
  { key: 'everyday-ulam', label: 'Everyday Ulam' },
  { key: 'handaan-specials', label: 'Handaan Specials' },
];

export const DISH_IMAGE_PRESETS = [
  { label: 'Ginisang Kangkong', url: './assets/extracted/dish-ginisang-kangkong.png' },
  { label: 'Pinakbet', url: './assets/extracted/recipe-pinakbet.png' },
  { label: 'Tinola', url: './assets/extracted/dish-tinola.png' },
  { label: 'Munggo Guisado', url: './assets/extracted/dish-munggo.png' },
  { label: 'Lumpiang Gulay', url: './assets/extracted/dish-lumpiang-gulay.png' },
];

export const ALL_RECIPES_CATALOG = [
  {
    id: 'ginisang-kangkong',
    name: 'Ginisang Kangkong',
    category: 'quick-and-easy',
    image: './assets/extracted/dish-ginisang-kangkong.png',
    cookingTime: '10–15 minutes',
    servings: '3–4 servings',
    ingredients: [
      '2 bundles fresh Kangkong, stems trimmed and cut into 2-inch lengths',
      '4 cloves Bawang (garlic), minced',
      '1 pc Sibuyas (onion), sliced',
      '2 tbsp oyster sauce',
      '1 tbsp soy sauce',
      '2 tbsp cooking oil & toasted garlic bits',
    ],
    steps: [
      'Heat oil in a skillet and sauté half the garlic until golden and crispy; set aside for topping.',
      'Sauté remaining garlic and sibuyas in the same pan until fragrant.',
      'Toss in the kangkong stems first for 1 minute, then add the leaves.',
      'Pour in oyster sauce and soy sauce, toss over high heat for 1–2 minutes until bright green and tender.',
      'Transfer to a serving bowl and top with crispy toasted garlic.',
    ],
  },
  {
    id: 'ensaladang-talong',
    name: 'Ensaladang Talong',
    category: 'quick-and-easy',
    image: './assets/extracted/dish-ensaladang-talong.png',
    cookingTime: '10–15 minutes',
    servings: '3 servings',
    ingredients: [
      '3 pcs fresh Talong (eggplant)',
      '2 ripe Kamatis (tomatoes), diced',
      '1 pc Sibuyas (red onion), finely diced',
      '2 salted eggs (itlog na maalat), wedged',
      '2 tbsp Kalamansi juice or cane vinegar',
      'Pinch of salt and cracked black pepper',
    ],
    steps: [
      'Grill or char the talong over open flame until the skin blisters and the flesh softens.',
      'Let cool slightly, peel off the charred skin gently, and flatten onto a serving plate.',
      'Top generously with diced kamatis, sibuyas, and salted egg wedges.',
      'Drizzle with kalamansi dressing and serve fresh.',
    ],
  },
  {
    id: 'crispy-fried-okra',
    name: 'Crispy Fried Okra',
    category: 'quick-and-easy',
    image: './assets/extracted/dish-crispy-fried-okra.png',
    cookingTime: '15–20 minutes',
    servings: '4 servings',
    ingredients: [
      '250g fresh young Okra, trimmed and halved lengthwise',
      '1/2 cup cornstarch + 2 tbsp all-purpose flour',
      '1/2 tsp garlic powder, salt & pepper',
      '1 beaten egg or cold water',
      'Cooking oil for frying',
      'Creamy garlic-calamansi dip or spiced vinegar',
    ],
    steps: [
      'Wash and pat the okra completely dry, then slice cleanly.',
      'Dip okra lightly in egg wash or cold water, then dredge thoroughly in seasoned cornstarch and flour.',
      'Deep-fry in hot oil in batches for 2–3 minutes until crisp and golden brown.',
      'Drain on paper towels and serve hot with creamy dipping sauce.',
    ],
  },
  {
    id: 'tortang-talong',
    name: 'Tortang Talong',
    category: 'quick-and-easy',
    image: './assets/extracted/dish-tortang-talong.png',
    cookingTime: '15–20 minutes',
    servings: '3 servings',
    ingredients: [
      '3 medium Talong (eggplant)',
      '3 large eggs, beaten',
      '2 cloves Bawang, minced (optional)',
      '1/2 tsp salt and ground black pepper',
      '3 tbsp cooking oil',
    ],
    steps: [
      'Grill or roast the eggplants until soft, then peel off the skin keeping the stem intact.',
      'Flatten each peeled eggplant gently with a fork to fan out the flesh.',
      'Season beaten eggs with salt and pepper and dip each flattened eggplant to coat evenly.',
      'Pan-fry in hot oil for 2–3 minutes per side until golden and set; serve with banana ketchup or spiced vinegar.',
    ],
  },
  {
    id: 'pinakbet',
    name: 'Pinakbet',
    category: 'everyday-ulam',
    image: './assets/extracted/dish-pinakbet.png',
    cookingTime: '25–30 minutes',
    servings: '4 servings',
    ingredients: [
      '2 pcs Talong (eggplant), sliced',
      '1 cup Kalabasa (squash), cubed',
      '1 cup Sitaw (string beans), cut into 2-inch lengths',
      '1 pc Ampalaya (bitter melon), sliced',
      '6 pcs Okra, trimmed',
      '150g pork belly or shrimp, plus 2 tbsp bagoong alamang',
      '1 pc Sibuyas, 3 cloves Bawang & 2 ripe Kamatis',
    ],
    steps: [
      'Sauté bawang, sibuyas, and kamatis until softened.',
      'Add pork belly or shrimp and cook until browned, then stir in bagoong alamang.',
      'Add a splash of water and simmer kalabasa for 5 minutes until half-tender.',
      'Layer in sitaw, okra, talong, and ampalaya; cover and steam-cook for 6–8 minutes without over-stirring.',
      'Serve piping hot with steamed white rice.',
    ],
  },
  {
    id: 'munggo',
    name: 'Munggo',
    category: 'everyday-ulam',
    image: './assets/extracted/dish-munggo.png',
    cookingTime: '40–50 minutes',
    servings: '5 servings',
    ingredients: [
      '1 cup dried green mung beans (monggo), rinsed',
      '1 pc Sibuyas, diced',
      '3 cloves Bawang & 2 ripe Kamatis, chopped',
      '100g pork bits or chicharon',
      '1 bunch Malunggay or Ampalaya leaves',
      'Fish sauce (patis) to taste & 5 cups water',
    ],
    steps: [
      'Boil mung beans in water for 30–35 minutes until soft and bursting.',
      'In a skillet, sauté bawang, sibuyas, kamatis, and pork bits until savory.',
      'Pour the sautéed aromatics into the pot of softened mung beans and season with patis.',
      'Simmer for 5 minutes, stir in malunggay leaves right before turning off heat, and top with crispy chicharon.',
    ],
  },
  {
    id: 'kare-kare',
    name: 'Kare-kare',
    category: 'everyday-ulam',
    image: './assets/extracted/dish-kare-kare.png',
    cookingTime: '60–75 minutes',
    servings: '6 servings',
    ingredients: [
      '600g beef chuck or pork hock, simmered until tender',
      '1 bundle Pechay & 1 bundle Sitaw',
      '2 pcs Talong, sliced diagonally',
      '1 pc Puso ng Saging (banana heart), sliced',
      '1/2 cup creamy peanut butter & 2 tbsp toasted ground rice',
      '2 tbsp annatto (atsuete) water & bagoong alamang on the side',
    ],
    steps: [
      'Simmer meat with sibuyas and water until fork-tender, reserving the rich broth.',
      'In a pot, sauté bawang and sibuyas, then add peanut butter, annatto water, and reserved broth.',
      'Stir in ground toasted rice to thicken into a silky golden peanut sauce.',
      'Fold in cooked meat and blanched pechay, sitaw, talong, and puso ng saging.',
      'Serve hot with savory sautéed bagoong alamang.',
    ],
  },
  {
    id: 'tinola',
    name: 'Tinola',
    category: 'everyday-ulam',
    image: './assets/extracted/dish-tinola.png',
    cookingTime: '35–40 minutes',
    servings: '5 servings',
    ingredients: [
      '700g chicken cut-ups',
      '1 thumb fresh Luya (ginger), julienned',
      '1 pc Sibuyas & 3 cloves Bawang',
      '1 small green Papaya or 2 pcs Sayote, wedged',
      '1 bunch Dahon ng Sili or Malunggay leaves',
      '2 tbsp fish sauce (patis) & 5 cups rice wash or water',
    ],
    steps: [
      'Sauté luya, bawang, and sibuyas in oil until aromatic.',
      'Add chicken pieces and sear with fish sauce until lightly browned.',
      'Pour in water or rice wash, bring to a boil, and simmer 20 minutes until chicken is tender.',
      'Add papaya or sayote wedges and cook 6 minutes until tender, then stir in dahon ng sili.',
    ],
  },
  {
    id: 'bulalo',
    name: 'Bulalo',
    category: 'everyday-ulam',
    image: './assets/extracted/dish-bulalo.png',
    cookingTime: '90–120 minutes',
    servings: '6 servings',
    ingredients: [
      '1 kg beef shanks with bone marrow',
      '2 ears sweet Corn (Mais), cut into thirds',
      '1/2 head Repolyo (cabbage), quartered',
      '1 bundle Pechay or Bok Choy',
      '2 pcs Patatas, halved',
      '1 pc Sibuyas, whole black peppercorns & patis',
    ],
    steps: [
      'Boil beef shanks in water for 5 minutes, skim impurities, then simmer gently with sibuyas and peppercorns for 1.5 hours until meat falls off the bone.',
      'Add corn cobs and potatoes and simmer 15 minutes until tender.',
      'Season broth with patis to taste, then add repolyo and pechay during the last 3 minutes.',
      'Serve steaming hot with calamansi-patis and chili dipping sauce.',
    ],
  },
  {
    id: 'lumpiang-gulay',
    name: 'Lumpiang Gulay',
    category: 'handaan-specials',
    image: './assets/extracted/dish-lumpiang-gulay.png',
    cookingTime: '25–30 minutes',
    servings: '6 servings',
    ingredients: [
      '1 cup shredded Repolyo (cabbage)',
      '1 pc Carrot & 1 pc Kamote, julienned',
      '1 cup Baguio Beans or bean sprouts (togue)',
      '100g firm tofu or ground pork (optional)',
      '20 lumpia wrappers',
      'Spiced garlic vinegar dipping sauce',
    ],
    steps: [
      'Sauté bawang and sibuyas, then cook tofu or pork lightly.',
      'Toss in carrots, kamote, baguio beans, and repolyo; season with soy sauce and pepper, then drain well and cool.',
      'Spoon filling onto lumpia wrappers and roll tightly into crisp cylinders, sealing edges with water.',
      'Deep-fry until golden and crunchy; serve with sweet-spiced vinegar dip.',
    ],
  },
  {
    id: 'pork-menudo',
    name: 'Pork Menudo',
    category: 'handaan-specials',
    image: './assets/extracted/dish-pork-menudo.png',
    cookingTime: '45–55 minutes',
    servings: '6 servings',
    ingredients: [
      '600g pork shoulder, diced',
      '150g pork liver, diced (optional)',
      '2 pcs Patatas & 1 pc Carrot, cubed',
      '1 pc red Bell Pepper, cubed',
      '1 cup tomato sauce, 2 tbsp soy sauce & 2 tbsp raisins',
      'Bawang, Sibuyas & bay leaf',
    ],
    steps: [
      'Marinate diced pork in soy sauce and kalamansi for 20 minutes.',
      'Sauté bawang and sibuyas, brown the pork, then add tomato sauce, water, and bay leaf; simmer 25 minutes.',
      'Add patatas, carrots, liver, and raisins; cook 10 minutes until vegetables are tender and sauce thickens.',
      'Stir in bell peppers during the last 2 minutes and serve festive-hot.',
    ],
  },
  {
    id: 'chicken-curry',
    name: 'Chicken Curry',
    category: 'handaan-specials',
    image: './assets/extracted/dish-chicken-curry.png',
    cookingTime: '35–40 minutes',
    servings: '5 servings',
    ingredients: [
      '750g chicken cut-ups',
      '2 pcs Patatas & 1 pc Carrot, wedged',
      '1 pc Bell Pepper & 1 stalk Celery, chopped',
      '1 cup coconut milk (gata)',
      '2 tbsp Filipino-style curry powder',
      'Luya, Bawang, Sibuyas & patis',
    ],
    steps: [
      'Fry patatas and carrots lightly until golden edges form; set aside.',
      'Sauté luya, bawang, and sibuyas, then add chicken and curry powder.',
      'Pour in water and simmer 15 minutes until chicken is tender.',
      'Add coconut milk, fried patatas, carrots, bell pepper, and celery; simmer gently for 5–7 minutes until rich and creamy.',
    ],
  },
  {
    id: 'pork-pochero',
    name: 'Pork Pochero',
    category: 'handaan-specials',
    image: './assets/extracted/dish-pork-pochero.png',
    cookingTime: '50–60 minutes',
    servings: '6 servings',
    ingredients: [
      '600g pork belly or kasim, cubed',
      '2 pcs Saging na Saba, halved and fried',
      '1 bundle Pechay & 1 small Repolyo, wedged',
      '1 cup Baguio Beans & 2 pcs Patatas',
      '1 cup tomato sauce & 1/2 cup cooked chickpeas',
      'Eggplant mash dipping sauce (roasted talong + vinegar)',
    ],
    steps: [
      'Sauté bawang, sibuyas, and kamatis, then sear pork until lightly browned.',
      'Add tomato sauce, water, and peppercorns; simmer 30 minutes until pork is tender.',
      'Add patatas, chickpeas, and fried saging na saba; simmer 10 minutes.',
      'Top with baguio beans, repolyo, and pechay and steam for 3–4 minutes before serving.',
    ],
  },
  {
    id: 'pork-estofado',
    name: 'Pork Estofado',
    category: 'handaan-specials',
    image: './assets/extracted/dish-pork-estofado.png',
    cookingTime: '50–60 minutes',
    servings: '5 servings',
    ingredients: [
      '700g pork belly, cubed',
      '2 pcs Saging na Saba, sliced and pan-fried',
      '1/4 cup soy sauce, 1/4 cup vinegar & 3 tbsp brown sugar',
      '1 pc Carrot & 1 pc red Bell Pepper',
      '1 pc Sibuyas, 5 cloves Bawang, bay leaves & peppercorns',
    ],
    steps: [
      'Sear pork belly pieces in a heavy pot until lightly browned.',
      'Add bawang, sibuyas, soy sauce, vinegar, brown sugar, bay leaves, and water; simmer 35–40 minutes until meat is melt-in-your-mouth tender.',
      'Toss in carrots, bell pepper, and fried saging na saba; simmer 5 minutes until sauce reduces into a sweet-savory glaze.',
    ],
  },
];

const SHOP_PRODUCT_POOL = (() => {
  const map = new Map();
  for (const item of ALL_VEGETABLE_ITEMS) {
    map.set(item.name.toLowerCase(), item);
  }
  for (const item of ALL_FRUIT_ITEMS) {
    if (!map.has(item.name.toLowerCase())) {
      map.set(item.name.toLowerCase(), item);
    }
  }
  return Array.from(map.values());
})();

const PRODUCT_LOOKUP = Object.fromEntries(SHOP_PRODUCT_POOL.map((p) => [p.name.toLowerCase(), p]));

const INGREDIENT_ALIASES = [
  { pattern: /\bpuso ng saging\b|\bbanana heart\b/i, productName: 'Puso ng Saging' },
  { pattern: /\btalbos ng kamote\b/i, productName: 'Talbos ng Kamote' },
  { pattern: /\bdahon ng sili\b/i, productName: 'Dahon ng Sili' },
  { pattern: /\bdahon ng gabi\b/i, productName: 'Dahon ng Gabi' },
  { pattern: /\bbaguio beans\b/i, productName: 'Baguio Beans' },
  { pattern: /\bbell peppers?\b/i, productName: 'Bell Pepper' },
  { pattern: /\bspring onions?\b/i, productName: 'Spring Onion' },
  { pattern: /\bsiling haba\b/i, productName: 'Siling Haba' },
  { pattern: /\bsili labuyo\b/i, productName: 'Sili Labuyo' },
  { pattern: /\bsaging(?: na saba)?\b|\bbananas?\b/i, productName: 'Saging' },
  { pattern: /\bkangkong\b|\bwater spinach\b/i, productName: 'Kangkong' },
  { pattern: /\btalong\b|\beggplants?\b/i, productName: 'Talong' },
  { pattern: /\brepolyo\b|\bcabbage\b/i, productName: 'Repolyo' },
  { pattern: /\bpechay\b|\bbok choy\b/i, productName: 'Pechay' },
  { pattern: /\bsibuyas\b|\bred onions?\b|\bonions?\b/i, productName: 'Sibuyas' },
  { pattern: /\bbawang\b|\bgarlic\b/i, productName: 'Bawang' },
  { pattern: /\bkamatis\b|\btomatoes\b|\btomato\b/i, productName: 'Kamatis' },
  { pattern: /\bcarrots?\b/i, productName: 'Carrots' },
  { pattern: /\bpatatas\b|\bpotatoes\b|\bpotato\b/i, productName: 'Patatas' },
  { pattern: /\bkalabasa\b|\bsquash\b/i, productName: 'Kalabasa' },
  { pattern: /\bsitaw\b|\bstring beans\b/i, productName: 'Sitaw' },
  { pattern: /\bampalaya\b|\bbitter melon\b/i, productName: 'Ampalaya' },
  { pattern: /\bokra\b/i, productName: 'Okra' },
  { pattern: /\bkamote\b|\bsweet potato(?:es)?\b/i, productName: 'Kamote' },
  { pattern: /\bluya\b|\bginger\b/i, productName: 'Luya' },
  { pattern: /\bmalunggay\b/i, productName: 'Malunggay' },
  { pattern: /\bsayote\b|\bchayote\b/i, productName: 'Sayote' },
  { pattern: /\bpapaya\b/i, productName: 'Papaya' },
  { pattern: /\bkalamansi\b|\bcalamansi\b/i, productName: 'Kalamansi' },
  { pattern: /\bcelery\b/i, productName: 'Celery' },
  { pattern: /\bmais\b|\bcorn\b/i, productName: 'Corn' },
  { pattern: /\blabanos\b|\bradishes?\b/i, productName: 'Labanos' },
  { pattern: /\blettuce\b/i, productName: 'Lettuce' },
  { pattern: /\bupo\b/i, productName: 'Upo' },
  { pattern: /\bpatola\b/i, productName: 'Patola' },
  { pattern: /\bmustasa\b/i, productName: 'Mustasa' },
  { pattern: /\bpipino\b|\bcucumber\b/i, productName: 'Pipino' },
  { pattern: /\bgabi\b|\btaro\b/i, productName: 'Gabi' },
  { pattern: /\balugbati\b/i, productName: 'Alugbati' },
  { pattern: /\bkulitis\b/i, productName: 'Kulitis' },
  { pattern: /\bbroccoli\b/i, productName: 'Broccoli' },
  { pattern: /\bcauliflower\b/i, productName: 'Cauliflower' },
  { pattern: /\bleeks?\b/i, productName: 'Leeks' },
  { pattern: /\bkinchay\b/i, productName: 'Kinchay' },
  { pattern: /\bmani\b|\bpeanuts?\b/i, productName: 'Mani' },
  { pattern: /\bpinya\b|\bpineapple\b/i, productName: 'Pinya' },
  { pattern: /\bbuko\b/i, productName: 'Buko' },
  { pattern: /\bmangga\b|\bmango\b/i, productName: 'Mangga' },
];

export function getAvailableShopIngredients(recipe, activeProductsPool) {
  const matched = new Map();
  const lookup = activeProductsPool
    ? Object.fromEntries(activeProductsPool.map((p) => [p.name.toLowerCase(), p]))
    : PRODUCT_LOOKUP;

  for (const line of recipe.ingredients || []) {
    const cleanedLine = String(line)
      .replace(/\bgarlic\s+powder\b/gi, '')
      .replace(/\bbanana\s+ketchup\b/gi, '')
      .replace(/\btomato\s+sauce\b/gi, '')
      .replace(/\bonion\s+powder\b/gi, '');

    for (const rule of INGREDIENT_ALIASES) {
      if (rule.pattern.test(cleanedLine)) {
        const product = lookup[rule.productName.toLowerCase()] || PRODUCT_LOOKUP[rule.productName.toLowerCase()];
        if (product && !matched.has(product.id)) {
          matched.set(product.id, product);
        }
      }
    }
  }
  return Array.from(matched.values());
}

export const DEFAULT_HERO_SETTINGS = {
  settingId: 'hero',
  heroTitle: 'Freshness\nto your table',
  heroSubtitle: 'Farm fresh groceries for a healthier you',
  heroCtaLabel: 'Shop Now',
  heroImage: './assets/extracted/hero-bag-produce.png',
};

export const BUILTIN_IMAGE_PRESETS = [
  { label: 'Hero Paper Bag', url: './assets/extracted/hero-bag-produce.png' },
  { label: 'Sibuyas (Onion)', url: './assets/extracted/veg-sibuyas.png' },
  { label: 'Talong (Eggplant)', url: './assets/extracted/veg-talong.png' },
  { label: 'Repolyo (Cabbage)', url: './assets/extracted/veg-repolyo.png' },
  { label: 'Pechay', url: './assets/extracted/veg-pechay.png' },
  { label: 'Kangkong', url: './assets/extracted/veg-kangkong.png' },
  { label: 'Kamatis (Tomato)', url: './assets/extracted/veg-kamatis.png' },
  { label: 'Carrots', url: './assets/extracted/veg-carrots.png' },
  { label: 'Ampalaya', url: './assets/extracted/veg-ampalaya.png' },
  { label: 'Kalabasa (Squash)', url: './assets/extracted/veg-kalabasa.png' },
  { label: 'Saging (Banana)', url: './assets/extracted/fruit-saging.png' },
  { label: 'Mangga (Mango)', url: './assets/extracted/fruit-mangga.png' },
  { label: 'Pinya (Pineapple)', url: './assets/extracted/fruit-pinya.png' },
  { label: 'Papaya', url: './assets/extracted/fruit-papaya.png' },
  { label: 'Kalamansi', url: './assets/extracted/fruit-kalamansi.png' },
  { label: 'Avocado', url: './assets/extracted/fruit-avocado.png' },
];

const ALL_LOCATION_KEYS = LOCATION_OPTIONS.map((o) => o.key);

function getDefaultVegLocations(name) {
  const lower = name.toLowerCase();
  return ALL_LOCATION_KEYS.filter((loc) => {
    const entry = LOCATION_POPULAR_LISTS[loc];
    return (
      entry.vegetables.some((v) => v.toLowerCase() === lower) ||
      Boolean(entry.extraCrops && entry.extraCrops.some((v) => v.toLowerCase() === lower))
    );
  });
}

function getDefaultFruitLocations(name) {
  const lower = name.toLowerCase();
  return ALL_LOCATION_KEYS.filter((loc) =>
    LOCATION_POPULAR_FRUITS[loc].fruits.some((f) => f.toLowerCase() === lower)
  );
}

function normalizeLocations(raw, fallback) {
  if (!Array.isArray(raw)) return fallback;
  return raw.filter(
    (k) => k === 'victoria-tarlac' || k === 'batangas' || k === 'quezon-city' || k === 'general-luna'
  );
}

const DEFAULT_WEEKLY_DEAL_CARDS = WEEKLY_DEALS.map((deal, idx) => ({
  id: deal.id,
  name: deal.title,
  displayLabel: deal.title,
  price: deal.price,
  originalPrice: deal.originalPrice,
  badge: deal.badge,
  image:
    idx === 1
      ? './assets/extracted/veg-sibuyas.png'
      : idx === 2
        ? './assets/extracted/veg-talong.png'
        : './assets/extracted/veg-kangkong.png',
  unit: 'bundle',
  category: 'veggie',
  description: deal.details,
  popularityDefaultRank: idx + 1,
}));

const DEFAULT_HEALTHY_PICKS = HEALTHY_PICKS.map((pick, idx) => ({
  id: pick.id,
  title: pick.title,
  price: pick.price,
  details: pick.details,
  image:
    idx === 0
      ? './assets/extracted/veg-talong.png'
      : idx === 1
        ? './assets/extracted/fruit-saging.png'
        : './assets/extracted/veg-pechay.png',
  unit: 'pack',
}));

export function mergeStoreCatalog(catalogRecords = [], heroRecord = null) {
  const overrideMap = new Map();
  for (const rec of catalogRecords) {
    overrideMap.set(rec.itemId, rec);
  }

  // 1. Best Sellers
  const bestSellers = [];
  for (const item of BEST_SELLERS) {
    const ov = overrideMap.get(item.id);
    if (ov && ov.isDeleted) continue;
    bestSellers.push(
      ov
        ? {
            id: item.id,
            name: ov.name,
            displayLabel: ov.displayLabel,
            price: Number(ov.price),
            image: safeImageUrl(ov.image, item.image),
            unit: ov.unit,
            category: ov.category,
            description: ov.description,
          }
        : item
    );
  }
  for (const rec of catalogRecords) {
    if (rec.isCustom && !rec.isDeleted && rec.section === 'best-seller') {
      bestSellers.push({
        id: rec.itemId,
        name: rec.name,
        displayLabel: rec.displayLabel,
        price: Number(rec.price),
        image: safeImageUrl(rec.image),
        unit: rec.unit,
        category: rec.category,
        description: rec.description,
      });
    }
  }

  // 2. Vegetables & Location lists
  const allVegetables = [];
  const vegetablesByName = {};
  const hiddenVegNames = new Set();
  const renamedVegMap = new Map();

  for (const veg of ALL_VEGETABLE_ITEMS) {
    const ov = overrideMap.get(veg.id);
    if (ov && ov.isDeleted) {
      hiddenVegNames.add(veg.name.toLowerCase());
      continue;
    }
    const mergedVeg = ov
      ? {
          ...veg,
          name: ov.name,
          displayLabel: ov.displayLabel,
          price: Number(ov.price),
          image: safeImageUrl(ov.image, veg.image),
          unit: ov.unit,
          category: ov.category,
          description: ov.description,
        }
      : veg;
    allVegetables.push(mergedVeg);
    vegetablesByName[veg.name.toLowerCase()] = mergedVeg;
    vegetablesByName[mergedVeg.name.toLowerCase()] = mergedVeg;
    if (veg.name.toLowerCase() !== mergedVeg.name.toLowerCase()) {
      renamedVegMap.set(veg.name.toLowerCase(), mergedVeg.name);
    }
  }

  const customVegs = catalogRecords.filter((r) => r.isCustom && !r.isDeleted && r.section === 'veggie');
  const coreVegetableNames = CORE_VEGETABLES_ORDER.filter(
    (name) => !hiddenVegNames.has(name.toLowerCase())
  ).map((name) => renamedVegMap.get(name.toLowerCase()) || name);

  const locationVegetableLists = {
    'victoria-tarlac': {
      label: LOCATION_POPULAR_LISTS['victoria-tarlac'].label,
      vegetables: LOCATION_POPULAR_LISTS['victoria-tarlac'].vegetables
        .filter((n) => !hiddenVegNames.has(n.toLowerCase()))
        .map((n) => renamedVegMap.get(n.toLowerCase()) || n),
    },
    batangas: {
      label: LOCATION_POPULAR_LISTS.batangas.label,
      vegetables: LOCATION_POPULAR_LISTS.batangas.vegetables
        .filter((n) => !hiddenVegNames.has(n.toLowerCase()))
        .map((n) => renamedVegMap.get(n.toLowerCase()) || n),
    },
    'quezon-city': {
      label: LOCATION_POPULAR_LISTS['quezon-city'].label,
      vegetables: LOCATION_POPULAR_LISTS['quezon-city'].vegetables
        .filter((n) => !hiddenVegNames.has(n.toLowerCase()))
        .map((n) => renamedVegMap.get(n.toLowerCase()) || n),
    },
    'general-luna': {
      label: LOCATION_POPULAR_LISTS['general-luna'].label,
      vegetables: LOCATION_POPULAR_LISTS['general-luna'].vegetables
        .filter((n) => !hiddenVegNames.has(n.toLowerCase()))
        .map((n) => renamedVegMap.get(n.toLowerCase()) || n),
      extraCrops: (LOCATION_POPULAR_LISTS['general-luna'].extraCrops || []).filter(
        (n) => !hiddenVegNames.has(n.toLowerCase())
      ),
    },
  };

  customVegs.forEach((rec, idx) => {
    const vegItem = {
      id: rec.itemId,
      name: rec.name,
      displayLabel: rec.displayLabel,
      price: Number(rec.price),
      image: safeImageUrl(rec.image),
      unit: rec.unit,
      category: rec.category,
      description: rec.description,
      popularityDefaultRank: 100 + idx,
    };
    allVegetables.push(vegItem);
    vegetablesByName[rec.name.toLowerCase()] = vegItem;
    coreVegetableNames.push(rec.name);

    const locs = normalizeLocations(rec.locations, ALL_LOCATION_KEYS);
    const targetLocs = locs.length > 0 ? locs : ALL_LOCATION_KEYS;
    for (const loc of targetLocs) {
      if (!locationVegetableLists[loc].vegetables.includes(rec.name)) {
        locationVegetableLists[loc].vegetables.unshift(rec.name);
      }
    }
  });

  // 3. Fruits & Location lists
  const allFruits = [];
  const fruitsByName = {};
  const hiddenFruitNames = new Set();
  const renamedFruitMap = new Map();

  for (const fruit of ALL_FRUIT_ITEMS) {
    const ov = overrideMap.get(fruit.id);
    if (ov && ov.isDeleted) {
      hiddenFruitNames.add(fruit.name.toLowerCase());
      continue;
    }
    const mergedFruit = ov
      ? {
          ...fruit,
          name: ov.name,
          displayLabel: ov.displayLabel,
          price: Number(ov.price),
          image: safeImageUrl(ov.image, fruit.image),
          unit: ov.unit,
          category: ov.category,
          description: ov.description,
        }
      : fruit;
    allFruits.push(mergedFruit);
    fruitsByName[fruit.name.toLowerCase()] = mergedFruit;
    fruitsByName[mergedFruit.name.toLowerCase()] = mergedFruit;
    if (fruit.name.toLowerCase() !== mergedFruit.name.toLowerCase()) {
      renamedFruitMap.set(fruit.name.toLowerCase(), mergedFruit.name);
    }
  }

  const customFruits = catalogRecords.filter((r) => r.isCustom && !r.isDeleted && r.section === 'fruit');
  const coreFruitNames = CORE_FRUITS_ORDER.filter(
    (name) => !hiddenFruitNames.has(name.toLowerCase())
  ).map((name) => renamedFruitMap.get(name.toLowerCase()) || name);

  const locationFruitLists = {
    'victoria-tarlac': {
      label: LOCATION_POPULAR_FRUITS['victoria-tarlac'].label,
      fruits: LOCATION_POPULAR_FRUITS['victoria-tarlac'].fruits
        .filter((n) => !hiddenFruitNames.has(n.toLowerCase()))
        .map((n) => renamedFruitMap.get(n.toLowerCase()) || n),
    },
    batangas: {
      label: LOCATION_POPULAR_FRUITS.batangas.label,
      fruits: LOCATION_POPULAR_FRUITS.batangas.fruits
        .filter((n) => !hiddenFruitNames.has(n.toLowerCase()))
        .map((n) => renamedFruitMap.get(n.toLowerCase()) || n),
    },
    'quezon-city': {
      label: LOCATION_POPULAR_FRUITS['quezon-city'].label,
      fruits: LOCATION_POPULAR_FRUITS['quezon-city'].fruits
        .filter((n) => !hiddenFruitNames.has(n.toLowerCase()))
        .map((n) => renamedFruitMap.get(n.toLowerCase()) || n),
    },
    'general-luna': {
      label: LOCATION_POPULAR_FRUITS['general-luna'].label,
      fruits: LOCATION_POPULAR_FRUITS['general-luna'].fruits
        .filter((n) => !hiddenFruitNames.has(n.toLowerCase()))
        .map((n) => renamedFruitMap.get(n.toLowerCase()) || n),
    },
  };

  customFruits.forEach((rec, idx) => {
    const fruitItem = {
      id: rec.itemId,
      name: rec.name,
      displayLabel: rec.displayLabel,
      price: Number(rec.price),
      image: safeImageUrl(rec.image, './assets/extracted/fruit-mangga.png'),
      unit: rec.unit,
      category: rec.category,
      description: rec.description,
      popularityDefaultRank: 100 + idx,
    };
    allFruits.push(fruitItem);
    fruitsByName[rec.name.toLowerCase()] = fruitItem;
    coreFruitNames.push(rec.name);

    const locs = normalizeLocations(rec.locations, ALL_LOCATION_KEYS);
    const targetLocs = locs.length > 0 ? locs : ALL_LOCATION_KEYS;
    for (const loc of targetLocs) {
      if (!locationFruitLists[loc].fruits.includes(rec.name)) {
        locationFruitLists[loc].fruits.unshift(rec.name);
      }
    }
  });

  // 4. Weekly Deals
  const weeklyDeals = [];
  for (const deal of DEFAULT_WEEKLY_DEAL_CARDS) {
    const ov = overrideMap.get(deal.id);
    if (ov && ov.isDeleted) continue;
    weeklyDeals.push(
      ov
        ? {
            ...deal,
            name: ov.name,
            displayLabel: ov.displayLabel,
            price: Number(ov.price),
            originalPrice: ov.originalPrice ?? deal.originalPrice,
            badge: ov.badge ?? deal.badge,
            image: safeImageUrl(ov.image, deal.image),
            unit: ov.unit,
            category: ov.category,
            description: ov.description,
          }
        : deal
    );
  }
  catalogRecords
    .filter((r) => r.isCustom && !r.isDeleted && r.section === 'weekly-deal')
    .forEach((rec, idx) => {
      weeklyDeals.push({
        id: rec.itemId,
        name: rec.name,
        displayLabel: rec.displayLabel,
        price: Number(rec.price),
        originalPrice: rec.originalPrice,
        badge: rec.badge || 'DEAL',
        image: safeImageUrl(rec.image),
        unit: rec.unit,
        category: rec.category,
        description: rec.description,
        popularityDefaultRank: 100 + idx,
      });
    });

  // 5. Healthy Picks
  const healthyPicks = [];
  for (const pick of DEFAULT_HEALTHY_PICKS) {
    const ov = overrideMap.get(pick.id);
    if (ov && ov.isDeleted) continue;
    healthyPicks.push(
      ov
        ? {
            id: pick.id,
            title: ov.displayLabel || ov.name,
            price: Number(ov.price),
            details: ov.description,
            image: safeImageUrl(ov.image, pick.image),
            unit: ov.unit,
          }
        : pick
    );
  }
  for (const rec of catalogRecords) {
    if (rec.isCustom && !rec.isDeleted && rec.section === 'healthy-pick') {
      healthyPicks.push({
        id: rec.itemId,
        title: rec.displayLabel || rec.name,
        price: Number(rec.price),
        details: rec.description,
        image: safeImageUrl(rec.image),
        unit: rec.unit,
      });
    }
  }

  // 6. Hero Settings
  const heroSettings = heroRecord
    ? {
        heroTitle: heroRecord.heroTitle || DEFAULT_HERO_SETTINGS.heroTitle,
        heroSubtitle: heroRecord.heroSubtitle || DEFAULT_HERO_SETTINGS.heroSubtitle,
        heroCtaLabel: heroRecord.heroCtaLabel || DEFAULT_HERO_SETTINGS.heroCtaLabel,
        heroImage: safeImageUrl(heroRecord.heroImage, DEFAULT_HERO_SETTINGS.heroImage),
        isCustomized: true,
      }
    : {
        ...DEFAULT_HERO_SETTINGS,
        isCustomized: false,
      };

  // 7. Admin Entries
  const adminEntries = [];
  const seenAdminIds = new Set();

  const pushBuiltIn = (itemId, section, base) => {
    if (seenAdminIds.has(itemId)) return;
    seenAdminIds.add(itemId);
    const ov = overrideMap.get(itemId);
    adminEntries.push({
      itemId,
      section: ov ? ov.section : section,
      name: ov ? ov.name : base.name,
      displayLabel: ov ? ov.displayLabel : base.displayLabel,
      price: ov ? Number(ov.price) : base.price,
      originalPrice: ov && ov.originalPrice !== undefined ? ov.originalPrice : base.originalPrice,
      badge: ov && ov.badge !== undefined ? ov.badge : base.badge,
      unit: ov ? ov.unit : base.unit,
      category: ov ? ov.category : base.category,
      description: ov ? ov.description : base.description,
      image: ov ? safeImageUrl(ov.image, base.image) : base.image,
      locations: ov ? normalizeLocations(ov.locations, base.locations) : base.locations,
      isCustom: false,
      isDeleted: Boolean(ov && ov.isDeleted),
      isEdited: Boolean(ov),
      updatedAtMs: ov ? ov.updatedAtMs : undefined,
    });
  };

  for (const item of BEST_SELLERS) {
    pushBuiltIn(item.id, 'best-seller', { ...item, locations: ALL_LOCATION_KEYS });
  }
  for (const veg of ALL_VEGETABLE_ITEMS) {
    pushBuiltIn(veg.id, 'veggie', { ...veg, locations: getDefaultVegLocations(veg.name) });
  }
  for (const fruit of ALL_FRUIT_ITEMS) {
    pushBuiltIn(fruit.id, 'fruit', { ...fruit, locations: getDefaultFruitLocations(fruit.name) });
  }
  for (const deal of DEFAULT_WEEKLY_DEAL_CARDS) {
    pushBuiltIn(deal.id, 'weekly-deal', { ...deal, locations: ALL_LOCATION_KEYS });
  }
  for (const pick of DEFAULT_HEALTHY_PICKS) {
    pushBuiltIn(pick.id, 'healthy-pick', {
      name: pick.title,
      displayLabel: pick.title,
      price: pick.price,
      unit: pick.unit,
      category: 'wholesome',
      description: pick.details,
      image: pick.image,
      locations: ALL_LOCATION_KEYS,
    });
  }
  for (const rec of catalogRecords) {
    if (rec.isCustom && !seenAdminIds.has(rec.itemId)) {
      seenAdminIds.add(rec.itemId);
      adminEntries.unshift({
        itemId: rec.itemId,
        section: rec.section,
        name: rec.name,
        displayLabel: rec.displayLabel,
        price: Number(rec.price),
        originalPrice: rec.originalPrice,
        badge: rec.badge,
        unit: rec.unit,
        category: rec.category,
        description: rec.description,
        image: safeImageUrl(rec.image),
        locations: normalizeLocations(rec.locations, ALL_LOCATION_KEYS),
        isCustom: true,
        isDeleted: Boolean(rec.isDeleted),
        isEdited: true,
        updatedAtMs: rec.updatedAtMs,
      });
    }
  }

  const allActiveProductsMap = new Map();
  for (const p of [...bestSellers, ...allVegetables, ...allFruits, ...weeklyDeals]) {
    allActiveProductsMap.set(p.id, p);
  }
  for (const pick of healthyPicks) {
    allActiveProductsMap.set(pick.id, {
      id: pick.id,
      name: pick.title,
      displayLabel: pick.title,
      price: pick.price,
      image: pick.image,
      unit: pick.unit,
      category: 'wholesome',
      description: pick.details,
    });
  }

  return {
    bestSellers,
    allVegetables,
    vegetablesByName,
    coreVegetableNames,
    locationVegetableLists,
    allFruits,
    fruitsByName,
    coreFruitNames,
    locationFruitLists,
    weeklyDeals,
    healthyPicks,
    heroSettings,
    allActiveProducts: Array.from(allActiveProductsMap.values()),
    adminEntries,
  };
}

export const FAQ_SECTIONS = [
  {
    heading: 'A. Products and Ordering',
    items: [
      {
        q: 'What products do you sell?',
        a: 'We offer a variety of fresh fruits and vegetables for everyday cooking and consumption.',
      },
      {
        q: 'How can I place an order?',
        a: 'Simply browse our products, add your desired items to your cart, and proceed to checkout.',
      },
      {
        q: 'Are your fruits and vegetables fresh?',
        a: 'We aim to provide fresh and quality products to our customers.',
      },
      {
        q: 'Can I order individual pieces or specific quantities?',
        a: 'Yes, depending on the available products and their listed selling units.',
      },
    ],
  },
  {
    heading: 'B. Shipping and Delivery',
    items: [
      {
        q: 'Do you deliver outside Metro Manila?',
        a: 'Delivery coverage depends on our available shipping locations.',
      },
      {
        q: 'How much is the shipping fee?',
        a: 'Shipping fees vary depending on your delivery location.',
      },
      {
        q: 'Can I track my order?',
        a: 'You can check your order status through your account, if order tracking is available.',
      },
      {
        q: 'What if my order arrives damaged or incomplete?',
        a: 'Please contact our customer support and provide details of the issue so we can assist you.',
      },
    ],
  },
  {
    heading: 'C. Recipes and Community',
    items: [
      {
        q: 'Can I view recipes without creating an account?',
        a: 'Yes, recipes available on the website can be viewed by visitors.',
      },
      {
        q: 'Can I submit my own recipes?',
        a: 'Yes! Registered users can share their own recipes with the community.',
      },
      {
        q: 'Will my submitted recipes be visible to other users?',
        a: 'Yes, recipes approved for publication may be displayed publicly on the website.',
      },
      {
        q: 'Can I edit or delete my submitted recipes?',
        a: "Users may request or manage changes to their submitted recipes, depending on the website's available features.",
      },
      {
        q: 'Do I need to purchase ingredients from your store to submit a recipe?',
        a: 'No. You can share recipes regardless of whether you purchased the ingredients from our store.',
      },
    ],
  },
  {
    heading: 'D. Accounts and Privacy',
    items: [
      {
        q: 'Do I need an account to place an order?',
        a: 'An account may be required to access ordering and account-related features.',
      },
      {
        q: 'Is my personal information safe?',
        a: 'We use appropriate security measures to protect your personal information against unauthorized access and disclosure.',
      },
      {
        q: 'Can other users see my personal information?',
        a: 'Your private account information, such as your email address, password, and delivery address, is not displayed publicly.',
      },
      {
        q: 'Can I change my account information?',
        a: 'Yes, you can update your personal information through your account settings, if the feature is available.',
      },
      {
        q: 'Can I delete my account?',
        a: 'You may request account deletion through our customer support, subject to applicable legal and record-retention requirements.',
      },
      {
        q: 'What should I do if I forget my password?',
        a: 'Use the Forgot Password feature on the login page to reset your password.',
      },
    ],
  },
];

export const ORDER_STATUS_STEPS = [
  'pending',
  'confirmed',
  'packing',
  'in_transit',
  'out_for_delivery',
  'delivered',
];

export const ORDER_STATUS_META = {
  pending: { label: 'Pending' },
  confirmed: { label: 'Confirmed' },
  packing: { label: 'Packing' },
  in_transit: { label: 'In Transit' },
  out_for_delivery: { label: 'Out for Delivery' },
  delivered: { label: 'Delivered' },
  cancelled: { label: 'Cancelled' },
};

export const TRACKING_STEPS = [
  { key: 'pending', label: 'Order Placed', detail: 'Awaiting confirmation from Pitasan Admin' },
  { key: 'confirmed', label: 'Confirmed', detail: 'Order & payment confirmed by Pitasan Farm Hub' },
  { key: 'packing', label: 'Packing', detail: 'Freshly picked & quality-checked' },
  { key: 'in_transit', label: 'In Transit', detail: 'Dispatched from farm hub on delivery route' },
  { key: 'out_for_delivery', label: 'Out for Delivery', detail: 'Rider is near your drop-off area' },
  { key: 'delivered', label: 'Delivered', detail: 'Handed over fresh at your doorstep' },
];

export function buildOrderStatusNotificationCopy(orderId, status, details = {}) {
  const shortId = String(orderId || '').slice(-6);
  const payment = details.paymentMethod || '';
  const area = details.deliveryArea || '';

  switch (status) {
    case 'confirmed':
      return {
        title: `Order #${shortId} Confirmed`,
        message:
          payment === 'e-Wallet' || payment === 'Maya Sandbox'
            ? `Your ${payment} payment has been confirmed! Order #${shortId} is now queued for farm harvest packing.`
            : `Your order #${shortId} (${payment || 'COD'}) has been confirmed and is now being prepared at Pitasan Farm Hub.`,
      };
    case 'packing':
      return {
        title: `Order #${shortId} is Being Packed`,
        message: `Fresh harvest alert! Your produce for Order #${shortId} is currently being quality-checked and packed.`,
      };
    case 'in_transit':
      return {
        title: `Order #${shortId} is On the Way`,
        message: `Your payment & order #${shortId} are confirmed, and our delivery rider is now in transit${area ? ` toward ${area}` : ''}.`,
      };
    case 'out_for_delivery':
      return {
        title: `Order #${shortId} is Out for Delivery`,
        message: `Heads up! Your Pitasan rider is near your drop-off location with Order #${shortId}. Please keep your contact number handy.`,
      };
    case 'delivered':
      return {
        title: `Order #${shortId} Delivered`,
        message: `Order #${shortId} has been delivered fresh to your doorstep. Salamat for supporting local Pitasan farmers!`,
      };
    case 'cancelled':
      return {
        title: `Order #${shortId} Cancelled`,
        message: `Order #${shortId} has been cancelled while pending confirmation.`,
      };
    default:
      return {
        title: `Order #${shortId} Pending Confirmation`,
        message: `Order #${shortId} is currently pending admin confirmation.`,
      };
  }
}

export function getOrderTrackingInfo(order, nowMs = Date.now()) {
  const placedAt = order.createdAtMs && order.createdAtMs > 0 ? order.createdAtMs : nowMs;
  const elapsedSec = Math.max(0, Math.floor((nowMs - placedAt) / 1000));

  let timeAgoText = 'Just now';
  if (elapsedSec >= 30 && elapsedSec < 60) {
    timeAgoText = `${elapsedSec}s ago`;
  } else if (elapsedSec >= 60) {
    const mins = Math.floor(elapsedSec / 60);
    if (mins < 60) timeAgoText = `${mins} min${mins === 1 ? '' : 's'} ago`;
    else {
      const hrs = Math.floor(mins / 60);
      if (hrs < 24) timeAgoText = `${hrs} hr${hrs === 1 ? '' : 's'} ago`;
      else {
        const days = Math.floor(hrs / 24);
        timeAgoText = `${days} day${days === 1 ? '' : 's'} ago`;
      }
    }
  }

  const normalizedStatus = String(order.status || 'pending').toLowerCase();
  if (normalizedStatus === 'cancelled') {
    return {
      stepIndex: -1,
      statusLabel: 'Cancelled',
      headline: 'Order Cancelled',
      whereNow: 'This pending order was cancelled before admin confirmation.',
      etaText: 'Cancelled',
      timeAgoText,
    };
  }

  let stepIndex = 0;
  if (normalizedStatus === 'delivered') stepIndex = 5;
  else if (normalizedStatus === 'out_for_delivery' || normalizedStatus === 'nearby') stepIndex = 4;
  else if (normalizedStatus === 'in_transit') stepIndex = 3;
  else if (normalizedStatus === 'packing') stepIndex = 2;
  else if (normalizedStatus === 'confirmed') stepIndex = 1;

  switch (stepIndex) {
    case 0:
      return {
        stepIndex: 0,
        statusLabel: 'Pending Confirmation',
        headline: 'Waiting for admin confirmation',
        whereNow: 'Order received! Waiting for Pitasan Admin to review and confirm your order.',
        etaText: 'Awaiting admin confirmation',
        timeAgoText,
      };
    case 1:
      return {
        stepIndex: 1,
        statusLabel: 'Order Confirmed',
        headline: 'Order confirmed at Pitasan Farm Hub',
        whereNow: 'Confirmed by admin and queued for morning harvest sorting at Pitasan Farm Packing Station.',
        etaText: 'Est. arrival: 35–45 mins',
        timeAgoText,
      };
    case 2:
      return {
        stepIndex: 2,
        statusLabel: 'Packing Produce',
        headline: 'Your produce is being packed',
        whereNow: 'Pitasan Farm Packing Hub — Quality-checking and sealing your fresh basket.',
        etaText: 'Est. arrival: 25–35 mins',
        timeAgoText,
      };
    case 3:
      return {
        stepIndex: 3,
        statusLabel: 'In Transit',
        headline: 'On the way from the farm hub',
        whereNow: 'Delivery van has left Pitasan Hub and is heading along the main highway toward your area.',
        etaText: 'Est. arrival: 15–20 mins',
        timeAgoText,
      };
    case 4:
      return {
        stepIndex: 4,
        statusLabel: 'Out for Delivery',
        headline: 'Rider is near your street',
        whereNow: 'Barangay Delivery Route — Your Pitasan courier is just a few stops away!',
        etaText: 'Est. arrival: 5–10 mins',
        timeAgoText,
      };
    default:
      return {
        stepIndex: 5,
        statusLabel: 'Delivered',
        headline: 'Delivered fresh to your doorstep',
        whereNow: 'Completed at your delivery address. Enjoy your farm-fresh groceries!',
        etaText: 'Delivered',
        timeAgoText,
      };
  }
}

export async function compressImageToDataUrl(file) {
  if (!file || !String(file.type || '').startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, or WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image file.'));
      el.src = objectUrl;
    });

    const maxDim = 480;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const targetW = Math.max(1, Math.round((img.width || maxDim) * scale));
    const targetH = Math.max(1, Math.round((img.height || maxDim) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is not supported in this browser.');
    }
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const attempts = [
      { mime: 'image/webp', quality: 0.82 },
      { mime: 'image/webp', quality: 0.65 },
      { mime: 'image/jpeg', quality: 0.78 },
      { mime: 'image/jpeg', quality: 0.58 },
      { mime: 'image/jpeg', quality: 0.42 },
    ];

    for (const attempt of attempts) {
      const dataUrl = canvas.toDataURL(attempt.mime, attempt.quality);
      if (dataUrl.length <= 185000) {
        return dataUrl;
      }
    }

    throw new Error('Image is still too large after compression. Please pick a smaller file.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
