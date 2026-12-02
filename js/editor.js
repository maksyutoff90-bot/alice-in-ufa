/* =========================================================
   ALICE IN UFA — визуальный редактор сцен
   Быстрое размещение мебели, персонажей и зданий.
   Запуск: npm run editor
   ========================================================= */
(function () {
  'use strict';

  const ART = window.GAME_ART;
  const D = window.GAME_DATA;
  if (!ART || !D) {
    document.body.innerHTML = '<pre style="padding:24px;color:#e06a5a">Не удалось загрузить движок игры (js/art.js, js/ufa-data.js).</pre>';
    return;
  }

  const TILE = 16;
  const BASE = D.getCities('ru');
  const STORED = (window.GAME_SCENES && window.GAME_SCENES.locations) || {};
  const MAX_HISTORY = 80;

  const $ = sel => document.querySelector(sel);
  const el = {
    locSelect: $('#locSelect'),
    tabs: $('#tabs'),
    palette: $('#palette'),
    search: $('#search'),
    searchClear: $('#searchClear'),
    stage: $('#stage'),
    canvasWrap: $('#canvasWrap'),
    canvas: $('#scene'),
    inspector: $('#inspector'),
    statusLeft: $('#statusLeft'),
    statusRight: $('#statusRight'),
    toast: $('#toast'),
    zoomLabel: $('#zoomLabel'),
    btnUndo: $('#btnUndo'),
    btnRedo: $('#btnRedo'),
    btnGrid: $('#btnGrid'),
    btnZoomIn: $('#btnZoomIn'),
    btnZoomOut: $('#btnZoomOut'),
    btnFit: $('#btnFit'),
    btnExport: $('#btnExport'),
    btnImport: $('#btnImport'),
    btnReset: $('#btnReset'),
    btnSave: $('#btnSave'),
    fileInput: $('#fileInput')
  };
  const ctx = el.canvas.getContext('2d');

  /* ------------------------------ data model ------------------------------ */
  const state = {
    locations: {},
    currentId: null,
    selection: null,
    pending: null,
    dirty: new Set(),
    existing: new Set(),
    removed: new Set(),
    history: [],
    future: [],
    grid: true,
    zoom: 1,
    autoFit: true,
    activeTab: 'sets',
    search: '',
    hover: null,
    drag: null,
    fieldSnapshot: null,
    lastAnim: 0
  };
  const groundCache = {};
  const thumbCache = {};

  function clone(v) {
    return v == null ? v : JSON.parse(JSON.stringify(v));
  }

  BASE.forEach(base => {
    const loc = clone(base);
    const over = STORED[base.id];
    if (over) {
      if (Array.isArray(over.props)) loc.props = clone(over.props);
      if (over.npc) loc.npc = clone(over.npc);
      if (Array.isArray(over.visitors)) loc.visitors = clone(over.visitors);
      state.existing.add(base.id);
    }
    if (!Array.isArray(loc.visitors)) loc.visitors = [];
    state.locations[base.id] = loc;
  });

  function cur() { return state.locations[state.currentId]; }
  function locW(loc) { return (loc || cur()).map[0].length; }
  function locH(loc) { return (loc || cur()).map.length; }

  function mapW() { return locW(cur()); }
  function mapH() { return locH(cur()); }

  function selectedObject() {
    const sel = state.selection;
    const loc = cur();
    if (!sel || !loc) return null;
    if (sel.kind === 'prop') return loc.props[sel.index] || null;
    if (sel.kind === 'npc') return loc.visitors[sel.index] || null;
    if (sel.kind === 'mainNpc') return loc.npc || null;
    return null;
  }

  function allNpcs() {
    const loc = cur();
    if (!loc) return [];
    const out = [];
    if (loc.npc) out.push({ kind: 'mainNpc', index: 0, ref: loc.npc });
    (loc.visitors || []).forEach((n, i) => out.push({ kind: 'npc', index: i, ref: n }));
    return out;
  }

  /* ------------------------------- snapshot ------------------------------- */
  function snapshot() {
    const loc = cur();
    if (!loc) return '{}';
    return JSON.stringify({
      props: loc.props,
      npc: loc.npc,
      visitors: loc.visitors,
      overridden: state.existing.has(state.currentId)
    });
  }

  function pushHistory(snap) {
    if (!snap) return;
    if (state.history[state.history.length - 1] === snap) return;
    state.history.push(snap);
    if (state.history.length > MAX_HISTORY) state.history.shift();
    state.future.length = 0;
    updateToolbar();
  }

  function applySnapshot(snap) {
    const loc = cur();
    if (!loc) return;
    const data = JSON.parse(snap);
    loc.props = clone(data.props || []);
    loc.npc = clone(data.npc || null);
    loc.visitors = clone(data.visitors || []);
    if (data.overridden) {
      state.existing.add(state.currentId);
      state.removed.delete(state.currentId);
    } else {
      state.existing.delete(state.currentId);
      state.removed.add(state.currentId);
    }
    state.dirty.add(state.currentId);
    state.selection = null;
    renderInspector();
    updateStatus();
    updateToolbar();
    draw();
  }

  function undo() {
    if (!state.history.length) return;
    const snap = state.history.pop();
    state.future.push(snapshot());
    applySnapshot(snap);
    toast('Отменено');
  }

  function redo() {
    if (!state.future.length) return;
    const snap = state.future.pop();
    state.history.push(snapshot());
    applySnapshot(snap);
    toast('Повторено');
  }

  function markEdited() {
    if (!state.currentId) return;
    state.existing.add(state.currentId);
    state.removed.delete(state.currentId);
    state.dirty.add(state.currentId);
    updateStatus();
    updateToolbar();
  }

  /* ------------------------------- labels -------------------------------- */
  const PROP_NAMES = {
    bed: 'Кровать', sectional: 'Угловой диван', sofa: 'Диван', armchair: 'Кресло',
    kitchen: 'Кухня', island: 'Кухонный остров', diningTable: 'Обеденный стол',
    coffeeTable: 'Журнальный столик', cabinet: 'Тумба', bookshelf: 'Книжный шкаф',
    closet: 'Гардероб', wardrobe: 'Шкаф', nightstand: 'Тумбочка', tv: 'Телевизор',
    laptop: 'Ноутбук', computer: 'Компьютер', record: 'Проигрыватель', vacuum: 'Пылесос',
    rug: 'Ковёр', mirror: 'Зеркало', aquarium: 'Аквариум', plant: 'Растение',
    plantSmall: 'Маленькое растение', plantMedium: 'Среднее растение', ficus: 'Фикус',
    window: 'Окно', windowA: 'Окно A', windowB: 'Окно B', windowC: 'Окно C',
    paintingA: 'Картина A', paintingB: 'Картина B', paintingC: 'Картина C', paintingD: 'Картина D',
    paintingSunset: 'Картина «Закат»', paintingPortrait: 'Портрет', paintingAbstract: 'Абстракция',
    chandelier: 'Люстра', pendant: 'Подвесной светильник', floorLamp: 'Торшер',
    wallSconce: 'Бра', bath: 'Ванна', showerSpot: 'Душевая', showerHead: 'Лейка душа',
    toilet: 'Туалет', sink: 'Раковина', towelShelf: 'Полка для полотенец', towelRack: 'Сушилка',
    bathMat: 'Коврик в ванной', bathFloor: 'Плитка в ванной', door: 'Дверь',
    homeDoor: 'Входная дверь', crib: 'Детская кроватка', workbench: 'Верстак',
    bench: 'Скамейка', fountain: 'Фонтан', statue: 'Статуя', monument: 'Монумент',
    kiosk: 'Киоск', arcade: 'Аркадный автомат', stage: 'Сцена', danceFloor: 'Танцпол',
    stripStage: 'Подиум', questBoard: 'Доска заданий', neonSign: 'Неоновая вывеска',
    building: 'Здание', house: 'Домик', shop: 'Магазинчик', salonBuilding: 'Фасад салона',
    cafeBuilding: 'Фасад кафе', studioBuilding: 'Фасад студии', terminal: 'Терминал',
    taxiStand: 'Стойка такси', storeShelf: 'Стеллаж', display: 'Витрина', freezer: 'Морозильник',
    checkout: 'Касса', cashier: 'Кассир', stockCart: 'Тележка', cafeCounter: 'Стойка кафе',
    cafeTable: 'Столик кафе', salonDesk: 'Стол салона', salonChair: 'Кресло салона',
    barCounter: 'Барная стойка', barStool: 'Барный стул', djBooth: 'Диджей-пульт',
    speaker: 'Колонка', pole: 'Шест', slotMachine: 'Автомат', bakeryCounter: 'Стойка пекарни',
    oven: 'Печь', mixingTable: 'Стол для теста', bakeryDisplay: 'Витрина пекарни',
    metroPlatform: 'Платформа', metroTrain: 'Поезд', metroSign: 'Знак метро', metroGate: 'Турникет',
    prisonWall: 'Тюремная стена', prisonBars: 'Решётка', prisonCellFront: 'Фасад камеры',
    prisonBunk: 'Нары', prisonKitchen: 'Тюремная кухня', prisonGym: 'Тренажёр',
    prisonGate: 'Ворота', grate: 'Решётка стока', laundry: 'Стирка', lockers: 'Шкафчики',
    keyCabinet: 'Ключница', roachTrack: 'Следы тараканов', station: 'Вокзал',
    cathedral: 'Собор', clocktower: 'Часовая башня', hermitage: 'Эрмитаж', kulSharif: 'Кул-Шариф',
    obelisk: 'Обелиск', opera: 'Оперный театр', goldenBridge: 'Золотой мост',
    olympicRings: 'Олимпийские кольца', icebreaker: 'Ледокол', lighthouse: 'Маяк'
  };

  const GROUPS = {
    furniture: ['bed', 'sectional', 'sofa', 'armchair', 'kitchen', 'island', 'diningTable', 'coffeeTable', 'cabinet', 'bookshelf', 'closet', 'wardrobe', 'nightstand', 'tv', 'laptop', 'computer', 'record', 'vacuum', 'crib', 'workbench'],
    decor: ['rug', 'mirror', 'plant', 'plantSmall', 'aquarium', 'chandelier', 'pendant', 'floorLamp', 'wallSconce', 'paintingA', 'paintingB', 'paintingC', 'paintingD', 'paintingSunset', 'paintingPortrait', 'paintingAbstract', 'windowA', 'windowB', 'windowC', 'window', 'bath', 'showerSpot', 'showerHead', 'toilet', 'sink', 'towelShelf', 'bathMat', 'bathFloor', 'door', 'homeDoor'],
    locations: ['storeShelf', 'display', 'freezer', 'checkout', 'cashier', 'stockCart', 'cafeCounter', 'cafeTable', 'salonDesk', 'salonChair', 'barCounter', 'barStool', 'djBooth', 'speaker', 'pole', 'slotMachine', 'danceFloor', 'stripStage', 'bakeryCounter', 'oven', 'mixingTable', 'bakeryDisplay', 'metroPlatform', 'metroTrain', 'metroSign', 'metroGate', 'prisonWall', 'prisonBars', 'prisonCellFront', 'prisonBunk', 'prisonKitchen', 'prisonGym', 'prisonGate', 'grate', 'laundry', 'lockers', 'keyCabinet', 'roachTrack', 'questBoard', 'neonSign', 'terminal', 'taxiStand', 'kiosk', 'arcade', 'stage', 'monument', 'fountain', 'statue', 'bench', 'house', 'shop', 'salonBuilding', 'cafeBuilding', 'studioBuilding', 'station', 'cathedral', 'clocktower', 'hermitage', 'kulSharif', 'obelisk', 'opera', 'goldenBridge', 'olympicRings', 'icebreaker', 'lighthouse']
  };

  const BUILDING_VARIANTS = [
    { id: 'apartment', label: 'Жилой дом', kind: 'apartment', sign: 'ДОМ', signEn: 'HOME', sub: 'УЛ. ЛЕНИНА 12', subEn: '12 LENINA ST', w: 9, h: 5 },
    { id: 'home', label: 'Частный дом', kind: 'home', sign: 'ДОМ', signEn: 'HOUSE', sub: 'ЖИЛОЙ ДОМ', subEn: 'RESIDENTIAL', w: 8, h: 5 },
    { id: 'cafe', label: 'Кафе', kind: 'cafe', sign: 'КАФЕ', signEn: 'CAFE', sub: 'КОФЕ И ВЫПЕЧКА', subEn: 'COFFEE & PASTRY', w: 9, h: 5 },
    { id: 'salon', label: 'Салон красоты', kind: 'salon', sign: 'САЛОН', signEn: 'SALON', sub: 'КРАСОТА', subEn: 'BEAUTY', w: 9, h: 5 },
    { id: 'shop', label: 'Магазин', kind: 'store', sign: 'МАГАЗИН', signEn: 'STORE', sub: 'ПРОДУКТЫ', subEn: 'GROCERIES', w: 9, h: 5 },
    { id: 'office', label: 'Офис', kind: 'office', sign: 'ОФИС', signEn: 'OFFICE', sub: 'АРЕНДА', subEn: 'FOR RENT', w: 9, h: 5 },
    { id: 'bakery', label: 'Пекарня', kind: 'bakery', sign: 'ПЕКАРНЯ', signEn: 'BAKERY', sub: 'СВЕЖИЙ ХЛЕБ', subEn: 'FRESH BREAD', w: 9, h: 5 },
    { id: 'bar', label: 'Бар', kind: 'bar', sign: 'БАР', signEn: 'BAR', sub: 'НАПИТКИ', subEn: 'DRINKS', w: 9, h: 5 },
    { id: 'club', label: 'Клуб', kind: 'bar', sign: 'КЛУБ', signEn: 'CLUB', sub: 'МУЗЫКА', subEn: 'MUSIC', w: 10, h: 5 },
    { id: 'gym', label: 'Спортзал', kind: 'gym', sign: 'СПОРТЗАЛ', signEn: 'GYM', sub: 'ТРЕНИРОВКИ', subEn: 'WORKOUT', w: 9, h: 5 },
    { id: 'police', label: 'Полиция', kind: 'police', sign: 'ПОЛИЦИЯ', signEn: 'POLICE', sub: 'УЧАСТОК', subEn: 'STATION', w: 9, h: 5 },
    { id: 'school', label: 'Автошкола', kind: 'school', sign: 'АВТОШКОЛА', signEn: 'DRIVING SCHOOL', sub: 'ОБУЧЕНИЕ', subEn: 'LESSONS', w: 9, h: 5 },
    { id: 'pharmacy', label: 'Аптека', kind: 'pharmacy', sign: 'АПТЕКА', signEn: 'PHARMACY', sub: 'ЛЕКАРСТВА', subEn: 'MEDICINE', w: 8, h: 5 },
    { id: 'market', label: 'Рынок', kind: 'market', sign: 'РЫНОК', signEn: 'MARKET', sub: 'ТОРГОВЛЯ', subEn: 'SHOPS', w: 10, h: 5 },
    { id: 'photo', label: 'Фотостудия', kind: 'photo', sign: 'ФОТО', signEn: 'PHOTO', sub: 'СТУДИЯ', subEn: 'STUDIO', w: 8, h: 5 },
    { id: 'generic', label: 'Просто здание', kind: 'generic', sign: 'ЗДАНИЕ', signEn: 'BUILDING', sub: 'УФА', subEn: 'UFA', w: 9, h: 5 }
  ];

  const CHARACTER_PRESETS = [
    {
      id: 'woman', label: 'Девушка', sub: 'жительница Уфы',
      name: 'Новая знакомая', role: 'жительница',
      look: { skin: '#e8bb91', hair: '#6a3a22', hairStyle: 'long', coat: '#7b4b8a', scarf: '#f4ead6', hatType: 'none', pants: '#33414f', noStar: true }
    },
    {
      id: 'man', label: 'Парень', sub: 'прохожий',
      name: 'Новый знакомый', role: 'прохожий',
      look: { skin: '#d9a77d', hair: '#2a1c14', hairStyle: 'short', coat: '#3d6c99', pants: '#2a3442', hatType: 'none', noStar: true }
    },
    {
      id: 'granny', label: 'Бабушка', sub: 'соседка',
      name: 'Тётя Раиса', role: 'соседка',
      look: { skin: '#e4bd9d', hair: '#b8b0a8', hairStyle: 'short', coat: '#8a5a6a', hat: '#e8e0c8', hatType: 'scarf', pants: '#4a3a3a', noStar: true }
    },
    {
      id: 'kid', label: 'Ребёнок', sub: 'маленький житель',
      name: 'Малыш', role: 'ребёнок',
      look: { skin: '#f0cba8', hair: '#8a5a33', hairStyle: 'short', coat: '#e8b45a', pants: '#3d6c99', hatType: 'none', noStar: true }
    },
    {
      id: 'cop', label: 'Полицейский', sub: 'патруль',
      name: 'Сержант', role: 'полицейский',
      look: { skin: '#d9a77d', hair: '#241a18', hairStyle: 'buzz', coat: '#2f4a7a', hat: '#2f3a52', hatType: 'cap', pants: '#2a3442', expression: 'angry', noStar: true }
    },
    {
      id: 'barista', label: 'Бариста', sub: 'сотрудник кафе',
      name: 'Бариста', role: 'бариста',
      look: { skin: '#e5b489', hair: '#3b2a20', hairStyle: 'buzz', coat: '#3f6b4a', scarf: '#f4ead6', pants: '#2a3442', hatType: 'none', noStar: true }
    },
    {
      id: 'glam', label: 'Модель', sub: 'гостья клуба',
      name: 'Модель', role: 'гостья',
      look: { skin: '#f2cba8', hair: '#8a2a3a', hairStyle: 'long', coat: '#c8443b', scarf: '#ffd98a', pants: '#1a1a22', hatType: 'none', noStar: true }
    },
    {
      id: 'robert', label: 'Роберт', sub: 'спрайт героя',
      name: 'Роберт', role: 'парень',
      look: { skin: '#e3b48d', hair: '#3b2a20', coat: '#c8443b', hatType: 'none', scarf: '#a83232', pants: '#315f8f', noStar: true, hero: 'robert' }
    },
    {
      id: 'alice', label: 'Элис', sub: 'спрайт героини',
      name: 'Элис', role: 'героиня',
      look: { skin: '#f0cfb2', hair: '#6b3a22', hairStyle: 'long', coat: '#f3e6c5', scarf: '#fff8ea', pants: '#14141d', hatType: 'none', pin: 'heart', noStar: true, hero: 'alice' }
    }
  ];

  const PRESETS = [
    {
      id: 'bedroom', label: 'Спальня', sub: 'кровать, тумбочка, ковёр',
      items: [
        { type: 'bed', dx: 0, dy: 0, w: 5, h: 4 },
        { type: 'nightstand', dx: 5, dy: -1, w: 2, h: 2 },
        { type: 'rug', dx: 1, dy: 5, w: 5, h: 3, passable: true, baseY: 0 }
      ]
    },
    {
      id: 'living', label: 'Гостиная', sub: 'диван, столик, ТВ',
      items: [
        { type: 'sectional', dx: 0, dy: 0, w: 6, h: 3 },
        { type: 'coffeeTable', dx: 2, dy: 4, w: 3, h: 2 },
        { type: 'tv', dx: 0, dy: 7, w: 4, h: 3 }
      ]
    },
    {
      id: 'kitchen', label: 'Кухня', sub: 'гарнитур и стол',
      items: [
        { type: 'kitchen', dx: 0, dy: 0, w: 7, h: 4 },
        { type: 'diningTable', dx: 0, dy: 5, w: 5, h: 3 }
      ]
    },
    {
      id: 'cafe', label: 'Кафе', sub: 'стойка и столики',
      items: [
        { type: 'cafeCounter', dx: 0, dy: 0, w: 5, h: 2 },
        { type: 'cafeTable', dx: 0, dy: 3, w: 2, h: 2 },
        { type: 'cafeTable', dx: 3, dy: 3, w: 2, h: 2 },
        { type: 'plant', dx: 6, dy: 2, w: 1, h: 1 }
      ]
    },
    {
      id: 'shop', label: 'Магазин', sub: 'полки, касса, холод',
      items: [
        { type: 'storeShelf', dx: 0, dy: 0, w: 3, h: 2 },
        { type: 'storeShelf', dx: 4, dy: 0, w: 3, h: 2 },
        { type: 'checkout', dx: 0, dy: 4, w: 4, h: 2 },
        { type: 'freezer', dx: 5, dy: 4, w: 2, h: 2 }
      ]
    },
    {
      id: 'house', label: 'Жилой дом', sub: 'готовое здание',
      items: [
        { type: 'building', dx: 0, dy: 0, w: 10, h: 5, kind: 'apartment', sign: 'ДОМ', signEn: 'HOME', sub: 'УЛ. ЛЕНИНА 12', subEn: '12 LENINA ST', title: 'Жилой дом', titleEn: 'Apartment building', door: 0.5 }
      ]
    },
    {
      id: 'cafeHouse', label: 'Здание кафе', sub: 'вывеска и витрины',
      items: [
        { type: 'building', dx: 0, dy: 0, w: 9, h: 5, kind: 'cafe', sign: 'КАФЕ', signEn: 'CAFE', sub: 'КОФЕ И ВЫПЕЧКА', subEn: 'COFFEE & PASTRY', title: 'Кафе', titleEn: 'Cafe', door: 0.5 }
      ]
    }
  ];

  const HAIR_STYLES = ['long', 'short', 'ponytail', 'braids', 'bald', 'buzz', 'undercut', 'mohawk'];
  const HAT_TYPES = ['none', 'cap', 'beanie', 'scarf', 'ushanka', 'beret', 'hood', 'towel'];
  const BUILDS = ['normal', 'slim', 'stocky', 'hulk'];
  const ITEM_TYPES = ['', 'bag', 'camera', 'books', 'cup', 'phone', 'tray', 'lantern'];
  const ROT_LABELS = ['0°', '90°', '180°', '270°'];

  /* ------------------------------ catalogue ------------------------------ */
  const sizes = {};
  BASE.forEach(loc => {
    (loc.props || []).forEach(p => {
      const prev = sizes[p.type];
      const area = (p.w || 1) * (p.h || 1);
      if (!prev || area > prev.area) sizes[p.type] = { w: p.w || 1, h: p.h || 1, area: area };
    });
  });
  function defaultSize(type) {
    if (sizes[type]) return { w: sizes[type].w, h: sizes[type].h };
    if (type === 'building') return { w: 9, h: 5 };
    return { w: 2, h: 2 };
  }

  function propLabel(type) { return PROP_NAMES[type] || type; }

  function makePropItem(type, opts) {
    opts = opts || {};
    const size = opts.w && opts.h ? { w: opts.w, h: opts.h } : defaultSize(type);
    return {
      kind: 'prop',
      key: opts.key || ('prop:' + type),
      label: opts.label || propLabel(type),
      sub: opts.sub || (type + ' · ' + size.w + '×' + size.h),
      type: type,
      w: size.w,
      h: size.h,
      template: Object.assign({ type: type, w: size.w, h: size.h }, opts.template || {})
    };
  }

  function makeBuildingItem(v) {
    const template = {
      type: 'building', w: v.w, h: v.h,
      kind: v.kind, sign: v.sign, signEn: v.signEn, sub: v.sub, subEn: v.subEn,
      title: v.label, titleEn: v.labelEn || v.label, door: 0.5
    };
    return {
      kind: 'prop',
      key: 'building:' + v.id,
      label: v.label,
      sub: 'здание · ' + v.w + '×' + v.h,
      type: 'building',
      w: v.w,
      h: v.h,
      template: template
    };
  }

  function makeCharItem(p) {
    return { kind: 'npc', key: 'npc:' + p.id, label: p.label, sub: p.sub, preset: p };
  }

  function makePresetItem(p) {
    return { kind: 'preset', key: 'preset:' + p.id, label: p.label, sub: p.sub, preset: p };
  }

  const CATALOG = {};
  CATALOG.sets = PRESETS.map(makePresetItem);
  CATALOG.furniture = GROUPS.furniture.map(t => makePropItem(t));
  CATALOG.decor = GROUPS.decor.map(t => makePropItem(t));
  CATALOG.buildings = BUILDING_VARIANTS.map(makeBuildingItem);
  CATALOG.locations = GROUPS.locations.map(t => makePropItem(t));
  CATALOG.characters = CHARACTER_PRESETS.map(makeCharItem);

  const knownTypes = new Set([].concat(
    GROUPS.furniture, GROUPS.decor, GROUPS.locations, ['building']
  ));
  Object.keys(sizes).forEach(type => {
    if (knownTypes.has(type)) return;
    CATALOG.locations.push(makePropItem(type, { label: propLabel(type) || type }));
  });

  const TAB_LIST = [
    ['sets', 'Наборы'],
    ['furniture', 'Мебель'],
    ['decor', 'Декор'],
    ['buildings', 'Здания'],
    ['locations', 'Локации'],
    ['characters', 'Персонажи']
  ];

  /* ----------------------------- thumbnails ----------------------------- */
  const PROP_SOURCES = {
    sectional: 'assets/props/sectional.png?v=4',
    sofa: 'assets/props/sofa.png?v=1',
    bed: 'assets/props/bed.png?v=4',
    kitchen: 'assets/props/kitchen.png?v=4',
    diningTable: 'assets/props/diningTable.png?v=4',
    tv: 'assets/props/tv.png?v=4',
    bookshelf: 'assets/props/bookshelf.png?v=4',
    closet: 'assets/props/closet.png?v=4',
    coffeeTable: 'assets/props/coffeeTable.png?v=4',
    cabinet: 'assets/props/cabinet.png?v=4',
    laptop: 'assets/props/laptop.png?v=4',
    windowA: 'assets/props/windowA.png?v=4',
    windowB: 'assets/props/windowB.png?v=4',
    windowC: 'assets/props/windowC.png?v=4',
    paintingA: 'assets/props/paintingA.png?v=4',
    paintingB: 'assets/props/paintingB.png?v=4',
    paintingC: 'assets/props/paintingC.png?v=4',
    paintingD: 'assets/props/paintingD.png?v=4',
    bath: 'assets/props/bath.png?v=4',
    showerSpot: 'assets/props/showerSpot.png?v=4',
    plant: 'assets/props/plant.png?v=1',
    plantSmall: 'assets/props/plantSmall.png?v=4',
    nightstand: 'assets/props/nightstand.png?v=4',
    rug: 'assets/props/rug.png?v=3',
    toilet: 'assets/props/toilet.png?v=3',
    sink: 'assets/props/sink.png?v=3',
    mirror: 'assets/props/mirror.png?v=3',
    towelShelf: 'assets/props/towelShelf.png?v=3',
    bathMat: 'assets/props/bathMat.png?v=4',
    record: 'assets/props/record.png?v=1',
    vacuum: 'assets/props/vacuum.png?v=1',
    computer: 'assets/props/computer.png?v=1',
    island: 'assets/props/island.png?v=1',
    wardrobe: 'assets/props/wardrobe.png?v=1',
    workbench: 'assets/props/workbench.png?v=1',
    pendant: 'assets/props/pendant.png?v=1'
  };

  let spriteTimer = 0;
  function loadedSomething() {
    clearTimeout(spriteTimer);
    spriteTimer = setTimeout(() => {
      Object.keys(thumbCache).forEach(k => delete thumbCache[k]);
      renderPalette();
      draw();
    }, 90);
  }

  Object.keys(PROP_SOURCES).forEach(name => {
    const img = new Image();
    img.onload = () => { ART.setPropSprite(name, img); loadedSomething(); };
    img.src = PROP_SOURCES[name];
  });
  [['alice', 'assets/alice-hero.png?v=11'], ['robert', 'assets/robert-hero.png?v=4']].forEach(pair => {
    const img = new Image();
    img.onload = () => { ART.setHeroSheet(pair[0], img); loadedSomething(); };
    img.src = pair[1];
  });
  (function loadWallpaper() {
    const img = new Image();
    img.onload = () => {
      if (ART.setGroundTexture) ART.setGroundTexture('wallpaper', img);
      Object.keys(groundCache).forEach(k => delete groundCache[k]);
      draw();
    };
    img.src = 'assets/tex-wallpaper.png?v=1';
  })();

  function fitToBox(pw, ph, box) {
    return Math.min(box / Math.max(1, pw), box / Math.max(1, ph));
  }

  function propThumb(item) {
    const key = item.key + ':' + item.w + 'x' + item.h;
    if (thumbCache[key]) return thumbCache[key];
    const cv = document.createElement('canvas');
    cv.width = 76; cv.height = 76;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#0b1116';
    c.fillRect(0, 0, 76, 76);

    const pw = (item.w || 1) * TILE;
    const ph = (item.h || 1) * TILE;
    const scale = fitToBox(pw, ph, 66);
    c.save();
    c.translate((76 - pw * scale) / 2, (76 - ph * scale) / 2);
    c.scale(scale, scale);
    try {
      ART.drawProp(c, Object.assign({}, item.template, { x: 0, y: 0 }), (cur() || BASE[0]).theme, 0);
    } catch (e) { /* ignore unknown type */ }
    c.restore();

    c.strokeStyle = 'rgba(255,255,255,.08)';
    c.strokeRect(1.5, 1.5, 73, 73);
    thumbCache[key] = cv;
    return cv;
  }

  function charThumb(item) {
    const key = item.key;
    if (thumbCache[key]) return thumbCache[key];
    const cv = document.createElement('canvas');
    cv.width = 76; cv.height = 76;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#0b1116';
    c.fillRect(0, 0, 76, 76);
    c.save();
    c.translate(38, 62);
    c.scale(1.7, 1.7);
    try { ART.drawPerson(c, 0, 0, item.preset.look, 'down', 0, 1); } catch (e) { /* ignore */ }
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.08)';
    c.strokeRect(1.5, 1.5, 73, 73);
    thumbCache[key] = cv;
    return cv;
  }

  /* ------------------------------- palette ------------------------------- */
  function renderTabs() {
    el.tabs.innerHTML = TAB_LIST.map(([id, label]) =>
      '<button type="button" class="ed-tab' + (state.activeTab === id ? ' is-active' : '') + '" data-tab="' + id + '">' + esc(label) + '</button>'
    ).join('');
  }

  function matchesSearch(item) {
    if (!state.search) return true;
    const q = state.search.toLowerCase();
    const extra = item.kind === 'npc'
      ? ' персонаж человек npc'
      : item.kind === 'preset'
        ? ' набор готовое'
        : item.type === 'building'
          ? ' здание дом building'
          : '';
    return (item.label + ' ' + item.sub + ' ' + item.key + extra).toLowerCase().indexOf(q) !== -1;
  }

  function itemButton(item) {
    const pending = state.pending && state.pending.key === item.key;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ed-item' + (pending ? ' is-pending' : '');
    btn.dataset.key = item.key;
    const thumb = item.kind === 'npc' ? charThumb(item) : propThumb(item);
    thumb.className = 'ed-thumb';
    btn.appendChild(thumb);
    const box = document.createElement('span');
    box.className = 'ed-item-txt';
    const name = document.createElement('span');
    name.className = 'ed-item-name';
    name.textContent = item.label;
    const sub = document.createElement('span');
    sub.className = 'ed-item-sub';
    sub.textContent = item.sub;
    box.appendChild(name);
    box.appendChild(sub);
    btn.appendChild(box);
    btn.addEventListener('click', () => {
      state.pending = state.pending && state.pending.key === item.key ? null : item;
      state.selection = null;
      renderPalette();
      renderInspector();
      draw();
    });
    return btn;
  }

  function addGroup(container, title, items) {
    if (!items.length) return;
    const head = document.createElement('div');
    head.className = 'ed-group-title';
    head.textContent = title;
    container.appendChild(head);
    const grid = document.createElement('div');
    grid.className = 'ed-items';
    items.forEach(item => grid.appendChild(itemButton(item)));
    container.appendChild(grid);
  }

  function renderPalette() {
    renderTabs();
    el.palette.innerHTML = '';
    el.searchClear.hidden = !state.search;

    if (state.search) {
      const all = [].concat(CATALOG.sets, CATALOG.furniture, CATALOG.decor, CATALOG.buildings, CATALOG.locations, CATALOG.characters);
      const found = all.filter(matchesSearch);
      if (!found.length) {
        el.palette.innerHTML = '<div class="ed-empty">Ничего не найдено.<br>Попробуй «диван», «дом» или «персонаж».</div>';
        return;
      }
      addGroup(el.palette, 'Результаты поиска', found);
      return;
    }

    const items = (CATALOG[state.activeTab] || []).filter(matchesSearch);
    if (!items.length) {
      el.palette.innerHTML = '<div class="ed-empty">В этом разделе пока пусто.</div>';
      return;
    }

    if (state.activeTab === 'buildings') {
      addGroup(el.palette, 'Готовые здания', items);
    } else if (state.activeTab === 'locations') {
      addGroup(el.palette, 'Начинка локаций', items);
    } else if (state.activeTab === 'characters') {
      addGroup(el.palette, 'Готовые персонажи', items);
    } else if (state.activeTab === 'sets') {
      addGroup(el.palette, 'Быстрые наборы', items);
    } else {
      addGroup(el.palette, 'Предметы', items);
    }
  }

  /* ------------------------------- drawing ------------------------------- */
  function getGround(loc) {
    if (!groundCache[loc.id]) groundCache[loc.id] = ART.buildGround(loc);
    return groundCache[loc.id];
  }

  function propRect(p) {
    return { x: (p.x || 0) * TILE, y: (p.y || 0) * TILE, w: Math.max(1, p.w || 1) * TILE, h: Math.max(1, p.h || 1) * TILE };
  }

  function npcRect(n) {
    return { x: (n.x || 0) * TILE + 8 - 11, y: (n.y || 0) * TILE + 14 - 34, w: 22, h: 36 };
  }

  function drawGrid(w, h) {
    if (!state.grid) return;
    const step = TILE;
    ctx.save();
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += step) {
      const major = (x / step) % 5 === 0;
      ctx.strokeStyle = major ? 'rgba(255,232,180,.16)' : 'rgba(255,255,255,.055)';
      ctx.beginPath();
      ctx.moveTo(x + .5, 0);
      ctx.lineTo(x + .5, h * TILE);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += step) {
      const major = (y / step) % 5 === 0;
      ctx.strokeStyle = major ? 'rgba(255,232,180,.16)' : 'rgba(255,255,255,.055)';
      ctx.beginPath();
      ctx.moveTo(0, y + .5);
      ctx.lineTo(w * TILE, y + .5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSelection(sel) {
    const obj = selectedObject();
    if (!obj) return;
    const r = sel.kind === 'prop' ? propRect(obj) : npcRect(obj);
    const k = 1 / state.zoom;
    ctx.save();
    ctx.lineWidth = Math.max(1, 2 * k);
    ctx.strokeStyle = 'rgba(232,180,90,.95)';
    ctx.setLineDash([5 * k, 3 * k]);
    ctx.strokeRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(232,180,90,.12)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    if (sel.kind === 'prop') {
      const hs = 5 * k;
      ctx.fillStyle = '#ffd98a';
      ctx.strokeStyle = '#2a1c0c';
      ctx.lineWidth = Math.max(1, k);
      [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]].forEach(pt => {
        ctx.fillRect(pt[0] - hs / 2, pt[1] - hs / 2, hs, hs);
        ctx.strokeRect(pt[0] - hs / 2, pt[1] - hs / 2, hs, hs);
      });
    }
    const text = sel.kind === 'prop'
      ? propLabel(obj.type) + ' · ' + (obj.w || 1) + '×' + (obj.h || 1)
      : (obj.name || 'Персонаж');
    ctx.font = '600 ' + Math.round(10 * k) + 'px "Pixelify Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = 'rgba(8,14,21,.86)';
    ctx.fillRect(r.x, r.y - 16 * k, tw + 8 * k, 14 * k);
    ctx.fillStyle = '#ffe8b0';
    ctx.fillText(text, r.x + 4 * k, r.y - 3 * k);
    ctx.restore();
  }

  function drawGhost() {
    if (!state.pending || !state.hover) return;
    const tx = state.hover.x, ty = state.hover.y;
    const k = 1 / state.zoom;
    ctx.save();
    ctx.globalAlpha = .55;
    if (state.pending.kind === 'npc') {
      const look = (state.pending.preset && state.pending.preset.look) || {};
      ART.drawPerson(ctx, tx * TILE + 8, ty * TILE + 14, look, 'down', 0, 1);
    } else if (state.pending.kind === 'preset') {
      (state.pending.preset.items || []).forEach(it => {
        const p = Object.assign({}, it, { x: tx + (it.dx || 0), y: ty + (it.dy || 0) });
        try { ART.drawProp(ctx, p, cur().theme, state.lastAnim / 1000); } catch (e) { /* ignore */ }
      });
    } else {
      const p = Object.assign({}, state.pending.template, { x: tx, y: ty });
      try { ART.drawProp(ctx, p, cur().theme, state.lastAnim / 1000); } catch (e) { /* ignore */ }
    }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(127,199,232,.9)';
    ctx.lineWidth = Math.max(1, 2 * k);
    ctx.setLineDash([4 * k, 2 * k]);
    let w = 1, h = 1;
    if (state.pending.kind === 'preset') {
      (state.pending.preset.items || []).forEach(it => { w = Math.max(w, (it.dx || 0) + (it.w || 1)); h = Math.max(h, (it.dy || 0) + (it.h || 1)); });
    } else if (state.pending.kind === 'prop') {
      w = state.pending.w; h = state.pending.h;
    }
    ctx.strokeRect(tx * TILE + .5, ty * TILE + .5, w * TILE, h * TILE);
    ctx.restore();
  }

  function draw(time) {
    const loc = cur();
    if (!loc) return;
    state.lastAnim = performance.now();
    const w = locW(loc), h = locH(loc);
    if (el.canvas.width !== w * TILE || el.canvas.height !== h * TILE) {
      el.canvas.width = w * TILE;
      el.canvas.height = h * TILE;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0b1116';
    ctx.fillRect(0, 0, el.canvas.width, el.canvas.height);

    const t = (time || 0);
    try { ctx.drawImage(getGround(loc), 0, 0, w * TILE, h * TILE); } catch (e) { /* ignore */ }
    try { ART.drawWaterAnim(ctx, loc, t, { x: 0, y: 0, w: w * TILE, h: h * TILE }); } catch (e) { /* ignore */ }
    drawGrid(w, h);
    if (loc.bunting) {
      try { loc.bunting.forEach(line => ART.drawBunting(ctx, line, loc.theme, t)); } catch (e) { /* ignore */ }
    }

    const list = [];
    (loc.props || []).forEach((p, i) => {
      list.push({ kind: 'prop', ref: p, index: i, base: p.baseY != null ? p.baseY : ((p.y || 0) + (p.h || 1)) * TILE });
    });
    try {
      ART.mapEntities(loc).forEach(e => {
        list.push({ kind: 'entity', ref: e, base: (e.y + 1) * TILE });
      });
    } catch (e) { /* ignore */ }
    allNpcs().forEach(n => {
      list.push({ kind: 'npc', ref: n.ref, selKind: n.kind, index: n.index, base: (n.ref.y || 0) * TILE + 14 });
    });
    list.sort((a, b) => a.base - b.base);

    for (const item of list) {
      try {
        if (item.kind === 'prop') ART.drawProp(ctx, item.ref, loc.theme, t);
        else if (item.kind === 'entity') ART.drawEntity(ctx, item.ref, loc.theme, t);
        else ART.drawPerson(ctx, (item.ref.x || 0) * TILE + 8, (item.ref.y || 0) * TILE + 14, item.ref.look || {}, 'down', 0, 1);
      } catch (e) { /* ignore broken prop */ }
    }

    if (state.selection) drawSelection(state.selection);
    drawGhost();

    if (state.hover && !state.pending) {
      const k = 1 / state.zoom;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,.18)';
      ctx.lineWidth = Math.max(1, k);
      ctx.strokeRect(state.hover.x * TILE + .5, state.hover.y * TILE + .5, TILE, TILE);
      ctx.restore();
    }
  }

  let drawQueued = false;
  function queueDraw() {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => {
      drawQueued = false;
      draw();
    });
  }

  /* ------------------------------- insert -------------------------------- */
  function clampProp(p) {
    const w = mapW(), h = mapH();
    p.w = Math.max(1, Math.round(p.w || 1));
    p.h = Math.max(1, Math.round(p.h || 1));
    p.x = clamp(Math.round(p.x || 0), 0, Math.max(0, w - p.w));
    p.y = clamp(Math.round(p.y || 0), 0, Math.max(0, h - p.h));
    if (p.baseY != null) p.baseY = Number(p.baseY) || 0;
    return p;
  }

  function addProp(template, tx, ty) {
    const loc = cur();
    const p = clampProp(Object.assign({}, clone(template), { x: tx, y: ty }));
    pushHistory(snapshot());
    loc.props.push(p);
    markEdited();
    select('prop', loc.props.length - 1);
    draw();
    updateStatus();
  }

  function addPreset(preset, tx, ty) {
    const loc = cur();
    const before = snapshot();
    let first = -1;
    (preset.items || []).forEach(it => {
      const p = clampProp(Object.assign({}, clone(it), {
        x: tx + (it.dx || 0),
        y: ty + (it.dy || 0)
      }));
      delete p.dx; delete p.dy;
      loc.props.push(p);
      if (first < 0) first = loc.props.length - 1;
    });
    pushHistory(before);
    markEdited();
    if (first >= 0) select('prop', first);
    draw();
    updateStatus();
  }

  function addCharacter(preset, tx, ty) {
    const loc = cur();
    const n = {
      name: preset.name || 'Новый персонаж',
      role: preset.role || 'прохожий',
      x: clamp(tx + 0.5, 0, mapW() - 0.5),
      y: clamp(ty + 0.5, 0, mapH() - 0.5),
      look: clone(preset.look || {}),
      greeting: ['Привет!'],
      after: ['До встречи!']
    };
    pushHistory(snapshot());
    loc.visitors.push(n);
    markEdited();
    select('npc', loc.visitors.length - 1);
    draw();
    updateStatus();
  }

  function insertAt(tx, ty) {
    const pending = state.pending;
    if (!pending) return;
    if (pending.kind === 'prop') addProp(pending.template, tx, ty);
    else if (pending.kind === 'preset') addPreset(pending.preset, tx, ty);
    else if (pending.kind === 'npc') addCharacter(pending.preset, tx, ty);
  }

  /* ----------------------------- selection ops ---------------------------- */
  function select(kind, index) {
    state.selection = { kind: kind, index: index };
    renderInspector();
    draw();
    updateStatus();
  }

  function selectNone() {
    state.selection = null;
    renderInspector();
    draw();
    updateStatus();
  }

  function duplicateSelected() {
    const sel = state.selection;
    const obj = selectedObject();
    if (!sel || !obj) return;
    const loc = cur();
    pushHistory(snapshot());
    if (sel.kind === 'prop') {
      const p = clampProp(Object.assign(clone(obj), { x: (obj.x || 0) + 1, y: (obj.y || 0) + 1 }));
      loc.props.push(p);
      markEdited();
      select('prop', loc.props.length - 1);
    } else {
      const n = clone(obj);
      n.name = (n.name || 'Персонаж') + ' (копия)';
      n.x = clamp((n.x || 0) + 1, 0, mapW() - 0.5);
      n.y = clamp((n.y || 0) + 1, 0, mapH() - 0.5);
      loc.visitors.push(n);
      markEdited();
      select('npc', loc.visitors.length - 1);
    }
    draw();
  }

  function deleteSelected() {
    const sel = state.selection;
    if (!sel) return;
    const loc = cur();
    if (sel.kind === 'mainNpc') {
      toast('Главного NPC нельзя удалить — только переместить.', true);
      return;
    }
    pushHistory(snapshot());
    if (sel.kind === 'prop') loc.props.splice(sel.index, 1);
    else if (sel.kind === 'npc') loc.visitors.splice(sel.index, 1);
    markEdited();
    selectNone();
  }

  function rotateSelected() {
    const sel = state.selection;
    const obj = selectedObject();
    if (!sel || !obj || sel.kind !== 'prop') return;
    pushHistory(snapshot());
    obj.rot = ((Number(obj.rot) || 0) + 1) % 4;
    markEdited();
    renderInspector();
    draw();
  }

  function nudgeSelected(dx, dy) {
    const sel = state.selection;
    const obj = selectedObject();
    if (!sel || !obj) return;
    pushHistory(snapshot());
    if (sel.kind === 'prop') {
      clampProp(Object.assign(obj, { x: (obj.x || 0) + dx, y: (obj.y || 0) + dy }));
    } else {
      obj.x = clamp((obj.x || 0) + dx * 0.5, 0, mapW() - 0.5);
      obj.y = clamp((obj.y || 0) + dy * 0.5, 0, mapH() - 0.5);
    }
    markEdited();
    renderInspector();
    draw();
  }

  /* ------------------------------ inspector ------------------------------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function safeColor(c, fallback) {
    return /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : (fallback || '#888888');
  }
  function inputRow(label, inner) {
    return '<label class="ed-row"><span>' + esc(label) + '</span>' + inner + '</label>';
  }
  function field(label, path, value, kind, extra) {
    return inputRow(label,
      '<input class="ed-input" type="' + (kind === 'num' ? 'number' : 'text') + '"' +
      (kind === 'num' ? ' step="' + (extra && extra.step || 1) + '"' : '') +
      (extra && extra.min != null ? ' min="' + extra.min + '"' : '') +
      (extra && extra.max != null ? ' max="' + extra.max + '"' : '') +
      ' data-field="' + path + '"' + (kind ? ' data-kind="' + kind + '"' : '') +
      ' value="' + esc(value == null ? '' : value) + '">');
  }
  function selectRow(label, path, value, options) {
    return inputRow(label, '<select class="ed-select" data-field="' + path + '">' +
      options.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value == null ? '' : value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') +
      '</select>');
  }
  function checkRow(label, path, checked) {
    return inputRow(label, '<label class="ed-check"><input type="checkbox" data-field="' + path + '"' + (checked ? ' checked' : '') + '> вкл.</label>');
  }
  function textareaRow(label, path, value, kind) {
    return '<label class="ed-row" style="grid-template-columns:1fr;align-items:start;gap:5px"><span>' + esc(label) + '</span>' +
      '<textarea class="ed-textarea" data-field="' + path + '"' + (kind ? ' data-kind="' + kind + '"' : '') + '>' + esc(value) + '</textarea></label>';
  }
  function colorField(label, path, value) {
    return inputRow(label, '<input class="ed-color" type="color" data-field="' + path + '" value="' + safeColor(value) + '">');
  }

  function propDatalists() {
    const types = Object.keys(sizes).sort();
    if (types.indexOf('building') < 0) types.unshift('building');
    const actions = new Set();
    BASE.forEach(l => (l.props || []).forEach(p => { if (p.action) actions.add(p.action); }));
    const locIds = BASE.map(l => l.id);
    return '<datalist id="dlTypes">' + types.map(t => '<option value="' + esc(t) + '">' + esc(propLabel(t)) + '</option>').join('') + '</datalist>' +
      '<datalist id="dlActions">' + Array.from(actions).sort().map(a => '<option value="' + esc(a) + '"></option>').join('') + '</datalist>' +
      '<datalist id="dlLocations">' + locIds.map(id => '<option value="' + esc(id) + '"></option>').join('') + '</datalist>';
  }

  function inspectorHead(badge, title, sub) {
    return '<div class="ed-insp-head"><span class="ed-insp-badge">' + esc(badge) + '</span>' +
      '<div class="ed-insp-title"><strong>' + esc(title) + '</strong><span>' + esc(sub) + '</span></div></div>';
  }

  function renderInspector() {
    const loc = cur();
    if (!loc) {
      el.inspector.innerHTML = '<div class="ed-empty">Локация не выбрана</div>';
      return;
    }
    const obj = selectedObject();
    if (!obj) renderLocationInspector(loc);
    else if (state.selection.kind === 'prop') renderPropInspector(obj);
    else renderNpcInspector(obj);
    bindInspector();
  }

  function renderLocationInspector(loc) {
    const props = loc.props || [];
    const npcs = allNpcs();
    const overridden = state.existing.has(loc.id);
    const propsHtml = props.map((p, i) =>
      '<button type="button" class="ed-list-row" data-select="prop:' + i + '"><span>' + (i + 1) + '. ' + esc(p.title || propLabel(p.type)) + '</span><em>' + esc(p.type) + '</em></button>'
    ).join('') || '<div class="ed-list-empty">Пока нет объектов</div>';
    const npcHtml = npcs.map(n =>
      '<button type="button" class="ed-list-row" data-select="' + n.kind + ':' + n.index + '"><span>' + esc(n.ref.name || 'Персонаж') + '</span><em>' + esc(n.ref.role || '') + '</em></button>'
    ).join('') || '<div class="ed-list-empty">Пока нет персонажей</div>';

    el.inspector.innerHTML = inspectorHead('⌂', loc.name || loc.id, loc.id + ' · ' + locW(loc) + '×' + locH(loc)) +
      '<div class="ed-insp-body">' +
      '<div class="ed-stat-grid">' +
      '<div class="ed-stat"><b>' + props.length + '</b><span>объектов</span></div>' +
      '<div class="ed-stat"><b>' + npcs.length + '</b><span>персонажей</span></div>' +
      '</div>' +
      '<span class="ed-pill ' + (overridden ? 'ok' : '') + '">' + (overridden ? 'есть правки' : 'оригинал игры') + '</span>' +
      '<div class="ed-section" style="margin-top:14px"><h3 class="ed-section-title">Объекты</h3><div class="ed-list">' + propsHtml + '</div></div>' +
      '<div class="ed-section"><h3 class="ed-section-title">Персонажи</h3><div class="ed-list">' + npcHtml + '</div></div>' +
      '<div class="ed-section"><h3 class="ed-section-title">Как это работает</h3>' +
      '<p class="ed-hintline">Выбери предмет слева и щёлкни по карте. Объект сразу появится в этой сцене. «Сохранить в игру» записывает <b>js/ufa-scenes.js</b>; после F5 игра подхватит правки.</p>' +
      '<p class="ed-hintline">Наборы в разделе «Наборы» ставят сразу группу мебели или готовое здание.</p>' +
      '</div>' +
      '<div class="ed-actions"><button type="button" class="ed-btn danger" data-act="reset">Сбросить локацию</button></div>' +
      '</div>' + propDatalists();
  }

  function renderPropInspector(p) {
    const isBuilding = p.type === 'building';
    const badge = isBuilding ? '▦' : '▣';
    const BUILDING_KINDS = ['home', 'apartment', 'salon', 'cafe', 'store', 'pharmacy', 'photo', 'gym', 'bar', 'police', 'school', 'range', 'mine', 'office', 'market', 'bakery', 'generic'];
    const kindOptions = BUILDING_KINDS.map(k => [k, PROP_NAMES[k] || k]);
    const uniqueKinds = [];
    const seenKind = {};
    kindOptions.forEach(o => { if (!seenKind[o[0]]) { seenKind[o[0]] = true; uniqueKinds.push(o); } });
    let html = inspectorHead(badge, p.title || propLabel(p.type), (p.type || 'объект') + ' · ' + (p.w || 1) + '×' + (p.h || 1));
    html += '<div class="ed-insp-body">';

    html += '<div class="ed-section"><h3 class="ed-section-title">Положение</h3>' +
      field('X', 'x', p.x, 'num', { min: 0, step: 1 }) +
      field('Y', 'y', p.y, 'num', { min: 0, step: 1 }) +
      field('Ширина', 'w', p.w, 'num', { min: 1, step: 1 }) +
      field('Высота', 'h', p.h, 'num', { min: 1, step: 1 }) +
      selectRow('Поворот', 'rot', p.rot || 0, [[0, ROT_LABELS[0]], [1, ROT_LABELS[1]], [2, ROT_LABELS[2]], [3, ROT_LABELS[3]]]) +
      '</div>';

    html += '<div class="ed-section"><h3 class="ed-section-title">Тип и поведение</h3>' +
      inputRow('Тип', '<input class="ed-input" type="text" data-field="type" list="dlTypes" value="' + esc(p.type) + '">') +
      checkRow('Проходимый', 'passable', !!p.passable) +
      field('baseY', 'baseY', p.baseY == null ? '' : p.baseY, 'num', { step: 1 }) +
      inputRow('Название', '<input class="ed-input" type="text" data-field="title" value="' + esc(p.title || '') + '">') +
      inputRow('Title EN', '<input class="ed-input" type="text" data-field="titleEn" value="' + esc(p.titleEn || '') + '">') +
      inputRow('Действие', '<input class="ed-input" type="text" data-field="action" list="dlActions" value="' + esc(p.action || '') + '">') +
      inputRow('Переход (to)', '<input class="ed-input" type="text" data-field="to" list="dlLocations" value="' + esc(p.to || '') + '">') +
      inputRow('Спавн', '<input class="ed-input" type="text" data-field="spawn" data-kind="spawn" placeholder="x, y" value="' + esc(Array.isArray(p.spawn) ? p.spawn.join(', ') : (p.spawn || '')) + '">') +
      '</div>';

    if (isBuilding) {
      html += '<div class="ed-section"><h3 class="ed-section-title">Здание</h3>' +
        selectRow('Стиль', 'kind', p.kind || 'generic', uniqueKinds) +
        inputRow('Вывеска', '<input class="ed-input" type="text" data-field="sign" value="' + esc(p.sign || '') + '">') +
        inputRow('Sign EN', '<input class="ed-input" type="text" data-field="signEn" value="' + esc(p.signEn || '') + '">') +
        inputRow('Подпись', '<input class="ed-input" type="text" data-field="sub" value="' + esc(p.sub || '') + '">') +
        inputRow('Sub EN', '<input class="ed-input" type="text" data-field="subEn" value="' + esc(p.subEn || '') + '">') +
        field('Дверь 0–1', 'door', p.door == null ? 0.5 : p.door, 'num', { min: 0, max: 1, step: 0.05 }) +
        '</div>';
    }

    html += '<div class="ed-section"><h3 class="ed-section-title">Действия</h3><div class="ed-actions">' +
      '<button type="button" class="ed-btn" data-act="duplicate">Дублировать</button>' +
      '<button type="button" class="ed-btn" data-act="rotate">Повернуть</button>' +
      '<button type="button" class="ed-btn danger" data-act="delete">Удалить</button>' +
      '</div><p class="ed-hintline">Ctrl+D — дублировать, R — поворот, стрелки — сдвиг, Del — удалить.</p></div>';

    html += '</div>' + propDatalists();
    el.inspector.innerHTML = html;
  }

  function renderNpcInspector(n) {
    const isMain = state.selection.kind === 'mainNpc';
    const look = n.look || (n.look = {});
    const looks = CHARACTER_PRESETS.map(p => [p.id, p.label]);
    const hairOpts = HAIR_STYLES.map(h => [h, h]);
    const hatOpts = HAT_TYPES.map(h => [h, h === 'none' ? 'без головного убора' : h]);
    const buildOpts = BUILDS.map(b => [b, b]);
    const itemOpts = ITEM_TYPES.map(i => [i, i || '—']);
    let html = inspectorHead('☺', n.name || 'Персонаж', (n.role || 'персонаж') + (isMain ? ' · главный NPC' : ' · гость'));
    html += '<div class="ed-insp-body">';

    html += '<div class="ed-section"><h3 class="ed-section-title">Персонаж</h3>' +
      inputRow('Имя', '<input class="ed-input" type="text" data-field="name" value="' + esc(n.name || '') + '">') +
      inputRow('Роль', '<input class="ed-input" type="text" data-field="role" value="' + esc(n.role || '') + '">') +
      field('X', 'x', n.x, 'num', { step: 0.5 }) +
      field('Y', 'y', n.y, 'num', { step: 0.5 }) +
      (isMain ? '' : inputRow('Часы', '<input class="ed-input" type="text" data-field="hours" data-kind="spawn" placeholder="9, 20" value="' + esc(Array.isArray(n.hours) ? n.hours.join(', ') : '') + '">')) +
      '</div>';

    html += '<div class="ed-section"><h3 class="ed-section-title">Внешность</h3>' +
      '<label class="ed-row"><span>Пресет</span><select class="ed-select" data-look-preset="1"><option value="">— выбрать —</option>' +
      looks.map(o => '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>').join('') + '</select></label>' +
      colorField('Кожа', 'look.skin', look.skin) +
      colorField('Волосы', 'look.hair', look.hair) +
      colorField('Куртка', 'look.coat', look.coat) +
      colorField('Штаны', 'look.pants', look.pants) +
      selectRow('Причёска', 'look.hairStyle', look.hairStyle || 'long', hairOpts) +
      selectRow('Головной', 'look.hatType', look.hatType || 'none', hatOpts) +
      selectRow('Телосложение', 'look.build', look.build || 'normal', buildOpts) +
      selectRow('Предмет', 'look.item', look.item || '', itemOpts) +
      '</div>';

    html += '<div class="ed-section"><h3 class="ed-section-title">Реплики</h3>' +
      textareaRow('Приветствие', 'greeting', Array.isArray(n.greeting) ? n.greeting.join('\n') : (n.greeting || ''), 'lines') +
      textareaRow('После', 'after', Array.isArray(n.after) ? n.after.join('\n') : (n.after || ''), 'lines') +
      '<p class="ed-hintline">Каждая строка — отдельная реплика.</p>' +
      '</div>';

    html += '<div class="ed-section"><h3 class="ed-section-title">Действия</h3><div class="ed-actions">' +
      '<button type="button" class="ed-btn" data-act="duplicate">Дублировать</button>' +
      (isMain ? '' : '<button type="button" class="ed-btn danger" data-act="delete">Удалить</button>') +
      '</div><p class="ed-hintline">' + (isMain ? 'Главного NPC нельзя удалить, но можно переместить.' : 'Гость появится в локации и будет стоять на месте.') + '</p></div>';

    html += '</div>' + propDatalists();
    el.inspector.innerHTML = html;
  }

  function bindInspector() {
    el.inspector.querySelectorAll('[data-select]').forEach(btn => {
      btn.addEventListener('click', () => {
        const parts = btn.dataset.select.split(':');
        select(parts[0], Number(parts[1]));
      });
    });
    el.inspector.querySelectorAll('[data-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act;
        if (act === 'delete') deleteSelected();
        else if (act === 'duplicate') duplicateSelected();
        else if (act === 'rotate') rotateSelected();
        else if (act === 'reset') resetLocation();
      });
    });
    const lookPreset = el.inspector.querySelector('[data-look-preset]');
    if (lookPreset) {
      lookPreset.addEventListener('change', () => {
        const preset = CHARACTER_PRESETS.find(p => p.id === lookPreset.value);
        const obj = selectedObject();
        if (!preset || !obj) return;
        pushHistory(snapshot());
        obj.look = clone(preset.look);
        markEdited();
        renderInspector();
        draw();
      });
    }
  }

  /* ------------------------------ field edits ----------------------------- */
  function setPath(obj, path, value) {
    const parts = path.split('.');
    let o = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const key = parts[i];
      if (!o[key] || typeof o[key] !== 'object') o[key] = {};
      o = o[key];
    }
    const last = parts[parts.length - 1];
    if (value === undefined) delete o[last];
    else o[last] = value;
  }

  function readInput(input) {
    const kind = input.dataset.kind;
    if (input.type === 'checkbox') return input.checked;
    const raw = input.value;
    if (kind === 'num') {
      if (raw.trim() === '') return undefined;
      const n = Number(raw.replace(',', '.'));
      return Number.isFinite(n) ? n : undefined;
    }
    if (kind === 'spawn') {
      const m = raw.match(/^\s*(-?\d+(?:[.,]\d+)?)\s*[,; ]\s*(-?\d+(?:[.,]\d+)?)\s*$/);
      if (!m) return raw.trim() === '' ? undefined : null;
      return [Number(m[1].replace(',', '.')), Number(m[2].replace(',', '.'))];
    }
    if (kind === 'lines') {
      return raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    }
    return raw;
  }

  function applyInput(input) {
    const obj = selectedObject();
    if (!obj) return;
    const path = input.dataset.field;
    let value = readInput(input);
    if (value === null) return;
    if (value === undefined && (path === 'x' || path === 'y' || path === 'w' || path === 'h')) return;
    if ((path === 'w' || path === 'h') && value !== undefined) value = Math.max(1, Math.round(value));
    if (path === 'rot') value = clamp(Math.round(Number(value) || 0), 0, 3);
    if (path === 'door' && value !== undefined) value = clamp(value, 0, 1);
    if (path === 'x' && value !== undefined) value = clamp(value, 0, mapW() - (state.selection.kind === 'prop' ? (obj.w || 1) : 1));
    if (path === 'y' && value !== undefined) value = clamp(value, 0, mapH() - (state.selection.kind === 'prop' ? (obj.h || 1) : 1));
    if (path === 'hours' && Array.isArray(value)) value = value;
    if (path === 'spawn' && Array.isArray(value)) value = value;
    setPath(obj, path, value);
    markEdited();
    draw();
    // Если поменяли тип на здание или обратно — перерисуем форму.
    if (path === 'type') {
      const isBuildingNow = obj.type === 'building';
      const hasBuildingBlock = !!el.inspector.querySelector('[data-field="kind"]');
      if (isBuildingNow !== hasBuildingBlock) renderInspector();
    }
    updateStatus();
  }

  function onInspectorInput(e) {
    const input = e.target.closest('[data-field]');
    if (!input) return;
    if (input.tagName === 'SELECT' || input.type === 'checkbox' || input.type === 'color') return;
    applyInput(input);
  }

  function onInspectorChange(e) {
    const input = e.target.closest('[data-field]');
    if (!input) return;
    const simple = input.tagName === 'SELECT' || input.type === 'checkbox' || input.type === 'color';
    const before = simple ? snapshot() : state.fieldSnapshot;
    applyInput(input);
    const after = snapshot();
    if (before && before !== after) {
      pushHistory(before);
      state.fieldSnapshot = after;
    }
  }

  function onInspectorFocus(e) {
    if (e.target.closest('[data-field]')) state.fieldSnapshot = snapshot();
  }
  function onInspectorBlur(e) {
    if (e.target.closest('[data-field]')) state.fieldSnapshot = null;
  }

  /* -------------------------------- canvas -------------------------------- */
  function pointerInfo(e) {
    const r = el.canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) * (el.canvas.width / r.width);
    const py = (e.clientY - r.top) * (el.canvas.height / r.height);
    return {
      px: px, py: py,
      x: clamp(Math.floor(px / TILE), 0, mapW() - 1),
      y: clamp(Math.floor(py / TILE), 0, mapH() - 1)
    };
  }

  function hitTest(px, py) {
    const loc = cur();
    const list = [];
    (loc.props || []).forEach((p, i) => {
      const r = propRect(p);
      list.push({ kind: 'prop', index: i, ref: p, base: p.baseY != null ? p.baseY : ((p.y || 0) + (p.h || 1)) * TILE });
    });
    allNpcs().forEach(n => list.push({ kind: n.kind, index: n.index, ref: n.ref, base: (n.ref.y || 0) * TILE + 14 }));
    list.sort((a, b) => a.base - b.base);
    for (let i = list.length - 1; i >= 0; i--) {
      const item = list[i];
      const r = item.kind === 'prop' ? propRect(item.ref) : npcRect(item.ref);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return item;
    }
    return null;
  }

  function inResizeHandle(pt) {
    const sel = state.selection;
    if (!sel || sel.kind !== 'prop') return false;
    const obj = selectedObject();
    if (!obj) return false;
    const r = propRect(obj);
    const pad = 10 / Math.max(.2, state.zoom);
    return Math.abs(pt.px - (r.x + r.w)) <= pad && Math.abs(pt.py - (r.y + r.h)) <= pad;
  }

  function onPointerDown(e) {
    if (e.button !== 0 && e.button !== 1) return;
    const pt = pointerInfo(e);
    state.hover = { x: pt.x, y: pt.y };

    if (e.button === 1) {
      startPan(e);
      e.preventDefault();
      return;
    }
    if (state.pending) {
      insertAt(pt.x, pt.y);
      e.preventDefault();
      return;
    }
    if (inResizeHandle(pt)) {
      const obj = selectedObject();
      state.drag = {
        mode: 'resize', snapshot: snapshot(), changed: false,
        startPx: pt.px, startPy: pt.py,
        origW: obj.w || 1, origH: obj.h || 1, origX: obj.x || 0, origY: obj.y || 0
      };
      el.canvas.classList.add('is-moving');
      e.preventDefault();
      return;
    }

    const hit = hitTest(pt.px, pt.py);
    if (hit) {
      select(hit.kind, hit.index);
      const obj = hit.ref;
      state.drag = {
        mode: 'move', snapshot: snapshot(), changed: false,
        startPx: pt.px, startPy: pt.py,
        origX: obj.x || 0, origY: obj.y || 0,
        kind: hit.kind
      };
      el.canvas.classList.add('is-moving');
      e.preventDefault();
      return;
    }

    selectNone();
    startPan(e);
    e.preventDefault();
  }

  function startPan(e) {
    state.drag = {
      mode: 'pan', startX: e.clientX, startY: e.clientY,
      scrollLeft: el.canvasWrap.scrollLeft, scrollTop: el.canvasWrap.scrollTop
    };
    el.canvas.classList.add('is-grabbing');
  }

  function onPointerMove(e) {
    const pt = pointerInfo(e);
    state.hover = { x: pt.x, y: pt.y };
    const drag = state.drag;
    if (!drag) { queueDraw(); return; }

    if (drag.mode === 'pan') {
      el.canvasWrap.scrollLeft = drag.scrollLeft - (e.clientX - drag.startX);
      el.canvasWrap.scrollTop = drag.scrollTop - (e.clientY - drag.startY);
      return;
    }

    const obj = selectedObject();
    if (!obj) return;
    if (!drag.changed) {
      pushHistory(drag.snapshot);
      drag.changed = true;
      markEdited();
    }

    if (drag.mode === 'move') {
      if (drag.kind === 'prop') {
        obj.x = drag.origX + (pt.px - drag.startPx) / TILE;
        obj.y = drag.origY + (pt.py - drag.startPy) / TILE;
        clampProp(obj);
      } else {
        obj.x = clamp(drag.origX + (pt.px - drag.startPx) / TILE, 0, mapW() - 0.5);
        obj.y = clamp(drag.origY + (pt.py - drag.startPy) / TILE, 0, mapH() - 0.5);
        obj.x = Math.round(obj.x * 2) / 2;
        obj.y = Math.round(obj.y * 2) / 2;
      }
    } else if (drag.mode === 'resize') {
      obj.w = Math.max(1, Math.round((pt.px - drag.origX * TILE) / TILE));
      obj.h = Math.max(1, Math.round((pt.py - drag.origY * TILE) / TILE));
      clampProp(obj);
    }
    queueDraw();
    updateStatus();
  }

  function onPointerUp() {
    if (!state.drag) return;
    const wasChanged = state.drag.changed;
    state.drag = null;
    el.canvas.classList.remove('is-moving', 'is-grabbing');
    if (wasChanged) {
      renderInspector();
      draw();
      updateStatus();
    }
  }

  function onCanvasLeave() {
    if (!state.drag) {
      state.hover = null;
      draw();
    }
  }

  /* --------------------------------- zoom --------------------------------- */
  function setZoom(z, keepPoint) {
    state.zoom = clamp(z, 0.15, 4);
    state.autoFit = false;
    const w = el.canvas.width * state.zoom;
    const h = el.canvas.height * state.zoom;
    el.canvas.style.width = w + 'px';
    el.canvas.style.height = h + 'px';
    el.zoomLabel.textContent = Math.round(state.zoom * 100) + '%';
    if (keepPoint) {
      const wr = el.canvasWrap.getBoundingClientRect();
      const cx = keepPoint.clientX - wr.left + el.canvasWrap.scrollLeft;
      const cy = keepPoint.clientY - wr.top + el.canvasWrap.scrollTop;
      const rx = cx / Math.max(1, el.canvasWrap.scrollWidth);
      const ry = cy / Math.max(1, el.canvasWrap.scrollHeight);
      requestAnimationFrame(() => {
        el.canvasWrap.scrollLeft = rx * el.canvasWrap.scrollWidth - (keepPoint.clientX - wr.left);
        el.canvasWrap.scrollTop = ry * el.canvasWrap.scrollHeight - (keepPoint.clientY - wr.top);
      });
    }
    draw();
  }

  function fit() {
    const w = el.canvas.width, h = el.canvas.height;
    if (!w || !h) return;
    const availW = Math.max(120, el.canvasWrap.clientWidth - 44);
    const availH = Math.max(120, el.canvasWrap.clientHeight - 44);
    let z = Math.min(availW / w, availH / h);
    z = clamp(z, 0.15, 2.4);
    state.zoom = z;
    state.autoFit = true;
    el.canvas.style.width = Math.round(w * z) + 'px';
    el.canvas.style.height = Math.round(h * z) + 'px';
    el.zoomLabel.textContent = Math.round(z * 100) + '%';
    draw();
  }

  /* ------------------------------- location ------------------------------- */
  function loadLocation(id) {
    state.currentId = id;
    state.selection = null;
    state.pending = null;
    state.history = [];
    state.future = [];
    state.hover = null;
    const loc = cur();
    el.canvas.width = locW(loc) * TILE;
    el.canvas.height = locH(loc) * TILE;
    el.locSelect.value = id;
    renderPalette();
    renderInspector();
    updateToolbar();
    updateStatus();
    requestAnimationFrame(fit);
    setTimeout(() => { if (state.autoFit) fit(); }, 80);
    draw();
  }

  function resetLocation() {
    const id = state.currentId;
    const base = BASE.find(l => l.id === id);
    if (!base) return;
    const before = snapshot();
    const loc = cur();
    loc.props = clone(base.props || []);
    loc.npc = clone(base.npc || null);
    loc.visitors = clone(base.visitors || []);
    state.existing.delete(id);
    state.removed.add(id);
    state.dirty.add(id);
    state.selection = null;
    state.pending = null;
    pushHistory(before);
    renderInspector();
    renderPalette();
    draw();
    updateStatus();
    toast('Локация возвращена к оригиналу');
  }

  /* --------------------------------- pack --------------------------------- */
  function currentPack() {
    const locations = {};
    Object.keys(state.locations).forEach(id => {
      if (!state.existing.has(id) || state.removed.has(id)) return;
      const loc = state.locations[id];
      locations[id] = {
        props: clone(loc.props || []),
        npc: loc.npc ? clone(loc.npc) : null,
        visitors: clone(loc.visitors || [])
      };
    });
    return { version: 1, updated: new Date().toISOString(), locations: locations };
  }

  function downloadPack(pack, name) {
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name || 'ufa-scenes.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  async function saveToGame() {
    const pack = currentPack();
    if (!Object.keys(pack.locations).length) {
      toast('Пока нечего сохранять — сначала добавь объекты.', true);
      return;
    }
    try {
      const res = await fetch('/api/scenes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pack)
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      state.dirty.clear();
      state.removed.clear();
      Object.keys(pack.locations).forEach(id => state.existing.add(id));
      updateStatus();
      toast('Сохранено в ' + (data.file || 'js/ufa-scenes.js') + '. Перезагрузи игру — правки уже там.');
    } catch (e) {
      downloadPack(pack, 'ufa-scenes.json');
      toast('Сервер редактора не запущен. JSON скачан — его можно положить в папку js/.', true);
    }
  }

  function applyPack(pack) {
    if (!pack || typeof pack !== 'object' || typeof pack.locations !== 'object') {
      throw new Error('В файле нет поля locations');
    }
    const imported = new Set();
    BASE.forEach(base => {
      const loc = clone(base);
      const over = pack.locations[base.id];
      if (over) {
        if (Array.isArray(over.props)) loc.props = clone(over.props);
        if (over.npc) loc.npc = clone(over.npc);
        if (Array.isArray(over.visitors)) loc.visitors = clone(over.visitors);
        imported.add(base.id);
      }
      if (!Array.isArray(loc.visitors)) loc.visitors = [];
      state.locations[base.id] = loc;
    });
    state.existing = imported;
    state.removed = new Set(BASE.map(l => l.id).filter(id => !imported.has(id)));
    state.dirty = new Set(imported);
    state.selection = null;
    state.pending = null;
    state.history = [];
    state.future = [];
    renderPalette();
    renderInspector();
    updateStatus();
    updateToolbar();
    draw();
  }

  function importFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const pack = JSON.parse(String(reader.result || '{}'));
        applyPack(pack);
        toast('JSON загружен: ' + Object.keys(pack.locations).length + ' локаций');
      } catch (e) {
        toast('Не получилось прочитать JSON: ' + e.message, true);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  /* -------------------------------- status -------------------------------- */
  function updateStatus() {
    const loc = cur();
    if (!loc) return;
    const props = (loc.props || []).length;
    const npcs = allNpcs().length;
    const edited = state.existing.has(loc.id) && !state.removed.has(loc.id);
    let pending = '';
    if (state.pending) {
      pending = ' · ставим: ' + state.pending.label;
    }
    el.statusLeft.innerHTML = '<b>' + esc(loc.name) + '</b> · ' + locW(loc) + '×' + locH(loc) +
      ' · ' + props + ' объектов · ' + npcs + ' персонажей' + esc(pending);
    el.statusRight.innerHTML = (edited ? '<span class="ok">● правки</span>' : 'оригинал') +
      (state.drag && state.drag.changed ? ' · изменено' : '');
  }

  function updateToolbar() {
    el.btnUndo.disabled = !state.history.length;
    el.btnRedo.disabled = !state.future.length;
  }

  function toast(msg, bad) {
    el.toast.textContent = msg;
    el.toast.classList.toggle('bad', !!bad);
    el.toast.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { el.toast.hidden = true; }, 3600);
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* --------------------------------- boot --------------------------------- */
  function bindUi() {
    el.locSelect.innerHTML = BASE.map(l =>
      '<option value="' + esc(l.id) + '">' + esc(l.name) + ' (' + esc(l.id) + ')</option>'
    ).join('');
    el.locSelect.addEventListener('change', () => loadLocation(el.locSelect.value));

    el.tabs.addEventListener('click', e => {
      const tab = e.target.closest('[data-tab]');
      if (!tab) return;
      state.activeTab = tab.dataset.tab;
      state.search = '';
      el.search.value = '';
      renderPalette();
    });

    el.search.addEventListener('input', () => {
      state.search = el.search.value.trim();
      renderPalette();
    });
    el.searchClear.addEventListener('click', () => {
      state.search = '';
      el.search.value = '';
      el.search.focus();
      renderPalette();
    });

    el.btnUndo.addEventListener('click', undo);
    el.btnRedo.addEventListener('click', redo);
    el.btnGrid.addEventListener('click', () => {
      state.grid = !state.grid;
      el.btnGrid.classList.toggle('is-on', state.grid);
      draw();
    });
    el.btnZoomIn.addEventListener('click', () => setZoom(state.zoom * 1.18));
    el.btnZoomOut.addEventListener('click', () => setZoom(state.zoom / 1.18));
    el.btnFit.addEventListener('click', fit);
    el.btnReset.addEventListener('click', resetLocation);
    el.btnSave.addEventListener('click', saveToGame);
    el.btnExport.addEventListener('click', () => {
      const pack = currentPack();
      if (!Object.keys(pack.locations).length) { toast('Нет правок для экспорта.', true); return; }
      downloadPack(pack, 'ufa-scenes.json');
      toast('JSON скачан');
    });
    el.btnImport.addEventListener('click', () => el.fileInput.click());
    el.fileInput.addEventListener('change', () => {
      if (el.fileInput.files && el.fileInput.files[0]) importFile(el.fileInput.files[0]);
      el.fileInput.value = '';
    });

    el.canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', e => {
      if (state.drag) onPointerMove(e);
      else if (e.target === el.canvas) onPointerMove(e);
    });
    el.canvas.addEventListener('pointerleave', onCanvasLeave);
    window.addEventListener('pointerup', onPointerUp);
    el.canvas.addEventListener('contextmenu', e => e.preventDefault());
    el.canvasWrap.addEventListener('wheel', e => {
      if (!(e.ctrlKey || e.metaKey || e.altKey)) return;
      e.preventDefault();
      setZoom(state.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e);
    }, { passive: false });

    el.inspector.addEventListener('input', onInspectorInput);
    el.inspector.addEventListener('change', onInspectorChange);
    el.inspector.addEventListener('focusin', onInspectorFocus);
    el.inspector.addEventListener('focusout', onInspectorBlur);

    window.addEventListener('keydown', e => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
        return;
      }
      if (ctrl && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (ctrl && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
        return;
      }
      if (e.key === 'Escape') {
        state.pending = null;
        selectNone();
        renderPalette();
        return;
      }
      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        rotateSelected();
        return;
      }
      if (e.key.toLowerCase() === 'g') {
        state.grid = !state.grid;
        el.btnGrid.classList.toggle('is-on', state.grid);
        draw();
        return;
      }
      if (e.key === '+' || e.key === '=') { setZoom(state.zoom * 1.15); return; }
      if (e.key === '-') { setZoom(state.zoom / 1.15); return; }
      const step = e.shiftKey ? 5 : 1;
      if (e.key === 'ArrowLeft') { e.preventDefault(); nudgeSelected(-step, 0); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); nudgeSelected(step, 0); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); nudgeSelected(0, -step); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); nudgeSelected(0, step); }
    });

    window.addEventListener('resize', () => {
      if (state.autoFit) fit();
    });
    el.stage.addEventListener('dragover', e => { e.preventDefault(); });
    el.stage.addEventListener('drop', e => {
      e.preventDefault();
      if (e.dataTransfer.files && e.dataTransfer.files[0]) importFile(e.dataTransfer.files[0]);
    });
  }

  function animate(now) {
    if (now - state.lastAnim > 140 && !state.drag) draw(now / 1000);
    requestAnimationFrame(animate);
  }

  bindUi();
  loadLocation(BASE[0] ? BASE[0].id : null);
  requestAnimationFrame(animate);
})();
