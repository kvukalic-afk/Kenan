import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { Ikona } from '../components/Ikona';
import { danasIso, dodajDane, MJESECI, prikaz } from '../lib/datum';
import { sljedeceObaveze } from '../lib/dokumentacija';
import { usePostavke } from '../lib/podaci';
import { kratkiNazivZadatka, PODRUCJA, provjeriRaspored, rasporedNorme, satiTekst, stavkeDnevnika, uMjesecu } from '../lib/podrucja';
import { useKontrola } from '../lib/useKontrola';
import { EVIDENCIJE, type VrstaEvidencije } from '../print/PrintEvidencije';

// „Fascikla psihologa“: sva dokumentacija koju psiholog vodi po Pedagoškim standardima USK
// i dobroj praksi, složena po tome KADA treba, s printom jednim dodirom.

interface Red { naziv: string; opis: string; stanje?: string; ok?: boolean; print: string; dodatno?: { naziv: string; href: string } }

const mjesecKljuc = (iso: string) => iso.slice(0, 7);
const prethodniMjesec = (m: string) => { const [g, mj] = m.split('-').map(Number); return mj === 1 ? `${g - 1}-12` : `${g}-${String(mj - 1).padStart(2, '0')}`; };
const zadnjiDan = (m: string) => dodajDane(`${m === `${m.slice(0, 4)}-12` ? `${Number(m.slice(0, 4)) + 1}-01` : `${m.slice(0, 4)}-${String(Number(m.slice(5)) + 1).padStart(2, '0')}`}-01`, -1);
const nazivMj = (m: string) => `${MJESECI[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}.`;

