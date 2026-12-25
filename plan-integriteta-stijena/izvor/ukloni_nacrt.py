"""Uklanja Nacrt odluke o usvajanju i provođenju plana integriteta iz završnog plana
(odluka direktora: plan se šalje bez nacrta odluke) i usklađuje dopis Uredu.

Upotreba: python3 -I izvor/ukloni_nacrt.py ULAZ.docx IZLAZ.docx
Sve ostalo (izvorni akti, anketa, brojevi i datumi, prijelomi) ostaje nepromijenjeno.
"""
import sys
import docx
from docx.oxml.ns import qn

ULAZ, IZLAZ = sys.argv[1], sys.argv[2]
d = docx.Document(ULAZ)
body = d.element.body


def txt(e):
    return ''.join(t.text or '' for t in e.iter(qn('w:t')))


els = list(body.iterchildren())
poc = [k for k, e in enumerate(els) if e.tag == qn('w:p') and txt(e).strip() == 'NACRT']
kraj = [k for k, e in enumerate(els) if e.tag == qn('w:p') and txt(e).startswith('Prilog 2')]
assert len(poc) == 1 and len(kraj) == 1 and poc[0] < kraj[0], (poc, kraj)
blok = els[poc[0]:kraj[0]]
assert 'o usvajanju i provođenju Plana integriteta' in ''.join(txt(e) for e in blok)
assert all(e.find('.//' + qn('w:sectPr')) is None for e in blok), 'nacrt sadrži prijelom sekcije'
for e in blok:
    body.remove(e)

# Prilog 2 i dalje počinje na novoj stranici
prilog = [p for p in d.paragraphs if p.text.startswith('Prilog 2')][0]
assert prilog.paragraph_format.page_break_before

# Dopis Uredu: bez navoda da se uz plan dostavlja nacrt odluke
STARO = ', a uz njega se dostavlja i nacrt Odluke o usvajanju i provođenju plana integriteta.'
dop = [p for p in d.paragraphs if STARO in p.text]
assert len(dop) == 1, len(dop)
p = dop[0]
runs = [r for r in p.runs if r.text]
pun = ''.join(r.text for r in runs)
novi = pun.replace(STARO, '.')
runs[0].text = novi
for r in runs[1:]:
    r.text = ''

d.save(IZLAZ)
print('Uklonjeno elemenata:', len(blok), '->', IZLAZ)
