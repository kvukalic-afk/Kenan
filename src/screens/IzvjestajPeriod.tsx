import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { Ikona } from '../components/Ikona';
import { DatumPolje, Modal, Prazno, Prekidac, TekstPolje } from '../components/Polja';
import { NAZIV_VRSTE, Zaglavlje } from '../components/Okvir';
import { useToast } from '../components/Toast';
import { izIso, danasIso, dodajDane, pocetakSedmice, prikaz } from '../lib/datum';
import { idi } from '../lib/router';
import { useImenik, usePostavke } from '../lib/podaci';
import { anonimizujSve, AIGreska, generisi, imaKljuc, nazivAI } from '../lib/ai';
import { PODRUCJA } from '../lib/podrucja';
import { AIRazmislja } from '../components/AIRad';
import { detaljanIzvjestaj, detaljnoZaAI, DETALJNO_SISTEM, NASLOVI_SEKCIJA } from '../lib/detaljanIzvjestaj';
import { brojPerioda, nazivDana, naslovIzvjestaja, opisPerioda, sazetakPerioda, stavkePerioda, tekstZaAI } from '../lib/periodIzvjestaj';
import { punoIme } from '../types';

export const kljucTeksta = (od: string, do_: string) => `izvjestaj-tekst:${od}:${do_}`;

export function procitajTekst(od: string, do_: string): string {
  try { return localStorage.getItem(kljucTeksta(od, do_)) ?? ''; } catch { return ''; }
}
export const kljucDetaljno = (od: string, do_: string) => `izvjestaj-detaljno:${od}:${do_}`;
export function procitajDetaljno(od: string, do_: string): string {
  try { return localStorage.getItem(kljucDetaljno(od, do_)) ?? ''; } catch { return ''; }
}
function sacuvajDetaljno(od: string, do_: string, t: string) {
  try {
    if (t.trim()) localStorage.setItem(kljucDetaljno(od, do_), t);
    else localStorage.removeItem(kljucDetaljno(od, do_));
  } catch { /* privatni način rada */ }
}
function pocetnaVrsta(): 'detaljni' | 'kratki' {
  try { return localStorage.getItem('izvjestaj-vrsta') === 'kratki' ? 'kratki' : 'detaljni'; } catch { return 'detaljni'; }
}
function sacuvajTekst(od: string, do_: string, t: string) {
  try {
    if (t.trim()) localStorage.setItem(kljucTeksta(od, do_), t);
    else localStorage.removeItem(kljucTeksta(od, do_));
  } catch { /* privatni način rada – tekst se ne pamti */ }
}

