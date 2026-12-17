import { db } from '../db/db';
import { Ikona } from '../components/Ikona';
import { Prazno } from '../components/Polja';
import { Zaglavlje } from '../components/Okvir';
import { tokKaoTekst } from '../lib/aiAlati';
import { danasIso } from '../lib/datum';
import { kljucNacrta } from '../lib/forma';
import { MODULI, PROGRAM, RADIONICE_PROGRAMA, radionicaPrograma, type RadionicaPrograma } from '../lib/programRadionica';
import { idi } from '../lib/router';

export function ProgramRadionica() {
  return (
    <>
      <Zaglavlje naslov="Akademija vještina" nazadNa="/radionice" />
      <main className="sadrzaj">
        <section className="instr-hero program-hero">
          <span className="instr-hero-ikona" aria-hidden>🎓</span>
          <div>
            <h2>{PROGRAM.naziv}: 15 radionica</h2>
            <p>Emocije, odnosi s drugima i pametno razmišljanje – po CASEL okviru i SAFE principima. Svaka radionica ima pisanu pripremu i radni list za print.</p>
          </div>
        </section>

        <details className="kartica program-logika">
          <summary><strong>Kako organizovati grupe (logika i standardi)</strong></summary>
          <h3>Format</h3>
          <ul className="instr-lista">{PROGRAM.format.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3>Dva modela</h3>
          <ul className="instr-lista">{PROGRAM.modeli.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3>Sastav grupe</h3>
          <ul className="instr-lista">{PROGRAM.sastavGrupe.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3>Standardi</h3>
          <ul className="instr-lista">{PROGRAM.standardi.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3>Evaluacija</h3>
          <ul className="instr-lista">{PROGRAM.evaluacija.map((x) => <li key={x}>{x}</li>)}</ul>
        </details>
        <div className="red-dugmadi" style={{ marginBottom: 6 }}>
          <a className="dugme primarno" href="#/print/program"><Ikona ime="print" /> Program za pedagoga i direktora</a>
          <a className="dugme" href="#/instrumenti/sel"><Ikona ime="knjiga" /> Samoprocjena prije i poslije</a>
        </div>

        {MODULI.map((m) => (
          <div key={m.kod}>
            <div className="naslov-sekcije"><h2><span className="modul-oznaka" style={{ background: m.boja }}>{m.kod}</span> {m.naziv}</h2></div>
            <p className="malo blijedo" style={{ marginTop: -4 }}>{m.opis}</p>
            {RADIONICE_PROGRAMA.filter((r) => r.modul === m.kod).map((r) => (
              <a key={r.id} className="alat program-radionica" href={`#/program/${r.id}`} style={{ ['--boja' as string]: m.boja }}>
                <span className="alat-ikona" aria-hidden>{r.ikona}</span>
                <span className="rastegni">
                  <strong>{r.broj}. {r.naziv}</strong>
                  <span>{r.kompetencija} · {r.razredi}</span>
                </span>
                <Ikona ime="desno" />
              </a>
            ))}
          </div>
        ))}
      </main>
    </>
  );
}

async function evidentiraj(r: RadionicaPrograma) {
  const p = r.priprema;
  await db.nacrti.put({
    kljuc: kljucNacrta('radionica'), vrsta: 'radionica', editId: '', updatedAt: new Date().toISOString(),
    podaci: {
      datum: danasIso(), razred: '', tema: `${r.naziv} (Akademija vještina ${r.broj}/15)`, ciljnaGrupa: 'Učenici', trajanjeMin: 45, oblast: r.oblast,
      cilj: p.cilj, tokAktivnosti: [tokKaoTekst(p), `Sredstva: ${p.sredstva}`].join('\n\n'), evaluacija: `${p.evaluacija}\nIzlazna kartica: „${r.izlaznaKartica}“`,
      napomena: '', zapazanja: '', brojUcesnika: null, ucenicizaPracenje: [],
    },
  });
  idi('/novi/radionica?nacrt=1');
}

export function RadionicaProgramaDetalj({ id }: { id: string }) {
  const r = radionicaPrograma(id);
  if (!r) return (<><Zaglavlje naslov="Radionica" nazadNa="/program" /><main className="sadrzaj"><Prazno>Nepoznata radionica.</Prazno></main></>);
  const m = MODULI.find((x) => x.kod === r.modul)!;
  const i = RADIONICE_PROGRAMA.indexOf(r);
  const prethodna = RADIONICE_PROGRAMA[i - 1];
  const sljedeca = RADIONICE_PROGRAMA[i + 1];
  const p = r.priprema;
  return (
    <>
      <Zaglavlje naslov={`${r.broj}. ${r.naziv}`} nazadNa="/program" />
      <main className="sadrzaj">
        <section className="kartica instr-glava" style={{ ['--boja' as string]: m.boja }}>
          <div className="instr-glava-red">
            <span className="alat-ikona velika" aria-hidden>{r.ikona}</span>
            <div>
              <div className="malo"><span className="modul-oznaka" style={{ background: m.boja }}>{r.modul}</span> {m.naziv} · radionica {r.broj}/15</div>
              <h2 style={{ margin: '2px 0 0' }}>{p.tema}</h2>
            </div>
          </div>
          <div className="instr-cinjenice">
            <span><span className="blijedo">Kompetencija</span><strong>{r.kompetencija}</strong></span>
            <span><span className="blijedo">Uzrast</span><strong>{r.razredi}</strong></span>
            <span><span className="blijedo">Trajanje</span><strong>45 minuta</strong></span>
          </div>
          <p style={{ marginTop: 10 }}><strong>Cilj:</strong> {p.cilj}</p>
          <div className="program-uvod-traka">
            <span style={{ fontSize: '1.6rem' }} aria-hidden>🎬</span>
            <span className="rastegni malo"><strong>Korak 1: uvodna prezentacija (5–8 min).</strong> Djeca prvo saznaju o čemu se radi i zašto je to važno, pa tek onda radionica i zadatak.</span>
            <a className="dugme primarno" href={`#/program/${r.id}/uvod`}>▶ Pokreni uvod</a>
          </div>
          <div className="red-dugmadi">
            <a className="dugme" href={`#/print/program/${r.id}`}><Ikona ime="print" /> Pisana priprema</a>
            <a className="dugme" href={`#/print/radni-list/${r.id}`}><Ikona ime="dokument" /> Radni list</a>
            <button type="button" className="dugme" onClick={() => void evidentiraj(r)}><Ikona ime="uredi" /> Evidentiraj održanu</button>
          </div>
        </section>

        <section className="kartica">
          <h2>Učenici će moći</h2>
          <ul className="instr-lista">{p.ishodi.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="malo"><strong>Materijal:</strong> {p.sredstva}</p>
        </section>

        <section className="kartica">
          <h2>Tok radionice</h2>
          <ol className="program-tok">
            {p.tok.map((e) => (
              <li key={e.etapa}>
                <div className="program-tok-glava"><strong>{e.etapa}</strong><span className="oznaka primarna">{e.minuta} min</span></div>
                <p>{e.voditelj}</p>
                <p className="blijedo malo">Učenici: {e.ucenici}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="kartica">
          <p><strong>Izlazna kartica:</strong> „{r.izlaznaKartica}“</p>
          <p><strong>Zadatak sedmice:</strong> {r.zadatak}</p>
          <p><strong>Prilagodba uzrastu:</strong> {r.prilagodba}</p>
          {p.napomena && <p className="instr-upozorenje" style={{ fontWeight: 500 }}>{p.napomena}</p>}
        </section>

        <div className="red-dugmadi">
          {prethodna && <a className="dugme" href={`#/program/${prethodna.id}`}>← {prethodna.broj}. {prethodna.naziv}</a>}
          {sljedeca && <a className="dugme" href={`#/program/${sljedeca.id}`}>{sljedeca.broj}. {sljedeca.naziv} →</a>}
        </div>
      </main>
    </>
  );
}
