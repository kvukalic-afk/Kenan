import { useEffect, useState } from 'react';
import { KATEGORIJE } from '../db/defaults';
import { dodajStavku, izmijeniStavku, obrisiSvePodatke, sacuvajPostavke } from '../db/repo';
import { izveziKopiju, NijeKopija, primijeniPlan, procitajKopiju } from '../db/kopija';
import { Ikona } from '../components/Ikona';
import { Modal, Polje, Potvrda, Prekidac } from '../components/Polja';
import { Zaglavlje } from '../components/Okvir';
import { useToast } from '../components/Toast';
import { NAZIVI_TABELA, TABELE_KOPIJE, type PlanUvoza } from '../lib/backup';
import { nazivSkolskeGodine, prikazVremena, skolskaGodinaZaDatum } from '../lib/datum';
import { hashirajPin, jeIspravanPin, PogresnaLozinka, provjeriPin } from '../lib/kripto';
import { OPCIJE_ZAKLJUCAVANJA } from '../lib/zakljucavanje';
import { snimakBaze, usePostavke, useSifrarnik } from '../lib/podaci';
import { aiPostavke, CHATGPT_MODELI, sacuvajAIPostavke, sroci, type AIPostavke } from '../lib/ai';
import { napraviExcel, nazivExcelFajla } from '../lib/excel';
import { preuzmi } from '../lib/preuzimanje';
import { ocistiFraze, ZADANE_FRAZE, type Fraza } from '../lib/fraze';
import type { Kategorija } from '../types';

