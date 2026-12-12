// Kalendar: mjesečni prikaz sa tačkicama po danu. Dodir na dan → sve što se taj dan radilo.
// Dodir na drugi dan dok je prvi izabran → cijeli period. Planirani kontakti su označeni posebno.

import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Zaglavlje } from '../components/Okvir';
import { danasIso, dodajDane, izIso, MJESECI, prikaz, uIso } from '../lib/datum';
import { nazivDana } from '../lib/periodIzvjestaj';
import { ucitajSvePodatke, useImenik } from '../lib/podaci';
import { NAZIV_ZAPISA, sviZapisi, type VrstaZapisa, type Zapis } from '../lib/zapisi';
import { punoIme } from '../types';

const DANI = ['Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub', 'Ned'];
const BOJA: Record<VrstaZapisa, string> = {
  razgovor: '#17556b', saradnja: '#7b5ea7', radionica: '#2e8b57', aktivnost: '#c77d1a', biljeska: '#a0663a',
  analiza: '#5a6a7a', obrazac: '#3b6fb6', testiranje: '#b0457a', sociometrija: '#b0457a',
};

interface Planirano { datum: string; sifra: string; tekst: string }

export function Kalendar({ od: pocOd, do: pocDo }: { od?: string; do?: string }) {
  const danas = danasIso();
  const { poSifri } = useImenik();
  const [mjesec, setMjesec] = useState((pocOd ?? danas).slice(0, 7));
  const [od, setOd] = useState(pocOd ?? danas);
  const [doD, setDo] = useState(pocDo ?? pocOd ?? danas);
  const [cekaKraj, setCekaKraj] = useState(false);

  const podaci = useLiveQuery(async () => {
    const d = await ucitajSvePodatke();
    const planirano: Planirano[] = d.razgovori.filter((r) => r.datumSljedecegKontakta).map((r) => ({ datum: r.datumSljedecegKontakta, sifra: r.sifra, tekst: r.sljedeciKorak || 'Zakazan kontakt' }));
    return { zapisi: sviZapisi(d), planirano };
  }, []);

  const poDanu = useMemo(() => {
    const m = new Map<string, Zapis[]>();
    for (const z of podaci?.zapisi ?? []) { if (!m.has(z.datum)) m.set(z.datum, []); m.get(z.datum)!.push(z); }
    return m;
  }, [podaci]);
  const planPoDanu = useMemo(() => {
    const m = new Map<string, Planirano[]>();
    for (const p of podaci?.planirano ?? []) { if (!m.has(p.datum)) m.set(p.datum, []); m.get(p.datum)!.push(p); }
    return m;
  }, [podaci]);

  const [g, mj] = mjesec.split('-').map(Number);
  const prvi = new Date(g, mj - 1, 1);
  const pomak = (prvi.getDay() + 6) % 7;
  const brojDana = new Date(g, mj, 0).getDate();
  const celije: (string | null)[] = [...Array(pomak).fill(null), ...Array.from({ length: brojDana }, (_, i) => uIso(new Date(g, mj - 1, i + 1)))];
  while (celije.length % 7) celije.push(null);

  const pomjeri = (n: number) => { const d = new Date(g, mj - 1 + n, 1); setMjesec(uIso(d).slice(0, 7)); };
  const klik = (d: string) => {
    if (cekaKraj && d !== od) { if (d < od) { setDo(od); setOd(d); } else setDo(d); setCekaKraj(false); }
    else { setOd(d); setDo(d); setCekaKraj(true); }
  };
  const postaviPeriod = (a: string, b: string) => { setOd(a); setDo(b); setCekaKraj(false); setMjesec(a.slice(0, 7)); };

  const dani: string[] = [];
  for (let d = doD; d >= od; d = dodajDane(d, -1)) dani.push(d);
  const uPeriodu = dani.flatMap((d) => poDanu.get(d) ?? []);
  const brojPoVrsti = new Map<VrstaZapisa, number>();
  for (const z of uPeriodu) brojPoVrsti.set(z.vrsta, (brojPoVrsti.get(z.vrsta) ?? 0) + 1);
  const jedanDan = od === doD;
  const ime = (s: string) => punoIme(poSifri.get(s)) || s;
  const ponedjeljak = (() => { const d = izIso(danas)!; d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return uIso(d); })();

  return (
    <>
      <Zaglavlje naslov="Kalendar" nazadNa="/" />
      <main className="sadrzaj kalendar siroko-desktop">
        <section className="kartica kal-kartica">
          <div className="kal-vrh">
            <button type="button" className="ikona-dugme" aria-label="Prethodni mjesec" onClick={() => pomjeri(-1)}>‹</button>
            <h2>{MJESECI[mj - 1][0].toUpperCase() + MJESECI[mj - 1].slice(1)} {g}</h2>
            <button type="button" className="ikona-dugme" aria-label="Sljedeći mjesec" onClick={() => pomjeri(1)}>›</button>
          </div>
          <div className="kal-mreza">
            {DANI.map((d) => <div key={d} className="kal-dan-naziv">{d}</div>)}
            {celije.map((d, i) => {
              if (!d) return <div key={i} />;
              const z = poDanu.get(d) ?? [];
              const p = planPoDanu.get(d) ?? [];
              const vrste = [...new Set(z.map((x) => x.vrsta))].slice(0, 4);
              const izabran = d >= od && d <= doD;
              const vikend = i % 7 >= 5;
              return (
                <button key={d} type="button" onClick={() => klik(d)}
                  className={`kal-celija${izabran ? ' izabran' : ''}${d === od || d === doD ? ' rub' : ''}${d === danas ? ' danas' : ''}${vikend ? ' vikend' : ''}`}
                  aria-label={`${prikaz(d)}: ${z.length} zapisa${p.length ? `, ${p.length} zakazano` : ''}`}>
                  <span className="kal-broj">{Number(d.slice(8))}</span>
                  <span className="kal-tacke">
                    {vrste.map((v) => <i key={v} style={{ background: BOJA[v] }} />)}
                    {p.length > 0 && <i className="plan" />}
                  </span>
                  {z.length > 1 && <span className="kal-n">{z.length}</span>}
                </button>
              );
            })}
          </div>
          <p className="malo blijedo kal-uputa">{cekaKraj ? '👆 Dodirni drugi dan za period – ili isti dan opet.' : 'Dodirni dan da vidiš šta se radilo. Dva dodira = period.'}</p>
          <div className="chipovi">
            <button type="button" className="chip mali" onClick={() => postaviPeriod(danas, danas)}>Danas</button>
            <button type="button" className="chip mali" onClick={() => postaviPeriod(ponedjeljak, danas)}>Ova sedmica</button>
            <button type="button" className="chip mali" onClick={() => postaviPeriod(dodajDane(danas, -6), danas)}>Zadnjih 7 dana</button>
            <button type="button" className="chip mali" onClick={() => postaviPeriod(`${mjesec}-01`, uIso(new Date(g, mj, 0)))}>Cijeli mjesec</button>
          </div>
        </section>

        <section>
          <div className="naslov-sekcije">
            <h2>{jedanDan ? `${nazivDana(od)}, ${prikaz(od)}` : `${prikaz(od)} – ${prikaz(doD)}`}</h2>
            {uPeriodu.length > 0 && <a className="malo" href={`#/print/detaljno/${od}/${doD}`}>📄 Izvještaj</a>}
          </div>
          {uPeriodu.length > 0 && (
            <div className="chipovi" style={{ marginBottom: 10 }}>
              {[...brojPoVrsti].map(([v, n]) => <span key={v} className="oznaka" style={{ color: BOJA[v], background: `color-mix(in srgb, ${BOJA[v]} 12%, transparent)` }}>{NAZIV_ZAPISA[v]}: {n}</span>)}
            </div>
          )}
          {dani.map((d) => {
            const z = (poDanu.get(d) ?? []).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
            const p = planPoDanu.get(d) ?? [];
            if (!z.length && !p.length) return jedanDan ? <p key={d} className="tiho-prazno">Za ovaj dan nema zapisa.</p> : null;
            return (
              <div key={d} className="kal-dan-blok">
                {!jedanDan && <h3 className="dan-naslov">{nazivDana(d)}, {prikaz(d)}</h3>}
                <ul className="lista">
                  {p.map((x, i) => (
                    <li key={`p${i}`}><a className="stavka" href={`#/ucenici/${encodeURIComponent(x.sifra)}`}>
                      <span className="vrsta" style={{ background: '#e0a030' }} aria-hidden />
                      <span className="glavno"><span className="red1">📅 Zakazano: {ime(x.sifra)}</span><span className="red2">{x.tekst}</span></span>
                    </a></li>
                  ))}
                  {z.map((x) => (
                    <li key={x.kljuc}><a className="stavka" href={x.href}>
                      <span className="vrsta" style={{ background: BOJA[x.vrsta] }} aria-hidden />
                      <span className="glavno">
                        <span className="red1">{NAZIV_ZAPISA[x.vrsta]} · {x.naslov}{x.sifre.length && x.vrsta !== 'sociometrija' ? ` · ${x.sifre.map(ime).join(', ')}` : ''}</span>
                        {x.tekst && <span className="red2">{x.tekst.replace(/\s+/g, ' ').slice(0, 140)}</span>}
                      </span>
                    </a></li>
                  ))}
                </ul>
              </div>
            );
          })}
          {!jedanDan && uPeriodu.length === 0 && <p className="tiho-prazno">U ovom periodu nema zapisa.</p>}
        </section>
      </main>
    </>
  );
}
