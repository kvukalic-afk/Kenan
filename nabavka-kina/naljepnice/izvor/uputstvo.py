import importlib.util, io, contextlib, os, math
HERE=os.path.dirname(os.path.abspath(__file__))
GEN=os.path.join(HERE,"../../dizajn-v4/izvor/gen.py")
spec=importlib.util.spec_from_file_location("g",GEN); g=importlib.util.module_from_spec(spec)
cwd=os.getcwd(); os.chdir(os.path.dirname(GEN))
with contextlib.redirect_stdout(io.StringIO()): spec.loader.exec_module(g)
os.chdir(cwd)
NAVY=g.NAVY
from plan import SHEETS, NEED, printed
def lab_inner(p):
    s=g.label(*p,bleed=0); return s[s.index('>')+1:s.rindex('</svg>')]
def lab_svg(p,w_mm,extra=""):
    h=w_mm*20/45
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w_mm}mm" height="{h}mm" viewBox="0 0 45 20" style="display:block">{lab_inner(p)}<rect x="0.03" y="0.03" width="44.94" height="19.94" fill="none" stroke="#b9c0cc" stroke-width="0.06"/>{extra}</svg>'
prods=g.prods
names_bs={"Lyophilized peptide":"liofilizirani peptid","Lyophilized powder":"liofilizirani prah"}
colname=["plava","bakarna","zelena","bordo","ljubičasta","zlatna"]

# --- diagram 1: anatomy (label scaled 3x with callouts)
p0=prods[0]
call=[(3.3,10,"1","Obojena traka s natpisom HELVERA (boja se razlikuje po proizvodu)","t",3.3),
      (12,4.3,"2","Logo i ime brenda HELVERA","t",12),
      (36,6,"6","Polja LOT i EXP: popuniti vodootpornim flomasterom","t",36),
      (22,9.5,"3","Naziv proizvoda (najveći tekst)","t",24),
      (12,13.2,"4","Doza (u boji proizvoda) + oblik","b",12),
      (28,17.3,"5","FOR RESEARCH USE ONLY · STORE AT 2–8 °C","b",28)]
OY=7
def cdot(x,y,n): return f'<circle cx="{x}" cy="{y}" r="1.5" fill="#c8322f"/><text x="{x}" y="{y+0.62}" font-family="Inter" font-size="1.8" font-weight="700" fill="#fff" text-anchor="middle">{n}</text>'
dots=""
for x,y,n,_,side,nx in call:
    ny=2 if side=="t" else OY+20+5
    dots+=f'<line x1="{nx}" y1="{ny}" x2="{x}" y2="{y+OY}" stroke="#c8322f" stroke-width="0.15"/><circle cx="{x}" cy="{y+OY}" r="0.45" fill="#c8322f"/>'+cdot(nx,ny,n)
anat=f'<svg xmlns="http://www.w3.org/2000/svg" width="99mm" height="{34*2.2}mm" viewBox="0 0 45 34" style="display:block;overflow:visible"><svg x="0" y="{OY}" width="45" height="20" viewBox="0 0 45 20">{lab_inner(p0)}</svg><rect x="0" y="{OY}" width="45" height="20" fill="none" stroke="#b9c0cc" stroke-width="0.06"/>{dots}</svg>'
anat_list="".join(f'<li><b class="num">{n}</b>{txt}</li>' for _,_,n,txt,_,_ in sorted(call,key=lambda c:c[2]))