export function Fascikla() {
  const postavke = usePostavke();
  const kon = useKontrola();
  const g = postavke.skolskaGodinaPocetak;
  const danas = danasIso();
  const ovaj = mjesecKljuc(danas);
  const prosli = prethodniMjesec(ovaj);
  const pocetak = [`${g}-09-01`, postavke.pocetakRada ?? ''].sort().pop()!;
  const p = useLiveQuery(async () => {
    const [plan, razgovori, radionice, saradnja, aktivnosti, obrasci, testiranja, ucenici] = await Promise.all([
      db.plan.where('skolskaGodina').equals(g).toArray(), db.razgovori.toArray(), db.radionice.toArray(), db.saradnja.toArray(),
      db.aktivnosti.toArray(), db.obrasci.toArray(), db.testiranja.toArray(), db.ucenici.toArray(),
    ]);
    return { plan, razgovori, radionice, saradnja, aktivnosti, obrasci, testiranja, ucenici };
  }, [g]);
  if (!p) return null;

  const uMj = (d: string, m: string) => d?.startsWith(m) && (m !== ovaj || d <= danas);
  const unosaMj = (m: string) => p.razgovori.filter((r) => uMj(r.datum, m)).length + p.radionice.filter((r) => uMj(r.datum, m)).length
    + p.saradnja.filter((r) => uMj(r.datum, m)).length + p.aktivnosti.filter((r) => uMj(r.datum, m)).length;
  const odGod = (d: string) => d >= pocetak;
  const prijeDolaska = zadnjiDan(prosli) < pocetak; // prošli mjesec je bio prije početka rada
  const evid = (v: VrstaEvidencije, broj: number): Red => ({ naziv: EVIDENCIJE[v].kratko, opis: EVIDENCIJE[v].opis, stanje: `${broj}`, ok: broj > 0, print: `#/print/evidencija/${v}`, dodatno: v === 'pracenje' || v === 'testiranja' || v === 'nasilje' ? { naziv: 'za uvid', href: `#/print/evidencija/${v}?uvid=1` } : undefined });
  const RODITELJ = /roditelj|staratelj/i;
  const dnevnik = stavkeDnevnika(p, pocetak, danas);
  const poZadatku = (kod: number) => { const l = dnevnik.filter((s) => s.podrucje === kod); return { broj: l.length, min: l.reduce((a, s) => a + s.minuta, 0) }; };
  const zadatakRed = (kod: number, naziv: string): Red => {
    const z = poZadatku(kod);
    return { naziv, opis: '', stanje: z.broj ? `${z.broj} unosa · ${satiTekst(z.min)}` : 'nema unosa', ok: kod === 0 || z.broj > 0, print: `#/print/podrucje/${g}/${kod}`, dodatno: { naziv: 'za uvid', href: `#/print/podrucje/${g}/${kod}?uvid=1` } };
  };
  const raspored = provjeriRaspored(rasporedNorme(postavke.rasporedNorme));
  const SKOLA = /razrednik|nastavnik|pedagog|direktor|sociolog|asistent/i;

  const grupe: { naslov: string; opis: string; redovi: Red[] }[] = [
    {
      naslov: 'Svaki mjesec (do 5. u mjesecu)',
      opis: 'Pedagoški standardi USK, čl. 13: rad po programu i evidencija 40-satne sedmice.',
      redovi: [
        { naziv: `Mjesečni plan rada – ${nazivMj(ovaj)}`, opis: 'Izvod iz godišnjeg programa za tekući mjesec.', stanje: `${p.plan.filter((s) => uMjesecu(s.mjeseci, ovaj)).length} stavki`, ok: p.plan.some((s) => uMjesecu(s.mjeseci, ovaj)), print: `#/print/plan/${g}/${ovaj}` },
        { naziv: `Dnevnik rada – ${nazivMj(prosli)}`, opis: 'Hronološki šta je rađeno + evidencioni list 40-satne sedmice po područjima.', stanje: prijeDolaska ? 'prije tvog dolaska' : `${unosaMj(prosli)} unosa`, ok: prijeDolaska || unosaMj(prosli) > 0, print: `#/print/dnevnik/${prosli}`, dodatno: { naziv: 'za uvid', href: `#/print/dnevnik/${prosli}?uvid=1` } },
        { naziv: `Mjesečni izvještaj o radu – ${nazivMj(prosli)}`, opis: 'Detaljno: šta je urađeno, kako, korist, zapažanja, plan + sati po područjima.', stanje: prijeDolaska ? 'prije tvog dolaska' : `${unosaMj(prosli)} unosa`, ok: prijeDolaska || unosaMj(prosli) > 0, print: `#/print/detaljno/${prosli}-01/${zadnjiDan(prosli)}`, dodatno: { naziv: 'uredi', href: `#/izvjestaj?od=${prosli}-01&do=${zadnjiDan(prosli)}` } },
        { naziv: `Dnevnik rada – ${nazivMj(ovaj)} (do danas)`, opis: 'Tekući mjesec, za provjeru i dopunu.', stanje: `${unosaMj(ovaj)} unosa`, ok: true, print: `#/print/dnevnik/${ovaj}?do=${danas}`, dodatno: { naziv: 'za uvid', href: `#/print/dnevnik/${ovaj}?do=${danas}&uvid=1` } },
      ],
    },
    {
      naslov: 'Izvještaj o radu za bilo koji period',
      opis: 'Kad direktor ili pedagog traži „šta si radio/la“ – zadnja 3 ili 7 dana, mjesec ili po izboru.',
      redovi: [
        { naziv: 'Zadnjih 7 dana – detaljno', opis: 'Šta, kako, korist, zapažanja i plan; tabela sati i hronologija.', print: `#/print/detaljno/${dodajDane(danas, -6)}/${danas}`, dodatno: { naziv: 'uredi', href: `#/izvjestaj?od=${dodajDane(danas, -6)}&do=${danas}` } },
        { naziv: 'Zadnja 3 dana – detaljno', opis: 'Isto, za kratki period.', print: `#/print/detaljno/${dodajDane(danas, -2)}/${danas}`, dodatno: { naziv: 'uredi', href: `#/izvjestaj?od=${dodajDane(danas, -2)}&do=${danas}` } },
        { naziv: 'Drugi period (od – do) i AI tekst', opis: 'Izaberi datume, po želji neka AI napiše tekući stručni tekst.', print: '#/izvjestaj' },
      ],
    },
    {
      naslov: 'Godišnje',
      opis: 'Zakon USK čl. 62 (godišnji program), Pedagoški standardi čl. 13; izvještaji po metodologiji škole.',
      redovi: [
        { naziv: 'Godišnji program rada psihologa', opis: 'Po 11 područja i 40-satnoj sedmici.', stanje: p.plan.length ? `${p.plan.length} stavki` : 'nije unesen', ok: p.plan.length > 0, print: `#/print/plan/${g}`, dodatno: { naziv: 'uredi', href: `#/plan?godina=${g}` } },
        { naziv: 'Polugodišnji izvještaj o radu', opis: 'Za I polugodište (predaje se do kraja januara).', print: `#/print/izvjestaj/${g}/I` },
        { naziv: 'Godišnji izvještaj o radu', opis: 'Za cijelu školsku godinu (predaje se do sredine jula).', print: `#/print/izvjestaj/${g}/godina` },
        { naziv: 'Evidencija stručnog usavršavanja', opis: 'Zakon USK čl. 119. Uz nju certifikati.', stanje: `${p.aktivnosti.filter((a) => /usavršavanj/i.test(a.vrsta) && odGod(a.datum)).length}`, ok: p.aktivnosti.some((a) => /usavršavanj/i.test(a.vrsta) && odGod(a.datum)), print: `#/print/usavrsavanje/${g}` },
        { naziv: 'Pregled obavezne dokumentacije', opis: 'Tabela s rokovima i osnovom – prva strana registratora.', print: `#/print/dokumentacija/${g}` },
      ],
    },
    {
      naslov: 'Po radnim zadacima (čl. 13. Standarda USK)',
      opis: 'Struktura 40-satne sedmice i evidencija rada za svaki od 11 radnih zadataka psihologa – planirano i realizovano.',
      redovi: [
        { naziv: 'Struktura 40-satne radne sedmice i sedmični raspored', opis: 'Osnov za rješenje o zaduženju; potpisuje i direktor.', stanje: postavke.rasporedNorme ? (raspored.odstupanja.length ? 'raspored odstupa od norme' : 'raspored unesen') : 'zadani raspored', ok: !raspored.odstupanja.length, print: `#/print/norma/${g}`, dodatno: { naziv: 'uredi', href: `#/plan?godina=${g}` } },
        ...PODRUCJA.map((z) => zadatakRed(z.kod, `${z.kod}. ${kratkiNazivZadatka(z.kod)} (${z.sati} h/sed.)`)),
        zadatakRed(0, 'Drugi poslovi po nalogu direktora (čl. 13. st. 3)'),
      ],
    },
    {
      naslov: `Evidencije rada (od ${prikaz(pocetak)})`,
      opis: 'Područja 3, 4, 5, 7 i 8 Pedagoških standarda; dobra praksa školskih psihologa u regionu.',
      redovi: [
        { naziv: 'Zbirna evidencija rada s učenicima', opis: 'Šifra, razred, broj kontakata, razlog, status – bez sadržaja razgovora (za uvid pedagogu).', stanje: `${new Set(p.razgovori.filter((r) => odGod(r.datum)).map((r) => r.sifra)).size} učenika`, ok: true, print: `#/print/uvid-ucenici/${pocetak}/${danas}` },
        { naziv: 'Spisak učenika s teškoćama', opis: 'Zakon USK čl. 23: nalazi (CRIP, Stručno tijelo, komisija) i otvoreni zadaci.', stanje: `${p.ucenici.filter((x) => x.sTeskocama).length}`, ok: p.ucenici.some((x) => x.sTeskocama), print: '#/print/teskoce', dodatno: { naziv: 'uredi', href: '#/teskoce' } },
        evid('pracenje', p.ucenici.filter((x) => x.uPracenju).length),
        evid('roditelji', p.saradnja.filter((s) => odGod(s.datum) && RODITELJ.test(s.ustanovaOsoba)).length + p.razgovori.filter((r) => odGod(r.datum) && /roditelj/i.test(r.vrstaKontakta)).length),
        evid('skola', p.saradnja.filter((s) => odGod(s.datum) && !RODITELJ.test(s.ustanovaOsoba) && SKOLA.test(s.ustanovaOsoba)).length + p.razgovori.filter((r) => odGod(r.datum) && /razrednik|nastavnik/i.test(r.vrstaKontakta)).length),
        evid('institucije', p.saradnja.filter((s) => odGod(s.datum) && !RODITELJ.test(s.ustanovaOsoba) && !SKOLA.test(s.ustanovaOsoba)).length),
        evid('radionice', p.radionice.filter((r) => odGod(r.datum)).length),
        evid('testiranja', p.testiranja.filter((t) => odGod(t.datum)).length),
        evid('nasilje', p.obrasci.filter((o) => odGod(o.datum) && (o.vrsta === 'nasilje' || o.vrsta === 'zapisnik-postupanje')).length + p.razgovori.filter((r) => odGod(r.datum) && /nasilj/i.test(r.razlog)).length),
      ],
    },
    {
      naslov: 'Dosijei, zapisnici i obrasci',
      opis: 'Povjerljivo – čuva se pod ključem; na uvid samo ono što je potrebno.',
      redovi: [
        { naziv: 'Karton (dosije) učenika', opis: 'Sve o učeniku na jednom mjestu, uključujući svako spominjanje u drugim zapisima. Učenici → karton → Preuzmi karton.', stanje: `${p.ucenici.filter((x) => x.uPracenju).length} u praćenju`, ok: true, print: '#/ucenici?filter=pracenje' },
        { naziv: 'Zapisnici, službene bilješke, saglasnosti, mišljenja', opis: 'Arhiva popunjenih obrazaca i novi obrazac.', stanje: `${p.obrasci.filter((o) => odGod(o.datum)).length}`, ok: true, print: '#/dokumentacija?tab=obrasci' },
        { naziv: 'Spiskovi odjeljenja s razrednicima', opis: 'Za identifikaciju, radionice i sociometriju.', print: '#/print/spiskovi' },
      ],
    },
  ];

  const hitno = kon ? sljedeceObaveze(kon.stanje, 3) : [];

  return (
    <>
      {hitno.length > 0 && (
        <section className="kartica fascikla-hitno">
          <h2 style={{ marginTop: 0 }}>⏰ Sada ti treba</h2>
          <ul className="lista">
            {hitno.map((o) => (
              <li key={o.id}>
                <a className="stavka" href={`#${o.link ?? '/dokumentacija?tab=spremnost'}`}>
                  <span className={`vrsta ${o.kasni ? 'kasni' : 'aktivnost'}`} aria-hidden />
                  <span className="glavno"><span className="red1">{o.def.naziv}</span><span className="red2">{o.kasni ? `kasni – rok bio ${prikaz(o.rok)}` : `rok ${prikaz(o.rok)}`}</span></span>
                  <Ikona ime="desno" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="red-dugmadi" style={{ marginBottom: 12 }}>
        <a className="dugme primarno" href="#/uvid"><Ikona ime="print" /> Za uvid pedagogu</a>
        <a className="dugme" href="#/statistika"><Ikona ime="statistika" /> Statistika i Excel</a>
      </div>
      {grupe.map((gr) => (
        <section key={gr.naslov}>
          <div className="naslov-sekcije"><h2>{gr.naslov}</h2></div>
          <p className="malo blijedo fascikla-opis">{gr.opis}</p>
          <ul className="kontrolna fascikla">
            {gr.redovi.map((r) => (
              <li key={r.naziv} className={r.ok === false ? 'kasni' : ''}>
                <a className="rastegni fascikla-link" href={r.print}>
                  <strong>{r.naziv}</strong>
                  <div className="malo blijedo">{r.opis}</div>
                  {r.stanje && <div className="malo" style={{ marginTop: 4 }}><span className={`oznaka ${r.ok === false ? 'narandzasta' : 'zelena'}`}>{r.stanje}</span></div>}
                </a>
                {r.dodatno && <a className="chip mali" href={r.dodatno.href}>{r.dodatno.naziv}</a>}
                <a className="ikona-dugme" href={r.print} aria-label={`Otvori: ${r.naziv}`}><Ikona ime={r.print.startsWith('#/print/') ? 'print' : 'desno'} /></a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="malo blijedo">Osnov: Pedagoški standardi i normativi USK (Sl. glasnik USK 20/2024) čl. 13 – područje 3 „Psihološka dokumentacija“ i 40-satna sedmica; Zakon o osnovnom odgoju i obrazovanju USK čl. 62, 119 i 130. Pravilnik ministra o dokumentaciji nije javno objavljen; pravilnici o dokumentaciji drugih kantona ne propisuju posebno dokumentaciju psihologa, pa su evidencije složene po praksi školskih psihologa u regionu (dnevnik rada, plan, evidencije rada po područjima, dosije/karton učenika). Ako škola ima svoje obrasce, koristi njih.</p>
    </>
  );
}
