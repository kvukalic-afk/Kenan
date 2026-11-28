import { Dokument, PrintPriprema } from './Print';
import { danasIso } from '../lib/datum';
import { usePostavke } from '../lib/podaci';
import { MODULI, PROGRAM, pripremaZaPrint, RADIONICE_PROGRAMA, radionicaPrograma, schulte, type DioLista } from '../lib/programRadionica';
import './print.css';

function Poruka({ children }: { children: string }) {
  return <p style={{ padding: 24 }}>{children}</p>;
}

export function PrintProgram() {
  const postavke = usePostavke();
  return (
    <Dokument naslov={PROGRAM.naziv.toUpperCase()} podnaslov={PROGRAM.podnaslov} javno nazivFajla="Program_Akademija_vjestina" postavke={postavke}>
      <h2>Svrha programa</h2>
      <p className="tekst-celija">{PROGRAM.svrha}</p>
      <h2>Standardi i utemeljenje</h2>
      <ul className="p-lista">{PROGRAM.standardi.map((x) => <li key={x}>{x}</li>)}</ul>
      <h2>Format</h2>
      <ul className="p-lista">{PROGRAM.format.map((x) => <li key={x}>{x}</li>)}</ul>
      <h2>Organizacija</h2>
      <ul className="p-lista">{PROGRAM.modeli.map((x) => <li key={x}>{x}</li>)}</ul>
      <h2>Sastav i rotacija grupa</h2>
      <ul className="p-lista">{PROGRAM.sastavGrupe.map((x) => <li key={x}>{x}</li>)}</ul>
      <div className="dva">
        <div><h2>Pravila grupe</h2><ul className="p-lista">{PROGRAM.pravila.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <div><h2>Etika i zaštita</h2><ul className="p-lista">{PROGRAM.etika.map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div>
      <h2>Evaluacija</h2>
      <ul className="p-lista">{PROGRAM.evaluacija.map((x) => <li key={x}>{x}</li>)}</ul>

      <h2 style={{ breakBefore: 'page' }}>Plan realizacije</h2>
      <table className="tabela program-plan">
        <thead><tr><th className="n" style={{ width: '7%' }}>Sedm.</th><th style={{ width: '20%' }}>Modul</th><th>Radionica</th><th style={{ width: '24%' }}>Kompetencija</th><th style={{ width: '12%' }}>Razred</th><th style={{ width: '13%' }}>Datum</th></tr></thead>
        <tbody>
          {RADIONICE_PROGRAMA.map((r) => (
            <tr key={r.id}>
              <td className="n">{r.broj}</td>
              <td>{r.modul} – {MODULI.find((m) => m.kod === r.modul)?.naziv}</td>
              <td><strong>{r.naziv}</strong></td>
              <td>{r.kompetencija}</td>
              <td>{r.razredi.replace(' razred', '')}</td>
              <td />
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Evidencija grupe</h2>
      <p className="malo-print">Grupa: ____________________ · Modul: ____ · Razred(i): ________ · Termin: ________________</p>
      <table className="tabela program-evidencija">
        <thead><tr><th className="n" style={{ width: '6%' }}>Rb</th><th>Ime i prezime</th><th style={{ width: '9%' }}>Razred</th>{[1, 2, 3, 4, 5].map((k) => <th key={k} className="n" style={{ width: '6%' }}>{k}.</th>)}<th style={{ width: '10%' }}>SEL prije</th><th style={{ width: '10%' }}>SEL poslije</th></tr></thead>
        <tbody>{Array.from({ length: 12 }, (_, i) => <tr key={i}><td className="n">{i + 1}</td>{Array.from({ length: 9 }, (_, k) => <td key={k} />)}</tr>)}</tbody>
      </table>
      <h2>Literatura</h2>
      <p className="malo-print" style={{ fontSize: '9pt' }}>{PROGRAM.literatura}</p>
    </Dokument>
  );
}

export function PrintProgramRadionica({ id }: { id: string }) {
  const postavke = usePostavke();
  const r = radionicaPrograma(id);
  if (!r) return <Poruka>Nepoznata radionica.</Poruka>;
  return <PrintPriprema p={pripremaZaPrint(r)} postavke={postavke} datum={danasIso()} />;
}

const STROOP_BOJE = [
  { rijec: 'CRVENA', boja: '#d64545' },
  { rijec: 'PLAVA', boja: '#3a7bd5' },
  { rijec: 'ZELENA', boja: '#2f8a4f' },
  { rijec: 'NARANDŽASTA', boja: '#e8833a' },
];

function stroopNiz(n = 20) {
  const out: { rijec: string; boja: string }[] = [];
  let s = 11;
  for (let i = 0; i < n; i++) {
    s = (s * 9301 + 49297) % 233280;
    const r = s % 4;
    const b = (r + 1 + (s % 3)) % 4; // uvijek različita boja od riječi
    out.push({ rijec: STROOP_BOJE[r].rijec, boja: STROOP_BOJE[b === r ? (b + 1) % 4 : b].boja });
  }
  return out;
}

function Tijelo() {
  return (
    <svg viewBox="0 0 300 420" className="rl-tijelo" fill="none" stroke="#333" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <circle cx="150" cy="52" r="34" />
      <path d="M134 86 L134 100 Q96 104 82 128 L52 222 Q46 236 60 238 Q70 239 74 226 L100 158 L104 252 L96 392 Q95 406 110 406 Q124 406 125 392 L140 270 L160 270 L175 392 Q176 406 190 406 Q205 406 204 392 L196 252 L200 158 L226 226 Q230 239 240 238 Q254 236 248 222 L218 128 Q204 104 166 100 L166 86" />
    </svg>
  );
}

function Dio({ d }: { d: DioLista }) {
  switch (d.tip) {
    case 'tekst': return <p className="rl-tekst">{d.tekst}</p>;
    case 'linije': return <div className="rl-blok"><p className="rl-pitanje">{d.pitanje}</p><div className="crte-print">{Array.from({ length: d.broj }, (_, i) => <div key={i} />)}</div></div>;
    case 'tabela': return (
      <table className="rl-tabela">
        <thead><tr>{d.kolone.map((k) => <th key={k}>{k}</th>)}</tr></thead>
        <tbody>
          {d.primjer && <tr className="rl-primjer">{d.kolone.map((_, i) => <td key={i}>{d.primjer![i] ?? ''}</td>)}</tr>}
          {Array.from({ length: d.redova }, (_, i) => <tr key={i}>{d.kolone.map((k) => <td key={k} />)}</tr>)}
        </tbody>
      </table>
    );
    case 'okviri': return (
      <div className="rl-okviri" style={{ gridTemplateColumns: `repeat(${d.kolone ?? 2}, 1fr)` }}>
        {d.stavke.map((o) => (
          <div key={o.naslov} className="rl-okvir" style={{ ['--boja' as string]: o.boja ?? '#17556b', minHeight: `${d.visina ?? 30}mm` }}>
            <div className="rl-okvir-naslov">{o.naslov}</div>
            {o.pomoc && <div className="rl-okvir-pomoc">{o.pomoc}</div>}
          </div>
        ))}
      </div>
    );
    case 'kvadratici': return (
      <div className="rl-blok">
        {d.naslov && <p className="rl-pitanje">{d.naslov}</p>}
        <div className="rl-kvadratici">{d.stavke.map((s) => <span key={s}><span className="kvadrat" /> {s}</span>)}</div>
      </div>
    );
    case 'lista': return (
      <div className="rl-blok rl-info">
        {d.naslov && <p className="rl-pitanje">{d.naslov}</p>}
        <ul>{d.stavke.map((s) => <li key={s}>{s}</li>)}</ul>
      </div>
    );
    case 'koraci': return (
      <div className="rl-koraci">{d.stavke.map((s, i) => <span key={s} className="rl-korak"><span className="rl-korak-br">{i + 1}</span>{s}</span>)}</div>
    );
    case 'tijelo': return <div className="rl-tijelo-omot"><Tijelo /><p className="rl-legenda">{d.legenda}</p></div>;
    case 'termometar': return (
      <div className="rl-blok">
        <p className="rl-pitanje">{d.pitanje}</p>
        <div className="rl-termometar">{Array.from({ length: 11 }, (_, i) => <span key={i} style={{ background: `hsl(${130 - i * 13}, 60%, ${88 - i * 2}%)` }}>{i}</span>)}</div>
        <div className="rl-termometar-opis"><span>mirno</span><span>srednje</span><span>najjače</span></div>
      </div>
    );
    case 'schulte': {
      const brojevi = schulte(d.seme);
      return (
        <div className="rl-schulte-omot">
          {[0, 1].map((k) => (
            <table key={k} className="rl-schulte"><tbody>
              {Array.from({ length: 5 }, (_, r) => <tr key={r}>{(k ? schulte(d.seme + 5) : brojevi).slice(r * 5, r * 5 + 5).map((b) => <td key={b}>{b}</td>)}</tr>)}
            </tbody></table>
          ))}
        </div>
      );
    }
    case 'stroop': return (
      <div className="rl-blok">
        <p className="rl-pitanje">Stroop: izgovori naglas BOJU kojom je riječ napisana – ne samu riječ!</p>
        <div className="rl-stroop">{stroopNiz(15).map((x, i) => <span key={i} style={{ color: x.boja }}>{x.rijec}</span>)}</div>
      </div>
    );
  }
}

export function PrintRadniList({ id }: { id: string }) {
  const postavke = usePostavke();
  const r = radionicaPrograma(id);
  if (!r) return <Poruka>Nepoznata radionica.</Poruka>;
  const m = MODULI.find((x) => x.kod === r.modul)!;
  return (
    <Dokument naslov={r.radniList.naslov.toUpperCase()} podnaslov={`${PROGRAM.naziv} · ${r.broj}. ${r.naziv}`} javno bezPotpisa oznaka="Radni list"
      nazivFajla={`Radni_list_${r.broj}_${r.naziv.replace(/\s+/g, '_')}`} postavke={postavke}>
      <div className="upitnik-traka" style={{ background: `linear-gradient(90deg, ${m.boja}, #10465a)` }}>
        <span className="upitnik-ikona" aria-hidden>{r.ikona}</span>
        <span><strong>Modul {r.modul}</strong> · {m.naziv}</span>
        <span className="upitnik-traka-desno">{r.kompetencija}</span>
      </div>
      <table className="upitnik-glava"><tbody><tr>
        <td style={{ width: '56%' }}>Ime i prezime: <span className="upisano" /></td><td>Razred: <span className="upisano" /></td><td>Datum: <span className="upisano" /></td>
      </tr></tbody></table>
      <p className="upitnik-uputa">{r.radniList.uputa}</p>
      {r.radniList.dijelovi.map((d, i) => <Dio key={i} d={d} />)}
      <div className="rl-izlazna">
        <div className="rl-izlazna-naslov">✂ Izlazna kartica</div>
        <div>{r.izlaznaKartica}</div>
        <div className="crte-print"><div /></div>
        <div className="rl-ocjena">Radionica mi je bila: <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span></div>
      </div>
    </Dokument>
  );
}
