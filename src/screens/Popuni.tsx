import { useEffect, useMemo, useState } from 'react';
import { ProfilPrikaz } from '../components/Profil';
import { danasIso, prikaz } from '../lib/datum';
import { bodovanje, brojStavki, formatVrijednosti, hollandKod, instrument, nizOdgovora, type Odgovori } from '../lib/instrumenti';

/**
 * Samostalno popunjavanje na mobitelu učenika (QR kod / link).
 * Ništa se ne sprema na server ni u bazu: rezultat ostaje na ekranu, a učenik ga
 * može poslati psihologu e-mailom ili sačuvati kao PDF.
 */
export function Popuni({ id, email, skola }: { id: string; email?: string; skola?: string }) {
  const ins = instrument(id);
  const [ime, setIme] = useState('');
  const [razred, setRazred] = useState('');
  const [odg, setOdg] = useState<Odgovori>({});
  const [rezultat, setRezultat] = useState(false);
  const [upozori, setUpozori] = useState(false);

  useEffect(() => {
    const stari = document.title;
    if (ins) document.title = `${ins.naziv} – upitnik`;
    return () => { document.title = stari; };
  }, [ins]);

  const rez = useMemo(() => (ins ? bodovanje(ins, 'dijete', odg) : null), [ins, odg]);

  if (!ins || !ins.samostalno || !rez) {
    return <main className="sadrzaj popuni"><div className="kartica"><h2>Upitnik nije dostupan</h2><p>Ovaj link nije ispravan. Javi se školskom psihologu.</p></div></main>;
  }

  const stavke = ins.stavke?.dijete ?? [];
  const n = brojStavki(ins);
  const odgovoreno = rez.odgovoreno;
  const pct = Math.round((odgovoreno / n) * 100);

  const postavi = (k: string, v: number) => setOdg((o) => ({ ...o, [k]: v }));
  const pogledaj = () => {
    if (odgovoreno < n) {
      setUpozori(true);
      const prvi = stavke.findIndex((_, i) => odg[String(i + 1)] === undefined);
      document.getElementById(`p-${prvi + 1}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setRezultat(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sazetakMaila = () => {
    const linije = rez.skale.filter((s) => s.vrijednost !== null).map((s) => `${s.naziv}: ${formatVrijednosti(s.vrijednost)}${s.opis ? ` (${s.opis})` : ''}`);
    return [
      `Instrument: ${ins.naziv} (${ins.kratko})`,
      `Učenik: ${ime.trim() || '(ime nije upisano)'}${razred.trim() ? `, razred ${razred.trim()}` : ''}`,
      `Datum: ${prikaz(danasIso())}`,
      '',
      ...(ins.hollandKod ? [`Hollandov kod: ${hollandKod(rez)}`] : []),
      ...linije,
      '',
      `ODGOVORI: ${nizOdgovora(ins, odg)}`,
      '',
      '(Za psihologa: red ODGOVORI zalijepi u app – Instrumenti → ' + ins.kratko + ' → Primijeni → Brzi unos s papira.)',
    ].join('\n');
  };
  const mailto = email
    ? `mailto:${email}?subject=${encodeURIComponent(`${ins.kratko} – ${ime.trim() || 'učenik'}${razred.trim() ? ` (${razred.trim()})` : ''}`)}&body=${encodeURIComponent(sazetakMaila())}`
    : '';

  return (
    <main className="sadrzaj popuni">
      <section className="instr-hero popuni-hero">
        <span className="instr-hero-ikona" aria-hidden>{ins.ikona}</span>
        <div>
          {skola && <div className="popuni-skola">{skola} · školski psiholog</div>}
          <h2>{ins.naziv}</h2>
          <p>{rezultat ? `Tvoj rezultat${ime.trim() ? `, ${ime.trim()}` : ''}` : `${ins.brojPitanja} pitanja · oko ${ins.trajanje}. Nema tačnih ni netačnih odgovora.`}</p>
        </div>
      </section>

      {!rezultat ? (
        <>
          <section className="kartica">
            <div className="dva-stupca">
              <label className="polje"><span className="labela">Ime i prezime</span><input type="text" value={ime} onChange={(e) => setIme(e.target.value)} autoComplete="name" /></label>
              <label className="polje"><span className="labela">Razred</span><input type="text" value={razred} onChange={(e) => setRazred(e.target.value)} placeholder="npr. 9-1" /></label>
            </div>
            {ins.uputa?.dijete && <p className="instr-uputa" style={{ margin: 0 }}>{ins.uputa.dijete}</p>}
          </section>

          <div className="popuni-napredak" aria-label={`Odgovoreno ${odgovoreno} od ${n}`}>
            <div className="popuni-traka"><span style={{ width: `${pct}%` }} /></div>
            <span>{odgovoreno} / {n}</span>
          </div>

          <section className="kartica instr-upitnik">
            {ins.uvodStavki?.dijete && <p className="instr-uvod"><strong>{ins.uvodStavki.dijete}</strong></p>}
            {stavke.map((tekst, i) => {
              const k = String(i + 1);
              const fali = upozori && odg[k] === undefined;
              return (
                <div key={k} id={`p-${i + 1}`} className={`instr-pitanje ${odg[k] !== undefined ? 'odgovoreno' : ''} ${fali ? 'fali' : ''}`}>
                  <div className="instr-tekst"><span className="br">{i + 1}</span><span>{tekst}</span></div>
                  <div className="instr-odg" role="group" aria-label={`Pitanje ${i + 1}`}>
                    {(ins.odgovori ?? []).map((o) => <button key={o.v} type="button" className="chip mali" aria-pressed={odg[k] === o.v} onClick={() => postavi(k, o.v)}>{o.t}</button>)}
                  </div>
                </div>
              );
            })}
          </section>
          {upozori && odgovoreno < n && <p className="upozorenje-tekst" role="alert">Ostalo je još {n - odgovoreno} pitanja bez odgovora.</p>}
          <button type="button" className="dugme primarno popuni-dugme" onClick={pogledaj}>Pogledaj svoj rezultat →</button>
        </>
      ) : (
        <>
          <section className="kartica">
            <ProfilPrikaz ins={ins} rez={rez} />
          </section>
          <section className="kartica bez-printa">
            <h2>Šta dalje?</h2>
            <p className="malo">Ovo je tvoj profil danas – nije ocjena ni dijagnoza. Porazgovaraj o njemu s roditeljima i sa školskim psihologom.</p>
            <div className="red-dugmadi">
              {mailto && <a className="dugme primarno" href={mailto}>✉ Pošalji rezultat psihologu</a>}
              <button type="button" className="dugme" onClick={() => window.print()}>Sačuvaj kao PDF / štampaj</button>
              <button type="button" className="dugme" onClick={() => { setRezultat(false); setOdg({}); setUpozori(false); }}>Popuni ponovo</button>
            </div>
            <p className="malo blijedo" style={{ marginBottom: 0 }}>Odgovori se ne spremaju na internet – ostaju samo na ovom ekranu dok ga ne zatvoriš.</p>
          </section>
        </>
      )}
      <p className="malo blijedo popuni-izvor">{ins.izvorni}. {ins.izvor}</p>
    </main>
  );
}
