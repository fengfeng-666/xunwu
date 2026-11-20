// 驱动静态原型的对话、样本推荐、报价详情和浏览器收藏功能。
const icons = {
  sidebar: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M9 5v14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bookmark: '<path d="M6 5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15l-6-4-6 4z"/>',
  history: '<path d="M3 12a9 9 0 1 1 2 5.7M3 12V7m0 5h5m4-5v5l3 2"/>',
  sparkles: '<path d="M10 3c.8 4 2.2 5.4 6 6-3.8.7-5.2 2-6 6-.8-4-2.2-5.3-6-6 3.8-.6 5.2-2 6-6Zm8 11v6m-3-3h6M5 16v4m-2-2h4"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'chevron-right': '<path d="m9 6 6 6-6 6"/>',
  'arrow-right': '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H5m6-6-6 6 6 6"/>',
  'arrow-up': '<path d="M12 20V5m-6 6 6-6 6 6"/>',
  'arrow-up-right': '<path d="M7 17 17 7M7 7h10v10"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  link: '<path d="m10 13 4-4m-6 7-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 0 1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0" transform="translate(1 0)"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  laptop: '<rect x="5" y="4" width="14" height="12" rx="1.5"/><path d="m5 16-2 3v1h18v-1l-2-3"/>',
  desktop: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4m-4 0h8"/>',
  food: '<path d="M8 5h8l3 5-2 10H7L5 10zm-3 5h14m-9-5V3m4 2V3"/>',
  headphones: '<path d="M4 14v-3a8 8 0 0 1 16 0v3"/><rect x="4" y="12" width="4" height="7" rx="1.5"/><rect x="16" y="12" width="4" height="7" rx="1.5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13m-8 3v7m4-7v7"/>',
};

const platforms = {
  jd: { name: '京东', mark: '京' },
  taobao: { name: '淘宝', mark: '淘' },
  pdd: { name: '拼多多', mark: '拼' },
};

const categoryNames = { headphones: '耳机', computer: '电脑', food: '食品' };
const profiles = {
  headphones: { format: '你偏好哪种佩戴方式？', options: ['头戴式', '入耳式', '不限'], budgets: [300, 500, 800, 1200] },
  computer: { format: '想买笔记本还是台式电脑？', options: ['笔记本', '台式机', '不限'], budgets: [3000, 5000, 7000, 10000] },
  food: { format: '你想找哪一类食品？', options: ['零食', '速食', '水果生鲜', '不限'], budgets: [30, 50, 100, 200] },
};

