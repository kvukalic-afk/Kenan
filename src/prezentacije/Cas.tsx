import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans';
import { prikazCasa, teme, type TemaCasa } from './teme';
import './cas.css';

function pratiAdresu(promjena: () => void) {
  window.addEventListener('hashchange', promjena);
  return () => window.removeEventListener('hashchange', promjena);
}

function Priprema({ tema }: { tema: TemaCasa }) {
  return <main className="stranica">
    <a href="#">← Sve teme</a>
    <header><p>{tema.grupa} · 45 minuta</p><h1>{tema.naslov}</h1><p>{tema.ishod}</p></header>
    <nav aria-label="Materijali"><a className="akcija" href={'#' + tema.id + '/1'} target="_blank" rel="noopener noreferrer">Otvori prezentaciju u novoj kartici ↗</a>
      <button onClick={() => window.print()}>Štampaj pripremu</button></nav>
    <h2>Prije časa</h2><p>{tema.pribor}</p>
    <h2>Tok časa</h2>
    <ol className="tok">{tema.etape.map((e) => <li key={e.naslov}><h3>{e.naslov} <small>· {e.minuta} min</small></h3>
      <p>{e.uputa}</p></li>)}</ol>
    <h2>Kako provjeriti ishod</h2><p>{tema.provjera}</p>
  </main>;
}

function Slajd({ tema, indeks }: { tema: TemaCasa; indeks: number }) {
  const naslov = useRef<HTMLHeadingElement>(null);
  const [poruka, setPoruka] = useState('');
  const [cijeli, setCijeli] = useState(Boolean(document.fullscreenElement));
  const etapa = tema.etape[indeks];
  const hash = (i: number) => '#' + tema.id + '/' + (i + 1);
  useEffect(() => {
    naslov.current?.focus();
  }, [tema, indeks]);
  useEffect(() => {
    const tipka = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const korak = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      const trenutni = prikazCasa(location.hash).indeks;
      if (korak && trenutni !== undefined && tema.etape[trenutni + korak]) {
        e.preventDefault();
        location.hash = tema.id + '/' + (trenutni + korak + 1);
      }
    };
    window.addEventListener('keydown', tipka);
    return () => window.removeEventListener('keydown', tipka);
  }, [tema]);
  useEffect(() => {
    const promjena = () => setCijeli(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', promjena);
    return () => document.removeEventListener('fullscreenchange', promjena);
  }, []);
  async function promijeniEkran() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setPoruka('');
    } catch { setPoruka('Preglednik trenutno ne dopušta cijeli ekran. Slajdove možeš nastaviti listati.'); }
  }
  return <main className="projekcija">
    <div className="traka"><span>{tema.naslov}</span><span>{indeks + 1} / {tema.etape.length}</span></div>
    <section className="slajd"><h1 ref={naslov} tabIndex={-1}>{etapa.naslov}</h1>
      {etapa.slajd.map((p) => <p key={p}>{p}</p>)}</section>
    <nav aria-label="Upravljanje prezentacijom">
      {indeks > 0 && <a href={hash(indeks - 1)}>← Prethodni</a>}
      {indeks + 1 < tema.etape.length ? <a className="akcija" href={hash(indeks + 1)}>Sljedeći →</a> : <a href={hash(0)}>Na početak</a>}
      {document.fullscreenEnabled && <button onClick={() => void promijeniEkran()}>{cijeli ? 'Izađi iz cijelog ekrana' : 'Cijeli ekran'}</button>}
    </nav>
    {poruka && <p role="status">{poruka}</p>}
  </main>;
}

function Cas() {
  const adresa = useSyncExternalStore(pratiAdresu, () => location.hash);
  const { tema, indeks } = prikazCasa(adresa);
  useEffect(() => {
    document.title = (tema ? tema.naslov : 'Teme za čas') + (indeks !== undefined ? ' · slajd ' + (indeks + 1) : '');
    window.scrollTo(0, 0);
  }, [tema, indeks]);
  if (tema) return indeks !== undefined ? <Slajd tema={tema} indeks={indeks} /> : <Priprema tema={tema} />;
  return <main className="stranica">
    <a href="./#/radionice">← Radionice</a>
    <header><h1>Teme za čas</h1><p>Izaberi grupu i temu. Priprema ostaje kod tebe dok razred na projektoru vidi slajdove.</p></header>
    <div className="izbor">{teme.map((t) => <a href={'#' + t.id} key={t.id}><small>{t.grupa} · 45 min</small><h2>{t.naslov}</h2><p>{t.ishod}</p></a>)}</div>
    <h2>Interaktivne prezentacije</h2>
    <nav aria-label="Interaktivne prezentacije"><a href="./prezentacije/vulkan-u-meni.html">Vulkan u meni</a><a href="./prezentacije/jedan-klik.html">Jedan klik</a><a href="./prezentacije/dijete-iza-ponasanja.html">Dijete iza ponašanja</a><a href="./prezentacije/pod-pritiskom.html">Pod pritiskom</a><a href="./prezentacije/mozak-u-nadogradnji.html">Mozak u nadogradnji</a><a href="./prezentacije/moje-ne.html">Moje NE</a><a href="./prezentacije/ko-je-uljez.html">Ko je uljez?</a></nav>
  </main>;
}

registerSW({ immediate: true });
createRoot(document.getElementById('root')!).render(<Cas />);
