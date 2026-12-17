import { useCallback, useEffect, useState } from 'react';
import { MODULI, radionicaPrograma } from '../lib/programRadionica';
import { uvodRadionice, type SlajdUvoda } from '../lib/uvodRadionica';
import { idi } from '../lib/router';

/** Broj koraka u slajdu (stavke se otkrivaju jedna po jedna). */
const brojKoraka = (s: SlajdUvoda) => (s.tip === 'lista' || s.tip === 'kartice' || s.tip === 'prelaz' ? s.stavke.length : 0);

export function UvodPrezentacija({ id }: { id: string }) {
  const r = radionicaPrograma(id);
  const slajdovi = uvodRadionice(id) ?? [];
  const boja = MODULI.find((m) => m.kod === r?.modul)?.boja ?? '#2f7d6b';
  const [i, setI] = useState(0);
  const [k, setK] = useState(0);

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

  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (['ArrowRight', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); naprijed(); }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); nazad(); }
      else if (e.key === 'f' || e.key === 'F') { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})); }
      else if (e.key === 'Escape' && !document.fullscreenElement) izlaz();
    };
    window.addEventListener('keydown', t);
    return () => window.removeEventListener('keydown', t);
  }, [naprijed, nazad, izlaz]);

  if (!r || !slajdovi.length) return <div className="uvod-prez"><p>Za ovu radionicu nema uvodne prezentacije.</p></div>;
  const s = slajdovi[i];
  const vid = (n: number) => (n < k ? 'uvod-stavka vid' : 'uvod-stavka');

  return (
    <div className="uvod-prez" style={{ ['--boja' as string]: boja }} onClick={(e) => { if (!(e.target as HTMLElement).closest('button')) naprijed(); }}>
      <div className="uvod-vrh">
        <span>{r.ikona} {r.broj}. {r.naziv} · uvod u radionicu</span>
        <span>
          <button type="button" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}))} title="Cijeli ekran (F)">⛶</button>
          <button type="button" onClick={izlaz} title="Zatvori (Esc)">✕</button>
        </span>
      </div>
      <div className="uvod-slajd" key={i}>
        {s.tip === 'naslov' && <>
          <div className="uvod-ikona">{r.ikona}</div>
          <h1>{s.naslov}</h1>
          {s.podnaslov && <p className="uvod-pod">{s.podnaslov}</p>}
          <p className="uvod-mali">Akademija vještina · radionica {r.broj}/15</p>
        </>}
        {s.tip === 'pitanje' && <>
          <div className="uvod-ikona">🤔</div>
          <h2>{s.naslov}</h2>
          {s.tekst && <p className="uvod-pod">{s.tekst}</p>}
        </>}
        {s.tip === 'lista' && <>
          <h2>{s.naslov}</h2>
          {s.tekst && <p className="uvod-pod">{s.tekst}</p>}
          <ul className="uvod-lista">{s.stavke.map((x, n) => <li key={x} className={vid(n)}>{x}</li>)}</ul>
        </>}
        {s.tip === 'kartice' && <>
          <h2>{s.naslov}</h2>
          <div className={`uvod-kartice n${s.stavke.length}`}>
            {s.stavke.map((x, n) => <div key={x.n} className={vid(n)}><span className="e">{x.e}</span><strong>{x.n}</strong><span>{x.t}</span></div>)}
          </div>
        </>}
        {s.tip === 'kljucno' && <>
          <div className="uvod-ikona">⭐</div>
          <h2>{s.naslov}</h2>
          <p className="uvod-kljucno">{s.tekst}</p>
        </>}
        {s.tip === 'prelaz' && <>
          <div className="uvod-ikona">🚀</div>
          <h2>{s.naslov}</h2>
          <ol className="uvod-lista">{s.stavke.map((x, n) => <li key={x} className={vid(n)}>{x}</li>)}</ol>
          {k >= s.stavke.length && <p className="uvod-mali">Krećemo! ✨</p>}
        </>}
      </div>
      <div className="uvod-dno">
        <button type="button" onClick={nazad} disabled={i === 0 && k === 0}>←</button>
        <div className="uvod-tacke">{slajdovi.map((_, n) => <span key={n} className={n === i ? 'akt' : n < i ? 'bio' : ''} />)}</div>
        <button type="button" onClick={naprijed} disabled={i === slajdovi.length - 1 && k >= brojKoraka(s)}>→</button>
      </div>
    </div>
  );
}