const products = [
  {
    id: 'sony', category: 'headphones', format: '头戴式', brand: '索尼', model: 'WH-CH720N', color: '曜石黑', tone: 'purple', image: 'sony',
    name: '索尼 WH-CH720N', type: '无线头戴式降噪耳机', tags: ['主动降噪', '35 小时续航', '约 192g'],
    reason: '开启降噪可听约 35 小时，机身约 192g，适合每天戴着通勤。',
    offers: [['jd', 599, '1.2 万+', '4.8', '8,600'], ['taobao', 629, '3,000+', '4.8', '1,190'], ['pdd', 649, '800+', null, null]],
  },
  {
    id: 'edifier', category: 'headphones', format: '头戴式', brand: '漫步者', model: 'W820NB Plus', color: '云岩白', tone: 'warm', image: 'edifier',
    name: '漫步者 W820NB Plus', type: '无线头戴式降噪耳机', tags: ['混合主动降噪', '33 小时续航', 'LDAC'],
    reason: '三款中购买成本最低，开启降噪仍可听约 33 小时。',
    soloReason: '支持混合主动降噪，开启降噪可听约 33 小时。',
    offers: [['taobao', 329, '2,000+', '4.8', '1,826'], ['pdd', 349, '1.4 万+', '4.7', '4,521'], ['jd', 369, '8,000+', '4.8', '3,702']],
  },
  {
    id: 'soundcore', category: 'headphones', format: '头戴式', brand: '声阔', model: 'Space One', color: '天际蓝', tone: 'blue', image: 'soundcore',
    name: '声阔 Soundcore Space One', type: '无线头戴式降噪耳机', tags: ['自适应降噪', '40 小时续航', '双设备连接'],
    reason: '开启降噪可听约 40 小时，还能在手机和电脑之间切换。',
    offers: [['pdd', 499, '5,000+', '4.7', '2,891'], ['jd', 529, '2,000+', '4.8', '1,176'], ['taobao', 549, '1,000+', '4.8', '865']],
  },
  {
    id: 'notebook', category: 'computer', format: '笔记本', brand: '演示品牌', model: 'Note 14', color: '银色 · 16GB / 512GB', glyph: 'laptop',
    name: 'Note 14 轻薄笔记本', type: '14 英寸笔记本', tags: ['16GB 内存', '512GB SSD', '约 1.4kg'],
    reason: '16GB 内存适合日常办公多开，约 1.4kg 便于携带。',
    offers: [['jd', 3699, '1,000+', '4.8', '830'], ['taobao', 3799, '500+', '4.7', '312']],
  },
  {
    id: 'desktop', category: 'computer', format: '台式机', brand: '演示品牌', model: 'Desk S', color: '黑色 · 16GB / 1TB', glyph: 'desktop',
    name: 'Desk S 办公台式主机', type: '台式机 · 不含显示器', tags: ['16GB 内存', '1TB SSD', '可扩展存储'],
    reason: '内置 1TB SSD，适合存放办公文档和本地资料。报价仅含主机。',
    offers: [['taobao', 2799, '300+', '4.8', '212'], ['jd', 2899, '900+', '4.8', '425']],
  },
  {
    id: 'nuts', category: 'food', format: '零食', brand: '演示品牌', model: '烘烤每日坚果', color: '原味 · 25g × 15 袋', glyph: 'food',
    name: '烘烤每日坚果 15 袋装', type: '原味坚果零食', tags: ['净含量 375g', '腰果、巴旦木、核桃', '独立包装'],
    reason: '每袋 25g，分装后易携带。含腰果、巴旦木和核桃。',
    offers: [['pdd', 36.9, '600+', '4.7', '348'], ['jd', 39.9, '1,000+', '4.8', '864']],
  },
  {
    id: 'noodles', category: 'food', format: '速食', brand: '演示品牌', model: '番茄拌面', color: '番茄味 · 120g × 4 袋', glyph: 'food',
    name: '番茄拌面 4 袋装', type: '速食面', tags: ['净含量 480g', '小麦粉、番茄酱', '需煮制'],
    reason: '每份 120g，适合备作快手餐。商品含小麦成分。',
    offers: [['taobao', 25.9, '800+', '4.8', '416'], ['pdd', 29.9, '600+', '4.7', '272']],
  },
  {
    id: 'apple', category: 'food', format: '水果生鲜', brand: '演示品牌', model: '红富士苹果', color: '中果 · 2.5kg', glyph: 'food',
    name: '红富士苹果 2.5kg', type: '水果生鲜', tags: ['净重 2.5kg', '红富士', '中果'],
    reason: '按 2.5kg 净重计价，演示报价已计入普通配送费用。',
    offers: [['pdd', 29.9, '2,000+', '4.7', '960'], ['taobao', 35.9, '800+', '4.8', '520']],
  },
];

const defaultQuery = '想买一副 800 元以内的通勤降噪耳机';
const exactQuery = '索尼 WH-CH720N 曜石黑';
const scenarioNames = {
  normal: '通勤降噪耳机', exact: '索尼 WH-CH720N 同款比价', partial: '通勤耳机 · 部分平台不可用',
  empty: '200 元以内的降噪耳机', failure: '通勤耳机 · 检索失败', expired: '索尼耳机 · 报价链接失效',
};
const byId = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (symbol) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[symbol]);
const getProduct = (id) => products.find((product) => product.id === id);

function readStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(`xunwu-${key}`)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(`xunwu-${key}`, JSON.stringify(value));
  } catch {
    return;
  }
}

