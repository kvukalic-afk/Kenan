import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MODULI, radionicaPrograma } from '../lib/programRadionica';
import { uvodRadionice, type SlajdUvoda } from '../lib/uvodRadionica';
import { usePostavke } from '../lib/podaci';
import { idi } from '../lib/router';

/** Stavke liste i prelaza otkrivaju se jedna po jedna; kartice, ankete i kviz su klikabilni. */
const brojKoraka = (s: SlajdUvoda) => (s.tip === 'lista' || s.tip === 'prelaz' ? s.stavke.length : 0);

function Konfete({ boja }: { boja: string }) {
  const c = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = c.current; if (!el) return;
    const g = el.getContext('2d'); if (!g) return;
    el.width = innerWidth; el.height = innerHeight;
    const boje = ['#fff', '#ffd166', '#06d6a0', '#ef476f', '#118ab2', boja];
    const d = Array.from({ length: 160 }, () => ({ x: Math.random() * el.width, y: -20 - Math.random() * el.height * 0.6, v: 2 + Math.random() * 4, r: Math.random() * 6, w: 6 + Math.random() * 8, b: boje[Math.floor(Math.random() * boje.length)], s: Math.random() * 0.2 - 0.1 }));
    let f = 0, id = 0;
    const crtaj = () => {
      g.clearRect(0, 0, el.width, el.height);
      for (const p of d) { p.y += p.v; p.x += Math.sin((p.y + p.r * 40) / 40); p.r += p.s; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.b; g.fillRect(-p.w / 2, -3, p.w, 6); g.restore(); }
      if (++f < 260) id = requestAnimationFrame(crtaj); else g.clearRect(0, 0, el.width, el.height);
    };
    crtaj();
    return () => cancelAnimationFrame(id);
  }, [boja]);
  return <canvas ref={c} className="uvod-konfete" aria-hidden />;
}

function Kartice({ s }: { s: Extract<SlajdUvoda, { tip: 'kartice' }> }) {
  const [okr, setOkr] = useState<Set<number>>(new Set());
  return <>
    <h2>{s.naslov}</h2>
    <p className="uvod-savjet">👆 Klikni na karticu da je okreneš</p>
    <div className={`uvod-kartice n${s.stavke.length}`}>
      {s.stavke.map((x, n) => (
        <button type="button" key={x.n} className={`uvod-flip${okr.has(n) ? ' okr' : ''}`} style={{ animationDelay: `${n * 0.08}s` }}
          onClick={() => setOkr((o) => { const z = new Set(o); if (z.has(n)) z.delete(n); else z.add(n); return z; })}>
          <span className="uvod-flip-in">
            <span className="lice"><span className="e">{x.e}</span><strong>{x.n}</strong></span>
            <span className="nalicje"><strong>{x.n}</strong><span>{x.t}</span></span>
          </span>
        </button>
      ))}
    </div>
  </>;
}

function Anketa({ s }: { s: Extract<SlajdUvoda, { tip: 'pitanje' }> }) {
  const [g, setG] = useState<number[]>(() => (s.opcije ?? []).map(() => 0));
  const ukupno = g.reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...g);
  return <>
    <div className="uvod-ikona">🙋</div>
    <h2>{s.naslov}</h2>
    {s.tekst && <p className="uvod-pod">{s.tekst}</p>}
    <div className="uvod-anketa">
      {(s.opcije ?? []).map((o, n) => (
        <button type="button" key={o} onClick={() => setG((x) => x.map((v, j) => (j === n ? v + 1 : v)))}>
          <span className="stub" style={{ height: `${(g[n] / max) * 100}%` }} />
          <span className="br">{g[n] || ''}</span>
          <span className="t">{o}</span>
        </button>
      ))}
    </div>
    <p className="uvod-savjet">{ukupno ? `Glasova: ${ukupno}` : '✋ Podignite ruke – klikni na odgovor za svaki glas'}</p>
  </>;
}

function Kviz({ s }: { s: Extract<SlajdUvoda, { tip: 'kviz' }> }) {
  const [iz, setIz] = useState<number | null>(null);
  const tacno = iz !== null && s.opcije[iz].ok;
  return <>
    <div className="uvod-ikona">{iz === null ? '🧐' : tacno ? '🎉' : '🙈'}</div>
    <p className="uvod-oznaka">MINI KVIZ</p>
    <h2>{s.naslov}</h2>
    <div className="uvod-kviz">
      {s.opcije.map((o, n) => (
        <button type="button" key={o.t} disabled={iz !== null && !o.ok && n !== iz}
          className={iz === null ? '' : o.ok ? 'tacno' : n === iz ? 'netacno' : ''} onClick={() => setIz(n)}>
          <span className="slovo">{'ABC'[n]}</span>{o.t}
        </button>
      ))}
    </div>
    {iz !== null && <p className={`uvod-obj ${tacno ? 'ok' : ''}`}>{tacno ? 'Tačno! ' : 'Skoro! '}{s.objasnjenje}</p>}
    {iz !== null && tacno && <Konfete boja="#fff" />}
  </>;
}

const PLUTAJUCI: Record<string, string[]> = {
  A: ['😊', '💜', '🌈', '✨', '🎈', '🌟'], B: ['🤝', '💬', '❤️', '👋', '🌸', '✨'], C: ['🧠', '💡', '⚡', '🧩', '🚀', '⭐'],
};

