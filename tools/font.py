# Doplní do Caprasima (OFL) českou diakritiku, kterou originál nemá: ě č ř ň ď ť ž ů. Výstup: fonts/kujon-display.woff2
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphComponent
src = sys.argv[1]
f = TTFont(f'{src}/caprasimo-latin-400-normal.woff2'); x = TTFont(f'{src}/caprasimo-latin-ext-400-normal.woff2')
g, h, order = f['glyf'], f['hmtx'], f.getGlyphOrder()[:]
cm = f.getBestCmap()
def add(name, glyph, adv, code=None):
    glyph.recalcBounds(g) if glyph.isComposite() or glyph.numberOfContours else None
    if name not in order: order.append(name)
    f.setGlyphOrder(order); g.glyphs[name] = glyph; g.glyphOrder = order
    glyph.recalcBounds(g); h[name] = (adv, glyph.xMin)
    if code:
        for t in f['cmap'].tables:
            if t.isUnicode(): t.cmap[code] = name
add('caron', x['glyf']['caron'], x['hmtx']['caron'][0], 0x2c7)
def comp(parts):
    n = Glyph(); n.numberOfContours = -1; n.components = []
    for name, dx, dy, s in parts:
        c = GlyphComponent(); c.glyphName, c.x, c.y, c.flags = name, dx, dy, 0x0004 | 0x0002
        if s != 1: c.transform = [[s, 0], [0, s]]
        n.components.append(c)
    n.components[0].flags |= 0x0200
    return n
mid = lambda n: (g[n].xMin + g[n].xMax) / 2
xh, cap = 1056, 1384
for base in 'ecrnszECRNSZTD':
    b = cm[ord(base)]; up = base.isupper()
    ch = (base + '\u030c'); import unicodedata; code = ord(unicodedata.normalize('NFC', ch))
    add(b + 'caron', comp([(b, 0, 0, 1), ('caron', round(mid(b) - mid('caron')), cap - xh if up else 0, 1)]), h[b][0], code)
ring = cm[0x2da]
ringc = 'ringcomb' if 'ringcomb' in g.glyphs else ring
for base, code in (('u', 0x16f), ('U', 0x16e)):
    b = cm[ord(base)]; top = cap if base == 'U' else xh
    add(b + 'ring', comp([(b, 0, 0, 1), (ringc, round(mid(b) - mid(ringc)), top + 60 - g[ringc].yMin, 1)]), h[b][0], code)
q = cm[0x2019]; s = .8
for base, code in (('d', 0x10f), ('t', 0x165)):
    b = cm[ord(base)]; right = g[b].xMax if base == 'd' else round(g[b].xMax * .8)
    dx = round(right + 30 - g[q].xMin * s); dy = round(1500 - g[q].yMax * s)
    add(b + 'caron', comp([(b, 0, 0, 1), (q, dx, dy, s)]), round(max(h[b][0], right + 60 + (g[q].xMax - g[q].xMin) * s)), code)
for r in f['name'].names:
    if r.nameID in (1, 3, 4, 6, 16): f['name'].setName('KujonDisplay' if r.nameID == 6 else 'Kujon Display', r.nameID, r.platformID, r.platEncID, r.langID)
f['maxp'].recalc(f); f['hhea'].recalc(f)
f.flavor = 'woff2'; f.save('fonts/kujon-display.woff2')
c = TTFont('fonts/kujon-display.woff2').getBestCmap(); need = 'áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ'
assert not [z for z in need if ord(z) not in c], 'chybí znaky'
print('OK', len(c))
