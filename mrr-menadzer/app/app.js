'use strict';
/* ===================== MRR Menadžer v2 ===================== */
/* Stanje živi u bazi (db) ako postoji, a u localStorage kao rezerva. Sav tekst iz baze i od AI se escapuje prije prikaza. */
const KEYS=['dec','tasks','bp','fin','tests','sup','chk','ctry','opp','ai'];
const S={};KEYS.forEach(k=>S[k]={});
const LSK='mrr2',LST='mrr2t';
const UI={pb:'',auto:false,filt:'all',dfilt:'all',focus:'',reg:{q:'',n:'',lim:40},comp:{q:'',f:'',s:'v',d:-1},opp:{cl:"Men's drive & erections"}};
const VIEWS={},LIVE={},ACT={},AFTER={};
let DB=null,SMP=null,HAS_AI=null,RUN=null,RT='danas',TAB='',pendingRender=false;

const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,d=0)=>{if(v===''||v==null)return d;const n=parseFloat(String(v).replace(',','.'));return isFinite(n)?n:d;};
function fmt(n,d=1){if(!isFinite(n))return '—';const s=Math.abs(n).toFixed(d);const p=s.split('.');const i=p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.');return (n<0&&+s!==0?'−':'')+i+(p[1]?','+p[1]:'');}
const km=(n,d=0)=>fmt(n,d)+' KM';
const pc=(n,d=0)=>fmt(n,d)+'%';
const isHttps=u=>/^https:\/\//i.test(String(u||''));

/* ---------- lokalna rezerva ---------- */
function lsLoad(){try{const j=JSON.parse(localStorage.getItem(LSK)||'{}');KEYS.forEach(k=>{if(j[k]&&typeof j[k]==='object'&&!Array.isArray(j[k]))S[k]=j[k];});}catch(e){}}
function lsSave(){try{localStorage.setItem(LSK,JSON.stringify(S));}catch(e){}}

/* ---------- status sinhronizacije ---------- */
const SY={s:'wait',m:''};
/* traka „ne čuva se“: role = nalog nije vlasnik, grant = prikaz bez baze, revoked = veza prekinuta, local = bez baze (samo preglednik) */
const NOSAVE={on:false,why:'',hard:false};
const NS_TXT={
  role:['Ne čuva se: aplikacija nije otvorena tvojim vlasničkim nalogom.','Zato ne vidiš sačuvane podatke i ništa što klikneš se ne pamti. Otvori je na claude.ai prijavljen nalogom u kojem radiš sa Claudeom, na telefonu i na računaru.'],
  grant:['Ne čuva se: ovaj prikaz nema pristup bazi.','Otvori aplikaciju na claude.ai u pregledniku (Chrome ili Safari), prijavljen nalogom u kojem radiš sa Claudeom.'],
  revoked:['Veza s bazom je prekinuta.','Osvježi stranicu. Ono što si upisao poslije prekida nije sačuvano.'],
  local:['Čuva se samo u ovom pregledniku.','Nisi prijavljen na claude.ai ili baza nije dostupna. Prijavi se nalogom u kojem radiš sa Claudeom da bi se podaci čuvali i vidjeli na svakom uređaju.']
};
function nsBar(){const w=$('#nsbar'),b=$('#nsbox');if(!w||!b)return;const t=NOSAVE.on?NS_TXT[NOSAVE.why]:null;if(!t){w.hidden=true;b.textContent='';return;}b.className='nsbar'+(NOSAVE.why==='local'?' soft':'');b.innerHTML=ic('alert')+'<p><b>'+esc(t[0])+'</b> '+esc(t[1])+'</p>';w.hidden=false;}
function noSave(why,hard){if(NOSAVE.hard&&!hard)return;NOSAVE.on=true;NOSAVE.why=why;if(hard)NOSAVE.hard=true;nsBar();setSync(why==='local'?'local':'ro');}
function okSave(){if(NOSAVE.on&&!NOSAVE.hard){NOSAVE.on=false;NOSAVE.why='';nsBar();}}
/* odbijen upis ili prekinuta veza: true = prestani slati upise */
function dbStop(e,isWrite){const c=e&&e.code;
  if(isWrite&&(c==='invalid_argument'||c==='transform_error')){noSave('role',true);return true;}
  if(c==='not_granted'||c==='capability_disabled'||c==='capability_removed'){noSave('grant',true);return true;}
  if(c==='revoked'){noSave('revoked',true);return true;}
  return false;}
function setSync(s,m){if(NOSAVE.on&&NOSAVE.why!=='local'&&s!=='err')s='ro';SY.s=s;SY.m=m||'';const el=$('#sync');if(!el)return;const map={wait:['učitavam',''],local:['samo ovaj preglednik','wr'],ok:['sinhronizovano','ok'],save:['snimam…','wr'],err:['greška: klikni za ponovo','er'],ro:['ne čuva se','er']};const x=map[s]||map.wait;el.innerHTML='<i class="sd"></i><span>'+esc(x[0])+'</span>';el.className='sync '+x[1];el.title=m||x[0];el.setAttribute('aria-label','Sinhronizacija: '+x[0]+(m?'. '+m:''));}
function errMsg(e){const c=e&&e.code;const m={quota_exceeded:'Prekoračena kvota baze.',resource_exhausted:'Previše zahtjeva, pokušaj kasnije.',unavailable:'Baza trenutno nije dostupna.',revoked:'Pristup je povučen.',not_granted:'Baza nije odobrena.',invalid_argument:'Ovaj nalog nema pravo upisa ili je dokument prevelik.'};return (m[c]||(e&&e.message)||'Nepoznata greška')+(c?' ('+c+')':'');}

/* ---------- snimanje: jedan upis po dokumentu, tek poslije pauze ---------- */
const dirty=new Set(),inflight={},timers={};
const anyBusy=()=>dirty.size>0||Object.keys(inflight).some(k=>inflight[k]);
function sized(k){const o=JSON.parse(JSON.stringify(S[k]||{}));if(k==='ai'){const enc=new TextEncoder();let n=enc.encode(JSON.stringify(o)).length;if(n>230000){const ids=Object.keys(o).filter(i=>o[i]&&o[i].t).sort((a,b)=>o[a].t-o[b].t);while(n>230000&&ids.length){delete o[ids.shift()];n=enc.encode(JSON.stringify(o)).length;}S.ai=o;}}return o;}
function save(k){lsSave();if(!DB||NOSAVE.hard)return;dirty.add(k);clearTimeout(timers[k]);timers[k]=setTimeout(()=>flush(k),700);}
async function flush(k){
  if(!DB||!dirty.has(k)||NOSAVE.hard)return;
  if(inflight[k]){timers[k]=setTimeout(()=>flush(k),500);return;}
  dirty.delete(k);inflight[k]=true;setSync('save');
  try{await DB.doc('app/'+k).set(sized(k));inflight[k]=false;okSave();if(!anyBusy())setSync('ok');}
  catch(e){inflight[k]=false;dirty.add(k);if(dbStop(e,true)){toast(NS_TXT[NOSAVE.why][0]);return;}setSync('err',errMsg(e));toast('Snimanje nije uspjelo: '+errMsg(e));}
}
ACT.resync=()=>{if(NOSAVE.on){const w=$('#nsbar');if(w&&w.scrollIntoView)w.scrollIntoView({block:'nearest'});toast(NS_TXT[NOSAVE.why][0]);return;}if(!DB){toast('Podaci se čuvaju samo u ovom pregledniku.');return;}if(!dirty.size){toast('Sve je snimljeno.');return;}Array.from(dirty).forEach(k=>flush(k));};

const waitClaude=ms=>new Promise(res=>{const t0=Date.now();(function chk(){if(window.claude&&typeof window.claude.use==='function')return res(window.claude);if(Date.now()-t0>ms)return res(null);setTimeout(chk,100);})();});
async function initDB(){
  try{
    const cl=await waitClaude(3000);
    const p=cl?cl.use('db'):null;
    DB=await Promise.race([Promise.resolve(p),new Promise(r=>setTimeout(()=>r(null),10000))]);
  }catch(e){DB=null;}
  if(!DB){setSync('local');noSave('local');return;}
  setSync('wait');
  const tm=setTimeout(()=>{if(SY.s==='wait')setSync('local','Baza nije odgovorila.');},10000);
  KEYS.forEach(k=>{
    try{
      DB.doc('app/'+k).onSnapshot(snap=>{
        clearTimeout(tm);
        const md=snap.metadata||{};
        if(md.hasPendingWrites)return;
        if(dirty.has(k)||inflight[k])return;
        if(snap.exists){const d=snap.data();/* baza vraća zaključane (frozen) podatke: radi se na dubokoj kopiji */let cp={};try{cp=(d&&typeof d==='object')?JSON.parse(JSON.stringify(d)):{};}catch(e){cp={};}S[k]=cp;lsSave();if(!anyBusy())setSync('ok');scheduleRender();}
        else if(!md.fromCache){if(Object.keys(S[k]).length)save(k);if(!anyBusy())setSync('ok');}
      },err=>{clearTimeout(tm);if(dbStop(err,false))return;setSync('err',errMsg(err));});
    }catch(e){setSync('err',errMsg(e));}
  });
}

/* ko je otvorio aplikaciju: podaci app/* traže vlasnika ili urednika; odbijen upis ima zadnju riječ */
async function initRole(){
  try{
    if(!DB)return;
    const cl=await waitClaude(3000);if(!cl)return;
    const u=await Promise.race([Promise.resolve(cl.use('user')),new Promise(r=>setTimeout(()=>r(null),10000))]);
    if(!u)return;
    const r=await Promise.all([u.isOwner(),u.canEdit()]);
    if(r[0]!==true&&r[1]!==true)noSave('role',false);
  }catch(e){}
}

/* ---------- putanje u stanju ---------- */
function getp(path){const p=path.split('.');let o=S;for(const k of p){if(o==null)return undefined;o=o[k];}return o;}
function setp(path,val){const p=path.split('.');if(!KEYS.includes(p[0]))return;let o=S;for(let i=0;i<p.length-1;i++){const k=p[i];if(k==='__proto__'||k==='constructor')return;if(o[k]==null||typeof o[k]!=='object')o[k]=/^\d+$/.test(p[i+1])?[]:{};o=o[k];}const last=p[p.length-1];if(last==='__proto__'||last==='constructor')return;o[last]=val;save(p[0]);}
function delp(path){const p=path.split('.');let o=S;for(let i=0;i<p.length-1;i++){o=o&&o[p[i]];}if(o&&typeof o==='object'){if(Array.isArray(o))o.splice(+p[p.length-1],1);else delete o[p[p.length-1]];save(p[0]);}}

/* ---------- prikaz: raspored, ruta, događaji ---------- */
function typing(){const a=document.activeElement;return !!(a&&a.closest&&a.closest('#main')&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.type!=='checkbox'&&a.type!=='radio');}
function scheduleRender(){if(typing()){pendingRender=true;return;}if(!scheduleRender.t)scheduleRender.t=requestAnimationFrame(()=>{scheduleRender.t=0;render();});}
document.addEventListener('focusout',()=>{if(pendingRender)setTimeout(()=>{if(!typing()&&pendingRender){pendingRender=false;render();}},450);});

const TABS=[['danas','Danas'],['hitno','Hitno'],['odluke','Odluke'],['plan','Plan'],['prilike','Prilike'],['proizvod','Proizvod'],['shop','Shop'],['marketing','Marketing'],['finansije','Finansije'],['uskladjenost','Usklađenost'],['zemlje','Zemlje'],['konkurenti','Konkurenti'],['ai','Menadžer AI'],['izvori','Izvori']];
function curTab(){const h=(location.hash||'').replace(/^#/,'');return TABS.some(t=>t[0]===h)?h:'danas';}
function go(t){RT=t;try{if(location.hash!=='#'+t)location.hash=t;}catch(e){}render(true);}
window.addEventListener('hashchange',()=>{const t=curTab();if(t!==TAB){RT=t;render(true);}});

function bars(){$$('[data-w]').forEach(e=>{e.style.width=e.dataset.w+'%';});}
const NAVG=[['Upravljanje',['danas','hitno','odluke','plan']],['Posao',['prilike','proizvod','shop','marketing']],['Brojke i pravila',['finansije','uskladjenost']],['Tržište',['zemlje','konkurenti']],['Alati',['ai','izvori']]];
const TI={danas:'dash',hitno:'alert',odluke:'flag',plan:'plan',prilike:'target',proizvod:'pill',shop:'bag',marketing:'mega',finansije:'calc',uskladjenost:'shield',zemlje:'globe',konkurenti:'users',ai:'spark',izvori:'book'};
const TL={};TABS.forEach(t=>{TL[t[0]]=t[1];});
const ic=(n,c)=>`<svg class="ic${c?' '+c:''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const openDecs=()=>C.DEC.filter(d=>!decided(d.id));
function navBadge(k){let n=0,c='',w='';if(k==='odluke'){n=openDecs().length;w=' otvorenih';}else if(k==='plan'){n=allTasks().filter(isLate).length;c=' late';w=' kasni';}else if(k==='hitno'){n=incOpen().length;c=' late';w=' u toku';}return n?`<span class="nb${c}">${n}<span class="sr">${w}</span></span>`:'';}
function navLinks(){return NAVG.map(g=>`<div class="ng"><div class="ngt">${esc(g[0])}</div>${g[1].map(k=>`<a class="nl${k===RT?' on':''}" href="#${k}"${k===RT?' aria-current="page"':''}>${ic(TI[k])}<span>${esc(TL[k])}</span>${navBadge(k)}</a>`).join('')}</div>`).join('');}
function navDraw(){
  const h=navLinks();
  const nv=$('#nav');if(nv)nv.innerHTML=h;
  const sn=$('#sheetnav');if(sn)sn.innerHTML=h;
  const bn=$('#bnav');
  if(bn){const main=['danas','odluke','plan','finansije'];
    bn.innerHTML=main.map(k=>`<a class="bn${k===RT?' on':''}" href="#${k}"${k===RT?' aria-current="page"':''}><span class="ico">${ic(TI[k])}</span><span>${esc(TL[k])}</span>${navBadge(k)}</a>`).join('')+`<button type="button" class="bn${main.includes(RT)?'':' on'}" data-a="sheet" aria-haspopup="dialog"><span class="ico">${ic('more')}</span><span>Više</span></button>`;}
}
const dayLbl=n=>n<=30?'dan od 30':'dan, retention test do 75';
function ring(G,mini){
  const n=G.length,R=48,gap=n>1?9:0,seg=360/n;let p='';
  G.forEach((g,i)=>{const a0=(-90+i*seg+gap/2)*Math.PI/180,a1=(-90+(i+1)*seg-gap/2)*Math.PI/180;
    p+=`<path class="${g.ok?'on':'off'}" d="M${(60+R*Math.cos(a0)).toFixed(2)} ${(60+R*Math.sin(a0)).toFixed(2)}A${R} ${R} 0 0 1 ${(60+R*Math.cos(a1)).toFixed(2)} ${(60+R*Math.sin(a1)).toFixed(2)}"/>`;});
  const ok=G.filter(g=>g.ok).length;
  return `<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="Kapija za novac: ${ok} od ${n} uslova ispunjeno">${p}${mini?'':`<text class="rn" x="60" y="67">${ok}/${n}</text><text class="rl" x="60" y="85">uslova</text>`}</svg>`;
}
function vitalsDraw(){
  const el=$('#vitals');if(!el)return;
  const dn=dayNo(),G=gates(),gok=G.filter(g=>g.ok).length,sp=spentAll(),cap=capKM(),od=openDecs().length;
  el.innerHTML=
   `<a class="vit" href="#plan" title="${esc(dn<1?'Dana do starta':dayLbl(dn))}">${ic('clock')}<span><span class="l">${dn<1?'Start za':'Dan'}</span><b>${dn<1?(1-dn)+' d':(dn>75?String(dn):dn+'<i>/'+(dn<=30?30:75)+'</i>')}</b></span></a>`+
   `<a class="vit" href="#danas" title="Kapija za novac: ${gok} od ${G.length} uslova ispunjeno">${ring(G,true)}<span><span class="l">Kapija</span><b>${gok}<i>/${G.length}</i></b></span></a>`+
   `<a class="vit" href="#finansije" title="Potrošeno od limita (500 €)">${ic('calc')}<span><span class="l">Potrošeno</span><b>${km(sp)} <i class="hm">od ${km(cap)}</i></b></span></a>`+
   `<a class="vit" href="#odluke" title="Otvorene odluke">${ic('flag')}<span><span class="l">Odluke</span><b>${od}<i class="hm"> otvorenih</i></b></span></a>`;
}
function render(top){
  const t=RT;TAB=t;const y=window.scrollY;
  const m=$('#main');
  try{m.innerHTML=(VIEWS[t]||VIEWS.danas)();}catch(e){m.innerHTML='<div class="note bad"><b>Greška u prikazu.</b> '+esc(e&&e.message)+'</div>';}
  if(top)closeOv(true);
  navDraw();vitalsDraw();bars();
  try{document.title=(TL[t]||'Danas')+' · MRR Menadžer';}catch(e){}
  if(AFTER[t]){try{AFTER[t]();}catch(e){}}
  if(top&&UI.focus){const f=document.getElementById(UI.focus);UI.focus='';if(f){f.scrollIntoView({block:'start'});f.classList.add('flash');setTimeout(()=>f.classList.remove('flash'),1900);return;}}
  window.scrollTo(0,top?0:y);
  if(top)m.focus({preventScroll:true});
}

let tt;
function toast(m){const e=$('#toast');if(!e)return;e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),3200);}
async function copyText(t,msg){
  try{await navigator.clipboard.writeText(t);toast(msg||'Kopirano.');return;}catch(e){}
  try{const ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-999px;top:0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();toast(ok?(msg||'Kopirano.'):'Označi tekst i kopiraj ručno (Ctrl+C).');}
  catch(e){toast('Označi tekst i kopiraj ručno (Ctrl+C).');}
}

/* ---------- preklopi: meni „Više“ i pretraga (Ctrl K) ---------- */
const OV={el:null,prev:null},PAL={sel:0,items:[]};
function openOv(id){closeOv(true);const el=document.getElementById(id);if(!el)return false;OV.prev=document.activeElement;OV.el=el;el.hidden=false;document.body.classList.add('lock');return true;}
function closeOv(quiet){if(!OV.el)return;OV.el.hidden=true;OV.el=null;document.body.classList.remove('lock');const p=OV.prev;OV.prev=null;if(!quiet&&p&&p.focus&&document.contains(p)){try{p.focus({preventScroll:true});}catch(e){}}}
function trapTab(e){const f=$$('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])',OV.el).filter(x=>x.offsetParent!==null);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}
const isEditing=el=>!!(el&&(/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)||el.isContentEditable));
const nrm=s=>fold(String(s||'')).toLowerCase();
function gotoId(tab,id){UI.focus=id||'';go(tab);}
function palIndex(){
  const o=[];
  TABS.forEach(([k,l])=>o.push({g:'Odjeljci',t:l,s:(NAVG.find(g=>g[1].includes(k))||[''])[0],i:TI[k],h:l,run:()=>go(k)}));
  C.DEC.forEach(d=>o.push({g:'Odluke',t:d.t,s:decided(d.id)?'odlučeno: '+dlabel(d.id):'otvoreno',i:'flag',h:d.t+' '+d.q,run:()=>{UI.dfilt='all';gotoId('odluke','dec-'+d.id);}}));
  allTasks().forEach(t=>o.push({g:'Zadaci',t:t.x,s:(tst(t)==='done'?'gotovo':fdate(dueOf(t)))+' · '+({ti:'Ti',claude:'Claude'}[t.o]||'Zajedno'),i:'plan',h:t.x+' '+(t.n||''),run:()=>{UI.filt='all';gotoId('plan','task-'+t.id);}}));
  C.PB.forEach(p=>o.push({g:'Claude playbooki',t:p.n,s:p.d,i:'spark',h:p.n+' '+p.d,run:()=>{UI.pb=p.id;UI.auto=false;go('ai');}}));
  (C.HZ||[]).forEach(h=>o.push({g:'Hitno',t:h.t,s:h.sy,i:'alert',h:h.t+' '+h.sy+' '+(h.kw||'')+' hitno problem kriza',run:()=>{UI.hzOpen=h.k;gotoId('hitno','hz-'+h.k);}}));
  (C.TPL||[]).forEach(t=>o.push({g:'Šabloni poruka',t:t.t,s:t.w,i:'copy',h:t.t+' '+t.w+' sablon poruka tekst',run:()=>gotoId('hitno','tpl-'+t.id)}));
  o.push({g:'Radnje',t:'Unesi današnje brojke',s:'Dnevni unos: reklame, narudžbe, potvrde, isporuke, kurir',i:'plus',h:'dnevni unos brojke narudzbe potrosnja reklame kurir uplata',run:()=>{UI.day=ymd(new Date());UI.dayOpen=true;gotoId('danas','day-card');}});
  o.push({g:'Radnje',t:'Kopiraj stanje za Claudea',s:'Cijelo stanje sistema kao tekst za razgovor',i:'copy',h:'kopiraj stanje claude kontekst',run:()=>ACT.ctxcopy()});
  o.push({g:'Radnje',t:'Promijeni svijetlu i tamnu temu',s:'',i:'sun',h:'tema tamna svijetla izgled',run:()=>ACT.theme()});
  return o;
}
function palFilter(q){
  const all=palIndex(),toks=nrm(q).split(/\s+/).filter(Boolean);
  if(!toks.length)return all.filter(x=>x.g==='Odjeljci'||x.g==='Radnje');
  const sc=[];
  all.forEach((x,i)=>{const t=nrm(x.t),h=nrm(x.h+' '+x.s);let s=0;for(const k of toks){if(t.startsWith(k))s+=4;else if(t.includes(' '+k))s+=3;else if(t.includes(k))s+=2;else if(h.includes(k))s+=1;else{s=-1;break;}}if(s>0)sc.push([s+(x.g==='Odjeljci'?1:0),i,x]);});
  sc.sort((a,b)=>b[0]-a[0]||a[1]-b[1]);
  const ord=[],by={};sc.slice(0,40).forEach(a=>{const x=a[2];if(!by[x.g]){by[x.g]=[];ord.push(x.g);}by[x.g].push(x);});
  return ord.reduce((r,g)=>r.concat(by[g]),[]);
}
function palDraw(){
  const inp=$('#pal-q'),q=(inp||{}).value||'';
  PAL.items=palFilter(q);if(PAL.sel>=PAL.items.length)PAL.sel=Math.max(0,PAL.items.length-1);
  let g='',h='';
  PAL.items.forEach((x,i)=>{if(x.g!==g){g=x.g;h+=`<div class="pgrp" role="presentation">${esc(g)}</div>`;}h+=`<div class="pi" role="option" id="pal-i${i}" data-i="${i}" aria-selected="${i===PAL.sel}">${ic(x.i)}<span class="pw"><span class="ptt">${esc(x.t)}</span>${x.s?`<span class="pts">${esc(x.s)}</span>`:''}</span></div>`;});
  $('#pal-list').innerHTML=h||`<div class="pnone">Nema rezultata za „${esc(q)}“.</div>`;
  if(inp)inp.setAttribute('aria-activedescendant',PAL.items.length?'pal-i'+PAL.sel:'');
  const s=$('#pal-i'+PAL.sel);if(s&&s.scrollIntoView)s.scrollIntoView({block:'nearest'});
}
function palPick(i){const x=PAL.items[i];if(!x)return;closeOv(true);x.run();}
ACT.pal=()=>{if(!openOv('pal'))return;PAL.sel=0;const q=$('#pal-q');q.value='';palDraw();q.focus();};
ACT.sheet=()=>{if(!openOv('sheet'))return;const b=$('#sheet .ibtn');if(b)b.focus();};
ACT.sheetx=()=>closeOv();
ACT.goto=(el,e)=>{if(e&&e.preventDefault)e.preventDefault();if(el.dataset.tab==='odluke')UI.dfilt='all';if(el.dataset.tab==='plan')UI.filt='all';gotoId(el.dataset.tab,el.dataset.id);};
ACT.ctxcopy=()=>{copyText('STANJE MRR MENADŽERA, kopirano '+ftime(Date.now())+'\n'+ctx()+'\n\nNa osnovu ovog stanja: šta je sljedeći korak i šta ti možeš odmah uraditi?','Stanje je kopirano. Zalijepi ga Claudeu u razgovor.');};
document.addEventListener('keydown',e=>{
  const k=e.key;
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&String(k).toLowerCase()==='k'){e.preventDefault();if(OV.el&&OV.el.id==='pal')closeOv();else ACT.pal();return;}
  if(OV.el){
    if(k==='Escape'){e.preventDefault();closeOv();return;}
    if(OV.el.id==='pal'){
      if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();const n=PAL.items.length;if(n){PAL.sel=(PAL.sel+(k==='ArrowDown'?1:-1)+n)%n;palDraw();}return;}
      if(k==='Enter'){e.preventDefault();const el=$('#pal-i'+PAL.sel);if(el)el.click();return;}
    }
    if(k==='Tab')trapTab(e);
    return;
  }
  if(k==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!isEditing(document.activeElement)){e.preventDefault();ACT.pal();}
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='pal-q'){PAL.sel=0;palDraw();}});
document.addEventListener('click',e=>{
  const t=e.target;if(!t||!t.closest)return;
  const it=t.closest('#pal .pi');if(it){palPick(+it.dataset.i);return;}
  if(t.classList&&t.classList.contains('ovl')){closeOv();return;}
  if(t.closest('#sheet a'))closeOv(true);
});

/* dijagnostika dodira: brojači događaja koje preglednik zaista šalje (prikazano na tabu Odluke) */
const DG={td:0,pd:0,pu:0,ck:0,dec:0,fb:0,last:'',err:'',ver:'5.3'};
const dgEl=x=>{try{return x&&x.tagName?x.tagName.toLowerCase()+(typeof x.className==='string'&&x.className.trim()?'.'+x.className.trim().split(/\s+/)[0]:''):'?';}catch(e){return '?';}};
function dgText(){
  const v=window.visualViewport;
  return ['verzija '+DG.ver,'ekran '+innerWidth+'×'+innerHeight+(v?' (vidljivo '+Math.round(v.width)+'×'+Math.round(v.height)+')':'')+', gustina '+(window.devicePixelRatio||1),
    'dodir: '+(('ontouchstart' in window)||navigator.maxTouchPoints>0?'da':'ne'),'touchstart '+DG.td+' · pointerdown '+DG.pd+' · pointerup '+DG.pu+' · click '+DG.ck,
    'izbor odluke pokrenut '+DG.dec+'×, zaštita dodira '+DG.fb+'×','zadnji dodir pogodio: '+(DG.last||'ništa'),'greška: '+(DG.err||'nema'),
    'baza: '+(DB?'veza postoji':'nema')+', status '+SY.s,(navigator.userAgent||'').slice(0,110)].join('\n');
}
function dgDraw(){const o=$('#dg-out');if(o)o.textContent=dgText();}
['touchstart','pointerdown','pointerup'].forEach(t=>document.addEventListener(t,e=>{if(t==='touchstart')DG.td++;else if(t==='pointerdown'){DG.pd++;DG.last=dgEl(e.target);}else DG.pu++;if(UI.dgOpen)dgDraw();},true));
window.addEventListener('error',e=>{DG.err=String((e&&e.message)||'greška').slice(0,120);if(UI.dgOpen)dgDraw();});
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='dg'){UI.dgOpen=e.target.open;if(UI.dgOpen)dgDraw();}},true);
/* ako preglednik ne pošalje click poslije dodira na dugme, radnja se ipak izvrši (jednom) */
const FB=new WeakMap();let clickN=0;
document.addEventListener('click',e=>{clickN++;DG.ck++;if(UI.dgOpen)dgDraw();const el=e.target.closest('[data-a]');if(!el)return;const f=ACT[el.dataset.a];if(!f)return;if(el.tagName==='A'&&!el.getAttribute('href'))e.preventDefault();const t=FB.get(el);if(t&&Date.now()-t<2000){e.preventDefault();return;}f(el,e);});
document.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')return;const el=e.target&&e.target.closest?e.target.closest('button[data-a]'):null;if(!el||el.disabled||!ACT[el.dataset.a])return;const n=clickN;setTimeout(()=>{if(clickN!==n||!document.contains(el))return;DG.fb++;FB.set(el,Date.now());try{ACT[el.dataset.a](el,e);}catch(x){DG.err=String((x&&x.message)||x).slice(0,120);}},450);},true);
function fieldSet(el,commit){
  const f=el.dataset.f;if(!f)return;
  let v;
  if(el.type==='checkbox')v=el.checked;
  else if(el.dataset.n!==undefined)v=el.value===''?'':num(el.value,0);
  else v=el.value;
  setp(f,v);
  const lv=el.dataset.live;if(lv&&LIVE[lv]){try{LIVE[lv](el);}catch(e){}bars();}
  if(commit&&el.dataset.r==='1')render();
}
document.addEventListener('input',e=>{const el=e.target.closest&&e.target.closest('[data-f]');if(el)fieldSet(el,false);});
document.addEventListener('change',e=>{const el=e.target.closest&&e.target.closest('[data-f]');if(el)fieldSet(el,true);});

function applyTheme(){let t='';try{t=localStorage.getItem(LST)||'';}catch(e){}if(t)document.documentElement.dataset.theme=t;}
ACT.theme=()=>{const d=document.documentElement.dataset.theme;const dark=d?d==='dark':matchMedia('(prefers-color-scheme: dark)').matches;const n=dark?'light':'dark';document.documentElement.dataset.theme=n;try{localStorage.setItem(LST,n);}catch(e){}};

/* ===================== domen: datumi, odluke, zadaci ===================== */
const DAYMS=864e5;
const startD=()=>new Date(C.START+'T00:00:00');
const today0=()=>{const d=new Date();d.setHours(0,0,0,0);return d;};
const dayNo=()=>Math.round((today0()-startD())/DAYMS)+1;
const p2=n=>String(n).padStart(2,'0');
const fdate=d=>p2(d.getDate())+'.'+p2(d.getMonth()+1)+'.';
const ymd=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const ftime=ms=>{const d=new Date(ms);return fdate(d)+' '+p2(d.getHours())+':'+p2(d.getMinutes());};
function dueOf(t){const d=startD();d.setDate(d.getDate()+(+t.d||0));return d;}

const D=id=>C.DEC.find(d=>d.id===id);
const dv=id=>S.dec[id];
function decided(id){const v=dv(id);return Array.isArray(v)?v.length>0:(v!==undefined&&v!==null&&v!=='');}
function dlabel(id){const d=D(id),v=dv(id);if(!d||!decided(id))return '';if(d.kind==='text')return String(v);if(d.kind==='approve')return v==='yes'?'odobreno':'nije odobreno';const o=x=>((d.opts||[]).find(y=>y.id===x)||{}).l||x;return Array.isArray(v)?v.map(o).join('; '):o(v);}

const allTasks=()=>C.TASKS.concat(Array.isArray(S.tasks.c)?S.tasks.c:[]);
const tst=t=>(S.tasks.st&&S.tasks.st[t.id])||(t.pre?'done':'todo');
const isLate=t=>tst(t)!=='done'&&today0()>dueOf(t);
const waiting=t=>(t.dep||[]).filter(id=>!decided(id));
const TN=id=>tst(allTasks().find(t=>t.id===id)||{id:id})==='done';
function curPhase(){const o=allTasks().filter(t=>tst(t)!=='done').map(t=>t.ph);return o.length?Math.min.apply(null,o):5;}
const phaseName=()=>(C.PH[curPhase()]||{}).n||'';

function gates(){
  const sup=S.sup.rows||[];
  const supOk=sup.some(r=>r&&r.coa==='da'&&r.pde==='da'&&r.notif==='da');
  return [
    {k:'ent',t:'Pravni subjekt: s.p./d.o.o. ili test samo s listom čekanja (bez naplate)',ok:dv('d_entity')==='have'||TN('t05'),tab:'odluke'},
    {k:'sup',t:'Dobavljač s certifikatom analize (CoA), izjavom bez PDE-5 inhibitora i prijavom za BiH',ok:supOk,tab:'proizvod'},
    {k:'cl',t:'Svi tekstovi su prošli provjeru tvrdnji',ok:!!S.chk.g_claims,tab:'uskladjenost'},
    {k:'shop',t:'Shop spreman s plaćanjem pri dostavi',ok:TN('t25'),tab:'plan'},
    {k:'flow',t:'Kurir dogovoren i proces potvrde narudžbi spreman',ok:TN('t12')&&TN('t27'),tab:'plan'},
    {k:'opp',t:'Prilika provjerena: domaće ponude s cijenama (najmanje 5) i tvoja potvrda, ulazni avatar izabran, Unique Mechanism odgovoren',ok:oppOk(),tab:'prilike'},
    {k:'cap',t:'Ti si odobrio reklamni budžet (do 300 €)',ok:dv('d_spend')==='yes',tab:'odluke'}];
}

/* ===================== domen: finansije ===================== */
const FIN0={price:59,cogs:14,ship:7,codfee:1.5,ret:7,conf:70,del:80,cpm:5,ctr:1.2,cvr:2.5,budget:587,reorder:35,mbud:587};
const fv=k=>num(S.fin[k],FIN0[k]);
const ads=()=>(S.tests.rows||[]).reduce((a,r)=>a+num(r&&r.spend),0);
const fixed=()=>(S.fin.costs||[]).reduce((a,r)=>a+num(r&&r.a),0);
const spentAll=()=>adSpend()+fixed();
const capKM=()=>C.CEIL*C.KM;
function calc(o){
  const f={};Object.keys(FIN0).forEach(k=>{f[k]=(o&&o[k]!==undefined)?o[k]:fv(k);});
  const contrib=f.price-f.cogs-f.ship-f.codfee,loss=f.ship+f.ret,conf=f.conf/100,del=f.del/100;
  const be=conf*(del*contrib-(1-del)*loss);
  const target=0.7*be;
  const cpc=f.ctr>0?f.cpm/(1000*f.ctr/100):Infinity;
  const cpa=f.cvr>0?cpc/(f.cvr/100):Infinity;
  const revPer=f.price*conf*del;
  const profit=be-cpa;
  const orders=isFinite(cpa)&&cpa>0?f.budget/cpa:0;
  return {f:f,contrib:contrib,loss:loss,conf:conf,del:del,be:be,target:target,cpc:cpc,cpa:cpa,revPer:revPer,beRoas:be>0?revPer/be:Infinity,roas:isFinite(cpa)&&cpa>0?revPer/cpa:0,profit:profit,orders:orders,net:orders*profit,margin:f.price>0?contrib/f.price:0};
}
function scen(){const b=calc();return [['Pesimistično',calc({cvr:fv('cvr')*0.6,conf:Math.max(0,fv('conf')-10),del:Math.max(0,fv('del')-8)})],['Osnovno',b],['Optimistično',calc({cvr:fv('cvr')*1.4,conf:Math.min(100,fv('conf')+8),del:Math.min(100,fv('del')+5)})]];}
function proj(){
  const b=calc(),out=[],reo=retRate()/100,mb=fv('mbud');let buyers=0;
  const repProfit=b.del*b.contrib-(1-b.del)*b.loss;
  for(let m=1;m<=6;m++){
    const placed=isFinite(b.cpa)&&b.cpa>0?mb/b.cpa:0;
    const newC=placed*b.conf*b.del;const rep=reo*buyers;
    const rev=placed*b.revPer+rep*b.f.price*b.del;
    const prof=placed*b.profit+rep*repProfit;
    out.push({m:m,placed:placed,newC:newC,rep:rep,rev:rev,prof:prof,mrr:rep*b.f.price*b.del});
    buyers=newC+rep*b.del;
  }
  return out;
}

/* ===================== domen: dnevni unos, operativa, upozorenja ===================== */
/* Dnevni unos živi u S.tests.days['GGGG-MM-DD']; tabela oglasa (Marketing) ostaje za verdikt po oglasu. Za limit se uzima veći zbir. */
const DK=[['sp','Reklame (KM)','decimal'],['od','Nove narudžbe','numeric'],['cf','Potvrđene','numeric'],['cx','Otkazane','numeric'],['sh','Poslane kuriru','numeric'],['dl','Isporučene','numeric'],['rf','Odbijene','numeric'],['cash','Uplata kurira (KM)','decimal']];
const ymdAdd=(n,from)=>{const d=from?new Date(from+'T00:00:00'):today0();d.setDate(d.getDate()+n);return ymd(d);};
const dOf=k=>new Date(k+'T00:00:00');
const dayHas=d=>!!d&&typeof d==='object'&&(DK.some(k=>num(d[k[0]])>0)||!!String(d.nt||'').trim());
function daysList(){const o=S.tests.days||{};return Object.keys(o).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&dayHas(o[k])).sort();}
function dayTot(upTo){const o=S.tests.days||{},t={};DK.forEach(k=>{t[k[0]]=0;});daysList().forEach(k=>{if(upTo&&k>upTo)return;DK.forEach(f=>{t[f[0]]+=num(o[k][f[0]]);});});return t;}
const adSpend=()=>Math.max(ads(),dayTot().sp);
/* srpsko-hrvatska množina: 1 narudžba, 2 narudžbe, 5 narudžbi */
function plf(n){const a=Math.abs(n)%10,b=Math.abs(n)%100;return a===1&&b!==11?0:(a>=2&&a<=4&&(b<12||b>14))?1:2;}
const pl=(n,one,few,many)=>n+' '+[one,few,many][plf(n)];
function ops(){
  const t=dayTot(),m=testMetrics(),b=calc();
  const od=Math.max(t.od,m.od),cf=Math.max(t.cf,m.cf),dl=Math.max(t.dl,m.dl),sp=adSpend(),res=dl+t.rf;
  return {t:t,b:b,od:od,cf:cf,dl:dl,rf:t.rf,sp:sp,res:res,n:daysList().length,
    pend:Math.max(0,od-cf-t.cx),ship:Math.max(0,cf-t.sh),trans:Math.max(0,t.sh-dl-t.rf),
    confR:(cf+t.cx)>0?cf/(cf+t.cx)*100:NaN,delR:res>0?dl/res*100:NaN,refR:res>0?t.rf/res*100:NaN,
    cpa:od>0?sp/od:NaN,owed:Math.max(0,dl*b.f.price-t.cash),result:dl*b.contrib-t.rf*b.loss-sp-fixed()};
}
/* test uživo: ima unosa, ima potrošnje ili je kapija otvorena */
const isLive=()=>daysList().length>0||ads()>0||gates().every(g=>g.ok);

/* Hitno: otvoreni problemi prate korake iz C.HZ */
const HZ=k=>(C.HZ||[]).find(h=>h.k===k)||null;
const incAll=()=>(Array.isArray(S.chk.inc)?S.chk.inc:[]).filter(x=>x&&x.k);
const incOpen=()=>incAll().filter(x=>!x.done);
const hzSteps=h=>(h.now||[]).concat(h.day||[]);
function incProg(x){const h=HZ(x.k);if(!h)return [0,0];const n=hzSteps(h).length;let d=0;for(let i=0;i<n;i++)if(x.st&&x.st[i])d++;return [d,n];}
const brandName=()=>decided('d_name')?String(dv('d_name')).trim():'';
function tplText(id){const t=(C.TPL||[]).find(x=>x.id===id);if(!t)return '';const b=brandName();return b?t.x.replace(/\[Brend\]/g,b):t.x;}
const hzBtn=(k,l,cls)=>`<a class="btn ${cls||'sm'}" href="#hitno" data-a="hz" data-k="${esc(k)}">${esc(l||'Šta da radim')}</a>`;
const tplBtn=(id,l)=>`<a class="btn ghost sm" href="#hitno" data-a="tplgo" data-id="${esc(id)}">${esc(l)}</a>`;
const HEALTH_RX=/nuspojav|alergij|osip|bolnic|ljekar|lijecnik|doktor|mucnin|povrac|vrtoglav|otezano disa/;

/* Upozorenja: računaju se iz stanja; nestaju kad se uzrok riješi. lv: bad, warn, info */
function alerts(){
  const L=[],o=ops(),b=o.b,cap=capKM(),sp=spentAll(),p=cap?sp/cap:0,G=gates(),gok=G.every(g=>g.ok);
  const add=(lv,k,t,s,act)=>L.push({lv:lv,k:k,t:t,s:s,act:act||''});
  const DD=S.tests.days||{},Ld=daysList(),from=ymdAdd(-14),hd=Ld.filter(k=>k>=from&&HEALTH_RX.test(nrm(DD[k].nt))).pop();
  if(hd&&!incAll().some(x=>x.k==='health'&&x.at>=dOf(hd).getTime()))add('bad','health','Bilješka od '+fdate(dOf(hd))+' spominje zdravstveni problem kupca','Ako je kupac prijavio reakciju, slijedi korake odmah.',hzBtn('health'));
  incOpen().forEach(x=>{const h=HZ(x.k);if(!h)return;const pr=incProg(x);add(h.sev==='r'?'bad':'warn','inc-'+x.id,'U toku: '+h.t,'Urađeno '+pr[0]+' od '+pr[1]+' koraka · otvoreno '+ftime(x.at)+'.',hzBtn(x.k,'Nastavi')+A('incdone','Riješeno','ghost sm',{id:x.id}));});
  if(p>=1)add('bad','limit','Limit gubitka je dostignut','Potrošeno '+km(sp)+' od '+km(cap)+'. Pauziraj sve oglase danas.',hzBtn('limit')+pbBtn('go_nogo','Go / No-Go','ghost sm'));
  else if(p>=0.9)add('bad','limit','Blizu limita: ostalo '+km(cap-sp),'Potrošeno '+pc(p*100)+' limita. Ugasi sve oglase koji nisu ispod break-evena.',hzBtn('limit'));
  else if(p>=0.75)add('warn','limit','Potrošeno '+pc(p*100)+' limita','Ostalo je '+km(cap-sp)+'. Pripremi Go / No-Go odluku na vrijeme.',hzBtn('limit'));
  if(o.sp>0&&!gok){const g=G.find(x=>!x.ok);add('bad','gate','Oglasi troše, a kapija nije otvorena','Nedostaje: '+g.t+'. Pauziraj oglase dok se ovo ne riješi.',lnk(g.tab,'Riješi','sm'));}
  if(o.od>=5&&isFinite(o.cpa)&&o.cpa>b.be)add('bad','cpa','CPA '+km(o.cpa,1)+' je iznad break-evena '+km(b.be,1),'Svaka nova narudžba sada gubi novac. Ugasi oglase koje pravila označe i ne povećavaj budžet.',lnk('marketing','Oglasi','sm')+hzBtn('cpa','Šta da radim','ghost sm'));
  else if(o.od===0&&b.be>0&&o.sp>=1.5*b.be)add('bad','cpa','Potrošeno '+km(o.sp)+' bez ijedne narudžbe','Prvo provjeri prima li shop narudžbe, pa oglase.',hzBtn('shop','Provjeri shop')+hzBtn('cpa','Oglasi','ghost sm'));
  else if(o.od>0&&o.od<5&&isFinite(o.cpa)&&o.cpa>b.be)add('warn','cpa','CPA '+km(o.cpa,1)+' je iznad break-evena','Još je malo narudžbi za zaključak. Prati oglase po pravilima.',lnk('marketing','Oglasi','sm'));
  const vk=(S.tests.rows||[]).filter(r=>r).map(r=>verdict(r,b)[0]),nK=vk.filter(v=>v==='UGASI').length,nS=vk.filter(v=>v==='SKALIRAJ').length;
  if(nK)add('warn','kill',pl(nK,'oglas','oglasa','oglasa')+' treba ugasiti','Tako kažu pravila određena prije testa.',lnk('marketing','Otvori Marketing','sm'));
  if(o.pend>0)add('warn','pend',pl(o.pend,'narudžba čeka','narudžbe čekaju','narudžbi čeka')+' potvrdu','Pozovi u roku 2 sata; ako se kupac ne javi, pošalji Viber poruku. Nepotvrđene narudžbe se najčešće odbiju.',tplBtn('call','Skripta poziva')+A('dayjump','Upiši potvrde','ghost sm'));
  if(o.ship>0)add('info','ship',pl(o.ship,'potvrđena narudžba čeka','potvrđene narudžbe čekaju','potvrđenih narudžbi čeka')+' slanje','Predaj ih kuriru danas.',A('dayjump','Upiši poslane','ghost sm'));
  const expRef=Math.max(0,100-b.f.del);
  if(o.res>=5&&o.refR>expRef+10)add('bad','refuse','Odbijeno '+pc(o.refR)+' pošiljki','Kalkulator pretpostavlja '+pc(expRef)+'. Ne šalji ništa bez potvrde.',hzBtn('refuse'));
  else if(o.res>=5&&o.refR>expRef)add('warn','refuse','Odbijeno '+pc(o.refR)+' pošiljki','Malo iznad pretpostavke od '+pc(expRef)+'. Provjeri potvrde i podsjetnik dan prije dostave.',hzBtn('refuse'));
  const old=dayTot(ymdAdd(-10)),due=old.dl*b.f.price-o.t.cash;
  if(old.dl>0&&due>1)add('warn','cash','Kurir duguje oko '+km(due)+' duže od 10 dana','Uporedi izvještaj kurira s uplatama i traži datum isplate pisano.',hzBtn('cash')+tplBtn('courier','Šablon za kurira'));
  const last=Ld[Ld.length-1],yd=ymdAdd(-1);
  if(Ld.length&&last<yd)add('warn','entry','Nedostaje dnevni unos','Posljednji unos je od '+fdate(dOf(last))+'. Bez brojki upozorenja ne vide problem na vrijeme.',A('dayjump','Unesi brojke','sm',{d:ymdAdd(1,last)}));
  else if(!Ld.length&&gok&&ads()===0)add('info','entry','Kapija je otvorena','Kad uključiš oglase, svako veče upiši dnevne brojke (2 minute). Iz njih se računaju upozorenja.',A('dayjump','Otvori unos','ghost sm'));
  const late=allTasks().filter(isLate);
  if(late.length){const t0=late.slice().sort((a,c)=>a.d-c.d)[0];add(late.length>=3?'bad':'warn','late',pl(late.length,'zadatak kasni','zadatka kasne','zadataka kasni'),'Najstariji: '+t0.x+' (rok '+fdate(dueOf(t0))+').',A('lateGo','Pokaži','sm'));}
  const blk=openDecs().map(d=>({d:d,n:allTasks().filter(t=>tst(t)!=='done'&&(t.dep||[]).includes(d.id)).length})).sort((a,c)=>c.n-a.n)[0];
  if(blk&&blk.n>=3)add('warn','block','Odluka „'+blk.d.t+'“ blokira '+pl(blk.n,'zadatak','zadatka','zadataka'),'Kad je doneseš, ti zadaci se otključavaju.',`<a class="btn sm" href="#odluke" data-a="goto" data-tab="odluke" data-id="dec-${blk.d.id}">Odluči</a>`);
  if(nS)add('info','scale',pl(nS,'oglas ispunjava','oglasa ispunjavaju','oglasa ispunjava')+' uslov za skaliranje','Povećavaj budžet postepeno, do 20% dnevno, i prati CPA.',lnk('marketing','Otvori Marketing','ghost sm'));
  const R={bad:0,warn:1,info:2};
  return L.map((x,i)=>[x,i]).sort((a,c)=>R[a[0].lv]-R[c[0].lv]||a[1]-c[1]).map(x=>x[0]);
}

/* ===================== domen: provjera tvrdnji ===================== */
const fold=s=>String(s==null?'':s).replace(/[čć]/g,'c').replace(/[ČĆ]/g,'C').replace(/š/g,'s').replace(/Š/g,'S').replace(/ž/g,'z').replace(/Ž/g,'Z').replace(/đ/g,'d').replace(/Đ/g,'D');
function maskOK(t){
  let m=t;
  (C.OKPH||[]).forEach(p=>{m=m.replace(new RegExp(fold(p),'giu'),s=>' '.repeat(s.length));});
  /* tačne odobrene formulacije se ne smatraju prekršajem */
  CORE_R.forEach(c=>{if(!c.ok)return;const body=fold(c.bs).replace(/[.]\s*$/,'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+');try{m=m.replace(new RegExp(body,'giu'),s=>' '.repeat(s.length));}catch(e){}});
  return m;
}
const RANK={visok:2,srednji:1};
function scan(text){
  const src=String(text||''),m=maskOK(fold(src)),hits=[];
  C.BAN.forEach(r=>{let re;try{re=new RegExp(fold(r.re),'giu');}catch(e){return;}let x;while((x=re.exec(m))){if(x[0]===''){re.lastIndex++;continue;}hits.push({id:r.id,sev:r.sev,why:r.why,alt:r.alt,s:x.index,e:x.index+x[0].length,w:src.slice(x.index,x.index+x[0].length)});}});
  hits.sort((a,b)=>a.s-b.s||(RANK[b.sev]||0)-(RANK[a.sev]||0)||(b.e-b.s)-(a.e-a.s));
  const out=[];let end=-1;hits.forEach(h=>{if(h.s>=end){out.push(h);end=h.e;}});
  return out;
}
function markHtml(text,hits){let h='',i=0;hits.forEach(x=>{h+=esc(text.slice(i,x.s))+`<mark class="m-${x.sev}" title="${esc(x.why)}">${esc(text.slice(x.s,x.e))}</mark>`;i=x.e;});return h+esc(text.slice(i));}
const normT=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').replace(/[.,;:!?"“”„]/g,'').trim();
const CORE_R=C.CORE.map(c=>{const r=REG.find(x=>x.n.toLowerCase().includes(c[0].toLowerCase())&&x.c.toLowerCase().includes(c[1].toLowerCase()));return {n:c[0],k:c[1],bs:c[2],en:r?r.c:'',cond:r?(r.cond||''):'',kind:r?r.k:'',ok:!!r};});
const claimsPrompt=()=>CORE_R.filter(c=>c.ok).map(c=>'- '+c.bs).join('\n')+'\nUslov: tvrdnja smije stajati samo uz proizvod koji sadrži taj nutrijent u dovoljnoj količini (izvor ili visok sadržaj prema Uredbi 1924/2006). Dozu i uslov potvrđuje dobavljač i stručnjak.';
function approvedFound(text){const t=normT(text);return CORE_R.filter(c=>c.ok&&t.includes(normT(c.bs)));}

/* ===================== domen: prilike, mehanizam, retention (PDF) ===================== */
const OURCL="Men's drive & erections";
const UMQ=['Zašto je naš proizvod drugačiji?','Kako djeluje?','Zašto bi ga kupac izabrao umjesto proizvoda koje je već probao?'];
const UMS=[
 'Razlika nije novi sastojak nego provjerljivost: svaka doza je napisana na kutiji i na stranici (u % preporučenog dnevnog unosa), svaka serija ima certifikat analize, a dobavljač daje pisanu izjavu da proizvod ne sadrži nedeklarisane sastojke. Većina domaćih ponuda za muškarce ne pokazuje ništa od toga.',
 'Četiri mikronutrijenta u jednoj dnevnoj kapsuli (cink, selen, vitamin D3, B6) uz jutarnji obrok. Djelovanje opisujemo isključivo odobrenim tvrdnjama iz EU registra, bez dodatnih obećanja, i uz dozu koju dobavljač dokumentuje.',
 'Kupac koji je probao biljne kapsule bez jasnog sastava dobija ono što može provjeriti: sastav, dozu, certifikat i cijenu s plaćanjem pri dostavi. Prije nego kapsule ponestane, šaljemo podsjetnik za dopunu.'];
const UMP='Certifikat analize (PDF) po seriji, izjava dobavljača da nema PDE-5 inhibitora, rješenje o prijavi proizvoda u BiH (kad ga bude).';
const umv=k=>String((S.opp.um||{})[k]||'').trim();
const umDone=()=>['q1','q2','q3'].every(k=>umv(k).length>=20);
function umText(){return UMQ.map((q,i)=>(i+1)+') '+q+' '+(umv('q'+(i+1))||'(nije odgovoreno)')).join('\n')+'\nIme mehanizma: '+(umv('name')||'(nema)')+'\nDokaz koji možemo pokazati: '+(umv('proof')||'(nema)');}

const bmRows=()=>(Array.isArray(S.opp.bm)?S.opp.bm:[]).filter(r=>r&&(r.n||r.u));
const bm0=()=>({n:'',u:'',f:'',p1:'',p2:'',p3:'',cl:'',d:'',st:'?',pv:'',v:'?'});
const medOf=a=>{a=a.filter(x=>isFinite(x)).sort((x,y)=>x-y);return a.length?(a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2):NaN;};
function bmStats(){
  const R=bmRows(),p1=R.map(r=>num(r.p1)).filter(x=>x>0),p3=R.map(r=>num(r.p3)/3).filter(x=>x>0);
  return {n:R.length,np:p1.length,med1:medOf(p1),min1:p1.length?Math.min.apply(null,p1):NaN,max1:p1.length?Math.max.apply(null,p1):NaN,med3:medOf(p3),
    cod:R.filter(r=>/pouze|placanje[^,;]*preuzim/.test(fold(String(r.d||'')).toLowerCase())).length,
    flag:R.filter(r=>scan(r.cl||'').length>0).length,ver:R.filter(r=>r.v==='da').length};
}
function bmText(){
  const R=bmRows();if(!R.length)return '(nema unesenih ponuda)';
  return R.map((r,i)=>(i+1)+'. '+(r.n||'?')+' | format '+(r.f||'?')+' | cijena 1/2/3 pak.: '+(r.p1||'?')+'/'+(r.p2||'?')+'/'+(r.p3||'?')+' KM | tvrdnje: '+(r.cl||'?')+' | isporuka: '+(r.d||'?')+' | na stanju: '+(r.st||'?')+' | pregleda oglasa: '+(r.pv||'?')+' | provjereno na oglasu: '+(r.v==='da'?'da':'ne')).join('\n').slice(0,3800);
}
const oppOk=()=>bmStats().np>=5&&!!S.opp.bmok&&decided('d_avatar')&&umDone();

const growthNum=g=>{const x=parseFloat(String(g||'').replace(/[^0-9.\-]/g,''));return isFinite(x)?x:NaN;};
let _CL=null;
function clusters(){
  if(_CL)return _CL;
  const by={};
  COMP.forEach(c=>{const k=c.p||'—';(by[k]=by[k]||[]).push(c);});
  _CL=Object.keys(by).map(k=>{const b=by[k],f={};b.forEach(c=>{f[c.f]=(f[c.f]||0)+1;});
    return {k:k,n:b.length,v:b.reduce((a,c)=>a+(+c.v||0),0),ads:b.reduce((a,c)=>a+(+c.ads||0),0),g:medOf(b.map(c=>growthNum(c.g))),f:f,b:b.slice().sort((x,y)=>(+y.v||0)-(+x.v||0))};
  }).sort((a,b)=>b.v-a.v);
  return _CL;
}

function retMetrics(){const n=num(S.fin.rc,0),rr=num(S.fin.rr,0);return {n:n,rr:rr,rate:n>0?Math.min(100,rr/n*100):NaN,ok:n>=20};}
function retRate(){const m=retMetrics();return m.ok?m.rate:fv('reorder');}
/* vrijednost jedne zaprimljene prve narudžbe kroz N mjeseci; r je udio 0–1. Isti model kao projekcija: odbijena pošiljka prekida lanac. */
function ltv(b,r,N){
  const rep=b.del*b.contrib-(1-b.del)*b.loss;let sum=0;
  for(let k=1;k<N;k++)sum+=Math.pow(r,k)*Math.pow(b.del,k-1)*rep;
  return b.be+b.conf*b.del*sum;
}
function retCpa(b){const t=testMetrics();return t.od>=20&&isFinite(t.cpa)?t.cpa:b.cpa;}
function retVerdict(b,m){
  if(!m.ok)return ['v-y','JOŠ NEMA DOVOLJNO KUPACA ZA MJERENJE (treba 20)'];
  if(m.rate<25)return ['v-r','RETENTION JE SLAB: ispod 25% ponovnih kupovina. Popravi proizvod ili ponudu prije skaliranja'];
  const cpa=retCpa(b);
  if(isFinite(cpa)&&ltv(b,m.rate/100,6)<cpa)return ['v-y','PONOVNA KUPOVINA JE DOVOLJNA, ALI LTV ZA 6 MJESECI NE POKRIVA TROŠAK PRIVLAČENJA: smanji CPA ili podigni cijenu ili paket'];
  return ['v-g','SKALIRAJ: ponovna kupovina ≥ 25% i LTV pokriva trošak privlačenja'];
}
function retOut(){
  const b=calc(),m=retMetrics(),r=retRate(),v=retVerdict(b,m),cpa=retCpa(b),tm=testMetrics();
  const l=[3,6,12].map(N=>ltv(b,r/100,N));
  const sens=[15,25,35,50,65].map(x=>[x,ltv(b,x/100,6),ltv(b,x/100,12)]);
  return `<div class="verdict ${v[0]}">${esc(v[1])}</div>
  <div class="grid g4 mt">${kpi(m.ok?pc(m.rate,0):'—','izmjerena ponovna kupovina (kohorta '+m.n+')')}${kpi(pc(fv('reorder')),'modelirana ponovna kupovina')}${kpi(km(l[1],1),'LTV 6 mj. po zaprimljenoj prvoj narudžbi ('+pc(r,0)+(m.ok?', izmjereno':', model')+')')}${kpi(isFinite(cpa)&&cpa>0?fmt(l[1]/cpa,2)+'×':'—','LTV 6 mj. / CPA ('+(tm.od>=20?'stvarni':'modelirani')+' '+km(cpa,1)+')',(isFinite(cpa)&&l[1]<cpa)?'bad':'')}</div>
  <p class="sm mut">LTV 3 mj.: ${km(l[0],1)} · 6 mj.: ${km(l[1],1)} · 12 mj.: ${km(l[2],1)}. Prva narudžba daje ${km(b.be,1)} (break-even CPA), ponovne narudžbe dodaju ostatak. Računa se s ${pc(b.conf*100)} potvrde i ${pc(b.del*100)} preuzimanja, a kupac koji odbije pošiljku ne naručuje ponovo.</p>
  <div class="tw"><table class="stack"><thead><tr><th>Ponovna kupovina</th><th class="num">LTV 6 mj.</th><th class="num">LTV 12 mj.</th><th class="num">LTV 6 mj. / modelirani CPA</th></tr></thead><tbody>${sens.map(x=>`<tr><td data-l="Ponovna kupovina"><b>${x[0]}%</b></td><td class="num" data-l="LTV 6 mj.">${km(x[1],1)}</td><td class="num" data-l="LTV 12 mj.">${km(x[2],1)}</td><td class="num" data-l="LTV / CPA">${isFinite(b.cpa)&&b.cpa>0?fmt(x[1]/b.cpa,2)+'×':'—'}</td></tr>`).join('')}</tbody></table></div>
  <p class="sm mut">Čitaj ovako: pri ${pc(r,0)} ponovne kupovine ponovljene narudžbe dodaju ${pc(b.be>0?(l[1]-b.be)/b.be*100:0,0)} vrijednosti prve narudžbe. Što je taj udio veći, to se više isplati ulagati u privlačenje kupaca (PDF: veći LTV dopušta veće ulaganje u reklame). Model pretpostavlja istu stopu svakog mjeseca; stvarna kohorta obično pokaže veću stopu kod onih koji su ostali, zato izmjerena kohorta zamjenjuje model čim je ima 20.</p>`;
}

function phaseMap(){
  const tm=testMetrics(),rm=retMetrics(),cl=clusters().find(c=>c.k===OURCL);
  const cat=dlabel('d_cat'),av=dlabel('d_avatar'),fm=dlabel('d_format');
  return [
   {n:'01 Veliko tržište',d:'Mnogo potencijalnih kupaca i različitih potreba.',ok:decided('d_cat')&&!!cl,ev:(cat?cat+'. ':'Kategorija nije odlučena. ')+(cl?'U tabeli konkurenata: '+cl.n+' brendova, '+fmt(cl.v/1e6,1)+' mil. posjeta mjesečno.':''),tab:'odluke'},
   {n:'02 Entry Opportunity',d:'Ciljna grupa, proizvod ili angle koji konkurencija ne pokriva dovoljno dobro.',ok:decided('d_avatar')&&decided('d_format'),ev:'Avatar: '+(av||'nije odlučen')+'. Format: '+(fm||'nije odlučen')+'.',tab:'odluke'},
   {n:'03 Acquisition',d:'Privlačenje kupaca kroz marketing i Unique Mechanism.',ok:umDone()&&tm.od>=20,ev:'Mehanizam: '+(umDone()?'odgovoren':'nije odgovoren')+'. Test: '+tm.od+' od 20 narudžbi.',tab:'prilike'},
   {n:'04 Retention',d:'Kupci nastavljaju koristiti proizvod jer im pruža vrijednost.',ok:rm.ok&&rm.rate>=25,ev:rm.ok?'Izmjereno '+pc(rm.rate,0)+' ponovnih kupovina (kohorta '+rm.n+').':'Još nema izmjerene kohorte (treba 20 kupaca, dan 30–75). Model pretpostavlja '+pc(fv('reorder'))+'.',tab:'finansije'},
   {n:'05 Scaling',d:'Širenje na nove avatare, angles i proizvode.',ok:TN('t43'),ev:TN('t43')?'Plan širenja je spreman.':'Tek poslije pozitivnog retention testa.',tab:'plan'}];
}

/* ===================== domen: kontekst za AI ===================== */
function testMetrics(){const rows=(S.tests.rows||[]).filter(r=>r);let sp=0,cl=0,od=0,cf=0,dl=0;rows.forEach(r=>{sp+=num(r.spend);cl+=num(r.clicks);od+=num(r.orders);cf+=num(r.conf);dl+=num(r.deliv);});return {rows:rows,sp:sp,cl:cl,od:od,cf:cf,dl:dl,cpa:od>0?sp/od:NaN,cpc:cl>0?sp/cl:NaN,confR:od>0?cf/od*100:NaN,delR:cf>0?dl/cf*100:NaN};}
function verdict(r,b){
  const sp=num(r.spend),cl=num(r.clicks),od=num(r.orders);
  if(sp<=0&&cl<=0&&od<=0)return ['—','m','Unesi brojke'];
  if(b.be<=0)return ['POPRAVI PONUDU','rb','Break-even CPA nije pozitivan: marža ne pokriva troškove'];
  const cpa=od>0?sp/od:Infinity;
  if(od===0&&(sp>=1.5*b.be||cl>=150))return ['UGASI','rb','0 narudžbi uz potrošnju ≥ 1,5× break-even CPA ili ≥ 150 klikova'];
  if(od>=3&&cpa<=b.target)return ['SKALIRAJ','g','CPA je ispod ciljnog'];
  if(od>=3&&cpa>b.be)return ['UGASI','rb','CPA je iznad break-evena'];
  if(od>=1&&cpa<=b.be)return ['DRŽI','w','CPA je unutar break-evena, ali još je malo narudžbi'];
  return ['ČEKAJ','m','Još nema dovoljno podataka'];
}
function ctx(){
  const L=[],dn=dayNo(),b=calc(),T=allTasks();
  L.push(`DATUM: ${ymd(new Date())}. Start sistema: ${C.START}. Dan ${dn} (plaćeni test traje 30 dana, retention test do dana 75; faza: ${dn<1?'prije starta':phaseName()}).`);
  L.push('ODLUKE VLASNIKA:');
  C.DEC.filter(d=>!d.perm).forEach(d=>L.push(`- ${d.t}: ${decided(d.id)?dlabel(d.id):'NIJE ODLUČENO'}`));
  const done=T.filter(t=>tst(t)==='done').length;
  L.push(`PLAN: urađeno ${done} od ${T.length} zadataka.`);
  const late=T.filter(isLate);if(late.length)L.push('KASNI: '+late.map(t=>`${t.x} (rok ${fdate(dueOf(t))})`).join('; '));
  const nxt=T.filter(t=>tst(t)!=='done'&&!isLate(t)).sort((a,c)=>a.d-c.d).slice(0,5);if(nxt.length)L.push('SLJEDEĆE: '+nxt.map(t=>`[${t.o}] ${t.x} (rok ${fdate(dueOf(t))})`).join('; '));
  L.push(`FINANSIJE (KM): cijena ${b.f.price}, nabavna ${b.f.cogs}, dostava ${b.f.ship}, naknada pouzeća ${b.f.codfee}, povrat ${b.f.ret}; potvrda ${b.f.conf}%, preuzimanje ${b.f.del}%; CPM ${b.f.cpm}, CTR ${b.f.ctr}%, CVR ${b.f.cvr}%.`);
  L.push(`IZRAČUN: doprinos po isporučenoj narudžbi ${fmt(b.contrib,2)} KM; break-even CPA ${fmt(b.be,2)} KM; ciljni CPA ${fmt(b.target,2)} KM; modelirani CPA ${fmt(b.cpa,2)} KM.`);
  L.push(`NOVAC: potrošeno ${fmt(spentAll(),0)} KM od limita ${fmt(capKM(),0)} KM (reklame ${fmt(adSpend(),0)}, ostalo ${fmt(fixed(),0)}).`);
  const O=ops();
  if(O.n||O.od){
    L.push(`OPERATIVA (od starta): reklame ${fmt(O.sp,0)} KM, narudžbe ${O.od}, potvrđene ${O.cf}, otkazane ${O.t.cx}, poslane ${O.t.sh}, isporučene ${O.dl}, odbijene ${O.rf}; čeka potvrdu ${O.pend}, za slanje ${O.ship}, u dostavi ${O.trans}; CPA ${fmt(O.cpa,1)} KM; preuzimanje ${fmt(O.delR,0)}%; kurir uplatio ${fmt(O.t.cash,0)} KM, kod kurira oko ${fmt(O.owed,0)} KM; procjena rezultata ${fmt(O.result,0)} KM.`);
    const DD=S.tests.days||{},l7=daysList().slice(-7);
    if(l7.length)L.push('DNEVNI UNOS (zadnjih 7 dana): '+l7.map(k=>{const x=DD[k];return `${k}: reklame ${num(x.sp)}, narudžbe ${num(x.od)}, potvrđene ${num(x.cf)}, otkazane ${num(x.cx)}, poslane ${num(x.sh)}, isporučene ${num(x.dl)}, odbijene ${num(x.rf)}, uplata ${num(x.cash)}${String(x.nt||'').trim()?' ('+String(x.nt).trim().slice(0,120)+')':''}`;}).join('; '));
  }
  const io=incOpen();if(io.length)L.push('OTVORENI PROBLEMI: '+io.map(x=>{const h=HZ(x.k)||{t:x.k};const pr=incProg(x);return `${h.t} (od ${ftime(x.at)}, urađeno ${pr[0]} od ${pr[1]} koraka)`;}).join('; '));
  const alx=alerts().filter(a=>a.lv!=='info'&&!/^inc-/.test(a.k));if(alx.length)L.push('UPOZORENJA: '+alx.map(a=>a.t).join('; '));
  const bs=bmStats(),rm=retMetrics();
  L.push(`PRILIKA (PDF): avatar ${decided('d_avatar')?dlabel('d_avatar'):'NIJE ODLUČEN'}; format ${decided('d_format')?dlabel('d_format'):'NIJE ODLUČEN'}; Unique Mechanism ${umDone()?'odgovoren':'NIJE ODGOVOREN'}; domaće ponude ${bs.n} (medijan cijene 1 pakovanja ${isFinite(bs.med1)?fmt(bs.med1,0)+' KM':'?'}, ${bs.flag} s tvrdnjama koje mi ne smijemo koristiti); potvrda domaćeg tržišta ${S.opp.bmok?'da':'ne'}.`);
  L.push(`RETENTION: model ${fmt(fv('reorder'),0)}% ponovne kupovine, izmjereno ${rm.ok?fmt(rm.rate,0)+'% (kohorta '+rm.n+')':'još nema kohorte od 20'}; LTV 6 mj. po zaprimljenoj prvoj narudžbi ${fmt(ltv(b,retRate()/100,6),1)} KM.`);
  const tm=testMetrics();
  if(tm.rows.length){L.push(`TESTOVI (ukupno: potrošnja ${fmt(tm.sp,0)} KM, narudžbe ${tm.od}, CPA ${fmt(tm.cpa,2)}, potvrđeno ${fmt(tm.confR,0)}%, isporučeno ${fmt(tm.delR,0)}%):`);tm.rows.forEach(r=>{const v=verdict(r,b);L.push(`- ${r.name||'?'} [${r.angle||'?'}]: potrošeno ${num(r.spend)}, klikovi ${num(r.clicks)}, narudžbe ${num(r.orders)}, potvrđeno ${num(r.conf)}, isporučeno ${num(r.deliv)}; verdikt ${v[0]}`);});}
  else L.push('TESTOVI: još nema unesenih podataka.');
  const sup=(S.sup.rows||[]).filter(r=>r&&r.name);
  if(sup.length){L.push('DOBAVLJAČI:');sup.forEach(r=>L.push(`- ${r.name} (${r.country||'?'}): CoA ${r.coa||'?'}, bez PDE-5 ${r.pde||'?'}, prijava BiH ${r.notif||'?'}, COD ${r.cod||'?'}, dropship ${r.drop||'?'}, cijena ${r.price||'?'}, MOQ ${r.moq||'?'}`));}
  else L.push('DOBAVLJAČI: nijedan još nije unesen.');
  const bp=[];C.BP.forEach((P,i)=>P.s.forEach(s=>{const x=S.bp['p'+i+'_'+s[0]];if(x&&(x.v||x.ok))bp.push(`${P.n}/${s[1]}: ${String(x.v||s[3]).slice(0,140)}${x.ok?' [odobreno]':''}`);}));
  if(bp.length)L.push('BLUEPRINT (usvojeno): '+bp.slice(0,14).join(' | '));
  return L.join('\n').slice(0,7500);
}
const prefs=id=>(S.chk.pre&&S.chk.pre[id])||{};

/* ===================== domen: AI ===================== */
function aiErr(e){const c=e&&e.code;if(c==='rate_limited')return 'Previše zahtjeva. Pričekaj minut pa pokušaj ponovo.';if(c==='not_granted')return 'AI nije odobren. Pokušaj ponovo i potvrdi dozvolu kad te sistem pita.';if(c==='not_available')return e.message;if(c==='aborted'||(e&&e.name==='AbortError'))return 'Prekinuto.';return (e&&e.message)||'AI trenutno nije dostupan.';}
function buildPrompt(pb,vals){
  return `Ti si menadžer e-commerce biznisa za dodatke prehrani u BiH i pomažeš vlasniku (jedna osoba, maksimalan gubitak do 500 €, plaćanje pri dostavi). Piši na bosanskom (ijekavica), konkretno, bez općih fraza i bez uvoda.\n\n${C.RULES}\n\nDOZVOLJENE TVRDNJE (jedine koje smiješ koristiti, doslovno):\n${claimsPrompt()}\n\nSTANJE SISTEMA:\n${ctx()}\n\n${pb.p(vals||{})}`;
}
async function ensureAI(){
  if(SMP)return SMP;
  const cl=await waitClaude(3000);
  const p=cl?cl.use('sample'):null;
  SMP=await Promise.resolve(p);
  if(!SMP){HAS_AI=false;throw {code:'not_available',message:'AI nije dostupan u ovom prikazu stranice.'};}
  HAS_AI=true;return SMP;
}
async function runAI(id,vals){
  const pb=C.PB.find(p=>p.id===id);if(!pb)return;
  if(RUN&&RUN.busy){toast('Sačekaj da se završi prethodni zadatak.');return;}
  RUN={id:id,busy:true,text:'',err:'',ctrl:new AbortController()};aiOut();
  try{
    const smp=await ensureAI();
    const r=await smp(buildPrompt(pb,vals),{modelTier:pb.tier||'default',cache:false,signal:RUN.ctrl.signal,onText:x=>{RUN.text=x.text;aiOut();}});
    RUN.text=(r&&r.text)||RUN.text;RUN.trunc=!!(r&&r.truncated);
    if(RUN.text){setp('ai.'+id,{t:Date.now(),text:RUN.text.slice(0,9000),v:vals||{}});}
  }catch(e){RUN.err=aiErr(e);if(e&&e.text&&!RUN.text)RUN.text=e.text;}
  RUN.busy=false;aiOut();
}
function md(src){
  const lines=String(src||'').replace(/\r/g,'').split('\n');let h='',list=null,tbl=null,para=[];
  const inl=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>');
  const fP=()=>{if(para.length){h+='<p>'+para.join('<br>')+'</p>';para=[];}};
  const fL=()=>{if(list){h+='<'+list.t+'>'+list.i.join('')+'</'+list.t+'>';list=null;}};
  const fT=()=>{if(tbl){const hd=tbl[0],rows=tbl.slice(1);h+='<div class="tw"><table><thead><tr>'+hd.map(c=>'<th>'+inl(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+inl(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';tbl=null;}};
  for(const raw of lines){
    const l=raw.trimEnd();let m;
    if(/^\s*\|.*\|\s*$/.test(l)){fP();fL();const cells=l.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());if(cells.every(c=>/^:?-{2,}:?$/.test(c)))continue;(tbl=tbl||[]).push(cells);continue;}
    fT();
    if((m=l.match(/^(#{1,4})\s+(.*)$/))){fP();fL();const n=m[1].length<3?3:4;h+='<h'+n+'>'+inl(m[2])+'</h'+n+'>';continue;}
    if((m=l.match(/^\s*[-*•]\s+(.*)$/))){fP();if(!list||list.t!=='ul'){fL();list={t:'ul',i:[]};}list.i.push('<li>'+inl(m[1])+'</li>');continue;}
    if((m=l.match(/^\s*\d+[.)]\s+(.*)$/))){fP();if(!list||list.t!=='ol'){fL();list={t:'ol',i:[]};}list.i.push('<li>'+inl(m[1])+'</li>');continue;}
    if(!l.trim()){fP();fL();continue;}
    fL();para.push(inl(l));
  }
  fP();fL();fT();return h;
}
function parseTasks(text){const out=[];const re=/^\s*(?:[-*•]\s*)?ZADATAK:\s*(?:\[([^\]]+)\]\s*)?(.+)$/gim;let m;while((m=re.exec(text||''))){out.push({s:(m[1]||'').trim(),x:m[2].trim().slice(0,200)});}return out;}

/* ===================== prikaz: pomoćne funkcije ===================== */
const chip=(t,c)=>`<span class="chip ${c||''}">${esc(t)}</span>`;
const ochip=o=>o==='ti'?chip('Ti','k'):o==='claude'?chip('Claude','m'):chip('Zajedno','z');
const dat=o=>Object.keys(o||{}).map(k=>` data-${k}="${esc(o[k])}"`).join('');
const A=(a,l,cls,o)=>`<button type="button" class="btn ${cls||''}" data-a="${a}"${dat(o)}>${esc(l)}</button>`;
const lnk=(tab,l,cls)=>`<a class="btn ${cls||'ghost sm'}" href="#${tab}">${esc(l)}</a>`;
const sec=(t,s)=>`<h2>${esc(t)}</h2>${s?`<p class="sub">${esc(s)}</p>`:''}`;
const page=(t,s,act)=>`<header class="ph"><div class="pt"><span class="pi2">${ic(TI[TAB]||'dash')}</span><div><h1>${esc(t)}</h1>${s?`<p>${esc(s)}</p>`:''}</div></div>${act?`<div class="pa">${act}</div>`:''}</header>`;
const bar=(p,cls)=>`<div class="bar ${cls||''}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p)}"><i data-w="${Math.max(0,Math.min(100,p)).toFixed(1)}"></i></div>`;
const kpi=(v,l,cls)=>`<div class="kpi ${cls||''}"><span>${esc(l)}</span><b>${v}</b></div>`;
const pbBtn=(id,label,cls)=>A('pb',label||((C.PB.find(p=>p.id===id)||{}).n||id),cls||'sm',{id:id,run:1});
const stLabel={todo:'Za uraditi',doing:'U toku',done:'Gotovo'};

ACT.pb=el=>{UI.pb=el.dataset.id;UI.auto=el.dataset.run==='1';go('ai');};
ACT.pbopen=el=>{UI.pb=el.dataset.id;UI.auto=false;render(true);};
ACT.pbback=()=>{UI.pb='';render(true);};
ACT.tcycle=el=>{const t=allTasks().find(x=>x.id===el.dataset.id);if(!t)return;const n={todo:'doing',doing:'done',done:'todo'}[tst(t)];setp('tasks.st.'+t.id,n);render();};
ACT.tdone=el=>{setp('tasks.st.'+el.dataset.id,'done');render();};
ACT.filt=el=>{UI.filt=el.dataset.v;render();};

/* ===================== prikaz: DANAS ===================== */
const WD=['nedjelja','ponedjeljak','utorak','srijeda','četvrtak','petak','subota'],MO=['januar','februar','mart','april','maj','juni','juli','august','septembar','oktobar','novembar','decembar'];
const longDate=d=>{const s=WD[d.getDay()]+', '+d.getDate()+'. '+MO[d.getMonth()]+' '+d.getFullYear()+'.';return s.charAt(0).toUpperCase()+s.slice(1);};
function taskRow(t,o){
  o=o||{};const st=tst(t),done=st==='done',w=waiting(t),late=isLate(t);
  return `<div class="task${done?' done':''}"${o.anchor?` id="task-${t.id}"`:''}><button type="button" class="tick" data-a="ttoggle" data-id="${t.id}" aria-pressed="${done}" aria-label="${done?'Vrati u plan':'Označi kao gotovo'}: ${esc(t.x)}">${ic('check')}</button>
  <div><div class="tt">${esc(t.x)}</div><div class="tm"><span class="due${late&&!done?' late':''}">${late&&!done?'Kasni · ':''}${fdate(dueOf(t))}</span>${ochip(t.o)}${st==='doing'?chip('u toku','m'):''}${w.length?chip('čeka odluku: '+w.map(id=>(D(id)||{}).t||id).join(', '),'w'):''}${o.note?`<details class="nd"><summary class="sm">Bilješka${(S.tasks.n&&S.tasks.n[t.id])?' ✎':''}</summary><input data-f="tasks.n.${t.id}" value="${esc((S.tasks.n||{})[t.id]||'')}" placeholder="Šta je dogovoreno, broj telefona, rok…" aria-label="Bilješka"></details>`:''}</div>${t.n?`<div class="sm mut${o.clamp?' nt':''}">${esc(t.n)}</div>`:''}</div>
  <div class="acts">${o.cycle&&!done?A('tcycle',stLabel[st],st==='doing'?'sm':'ghost sm',{id:t.id}):''}${t.pb?pbBtn(t.pb,o.pbl||'Claude pokreni','sm'):''}${t.tab?lnk(t.tab,'Otvori'):''}${o.del&&t.custom?A('tdel','Briši','ghost sm',{id:t.id}):''}</div></div>`;
}
ACT.ttoggle=el=>{const id=el.dataset.id,t=allTasks().find(x=>x.id===id);if(!t)return;const n=tst(t)==='done'?'todo':'done';setp('tasks.st.'+id,n);toast(n==='done'?'Gotovo: '+t.x.slice(0,64):'Vraćeno u plan.');render();const f=$('[data-a="ttoggle"][data-id="'+id+'"]');if(f)f.focus({preventScroll:true});};
function nextStep(){
  const al=alerts(),top=al.find(a=>a.lv==='bad'&&a.k!=='late')||al.find(a=>a.k==='pend');
  if(top)return {k:top.lv==='bad'?'bad':'warn',i:'alert',lab:'Sljedeći korak · '+(top.lv==='bad'?'hitno':'danas'),t:top.t,s:top.s,cta:top.act,key:top.k};
  const T=allTasks();
  const mine=T.filter(t=>t.o!=='claude'&&tst(t)!=='done'&&!waiting(t).length).sort((a,b)=>a.d-b.d);
  const late=mine.filter(isLate),decs=openDecs();
  const tcta=t=>A('ttoggle','Označi kao gotovo','pri',{id:t.id})+(t.tab?lnk(t.tab,'Otvori','ghost'):'')+(t.pb?pbBtn(t.pb,'Claude pokreni','ghost'):'');
  if(late.length){const t=late[0];return {k:'late',i:'clock',lab:'Sljedeći korak · kasni',t:t.x,s:'Rok je bio '+fdate(dueOf(t))+'.'+(t.n?' '+t.n:''),cta:tcta(t)};}
  if(decs.length){const d=decs[0];return {k:'dec',i:'flag',lab:'Sljedeći korak',t:decs.length===1?'Donesi posljednju odluku':'Donesi odluke: čeka ih '+decs.length,s:'Svaka ima moju preporuku i razlog, a većina zadataka čeka tvoj odgovor. Prva je: '+d.t+'.',cta:`<a class="btn pri" href="#odluke" data-a="goto" data-tab="odluke" data-id="dec-${d.id}">Počni s prvom</a>`+lnk('odluke','Sve odluke','ghost')};}
  if(mine.length){const t=mine[0];return {k:'task',i:'plan',lab:'Sljedeći korak',t:t.x,s:'Rok '+fdate(dueOf(t))+'.'+(t.n?' '+t.n:''),cta:tcta(t)};}
  return {k:'done',i:'check',lab:'Sljedeći korak',t:'Na tebi nema otvorenih stavki',s:'Claude može dalje: „Šta danas?“ iz stanja sistema odredi prioritete.',cta:pbBtn('today','Šta danas?','pri')};
}
/* ---------- Danas: dnevni pregled, upozorenja, rutina, dnevni unos ---------- */
const WDS=['ned','pon','uto','sri','čet','pet','sub'];
function dayName(k,short){const d=dOf(k),t=ymd(new Date()),y=ymdAdd(-1);const dd=d.getDate()+'. '+(d.getMonth()+1)+'.';if(k===t)return short?'Danas':'Danas, '+dd;if(k===y)return short?'Jučer':'Jučer, '+dd;return WDS[d.getDay()]+', '+dd;}
function dtiles(){
  const o=ops(),b=o.b,cap=capKM(),sp=spentAll(),p=cap?sp/cap:0,G=gates(),gok=G.filter(g=>g.ok).length,decs=openDecs(),T=allTasks(),t0=today0();
  const mine=T.filter(t=>t.o!=='claude'&&tst(t)!=='done'&&!waiting(t).length),due=mine.filter(t=>dueOf(t)<=t0).length,late=mine.filter(isLate).length;
  const nxt=mine.filter(t=>dueOf(t)>t0).sort((a,c)=>a.d-c.d)[0],blockN=T.filter(t=>tst(t)!=='done'&&waiting(t).length).length;
  const tl=(c,l,v,d,href,x)=>`<a class="dt${c?' '+c:''}" href="${href}"${x||''}><span class="dt-l">${c==='bad'||c==='warn'?ic('alert'):c==='ok'?ic('check'):''}<span>${esc(l)}</span>${c==='bad'?'<span class="sr">, problem</span>':c==='warn'?'<span class="sr">, pažnja</span>':''}</span><b class="dt-v tn">${esc(v)}</b><span class="dt-d">${esc(d)}</span></a>`;
  const goD=id=>` data-a="goto" data-tab="danas" data-id="${id}"`;
  const money=tl(p>=0.9?'bad':p>=0.75?'warn':'','Potrošeno',km(sp),'od '+km(cap)+' · ostalo '+km(Math.max(0,cap-sp)),'#finansije');
  const work=tl(late?'bad':'','Na tebi danas',String(due),late?late+' kasni':due?'rok je danas':nxt?'sljedeći rok '+fdate(dueOf(nxt)):'nema otvorenih zadataka','#plan');
  if(!isLive())return [work,
    tl(decs.length?'warn':'ok','Odluke',String(decs.length),decs.length?(blockN?'blokiraju '+pl(blockN,'zadatak','zadatka','zadataka'):'otvorene'):'sve su donesene','#odluke'),
    tl(gok===G.length?'ok':'','Kapija za novac',gok+'/'+G.length,gok===G.length?'otvorena: smiješ trošiti':'zatvorena: ne troši na oglase','#danas',goD('g-card')),
    money].join('');
  const td=(S.tests.days||{})[ymd(new Date())]||{};
  const cc=!isFinite(o.cpa)?'':o.cpa>b.be?(o.od>=5?'bad':'warn'):(o.cpa<=b.target&&o.od>=3?'ok':'');
  return [money,
    tl(o.pend?'warn':'','Narudžbe',String(o.od),'danas '+num(td.od)+' · čeka potvrdu '+o.pend,'#danas',goD('day-card')),
    tl(cc,'CPA',isFinite(o.cpa)?km(o.cpa,1):'—','break-even '+km(b.be,1)+' · cilj '+km(b.target,1),'#marketing'),
    tl(o.result>0?'ok':'','Rezultat',km(o.result),'procjena · isporučeno '+o.dl+' · odbijeno '+o.rf,'#finansije'),
    tl('','Kod kurira',km(o.owed),'u dostavi '+o.trans+' · za slanje '+o.ship,'#danas',goD('day-card')),
    work].join('');
}
const alRow=a=>`<div class="al ${a.lv}"><span class="al-i">${ic(a.lv==='info'?'info':'alert')}</span><div class="al-b"><b><span class="sr">${a.lv==='bad'?'Hitno: ':a.lv==='warn'?'Pažnja: ':'Informacija: '}</span>${esc(a.t)}</b><span>${esc(a.s)}</span></div>${a.act?`<div class="al-a">${a.act}</div>`:''}</div>`;
function rutState(){const r=S.chk.rut||{};return r.d===ymd(new Date())&&r.x&&typeof r.x==='object'?r.x:{};}
const rutItems=()=>[].concat.apply([],(isLive()?C.RUT.live:C.RUT.prep).map(g=>g[1]));
function rutCard(){
  const st=rutState(),G=isLive()?C.RUT.live:C.RUT.prep,all=rutItems(),dn=all.filter(x=>st[x[0]]).length;
  return `<section class="card o2" id="rut-card" aria-labelledby="ru-t"><div class="ch"><h2 id="ru-t">Dnevna rutina</h2><span class="sm mut" id="rut-n"><b class="tn">${dn}/${all.length}</b></span></div><p class="sub">${isLive()?'Test uživo: isti redoslijed svaki dan.':'Priprema: mali koraci svaki dan.'} Kvačice se poništavaju svaki dan.</p>
   ${G.map(g=>`<div class="rg"><div class="rgt">${esc(g[0])}</div>${g[1].map(x=>`<label class="rut"><input type="checkbox" data-a="rut" data-id="${x[0]}"${st[x[0]]?' checked':''}><span>${esc(x[1])}</span></label>`).join('')}</div>`).join('')}</section>`;
}
ACT.rut=el=>{const x=Object.assign({},rutState());if(el.checked)x[el.dataset.id]=1;else delete x[el.dataset.id];setp('chk.rut',{d:ymd(new Date()),x:x});const all=rutItems(),n=$('#rut-n');if(n)n.innerHTML='<b class="tn">'+all.filter(y=>x[y[0]]).length+'/'+all.length+'</b>';};
const minDay=()=>{const a=ymdAdd(-60);return a<C.START?a:C.START;};
function dayOut(k){
  const x=(S.tests.days||{})[k]||{},od=num(x.od),cf=num(x.cf),cx=num(x.cx),dl=num(x.dl),rf=num(x.rf),sp=num(x.sp),O=ops(),bits=[];
  if(od>0&&sp>0)bits.push('CPA dana '+km(sp/od,1));
  if(cf+cx>0)bits.push('potvrđeno '+pc(cf/(cf+cx)*100));
  if(dl+rf>0)bits.push('preuzeto '+pc(dl/(dl+rf)*100));
  const pp=(c,n,l)=>`<div class="pp${c&&n?' '+c:''}"><b class="tn">${n}</b><span>${esc(l)}</span></div>`;
  return `${bits.length?`<p class="sm"><b>Ovaj dan:</b> ${esc(bits.join(' · '))}</p>`:''}
   <div class="pipe" role="group" aria-label="Narudžbe od starta">${pp('warn',O.pend,'čeka potvrdu')}${pp('',O.ship,'za slanje')}${pp('',O.trans,'u dostavi')}${pp('ok',O.dl,'isporučeno')}${pp('bad',O.rf,'odbijeno')}</div>
   <p class="sm mut">Od starta: ${pl(O.od,'narudžba','narudžbe','narudžbi')}, potvrda ${isFinite(O.confR)?pc(O.confR):'—'}, preuzimanje ${isFinite(O.delR)?pc(O.delR):'—'} (kalkulator pretpostavlja ${pc(O.b.f.conf)} i ${pc(O.b.f.del)}). Kurir je uplatio ${km(O.t.cash)}.</p>`;
}
function dayHist(cur){
  const L=daysList().slice().reverse(),DD=S.tests.days||{};if(!L.length)return '';
  const rows=L.slice(0,UI.dayAll?400:10).map(k=>{const x=DD[k],od=num(x.od),sp=num(x.sp);return `<tr${k===cur?' class="on"':''}><td><button type="button" class="dlnk" data-a="dayset" data-d="${k}" aria-label="Uredi: ${esc(dayName(k))}">${esc(dayName(k,1))}</button></td><td class="num">${fmt(sp,0)}</td><td class="num">${od}</td><td class="num">${num(x.cf)}</td><td class="num">${num(x.sh)}</td><td class="num">${num(x.dl)}</td><td class="num">${num(x.rf)}</td><td class="num">${fmt(num(x.cash),0)}</td><td class="num">${od>0&&sp>0?fmt(sp/od,1):'—'}</td></tr>`;}).join('');
  return `<details class="dh"${UI.dayHist?' open':''}><summary>Prethodni dani (${L.length})</summary><div class="tw"><table class="dtab"><thead><tr><th>Dan</th><th class="num">Reklame KM</th><th class="num">Narudžbe</th><th class="num">Potvrđene</th><th class="num">Poslane</th><th class="num">Isporučene</th><th class="num">Odbijene</th><th class="num">Uplata KM</th><th class="num">CPA</th></tr></thead><tbody>${rows}</tbody></table></div>${L.length>10&&!UI.dayAll?A('dayall','Pokaži sve dane','ghost sm'):''}</details>`;
}
function dayCard(){
  const k=UI.day||ymd(new Date()),x=(S.tests.days||{})[k]||{},isT=k===ymd(new Date());
  if(!isLive()&&!UI.dayOpen)return `<section class="card o3" id="day-card" aria-labelledby="dy-t"><div class="ch"><h2 id="dy-t">Dnevni unos</h2></div><p class="sub">Počinje kad uključiš oglase. Svako veče 2 minute: potrošnja, narudžbe, potvrde, isporuke i uplate kurira. Iz toga se računaju pregled i upozorenja.</p><div class="btns">${A('dayopen','Otvori unos','ghost sm')}</div></section>`;
  const f=DK.map(d=>`<div class="df"><label for="dy-${d[0]}">${esc(d[1])}</label><input id="dy-${d[0]}" data-f="tests.days.${k}.${d[0]}" data-n inputmode="${d[2]}" data-live="day" value="${esc(x[d[0]]===undefined?'':x[d[0]])}" autocomplete="off"></div>`).join('');
  return `<section class="card o3" id="day-card" aria-labelledby="dy-t">
   <div class="ch"><h2 id="dy-t">Dnevni unos</h2><div class="dsw" role="group" aria-label="Dan za unos"><button type="button" class="ibtn" data-a="dayprev" aria-label="Prethodni dan"${k<=minDay()?' disabled':''}>${ic('back')}</button><b>${esc(dayName(k))}</b><button type="button" class="ibtn" data-a="daynext" aria-label="Sljedeći dan"${isT?' disabled':''}>${ic('arrow')}</button></div></div>
   <p class="sub">Uveče, 2 minute: Ads Manager, Shopify i kurir. Prazno polje znači nula.</p>
   <div class="dform">${f}<div class="df w"><label for="dy-nt">Bilješka dana</label><input id="dy-nt" data-f="tests.days.${k}.nt" data-live="day" value="${esc(x.nt||'')}" placeholder="Šta se desilo: odbijen oglas, kurir kasni, komentar kupca…" autocomplete="off"></div></div>
   <p class="sm mut dkey"><b>Potvrđene:</b> kupac je potvrdio pozivom ili Viberom. <b>Isporučene:</b> preuzeo je i platio kuriru. <b>Odbijene:</b> nije preuzeo ili je paket vraćen. <b>Uplata kurira:</b> novac koji je stigao na račun.</p>
   <div id="dy-out">${dayOut(k)}</div>${dayHist(k)}</section>`;
}
LIVE.day=()=>{const o=$('#dy-out');if(o)o.innerHTML=dayOut(UI.day||ymd(new Date()));const t=$('#dts');if(t){t.innerHTML=dtiles();t.className='dts'+(isLive()?' live':'');}vitalsDraw();pendingRender=true;};
const refocus=sel=>{const f=$(sel);if(f&&!f.disabled)f.focus({preventScroll:true});};
ACT.dayopen=()=>{UI.dayOpen=true;render();refocus('#dy-sp');};
ACT.dayprev=()=>{UI.day=ymdAdd(-1,UI.day||ymd(new Date()));render();refocus('[data-a="dayprev"]');};
ACT.daynext=()=>{const n=ymdAdd(1,UI.day||ymd(new Date())),t=ymd(new Date());UI.day=n>t?t:n;render();refocus(UI.day===t?'[data-a="dayprev"]':'[data-a="daynext"]');};
ACT.dayjump=(el,e)=>{if(e&&e.preventDefault)e.preventDefault();UI.day=(el.dataset&&el.dataset.d)||ymd(new Date());UI.dayOpen=true;gotoId('danas','day-card');};
ACT.dayset=el=>{UI.day=el.dataset.d;UI.dayHist=true;gotoId('danas','day-card');};
ACT.dayall=()=>{UI.dayAll=true;UI.dayHist=true;render();};
ACT.lateGo=()=>{UI.filt='late';go('plan');};

VIEWS.danas=()=>{
  const dn=dayNo(),T=allTasks(),done=T.filter(t=>tst(t)==='done').length,pct=T.length?done/T.length*100:0;
  const mine=T.filter(t=>t.o!=='claude'&&tst(t)!=='done'&&!waiting(t).length).sort((a,b)=>a.d-b.d).slice(0,6);
  const waitN=T.filter(t=>t.o!=='claude'&&tst(t)!=='done'&&waiting(t).length).length;
  const decs=openDecs(),live=isLive();
  const cl=T.filter(t=>t.o!=='ti'&&t.pb&&tst(t)!=='done'&&!waiting(t).length).sort((a,b)=>a.d-b.d).slice(0,5);
  const G=gates(),gok=G.filter(g=>g.ok).length,sp=spentAll(),cap=capKM(),b=calc(),nx=nextStep(),PM=phaseMap(),cur=PM.findIndex(p=>!p.ok);
  const al=alerts().filter(a=>a.k!==nx.key&&!(nx.k==='late'&&a.k==='late'));
  const phases=C.PH.map(p=>{const ts=T.filter(t=>t.ph===p.id);const d=ts.filter(t=>tst(t)==='done').length;const q=ts.length?d/ts.length*100:0;return `<div class="pbar"><div class="n">${esc(p.n)}<div class="sm mut">${esc(p.d)}</div></div>${bar(q)}<div class="p">${d}/${ts.length}</div></div>`;}).join('');
  const auto=S.chk.ad||{};
  const aut=[['gmail','Gmail nacrti (dobavljač, kuriri, Agencija)','Napravljeno: nacrti čekaju u tvom Gmailu. Ništa nije poslano.'],['weekly','Sedmični pregled, ponedjeljkom ujutro','Podešeno: svakog ponedjeljka čita ovo stanje i priprema plan.'],['shop','Shopify probna prodavnica','Napravljeno: prazan predložak, bez objave i bez plaćanja.']].map(a=>`<div class="gate ${auto[a[0]]?'ok':'no'}"><div class="mk">${auto[a[0]]?ic('check'):ic('circle')}</div><div><b>${esc(a[1])}</b><div class="sm mut">${esc(auto[a[0]]||'Još nije urađeno.')}</div></div></div>`).join('');
  const gateRows=G.map(g=>`<div class="gate ${g.ok?'ok':'no'}"><div class="mk">${g.ok?ic('check'):ic('lock')}</div><div class="gt">${esc(g.t)}</div>${g.ok?'':lnk(g.tab,'Riješi')}</div>`).join('');
  const sub=longDate(new Date())+' · '+(dn<1?'start za '+(1-dn)+(1-dn===1?' dan':' dana'):'dan '+dn+(dn<=30?' od 30':', retention test do dana 75'))+' · faza: '+phaseName();
  const nBad=al.filter(a=>a.lv==='bad').length;
  return `${page('Danas',sub,`<a class="btn sm hzb" href="#hitno">${ic('alert')}Hitno</a><button type="button" class="btn ghost sm" data-a="ctxcopy">${ic('copy')}Kopiraj stanje za Claudea</button>`)}
  <section class="dts${live?' live':''}" id="dts" aria-label="Dnevni pregled">${dtiles()}</section>
  <section class="next ${nx.k}" aria-labelledby="nx-t"><div class="nx-i">${ic(nx.i)}</div><div class="nx-b"><div class="eyebrow">${esc(nx.lab)}</div><h2 id="nx-t">${esc(nx.t)}</h2><p>${esc(nx.s)}</p></div><div class="nx-a">${nx.cta}</div></section>
  <div class="dgrid mt">
  <div class="dl">
   <section class="card o1" id="al-card" aria-labelledby="al-t"><div class="ch"><h2 id="al-t">Upozorenja${al.length?` <span class="chip ${nBad?'r':'w'}">${al.length}</span>`:''}</h2><a class="more" href="#hitno">Hitno →</a></div>
    <div class="list" id="alerts">${al.length?al.map(alRow).join(''):`<div class="empty ok">${ic('check')}<span>${live?'Nema upozorenja. Brojke su u granicama.':'Nema upozorenja. Kad krenu oglasi, ovdje se javlja sve što traži reakciju: limit, CPA, potvrde, odbijene pošiljke i kurir.'}</span></div>`}</div></section>
   ${dayCard()}
   <section class="card o4" aria-labelledby="r-t"><div class="ch"><h2 id="r-t">Tvoj red</h2><a class="more" href="#plan">Cijeli plan →</a></div><p class="sub">Ono što samo ti možeš uraditi, po roku.</p>
    <div class="list">${mine.length?mine.map(t=>taskRow(t,{clamp:1})).join(''):`<div class="empty">${ic('check')}Sve što je na tebi je urađeno.</div>`}</div>${waitN?`<p class="sm mut mt">${pl(waitN,'zadatak čeka','zadatka čekaju','zadataka čeka')} tvoje odluke.</p>`:''}</section>
   <section class="card o6" aria-labelledby="d-t"><div class="ch"><h2 id="d-t">Čeka tvoju odluku</h2><a class="more" href="#odluke">Sve odluke →</a></div><p class="sub">${pl(decs.length,'otvorena odluka','otvorene odluke','otvorenih odluka')}</p>
    <div class="list">${decs.length?decs.slice(0,6).map(d=>`<a class="drow" href="#odluke" data-a="goto" data-tab="odluke" data-id="dec-${d.id}"><span class="dk">${d.kind==='approve'?'Odobri':'Odluči'}</span><span class="dx"><b>${esc(d.t)}</b><small>${esc(d.q)}</small></span>${ic('chev')}</a>`).join(''):`<div class="empty">${ic('check')}Sve odluke su donesene.</div>`}</div></section>
   <section class="card o8" aria-labelledby="c-t"><div class="ch"><h2 id="c-t">Claude može odmah</h2><a class="more" href="#ai">Svi playbooki →</a></div><p class="sub">Zadaci koje Claude radi iz stanja sistema. Jedan klik pokreće playbook.</p>
    <div class="list">${cl.length?cl.map(t=>taskRow(t,{clamp:1})).join(''):`<div class="empty">${ic('check')}Nema zadataka za Claudea koji ne čekaju tvoju odluku.</div>`}</div>
    <div class="btns">${pbBtn('today','Šta danas? (Claude odredi prioritete)','pri')}${pbBtn('weekly','Sedmični izvještaj','ghost')}</div></section>
  </div>
  <div class="dr">
   ${rutCard()}
   <section class="card o5" id="g-card" aria-labelledby="g-t"><div class="ch"><h2 id="g-t">Kapija za novac</h2></div>
    <div class="gwrap">${ring(G)}<div><b class="gs">${gok===G.length?'Kapija je otvorena':'Kapija je zatvorena'}</b><p class="sm mut">${gok} od ${G.length} uslova ispunjeno. Dok nije svih ${G.length}, ne troši novac na reklame.</p></div></div>
    <div class="list">${gateRows}</div></section>
   <section class="card o7 money" aria-labelledby="m-t"><div class="ch"><h2 id="m-t">Novac</h2><a class="more" href="#finansije">Finansije →</a></div>
    <div class="mn"><b>${km(sp)}</b><span>potrošeno do sada od ${km(cap)}</span></div>${bar(cap?sp/cap*100:0,sp/cap>0.8?'bad':'')}
    <div class="m3"><div><span>preostalo do limita</span><b>${km(cap-sp)}</b></div><div><span>break-even CPA</span><b>${fmt(b.be,1)} KM</b></div><div class="${b.cpa>b.be?'bad':''}"><span>modelirani CPA</span><b>${isFinite(b.cpa)?fmt(b.cpa,1)+' KM':'—'}</b></div></div>
    <p class="sm mut mt">Plaćeni test traje 30 dana, a retention test do dana 75. Limit ${km(cap)} ≈ 500 € je maksimalni gubitak. Model pokazuje koliko oglasi smiju koštati po narudžbi; stvarne brojke dolaze iz dnevnog unosa.</p></section>
   <section class="card o9" aria-labelledby="p-t"><div class="ch"><h2 id="p-t">Plan po fazama</h2><span class="sm mut"><b class="tn">${done}/${T.length}</b> zadataka urađeno</span></div>${bar(pct)}${phases}</section>
   <section class="card o10" aria-labelledby="a-t"><div class="ch"><h2 id="a-t">Šta je automatizirano</h2></div><p class="sub">Dozvole koje si dao i šta je urađeno po njima. Claude priprema, ti odlučuješ i odobravaš.</p>${aut}
    <p class="sm mut mt">Generisanje kreativa (slike, video, glas) troši kredite na tvojim nalozima. Prije svakog generisanja javljam cijenu i čekam tvoje „da“.</p></section>
  </div>
  </div>
  ${sec('Gdje smo u strategiji','Pet faza iz PDF-a: veliko tržište, ulazna prilika, privlačenje, zadržavanje, skaliranje.')}
  <div class="strip">${PM.map((p,i)=>`<a class="stp${p.ok?' ok':''}${i===cur?' cur':''}" href="#${p.tab}"><span class="sn">${p.ok?ic('check'):esc(p.n.slice(0,2))}</span><b>${esc(p.n.slice(3))}</b><span class="ev">${esc(p.ev)}</span><span class="st">${p.ok?'gotovo':i===cur?'sada':'čeka'}</span></a>`).join('')}</div>`;
};

/* ===================== prikaz: HITNO ===================== */
ACT.hz=(el,e)=>{if(e&&e.preventDefault)e.preventDefault();UI.hzOpen=el.dataset.k;gotoId('hitno','hz-'+el.dataset.k);};
ACT.tplgo=(el,e)=>{if(e&&e.preventDefault)e.preventDefault();gotoId('hitno','tpl-'+el.dataset.id);};
ACT.tplcopy=el=>{copyText(tplText(el.dataset.id),'Šablon je kopiran. Zamijeni [zagrade] prije slanja.');};
ACT.incnew=el=>{const k=el.dataset.k;if(!HZ(k))return;if(!incOpen().some(x=>x.k===k)){const a=incAll().slice();a.push({id:'i'+Date.now(),k:k,at:Date.now(),done:0,st:{}});setp('chk.inc',a.slice(-40));toast('Problem je otvoren. Vidi se na ekranu Danas dok ga ne zatvoriš.');}UI.hzOpen=k;gotoId('hitno','hz-'+k);};
ACT.incdone=el=>{const a=incAll().map(x=>x.id===el.dataset.id?Object.assign({},x,{done:Date.now()}):x);setp('chk.inc',a.slice(-40));toast('Problem je zatvoren.');render();};
ACT.hzask=()=>{UI.pb='crisis';UI.auto=false;go('ai');};
ACT.hzai=el=>{const h=HZ(el.dataset.k);if(!h)return;setp('chk.pre',Object.assign({},S.chk.pre||{},{crisis:{sit:h.t,opis:''}}));UI.pb='crisis';UI.auto=false;go('ai');};
LIVE.inc=el=>{const m=/^chk\.inc\.(\d+)\./.exec(el.dataset.f||'');if(!m)return;const x=(S.chk.inc||[])[+m[1]];if(!x)return;const pr=incProg(x),c=$('#incp-'+x.id);if(c)c.textContent='u toku · '+pr[0]+'/'+pr[1];};
const telOf=v=>{const m=/(\+?\d[\d\s\/.-]{5,}\d)/.exec(String(v||''));return m?m[1].replace(/[^\d+]/g,''):'';};
const konCall=k=>{const t=telOf((S.chk.kon||{})[k]);return t?`<a class="btn ghost sm" href="tel:${esc(t)}">Pozovi</a>`:'';};
LIVE.kon=el=>{const k=(el.dataset.f||'').split('.').pop(),c=$('#konl-'+k);if(c)c.innerHTML=konCall(k);};
AFTER.hitno=()=>{if(UI.hzOpen){const d=document.getElementById('hz-'+UI.hzOpen);if(d)d.open=true;UI.hzOpen='';}};
function hzCard(h){
  const all=incAll(),x=incOpen().find(i=>i.k===h.k),idx=x?(S.chk.inc||[]).indexOf(x):-1,pr=x?incProg(x):null;
  const li=(arr,off)=>arr.map((s,j)=>{const i=off+j;return x?`<li><input type="checkbox" id="st-${h.k}-${i}" data-f="chk.inc.${idx}.st.${i}" data-live="inc"${x.st&&x.st[i]?' checked':''}><label for="st-${h.k}-${i}">${esc(s)}</label></li>`:`<li><span>${esc(s)}</span></li>`;}).join('');
  const tp=h.tpl?(C.TPL||[]).find(t=>t.id===h.tpl):null;
  const past=all.filter(i=>i.k===h.k&&i.done).length;
  return `<details class="hz${h.sev==='r'?' r':''}${x?' on':''}" id="hz-${h.k}"${x?' open':''}>
   <summary><span class="hz-i">${ic(h.i)}</span><span class="hz-t"><b>${esc(h.t)}</b><span>${esc(h.sy)}</span></span>${x?`<span class="chip w" id="incp-${x.id}">u toku · ${pr[0]}/${pr[1]}</span>`:h.sev==='r'?chip('ozbiljno','r'):''}</summary>
   <div class="hz-b">
    ${x?`<p class="sm mut">Otvoreno ${esc(ftime(x.at))}. Označavaj korake kako ih završavaš.</p>`:''}
    <div class="hz-cols">
     <div><h3>Odmah</h3><ol class="hz-s${x?' ck':''}">${li(h.now,0)}</ol></div>
     <div><h3>Danas i sutra</h3><ol class="hz-s${x?' ck':''}" start="${h.now.length+1}">${li(h.day,h.now.length)}</ol></div>
     <div class="hz-no"><h3>Ne radi</h3><ul>${h.no.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></div>
    </div>
    ${tp?`<div class="hz-tp"><div class="ch"><h3>${esc(tp.t)}</h3><button type="button" class="btn ghost sm" data-a="tplcopy" data-id="${tp.id}">${ic('copy')}Kopiraj</button></div><p class="tpx">${esc(tplText(tp.id))}</p></div>`:''}
    <div class="btns">${x?A('incdone','Riješeno, zatvori problem','ok sm',{id:x.id}):A('incnew','Počni: prati korake','pri sm',{k:h.k})}${A('hzai','Pitaj Claudea za ovu situaciju','ghost sm',{k:h.k})}${h.tab?lnk(h.tab,'Otvori: '+TL[h.tab]):''}</div>
    ${past?`<p class="sm mut">Ranije riješeno: ${past}×.</p>`:''}
   </div></details>`;
}
VIEWS.hitno=()=>{
  const open=incOpen(),groups=[];(C.HZ||[]).forEach(h=>{if(!groups.includes(h.g))groups.push(h.g);});
  const done=incAll().filter(x=>x.done).slice(-10).reverse();
  const kon=S.chk.kon||{};
  return `${page('Hitno','Kad nešto krene po zlu: šta odmah, šta danas, šta nikako. Prvo zaustavi trošak ili rizik, pa rješavaj redom.',A('hzask','Opiši problem Claudeu','ghost sm'))}
  ${open.length?`<div class="note w"><b>U toku: ${pl(open.length,'problem','problema','problema')}.</b> Koraci su označeni u situaciji ispod. Problem se vidi na ekranu Danas dok ga ne zatvoriš.</div>`:`<div class="note ok"><b>Sada nema otvorenih problema.</b> Kad se nešto desi, otvori situaciju i klikni „Počni: prati korake“: koraci se pamte i problem ostaje na ekranu Danas dok ga ne zatvoriš.</div>`}
  ${groups.map(g=>`<h2>${esc(g)}</h2><div class="hzl">${C.HZ.filter(h=>h.g===g).map(hzCard).join('')}</div>`).join('')}
  ${sec('Šabloni poruka','Kopiraj, zamijeni [zagrade] i pošalji. Bez obećanja o učinku i bez zdravstvenih tvrdnji.')}
  <div class="tpls">${(C.TPL||[]).map(t=>`<section class="tpl" id="tpl-${t.id}" aria-labelledby="tpl-${t.id}-h"><div class="ch"><h3 id="tpl-${t.id}-h">${esc(t.t)}</h3><button type="button" class="btn ghost sm" data-a="tplcopy" data-id="${t.id}" aria-label="Kopiraj šablon: ${esc(t.t)}">${ic('copy')}Kopiraj</button></div><p class="sm mut">${esc(t.w)}</p><p class="tpx">${esc(tplText(t.id))}</p></section>`).join('')}</div>
  ${sec('Važni kontakti','Upiši jednom, da ih u stresu ne tražiš po telefonu. Broj telefona dobija dugme za poziv.')}
  <div class="kon">${(C.KON||[]).map(k=>`<div class="kn"><label for="kon-${k[0]}">${esc(k[1])}</label><div class="kn-r"><input id="kon-${k[0]}" data-f="chk.kon.${k[0]}" data-live="kon" value="${esc(kon[k[0]]||'')}" placeholder="${esc(k[2])}" autocomplete="off"><span id="konl-${k[0]}">${konCall(k[0])}</span></div></div>`).join('')}</div>
  ${done.length?`<details class="dh mt"><summary>Riješeni problemi (${done.length})</summary><div class="list">${done.map(x=>{const h=HZ(x.k)||{t:x.k};return `<div class="li"><span class="when">${esc(fdate(new Date(x.at)))}</span><span class="txt">${esc(h.t)}</span><span class="sm mut">zatvoreno ${esc(ftime(x.done))}</span></div>`;}).join('')}</div></details>`:''}`;
};

/* ===================== prikaz: ODLUKE ===================== */
ACT.dec=el=>{DG.dec++;const id=el.dataset.id,v=el.dataset.v;if(dv(id)===v){delp('dec.'+id);}else{setp('dec.'+id,v);setp('dec.at_'+id,Date.now());}render();};
ACT.decm=el=>{DG.dec++;const id=el.dataset.id,v=el.dataset.v;const a=Array.isArray(dv(id))?dv(id).slice():[];const i=a.indexOf(v);if(i>=0)a.splice(i,1);else a.push(v);setp('dec.'+id,a);setp('dec.at_'+id,Date.now());render();};
ACT.rec=el=>{const d=D(el.dataset.id);if(!d)return;if(d.kind==='many')setp('dec.'+d.id,d.opts.filter(o=>o.rec).map(o=>o.id));else if(d.kind==='one'){const o=d.opts.find(x=>x.rec);if(o)setp('dec.'+d.id,o.id);}setp('dec.at_'+d.id,Date.now());render();};
ACT.allrec=()=>{C.DEC.filter(d=>(d.kind==='one'||d.kind==='many')&&!decided(d.id)).forEach(d=>ACT.rec({dataset:{id:d.id}}));toast('Preporuke su prihvaćene za sve otvorene odluke.');};
function dcard(d){
  const set=decided(d.id),v=dv(d.id);let body='';
  if(d.kind==='one'||d.kind==='many'){
    const sel=o=>d.kind==='many'?(Array.isArray(v)&&v.includes(o.id)):v===o.id;
    body=`<div class="opts" role="group" aria-label="${esc(d.t)}">${d.opts.map(o=>`<button type="button" class="opt ${sel(o)?'on':''}" data-a="${d.kind==='many'?'decm':'dec'}" data-id="${d.id}" data-v="${esc(o.id)}" aria-pressed="${sel(o)}"><span class="dot">${ic('check')}</span><span class="tx"><b>${esc(o.l)} ${o.rec?chip('preporuka','a'):''}</b>${o.d?`<span class="dsc">${esc(o.d)}</span>`:''}</span></button>`).join('')}</div>`;
    if(d.opts.some(o=>o.rec)&&!set)body+=A('rec','Prihvati preporuku','sm',{id:d.id});
  }else if(d.kind==='text'){
    body=`<label for="dt-${d.id}" class="sm">Upiši</label><input id="dt-${d.id}" data-f="dec.${d.id}" value="${esc(v||'')}" placeholder="${esc(d.ph||'')}">`;
  }else{
    body=`<div class="btns">${A('dec',v==='yes'?'✓ Odobreno':'Odobravam',v==='yes'?'ok':'pri',{id:d.id,v:'yes'})}${A('dec',v==='no'?'✓ Ne odobravam':'Ne odobravam',v==='no'?'sel':'ghost',{id:d.id,v:'no'})}</div>`;
  }
  const at=S.dec['at_'+d.id],no=d.kind==='approve'&&v==='no';
  return `<div class="dcard ${set?'':'open'}" id="dec-${d.id}"><div class="dhead"><h3>${esc(d.t)}</h3><span class="dst">${set?chip(no?'ne':'odlučeno',no?'':'g')+(at?`<span class="sm mut">${ftime(at)}</span>`:''):chip('otvoreno','w')}</span></div><p>${esc(d.q)}</p>${d.why?`<p class="sm mut">${esc(d.why)}</p>`:''}${body}</div>`;
}
ACT.dfilt=el=>{UI.dfilt=el.dataset.v;render();};
VIEWS.odluke=()=>{
  const f=UI.dfilt,keep=d=>f==='all'||!decided(d.id);
  const g1=C.DEC.filter(d=>!d.perm&&d.kind!=='approve'&&keep(d)),g2=C.DEC.filter(d=>d.kind==='approve'&&!d.perm&&keep(d)),g3=C.DEC.filter(d=>d.perm&&keep(d));
  const open=openDecs().length;
  const seg=`<div class="segc" role="group" aria-label="Filter odluka">${[['all','Sve ('+C.DEC.length+')'],['open','Samo otvorene ('+open+')']].map(x=>`<button type="button" class="sg${f===x[0]?' on':''}" data-a="dfilt" data-v="${x[0]}" aria-pressed="${f===x[0]}">${esc(x[1])}</button>`).join('')}</div>`;
  const grp=(t,s,a)=>a.length?sec(t,s)+a.map(dcard).join(''):'';
  return `${page('Odluke','Svaka odluka ima moju preporuku i razlog. Tvoja riječ je konačna i možeš je promijeniti kad god hoćeš. '+open+' otvorenih.')}
  <div class="btns">${A('allrec','Prihvati sve preporuke za otvorene odluke','pri')}</div>${seg}
  ${grp('Poslovne odluke','',g1)}${grp('Odobrenje novca','Ništa ne trošim bez ovog.',g2)}${grp('Dozvole za automatizaciju','Šta smijem raditi sam. Slanje poruka i objava uvijek ostaje na tebi.',g3)}
  ${f==='open'&&!open?`<div class="empty">${ic('check')}Sve odluke su donesene.</div>`:''}
  <details class="dh mt" id="dg"><summary>Izbor ne radi? Dijagnostika</summary><p class="sm mut">Dodirni neku opciju odluke, pa otvori ovo i pošalji mi šta piše (ili sliku ekrana).</p><pre class="dgp" id="dg-out">${esc(dgText())}</pre></details>`;
};
AFTER.odluke=()=>{const d=$('#dg');if(d&&UI.dgOpen)d.open=true;};

/* ===================== prikaz: PLAN ===================== */
ACT.tadd=()=>{const x=($('#nt-x')||{}).value||'';if(!x.trim()){toast('Upiši naziv zadatka.');return;}const o=$('#nt-o').value,d=num($('#nt-d').value,dayNo()+3);const a=Array.isArray(S.tasks.c)?S.tasks.c.slice():[];a.push({id:'c'+Date.now().toString(36),ph:curPhase(),o:o,d:Math.max(0,d-1),x:x.trim().slice(0,200),custom:1});setp('tasks.c',a);render();};
ACT.tdel=el=>{const a=(S.tasks.c||[]).filter(t=>t.id!==el.dataset.id);setp('tasks.c',a);render();};
ACT.aitasks=()=>{const items=parseTasks((RUN&&RUN.text)||(S.ai[UI.pb]||{}).text);if(!items.length)return;const a=Array.isArray(S.tasks.c)?S.tasks.c.slice():[];items.forEach((it,i)=>a.push({id:'c'+Date.now().toString(36)+i,ph:curPhase(),o:/claude/i.test(it.s)?'claude':'zajedno',d:Math.max(0,dayNo()+6),x:(it.s?'['+it.s+'] ':'')+it.x,custom:1}));setp('tasks.c',a);toast(items.length+' zadataka dodano u plan.');render();};
VIEWS.plan=()=>{
  const T=allTasks();const f=UI.filt;
  const keep=t=>f==='all'||(f==='mine'&&t.o!=='claude')||(f==='claude'&&t.o!=='ti')||(f==='late'&&isLate(t));
  const seg=`<div class="segc" role="group" aria-label="Filter zadataka">${[['all','Sve'],['mine','Moje (ti + zajedno)'],['claude','Claude'],['late','Kasne']].map(x=>`<button type="button" class="sg${f===x[0]?' on':''}" data-a="filt" data-v="${x[0]}" aria-pressed="${f===x[0]}">${esc(x[1])}</button>`).join('')}</div>`;
  const rows=C.PH.map(p=>{
    const ts=T.filter(t=>t.ph===p.id&&keep(t)).sort((a,b)=>a.d-b.d);const all=T.filter(t=>t.ph===p.id);const d=all.filter(t=>tst(t)==='done').length;
    if(!ts.length)return '';
    return `<h2>${p.id+1}. ${esc(p.n)}</h2><p class="sub">${esc(p.d)} · ${d}/${all.length} urađeno</p><div class="card"><div class="list">${ts.map(t=>taskRow(t,{anchor:1,note:1,cycle:1,del:1,pbl:'Claude'})).join('')}</div></div>`;
  }).join('');
  return `${page('Plan od 30 dana','Rokovi se računaju od starta ('+C.START.split('-').reverse().join('.')+'). Klikni na krug da označiš zadatak kao gotov, a na status da ga promijeniš.')}
  ${seg}${rows||`<div class="empty">${ic('check')}Nema zadataka za ovaj filter.</div>`}
  ${sec('Dodaj zadatak')}<div class="card"><div class="f2"><div class="w2"><label for="nt-x">Zadatak</label><input id="nt-x" maxlength="200"></div><div><label for="nt-o">Ko</label><select id="nt-o"><option value="ti">Ti</option><option value="claude">Claude</option><option value="zajedno">Zajedno</option></select></div><div><label for="nt-d">Rok (dan od 30)</label><input id="nt-d" inputmode="numeric" value="${dayNo()+3}"></div></div><div class="btns">${A('tadd','Dodaj u plan','pri')}</div></div>`;
};

/* ===================== prikaz: PRILIKE (struktura iz PDF-a) ===================== */
function oppGate(){
  const bs=bmStats(),um3=['q1','q2','q3'].filter(k=>umv(k).length>=20).length;
  const rows=[['Domaće ponude s cijenama: '+bs.np+' od najmanje 5',bs.np>=5],['Tvoja potvrda da si pregledao domaće tržište i cijene',!!S.opp.bmok],['Ulazni avatar izabran: '+(dlabel('d_avatar')||'nije odlučeno'),decided('d_avatar')],['Unique Mechanism: tri pitanja odgovorena ('+um3+' od 3)',umDone()]];
  return rows.map(r=>`<div class="gate ${r[1]?'ok':'no'}"><div class="mk">${r[1]?ic('check'):ic('lock')}</div><div>${esc(r[0])}</div></div>`).join('')+(oppOk()?'<div class="note ok"><b>Prilika je provjerena.</b> Ovaj uslov kapije za novac je ispunjen.</div>':'<div class="note w"><b>Prilika još nije provjerena.</b> Dok nije, kapija za novac ostaje zatvorena.</div>');
}
function bmSum(){
  const b=bmStats(),mine=fv('price');
  const w=isFinite(b.med1)&&b.med1>0?calc({price:b.med1}):null;
  const wi=w&&isFinite(w.cpa)?' Pri cijeni od '+km(b.med1,1)+' (domaći medijan) i ostalim pretpostavkama iz Finansija break-even CPA je '+km(w.be,2)+', a modelirani CPA '+km(w.cpa,2)+', pa je prva narudžba '+(w.profit>=0?'u plusu '+km(w.profit,2):'u minusu '+km(-w.profit,2))+' prije fiksnih troškova.':'';
  const cmp=isFinite(b.med1)&&b.med1>0?(mine>=b.med1?' To je '+fmt((mine/b.med1-1)*100,0)+'% iznad domaćeg medijana.':' To je '+fmt((1-mine/b.med1)*100,0)+'% ispod domaćeg medijana.'):'';
  return `<div class="grid g4">${kpi(String(b.n),'ponuda u tabeli ('+b.ver+' provjereno na oglasu)')}${kpi(isFinite(b.med1)?km(b.med1,0):'—','medijan cijene za 1 pakovanje (raspon '+(isFinite(b.min1)?fmt(b.min1,0)+'–'+fmt(b.max1,0):'—')+' KM)')}${kpi(isFinite(b.med3)?km(b.med3,1):'—','medijan cijene po komadu u paketu od 3')}${kpi(b.flag+' od '+b.n,'ponuda s izrazima koje skener tvrdnji označava (ostale mogu imati neodobrene tvrdnje koje skener ne zna)',b.n&&b.flag>b.n/2?'bad':'')}</div>
  <p class="sm mut">Naša pretpostavka u Finansijama je ${km(mine,0)} za jedno pakovanje.${cmp}${wi} Pouzeće nudi ${b.cod} od ${b.n} ponuda, pa je plaćanje pri dostavi ovdje očekivano, a ne prednost. Rizik: ponude koje obećavaju potenciju mogu bolje konvertovati od naše usklađene poruke, pa CVR iz Finansija (${pc(fv('cvr'),1)}) treba tretirati kao pretpostavku dok je test ne izmjeri.</p>`;
}
function umStatus(){
  const n=['q1','q2','q3'].filter(k=>umv(k).length>=20).length;
  const hits=scan(['q1','q2','q3','name','proof'].map(umv).join('\n'));
  return `<p class="sm">${chip(n+' od 3 odgovora',n===3?'g':'w')} Svaki odgovor treba imati najmanje 20 znakova. Iza imena mora stajati vjerodostojna logika i dokument koji možemo pokazati, a ne samo dobar naziv.</p>${hits.length?`<div class="note w"><b>Provjeri riječi:</b> ${Array.from(new Set(hits.map(h=>'„'+h.w+'“'))).slice(0,10).map(esc).join(', ')}. Mehanizam smije stajati samo uz odobrene tvrdnje (tab Usklađenost).</div>`:''}`;
}
function clDetail(){
  const c=clusters().find(x=>x.k===UI.opp.cl)||clusters()[0];if(!c)return '';
  const forms=Object.keys(c.f).sort((a,b)=>c.f[b]-c.f[a]).map(f=>esc(f)+' '+c.f[f]).join(', ');
  return `<p class="sm"><b>${esc(c.k)}:</b> ${c.n} brendova, ${fmt(c.v/1e6,2)} mil. posjeta mjesečno, rast posjeta Jul→Okt (medijan) ${isFinite(c.g)?(c.g>0?'+':'')+fmt(c.g,0)+'%':'—'}, ${fmt(c.ads,0)} aktivnih oglasa. Forme: ${forms}.</p>
  <div class="tw cw"><table class="stack cst"><thead><tr><th>Brend</th><th>Forma</th><th>Kome se obraćaju</th><th>Problem → obećanje</th><th class="num">Posjete</th><th class="num">Rast</th></tr></thead><tbody>${c.b.map(x=>`<tr><td data-l="Brend"><b>${isHttps(x.u)?`<a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.b)}</a>`:esc(x.b)}</b></td><td data-l="Forma">${esc(x.f)}</td><td class="sm" data-l="Kome se obraćaju">${esc(x.w)}</td><td class="sm" data-l="Problem → obećanje">${esc(x.a)}</td><td class="num" data-l="Posjete">${fmt(x.v,0)}</td><td class="num" data-l="Rast">${esc(x.g)}</td></tr>`).join('')}</tbody></table></div>`;
}
function levers(){
  const use=Object.keys((S.tests&&S.tests.use)||{}).filter(k=>S.tests.use[k]).map(id=>(C.ANG.find(a=>a.id===id)||{}).t).filter(Boolean);
  const adv=S.bp.p1_advertorial&&S.bp.p1_advertorial.ok;
  const rows=[['Proizvod i format',dlabel('d_format'),'odluke'],['Sastojak',dlabel('d_hero'),'odluke'],['Mehanizam djelovanja',umv('name')||(umDone()?'odgovoreno u radnom listu ispod':''),'prilike'],['Ciljna grupa',dlabel('d_avatar'),'odluke'],['Marketing angle',use.join('; '),'marketing'],['Način objašnjavanja problema',adv?'advertorial je odobren':'','shop']];
  return `<div class="tw"><table class="stack"><thead><tr><th>Poluga diferencijacije</th><th>Naš izbor</th><th>Status</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td data-l="Poluga"><b>${esc(r[0])}</b></td><td data-l="Naš izbor">${esc(r[1]||'nije izabrano')}</td><td data-l="Status">${r[1]?chip('izabrano','g'):chip('otvoreno','r')}</td><td data-l="">${lnk(r[2],'Otvori')}</td></tr>`).join('')}</tbody></table></div>`;
}
function gapNote(){
  const c=clusters().find(x=>x.k===OURCL);if(!c)return '';
  const caps=c.b.filter(x=>/capsule|softgel/i.test(x.f)).length,gum=c.b.filter(x=>/gumm/i.test(x.f));
  return `<div class="note w"><b>Šta pokazuje tabela konkurenata za „${esc(OURCL)}“.</b> ${c.n} brendova, ${fmt(c.v/1e6,1)} mil. posjeta mjesečno. ${caps} od ${c.n} prodaje kapsule ili softgels, a gummy ${gum.length} (${gum.map(x=>esc(x.b)+', rast '+esc(x.g)).join('; ')||'—'}). Svi se obraćaju muškarcima od 35 godina naviše, većinom 40–70, s problemom (erekcija, cirkulacija, prostata, pad nagona). Nijedan ne cilja muškarce ispod 35, prevenciju ni žene koje kupuju za partnera. To je praznina za koju predlažemo ulaz: dnevna rutina i briga unaprijed, uz dokaz (certifikat) umjesto obećanja. Ovo je hipoteza iz tabele, a ne činjenica: dok test ne završi, ne znamo da li ta grupa kupuje.</div>`;
}
LIVE.oppcl=()=>{const e=$('#opp-cl');if(e)e.innerHTML=clDetail();};
LIVE.bm=()=>{const e=$('#bm-sum');if(e)e.innerHTML=bmSum();const t=$('#bm-tab');if(t)t.innerHTML=bmTable();const g=$('#opp-gate');if(g)g.innerHTML=oppGate();};
LIVE.um=()=>{const e=$('#um-st');if(e)e.innerHTML=umStatus();const g=$('#opp-gate');if(g)g.innerHTML=oppGate();};
ACT.bmadd=()=>{const a=Array.isArray(S.opp.bm)?S.opp.bm.slice():[];a.push(bm0());setp('opp.bm',a);render();};
ACT.bmdel=el=>{delp('opp.bm.'+el.dataset.i);render();};
ACT.bmseed=()=>{if(bmRows().length){toast('Tabela već ima ponude.');return;}setp('opp.bm',JSON.parse(JSON.stringify(C.BM0)));render();};
ACT.umuse=el=>{const k=el.dataset.k,i={q1:0,q2:1,q3:2}[k];setp('opp.um.'+k,k==='proof'?UMP:UMS[i]);render();};
ACT.combine=()=>{
  const f=($('#cb-f')||{}).value||'',p=($('#cb-p')||{}).value||'',a=($('#cb-a')||{}).value||'';
  if(!f||!p){toast('Izaberi format i problem.');return;}
  setp('chk.pre',Object.assign({},S.chk.pre||{},{combine:{format:f,problem:p,avatar:a}}));
  UI.pb='combine';UI.auto=false;go('ai');
};
function bmTable(){
  const R=(Array.isArray(S.opp.bm)?S.opp.bm:[]).filter(r=>r&&(r.n||r.u));
  if(!R.length)return '<div class="empty">Još nema ponuda. Učitaj početnih deset ili dodaj svoje.</div>';
  const pr=r=>[r.p1,r.p2,r.p3].map(x=>(x===''||x===undefined||x===null)?'—':fmt(num(x),num(x)%1?2:0)).join(' / ');
  return `<div class="tw"><table class="stack"><thead><tr><th>Ponuda</th><th>Format</th><th>Cijena 1 / 2 / 3 pak. (KM)</th><th>Tvrdnje</th><th>Isporuka i plaćanje</th><th>Status</th></tr></thead><tbody>${R.map(r=>{const hits=scan(r.cl||'').length;return `<tr><td data-l="Ponuda"><b>${isHttps(r.u)?`<a href="${esc(r.u)}" target="_blank" rel="noopener noreferrer">${esc(r.n||r.u)}</a>`:esc(r.n||'?')}</b></td><td data-l="Format">${esc(r.f||'—')}</td><td class="num" data-l="Cijena 1 / 2 / 3 pak. (KM)">${pr(r)}</td><td class="sm" data-l="Tvrdnje">${esc(r.cl||'—')} ${hits?chip('provjeri riječi','rb'):''}</td><td class="sm" data-l="Isporuka i plaćanje">${esc(r.d||'—')}</td><td data-l="Status">${chip(r.st==='ima'?'na stanju':r.st==='nema'?'nema na stanju':'stanje ?',r.st==='ima'?'g':'m')} ${r.v==='da'?chip('provjereno','k'):chip('nije provjereno','w')}${r.pv?`<div class="sm mut">${fmt(num(r.pv),0)} pregleda oglasa</div>`:''}</td></tr>`;}).join('')}</tbody></table></div>`;
}
function bmEdit(r,i){
  const f=(k,l,n)=>`<div><label for="bm-${i}-${k}">${l}</label><input id="bm-${i}-${k}" data-f="opp.bm.${i}.${k}"${n?' data-n inputmode="decimal"':''} data-live="bm" value="${esc(r[k]===undefined?'':r[k])}"></div>`;
  const ta=(k,l)=>`<div class="w2"><label for="bm-${i}-${k}">${l}</label><textarea id="bm-${i}-${k}" rows="2" data-f="opp.bm.${i}.${k}" data-live="bm">${esc(r[k]||'')}</textarea></div>`;
  const sl=(k,l,o)=>`<div><label for="bm-${i}-${k}">${l}</label><select id="bm-${i}-${k}" data-f="opp.bm.${i}.${k}" data-live="bm">${o.map(x=>`<option value="${esc(x[0])}"${(r[k]||'?')===x[0]?' selected':''}>${esc(x[1])}</option>`).join('')}</select></div>`;
  return `<details class="card"${r.n?'':' open'}><summary><span>${esc(r.n||'Nova ponuda')} <span class="mut sm">${esc(r.f||'')}${r.p1?' · '+fmt(num(r.p1),num(r.p1)%1?2:0)+' KM':''}</span></span></summary>
   <div class="f2 mt"><div class="w2"><label for="bm-${i}-n">Naziv ponude</label><input id="bm-${i}-n" data-f="opp.bm.${i}.n" data-live="bm" value="${esc(r.n||'')}"></div><div class="w2"><label for="bm-${i}-u">Link na ponudu</label><input id="bm-${i}-u" data-f="opp.bm.${i}.u" data-live="bm" value="${esc(r.u||'')}" placeholder="https://…"></div>
   ${f('f','Format')}${f('p1','Cijena 1 pak. (KM)',1)}${f('p2','Cijena 2 pak. (KM)',1)}${f('p3','Cijena 3 pak. (KM)',1)}${sl('st','Na stanju',[['ima','ima'],['nema','nema'],['?','nije provjereno']])}${f('pv','Pregleda oglasa',1)}${sl('v','Provjereno na oglasu',[['da','da'],['?','nije']])}
   ${ta('cl','Tvrdnje u ponudi')}${ta('d','Isporuka i plaćanje')}</div>
   <div class="btns"><button type="button" class="btn ghost sm" data-a="bmdel" data-i="${i}">Briši ponudu</button></div></details>`;
}
VIEWS.prilike=()=>{
  const pm=phaseMap(),cl=clusters(),top=cl.slice(0,10),mx=top.length?top[0].v:1,um=S.opp.um||{};
  const bm=Array.isArray(S.opp.bm)?S.opp.bm:[];
  const phs=pm.map(p=>`<div class="gate ${p.ok?'ok':'no'}"><div class="mk">${p.ok?ic('check'):ic('circle')}</div><div><b>${esc(p.n)}</b> <span class="mut">${esc(p.d)}</span><div class="sm">${esc(p.ev)}</div></div>${lnk(p.tab,'Otvori')}</div>`).join('');
  const ctab=top.map(c=>`<tr${c.k===OURCL?' class="hl"':''}><td data-l="Problem"><b>${esc(c.k)}</b> ${c.k===OURCL?chip('naš klaster','k'):''}</td><td class="num" data-l="Brendova">${c.n}</td><td class="num" data-l="Posjete / mj.">${fmt(c.v/1e6,2)} mil.${bar(c.v/mx*100,c.k===OURCL?'':'mute')}</td><td class="num" data-l="Rast (medijan)">${isFinite(c.g)?(c.g>0?'+':'')+fmt(c.g,0)+'%':'—'}</td><td class="num" data-l="Aktivnih oglasa">${fmt(c.ads,0)}</td><td class="sm" data-l="Forme">${Object.keys(c.f).sort((a,b)=>c.f[b]-c.f[a]).slice(0,3).map(f=>esc(f)+' '+c.f[f]).join(', ')}</td></tr>`).join('');
  const clOpts=cl.map(c=>`<option value="${esc(c.k)}"${UI.opp.cl===c.k?' selected':''}>${esc(c.k)} (${c.n})</option>`).join('');
  const byName=COMP.slice().sort((a,b)=>String(a.b).localeCompare(String(b.b)));
  const fOpts='<option value="">—</option>'+byName.map(c=>`<option value="${esc(c.f+' ('+c.b+')')}">${esc(c.b)} · ${esc(c.f)}</option>`).join('');
  const pOpts='<option value="">—</option>'+byName.map(c=>`<option value="${esc(c.p+' ('+c.b+')')}">${esc(c.b)} · ${esc(c.p)}</option>`).join('');
  const ad=D('d_avatar'),aOpts='<option value="">—</option>'+((ad&&ad.opts)||[]).map(o=>`<option value="${esc(o.l)}"${dv('d_avatar')===o.id?' selected':''}>${esc(o.l)}</option>`).join('');
  const bt=bm.map((r,i)=>r?bmEdit(r,i):'').join('');
  return `${page('Prilike','Prije proizvoda i oglasa: ko je kupac, zašto baš mi i može li to opstati. Struktura je iz PDF-a: veliko tržište, ulazna prilika, privlačenje, zadržavanje, skaliranje.')}
  <div class="note ok"><b>Pitanje iz PDF-a.</b> Ne „zašto ovo ne bi funkcionisalo“, nego „kako možemo napraviti da funkcioniše i zašto bi kupac izabrao baš nas“. Proizvod je sredstvo kojim kupac ostvaruje svoju želju.</div>
  ${sec('Gdje smo u pet faza')}${phs}
  ${sec('Kapija prilike','Ovo je jedan od sedam uslova za novac (tab Danas).')}<div id="opp-gate">${oppGate()}</div>
  ${sec('1. Veliko tržište: šta kažu konkurenti','Klasteri po problemu iz tvoje tabele od '+COMP.length+' brendova. Posjete, rast i oglasi su procjene alata, a ne prihod ni profit; primjeri su pozicioniranje, a ne dokaz efikasnosti.')}
  <div class="tw"><table class="stack"><thead><tr><th>Problem</th><th class="num">Brendova</th><th class="num">Posjete / mj.</th><th class="num">Rast (medijan)</th><th class="num">Aktivnih oglasa</th><th>Forme</th></tr></thead><tbody>${ctab}</tbody></table></div>
  <label for="opp-clsel">Pogledaj klaster</label><select id="opp-clsel" data-u="opp.cl" data-live="oppcl">${clOpts}</select>
  <div id="opp-cl" class="mt">${clDetail()}</div>
  ${sec('2. Ulazna prilika (Entry Opportunity)','PDF: ne moraš odmah prodavati svima. Biraš veliko tržište, ulaziš kroz jednu ciljnu grupu i kasnije širiš brend.')}
  <div class="grid g2"><div class="kpi"><b>${esc(dlabel('d_avatar')||'nije odlučeno')}</b><span>ulazni avatar</span></div><div class="kpi"><b>${esc(dlabel('d_format')||'nije odlučeno')}</b><span>format za test (PDF: promijeni format, ne sastojak)</span></div></div>
  ${sec('Poluge diferencijacije','PDF: razlikovati se možeš kroz proizvod, sastojke, mehanizam djelovanja, ciljnu grupu, marketing angle ili način na koji kupcu objašnjavaš problem. Ne moraš sve odjednom: izaberi gdje je naša razlika stvarna.')}
  ${levers()}
  ${gapNote()}
  ${sec('3. Spoji dva koncepta','PDF primjer: format body buttera brenda Penrose + problem koji rješava Kakiyu = luksuzni body butter protiv tjelesnog mirisa kod starijih osoba. Nisi izmislio novu kategoriju, nego si povezao dva postojeća koncepta. Primjer za nas: format gummy (SPNutrition) + energija i rutina (Cata-Kor) + muškarci 35–55.')}
  <div class="f2"><div class="w2"><label for="cb-f">Format iz brenda</label><select id="cb-f">${fOpts}</select></div><div class="w2"><label for="cb-p">Problem ili želja iz brenda</label><select id="cb-p">${pOpts}</select></div><div class="w2"><label for="cb-a">Avatar</label><select id="cb-a">${aOpts}</select></div></div>
  <div class="btns">${A('combine','Claude: napravi 3 koncepta','sm')}</div>
  ${sec('4. Unique Mechanism','PDF: razlog zbog kojeg kupac vjeruje da će proizvod djelovati drugačije ili bolje od onoga što je ranije koristio. Nije dovoljno izmisliti ime: iza njega mora stajati vjerodostojna logika.')}
  ${UMQ.map((q,i)=>`<div class="card"><div class="dhead"><h3>${i+1}. ${esc(q)}</h3></div><textarea rows="4" data-f="opp.um.q${i+1}" data-live="um" aria-label="${esc(q)}" placeholder="Tvoj odgovor (najmanje 20 znakova). Ako ostane prazno, Claude može provjeriti prijedlog ispod.">${esc(um['q'+(i+1)]||'')}</textarea><p class="sm mut"><b>Prijedlog:</b> ${esc(UMS[i])}</p><div class="btns">${A('umuse','Usvoji prijedlog','ghost sm',{k:'q'+(i+1)})}</div></div>`).join('')}
  <div class="f2"><div class="w2"><label for="um-name">Ime mehanizma (neobavezno)</label><input id="um-name" data-f="opp.um.name" data-live="um" maxlength="80" value="${esc(um.name||'')}" placeholder="Bez medicinskih i seksualnih asocijacija"></div><div class="w2"><label for="um-proof">Dokaz koji možemo pokazati</label><input id="um-proof" data-f="opp.um.proof" data-live="um" maxlength="300" value="${esc(um.proof||'')}" placeholder="${esc(UMP)}"></div></div>
  <div class="btns">${A('umuse','Usvoji prijedlog dokaza','ghost sm',{k:'proof'})}${pbBtn('mechanism','Claude: provjeri vjerodostojnost','sm')}</div>
  <div id="um-st">${umStatus()}</div>
  ${sec('5. Domaće tržište (BiH)','PDF: potražnju, konkurenciju i cijene za BiH treba posebno provjeriti. Prvih deset ponuda su javni OLX oglasi koje je Claude pročitao 6. 12. 2026. Dodaj ponude s Instagrama, webshopova i apoteka, pa potvrdi.')}
  <div id="bm-sum">${bmSum()}</div>
  <div id="bm-tab">${bmTable()}</div>
  ${bm.length?`<h3 class="mt">Uredi ponude</h3><p class="sm mut">Klikni na ponudu da promijeniš cijene, tvrdnje ili isporuku. Tabela iznad se osvježava dok pišeš.</p>${bt}`:''}
  <div class="btns">${A('bmadd','Dodaj ponudu')}${bm.length?'':A('bmseed','Učitaj početnih 10 ponuda','ghost')}${pbBtn('bih_market','Claude: analiza domaćeg tržišta','sm')}</div>
  <div class="gate ${S.opp.bmok?'ok':'no'}"><div><input type="checkbox" id="bm-ok" data-f="opp.bmok" data-r="1" ${S.opp.bmok?'checked':''} aria-label="Pregledao sam domaće tržište i cijene"></div><div><label for="bm-ok" class="lb big2">Pregledao sam domaće ponude i cijene i slažem se s pozicijom</label><div class="sm mut">Ova kvačica je dio kapije prilike. Pregled oglasa ne mjeri potražnju: nju mjeri samo plaćeni test.</div></div></div>
  ${sec('6. Zadržavanje (Retention)','PDF: kupac ne mora fizički osjetiti djelovanje da bi nastavio. Kod suplemenata motivacija je dugoročna briga i prevencija. Što kupci duže ostaju, veći je LTV, a to dopušta veće ulaganje u privlačenje.')}
  <p>Plan zadržavanja je u Blueprintu (tab Shop): podsjetnik za dopunu 25. dana, paket od tri mjeseca, poziv poslije dvije sedmice. Plaćeni test traje 30 dana i ne može izmjeriti zadržavanje, zato je dodan retention test do dana 75 s kohortom kupaca. Brojke i verdikt su u Finansijama.</p>
  <div class="btns">${lnk('finansije','LTV i retention verdikt','sm')}${pbBtn('retention_review','Claude: retention analiza','sm')}</div>
  <div class="note w"><b>Pazi.</b> Akvizicija i investicija nisu isto što i mjesečni prihod ili profit. Primjeri iz PDF-a (Grüns, Create Wellness, OMNI i drugi) su pozicioniranje iz researcha, ne potvrda efikasnosti, profitabilnosti ni pretplatničkih prihoda.</div>`;
};

/* ===================== prikaz: blueprint stubovi ===================== */
ACT.bpuse=el=>{const k=el.dataset.key;const m=k.match(/^p(\d+)_(.+)$/);const row=C.BP[+m[1]].s.find(s=>s[0]===m[2]);setp('bp.'+k+'.v',row[3]);render();};
ACT.bpok=el=>{const k=el.dataset.key;setp('bp.'+k+'.ok',!((S.bp[k]||{}).ok));render();};
function pillar(i){
  const P=C.BP[i];let ok=0;
  const rows=P.s.map(s=>{const key='p'+i+'_'+s[0],b=S.bp[key]||{};if(b.ok)ok++;
    return `<div class="card"><div class="dhead"><h3>${esc(s[1])}</h3>${b.ok?chip('odobreno','g'):b.v?chip('nacrt','w'):chip('prijedlog','m')}</div><p class="sm mut">${esc(s[2])}</p><p class="sm"><b>Prijedlog:</b> ${esc(s[3])}</p><textarea data-f="bp.${key}.v" aria-label="${esc(s[1])}" placeholder="Tvoja verzija (ako ostane prazno, važi prijedlog)">${esc(b.v||'')}</textarea><div class="btns">${A('bpuse','Usvoji prijedlog','ghost sm',{key:key})}${A('bpok',b.ok?'Skini odobrenje':'Odobri',b.ok?'ghost sm':'sm',{key:key})}</div></div>`;}).join('');
  return `${sec(P.n+' · blueprint',ok+' od '+P.s.length+' stavki odobreno')}${bar(ok/P.s.length*100)}<div class="grid">${rows}</div>`;
}

/* ===================== prikaz: PROIZVOD ===================== */
const SUPF=[['coa','CoA po seriji'],['pde','Bez PDE-5 (izjava)'],['notif','Prijava za BiH'],['cod','COD / dostava BiH'],['drop','Dropship']];
const YN=v=>['da','ne','?'].map(x=>`<option value="${x}"${(v||'?')===x?' selected':''}>${x==='?'?'?':x==='da'?'da':'ne'}</option>`).join('');
function supVerdict(r){const c=r.coa==='da'&&r.pde==='da'&&r.notif==='da';if(r.coa==='ne'||r.pde==='ne')return ['ZAUSTAVI','rb'];if(c)return [r.cod==='da'&&r.drop==='da'?'KVALIFIKOVAN':'KVALIFIKOVAN (provjeri COD)','g'];return ['NEPOTPUNO','w'];}
ACT.supadd=()=>{const a=Array.isArray(S.sup.rows)?S.sup.rows.slice():[];a.push({name:'',country:'',coa:'?',pde:'?',notif:'?',cod:'?',drop:'?'});setp('sup.rows',a);render();};
ACT.supdel=el=>{delp('sup.rows.'+el.dataset.i);render();};
LIVE.sup=el=>{(S.sup.rows||[]).forEach((r,i)=>{const e=$('#sv-'+i);if(e&&r){const v=supVerdict(r);e.innerHTML=chip(v[0],v[1]);}});const g=$('#supgate');if(g)g.innerHTML=supGate();};
const supGate=()=>{const ok=(S.sup.rows||[]).some(r=>r&&r.coa==='da'&&r.pde==='da'&&r.notif==='da');return ok?'<div class="note ok"><b>Kapija dobavljača je otvorena:</b> postoji dobavljač s CoA, izjavom bez PDE-5 inhibitora i prijavom za BiH.</div>':'<div class="note w"><b>Kapija dobavljača je zatvorena.</b> Nijedan dobavljač nema sva tri: CoA po seriji, pisanu izjavu da nema PDE-5 inhibitora i prijavu proizvoda za BiH. Dok ne postoji, ne prodajemo.</div>';};
VIEWS.proizvod=()=>{
  const rows=S.sup.rows||[];
  const t=rows.map((r,i)=>{if(!r)return '';const v=supVerdict(r);return `<tr><td data-l="Dobavljač"><input data-f="sup.rows.${i}.name" value="${esc(r.name||'')}" aria-label="Naziv dobavljača" placeholder="Naziv"></td><td data-l="Zemlja"><input data-f="sup.rows.${i}.country" value="${esc(r.country||'')}" aria-label="Zemlja" placeholder="Zemlja"></td>${SUPF.map(f=>`<td data-l="${esc(f[1])}"><select data-f="sup.rows.${i}.${f[0]}" data-live="sup" aria-label="${esc(f[1])}">${YN(r[f[0]])}</select></td>`).join('')}<td data-l="Cijena/kom (KM)"><input data-f="sup.rows.${i}.price" data-n inputmode="decimal" value="${esc(r.price===undefined?'':r.price)}" aria-label="Cijena po komadu"></td><td data-l="MOQ"><input data-f="sup.rows.${i}.moq" data-n inputmode="numeric" value="${esc(r.moq===undefined?'':r.moq)}" aria-label="Minimalna količina"></td><td class="ev" data-l="Ocjena"><span id="sv-${i}">${chip(v[0],v[1])}</span><button type="button" class="btn ghost sm" data-a="supdel" data-i="${i}">Briši</button></td></tr>`;}).join('');
  const hero=dlabel('d_hero'),range=dlabel('d_range');
  return `${page('Proizvod','Hero proizvod, asortiman i dobavljač. Ovo je stub s najvećim regulatornim rizikom.')}
  <div class="grid g2"><div class="kpi"><b>${esc(hero||'nije odlučeno')}</b><span>hero proizvod</span></div><div class="kpi"><b>${esc(range||'nije odlučeno')}</b><span>asortiman na startu</span></div></div>
  <div class="note bad"><b>Sigurnosna crvena linija.</b> ${esc(C.CHK.safe[0])} ${esc(C.CHK.safe[1])} ${esc(C.CHK.safe[2])}</div>
  <div class="btns">${pbBtn('hero_brief','Specifikacija hero proizvoda','sm')}${pbBtn('rfq','Upit dobavljaču (EN)','sm')}${pbBtn('supplier_score','Ocijeni ponudu','sm')}</div>
  ${sec('Dobavljači','Unesi svaku ponudu. Kapija je zelena samo kad dobavljač ima sva tri dokaza.')}
  <div id="supgate">${supGate()}</div>
  ${rows.length?`<div class="tw edw"><table class="ed ed-sup"><thead><tr><th>Dobavljač</th><th>Zemlja</th>${SUPF.map(f=>`<th>${esc(f[1])}</th>`).join('')}<th>Cijena KM</th><th>MOQ</th><th>Ocjena</th><th></th></tr></thead><tbody>${t}</tbody></table></div>`:'<div class="empty">Još nema dobavljača. Dodaj prvog kad stigne odgovor na upit.</div>'}
  <div class="btns">${A('supadd','Dodaj dobavljača')}</div>
  ${sec('Crveni alarmi kod dobavljača')}<div class="list">${C.RED.map(x=>`<div class="gate bad"><div class="mk">${ic('alert')}</div><div>${esc(x)}</div></div>`).join('')}</div>
  ${pillar(0)}`;
};

/* ===================== prikaz: SHOP ===================== */
VIEWS.shop=()=>{
  const ad=S.chk.ad||{};
  return `${page('Shop, retention i operacije','Stranica proizvoda, ponuda, obrada narudžbi, kurir i podrška.')}
  <div class="note ${ad.shop?'ok':''}"><b>Shopify probna prodavnica:</b> ${esc(ad.shop||'još nije napravljena.')}</div>
  <div class="btns">${pbBtn('product_page','Stranica proizvoda + advertorial','sm')}${pbBtn('legal_pages','Pravne stranice (nacrt)','sm')}${pbBtn('cod_flow','Proces potvrde i retention','sm')}</div>
  <div class="note w"><b>Plaćanje pri dostavi.</b> U Shopifyju se podešava kao ručni način plaćanja. Online kartično plaćanje u BiH preko Shopify Payments nije potvrđeno, zato je COD osnova. Uvjeri se da kurir isplaćuje otkupninu u roku koji ti odgovara.</div>
  ${pillar(1)}${pillar(3)}${pillar(4)}`;
};

/* ===================== prikaz: MARKETING ===================== */
const tr0=()=>({name:'',angle:'',spend:'',clicks:'',orders:'',conf:'',deliv:''});
ACT.rowadd=()=>{const a=Array.isArray(S.tests.rows)?S.tests.rows.slice():[];a.push(tr0());setp('tests.rows',a);render();};
ACT.rowdel=el=>{delp('tests.rows.'+el.dataset.i);render();};
ACT.applyActual=()=>{const m=testMetrics();if(m.od<20){toast('Treba najmanje 20 narudžbi za pouzdanu procjenu.');return;}if(isFinite(m.confR))setp('fin.conf',Math.round(m.confR));if(m.cf>=10&&isFinite(m.delR))setp('fin.del',Math.round(m.delR));if(m.cl>0&&m.od>0)setp('fin.cvr',Math.round(m.od/m.cl*1000)/10);toast('Kalkulator ažuriran stvarnim vrijednostima.');render();};
function testSummary(){
  const m=testMetrics(),b=calc(),cap=capKM();
  return `<div class="grid g4">${kpi(km(m.sp),'potrošeno na reklame')}${kpi(String(m.od),'narudžbi (uzorak: '+Math.min(100,Math.round(m.od/20*100))+'% od 20)')}${kpi(isFinite(m.cpa)?fmt(m.cpa,1)+' KM':'—','stvarni CPA',isFinite(m.cpa)&&m.cpa>b.be?'bad':'')}${kpi(isFinite(m.cpc)?fmt(m.cpc,2)+' KM':'—','CPC')}${kpi(isFinite(m.confR)?pc(m.confR):'—','potvrđeno / narudžbi (pretp. '+pc(b.f.conf)+')')}${kpi(isFinite(m.delR)?pc(m.delR):'—','isporučeno / potvrđeno (pretp. '+pc(b.f.del)+')')}${kpi(km(spentAll()),'sav trošak ('+pc(cap?spentAll()/cap*100:0)+' limita)')}${kpi(fmt(b.be,1)+' / '+fmt(b.target,1),'break-even / ciljni CPA (KM)')}</div>${m.od>=20?`<div class="btns">${A('applyActual','Primijeni stvarne vrijednosti u kalkulator','sm')}</div>`:''}`;
}
LIVE.tests=()=>{const b=calc();(S.tests.rows||[]).forEach((r,i)=>{const e=$('#tv-'+i);if(e&&r){const v=verdict(r,b);e.innerHTML=chip(v[0],v[1])+'<div class="sm mut">'+esc(v[2])+'</div>';}});const s=$('#testsum');if(s)s.innerHTML=testSummary();};
LIVE.use=()=>{};
VIEWS.marketing=()=>{
  const b=calc(),rows=S.tests.rows||[];
  const angs=C.ANG.map(a=>{const h=scan(a.hook),on=!!(S.tests.use&&S.tests.use[a.id]);return `<div class="ang"><div class="ang-h"><input type="checkbox" id="use-${a.id}" data-f="tests.use.${a.id}" ${on?'checked':''}><label for="use-${a.id}"><b>${esc(a.t)}</b><span class="sm mut">${esc(a.av)}</span><span class="sr"> U testu</span></label></div><dl><dt>Šta kupac zapravo želi</dt><dd>${esc(a.w||'')}</dd><dt>Hook</dt><dd>${esc(a.hook)}</dd><dt>Odobrena tvrdnja</dt><dd>${esc(a.cl)}</dd></dl><div class="rk"><span class="sm mut">Rizik</span>${chip(a.r,/visok/.test(a.r)?'r':/srednji/.test(a.r)?'w':'g')}${h.length?chip('provjeri riječi','rb'):''}</div></div>`;}).join('');
  const opts=['<option value="">—</option>'].concat(C.ANG.map(a=>`<option value="${a.id}">${esc(a.t)}</option>`));
  const tr=rows.map((r,i)=>{if(!r)return '';const v=verdict(r,b);const num_=(k,l)=>`<td data-l="${l}"><input data-f="tests.rows.${i}.${k}" data-n inputmode="decimal" data-live="tests" value="${esc(r[k]===undefined?'':r[k])}" aria-label="${l}"></td>`;
    return `<tr><td data-l="Oglas"><input data-f="tests.rows.${i}.name" value="${esc(r.name||'')}" aria-label="Naziv oglasa" placeholder="angle_kreativa_datum"></td><td data-l="Angle"><select data-f="tests.rows.${i}.angle" aria-label="Angle">${opts.map(o=>o.replace('value="'+(r.angle||'')+'"','value="'+(r.angle||'')+'" selected')).join('')}</select></td>${num_('spend','Potrošeno KM')}${num_('clicks','Klikovi')}${num_('orders','Narudžbe')}${num_('conf','Potvrđeno')}${num_('deliv','Isporučeno')}<td class="ev" data-l="Verdikt"><div id="tv-${i}">${chip(v[0],v[1])}<div class="sm mut">${esc(v[2])}</div></div><button type="button" class="btn ghost sm" data-a="rowdel" data-i="${i}">Briši</button></td></tr>`;}).join('');
  return `${page('Marketing','Angleovi, kreative i test. Svaki oglas dobija verdikt prema pravilima koja su određena unaprijed.')}
  <div class="btns">${pbBtn('angles','Angleovi + skripte reklama','sm')}${pbBtn('ads_pack','Paket reklama + UTM','sm')}${pbBtn('test_review','Analiza testa','sm')}</div>
  <div class="note"><b>Pravila gašenja i skaliranja (unaprijed).</b> UGASI ako oglas ima 0 narudžbi i potrošnju ≥ ${km(1.5*Math.max(b.be,0),0)} (1,5× break-even CPA) ili ≥ 150 klikova. SKALIRAJ ako ima ≥ 3 narudžbe i CPA ≤ ${km(b.target,1)} (70% break-evena ${km(b.be,1)}). Zaključke izvodi tek poslije 20 narudžbi.</div>
  ${sec('Banka angleova','Isti proizvod, različiti razlozi za kupovinu (PDF). Svaki angle mora imati stvarnu osnovu: odobrenu tvrdnju ili dokument. Valovito podcrtana riječ znači visok rizik, a točkasto podcrtana srednji: provjeri je u tabu Usklađenost.')}
  <div class="angs">${angs}</div>
  ${sec('Test: rezultati po oglasu','Zbirne brojke po oglasu iz Ads Managera, od starta oglasa: iz njih ide verdikt. Dnevne brojke cijelog shopa upisuješ na ekranu Danas.')}
  <div id="testsum">${testSummary()}</div>
  ${rows.length?`<div class="tw edw"><table class="ed ed-test"><thead><tr><th>Oglas</th><th>Angle</th><th>Potrošeno KM</th><th>Klikovi</th><th>Narudžbe</th><th>Potvrđeno</th><th>Isporučeno</th><th>Verdikt</th><th></th></tr></thead><tbody>${tr}</tbody></table></div>`:'<div class="empty">Još nema oglasa. Dodaj prvi red kad kampanja krene.</div>'}
  <div class="btns">${A('rowadd','Dodaj oglas')}</div>
  ${pillar(2)}`;
};

/* ===================== prikaz: FINANSIJE ===================== */
function chartBars(P){
  const W=640,H=250,L=48,R=10,T=14,B=30;
  const vals=[];P.forEach(p=>{vals.push(p.rev,p.prof);});
  const max=Math.max(1,Math.max.apply(null,vals)),min=Math.min(0,Math.min.apply(null,vals)),rng=max-min||1;
  const y=v=>T+(H-T-B)*(1-(v-min)/rng);
  const gw=(W-L-R)/P.length,bw=gw*0.32;let g='';
  for(let i=0;i<=4;i++){const v=min+rng*i/4;g+=`<line class="gr" x1="${L}" x2="${W-R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text x="${L-6}" y="${(y(v)+4).toFixed(1)}" text-anchor="end">${esc(fmt(v,0))}</text>`;}
  P.forEach((p,i)=>{const x0=L+gw*i+gw*0.14;
    g+=`<rect class="b1" x="${x0.toFixed(1)}" y="${Math.min(y(p.rev),y(0)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.abs(y(p.rev)-y(0)).toFixed(1)}"/>`;
    g+=`<rect class="b2" x="${(x0+bw+3).toFixed(1)}" y="${Math.min(y(p.prof),y(0)).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.abs(y(p.prof)-y(0)).toFixed(1)}"/>`;
    g+=`<text x="${(x0+bw).toFixed(1)}" y="${H-10}" text-anchor="middle">M${p.m}</text>`;});
  g+=`<line class="ax" x1="${L}" x2="${W-R}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Projekcija prihoda i dobiti po mjesecima, tabela ispod daje iste brojke">${g}</svg><div class="leg"><span class="s1">prihod (KM)</span><span class="s5">dobit poslije reklama (KM)</span></div>`;
}
function unitBar(b){
  const k=b.conf*b.del,parts=[['Nabavna',b.f.cogs*k,'s0'],['Dostava i naknada',(b.f.ship+b.f.codfee)*k,'s1'],['Odbijene pošiljke',b.conf*(1-b.del)*b.loss,'s2'],['Reklame (CPA)',isFinite(b.cpa)?b.cpa:0,'s4']];
  const R=b.revPer,sum=parts.reduce((a,p)=>a+p[1],0),tot=Math.max(R,sum)||1,profit=Math.max(0,R-sum);
  return `<div class="seg" role="img" aria-label="Raspodjela očekivanog prihoda po narudžbi">${parts.map(p=>`<i class="${p[2]}" data-w="${(p[1]/tot*100).toFixed(1)}"></i>`).join('')}<i class="s5" data-w="${(profit/tot*100).toFixed(1)}"></i></div><div class="leg">${parts.map(p=>`<span class="${p[2]}">${esc(p[0])} ${fmt(p[1],1)} KM</span>`).join('')}<span class="s5">Dobit ${fmt(R-sum,1)} KM</span></div><p class="sm mut">Očekivano po jednoj narudžbi na sajtu (prihod ${fmt(R,1)} KM, računato s potvrdom i preuzimanjem).</p>`;
}
function finOut(){
  const b=calc(),P=proj(),sc=scen(),fx=fixed();
  const st=b.be<=0?['v-r','NEGATIVNO: marža ne pokriva troškove']:b.cpa<=b.target?['v-g','ZELENO: CPA je ispod cilja']:b.cpa<=b.be?['v-y','TESNO: CPA je iznad cilja, ali ispod break-evena']:['v-r','CRVENO: CPA je iznad break-evena'];
  return `<div class="verdict ${st[0]}">${st[1]}</div>
  <div class="grid g4 mt">${kpi(km(b.contrib,2),'doprinos po isporučenoj narudžbi ('+pc(b.margin*100)+' cijene)')}${kpi(km(b.be,2),'break-even CPA (po narudžbi)')}${kpi(km(b.target,2),'ciljni CPA (70% break-evena)')}${kpi(isFinite(b.cpa)?km(b.cpa,2):'—','modelirani CPA ('+fmt(b.cpc,2)+' KM klik)',b.cpa>b.be?'bad':'')}${kpi(isFinite(b.beRoas)?fmt(b.beRoas,2)+'×':'—','break-even ROAS (isporučeni prihod / potrošnja)')}${kpi(fmt(b.roas,2)+'×','modelirani ROAS')}${kpi(fmt(b.orders,0),'narudžbi za budžet testa ('+km(b.f.budget)+')')}${kpi(km(b.net-fx),'očekivani rezultat testa poslije fiksnih troškova',(b.net-fx)<0?'bad':'')}</div>
  ${unitBar(b)}
  ${sec('Scenariji za test','Pesimistično: CVR −40%, potvrda −10 bodova, preuzimanje −8. Optimistično: CVR +40%, potvrda +8, preuzimanje +5.')}
  <div class="tw"><table class="stack"><thead><tr><th>Scenarij</th><th class="num">CPA</th><th class="num">Break-even</th><th class="num">Dobit/narudžbi</th><th class="num">Narudžbi</th><th class="num">Rezultat testa</th></tr></thead><tbody>${sc.map(s=>`<tr><td data-l="Scenarij"><b>${esc(s[0])}</b></td><td class="num" data-l="CPA">${km(s[1].cpa,1)}</td><td class="num" data-l="Break-even">${km(s[1].be,1)}</td><td class="num" data-l="Dobit/narudžbi">${km(s[1].profit,1)}</td><td class="num" data-l="Narudžbi">${fmt(s[1].orders,0)}</td><td class="num" data-l="Rezultat testa"><b>${km(s[1].net-fx)}</b></td></tr>`).join('')}</tbody></table></div>
  <p class="sm mut">Rezultat = narudžbe × (break-even − CPA) − fiksni troškovi (${km(fx)}). Najgori slučaj bez zaliha je potrošen reklamni budžet plus dostava odbijenih pošiljki.</p>
  ${sec('MRR projekcija (6 mjeseci)','Pretpostavka: mjesečni budžet '+km(fv('mbud'))+', '+pc(retRate(),0)+(retMetrics().ok?' (izmjereno)':' (model)')+' kupaca ponovo naruči sljedećeg mjeseca. Ovo je model, a ne prognoza.')}
  <div class="chart">${chartBars(P)}</div>
  <div class="tw"><table class="stack"><thead><tr><th>Mjesec</th><th class="num">Novih narudžbi</th><th class="num">Ponovljenih</th><th class="num">Prihod</th><th class="num">Dobit</th><th class="num">MRR (ponovljeno)</th></tr></thead><tbody>${P.map(p=>`<tr><td data-l="Mjesec">M${p.m}</td><td class="num" data-l="Novih narudžbi">${fmt(p.placed,0)}</td><td class="num" data-l="Ponovljenih">${fmt(p.rep,0)}</td><td class="num" data-l="Prihod">${km(p.rev)}</td><td class="num" data-l="Dobit">${km(p.prof)}</td><td class="num" data-l="MRR">${km(p.mrr)}</td></tr>`).join('')}</tbody></table></div>`;
}
LIVE.fin=()=>{const e=$('#finout');if(e)e.innerHTML=finOut();const r=$('#retout');if(r)r.innerHTML=retOut();};
ACT.costadd=()=>{const a=Array.isArray(S.fin.costs)?S.fin.costs.slice():[];a.push({n:'',a:''});setp('fin.costs',a);render();};
ACT.costdel=el=>{delp('fin.costs.'+el.dataset.i);render();};
const FINF=[['price','Cijena (KM)'],['cogs','Nabavna cijena (KM)'],['ship','Dostava kurir (KM)'],['codfee','Naknada za pouzeće (KM)'],['ret','Povrat pošiljke (KM)'],['conf','Potvrda narudžbi (%)'],['del','Preuzimanje poslije potvrde (%)'],['cpm','CPM (KM)'],['ctr','CTR (%)'],['cvr','CVR (%)'],['budget','Budžet testa (KM)'],['mbud','Mjesečni budžet (KM)'],['reorder','Ponovna narudžba (%)']];
function goTable(){
  const m=testMetrics(),b=calc(),has=m.od>0;
  const rows=[['Najmanje 20 narudžbi',m.od>=20,String(m.od)],['CPA ≤ break-even CPA ('+km(b.be,1)+')',isFinite(m.cpa)&&m.cpa<=b.be,isFinite(m.cpa)?km(m.cpa,1):'—'],['Potvrda narudžbi ≥ 65%',m.confR>=65,isFinite(m.confR)?pc(m.confR):'—'],['Preuzimanje poslije potvrde ≥ 80%',m.delR>=80,isFinite(m.delR)?pc(m.delR):'—'],['Ukupni trošak ≤ limit '+km(capKM()),spentAll()<=capKM(),km(spentAll())]];
  const allok=rows.every(r=>r[1]);const verd=!has?['v-y','NEMA PODATAKA']:m.od<20?['v-y','JOŠ NEMA DOVOLJNO NARUDŽBI']:allok?['v-g','GO']:(isFinite(m.cpa)&&m.cpa>b.be)?['v-r','NO-GO ili izmijeni ponudu']:['v-y','ITERIRAJ'];
  return `<div class="verdict ${verd[0]}">${verd[1]}</div>${rows.map(r=>`<div class="gate ${!has?'':r[1]?'ok':'bad'}"><div class="mk">${!has?'–':r[1]?ic('check'):ic('x')}</div><div>${esc(r[0])} <span class="mut">· ${esc(r[2])}</span></div></div>`).join('')}`;
}
VIEWS.finansije=()=>{
  const costs=(S.fin.costs||[]).map((c,i)=>c?`<tr><td data-l="Trošak"><input data-f="fin.costs.${i}.n" value="${esc(c.n||'')}" placeholder="npr. domen, uzorci, Shopify" aria-label="Naziv troška"></td><td data-l="Iznos KM"><input data-f="fin.costs.${i}.a" data-n inputmode="decimal" data-live="fin" value="${esc(c.a===undefined?'':c.a)}" aria-label="Iznos u KM"></td><td data-l=""><button type="button" class="btn ghost sm" data-a="costdel" data-i="${i}">Briši</button></td></tr>`:'').join('');
  const cap=capKM(),sp=spentAll();
  return `${page('Finansije','Kalkulator unit economics za pouzeće. Promijeni brojku i sve se preračuna odmah.')}
  <div class="f2">${FINF.map(f=>`<div><label for="fi-${f[0]}">${esc(f[1])}</label><input id="fi-${f[0]}" data-f="fin.${f[0]}" data-n data-live="fin" inputmode="decimal" value="${esc(S.fin[f[0]]===undefined?FIN0[f[0]]:S.fin[f[0]])}"></div>`).join('')}</div>
  <p class="sm mut">Početne brojke su pretpostavke (cijena 59 KM, nabavna 14 KM, potvrda 70%, preuzimanje 80%). Prave brojke dolaze iz testa i iz ponude dobavljača.</p>
  <div id="finout">${finOut()}</div>
  ${sec('Retention i LTV (dan 30–75)','PDF: MRR počinje poslije prve kupovine. Test od 30 dana mjeri privlačenje, ne zadržavanje: reklame traju do dana 28, a kupci tek tada primaju pakovanje. Zato poslije testa pratimo kohortu isporučenih kupaca i mjerimo koliko ih naručuje ponovo.')}
  <div class="f2"><div><label for="fi-rc">Isporučenih kupaca u kohorti (prošlo 45+ dana)</label><input id="fi-rc" data-f="fin.rc" data-n data-live="fin" inputmode="numeric" value="${esc(S.fin.rc===undefined?'':S.fin.rc)}"></div><div><label for="fi-rr">Od njih ponovo naručilo</label><input id="fi-rr" data-f="fin.rr" data-n data-live="fin" inputmode="numeric" value="${esc(S.fin.rr===undefined?'':S.fin.rr)}"></div></div>
  <div id="retout">${retOut()}</div>
  <div class="btns">${pbBtn('retention_review','Claude: retention analiza','sm')}</div>
  ${sec('Potrošeno i limit','Reklame se računaju iz dnevnog unosa (Danas) ili iz tabele oglasa (Marketing); uzima se veći zbir, da limit ne bude potcijenjen. Ostale troškove upisuješ ovdje.')}
  <div class="grid g4">${kpi(km(adSpend()),'reklame')}${kpi(km(fixed()),'ostali troškovi')}${kpi(km(sp),'ukupno',sp>cap*0.8?'bad':'')}${kpi(km(cap-sp),'do limita od '+km(cap))}</div>${bar(cap?sp/cap*100:0,sp>cap*0.8?'bad':'')}
  ${(S.fin.costs||[]).length?`<div class="tw"><table class="stack"><thead><tr><th>Trošak</th><th>Iznos KM</th><th></th></tr></thead><tbody>${costs}</tbody></table></div>`:''}
  <div class="btns">${A('costadd','Dodaj trošak','ghost sm')}</div>
  ${sec('Go / No-Go','Provjera prema stvarnim brojkama iz testa. Odluka ide tek poslije 20 narudžbi.')}
  ${goTable()}<div class="btns">${pbBtn('go_nogo','Claude: pripremi odluku','sm')}</div>
  ${pillar(5)}`;
};

/* ===================== prikaz: USKLAĐENOST ===================== */
function claimsOut(){
  const t=S.chk.txt||'';
  if(!t.trim())return '<div class="empty">Zalijepi tekst reklame, naslova ili stranice. Provjera radi odmah, na tvom uređaju.</div>';
  const hits=scan(t),vis=hits.filter(h=>h.sev==='visok').length,srd=hits.length-vis,ok=approvedFound(t);
  const v=vis?['v-r','CRVENO: ne objavljuj']:srd?['v-y','ŽUTO: provjeri']:['v-g','ZELENO: nema poznatih zabranjenih izraza'];
  return `<div class="verdict ${v[0]}">${v[1]}</div> <span class="sm mut">${vis} visokih, ${srd} srednjih</span>
  <div class="chk-text">${markHtml(t,hits)}</div>
  ${hits.length?`<div class="list">${hits.map(h=>`<div class="li"><div class="when">${chip(h.sev,h.sev==='visok'?'rb':'w')}</div><div class="txt"><b>„${esc(h.w)}“</b><div class="sm">${esc(h.why)}</div><div class="sm mut">Umjesto toga: ${esc(h.alt)}</div></div><div></div></div>`).join('')}</div>`:''}
  ${ok.length?`<p class="sm"><b>Odobrene formulacije u tekstu (${ok.length}):</b> ${ok.map(c=>esc(c.bs)).join(' · ')}</p>`:''}
  <p class="sm mut">Zeleno znači samo da alat ne vidi poznate zabranjene izraze. Ne zamjenjuje pravni pregled. Svaka zdravstvena tvrdnja mora biti iz popisa odobrenih i uz proizvod koji ispunjava uslov.</p>`;
}
LIVE.claims=()=>{const e=$('#chk-out');if(e)e.innerHTML=claimsOut();};
ACT.fixAI=()=>{setp('chk.pre',Object.assign({},S.chk.pre||{},{compliance_fix:{tekst:S.chk.txt||''}}));UI.pb='compliance_fix';UI.auto=false;go('ai');};
ACT.cp=el=>{copyText(el.dataset.t||'');};
function condText(c){if(c.kind==='src')return 'Proizvod mora biti bar izvor tog nutrijenta (značajna količina po dnevnoj dozi; potvrdi s dobavljačem i stručnjakom).';if(c.kind==='high')return 'Proizvod mora imati visok sadržaj tog nutrijenta.';return c.cond||'Poseban uslov: vidi registar.';}
function regOut(){
  const q=UI.reg.q.trim().toLowerCase(),n=UI.reg.n;
  const L=REG.filter(r=>(!n||r.n===n)&&(!q||(r.n+' '+r.c).toLowerCase().includes(q)));
  const shown=L.slice(0,UI.reg.lim);
  return `<p class="sm mut">${L.length} tvrdnji${L.length>shown.length?', prikazano '+shown.length:''}.</p><div class="list">${shown.map(r=>`<div class="li"><div class="when">${esc(r.n.replace(/^F\d+\s+/,''))}</div><div class="txt">${esc(r.c)}${r.cond?`<div class="sm mut">${esc(r.cond)}</div>`:`<div class="sm mut">${r.k==='src'?'Uslov: izvor nutrijenta':r.k==='high'?'Uslov: visok sadržaj':'Poseban uslov'}</div>`}</div><div></div></div>`).join('')}</div>${L.length>shown.length?`<div class="btns">${A('regmore','Prikaži još','ghost sm')}</div>`:''}`;
}
ACT.regmore=()=>{UI.reg.lim+=60;LIVE.reg();};
LIVE.reg=()=>{const e=$('#reg-out');if(e)e.innerHTML=regOut();};
function chkList(arr,title){
  const done=arr.filter(x=>S.chk.c&&S.chk.c[x[0]]).length;
  return `<h3>${esc(title)} <span class="mut sm">${done}/${arr.length}</span></h3>${bar(done/arr.length*100)}${arr.map(x=>`<div class="gate ${S.chk.c&&S.chk.c[x[0]]?'ok':''}"><div><input type="checkbox" id="c-${x[0]}" data-f="chk.c.${x[0]}" data-r="1" ${S.chk.c&&S.chk.c[x[0]]?'checked':''} aria-label="${esc(x[1])}"></div><div><label for="c-${x[0]}" class="lb">${esc(x[1])}</label> ${ochip(x[2])}${x[3]?`<div class="sm mut">${esc(x[3])}</div>`:''}</div></div>`).join('')}`;
}
VIEWS.uskladjenost=()=>{
  const nut=Array.from(new Set(REG.map(r=>r.n))).sort();
  return `${page('Usklađenost','Najveći rizik ovog biznisa nije marketing nego tvrdnje i sastav proizvoda. Ovdje se sve provjerava prije objave.')}
  <div class="note bad"><b>Crvene linije.</b> Nema tvrdnji o erekciji, potenciji, libidu, veličini ni „boosteru“ testosterona. Nema liječenja, garancija, vremenskih obećanja ni imena bolesti. Dozvoljene su samo formulacije iz registra EU (Uredba 432/2012), uz proizvod koji ispunjava uslov.</div>
  ${sec('Provjera teksta')}
  <label for="chk-t">Tekst za provjeru</label><textarea id="chk-t" rows="6" data-f="chk.txt" data-live="claims" maxlength="4000" placeholder="Zalijepi naslov, tekst reklame ili stranicu proizvoda">${esc(S.chk.txt||'')}</textarea>
  <div id="chk-out" class="mt">${claimsOut()}</div>
  <div class="btns">${A('fixAI','Claude: ispravi tekst','sm')}</div>
  <div class="gate ${S.chk.g_claims?'ok':'no'}"><div><input type="checkbox" id="g-cl" data-f="chk.g_claims" data-r="1" ${S.chk.g_claims?'checked':''} aria-label="Svi tekstovi su prošli provjeru"></div><div><label for="g-cl" class="lb big2">Svi tekstovi za objavu su prošli ovu provjeru i moj pregled</label><div class="sm mut">Ova kvačica otključava kapiju za novac na stranici Danas.</div></div></div>
  ${sec('Odobrene tvrdnje za naš proizvod','Prijevodi su radni. Zakonski je mjerodavan tekst na jeziku EU. Izvor: Uredba 432/2012, provjereno doslovno.')}
  <p class="sm mut"><b>Uslov.</b> „Izvor nutrijenta“: proizvod mora biti bar izvor tog nutrijenta (značajna količina po dnevnoj dozi; potvrdi s dobavljačem i stručnjakom). „Visok sadržaj“: proizvod mora imati visok sadržaj tog nutrijenta.</p>
  <div class="tw"><table class="stack"><thead><tr><th>Nutrijent</th><th>Radni prijevod (BS)</th><th>Izvorni tekst (EN)</th><th>Uslov</th><th></th></tr></thead><tbody>${CORE_R.filter(c=>c.ok).map(c=>`<tr><td data-l="Nutrijent"><b>${esc(c.n)}</b></td><td data-l="Radni prijevod">${esc(c.bs)}</td><td data-l="Izvorni tekst" class="sm mut">${esc(c.en)}</td><td data-l="Uslov" class="sm">${c.kind==='src'?chip('izvor nutrijenta','m'):c.kind==='high'?chip('visok sadržaj','m'):esc(condText(c))}</td><td data-l=""><button type="button" class="btn ghost sm" data-a="cp" data-t="${esc(c.bs)}">Kopiraj</button></td></tr>`).join('')}</tbody></table></div>
  ${sec('Registar svih odobrenih tvrdnji ('+REG.length+')','Pretraži cijeli popis iz Uredbe 432/2012 (engleski tekst).')}
  <div class="f2"><div class="w2"><label for="rg-q">Pretraga</label><input id="rg-q" data-u="reg.q" data-live="reg" value="${esc(UI.reg.q)}" placeholder="npr. testosterone, fertility, tiredness"></div><div class="w2"><label for="rg-n">Nutrijent</label><select id="rg-n" data-u="reg.n" data-live="reg"><option value="">Svi</option>${nut.map(n=>`<option value="${esc(n)}"${UI.reg.n===n?' selected':''}>${esc(n.replace(/^F\d+\s+/,''))}</option>`).join('')}</select></div></div>
  <div id="reg-out">${regOut()}</div>
  ${sec('Kontrolne liste')}
  <div class="grid g2"><div>${chkList(C.CHK.bih,'BiH: prije prve prodaje')}</div><div>${chkList(C.CHK.eu,'EU: ako ulazimo u EU zemlju')}</div></div>
  ${sec('Pravila reklama (Meta)')}<div class="list">${C.CHK.meta.map(x=>`<div class="gate no"><div class="mk">!</div><div>${esc(x)}</div></div>`).join('')}</div>
  ${sec('Sigurnost proizvoda')}<div class="list">${C.CHK.safe.map(x=>`<div class="gate bad"><div class="mk">${ic('alert')}</div><div>${esc(x)}</div></div>`).join('')}</div>`;
};
document.addEventListener('input',e=>{const el=e.target.closest&&e.target.closest('[data-u]');if(!el)return;const p=el.dataset.u.split('.');if(UI[p[0]]&&typeof UI[p[0]]==='object'){UI[p[0]][p[1]]=el.value;if(p[0]==='reg')UI.reg.lim=40;if(p[0]==='comp')UI.comp.lim=0;}if(el.dataset.live&&LIVE[el.dataset.live])LIVE[el.dataset.live](el);});
document.addEventListener('change',e=>{const el=e.target.closest&&e.target.closest('select[data-u]');if(!el)return;const p=el.dataset.u.split('.');if(UI[p[0]]&&typeof UI[p[0]]==='object')UI[p[0]][p[1]]=el.value;if(el.dataset.live&&LIVE[el.dataset.live])LIVE[el.dataset.live](el);});

/* ===================== prikaz: ZEMLJE ===================== */
function ctryRank(){
  const W={};C.CRIT.forEach(c=>{W[c.k]=num((S.ctry.w||{})[c.k],c.w);});
  const lm=C.CTRY.map(c=>Math.log(c.men)),mn=Math.min.apply(null,lm),mx=Math.max.apply(null,lm);
  const cp=C.CTRY.map(c=>c.cpm!=null?c.cpm:c.cpmEst),cmn=Math.min.apply(null,cp),cmx=Math.max.apply(null,cp);
  const tw=C.CRIT.reduce((a,x)=>a+W[x.k],0)||1;
  return C.CTRY.map((c,i)=>{
    const ov=(S.ctry.s&&S.ctry.s[c.id])||{};
    const sc={size:1+4*(lm[i]-mn)/((mx-mn)||1),ad:5-4*(cp[i]-cmn)/((cmx-cmn)||1)};
    ['demand','cod','reg','lang'].forEach(k=>{sc[k]=(ov[k]!==undefined&&ov[k]!=='')?num(ov[k],c.s[k]):c.s[k];});
    const tot=C.CRIT.reduce((a,x)=>a+W[x.k]*sc[x.k],0)/(5*tw)*100;
    return {c:c,sc:sc,tot:tot};
  }).sort((a,b)=>b.tot-a.tot);
}
function ctryOut(){
  const R=ctryRank();
  return `<div class="tw"><table class="stack"><thead><tr><th>#</th><th>Zemlja</th><th>Bodovi (0–100)</th><th>Muškarci (mil.)</th><th>CPM (USD)</th><th>Šta znamo</th></tr></thead><tbody>${R.map((r,i)=>`<tr${r.c.id==='ba'?' class="hl"':''}><td data-l="#">${i+1}</td><td data-l="Zemlja"><b>${esc(r.c.n)}</b> ${r.c.id==='ba'?chip('baza','k'):''}</td><td data-l="Bodovi"><b>${fmt(r.tot,0)}</b>${bar(r.tot,r.c.id==='ba'?'':'mute')}</td><td class="num" data-l="Muškarci">${fmt(r.c.men,1)}</td><td class="num" data-l="CPM">${r.c.cpm!=null?fmt(r.c.cpm,2):'≈'+fmt(r.c.cpmEst,1)+' (procjena)'}</td><td class="sm" data-l="Šta znamo">${esc(r.c.why)}</td></tr>`).join('')}</tbody></table></div>`;
}
LIVE.ctry=()=>{const e=$('#cty-out');if(e){e.innerHTML=ctryOut();bars();}};
VIEWS.zemlje=()=>{
  const cr=C.CRIT.map(c=>`<div><label for="cw-${c.k}">${esc(c.n)}</label><input id="cw-${c.k}" data-f="ctry.w.${c.k}" data-n data-live="ctry" inputmode="numeric" value="${esc((S.ctry.w&&S.ctry.w[c.k]!==undefined)?S.ctry.w[c.k]:c.w)}" aria-describedby="cwh-${c.k}"><div class="sm mut" id="cwh-${c.k}">${esc(c.h)}</div></div>`).join('');
  const ov=C.CTRY.map(c=>`<tr><td data-l="Zemlja"><b>${esc(c.n)}</b></td>${['demand','cod','reg','lang'].map(k=>`<td data-l="${esc(({demand:'Potražnja',cod:'COD',reg:'Regulativa',lang:'Jezik'})[k])} (1–5)"><input data-f="ctry.s.${c.id}.${k}" data-n data-live="ctry" inputmode="decimal" value="${esc((S.ctry.s&&S.ctry.s[c.id]&&S.ctry.s[c.id][k]!==undefined)?S.ctry.s[c.id][k]:c.s[k])}" aria-label="${esc(c.n)} ${k}"></td>`).join('')}</tr>`).join('');
  return `${page('Zemlje','Model za izbor druge zemlje. BiH ostaje baza, a ovdje se vidi koja bi bila sljedeća.')}
  <div class="note"><b>Odgovor na tvoje pitanje.</b> Najviše muškaraca: Italija (oko 28,7 mil.), Španija (oko 24 mil.), Poljska (oko 17,4 mil.), Austrija (oko 4,5 mil.), sve procjene. Gdje ima „najviše seksa“ ili neplodnosti: za to nema pouzdanog podatka koji je uporediv među zemljama, jer studije koriste različite definicije i uzorke (npr. za Poljsku se navodi 30–61% erektilnih tegoba zavisno od definicije, a u jednoj studiji 8 zemalja Italija ima najvišu prijavljenu učestalost, 48,6%). Zato ovo ne koristim kao glavni kriterij.</div>
  <div class="note w"><b>Šta stvarno odlučuje uz budžet do 500 €:</b> cijena oglasa (CPM), da li kupci prihvataju pouzeće, i regulatorni put za prodavca izvan EU. Preporuka: BiH prvo, zatim Srbija ili Hrvatska (isti jezik, niži trošak), a Poljska tek poslije uspješnog testa i uz EU operatora.</div>
  <div id="cty-out">${ctryOut()}</div>
  ${sec('Težine kriterija','Promijeni važnost (zbir ne mora biti 100). Rang se preračuna odmah.')}
  <div class="f2">${cr}</div>
  <details><summary>Promijeni pojedinačne ocjene (1–5)</summary><div class="tw"><table class="stack"><thead><tr><th>Zemlja</th><th>Potražnja</th><th>COD</th><th>Regulativa</th><th>Jezik</th></tr></thead><tbody>${ov}</tbody></table></div><p class="sm mut">Veličina tržišta i cijena oglasa računaju se iz brojki. COD navika za Srbiju, Italiju, Španiju i Austriju nije potvrđena u istraživanju, pa je ocjena procjena.</p></details>
  <div class="btns">${pbBtn('country_deep','Dubinska analiza zemlje','sm')}</div>`;
};

/* ===================== prikaz: KONKURENTI ===================== */
function compList(){
  const q=UI.comp.q.trim().toLowerCase(),f=UI.comp.f,key=UI.comp.s,d=UI.comp.d;
  const L=COMP.filter(c=>(!f||c.f===f)&&(!q||(c.b+' '+c.a+' '+c.p+' '+c.w).toLowerCase().includes(q)));
  const val=c=>key==='g'?num(c.g):key==='b'?String(c.b).toLowerCase():key==='ads'?(+c.ads||0):key==='l'?String(c.l||''):(+c.v||0);
  L.sort((a,b)=>{const x=val(a),y=val(b);return (x>y?1:x<y?-1:0)*d;});
  return L;
}
function compOut(){
  const L=compList(),cs=UI.comp.s,cd=UI.comp.d;
  const th=(k,l,n)=>`<th class="${n?'num':''}" aria-sort="${cs===k?(cd>0?'ascending':'descending'):'none'}"><button type="button" class="thb${cs===k?' on':''}" data-a="csort" data-k="${k}">${esc(l)}<span class="sa" aria-hidden="true">${cs===k?(cd>0?'↑':'↓'):'↕'}</span></button></th>`;
  return `<p class="sm mut">${L.length} od ${COMP.length} brendova.<span class="dsk"> Klikni naslov kolone za sortiranje.</span></p><div class="tw cw"><table class="stack cst comp"><thead><tr>${th('b','Brend i angle')}${th('v','Posjete / mj.',1)}${th('g','Rast',1)}<th>Forma i problem</th>${th('l','Lansirano')}${th('ads','Oglasa',1)}<th><span class="sr">Analiza</span></th></tr></thead><tbody>${L.map(c=>`<tr><td data-l="Brend"><b>${isHttps(c.u)?`<a href="${esc(c.u)}" target="_blank" rel="noopener noreferrer">${esc(c.b)}</a>`:esc(c.b)}</b><div class="sm mut ca">${esc(c.a)}</div></td><td class="num" data-l="Posjete / mj.">${fmt(c.v,0)}</td><td class="num" data-l="Rast">${esc(c.g)}</td><td data-l="Forma i problem">${esc(c.f)}<div class="sm mut">${esc(c.p)}</div></td><td data-l="Lansirano" class="nw">${esc(c.l)}</td><td class="num" data-l="Oglasa">${fmt(c.ads,0)}</td><td data-l=""><button type="button" class="btn ghost sm" data-a="comp" data-b="${esc(c.b)}">Analiza</button></td></tr>`).join('')}</tbody></table></div>`;
}
LIVE.comp=()=>{const e=$('#comp-out');if(e)e.innerHTML=compOut();};
LIVE.csel=el=>{const v=String(el.value).split(':');UI.comp.s=v[0]||'v';UI.comp.d=+v[1]||-1;LIVE.comp();};
ACT.csort=el=>{const k=el.dataset.k;if(UI.comp.s===k)UI.comp.d*=-1;else{UI.comp.s=k;UI.comp.d=k==='b'||k==='l'?1:-1;}LIVE.comp();};
ACT.comp=el=>{setp('chk.pre',Object.assign({},S.chk.pre||{},{competitor:{brend:el.dataset.b}}));UI.pb='competitor';UI.auto=false;go('ai');};
VIEWS.konkurenti=()=>{
  const by={};COMP.forEach(c=>{const k=c.p||'—';by[k]=by[k]||{n:0,v:0};by[k].n++;by[k].v+=(+c.v||0);});
  const top=Object.keys(by).map(k=>({k:k,n:by[k].n,v:by[k].v})).sort((a,b)=>b.v-a.v).slice(0,8);const mx=top.length?top[0].v:1;
  const forms=Array.from(new Set(COMP.map(c=>c.f))).sort();
  const tv=COMP.reduce((a,c)=>a+(+c.v||0),0);
  return `${page('Konkurenti','Baza od '+COMP.length+' DTC/MRR brendova iz tvoje tabele. Kopiramo obrasce (struktura ponude, format, kanal), a ne tvrdnje ni tekstove.')}
  <div class="grid g4">${kpi(String(COMP.length),'brendova')}${kpi(fmt(tv/1e6,1)+' mil.','ukupno posjeta mjesečno')}${kpi(fmt(COMP.reduce((a,c)=>a+(+c.ads||0),0)/COMP.length,0),'prosječno aktivnih oglasa')}${kpi(String(forms.length),'različitih formi')}</div>
  ${sec('Problemi po ukupnim posjetama')}${top.map(t=>`<div class="pbar"><div class="n">${esc(t.k)}<div class="sm mut">${t.n} brendova</div></div>${bar(t.v/mx*100)}<div class="p">${fmt(t.v/1e6,2)}M</div></div>`).join('')}
  <div class="note w"><b>Pazi.</b> Mnogi od ovih brendova u SAD-u govore o bolestima i tretmanima. Taj jezik kod nas ne smijemo koristiti. Alat „Analiza“ razdvaja šta kopiramo kao obrazac od onoga što je kod nas zabranjeno.</div>
  <div class="f2"><div class="w2"><label for="cp-q">Pretraga</label><input id="cp-q" data-u="comp.q" data-live="comp" value="${esc(UI.comp.q)}" placeholder="brend, problem, angle"></div><div class="w2"><label for="cp-f">Forma</label><select id="cp-f" data-u="comp.f" data-live="comp"><option value="">Sve</option>${forms.map(f=>`<option value="${esc(f)}"${UI.comp.f===f?' selected':''}>${esc(f)}</option>`).join('')}</select></div><div class="w2 mo"><label for="cp-s">Sortiraj</label><select id="cp-s" data-u="comp.sk" data-live="csel">${[['v:-1','Posjete (najviše)'],['g:-1','Rast (najveći)'],['ads:-1','Oglasa (najviše)'],['l:-1','Lansirano (najnovije)'],['b:1','Brend (A–Ž)']].map(o=>`<option value="${o[0]}"${(UI.comp.s+':'+UI.comp.d)===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></div></div>
  <div id="comp-out">${compOut()}</div>`;
};

/* ===================== prikaz: AI ===================== */
const PBG=[['Svaki dan',['today','weekly','ask']],['Prilika i strategija',['bih_market','mechanism','combine']],['Proizvod i dobavljači',['hero_brief','rfq','supplier_score','compliance_fix']],['Shop i operacije',['product_page','legal_pages','cod_flow']],['Marketing',['names','angles','ads_pack','test_review','competitor']],['Odluke',['go_nogo','retention_review','country_deep']]];
function aiOutHtml(id){
  const r=(RUN&&RUN.id===id)?RUN:null,sv=S.ai[id];let text='',meta='',busy=false,err='';
  if(r){text=r.text;busy=r.busy;err=r.err;meta=busy?'Claude piše…':'Završeno'+(r.trunc?' (skraćeno)':'');}
  else if(sv&&sv.text){text=sv.text;meta='Sačuvano '+ftime(sv.t);}
  if(!text&&!busy&&!err)return '<div class="empty">Još nema rezultata. Klikni „Pokreni“.</div>';
  const hits=(text&&!busy)?scan(text):[],tasks=(text&&!busy)?parseTasks(text):[];
  const vis=hits.filter(h=>h.sev==='visok').length;
  return `<div class="out"><div class="dhead">${chip(meta,busy?'rb':'m')}<span class="btns">${busy?A('aistop','Zaustavi','ghost sm'):''}${text&&!busy?A('cpout','Kopiraj','ghost sm'):''}${tasks.length?A('aitasks','Dodaj '+tasks.length+' zadataka u plan','sm'):''}</span></div>
  ${text?`<div class="md ${busy?'busy':''}">${md(text)}</div>`:(busy?'<p class="busy">Čekam odgovor</p>':'')}
  ${err?`<div class="note bad"><b>Greška:</b> ${esc(err)}</div>`:''}
  ${!busy&&text?(hits.length?`<div class="note ${vis?'bad':'w'}"><b>Provjera tvrdnji u rezultatu:</b> ${hits.length} izraza s liste zabranjenih (${vis} visokih): ${Array.from(new Set(hits.map(h=>'„'+h.w+'“'))).slice(0,12).map(esc).join(', ')}. Ako ovaj tekst ide u objavu, ispravi ga u tabu Usklađenost. U analizama konkurenata takvi izrazi mogu biti navedeni samo kao primjer onoga što ne smijemo koristiti.</div>`:'<div class="note ok"><b>Provjera tvrdnji:</b> nema poznatih zabranjenih izraza. To ne zamjenjuje pregled prije objave.</div>'):''}</div>`;
}
function aiOut(){const e=$('#aiout');if(e){e.innerHTML=aiOutHtml(UI.pb);}}
ACT.cpout=()=>{copyText((RUN&&RUN.id===UI.pb&&RUN.text)||(S.ai[UI.pb]||{}).text||'');};
ACT.aistop=()=>{if(RUN&&RUN.ctrl)RUN.ctrl.abort();};
ACT.airun=()=>{
  const pb=C.PB.find(p=>p.id===UI.pb);if(!pb)return;const vals={};
  pb.in.forEach(f=>{const e=$('#pi-'+f.k);vals[f.k]=e?e.value.trim():'';});
  const need=pb.in.find(f=>f.rows&&!f.opt&&!vals[f.k]);if(need){toast('Popuni polje: '+need.l);return;}
  runAI(pb.id,vals);
};
VIEWS.ai=()=>{
  const note=HAS_AI===false?'<div class="note"><b>AI nije dostupan u ovom prikazu.</b> Playbooki rade kad je stranica otvorena na claude.ai i kad dozvoliš pozive Claudeu.</div>':'';
  if(!UI.pb){
    return `${page('Menadžer AI','Playbooki su gotovi zadaci koje Claude izvršava iz stanja sistema. Svaki rezultat prolazi provjeru tvrdnji.')}${note}
    <div class="note ok"><b>Kako radi.</b> Claude dobija tvoje odluke, plan, brojke i dobavljače, plus popis odobrenih tvrdnji i crvene linije. Ništa se ne šalje, ne objavljuje ni ne plaća bez tvog klika.</div>
    ${PBG.map(g=>`<h2>${esc(g[0])}</h2><div class="pbs">${g[1].map(id=>{const p=C.PB.find(x=>x.id===id);if(!p)return '';const sv=S.ai[id];return `<button type="button" class="pbc" data-a="pbopen" data-id="${id}"><b>${esc(p.n)}</b><span>${esc(p.d)}</span>${sv&&sv.t?`<span class="sm"><br>Sačuvano ${ftime(sv.t)}</span>`:''}</button>`;}).join('')}</div>`).join('')}`;
  }
  const pb=C.PB.find(p=>p.id===UI.pb)||C.PB[0];const pre=prefs(pb.id),sv=S.ai[pb.id]||{},sav=sv.v||{};
  const ins=pb.in.map(f=>{const val=pre[f.k]!==undefined?pre[f.k]:(sav[f.k]||'');return `<div class="${f.rows?'w2':''}"><label for="pi-${f.k}">${esc(f.l)}</label>${f.rows?`<textarea id="pi-${f.k}" rows="${f.rows}" placeholder="${esc(f.ph||'')}">${esc(val)}</textarea>`:`<input id="pi-${f.k}" placeholder="${esc(f.ph||'')}" value="${esc(val)}">`}</div>`;}).join('');
  return `<div class="btns">${A('pbback','← Svi playbooki','ghost sm')}</div>${page(pb.n,pb.d)}${note}${pb.in.length?`<div class="f2">${ins}</div>`:''}
  <div class="btns">${A('airun',RUN&&RUN.busy?'Radim…':'Pokreni','pri')}</div><p class="sm mut">Prvi poziv traži tvoju dozvolu da stranica koristi Claudea. Rezultat se čuva u bazi.</p>
  <div id="aiout">${aiOutHtml(pb.id)}</div>`;
};
AFTER.ai=()=>{if(UI.pb&&UI.auto){UI.auto=false;const pb=C.PB.find(p=>p.id===UI.pb);if(pb&&!pb.in.length&&!(RUN&&RUN.busy))ACT.airun();}};

/* ===================== prikaz: IZVORI ===================== */
ACT.exp=()=>{const o={};KEYS.forEach(k=>{if(k!=='ai')o[k]=S[k];});copyText(JSON.stringify(o));};
ACT.imp=()=>{const t=($('#imp-t')||{}).value||'';try{const j=JSON.parse(t);let n=0;KEYS.forEach(k=>{if(j[k]&&typeof j[k]==='object'&&!Array.isArray(j[k])){S[k]=j[k];save(k);n++;}});toast('Uvezeno dijelova: '+n);render();}catch(e){toast('Ovo nije ispravan JSON.');}};
const hostOf=u=>{try{return new URL(u).hostname.replace(/^www\./,'');}catch(e){return '';}};
VIEWS.izvori=()=>{
  const unv=['Propis o dodacima prehrani u BiH: Prijedlog pravilnika (Agencija za sigurnost hrane) nije usvojen, a važi stariji pravilnik. Pisani odgovor nadležnog entitetskog ministarstva zdravstva ima prednost nad ovim sažetkom.','Podrška za Stripe i Shopify Payments u BiH nije potvrđena: zato je osnova plaćanje pri dostavi.','Udio plaćanja pouzećem u Srbiji, Italiji, Španiji i Austriji nije potvrđen u istraživanju.','CPM za BiH nije u izvoru, vrijednost je procjena.','Podaci o broju muškaraca po zemljama su procjene. Epidemiološki podaci (erektilne tegobe, neplodnost) nisu uporedivi među zemljama.','Cijene Shopify plana i naknade kurira treba provjeriti kod ponuđača danas.','Radni prijevodi odobrenih tvrdnji nisu službeni. Mjerodavan je tekst Uredbe 432/2012.','Potražnja u BiH nije izmjerena. Broj pregleda OLX oglasa je slab signal; pravi dokaz je plaćeni test.','Domaće ponude u tabu Prilike su preuzete s javnih oglasa 6. 12. 2026. Oglasi se mijenjaju, a recenzije i tvrdnje na njima nisu provjerene.','Posjete, rast i broj oglasa konkurenata iz tabele su procjene alata, a ne prihod ni profit. Akvizicija i investicija nisu isto što i mjesečni prihod ili profit (PDF).','Unilever–Grüns: iznos od 767 mil. € i udio od 80% potiču iz sekundarnog sažetka obrasca 6-K; u saopćenju od 9. 4. 2026. uslovi nisu objavljeni.'];
  return `${page('Izvori i ograničenja','Odakle su brojke u aplikaciji i šta još nije potvrđeno.')}<p class="sm mut">${C.SRC.length} izvora. Link se otvara u novom prozoru; puna adresa se vidi kad pređeš mišem preko domene.</p><div class="list">${C.SRC.map(s=>`<div class="srow">${ic('ext')}<div class="txt">${isHttps(s[1])?`<a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer">${esc(s[0])}</a>`:esc(s[0])}<div class="sm mut" title="${esc(s[1])}">${esc(hostOf(s[1])||s[1])}</div></div></div>`).join('')}</div>
  ${sec('Šta nije potvrđeno')}<div class="list">${unv.map(x=>`<div class="gate unk"><div class="mk">${ic('info')}</div><div>${esc(x)}</div></div>`).join('')}</div>
  ${sec('Sigurnosna kopija','Stanje se čuva u bazi, a ovdje možeš napraviti kopiju kao tekst (bez AI rezultata).')}
  <div class="btns">${A('exp','Kopiraj stanje (JSON)','ghost')}</div>
  <label for="imp-t">Uvoz: zalijepi JSON</label><textarea id="imp-t" rows="3" placeholder='{"dec":{…}}'></textarea><div class="btns">${A('imp','Uvezi','ghost')}</div>
  <p class="sm mut">Podaci su dostupni svima kojima podijeliš ovu stranicu. Ne upisuj lozinke, brojeve kartica ni lične podatke kupaca.</p>`;
};

/* ===================== pokretanje ===================== */
function boot(){
  applyTheme();lsLoad();RT=curTab();setSync('wait');render();
  initDB().then(()=>{scheduleRender();initRole();});
  try{waitClaude(3000).then(cl=>Promise.race([Promise.resolve(cl?cl.use('sample'):null),new Promise(r=>setTimeout(()=>r(null),10000))])).then(s=>{if(s){SMP=s;HAS_AI=true;}else if(HAS_AI===null){HAS_AI=false;}if(TAB==='ai')scheduleRender();}).catch(()=>{HAS_AI=false;});}catch(e){HAS_AI=false;}
  setInterval(()=>{if(!typing()&&!(RUN&&RUN.busy)&&document.visibilityState==='visible'&&(TAB==='danas'||TAB==='plan')){const n=dayNo();if(boot.d!==n){boot.d=n;render();}}},60000);
  boot.d=dayNo();
}
boot();