export function Postavke({ otvoriKopiju }: { otvoriKopiju?: boolean }) {
  const toast = useToast();
  const postavke = usePostavke();
  const [skola, setSkola] = useState(postavke.nazivSkole);
  const [ime, setIme] = useState(postavke.imePsihologa);
  const [pin, setPin] = useState<'postavi' | 'iskljuci' | null>(null);
  const [kopija, setKopija] = useState(!!otvoriKopiju);
  const [uvoz, setUvoz] = useState(false);
  const [brisanje, setBrisanje] = useState(false);
  const [fraze, setFraze] = useState(false);

  useEffect(() => { setSkola(postavke.nazivSkole); setIme(postavke.imePsihologa); }, [postavke.nazivSkole, postavke.imePsihologa]);

  const sacuvajOsnovno = async (izmjene: Parameters<typeof sacuvajPostavke>[0]) => {
    await sacuvajPostavke(izmjene);
    toast('Sačuvano ✓');
  };

  const tekuca = skolskaGodinaZaDatum(new Date());
  const godine = [...new Set([tekuca + 1, tekuca, tekuca - 1, tekuca - 2, postavke.skolskaGodinaPocetak])].sort((a, b) => b - a);

  return (
    <>
      <Zaglavlje naslov="Postavke" nazadNa="/" />
      <main className="sadrzaj">
        <a className="alat" href="#/popravka" style={{ marginBottom: 12 }}><span className="alat-ikona" aria-hidden>🛠</span><span className="rastegni"><strong>Popravi i razvrstaj sve</strong><span>provjera svih učenika i zapisa, ponovno AI razvrstavanje, poništavanje</span></span><Ikona ime="desno" /></a>
        <section className="kartica">
          <h2>Škola i psiholog</h2>
          <Polje labela="Naziv škole" id="p-skola">
            <input id="p-skola" type="text" value={skola} onChange={(e) => setSkola(e.target.value)} onBlur={() => skola !== postavke.nazivSkole && sacuvajOsnovno({ nazivSkole: skola.trim() })} />
          </Polje>
          <Polje labela="Ime psihologa (za potpis na dokumentima)" id="p-ime">
            <input id="p-ime" type="text" value={ime} onChange={(e) => setIme(e.target.value)} onBlur={() => ime !== postavke.imePsihologa && sacuvajOsnovno({ imePsihologa: ime.trim() })} />
          </Polje>
          <Polje labela="Školska godina" id="p-godina" pomoc="Zadana godina u statistici i izvještajima.">
            <select id="p-godina" value={postavke.skolskaGodinaPocetak} onChange={(e) => sacuvajOsnovno({ skolskaGodinaPocetak: Number(e.target.value) })}>
              {godine.map((g) => <option key={g} value={g}>{nazivSkolskeGodine(g)}</option>)}
            </select>
          </Polje>
        </section>

        <section className="kartica">
          <h2>Imena učenika</h2>
          <Prekidac labela="Imena učenika u dokumentima za print i u Excelu" vrijednost={postavke.imenaUDokumentima !== false}
            onChange={(v) => sacuvajOsnovno({ imenaUDokumentima: v })} />
          <p className="malo blijedo">U appu se imena uvijek vide. Isključi ovo ako dokument ili Excel daješ nekome kome ime učenika ne treba – tada stoji samo šifra.</p>
        </section>

        <section className="kartica">
          <h2>⚡ Brze fraze i @učenici</h2>
          <p className="malo blijedo">
            U svakom dužem polju za tekst: kucaj <strong>@</strong> i početak imena – izaberi učenika i ubaci se njegova šifra (veza je sigurna, AI ne vidi ime).
            Kucaj <strong>/</strong> i početak naziva fraze (npr. <code>/povj</code>, <code>/za7</code>) – ubaci se gotov tekst ili datum.
          </p>
          <button type="button" className="dugme" onClick={() => setFraze(true)}><Ikona ime="uredi" /> Uredi brze fraze ({(postavke.fraze ?? ZADANE_FRAZE).length})</button>
        </section>

        <AIPostavke />

        <section className="kartica">
          <h2>PIN za otključavanje</h2>
          <p className="malo blijedo">
            {postavke.pinHash
              ? 'PIN je uključen. App traži PIN pri otvaranju, kad se vratiš u app i nakon 5 minuta neaktivnosti.'
              : 'PIN je isključen. Preporuka: uključi PIN (4–6 cifara). PIN važi samo na ovom uređaju i ne prenosi se rezervnom kopijom.'}
          </p>
          {postavke.pinHash && (
            <div style={{ marginBottom: 10 }}>
              <span className="malo blijedo">Traži PIN kad izađem iz appa i vratim se:</span>
              <div className="chipovi" style={{ marginTop: 4 }}>
                {OPCIJE_ZAKLJUCAVANJA.map((o) => (
                  <button key={o.sek} type="button" className="chip mali" aria-pressed={(postavke.zakljucajNakonSek ?? 0) === o.sek}
                    onClick={() => void sacuvajPostavke({ zakljucajNakonSek: o.sek }, false)}>{o.naziv}</button>
                ))}
              </div>
            </div>
          )}
          <div className="red-dugmadi">
            <button type="button" className="dugme" onClick={() => setPin('postavi')}><Ikona ime="brava" /> {postavke.pinHash ? 'Promijeni PIN' : 'Uključi PIN'}</button>
            {postavke.pinHash && <button type="button" className="dugme" onClick={() => setPin('iskljuci')}>Isključi PIN</button>}
          </div>
        </section>

        <section className="kartica">
          <h2>Rezervna kopija</h2>
          <p className="malo">
            Kopija je jedan <strong>.json</strong> fajl šifrovan tvojom lozinkom (AES-GCM). Služi za čuvanje i prenos na drugi uređaj (npr. mobitel → računar).
            Uvoz spaja podatke bez duplikata.
          </p>
          <p className="malo blijedo">Zadnja kopija: {postavke.zadnjaKopija ? prikazVremena(postavke.zadnjaKopija) : 'još nije napravljena'}</p>
          <div className="red-dugmadi">
            <button type="button" className="dugme primarno" onClick={() => setKopija(true)}><Ikona ime="preuzmi" /> Izvezi rezervnu kopiju</button>
            <button type="button" className="dugme" onClick={() => setUvoz(true)}><Ikona ime="posalji" /> Uvezi rezervnu kopiju</button>
          </div>
          <div className="red-dugmadi" style={{ marginTop: 8 }}>
            <button type="button" className="dugme" onClick={async () => {
              const data = await napraviExcel(await snimakBaze(), postavke.skolskaGodinaPocetak, postavke.imenaUDokumentima !== false);
              preuzmi(data as BlobPart, nazivExcelFajla(), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
              toast('Excel fajl je preuzet ✓');
            }}><Ikona ime="excel" /> Izvezi sve u Excel</button>
          </div>
        </section>

        <section>
          <div className="naslov-sekcije"><h2>Šifrarnik</h2></div>
          <p className="malo blijedo">Dodaj, preimenuj ili sakrij stavke. Stari zapisi zadržavaju vrijednost koju su imali.</p>
          {KATEGORIJE.map((k) => <UrediKategoriju key={k.kljuc} kategorija={k.kljuc} naziv={k.naziv} />)}
        </section>

        <section className="kartica" style={{ marginTop: 16 }}>
          <h2>O aplikaciji</h2>
          <p className="malo">
            Svi podaci, uključujući imena učenika, su samo na ovom uređaju (IndexedDB u pregledniku). Nema servera, računa ni praćenja.
            Podaci napuštaju uređaj samo kad ih izvezeš (šifrovana kopija, Excel, print).
          </p>
          <p className="malo"><strong>Verzija appa:</strong> {__VERZIJA__}</p>
          <p className="malo blijedo">PIN zaključava ekran aplikacije. Za punu zaštitu drži telefon i računar zaključanim i čuvaj šifrovanu kopiju.</p>
          <button type="button" className="dugme opasno" onClick={() => setBrisanje(true)}><Ikona ime="obrisi" /> Obriši sve podatke</button>
        </section>
      </main>

      {pin && <PinDijalog rezim={pin} sacuvanHash={postavke.pinHash} onZatvori={() => setPin(null)} />}
      {kopija && <IzvozKopije onZatvori={() => setKopija(false)} />}
      {uvoz && <UvozKopije onZatvori={() => setUvoz(false)} />}
      {brisanje && <BrisanjeSvega onZatvori={() => setBrisanje(false)} />}
      {fraze && <UrediFraze pocetne={postavke.fraze ?? ZADANE_FRAZE} onZatvori={() => setFraze(false)} />}
    </>
  );
}

function UrediFraze({ pocetne, onZatvori }: { pocetne: Fraza[]; onZatvori: () => void }) {
  const toast = useToast();
  const [lista, setLista] = useState<Fraza[]>(pocetne.map((f) => ({ ...f })));
  const izmijeni = (i: number, izmjena: Partial<Fraza>) => setLista(lista.map((f, j) => (j === i ? { ...f, ...izmjena } : f)));
  const sacuvaj = async () => {
    const ciste = ocistiFraze(lista);
    await sacuvajPostavke({ fraze: ciste });
    toast(`Sačuvano ✓ (${ciste.length} fraza)`);
    onZatvori();
  };
  return (
    <Modal naslov="⚡ Brze fraze" onZatvori={onZatvori}>
      <p className="malo blijedo">Naziv se kuca iza „/“ (bez razmaka). Uvijek postoje i datumi: /danas, /sad, /sutra, /za7, /za14.</p>
      {lista.map((f, i) => (
        <div key={i} className="fraza-red">
          <div className="fraza-glava">
            <span aria-hidden>/</span>
            <input type="text" aria-label="Naziv fraze" value={f.kljuc} maxLength={30} onChange={(e) => izmijeni(i, { kljuc: e.target.value })} />
            <button type="button" className="ikona-dugme" aria-label={`Obriši frazu ${f.kljuc}`} onClick={() => setLista(lista.filter((_, j) => j !== i))}><Ikona ime="obrisi" /></button>
          </div>
          <textarea rows={2} aria-label={`Tekst fraze ${f.kljuc}`} value={f.tekst} onChange={(e) => izmijeni(i, { tekst: e.target.value })} />
        </div>
      ))}
      <div className="red-dugmadi" style={{ justifyContent: 'flex-start' }}>
        <button type="button" className="dugme malo" onClick={() => setLista([...lista, { kljuc: '', tekst: '' }])}><Ikona ime="plus" /> Nova fraza</button>
        <button type="button" className="dugme malo tiho" onClick={() => setLista(ZADANE_FRAZE.map((f) => ({ ...f })))}>Vrati zadane</button>
      </div>
      <div className="red-dugmadi">
        <button type="button" className="dugme" onClick={onZatvori}>Odustani</button>
        <button type="button" className="dugme primarno" onClick={() => void sacuvaj()}>Sačuvaj</button>
      </div>
    </Modal>
  );
}

function UrediKategoriju({ kategorija, naziv }: { kategorija: Kategorija; naziv: string }) {
  const toast = useToast();
  const sve = useSifrarnik();
  const stavke = sve.filter((s) => s.kategorija === kategorija).sort((a, b) => a.redoslijed - b.redoslijed);
  const [nova, setNova] = useState('');
  const [nazivi, setNazivi] = useState<Record<string, string>>({});

  const dodaj = async () => {
    const n = nova.trim();
    if (!n) return;
    if (stavke.some((s) => s.naziv.toLowerCase() === n.toLowerCase())) return toast('Ta stavka već postoji', 'greska');
    await dodajStavku(kategorija, n);
    setNova('');
    toast('Dodano ✓');
  };

  const pomjeri = async (i: number, smjer: -1 | 1) => {
    const j = i + smjer;
    if (j < 0 || j >= stavke.length) return;
    await izmijeniStavku(stavke[i].id, { redoslijed: stavke[j].redoslijed });
    await izmijeniStavku(stavke[j].id, { redoslijed: stavke[i].redoslijed });
  };

  return (
    <details className="sekcija">
      <summary>{naziv} <span className="blijedo malo">({stavke.filter((s) => !s.sakriveno).length})</span></summary>
      <div className="unutra">
        {stavke.map((s, i) => (
          <div key={s.id} className={`stavka-sifrarnika ${s.sakriveno ? 'sakriveno' : ''}`}>
            <input type="text" aria-label={`Naziv stavke ${s.naziv}`} value={nazivi[s.id] ?? s.naziv}
              onChange={(e) => setNazivi({ ...nazivi, [s.id]: e.target.value })}
              onBlur={async () => {
                const v = (nazivi[s.id] ?? s.naziv).trim();
                if (v && v !== s.naziv) { await izmijeniStavku(s.id, { naziv: v }); toast('Preimenovano ✓'); }
                setNazivi((x) => { const c = { ...x }; delete c[s.id]; return c; });
              }} />
            <button type="button" className="ikona-dugme" aria-label="Pomjeri gore" onClick={() => pomjeri(i, -1)} disabled={i === 0}>↑</button>
            <button type="button" className="ikona-dugme" aria-label="Pomjeri dolje" onClick={() => pomjeri(i, 1)} disabled={i === stavke.length - 1}>↓</button>
            <button type="button" className="dugme tiho" onClick={() => izmijeniStavku(s.id, { sakriveno: !s.sakriveno })} style={{ minWidth: 84 }}>
              {s.sakriveno ? 'Prikaži' : 'Sakrij'}
            </button>
          </div>
        ))}
        <form className="razdvoji" style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); void dodaj(); }}>
          <input type="text" className="rastegni" placeholder="Nova stavka…" value={nova} onChange={(e) => setNova(e.target.value)} aria-label={`Nova stavka: ${naziv}`} style={{ flex: 1 }} />
          <button type="submit" className="dugme" disabled={!nova.trim()}>Dodaj</button>
        </form>
      </div>
    </details>
  );
}

