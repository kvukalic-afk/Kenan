import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { Zaglavlje } from '../components/Okvir';
import { Prekidac } from '../components/Polja';
import { useToast } from '../components/Toast';
import { imaKljuc } from '../lib/ai';
import { prikaz } from '../lib/datum';
import { analizirajPodatke, ukupnoProblema, type PlanPopravke } from '../lib/popravka';
import { kljucGrupe, ponistiPopravku, primijeniPopravku, zadnjaPopravka, type IzborPopravke } from '../db/popravka';
import { punoIme, type Ucenik } from '../types';

async function ucitajPlan(): Promise<{ plan: PlanPopravke; ucenici: Ucenik[] }> {
  const [ucenici, biljeske, razgovori, saradnja, testiranja, razredi] = await Promise.all([
    db.ucenici.toArray(), db.brzeBiljeske.toArray(), db.razgovori.toArray(), db.saradnja.toArray(), db.testiranja.toArray(), db.razredi.toArray(),
  ]);
  return { plan: analizirajPodatke({ ucenici, biljeske, razgovori, saradnja, testiranja, razredi }), ucenici };
}

/** Broj pronađenih problema (za obavijest na početnoj) – osvježava se kad se podaci promijene. */
export function useBrojProblema(): number {
  return useLiveQuery(() => ucitajPlan().then(({ plan }) => ukupnoProblema(plan)).catch(() => 0), []) ?? 0;
}

const sviId = <T,>(l: { zapis: T & { id: string } }[]) => new Set(l.map((x) => x.zapis.id));

function pocetniIzbor(p: PlanPopravke): IzborPopravke {
  return {
    duplikati: Object.fromEntries(p.duplikati.map((g) => [kljucGrupe(g), g.pravi])),
    lazni: new Set(p.lazni.filter((x) => x.zapisa === 0).map((x) => x.u.sifra)),
    biljeskeSkini: sviId(p.biljeskeSkini),
    biljeskeDodijeli: sviId(p.biljeskeDodijeli),
    razgovori: sviId(p.razgovori),
    saradnja: sviId(p.saradnja),
    odjeljenja: true,
    ai: imaKljuc(),
  };
}

