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
<div class="top"><div class="brand">HELVERA</div><div class="meta">RFQ-HV-005 · BOX ONLY · Denis Vukelić · peptidcentar@gmail.com</div></div>
<h1>Quotation request: premium two-piece vial box (ONE design), 100 / 300 / 500 pcs</h1>
<p>Box and insert only (no labels). One design for all boxes. Print-ready files are attached: outside artwork (lid + base, 3 mm bleed), foil mask, and a proof with panel sizes.</p>
<div class="prio"><div><b>1 · Premium look</b><span>Soft-touch + silver foil + black EVA</span></div><div><b>2 · Lowest total price</b><span>Including shipping to Cazin, BiH</span></div><div><b>3 · Sample first</b><span>Pre-production sample before bulk</span></div></div>
<div class="two"><div><img src="data:image/png;base64,{mock}"><div class="cap">Design preview (closed box, lid inside, open box with insert)</div></div>
<div>{eva}<div class="cap">Black EVA insert for one 2 ml vial (Ø16 × 35–38 mm incl. cap) lying flat</div></div></div>
<h2>1 · Specification</h2>
<table><tr><td>Structure</td><td>Two-piece lid and base (lid over base). Closed 72 × 52 × 25 mm; lid 72 × 52 × 20 mm; base 68.5 × 49.5 × 25 mm (about 5 mm of the base stays visible). Your closest standard size is fine (±3 mm).</td></tr>
<tr><td>Board</td><td>Folding paper card 350–400 gsm (or your sturdy standard), white inside.</td></tr>
<tr><td>Print</td><td>Lid: outside CMYK full bleed (dark navy) + inside CMYK (lid inside print). Base: outside CMYK. Inside of base unprinted.</td></tr>
<tr><td>Finish</td><td><b>Soft-touch (velvet) lamination</b> on lid and base outside + <b>silver hot foil</b> on lid top only (logo ring, H mark, HELVERA word; see foil mask).</td></tr>
<tr><td>Insert</td><td><b>Black EVA</b>, about 68 × 49 × 12 mm, slot 39 × 17 mm (9 mm deep) for the vial lying flat, finger hole Ø12 mm.</td></tr></table>
<h2>2 · Please quote these options</h2>
<table><tr><th>Option</th><th>Description</th><th>Quantities</th></tr>
<tr><td>A · Target</td><td>As above: folding two-piece, soft-touch, silver foil, black EVA</td><td>100 / 300 / 500</td></tr>
<tr><td>B · Budget</td><td>Same box, matte lamination, no foil (logo printed light grey), black EVA or card insert</td><td>100 / 300 / 500</td></tr>
<tr><td>C · Upgrade</td><td>Rigid greyboard lid and base wrapped with printed soft-touch paper, silver foil, black EVA</td><td>100 / 300 / 500</td></tr></table>
<h2>3 · Shipping and terms</h2>
<table><tr><td>Delivery</td><td>To 77220 Cazin, Bosnia and Herzegovina (full address in the email; may be a remote area). Please quote air express (DHL/FedEx/UPS) and a cheaper option (EMS / DDP), with packed weight.</td></tr>
<tr><td>Also</td><td>One-time costs (foil die, EVA cutting die), sample cost, production time, photos of a similar box you made.</td></tr>
<tr><td>Payment</td><td>PayPal, card or bank transfer. The buyer is a private person.</td></tr></table>
<p class="cap">Files: HELVERA_v5_kutija_STAMPA.pdf (print, lid + base outside, 3 mm bleed) · HELVERA_v5_FOLIJA_maska.pdf (black = silver foil) · HELVERA_v5_kutija_KONTROLA.pdf (proof with panel sizes). Please send your dieline for the final artwork check.</p>
</body></html>'''
open("rfq_v5.html","w").write(html)
