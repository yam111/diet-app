// 搜尋＋「聽懂一句話」解析器（純本機，不連網）
(function () {
  let foods = [];
  let nameMap = new Map();   // 多字名稱 → 食物
  let singleMap = new Map(); // 單字別名 → 食物
  let maxLen = 2;
  let brands = []; // [講法, 品牌名]，長的先對
  let mine = [];
  let bfoods = [];  // 超商・連鎖店品項（brands.json）：講了店名才用   // 自己掃過／填過的品項、我的食譜：只講名字的一部分也認得
  const BRAND_SYN = { '7-11': ['7-11', '711', '小七', '統一超商', 'seven', '7eleven', '七十一', '七一一', '7 11'], 全家: ['全家', 'familymart'], 萊爾富: ['萊爾富', 'hilife'], OK: ['ok超商', 'okmart', 'ok便利商店', 'ok'], 全聯: ['全聯福利中心', '大全聯', '全聯'], 西雅圖咖啡: ['西雅圖極品咖啡', '西雅圖咖啡', '西雅圖'], 'Krispy Kreme': ['krispykreme', 'kk甜甜圈'], 丹堤咖啡: ['丹堤咖啡', '丹堤'], 客美多: ['客美多咖啡', '客美多', 'komeda'], 怡客咖啡: ['怡客咖啡', '怡客', 'ikari'], 清原芋圓: ['清原芋圓', '清原'], 黃巾珍珠奶茶: ['黃巾珍珠奶茶', '黃巾'], 台茶1号: ['台茶1号', '台茶1號', '台茶一號'], 'TEA TOP': ['teatop', '第一味'], 台酒: ['台酒', '臺灣菸酒', '台灣菸酒', '菸酒公司'], 台糖: ['台糖', '台灣糖業'], 瑞春醬油: ['瑞春醬油', '瑞春'], 功夫茶: ['功夫茶', 'kungfutea'], 茶聚: ['茶聚', "cha'ge"], 'Mister Donut': ['misterdonut', 'mrdonut', 'mr.donut', '米斯特', '多拿滋'],
    麥當勞: ['麥當勞', '麥當當', 'mcdonald'], 肯德基: ['肯德基', 'kfc'], 好事多: ['好事多', 'costco', '科斯特可'], 星巴克: ['星巴克', 'starbucks', '星爸爸'],
    '50嵐': ['50嵐', '五十嵐'], '85度C': ['85度c', '85度', '八五度'], 摩斯: ['摩斯', 'mos'], 清心福全: ['清心福全', '清心'], 'CoCo': ['coco', '都可'],
    再睡5分鐘: ['再睡5分鐘', '再睡五分鐘'], 日出茶太: ['日出茶太', '茶太', 'chatime'], 天仁茗茶: ['天仁茗茶', '天仁'], 喫茶趣: ['喫茶趣togo', '喫茶趣'], 天仁釀茶所: ['天仁釀茶所', '釀茶所'], 八曜和茶: ['八曜和茶', '八曜'], 麻古: ['麻古茶坊', '麻古'],
    路易莎: ['路易莎', 'louisa'], 伯朗咖啡: ['伯朗咖啡', '伯朗'], 早安美芝城: ['早安美芝城', '美芝城'], 三商巧福: ['三商巧福', '巧福'], 繼光香香雞: ['繼光香香雞', '繼光'],
    '21世紀': ['21世紀風味館', '21世紀'], 必勝客: ['必勝客', 'pizzahut'], 達美樂: ['達美樂', 'dominos'], 漢堡王: ['漢堡王', 'burgerking'],
    可不可: ['可不可熟成紅茶', '可不可'], 'Q Burger': ['qburger', 'q burger', '吃早餐q'], 拉亞: ['拉亞漢堡', '拉亞'], 弘爺: ['弘爺漢堡', '弘爺'], 丹丹: ['丹丹漢堡', '丹丹'], 丸亀製麵: ['丸亀製麵', '丸龜製麵', '丸亀', '丸龜'],
    梁社漢排骨: ['梁社漢排骨', '梁社漢'], 悟饕池上飯包: ['悟饕池上飯包', '悟饕'], 師園鹽酥雞: ['師園鹽酥雞', '師園'], 銀座杏子豬排: ['銀座杏子豬排', '杏子豬排'], 黑沃咖啡: ['黑沃咖啡', '黑沃'],
    'Mr.Wish': ['mr.wish', 'mrwish', 'mr wish'], COMEBUY: ['comebuy'], 定食8: ['定食8', '定食八'], 壽司郎: ['壽司郎', 'sushiro'], 藏壽司: ['藏壽司', 'kura'], Subway: ['subway', '賽百味'], cama: ['cama咖啡', 'cama'] };

  function setFoods(list) {
    foods = list; pyIdx = null;
    nameMap = new Map(); singleMap = new Map(); maxLen = 2;
    rebuildBrands();
    const put = (k, f, primary) => {
      k = k.toLowerCase();
      const m = k.length === 1 ? singleMap : nameMap;
      if (primary || !m.has(k)) m.set(k, f);
      if (k.length > maxLen) maxLen = k.length;
    };
    for (const f of list) for (const a of f.alias) put(a, f, false);
    // 名稱一樣時清單前面的優先（我的食譜 > 自訂食物 > 內建資料庫）
    for (const f of [...list].reverse()) put(f.name, f, true);
    mine = list.filter(f => f.recipe || /^c_/.test(f.id || '')).map(f => ({ f, n: f.name.toLowerCase().replace(/\s+/g, '') }));
  }

  // ---------- 同音字校正：語音聽成「半斤半肉牛肉麵」→ 資料庫裡讀音一樣的「半筋半肉牛肉麵」 ----------
  let PY = null, pyIdx = null;
  const pyNorm = p => p.replace(/^zh/, 'z').replace(/^ch/, 'c').replace(/^sh/, 's').replace(/ing$/, 'in').replace(/eng$/, 'en'); // 台灣口音捲舌、前後鼻音不分
  function pyOf(ch) {
    if (!PY) { PY = new Map(); for (const g of String(globalThis.PY_TABLE || '').split('|')) { const [k, v] = g.split(':'); if (v) for (const c of v) if (!PY.has(c)) PY.set(c, pyNorm(k)); } }
    return PY.get(ch);
  }
  let known = null, knownMax = 2;
  function buildPyIdx() {
    pyIdx = new Map(); known = new Set(); knownMax = 2;
    for (const [w] of brands) known.add(w);
    for (const f of foods.concat(bfoods)) for (const n of namesOf(f)) {
      if (n.length >= 2) { known.add(n); if (n.length > knownMax) knownMax = n.length; }
      if (n.length < 3 || n.length > 14) continue;
      const k = [...n].map(pyOf); if (k.includes(undefined)) continue;
      const key = k.join(' '); if (!pyIdx.has(key)) pyIdx.set(key, n);
    }
  }
  function fixSound(s) {
    if (!globalThis.PY_TABLE || !s) return s;
    if (!pyIdx) buildPyIdx();
    const t = [...s], sy = t.map(pyOf), used = t.map(() => false);
    // 本來就對到資料庫名稱的字不動（「鮪魚飯糰」裡的「魚飯糰」不能改成「御飯糰」）
    for (let L = Math.min(knownMax, t.length); L >= 2; L--) for (let i = 0; i + L <= t.length; i++) {
      if (used[i] || used[i + L - 1]) continue;
      if (known.has(t.slice(i, i + L).join(''))) for (let j = i; j < i + L; j++) used[j] = true;
    }
    for (let L = Math.min(14, t.length); L >= 3; L--) for (let i = 0; i + L <= t.length; i++) {
      if (used.slice(i, i + L).includes(true) || sy.slice(i, i + L).includes(undefined)) continue;
      const sub = t.slice(i, i + L).join(''), hit = pyIdx.get(sy.slice(i, i + L).join(' '));
      if (!hit || hit === sub) continue;
      const same = [...hit].filter((c, j) => c === t[i + j]).length;
      if (L === 3 && !same) continue; // 三個字全不一樣太冒險
      for (let j = 0; j < L; j++) { t[i + j] = hit[j]; used[i + j] = true; }
    }
    return t.join('');
  }
  function rebuildBrands() {
    const bs = new Map();
    for (const f of foods.concat(bfoods)) for (const b of f.brand || []) for (const w of BRAND_SYN[b] || [b]) bs.set(w.toLowerCase(), b);
    brands = [...bs].sort((a, b) => b[0].length - a[0].length);
  }
  function setBrandFoods(list) { bfoods = list || []; pyIdx = null; xIdx = null; rebuildBrands(); }
  // 衛福部食品營養成分資料庫（tfda.json）：語音要講完整名稱才用
  let efoods = [];
  function setExtFoods(list) { efoods = list || []; xIdx = null; }
  // 店家品項：講到名字的一段（4 字以上）也認得；衛福部：名字／別名講完整（3 字以上）才認
  // 完整名稱用對照表；名字的一段用「兩個字」的索引找候選再比對（不把每一段都存起來，手機記憶體才不會爆）
  let xIdx = null, xMax = 0, xNames = [], xBi = null;
  function buildXIdx() {
    xIdx = new Map(); xMax = 0; xNames = []; xBi = new Map();
    const add = (k, f) => { if (!xIdx.has(k)) xIdx.set(k, f); if (k.length > xMax) xMax = k.length; };
    for (const f of bfoods) for (const n of namesOf(f)) {
      if (n.length < 3) continue;
      add(n, f);
      if (n.length > 4) { const id = xNames.push({ n, f }) - 1, seen = new Set(); for (let a = 0; a + 2 <= n.length; a++) { const bg = n.substr(a, 2); if (seen.has(bg)) continue; seen.add(bg); let l = xBi.get(bg); if (!l) xBi.set(bg, l = []); l.push(id); } }
    }
    for (const f of efoods) for (const n of namesOf(f)) if (n.length >= 3) add(n, f);
  }
  // 回傳 { f, rank }：0＝完整名稱、1＝名字的後半段（「滷蛋白丁」）、2＝中間一段
  function xLookup(w) {
    const f0 = xIdx.get(w); if (f0) return { f: f0, rank: 0 };
    if (w.length < 4) return null;
    let best = null;
    for (let a = 0; a + 2 <= w.length; a++) { const l = xBi.get(w.substr(a, 2)); if (!l) return null; if (!best || l.length < best.length) best = l; }
    let hit = null;
    for (const id of best) {
      const { n, f } = xNames[id], p = n.indexOf(w); if (p < 0) continue;
      const rank = p + w.length === n.length ? 1 : 2;
      if (!hit || rank < hit.rank || (rank === hit.rank && n.length < hit.len)) hit = { f, rank, len: n.length };
    }
    return hit;
  }
  const XEND = /^($|[█，,、。．.；;和跟與加及還然再又大約\d零一二兩三四五六七八九十半])/;
  function extAt(s, i, t, minL) {
    if (!bfoods.length && !efoods.length) return null;
    if (!xIdx) buildXIdx();
    for (let L = Math.min(xMax, s.length - i); L > minL && L >= 3; L--) {
      if (t.slice(i, i + L).includes(M)) continue;
      const w = s.substr(i, L), x = xLookup(w); if (!x) continue;
      if (x.rank === 2 && !XEND.test(t.slice(i + L).join(''))) continue; // 只對到名字中間一段：後面要是結尾、數量或連接詞才算（「雞胸肉和風沙拉」不能吃掉「雞胸肉和白飯」）
      if (x.rank > 0 && /[和跟與加及還再又的]$/.test(w)) continue;
      // 名字的一段不能從數字開始、也不能收在甜度冰塊（「地瓜大概150克」的 150克、「珍珠奶茶半糖」的半糖是份量／甜度，不是品名）
      if (x.rank > 0 && (/^[\d零〇一二兩三四五六七八九十百半]/.test(w) || /\d+(克|g|ml|毫升|公克|cc)/.test(w) || [...SUGAR.map(z => z[0]), ...ICE].some(z => w.endsWith(z)))) continue;
      return { L, f: x.f };
    }
    return null;
  }
  // 品名裡的空白、連字號、括號念的時候不會講，比對前拿掉（「極饗-蒜蓉蝦拌麵」）
  const NC = new Map(); const namesOf = f => { let v = NC.get(f); if (!v) { v = [f.name, ...(f.alias || [])].map(x => x.toLowerCase().replace(/[\s\-‧・·_/()（）「」+＋]+/g, '')); NC.set(f, v); } return v; };

  // 句子第 i 個字開始，能不能一段一段對到同一個自己存的品項（「巧克力小泡芙」→ 義美小泡芙巧克力口味）
  // 每段至少兩個字、是品名裡的一段；回傳 { f, end, pieces }，挑蓋最長的（一樣長取清單前面＝最近存的）
  const NUMCH = /[\d零〇一二兩三四五六七八九十百千半.]/;
  function mineAt(s, i) {
    let best = null;
    for (const { f, n } of mine) {
      let j = i, pieces = 0;
      while (j < s.length) {
        let L = 0;
        for (let k = Math.min(n.length, s.length - j); k >= 2; k--) {
          const w = s.substr(j, k);
          if (NUMCH.test(w[0]) || STOP.includes(w)) continue;
          if (n.includes(w)) { L = k; break; }
        }
        if (!L) break;
        j += L; pieces++;
      }
      if (pieces && (!best || j > best.end)) best = { f, end: j, pieces };
    }
    return best;
  }

  // ---------- 搜尋：打「蝦」就找得到「蝦仁蛋炒飯」 ----------
  function search(q, limit = 40) {
    q = (q || '').trim().toLowerCase().replace(/\s+/g, '');
    if (!q) return [];
    const q2 = fixSound(q);
    if (q2 !== q) { const a = search0(q2, limit), b = search0(q, limit); return [...a, ...b.filter(f => !a.includes(f))].slice(0, limit); }
    return search0(q, limit);
  }
  function search0(q, limit) {
    // 「麥當勞」→ 那家的全部；「麥當勞薯條」→ 先找那家的薯條
    for (const [w, b] of brands) {
      if (!q.startsWith(w)) continue;
      const rest = q.slice(w.length).replace(/^的/, '');
      const mine = foods.filter(f => (f.brand || []).includes(b)).sort((x, y) => x.brand.length - y.brand.length);
      if (!rest) return mine.slice(0, limit);
      const hit = searchIn(rest, foods, 200);
      return [...hit.filter(f => mine.includes(f)), ...hit.filter(f => !mine.includes(f))].slice(0, limit);
    }
    return searchIn(q, foods, limit);
  }
  // 料理方式（水煮、蒸、烤…）幾乎不加油，熱量跟原本差不多：「水煮花椰菜」「烤地瓜」「蒸餃」拿掉做法也去找
  const COOK = /汆燙|川燙|清燙|水煮|白煮|清蒸|電鍋|氣炸|碳烤|炭烤|燒烤|火烤|烘烤|蒸|烤|燙|煮/g;
  // 搜的字只出現在店名裡（搜「漢堡」對到「漢堡王薯條」）不算對到品名，當成品牌對到排後面
  let bwQ = null, bwList = [];
  const inBrandOnly = (n, q) => { if (bwQ !== q) { bwQ = q; bwList = brands.map(x => x[0]).filter(w => w !== q && w.includes(q)); } for (const w of bwList) if (n.includes(w) && !n.split(w).join('').includes(q)) return true; return false; };
  // 嚴格模式（打字搜尋用）：打的字要整個對到才列（「鮪魚罐頭」不列鮪魚飯糰、「滷蛋」不列滷肉飯），全部都沒有才退回只對到一部分的
  let STRICT = false;
  const CAN = /(罐頭|罐裝|罐)$/;
  const isCan = f => /罐/.test(f.name) || (f.units || []).some(u => /罐/.test(u.n));
  function scoreOne(q, qs, f) {
    if (STRICT && q.length > 2 && CAN.test(q)) { // 「鮪魚罐頭」＝名稱有「鮪魚」而且是罐裝的（同榮水煮鮪魚也算）
      const stem = q.replace(CAN, ''), n = f.name.toLowerCase();
      if (n.includes(q)) return n === q ? 120 : n.indexOf(q) === 0 ? 100 : 85;
      if (stem.length >= 1 && isCan(f) && [f.name, ...f.alias].some(x => x.toLowerCase().includes(stem))) return 80;
      if ([f.name, ...f.alias].some(x => x.toLowerCase().includes(q))) return 75;
      return 0;
    }
    let best = 0;
    const names = [f.name, ...f.alias];
    for (let i = 0; i < names.length; i++) {
      const n = names[i].toLowerCase();
      if (inBrandOnly(n, q)) { if (!STRICT && 30 > best) best = 30; continue; }
      const base = i === 0 ? 0 : -8; // 別名稍微排後面
      let s = 0;
      const idx = n.indexOf(q);
      if (n === q) s = 120;
      else if (idx === 0) s = 100;
      else if (idx > 0 && q.length === 1 && idx === n.length - 1) s = 100; // 只打一個字：結尾是那個字（紅茶、滷蛋）跟開頭一樣前面，中文最後一個字才是「這是什麼」
      else if (idx > 0) s = 85 - Math.min(idx, 10);
      else {
        // 每個字照順序都出現（蝦炒飯 → 蝦仁蛋炒飯）
        let pos = 0, ok = true, gap = 0;
        for (const ch of qs) { const j = n.indexOf(ch, pos); if (j < 0) { ok = false; break; } if (pos) gap += j - pos; pos = j + 1; }
        if (ok && (!STRICT || gap <= (qs.length <= 2 ? 1 : 2))) s = 55; // 嚴格：中間只能夾一兩個字（蝦炒飯→蝦仁蛋炒飯可以，滷蛋→滷肉飯加蛋不行）
        else if (!STRICT && qs.length > 1 && qs.every(ch => n.includes(ch))) s = 35; // 字都有但順序不同
      }
      if (s && s + base > best) best = s + base;
    }
    if (STRICT) return best;
    if (!best && f.cat && f.cat.includes(q)) best = 20;
    if (!best && f.brand && f.brand.some(b => b.toLowerCase().includes(q))) best = 30;
    return best;
  }
  // 只對到一部分也列出來（排在後面）：「美朝健康」→ 健康餐盒；連著對到越多字越前面
  function partial(q, qs, f) {
    if (qs.length < 3) return 0;
    const names = namesOf(f).join('|');
    for (let L = qs.length - 1; L >= 2; L--) for (let i = 0; i + L <= qs.length; i++) {
      const w = qs.slice(i, i + L).join(''); if (NUMCH.test(w[0]) && /^\d+$/.test(w)) continue;
      if (names.includes(w)) return Math.min(30, 10 + L * 4) + (i + L === qs.length ? 5 : 0); // 對到的是後半段（綠茶）比前面的形容詞（無糖）重要：中文最後面才是「這是什麼」
    }
    return 0;
  }
  function searchIn(q, foods, limit, min = 0) {
    const qs = [...q];
    const rest = q.replace(COOK, '').replace(/^的|的$/g, ''), rs = [...rest], useRest = rest && rest !== q;
    const out = [];
    for (const f of foods) {
      let best = scoreOne(q, qs, f);
      if (!best && useRest) { const r = scoreOne(rest, rs, f); if (r) best = Math.max(31, Math.min(70, r - 25)); } // 拿掉做法才對到的，排在完整對到的後面
      if (!best && !STRICT) best = partial(q, qs, f);
      if (best && best >= min) out.push({ f, s: best });
    }
    out.sort((a, b) => b.s - a.s || a.f.name.length - b.f.name.length);
    return out.slice(0, limit).map(o => o.f);
  }

  // ---------- 中文數字 ----------
  const CN = { 零: 0, 〇: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  function cnNum(str) {
    if (/^\d+(\.\d+)?$/.test(str)) return parseFloat(str);
    if (str === '半') return 0.5;
    let total = 0, cur = 0, lastUnit = 1, half = 0;
    for (const ch of str) {
      if (ch in CN) cur = CN[ch];
      else if (ch === '十') { total += (cur || 1) * 10; cur = 0; lastUnit = 10; }
      else if (ch === '百') { total += (cur || 1) * 100; cur = 0; lastUnit = 100; }
      else if (ch === '千') { total += (cur || 1) * 1000; cur = 0; lastUnit = 1000; }
      else if (ch === '半') half = 0.5;
    }
    // 「三百五」＝350、「一千二」＝1200
    if (cur && lastUnit >= 100 && !/[零〇]/.test(str)) total += cur * lastUnit / 10;
    else total += cur;
    return total + half;
  }

  const UNITS = ['大碗', '小碗', '大杯', '中杯', '小杯', '大份', '小份', '大盤', '小盤', '公克', '公斤', '毫升', '湯匙', '茶匙', '大匙', '小匙', 'c\\.c\\.', 'kg', 'ml', 'cc', 'g', '克',
    '碗', '杯', '顆', '個', '粒', '片', '塊', '條', '根', '隻', '支', '份', '盤', '匙', '瓶', '罐', '盒', '包', '把', '球', '貫', '捲', '串', '朵', '尾', '口', '客', '碟', '套', '鍋', '瓣', '節'];
  const QTY_RE = new RegExp('(\\d+(?:\\.\\d+)?|[零〇一二兩三四五六七八九十百千半]+)(' + UNITS.join('|') + ')?(半)?', 'g');
  const GRAM_UNITS = { 公克: 1, 克: 1, g: 1, 公斤: 1000, kg: 1000, 毫升: 1, ml: 1, cc: 1, 'c.c.': 1 };
  const SYN = [['個', '顆', '粒'], ['條', '根', '支', '隻', '尾'], ['片', '塊'], ['份', '盤', '客', '套'], ['瓶', '罐'], ['盒', '包'], ['匙', '湯匙', '大匙'], ['小匙', '茶匙']];
  const GENERIC = { 匙: 15, 湯匙: 15, 大匙: 15, 茶匙: 5, 小匙: 5, 碗: 200, 杯: 300, 盤: 300, 口: 15, 把: 20 };

  // 液體（飲料、湯、鮮奶…）份量用「毫升」顯示；計算一樣用克（1 毫升當 1 克）
  const LIQ_CAT = /^(手搖飲|咖啡|飲料|湯)$/;
  const EATS = /泡芙|巧克力-|三明治|帕[尼里]尼|可頌|麵包|蛋糕|吐司|土司|司康|貝果|堡|鬆餅|甜甜圈|飯糰|飯|麵|粥|餃|包子|湯圓|茶葉蛋|茶碗蒸|奶油|奶酥|乳酪|起司|乾酪|腐乳|沙茶|酥|餅|派|捲|糖果|軟糖|巧克力$|冰淇淋$|霜淇淋|雪糕|冰棒|凝態/;
  const POWDER = /粉$|奶粉|沖泡|即溶|三合一|二合一|茶包|膠囊|咖啡豆|錠|優格(?!飲)|乳清|蛋白粉|麥片|燕麥片|\d+\s*g\s*[xX×]/;
  const TOPPING = /^(椰果|珍珠|波霸|粉圓|奶蓋|仙草|仙草凍|布丁|愛玉|芋圓|粉粿|茶凍|寒天)$/;
  const LIQ_NAME = /(茶|咖啡|拿鐵|美式|豆漿|鮮奶|牛奶|鮮乳|牛乳|調味乳|保久乳|乳飲品|優酪乳|優酪|發酵乳|養樂多|多多|汁|可樂|汽水|沙士|飲料|飲|酒|湯|水|米漿|奶昔|冰沙|可可|歐蕾|奶|乳|蘇打|豆奶|豆乳|卡布奇諾|摩卡|瑪奇朵|星冰樂)$/;
  const VOL = /\d\s*(ml|毫升|cc|c\.c\.|l|公升)(?![a-z])/i;
  function isLiquid(f) {
    if (!f) return false;
    if (f.liq != null) return !!f.liq;
    if (f.recipe) return false;
    const full = String(f.name || '');
    let n = full.replace(/[（(].*?[)）]/g, '').replace(/\s*\d+(\.\d+)?\s*(ml|毫升|cc|c\.c\.|l|公升|入)\s*$/i, '').trim();
    for (let i = 0; i < 3; i++) n = n.replace(/(原味|無加糖|無糖|低糖|微糖|半糖|全糖|低卡|.{0,4}(風味|口味))$/, '') || n;
    if (EATS.test(n) || POWDER.test(full) || TOPPING.test(n)) return false;
    if (VOL.test(full)) return true;
    if (LIQ_CAT.test(f.cat || '')) return true;
    return (f.cat !== '水果' || /汁$/.test(n)) && LIQ_NAME.test(n);
  }
  const gu = f => isLiquid(f) ? '毫升' : '克';

  // 數量＋單位 → 克數
  const SIZE = { 大: 1.3, 中: 1, 小: 0.7 };
  function toGrams(food, n, unit) {
    // 「小碗」「大杯」：資料庫有這個單位就照用，沒有就用碗／杯再乘大小
    if (unit && unit.length === 2 && unit[0] in SIZE && unit[1] !== '匙' && !food.units.some(x => x.n === unit)) {
      const r = toGrams(food, n, unit[1]); return { g: r.g * SIZE[unit[0]], est: r.est };
    }
    if (unit && unit in GRAM_UNITS) return { g: n * GRAM_UNITS[unit], est: false };
    if (food.anyUnit) return { g: n * food.units[0].g, est: false, unit: food.units[0].n }; // 我的食譜：一碗／一盤／一份都算一份
    const def = food.units[0];
    if (!unit) return { g: n * def.g, est: false, unit: def.n };
    let u = food.units.find(x => x.n === unit);
    if (u) return { g: n * u.g, est: false };
    const grp = SYN.find(g => g.includes(unit));
    if (grp) { u = food.units.find(x => grp.includes(x.n)); if (u) return { g: n * u.g, est: false }; }
    if (unit in GENERIC) return { g: n * GENERIC[unit], est: true };
    return { g: n * def.g, est: true };
  }

  const MEALS = [
    [/下午茶|點心|宵夜|消夜|零食|小食|下午/g, 'snack'],
    [/早餐|早上|早飯|早點|今早|今天早上/g, 'breakfast'],
    [/午餐|中餐|中午|午飯/g, 'lunch'],
    [/晚餐|晚上|晚飯|昨晚|今晚/g, 'dinner'],
  ];
  function mealByHour(h) {
    if (h >= 4 && h < 10.5) return 'breakfast';
    if (h >= 10.5 && h < 14.5) return 'lunch';
    if (h >= 17 && h < 21) return 'dinner';
    return 'snack';
  }

  // 甜度：手搖飲的糖大約佔碳水的 85%，照甜度扣
  const SUGAR = [['一分糖', 0.1], ['二分糖', 0.2], ['三分糖', 0.3], ['全糖', 1], ['正常糖', 1], ['少糖', 0.7], ['半糖', 0.5], ['微糖', 0.3], ['無糖', 0], ['不加糖', 0]];
  const ICE = ['正常冰', '少冰', '微冰', '去冰', '常溫', '溫的', '熱的', '冰的'];
  const STOP = [...SUGAR.map(x => x[0]), ...ICE, '光泉', '味全', '義美', '統一', '我今天', '今天', '今日', '今早', '今晚', '剛剛', '剛才', '昨天', '昨日', '前天', '吃了', '喝了', '吃掉', '還有', '然後', '以及', '加上', '另外', '大概', '大約', '左右', '差不多', '一些', '一點', '搭配', '外加', '幫我', '記錄', '紀錄', '總共', '這樣', '而已', '時候', '那個', '這個', '再來', '接著', '之後', '份量', '重量',
    '我', '吃', '喝', '了', '和', '跟', '與', '加', '再', '又', '約', '的', '是', '有', '配', '記', '共', '就', '也', '都', '在', '嗯', '啊', '喔', '呃', '當', '作', '為', '用', '各', '點', '個'];
  const M = '█'; // 已辨識的位置用這個字遮起來

  function parse(text, hour) {
    const s = fixSound((text || '').toLowerCase().replace(/\s+/g, '').replace(/颗/g, '顆').replace(/个/g, '個')
      .replace(/(^|[^\d零〇一二兩三四五六七八九十百千半.])([大中小](?:碗|杯|份|盤))/g, '$1一$2')); // 「滷肉飯小碗」＝一小碗；fixSound：聽錯同音字先校正
    const n = s.length;
    const t = [...s]; // 遮罩用（這裡的食物名不含補充字元，直接用索引）
    const tokens = [];
    const mask = (a, b) => { for (let i = a; i < b; i++) t[i] = M; };

    // 0. 講了店名，緊接著的品名先在那家的品項裡找（「全家麻油雞飯糰」不拆成麻油雞＋飯糰）
    if (bfoods.length) for (const [w, b] of brands) {
      let j0 = s.indexOf(w);
      for (; j0 >= 0; j0 = s.indexOf(w, j0 + w.length)) {
        let j = j0 + w.length; if (s[j] === '的') j++;
        if (t[j0] === M || t[j] === M || j >= n) continue;
        const cands = bfoods.filter(f => f.brand.includes(b)); if (!cands.length) continue;
        let hit = null;
        for (let L = Math.min(40, n - j); L >= 2 && !hit; L--) {
          const w2 = s.substr(j, L); if (t.slice(j, j + L).includes(M)) continue;
          const ex = cands.find(f => namesOf(f).includes(w2));
          const part = ex || cands.filter(f => namesOf(f).some(x => x.includes(w2))).sort((a, c) => a.name.length - c.name.length)[0];
          if (part) hit = { L, f: part, ex: !!ex };
        }
        if (!hit) continue;
        // 內建資料庫有那家的同一樣（或講得更完整的名字），就交給後面照原本的方式處理
        let bl = 0, bf = null; for (let L = Math.min(maxLen, n - j); L >= 2; L--) { const f = nameMap.get(s.substr(j, L)); if (f) { bl = L; bf = f; break; } }
        // 一樣長時：那家的庫裡有完全同名的才用（「全家飯糰」「全家地瓜」只講到一般名稱，照內建的一般值，不亂挑某個口味）
        if (bl > hit.L || (bf && bl === hit.L && (!hit.ex || (bf.brand || []).includes(b)))) continue;
        tokens.push({ type: 'food', start: j, end: j + hit.L, food: hit.f, said: s.substr(j, hit.L), byBrand: true }); mask(j, j + hit.L);
      }
    }
    // 1. 多字食物名：最長的先對
    for (let i = 0; i < n;) {
      if (t[i] === M) { i++; continue; }
      let hit = null;
      for (let L = Math.min(maxLen, n - i); L >= 2; L--) {
        const f = nameMap.get(s.substr(i, L));
        if (f && t.slice(i, i + L).includes(M)) continue;
        if (f) { hit = { type: 'food', start: i, end: i + L, food: f, said: s.substr(i, L) }; break; }
      }
      // 自己存的品項只講一部分：蓋得比內建名稱長就用自己的；一樣長時，拼兩段以上或四個字以上才用（「紅茶」「巧克力」照樣是內建的）
      if (mine.length && !(hit && hit.food === nameMap.get(hit.said) && mine.some(m => m.f === hit.food))) {
        const mm = mineAt(s, i), hl = hit ? hit.end - i : 0;
        if (mm && (mm.end - i > hl || (mm.end - i === hl && (mm.pieces >= 2 || hl >= 4))))
          hit = { type: 'food', start: i, end: mm.end, food: mm.f, said: s.slice(i, mm.end), mine: true };
      }
      // 沒講店名，但講的是超商・連鎖店／衛福部庫裡的品名（「滷蛋白丁」），蓋得比內建名稱長就用那一樣（跟搜尋找得到的一致）
      {
        const hl = hit ? hit.end - i : 0, xh = extAt(s, i, t, hl);
        if (xh) hit = { type: 'food', start: i, end: i + xh.L, food: xh.f, said: s.substr(i, xh.L), byBrand: !!xh.f.brand && xh.f.brand.length > 0 };
      }
      if (hit) { tokens.push(hit); mask(hit.start, hit.end); i = hit.end; } else i++;
    }
    // 1.1 品牌＋品名連著講是同一樣東西：「林鳳營低脂鮮乳」「瑞穗優格」「光泉鮮乳優格」不拆成兩樣
    //     （前一個只講到品牌字、或是鮮乳接優格；同分類才併，「雞胸地瓜」這種照樣分開）
    for (let k = tokens.length - 1; k > 0; k--) {
      const A = tokens[k - 1], B = tokens[k];
      if (A.end !== B.start || A.food.cat !== B.food.cat) continue;
      const brandOnly = A.said !== A.food.name && A.food.name.startsWith(A.said);
      const milkYog = /鮮乳|鮮奶|牛奶/.test(A.said) && /優格|優酪/.test(B.said);
      if (brandOnly || milkYog) { B.start = A.start; tokens.splice(k - 1, 1); }
    }
    // 2. 餐別
    for (const [re, meal] of MEALS) {
      re.lastIndex = 0; let m;
      const cur = t.join('');
      while ((m = re.exec(cur))) { tokens.push({ type: 'meal', start: m.index, end: m.index + m[0].length, meal }); mask(m.index, m.index + m[0].length); }
    }
    // 2.2 品牌（麥當勞、全家…）：記下來挑那家的品項，字本身遮掉
    //     用原句找（「肯德基咔啦脆雞」整個先被當食物名遮掉了，品牌還是要記得），後面的品項跟著前面講的那家
    const saidBrands = [], brandAt = [];
    for (const [w, b] of brands) {
      let j = s.indexOf(w);
      while (j >= 0) {
        if (!brandAt.some(x => j >= x.pos && j < x.end)) { brandAt.push({ pos: j, end: j + w.length, b }); if (!saidBrands.includes(b)) saidBrands.push(b); }
        if (t.slice(j, j + w.length).every(c => c !== M)) mask(j, j + w.length);
        j = s.indexOf(w, j + w.length);
      }
    }
    brandAt.sort((a, b) => a.pos - b.pos);
    // 2.3 飯量：「少飯」「飯多」「不要飯」
    let riceK = 1;
    for (const [re, k] of [[/飯少一點|少飯|飯少|飯減半|半飯/, 0.6], [/不要飯|飯不要|沒吃飯|飯沒吃|不吃飯/, 0], [/飯加量|加飯|飯多|大碗飯/, 1.4]]) {
      const m = re.exec(t.join('')); if (m) { riceK = k; mask(m.index, m.index + m[0].length); }
    }
    // 2.5 甜度冰塊（半糖、少冰…）先遮起來，「一杯半糖」的「半」才不會被當成半杯
    for (const w of [...SUGAR.map(x => x[0]), ...ICE]) { let j = t.join('').indexOf(w); while (j >= 0) { mask(j, j + w.length); j = t.join('').indexOf(w, j + w.length); } }
    // 3. 單字食物（蛋、飯…）：後面要是結尾、數量或連接詞才算
    for (let i = 0; i < n; i++) {
      if (t[i] === M) continue;
      const f = singleMap.get(t[i]);
      if (!f) continue;
      const rest = t.slice(i + 1).join('');
      if (/^($|[█，,、。．.；;和跟與加及還然再又大約\d零一二兩三四五六七八九十半])/.test(rest)) {
        tokens.push({ type: 'food', start: i, end: i + 1, food: f, said: t[i] }); t[i] = M;
      }
    }
    // 4. 數量
    {
      const cur = t.join(''); QTY_RE.lastIndex = 0; let m;
      while ((m = QTY_RE.exec(cur))) {
        const end = m.index + m[0].length;
        if (!m[2] && cur[end] !== M) continue; // 沒單位的數字，後面要緊接食物才算
        if (!m[2] && !/^\d/.test(m[1]) && m[1].length > 1 && !/^[一二兩三四五六七八九十半]+$/.test(m[1])) continue;
        let num = cnNum(m[1]); if (m[3]) num += 0.5;
        if (!(num > 0)) continue;
        tokens.push({ type: 'qty', start: m.index, end, num, unit: m[2] || '', gram: !!(m[2] && m[2] in GRAM_UNITS) });
      }
      for (const q of tokens) if (q.type === 'qty') mask(q.start, q.end);
    }
    tokens.sort((a, b) => a.start - b.start);
    if (saidBrands.length) for (const tk of tokens) {
      if (tk.type !== 'food' || tk.byBrand) continue;
      const w = tk.said;
      // 那家專屬的品項優先（全家拿鐵 > 各家都有的拿鐵）
      // 先找最近講的那家（「肯德基雞腿兩塊跟大薯」的大薯是肯德基的），沒有再找有講到的任何一家
      const near = (brandAt.filter(x => x.pos <= tk.start).pop() || brandAt[0]).b;
      const pick = bs => foods.filter(f => (f.brand || []).some(b => bs.includes(b)) && [f.name, ...f.alias].some(n => n.toLowerCase().includes(w)));
      // 講的字剛好就是那家專屬品項的名字／別名（「subway照燒雞肉」），就用它，不要換成名字比較短的別項
      if (tk.food.brand.length === 1 && tk.food.brand[0] === near && [tk.food.name, ...tk.food.alias].some(x => x.toLowerCase() === w)) continue;
      // 超商・連鎖店庫的品項要名字完全講對才換（不然「全家雞胸肉和白飯」的白飯會被換成全家某個便當）
      const pickB = bs => bfoods.filter(f => f.brand.some(b => bs.includes(b)) && namesOf(f).includes(w));
      let c = pick([near]); if (!c.length) c = pickB([near]); if (!c.length) c = pick(saidBrands); if (!c.length) c = pickB(saidBrands);
      // 講的是一般名稱（「全家飯糰」「全家雞胸肉」），那家的品項名字又不只是「店名＋這個詞」，就不要亂挑一個口味
      if (c.length && tk.food.name.toLowerCase() === w && !(tk.food.brand || []).length) {
        const bare = f => { let x = f.name.toLowerCase(); for (const [bw] of brands) x = x.split(bw).join(''); x = x.replace(/^超商/, ''); return x.replace(/[\s\-‧・·_/()（）]+/g, ''); };
        c = c.filter(f => { const x = bare(f); return x === w || x.replace(/^[大中小]|[大中小]杯?$/g, '') === w || namesOf(f).includes(w); });
      }
      if (c.length) tk.food = c.sort((a, b) => a.brand.length - b.brand.length || a.name.length - b.name.length)[0];
    }

    // 品牌字本身也是某個食物的別名（subway＝潛艇堡），後面緊接著講了那家的品項，就只算後面那個
    {
      const bw = new Set(brands.map(x => x[0]));
      for (let i = tokens.length - 2; i >= 0; i--) {
        const a = tokens[i], b = tokens[i + 1];
        if (a.type === 'food' && b.type === 'food' && bw.has(a.said) && b.start === a.end) tokens.splice(i, 1);
      }
    }
    // 5. 數量配給哪個食物
    const foodsT = tokens.filter(x => x.type === 'food');
    const qtys = tokens.filter(x => x.type === 'qty');
    const SI_RE = new RegExp([...SUGAR.map(x => x[0]), ...ICE].join('|'), 'g');
    const gap = (a, b) => s.slice(a, b).replace(SI_RE, '');
    const FL_PREV = /^(大概|大約|約|差不多|有|吃了|喝了|吃|喝|是|共|總共|[，,、])*$/;
    const FL_NEXT = /^(的|左右的?)?$/;
    for (const q of qtys) {
      const prev = [...foodsT].reverse().find(f => f.end <= q.start);
      const next = foodsT.find(f => f.start >= q.end);
      const fp = !!prev && FL_PREV.test(gap(prev.end, q.start));
      const fn = !!next && FL_NEXT.test(gap(q.end, next.start));
      let target = null, side = 'post';
      if (fn && !fp) { target = next; side = 'pre'; }
      else if (fp && !fn) target = prev;
      else if (fp && fn) {
        const after = qtys.find(x => x.start >= next.end);
        const nextHasPost = after && FL_PREV.test(gap(next.end, after.start)) && !foodsT.some(f => f.start >= next.end && f.end <= after.start);
        if (nextHasPost) target = prev;
        else if (prev.pre || prev.post) { target = next; side = 'pre'; }
        else if (q.gram) target = prev;
        else { target = next; side = 'pre'; }
      } else if (prev && !prev.post) target = prev;
      else if (next && !next.pre) { target = next; side = 'pre'; }
      if (target) { const o = target[side];
        if (!o) target[side] = q;
        else if (q.gram && !o.gram) target[side] = q;
        else if (q.unit.length === 2 && q.unit[0] in SIZE && o.unit === q.unit[1]) target[side] = { ...q, num: o.num }; // 「一杯大杯拿鐵」→ 1 大杯
      }
    }

    // 6. 餐別：食物前面最近的那個餐別；整句只講一次就全部用它；都沒講看現在幾點
    const mealsT = tokens.filter(x => x.type === 'meal');
    const fallback = mealsT.length ? mealsT[0].meal : mealByHour(hour == null ? new Date().getHours() + new Date().getMinutes() / 60 : hour);
    // 6.5 套餐：「鯖魚便當」＝鯖魚＋便當；後面講的配菜歸給它
    const COMBOS = globalThis.COMBOS || {};
    const comboOf = f => (f.recipe ? null : COMBOS[f.name]); // 我的食譜就算取名「雞腿便當」也照食譜拆
    const by = name => foods.find(f => f.name === name);
    for (let i = 0; i + 1 < foodsT.length; i++) {
      const a = foodsT[i], b = foodsT[i + 1];
      if (b.food.name === '便當' && b.start === a.end && !comboOf(a.food) && /蛋白質|便當菜|小吃/.test(a.food.cat)) { b.comboMain = a; a.absorbed = true; }
    }
    const SIDE_MARK = /配菜|小菜|菜色|附餐|菜有|菜是|附|配/;
    const BREAK = /還有|然後|另外|以及|再|又|加|喝|點心|飲料|早餐|午餐|晚餐|宵夜/;
    const host = ft => !ft.absorbed && !ft.side && (comboOf(ft.food) || ft.comboMain || /飯麵|連鎖餐廳|異國/.test(ft.food.cat));
    for (let i = 0; i < foodsT.length; i++) {
      const h = foodsT[i]; if (!host(h)) continue;
      let prevEnd = h.end, marked = false;
      for (let j = i + 1; j < foodsT.length; j++) {
        const x = foodsT[j]; if (x.absorbed) continue;
        const g = gap(prevEnd, x.start);
        if (mealsT.some(m => m.start >= prevEnd && m.end <= x.start)) break;
        if (j === i + 1 || !marked) { if (SIDE_MARK.test(g)) marked = true; }
        if (BREAK.test(g.replace(SIDE_MARK, ''))) break;
        const okCat = marked ? /蔬菜|便當菜|蛋豆|蛋白質|小吃|主食/.test(x.food.cat) : /蔬菜|便當菜/.test(x.food.cat) || (/蛋豆|蛋白質/.test(x.food.cat) && /蛋|豆/.test(x.food.name));
        if (!okCat) break;
        if (!marked && !(comboOf(h.food) || h.comboMain)) break; // 一般飯麵後面要講「配菜」才算
        x.side = h; prevEnd = x.end;
      }
    }

    const COUNT_U = ['顆', '個', '片', '塊', '支', '隻', '條', '根', '粒', '串', '樣'];
    const mkItem = (food, grams, label, meal, est, said, extra) => ({ food, grams: Math.round(grams * 10) / 10, label, meal, est, said, sugar: null, ...extra });
    const qtyOf = ft => { const qs = [ft.pre, ft.post].filter(Boolean); return qs.find(x => x.gram) || qs[0]; };
    const mealOf = ft => { const before = [...mealsT].reverse().find(m => m.end <= ft.start); return before ? before.meal : fallback; };
    const items = [];
    for (const ft of foodsT) {
      if (ft.absorbed || ft.side) continue;
      const combo = ft.comboMain ? { rice: 200, main: [[ft.comboMain.food.name, 1]], sides: 3, mainTok: ft.comboMain } : comboOf(ft.food);
      if (!combo) { items.push(plainItem(ft)); for (const x of foodsT) if (x.side === ft) items.push(sideItem(x, ft.food.name, mealOf(ft))); continue; }
      const meal = mealOf(ft), q = qtyOf(ft);
      const k = q && !q.gram ? q.num : 1;
      const name = ft.comboMain ? ft.comboMain.food.name + '便當' : ft.food.name;
      const sides = foodsT.filter(x => x.side === ft);
      const riceSide = sides.find(x => x.food.name === '白飯' || x.food.name === '糙米飯' || x.food.name === '五穀飯');
      const extra = { combo: name };
      if (riceSide) { const r = plainItem(riceSide); r.label = name + '・' + r.label.replace('（預設份量）', ''); r.combo = name; r.meal = meal; items.push(r); }
      else if (riceK > 0) { const rf = by('白飯'); items.push(mkItem(rf, combo.rice * k * riceK, name + '・' + Math.round(combo.rice * k * riceK) + ' 克', meal, true, '飯', extra)); }
      for (const [mn, mk] of combo.main) {
        const mt = combo.mainTok, mf = mt ? mt.food : by(mn);
        if (mt && qtyOf(mt)) { const r = plainItem(mt); r.label = name + '・' + r.label; r.combo = name; r.meal = meal; items.push(r); continue; }
        const u = mf.units[0];
        items.push(mkItem(mf, u.g * mk * k, name + '・' + fmt(mk * k) + ' ' + u.n, meal, true, mn, extra));
      }
      const realSides = sides.filter(x => x !== riceSide);
      if (realSides.length) for (const x of realSides) items.push(sideItem(x, name, meal));
      else if (combo.sides) { const sf = by('綜合配菜'); items.push(mkItem(sf, sf.units[0].g * combo.sides * k, name + '・' + fmt(combo.sides * k) + ' 樣配菜', meal, true, '配菜', extra)); }
    }
    function sideItem(x, name, meal) {
      if (qtyOf(x)) { const r = plainItem(x); r.label = name + '配菜・' + r.label; r.combo = name; r.meal = meal; return r; }
      const u = x.food.units.find(u => u.n === '樣') || (COUNT_U.includes(x.food.units[0].n) && x.food.units[0].g <= 80 ? x.food.units[0] : null);
      const g = u ? u.g : 55;
      return mkItem(x.food, g, name + '配菜・' + (u ? '1 ' + u.n : '55 克'), meal, true, x.said, { combo: name });
    }
    function plainItem(ft) {
      const q = qtyOf(ft);
      const meal = mealOf(ft);
      let grams, label, est = false;
      if (q) {
        const r = toGrams(ft.food, q.num, q.unit);
        grams = r.g; est = r.est;
        label = q.gram ? Math.round(grams) + ' ' + gu(ft.food) : fmt(q.num) + ' ' + (q.unit || r.unit);
      } else {
        const d = ft.food.units[0];
        grams = d.g; est = true; label = '1 ' + d.n + '（預設份量）';
      }
      // 甜度：先看食物後面（珍奶半糖），沒有再看前面（半糖珍奶）
      let sugar = null;
      if (/飲料|手搖飲|咖啡/.test(ft.food.cat) && ft.food.c > 2) {
        const i = foodsT.indexOf(ft), nx = foodsT[i + 1], pv = foodsT[i - 1];
        const find = seg => { const h = SUGAR.find(x => seg.includes(x[0])); return h ? { n: h[0], k: h[1] } : null; };
        sugar = find(s.slice(ft.end, nx ? nx.start : n)) || find(s.slice(pv ? pv.end : 0, ft.start));
      }
      return { food: ft.food, grams: Math.round(grams * 10) / 10, label, meal, est, said: ft.said, sugar };
    }
    // 沒講日期＝null（記到正在看的那天）；講了「今天」＝0（就算正在看昨天也記到今天）
    const dayOffset = /前天/.test(s) ? -2 : /昨天|昨晚|昨日/.test(s) ? -1 : /今天|今日|今早|今晚/.test(s) ? 0 : null;

    // 7. 沒認出來的字
    let rest = t.join('');
    for (const w of STOP) rest = rest.split(w).join(M);
    const unknown = rest.split(/[█，,、。．.；;!！?？:：~\-\d]+/).filter(x => x.length >= 2);
    return { items, unknown, mealSaid: mealsT.length > 0, dayOffset };
  }

  // 甜度版本的飲料：id 用「原本id@半糖」，之後改份量也找得回來
  function sugarVariant(food, n) {
    const h = SUGAR.find(x => x[0] === n); if (!h || h[1] === 1) return food;
    const cut = food.c * 0.85 * (1 - h[1]);
    return { ...food, id: food.id + '@' + n, name: food.name + '（' + n + '）', c: Math.round((food.c - cut) * 10) / 10, ...(food.sug != null ? { sug: Math.max(0, Math.round((food.sug - cut) * 10) / 10) } : {}), kcal: Math.round(food.kcal - cut * 4), alias: [] };
  }

  function fmt(n) { return (Math.round(n * 100) / 100).toString(); }

  // 另一份清單（例如衛福部完整資料庫）用同樣的規則搜尋
  // min：只要分數夠高的（「常吃」區塊只放真的對到的，不放只對到一兩個字的）
  function searchList(q, list, limit = 40, min = 0) { q = (q || '').trim().toLowerCase().replace(/\s+/g, ''); if (!q) return []; const q2 = fixSound(q); if (q2 === q) return searchIn(q, list, limit, min); const a = searchIn(q2, list, limit, min); return [...a, ...searchIn(q, list, limit, min).filter(f => !a.includes(f))].slice(0, limit); }
  // 超商・連鎖店清單：開頭講品牌（「全家雞胸」）就只在那家裡找
  let bCache = null, bWords = [];
  function searchBrand(q, list, limit = 40) {
    q = (q || '').trim().toLowerCase().replace(/\s+/g, ''); if (!q) return [];
    if (bCache !== list) {
      bCache = list; const m = new Map();
      for (const f of list) for (const b of f.brand || []) for (const w of BRAND_SYN[b] || [b]) m.set(w.toLowerCase(), b);
      for (const [b, ws] of Object.entries(BRAND_SYN)) for (const w of ws) m.set(w.toLowerCase(), b);
      bWords = [...m].sort((a, b) => b[0].length - a[0].length);
    }
    for (const [w, b] of bWords) {
      if (!q.startsWith(w)) continue;
      const rest = q.slice(w.length).replace(/^的/, ''), mine = list.filter(f => (f.brand || []).includes(b));
      if (!mine.length) break;
      if (!rest) return mine.slice(0, Math.max(limit, 400)); // 只打店名：整家菜單都列出來
      const r = searchIn(rest, mine, limit); r.byBrand = b; return r; // 店名＋品名：畫面上店家那區排前面
    }
    return searchIn(q, list, limit);
  }
  // fn 裡的搜尋先用嚴格模式跑；全部區塊加起來一筆都沒有，才用寬鬆的再跑一次（回傳 loose=true，畫面上註明是「相關的」）
  function searchStrict(fn) {
    let o; STRICT = true; try { o = fn(); } finally { STRICT = false; }
    if (Object.values(o).some(v => Array.isArray(v) && v.length)) return o;
    o = fn(); o.loose = true; return o;
  }
  globalThis.NL = { searchStrict, fixSound, isLiquid, gu, setFoods, setBrandFoods, setExtFoods, search, searchList, searchBrand, parse, cnNum, toGrams, mealByHour, sugarVariant };
})();