# --- diagram 2: vial + label placement
C=math.pi*16
vial=f'''<svg xmlns="http://www.w3.org/2000/svg" width="170mm" height="74mm" viewBox="0 0 170 74" font-family="Inter">
<defs><marker id="a" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0,0 L6,3 L0,6 z" fill="#333"/></marker></defs>
<g transform="translate(14,6) scale(1.55)">
 <rect x="0" y="12.5" width="16" height="25" rx="1.4" fill="#eef3f8" stroke="#6b7a90" stroke-width="0.3"/>
 <path d="M1.2,12.6 Q2,8.6 4.2,8.2 L11.8,8.2 Q14,8.6 14.8,12.6" fill="#eef3f8" stroke="#6b7a90" stroke-width="0.3"/>
 <rect x="3.2" y="3.6" width="9.6" height="4.8" rx="0.6" fill="#b8bec8" stroke="#6b7a90" stroke-width="0.3"/>
 <rect x="2.8" y="1.2" width="10.4" height="2.6" rx="0.8" fill="#9aa4b4" stroke="#6b7a90" stroke-width="0.3"/>
 <rect x="0" y="14.8" width="16" height="20" fill="#ffffff" stroke="{NAVY}" stroke-width="0.35"/>
 <rect x="0" y="14.8" width="2.4" height="20" fill="{p0[3]}"/>
 <text x="9" y="25" font-size="2.6" font-weight="700" fill="{NAVY}" text-anchor="middle">BPC-157</text>
 <line x1="19" y1="14.8" x2="19" y2="34.8" stroke="#333" stroke-width="0.2" marker-start="url(#a)" marker-end="url(#a)"/>
 <text x="20" y="25.6" font-size="2.2" fill="#333">20 mm</text>
 <line x1="19" y1="35" x2="19" y2="37.5" stroke="#c8322f" stroke-width="0.2"/>
 <text x="20" y="37.4" font-size="1.9" fill="#c8322f">2–3 mm od dna</text>
 <line x1="-3" y1="1.2" x2="-3" y2="37.5" stroke="#333" stroke-width="0.2" marker-start="url(#a)" marker-end="url(#a)"/>
 <text x="-4" y="20" font-size="2" fill="#333" transform="rotate(-90 -4 20)" text-anchor="middle">35–38 mm s kapicom</text>
 <line x1="0" y1="40" x2="16" y2="40" stroke="#333" stroke-width="0.2" marker-start="url(#a)" marker-end="url(#a)"/>
 <text x="8" y="43" font-size="2" fill="#333" text-anchor="middle">Ø 16 mm</text>
</g>
<g transform="translate(70,14)">
 <text x="0" y="0" font-size="3.4" font-weight="700" fill="{NAVY}">Naljepnica „razmotana“ oko bočice</text>
 <rect x="0" y="6" width="{C*1.75:.2f}" height="{20*1.75}" fill="#eef3f8" stroke="#6b7a90" stroke-width="0.3" stroke-dasharray="1 0.8"/>
 <svg x="0" y="6" width="{45*1.75}" height="{20*1.75}" viewBox="0 0 45 20">{lab_inner(p0)}</svg>
 <line x1="0" y1="{6+35+4}" x2="{45*1.75}" y2="{6+35+4}" stroke="#333" stroke-width="0.25" marker-start="url(#a)" marker-end="url(#a)"/>
 <text x="{45*1.75/2}" y="{6+35+8.5}" font-size="3" fill="#333" text-anchor="middle">45 mm naljepnica</text>
 <line x1="{45*1.75}" y1="2.5" x2="{C*1.75}" y2="2.5" stroke="#c8322f" stroke-width="0.25" marker-start="url(#a)" marker-end="url(#a)"/>
 <text x="{C*1.75}" y="-2" font-size="2.6" fill="#c8322f" text-anchor="end">≈ 5 mm razmak</text>
 <line x1="0" y1="{6+35+12}" x2="{C*1.75}" y2="{6+35+12}" stroke="#333" stroke-width="0.25" marker-start="url(#a)" marker-end="url(#a)"/>
 <text x="{C*1.75/2}" y="{6+35+16.5}" font-size="3" fill="#333" text-anchor="middle">obim bočice ≈ 50,3 mm (π × 16)</text>
</g></svg>'''