function PinDijalog({ rezim, sacuvanHash, onZatvori }: { rezim: 'postavi' | 'iskljuci'; sacuvanHash: string; onZatvori: () => void }) {
  const toast = useToast();
  const [stari, setStari] = useState('');
  const [novi, setNovi] = useState('');
  const [ponovo, setPonovo] = useState('');
  const [greska, setGreska] = useState('');

  const potvrdi = async () => {
    if (sacuvanHash && !(await provjeriPin(stari, sacuvanHash))) return setGreska('Trenutni PIN nije tačan.');
    if (rezim === 'iskljuci') {
      await sacuvajPostavke({ pinHash: '', pinDuzina: undefined }, false);
      toast('PIN je isključen');
      return onZatvori();
    }
    if (!jeIspravanPin(novi)) return setGreska('PIN mora imati 4 do 6 cifara.');
    if (novi !== ponovo) return setGreska('PIN-ovi se ne poklapaju.');
    await sacuvajPostavke({ pinHash: await hashirajPin(novi), pinDuzina: novi.length }, false);
    toast('PIN je sačuvan ✓');
    onZatvori();
  };

  const pinInput = (id: string, labela: string, v: string, set: (s: string) => void) => (
    <Polje labela={labela} id={id}>
      <input id={id} type="text" className="pin-polje" inputMode="numeric" autoComplete="off" data-lpignore="true" data-1p-ignore pattern="\d*" maxLength={6} value={v}
        onChange={(e) => { set(e.target.value.replace(/\D/g, '').slice(0, 6)); setGreska(''); }} />
    </Polje>
  );

  return (
    <Modal naslov={rezim === 'iskljuci' ? 'Isključi PIN' : sacuvanHash ? 'Promijeni PIN' : 'Uključi PIN'} onZatvori={onZatvori}>
      <form onSubmit={(e) => { e.preventDefault(); void potvrdi(); }}>
        {sacuvanHash && pinInput('pin-stari', 'Trenutni PIN', stari, setStari)}
        {rezim === 'postavi' && (
          <>
            {pinInput('pin-novi', 'Novi PIN (4–6 cifara)', novi, setNovi)}
            {pinInput('pin-ponovo', 'Ponovi novi PIN', ponovo, setPonovo)}
            <p className="malo blijedo">Zaboravljen PIN se ne može vratiti – tada ostaje samo brisanje podataka i vraćanje iz rezervne kopije.</p>
          </>
        )}
        {greska && <p className="greska-tekst" role="alert" style={{ color: 'var(--crvena)', fontWeight: 600 }}>{greska}</p>}
        <div className="red-dugmadi">
          <button type="button" className="dugme" onClick={onZatvori}>Odustani</button>
          <button type="submit" className="dugme primarno">{rezim === 'iskljuci' ? 'Isključi' : 'Sačuvaj'}</button>
        </div>
      </form>
    </Modal>
  );
}

