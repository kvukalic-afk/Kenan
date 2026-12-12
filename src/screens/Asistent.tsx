import { INSTRUMENTI } from '../lib/instrumenti';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { Ikona } from '../components/Ikona';
import { IzborSifre } from '../components/IzborSifre';
import { Modal, TekstPolje } from '../components/Polja';
import { Zaglavlje } from '../components/Okvir';
import { useToast } from '../components/Toast';
import { anonimizujSve, generisi, imaKljuc, nazivAI, type AIPoruka } from '../lib/ai';
import { KONTROLNA_LISTA, PROPIS_TEKST, sazetakStanjaZaAI, sljedeceObaveze, spremnost } from '../lib/dokumentacija';
import { OBRASCI } from '../lib/obrasci';
import { prikaz } from '../lib/datum';
import { useKontrola } from '../lib/useKontrola';
import { kontekstVeza } from '../lib/vezeAI';
import { pripremiPriloge } from '../lib/aiPrilozi';
import { preuzmi } from '../lib/preuzimanje';
import { dodajSifru } from '../lib/izborUcenika';

const KLJUC = 'asistent-poruke';
const ucitaj = (): AIPoruka[] => { try { return JSON.parse(localStorage.getItem(KLJUC) ?? '[]') as AIPoruka[]; } catch { return []; } };
const sacuvaj = (p: AIPoruka[]) => { try { localStorage.setItem(KLJUC, JSON.stringify(p.slice(-40))); } catch { /* bez pamćenja */ } };

export const BRZA_PITANJA: { kratko: string; pitanje: string }[] = [
  { kratko: 'Šta mi fali za inspekciju?', pitanje: 'Pogledaj moju kontrolnu listu. Šta mi trenutno fali za inspekciju i šta da uradim prvo? Daj mi kratak plan po prioritetima.' },
  { kratko: 'Plan za ovu sedmicu', pitanje: 'Napravi mi kratak, realan plan rada za ovu sedmicu po danima, uzimajući u obzir rokove iz kontrolne liste i 40-satnu radnu sedmicu.' },
  { kratko: 'Šta je 40-satna sedmica?', pitanje: 'Objasni mi strukturu 40-satne radne sedmice psihologa prema Pedagoškim standardima USK i kako da je dokumentujem.' },
  { kratko: 'Koje obrasce trebam imati?', pitanje: 'Koju dokumentaciju i obrasce školski psiholog treba imati uredno za inspekciju i kako ih da organizujem u registratoru?' },
  { kratko: 'Kako postupiti kod nasilja?', pitanje: 'Kako školski psiholog treba postupiti i šta dokumentovati kad sazna za vršnjačko nasilje? Daj korake i šta upisati u evidenciju.' },
  { kratko: 'Pripremi me za sastanak', pitanje: 'Pomozi mi da se pripremim za razgovor s roditeljem: struktura razgovora, ključna pitanja i kako zapisati dogovor.' },
];

