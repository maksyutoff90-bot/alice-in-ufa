/* =========================================================
   ALICE IN UFA — данные города, квартиры и активностей
   ========================================================= */
(function () {
  'use strict';

  const TILE = 16;
  const MAP_W = 24;
  const MAP_H = 15;
  const CITY_W = 120;
  const CITY_H = 80;
  const GOAL = 50000;
  const START_MONEY = 300;

  // Дорожная сеть города: пары [первый тайл, последний тайл] полосы
  const ROADS = {
    v: [[8, 11], [32, 35], [56, 59], [80, 83], [104, 107]],
    h: [[8, 11], [30, 33], [52, 55], [74, 77]]
  };

  // Мебель и декор для квартиры: доставка на следующий день
  const FURNITURE = [
    { id: 'rug', name: 'Персидский ковёр', nameEn: 'Persian rug', price: 1200, desc: 'Тёплый узорчатый ковёр в центре комнаты.', descEn: 'A warm patterned rug for the living room.', prop: { type: 'rug', x: 9, y: 11, w: 6, h: 4, passable: true, baseY: 0 } },
    { id: 'chandelier', name: 'Хрустальная люстра', nameEn: 'Crystal chandelier', price: 3200, desc: 'Свет, который делает квартиру дворцом.', descEn: 'Light that turns the flat into a palace.', prop: { type: 'chandelier', x: 14, y: 2, w: 2, h: 2, passable: true } },
    { id: 'nightstand', name: 'Тумбочка с лампой', nameEn: 'Nightstand with lamp', price: 900, desc: 'Дерево, латунь и мягкий свет.', descEn: 'Wood, brass and soft light.', prop: { type: 'nightstand', x: 18, y: 15, w: 1, h: 2 } },
    { id: 'armchair', name: 'Бархатное кресло', nameEn: 'Velvet armchair', price: 1500, desc: 'Стильное кресло с высокой спинкой.', descEn: 'A stylish high-backed armchair.', prop: { type: 'armchair', x: 6, y: 15, w: 2, h: 2 } },
    { id: 'floorLamp', name: 'Латунный торшер', nameEn: 'Brass floor lamp', price: 700, desc: 'Тёплый свет для вечерних разговоров.', descEn: 'Warm light for late conversations.', prop: { type: 'floorLamp', x: 8, y: 2, w: 1, h: 2 } },
    { id: 'bookshelf', name: 'Книжный шкаф', nameEn: 'Bookshelf', price: 1800, desc: 'Книги, растения и пара безделушек.', descEn: 'Books, plants and a few trinkets.', prop: { type: 'bookshelf', x: 16, y: 18, w: 2, h: 2 } },
    { id: 'aquarium', name: 'Аквариум', nameEn: 'Aquarium', price: 2600, desc: 'Живые рыбки и мягкий свет воды.', descEn: 'Live fish and soft water light.', prop: { type: 'aquarium', x: 16, y: 10, w: 3, h: 2 } },
    { id: 'paintingSunset', name: 'Картина «Уфа на закате»', nameEn: 'Painting “Ufa at Sunset”', price: 1400, desc: 'Город, который остался в сердце.', descEn: 'The city that stayed in your heart.', prop: { type: 'paintingSunset', x: 16, y: 0, w: 2, h: 1 } },
    { id: 'paintingPortrait', name: 'Портрет в золочёной раме', nameEn: 'Portrait in a gilded frame', price: 1800, desc: 'Смотрит на тебя, как родной.', descEn: 'Looks at you like family.', prop: { type: 'paintingPortrait', x: 11, y: 0, w: 2, h: 1 } },
    { id: 'paintingAbstract', name: 'Абстракция «Неон»', nameEn: 'Abstract “Neon”', price: 1600, desc: 'Яркое пятно для смелых интерьеров.', descEn: 'A bright statement for bold interiors.', prop: { type: 'paintingAbstract', x: 24, y: 0, w: 2, h: 1 } }
  ];

  // Типы машин: характеристики, цвета и редкость в потоке
  const CAR_TYPES = {
    soviet: {
      name: 'Лада', nameEn: 'Lada',
      price: 3000,
      maxSpeed: 158, accel: 175, turn: 1.9, weight: 4,
      colors: ['#c9a06a', '#b8b0a0', '#8a9a6a', '#c8443b', '#d8d0b8']
    },
    foreign: {
      name: 'Иномарка', nameEn: 'Import',
      price: 7500,
      maxSpeed: 196, accel: 200, turn: 2.2, weight: 3,
      colors: ['#3d6c99', '#c9c9c9', '#5b6b4a', '#8a5a9a', '#2f3d4d']
    },
    sport: {
      name: 'Спорткар', nameEn: 'Sports car',
      price: 30000,
      maxSpeed: 255, accel: 265, turn: 2.6, weight: 1.1,
      colors: ['#c8443b', '#e8b45a', '#3d6c99', '#e05a8f', '#f4ead6']
    },
    suv: {
      name: 'Джип', nameEn: 'SUV',
      price: 12000,
      maxSpeed: 182, accel: 190, turn: 1.8, weight: 1.5,
      colors: ['#3f5a3a', '#2f3a3a', '#7a6a4a', '#8a3a3a', '#4a5a6a']
    },
    police: {
      name: 'Полиция', nameEn: 'Police',
      maxSpeed: 208, accel: 220, turn: 2.2, weight: 0,
      colors: ['#e8eef4']
    }
  };

  // Стоянка у дома: 4 места на тротуаре перед подъездом
  const PARKING = {
    x: 24, y: 28, w: 8, h: 2,
    slots: [
      { x: 25, y: 28 }, { x: 27, y: 28 },
      { x: 29, y: 28 }, { x: 31, y: 28 }
    ]
  };

  const LEVELS = [
    { xp: 0, name: 'Новичок' },
    { xp: 1, name: 'Визажист' }
  ];

  const INTERIOR_APARTMENT = {
    ground: '#b3804c', ground2: '#a87440', ground3: '#b98757',
    path: '#8a4a3a', path2: '#7a3f32', path3: '#9a5a48',
    wall: '#e6d3ac', wall2: '#d8c298', roof: '#a8865e',
    water: '#31536f', water2: '#274660', foliage: '#4a6b4a',
    accent: '#e8b45a', snow: '#eef4f2', parquet: true, texturedWall: true, hiDetail: true
  };

  const CITY = {
    ground: '#557f49', ground2: '#4c7541', ground3: '#5f8b52',
    path: '#9a9c98', path2: '#8b8d89', path3: '#a8aaa4',
    wall: '#a08a72', wall2: '#806b56', roof: '#4a3a2e',
    water: '#31536f', water2: '#274660', foliage: '#4a6b4a',
    accent: '#e8b45a', snow: '#eef4f2', road: '#3b3f45'
  };

  const SALON = {
    ground: '#e2d5c4', ground2: '#d4c5b2', ground3: '#eee3d4',
    path: '#b06a7a', path2: '#9a5868', path3: '#c07c8a',
    wall: '#7a5566', wall2: '#654455', roof: '#4a2f3d',
    water: '#3b7397', water2: '#2e5f7f', foliage: '#4f8b5c',
    accent: '#e8b45a', snow: '#eef4f2'
  };

  const BAR = {
    ground: '#3a2438', ground2: '#321e30', ground3: '#442a40',
    path: '#5a2f4a', path2: '#4a263c', path3: '#6a3a56',
    wall: '#2a1a28', wall2: '#21141f', roof: '#160d15',
    water: '#3b7397', water2: '#2e5f7f', foliage: '#4f6b4a',
    accent: '#e05a8f', snow: '#eef4f2'
  };

  const CLUB = {
    ground: '#171a2a', ground2: '#12151f', ground3: '#1d2032',
    path: '#3a2a5a', path2: '#2c2046', path3: '#4a356e',
    wall: '#141422', wall2: '#0e0e18', roof: '#09090f',
    water: '#3b7397', water2: '#2e5f7f', foliage: '#3f5b4a',
    accent: '#5ad8ff', snow: '#eef4f2'
  };

  const BAKERY = {
    ground: '#e8dcc8', ground2: '#dccfba', ground3: '#f2e6d4',
    path: '#c9a06a', path2: '#b88d57', path3: '#d9b47a',
    wall: '#8a5a3a', wall2: '#6f4528', roof: '#4a2e22',
    water: '#3b7397', water2: '#2e5f7f', foliage: '#4f8b5c',
    accent: '#e8b45a', snow: '#eef4f2'
  };

  const STORE = {
    ground: '#d8d4c8', ground2: '#ccc8bc', ground3: '#e4e0d4',
    path: '#b8b4a8', path2: '#a8a498', path3: '#c8c4b8',
    wall: '#4a5a6a', wall2: '#3a4a5a', roof: '#2f3a46',
    water: '#3b7397', water2: '#2e5f7f', foliage: '#4f8b5c',
    accent: '#e8b45a', snow: '#eef4f2'
  };

  const CAFE = {
    ground: '#b8895a', ground2: '#a8784a', ground3: '#c99a66',
    path: '#7b3b3b', path2: '#693030', path3: '#8a4a4a',
    wall: '#5b6b4a', wall2: '#4a593c', roof: '#3a4530',
    water: '#3b7397', water2: '#2e5f7f', foliage: '#5b8f5a',
    accent: '#e8b45a', snow: '#eef4f2'
  };

  /* ------------------------- генератор большого города ------------------------- */
  function makeCityMap() {
    const g = Array.from({ length: CITY_H }, () => Array(CITY_W).fill('.'));

    // река Белая на западе и набережная
    for (let y = 0; y < CITY_H; y++) {
      for (let x = 0; x < 5; x++) g[y][x] = '~';
      for (let x = 5; x < 8; x++) g[y][x] = ',';
    }

    const vRoads = ROADS.v;
    const hRoads = ROADS.h;

    // тротуары вокруг дорог
    for (const [x0, x1] of vRoads) {
      for (let y = 0; y < CITY_H; y++) {
        for (let x = x0 - 2; x <= x1 + 2; x++) {
          if (x >= 5 && x < CITY_W && (x < x0 || x > x1)) g[y][x] = ',';
        }
      }
    }
    for (const [y0, y1] of hRoads) {
      for (let x = 5; x < CITY_W; x++) {
        for (let y = y0 - 2; y <= y1 + 2; y++) {
          if (y >= 0 && y < CITY_H && (y < y0 || y > y1)) g[y][x] = ',';
        }
      }
    }

    // дороги
    for (const [y0, y1] of hRoads) {
      for (let y = y0; y <= y1; y++) for (let x = 5; x < CITY_W; x++) g[y][x] = 'h';
    }
    for (const [x0, x1] of vRoads) {
      for (let x = x0; x <= x1; x++) for (let y = 0; y < CITY_H; y++) g[y][x] = 'v';
    }
    for (const [x0, x1] of vRoads) {
      for (const [y0, y1] of hRoads) {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = 'r';
      }
    }

    // кварталы: 4 x 3
    const blockCols = [14, 38, 62, 86];
    const blockRows = [14, 36, 58];
    for (const x0 of blockCols) {
      for (const y0 of blockRows) {
        for (let y = y0; y < y0 + 16; y++) {
          for (let x = x0; x < x0 + 18; x++) g[y][x] = '.';
        }
        // дорожки вдоль фасадов и по бокам
        for (let x = x0; x < x0 + 18; x++) {
          g[y0 + 6][x] = ',';
          g[y0 + 14][x] = ',';
        }
        for (let y = y0; y < y0 + 16; y++) {
          g[y][x0] = ',';
          g[y][x0 + 17] = ',';
        }
        for (let y = y0 + 6; y <= y0 + 14; y++) {
          g[y][x0 + 8] = ',';
          g[y][x0 + 9] = ',';
        }
      }
    }

    // набережная и парк справа
    for (let y = 0; y < CITY_H; y++) {
      for (let x = 110; x < CITY_W; x++) {
        g[y][x] = (x === 110 || x === 111) ? ',' : '.';
      }
    }
    // верхняя и нижняя зелёные зоны
    for (let x = 5; x < CITY_W; x++) {
      if (g[0][x] === '.') g[0][x] = '.';
      if (g[1][x] === '.') g[1][x] = '.';
      if (g[CITY_H - 1][x] === '.') g[CITY_H - 1][x] = '.';
    }

    function deco(ch, x, y) {
      if (y > 0 && y < CITY_H - 1 && x > 4 && x < CITY_W && g[y][x] === '.') g[y][x] = ch;
    }

    // деревья по верхней кромке
    for (let x = 6; x < CITY_W - 2; x += 7) {
      deco('t', x, 2);
      deco('t', x + 3, 4);
    }
    // набережная
    for (let y = 10; y < CITY_H - 3; y += 7) {
      deco('l', 6, y);
      deco('t', 5, y + 3);
    }
    // правый парк
    for (let y = 8; y < CITY_H - 4; y += 6) {
      deco('t', 113 + (y % 4), y);
      if (y % 12 === 0) deco('l', 111, y);
    }
    // парк в центре и скверы
    const trees = [
      [40, 38], [53, 38], [40, 49], [53, 49], [42, 40], [51, 40],
      [42, 47], [51, 47], [19, 22], [28, 22], [43, 44], [52, 43]
    ];
    for (const [x, y] of trees) deco('t', x, y);
    // фонари на перекрёстках
    for (const [x0] of vRoads) {
      for (const [y0] of hRoads) {
        deco('l', x0 - 3, y0 - 3);
        deco('l', x0 + 4, y0 + 4);
      }
    }

    return g.map(row => row.join(''));
  }

  const CITY_MAP = makeCityMap();

  /* ------------------------------- POI ------------------------------- */
  const POIS = [
    { id: 'home', x: 23, y: 28, name: 'Квартира', nameEn: 'Apartment', kind: 'home' },
    { id: 'salon', x: 47, y: 28, name: 'Салон «Айгуль»', nameEn: 'Aigul Salon', kind: 'salon' },
    { id: 'cafe', x: 71, y: 28, name: 'Кофейня «Кумыс»', nameEn: 'Kumys Cafe', kind: 'cafe' },
    { id: 'store', x: 92, y: 28, name: 'Магазин', nameEn: 'Store', kind: 'store' },
    { id: 'pharmacy', x: 101, y: 28, name: 'Аптека', nameEn: 'Pharmacy', kind: 'pharmacy' },
    { id: 'gym', x: 22, y: 50, name: 'Спортзал', nameEn: 'Gym', kind: 'gym' },
    { id: 'furniture', x: 23, y: 47, name: 'Мебельный магазин', nameEn: 'Furniture store', kind: 'furniture' },
    { id: 'terminal', x: 46, y: 47, name: 'Терминал', nameEn: 'Terminal', kind: 'terminal' },
    { id: 'bar', x: 70, y: 50, name: 'Бар «Уфа»', nameEn: 'Ufa Bar', kind: 'bar' },
    { id: 'club', x: 43, y: 47, name: 'Ночной клуб «Неон»', nameEn: 'Neon Nightclub', kind: 'club' },
    { id: 'police', x: 91, y: 50, name: 'Полиция', nameEn: 'Police', kind: 'police' },
    { id: 'school', x: 99, y: 50, name: 'Автошкола', nameEn: 'Driving school', kind: 'school' },
    { id: 'bakery', x: 71, y: 20, name: 'Пекарня', nameEn: 'Bakery', kind: 'bakery' },
    { id: 'photo', x: 68, y: 72, name: 'Фотостудия', nameEn: 'Photo studio', kind: 'photo' },
    { id: 'market', x: 46, y: 72, name: 'Рынок', nameEn: 'Market', kind: 'market' },
    { id: 'range', x: 91, y: 72, name: 'Тир', nameEn: 'Shooting range', kind: 'range' },
    { id: 'mine', x: 99, y: 72, name: 'Шахта', nameEn: 'Mine', kind: 'mine' },
    { id: 'park', x: 44, y: 44, name: 'Парк Салавата', nameEn: 'Salavat Park', kind: 'park' },
    { id: 'embankment', x: 114, y: 50, name: 'Набережная', nameEn: 'Embankment', kind: 'park' }
  ];

  const BAR_QUESTS = [
    {
      id: 'crate', name: 'Ящик для бара', nameEn: 'Crate for the bar',
      desc: 'Найди ящик с напитками на набережной и принеси в бар.',
      descEn: 'Find the drinks crate on the embankment and bring it back to the bar.',
      targets: [{ x: 114, y: 50, label: 'Набережная', labelEn: 'Embankment' }],
      reward: 300, item: '📦'
    },
    {
      id: 'flyers', name: 'Листовки бара', nameEn: 'Bar flyers',
      desc: 'Раздай листовки у кофейни и магазина, потом вернись в бар.',
      descEn: 'Hand out flyers at the cafe and the store, then return to the bar.',
      targets: [
        { x: 71, y: 28, label: 'Кофейня «Кумыс»', labelEn: 'Kumys Cafe' },
        { x: 92, y: 28, label: 'Магазин', labelEn: 'Store' }
      ],
      reward: 250, item: '📄'
    }
  ];

  const COURIER_SPOTS = [
    { id: 'cafe', x: 71, y: 28, name: 'Кофейня «Кумыс»', nameEn: 'Kumys Cafe', address: 'ул. Ленина, 3', addressEn: '3 Lenina St', kind: 'pickup' },
    { id: 'salon', x: 47, y: 28, name: 'Салон «Айгуль»', nameEn: 'Aigul Salon', address: 'ул. Ленина, 8', addressEn: '8 Lenina St', kind: 'pickup' },
    { id: 'store', x: 92, y: 28, name: 'Магазин', nameEn: 'Store', address: 'ул. Гоголя, 1', addressEn: '1 Gogol St', kind: 'pickup' },
    { id: 'bar', x: 70, y: 50, name: 'Бар «Уфа»', nameEn: 'Ufa Bar', address: 'ул. Советская, 9', addressEn: '9 Sovetskaya St', kind: 'pickup' },
    { id: 'photo', x: 68, y: 72, name: 'Фотостудия', nameEn: 'Photo studio', address: 'ул. Заречная, 4', addressEn: '4 Zarechnaya St', kind: 'pickup' },
    { id: 'market', x: 46, y: 72, name: 'Рынок', nameEn: 'Market', address: 'ул. Заречная, 1', addressEn: '1 Zarechnaya St', kind: 'pickup' },

    { id: 'home', x: 23, y: 28, name: 'Квартира Элис', nameEn: "Alice's flat", address: 'ул. Ленина, 12', addressEn: '12 Lenina St', kind: 'drop' },
    { id: 'house7', x: 19, y: 72, name: 'Жилой дом', nameEn: 'Residential house', address: 'ул. Заречная, 7', addressEn: '7 Zarechnaya St', kind: 'drop' },
    { id: 'house9', x: 27, y: 72, name: 'Жилой дом', nameEn: 'Residential house', address: 'ул. Заречная, 9', addressEn: '9 Zarechnaya St', kind: 'drop' },
    { id: 'gym', x: 22, y: 50, name: 'Спортзал', nameEn: 'Gym', address: 'ул. Советская, 5', addressEn: '5 Sovetskaya St', kind: 'drop' },
    { id: 'police', x: 91, y: 50, name: 'Полиция', nameEn: 'Police', address: 'ул. Октябрьская, 2', addressEn: '2 Oktyabrskaya St', kind: 'drop' },
    { id: 'school', x: 99, y: 50, name: 'Автошкола', nameEn: 'Driving school', address: 'ул. Октябрьская, 4', addressEn: '4 Oktyabrskaya St', kind: 'drop' },
    { id: 'pharmacy', x: 101, y: 28, name: 'Аптека', nameEn: 'Pharmacy', address: 'ул. Гоголя, 3', addressEn: '3 Gogol St', kind: 'drop' },
    { id: 'park', x: 44, y: 44, name: 'Парк Салавата', nameEn: 'Salavat Park', address: 'Парк Салавата', addressEn: 'Salavat Park', kind: 'drop' },
    { id: 'embankment', x: 114, y: 50, name: 'Набережная', nameEn: 'Embankment', address: 'Набережная Белой', addressEn: 'Belaya Embankment', kind: 'drop' },
    { id: 'busstop', x: 12, y: 45, name: 'Остановка', nameEn: 'Bus stop', address: 'ул. Ленина, 1', addressEn: '1 Lenina St', kind: 'drop' },
    { id: 'metro', x: 54, y: 29, name: 'Метро «Центр»', nameEn: 'Centre Metro', address: 'пр. Октября, 1', addressEn: '1 Oktyabrya Ave', kind: 'drop' }
  ];

  const DISTRICTS = [
    { x0: 0, y0: 0, x1: 59, y1: 31, name: 'Центр', nameEn: 'Centre' },
    { x0: 60, y0: 0, x1: 120, y1: 31, name: 'Сипайлово', nameEn: 'Sipaylovo' },
    { x0: 0, y0: 32, x1: 59, y1: 55, name: 'Советский', nameEn: 'Sovetsky' },
    { x0: 60, y0: 32, x1: 120, y1: 55, name: 'Октябрь', nameEn: 'Oktyabr' },
    { x0: 0, y0: 56, x1: 59, y1: 80, name: 'Затон', nameEn: 'Zaton' },
    { x0: 60, y0: 56, x1: 120, y1: 80, name: 'Дёма', nameEn: 'Dema' }
  ];

  const CAR_SPAWN = { x: 27, y: 30, angle: 0 };

  /* --------------------------- здания города --------------------------- */
  function bld(x, y, w, h, doorX, opts) {
    return Object.assign({
      type: 'building', x, y, w, h,
      door: (doorX - x + 0.5) / w
    }, opts);
  }

  const CITY_PROPS = [
    /* ---------- Центр: квартира, салон, кафе ---------- */
    bld(16, 23, 14, 5, 23, {
      kind: 'apartment', sign: 'ДОМ', signEn: 'HOME', sub: 'УЛ. ЛЕНИНА 12', subEn: '12 LENINA ST',
      address: '12', title: 'Квартира', titleEn: 'Apartment',
      action: 'enter', to: 'apartment', spawn: [11, 10]
    }),
    bld(16, 15, 14, 5, 23, {
      kind: 'apartment', sign: 'ЖИЛОЙ ДОМ', signEn: 'APARTMENTS', sub: 'УЛ. ЛЕНИНА 10', subEn: '10 LENINA ST',
      address: '10'
    }),
    bld(40, 23, 14, 5, 47, {
      kind: 'salon', sign: 'АЙГУЛЬ', signEn: 'AIGUL', sub: 'САЛОН КРАСОТЫ', subEn: 'BEAUTY SALON',
      address: '8', title: 'Салон «Айгуль»', titleEn: 'Aigul Salon',
      action: 'enter', to: 'salon', spawn: [11, 11]
    }),
    bld(40, 15, 14, 5, 47, {
      kind: 'office', sign: 'ОФИС', signEn: 'OFFICE', sub: 'АРЕНДА ПОМЕЩЕНИЙ', subEn: 'SPACE FOR RENT',
      address: '6'
    }),
    bld(64, 23, 14, 5, 71, {
      kind: 'cafe', sign: 'КУМЫС', signEn: 'KUMYS', sub: 'КОФЕЙНЯ', subEn: 'COFFEE HOUSE',
      address: '3', title: 'Кофейня «Кумыс»', titleEn: 'Kumys Cafe',
      action: 'enter', to: 'cafe', spawn: [11, 11]
    }),
    bld(64, 15, 14, 5, 71, {
      kind: 'bakery', sign: 'ПЕКАРНЯ', signEn: 'BAKERY', sub: 'СВЕЖИЙ ХЛЕБ', subEn: 'FRESH BREAD',
      address: '5', title: 'Пекарня «Уфа»', titleEn: 'Ufa Bakery',
      action: 'enter', to: 'bakery', spawn: [5, 10]
    }),
    bld(88, 23, 9, 5, 92, {
      kind: 'store', sign: 'МАГАЗИН', signEn: 'STORE', sub: 'ПРОДУКТЫ 24', subEn: 'GROCERIES 24H',
      address: '1', title: 'Магазин', titleEn: 'Store',
      action: 'enter', to: 'store', spawn: [5, 10]
    }),
    bld(99, 23, 5, 5, 101, {
      kind: 'pharmacy', sign: 'АПТЕКА', signEn: 'PHARMACY', sub: '24 ЧАСА', subEn: 'OPEN 24H',
      address: '3', title: 'Аптека', titleEn: 'Pharmacy',
      action: 'enter', to: 'pharmacy', spawn: [5, 10]
    }),
    bld(42, 41, 8, 3, 44, {
      kind: 'generic', sign: 'ПАРК', signEn: 'PARK', sub: 'САЛАВАТ', subEn: 'SALAVAT',
      address: 'Парк', title: 'Парк Салавата', titleEn: 'Salavat Park',
      action: 'enter', to: 'park', spawn: [5, 10]
    }),
    bld(108, 46, 8, 4, 114, {
      kind: 'generic', sign: 'НАБЕРЕЖНАЯ', signEn: 'EMBANKMENT', sub: 'БЕЛАЯ', subEn: 'BELAYA',
      address: 'Набережная', title: 'Набережная', titleEn: 'Embankment',
      action: 'enter', to: 'embankment', spawn: [5, 10]
    }),
    bld(88, 15, 14, 5, 92, {
      kind: 'generic', sign: 'ТЦ УФА', signEn: 'UFA MALL', sub: 'МАГАЗИНЫ', subEn: 'SHOPS',
      address: '1А', title: 'ТЦ «Уфа»', titleEn: 'Ufa Mall',
      action: 'enter', to: 'mall', spawn: [5, 10]
    }),

    /* ---------- Советский район: спортзал, площадь, бар ---------- */
    bld(16, 45, 12, 5, 22, {
      kind: 'gym', sign: 'СПОРТЗАЛ', signEn: 'GYM', sub: 'ФИТНЕС · БОКС', subEn: 'FITNESS · BOXING',
      address: '5', title: 'Спортзал', titleEn: 'Gym',
      action: 'activity', activity: 'gym'
    }),
    bld(16, 37, 14, 5, 23, {
      kind: 'furniture', sign: 'МЕБЕЛЬ', signEn: 'FURNITURE', sub: 'ДИВАНЫ · КРОВАТИ · ДЕКОР', subEn: 'SOFAS · BEDS · DECOR',
      address: '7', title: 'Мебельный магазин', titleEn: 'Furniture store',
      action: 'activity', activity: 'furnitureStore'
    }),
    bld(64, 45, 12, 5, 70, {
      kind: 'bar', sign: 'БАР', signEn: 'BAR', sub: 'УФА · 24 ЧАСА', subEn: 'UFA · OPEN 24H',
      address: '9', title: 'Бар «Уфа»', titleEn: 'Ufa Bar',
      action: 'enter', to: 'bar', spawn: [5, 10]
    }),
    bld(64, 37, 14, 5, 71, {
      kind: 'office', sign: 'БИЗНЕС-ЦЕНТР', signEn: 'BUSINESS CENTRE', sub: 'ОФИСЫ', subEn: 'OFFICES',
      address: '11'
    }),
    bld(40, 37, 6, 5, 43, {
      kind: 'club', sign: 'NEON', signEn: 'NEON', sub: 'НОЧНОЙ КЛУБ · БАР', subEn: 'NIGHTCLUB · BAR',
      address: '13', title: 'Ночной клуб «Неон»', titleEn: 'Neon Nightclub',
      action: 'enter', to: 'club', spawn: [11, 11]
    }),
    bld(88, 45, 6, 5, 91, {
      kind: 'police', sign: 'ПОЛИЦИЯ', signEn: 'POLICE', sub: 'ОТДЕЛ №3', subEn: 'STATION 3',
      address: '2', title: 'Полиция', titleEn: 'Police',
      action: 'hubTab', hubTab: 'study'
    }),
    bld(96, 45, 6, 5, 99, {
      kind: 'school', sign: 'АВТОШКОЛА', signEn: 'DRIVING SCHOOL', sub: 'КАТЕГОРИЯ B', subEn: 'CATEGORY B',
      address: '4', title: 'Автошкола', titleEn: 'Driving school',
      action: 'hubTab', hubTab: 'study'
    }),
    bld(88, 37, 14, 5, 95, {
      kind: 'generic', sign: 'БАНК', signEn: 'BANK', sub: 'УФА', subEn: 'UFA',
      address: '2А', title: 'Банк', titleEn: 'Bank',
      action: 'activity', activity: 'bank'
    }),

    /* ---------- Затон и Дёма: жильё, рынок, фото, тир, шахта ---------- */
    bld(16, 67, 6, 5, 19, {
      kind: 'home', sign: 'ДОМ', signEn: 'HOME', sub: 'УЛ. ЗАРЕЧНАЯ 7', subEn: '7 ZARECHNAYA ST',
      address: '7', title: 'Жилой дом', titleEn: 'Residential house'
    }),
    bld(24, 67, 6, 5, 27, {
      kind: 'home', sign: 'ДОМ', signEn: 'HOME', sub: 'УЛ. ЗАРЕЧНАЯ 9', subEn: '9 ZARECHNAYA ST',
      address: '9', title: 'Жилой дом', titleEn: 'Residential house'
    }),
    bld(16, 59, 14, 5, 23, {
      kind: 'apartment', sign: 'ЖИЛОЙ ДОМ', signEn: 'APARTMENTS', sub: 'УЛ. ЗАРЕЧНАЯ 5', subEn: '5 ZARECHNAYA ST',
      address: '5'
    }),
    bld(40, 67, 12, 5, 46, {
      kind: 'market', sign: 'РЫНОК', signEn: 'MARKET', sub: 'ОВОЩИ · МЯСО · МЁД', subEn: 'GREENS · MEAT · HONEY',
      address: '1', title: 'Рынок', titleEn: 'Market',
      action: 'enter', to: 'market', spawn: [5, 10]
    }),
    bld(40, 59, 14, 5, 47, {
      kind: 'office', sign: 'ПОЧТА', signEn: 'POST', sub: 'УФА', subEn: 'UFA',
      address: '3', title: 'Почта', titleEn: 'Post office',
      action: 'activity', activity: 'post'
    }),
    bld(64, 67, 8, 5, 68, {
      kind: 'photo', sign: 'ФОТО', signEn: 'PHOTO', sub: 'СТУДИЯ', subEn: 'STUDIO',
      address: '4', title: 'Фотостудия', titleEn: 'Photo studio',
      action: 'enter', to: 'photoStudio', spawn: [5, 10]
    }),
    bld(74, 67, 8, 5, 78, {
      kind: 'bakery', sign: 'ПЕКАРНЯ', signEn: 'BAKERY', sub: 'ВЫПЕЧКА', subEn: 'PASTRY',
      address: '6'
    }),
    bld(64, 59, 14, 5, 71, {
      kind: 'apartment', sign: 'ЖИЛОЙ ДОМ', signEn: 'APARTMENTS', sub: 'УЛ. ЗАРЕЧНАЯ 2', subEn: '2 ZARECHNAYA ST',
      address: '2'
    }),
    bld(88, 67, 6, 5, 91, {
      kind: 'range', sign: 'ТИР', signEn: 'RANGE', sub: 'СТРЕЛЬБА', subEn: 'SHOOTING',
      address: '6', title: 'Тир', titleEn: 'Shooting range',
      action: 'hubTab', hubTab: 'study'
    }),
    bld(96, 67, 6, 5, 99, {
      kind: 'mine', sign: 'ШАХТА', signEn: 'MINE', sub: 'УФА', subEn: 'UFA',
      address: '8', title: 'Шахта', titleEn: 'Mine',
      action: 'mine'
    }),
    bld(88, 59, 14, 5, 95, {
      kind: 'generic', sign: 'СКЛАД', signEn: 'WAREHOUSE', sub: 'АРЕНДА', subEn: 'FOR RENT',
      address: '8А'
    }),

    /* ---------- центральная площадь ---------- */
    { type: 'terminal', x: 43, y: 44, w: 6, h: 3, action: 'hub', title: 'Городской терминал', titleEn: 'City terminal' },
    { type: 'monument', x: 48, y: 38, w: 3, h: 4, action: 'inspect', title: 'Памятник Салавату Юлаеву', titleEn: 'Salavat Yulaev Monument', fact: 'Салават Юлаев — национальный герой Башкортостана. Памятник на берегу реки Белой считается одним из самых больших конных памятников России.', factEn: 'Salavat Yulaev is a national hero of Bashkortostan. The monument on the Belaya River is one of the largest equestrian monuments in Russia.' },
    { type: 'fountain', x: 40, y: 43, w: 3, h: 2 },
    { type: 'taxiStand', x: 52, y: 48, w: 2, h: 2, action: 'hubTab', hubTab: 'work', title: 'Стойка такси', titleEn: 'Taxi stand' },
    { type: 'bench', x: 42, y: 47, w: 2, h: 1 },
    { type: 'bench', x: 54, y: 44, w: 2, h: 1 },
    { type: 'bench', x: 112, y: 38, w: 2, h: 1 },
    { type: 'bench', x: 112, y: 56, w: 2, h: 1 }
  ];

  /* ------------------------------ квартира ------------------------------ */
  const APARTMENT = {
    id: 'apartment',
    name: 'Квартира',
    tag: 'Дом, милый дом',
    welcome: 'Ваша с Робертом квартира в Уфе.',
    ambient: 'none',
    outdoor: false,
    theme: INTERIOR_APARTMENT,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwwwwwwww',
      'w...........................w',
      'w...........................w',
      'w...........................w',
      'w...........................w',
      'w...........................w',
      'w...........................w',
      'w...................wwwwwwwww',
      'w...................w.......w',
      'w...................w.......w',
      'w...................w.......w',
      'w...................w.......w',
      'w...................w.......w',
      'w...................w.......w',
      'w...........................w',
      'w...........................w',
      'w...................w.......w',
      'w...................w.......w',
      'w...................w.......w',
      'w...................w.......w',
      'w...................w.......w',
      'w...................w.......w',
      'wwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    ],
    spawn: [14, 18],
    npc: {
      name: 'Роберт', role: 'твой парень', x: 12, y: 8,
      look: { skin: '#e3b48d', hair: '#3b2a20', coat: '#c8443b', hat: '#c8443b', hatType: 'none', scarf: '#a83232', pants: '#315f8f', noStar: true, hero: 'robert' },
      greeting: [
        'Доброе утро, Элис! Как тебе наша квартира в Уфе?',
        'Мы переехали совсем недавно. Твоя цель — заработать $50 000 на квартиру в Таиланде и собственную студию макияжа.',
        'Компьютер в углу — ищи работу. Или выйди в город: салон, кафе, рынок — всё в паре кварталов.',
        'Если устанешь — отдохни, поспи или поиграем в приставку. Я рядом.'
      ],
      questions: [],
      after: [
        'Как продвигается? Компьютер в углу, салон в центре, кафе через дорогу.',
        'Не забывай отдыхать, Элис. И помни: я горжусь тобой.'
      ]
    },
    props: [
      /* пол: ковёр в гостиной и плитка в ванной комнате */
      { type: 'rug', x: 8, y: 8, w: 9, h: 7, passable: true, baseY: 0 },
      { type: 'bathFloor', x: 21, y: 8, w: 7, h: 13, passable: true, baseY: 0 },
      { type: 'bathMat', x: 22, y: 17, w: 3, h: 2, passable: true, baseY: 0 },
      /* кухня вдоль верхней стены + остров, как на референсе */
      { type: 'kitchen', x: 1, y: 1, w: 8, h: 3, action: 'kitchen', title: 'Кухня', titleEn: 'Kitchen' },
      { type: 'island', x: 3, y: 6, w: 5, h: 2, action: 'kitchen', title: 'Кухонный остров', titleEn: 'Kitchen island' },
      { type: 'pendant', x: 4, y: 4, w: 1, h: 1, passable: true, action: 'lamp', title: 'Подвесной светильник', titleEn: 'Pendant lamp' },
      { type: 'pendant', x: 6, y: 4, w: 1, h: 1, passable: true, action: 'lamp', title: 'Подвесной светильник', titleEn: 'Pendant lamp' },
      { type: 'pendant', x: 8, y: 4, w: 1, h: 1, passable: true, action: 'lamp', title: 'Подвесной светильник', titleEn: 'Pendant lamp' },
      /* стена с ТВ, книжный шкаф, гардеробная, окно и картины */
      { type: 'tv', x: 10, y: 1, w: 6, h: 3, action: 'tv', title: 'Телевизор с приставкой', titleEn: 'TV & console' },
      { type: 'bookshelf', x: 17, y: 1, w: 2, h: 3, action: 'bookshelf', title: 'Книжный шкаф', titleEn: 'Bookshelf' },
      { type: 'wardrobe', x: 19, y: 1, w: 2, h: 3, action: 'mirror', title: 'Гардеробная', titleEn: 'Walk-in closet' },
      { type: 'window', x: 22, y: 0, w: 6, h: 1, action: 'window', title: 'Окно с видом на город', titleEn: 'City window' },
      { type: 'paintingPortrait', x: 9, y: 0, w: 1, h: 1, action: 'painting', title: 'Портрет в раме', titleEn: 'Framed portrait' },
      { type: 'paintingAbstract', x: 16, y: 0, w: 1, h: 1, action: 'painting', title: 'Абстрактная картина', titleEn: 'Abstract painting' },
      { type: 'paintingSunset', x: 21, y: 0, w: 1, h: 1, action: 'painting', title: 'Картина «Уфа на закате»', titleEn: 'Painting "Ufa at sunset"' },
      /* большая кровать вместо дивана: изголовьем к югу, лицом к телевизору */
      { type: 'bed', x: 10, y: 9, w: 5, h: 5, rot: 2, action: 'bed', title: 'Кровать', titleEn: 'Bed' },
      { type: 'nightstand', x: 9, y: 13, w: 1, h: 2, action: 'nightstand', title: 'Тумбочка с лампой', titleEn: 'Nightstand with lamp' },
      { type: 'nightstand', x: 15, y: 13, w: 1, h: 2, action: 'nightstand', title: 'Тумбочка с лампой', titleEn: 'Nightstand with lamp' },
      /* обеденная зона */
      { type: 'diningTable', x: 2, y: 13, w: 5, h: 4, action: 'dining', title: 'Обеденный стол', titleEn: 'Dining table' },
      /* ванная комната справа: душевая, туалет, раковина, ванна */
      { type: 'showerSpot', x: 23, y: 8, w: 4, h: 4, action: 'shower', title: 'Душевая', titleEn: 'Shower' },
      { type: 'toilet', x: 21, y: 12, w: 1, h: 2, action: 'toilet', title: 'Туалет', titleEn: 'Toilet' },
      { type: 'sink', x: 21, y: 15, w: 2, h: 2, action: 'sink', title: 'Раковина', titleEn: 'Washbasin' },
      { type: 'bath', x: 22, y: 19, w: 4, h: 2, action: 'bath', title: 'Ванна', titleEn: 'Bathtub' },
      { type: 'plant', x: 26, y: 17, w: 1, h: 1, action: 'plant', title: 'Папоротник', titleEn: 'Fern' },
      /* музыкальный уголок и техника */
      { type: 'record', x: 17, y: 5, w: 2, h: 1, action: 'record', title: 'Проигрыватель', titleEn: 'Record player' },
      { type: 'vacuum', x: 17, y: 16, w: 1, h: 1, passable: true, action: 'vacuum', title: 'Робот-пылесос', titleEn: 'Robot vacuum' },
      { type: 'computer', x: 1, y: 18, w: 2, h: 2, action: 'computer', title: 'Компьютер', titleEn: 'Computer' },
      { type: 'workbench', x: 1, y: 20, w: 2, h: 2, action: 'workbench', title: 'Верстак', titleEn: 'Workbench' },
      { type: 'plant', x: 1, y: 12, w: 1, h: 1, action: 'plant', title: 'Фикус', titleEn: 'Ficus' },
      { type: 'door', x: 13, y: 20, w: 2, h: 2, action: 'door', to: 'street', spawn: [23, 28], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ],
    cat: [16, 16]
  };

  /* -------------------------------- УФА -------------------------------- */
  const STREET = {
    id: 'street',
    name: 'Уфа',
    tag: 'Большой город, большие мечты',
    welcome: 'Шумный город: дороги, кварталы, вывески. Работа и заказы здесь.',
    ambient: 'leaves',
    outdoor: true,
    theme: CITY,
    map: CITY_MAP,
    spawn: [23, 28],
    npc: {
      name: 'Гульнара', role: 'соседка', x: 28, y: 28,
      look: { skin: '#e5b489', hair: '#4a3324', coat: '#7b4b8a', hat: '#f4ead6', hatType: 'scarf', item: 'bag', pants: '#33414f' },
      greeting: [
        'Исәнмесез! Ты, наверное, Элис, та самая девушка Роберта?',
        'Уфа — большой город. Здесь можно и поработать, и отдохнуть.',
        'Курьерские заказы берут в городском терминале на площади. Заказ нужно забрать и отнести по адресу.'
      ],
      questions: [],
      after: ['Удачи с работой, милая! Если что — я рядом.']
    },
    visitors: [
      {
        id: 'ufa-mark', name: 'Марк', role: 'фотограф', x: 50, y: 44, hours: [9, 20],
        look: { skin: '#e0b08a', hair: '#3b2a20', coat: '#5b8f6a', hat: '#e8b45a', hatType: 'cap', item: 'camera', pants: '#3c4a55' },
        hello: 'Привет! Я Марк, фотограф. Снимаю в Уфе всё — от рассветов до свадеб.',
        lines: [
          'Если тебе нужны заказы на макияж для съёмок — загляни в фотостудию на Заречной.',
          'Уфа стоит на реке Белой. Отсюда открывается отличный вид на закат.',
          'Хорошая фотография — это свет, момент и немного смелости.'
        ]
      },
      {
        id: 'ufa-lina', name: 'Лина', role: 'студентка', x: 44, y: 48, hours: [16, 24],
        look: { skin: '#f2cba8', hair: '#8c5a33', coat: '#c8443b', hat: '#e8a0b8', hatType: 'beanie', item: 'books', pants: '#33414f' },
        hello: 'Привет! Я Лина, учусь в уфимском университете.',
        lines: [
          'В Уфе больше миллиона жителей. И почти все знают, где лучший кофе.',
          'Наш Салават Юлаев — башкирский национальный герой. Ему стоит памятник на площади.',
          'Если хочешь заработать творчески — попробуй уличные выступления в парке.'
        ],
        quest: { itemType: 'keys', item: 'связка ключей', x: 12, y: 45, reward: 300 }
      }
    ],
    props: CITY_PROPS,
    bunting: [[42.2, 41.2, 52.8, 41.2]]
  };

  /* ------------------------------ САЛОН ------------------------------ */
  const SALON_ROOM = {
    id: 'salon',
    name: 'Салон «Айгуль»',
    tag: 'Красота, свет и уверенность',
    welcome: 'Пахнет лаком и цветами. Здесь можно начать карьеру визажиста.',
    ambient: 'none',
    outdoor: false,
    theme: SALON,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w........,,,,,,,,......w',
      'w........,,,,,,,,......w',
      'w........,,,,,,,,......w',
      'w........,,,,,,,,......w',
      'w........,,,,,,,,......w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [11, 11],
    npc: {
      name: 'Айгуль', role: 'владелица салона', x: 11, y: 4,
      look: { skin: '#e8bb91', hair: '#2e211b', coat: '#b06a7a', hat: '#f4ead6', hatType: 'scarf', item: 'bag', pants: '#3c4a55' },
      greeting: [
        'Исәнмесез! Я Айгуль, хозяйка салона.',
        'Ты Элис? Нам как раз нужен визажист. Начни с пробного макияжа — если клиентке понравится, возьму тебя в команду.',
        'Рабочее место — у стойки. Смена — три клиента. Оплата зависит от качества.'
      ],
      questions: [],
      after: ['Клиенты ждут, Элис. Ты справишься!']
    },
    props: [
      { type: 'salonDesk', x: 9, y: 1, w: 4, h: 2, action: 'salon', title: 'Стойка салона', titleEn: 'Salon desk' },
      { type: 'salonChair', x: 2, y: 5, w: 2, h: 2 },
      { type: 'salonChair', x: 5, y: 5, w: 2, h: 2 },
      { type: 'salonChair', x: 17, y: 5, w: 2, h: 2 },
      { type: 'salonChair', x: 20, y: 5, w: 2, h: 2 },
      { type: 'sofa', x: 9, y: 9, w: 3, h: 2 },
      { type: 'plant', x: 21, y: 10, w: 1, h: 1 },
      { type: 'plant', x: 2, y: 11, w: 1, h: 1 },
      { type: 'door', x: 10, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [47, 28], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  /* ------------------------------ КАФЕ ------------------------------ */
  const CAFE_ROOM = {
    id: 'cafe',
    name: 'Кофейня «Кумыс»',
    tag: 'Кофе, выпечка и тёплые разговоры',
    welcome: 'Уютная кофейня. Здесь пахнет корицей и свежим хлебом.',
    ambient: 'none',
    outdoor: false,
    theme: CAFE,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w........,,,,,,,,......w',
      'w........,,,,,,,,......w',
      'w........,,,,,,,,......w',
      'w........,,,,,,,,......w',
      'w........,,,,,,,,......w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [11, 11],
    npc: {
      name: 'Тимур', role: 'бариста и хозяин кафе', x: 10, y: 4,
      look: { skin: '#e0b08a', hair: '#3b2a20', coat: '#5b6b4a', hat: '#f4ead6', hatType: 'cap', item: 'bag', pants: '#3c4a55' },
      greeting: [
        'Привет! Я Тимур, здесь варю кофе и иногда ищу помощников.',
        'Нужна энергия? Возьми кофе. Нужны деньги? Можно отработать смену за стойкой.'
      ],
      questions: [],
      after: ['Заходи ещё, Элис. Кофе и хорошая компания всегда найдутся.']
    },
    props: [
      { type: 'cafeCounter', x: 8, y: 1, w: 5, h: 2, action: 'cafe', title: 'Стойка кафе', titleEn: 'Cafe counter' },
      { type: 'cafeTable', x: 2, y: 6, w: 2, h: 2 },
      { type: 'cafeTable', x: 6, y: 6, w: 2, h: 2 },
      { type: 'cafeTable', x: 16, y: 6, w: 2, h: 2 },
      { type: 'cafeTable', x: 20, y: 6, w: 2, h: 2 },
      { type: 'plant', x: 21, y: 11, w: 1, h: 1 },
      { type: 'door', x: 10, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [71, 28], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const STORE_ROOM = {
    id: 'store',
    name: 'Магазин «Уфа»',
    tag: 'Продукты, касса и полки',
    welcome: 'Светло, прохладно и пахнет свежим хлебом. Марат уже ждёт.',
    ambient: 'none',
    outdoor: false,
    theme: STORE,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [5, 10],
    npc: {
      name: 'Марат', role: 'управляющий магазина', x: 7, y: 4,
      look: { skin: '#e0b08a', hair: '#3b2a20', coat: '#3d6c99', hat: '#2f3a52', hatType: 'cap', item: 'bag', pants: '#33414f' },
      greeting: [
        'Здравствуй! Я Марат, управляющий магазином.',
        'Работа есть всегда: за кассой — пробивай товары и сканируй штрихкоды, в зале — пополняй полки.',
        'Смена кассира — три покупателя. Мерчендайзер — расставь товар по полкам. Оплата зависит от скорости и ошибок.'
      ],
      questions: [],
      after: ['Если нужна смена — подходи к кассе или к тележке с товаром.']
    },
    props: [
      { type: 'storeShelf', x: 3, y: 2, w: 3, h: 2, cat: 'bread', action: 'merch', title: 'Полка: хлеб', titleEn: 'Bread shelf' },
      { type: 'storeShelf', x: 10, y: 2, w: 3, h: 2, cat: 'dairy', action: 'merch', title: 'Полка: молочное', titleEn: 'Dairy shelf' },
      { type: 'storeShelf', x: 17, y: 2, w: 3, h: 2, cat: 'produce', action: 'merch', title: 'Полка: овощи', titleEn: 'Produce shelf' },
      { type: 'storeShelf', x: 3, y: 5, w: 3, h: 2, cat: 'drinks', action: 'merch', title: 'Полка: напитки', titleEn: 'Drinks shelf' },
      { type: 'storeShelf', x: 10, y: 5, w: 3, h: 2, cat: 'sweets', action: 'merch', title: 'Полка: сладости', titleEn: 'Sweets shelf' },
      { type: 'storeShelf', x: 17, y: 5, w: 3, h: 2, cat: 'home', action: 'merch', title: 'Полка: бытовое', titleEn: 'Household shelf' },
      { type: 'freezer', x: 20, y: 8, w: 2, h: 2 },
      { type: 'cashier', x: 10, y: 8, w: 1, h: 1 },
      { type: 'checkout', x: 8, y: 9, w: 5, h: 2, action: 'cashier', title: 'Касса', titleEn: 'Checkout' },
      { type: 'display', x: 14, y: 9, w: 3, h: 2, action: 'hubTab', hubTab: 'shop', title: 'Витрина', titleEn: 'Display' },
      { type: 'stockCart', x: 18, y: 9, w: 2, h: 2, action: 'merch', title: 'Тележка с товаром', titleEn: 'Stock cart' },
      { type: 'plant', x: 21, y: 12, w: 1, h: 1 },
      { type: 'door', x: 3, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [92, 28], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const MARKET_ROOM = {
    id: 'market',
    name: 'Рынок «Уфа»',
    tag: 'Сувениры, мёд и городские сладости',
    welcome: 'Шумно, ярко и пахнет мёдом. Здесь можно найти открытки и магниты.',
    ambient: 'none',
    outdoor: false,
    theme: STORE,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [5, 10],
    npc: {
      name: 'Гульнара', role: 'продавщица сувениров', x: 8, y: 4,
      look: { skin: '#e0b08a', hair: '#3b2a20', coat: '#8a5a9a', hat: '#e8b45a', hatType: 'scarf', item: 'bag', pants: '#33414f' },
      greeting: [
        'Салам! Я Гульнара, держу сувенирный ряд.',
        'Открытки, магниты, значки — всё про Уфу.',
        'Если чего-то не хватает в коллекции, загляни ко мне.'
      ],
      questions: [],
      after: ['Хорошего дня! И не теряй билетики.']
    },
    props: [
      { type: 'display', x: 4, y: 3, w: 4, h: 2, action: 'souvenirStall', title: 'Сувениры', titleEn: 'Souvenirs' },
      { type: 'storeShelf', x: 11, y: 3, w: 3, h: 2, cat: 'sweets', action: 'hubTab', hubTab: 'shop', title: 'Сладости', titleEn: 'Sweets' },
      { type: 'storeShelf', x: 16, y: 3, w: 3, h: 2, cat: 'produce', action: 'hubTab', hubTab: 'shop', title: 'Мёд и чай', titleEn: 'Honey and tea' },
      { type: 'plant', x: 20, y: 11, w: 1, h: 1 },
      { type: 'door', x: 3, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [46, 72], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const PHARMACY_ROOM = {
    id: 'pharmacy',
    name: 'Аптека «Уфа»',
    tag: 'Лекарства и витамины',
    welcome: 'Прохладно, тихо и пахнет травами.',
    ambient: 'none',
    outdoor: false,
    theme: STORE,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [5, 10],
    npc: {
      name: 'Альбина', role: 'провизор', x: 8, y: 4,
      look: { skin: '#f2cba8', hair: '#3b2a20', coat: '#e8eef4', hat: '#f4ead6', hatType: 'cap', item: 'bag', pants: '#33414f' },
      greeting: ['Здравствуйте! Я Альбина, провизор.', 'Есть витамины, бинты и таблетки от всего.', 'Если ребёнок простудился — загляните сюда.'],
      questions: [],
      after: ['Будьте здоровы!']
    },
    props: [
      { type: 'display', x: 4, y: 3, w: 4, h: 2, action: 'hubTab', hubTab: 'shop', title: 'Витрина', titleEn: 'Display' },
      { type: 'storeShelf', x: 11, y: 3, w: 3, h: 2, cat: 'home', action: 'hubTab', hubTab: 'shop', title: 'Лекарства', titleEn: 'Medicine' },
      { type: 'storeShelf', x: 16, y: 3, w: 3, h: 2, cat: 'produce', action: 'hubTab', hubTab: 'shop', title: 'Витамины', titleEn: 'Vitamins' },
      { type: 'plant', x: 20, y: 11, w: 1, h: 1 },
      { type: 'door', x: 3, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [101, 28], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const PHOTO_ROOM = {
    id: 'photoStudio',
    name: 'Фотостудия «Свет»',
    tag: 'Свет, камера и немного магии',
    welcome: 'Белые стены, софтбоксы и запах бумаги.',
    ambient: 'none',
    outdoor: false,
    theme: CAFE,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [5, 10],
    npc: {
      name: 'Марк', role: 'фотограф', x: 8, y: 4, hours: [9, 20],
      look: { skin: '#e0b08a', hair: '#3b2a20', coat: '#5b8f6a', hat: '#e8b45a', hatType: 'cap', item: 'camera', pants: '#3c4a55' },
      greeting: ['Привет! Это моя студия.', 'Хочешь фото на память или заказ на макияж для съёмки?', 'Свет здесь лучший в Уфе.'],
      questions: [],
      after: ['Улыбнись!']
    },
    props: [
      { type: 'display', x: 4, y: 3, w: 4, h: 2, action: 'photo', title: 'Фотозона', titleEn: 'Photo zone' },
      { type: 'storeShelf', x: 12, y: 3, w: 3, h: 2, action: 'hubTab', hubTab: 'shop', title: 'Реквизит', titleEn: 'Props' },
      { type: 'plant', x: 20, y: 11, w: 1, h: 1 },
      { type: 'door', x: 3, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [68, 72], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const FAIR_ROOM = {
    id: 'fair',
    name: 'Ярмарка',
    tag: 'Салют, палатки и сладости',
    welcome: 'Музыка, огни и запах сладкой ваты. Сегодня город гуляет.',
    ambient: 'none',
    outdoor: true,
    theme: CAFE,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [5, 10],
    npc: {
      name: 'Зарина', role: 'хозяйка ярмарки', x: 8, y: 4,
      look: { skin: '#e0b08a', hair: '#3b2a20', coat: '#c8443b', hat: '#ffd98a', hatType: 'scarf', item: 'bag', pants: '#33414f' },
      greeting: ['Добро пожаловать на ярмарку!', 'Салют будет позже, а пока — лотерея и сладости.', 'Загляни в сувенирный ряд, там новые открытки.'],
      questions: [],
      after: ['Хорошего праздника!']
    },
    props: [
      { type: 'display', x: 4, y: 3, w: 4, h: 2, action: 'fair', title: 'Игры и салют', titleEn: 'Games and fireworks' },
      { type: 'display', x: 11, y: 3, w: 4, h: 2, action: 'souvenirStall', title: 'Сувениры', titleEn: 'Souvenirs' },
      { type: 'storeShelf', x: 17, y: 3, w: 3, h: 2, cat: 'sweets', action: 'hubTab', hubTab: 'shop', title: 'Сладости', titleEn: 'Sweets' },
      { type: 'plant', x: 20, y: 11, w: 1, h: 1 },
      { type: 'door', x: 3, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [46, 72], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const MALL_ROOM = {
    id: 'mall',
    name: 'ТЦ «Уфа»',
    tag: 'Магазины, бутик и сувениры',
    welcome: 'Стекло, свет и музыка из колонок. Здесь можно обновить образ.',
    ambient: 'none',
    outdoor: false,
    theme: STORE,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [5, 10],
    npc: {
      name: 'Алина', role: 'консультант', x: 8, y: 4,
      look: { skin: '#f2cba8', hair: '#8c5a33', coat: '#7a4a62', hat: '#e8b45a', hatType: 'none', item: 'bag', pants: '#33414f' },
      greeting: ['Добро пожаловать в ТЦ «Уфа»!', 'У нас бутик, сувениры и сладости.', 'Если хочешь новый образ — загляни в бутик.'],
      questions: [],
      after: ['Удачных покупок!']
    },
    props: [
      { type: 'display', x: 4, y: 3, w: 4, h: 2, action: 'boutique', title: 'Бутик', titleEn: 'Boutique' },
      { type: 'display', x: 11, y: 3, w: 4, h: 2, action: 'souvenirStall', title: 'Сувениры', titleEn: 'Souvenirs' },
      { type: 'storeShelf', x: 17, y: 3, w: 3, h: 2, cat: 'sweets', action: 'hubTab', hubTab: 'shop', title: 'Сладости', titleEn: 'Sweets' },
      { type: 'plant', x: 20, y: 11, w: 1, h: 1 },
      { type: 'door', x: 3, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [92, 20], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const PARK_ROOM = {
    id: 'park',
    name: 'Парк Салавата',
    tag: 'Музыка, скамейки и воздух',
    welcome: 'Шелест листьев, уличный музыкант и вид на город.',
    ambient: 'leaves',
    outdoor: true,
    theme: CAFE,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [5, 10],
    npc: {
      name: 'Салават', role: 'уличный музыкант', x: 8, y: 4, hours: [16, 23],
      look: { skin: '#c99672', hair: '#241a18', coat: '#3d6c99', hat: '#e8b45a', hatType: 'cap', item: 'guitar', pants: '#33414f' },
      greeting: ['Привет! Я играю здесь по вечерам.', 'Хочешь — послушай, хочешь — подпой.', 'Иногда городу нужна музыка.'],
      questions: [],
      after: ['Хорошего вечера!']
    },
    props: [
      { type: 'display', x: 4, y: 3, w: 4, h: 2, action: 'parkMusic', title: 'Сцена', titleEn: 'Stage' },
      { type: 'storeShelf', x: 11, y: 3, w: 3, h: 2, cat: 'sweets', action: 'hubTab', hubTab: 'shop', title: 'Кофе', titleEn: 'Coffee' },
      { type: 'plant', x: 18, y: 10, w: 1, h: 1 },
      { type: 'plant', x: 5, y: 6, w: 1, h: 1 },
      { type: 'door', x: 3, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [44, 44], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const EMBANKMENT_ROOM = {
    id: 'embankment',
    name: 'Набережная Белой',
    tag: 'Вода, ветер и закаты',
    welcome: 'Река блестит, чайки кричат, вдали — панорама города.',
    ambient: 'none',
    outdoor: true,
    theme: CAFE,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [5, 10],
    npc: {
      name: 'Ильдар', role: 'рыбак', x: 8, y: 4, hours: [6, 20],
      look: { skin: '#c99672', hair: '#3b2a20', coat: '#5b6b4a', hat: '#3a2a20', hatType: 'cap', item: 'rod', pants: '#33414f' },
      greeting: ['Тихо здесь, да?', 'Я Ильдар, рыбачу с утра.', 'Если хочешь поймать рыбу — удочка у меня.'],
      questions: [],
      after: ['Клёва!']
    },
    props: [
      { type: 'display', x: 4, y: 3, w: 4, h: 2, action: 'embankmentFish', title: 'Рыбалка', titleEn: 'Fishing' },
      { type: 'storeShelf', x: 11, y: 3, w: 3, h: 2, cat: 'drinks', action: 'hubTab', hubTab: 'shop', title: 'Напитки', titleEn: 'Drinks' },
      { type: 'plant', x: 18, y: 10, w: 1, h: 1 },
      { type: 'door', x: 3, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [114, 50], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const BAKERY_ROOM = {
    id: 'bakery',
    name: 'Пекарня «Уфа»',
    tag: 'Свежая выпечка и торты',
    welcome: 'Пахнет корицей, ванилью и горячим хлебом.',
    ambient: 'none',
    outdoor: false,
    theme: BAKERY,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [5, 10],
    npc: {
      name: 'Гульназ', role: 'кондитер и хозяйка пекарни', x: 7, y: 4,
      look: { skin: '#e8bb91', hair: '#3b2a20', coat: '#c8443b', hat: '#f4ead6', hatType: 'scarf', item: 'bag', pants: '#33414f' },
      greeting: [
        'Исәнмесез! Я Гульназ, здесь пеку торты и булочки.',
        'Нужен кондитер? Работа простая только на вид: смешай ингредиенты, замеси тесто, испеки и укрась.',
        'Оплата зависит от того, насколько точно ты следуешь рецепту. Ошибки портят заказ.'
      ],
      questions: [],
      after: ['Подходи к столу или к печи — начнём смену.']
    },
    props: [
      { type: 'bakeryCounter', x: 7, y: 1, w: 6, h: 2, action: 'bakery', title: 'Прилавок пекарни', titleEn: 'Bakery counter' },
      { type: 'oven', x: 2, y: 2, w: 3, h: 2, action: 'bakery', title: 'Печь', titleEn: 'Oven' },
      { type: 'mixingTable', x: 2, y: 8, w: 3, h: 2, action: 'bakery', title: 'Стол кондитера', titleEn: 'Pastry table' },
      { type: 'bakeryDisplay', x: 14, y: 8, w: 4, h: 2 },
      { type: 'storeShelf', x: 17, y: 2, w: 3, h: 2, cat: 'bread' },
      { type: 'plant', x: 21, y: 12, w: 1, h: 1 },
      { type: 'door', x: 10, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [71, 20], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const BAR_ROOM = {
    id: 'bar',
    name: 'Бар «Уфа»',
    tag: 'Напитки, разговоры и ночная жизнь',
    welcome: 'Тёмный бар, неон и запах кофе с корицей.',
    ambient: 'none',
    outdoor: false,
    theme: BAR,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [5, 10],
    npc: {
      name: 'Рустам', role: 'бармен', x: 7, y: 3,
      look: { skin: '#e0b08a', hair: '#241a18', coat: '#8a2a5a', hat: '#f4ead6', hatType: 'cap', item: 'bag', pants: '#2a3442' },
      greeting: [
        'Вечер добрый! Я Рустам, здесь за стойкой.',
        'Хочешь выпить — меню на стойке. Хочешь заработать — посмотри доску заказов.',
        'И да, после пары кружек мир качается. Это нормально.'
      ],
      questions: [],
      after: ['Располагайся, Элис. Ночь длинная.']
    },
    props: [
      { type: 'barCounter', x: 7, y: 1, w: 7, h: 2, action: 'barMenu', title: 'Барная стойка', titleEn: 'Bar counter' },
      { type: 'barStool', x: 5, y: 4, w: 1, h: 1 },
      { type: 'barStool', x: 8, y: 4, w: 1, h: 1 },
      { type: 'barStool', x: 11, y: 4, w: 1, h: 1 },
      { type: 'cafeTable', x: 3, y: 8, w: 2, h: 2 },
      { type: 'cafeTable', x: 15, y: 8, w: 2, h: 2 },
      { type: 'questBoard', x: 18, y: 2, w: 2, h: 2, action: 'barQuests', title: 'Доска заказов', titleEn: 'Quest board' },
      { type: 'neonSign', x: 10, y: 0, w: 4, h: 1 },
      { type: 'plant', x: 21, y: 12, w: 1, h: 1 },
      { type: 'door', x: 10, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [70, 50], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const CLUB_ROOM = {
    id: 'club',
    name: 'Ночной клуб «Неон»',
    tag: 'Бар, танцпол и автомат с фруктами',
    welcome: 'Басы бьют в груди, неон режет глаза. Ночь только начинается.',
    ambient: 'none',
    outdoor: false,
    theme: CLUB,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [11, 11],
    npc: {
      name: 'Рустам', role: 'бармен', x: 4, y: 1,
      look: { skin: '#e0b08a', hair: '#241a18', build: 'stocky', coat: '#2a2a3a', hat: '#f4ead6', hatType: 'cap', pants: '#1e1e2a', beard: '#2a1a18' },
      greeting: [
        'Добро пожаловать в «Неон». Я Рустам, здесь за стойкой.',
        'Коктейль «Уфа» бьёт по голове, но танцевать под него легче.',
        'И да, автомат с фруктами — не шутка. Джекпот там реальный.'
      ],
      questions: [],
      after: ['Располагайся, детка. Ночь длинная.']
    },
    visitors: [
      {
        name: 'Диджей', role: 'диджей', x: 11, y: 5,
        look: { skin: '#c98f5e', hair: '#1a1210', hairStyle: 'mohawk', hair: '#5ad8ff', coat: '#1e1e2e', hatType: 'none', pants: '#15151f' },
        greeting: ['Слышишь этот бит? Он для тебя.', 'Танцуй, пока ноги держат.'],
        after: ['Ещё трек?']
      },
      {
        name: 'Лиза', role: 'танцовщица на шесте', x: 14, y: 9,
        look: { skin: '#f2cba8', hair: '#e8b45a', hairStyle: 'long', build: 'slim', coat: '#e05a8f', dressColor: '#8a2a5a', lingerie: true, lingerieColor: '#e05a8f', stockings: '#1a1a22', hatType: 'none', pants: '#2a2530', sleeveless: true },
        greeting: ['Новенькая? На сцену выходи, если смелая.', 'Мужчины смотрят, но не трогают. Правила клуба.'],
        after: ['Сцена ждёт.']
      },
      {
        name: 'Мия', role: 'танцовщица на шесте', x: 17, y: 9,
        look: { skin: '#dda87e', hair: '#2a1a18', hairStyle: 'braids', build: 'slim', coat: '#5ad8ff', dressColor: '#1e2a5a', lingerie: true, lingerieColor: '#5ad8ff', stockings: '#1a1a22', hatType: 'none', pants: '#1e1e2a', sleeveless: true },
        greeting: ['Держись за шест и улыбайся. Остальное — дело техники.', 'За хороший танец здесь платят хорошо.'],
        after: ['Покажи им, детка.']
      },
      {
        name: 'Танцовщица', role: 'завсегдатай', x: 9, y: 9,
        look: { skin: '#e8bb91', hair: '#8a2a44', hairStyle: 'long', build: 'slim', coat: '#c05a8a', lingerie: true, lingerieColor: '#c05a8a', stockings: '#1a1a22', hatType: 'none', pants: '#2a2530', sleeveless: true },
        greeting: ['Это мой танцпол. Но тебе можно.', 'Главное — не думать, просто двигайся.'],
        after: ['Кайф!']
      },
      {
        name: 'Ника', role: 'танцовщица', x: 8, y: 8,
        look: { skin: '#f2cba8', hair: '#5ad8ff', hairStyle: 'braids', build: 'slim', coat: '#5ad8ff', dressColor: '#1e2a5a', lingerie: true, lingerieColor: '#5ad8ff', stockings: '#1a1a22', hatType: 'none', pants: '#1e1e2a', sleeveless: true },
        greeting: ['Я Ника. Здесь танцуют все, кто хочет забыться.', 'Держи ритм — и город тебя не достанет.'],
        after: ['Ещё один трек!']
      },
      {
        name: 'Ева', role: 'танцовщица', x: 10, y: 10,
        look: { skin: '#dda87e', hair: '#a05ad8', hairStyle: 'long', build: 'slim', coat: '#a05ad8', dressColor: '#3a1a5a', lingerie: true, lingerieColor: '#a05ad8', stockings: '#1a1a22', hatType: 'none', pants: '#2a1a3a', sleeveless: true },
        greeting: ['Ева. Если устанешь — просто танцуй.', 'Клуб живёт ночью. Как и мы.'],
        after: ['Танцуй, детка.']
      },
      {
        name: 'Игрок', role: 'любитель автоматов', x: 19, y: 4,
        look: { skin: '#dda87e', hair: '#3b2a20', coat: '#4a5a3a', hatType: 'beanie', hat: '#2a3442', pants: '#2a3442' },
        greeting: ['Золотые бананы — вот это джекпот.', 'Я тут с прошлой ночи. Кажется, ещё немного — и поймаю.'],
        after: ['Ещё одна прокрутка. Точно последняя.']
      },
      {
        name: 'Клиент', role: 'гость клуба', x: 14, y: 11,
        look: { skin: '#c98f5e', hair: '#241a18', build: 'stocky', coat: '#2a3442', hatType: 'none', pants: '#1e1e2a' },
        greeting: ['Эй, детка, иди сюда.', 'Хочешь заработать? Сцена прямо там.'],
        after: ['Ну давай, не стесняйся.']
      },
      {
        name: 'Клиент', role: 'гость клуба', x: 17, y: 11,
        look: { skin: '#e0b08a', hair: '#4a3324', build: 'stocky', coat: '#4a3a3a', hatType: 'none', pants: '#2a2530' },
        greeting: ['Клуб сегодня жжёт.', 'Диджей сегодня в ударе, да?'],
        after: ['Ещё по одной.']
      },
      {
        name: 'Клиент', role: 'гость клуба', x: 20, y: 11,
        look: { skin: '#e8bb91', hair: '#1a1210', build: 'stocky', coat: '#2a2a3a', hatType: 'none', pants: '#1e1e2a' },
        greeting: ['Эй, а сцена сегодня горячая.', 'Девчонки зажигают, да?'],
        after: ['Ещё раунд!']
      },
      {
        name: 'Клиент', role: 'гость клуба', x: 12, y: 6,
        look: { skin: '#c98f5e', hair: '#3b2a20', build: 'stocky', coat: '#4a3a2a', hatType: 'none', pants: '#2a2530' },
        greeting: ['Я тут просто выпить.', 'Коктейли здесь крепкие.'],
        after: ['За Уфу!']
      }
    ],
    props: [
      { type: 'barCounter', x: 1, y: 2, w: 7, h: 2, action: 'barMenu', title: 'Барная стойка', titleEn: 'Bar counter' },
      { type: 'barStool', x: 1, y: 4, w: 1, h: 1 },
      { type: 'barStool', x: 3, y: 4, w: 1, h: 1 },
      { type: 'barStool', x: 5, y: 4, w: 1, h: 1 },
      { type: 'djBooth', x: 9, y: 2, w: 5, h: 2 },
      { type: 'speaker', x: 7, y: 2, w: 1, h: 3 },
      { type: 'speaker', x: 15, y: 2, w: 1, h: 3 },
      { type: 'danceFloor', x: 7, y: 7, w: 5, h: 5, passable: true, baseY: 96, action: 'clubDance', title: 'Танцпол', titleEn: 'Dance floor' },
      { type: 'stripStage', x: 13, y: 7, w: 6, h: 4, passable: true, baseY: 96, action: 'clubWork', title: 'Сцена с шестами', titleEn: 'Pole stage' },
      { type: 'pole', x: 14, y: 7, w: 1, h: 2 },
      { type: 'pole', x: 17, y: 7, w: 1, h: 2 },
      { type: 'slotMachine', x: 18, y: 2, w: 2, h: 2, action: 'slotMachine', title: 'Фруктовый автомат', titleEn: 'Fruit machine' },
      { type: 'cafeTable', x: 13, y: 12, w: 2, h: 2 },
      { type: 'cafeTable', x: 16, y: 12, w: 2, h: 2 },
      { type: 'cafeTable', x: 19, y: 12, w: 2, h: 2 },
      { type: 'neonSign', x: 9, y: 0, w: 6, h: 1 },
      { type: 'plant', x: 21, y: 13, w: 1, h: 1 },
      { type: 'door', x: 10, y: 12, w: 2, h: 2, action: 'door', to: 'street', spawn: [47, 43], title: 'Выйти на улицу', titleEn: 'Go outside' }
    ]
  };

  const METRO = {
    ground: '#3a4048', ground2: '#343a42', ground3: '#454c55',
    path: '#59616b', path2: '#4a525c', path3: '#68717c',
    wall: '#242a30', wall2: '#1b2025', roof: '#121619',
    water: '#3b7397', water2: '#2e5f7f', foliage: '#4f6b4a',
    accent: '#5ad8ff', snow: '#eef4f2'
  };

  const METRO_ROOM = {
    id: 'metro',
    name: 'Метро «Центр»',
    nameEn: 'Centre Metro',
    tag: 'Мрамор, поезда и спешка',
    tagEn: 'Marble, trains and rush',
    welcome: 'Внизу прохладно и пахнет поездом. Объявление просит не задерживаться у края.',
    welcomeEn: 'It is cool down here and smells of trains. The announcement asks you not to stand near the edge.',
    ambient: 'none',
    outdoor: false,
    theme: METRO,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [11, 12],
    npc: {
      name: 'Кассир', nameEn: 'Ticket clerk', role: 'кассир метро', roleEn: 'metro clerk', x: 5, y: 7,
      look: { skin: '#e8bb91', hair: '#241a18', coat: '#2f4a7a', hat: '#2f3a52', hatType: 'cap', pants: '#2a3442', noStar: true },
      greeting: [
        'Жетоны больше не нужны — прикладывай карту. Куда едем?',
        'Поезда ходят каждые пару минут. Не стой у края платформы.'
      ],
      after: ['Счастливого пути.']
    },
    props: [
      { type: 'metroTrain', x: 2, y: 1, w: 20, h: 3 },
      { type: 'metroPlatform', x: 1, y: 4, w: 22, h: 2, passable: true },
      { type: 'metroSign', x: 9, y: 0, w: 6, h: 1 },
      { type: 'bench', x: 3, y: 9, w: 4, h: 1 },
      { type: 'bench', x: 17, y: 9, w: 4, h: 1 },
      { type: 'metroGate', x: 10, y: 12, w: 4, h: 1, action: 'transitMetro', title: 'Турникеты и поезда', titleEn: 'Gates & trains' },
      { type: 'plant', x: 21, y: 7, w: 1, h: 1 },
      { type: 'door', x: 11, y: 13, w: 2, h: 1, action: 'door', to: 'street', spawn: [54, 31], title: 'На улицу', titleEn: 'To the street' }
    ]
  };

  const PRISON = {
    ground: '#3a3f42', ground2: '#32373a', ground3: '#444a4e',
    path: '#596066', path2: '#4a5156', path3: '#687077',
    wall: '#24282b', wall2: '#1b1f21', roof: '#141719',
    water: '#3b7397', water2: '#2e5f7f', foliage: '#4f6b4a',
    accent: '#c8443b', snow: '#eef4f2'
  };

  const PRISON_ROOM = {
    id: 'prison',
    name: 'Тюрьма',
    tag: 'Камеры, кухня, спортзал и свои законы',
    welcome: 'Серые стены, железные двери и запах баланды.',
    ambient: 'none',
    outdoor: false,
    theme: PRISON,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [11, 8],
    npc: {
      name: 'Охранник', role: 'тюремный надзиратель', x: 9, y: 6,
      look: { skin: '#e0b08a', hair: '#241a18', hairStyle: 'buzz', build: 'stocky', coat: '#2f4a7a', hat: '#2f3a52', hatType: 'cap', pants: '#2a3442', beard: '#3a2a20', expression: 'angry', noStar: true },
      greeting: [
        'Стой! В тюрьме свои правила: не трогай охрану — и доживёшь до срока.',
        'Хочешь выйти — отсиди ночь в камере. Кухня, спортзал и двор — твои развлечения.',
        'И да, за драки и ставки здесь платят настоящими деньгами. Если успеешь их потратить.'
      ],
      questions: [],
      after: ['Тише. Не привлекай внимание.']
    },
    visitors: [
      {
        name: 'Кира', role: 'воровка', x: 4, y: 6,
        look: { skin: '#f2cba8', hair: '#8a2a44', hairStyle: 'long', build: 'slim', coat: '#e0812c', scarf: '#f0a34a', hatType: 'none', pants: '#c46a1e', rolled: true, tattoo: 'snake', scar: 'brow', expression: 'determined' },
        greeting: ['Я Кира. Здесь все что-то скрывают.', 'Слышала, у Стаса проблемы с бандой. Может, тебе это интересно?'],
        after: ['Не доверяй никому. Даже мне.']
      },
      {
        name: 'Гоша', role: 'авторитет', x: 5, y: 8,
        look: { skin: '#c98f5e', hair: '#241a18', hairStyle: 'bald', build: 'hulk', coat: '#d97a2a', scarf: '#b85f1e', hatType: 'none', pants: '#c46a1e', beard: '#4a3a2a', tattoo: 'star', scar: 'face', expression: 'angry' },
        greeting: ['Новенькая? Здесь каждый выбирает, за кого он.', 'Если хочешь уважение — начни с кухни или спортзала.'],
        after: ['Покажи, чего стоишь.']
      },
      {
        name: 'Повар', role: 'повар', x: 18, y: 8,
        look: { skin: '#e8bb91', hair: '#3b2a20', hairStyle: 'bald', build: 'stocky', coat: '#e0812c', scarf: '#f0a34a', hat: '#f4ead6', hatType: 'cap', pants: '#c46a1e', beard: '#3b2a20', apron: true, tattoo: 'bars', expression: 'happy' },
        greeting: ['На кухне всегда нужны руки.', 'Поможешь с баландой — получишь деньги и уважение.'],
        after: ['Не пересоли. Здесь за это бьют.']
      },
      {
        name: 'Боксёр', role: 'спортсмен', x: 3, y: 8,
        look: { skin: '#9a6a44', hair: '#1a1210', hairStyle: 'buzz', build: 'hulk', coat: '#e0812c', scarf: '#c46a1e', hatType: 'none', pants: '#c46a1e', sleeveless: true, tattoo: 'spider', scar: 'brow', expression: 'determined' },
        greeting: ['Хочешь заработать? Выйди на ринг.', 'Правила простые: кто упал — тот проиграл.'],
        after: ['Ещё раунд?']
      },
      {
        name: 'Роуч', role: 'организатор бегов', x: 10, y: 10,
        look: { skin: '#e3b48d', hair: '#6a625a', hairStyle: 'mohawk', build: 'slim', coat: '#d97a2a', scarf: '#b85f1e', hatType: 'none', pants: '#c46a1e', tattoo: 'dots', expression: 'happy' },
        greeting: ['Тараканьи бега — лучший спорт в тюрьме.', 'Ставка $50. Победит мой чемпион — забирай $150.'],
        after: ['Сегодня фаворит — Рыжий.']
      },
      {
        name: 'Стас', role: 'из другой банды', x: 14, y: 7,
        look: { skin: '#e0b08a', hair: '#2a1a18', hairStyle: 'undercut', build: 'stocky', coat: '#d97a2a', scarf: '#a04a1e', hatType: 'scarf', hat: '#8a2a2a', pants: '#c46a1e', beard: '#5a4a3a', rolled: true, tattoo: 'snake', scar: 'face', expression: 'angry' },
        greeting: ['Ты новенькая? У нас с бандой Гоши давний долг.', 'Мне нужно, чтобы один человек замолчал. Навсегда. Или можно попробовать договориться.'],
        after: ['Решай сама.']
      }
    ],
    props: [
      { type: 'prisonWall', x: 6, y: 1, w: 1, h: 3 },
      { type: 'prisonWall', x: 11, y: 1, w: 1, h: 3 },
      { type: 'prisonWall', x: 16, y: 1, w: 1, h: 3 },
      { type: 'prisonWall', x: 21, y: 1, w: 1, h: 3 },
      { type: 'prisonCellFront', x: 3, y: 4, w: 3, h: 1 },
      { type: 'prisonCellFront', x: 7, y: 4, w: 4, h: 1 },
      { type: 'prisonCellFront', x: 12, y: 4, w: 4, h: 1 },
      { type: 'prisonCellFront', x: 17, y: 4, w: 4, h: 1 },
      { type: 'prisonCellFront', x: 21, y: 4, w: 2, h: 1 },
      { type: 'prisonBunk', x: 1, y: 1, w: 2, h: 2, action: 'prisonSleep', title: 'Камера', titleEn: 'Cell' },
      { type: 'prisonBunk', x: 3, y: 1, w: 2, h: 2 },
      { type: 'prisonBunk', x: 7, y: 1, w: 2, h: 2 },
      { type: 'prisonBunk', x: 9, y: 1, w: 2, h: 2 },
      { type: 'prisonBunk', x: 12, y: 1, w: 2, h: 2 },
      { type: 'prisonBunk', x: 14, y: 1, w: 2, h: 2 },
      { type: 'prisonBunk', x: 17, y: 1, w: 2, h: 2 },
      { type: 'prisonBunk', x: 19, y: 1, w: 2, h: 2 },
      { type: 'cafeTable', x: 7, y: 7, w: 2, h: 2 },
      { type: 'cafeTable', x: 20, y: 7, w: 2, h: 2 },
      { type: 'prisonKitchen', x: 15, y: 9, w: 7, h: 3, action: 'prisonKitchen', title: 'Тюремная кухня', titleEn: 'Prison kitchen' },
      { type: 'prisonGym', x: 1, y: 9, w: 6, h: 3, action: 'prisonFight', title: 'Спортзал', titleEn: 'Prison gym' },
      { type: 'roachTrack', x: 8, y: 12, w: 5, h: 2, action: 'roachRace', title: 'Тараканьи бега', titleEn: 'Cockroach races' },
      { type: 'grate', x: 2, y: 13, w: 2, h: 1, action: 'prisonTunnel', title: 'Решётка в полу', titleEn: 'Floor grate' },
      { type: 'laundry', x: 19, y: 5, w: 2, h: 1, action: 'prisonUniform', title: 'Прачечная', titleEn: 'Laundry' },
      { type: 'keyCabinet', x: 13, y: 5, w: 2, h: 1, action: 'prisonKeys', title: 'Шкаф с ключами', titleEn: 'Key cabinet' },
      { type: 'prisonGate', x: 11, y: 5, w: 2, h: 1, action: 'prisonEscapeMenu', title: 'КПП', titleEn: 'Checkpoint' },
      { type: 'door', x: 22, y: 12, w: 1, h: 2, action: 'door', to: 'prisonShower', spawn: [11, 12], title: 'Душевая', titleEn: 'Shower room' }
    ]
  };

  const PRISON_SHOWER = {
    id: 'prisonShower',
    name: 'Душевая',
    tag: 'Пар, кафель и разговоры',
    welcome: 'Горячий пар, звон воды и эхо чужих разговоров.',
    ambient: 'steam',
    outdoor: false,
    theme: PRISON,
    map: [
      'wwwwwwwwwwwwwwwwwwwwwwww',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'w......................w',
      'wwwwwwwwwwwwwwwwwwwwwwww'
    ],
    spawn: [11, 12],
    npc: {
      name: 'Охранница', role: 'надзирательница', x: 11, y: 3,
      look: { skin: '#e0b08a', hair: '#241a18', hairStyle: 'buzz', build: 'stocky', coat: '#2f4a7a', hat: '#2f3a52', hatType: 'cap', pants: '#2a3442', expression: 'angry', noStar: true },
      greeting: ['Не задерживайся. Пять минут — и на выход.', 'Здесь не болтают. Здесь моются.'],
      after: ['Живее.']
    },
    visitors: [
      {
        name: 'Мила', role: 'заключённая', x: 7, y: 6,
        look: { skin: '#e8bb91', hair: '#6a2a3a', hairStyle: 'long', build: 'slim', towel: true, hatType: 'towel', hat: '#ececec', coat: '#e8e8e8', pants: '#d8d8d8', sleeveless: true },
        greeting: ['Пар, наконец-то. После блока хоть дышать можно.', 'Слышала, ночью в душевой опять кто-то шептался.'],
        after: ['Не задерживайся, а то охрана придёт.']
      },
      {
        name: 'Зоя', role: 'заключённая', x: 15, y: 7,
        look: { skin: '#c98f5e', hair: '#1a1210', hairStyle: 'buzz', build: 'slim', towel: true, hatType: 'towel', hat: '#ececec', coat: '#e8e8e8', pants: '#d8d8d8', sleeveless: true },
        greeting: ['Вода сегодня холодная. Как всегда.', 'Если хочешь новости — слушай, о чём говорят у третьего душа.'],
        after: ['Пар скроет всё.']
      }
    ],
    props: [
      { type: 'showerHead', x: 3, y: 2, w: 1, h: 2, action: 'prisonShower', title: 'Душ', titleEn: 'Shower' },
      { type: 'showerHead', x: 7, y: 2, w: 1, h: 2 },
      { type: 'showerHead', x: 15, y: 2, w: 1, h: 2 },
      { type: 'showerHead', x: 19, y: 2, w: 1, h: 2 },
      { type: 'lockers', x: 1, y: 2, w: 2, h: 2 },
      { type: 'lockers', x: 21, y: 2, w: 2, h: 2 },
      { type: 'bench', x: 4, y: 10, w: 4, h: 1 },
      { type: 'bench', x: 15, y: 10, w: 4, h: 1 },
      { type: 'grate', x: 11, y: 9, w: 2, h: 1 },
      { type: 'laundry', x: 20, y: 6, w: 2, h: 1 },
      { type: 'plant', x: 21, y: 13, w: 1, h: 1 },
      { type: 'door', x: 11, y: 13, w: 2, h: 1, action: 'door', to: 'prison', spawn: [21, 12], title: 'В блок', titleEn: 'Back to the block' }
    ]
  };

  const CITIES = [APARTMENT, STREET, SALON_ROOM, CAFE_ROOM, STORE_ROOM, MARKET_ROOM, PHARMACY_ROOM, PHOTO_ROOM, FAIR_ROOM, MALL_ROOM, PARK_ROOM, EMBANKMENT_ROOM, BAKERY_ROOM, BAR_ROOM, CLUB_ROOM, METRO_ROOM, PRISON_ROOM, PRISON_SHOWER];

  const MAP_POINTS = {
    street: [50, 50],
    apartment: [26, 70],
    salon: [30, 28],
    cafe: [70, 28]
  };

  const RAILS = [
    ['street', 'apartment'], ['street', 'salon'], ['street', 'cafe']
  ];

  function districtAt(x, y, lang) {
    const tx = x / TILE, ty = y / TILE;
    for (const d of DISTRICTS) {
      if (tx >= d.x0 && tx < d.x1 && ty >= d.y0 && ty < d.y1) {
        return lang === 'en' ? d.nameEn : d.name;
      }
    }
    return lang === 'en' ? 'Ufa' : 'Уфа';
  }

  window.GAME_DATA = {
    TILE, MAP_W, MAP_H, CITY_W, CITY_H, LEVELS, CITIES, MAP_POINTS, RAILS, ROADS,
    GOAL, START_MONEY, POIS, COURIER_SPOTS, DISTRICTS, CAR_SPAWN,
    CAR_TYPES, PARKING, BAR_QUESTS, FURNITURE,
    districtAt,
    getCities: function (lang) {
      const EN = window.GAME_EN && window.GAME_EN.cities;
      if (lang !== 'en' || !EN) return JSON.parse(JSON.stringify(CITIES));
      function merge(base, over) {
        if (over === undefined || over === null) return base;
        if (Array.isArray(base)) {
          if (!Array.isArray(over)) return base;
          const out = base.slice();
          for (let i = 0; i < over.length; i++) out[i] = i in base ? merge(base[i], over[i]) : JSON.parse(JSON.stringify(over[i]));
          return out;
        }
        if (base && typeof base === 'object') {
          const out = Object.assign({}, base);
          for (const k in over) out[k] = (k in base) ? merge(base[k], over[k]) : JSON.parse(JSON.stringify(over[k]));
          return out;
        }
        return over;
      }
      return CITIES.map(c => merge(JSON.parse(JSON.stringify(c)), EN[c.id] || {}));
    }
  };
})();