function IzvozKopije({ onZatvori }: { onZatvori: () => void }) {
  const toast = useToast();
  const [l1, setL1] = useState('');
  const [l2, setL2] = useState('');
  const [greska, setGreska] = useState('');
  const [radi, setRadi] = useState(false);

  const izvezi = async () => {
    if (l1.length < 6) return setGreska('Lozinka mora imati najmanje 6 znakova.');
    if (l1 !== l2) return setGreska('Lozinke se ne poklapaju.');
    setRadi(true);
    try {
      await izveziKopiju(l1);
      toast('Rezervna kopija je preuzeta ✓');
      onZatvori();
    } catch (e) {
      setGreska('Izvoz nije uspio: ' + (e as Error).message);
    } finally {
      setRadi(false);
    }
  };

  return (
    <Modal naslov="Izvezi rezervnu kopiju" onZatvori={onZatvori}>
      <form onSubmit={(e) => { e.preventDefault(); void izvezi(); }}>
        <p className="malo">Izaberi lozinku za kopiju. <strong>Bez nje se kopija ne može otvoriti</strong> – zapiši je na sigurno mjesto.</p>
        <Polje labela="Lozinka" id="k-l1">
          <input id="k-l1" type="password" autoComplete="new-password" value={l1} onChange={(e) => { setL1(e.target.value); setGreska(''); }} />
        </Polje>
        <Polje labela="Ponovi lozinku" id="k-l2" greska={greska}>
          <input id="k-l2" type="password" autoComplete="new-password" value={l2} onChange={(e) => { setL2(e.target.value); setGreska(''); }} />
        </Polje>
        <p className="malo blijedo">Fajl spremi npr. na USB ili u svoj oblak – sadržaj je šifrovan. Kopija ne sadrži PIN.</p>
        <div className="red-dugmadi">
          <button type="button" className="dugme" onClick={onZatvori}>Odustani</button>
          <button type="submit" className="dugme primarno" disabled={radi}>{radi ? 'Šifrujem…' : 'Izvezi'}</button>
        </div>
      </form>
    </Modal>
  );
}