const state = {
  drawerView: 'home',
  criteria: null,
  messages: [],
  scenario: 'normal',
  folder: 'default',
  folders: readStore('folders', [{ id: 'default', name: '默认收藏夹', products: [] }]),
  history: readStore('history', []),
};

function icon(name) {
  return `<span data-icon="${name}" aria-hidden="true">${svg(name)}</span>`;
}

function svg(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? ''}</svg>`;
}

function platform(name) {
  return `<span class="platform ${name}"><i aria-hidden="true">${platforms[name].mark}</i>${platforms[name].name}</span>`;
}

function price(amount) {
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(amount);
}

function tags(items) {
  return `<div class="product-tags">${items.map((item) => `<span>${escapeHtml(item)}</span>`).join('')}</div>`;
}

function describe(criteria) {
  if (!criteria) return [];
  return [
    categoryNames[criteria.category],
    criteria.model ? getProduct(criteria.model)?.model : criteria.format !== '不限' && criteria.format,
    criteria.usage,
    criteria.noise && '主动降噪',
    typeof criteria.budget === 'number' ? `¥${price(criteria.budget)} 以内` : criteria.budget === '不限' && '预算不限',
  ].filter(Boolean);
}

function chips(items) {
  return items.map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join('');
}

function offersFor(product, scope = state.scenario) {
  return product.offers
    .filter(([name]) => scope !== 'failure' && !(scope === 'partial' && name === 'pdd'))
    .map(([name, amount, sold, rating, count], index) => ({
      name, amount, sold, rating, count,
      expired: scope === 'expired' && index === 0,
      updated: ['10:30', '10:25', '10:12'][index],
      terms: name === 'pdd' ? '普通配送 · 部分地区不可配送' : '普通配送 · 运费已计入',
      url: `https://example.com/xunwu/${name}/${product.id}`,
    }));
}

function availableOffers(product, scope, budget) {
  return offersFor(product, scope).filter((offer) => !offer.expired && (
    typeof budget !== 'number' || offer.amount <= budget
  ));
}

function findResults(criteria, scope) {
  return products.filter((product) =>
    product.category === criteria.category
    && (!criteria.model || product.id === criteria.model)
    && (!criteria.format || criteria.format === '不限' || product.format === criteria.format)
    && (!criteria.noise || product.category === 'headphones')
    && !criteria.unsupportedSpec
    && availableOffers(product, scope, criteria.budget).length
  ).slice(0, 3);
}

function visual(product) {
  return product.image
    ? `<img class="${product.image}-image" src="assets/${product.image}.png" alt="${escapeHtml(`${product.name} ${product.color}`)}" width="540" height="540">`
    : icon(product.glyph);
}

function reasonFor(product, useFullReason = false) {
  return useFullReason ? product.reason : product.soloReason ?? product.reason;
}

function productCard(product, { scope = 'normal', budget, favorite = false, rank = '', comparePrice = false } = {}) {
  const available = availableOffers(product, scope, budget);
  const best = available[0];
  const saved = state.folders.some((folder) => folder.products.includes(product.id));
  const details = `data-action="detail" data-value="${product.id}" data-scope="${scope}" data-budget="${typeof budget === 'number' ? budget : ''}"`;
  const save = favorite
    ? `<button type="button" class="save-button" data-action="remove" data-value="${product.id}" aria-label="从当前收藏夹移除 ${escapeHtml(product.name)}" title="移除收藏">${icon('trash')}</button>`
    : `<button type="button" class="save-button ${saved ? 'saved' : ''}" data-action="save" data-value="${product.id}" aria-label="收藏 ${escapeHtml(product.name)}" title="${saved ? '已收藏，保存到其他收藏夹' : '收藏'}">${icon('bookmark')}</button>`;
  return `<article class="product-card">
    <div class="product-visual ${product.tone ?? 'neutral'}">
      ${visual(product)}
      <button type="button" class="visual-hit" ${details} aria-label="查看 ${escapeHtml(product.name)} 详情"></button>
    </div>
    <div class="card-content">
      <h3>${escapeHtml(product.name)}</h3>
      <p class="spec">${escapeHtml(product.type)} · ${escapeHtml(product.color)}</p>
      ${favorite ? '' : `<p class="reason">${rank ? `<strong>${rank}</strong><span aria-hidden="true"> · </span>` : ''}${escapeHtml(reasonFor(product, comparePrice))}</p>`}
      <div class="card-price">
        <div><strong class="price"><span>¥</span>${price(best.amount)}</strong><small> 起</small>${platform(best.name)}</div>
        <button type="button" class="text-button" ${details}>${available.length} 条报价 ${icon('chevron-right')}</button>
      </div>
    </div>${save}
  </article>`;
}

