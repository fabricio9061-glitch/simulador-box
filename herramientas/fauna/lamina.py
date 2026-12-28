# Arma la lámina con las medidas de fila.mjs: python3 herramientas/fauna/lamina.py salida.png "Título"=/tmp/antes "Otro"=/tmp/despues     (necesita Pillow)
import sys, json, re
from PIL import Image, ImageDraw, ImageFont
out, sets = sys.argv[1], [a.split('=', 1) for a in sys.argv[2:]]
F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n)
W, G, last = 1800, 10, {}
blocks = []
for title, d in sets:
    seen, items = set(), []
    J = json.load(open(d + '/fila.json')); J.sort(key=lambda q: (q['id'] != 'human', -q['l'] if q['role'] != 'water' else -q['l']))
    for q in J:
        if q['id'] in seen or not q['l'] or q['n'].endswith('-cria') and q['id'] not in ('isoca', 'nymph', 'maggot', 'spider'): continue
        seen.add(q['id']); im = Image.open(f"{d}/{q['n']}.png")
        if q['id'] == 'human': im = im.crop((0, 0, im.width, im.height - 14))
        items.append((q, im))
    rows, x = [[]], G
    for q, im in items:
        w = max(im.width, F(13).getlength(q['label'])) + 16
        if x + w > W: rows.append([]); x = G
        rows[-1].append((x, w, q, im)); x += w
    blocks.append((title, rows, [max(i.height for *_, i in r) + 30 for r in rows]))
S = Image.new('RGB', (W, sum(sum(h) + 44 for *_, h in blocks)), '#6fa050'); D = ImageDraw.Draw(S); y = 0
for title, rows, hs in blocks:
    D.rectangle((0, y, W, y + 36), fill='#2f4a2a'); D.text((G, y + 6), title, font=F(20), fill='white'); y += 44
    for r, h in zip(rows, hs):
        for x, w, q, im in r: S.paste(im, (int(x), y + h - 24 - im.height), im); D.text((x, y + h - 20), q['label'], font=F(13), fill='white')
        y += h
S.save(out)
