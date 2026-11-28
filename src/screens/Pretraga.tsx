import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Ikona } from '../components/Ikona';
import { Prazno } from '../components/Polja';
import { Zaglavlje } from '../components/Okvir';
import { prikaz } from '../lib/datum';
import { idi } from '../lib/router';
import { ucitajSvePodatke, useImenik } from '../lib/podaci';
import { NAZIV_ZAPISA, normalizuj, pretraziZapise, sviZapisi } from '../lib/zapisi';
import { punoIme } from '../types';

/** Jedna pretraga za sve: učenici, razgovori, bilješke, saradnja, radionice, obrasci, instrumenti… */
export function Pretraga({ pocetno = '' }: { pocetno?: string }) {
  const [upit, setUpit] = useState(pocetno);
  const ref = useRef<HTMLInputElement>(null);
  const { ucenici, poSifri } = useImenik();
  const sve = useLiveQuery(ucitajSvePodatke, []);
  const zapisi = useMemo(() => (sve ? sviZapisi(sve) : []), [sve]);
  useEffect(() => { ref.current?.focus(); }, []);
  useEffect(() => { const t = setTimeout(() => idi(`/pretraga${upit.trim() ? `?q=${encodeURIComponent(upit.trim())}` : ''}`, true), 400); return () => clearTimeout(t); }, [upit]);

  const q = normalizuj(upit.trim());
  const rijeci = q.split(/\s+/).filter(Boolean);
  const nadjeniUcenici = q.length < 2 ? [] : ucenici.filter((u) => {
    const t = normalizuj(`${u.ime} ${u.prezime} ${u.prezime} ${u.ime} ${u.sifra} ${u.razred}`);
    return rijeci.every((r) => t.includes(r));
  }).slice(0, 12);
  const rezultati = useMemo(() => pretraziZapise(zapisi, upit), [zapisi, upit]);
  const ime = (s: string) => punoIme(poSifri.get(s)) || s;

  return (
    <>
      <Zaglavlje naslov="Pretraga" nazadNa="/" />
      <main className="sadrzaj">
        <div className="pretraga razdvoji" style={{ marginBottom: 12 }}>
          <Ikona ime="trazi" />
          <input ref={ref} type="search" className="rastegni" placeholder="Ime učenika, šifra, riječ iz bilješke, ustanova…" value={upit} onChange={(e) => setUpit(e.target.value)} autoComplete="off" aria-label="Pretraga" />
        </div>
        {q.length < 2 ? (
          <div className="kartica malo">
            <p style={{ marginTop: 0 }}><strong>Traži sve odjednom:</strong> učenike po imenu ili šifri i svaki zapis u kojem se nešto spominje – razgovore, bilješke, saradnju, radionice, obrasce, instrumente.</p>
            <p className="blijedo" style={{ marginBottom: 0 }}>Primjeri: „Selimović“, „U062“, „glavobolja“, „centar za socijalni rad“, „7-1 radionica“. Slova č, ć, š, ž, đ ne moraš kucati.</p>
          </div>
        ) : (
          <>
            {nadjeniUcenici.length > 0 && (
              <>
                <div className="naslov-sekcije"><h2>Učenici</h2><span className="blijedo malo">{nadjeniUcenici.length}</span></div>
                <ul className="lista">
                  {nadjeniUcenici.map((u) => (
                    <li key={u.id}>
                      <a className="stavka" href={`#/ucenici/${encodeURIComponent(u.sifra)}`}>
                        <span className="vrsta razgovor" aria-hidden />
                        <span className="glavno"><span className="red1">{punoIme(u) || u.sifra}</span><span className="red2">{u.sifra} · {u.razred || 'bez razreda'}{u.uPracenju ? ' · u praćenju' : ''}</span></span>
                        <Ikona ime="desno" />
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="naslov-sekcije"><h2>Zapisi</h2><span className="blijedo malo">{rezultati.length}{rezultati.length === 60 ? '+' : ''}</span></div>
            {rezultati.length === 0 ? <Prazno>Nema zapisa s tim riječima.</Prazno> : (
              <ul className="lista">
                {rezultati.map(({ zapis: z, isjecak }) => (
                  <li key={z.kljuc}>
                    <a className="stavka" href={z.href}>
                      <span className={`vrsta ${['razgovor', 'saradnja', 'radionica', 'aktivnost', 'biljeska'].includes(z.vrsta) ? z.vrsta : 'instrument'}`} aria-hidden />
                      <span className="glavno">
                        <span className="red1"><span className={`oznaka ${['razgovor', 'saradnja', 'radionica', 'aktivnost', 'biljeska'].includes(z.vrsta) ? z.vrsta : 'instrument'}`}>{NAZIV_ZAPISA[z.vrsta]}</span>{z.sifre.length === 1 ? `${ime(z.sifre[0])} · ` : ''}{z.naslov}</span>
                        <span className="red2">{isjecak}</span>
                      </span>
                      <span className="desno broj">{prikaz(z.datum)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </>
  );
}