function option(label, action, value = label) {
  return `<button type="button" class="outline-button" data-action="${action}" data-value="${escapeHtml(value)}">${escapeHtml(label)}</button>`;
}

function nextQuestion(criteria) {
  if (!criteria?.category) return null;
  const profile = profiles[criteria.category];
  if (!criteria.model && !criteria.format) {
    return { key: 'format', title: profile.format, choices: profile.options.map((name) => [name, name]) };
  }
  if (!criteria.model && criteria.budget === undefined) {
    return { key: 'budget', title: '你的预算上限是多少？', choices: [
      ...profile.budgets.map((amount) => [`¥${price(amount)} 以内`, amount]), ['不限', '不限'],
    ] };
  }
  return null;
}

function assistantTurn(content, active) {
  return `<article class="assistant-turn"${active ? ' id="latest-reply"' : ''} aria-label="寻物助手">
    <img class="assistant-avatar" src="assets/logo.svg" alt="" width="30" height="30">
    <div class="assistant-content">${content}</div>
  </article>`;
}

function reply(criteria, scope, active = false) {
  if (!criteria.category) {
    return assistantTurn('<h2>暂时没有这个品类的示例商品。</h2><p>可以试试耳机、电脑或食品。</p>', active);
  }
  const question = nextQuestion(criteria);
  if (question) {
    const options = active ? `<div class="reply-actions">${question.choices.map(([label, value]) => option(label, 'answer', value)).join('')}</div>` : '';
    return assistantTurn(`<h2>${question.title}</h2>${options}`, active);
  }
  if (scope === 'failure') {
    return assistantTurn(`<h2>三个平台暂时都连接不上。</h2>${active ? `<div class="reply-actions">${option('重试', 'retry')}</div>` : ''}`, active);
  }
  const results = findResults(criteria, scope);
  if (!results.length) {
    return assistantTurn(`<h2>没有找到符合条件的商品。</h2>${active ? `<div class="reply-actions">${option('修改需求', 'edit')}</div>` : ''}`, active);
  }
  const partial = scope === 'partial';
  const sameModel = Boolean(criteria.model);
  const showRanks = results.length === 3 && criteria.category === 'headphones' && scope === 'normal';
  const ranks = ['综合优选', '预算友好', '续航更长'];
  return assistantTurn(`<h2>${sameModel ? '找到了这个型号的同规格报价。' : `帮你挑了 ${results.length} 件符合条件的商品。`}</h2>
    <div class="criteria">${chips(describe(criteria))}</div>
    ${partial ? `<p class="notice">${icon('info')} 拼多多暂不可用，已比价京东和淘宝。</p>` : ''}
    <div class="product-grid">${results.map((product, index) => productCard(product, {
      scope, budget: criteria.budget, rank: showRanks ? ranks[index] : '', comparePrice: showRanks,
    })).join('')}</div>
    <div class="results-meta">
      <div class="platforms">${platform('jd')}${platform('taobao')}${partial ? '' : platform('pdd')}</div>
      <span>演示报价</span>
      ${active ? '<button type="button" class="text-button" data-action="edit">修改需求</button>' : ''}
    </div>
  `, active);
}

function renderSearch() {
  const active = Boolean(state.criteria);
  const target = byId('search-content');
  byId('search-view').classList.toggle('started', active);
  byId('welcome').hidden = active;
  byId('suggestions').hidden = active;
  target.hidden = !active;
  target.innerHTML = active ? state.messages.map((message) => {
    if (message.criteria) return reply(message.criteria, message.scope);
    return `<div class="user-turn" aria-label="你">${escapeHtml(message.text)}</div>`;
  }).join('') + reply(state.criteria, state.scenario, true) : '';
}

