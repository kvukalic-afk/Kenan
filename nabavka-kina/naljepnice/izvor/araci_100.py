import importlib.util, io, contextlib, os
HERE=os.path.dirname(os.path.abspath(__file__))
GEN=os.path.join(HERE,"../../dizajn-v4/izvor/gen.py")
spec=importlib.util.spec_from_file_location("g",GEN); g=importlib.util.module_from_spec(spec)
cwd=os.getcwd(); os.chdir(os.path.dirname(GEN))
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(g)
os.chdir(cwd)
from plan import SHEETS, ROWS
LW,LH,COLS=45,20,4
X0=(210-COLS*LW)/2; Y0=(297-ROWS*LH)/2
FONTS='<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">'
def inner(p):
    s=g.label(*p,bleed=0); return s[s.index('>')+1:s.rindex('</svg>')]
pages=[]
for si,sheet in enumerate(SHEETS):
    cells=[]; heads=[]
    for c,pi in enumerate(sheet):
        x=X0+c*LW
        if pi is None:
            heads.append(f'<text x="{x+LW/2}" y="{Y0-10.5}" font-family="Inter" font-size="2.6" fill="#999" text-anchor="middle">(prazno)</text>')
            continue
        p=g.prods[pi]; inn=inner(p)
        heads.append(f'<text x="{x+LW/2}" y="{Y0-10.5}" font-family="Inter" font-size="2.8" font-weight="700" fill="{p[3]}" text-anchor="middle">{p[0]} · 13 kom</text>')
        for r in range(ROWS):
            cells.append(f'<svg x="{x}" y="{Y0+r*LH}" width="{LW}" height="{LH}" viewBox="0 0 {LW} {LH}" overflow="hidden">{inn}</svg>')
    used=[c for c,pi in enumerate(sheet) if pi is not None]; ncol=max(used)+1
    marks=[]
    for c in range(ncol+1):
        x=X0+c*LW
        marks+=[f'<line x1="{x}" y1="{Y0-9}" x2="{x}" y2="{Y0-3}"/>',f'<line x1="{x}" y1="{Y0+ROWS*LH+3}" x2="{x}" y2="{Y0+ROWS*LH+9}"/>']
    for r in range(ROWS+1):
        y=Y0+r*LH
        marks+=[f'<line x1="{X0-9}" y1="{y}" x2="{X0-3}" y2="{y}"/>',f'<line x1="{X0+ncol*LW+3}" y1="{y}" x2="{X0+ncol*LW+9}" y2="{y}"/>']
    info=(f'<text x="{X0+COLS*LW}" y="{297-5.2}" font-family="Inter" font-size="2.6" font-weight="700" fill="#15213b" text-anchor="end">ARAK {si+1} od {len(SHEETS)} · štampati 100 % (bez „Fit to page“)</text>'
          f'<line x1="{X0}" y1="{297-6}" x2="{X0+50}" y2="{297-6}" stroke="#000" stroke-width="0.3"/>'
          f'<text x="{X0+52}" y="{297-5.2}" font-family="Inter" font-size="2.4" fill="#333">kontrola: ova linija mora imati tačno 50 mm</text>')
    pages.append(f'<div class="pg"><svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">{"".join(cells)}<g stroke="#000" stroke-width="0.2">{"".join(marks)}</g>{"".join(heads)}{info}</svg></div>')
html=f'<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>@page{{size:210mm 297mm;margin:0}}*{{margin:0;padding:0}}html,body{{overflow:hidden}}svg{{display:block}}.pg{{width:210mm;height:297mm;page-break-after:always;overflow:hidden}}</style></head><body>{"".join(pages)}</body></html>'
open(os.path.join(HERE,"araci_100.html"),"w").write(html); print("ok")
