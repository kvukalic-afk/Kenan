import { useMemo, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { Ikona } from '../components/Ikona';
import { Zaglavlje } from '../components/Okvir';
import { useToast } from '../components/Toast';
import { danasIso, prikaz } from '../lib/datum';
import { satiTekst } from '../lib/podrucja';
import { usePostavke, useImenik } from '../lib/podaci';
import { napraviRazrjesavac } from '../lib/veze';
import { pregledSedmice } from '../lib/sedmica';
import { tekstOznake } from '../lib/zakazano';
import { obradiSveNeobradjene } from '../lib/autoObrada';
import { imaKljuc } from '../lib/ai';
import { punoIme, type BrzaBiljeska } from '../types';

const isjecak = (b: BrzaBiljeska, n = 90) => {
  const t = (b.sroceno || b.tekst).replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

function Korak({ ikona, naslov, gotovo, opis, children }: { ikona: string; naslov: string; gotovo: boolean; opis?: ReactNode; children?: ReactNode }) {
  return (
    <section className={`kartica sedmica-korak${gotovo ? ' gotovo' : ''}`}>
      <div className="sedmica-glava">
        <span className="sedmica-ik" aria-hidden>{gotovo ? '✓' : ikona}</span>
        <span className="rastegni"><strong>{naslov}</strong>{opis && <span className="malo blijedo" style={{ display: 'block' }}>{opis}</span>}</span>
      </div>
      {!gotovo && children}
    </section>
  );
}

export function Sedmica() {
  const toast = useToast();
  const postavke = usePostavke();
  const { ucenici, razredi, poSifri } = useImenik();
  const [obrada, setObrada] = useState('');
  const podaci = useLiveQuery(async () => {
    const [razgovori, radionice, saradnja, aktivnosti, biljeske] = await Promise.all([
      db.razgovori.toArray(), db.radionice.toArray(), db.saradnja.toArray(), db.aktivnosti.toArray(), db.brzeBiljeske.toArray(),
    ]);
    return { razgovori, radionice, saradnja, aktivnosti, biljeske };
  }, []);
  const rjesavac = useMemo(() => napraviRazrjesavac(ucenici, razredi), [ucenici, razredi]);

  if (!podaci) return <Zaglavlje naslov="Zatvori sedmicu" nazadNa="/" />;

  const danas = danasIso();
  const ps = pregledSedmice({ danas, ulaz: podaci, biljeske: podaci.biljeske, ucenici, rjesavac, zadnjaKopija: postavke.zadnjaKopija });
  const ime = (s: string) => punoIme(poSifri.get(s)) || s;
  const razredOd = (s: string) => poSifri.get(s)?.razred ?? '';
  const sada = () => new Date().toISOString();

  const potvrdi = async (b: BrzaBiljeska) => {
    await db.brzeBiljeske.update(b.id, { sifraZakljucena: false, sifraRucno: true, updatedAt: sada() });
  };
  const potvrdiSve = async () => {
    if (!confirm(`Potvrditi svih ${ps.potvrda.length} veza? Provjeri ih prije – ovo kaže aplikaciji da su učenici tačni.`)) return;
    for (const b of ps.potvrda) await potvrdi(b);
    toast(`Potvrđeno ✓ (${ps.potvrda.length})`);
  };
  const povezi = async (b: BrzaBiljeska, s: string) => {
    await db.brzeBiljeske.update(b.id, { sifra: s, sifraRucno: true, sifraZakljucena: false, razred: b.razred || razredOd(s), updatedAt: sada() });
    toast(`Povezano: ${ime(s)} ✓`);
  };
  const nijeUcenik = async (b: BrzaBiljeska) => {
    // psiholog odlučio: bilješka nije o jednom učeniku – AI i popravka je više ne dodjeljuju
    await db.brzeBiljeske.update(b.id, { sifraRucno: true, sifraZakljucena: false, updatedAt: sada() });
    toast('Ostaje bez učenika ✓');
  };

  const br = ps.brojke;
  const mn = (n: number, jedan: string, dva: string, pet: string) => (n % 10 === 1 && n % 100 !== 11 ? jedan : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? dva : pet);
  const brojke = [
    [br.razgovori, mn(br.razgovori, 'razgovor', 'razgovora', 'razgovora')], [br.radionice, mn(br.radionice, 'radionica', 'radionice', 'radionica')],
    [br.saradnja, mn(br.saradnja, 'saradnja', 'saradnje', 'saradnji')], [br.aktivnosti, mn(br.aktivnosti, 'aktivnost', 'aktivnosti', 'aktivnosti')],
    [br.biljeske, mn(br.biljeske, 'bilješka', 'bilješke', 'bilješki')], [br.ucenika, mn(br.ucenika, 'učenik', 'učenika', 'učenika')],
  ] as const;
  const ukupnoKoraka = 6;
  const gotovo = ukupnoKoraka - ps.ostalo;

  return (
    <>
      <Zaglavlje naslov="Zatvori sedmicu" nazadNa="/" />
      <main className="sadrzaj">
        <section className="kartica sedmica-hero">
          <div className="sedmica-hero-red">
            <div className="sedmica-krug" style={{ ['--udio' as string]: `${Math.round((gotovo / ukupnoKoraka) * 100)}%` }} aria-label={`Sređeno ${gotovo} od ${ukupnoKoraka}`}>
              <span>{ps.ostalo ? `${gotovo}/${ukupnoKoraka}` : '🎉'}</span>
            </div>
            <div className="rastegni">
              <h2 style={{ margin: 0 }}>{ps.ostalo ? `Još ${ps.ostalo} ${mn(ps.ostalo, 'stvar', 'stvari', 'stvari')} do kraja sedmice` : 'Sedmica je zatvorena'}</h2>
              <p className="malo blijedo" style={{ margin: '2px 0 0' }}>{prikaz(ps.od)} – {prikaz(ps.do)} · evidentirano {satiTekst(br.minuta)}</p>
            </div>
          </div>
          <div className="sedmica-brojke">
            {brojke.map(([v, o], i) => <span key={i} className="chip mali"><strong>{v}</strong>&nbsp;{o}</span>)}
          </div>
        </section>

        <Korak ikona="🤖" naslov={ps.neobradjene ? `Neobrađene bilješke: ${ps.neobradjene}` : 'Sve bilješke su obrađene'} gotovo={!ps.neobradjene}
          opis="AI ih sroči, svrsta kod učenika i poveže s ranijim zapisima.">
          <div className="red-dugmadi" style={{ justifyContent: 'flex-start' }}>
            {imaKljuc() && (
              <button type="button" className="dugme primarno malo" disabled={!!obrada} onClick={async () => {
                setObrada('0');
                try { toast(`🤖 Obrađeno: ${await obradiSveNeobradjene((g, u) => setObrada(`${g}/${u}`))}`); } catch (e) { toast(`AI: ${(e as Error).message}`, 'greska'); }
                setObrada('');
              }}>{obrada ? `Obrađujem… ${obrada}` : 'Obradi sve sada'}</button>
            )}
            <a className="dugme malo" href="#/biljeske?filter=neobradjene">Otvori bilješke</a>
          </div>
        </Korak>

        <Korak ikona="🔗" naslov={ps.potvrda.length ? `Potvrdi učenike povezane po tragovima: ${ps.potvrda.length}` : 'Sve veze s učenicima su potvrđene'} gotovo={!ps.potvrda.length}
          opis="Bilješke u kojima učenik nije napisan imenom („učenica kojoj je … razrednica“). Provjeri da je dobar učenik.">
          <ul className="lista sedmica-lista">
            {ps.potvrda.slice(0, 8).map((b) => (
              <li key={b.id}>
                <div className="sedmica-stavka">
                  <span className="rastegni">
                    <strong>{ime(b.sifra)}</strong> <span className="blijedo">{razredOd(b.sifra)} · {prikaz(b.datum)}</span>
                    <span className="malo" style={{ display: 'block' }}>{isjecak(b)}</span>
                    {b.sifraRazlog && <small className="blijedo">{b.sifraRazlog}</small>}
                  </span>
                  <span className="veza-dugmad">
                    <button type="button" className="chip mali" onClick={() => { void potvrdi(b); toast('Potvrđeno ✓'); }}>✓ Tačno</button>
                    <a className="chip mali" href={`#/biljeske?filter=potvrda`}>Promijeni</a>
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {ps.potvrda.length > 1 && <button type="button" className="dugme malo" onClick={() => void potvrdiSve()}>✓ Potvrdi sve ({ps.potvrda.length})</button>}
        </Korak>

        <Korak ikona="🔎" naslov={ps.bezUcenika.length ? `Bilješke bez učenika, a vjerovatno su o nekome: ${ps.bezUcenika.length}` : 'Nema bilješki koje čekaju učenika'} gotovo={!ps.bezUcenika.length}
          opis="Zadnjih 30 dana. Dodirni pravog učenika ili označi da bilješka nije o jednom učeniku.">
          <ul className="lista sedmica-lista">
            {ps.bezUcenika.slice(0, 8).map(({ b, moguci }) => (
              <li key={b.id}>
                <div className="sedmica-stavka kolona">
                  <span><span className="blijedo">{prikaz(b.datum)}{b.razred ? ` · ${b.razred}` : ''}</span> · {isjecak(b, 120)}</span>
                  <span className="chipovi">
                    {moguci.map((s) => <button key={s} type="button" className="chip mali" onClick={() => void povezi(b, s)}>{ime(s)} <span className="blijedo">{razredOd(s)}</span></button>)}
                    <button type="button" className="chip mali tiho" onClick={() => void nijeUcenik(b)}>Nije o učeniku</button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {ps.bezUcenika.length > 8 && <a className="malo" href="#/biljeske?filter=bez">Još {ps.bezUcenika.length - 8} →</a>}
        </Korak>

        <Korak ikona="📝" naslov={ps.nepotpuni.length ? `Razgovori ove sedmice kojima nešto fali: ${ps.nepotpuni.length}` : 'Razgovori ove sedmice su kompletni'} gotovo={!ps.nepotpuni.length}
          opis="Zaključak, status i sljedeći korak – to inspekcija i izvještaji traže.">
          <ul className="lista">
            {ps.nepotpuni.map((r) => (
              <li key={r.id}>
                <a className="stavka" href={`#/uredi/razgovor/${encodeURIComponent(r.id)}`}>
                  <span className="glavno">
                    <span className="red1">{r.sifra ? ime(r.sifra) : 'Bez učenika'} <span className="blijedo" style={{ fontWeight: 400 }}>{prikaz(r.datum)}</span></span>
                    <span className="red2">fali: {r.fali.join(', ')}</span>
                  </span>
                  <Ikona ime="uredi" />
                </a>
              </li>
            ))}
          </ul>
        </Korak>

        <Korak ikona="⏰" naslov={ps.kasne.length ? `Dogovoreni kontakti koji kasne: ${ps.kasne.length}` : 'Nijedan dogovoreni kontakt ne kasni'} gotovo={!ps.kasne.length}
          opis="Ako je razgovor obavljen, upiši ga; ako nije potreban, promijeni status slučaja.">
          <ul className="lista">
            {ps.kasne.map((z) => (
              <li key={z.sifra}>
                <div className="sedmica-stavka">
                  <a className="rastegni" href={`#/ucenici/${encodeURIComponent(z.sifra)}`}>
                    <strong>{ime(z.sifra)}</strong> <span className="blijedo">{z.razred}</span>
                    <span className="malo" style={{ display: 'block', color: 'var(--crvena)' }}>{tekstOznake(z)} · dogovoreno za {prikaz(z.datum)}</span>
                  </a>
                  <a className="chip mali" href={`#/novi/razgovor?sifra=${encodeURIComponent(z.sifra)}`}>+ Razgovor</a>
                </div>
              </li>
            ))}
          </ul>
        </Korak>

        <Korak ikona="💾" naslov={ps.trebaKopija ? (ps.kopijaDana === null ? 'Još nemaš sigurnosnu kopiju' : `Zadnja kopija prije ${ps.kopijaDana} dana`) : 'Sigurnosna kopija je svježa'}
          gotovo={!ps.trebaKopija} opis="Podaci su samo na ovom uređaju. Šifrovana kopija jednom sedmično – za svaki slučaj.">
          <a className="dugme primarno malo" href="#/postavke?kopija=1"><Ikona ime="kopija" /> Napravi kopiju</a>
        </Korak>

        {ps.bezEvidencije.length > 0 && (
          <section className="kartica sedmica-info">
            <strong>⏱ 40-satna sedmica</strong>
            <p className="malo" style={{ margin: '4px 0' }}>Ove sedmice nema nijednog unosa za: {ps.bezEvidencije.map((p) => `${p.kod}. ${p.naziv}`).join('; ')}.</p>
            <p className="malo blijedo" style={{ margin: 0 }}>Ako si to radio/la, najbrže je kroz <a href="#/unos-tekst">Ispričaj dan</a> – jedan tekst, a aplikacija napravi unose.</p>
          </section>
        )}

        <section className="kartica">
          <strong>📄 Izvještaj o radu za ovu sedmicu</strong>
          <p className="malo blijedo" style={{ margin: '4px 0 8px' }}>Šta je urađeno, s kim i koliko – za direktora, pedagoga ili tvoj dnevnik.</p>
          <div className="red-dugmadi" style={{ justifyContent: 'flex-start' }}>
            <a className="dugme malo" href={`#/izvjestaj?od=${ps.od}&do=${ps.do}`}>Otvori izvještaj</a>
            <a className="dugme malo" href={`#/print/period/${ps.od}/${ps.do}`}><Ikona ime="print" /> Print</a>
          </div>
        </section>
      </main>
    </>
  );
}
