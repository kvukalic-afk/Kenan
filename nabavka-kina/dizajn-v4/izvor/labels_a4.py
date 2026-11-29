import json, importlib.util
spec=importlib.util.spec_from_file_location("g","gen.py"); g=importlib.util.module_from_spec(spec)
import sys, io, contextlib
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(g)
LW,LH=45,20; COLS,ROWS=4,13
X0=(210-COLS*LW)/2; Y0=(297-ROWS*LH)/2
FONTS='<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">'
pages=[]
for p in g.prods:
    lab=g.label(*p,bleed=0)
    inner=lab[lab.index('>')+1:lab.rindex('</svg>')]
    cells=[]
    for r in range(ROWS):
        for c in range(COLS):
            x=X0+c*LW; y=Y0+r*LH
            cells.append(f'<svg x="{x}" y="{y}" width="{LW}" height="{LH}" viewBox="0 0 {LW} {LH}" overflow="hidden">{inner}</svg>')
    marks=[]
    for c in range(COLS+1):
        x=X0+c*LW
        marks+= [f'<line x1="{x}" y1="{Y0-9}" x2="{x}" y2="{Y0-3}"/>', f'<line x1="{x}" y1="{Y0+ROWS*LH+3}" x2="{x}" y2="{Y0+ROWS*LH+9}"/>']
    for r in range(ROWS+1):
        y=Y0+r*LH
        marks+= [f'<line x1="{X0-9}" y1="{y}" x2="{X0-3}" y2="{y}"/>', f'<line x1="{X0+COLS*LW+3}" y1="{y}" x2="{X0+COLS*LW+9}" y2="{y}"/>']
    info=(f'<text x="{X0}" y="{Y0-11}" font-family="Inter" font-size="2.6" fill="#333">HELVERA naljepnice 45 × 20 mm · {p[0]} {p[1]} · 52 kom · štampati u stvarnoj veličini (100 %, bez „Fit to page“)</text>'
          f'<line x1="{X0}" y1="{297-6}" x2="{X0+50}" y2="{297-6}" stroke="#000" stroke-width="0.3"/>'
          f'<text x="{X0+52}" y="{297-5.2}" font-family="Inter" font-size="2.4" fill="#333">kontrola: ova linija mora imati tačno 50 mm</text>')
    pages.append(f'<div class="pg"><svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">{"".join(cells)}<g stroke="#000" stroke-width="0.2">{"".join(marks)}</g>{info}</svg></div>')
html=f'<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>@page{{size:210mm 297mm;margin:0}}*{{margin:0;padding:0}}html,body{{overflow:hidden}}svg{{display:block}}.pg{{width:210mm;height:297mm;page-break-after:always;overflow:hidden}}</style></head><body>{"".join(pages)}</body></html>'
open("labels_a4.html","w").write(html); print("ok")