function renderFavorites() {
  const current = state.folders.find((folder) => folder.id === state.folder) ?? state.folders[0];
  byId('folders').innerHTML = state.folders.map((folder) =>
    `<button type="button" data-action="folder" data-value="${folder.id}" aria-pressed="${folder === current}">${icon('folder')} ${escapeHtml(folder.name)} · ${folder.products.length}</button>`
  ).join('');
  const saved = current.products.map(getProduct).filter(Boolean);
  byId('favorite-products').innerHTML = saved.length
    ? `<div class="product-grid">${saved.map((product) => productCard(product, { favorite: true })).join('')}</div>`
    : `<p class="empty-folder">${icon('bookmark')} 还没有收藏的商品</p>`;
}

function renderDrawer() {
  const favorites = state.drawerView === 'favorites';
  byId('drawer-home').hidden = favorites;
  byId('favorites-view').hidden = !favorites;
  byId('favorites-nav').setAttribute('aria-pressed', String(favorites));
  byId('history').innerHTML = state.history.length ? state.history.map((item, index) =>
    `<button type="button" data-action="history" data-value="${index}">${icon('history')}<span>${escapeHtml(item.label)}</span></button>`
  ).join('') : '<p class="empty-history">还没有对话</p>';
  if (favorites) renderFavorites();
}

function render() {
  renderSearch();
  renderDrawer();
}

function saveHistory(entry) {
  state.history = [entry, ...state.history.filter((item) => item.label !== entry.label)].slice(0, 5);
  writeStore('history', state.history);
}

function rememberConversation() {
  saveHistory({
    label: state.messages[0].text,
    criteria: state.criteria,
    messages: state.messages,
    scenario: state.scenario,
  });
}

function parseQuery(query) {
  const normalized = query.normalize('NFKC');
  const model = products.find((product) => normalized.toLowerCase().includes(product.model.toLowerCase()));
  const category = model?.category
    ?? (/耳机|降噪|头戴式|入耳式/.test(normalized) ? 'headphones'
      : /电脑|笔记本|台式|主机/.test(normalized) ? 'computer'
        : /吃|食品|零食|坚果|速食|方便面|拌面|水果|生鲜|苹果/.test(normalized) ? 'food' : undefined);
  const amount = normalized.match(/(?:预算\s*(?:为|是|上限)?\s*|[¥￥]\s*)?(\d[\d,]*(?:\.\d+)?)\s*([万千kK])?\s*(?:元|块|以内|以下|上下|左右|预算|封顶)/)
    ?? normalized.match(/预算\s*(?:为|是|上限)?\s*(\d[\d,]*(?:\.\d+)?)\s*([万千kK])?/);
  const multipliers = { 万: 10000, 千: 1000, k: 1000 };
  const budget = amount
    ? Number(amount[1].replaceAll(',', '')) * (multipliers[amount[2]?.toLowerCase()] ?? 1)
    : /预算不限|不限制预算|不限预算|^不限$/.test(normalized) ? '不限' : undefined;
  let format;
  if (category === 'headphones') {
    if (/入耳|耳塞/.test(normalized)) format = '入耳式';
    else if (/头戴|罩耳/.test(normalized)) format = '头戴式';
  } else if (category === 'computer') {
    if (/笔记本/.test(normalized)) format = '笔记本';
    else if (/台式|主机/.test(normalized)) format = '台式机';
  } else if (category === 'food') {
    if (/零食|坚果/.test(normalized)) format = '零食';
    else if (/速食|方便面|拌面/.test(normalized)) format = '速食';
    else if (/水果|生鲜|苹果/.test(normalized)) format = '水果生鲜';
  }
  const requestedColor = normalized.match(/曜石黑|天空蓝|天际蓝|云岩白|黑色|白色|蓝色|粉色|银色/)?.[0];
  const colorCharacters = { 黑色: '黑', 白色: '白', 蓝色: '蓝', 粉色: '粉', 银色: '银', 天空蓝: '蓝' };
  const unsupportedSpec = Boolean(model && requestedColor && (
    colorCharacters[requestedColor] ? !model.color.includes(colorCharacters[requestedColor]) : !model.color.includes(requestedColor)
  ));
  return {
    query, category, model: model?.id, budget,
    format: format ?? model?.format ?? (/通勤.*降噪|降噪.*通勤/.test(normalized) && budget !== undefined ? '不限' : undefined),
    usage: /通勤|地铁/.test(normalized) ? '日常通勤' : /办公/.test(normalized) ? '日常办公' : undefined,
    noise: /降噪/.test(normalized) && !/不用降噪|不需要降噪/.test(normalized),
    unsupportedSpec,
  };
}

