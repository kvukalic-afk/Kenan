import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { obrisiUcenika, postaviUPracenju, sacuvajUcenika } from '../db/repo';
import { Ikona } from '../components/Ikona';
import { Avatar } from '../components/Avatar';
import { spolIzImena } from '../lib/veze';
import { Modal, Polje, Potvrda, Prazno, Prekidac, SifraPolje } from '../components/Polja';
import { RedStavke, StatusOznaka, Zaglavlje, type StavkaVremena } from '../components/Okvir';
import { useToast } from '../components/Toast';
import { AnalizaModal } from '../components/AnalizaModal';
import { RedTestiranja } from './Instrumenti';
import { NAZIV_ZAPISA, spominjanja, sviZapisi, type Spominjanje } from '../lib/zapisi';
import { ucitajSvePodatke } from '../lib/podaci';
import { REZIMI, sastaviIzvore, type RezimAnalize } from '../lib/analiza';
import { prikaz } from '../lib/datum';
import { idi } from '../lib/router';
import { jeIspravnaSifra } from '../lib/sifra';
import { zadnjiRazgovorPoUceniku } from '../lib/zakazano';
import { sumnjiveBiljeske } from '../lib/provjeraBiljeski';
import { imaKljuc } from '../lib/ai';
import { obradiBiljesku } from '../lib/autoObrada';
import { punoIme, STATUSI_UCENIKA, type BrzaBiljeska, type StatusUcenika, type Ucenik } from '../types';