# --- diagram 3: A4 layout
LW,LH,CO,RO=45,20,4,13; X0=(210-CO*LW)/2; Y0=(297-RO*LH)/2
def sheet_svg(si,sheet):
    out=[]
    for c,pi in enumerate(sheet):
        for r in range(RO):
            fill="#ffffff" if pi is None else prods[pi][3]
            op="1" if pi is None else ("0.85" if r%2==0 else "0.65")
            out.append(f'<rect x="{X0+c*LW}" y="{Y0+r*LH}" width="{LW}" height="{LH}" fill="{fill}" fill-opacity="{op}" stroke="#fff" stroke-width="0.8"/>')
        nm="prazno" if pi is None else ["BPC","GHK","Sema","HCG","Tirz","NAD+"][pi]
        out.append(f'<text x="{X0+c*LW+LW/2}" y="{Y0-4}" font-size="{11 if pi is not None else 9}" font-weight="700" text-anchor="middle" fill="{"#999" if pi is None else prods[pi][3]}">{nm}</text>')
        if pi is None: out.append(f'<rect x="{X0+c*LW}" y="{Y0}" width="{LW}" height="{RO*LH}" fill="none" stroke="#bbb" stroke-dasharray="4 3"/>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="54mm" height="80mm" viewBox="-6 -14 222 330" font-family="Inter">
<rect x="0" y="0" width="210" height="297" fill="#fff" stroke="#333" stroke-width="1"/>{"".join(out)}
<text x="105" y="312" font-size="13" font-weight="700" text-anchor="middle" fill="#15213b">ARAK {si+1}</text></svg>'''
a4="".join(f'<div style="text-align:center">{sheet_svg(i,sh)}</div>' for i,sh in enumerate(SHEETS))

# --- 6 designs table
rows=""
def where(i):
    w=[f"arak {si+1}" + ("" if sh.count(i)==4 else f", kol. {', '.join(str(c+1) for c,p in enumerate(sh) if p==i)}") for si,sh in enumerate(SHEETS) if i in sh]
    return "<br>".join(w)
order=[3,0,1,2,4,5]
for i in order:
    p=prods[i]
    rows+=f'''<tr><td class="c">{order.index(i)+1}</td><td>{lab_svg(p,45)}</td><td><b>{p[0]}</b><br>{p[1]} · {names_bs.get(p[2],p[2])}<br><span class="sw" style="background:{p[3]}"></span>{colname[i]} ({p[3]})</td><td class="c">{where(i)}</td><td class="c"><b>{NEED[i]}</b></td><td class="c">{printed(i)}<br><span class="small">(+{printed(i)-NEED[i]} rezerva)</span></td></tr>'''

CSS='''@page{size:A4;margin:14mm 15mm 14mm 15mm}*{box-sizing:border-box}body{font-family:Inter,Arial,sans-serif;color:#1c2333;font-size:10pt;line-height:1.45;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{font-family:'Space Grotesk',Inter;font-size:21pt;color:#15213b;margin:0 0 1mm}h2{font-family:'Space Grotesk',Inter;font-size:13pt;color:#15213b;margin:6mm 0 2mm;padding-bottom:1mm;border-bottom:0.4mm solid #15213b}
.sub{color:#5d6678;margin:0 0 4mm}.box{background:#f1f4f9;border-left:1.2mm solid #15213b;padding:3mm 4mm;margin:3mm 0}.warn{background:#fdf1ef;border-left-color:#c8322f}
table{border-collapse:collapse;width:100%;margin:2mm 0}td,th{border:0.25mm solid #c9cfd9;padding:1.2mm 2mm;vertical-align:middle;text-align:left}th{background:#15213b;color:#fff;font-weight:600;font-size:9pt}td.c,th.c{text-align:center}
.sw{display:inline-block;width:3mm;height:3mm;border-radius:0.6mm;margin-right:1.5mm;vertical-align:-0.4mm}
.num{display:inline-block;width:5mm;height:5mm;border-radius:50%;background:#c8322f;color:#fff;text-align:center;font-size:8pt;line-height:5mm;margin-right:2mm}
ul.anat{list-style:none;padding:0;margin:2mm 0}ul.anat li{margin:1mm 0}
ol li{margin:1.2mm 0}.pb{page-break-before:always}.flex{display:flex;gap:6mm;align-items:flex-start}
.kv td:first-child{width:52mm;font-weight:600;background:#f6f8fb}.check li{list-style:"☐  ";margin:1mm 0}.small{font-size:8.5pt;color:#5d6678}'''
FONTS='<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">'

html=f'''<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>{CSS}</style></head><body>
<h1>HELVERA naljepnice za bočice</h1>
<p class="sub">Uputstvo za izradu na inkjet printeru: mjere, dizajni, količine, materijal i postupak</p>

<h2>1. Ukratko</h2>
<table class="kv">
<tr><td>Veličina naljepnice</td><td><b>45 × 20 mm</b> (širina × visina), pravougaona, uglovi ravni</td></tr>
<tr><td>Broj dizajna</td><td><b>6</b>: jedan po proizvodu (BPC-157, GHK-Cu, Semaglutide, HCG, Tirzepatide, NAD+)</td></tr>
<tr><td>Potrebno</td><td><b>100 naljepnica</b> = 100 bočica: <b>HCG 50</b>, BPC-157 10, GHK-Cu 10, Semaglutide 10, Tirzepatide 10, NAD+ 10</td></tr>
<tr><td>Štampa</td><td><b>3 A4 arka</b> (+1 arak za probu). Na arku je 4 kolone × 13 naljepnica, a <b>svaka kolona je jedan proizvod</b>.</td></tr>
<tr><td>Fajl za štampu</td><td><b>HELVERA_naljepnice_A4_inkjet_100kom.pdf</b>: 3 stranice = 3 arka, štampaju se sve</td></tr>
<tr><td>Materijal</td><td>bijela mat <b>vodootporna inkjet folija</b> A4 + prozirna mat <b>zaštitna folija</b> preko</td></tr>
<tr><td>Bočica</td><td>staklena 2 ml, <b>Ø 16 mm</b>, visina 35–38 mm s kapicom, čuva se u frižideru (2–8 °C)</td></tr>
</table>

<h2>2. Gdje ide naljepnica na bočici</h2>
{vial}
<ul>
<li>Naljepnica se lijepi <b>vodoravno oko bočice</b>, 2–3 mm iznad dna, cijela na ravnom dijelu stakla. Ne smije prelaziti na „rame“ bočice ispod kapice.</li>
<li>Obim bočice je ≈ 50 mm, a naljepnica 45 mm, pa <b>ostaje ≈ 5 mm razmaka straga</b>. Krajevi se ne preklapaju; tako je i zamišljeno.</li>
<li>Obojena traka s natpisom HELVERA je lijevi kraj naljepnice. Kad se bočica gleda sprijeda, vide se naziv i doza.</li>
</ul>

<div class="pb"></div>
<h2>3. Kako izgleda naljepnica (uvećano)</h2>
<div class="flex"><div>{anat}</div><div style="flex:1"><ul class="anat">{anat_list}</ul><p class="small" style="margin:1mm 0 0">Dizajn je isti na svih 6 naljepnica. Razlikuju se samo <b>naziv, doza i boja trake</b>. Dizajn se ne mijenja; štampa se gotov PDF.</p></div></div>

<h2>4. Šest dizajna (stvarna veličina) i količine</h2>
<table><tr><th class="c">#</th><th>Naljepnica 45 × 20 mm</th><th>Proizvod</th><th class="c">Gdje je</th><th class="c">Treba</th><th class="c">Odštampa se</th></tr>{rows}</table>
<p class="small">Ukupno treba <b>100 naljepnica</b>: HCG 50, a svaki od ostalih 5 proizvoda po 10. Svaki proizvod ima i nekoliko rezervnih naljepnica za greške pri rezanju i lijepljenju. Višak sačuvaj za sljedeću seriju.</p>

<div class="pb"></div>
<h2>5. Raspored na 3 A4 arka</h2>
<div class="flex" style="justify-content:space-between">{a4}</div>
<div>
<ul>
<li><b>Arak 1:</b> 52 × HCG (sve 4 kolone). <b>Arak 2:</b> BPC-157, GHK-Cu, Semaglutide i Tirzepatide, po jedna kolona (13 kom). <b>Arak 3:</b> NAD+ i još jedna kolona HCG; desna polovina ostaje prazna.</li>
<li>Naljepnice se <b>dodiruju bez razmaka</b>, pa se režu ravnim rezovima od ruba do ruba arka.</li>
<li>Mjere: naljepnica 45 × 20 mm, rubovi lijevo i desno 15 mm, gore i dolje 18,5 mm. Kućni printer to može odštampati bez gubitka.</li>
<li>Na rubovima su <b>oznake za rez</b> (kratke crne crtice).</li>
<li>Na dnu je <b>kontrolna linija od 50 mm</b>. Poslije štampe se izmjeri lenjirom: mora biti tačno 50 mm. Ako nije, printer je smanjio ili povećao stranicu.</li>
<li>Iznad svake kolone piše koji je proizvod, a na dnu je broj arka.</li>
</ul></div>

<h2>6. Šta kupiti</h2>
<table><tr><th>Materijal</th><th>Zašto</th><th class="c">Količina</th></tr>
<tr><td><b>Bijela mat vodootporna inkjet folija A4</b> (engl. „printable vinyl“ ili „waterproof inkjet sticker paper“), cijeli arak bez izreza</td><td>papirna naljepnica se u frižideru razmoči, a folija ne</td><td class="c">5 araka</td></tr>
<tr><td><b>Prozirna samoljepljiva mat folija A4</b> („cold laminating film“, mat)</td><td>štiti tintu od vode, vlage i grebanja; daje mat premium izgled</td><td class="c">5 araka</td></tr>
<tr><td><b>Rezač papira (giljotina)</b> ili metalni lenjir + skalpel + podloga za rezanje</td><td>za ravne, precizne rezove po oznakama</td><td class="c">1</td></tr>
<tr><td>Alkohol (izopropil ili medicinski) + krpica bez dlačica</td><td>čišćenje bočica prije lijepljenja</td><td class="c">1</td></tr>
<tr><td>Tanki vodootporni flomaster (npr. permanent 0,4 mm)</td><td>upis LOT i EXP</td><td class="c">1</td></tr>
</table>
<p class="small">Treba 3 arka za štampu, 1 za probu i 1 rezervni. Ako se prodaje samo u pakovanju od 10 ili 20 araka, uzmi najmanje. Prije kupovine provjeriti u uputstvu printera da prima foliju te debljine (obično do ~250 g/m², kroz zadnji ulaz ako ga ima).</p>

<div class="pb"></div>
<h2>7. Postavke printera</h2>
<table class="kv">
<tr><td>Veličina / razmjer</td><td><b>100 % (stvarna veličina)</b>. NIKAKO „Fit to page“ ni „Prilagodi stranici“</td></tr>
<tr><td>Papir</td><td>A4, vrsta: „Matte Photo“ / „Premium Matte“ (ili ono što proizvođač folije preporučuje)</td></tr>
<tr><td>Kvalitet</td><td>najviši („High“ / „Best“), bez štednje tinte</td></tr>
<tr><td>Boja</td><td>u boji (ne crno-bijelo), bez dodatnih „poboljšanja“ fotografije</td></tr>
<tr><td>Strana za štampu</td><td>na bijelu mat stranu folije (ne na zaštitni papir straga)</td></tr>
<tr><td>Koje stranice</td><td>sve 3 stranice (prvo samo stranicu 2 za probu)</td></tr>
</table>

<h2>8. Postupak, korak po korak</h2>
<ol>
<li><b>Proba:</b> odštampaj stranicu 2 (ima 4 različita proizvoda). Izmjeri kontrolnu liniju (mora biti 50 mm) i jednu naljepnicu (45 × 20 mm). Provjeri da je najsitniji tekst čitljiv.</li>
<li><b>Štampa:</b> odštampaj sva 3 arka. Na dnu svakog piše „ARAK 1/2/3“.</li>
<li><b>Sušenje:</b> araci se suše <b>najmanje nekoliko sati, najbolje preko noći</b>, položeni ravno. Mokra tinta se razmaže pod folijom.</li>
<li><b>Zaštitna folija:</b> prozirnu mat foliju zalijepi preko cijelog arka. Kreni polako od jednog ruba i istiskuj zrak lenjirom ili plastičnom karticom, bez mjehurića.</li>
<li><b>Rezanje:</b> prvo uzdužno po oznakama gore i dolje, pa se dobiju trake. <b>Svaka traka je jedan proizvod</b> (13 kom), pa trake odmah razvrstaj. Zatim svaku traku reži poprečno po oznakama sa strane. Odbaci bijele rubove.</li>
<li><b>Priprema bočice:</b> bočica mora biti <b>na sobnoj temperaturi, čista i potpuno suha</b>. Prebriši alkoholom i pusti da ishlapi. Ne lijepiti na hladnu ili orošenu bočicu.</li>
<li><b>Lijepljenje:</b> skini zaštitni papir. Postavi naljepnicu ravno, 2–3 mm iznad dna, obojenom trakom lijevo, pa je zarolaj oko bočice i čvrsto pritisni prstom cijelom dužinom. Razmak od ≈ 5 mm ostaje straga.</li>
<li><b>LOT i EXP:</b> upiši vodootpornim flomasterom i pusti da se osuši.</li>
<li><b>Odmor:</b> bočice ostavi <b>24 h na sobnoj temperaturi</b> prije frižidera, da ljepilo dobro „uhvati“.</li>
</ol>

<div class="pb"></div>
<h2>9. Test kvaliteta (uraditi na prvoj bočici)</h2>
<div class="box">Bočicu s naljepnicom drži 24 h u frižideru, izvadi je i pusti da se orosi. Zatim je prebriši mokrom krpom i malo alkoholom.
Ako se ništa ne razmaže, ne izblijedi i ne odlijepi na rubovima, kvalitet je dobar i može se raditi cijela serija.</div>
<div class="box warn"><b>Važno:</b> Canon Pixma i HP printeri uglavnom imaju tintu koja se topi u vodi, pa je zaštitna folija tada <b>obavezna</b>. Epson s pigmentnom tintom je otporniji, ali i tu folija pomaže. Ako je na probi najsitniji tekst mutan, javi da ga povećamo.</div>

<h2>10. Kontrolna lista</h2>
<ul class="check">
<li>Kupljena vodootporna inkjet folija i prozirna mat folija</li>
<li>Proba: kontrolna linija tačno 50 mm, naljepnica 45 × 20 mm</li>
<li>Odštampana sva 3 arka</li>
<li>Osušeno preko noći, pa plastificirano</li>
<li>Izrezano i razvrstano: HCG 50, ostalih 5 proizvoda po 10 (+ rezerva)</li>
<li>Bočice čiste i suhe, naljepnice zalijepljene 2–3 mm od dna, LOT/EXP upisani</li>
<li>24 h na sobnoj temperaturi, pa test u frižideru prošao</li>
</ul>
<p class="small">Fajlovi: HELVERA_naljepnice_A4_inkjet_100kom.pdf (za inkjet, 3 arka) · HELVERA_naljepnice_45x20_6dizajna_STAMPA.pdf (pojedinačne naljepnice s 1 mm dodatka za štampariju, ako se ikad bude štampalo vani).</p>
</body></html>'''
open(os.path.join(HERE,"uputstvo.html"),"w").write(html); print("ok")