export function UvodPrezentacija({ id }: { id: string }) {
  const r = radionicaPrograma(id);
  const postavke = usePostavke();
  const slajdovi = useMemo(() => uvodRadionice(id) ?? [], [id]);
  const boja = MODULI.find((m) => m.kod === r?.modul)?.boja ?? '#2f7d6b';
  const [i, setI] = useState(0);
  const [k, setK] = useState(0);
  const potpis = postavke.imePsihologa?.trim() || 'Kenan Vukalić';

  const naprijed = useCallback(() => {
    const s = slajdovi[i];
    if (s && k < brojKoraka(s)) setK(k + 1);
    else if (i < slajdovi.length - 1) { setI(i + 1); setK(0); }
  }, [i, k, slajdovi]);
  const nazad = useCallback(() => {
    if (k > 0) setK(k - 1);
    else if (i > 0) { const p = slajdovi[i - 1]; setI(i - 1); setK(brojKoraka(p)); }
  }, [i, k, slajdovi]);
  const izlaz = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    idi(`/program/${id}`);
  }, [id]);
  const ekran = () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}));

  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (['ArrowRight', ' ', 'PageDown'].includes(e.key)) { e.preventDefault(); naprijed(); }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); nazad(); }
      else if (e.key === 'f' || e.key === 'F') ekran();
      else if (e.key === 'Escape' && !document.fullscreenElement) izlaz();
    };
    window.addEventListener('keydown', t);
    return () => window.removeEventListener('keydown', t);
  }, [naprijed, nazad, izlaz]);

  if (!r || !slajdovi.length) return <div className="uvod-prez"><p>Za ovu radionicu nema uvodne prezentacije.</p></div>;
  const s = slajdovi[i];
  const vid = (n: number) => (n < k ? 'uvod-stavka vid' : 'uvod-stavka');
  const kraj = s.tip === 'prelaz' && k >= s.stavke.length;
  const napredak = ((i + (brojKoraka(s) ? k / brojKoraka(s) : 1)) / slajdovi.length) * 100;

  return (
    <div className={`uvod-prez modul-${r.modul}`} style={{ ['--boja' as string]: boja }}
      onClick={(e) => { if (!(e.target as HTMLElement).closest('button')) naprijed(); }}>
      <div className="uvod-pozadina" aria-hidden>
        <span className="mrlja m1" /><span className="mrlja m2" /><span className="mrlja m3" />
        {PLUTAJUCI[r.modul].map((x, n) => <span key={n} className={`pluta p${n}`}>{x}</span>)}
      </div>
      <div className="uvod-napredak"><span style={{ width: `${napredak}%` }} /></div>
      <div className="uvod-vrh">
        <span className="uvod-znacka">{r.ikona} {r.naziv}</span>
        <span>
          <button type="button" onClick={ekran} title="Cijeli ekran (F)">⛶</button>
          <button type="button" onClick={izlaz} title="Zatvori (Esc)">✕</button>
        </span>
      </div>
      <div className={`uvod-slajd tip-${s.tip}`} key={i}>
        {s.tip === 'naslov' && <>
          <div className="uvod-ikona velika">{r.ikona}</div>
          <p className="uvod-oznaka">AKADEMIJA VJEŠTINA · {r.broj}/15</p>
          <h1>{s.naslov}</h1>
          {s.podnaslov && <p className="uvod-pod">{s.podnaslov}</p>}
          <p className="uvod-savjet">Klikni bilo gdje za dalje →</p>
        </>}
        {s.tip === 'pitanje' && (s.opcije?.length ? <Anketa key={i} s={s} /> : <>
          <div className="uvod-ikona">🤔</div>
          <h2>{s.naslov}</h2>
          {s.tekst && <p className="uvod-pod">{s.tekst}</p>}
        </>)}
        {s.tip === 'lista' && <>
          <h2>{s.naslov}</h2>
          {s.tekst && <p className="uvod-pod">{s.tekst}</p>}
          <ul className="uvod-lista">{s.stavke.map((x, n) => <li key={x} className={vid(n)}>{x}</li>)}</ul>
        </>}
        {s.tip === 'kartice' && <Kartice key={i} s={s} />}
        {s.tip === 'kviz' && <Kviz key={i} s={s} />}
        {s.tip === 'kljucno' && <>
          <p className="uvod-oznaka">ZAPAMTI</p>
          <div className="uvod-kljucno"><span className="zvijezda">⭐</span>{s.tekst}</div>
        </>}
        {s.tip === 'prelaz' && <>
          <div className="uvod-ikona">🚀</div>
          <h2>{s.naslov}</h2>
          <ol className="uvod-lista brojevi">{s.stavke.map((x, n) => <li key={x} className={vid(n)}>{x}</li>)}</ol>
          {kraj && <p className="uvod-kreni">Krećemo! ✨</p>}
          {kraj && <Konfete boja={boja} />}
        </>}
      </div>
      <div className="uvod-dno">
        <button type="button" onClick={nazad} disabled={i === 0 && k === 0} aria-label="Nazad">←</button>
        <div className="uvod-tacke">{slajdovi.map((_, n) => <button type="button" key={n} aria-label={`Slajd ${n + 1}`} className={n === i ? 'akt' : n < i ? 'bio' : ''} onClick={() => { setI(n); setK(0); }} />)}</div>
        <button type="button" onClick={naprijed} disabled={i === slajdovi.length - 1 && k >= brojKoraka(s)} aria-label="Dalje">→</button>
      </div>
      <div className="uvod-potpis">{potpis}<span>školski psiholog</span></div>
    </div>
  );
}