export function Karton({ sifra }: { sifra: string }) {
  const toast = useToast();
  const [uredi, setUredi] = useState(false);
  const [aiPregled, setAiPregled] = useState<RezimAnalize | null>(null);
  const [provjera, setProvjera] = useState(false);
  const podaci = useLiveQuery(async () => {
    const [ucenik, razredi, sve] = await Promise.all([
      db.ucenici.where('sifra').equals(sifra).first(),
      db.razredi.toArray(),
      ucitajSvePodatke(),
    ]);
    const razgovori = sve.razgovori.filter((r) => r.sifra === sifra);
    const saradnja = sve.saradnja.filter((s) => s.sifra === sifra);
    const radionice = sve.radionice.filter((r) => (r.ucenicizaPracenje ?? []).includes(sifra));
    const biljeske = sve.brzeBiljeske.filter((b) => b.sifra === sifra);
    const analize = sve.analize.filter((a) => a.sifra === sifra);
    const testiranja = sve.testiranja.filter((t) => t.sifra === sifra);
    const razrednik = razredi.find((r) => r.razred === ucenik?.razred)?.razrednik ?? '';
    testiranja.sort((a, b) => b.datum.localeCompare(a.datum) || b.createdAt.localeCompare(a.createdAt));
    // sve ostalo gdje se učenik pojavljuje: obrasci, sociometrija i spominjanje u tekstu drugih zapisa
    const vec = new Set<string>([
      ...razgovori.map((x) => `razgovor:${x.id}`), ...saradnja.map((x) => `saradnja:${x.id}`), ...radionice.map((x) => `radionica:${x.id}`),
      ...biljeske.map((x) => `biljeska:${x.id}`), ...analize.map((x) => `analiza:${x.id}`), ...testiranja.map((x) => `testiranje:${x.id}`),
    ]);
    const spomenut = ucenik ? spominjanja(ucenik, sviZapisi(sve), vec) : [];
    return { ucenik, razgovori, saradnja, radionice, razrednik, biljeske, analize, testiranja, spomenut };
  }, [sifra]);

  if (!podaci) return <Zaglavlje naslov={sifra} nazadNa="/ucenici" />;
  const { ucenik } = podaci;
  if (!ucenik) {
    return (
      <>
        <Zaglavlje naslov={sifra} nazadNa="/ucenici" />
        <main className="sadrzaj"><Prazno>Učenik sa šifrom {sifra} ne postoji.</Prazno></main>
      </>
    );
  }

  const linija: (StavkaVremena | { vrsta: 'biljeska'; z: BrzaBiljeska } | { vrsta: 'spomen'; z: { id: string; datum: string; createdAt: string }; s: Spominjanje })[] = [
    ...podaci.spomenut.map((s) => ({ vrsta: 'spomen' as const, z: { id: s.zapis.kljuc, datum: s.zapis.datum, createdAt: s.zapis.createdAt }, s })),
    ...podaci.biljeske.map((z) => ({ vrsta: 'biljeska' as const, z })),
    ...podaci.razgovori.map((z) => ({ vrsta: 'razgovor' as const, z })),
    ...podaci.saradnja.map((z) => ({ vrsta: 'saradnja' as const, z })),
    ...podaci.radionice.map((z) => ({ vrsta: 'radionica' as const, z })),
  ].sort((a, b) => b.z.datum.localeCompare(a.z.datum) || b.z.createdAt.localeCompare(a.z.createdAt));
  const zadnji = zadnjiRazgovorPoUceniku(podaci.razgovori).get(sifra);

  return (
    <>
      <Zaglavlje naslov="Karton učenika" nazadNa="/ucenici" />
      <main className="sadrzaj siroko-desktop">
        <div className="karton-raspored">
        <div className="karton-lijevo">
        <section className="kartica karton-kartica">
          <div className="karton-vrh">
            <Avatar u={ucenik} velicina="veliki" />
            <div className="karton-id">
              <div className="ime-krupno">{punoIme(ucenik) || ucenik.sifra}</div>
              <div className="karton-zaglavlje">
                {punoIme(ucenik) && <span className="oznaka">{ucenik.sifra}</span>}
                <span><span className="blijedo">Razred</span> <strong>{ucenik.razred || '–'}</strong></span>
                {podaci.razrednik && <span><span className="blijedo">Razrednik</span> <strong>{podaci.razrednik}</strong></span>}
              </div>
              <div className="karton-zaglavlje">
                <span className={`oznaka ${ucenik.status === 'Aktivan' ? 'zelena' : ''}`}>{ucenik.status}</span>
                {zadnji && <StatusOznaka status={zadnji.statusSlucaja} />}
              </div>
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <Prekidac labela="U praćenju" vrijednost={ucenik.uPracenju} onChange={async (v) => { await postaviUPracenju(ucenik.id, v); toast(v ? 'Učenik je u praćenju ✓' : 'Uklonjen iz praćenja ✓'); }} />
          </div>
          {ucenik.napomena && <p className="blok-teksta" style={{ marginTop: 8 }}>{ucenik.napomena}</p>}
          <div className="karton-akcije">
            <a className="dugme primarno siroko" href={`#/novi/razgovor?sifra=${encodeURIComponent(sifra)}`}><Ikona ime="razgovor" /> Novi razgovor</a>
            <a className="dugme" href={`#/biljeske?sifra=${encodeURIComponent(sifra)}`}><Ikona ime="uredi" /> Bilješka</a>
            <a className="dugme" href={`#/novi/saradnja?sifra=${encodeURIComponent(sifra)}`}><Ikona ime="saradnja" /> Saradnja</a>
            <button type="button" className="dugme" onClick={() => setUredi(true)}><Ikona ime="uredi" /> Uredi</button>
            <a className="dugme" href={`#/print/karton/${encodeURIComponent(sifra)}`}><Ikona ime="print" /> Print</a>
          </div>
          {(() => { const n = sumnjiveBiljeske(podaci.biljeske, ucenik).length; return n > 0 && (
            <button type="button" className="upozorenje-traka" style={{ marginTop: 12, width: '100%', textAlign: 'left', cursor: 'pointer', padding: '12px 14px', borderRadius: 14, border: '1px solid var(--narandzasta)', background: 'rgba(255,159,28,.1)', font: 'inherit' }} onClick={() => setProvjera(true)}>
              🧹 <b>{n} {n === 1 ? 'bilješka ne spominje' : 'bilješki ne spominje'} ovog učenika</b> – vjerovatno pogrešno svrstane. Dodirni da provjeriš i razvrstaš.
            </button>); })()}
          <div className="karton-ai" role="group" aria-label="AI alati za učenika">
            <button type="button" onClick={() => setAiPregled('priprema')}><span className="em">🗣</span>Priprema za razgovor</button>
            <button type="button" onClick={() => setAiPregled('teskoce')}><span className="em">🧩</span>Procjena teškoća</button>
            <button type="button" disabled={!podaci.razgovori.length && !podaci.biljeske.length && !podaci.saradnja.length} onClick={() => setAiPregled('pregled')}><span className="em">🧠</span>Pregled zapisa</button>
          </div>
          {ucenik.razred && <a className="chip mali" href={`#/raspored?odjeljenje=${encodeURIComponent(ucenik.razred)}`} style={{ marginTop: 10, display: 'inline-flex', marginRight: 6 }}>🗓 Raspored {ucenik.razred}</a>}
          <div className="karton-obrasci">
            <span className="malo blijedo">Obrasci:</span>
            <a className="chip" href={`#/obrazac/izvjestaj-roditelji?sifra=${encodeURIComponent(sifra)}`}>Izvještaj za roditelje</a>
            <a className="chip" href={`#/obrazac/misljenje?sifra=${encodeURIComponent(sifra)}`}>Mišljenje</a>
            <a className="chip" href={`#/obrazac/saglasnost?sifra=${encodeURIComponent(sifra)}`}>Saglasnost</a>
            <a className="chip" href={`#/obrazac/poziv?sifra=${encodeURIComponent(sifra)}`}>Poziv roditelju</a>
            <a className="chip" href={`#/obrazac/plan-podrske?sifra=${encodeURIComponent(sifra)}`}>Plan podrške</a>
            <a className="chip" href={`#/obrazac/sluzbena-biljeska?sifra=${encodeURIComponent(sifra)}`}>Službena bilješka</a>
          </div>
          {ucenik.sTeskocama ? (
            <a className="karton-instr" href={`#/teskoce?sifra=${encodeURIComponent(sifra)}`} style={{ borderColor: 'var(--narandzasta)' }}>
              <span aria-hidden>🧩</span>
              <span className="rastegni"><strong>Učenik s teškoćama</strong><span>{ucenik.teskoce || 'nalaz nije upisan'}{ucenik.teskoceZadatak ? ` · ⏳ ${ucenik.teskoceZadatak}` : ''}</span></span>
              <Ikona ime="uredi" />
            </a>
          ) : <a className="chip mali" href={`#/teskoce?sifra=${encodeURIComponent(sifra)}`} style={{ marginTop: 10, display: 'inline-flex' }}>+ Učenik s teškoćama</a>}
          <a className="karton-instr" href={`#/instrumenti?sifra=${encodeURIComponent(sifra)}`}>
            <span aria-hidden>🧪</span>
            <span className="rastegni"><strong>Primijeni instrument</strong><span>upitnik, skala, bodovanje – rezultat ide u karton</span></span>
            <Ikona ime="desno" />
          </a>
        </section>
        </div>

        <div className="karton-desno">
        {podaci.testiranja.length > 0 && (
          <>
            <div className="naslov-sekcije"><h2>Instrumenti</h2><span className="blijedo malo">{podaci.testiranja.length}</span></div>
            <ul className="lista">{podaci.testiranja.map((t) => <RedTestiranja key={t.id} t={t} imeZa={(s) => s} prikaziUcenika={false} />)}</ul>
          </>
        )}

        {podaci.analize.length > 0 && (
          <>
            <div className="naslov-sekcije"><h2>Analize</h2></div>
            <ul className="lista">
              {podaci.analize.map((a) => (
                <li key={a.id}><a className="stavka" href={`#/analiza/${a.id}`}><span className="vrsta analiza" aria-hidden /><span className="glavno"><span className="red1">{a.naslov}</span><span className="red2">{a.brojIzvora} zapisa</span></span><span className="desno broj">{prikaz(a.datum)}</span></a></li>
              ))}
            </ul>
          </>
        )}

        <div className="naslov-sekcije">
          <h2>Vremenska linija</h2>
          <span className="blijedo malo">{podaci.razgovori.length} razg. · {podaci.saradnja.length} sar. · {podaci.radionice.length} rad.{podaci.spomenut.length ? ` · ${podaci.spomenut.length} drugo` : ''}</span>
        </div>
        {linija.length === 0 ? (
          <Prazno>Još nema zapisa za ovog učenika. Dodaj prvi razgovor dugmetom „+ Razgovor“.</Prazno>
        ) : (
          <ul className="vremenska-linija">
            {linija.map((s) => (
              <li key={s.z.id}>
                {s.vrsta === 'spomen' ? (
                  <a className="stavka" href={s.s.zapis.href}>
                    <span className={`vrsta ${s.s.nacin === 'tekst' ? 'spomen' : 'instrument'}`} aria-hidden />
                    <span className="glavno">
                      <span className="red1">
                        <span className={`oznaka ${s.s.nacin === 'tekst' ? 'spomen' : 'instrument'}`}>{s.s.nacin === 'tekst' ? 'Spomenut/a' : NAZIV_ZAPISA[s.s.zapis.vrsta]}</span>
                        {s.s.nacin === 'tekst' ? `${NAZIV_ZAPISA[s.s.zapis.vrsta]}${s.s.zapis.sifre[0] ? ` – ${s.s.zapis.sifre[0]}` : ''}: ${s.s.zapis.naslov}` : s.s.zapis.naslov}
                      </span>
                      <span className="red2">{s.s.opis}</span>
                    </span>
                    <span className="desno broj">{prikaz(s.z.datum)}</span>
                  </a>
                ) : s.vrsta === 'biljeska' ? (
                  <a className="stavka" href="#/biljeske">
                    <span className="vrsta biljeska" aria-hidden />
                    <span className="glavno">
                      <span className="red1"><span className="oznaka biljeska">Bilješka</span>{s.z.kategorija ?? ''}</span>
                      <span className="red2">{s.z.sroceno || s.z.tekst}</span>
                    </span>
                    <span className="desno broj">{prikaz(s.z.datum)}</span>
                  </a>
                ) : <RedStavke s={s} prikaziSifru={false} />}
              </li>
            ))}
          </ul>
        )}
        </div>
        </div>
      </main>
      {uredi && <UrediUcenika ucenik={ucenik} onZatvori={() => setUredi(false)} />}
      {provjera && <ProvjeraBiljeski lista={sumnjiveBiljeske(podaci.biljeske, ucenik)} sifra={sifra} onZatvori={() => setProvjera(false)} />}
      {aiPregled && (() => {
        const { tekst, broj } = sastaviIzvore({ biljeske: podaci.biljeske, razgovori: podaci.razgovori, saradnja: podaci.saradnja });
        const opseg = aiPregled === 'pregled' ? `svi zapisi o učeniku ${sifra}` : `${sifra}, razred ${ucenik.razred}`;
        return <AnalizaModal rezim={aiPregled} naslov={`${REZIMI[aiPregled].naslov} – ${sifra}`} opseg={opseg} sifra={sifra} izvorniTekst={tekst} brojIzvora={broj} onZatvori={() => setAiPregled(null)} />;
      })()}
    </>
  );
}

