import { useState } from 'react';
import { Zaglavlje } from '../components/Okvir';
import { useImenik } from '../lib/podaci';
import { DANI, danUSedmici, ODJELJENJA, RASPORED, rasporedZa, trenutniCas, type Cas } from '../lib/raspored';

function Celija({ c }: { c: Cas }) {
  if (!c.length) return <span className="blijedo">—</span>;
  return <>{c.map(([p, i], k) => <div key={k} className={/odjeljensk/i.test(p) ? 'r-coz' : ''}><strong>{p}</strong>{i && <small> {i}</small>}</div>)}</>;
}

export function RasporedCasova({ odjeljenje }: { odjeljenje?: string }) {
  const sada = new Date();
  const danas = danUSedmici(sada);
  const tren = danas >= 0 ? trenutniCas(sada) : null;
  const { razrednik } = useImenik();
  const [prikaz, setPrikaz] = useState<'sada' | 'odjeljenje' | 'coz'>(odjeljenje ? 'odjeljenje' : 'sada');
  const [odj, setOdj] = useState(odjeljenje && rasporedZa(odjeljenje) ? (RASPORED.odjeljenja[odjeljenje] ? odjeljenje : odjeljenje.split('-')[0]) : ODJELJENJA[0]);
  const [dan, setDan] = useState(danas >= 0 ? danas : 0);
  const [izborCas, setIzborCas] = useState<number | null>(null);
  const casSada = izborCas ?? tren?.cas ?? 1;

  return (
    <>
      <Zaglavlje naslov="Raspored časova" nazadNa="/" />
      <main className="sadrzaj">
        <p className="malo blijedo" style={{ marginTop: 0 }}>Raspored važi od {RASPORED.vazi}. · <a href={RASPORED.izvor} target="_blank" rel="noopener noreferrer">stranica škole ↗</a></p>
        <div className="segment" role="tablist" style={{ marginBottom: 12 }}>
          <button type="button" role="tab" aria-selected={prikaz === 'sada'} onClick={() => setPrikaz('sada')}>Sada u školi</button>
          <button type="button" role="tab" aria-selected={prikaz === 'odjeljenje'} onClick={() => setPrikaz('odjeljenje')}>Po odjeljenju</button>
          <button type="button" role="tab" aria-selected={prikaz === 'coz'} onClick={() => setPrikaz('coz')}>Časovi OZ</button>
        </div>

        {prikaz === 'sada' && (
          <>
            <div className="chipovi" style={{ marginBottom: 8 }}>
              {DANI.map((d, i) => <button key={d} type="button" className="chip mali" aria-pressed={dan === i} onClick={() => setDan(i)}>{d.slice(0, 3)}</button>)}
            </div>
            <p className="malo" style={{ marginTop: 0 }}>{danas === dan && tren && izborCas === null ? <><strong>{tren.odmor ? 'Odmor – slijedi' : 'Sada traje'} {casSada}. čas</strong> ({RASPORED.casovi[casSada - 1].vrijeme})</> : `${DANI[dan]} – ${casSada}. čas`}</p>
            <div className="chipovi" style={{ marginBottom: 10 }}>
              {RASPORED.casovi.map((c) => <button key={c.cas} type="button" className="chip mali" aria-pressed={c.cas === casSada} onClick={() => setIzborCas(c.cas)}>{c.cas}.</button>)}
            </div>
            <SadaTabela dan={dan} cas={casSada} />
          </>
        )}

        {prikaz === 'odjeljenje' && (
          <>
            <div className="chipovi" style={{ marginBottom: 6 }}>
              {ODJELJENJA.map((o) => <button key={o} type="button" className="chip mali" aria-pressed={odj === o} onClick={() => setOdj(o)}>{o}</button>)}
            </div>
            {razrednik.get(odj) && <p className="malo blijedo" style={{ margin: '0 0 8px' }}>Razrednik: <strong>{razrednik.get(odj)}</strong></p>}
            <div className="tabela-omot">
              <table className="r-tabela">
                <thead><tr><th>Čas</th>{DANI.map((d, i) => <th key={d} className={i === danas ? 'danas' : ''}>{d.slice(0, 3)}</th>)}</tr></thead>
                <tbody>
                  {RASPORED.casovi.map((c, ci) => (
                    <tr key={c.cas}>
                      <th>{c.cas}.<small>{c.vrijeme}</small></th>
                      {DANI.map((_, di) => <td key={di} className={di === danas && tren?.cas === c.cas ? 'sada' : di === danas ? 'danas' : ''}><Celija c={RASPORED.odjeljenja[odj][ci]?.[di] ?? []} /></td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {prikaz === 'coz' && (
          <ul className="lista">
            {ODJELJENJA.map((o) => {
              const termini: string[] = [];
              RASPORED.odjeljenja[o].forEach((red, ci) => red.forEach((c, di) => { if (c.some(([p]) => /odjeljensk/i.test(p))) termini.push(`${DANI[di]}, ${ci + 1}. čas (${RASPORED.casovi[ci].vrijeme})`); }));
              return (
                <li key={o}><div className="stavka"><span className="vrsta aktivnost" aria-hidden /><span className="glavno"><span className="red1">{o}{razrednik.get(o) ? ` · ${razrednik.get(o)}` : ''}</span><span className="red2">{termini.join('; ') || 'nema u rasporedu'}</span></span></div></li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );

}

function SadaTabela({ dan, cas }: { dan: number; cas: number }) {
  return (
    <ul className="lista">
      {ODJELJENJA.map((o) => {
        const c = RASPORED.odjeljenja[o][cas - 1]?.[dan] ?? [];
        return (
          <li key={o}><a className="stavka" href={`#/raspored?odjeljenje=${encodeURIComponent(o)}`}><span className="vrsta radionica" aria-hidden /><span className="glavno"><span className="red1">{o}</span><span className="red2">{c.length ? c.map(([p, i]) => `${p}${i ? ` · ${i}` : ''}`).join(' / ') : 'nema nastave'}</span></span></a></li>
        );
      })}
    </ul>
  );
}
