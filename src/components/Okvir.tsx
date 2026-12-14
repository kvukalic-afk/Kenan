import { useEffect, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { Ikona } from './Ikona';
import { idi, nazad } from '../lib/router';
import { prikaz } from '../lib/datum';
import type { Aktivnost, Radionica, Razgovor, Saradnja, VrstaUnosa } from '../types';

export function Zaglavlje({ naslov, nazadNa, desno }: { naslov: string; nazadNa?: string; desno?: ReactNode }) {
  return (
    <header className="traka">
      {nazadNa !== undefined && (
        <button type="button" className="ikona-dugme" onClick={() => nazad(nazadNa)} aria-label="Nazad"><Ikona ime="nazad" /></button>
      )}
      <h1>{naslov}</h1>
      {desno}
      <a className="ikona-dugme" href="#/pretraga" aria-label="Pretraga"><Ikona ime="trazi" /></a>
      <a className="ikona-dugme" href="#/postavke" aria-label="Postavke"><Ikona ime="postavke" /></a>
    </header>
  );
}

export function DonjaNavigacija({ aktivno }: { aktivno: string }) {
  const tabovi = [
    { put: '/', ime: 'pocetna', naziv: 'Početna', kljuc: '' },
    { put: '/ucenici', ime: 'ucenici', naziv: 'Učenici', kljuc: 'ucenici' },
    { put: '/radionice', ime: 'radionica', naziv: 'Rad', kljuc: 'radionice' },
    { put: '/dokumentacija', ime: 'dokument', naziv: 'Dokumenti', kljuc: 'dokumentacija' },
  ];
  return (
    <nav className="donja-nav" aria-label="Glavna navigacija">
      <div className="unutra">
        {tabovi.map((t) => (
          <a key={t.put} href={`#${t.put}`} aria-current={aktivno === t.kljuc ? 'page' : undefined}>
            <Ikona ime={t.ime} />
            {t.naziv}
          </a>
        ))}
      </div>
    </nav>
  );
}

/** Sve vrste novog unosa – isti meni na mobitelu (plutajuće dugme) i na desktopu (bočni meni). */
export const NOVI_UNOSI: { put: string; ikona: string; naziv: string; klasa?: string; precica?: string }[] = [
  { put: '/biljeske', ikona: 'uredi', naziv: 'Brza bilješka', klasa: 'istaknuto', precica: 'Alt B' },
  { put: '/novi/razgovor', ikona: 'razgovor', naziv: 'Razgovor', precica: 'Alt R' },
  { put: '/novi/radionica', ikona: 'radionica', naziv: 'Radionica' },
  { put: '/novi/saradnja', ikona: 'saradnja', naziv: 'Saradnja' },
  { put: '/novi/aktivnost', ikona: 'aktivnost', naziv: 'Ostala aktivnost' },
  { put: '/obrazac/sluzbena-biljeska', ikona: 'prazno', naziv: 'Službena bilješka' },
  { put: '/instrumenti', ikona: 'knjiga', naziv: 'Instrumenti (upitnici)' },
  { put: '/unos-tekst', ikona: 'mikrofon', naziv: 'Ispričaj dan', klasa: 'ai-stavka' },
  { put: '/ai', ikona: 'iskra', naziv: 'Pametni alati', klasa: 'ai-stavka' },
];

export function PlutajuceDugme() {
  const [otvoreno, setOtvoreno] = useState(false);
  const izaberi = (put: string) => { setOtvoreno(false); idi(put); };
  return (
    <>
      {otvoreno && <div className="zavjesa" onClick={() => setOtvoreno(false)} />}
      {otvoreno && (
        <div className="fab-meni" role="menu">
          {NOVI_UNOSI.map((n) => (
            <button key={n.put} role="menuitem" className={`dugme ${n.klasa ?? ''}`} onClick={() => izaberi(n.put)}><Ikona ime={n.ikona} /> {n.naziv}</button>
          ))}
        </div>
      )}
      <button type="button" className="fab" aria-label={otvoreno ? 'Zatvori meni' : 'Novi unos'} aria-expanded={otvoreno} onClick={() => setOtvoreno((o) => !o)}>
        <Ikona ime={otvoreno ? 'zatvori' : 'plus'} />
      </button>
    </>
  );
}

type StavkaNav = { put: string; ime: string; naziv: string; kljuc: string; znacka?: number };

/** Kojoj stavci bočnog menija pripada trenutna ruta. */
export function kljucBocne(d0: string): string {
  if (!d0) return '';
  if (d0 === 'zapis' || d0 === 'novi' || d0 === 'uredi') return '-';
  if (d0 === 'analiza') return 'biljeske';
  if (d0 === 'obrazac') return 'dokumentacija';
  if (d0 === 'raspored') return 'kalendar';
  return d0;
}

/** Bočni meni za desktop (≥ 1100 px): sve glavne cjeline na jedan klik + „Novi unos“. */
export function BocnaNavigacija({ aktivno, skola }: { aktivno: string; skola?: string }) {
  const [meni, setMeni] = useState(false);
  const neobradjene = useLiveQuery(() => db.brzeBiljeske.filter((b) => !b.obradjena).count(), []) ?? 0;
  const cekaNalaz = useLiveQuery(() => db.testiranja.filter((t) => !!t.sifra && !t.izvjestaj?.trim()).count(), []) ?? 0;
  const uPracenju = useLiveQuery(() => db.ucenici.filter((u) => !!u.uPracenju).count(), []) ?? 0;
  useEffect(() => {
    if (!meni) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMeni(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [meni]);
  const grupe: { naslov?: string; stavke: StavkaNav[] }[] = [
    { stavke: [
      { put: '/', ime: 'pocetna', naziv: 'Početna', kljuc: '' },
      { put: '/ucenici', ime: 'ucenici', naziv: 'Učenici', kljuc: 'ucenici', znacka: uPracenju },
      { put: '/biljeske', ime: 'uredi', naziv: 'Bilješke', kljuc: 'biljeske', znacka: neobradjene },
      { put: '/kalendar', ime: 'kalendar', naziv: 'Kalendar', kljuc: 'kalendar' },
      { put: '/sedmica', ime: 'sat', naziv: 'Moja sedmica', kljuc: 'sedmica' },
    ] },
    { naslov: 'Rad', stavke: [
      { put: '/radionice', ime: 'radionica', naziv: 'Radionice i aktivnosti', kljuc: 'radionice' },
      { put: '/program', ime: 'mapa', naziv: 'Program radionica', kljuc: 'program' },
      { put: '/prezentacije', ime: 'iskra', naziv: 'Prezentacije za čas', kljuc: 'prezentacije' },
      { put: '/instrumenti', ime: 'knjiga', naziv: 'Instrumenti', kljuc: 'instrumenti', znacka: cekaNalaz },
      { put: '/teskoce', ime: 'zastava', naziv: 'Učenici s teškoćama', kljuc: 'teskoce' },
    ] },
    { naslov: 'Dokumentacija', stavke: [
      { put: '/dokumentacija', ime: 'dokument', naziv: 'Dokumenti i rokovi', kljuc: 'dokumentacija' },
      { put: '/plan', ime: 'kalendar', naziv: 'Plan rada', kljuc: 'plan' },
      { put: '/izvjestaj', ime: 'print', naziv: 'Izvještaj o radu', kljuc: 'izvjestaj' },
      { put: '/statistika', ime: 'statistika', naziv: 'Statistika i Excel', kljuc: 'statistika' },
      { put: '/uvid', ime: 'brava', naziv: 'Za uvid pedagogu', kljuc: 'uvid' },
    ] },
    { naslov: 'AI', stavke: [
      { put: '/unos-tekst', ime: 'mikrofon', naziv: 'Ispričaj dan', kljuc: 'unos-tekst' },
      { put: '/asistent', ime: 'iskra', naziv: 'Asistent', kljuc: 'asistent' },
      { put: '/ai', ime: 'iskra', naziv: 'Pametni alati', kljuc: 'ai' },
    ] },
  ];
  const izaberi = (put: string) => { setMeni(false); idi(put); };
  return (
    <aside className="bocna-nav" aria-label="Glavni meni">
      <a className="bocna-brend" href="#/">
        <span className="bocna-logo" aria-hidden>Ψ</span>
        <span><strong>Evidencija psihologa</strong>{skola && <small>{skola}</small>}</span>
      </a>
      <div className="bocna-novi">
        <button type="button" className="bocna-novi-dugme" aria-expanded={meni} aria-haspopup="menu" onClick={() => setMeni((m) => !m)}>
          <Ikona ime={meni ? 'zatvori' : 'plus'} /> Novi unos
        </button>
        {meni && (
          <>
            <div className="bocna-zavjesa" onClick={() => setMeni(false)} />
            <div className="bocna-meni" role="menu">
              {NOVI_UNOSI.map((n) => (
                <button key={n.put} type="button" role="menuitem" className={n.klasa ?? ''} onClick={() => izaberi(n.put)}>
                  <Ikona ime={n.ikona} /> <span className="rastegni">{n.naziv}</span>{n.precica && <kbd>{n.precica}</kbd>}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <a className="bocna-trazi" href="#/pretraga"><Ikona ime="trazi" /><span className="rastegni">Pretraži sve…</span><kbd>Ctrl K</kbd></a>
      <nav className="bocna-grupe">
        {grupe.map((g, i) => (
          <div key={i} className="bocna-grupa">
            {g.naslov && <div className="bocna-naslov">{g.naslov}</div>}
            {g.stavke.map((t) => (
              <a key={t.put} href={`#${t.put}`} aria-current={aktivno === t.kljuc ? 'page' : undefined}>
                <Ikona ime={t.ime} /><span className="rastegni">{t.naziv}</span>
                {!!t.znacka && <span className="bocna-znacka">{t.znacka}</span>}
              </a>
            ))}
          </div>
        ))}
      </nav>
      <div className="bocna-dno">
        <a href="#/postavke" aria-current={aktivno === 'postavke' ? 'page' : undefined}><Ikona ime="postavke" /><span className="rastegni">Postavke i kopija</span></a>
        <p className="bocna-precice"><kbd>Ctrl K</kbd> traži · <kbd>Ctrl S</kbd> sačuvaj · <kbd>Alt B</kbd> bilješka</p>
      </div>
    </aside>
  );
}

export const NAZIV_VRSTE: Record<VrstaUnosa, string> = { razgovor: 'Razgovor', radionica: 'Radionica', saradnja: 'Saradnja', aktivnost: 'Aktivnost' };

export type StavkaVremena =
  | { vrsta: 'razgovor'; z: Razgovor }
  | { vrsta: 'radionica'; z: Radionica }
  | { vrsta: 'saradnja'; z: Saradnja }
  | { vrsta: 'aktivnost'; z: Aktivnost };

export function naslovStavke(s: StavkaVremena, imeZa: (sifra: string) => string = (x) => x): { glavno: string; opis: string } {
  if (s.vrsta === 'razgovor') return { glavno: `${imeZa(s.z.sifra)}${s.z.razred ? ` · ${s.z.razred}` : ''}`, opis: [s.z.razlog, s.z.vrstaKontakta].filter(Boolean).join(' · ') || s.z.biljeske };
  if (s.vrsta === 'radionica') return { glavno: s.z.tema || 'Radionica', opis: [s.z.razred, s.z.oblast].filter(Boolean).join(' · ') };
  if (s.vrsta === 'aktivnost') return { glavno: s.z.vrsta || 'Aktivnost', opis: [s.z.razred, s.z.cas && `${s.z.cas}. čas`, s.z.umjestoKoga && `umjesto: ${s.z.umjestoKoga}`, s.z.tema].filter(Boolean).join(' · ') };
  return { glavno: s.z.ustanovaOsoba || 'Saradnja', opis: [s.z.sifra && imeZa(s.z.sifra), s.z.opisOsobe, s.z.nacin].filter(Boolean).join(' · ') };
}

export function RedStavke({ s, prikaziSifru = true, imeZa }: { s: StavkaVremena; prikaziSifru?: boolean; imeZa?: (sifra: string) => string }) {
  const { glavno, opis } = naslovStavke(s, imeZa);
  const status = s.vrsta === 'razgovor' ? s.z.statusSlucaja : '';
  return (
    <a className="stavka" href={`#/zapis/${s.vrsta}/${s.z.id}`}>
      <span className={`vrsta ${s.vrsta}`} aria-hidden />
      <span className="glavno">
        <span className="red1">
          <span className={`oznaka ${s.vrsta}`}>{NAZIV_VRSTE[s.vrsta]}</span>
          <span>{s.vrsta === 'razgovor' && !prikaziSifru ? (s.z.razlog || s.z.vrstaKontakta || 'Razgovor') : glavno}</span>
          {status && <StatusOznaka status={status} />}
        </span>
        <span className="red2">{s.vrsta === 'razgovor' && !prikaziSifru ? s.z.biljeske || s.z.vrstaKontakta : opis}</span>
      </span>
      <span className="desno broj">{prikaz(s.z.datum)}</span>
    </a>
  );
}

export function StatusOznaka({ status }: { status: string }) {
  const boja = status === 'Otvoren' ? 'narandzasta' : status === 'U praćenju' ? 'primarna' : status === 'Zatvoren' ? 'zelena' : '';
  return <span className={`oznaka ${boja}`}>{status}</span>;
}