export function IzvjestajPeriod({ od: pocOd, do: pocDo }: { od?: string; do?: string }) {
  const toast = useToast();
  const danas = danasIso();
  const [od, setOd] = useState(pocOd || danas);
  const [doDatum, setDo] = useState(pocDo || pocOd || danas);
  const [biljeskeAI, setBiljeskeAI] = useState(false);
  const [biljeskePrint, setBiljeskePrint] = useState(false);
  const [tekst, setTekst] = useState(() => procitajTekst(od, doDatum));
  const [rucnoKopiraj, setRucnoKopiraj] = useState('');
  const { poSifri } = useImenik();
  const postavke = usePostavke();
  const [pise, setPise] = useState(false);
  const [vrsta, setVrsta] = useState<'detaljni' | 'kratki'>(pocetnaVrsta);
  const [detaljno, setDetaljno] = useState(() => procitajDetaljno(od, doDatum));
  const promijeniVrstu = (v: 'detaljni' | 'kratki') => { setVrsta(v); try { localStorage.setItem('izvjestaj-vrsta', v); } catch { /* */ } };

  const ulaz = useLiveQuery(async () => {
    const [ucenici, razgovori, radionice, saradnja, aktivnosti, brzeBiljeske, testiranja, obrasci, plan] = await Promise.all([
      db.ucenici.toArray(), db.razgovori.toArray(), db.radionice.toArray(), db.saradnja.toArray(), db.aktivnosti.toArray(),
      db.brzeBiljeske.toArray(), db.testiranja.toArray(), db.obrasci.toArray(), db.plan.toArray(),
    ]);
    return { ucenici, razgovori, radionice, saradnja, aktivnosti, brzeBiljeske, testiranja, obrasci, plan };
  }, []);

  // tekst izvještaja se pamti za svaki period posebno
  useEffect(() => { setTekst(procitajTekst(od, doDatum)); setDetaljno(procitajDetaljno(od, doDatum)); }, [od, doDatum]);
  useEffect(() => { idi(`/izvjestaj?od=${od}&do=${doDatum}`, true); }, [od, doDatum]);

  const postaviPeriod = (a: string, b: string) => { setOd(a); setDo(b); };
  const ponOve = pocetakSedmice(danas);
  const brzi: [string, string, string][] = [
    ['Danas', danas, danas],
    ['Jučer', dodajDane(danas, -1), dodajDane(danas, -1)],
    ['Zadnja 3 dana', dodajDane(danas, -2), danas],
    ['Zadnjih 7 dana', dodajDane(danas, -6), danas],
    ['Zadnjih 30 dana', dodajDane(danas, -29), danas],
    ['Ova sedmica', ponOve, dodajDane(ponOve, 6)],
    ['Prošla sedmica', dodajDane(ponOve, -7), dodajDane(ponOve, -1)],
    ['Ovaj mjesec', `${danas.slice(0, 7)}-01`, dodajDane(`${dodajDane(`${danas.slice(0, 7)}-28`, 4).slice(0, 7)}-01`, -1)],
    ['Prošli mjesec', dodajDane(`${danas.slice(0, 7)}-01`, -1).slice(0, 8) + '01', dodajDane(`${danas.slice(0, 7)}-01`, -1)],
    ['I polugodište', `${postavke.skolskaGodinaPocetak}-09-01`, `${postavke.skolskaGodinaPocetak}-12-31`],
    ['II polugodište', `${postavke.skolskaGodinaPocetak + 1}-01-01`, `${postavke.skolskaGodinaPocetak + 1}-06-30`],
    ['Školska godina', `${postavke.skolskaGodinaPocetak}-09-01`, `${postavke.skolskaGodinaPocetak + 1}-08-31`],
  ];

  if (!ulaz) return <Zaglavlje naslov="Izvještaj za period" nazadNa="/" />;
  const ispravno = !!izIso(od) && !!izIso(doDatum) && od <= doDatum;
  const stavke = ispravno ? stavkePerioda(ulaz, od, doDatum) : [];
  const b = ispravno ? brojPerioda(ulaz, od, doDatum) : null;

  const kopirajZaAI = async () => {
    const t = tekstZaAI(ulaz, od, doDatum, { biljeske: biljeskeAI });
    try {
      await navigator.clipboard.writeText(t);
      toast('Kopirano ✓ Zalijepi u ChatGPT');
    } catch {
      setRucnoKopiraj(t);
    }
  };

  const imeZa = (s: string) => (postavke.imenaUDokumentima !== false && punoIme(poSifri.get(s)) ? `${punoIme(poSifri.get(s))} (${s})` : s);
  const det = ispravno ? detaljanIzvjestaj(ulaz, od, doDatum, { biljeske: biljeskePrint, imeZa }) : null;

  const napisiDetaljnoAI = async () => {
    setPise(true);
    try {
      const r = await generisi({ sistem: DETALJNO_SISTEM, poruke: [{ uloga: 'user', tekst: await anonimizujSve(detaljnoZaAI(ulaz, od, doDatum, biljeskeAI)) }], napor: 'medium', maxTokens: 12000 });
      setDetaljno(r.trim());
      sacuvajDetaljno(od, doDatum, r.trim());
      toast('Detaljan izvještaj je napisan ✓ Pročitaj i po potrebi uredi.');
    } catch (e) {
      toast(e instanceof AIGreska ? e.message : String(e), 'greska');
    } finally {
      setPise(false);
    }
  };
  const kopirajDetaljnoZaAI = async () => {
    const t = `${DETALJNO_SISTEM}\n\n${await anonimizujSve(detaljnoZaAI(ulaz, od, doDatum, biljeskeAI))}`;
    try { await navigator.clipboard.writeText(t); toast('Kopirano ✓ Zalijepi u ChatGPT ili Claude'); } catch { setRucnoKopiraj(t); }
  };

  const napisiAI = async () => {
    setPise(true);
    try {
      const dugo = (new Date(doDatum).getTime() - new Date(od).getTime()) / 86400000 > 40;
      const sistem = `Ti si iskusan školski psiholog u osnovnoj školi u Unsko-sanskom kantonu i pišeš službene izvještaje o radu. ${dugo
        ? `Za ovaj duži period napiši pregledan izvještaj: kratak uvod, zatim rad po područjima iz Pedagoških standarda USK (${PODRUCJA.map((p) => `${p.kod}. ${p.naziv}`).join('; ')}) – samo područja za koja ima podataka, svako s naslovom u posebnom redu i 1–3 pasusa – i na kraju zaključak s planom za naredni period.`
        : 'Napiši izvještaj u 2–4 kratka pasusa.'} Bosanski jezik, ijekavica, službeni stručni stil, bez markdown zvjezdica. Koristi samo date podatke, ništa ne izmišljaj; učenike navodi samo šiframa.`;
      const r = await generisi({ sistem, poruke: [{ uloga: 'user', tekst: await anonimizujSve(tekstZaAI(ulaz, od, doDatum, { biljeske: biljeskeAI })) }], napor: 'medium', maxTokens: 10000 });
      setTekst(r.trim());
      sacuvajTekst(od, doDatum, r.trim());
      toast('Izvještaj je napisan ✓ Pročitaj i po potrebi uredi.');
    } catch (e) {
      toast(e instanceof AIGreska ? e.message : String(e), 'greska');
    } finally {
      setPise(false);
    }
  };

  return (
    <>
      <Zaglavlje naslov="Izvještaj o radu" nazadNa="/" />
      <main className="sadrzaj">
        <div className="filteri" role="group" aria-label="Brzi izbor perioda">
          {brzi.map(([n, a, z]) => (
            <button key={n} type="button" className="chip mali" aria-pressed={od === a && doDatum === z} onClick={() => postaviPeriod(a, z)}>{n}</button>
          ))}
        </div>
        <div className="dva-stupca">
          <DatumPolje labela="Od" vrijednost={od} onChange={(v) => { setOd(v); if (izIso(v) && v > doDatum) setDo(v); }} />
          <DatumPolje labela="Do" vrijednost={doDatum} onChange={setDo} greska={od > doDatum ? 'Datum „do“ je prije datuma „od“.' : undefined} />
        </div>

        {ispravno && b && (
          <>
            <section className="kartica">
              <h2>{naslovIzvjestaja(od, doDatum).replace(' O RADU PSIHOLOGA', '').toLowerCase().replace(/^./, (c) => c.toUpperCase())}: {opisPerioda(od, doDatum)}</h2>
              <p>{sazetakPerioda(b, od, doDatum)}</p>
            </section>

            <div className="segment" role="tablist" aria-label="Vrsta izvještaja" style={{ marginBottom: 12 }}>
              <button type="button" role="tab" aria-selected={vrsta === 'detaljni'} onClick={() => promijeniVrstu('detaljni')}>Detaljni</button>
              <button type="button" role="tab" aria-selected={vrsta === 'kratki'} onClick={() => promijeniVrstu('kratki')}>Kratki</button>
            </div>

            {vrsta === 'detaljni' && det && (
              <>
                <section className="kartica detaljno">
                  <h2>Detaljan izvještaj</h2>
                  <p className="malo blijedo" style={{ marginTop: 0 }}>Nacrt iz evidencije: šta je urađeno, kako, koja je korist, zapažanja i plan. Ide u print uz tabelu sati po 11 područja i hronološki pregled.</p>
                  {NASLOVI_SEKCIJA.map(([k, n]) => (
                    <div key={k} className="detaljno-sekcija">
                      <h3>{n}</h3>
                      <ul>{det.sekcije[k].map((x, i) => <li key={i}>{x}</li>)}</ul>
                    </div>
                  ))}
                  <Prekidac labela="Uključi zaključke iz razgovora i bilješke (s imenima, za direktora)" vrijednost={biljeskePrint} onChange={setBiljeskePrint} />
                </section>
                <section className="kartica">
                  <h2>Tekući tekst (po želji)</h2>
                  <p className="malo blijedo" style={{ marginTop: 0 }}>AI od nacrta napiše stručan tekst s istih pet naslova. Ako ostane prazno, u printu je nacrt iznad.</p>
                  <div className="red-dugmadi" style={{ marginBottom: 10 }}>
                    {imaKljuc()
                      ? <button type="button" className="dugme primarno" disabled={pise} onClick={() => void napisiDetaljnoAI()}><Ikona ime="iskra" /> {detaljno.trim() ? 'Napiši ponovo' : 'Napiši tekst'} ({nazivAI()})</button>
                      : <button type="button" className="dugme" onClick={() => void kopirajDetaljnoZaAI()}><Ikona ime="razgovor" /> Kopiraj za AI</button>}
                  </div>
                  {pise && <AIRazmislja tekst={`${nazivAI()} piše detaljan izvještaj…`} />}
                  <Prekidac labela="AI-ju pošalji i zaključke i bilješke (imena se zamjenjuju šiframa)" vrijednost={biljeskeAI} onChange={setBiljeskeAI} />
                  <TekstPolje labela="Tekst detaljnog izvještaja" vrijednost={detaljno} onChange={(v) => { setDetaljno(v); sacuvajDetaljno(od, doDatum, v); }} placeholder="Zalijepi ili napiši tekst…" />
                </section>
                <div className="red-dugmadi" style={{ marginBottom: 14 }}>
                  <a className="dugme primarno" href={`#/print/detaljno/${od}/${doDatum}${biljeskePrint ? '?biljeske=1' : ''}`}><Ikona ime="print" /> Štampaj detaljan izvještaj</a>
                </div>
              </>
            )}

            {vrsta === 'kratki' && (<>
            <section className="kartica">
              <h2>Tekst izvještaja</h2>
              <p className="malo blijedo">
                Ovaj tekst ide u print. Napiši ga sam/a (i diktiraj) ili ga jednim klikom napiše AI iz evidencije – za polugodište i godinu po 11 područja rada.
                Ako ostane prazno, u printu je automatski sažetak.
              </p>
              <div className="red-dugmadi" style={{ marginBottom: 10 }}>
                {imaKljuc() ? (
                  <button type="button" className="dugme primarno" disabled={pise || !stavke.length} onClick={() => void napisiAI()}><Ikona ime="iskra" /> {tekst.trim() ? 'Napiši ponovo' : 'Napiši izvještaj'} ({nazivAI()})</button>
                ) : (
                  <>
                    <button type="button" className="dugme" onClick={() => void kopirajZaAI()}><Ikona ime="razgovor" /> Kopiraj za AI</button>
                    <a className="dugme" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Otvori ChatGPT</a>
                  </>
                )}
              </div>
              {pise && <AIRazmislja tekst={`${nazivAI()} piše izvještaj iz ${stavke.length} aktivnosti…`} />}
              <Prekidac labela="U tekst za AI uključi i bilješke" vrijednost={biljeskeAI} onChange={setBiljeskeAI} />
              <p className="malo blijedo" style={{ marginTop: 0 }}>
                Tekst za AI sadrži samo šifre učenika – bez imena učenika i nastavnika. {biljeskeAI
                  ? 'Bilješke se šalju, a poznata imena učenika u njima se zamjenjuju šiframa. Pregledaj tekst prije slanja – druge osobe (roditelji, nastavnici) se ne prepoznaju automatski.'
                  : 'Bilješke se ne šalju.'}
              </p>
              <TekstPolje labela="Tekst" vrijednost={tekst} onChange={(v) => { setTekst(v); sacuvajTekst(od, doDatum, v); }}
                placeholder="Zalijepi tekst iz ChatGPT-a ili napiši svoj…" />
            </section>
            </>)}

            <div className="naslov-sekcije"><h2>Aktivnosti u periodu ({stavke.length})</h2></div>
            {stavke.length === 0 ? (
              <Prazno>U ovom periodu nema evidentiranih aktivnosti.</Prazno>
            ) : (
              <ul className="lista">
                {stavke.map((s) => (
                  <li key={s.id}>
                    <a className="stavka" href={`#/zapis/${s.vrsta}/${s.id}`}>
                      <span className={`vrsta ${s.vrsta}`} aria-hidden />
                      <span className="glavno">
                        <span className="red1"><span className={`oznaka ${s.vrsta}`}>{NAZIV_VRSTE[s.vrsta]}</span> {s.naslov.replace(/^(Radionica|Saradnja): /, '')}</span>
                        <span className="red2">{[s.ucenik && (punoIme(poSifri.get(s.ucenik)) || s.ucenik), ...s.detalji].filter(Boolean).join(' · ')}</span>
                      </span>
                      <span className="desno broj">{nazivDana(s.datum).slice(0, 3)}<br />{prikaz(s.datum).slice(0, 6)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}

            {vrsta === 'kratki' && (
              <>
                <div className="razmak" />
                <Prekidac labela="U printu prikaži i bilješke / zapažanja" vrijednost={biljeskePrint} onChange={setBiljeskePrint} />
                <div className="red-dugmadi" style={{ marginTop: 8 }}>
                  <a className="dugme primarno" href={`#/print/period/${od}/${doDatum}${biljeskePrint ? '?biljeske=1' : ''}`}><Ikona ime="print" /> Preuzmi izvještaj za print</a>
                </div>
              </>
            )}
          </>
        )}
      </main>
      {rucnoKopiraj && (
        <Modal naslov="Kopiraj tekst" onZatvori={() => setRucnoKopiraj('')}>
          <p className="malo">Automatsko kopiranje nije dozvoljeno. Označi tekst ispod (dugi pritisak → Označi sve) i kopiraj ga.</p>
          <textarea readOnly value={rucnoKopiraj} rows={10} style={{ overflow: 'auto' }} onFocus={(e) => e.currentTarget.select()} />
          <div className="red-dugmadi"><button type="button" className="dugme primarno" onClick={() => setRucnoKopiraj('')}>Zatvori</button></div>
        </Modal>
      )}
    </>
  );
}
