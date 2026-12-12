import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { obrisi, uuid } from '../db/repo';
import { Ikona } from '../components/Ikona';
import { SrociDugme } from '../components/AI';
import { AnalizaModal } from '../components/AnalizaModal';
import { Modal, Polje, Potvrda, Prazno, SifraPolje, TekstPolje } from '../components/Polja';
import { Zaglavlje } from '../components/Okvir';
import { useToast } from '../components/Toast';
import { danasIso, pocetakSedmice, prikaz, skolskaGodinaZaDatum } from '../lib/datum';
import { kljucNacrta } from '../lib/forma';
import { sastaviIzvore } from '../lib/analiza';
import { nazivDana } from '../lib/periodIzvjestaj';
import { useImenik } from '../lib/podaci';
import { obradiBiljesku, obradiSveNeobradjene, razvrstajSve } from '../lib/autoObrada';
import { imaKljuc } from '../lib/ai';
import { idi } from '../lib/router';
import { napraviRazrjesavac, type Razrjesenje } from '../lib/veze';
import { sifreUImena } from '../lib/izborUcenika';
import { cekaPotvrdu, moguciZaBiljesku } from '../lib/sedmica';
import { punoIme, type BrzaBiljeska, type Ucenik } from '../types';

import { KATEGORIJE_BILJESKI } from '../lib/unosIzTeksta';
export { KATEGORIJE_BILJESKI };
const OSNOVNE_OSOBE = ['majka', 'otac', 'roditelji', 'razrednik', 'nastavnik', 'pedagog', 'direktor', 'grupa učenika', 'odjeljenje'];

const vrijeme = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

type Period = 'sve' | 'sedmica' | 'mjesec' | 'godina';

