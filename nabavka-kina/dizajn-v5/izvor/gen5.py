import importlib.util, io, contextlib, json, math
spec=importlib.util.spec_from_file_location("g","../../dizajn-v4/izvor/gen.py"); g=importlib.util.module_from_spec(spec)
with contextlib.redirect_stdout(io.StringIO()):
    import os; cwd=os.getcwd(); os.chdir("../../dizajn-v4/izvor"); spec.loader.exec_module(g); os.chdir(cwd)
NAVY="#14203a"; TONE="#1d2c4e"; SILVER="#d9dee7"; MUTE="#9aa6bd"; RED=g.RED
FD,FB=g.FONT_D,g.FONT_B; t=g.t
FOIL_PREVIEW="url(#foilg)"
def defs(): return '<defs><linearGradient id="foilg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f5f8"/><stop offset=".4" stop-color="#aab1bd"/><stop offset=".55" stop-color="#ffffff"/><stop offset=".8" stop-color="#9aa1ad"/><stop offset="1" stop-color="#e6e9ee"/></linearGradient></defs>'
L,W,HL,HB=72,52,20,25
def mark(x,y,h,fill,red=RED):
    bw=h*0.2; gap=h*0.42
    return (f'<rect x="{x}" y="{y}" width="{bw}" height="{h}" fill="{fill}"/><rect x="{x+bw+gap}" y="{y}" width="{bw}" height="{h}" fill="{fill}"/>'
            f'<rect x="{x+bw}" y="{y+h/2-bw/2}" width="{gap}" height="{bw}" fill="{red}"/>'), 2*bw+gap
# ---- lid top: foil elements drawn via 'foil' fill; mode 'art' (print), 'foil' (mask), 'preview'
def lid_top(mode="preview"):
    f = FOIL_PREVIEW if mode=="preview" else ("#000" if mode=="foil" else ("#cfd4dc" if mode=="solid" else "none"))
    show_print = mode!="foil"
    cx,cy=L/2,W*0.42
    o=[]
    if show_print:
        o.append(f'<rect x="-3" y="-3" width="{L+6}" height="{W+6}" fill="{NAVY}"/>')
        o.append(g.rosette(cx,cy,26,9,16,9,TONE,0.16,1))
        o.append(g.rosette(cx,cy,20,7,12.5,7,"#22335a",0.14,1))
        o.append(f'<circle cx="{cx}" cy="{cy}" r="11" fill="{NAVY}"/>')
    # foil: ring + H bars + wordmark
    o.append(f'<circle cx="{cx}" cy="{cy}" r="10.2" fill="none" stroke="{f}" stroke-width="0.35"/>')
    m,mw=mark(cx-4.4,cy-5.5,11, f, RED if show_print else "none")
    o.append(m)
    if show_print: o.append(f'<rect x="{cx-23}" y="{cy+13}" width="46" height="9.5" fill="{NAVY}"/>')
    o.append(t(cx+0.9,cy+20.2,"HELVERA",7.2,f,FD,600,"middle",1.9))
    if show_print:
        o.append(f'<line x1="{cx-8}" y1="{cy+23.3}" x2="{cx+8}" y2="{cy+23.3}" stroke="{RED}" stroke-width="0.3"/>')
        o.append(t(cx+0.35,cy+26.6,"PREMIUM RESEARCH PEPTIDES",1.7,MUTE,FB,500,"middle",0.7))
    return "".join(o)
def lid_side_long(mode="preview"):
    if mode=="foil": return ""
    return (f'<rect x="-3" y="-3" width="{L+6}" height="{HL+6}" fill="{NAVY}"/>'+
            t(L/2,HL/2+0.9,"H E L V E R A",2.6,SILVER,FD,600,"middle",0.6))
def lid_side_short(mode="preview"):
    if mode=="foil": return ""
    m,mw=mark(W/2-1.6,HL/2-3,6,SILVER)
    return f'<rect x="-3" y="-3" width="{W+6}" height="{HL+6}" fill="{NAVY}"/>'+m
def lid_inside():
    m,mw=mark(L/2-2.5,13,8,SILVER)
    return (f'<rect x="-3" y="-3" width="{L+6}" height="{W+6}" fill="{TONE}"/>'+g.waves(0,4,L,W-8,16,0.9,2,"#2a3c66",0.14,1)+m+
            t(L/2,30,"HELVERA",4.2,SILVER,FD,600,"middle",1.2)+
            t(L/2,35.5,"Handle with care · Store at 2–8 °C",1.9,MUTE,FB,500,"middle",0.3)+
            t(L/2,39.2,"For laboratory research use only",1.6,MUTE,FB,400,"middle",0.3))