export function Popravka() {
  const toast = useToast();
  const [podaci, setPodaci] = useState<{ plan: PlanPopravke; ucenici: Ucenik[] } | null>(null);
  const [izbor, setIzbor] = useState<IzborPopravke | null>(null);
  const [radi, setRadi] = useState('');
  const [rezultat, setRezultat] = useState<{ promijenjeno: number; ai: number; aiGreske: number } | null>(null);
  const [zadnja, setZadnja] = useState(zadnjaPopravka());

  const ucitaj = () => ucitajPlan().then((d) => { setPodaci(d); setIzbor(pocetniIzbor(d.plan)); });
  useEffect(() => { void ucitaj(); }, []);

  const poSifri = useMemo(() => new Map((podaci?.ucenici ?? []).map((u) => [u.sifra, u])), [podaci]);
  const ko = (s: string) => {
    if (!s) return 'bez učenika';
    const u = poSifri.get(s);
    return u ? `${s} · ${punoIme(u) || '(bez imena)'}${u.razred ? `, ${u.razred}` : ''}` : `${s} (ne postoji)`;
  };

  if (!podaci || !izbor) {
    return (<><Zaglavlje naslov="Popravi i razvrstaj sve" nazadNa="/" /><main className="sadrzaj"><div className="ucitavanje-kartica"><span className="spiner" aria-hidden /> Pregledam sve zapise…</div></main></>);
  }
  const { plan } = podaci;
  const ukupno = ukupnoProblema(plan);
  const oznaceno = Object.values(izbor.duplikati).filter(Boolean).length + izbor.lazni.size + izbor.biljeskeSkini.size + izbor.biljeskeDodijeli.size + izbor.razgovori.size + izbor.saradnja.size;
  const prebaci = (polje: 'biljeskeSkini' | 'biljeskeDodijeli' | 'razgovori' | 'saradnja' | 'lazni', id: string) =>
    setIzbor((iz) => { if (!iz) return iz; const n = new Set(iz[polje]); if (n.has(id)) n.delete(id); else n.add(id); return { ...iz, [polje]: n }; });
  const sve = (polje: 'biljeskeSkini' | 'biljeskeDodijeli' | 'razgovori' | 'saradnja', ids: string[], da: boolean) =>
    setIzbor((iz) => (iz ? { ...iz, [polje]: da ? new Set(ids) : new Set() } : iz));

  const pokreni = async () => {
    if (!confirm('Pokrenuti popravku označenog? Sve izmjene se pamte i mogu se poništiti jednim dugmetom.')) return;
    setRadi('Počinjem…');
    try {
      const r = await primijeniPopravku(plan, izbor, setRadi);
      setRezultat(r);
      setZadnja(zadnjaPopravka());
      toast('✓ Popravka završena');
      await ucitaj();
    } catch (e) {
      toast(`Greška: ${(e as Error).message}`);
    } finally { setRadi(''); }
  };
  const ponisti = async () => {
    if (!confirm('Vratiti sve kako je bilo prije zadnje popravke?')) return;
    setRadi('Vraćam…');
    const n = await ponistiPopravku();
    setRadi(''); setZadnja(null); setRezultat(null);
    toast(`↩ Vraćeno ${n} izmjena`);
    await ucitaj();
  };

  const Stavka = ({ polje, id, naslov, opis, desno }: { polje: 'biljeskeSkini' | 'biljeskeDodijeli' | 'razgovori' | 'saradnja' | 'lazni'; id: string; naslov: string; opis: string; desno: string }) => (
    <label className="pop-stavka">
      <input type="checkbox" checked={izbor[polje].has(id)} onChange={() => prebaci(polje, id)} />
      <span className="pop-tijelo">
        <span className="pop-naslov">{naslov}</span>
        {opis && <span className="pop-opis">{opis}</span>}
        <span className="pop-smjer">{desno}</span>
      </span>
    </label>
  );
  const Sekcija = ({ naslov, opis, ikona, broj, polje, ids, children }: { naslov: string; opis: string; ikona: string; broj: number; polje?: 'biljeskeSkini' | 'biljeskeDodijeli' | 'razgovori' | 'saradnja'; ids?: string[]; children: React.ReactNode }) => broj === 0 ? null : (
    <details className="pop-sekcija" open>
      <summary><span className="pop-ikona" aria-hidden>{ikona}</span><span className="rastegni"><strong>{naslov}</strong><span className="blijedo malo">{opis}</span></span><span className="pop-broj">{broj}</span></summary>
      {polje && ids && ids.length > 3 && (
        <div className="pop-alati"><button type="button" className="chip mali" onClick={() => sve(polje, ids, true)}>Označi sve</button><button type="button" className="chip mali" onClick={() => sve(polje, ids, false)}>Ništa</button></div>
      )}
      <div className="pop-lista">{children}</div>
    </details>
  );
  const kratko = (t: string, n = 140) => (t.length > n ? `${t.slice(0, n)}…` : t);

  return (
    <>
      <Zaglavlje naslov="Popravi i razvrstaj sve" nazadNa="/" />
      <main className="sadrzaj">
        <section className="pop-hero">
          <div className="pop-hero-ikona" aria-hidden>🛠</div>
          <div>
            <h2>{ukupno ? `Pronađeno ${ukupno} ${ukupno === 1 ? 'problem' : ukupno < 5 ? 'problema' : 'problema'}` : 'Sve je uredno'}</h2>
            <p>Pregledao sam sve učenike, bilješke, razgovore i saradnju. Imena se prepoznaju i kad su pisana bez kvačica i u padežu. Ništa se ne briše, a sve izmjene se mogu poništiti.</p>
          </div>
        </section>

        {zadnja && !radi && (
          <div className="info-traka pop-ponisti"><span>↩ Zadnja popravka: {prikaz(zadnja.vrijeme.slice(0, 10))} ({zadnja.broj} izmjena).</span><button type="button" className="dugme" onClick={() => void ponisti()}>Poništi</button></div>
        )}
        {rezultat && (
          <div className="pop-uspjeh">✓ Promijenjeno {rezultat.promijenjeno} {rezultat.ai ? `· AI ponovo razvrstao ${rezultat.ai} bilješki` : ''}{rezultat.aiGreske ? ` · AI nije uspio kod ${rezultat.aiGreske} (provjeri internet / ključ)` : ''}</div>
        )}

        <Sekcija naslov="Isti učenik upisan više puta" opis="Spajam u pravog učenika – svi zapisi prelaze na njega." ikona="👥" broj={plan.duplikati.length}>
          {plan.duplikati.map((g) => (
            <div key={kljucGrupe(g)} className="pop-stavka pop-grupa">
              <span className="pop-tijelo">
                <span className="pop-naslov">{g.grupa.map((u) => `${u.sifra} (${u.razred || '?'})`).join(' + ')} · {punoIme(g.grupa[0])}</span>
                <label className="pop-opis">Pravi učenik:{' '}
                  <select value={izbor.duplikati[kljucGrupe(g)] ?? ''} onChange={(e) => setIzbor({ ...izbor, duplikati: { ...izbor.duplikati, [kljucGrupe(g)]: e.target.value } })}>
                    <option value="">— ne spajaj —</option>
                    {g.grupa.map((u) => <option key={u.sifra} value={u.sifra}>{u.sifra} · {punoIme(u)} · {u.razred || 'bez razreda'}</option>)}
                  </select>
                </label>
              </span>
            </div>
          ))}
        </Sekcija>

        <Sekcija naslov="Bilješke kod pogrešnog učenika" opis="U tekstu tog učenika nema – premještam na spomenutog ili ostavljam bez učenika." ikona="📝" broj={plan.biljeskeSkini.length} polje="biljeskeSkini" ids={plan.biljeskeSkini.map((x) => x.zapis.id)}>
          {plan.biljeskeSkini.map((x) => <Stavka key={x.zapis.id} polje="biljeskeSkini" id={x.zapis.id} naslov={`${prikaz(x.zapis.datum)}${x.zapis.kategorija ? ` · ${x.zapis.kategorija}` : ''}`} opis={kratko(x.zapis.tekst)} desno={`${ko(x.sa)} → ${ko(x.na)}`} />)}
        </Sekcija>

        <Sekcija naslov="Bilješke bez učenika, a učenik je spomenut" opis="U tekstu je tačno jedan učenik punim imenom ili šifrom." ikona="🔗" broj={plan.biljeskeDodijeli.length} polje="biljeskeDodijeli" ids={plan.biljeskeDodijeli.map((x) => x.zapis.id)}>
          {plan.biljeskeDodijeli.map((x) => <Stavka key={x.zapis.id} polje="biljeskeDodijeli" id={x.zapis.id} naslov={prikaz(x.zapis.datum)} opis={kratko(x.zapis.tekst)} desno={`→ ${ko(x.na)}`} />)}
        </Sekcija>

        <Sekcija naslov="Razgovori kod pogrešnog učenika" opis="U tekstu je spomenut drugi učenik, a ovaj nije." ikona="💬" broj={plan.razgovori.length} polje="razgovori" ids={plan.razgovori.map((x) => x.zapis.id)}>
          {plan.razgovori.map((x) => <Stavka key={x.zapis.id} polje="razgovori" id={x.zapis.id} naslov={`${prikaz(x.zapis.datum)} · ${x.zapis.vrstaKontakta || 'razgovor'}`} opis={kratko(x.zapis.razlog || x.zapis.biljeske)} desno={`${ko(x.sa)} → ${ko(x.na)}`} />)}
        </Sekcija>

        <Sekcija naslov="Saradnja vezana za pogrešnog učenika" opis="Učenik ne postoji ili je u tekstu spomenut drugi." ikona="🤝" broj={plan.saradnja.length} polje="saradnja" ids={plan.saradnja.map((x) => x.zapis.id)}>
          {plan.saradnja.map((x) => <Stavka key={x.zapis.id} polje="saradnja" id={x.zapis.id} naslov={`${prikaz(x.zapis.datum)} · ${x.zapis.ustanovaOsoba || 'saradnja'}`} opis={kratko(x.zapis.razlog)} desno={`${ko(x.sa)} → ${ko(x.na)}`} />)}
        </Sekcija>

        <Sekcija naslov="Lažni učenici" opis="Bez imena ili im je ime obična riječ (npr. „razgovor“). Uklanjam ih, njihove bilješke ostaju." ikona="👻" broj={plan.lazni.length}>
          {plan.lazni.map((x) => x.zapisa > 0
            ? <div key={x.u.sifra} className="pop-stavka"><span className="pop-tijelo"><span className="pop-naslov">{ko(x.u.sifra)}</span><span className="pop-opis">Ima {x.zapisa} razgovora/testiranja – otvori <a href={`#/ucenici/${encodeURIComponent(x.u.sifra)}`}>karton</a> i upiši pravo ime, ili ga spoji u Učenici → 🩺 Provjera.</span></span></div>
            : <Stavka key={x.u.sifra} polje="lazni" id={x.u.sifra} naslov={ko(x.u.sifra)} opis="Nema razgovora ni testiranja." desno="→ ukloni (bilješke ostaju)" />)}
        </Sekcija>

        <Sekcija naslov="Zapisi za šifru koja ne postoji" opis="Ne mogu odrediti kome pripadaju – otvori i izaberi učenika ručno." ikona="❓" broj={plan.sirocad.length}>
          {plan.sirocad.map((x) => (
            <a key={x.id} className="pop-stavka" href={x.vrsta === 'Razgovor' ? `#/zapis/razgovor/${x.id}` : `#/instrumenti`}>
              <span className="pop-tijelo"><span className="pop-naslov">{x.vrsta} · {prikaz(x.datum)} · {x.sifra}</span><span className="pop-opis">{kratko(x.opis, 90)}</span></span>
            </a>
          ))}
        </Sekcija>

        <section className="pop-opcije">
          <h3>Na kraju</h3>
          <Prekidac labela={`Dopuni odjeljenje bilješkama koje imaju učenika (${plan.bezOdjeljenja})`} vrijednost={izbor.odjeljenja} onChange={(v) => setIzbor({ ...izbor, odjeljenja: v })} />
          {imaKljuc()
            ? <Prekidac labela="🤖 AI ponovo pročita i razvrsta SVE bilješke (vrsta, odjeljenje, osobe) – tvoj sročeni tekst ostaje" vrijednost={izbor.ai} onChange={(v) => setIzbor({ ...izbor, ai: v })} />
            : <p className="malo blijedo">AI ključ nije upisan – popravka radi i bez njega (prepoznavanje imena je u aplikaciji). Za AI razvrstavanje upiši ključ u Postavkama.</p>}
        </section>

        <div className="pop-dno">
          {radi
            ? <div className="ucitavanje-kartica"><span className="spiner" aria-hidden /> {radi}</div>
            : <button type="button" className="dugme primarno blok veliko" disabled={!oznaceno && !izbor.ai && !izbor.odjeljenja} onClick={() => void pokreni()}>🛠 Popravi označeno{oznaceno ? ` (${oznaceno})` : ''}{izbor.ai ? ' + AI razvrstavanje' : ''}</button>}
        </div>
      </main>
    </>
  );
}