function runQuery(query) {
  const trimmed = query.trim();
  if (!trimmed) return;
  const parsed = parseQuery(trimmed);
  const previous = state.criteria;
  const question = nextQuestion(previous);
  const typedOption = question?.choices.find(([label, value]) => trimmed === label || trimmed === String(value));
  if (typedOption) {
    answerQuestion(question, typedOption);
    return;
  }
  const reuseCriteria = previous?.category && !parsed.category && parsed.budget !== undefined;
  const sameCategoryFollowup = previous?.category === parsed.category && question?.key === 'format' && parsed.format && !parsed.model;
  state.criteria = reuseCriteria || sameCategoryFollowup ? {
    ...previous,
    budget: parsed.budget ?? previous.budget,
    format: parsed.format ?? previous.format,
    usage: parsed.usage ?? previous.usage,
    noise: parsed.noise || previous.noise,
  } : parsed;
  addTurn(trimmed, previous);
  state.scenario = 'normal';
  finishTurn();
}

function addTurn(text, previous) {
  const snapshot = previous ? [{ criteria: previous, scope: state.scenario }] : [];
  state.messages = [...state.messages, ...snapshot, { text }];
}

function finishTurn() {
  byId('query').value = '';
  rememberConversation();
  render();
  focusResult();
}

function answerQuestion(question, [label, value]) {
  addTurn(label, state.criteria);
  state.criteria = { ...state.criteria, [question.key]: value };
  finishTurn();
}

function showScenario(scenario, record = true) {
  state.scenario = scenario;
  const query = scenario === 'exact' || scenario === 'expired'
    ? exactQuery : scenario === 'empty' ? '想买 200 元以内的头戴式降噪耳机' : defaultQuery;
  state.criteria = parseQuery(query);
  if (scenario === 'normal' || scenario === 'partial' || scenario === 'failure') state.criteria.format = '头戴式';
  state.messages = [{ text: query }];
  byId('query').value = '';
  if (record) saveHistory({ label: scenarioNames[scenario], scenario, criteria: state.criteria, messages: state.messages });
  closeDrawer();
  render();
  focusResult();
}

function focusResult() {
  const heading = byId('latest-reply')?.querySelector('h2');
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  const latestUserTurn = byId('latest-reply').previousElementSibling;
  latestUserTurn?.scrollIntoView({ block: 'start' });
}

let toastTimer;
function toast(message) {
  const target = byId('toast');
  clearTimeout(toastTimer);
  target.textContent = message;
  target.hidden = false;
  toastTimer = setTimeout(() => { target.hidden = true; }, 2800);
}

let dialogTrigger;
function showDialog(title, body, narrow = false) {
  const dialog = byId('dialog');
  if (!dialog.open) dialogTrigger = document.activeElement;
  dialog.classList.toggle('narrow', narrow);
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2>
    <button type="button" class="close-button" data-action="close" aria-label="关闭">${icon('close')}</button></div>
    <div class="dialog-body">${body}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('.close-button').focus();
}

