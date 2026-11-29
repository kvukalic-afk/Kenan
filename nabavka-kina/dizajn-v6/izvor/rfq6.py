import base64
mock=base64.b64encode(open("mockup6.png","rb").read()).decode()
html=f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<style>@page{{size:A4;margin:10mm 12mm}}*{{box-sizing:border-box}}body{{font-family:Inter,Arial;color:#1b2333;font-size:8.8pt;line-height:1.4;margin:0}}
.top{{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1px solid #d9dde4;padding-bottom:2mm;margin-bottom:3mm}}
.brand{{font:700 13pt 'Space Grotesk';letter-spacing:3px}}.meta{{color:#5b6474;font-size:7.8pt;text-align:right}}
h1{{font:700 15pt 'Space Grotesk';margin:0 0 1.5mm}}h2{{font:700 9pt 'Space Grotesk';text-transform:uppercase;letter-spacing:1px;margin:3.5mm 0 1.6mm;padding-bottom:.8mm;border-bottom:1.4px solid #1b2333}}
img{{width:100%;display:block;border-radius:1.5mm}}table{{border-collapse:collapse;width:100%}}td{{padding:1.3mm 1.6mm;border-bottom:1px solid #e3e6eb;vertical-align:top}}td:first-child{{font-weight:600;width:28%}}.cap{{font-size:7.4pt;color:#5b6474;margin-top:1mm}}
</style></head><body>
<div class="top"><div class="brand">HELVERA</div><div class="meta">RFQ-HV-006 · jednostavna varijanta · Denis Vukelić · peptidcentar@gmail.com</div></div>
<h1>Upit za ponudu: jednostavna samosklopiva kutija s umetkom, 100 kom (JEDAN dizajn)</h1>
<p>Jednostavnija i jeftinija varijanta od premium kutije (RFQ-HV-005), ali s istim premium izgledom. Fajlovi za štampu i kroj su u prilogu.</p>
<img src="data:image/png;base64,{mock}"><div class="cap">Prikaz: zatvorena kutija i razvijeni papirni umetak s bočicom u ležištu</div>
<h2>Specifikacija</h2>
<table><tr><td>Kutija</td><td>Samosklopiva kutija s preklopima na krajevima (bez ljepljenja ili s jednim ljepljenim šavom), vanjske mjere <b>72 × 52 × 25 mm</b>. Vaša standardna samosklopiva kutija sličnih mjera je u redu.</td></tr>
<tr><td>Karton i štampa</td><td>Bijeli karton 300–350 g, CMYK štampa cijele vanjske strane (tamnoplava), unutra bez štampe.</td></tr>
<tr><td>Dorada</td><td><b>Mat plastifikacija</b> vanjske strane (soft-touch ako je moguće bez velike razlike u cijeni). Bez folije — logo je štampan srebrnosivo.</td></tr>
<tr><td>Umetak</td><td><b>Papirni umetak</b> od istog kartona: vrh 70 × 50 mm s ležištem 39 × 17 mm i polukrugom za prst, 4 nožice od 12 mm se savijaju prema dole (kroj u prilogu). Štampa tamnoplava 4/0 ili crni karton. <b>Može i plastični uložak</b> ako imate gotov za bočicu Ø16 mm.</td></tr>
<tr><td>Bočica</td><td>Staklena 2 ml, promjer 16 mm, visina 35–38 mm s čepom; leži u umetku.</td></tr>
<tr><td>Količina</td><td><b>100 kom</b> (informativno i 300 kom)</td></tr></table>
<h2>Molimo navedite</h2>
<table><tr><td>Cijena</td><td>Za 100 kom (kutija + umetak), sa svim troškovima pripreme i alata</td></tr>
<tr><td>Rok</td><td>Rok izrade i probni primjerak (ako je moguć)</td></tr>
<tr><td>Dostava</td><td>Do 77220 Cazin (ili lično preuzimanje)</td></tr>
<tr><td>Plaćanje</td><td>Unaprijed, uplata na račun ili kartica. Kupac je fizičko lice.</td></tr></table>
<p class="cap">Prilozi: HELVERA_v6_kutija_STAMPA.pdf (štampa, 3 mm viška) · HELVERA_v6_kutija_KROJ.pdf (rez i big) · HELVERA_v6_umetak_KROJ.pdf (umetak s krojem). Kroj je okviran — slobodno prilagodite svom standardnom kroju.</p>
</body></html>'''
open("rfq_v6_bs.html","w").write(html)