def base_bottom():
    return g.back(L,W).replace(g.NAVY,NAVY)
def base_side(lenx):
    return (f'<rect x="-3" y="-3" width="{lenx+6}" height="{HB+6}" fill="{NAVY}"/>'+
            f'<rect x="-3" y="{HB-4.4}" width="{lenx+6}" height="7.4" fill="{SILVER}"/>'+
            f'<rect x="-3" y="{HB-4.9}" width="{lenx+6}" height="0.5" fill="{RED}"/>')
def eva_insert():
    # 68 x 49 black EVA, 12 mm, slot 39 x 17 for vial lying flat, finger notch
    EW,EH=68,49
    return (f'<rect x="0" y="0" width="{EW}" height="{EH}" rx="1.5" fill="#111"/>'
            f'<rect x="{EW/2-19.5}" y="{EH/2-8.5}" width="39" height="17" rx="3" fill="#000" stroke="#555" stroke-width="0.3"/>'
            f'<circle cx="{EW/2}" cy="{EH/2+8.5}" r="6" fill="#000" stroke="#555" stroke-width="0.3"/>')
def flat(parts_mode="print"):
    # cross layouts: lid and base side by side, with 3 mm bleed areas and panel labels
    def P(art,x,y,w,h,rot=0):
        c=f'<clipPath id="c{abs(hash((x,y,w,h)))%99999}"><rect x="{x-3}" y="{y-3}" width="{w+6}" height="{h+6}"/></clipPath>'
        tr=f'translate({x},{y})' if rot==0 else f'translate({x+w},{y+h}) rotate(180)'
        cid=c.split('"')[1]
        return c+f'<g clip-path="url(#{cid})"><g transform="{tr}">{art}</g></g>'
    m=parts_mode
    o=[]
    # LID cross: top at (HL+6, HL+6)
    lx,ly=6+HL,10+HL
    o.append(P(lid_top("foil" if m=="foil" else "art" if m=="print" else "solid"),lx,ly,L,W))
    if m!="foil":
        o.append(P(lid_side_long(),lx,ly-HL,L,HL,180)); o.append(P(lid_side_long(),lx,ly+W,L,HL))
        o.append(f'<g transform="translate({lx},{ly}) rotate(90)">'+P(lid_side_short(),0,0,W,HL)+'</g>')
        o.append(f'<g transform="translate({lx+L},{ly+W}) rotate(-90)">'+P(lid_side_short(),0,0,W,HL)+'</g>')
        # base cross
        bx,by=lx+L+HL+HB+16,10+HB
        o.append(P(base_bottom(),bx,by,L,W))
        o.append(P(base_side(L),bx,by-HB,L,HB,180)); o.append(P(base_side(L),bx,by+W,L,HB))
        o.append(f'<g transform="translate({bx},{by}) rotate(90)">'+P(base_side(W),0,0,W,HB)+'</g>')
        o.append(f'<g transform="translate({bx+L},{by+W}) rotate(-90)">'+P(base_side(W),0,0,W,HB)+'</g>')
        if m=="proof":
            for (x,y,w,h) in [(lx,ly,L,W),(bx,by,L,W)]:
                o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="#00a651" stroke-width="0.3" stroke-dasharray="1.2 0.8"/>')
            o.append(t(lx,ly+W+HL+8,"LID (poklopac) 72 × 52 × 20 mm · outside · top + 4 sides",2.4,"#333"))
            o.append(t(bx,by+W+HB+8,"BASE (dno) 68.5 × 49.5 × 25 mm · outside · bottom + 4 sides",2.4,"#333"))
    else:
        o.append(t(lx,ly+W+HL+8,"FOIL MASK: black = silver hot foil (lid top only)",2.4,"#333"))
    pw=6+HL+L+HL+16+HB+L+HB+6; ph=10+max(W+2*HL,W+2*HB)+14
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{pw}mm" height="{ph}mm" viewBox="0 0 {pw} {ph}">{defs()}{"".join(o)}</svg>', pw, ph
out={}
for k in ["print","proof","foil"]:
    s,pw,ph=flat(k); out[k]=s; out["size"]=[pw,ph]
out["lid_preview"]=defs()+lid_top("preview"); out["lid_inside"]=lid_inside(); out["base_bottom"]=base_bottom()
out["lid_side"]=lid_side_long(); out["base_side"]=base_side(L); out["base_side_short"]=base_side(W); out["eva"]=eva_insert()
json.dump(out,open("art5.json","w")); print("ok",out["size"])