const ASISTENT_SISTEM = `Ti si „Asistent“ u aplikaciji Evidencija psihologa: iskusan školski psiholog-mentor i stručnjak za pedagošku dokumentaciju u osnovnim školama Unsko-sanskog kantona (BiH). Pomažeš psihologu JU Osnovna škola Stijena da radi kvalitetno, da mu dokumentacija bude uredna za inspekciju i da ne propusti rokove.

Način rada:
- Odgovaraj na bosanskom (ijekavica), kratko, toplo i praktično; koristi kratke liste i konkretne korake.
- Uvijek uzmi u obzir TRENUTNO STANJE (kontrolna lista, rokovi) koje dobiješ ispod i, kad je relevantno, podsjeti na obaveze koje kasne ili im se bliži rok.
- Oslanjaj se na izvod iz Pedagoških standarda USK ispod i na dokumente koje je psiholog priložio. Kad citiraš propis, navedi izvor. Ako nešto ne piše u izvorima, reci da je to opšta stručna praksa i preporuči provjeru kod direktora, Pedagoškog zavoda USK ili sindikata.
- Ne izmišljaj brojeve članova, datume ni nazive propisa.
- U aplikaciji postoje: brze bilješke (s AI analizom), razgovori, radionice, saradnja, ostale aktivnosti (zamjene, ČOZ, usavršavanje), plan rada (godišnji/mjesečni), dnevnik rada, polugodišnji/godišnji izvještaj, karton učenika, kontrolna lista za inspekciju, obrasci za print (${OBRASCI.map((o) => o.naziv).join(', ')}) „Moji dokumenti“ i globalnu pretragu (ikona lupe), Dokumenti → Fascikla (sva obavezna dokumentacija i evidencije za print), Izvještaj o radu za bilo koji period (detaljni: šta, kako, korist, zapažanja, plan), karton učenika sa svim spominjanjima, Akademiju vještina (15 radionica) i psihološke instrumente (Instrumenti: ${INSTRUMENTI.map((i) => i.kratko).join(', ')} – upitnici za print, bodovanje, samostalno popunjavanje preko QR koda i spremanje u karton; npr. WHO-5 za dobrobit, PSS-10 za stres, GSE za samoefikasnost, MPVS za vršnjačko nasilje, SMD skala za društvene mreže, AQ-10 za skrining autističnih osobina). Kad je korisno, uputi psihologa gdje u aplikaciji nešto uradi.
- Učenici su u pitanjima navedeni šiframa (npr. U056), razrednici kao „razrednik 7-1“ – ne traži imena.
- Kad uz pitanje dobiješ PODATKE IZ APLIKACIJE (spomenuti učenici, mogući učenici i njihovi raniji zapisi), koristi ih: odgovaraj na osnovu onoga što piše u evidenciji. Ako je učenik opisan posredno („učenica kojoj je razrednik 7-2 razrednica“), poveži ga s jednim od MOGUĆIH UČENIKA kad tragovi i zapisi jasno upućuju na njega i reci po čemu si ga prepoznao; ako ih odgovara više, kratko ih nabroj (šifra, razred, šta piše u zapisima) i pitaj na kojeg misli.

IZVOD IZ PROPISA:
${PROPIS_TEKST}

KONTROLNA LISTA DOKUMENTACIJE (šta se prati):
${KONTROLNA_LISTA.map((d) => `- ${d.naziv}: ${d.opis}`).join('\n')}`;

