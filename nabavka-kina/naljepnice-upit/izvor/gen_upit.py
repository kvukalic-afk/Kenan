import importlib.util, io, contextlib, os
HERE=os.path.dirname(os.path.abspath(__file__))
GEN=os.path.join(HERE,"../../dizajn-v4/izvor/gen.py")
spec=importlib.util.spec_from_file_location("g",GEN); g=importlib.util.module_from_spec(spec)
cwd=os.getcwd(); os.chdir(os.path.dirname(GEN))
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(g)
os.chdir(cwd)
P={p[0]:p for p in g.prods}
P["Retatrutide"]=("Retatrutide","10 mg","Lyophilized peptide","#2e7d7b")
ORDER=[("HCG",100),("GHK-Cu",50),("Tirzepatide",50),("Retatrutide",30),("BPC-157",25),("Semaglutide",25),("NAD+",20)]
assert sum(q for _,q in ORDER)==300
FONTS='<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">'
# 1) print file: one page per design, 47x22 mm (45x20 + 1 mm bleed), with cut line on a second "proof" doc
pages="".join(f'<div class="pg">{g.label(*P[n],bleed=1.0)}</div>' for n,_ in ORDER)
open(os.path.join(HERE,"stampa.html"),"w").write(f'<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>@page{{size:47mm 22mm;margin:0}}*{{margin:0;padding:0}}html,body{{overflow:hidden}}svg{{display:block}}.pg{{width:47mm;height:22mm;overflow:hidden;page-break-after:always}}</style></head><body>{pages}</body></html>')
# 2) RFQ document
def lab(n,w=45):
    s=g.label(*P[n],bleed=0); inner=s[s.index('>')+1:s.rindex('</svg>')]
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}mm" height="{w*20/45}mm" viewBox="0 0 45 20" style="display:block">{inner}<rect x="0.03" y="0.03" width="44.94" height="19.94" fill="none" stroke="#b9c0cc" stroke-width="0.06"/></svg>'
rows="".join(f'<tr><td class="c">{i+1}</td><td>{lab(n)}</td><td><b>{n}</b><br>{P[n][1]}</td><td class="c"><b>{q}</b></td><td class="c">str. {i+1}</td></tr>' for i,(n,q) in enumerate(ORDER))
CSS='''@page{size:A4;margin:14mm 16mm}body{font-family:Inter,Arial,sans-serif;color:#1c2333;font-size:10pt;line-height:1.45;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{font-family:'Space Grotesk',Inter;font-size:19pt;color:#15213b;margin:0}h2{font-family:'Space Grotesk',Inter;font-size:12.5pt;color:#15213b;margin:5mm 0 2mm;padding-bottom:1mm;border-bottom:.4mm solid #15213b}
.sub{color:#5d6678;margin:0 0 3mm}.note{background:#fff6e0;border-left:1.2mm solid #d39b1c;padding:2.5mm 4mm;margin:3mm 0;font-size:9.5pt}
table{border-collapse:collapse;width:100%}td,th{border:.25mm solid #c9cfd9;padding:1.2mm 2mm;vertical-align:middle;text-align:left}th{background:#15213b;color:#fff;font-size:9pt}td.c,th.c{text-align:center}
.kv td:first-child{width:48mm;font-weight:600;background:#f6f8fb}.mail{border:.3mm solid #c9cfd9;border-radius:2mm;padding:4mm 5mm;background:#fbfcfe;white-space:pre-wrap;font-size:9.6pt}
.pb{page-break-before:always}.small{font-size:8.5pt;color:#5d6678}ul{margin:1mm 0 1mm 5mm;padding:0}'''
MAIL="""Predmet: Upit za ponudu: samoljepljive naljepnice za bočice 45 x 20 mm, 7 dizajna, 300 kom – HELVERA

Poštovani,

molimo Vas za ponudu za izradu samoljepljivih naljepnica za staklene bočice za naš brend HELVERA. Fajlovi za štampu su gotovi i u prilogu.

- dimenzija: 45 x 20 mm, pravougaone, izrezane na mjeru (na arku ili u roli)
- ukupno 300 komada u 7 dizajna:
  HCG 100, GHK-Cu 50, Tirzepatide 50, Retatrutide 30, BPC-157 25, Semaglutide 25, NAD+ 20
- materijal: bijela mat vodootporna folija (PP ili PVC), štampa u punom koloru
- trajno ljepilo za staklo; bočica je staklena, promjer 16 mm, čuva se u frižideru (2–8 °C)
- fajlovi: PDF, jedna stranica po dizajnu, 45 x 20 mm + 1 mm viška za rez

Molimo cijenu s PDV-om, rok izrade i cijenu dostave do Cazina (77220). Ako Vam je drugačija podjela po dizajnima ili minimalna količina isplativija, slobodno predložite.

Kupac je fizičko lice, plaćanje unaprijed ili pouzećem.

Srdačan pozdrav,
Denis Vukelić
HELVERA
peptidcentar@gmail.com"""
html=f'''<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>{CSS}</style></head><body>
<h1>Upit za naljepnice HELVERA – 300 kom</h1>
<p class="sub">Pregled za odobrenje prije slanja · 3.12.2026</p>
<h2>1. Kome šaljemo</h2>
<table><tr><th>Firma</th><th>Grad</th><th>E-mail</th><th>Napomena</th></tr>
<tr><td><b>Optigraf</b></td><td>Sarajevo</td><td>optigraf@hotmail.com</td><td>već dali cijenu: PVC 0,06 KM + PDV/kom, min. 300 kom</td></tr>
<tr><td><b>Vizual</b></td><td>Sarajevo / B. Luka</td><td>kontakt@vizual.ba</td><td>specijalizovani za etikete; nisu odgovorili 6.11.</td></tr>
<tr><td><b>SonicStudio</b></td><td>Sarajevo</td><td>(provjeriti adresu na sajtu)</td><td>digitalna štampa etiketa, novi kontakt</td></tr>
<tr><td><b>Grafis</b></td><td>Cazin</td><td>info@grafis.ba</td><td>lokalni, bez dostave</td></tr></table>
<h2>2. Specifikacija</h2>
<table class="kv">
<tr><td>Dimenzija</td><td>45 × 20 mm, pravougaone, izrezane na mjeru</td></tr>
<tr><td>Ukupno</td><td><b>300 komada, 7 dizajna</b></td></tr>
<tr><td>Materijal</td><td>bijela mat vodootporna folija (PP ili PVC), pun kolor</td></tr>
<tr><td>Ljepilo</td><td>trajno, za staklo; otporno na frižider 2–8 °C</td></tr>
<tr><td>Bočica</td><td>staklena 2 ml, Ø 16 mm (obim ≈ 50 mm, naljepnica 45 mm ne preklapa)</td></tr>
<tr><td>Fajl</td><td>HELVERA_naljepnice_7dizajna_STAMPA.pdf – 7 stranica, 45 × 20 mm + 1 mm viška</td></tr>
</table>
<h2>3. Dizajni i količine</h2>
<table><tr><th class="c">#</th><th>Naljepnica (stvarna veličina)</th><th>Proizvod</th><th class="c">Kom</th><th class="c">Stranica</th></tr>{rows}
<tr><td></td><td></td><td><b>Ukupno</b></td><td class="c"><b>300</b></td><td></td></tr></table>
<div class="note"><b>Za provjeru:</b> pravilan naziv je <b>Retatrutide</b> (engleski/INN; na našem jeziku „retatrutid“). Doza na naljepnici je postavljena na <b>10 mg</b> i boja tirkizna – javi ako treba druga doza. Raspodjela: HCG 100, GHK-Cu 50 (bilo 10), Tirzepatide 50 (bilo 10), Retatrutide 30 (novo), BPC-157 25, Semaglutide 25, NAD+ 20.</div>
<div class="pb"></div>
<h2>4. Tekst maila koji šaljemo</h2>
<div class="mail">{MAIL}</div>
<p class="small">Prilog uz mail: HELVERA_naljepnice_7dizajna_STAMPA.pdf. Ništa nije poslano – čeka se tvoje odobrenje.</p>
</body></html>'''
open(os.path.join(HERE,"upit.html"),"w").write(html); print("ok")