function details(product, scope, budget) {
  const offers = offersFor(product, scope);
  showDialog('平台报价', `<div class="detail-intro">
    <div class="product-visual ${product.tone ?? 'neutral'}">${visual(product)}</div>
    <div><h3>${escapeHtml(product.name)}</h3><p class="spec">${escapeHtml(product.brand)} · ${escapeHtml(product.model)} · ${escapeHtml(product.color)}</p>
      ${tags(product.tags)}<p class="reason">${icon('sparkles')}<span>${escapeHtml(reasonFor(product))}</span></p></div>
    </div><div class="quote-heading"><h3>同规格报价</h3><small>演示数据 · 11 月 18 日</small></div>
    <div class="quotes">${offers.map((offer) => {
      const overBudget = typeof budget === 'number' && offer.amount > budget;
      if (overBudget && !offer.expired) return '';
      return `<div class="quote-row">
        <div><div>${platform(offer.name)} <strong>¥${price(offer.amount)}</strong></div>
          <p class="quote-spec">${escapeHtml(product.color)} · ${offer.terms}</p>
          <p class="quote-meta">累计销量 ${offer.sold} · 星级 ${offer.rating ? `${offer.rating} / 5` : '暂无数据'} · ${offer.count ? `${offer.count} 人评分` : '评分人数暂无数据'}</p>
          <p class="quote-meta">报价更新 ${offer.updated}${offer.expired ? ' · 链接已失效' : ''}</p>
        </div>
        <button type="button" class="outline-button" data-action="copy" data-value="${product.id}" data-platform="${offer.name}" data-scope="${scope}" ${offer.expired ? 'disabled' : ''}>${icon('link')} ${offer.expired ? '链接失效' : '复制链接'}</button>
      </div>`;
    }).join('')}</div>
    <p class="dialog-note" id="copy-feedback" aria-live="polite">含必付费用 · 示例链接</p>
    <div class="dialog-actions"><button type="button" class="primary-button" data-action="save" data-value="${product.id}">${icon('bookmark')} 收藏商品</button></div>`);
}

function folderForm(productId) {
  return `<form class="folder-form" data-product="${productId ?? ''}">
    <label for="folder-name">新收藏夹名称</label><input id="folder-name" maxlength="24" placeholder="例如：通勤装备" required>
    <p class="folder-error" role="alert" hidden></p>
    <button type="submit" class="primary-button">${icon('plus')} ${productId ? '创建并收藏' : '创建收藏夹'}</button>
  </form>`;
}

function saveDialog(product) {
  showDialog('收藏到', `<div class="save-options">${state.folders.map((folder) =>
    `<button type="button" data-action="save-to" data-value="${folder.id}" data-product="${product.id}">${icon('folder')}
      ${escapeHtml(folder.name)}${folder.products.includes(product.id) ? '<small>已收藏</small>' : ''}</button>`).join('')}
    </div>${folderForm(product.id)}`, true);
}

function saveProduct(folder, productId) {
  const exists = folder.products.includes(productId);
  if (!exists) folder.products.push(productId);
  writeStore('folders', state.folders);
  byId('dialog').close();
  render();
  toast(exists ? `「${folder.name}」中已有此商品` : `已保存到「${folder.name}」`);
}

async function copyOffer(productId, name, scope) {
  const product = getProduct(productId);
  const offer = offersFor(product, scope).find((entry) => entry.name === name && !entry.expired);
  if (!offer) return;
  const target = byId('copy-feedback');
  try {
    await navigator.clipboard.writeText(offer.url);
    if (target) target.textContent = `已复制 ${platforms[name].name} 的示例链接。`;
  } catch {
    if (!target) return;
    target.innerHTML = `请手动复制 ${platforms[name].name} 的示例链接。<input class="copy-field" value="${escapeHtml(offer.url)}" aria-label="示例链接" readonly>`;
    const field = target.querySelector('input');
    field.focus();
    field.select();
  }
}

function openDrawer() {
  byId('sidebar').showModal();
  document.querySelector('.menu-button').setAttribute('aria-expanded', 'true');
  document.querySelector('[data-action="close-drawer"]').focus();
}

function closeDrawer() {
  if (byId('sidebar').open) byId('sidebar').close();
  document.querySelector('.menu-button').setAttribute('aria-expanded', 'false');
}