export function Asistent({ pocetnoPitanje }: { pocetnoPitanje?: string }) {
  const toast = useToast();
  const kon = useKontrola();
  const [poruke, setPoruke] = useState<AIPoruka[]>(ucitaj);
  const [unos, setUnos] = useState('');
  const [radi, setRadi] = useState(false);
  const [greska, setGreska] = useState('');
  const [izabrani, setIzabrani] = useState<string[]>([]);
  const [otvoriPriloge, setOtvoriPriloge] = useState(false);
  /** Tekst za ručni prenos u drugi AI (pregled prije izvoza) i pitanje na koje se odnosi. */
  const [izvoz, setIzvoz] = useState<{ tekst: string; pitanje: string } | null>(null);
  const [zalijepljeno, setZalijepljeno] = useState('');
  /** Pitanje poslano AI-ju – prikazuje se odmah, a u polju ostaje dok ne stigne odgovor (ako ne uspije, ne gubi se). */
  const [naCekanju, setNaCekanju] = useState<string | null>(null);
  const salje = useRef(false);
  const zatvoriIzvoz = useCallback(() => setIzvoz(null), []);
  const zatvoriPriloge = useCallback(() => setOtvoriPriloge(false), []);
  const dokumenti = useLiveQuery(() => db.dokumenti.toArray(), []) ?? [];
  const zaAI = dokumenti.filter((d) => d.zaAI && (d.tip === 'application/pdf' || d.tip.startsWith('text/')));
  const brojke = useLiveQuery(async () => {
    const m = new Date().toISOString().slice(0, 7);
    const [r, b, a] = await Promise.all([
      db.razgovori.filter((x) => x.datum.startsWith(m)).count(),
      db.brzeBiljeske.filter((x) => !x.obradjena).count(),
      db.aktivnosti.filter((x) => x.datum.startsWith(m)).count(),
    ]);
    return { r, b, a };
  }, []);
  const kraj = useRef<HTMLDivElement>(null);
  const pokrenuto = useRef(false);

  useEffect(() => { kraj.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [poruke, radi]);

  const kontekstTekst = () => {
    if (!kon) return '';
    const dodatno = brojke ? [`Ovaj mjesec: ${brojke.r} razgovora, ${brojke.a} ostalih aktivnosti; neobrađenih brzih bilješki: ${brojke.b}.`] : [];
    return sazetakStanjaZaAI(kon.k, kon.stanje, dodatno);
  };

  const pripremiPitanje = async (tekst: string) => {
    const veze = await kontekstVeza(tekst, { poRecenicama: true, maxUcenika: 15 });
    const blok = veze.blok && (veze.rz.direktno.length || veze.rz.kandidati.length) ? `\n\nPODACI IZ APLIKACIJE:\n${veze.blok}` : '';
    return anonimizujSve(`TRENUTNO STANJE:\n${kontekstTekst()}${blok}\n\nPITANJE: ${tekst}`);
  };

  const posalji = async (tekst: string, radnja: 'pitanje' | 'brzo' | 'izvoz' = 'pitanje') => {
    const t = tekst.trim();
    if (!t || salje.current) return;
    salje.current = true;
    const uChatu = radnja !== 'izvoz' && imaKljuc();
    setRadi(true);
    setGreska('');
    if (uChatu) setNaCekanju(t);
    try {
      const pitanje = await pripremiPitanje(t);
      if (!uChatu) {
        setZalijepljeno('');
        setIzvoz({ tekst: `${ASISTENT_SISTEM}\n\n${pitanje}`, pitanje: t });
        return;
      }
      const nove = [...poruke, { uloga: 'user' as const, tekst: t }];
      const anonimne = await Promise.all(nove.slice(-12, -1).map(async (p) =>
        ({ uloga: p.uloga, tekst: await anonimizujSve(p.tekst) })));
      anonimne.push({ uloga: 'user', tekst: pitanje });
      const docs = radnja === 'pitanje' ? await pripremiPriloge(zaAI.filter((d) => izabrani.includes(d.id)), anonimizujSve) : [];
      const odgovor = await generisi({ sistem: ASISTENT_SISTEM, poruke: anonimne, dokumenti: docs, napor: 'medium', maxTokens: 6000 });
      const sa = [...nove, { uloga: 'assistant' as const, tekst: odgovor }];
      setPoruke(sa); sacuvaj(sa);
      // polje se prazni samo ako u međuvremenu nije počelo novo pitanje
      if (radnja === 'pitanje') { setUnos((u) => (u.trim() === t ? '' : u)); setIzabrani([]); }
    } catch (e) {
      setGreska(e instanceof Error ? e.message : String(e));
    } finally {
      salje.current = false;
      setNaCekanju(null);
      setRadi(false);
    }
  };

  /** Odgovor zalijepljen iz ChatGPT-a (rad bez ključa) ide u razgovor kao da je stigao ovdje. */
  const dodajZalijepljeno = () => {
    if (!izvoz || !zalijepljeno.trim()) return;
    const sa = [...poruke, { uloga: 'user' as const, tekst: izvoz.pitanje }, { uloga: 'assistant' as const, tekst: zalijepljeno.trim() }];
    setPoruke(sa); sacuvaj(sa);
    setUnos((u) => (u.trim() === izvoz.pitanje ? '' : u));
    setIzvoz(null); setZalijepljeno('');
  };

  const kopirajIzvoz = async (otvori: boolean) => {
    if (!izvoz) return;
    try { await navigator.clipboard.writeText(izvoz.tekst); toast('Tekst kopiran ✓'); } catch { toast('Kopiranje nije dostupno. Preuzmi TXT.', 'greska'); }
    if (otvori) window.open('https://chatgpt.com/', '_blank', 'noopener');
  };

  useEffect(() => {
    if (pokrenuto.current || !kon || !pocetnoPitanje) return;
    pokrenuto.current = true;
    const p = BRZA_PITANJA.find((x) => x.kratko.toLowerCase().includes(pocetnoPitanje.toLowerCase()))?.pitanje ?? BRZA_PITANJA[0].pitanje;
    void posalji(p, 'brzo');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kon, pocetnoPitanje]);

  const obaveze = kon ? sljedeceObaveze(kon.stanje, 3) : [];

  return (
    <>
      <Zaglavlje naslov="AI asistent" nazadNa="/" desno={poruke.length ? (
        <button type="button" className="ikona-dugme" disabled={radi} aria-label="Novi razgovor" title="Novi razgovor" onClick={() => { setPoruke([]); sacuvaj([]); }}><Ikona ime="plus" /></button>
      ) : undefined} />
      <main className="sadrzaj forma-sadrzaj">
        <div className="chat">
          <div className="poruka ai ulaz">
            <div className="autor">🤖 Asistent · {imaKljuc() ? nazivAI() : 'bez ključa'}</div>
            <p>Zdravo! Znam Pedagoške standarde USK, tvoju kontrolnu listu za inspekciju i rokove{zaAI.length ? `, a mogu čitati i ${zaAI.length} tvojih dokumenata` : ''}.</p>
            {kon && (
              <p className="malo">
                Spremnost dokumentacije: <strong>{spremnost(kon.stanje)}%</strong>.
                {obaveze.length > 0 && <> Sljedeće: {obaveze.map((o, i) => <span key={o.id}>{i ? '; ' : ' '}<strong>{o.def.naziv}</strong> (rok {prikaz(o.rok)}{o.kasni ? ', kasni' : ''})</span>)}.</>}
              </p>
            )}
          </div>
          {poruke.map((p, i) => (
            <div key={i} className={`poruka ${p.uloga === 'user' ? 'ja' : 'ai'} ulaz`}>
              {p.uloga === 'assistant' && <div className="autor">🤖 Asistent</div>}
              <p>{p.tekst}</p>
              {p.uloga === 'assistant' && (
                <button type="button" className="dugme tiho malo" style={{ minHeight: 30, padding: '2px 6px' }}
                  onClick={() => { void navigator.clipboard?.writeText(p.tekst); toast('Kopirano ✓'); }}>Kopiraj</button>
              )}
            </div>
          ))}
          {naCekanju && <div className="poruka ja ulaz"><p>{naCekanju}</p></div>}
          {radi && <div className="poruka ai"><div className="ai-tacke"><span /><span /><span /></div></div>}
          {greska && <p style={{ color: 'var(--crvena)', fontWeight: 600 }}>{greska}</p>}
          <div ref={kraj} />
        </div>
        {poruke.length === 0 && (
          <div className="chipovi" style={{ marginTop: 8 }}>
            {BRZA_PITANJA.map((b) => <button key={b.kratko} type="button" className="chip mali" onClick={() => void posalji(b.pitanje, 'brzo')}>{b.kratko}</button>)}
          </div>
        )}
      </main>
      <div className="sticky-dno chat-unos">
        <div className="unutra" style={{ flexDirection: 'column', gap: 6 }}>
          <fieldset className="chat-alati" disabled={radi}>
            <IzborSifre onIzaberi={(s) => setUnos((t) => dodajSifru(t, s))} />
            {imaKljuc() && <button type="button" className="dugme malo" onClick={() => setOtvoriPriloge(true)}>Prilozi ({zaAI.filter((d) => izabrani.includes(d.id)).length})</button>}
            <button type="button" className="dugme malo" disabled={!unos.trim()} onClick={() => void posalji(unos, 'izvoz')}>Izvezi za AI</button>
          </fieldset>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }} className="bez-margine">
              <TekstPolje labela="Pitanje" kratko vrijednost={unos} onChange={setUnos} spominjanje="gore" placeholder="Pitaj nešto ili izdiktiraj… (@ime ubacuje učenika)" />
            </div>
            <button type="button" className="dugme primarno" style={{ minHeight: 50 }} disabled={!unos.trim() || radi} onClick={() => void posalji(unos)} aria-label="Pošalji">
              <Ikona ime="posalji" />
            </button>
          </div>
        </div>
      </div>
      {otvoriPriloge && <Modal naslov="Prilozi uz ovu poruku" onZatvori={zatvoriPriloge}>
        <p>Označeni fajlovi šalju se servisu {nazivAI()} kada pošalješ pitanje. Za PDF izaberi samo javne materijale poput pravilnika. PDF se šalje u izvornom obliku.</p>
        {!zaAI.length && <p>U Dokumentaciji otvori Moji dokumenti i označi materijal za AI.</p>}
        {zaAI.map((d) => <label key={d.id} className="prilog-red">
          <input type="checkbox" checked={izabrani.includes(d.id)} onChange={(e) => setIzabrani(e.target.checked ? [...izabrani, d.id] : izabrani.filter((id) => id !== d.id))} /> {d.naziv}
        </label>)}
        <button type="button" className="dugme" onClick={() => setOtvoriPriloge(false)}>Gotovo</button>
      </Modal>}
      {izvoz && <Modal naslov="Pregled teksta za AI" onZatvori={zatvoriIzvoz}>
        {!imaKljuc() && <p className="info-traka">Nemaš podešen AI ključ: kopiraj tekst, zalijepi ga u ChatGPT, a odgovor zalijepi ispod – ostaje u ovom razgovoru. Ključ se upisuje u Postavkama.</p>}
        <p>Pregledaj pitanje i odabrani kontekst. Ukloni detalje po kojima bi neko mogao prepoznati dijete. TXT sadrži samo tekst prikazan ispod.</p>
        <label className="polje">Tekst za izvoz<textarea rows={8} value={izvoz.tekst} onChange={(e) => setIzvoz({ ...izvoz, tekst: e.target.value })} /></label>
        <div className="red-dugmadi">
          <button type="button" className="dugme primarno" disabled={!izvoz.tekst.trim()} onClick={() => void kopirajIzvoz(true)}>Kopiraj i otvori ChatGPT</button>
          <button type="button" className="dugme" disabled={!izvoz.tekst.trim()} onClick={() => void kopirajIzvoz(false)}>Kopiraj</button>
          <button type="button" className="dugme" disabled={!izvoz.tekst.trim()} onClick={() => preuzmi(izvoz.tekst, 'prilog-za-ai.txt', 'text/plain;charset=utf-8')}>Preuzmi TXT</button>
        </div>
        <label className="polje" style={{ marginTop: 12 }}>Odgovor (zalijepi ovdje)<textarea rows={4} value={zalijepljeno} onChange={(e) => setZalijepljeno(e.target.value)} placeholder="Zalijepi odgovor iz ChatGPT-a…" /></label>
        <div className="red-dugmadi">
          <button type="button" className="dugme" onClick={zatvoriIzvoz}>Zatvori</button>
          <button type="button" className="dugme primarno" disabled={!zalijepljeno.trim()} onClick={dodajZalijepljeno}>Dodaj u razgovor</button>
        </div>
      </Modal>}
    </>
  );
}
