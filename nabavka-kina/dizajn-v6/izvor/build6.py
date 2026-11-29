import json
A=json.load(open("art6.json"))
FONTS='<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">'
def page(body,css=""): return f'<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>*{{margin:0;padding:0;box-sizing:border-box}}svg{{display:block}}html,body{{overflow:hidden}}{css}</style></head><body>{body}</body></html>'
pw,ph=A["size"]; iw,ih=A["ins_size"]
for k in ["print","proof"]: open(f"box_{k}.html","w").write(page(A[k],f"@page{{size:{pw}mm {ph}mm;margin:0}}"))
for k in ["print","proof"]: open(f"ins_{k}.html","w").write(page(A["ins_"+k],f"@page{{size:{iw}mm {ih}mm;margin:0}}"))
s=7.0; ux,uy=0.92*s,0.30*s; vx,vy=-0.52*s,0.50*s; wx,wy=0,1.0*s; Ox,Oy=250,120
def M(a,b,c,d,e,f,inner): return f'<g transform="matrix({a:.4f},{b:.4f},{c:.4f},{d:.4f},{e:.2f},{f:.2f})">{inner}</g>'
def clip(w,h,inner,i): return f'<clipPath id="k{i}"><rect width="{w}" height="{h}"/></clipPath><g clip-path="url(#k{i})">{inner}</g>'
top=M(ux,uy,vx,vy,Ox,Oy,clip(72,52,A["front_prev"],1))
nx,ny=Ox+52*vx,Oy+52*vy
near=M(ux,uy,wx,wy,nx,ny,clip(72,25,A["near"]+'<rect width="72" height="25" fill="#000" opacity=".18"/>',2))
ex,ey=Ox+72*ux,Oy+72*uy
endf=M(wx,wy,vx,vy,ex,ey,clip(25,52,A["end"]+'<rect width="25" height="52" fill="#000" opacity=".32"/>',3))
ins=A["ins_print"]; ins=ins[ins.index('>')+1:ins.rindex('</svg>')]
openv=f'<g transform="translate(780,300) scale(3.4)"><rect x="-1" y="-1" width="108" height="88" fill="none"/>{ins}</g>'
vial='<g transform="translate(780,300) scale(3.4) translate(35.5,30.5)"><rect x="0" y="0" width="30" height="15" rx="3" fill="#dfe5ec"/><rect x="30" y="1.5" width="4" height="12" fill="#c9cfd8"/><rect x="34" y="0.5" width="4.5" height="14" rx="1" fill="#9aa1ad"/><rect x="4" y="0" width="22" height="15" fill="#fff"/><rect x="4" y="0" width="3.2" height="15" fill="#3e5f7e"/><text x="9" y="6" font-family="Space Grotesk" font-weight="700" font-size="2.8" fill="#14203a">BPC-157</text><text x="9" y="9.6" font-family="Inter" font-weight="700" font-size="2" fill="#3e5f7e">5 mg</text></g>'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="640" viewBox="0 0 1200 640"><defs><filter id="bl"><feGaussianBlur stdDeviation="16"/></filter></defs>
<ellipse cx="330" cy="580" rx="300" ry="34" fill="#000" opacity=".13" filter="url(#bl)"/>{near}{endf}{top}{openv}{vial}
<text x="40" y="625" font-family="Inter" font-size="15" fill="#4b5466">HELVERA v6 (jednostavna) · samosklopiva kutija 72 × 52 × 25 mm · mat plastifikacija · srebrno štampan logo · papirni umetak</text>
<text x="800" y="290" font-family="Inter" font-size="13" fill="#4b5466">papirni umetak (razvijen) s bočicom u ležištu</text></svg>'''
open("mockup6.html","w").write(page(svg,"body{background:linear-gradient(#f3f4f7,#dde1e8)}")); print("built")
