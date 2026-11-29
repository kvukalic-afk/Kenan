import importlib.util, io, contextlib, json, os
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path); m=importlib.util.module_from_spec(spec)
    cwd=os.getcwd(); os.chdir(os.path.dirname(path))
    with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(m)
    os.chdir(cwd); return m
g=load("g",os.path.abspath("../../dizajn-v4/izvor/gen.py"))
v5=load("v5",os.path.abspath("../../dizajn-v5/izvor/gen5.py"))
NAVY=v5.NAVY; SILVER=v5.SILVER; RED=g.RED; t=g.t
L,W,D=72,52,25
# panels for tuck box using v5 look (silver printed, no foil)
def front(L=72,W=52): return v5.lid_top("solid")
def near(L=72,D=25):
    return (f'<rect x="-3" y="-3" width="{L+6}" height="{D+6}" fill="{NAVY}"/>'+t(L/2,D/2+0.9,"H E L V E R A",2.8,SILVER,g.FONT_D,600,"middle",0.6)+
            f'<rect x="-3" y="{D-3.4}" width="{L+6}" height="6.4" fill="#cfd4dc"/><rect x="-3" y="{D-3.9}" width="{L+6}" height="0.5" fill="{RED}"/>')
def far(L=72,D=25):
    return (f'<rect x="-3" y="-3" width="{L+6}" height="{D+6}" fill="{NAVY}"/>'+t(L/2,D/2+0.6,"PREMIUM RESEARCH PEPTIDES",1.7,"#9aa6bd",g.FONT_B,500,"middle",0.7)+
            f'<rect x="-3" y="-3" width="{L+6}" height="6.4" fill="#cfd4dc"/><rect x="-3" y="3" width="{L+6}" height="0.5" fill="{RED}"/>')
g.front=front; g.side_near=near; g.side_far=far
g.back=lambda L=72,W=52: v5.base_bottom()
g.NAVY=NAVY
out={}
for k,(a,b) in {"print":(False,True),"proof":(True,True)}.items():
    s,pw,ph=g.dieline_svg(a,b); out[k]=s; out["size"]=[pw,ph]
# paper insert: top 70x50 with slot, 4 legs 12 mm (fold down), cut/crease
IW,IH,LEG=70,50,12
def insert_svg(lines=True, art=True):
    m=6; pw=IW+2*LEG+2*m; ph=IH+2*LEG+2*m
    ox,oy=m+LEG,m+LEG
    o=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{pw}mm" height="{ph}mm" viewBox="0 0 {pw} {ph}">']
    outline=[(0,0),(IW,0),(IW-1,0),(IW-1,-LEG),(1,-LEG),(1,0)]
    P=[(ox+1,oy-LEG),(ox+IW-1,oy-LEG),(ox+IW-1,oy),(ox+IW,oy),(ox+IW,oy+1),(ox+IW+LEG,oy+1),(ox+IW+LEG,oy+IH-1),(ox+IW,oy+IH-1),(ox+IW,oy+IH),(ox+IW-1,oy+IH),(ox+IW-1,oy+IH+LEG),(ox+1,oy+IH+LEG),(ox+1,oy+IH),(ox,oy+IH),(ox,oy+IH-1),(ox-LEG,oy+IH-1),(ox-LEG,oy+1),(ox,oy+1),(ox,oy),(ox+1,oy)]
    poly=" ".join(f"{x},{y}" for x,y in P)
    sx,sy,sw,sh=ox+IW/2-19.5,oy+IH/2-8.5,39,17
    if art:
        o.append(f'<polygon points="{poly}" fill="{NAVY}" stroke="{NAVY}" stroke-width="4"/>')
        o.append(g.waves(ox,oy+3,IW,IH-6,9,0.6,2,"#22335a",0.14,1))
        mk,mw=v5.mark(ox+4,oy+4,4.2,SILVER); o.append(mk)
        o.append(t(ox+IW-4,oy+IH-3.5,"HELVERA",2.2,SILVER,g.FONT_D,600,"end",0.6))
    if lines:
        o.append(f'<polygon points="{poly}" fill="none" stroke="#ff00ff" stroke-width="0.25"/>')
        o.append(f'<rect x="{sx}" y="{sy}" width="{sw}" height="{sh}" rx="3" fill="{"#fff" if not art else "#fff"}" stroke="#ff00ff" stroke-width="0.25"/>')
        o.append(f'<path d="M{ox+IW/2-6},{sy+sh} a6,6 0 0 0 12,0" fill="#fff" stroke="#ff00ff" stroke-width="0.25"/>')
        for x1,y1,x2,y2 in [(ox,oy,ox+IW,oy),(ox,oy+IH,ox+IW,oy+IH),(ox,oy,ox,oy+IH),(ox+IW,oy,ox+IW,oy+IH)]:
            o.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#00a651" stroke-width="0.3" stroke-dasharray="1.2 0.8"/>')
        o.append(t(m,ph-1.5,"HELVERA insert · paper board 350 g · top 70 × 50 mm, legs 12 mm fold down · slot 39 × 17 mm + finger notch · magenta = cut, green = crease",1.6,"#333"))
    else:
        o.append(f'<rect x="{sx}" y="{sy}" width="{sw}" height="{sh}" rx="3" fill="#fff"/>')
        o.append(f'<path d="M{ox+IW/2-6},{sy+sh} a6,6 0 0 0 12,0" fill="#fff"/>')
    o.append('</svg>'); return "".join(o),pw,ph
s,pw,ph=insert_svg(True,True); out["ins_proof"]=s; s,pw,ph=insert_svg(False,True); out["ins_print"]=s; out["ins_size"]=[pw,ph]
out["front_prev"]=v5.defs()+v5.lid_top("preview"); out["near"]=near(); out["end"]=g.end_panel().replace(g.NAVY,NAVY)
json.dump(out,open("art6.json","w")); print("ok",out["size"],out["ins_size"])
