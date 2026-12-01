require('../js/foods.js'); require('../js/py.js'); require('../js/parser.js');
NL.setFoods(FOODS);
let fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) { fail++; console.log('FAIL', name, '\n  got ', JSON.stringify(got), '\n  want', JSON.stringify(want)); } };
const P = (txt, h = 12) => { const r = NL.parse(txt, h); return r.items.map(i => `${i.food.name}:${i.grams}:${i.meal[0]}`).join(' ') + (r.unknown.length ? ' ?' + r.unknown.join(',') : ''); };

// 同音字校正（語音聽錯字）
eq('音半斤半肉', P('午餐吃半斤半肉牛肉麵一碗'), '半筋半肉牛肉麵:700:l');
eq('音閒酥雞', P('閒酥雞'), '鹹酥雞:200:l'.replace('200', String(NL.search('鹹酥雞')[0].units[0].g)));
eq('音搜尋', NL.search('半斤半肉')[0].name, '半筋半肉牛肉麵');
eq('音水煮鮪魚', NL.search('水煮鮪魚').slice(0, 1).map(f => f.name), ['鮪魚罐頭']);

// 搜尋
eq('s蝦', NL.search('蝦').map(f => f.name).includes('蝦仁蛋炒飯'), true);
eq('s蝦first', NL.search('蝦')[0].name, '蝦仁');
eq('s炒飯', NL.search('炒飯').length >= 7, true);
eq('s蝦炒飯', NL.search('蝦炒飯').slice(0,3).map(f=>f.name).includes('蝦仁蛋炒飯'), true);
eq('s雞', NL.search('雞').length >= 10, true);
eq('s珍奶', NL.search('珍奶')[0].name, '珍珠奶茶');
eq('s飯蛋炒', NL.search('飯蛋炒').length > 0, true);
// 數字
eq('n1', NL.cnNum('一百五十'), 150); eq('n2', NL.cnNum('兩百'), 200); eq('n3', NL.cnNum('三百五'), 350);
eq('n4', NL.cnNum('十二'), 12); eq('n5', NL.cnNum('半'), 0.5); eq('n6', NL.cnNum('一千二'), 1200); eq('n7', NL.cnNum('二十'), 20); eq('n8', NL.cnNum('一百零五'), 105);
// 句子
eq('p1', P('我早餐吃了兩顆水煮蛋一杯無糖豆漿還有一個地瓜大概150克'), '雞蛋:110:b 無糖豆漿:400:b 地瓜:150:b');
eq('p2', P('午餐吃蝦仁蛋炒飯一盤'), '蝦仁蛋炒飯:350:l');
eq('p3', P('雞胸肉150克白飯一碗'), '雞胸肉:150:l 白飯:160:l');
eq('p4', P('雞胸肉150克白飯'), '雞胸肉:150:l 白飯:160:l');
eq('p5', P('一碗飯兩顆蛋'), '白飯:160:l 雞蛋:110:l');
eq('p6', P('蛋兩顆飯一碗'), '雞蛋:110:l 白飯:160:l');
eq('p7', P('早餐吃蛋餅跟豆漿，午餐吃雞腿便當，晚餐吃牛肉麵，下午喝了一杯珍奶'), '蛋餅:110:b 無糖豆漿:400:b 白飯:200:l 炸雞腿:170:l 綜合配菜:165:l 牛肉麵:700:d 珍珠奶茶:700:s');
eq('p8', P('三杯雞一份和半碗飯'), '三杯雞:150:l 白飯:80:l');
eq('p9', P('吃了一碗半的白飯'), '白飯:240:l');
eq('p10', P('晚餐 鮭魚 一百二十克 花椰菜 一百克 糙米飯 半碗'), '鮭魚:120:d 花椰菜:100:d 糙米飯:80:d');
eq('p11', P('兩片吐司夾一顆荷包蛋配拿鐵', 8), '白吐司:60:b 荷包蛋:50:b 拿鐵:360:b');
eq('p12', P('水餃十顆'), '水餃:250:l');
eq('p13', P('吃了月亮蝦餅一份'), ' ?月亮蝦餅');
eq('p14', P('喝了500毫升的牛奶', 22), '鮮奶:500:s');
eq('p15', P('2顆茶葉蛋 1根香蕉'), '茶葉蛋:110:l 香蕉:100:l');
eq('p16', P('雞胸肉兩百克，地瓜一條，花椰菜一份'), '雞胸肉:200:l 地瓜:200:l 花椰菜:100:l');
eq('p17', P('一匙橄欖油'), '橄欖油:14:l');
eq('p18', P('五花肉三片'), '五花肉:60:l');
eq('p19', P('兩個半的饅頭'), '饅頭:250:l');
eq('p20', P('乳清一匙加香蕉一根當點心'), '乳清蛋白:30:s 香蕉:100:s');
// 11/19 嚴格檢查補的
eq('q1', P('滷肉飯小碗'), '滷肉飯:175:l');
eq('q2', P('我要一杯大杯拿鐵'), '拿鐵:468:l');
eq('q3', P('早餐一個蛋餅一杯大冰奶'), '蛋餅:110:b 大冰奶:700:b');
eq('q4', P('晚上吃火鍋'), '火鍋:1000:d');
eq('q5', P('晚餐吃了大麥克和中薯'), '大麥克:212:d 薯條:110:d');
eq('q6', P('喝了一杯珍珠奶茶半糖'), '珍珠奶茶:700:l');
eq('q7', NL.parse('喝了一杯珍珠奶茶半糖', 12).items[0].sugar.n, '半糖');
eq('q8', NL.parse('半糖珍奶一杯', 12).items[0].sugar.n, '半糖');
eq('q9', NL.parse('一杯無糖綠茶和一杯珍奶', 12).items.map(i => i.sugar && i.sugar.n), [null, null]);
eq('q10', NL.sugarVariant(FOODS.find(f => f.name === '珍珠奶茶'), '半糖').kcal, 60);
eq('q10b', NL.sugarVariant(FOODS.find(f => f.name === '珍珠奶茶'), '無糖').sug < FOODS.find(f => f.name === '珍珠奶茶').sug, true);
eq('nx1', FOODS.filter(f => f.na == null).length, 0);
eq('q11', NL.parse('昨天晚餐吃了牛肉麵', 12).dayOffset, -1);
eq('q12', NL.parse('前天早餐吃了稀飯', 12).dayOffset, -2);
eq('q13', NL.parse('昨晚吃了雞腿便當', 12).items[0].meal, 'dinner');
eq('q14', NL.parse('午餐吃了雞腿便當', 12).dayOffset, null);
eq('q18', NL.parse('今天早餐吃了稀飯', 12).dayOffset, 0);
eq('q19', P('今晚吃了牛肉麵'), '牛肉麵:700:d');
eq('q20', P('今早吃了一個蛋餅'), '蛋餅:110:b');
eq('q21', NL.parse('今晚吃了牛肉麵', 12).unknown, []);
eq('q15', P('昨天晚餐吃了牛肉麵和一杯半糖珍奶'), '牛肉麵:700:d 珍珠奶茶:700:d');
eq('q16', P('珍奶半糖少冰兩杯'), '珍珠奶茶:1400:l');
eq('q17', P('一杯微糖去冰紅茶'), '紅茶:500:l');
// 11/19 便當拆解＋連鎖品牌
eq('c1', P('午餐雞腿便當 菜有高麗菜 番茄炒蛋 滷蛋'), '白飯:200:l 炸雞腿:170:l 高麗菜:55:l 番茄炒蛋:55:l 滷蛋:50:l');
eq('c2', P('雞腿便當'), '白飯:200:l 炸雞腿:170:l 綜合配菜:165:l');
eq('c3', P('排骨便當配菜是炒豆芽、滷蛋和豆干 飯少一點'), '白飯:120:l 排骨:120:l 炒豆芽:60:l 滷蛋:50:l 豆干:35:l');
eq('c4', P('晚餐吃鯖魚便當 菜有地瓜葉 菜脯蛋 豆干'), '白飯:200:d 鯖魚:130:d 地瓜葉:55:d 菜脯蛋:55:d 豆干:35:d');
eq('c5', P('雞腿便當不要飯還有一杯紅茶'), '炸雞腿:170:l 綜合配菜:165:l 紅茶:500:l');
eq('c6', P('控肉飯配菜有滷白菜跟酸菜'), '控肉飯:350:l 滷白菜:55:l 酸菜:30:l');
eq('c7', P('雞腿便當菜有高麗菜白飯半碗'), '白飯:80:l 炸雞腿:170:l 高麗菜:55:l');
eq('c8', P('兩個雞腿便當'), '白飯:400:l 炸雞腿:340:l 綜合配菜:330:l');
eq('c9', P('我吃了燒肉飯'), '燒肉飯:380:l');
eq('b1', P('七十一的大亨堡一個'), '大亨堡:130:l');
eq('b2', P('早餐吃全家的鮪魚飯糰跟拿鐵', 8), '鮪魚飯糰:109:b 全家拿鐵:480:b');
eq('b3', NL.parse('50嵐四季春半糖', 12).items[0].sugar.n, '半糖');
eq('b4', NL.search('麥當勞').map(f => f.name).includes('大麥克'), true);
eq('b5', NL.search('好事多')[0].name.startsWith('好事多'), true);
eq('b6', P('好事多熱狗堡'), '好事多熱狗堡:320:l');
eq('b7 品牌延續', P('晚餐肯德基咔啦脆雞兩塊跟大薯'), '咔啦脆雞:396:d 肯德基薯條大:143:d');
eq('b8 兩家', P('麥當勞大麥克和肯德基蛋撻'), '大麥克:212:l 原味蛋撻:65:l');
eq('b9 肯德基可樂', P('肯德基咔啦雞腿堡跟可樂'), '咔啦雞腿堡:210:l 肯德基可樂:600:l');
eq('b10 7-11飯糰', P('午餐7-11鮪魚飯糰跟茶葉蛋', 12), '雙蔬鮪魚飯糰:110:l 茶葉蛋:55:l');
eq('b11 可不可', P('可不可熟成歐蕾半糖'), '可不可熟成歐蕾:700:l');
eq('b12 全家便當', P('全家的雞肉便當'), '好吃雞肉便當:365:l');
eq('b13 迷客夏', P('迷客夏芋頭鮮奶'), '迷客夏芋頭鮮奶:700:l');
eq('b14 漢堡王', P('漢堡王華堡跟中薯'), '華堡:250:l 漢堡王薯條:130:l');
eq('b15 漢堡王雞塊', P('漢堡王雞塊六塊'), '漢堡王雞塊:108:l');
eq('b16 subway', P('Subway鮪魚潛艇堡'), '鮪魚潛艇堡:239:l');
eq('b17 subway延續', P('subway照燒雞肉潛艇堡一個跟巧克力豆餅乾'), '照燒雞肉潛艇堡:257:l Subway巧克力豆餅乾:45:l');
eq('b18 subway短講', P('subway照燒雞肉'), '照燒雞肉潛艇堡:257:l');
eq('b19 八方', P('八方雲集鍋貼十個'), '八方雲集鍋貼:300:l');
eq('i1 拆解', P('晚餐 生雞胸肉200克 橄欖油一匙 高麗菜150克 蒜頭兩瓣 醬油一大匙'), '生雞胸肉:200:d 橄欖油:14:d 高麗菜:150:d 大蒜:10:d 醬油:15:d');
eq('i2 部位', P('松阪豬100克跟梅花肉150克'), '豬頸肉:100:l 豬梅花肉:150:l');
eq('i3 小匙', P('糖一茶匙鹽一小匙'), '砂糖:5:l 鹽:5:l');
eq('i4 辛香料', P('香油一小匙 蔥一根 薑三片'), '香油:5:l 青蔥:15:l 薑:9:l');
eq('i5 菇', P('金針菇一包鴻喜菇100克'), '金針菇:200:l 鴻喜菇:100:l');
eq('i6 搜尋', NL.search('梅花').slice(0,3).map(f=>f.name).includes('豬梅花肉'), true);
// 我的食譜（app 會把食譜當成一個食物放在最前面，記錄時再拆成食材）
{
  const R = { id: 'r_t1', name: '番茄炒蛋', alias: ['番茄蛋'], kcal: 120, p: 7, c: 5, f: 8, units: [{ n: '份', g: 250 }], cat: '我的食譜', brand: [], recipe: true, anyUnit: true };
  const R2 = { id: 'r_t2', name: '雞腿便當', alias: [], kcal: 150, p: 10, c: 15, f: 5, units: [{ n: '份', g: 500 }], cat: '我的食譜', brand: [], recipe: true, anyUnit: true };
  NL.setFoods([R, R2, ...FOODS]);
  eq('r1 食譜優先', P('晚餐番茄炒蛋'), '番茄炒蛋:250:d');
  eq('r2 兩份', P('兩份番茄炒蛋跟白飯一碗'), '番茄炒蛋:500:l 白飯:160:l');
  eq('r3 一碗算一份', P('番茄蛋一碗'), '番茄炒蛋:250:l');
  eq('r4 半份', P('番茄炒蛋半盤'), '番茄炒蛋:125:l');
  eq('r5 克數', P('番茄炒蛋300克'), '番茄炒蛋:300:l');
  eq('r6 同名不當套餐', P('雞腿便當'), '雞腿便當:500:l');
  eq('r7 搜尋', NL.search('番茄').slice(0, 3).map(f => f.name).includes('番茄炒蛋'), true);
  NL.setFoods(FOODS);
  eq('r8 沒食譜照舊', P('雞腿便當'), '白飯:200:l 炸雞腿:170:l 綜合配菜:165:l');
}
// 超商・連鎖店清單（data/brands.json，只用在搜尋）
// 品牌＋品名連著講不拆開（林鳳營鮮乳優格曾被拆成光泉鮮乳＋鮮奶＋優格）
eq('m1', P('林鳳營鮮乳優格'), '林鳳營鮮乳優格:130:l');
eq('m2', P('林鳳營鮮奶優格一盒'), '林鳳營鮮乳優格:400:l');
eq('m3', P('林鳳營鮮乳'), '林鳳營鮮乳:290:l');
eq('m4', P('林鳳營低脂鮮乳'), '低脂牛奶:240:l');
eq('m5', P('瑞穗優格'), '無糖優格:150:l');
eq('m6', P('光泉鮮乳優格一杯'), '無糖優格:150:l');
eq('m7', P('雞胸地瓜'), '雞胸肉:150:l 地瓜:200:l');
eq('m8', P('早餐吃蛋餅跟林鳳營鮮乳優格'), '蛋餅:110:b 林鳳營鮮乳優格:130:b');
eq('m9', P('義美豆漿一瓶'), '無糖豆漿:400:l');
{ const BX = require('../data/brands.json').map(([id, name, al, k, p, c, f, units, cat, brand, st]) => ({ id: 'b_' + id, name, alias: al ? al.split(',') : [], kcal: k, p, c, f, cat, brand: brand.split(','), st }));
  const SB = q => NL.searchBrand(q, BX, 60).map(f => f.name);
  eq('b20 品牌全部', SB('鼎泰豐').length >= 6 && SB('鼎泰豐').every(n => n.startsWith('鼎泰豐') || n === '紅油抄手' || n === '芋泥小籠包'), true);
  eq('b21 品牌叫法', SB('茶太珍奶')[0], '日出茶太珍珠奶茶');
  eq('b22 品牌＋品項', SB('壽司郎茶碗蒸')[0], '壽司郎茶碗蒸');
  eq('b23 不講品牌', SB('波堤').includes('蜜糖波堤'), true);
  eq('b24 數值合理', BX.every(f => f.kcal === 0 ? f.p + f.c + f.f === 0 : f.kcal > 0 && f.kcal < 950 && Math.abs(4 * f.p + 4 * f.c + 9 * f.f - f.kcal) / f.kcal < 0.35), true);
  eq('b25 全家官方', BX.filter(f => f.brand.includes('全家') && f.st === '官網標示').length >= 200, true);
  eq('b26 全家雞胸', SB('全家雞胸').length >= 5, true);
  eq('b27 無糖茶', SB('原萃台灣青茶')[0], '原萃台灣青茶');
}
// 11/20 自己掃過／填過的品項：只講一部分名字也對得到，內建常見名稱照舊
{
  const mk = (name) => ({ id: 'c_' + name, name, alias: [], kcal: 450, p: 6, c: 60, f: 20, units: [{ n: '份', g: 40 }], cat: '條碼', barcode: '1' });
  NL.setFoods([mk('義美小泡芙巧克力口味'), mk('御茶園特上紅茶'), mk("Lay's 樂事原味洋芋片"), mk('雞胸肉沙拉')].concat(FOODS));
  eq('c1', P('吃了小泡芙一包', 15), '義美小泡芙巧克力口味:40:s');
  eq('c2', P('吃了巧克力小泡芙兩包', 15), '義美小泡芙巧克力口味:80:s');
  eq('c3', P('喝了特上紅茶', 15), '御茶園特上紅茶:40:s');
  eq('c4', P('喝了一杯紅茶', 15), '紅茶:500:s');
  eq('c5', P('吃了樂事洋芋片', 15), "Lay's 樂事原味洋芋片:40:s");
  eq('c6', P('雞胸肉150克白飯一碗'), '雞胸肉:150:l 白飯:160:l');
  eq('c7', P('小泡芙一包和兩顆蛋', 15), '義美小泡芙巧克力口味:40:s 雞蛋:110:s');
  eq('c8', P('巧克力一塊', 15).startsWith('巧克力:'), true);
  NL.setFoods(FOODS);
}
// 11/20 語音講店名也用超商・連鎖店庫
{
  const BU = require('../data/brands.json').map(([id, name, al, k, p, c, f, units, cat, brand, st]) => ({ id: 'b_' + id, name, alias: al ? al.split(',') : [], kcal: k, p, c, f, units: units.split(',').map(u => { const [n, g] = u.split(':'); return { n, g: +g }; }), cat, brand: brand ? brand.split(',') : [], st, ext: 1 }));
  NL.setBrandFoods(BU);
  const has = n => BU.some(f => f.name === n);
  if (has('麻油雞飯糰')) { eq('d1', P('全家麻油雞飯糰', 8), '麻油雞飯糰:197:b'); eq('d2', P('午餐吃全家麻油雞飯糰跟茶葉蛋'), '麻油雞飯糰:197:l 茶葉蛋:55:l'); }
  if (has('極饗-蒜蓉蝦拌麵')) eq('d3', P('小七極饗蒜蓉蝦拌麵一盒'), '極饗-蒜蓉蝦拌麵:380:l');
  eq('d4', P('全家地瓜', 15).startsWith('超商地瓜'), true);
  eq('d5', P('雞胸肉150克白飯一碗'), '雞胸肉:150:l 白飯:160:l');
  eq('d6', P('全家拿鐵', 8), '全家拿鐵:480:b');
  eq('d7', P('一杯拿鐵', 8), '拿鐵:360:b');
  eq('d8', P('全家飯糰', 8), '飯糰:220:b');
  eq('d9', P('全家雞胸肉', 12), '雞胸肉:150:l');
  eq('d10', P('麥當勞可樂', 12), '麥當勞可樂中:550:l');
  // 11/25 沒講店名、只講品名的一段也找得到（跟搜尋一致），份量／甜度不能被當成品名
  if (has('石安牧場香滷蛋白丁')) { eq('d11', P('滷蛋白丁'), '石安牧場香滷蛋白丁:66:l'); eq('d12', P('兩顆滷蛋白丁和一杯無糖豆漿'), '石安牧場香滷蛋白丁:132:l 無糖豆漿:400:l'); }
  eq('d13', P('滷蛋'), '滷蛋:50:l');
  eq('d14', P('我早餐吃了兩顆水煮蛋一杯無糖豆漿還有一個地瓜大概150克'), '雞蛋:110:b 無糖豆漿:400:b 地瓜:150:b');
  eq('d15', P('喝了一杯珍珠奶茶半糖'), '珍珠奶茶:700:l');
  eq('d16', P('番茄炒蛋300克'), '番茄炒蛋:300:l');
  NL.setBrandFoods([]);
}
// 11/20 液體用毫升
{
  const L = n => NL.isLiquid(FOODS.find(f => f.name === n));
  eq('l1', [L('無糖豆漿'), L('珍珠奶茶'), L('味噌湯'), L('鮮奶'), L('可樂')].join(), 'true,true,true,true,true');
  eq('l2', [L('白飯'), L('雞胸肉'), L('無糖優格'), L('乳清蛋白'), L('茶葉蛋'), L('奶粉')].join(), 'false,false,false,false,false,false');
  const lab = t => NL.parse(t).items.map(i => i.label).join(' ');
  eq('l3', lab('豆漿300ml'), '300 毫升');
  eq('l4', lab('雞胸肉150克'), '150 克');
  eq('l5', lab('紅茶500cc'), '500 毫升');
  eq('l6', NL.isLiquid({ name: '公司樓下奶茶', liq: 0 }), false);
  eq('l7', NL.isLiquid({ name: '自己打的蔬果昔', liq: 1 }), true);
  eq('l8', [NL.isLiquid({ name: '光泉無加糖鮮豆漿936ml', cat: '超商' }), NL.isLiquid({ name: '阜杭豆漿-經典飯糰', cat: '超商' }), NL.isLiquid({ name: '50嵐布丁奶茶', cat: '手搖飲' }), NL.isLiquid({ name: '布丁', cat: '手搖飲' })].join(), 'true,false,true,false');
}
// 11/20 單講「麵」、菜名＋麵
eq('m1', P('吃了麻婆豆腐麵', 12), '麻婆豆腐:200:l 白麵條:200:l');
eq('m2', P('麵', 12), '白麵條:200:l');
eq('m3', P('麵兩碗', 12), '白麵條:400:l');
// 嚴格搜尋（打字搜尋畫面用）：打完整的詞只列整個對到的，都沒有才退回寬鬆
const ST = q => NL.searchStrict(() => ({ r: NL.search(q, 50) }));
eq('st鮪魚罐頭', ST('鮪魚罐頭').r.map(f => f.name).some(n => /飯糰|吐司|潛艇堡/.test(n)), false);
eq('st鮪魚罐頭有', ST('鮪魚罐頭').r[0].name, '鮪魚罐頭');
eq('st滷蛋', ST('滷蛋').r.map(f => f.name).includes('滷肉飯'), false);
eq('st滷', ['滷味', '滷蛋', '滷肉飯'].every(n => ST('滷').r.map(f => f.name).includes(n)), true);
eq('st蝦炒飯', (r => r.includes('蝦仁蛋炒飯') && !r.includes('牛肉炒飯'))(ST('蝦炒飯').r.map(f => f.name)), true);
eq('st退回寬鬆', (o => o.loose && o.r.length > 0)(ST('美朝健康')), true);
eq('st不影響一般搜尋', NL.search('蝦炒飯').map(f => f.name).includes('牛肉炒飯'), true);
console.log(fail ? fail + ' FAILED' : 'ALL PASS', '| foods:', FOODS.length);