function UvozKopije({ onZatvori }: { onZatvori: () => void }) {
  const toast = useToast();
  const [fajl, setFajl] = useState<File | null>(null);
  const [lozinka, setLozinka] = useState('');
  const [greska, setGreska] = useState('');
  const [plan, setPlan] = useState<PlanUvoza | null>(null);
  const [snimak, setSnimak] = useState<Awaited<ReturnType<typeof procitajKopiju>>['snimak'] | null>(null);
  const [radi, setRadi] = useState(false);

  const procitaj = async () => {
    if (!fajl) return setGreska('Izaberi fajl kopije.');
    setRadi(true);
    try {
      const { plan, snimak } = await procitajKopiju(await fajl.text(), lozinka);
      setSnimak(snimak);
      setPlan(plan);
      setGreska('');
    } catch (e) {
      setGreska(e instanceof PogresnaLozinka ? 'Pogrešna lozinka ili oštećen fajl.' : e instanceof NijeKopija ? e.message : 'Greška: ' + (e as Error).message);
    } finally {
      setRadi(false);
    }
  };

  const primijeni = async () => {
    if (!plan || !snimak) return;
    setRadi(true);
    try {
      const osvjezen = await primijeniPlan(plan, snimak);
      if (osvjezen) {
        setPlan(osvjezen);
        setGreska('Evidencija se promijenila. Pregledaj osvježene podatke prije uvoza.');
        return;
      }
      toast(`Uvezeno ✓ (${plan.broj.dodati} dodano, ${plan.broj.azurirati} ažurirano)`);
      onZatvori();
    } catch (e) {
      setGreska('Uvoz nije uspio: ' + (e as Error).message);
    } finally {
      setRadi(false);
    }
  };

  return (
    <Modal naslov="Uvezi rezervnu kopiju" onZatvori={onZatvori}>
      {!plan ? (
        <form onSubmit={(e) => { e.preventDefault(); void procitaj(); }}>
          <Polje labela="Fajl kopije (.json)" id="u-fajl">
            <input id="u-fajl" type="file" accept=".json,application/json" onChange={(e) => { setFajl(e.target.files?.[0] ?? null); setGreska(''); }} />
          </Polje>
          <Polje labela="Lozinka kopije" id="u-loz" greska={greska}>
            <input id="u-loz" type="password" autoComplete="off" value={lozinka} onChange={(e) => { setLozinka(e.target.value); setGreska(''); }} />
          </Polje>
          <div className="red-dugmadi">
            <button type="button" className="dugme" onClick={onZatvori}>Odustani</button>
            <button type="submit" className="dugme primarno" disabled={radi || !fajl}>{radi ? 'Čitam…' : 'Dalje'}</button>
          </div>
        </form>
      ) : (
        <>
          <p>Prije uvoza – šta će se promijeniti na ovom uređaju:</p>
          <div className="tabela-omot">
            <table className="tabela">
              <thead><tr><th></th><th className="n">Dodati</th><th className="n">Ažurirati</th><th className="n">Obrisati</th></tr></thead>
              <tbody>
                {TABELE_KOPIJE.map((t) => (
                  <tr key={t}><td>{NAZIVI_TABELA[t]}</td><td className="n">{plan.dodati[t].length}</td><td className="n">{plan.azurirati[t].length}</td><td className="n">{plan.obrisati[t].length}</td></tr>
                ))}
                <tr className="zbir"><td>Ukupno</td><td className="n">{plan.broj.dodati}</td><td className="n">{plan.broj.azurirati}</td><td className="n">{plan.broj.obrisati}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="malo blijedo" style={{ marginTop: 8 }}>Zapisi koji već postoje i nisu mijenjani se preskaču – nema duplikata.{plan.postavke ? ' Postavke (naziv škole, ime) će biti preuzete iz kopije.' : ''}</p>
          {plan.noviTragovi.length > 0 && <p>Tragova brisanja za prijenos: {plan.noviTragovi.length}</p>}
          {greska && <p style={{ color: 'var(--crvena)', fontWeight: 600 }}>{greska}</p>}
          <div className="red-dugmadi">
            <button type="button" className="dugme" onClick={onZatvori}>Odustani</button>
            <button type="button" className="dugme primarno" disabled={radi || (!plan.broj.dodati && !plan.broj.azurirati && !plan.broj.obrisati && !plan.postavke && !plan.noviTragovi.length)} onClick={() => void primijeni()}>
              {plan.broj.dodati + plan.broj.azurirati + plan.broj.obrisati === 0 && !plan.postavke && !plan.noviTragovi.length ? 'Nema promjena' : 'Uvezi'}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

export function BrisanjeSvega({ onZatvori }: { onZatvori: () => void }) {
  const [korak, setKorak] = useState<1 | 2>(1);
  const [rijec, setRijec] = useState('');
  if (korak === 1) {
    return (
      <Potvrda naslov="Obrisati sve podatke?" opasno potvrdi="Da, nastavi"
        tekst={<p>Biće obrisani <strong>svi učenici, razgovori, radionice, saradnja i postavke</strong> s ovog uređaja. Ako nemaš rezervnu kopiju, podaci su zauvijek izgubljeni.</p>}
        onOdustani={onZatvori} onPotvrdi={() => setKorak(2)} />
    );
  }
  return (
    <Modal naslov="Posljednja potvrda" onZatvori={onZatvori}>
      <form onSubmit={async (e) => {
        e.preventDefault();
        if (rijec !== 'OBRIŠI') return;
        await obrisiSvePodatke();
        window.location.hash = '/';
        window.location.reload();
      }}>
        <Polje labela='Upiši riječ OBRIŠI (velikim slovima)' id="obrisi-rijec">
          <input id="obrisi-rijec" type="text" autoComplete="off" value={rijec} onChange={(e) => setRijec(e.target.value)} />
        </Polje>
        <div className="red-dugmadi">
          <button type="button" className="dugme" onClick={onZatvori}>Odustani</button>
          <button type="submit" className="dugme opasno puno" disabled={rijec !== 'OBRIŠI'}>Obriši sve</button>
        </div>
      </form>
    </Modal>
  );
}

function AIPostavke() {
  const toast = useToast();
  const [p, setP] = useState(aiPostavke());
  const [claude, setClaude] = useState(p.claudeKljuc);
  const [openai, setOpenai] = useState(p.openaiKljuc);
  const [prikazi, setPrikazi] = useState(false);
  const [test, setTest] = useState('');
  const promijeni = (iz: Partial<AIPostavke>) => { sacuvajAIPostavke(iz); setP(aiPostavke()); };

  const isprobaj = async () => {
    setTest('Provjeravam…');
    try {
      const r = await sroci('hodnik, ucenik U001 plakao, kaze da ga zezaju u razredu, rekla sam da dodje sutra', 'biljeska');
      setTest(r);
    } catch (e) {
      setTest('✗ ' + (e as Error).message);
    }
  };

  return (
    <section className="kartica">
      <h2>✨ Umjetna inteligencija (AI)</h2>
      <p className="malo">
        AI sređuje bilješke („✨ Sroči stručno“), analizira prikupljene informacije, piše nacrte mišljenja i odgovara kao asistent za dokumentaciju.
        Bez ključa radi preko kopiranja u ChatGPT; s ključem radi jednim klikom u appu.
      </p>

      <Polje labela="AI servis" id="ai-prov" grupa>
        <div className="chipovi">
          <button type="button" className="chip" aria-pressed={p.provajder === 'chatgpt'} onClick={() => promijeni({ provajder: 'chatgpt' })}>ChatGPT (OpenAI)</button>
          <button type="button" className="chip" aria-pressed={p.provajder === 'claude'} onClick={() => promijeni({ provajder: 'claude' })}>Claude (Anthropic)</button>
        </div>
      </Polje>

      {p.provajder === 'chatgpt' && (
        <Polje labela="ChatGPT model" id="ai-model" grupa>
          <div className="chipovi">
            {CHATGPT_MODELI.map((m) => (
              <button key={m.id} type="button" className="chip" aria-pressed={p.openaiModel === m.id} onClick={() => promijeni({ openaiModel: m.id })}>
                {m.naziv} <span className="blijedo malo">· {m.opis}</span>
              </button>
            ))}
          </div>
        </Polje>
      )}

      <Polje labela="OpenAI API ključ (za ChatGPT i diktiranje)" id="ai-openai" pomoc={p.openaiKljuc ? '✓ Sačuvan na ovom uređaju.' : 'Dobiješ ga na platform.openai.com → API keys (počinje sa sk-…). Pretplata na ChatGPT Plus ne uključuje API – plaća se posebno, po upotrebi.'}>
        <input id="ai-openai" type={prikazi ? 'text' : 'password'} autoComplete="off" spellCheck={false} value={openai} onChange={(e) => setOpenai(e.target.value)} placeholder="sk-…" />
      </Polje>
      <Polje labela="Claude API ključ (nije obavezno)" id="ai-claude" pomoc={p.claudeKljuc ? '✓ Sačuvan na ovom uređaju.' : 'console.anthropic.com → API Keys (počinje sa sk-ant-…).'}>
        <input id="ai-claude" type={prikazi ? 'text' : 'password'} autoComplete="off" spellCheck={false} value={claude} onChange={(e) => setClaude(e.target.value)} placeholder="sk-ant-…" />
      </Polje>
      <div className="red-dugmadi">
        <button type="button" className="dugme" onClick={() => setPrikazi(!prikazi)}>{prikazi ? 'Sakrij ključeve' : 'Prikaži ključeve'}</button>
        <button type="button" className="dugme primarno" disabled={openai.trim() === p.openaiKljuc && claude.trim() === p.claudeKljuc}
          onClick={() => { promijeni({ openaiKljuc: openai, claudeKljuc: claude }); toast('Ključevi sačuvani ✓'); setTest(''); }}>Sačuvaj ključeve</button>
        {(p.openaiKljuc || p.claudeKljuc) && <button type="button" className="dugme" onClick={() => void isprobaj()}>Isprobaj</button>}
      </div>
      {test && <div className="blok-teksta malo" style={{ marginTop: 10 }}>{test}</div>}

      <Polje labela="Diktiranje (mikrofon uz polja)" id="ai-dikt" grupa pomoc={p.diktiranje === 'chatgpt' && !p.openaiKljuc ? 'Za ChatGPT diktiranje upiši OpenAI ključ.' : 'ChatGPT diktiranje (gpt-transcribe) mnogo bolje razumije bosanski, ali treba internet; diktiranje preglednika je besplatno.'}>
        <div className="chipovi">
          <button type="button" className="chip" aria-pressed={p.diktiranje === 'chatgpt'} onClick={() => promijeni({ diktiranje: 'chatgpt' })}>🎙 ChatGPT (preporuka)</button>
          <button type="button" className="chip" aria-pressed={p.diktiranje === 'preglednik'} onClick={() => promijeni({ diktiranje: 'preglednik' })}>Preglednik</button>
        </div>
      </Polje>

      <p className="malo blijedo">
        Privatnost: ključevi su samo na ovom uređaju i ne idu u rezervnu kopiju. Prije slanja AI-ju imena učenika se zamjenjuju šiframa, a imena razrednika ulogom („razrednik 7-1“).
        Imena drugih osoba (roditelja, nastavnika koji nisu razrednici) app ne prepoznaje – u bilješkama ih piši kao ulogu („majka“, „nastavnik matematike“).
        Kod diktiranja se snimak glasa šalje OpenAI-ju na pretvaranje u tekst.
      </p>
    </section>
  );
}