function UrediUcenika({ ucenik, onZatvori }: { ucenik: Ucenik; onZatvori: () => void }) {
  const toast = useToast();
  const sviUcenici = useLiveQuery(() => db.ucenici.toArray(), []) ?? [];
  const [p, setP] = useState(ucenik);
  const [greska, setGreska] = useState('');
  const [brisanje, setBrisanje] = useState(false);

  const sacuvaj = async () => {
    if (!jeIspravnaSifra(p.sifra)) return setGreska('Upiši ispravnu šifru.');
    if (p.sifra !== ucenik.sifra && sviUcenici.some((u) => u.sifra === p.sifra)) return setGreska('Ta šifra je već zauzeta.');
    try {
      await sacuvajUcenika({ ...p, ime: (p.ime ?? '').trim(), prezime: (p.prezime ?? '').trim() });
    } catch (e) {
      return setGreska(e instanceof Error && e.name === 'ConstraintError' ? 'Ta šifra je već zauzeta.' : 'Snimanje nije uspjelo. Pokušaj ponovo.');
    }
    toast('Sačuvano ✓');
    onZatvori();
    if (p.sifra !== ucenik.sifra) idi(`/ucenici/${encodeURIComponent(p.sifra)}`, true);
  };

  return (
    <Modal naslov="Uredi učenika" onZatvori={onZatvori}>
      <form onSubmit={(e) => { e.preventDefault(); void sacuvaj(); }}>
        <div className="dva-stupca">
          <Polje labela="Ime" id="u-ime">
            <input id="u-ime" type="text" value={p.ime ?? ''} autoCapitalize="words" onChange={(e) => setP({ ...p, ime: e.target.value })} />
          </Polje>
          <Polje labela="Prezime" id="u-prezime">
            <input id="u-prezime" type="text" value={p.prezime ?? ''} autoCapitalize="words" onChange={(e) => setP({ ...p, prezime: e.target.value })} />
          </Polje>
        </div>
        <SifraPolje labela="Šifra" samoSifra vrijednost={p.sifra} onChange={(s) => { setP({ ...p, sifra: s }); setGreska(''); }} ucenici={[]} obavezno greska={greska} />
        {p.sifra !== ucenik.sifra && <p className="malo blijedo">Promjena šifre se prenosi na sve razgovore, saradnju i radionice ovog učenika.</p>}
        <Polje labela="Razred" id="u-razred">
          <input id="u-razred" type="text" value={p.razred} onChange={(e) => setP({ ...p, razred: e.target.value })} />
        </Polje>
        <Polje labela="Spol" id="u-spol" pomoc="Pomaže da AI prepozna „učenicu kojoj je … razrednica“. Automatski se zaključuje iz imena.">
          <select id="u-spol" value={p.spol ?? ''} onChange={(e) => setP({ ...p, spol: e.target.value as Ucenik['spol'] })}>
            <option value="">Automatski ({spolIzImena(p.ime) === 'Ž' ? 'ženski' : spolIzImena(p.ime) === 'M' ? 'muški' : '?'})</option>
            <option value="Ž">Ženski</option>
            <option value="M">Muški</option>
          </select>
        </Polje>
        <Polje labela="Status" id="u-status">
          <select id="u-status" value={p.status} onChange={(e) => setP({ ...p, status: e.target.value as StatusUcenika })}>
            {STATUSI_UCENIKA.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Polje>
        <Polje labela="Napomena" id="u-nap">
          <textarea id="u-nap" rows={3} value={p.napomena} onChange={(e) => setP({ ...p, napomena: e.target.value })} style={{ overflow: 'auto' }} />
        </Polje>
        <div className="red-dugmadi">
          <button type="button" className="dugme opasno" onClick={() => setBrisanje(true)}><Ikona ime="obrisi" /> Obriši učenika</button>
          <button type="button" className="dugme" onClick={onZatvori}>Odustani</button>
          <button type="submit" className="dugme primarno">Sačuvaj</button>
        </div>
      </form>
      {brisanje && (
        <Potvrda naslov="Obrisati učenika?" opasno potvrdi="Obriši"
          tekst={<p>Biće obrisan učenik <strong>{punoIme(ucenik) || ucenik.sifra}</strong> ({ucenik.sifra}) i svi njegovi razgovori i rezultati instrumenata. Kontakti saradnje ostaju, ali bez šifre. Ovo se ne može poništiti.</p>}
          onOdustani={() => setBrisanje(false)}
          onPotvrdi={async () => { await obrisiUcenika(ucenik); toast('Učenik obrisan'); onZatvori(); idi('/ucenici', true); }} />
      )}
    </Modal>
  );
}

function ProvjeraBiljeski({ lista, sifra, onZatvori }: { lista: BrzaBiljeska[]; sifra: string; onZatvori: () => void }) {
  const toast = useToast();
  const [oznacene, setOznacene] = useState<Set<string>>(() => new Set(lista.map((b) => b.id)));
  const [radi, setRadi] = useState('');
  const prekidac = (id: string) => setOznacene((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const razvrstaj = async () => {
    const ids = lista.filter((b) => oznacene.has(b.id)).map((b) => b.id);
    if (!ids.length) return;
    const t = new Date().toISOString();
    await db.transaction('rw', db.brzeBiljeske, async () => { for (const id of ids) await db.brzeBiljeske.update(id, { sifra: '', updatedAt: t }); });
    if (imaKljuc()) {
      let k = 0;
      for (const id of ids) {
        setRadi(`🤖 AI ponovo razvrstava ${++k}/${ids.length}…`);
        try { await obradiBiljesku(id, { zadrziTekst: true }); } catch { /* ostaje bez učenika */ }
      }
    }
    toast(`✓ ${ids.length} ${ids.length === 1 ? 'bilješka uklonjena' : 'bilješki uklonjeno'} iz kartona ${sifra}${imaKljuc() ? ' i ponovo razvrstano' : ''}`);
    onZatvori();
  };
  return (
    <Modal naslov={`Provjera bilješki – ${sifra}`} onZatvori={onZatvori}>
      <p style={{ marginTop: 0 }}>Ove bilješke su u kartonu <b>{sifra}</b>, ali u njihovom tekstu taj učenik nije spomenut ni imenom ni šifrom. Označene će biti uklonjene iz ovog kartona{imaKljuc() ? ', a AI će ih ponovo razvrstati (kod drugog učenika samo ako je on spomenut u tekstu)' : ' i ostati u Bilješkama bez učenika'}. Ništa se ne briše.</p>
      <div style={{ display: 'grid', gap: 8, maxHeight: '50vh', overflow: 'auto', margin: '12px 0' }}>
        {lista.map((b) => (
          <label key={b.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: 10, borderRadius: 12, border: '1px solid var(--linija, #ddd)', cursor: 'pointer' }}>
            <input type="checkbox" checked={oznacene.has(b.id)} onChange={() => prekidac(b.id)} style={{ marginTop: 4 }} />
            <span><b>{prikaz(b.datum)}</b>{b.kategorija ? ` · ${b.kategorija}` : ''}<br /><span style={{ opacity: .8 }}>{b.tekst.length > 180 ? `${b.tekst.slice(0, 180)}…` : b.tekst}</span></span>
          </label>
        ))}
      </div>
      {radi ? <p><b>{radi}</b></p> : (
        <div className="red-dugmadi">
          <button type="button" className="dugme primarno" disabled={!oznacene.size} onClick={razvrstaj}>🧹 Razvrstaj označene ({oznacene.size})</button>
          <button type="button" className="dugme" onClick={onZatvori}>Odustani</button>
        </div>
      )}
    </Modal>
  );
}
