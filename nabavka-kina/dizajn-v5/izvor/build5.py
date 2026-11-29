import json, base64
A=json.load(open("art5.json"))
FONTS='<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">'
def page(body,css=""): return f'<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>*{{margin:0;padding:0;box-sizing:border-box}}svg{{display:block}}html,body{{overflow:hidden}}{css}</style></head><body>{body}</body></html>'
pw,ph=A["size"]
for k in ["print","proof","foil"]:
    open(f"flat_{k}.html","w").write(page(A[k],f"@page{{size:{pw}mm {ph}mm;margin:0}}"))
s=7.0
ux,uy=0.92*s,0.30*s; vx,vy=-0.52*s,0.50*s; wx,wy=0,1.0*s
def M(a,b,c,d,e,f,inner): return f'<g transform="matrix({a:.4f},{b:.4f},{c:.4f},{d:.4f},{e:.2f},{f:.2f})">{inner}</g>'
def clip(w,h,inner,i): return f'<clipPath id="k{i}"><rect width="{w}" height="{h}"/></clipPath><g clip-path="url(#k{i})">{inner}</g>'
Ox,Oy=250,120
top=M(ux,uy,vx,vy,Ox,Oy,clip(72,52,A["lid_preview"],1))
nx,ny=Ox+52*vx,Oy+52*vy
near=M(ux,uy,wx,wy,nx,ny,clip(72,20,A["lid_side"]+'<rect width="72" height="20" fill="#000" opacity=".2"/>',2))
# base strip visible 5 mm, inset 1.75 mm
bx,by=nx+1.75*ux+(-1.5)*vx, ny+1.75*uy+(-1.5)*vy+20*s
strip=M(ux,uy,wx,wy,bx,by,clip(68.5,5,f'<g transform="translate(0,-20)">{A["base_side"]}</g><rect width="68.5" height="5" fill="#000" opacity=".12"/>',3))
ex,ey=Ox+72*ux,Oy+72*uy
endf=M(wx,wy,vx,vy,ex,ey,clip(20,52,'<rect x="-3" y="-3" width="30" height="60" fill="#14203a"/><rect width="20" height="52" fill="#000" opacity=".35"/>',4))
ebx,eby=ex+(-1.5)*vx-1.75*ux+20*wx, ey+(-1.5)*vy-1.75*uy+20*wy
endstrip=M(wx,wy,vx,vy,ebx,eby,clip(5,49.5,'<rect width="5" height="49.5" fill="#d9dee7"/><rect width="0.5" height="49.5" fill="#c8322f"/><rect width="5" height="49.5" fill="#000" opacity=".28"/>',5))
closed=f"""{strip}{endstrip}{near}{endf}{top}"""
# open view (2D top-down): lid inside + base with EVA + vial
lab=A.get("lab","")
open_view=f"""<g transform="translate(780,330) scale(5.0)">
<rect x="-2" y="-2" width="72" height="53" rx="1" fill="#14203a"/><rect x="0" y="0" width="68.5" height="49.5" fill="#0d1526"/>
<g transform="translate(0.25,0.25)">{A["eva"]}</g>
<g transform="translate(15.2,17.2)"><rect x="0" y="0" width="30" height="15" rx="3" fill="#dfe5ec"/><rect x="30" y="1.5" width="4" height="12" fill="#c9cfd8"/><rect x="34" y="0.5" width="4.5" height="14" rx="1" fill="#9aa1ad"/>
<rect x="4" y="0" width="22" height="15" fill="#fff"/><rect x="4" y="0" width="3.2" height="15" fill="#3e5f7e"/>
<text x="9" y="6" font-family="Space Grotesk" font-weight="700" font-size="2.8" fill="#14203a">BPC-157</text><text x="9" y="9.6" font-family="Inter" font-weight="700" font-size="2" fill="#3e5f7e">5 mg</text></g></g>
<g transform="translate(800,40) scale(3.9)">{clip(72,52,A["lid_inside"],9)}</g>"""
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="640" viewBox="0 0 1200 640">
<defs><filter id="bl"><feGaussianBlur stdDeviation="16"/></filter></defs>
<ellipse cx="330" cy="590" rx="300" ry="34" fill="#000" opacity=".13" filter="url(#bl)"/>{closed}{open_view}
<text x="40" y="625" font-family="Inter" font-size="15" fill="#4b5466">HELVERA v5 · poklopac + dno 72 × 52 × 25 mm · soft-touch · srebrna folija · crni EVA umetak (prikaz)</text>
<text x="800" y="270" font-family="Inter" font-size="13" fill="#4b5466">unutrašnjost poklopca (štampa)</text>
<text x="780" y="600" font-family="Inter" font-size="13" fill="#4b5466">otvoreno: crni EVA umetak + bočica</text></svg>'''
open("mockup5.html","w").write(page(svg,"body{background:linear-gradient(#f3f4f7,#dde1e8)}"))
print("built")