document.querySelectorAll('[data-icon]').forEach((item) => {
  item.setAttribute('aria-hidden', 'true');
  item.innerHTML = svg(item.dataset.icon);
});

byId('search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  runQuery(byId('query').value);
});

byId('dialog').addEventListener('submit', (event) => {
  const form = event.target.closest('.folder-form');
  if (!form) return;
  event.preventDefault();
  const name = byId('folder-name').value.trim();
  if (!name || state.folders.some((folder) => folder.name === name)) {
    const error = form.querySelector('.folder-error');
    error.textContent = name ? '已有同名收藏夹，请换一个名称。' : '请输入收藏夹名称。';
    error.hidden = false;
    byId('folder-name').focus();
    return;
  }
  const folder = { id: `folder-${Date.now()}`, name, products: [] };
  state.folders.push(folder);
  if (form.dataset.product) saveProduct(folder, form.dataset.product);
  else {
    writeStore('folders', state.folders);
    state.folder = folder.id;
    byId('dialog').close();
    render();
    toast(`已创建「${name}」`);
  }
});

byId('dialog').addEventListener('close', () => {
  if (dialogTrigger?.isConnected) dialogTrigger.focus();
});

byId('sidebar').addEventListener('cancel', (event) => {
  event.preventDefault();
  closeDrawer();
});

document.addEventListener('click', (event) => {
  if (event.target === byId('sidebar')) closeDrawer();
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action, value, scope, budget, product, platform: name } = button.dataset;
  switch (action) {
    case 'search':
    case 'close-drawer':
      closeDrawer();
      break;
    case 'open-drawer':
      openDrawer();
      break;
    case 'drawer-home':
    case 'favorites':
      state.drawerView = action === 'favorites' ? 'favorites' : 'home';
      renderDrawer();
      byId('favorites-nav').focus();
      break;
    case 'new':
      state.criteria = null;
      state.messages = [];
      state.scenario = 'normal';
      byId('query').value = '';
      state.drawerView = 'home';
      closeDrawer();
      render();
      window.scrollTo({ top: 0 });
      byId('query').focus();
      break;
    case 'scenario':
      showScenario(value);
      break;
    case 'retry':
      state.messages = [...state.messages, { criteria: state.criteria, scope: state.scenario }, { text: '重试' }];
      state.scenario = 'normal';
      finishTurn();
      break;
    case 'prompt':
      runQuery(value);
      break;
    case 'history': {
      const entry = state.history[Number(value)];
      if (!entry.criteria) showScenario(entry.scenario, false);
      else {
        state.criteria = { ...entry.criteria };
        state.scenario = entry.scenario;
        state.messages = entry.messages ?? [{ text: entry.criteria.query }];
        byId('query').value = '';
        closeDrawer();
        render();
        focusResult();
      }
      break;
    }
    case 'edit':
      byId('query').value = state.criteria?.query ?? '';
      byId('query').focus();
      byId('query').select();
      break;
    case 'answer': {
      const question = nextQuestion(state.criteria);
      const choice = question?.choices.find(([, choiceValue]) => String(choiceValue) === value);
      if (choice) answerQuestion(question, choice);
      break;
    }
    case 'detail':
      details(getProduct(value), scope, budget ? Number(budget) : undefined);
      break;
    case 'save':
      saveDialog(getProduct(value));
      break;
    case 'save-to':
      saveProduct(state.folders.find((folder) => folder.id === value), product);
      break;
    case 'new-folder':
      showDialog('新建收藏夹', folderForm(), true);
      byId('folder-name').focus();
      break;
    case 'folder':
      state.folder = value;
      renderFavorites();
      byId('folders').querySelector('[aria-pressed="true"]').focus();
      break;
    case 'remove': {
      const folder = state.folders.find((entry) => entry.id === state.folder);
      folder.products = folder.products.filter((id) => id !== value);
      writeStore('folders', state.folders);
      renderFavorites();
      toast(`已从「${folder.name}」移除`);
      break;
    }
    case 'copy':
      copyOffer(value, name, scope);
      break;
    case 'close':
      byId('dialog').close();
      break;
  }
});

render();
