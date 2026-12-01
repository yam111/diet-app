# Open Food Facts 台灣條碼（471 開頭＋台灣販售）→ diet-app/data/offtw.json
# 列：[條碼, 品名, 品牌, 營養 or 0]；營養＝[每份克(0=不知道), 液體, 熱量, 蛋白, 碳水, 脂肪, 糖, 鈉mg, 飽和, 反式, 纖維]（每 100 克）
# 營養數字不合理（熱量跟三大營養素對不上等）的只留品名，掃到時拿來幫忙找資料庫裡同一個商品
import json, re, sys, collections
raw = json.load(open(sys.argv[1], encoding='utf8')); out = sys.argv[2]
CJK = re.compile(r'[぀-ヿ一-鿿]')
def num(v):
    try:
        v = float(v); return v if v == v else None
    except Exception: return None
def s(v):
    if isinstance(v, list): v = v[0] if v else ''
    return re.sub(r'\s+', ' ', str(v or '')).strip()
why = collections.Counter(); rows = {}
for h in raw:
    code = re.sub(r'\D', '', str(h.get('code') or ''))
    if not (8 <= len(code) <= 14): why['code'] += 1; continue
    names = [s(h.get(x)) for x in ('product_name_zh_TW', 'product_name_zh', 'product_name', 'generic_name_zh', 'generic_name', 'product_name_en')]
    names = [x for x in names if x and len(x) <= 60]
    names = [re.sub(r'^[a-z]{2}:', '', x) for x in names]
    name = next((x for x in names if CJK.search(x)), names[0] if names else '')
    br = re.sub(r'^[a-z]{2}:', '', s(h.get('brands')).split(',')[0].strip())
    if len(br) > 20: br = ''
    if not name and not br: why['沒品名也沒牌子'] += 1; continue
    if br and name and br.lower() not in name.lower(): name = br + ' ' + name
    if not name: name = br
    name = name.replace('|', ' ').replace('@', ' ')
    n = h.get('nutriments') or {}
    k = num(n.get('energy-kcal_100g'))
    if k is None and num(n.get('energy_100g')) is not None: k = num(n.get('energy_100g')) / 4.184
    p, c, f = num(n.get('proteins_100g')), num(n.get('carbohydrates_100g')), num(n.get('fat_100g'))
    nut = 0
    if k is None or p is None or c is None or f is None: why['只有品名（缺營養）'] += 1
    elif not (0 <= k <= 905 and 0 <= p <= 100 and 0 <= c <= 100 and 0 <= f <= 100 and p + c + f <= 105): why['只有品名（數字超出範圍）'] += 1
    elif abs(4 * p + 4 * c + 9 * f - k) > max(0.25 * max(k, 4 * p + 4 * c + 9 * f), 40): why['只有品名（熱量對不上）'] += 1
    else:
        sq = num(h.get('serving_quantity')); g = round(sq, 1) if sq and 0 < sq < 2000 else 0
        liq = 1 if re.search(r'\d\s*(ml|cl|l|毫升|公升|cc)\b', (s(h.get('serving_size')) + ' ' + s(h.get('quantity'))).lower()) else 0
        def nx(key, mul=1, hi=100):
            v = num(n.get(key))
            if v is None or v < 0: return None
            v *= mul
            return None if v > hi else v
        sug, na, sat, tr, fib = nx('sugars_100g'), nx('sodium_100g', 1000, 40000), nx('saturated-fat_100g'), nx('trans-fat_100g'), nx('fiber_100g')
        if sug is not None and sug > c + 0.5: sug = None
        if sat is not None and sat > f + 0.5: sat = None
        r2 = lambda v: None if v is None else round(v, 2)
        nut = [g, liq, round(k, 1), round(p, 1), round(c, 1), round(f, 1), r2(sug), None if na is None else (round(na, 1) if na < 10 else round(na)), r2(sat), r2(tr), r2(fib)]
        why['有營養'] += 1
    rows[code] = [code, name, br, nut]
rows = sorted(rows.values(), key=lambda r: r[0])
json.dump(rows, open(out, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('原始', len(raw), '收', len(rows), '有營養', sum(1 for r in rows if r[3]), '有牌子', sum(1 for r in rows if r[2]), '471開頭', sum(1 for r in rows if r[0].startswith('471')))
print(why.most_common())
