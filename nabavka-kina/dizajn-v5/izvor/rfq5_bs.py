import json,base64
A=json.load(open("art5.json"))
mock=base64.b64encode(open("mockup5.png","rb").read()).decode()
def sv(inner,w,h): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{inner}</svg>'
eva=sv(A["eva"]+'<g font-family="Inter" font-size="2.2" fill="#333"><text x="34" y="-2" text-anchor="middle">68 mm</text><text x="70" y="25">49 mm</text><text x="34" y="54" text-anchor="middle">slot 39 × 17 mm, depth 9 mm · finger hole Ø12 · EVA 12 mm, black</text></g>',0,0).replace('viewBox="0 0 0 0"','viewBox="-2 -5 84 62"')
html=f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<style>@page{{size:A4;margin:9mm 11mm}}*{{box-sizing:border-box}}body{{font-family:Inter,Arial;color:#1b2333;font-size:8.3pt;line-height:1.35;margin:0}}
.top{{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1px solid #d9dde4;padding-bottom:2mm;margin-bottom:2.5mm}}
.brand{{font:700 13pt 'Space Grotesk';letter-spacing:3px}}.meta{{color:#5b6474;font-size:7.6pt;text-align:right}}
h1{{font:700 14.5pt 'Space Grotesk';margin:0 0 1mm}}h2{{font:700 8.8pt 'Space Grotesk';text-transform:uppercase;letter-spacing:1px;margin:2.6mm 0 1.4mm;padding-bottom:.8mm;border-bottom:1.4px solid #1b2333}}
p{{margin:.8mm 0}}img{{width:100%;display:block;border-radius:1.5mm}}svg{{width:100%;height:auto;display:block}}
table{{border-collapse:collapse;width:100%}}td,th{{padding:1mm 1.4mm;border-bottom:1px solid #e3e6eb;vertical-align:top;text-align:left}}td:first-child{{font-weight:600;width:27%}}
th{{background:#15213b;color:#fff;font-weight:600}}.two{{display:grid;grid-template-columns:1.25fr .75fr;gap:4mm;align-items:start}}.cap{{font-size:7pt;color:#5b6474;margin-top:.6mm}}
.prio{{background:#15213b;color:#fff;border-radius:1.5mm;padding:2mm 3mm;display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;margin:2mm 0}}.prio b{{display:block;font-size:8.6pt}}.prio span{{font-size:7.4pt;color:#c9d1e0}}
</style></head><body>
<div class="top"><div class="brand">HELVERA</div><div class="meta">RFQ-HV-005 · SAMO KUTIJA · Denis Vukelić · peptidcentar@gmail.com</div></div>
<h1>Upit za ponudu: premium kutija poklopac + dno za bočicu (JEDAN dizajn), 100 / 300 / 500 kom</h1>
<p>Samo kutija i umetak (bez naljepnica). Jedan dizajn za sve kutije. U prilogu su fajlovi za štampu: vanjska strana poklopca i dna (3 mm viška), maska za foliju i kontrolni prikaz s mjerama.</p>
<div class="prio"><div><b>1 · Premium izgled</b><span>Soft-touch + srebrna folija + crna EVA pjena</span></div><div><b>2 · Najniža ukupna cijena</b><span>S dostavom do Cazina</span></div><div><b>3 · Prvo uzorak</b><span>Probni primjerak prije serije</span></div></div>
<div class="two"><div><img src="data:image/png;base64,{mock}"><div class="cap">Prikaz dizajna (zatvorena kutija, unutrašnjost poklopca, otvorena kutija s umetkom)</div></div>
<div>{eva}<div class="cap">Crni EVA umetak za jednu bočicu 2 ml (Ø16 × 35–38 mm s čepom) koja leži</div></div></div>
<h2>1 · Specifikacija</h2>
<table><tr><td>Konstrukcija</td><td>Dvodijelna kutija poklopac + dno (poklopac preko dna). Zatvorena 72 × 52 × 25 mm; poklopac 72 × 52 × 20 mm; dno 68,5 × 49,5 × 25 mm (vidi se ~5 mm dna). Vaša najbliža standardna mjera je u redu (±3 mm).</td></tr>
<tr><td>Karton</td><td>Bijeli karton 350–400 g (ili Vaš čvrsti standard), unutra bijel.</td></tr>
<tr><td>Štampa</td><td>Poklopac: vani CMYK puna tamnoplava + iznutra CMYK. Dno: vani CMYK. Unutrašnjost dna bez štampe.</td></tr>
<tr><td>Dorada</td><td><b>Soft-touch (baršunasta) plastifikacija</b> vani na poklopcu i dnu + <b>srebrna folija</b> (toplotisak) samo na vrhu poklopca (krug, znak H i natpis HELVERA; vidi masku).</td></tr>
<tr><td>Umetak</td><td><b>Crna EVA pjena</b> oko 68 × 49 × 12 mm, ležište 39 × 17 mm (dubina 9 mm) za bočicu, rupa za prst Ø12 mm.</td></tr></table>
<h2>2 · Molimo cijenu za varijante</h2>
<table><tr><th>Varijanta</th><th>Opis</th><th>Količine</th></tr>
<tr><td>A · Cilj</td><td>Kao gore: sklopiva poklopac + dno, soft-touch, srebrna folija, crna EVA</td><td>100 / 300 / 500</td></tr>
<tr><td>B · Jeftinije</td><td>Ista kutija, mat plastifikacija, bez folije (logo štampan svijetlosivo), EVA ili kartonski umetak</td><td>100 / 300 / 500</td></tr>
<tr><td>C · Luksuz</td><td>Tvrda kutija (sivi karton obložen štampanim soft-touch papirom), srebrna folija, crna EVA</td><td>100 / 300 / 500</td></tr></table>
<h2>3 · Dostava i uslovi</h2>
<table><tr><td>Dostava</td><td>Kurirom do 77220 Cazin.</td></tr>
<tr><td>Također</td><td>Jednokratni troškovi (kliše za foliju, alat za EVA), cijena uzorka, rok izrade, fotografija slične kutije.</td></tr>
<tr><td>Plaćanje</td><td>Unaprijed, uplata na račun ili kartica. Kupac je fizičko lice.</td></tr></table>
<p class="cap">Prilozi: HELVERA_v5_kutija_STAMPA.pdf (štampa, 3 mm viška) · HELVERA_v5_FOLIJA_maska.pdf (crno = srebrna folija) · HELVERA_v5_kutija_KONTROLA.pdf (kontrola s mjerama). Molimo pošaljite svoj kroj za provjeru dizajna.</p>
</body></html>'''
open("rfq_v5_bs.html","w").write(html)