export function BrzeBiljeske({ pocetniTab, pocetnaSifra, pocetniFilter }: { pocetniTab?: string; pocetnaSifra?: string; pocetniFilter?: string }) {
  const toast = useToast();
  const { ucenici, poSifri, razrednik, razredi } = useImenik();
  const [tab, setTab] = useState<'biljeske' | 'analize'>(pocetniTab === 'analize' ? 'analize' : 'biljeske');
  const [tekst, setTekst] = useState('');
  const [sifra, setSifra] = useState(pocetnaSifra ?? '');
  const [kategorija, setKategorija] = useState(KATEGORIJE_BILJESKI[0]);
  const [osobe, setOsobe] = useState<string[]>([]);
  const [trazi, setTrazi] = useState('');
  const [filterKat, setFilterKat] = useState('');
  const [filterRaz, setFilterRaz] = useState('');
  const [period, setPeriod] = useState<Period>('sve');
  const [samoNeobradjene, setSamoNeobradjene] = useState(pocetniFilter === 'neobradjene');
  /** posebni pregledi iz „Zatvori sedmicu“: veze za potvrdu ili bilješke bez učenika s mogućim učenicima */
  const [posebno, setPosebno] = useState<'' | 'potvrda' | 'bez'>(pocetniFilter === 'potvrda' || pocetniFilter === 'bez' ? pocetniFilter : '');
  const [analiza, setAnaliza] = useState(false);
  const [obrada, setObrada] = useState<string>('');
  const biljeske = useLiveQuery(() => db.brzeBiljeske.orderBy('createdAt').reverse().toArray(), []);
  const analize = useLiveQuery(async () => (await db.analize.orderBy('createdAt').reverse().toArray()).filter((a) => !a.vrsta || a.vrsta === 'analiza'), []);

  // lokalno prepoznavanje učenika po tragovima (samo ime, razrednik, razred, „učenica“…)
  const rjesavac = useMemo(() => napraviRazrjesavac(ucenici, razredi), [ucenici, razredi]);
  const razredUcenika = sifra ? poSifri.get(sifra)?.razred ?? '' : '';
  const prijedloziOsoba = useMemo(() => {
    const s = new Set<string>();
    if (razredUcenika) s.add(`razrednik ${razredUcenika}`);
    for (const o of OSNOVNE_OSOBE) s.add(o);
    for (const r of razredi) s.add(`razrednik ${r.razred}`);
    for (const b of biljeske ?? []) for (const o of b.osobe ?? []) s.add(o);
    return [...s];
  }, [razredi, biljeske, razredUcenika]);

  const sacuvaj = async () => {
    if (!tekst.trim()) return;
    const t = new Date().toISOString();
    const noviId = uuid();
    // ako učenik nije izabran: poveži ga odmah po tragovima iz teksta (i bez AI-ja)
    const rz = sifra ? null : rjesavac(tekst);
    const auto = rz ? (rz.direktno.length === 1 ? rz.direktno[0] : rz.siguran ? rz.jedini : '') : '';
    const zakljucena = !!auto && !rz?.direktno.includes(auto);
    const razredAuto = rz?.odjeljenja.length === 1 ? rz.odjeljenja[0] : '';
    await db.brzeBiljeske.add({
      id: noviId, datum: danasIso(), sifra: sifra || auto, ...(sifra ? { sifraRucno: true } : {}),
      ...(zakljucena ? { sifraZakljucena: true, sifraRazlog: rz?.razlog ?? '' } : {}), ...(razredAuto ? { razred: razredAuto } : {}),
      tekst: tekst.trim(), sroceno: '', obradjena: false, kategorija, osobe, createdAt: t, updatedAt: t,
    });
    setTekst('');
    setSifra('');
    setOsobe([]);
    const ko = auto ? ` · 🔗 ${punoIme(poSifri.get(auto)) || auto}` : '';
    toast(imaKljuc() ? `Sačuvano ✓${ko} – AI obrađuje…` : `Bilješka sačuvana ✓${ko}`);
    if (imaKljuc()) {
      obradiBiljesku(noviId)
        .then((ok) => toast(ok ? '🤖 AI sročio, razvrstao, povezao i arhivirao bilješku' : 'AI nije uspio obraditi – ostaje u neobrađenim'))
        .catch((e: Error) => toast(`AI: ${e.message}`));
    }
    // ako je ekran otvoren iz kartona (#/biljeske?sifra=…), ukloni šifru iz adrese – inače se
    // pri sljedećem otvaranju opet automatski upiše isti učenik
    if (pocetnaSifra) { try { history.replaceState(null, '', '#/biljeske'); } catch { /* */ } }
  };

  const danas = danasIso();
  const odDatuma = period === 'sedmica' ? pocetakSedmice(danas) : period === 'mjesec' ? `${danas.slice(0, 7)}-01` : period === 'godina' ? `${skolskaGodinaZaDatum(new Date())}-09-01` : '';
  const q = trazi.trim().toLocaleLowerCase('bs');
  const zaPotvrdu = (biljeske ?? []).filter(cekaPotvrdu).length;
  const prikazane = (biljeske ?? []).filter((b) => {
    if (samoNeobradjene && b.obradjena) return false;
    if (posebno === 'potvrda' && !cekaPotvrdu(b)) return false;
    if (posebno === 'bez' && (b.sifra || b.sifraRucno || !moguciZaBiljesku(b.tekst, rjesavac).length)) return false;
    if (filterKat && b.kategorija !== filterKat) return false;
    if (filterRaz && (b.razred || poSifri.get(b.sifra)?.razred) !== filterRaz) return false;
    if (odDatuma && b.datum < odDatuma) return false;
    if (!q) return true;
    const u = poSifri.get(b.sifra);
    return [b.tekst, b.sroceno, b.sifra, punoIme(u), u?.razred, b.razred, (b.osobe ?? []).join(' '), b.kategorija].join(' ').toLocaleLowerCase('bs').includes(q);
  });
  // po datumu bilješke (ne po vremenu unosa) – inače bilješke unesene naknadno za raniji dan
  // razbiju grupisanje i isti dan se pojavi više puta, izmiješan
  prikazane.sort((a, b) => b.datum.localeCompare(a.datum) || b.createdAt.localeCompare(a.createdAt));
  const neobradjenih = (biljeske ?? []).filter((b) => !b.obradjena).length;

  // grupisanje po danima
  const poDanima: [string, BrzaBiljeska[]][] = [];
  for (const b of prikazane) {
    const z = poDanima[poDanima.length - 1];
    if (z && z[0] === b.datum) z[1].push(b);
    else poDanima.push([b.datum, [b]]);
  }

  const opisFiltera = [
    period === 'sedmica' ? 'ova sedmica' : period === 'mjesec' ? 'ovaj mjesec' : period === 'godina' ? 'ova školska godina' : 'sve bilješke',
    filterKat, q && `pretraga: „${trazi.trim()}“`, samoNeobradjene && 'samo neobrađene',
  ].filter(Boolean).join(', ');

  return (
    <>
      <Zaglavlje naslov="Bilješke" nazadNa="/" />
      <main className="sadrzaj siroko-desktop">
        <div className="segment" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'biljeske'} onClick={() => setTab('biljeske')}>
            Bilješke {neobradjenih > 0 && <span className="znacka mala">{neobradjenih}</span>}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'analize'} onClick={() => setTab('analize')}>
            🧠 Analize {analize?.length ? <span className="blijedo">({analize.length})</span> : null}
          </button>
        </div>

        {tab === 'biljeske' && (
          <div className="biljeske-raspored">
            <div className="biljeske-lijevo">
            <section className="kartica kompozer ulaz">
              <TekstPolje labela="Šta se desilo / šta sam saznao/la?" vrijednost={tekst} onChange={setTekst} autoFokus
                placeholder="Zapiši ili izdiktiraj kako ti dođe – npr. „hodnik, razrednica 7-1 kaže da U056 često kasni i djeluje umorno“. AI će poslije srediti." />
              <div className="chipovi" style={{ marginBottom: 12 }} role="group" aria-label="Vrsta bilješke">
                {KATEGORIJE_BILJESKI.map((k) => (
                  <button key={k} type="button" className="chip mali" aria-pressed={kategorija === k} onClick={() => setKategorija(k)}>{k}</button>
                ))}
              </div>
              <SifraPolje labela="Učenik (nije obavezno – npr. razgovor s razrednikom ostavi prazno)" vrijednost={sifra} onChange={setSifra} ucenici={ucenici} razrednik={(r) => razrednik.get(r)} />
              {sifra && (
                <button type="button" className="chip mali" style={{ marginTop: -6, marginBottom: 12 }} onClick={() => setSifra('')}>✕ Bez učenika</button>
              )}
              <OsobeTagovi vrijednost={osobe} onChange={setOsobe} prijedlozi={prijedloziOsoba} />
              <button type="button" className="dugme primarno blok" data-sacuvaj disabled={!tekst.trim()} onClick={() => void sacuvaj()} title="Ctrl + Enter">
                <Ikona ime="kvacica" /> Sačuvaj bilješku
              </button>
            </section>
            </div>

            <div className="biljeske-desno">
            <div className="filter-traka">
              <input type="search" placeholder="Traži u bilješkama (ime, tema, osoba)…" value={trazi} onChange={(e) => setTrazi(e.target.value)} aria-label="Pretraga bilješki" />
              <div className="filteri">
                {(['sve', 'sedmica', 'mjesec', 'godina'] as Period[]).map((p) => (
                  <button key={p} type="button" className="chip mali" aria-pressed={period === p} onClick={() => setPeriod(p)}>
                    {p === 'sve' ? 'Sve' : p === 'sedmica' ? 'Ova sedmica' : p === 'mjesec' ? 'Ovaj mjesec' : 'Školska godina'}
                  </button>
                ))}
                <select aria-label="Vrsta" value={filterKat} onChange={(e) => setFilterKat(e.target.value)} style={{ width: 'auto', minHeight: 36, padding: '4px 8px' }}>
                  <option value="">Sve vrste</option>
                  {KATEGORIJE_BILJESKI.map((k) => <option key={k}>{k}</option>)}
                </select>
                <select aria-label="Odjeljenje" value={filterRaz} onChange={(e) => setFilterRaz(e.target.value)} style={{ width: 'auto', minHeight: 36, padding: '4px 8px' }}>
                  <option value="">Sva odjeljenja</option>
                  {razredi.map((r) => <option key={r.razred} value={r.razred}>{r.razred}</option>)}
                </select>
                <button type="button" className="chip mali" aria-pressed={samoNeobradjene} onClick={() => setSamoNeobradjene(!samoNeobradjene)}>Neobrađene</button>
                {(zaPotvrdu > 0 || posebno === 'potvrda') && <button type="button" className="chip mali" aria-pressed={posebno === 'potvrda'} onClick={() => setPosebno(posebno === 'potvrda' ? '' : 'potvrda')}>🔗 Za potvrdu ({zaPotvrdu})</button>}
                <button type="button" className="chip mali" aria-pressed={posebno === 'bez'} onClick={() => setPosebno(posebno === 'bez' ? '' : 'bez')}>🔎 Možda o učeniku</button>
              </div>
            </div>

            {neobradjenih > 0 && (
              <div className="obavjestenje" style={{ marginBottom: 12 }}>
                <span className="tekst">
                  <strong>🤖 {neobradjenih} neobrađenih bilješki</strong>
                  {imaKljuc() ? (
                    <>
                      <span className="malo" style={{ display: 'block' }}>AI ih može sve odjednom sročiti, razvrstati, povezati s ranijim zapisima i arhivirati.</span>
                      <button type="button" className="dugme primarno malo" style={{ marginTop: 6 }} disabled={!!obrada} onClick={async () => {
                        setObrada('0');
                        try {
                          const n = await obradiSveNeobradjene((g, u) => setObrada(`${g}/${u}`));
                          toast(`🤖 Obrađeno i arhivirano: ${n}`);
                        } catch (e) { toast(`AI: ${(e as Error).message}`); }
                        setObrada('');
                      }}>{obrada ? `Obrađujem… ${obrada}` : '🤖 Obradi sve sada'}</button>
                    </>
                  ) : (
                    <span className="malo" style={{ display: 'block' }}>Za automatsku obradu upiši AI ključ u <a href="#/postavke">Postavkama</a> (Claude ili ChatGPT). Tada se svaka nova bilješka obradi sama.</span>
                  )}
                </span>
              </div>
            )}

            {imaKljuc() && (biljeske ?? []).length > 0 && (
              <div className="obavjestenje" style={{ marginBottom: 12 }}>
                <span className="tekst">
                  <strong>🗂 Razvrstaj sve bilješke ispočetka</strong>
                  <span className="malo" style={{ display: 'block' }}>AI pročita svaku bilješku i svrsta je kod učenika (samo ako je spomenut), odjeljenja ili razrednika. Pogrešno dodijeljeni učenici se uklanjaju. Ništa se ne briše.</span>
                  <button type="button" className="dugme primarno malo" style={{ marginTop: 6 }} disabled={!!obrada} onClick={async () => {
                    if (!confirm(`AI će ponovo razvrstati svih ${(biljeske ?? []).length} bilješki. To može potrajati nekoliko minuta. Nastaviti?`)) return;
                    setObrada('0');
                    try {
                      const n = await razvrstajSve((g, u) => setObrada(`${g}/${u}`));
                      toast(`🗂 Razvrstano: ${n} bilješki`);
                    } catch (e) { toast(`AI: ${(e as Error).message}`); }
                    setObrada('');
                  }}>{obrada ? `Razvrstavam… ${obrada}` : '🗂 Razvrstaj sve'}</button>
                </span>
              </div>
            )}

            <div className="naslov-sekcije">
              <h2>{prikazane.length} {prikazane.length === 1 ? 'bilješka' : 'bilješki'}</h2>
              {prikazane.length > 0 && (
                <button type="button" className="chip ai-chip mali" onClick={() => setAnaliza(true)}>🧠 AI analiza ({prikazane.length})</button>
              )}
            </div>

            {!biljeske ? null : prikazane.length === 0 ? (
              <Prazno>{(biljeske?.length ?? 0) === 0 ? 'Još nema bilješki. Zapiši prvu iznad – i ono usput sa hodnika se računa.' : 'Nema bilješki za ovaj filter.'}</Prazno>
            ) : (
              poDanima.map(([datum, lista]) => (
                <section key={datum} className="dan">
                  <h3 className="dan-naslov">{datum === danas ? 'Danas' : `${nazivDana(datum)}, ${prikaz(datum)}`}</h3>
                  {lista.map((b) => <KarticaBiljeske key={b.id} b={b} ime={punoIme(poSifri.get(b.sifra))} razred={poSifri.get(b.sifra)?.razred ?? ''} rjesavac={rjesavac} poSifri={poSifri} />)}
                </section>
              ))
            )}
            </div>
          </div>
        )}

        {tab === 'analize' && (
          <>
            <p className="malo blijedo">Analize čuvaju zaključke izvedene iz bilješki kroz vrijeme. Novu napraviš na tabu „Bilješke“ (filtriraj pa „AI analiza“) ili u kartonu učenika.</p>
            {!analize ? null : analize.length === 0 ? (
              <Prazno>Još nema analiza.</Prazno>
            ) : (
              <ul className="lista">
                {analize.map((a) => (
                  <li key={a.id}>
                    <a className="stavka" href={`#/analiza/${a.id}`}>
                      <span className="vrsta analiza" aria-hidden />
                      <span className="glavno">
                        <span className="red1">{a.naslov}</span>
                        <span className="red2">{a.opseg} · {a.brojIzvora} zapisa</span>
                      </span>
                      <span className="desno broj">{prikaz(a.datum)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>
      {analiza && (() => {
        const { tekst: izv, broj } = sastaviIzvore({ biljeske: prikazane });
        return <AnalizaModal naslov="Analiza bilješki" opseg={opisFiltera} izvorniTekst={izv} brojIzvora={broj} onZatvori={() => setAnaliza(false)} />;
      })()}
    </>
  );
}

function OsobeTagovi({ vrijednost, onChange, prijedlozi }: { vrijednost: string[]; onChange: (v: string[]) => void; prijedlozi: string[] }) {
  const [unos, setUnos] = useState('');
  const dodaj = (o: string) => {
    const t = o.trim();
    if (t && !vrijednost.includes(t)) onChange([...vrijednost, t]);
    setUnos('');
  };
  const filtrirani = prijedlozi.filter((p) => !vrijednost.includes(p) && (!unos || p.toLowerCase().includes(unos.toLowerCase()))).slice(0, 8);
  return (
    <Polje labela="O kome / sa kim (nije obavezno)" id="osobe" pomoc="Uloga umjesto imena, npr. „razrednik 7-1“, „nastavnik matematike“, „majka“.">
      {vrijednost.length > 0 && (
        <div className="tagovi">
          {vrijednost.map((o) => (
            <span key={o} className="tag">{o}<button type="button" aria-label={`Ukloni ${o}`} onClick={() => onChange(vrijednost.filter((x) => x !== o))}>×</button></span>
          ))}
        </div>
      )}
      <input id="osobe" type="text" value={unos} placeholder="dodaj osobu ili ulogu…" onChange={(e) => setUnos(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); dodaj(unos); } }} />
      <div className="chipovi" style={{ marginTop: 6 }}>
        {filtrirani.map((p) => <button key={p} type="button" className="chip mali" onClick={() => dodaj(p)}>+ {p}</button>)}
      </div>
    </Polje>
  );
}

function KarticaBiljeske({ b, ime, razred, rjesavac, poSifri }: { b: BrzaBiljeska; ime: string; razred: string; rjesavac: (t: string) => Razrjesenje; poSifri: Map<string, Ucenik> }) {
  const toast = useToast();
  // bez učenika: ponudi moguće učenike po tragovima iz teksta
  const moguci = useMemo(() => {
    if (b.sifra || b.sifraRucno) return []; // psiholog odlučio: nije o jednom učeniku
    return moguciZaBiljesku(b.tekst, rjesavac);
  }, [b.sifra, b.sifraRucno, b.tekst, rjesavac]);
  const poveziSa = async (s: string) => {
    await db.brzeBiljeske.update(b.id, { sifra: s, sifraRucno: true, sifraZakljucena: false, razred: b.razred || poSifri.get(s)?.razred || '', updatedAt: new Date().toISOString() });
    toast(`Povezano: ${punoIme(poSifri.get(s)) || s} ✓`);
  };
  const [original, setOriginal] = useState(false);
  const [brisanje, setBrisanje] = useState(false);
  const [uredi, setUredi] = useState(false);
  const izmijeni = (iz: Partial<BrzaBiljeska>) => db.brzeBiljeske.update(b.id, { ...iz, updatedAt: new Date().toISOString() });

  const uRazgovor = async () => {
    await db.nacrti.put({
      kljuc: kljucNacrta('razgovor'), vrsta: 'razgovor', editId: '',
      podaci: { datum: b.datum, sifra: b.sifra, razred, biljeske: b.sroceno || b.tekst, vrstaKontakta: 'Individualni razgovor s učenikom' },
      updatedAt: new Date().toISOString(),
    });
    await izmijeni({ obradjena: true });
    idi('/novi/razgovor?nacrt=1');
  };

  return (
    <article className={`kartica biljeska ulaz ${b.obradjena ? 'obradjena' : ''}`}>
      <div className="razdvoji malo blijedo" style={{ marginBottom: 6 }}>
        <span>{vrijeme(b.createdAt)}</span>
        {b.kategorija && <span className="oznaka">{b.kategorija}</span>}
        <span className="rastegni" />
        {b.sifra && <a href={`#/ucenici/${encodeURIComponent(b.sifra)}`} className="oznaka primarna">{ime || b.sifra}{razred ? ` · ${razred}` : ''}</a>}
        {b.razred && !(b.sifra && razred === b.razred) && <span className="oznaka">🏫 {b.razred}</span>}
        {b.obradjena && <span className="oznaka zelena">{b.aiObradjeno ? '🤖 arhivirano' : '✓ arhivirano'}</span>}
      </div>
      {b.sifra && b.sifraZakljucena && (
        <div className="veza-traka">
          <span className="veza-ik" aria-hidden>🔗</span>
          <span className="rastegni"><strong>{ime || b.sifra}</strong> – povezano po tragovima{b.sifraRazlog ? <small>{b.sifraRazlog}</small> : null}</span>
          <span className="veza-dugmad">
            <button type="button" className="chip mali" onClick={() => { void izmijeni({ sifraZakljucena: false, sifraRucno: true }); toast('Potvrđeno ✓'); }}>✓ Tačno</button>
            <button type="button" className="chip mali" onClick={() => setUredi(true)}>Promijeni</button>
          </span>
        </div>
      )}
      {!b.sifra && moguci.length > 0 && (
        <div className="veza-traka">
          <span className="veza-ik" aria-hidden>🔎</span>
          <span className="rastegni"><small>Možda se odnosi na:</small></span>
          {moguci.map((s) => <button key={s} type="button" className="chip mali" onClick={() => void poveziSa(s)}>{punoIme(poSifri.get(s)) || s}{poSifri.get(s)?.razred ? ` · ${poSifri.get(s)?.razred}` : ''}</button>)}
        </div>
      )}
      {b.osobe?.length ? <div className="tagovi mali">{b.osobe.map((o) => <span key={o} className="tag">{o}</span>)}</div> : null}
      {b.sroceno && !original ? (
        <>
          <div className="ai-oznaka">✨ Stručno sročeno</div>
          <p className="tekst-biljeske">{sifreUImena(b.sroceno, poSifri)}</p>
          <button type="button" className="dugme tiho malo" style={{ minHeight: 32, padding: '2px 6px' }} onClick={() => setOriginal(true)}>Prikaži original</button>
        </>
      ) : (
        <>
          <p className="tekst-biljeske">{b.tekst}</p>
          {b.sroceno && <button type="button" className="dugme tiho malo" style={{ minHeight: 32, padding: '2px 6px' }} onClick={() => setOriginal(false)}>Prikaži sročeno</button>}
        </>
      )}
      {(b.aiVeza || b.aiPrijedlog) && (
        <div className="ai-veza">
          {b.aiVeza && <p><strong>🔗 Veza:</strong> {sifreUImena(b.aiVeza, poSifri)}</p>}
          {b.aiPrijedlog && <p><strong>➜ Prijedlog:</strong> {sifreUImena(b.aiPrijedlog, poSifri)}</p>}
        </div>
      )}
      <div className="red-dugmadi akcije" style={{ marginTop: 10 }}>
        {!b.obradjena && imaKljuc() && <button type="button" className="chip ai-chip" onClick={() => { toast('AI obrađuje…'); obradiBiljesku(b.id).then((ok) => toast(ok ? '🤖 Obrađeno i arhivirano' : 'AI nije uspio')).catch((e: Error) => toast(`AI: ${e.message}`)); }}>🤖 AI obradi</button>}
        <SrociDugme tekst={b.tekst} vrsta="biljeska" onPrihvati={(t) => { void izmijeni({ sroceno: t }); toast('Sročeno ✓'); }} />
        {b.sifra && <button type="button" className="chip" onClick={() => void uRazgovor()}>→ Razgovor</button>}
        <a className="chip" href={`#/obrazac/sluzbena-biljeska?biljeska=${b.id}`}>📄 Službena bilješka</a>
        <button type="button" className="chip" onClick={() => void izmijeni({ obradjena: !b.obradjena })}>{b.obradjena ? '↺ Vrati iz arhive' : '✓ Arhiviraj'}</button>
        <button type="button" className="ikona-dugme" aria-label="Uredi bilješku" onClick={() => setUredi(true)}><Ikona ime="uredi" /></button>
        <button type="button" className="ikona-dugme" aria-label="Obriši bilješku" onClick={() => setBrisanje(true)}><Ikona ime="obrisi" /></button>
      </div>
      {uredi && <UrediBiljesku b={b} onZatvori={() => setUredi(false)} />}
      {brisanje && (
        <Potvrda naslov="Obrisati bilješku?" tekst="Bilješka će biti trajno obrisana." potvrdi="Obriši" opasno onOdustani={() => setBrisanje(false)}
          onPotvrdi={async () => { await obrisi('brzeBiljeske', b.id); setBrisanje(false); toast('Obrisano'); }} />
      )}
    </article>
  );
}

function UrediBiljesku({ b, onZatvori }: { b: BrzaBiljeska; onZatvori: () => void }) {
  const toast = useToast();
  const { ucenici } = useImenik();
  const [tekst, setTekst] = useState(b.tekst);
  const [sroceno, setSroceno] = useState(b.sroceno);
  const [sifra, setSifra] = useState(b.sifra);
  const [kategorija, setKategorija] = useState(b.kategorija ?? '');
  const [razredB, setRazredB] = useState(b.razred ?? '');
  const odjeljenja = [...new Set(ucenici.map((u) => u.razred).filter(Boolean))].sort();
  return (
    <Modal naslov="Uredi bilješku" onZatvori={onZatvori}>
      <TekstPolje labela="Original" vrijednost={tekst} onChange={setTekst} />
      {b.sroceno && <TekstPolje labela="Sročeno" vrijednost={sroceno} onChange={setSroceno} />}
      <div className="chipovi" style={{ marginBottom: 12 }}>
        {KATEGORIJE_BILJESKI.map((k) => <button key={k} type="button" className="chip mali" aria-pressed={kategorija === k} onClick={() => setKategorija(k)}>{k}</button>)}
      </div>
      <SifraPolje labela="Učenik (nije obavezno)" vrijednost={sifra} onChange={setSifra} ucenici={ucenici} />
      {sifra && (
        <button type="button" className="chip mali" style={{ marginTop: -6, marginBottom: 12 }} onClick={() => setSifra('')}>✕ Bez učenika</button>
      )}
      <Polje labela="Odjeljenje (nije obavezno)" id="raz-b">
        <select id="raz-b" value={razredB} onChange={(e) => setRazredB(e.target.value)}>
          <option value="">—</option>
          {odjeljenja.map((r) => <option key={r}>{r}</option>)}
        </select>
      </Polje>
      <div className="red-dugmadi">
        <button type="button" className="dugme" onClick={onZatvori}>Odustani</button>
        <button type="button" className="dugme primarno" onClick={async () => {
          await db.brzeBiljeske.update(b.id, { tekst: tekst.trim(), sroceno, sifra, ...(sifra !== b.sifra ? { sifraRucno: !!sifra, sifraZakljucena: false } : {}), kategorija, razred: razredB, updatedAt: new Date().toISOString() });
          toast('Sačuvano ✓'); onZatvori();
        }}>Sačuvaj</button>
      </div>
    </Modal>
  );
}
