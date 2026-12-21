import { useState } from 'react';
import { sacuvajPostavke } from '../db/repo';
import { DANI_SEDMICE, kratkiNazivZadatka, PODRUCJA, provjeriRaspored, rasporedNorme, ZADANI_RASPORED, type RasporedNorme as Raspored } from '../lib/podrucja';
import type { Postavke } from '../types';
import { Modal, Polje } from './Polja';
import { useToast } from './Toast';


/** Sedmični raspored 40 sati po radnim zadacima (čl. 13) – osnov za rješenje o zaduženju. */
export function UrediRasporedNorme({ postavke, onZatvori }: { postavke: Postavke; onZatvori: () => void }) {
  const toast = useToast();
  const [r, setR] = useState<Raspored>(() => rasporedNorme(postavke.rasporedNorme));
  const [termin, setTermin] = useState(postavke.terminRoditelji ?? '');
  const pr = provjeriRaspored(r);

  const postavi = (kod: number, dan: number, v: string) => {
    const broj = Math.max(0, Math.min(8, Number(v.replace(',', '.')) || 0));
    setR({ ...r, [kod]: r[kod].map((x, i) => (i === dan ? broj : x)) });
  };
  const sacuvaj = async () => {
    await sacuvajPostavke({ rasporedNorme: r, terminRoditelji: termin.trim() });
    toast('Raspored sačuvan ✓');
    onZatvori();
  };

  return (
    <Modal naslov="Sedmični raspored (40 sati)" onZatvori={onZatvori}>
      <p className="malo blijedo" style={{ marginTop: 0 }}>
        Raspored sati po danima za 11 radnih zadataka iz čl. 13. Pedagoških standarda USK. Zbir u svakom redu mora biti jednak sedmičnoj normi.
      </p>
      <div className="tabela-omot">
        <table className="tabela raspored-norme">
          <thead>
            <tr>
              <th>Zadatak</th>
              {DANI_SEDMICE.map((d) => <th key={d} className="n" title={d}>{d.slice(0, 3)}</th>)}
              <th className="n" title="zbir / norma">Σ</th>
            </tr>
          </thead>
          <tbody>
            {PODRUCJA.map((p) => {
              const zbir = r[p.kod].reduce((a, b) => a + b, 0);
              const ok = zbir === p.sati;
              return (
                <tr key={p.kod}>
                  <td><strong>{p.kod}.</strong> {kratkiNazivZadatka(p.kod)}</td>
                  {r[p.kod].map((h, i) => (
                    <td key={i} className="n">
                      <input type="number" inputMode="decimal" min={0} max={8} step={0.5} value={h || ''} placeholder="0"
                        aria-label={`${kratkiNazivZadatka(p.kod)}, ${DANI_SEDMICE[i]}`} onChange={(e) => postavi(p.kod, i, e.target.value)}
                      />
                    </td>
                  ))}
                  <td className="n" style={{ color: ok ? undefined : 'var(--greska, #b42318)', fontWeight: ok ? undefined : 700 }}>{zbir} / {p.sati}</td>
                </tr>
              );
            })}
            <tr className="zbir">
              <td>Ukupno</td>
              {pr.poDanu.map((h, i) => <td key={i} className="n">{h}</td>)}
              <td className="n">{pr.ukupno} / 40</td>
            </tr>
          </tbody>
        </table>
      </div>
      {pr.odstupanja.length > 0 && (
        <p className="malo" style={{ color: 'var(--greska, #b42318)' }}>
          Ne slaže se s normom: {pr.odstupanja.map((o) => `zadatak ${o.kod} (${o.zbir} umjesto ${o.norma} h)`).join(', ')}.
        </p>
      )}
      {pr.poDanu.some((h) => h !== 8) && pr.ukupno === 40 && (
        <p className="malo blijedo">Napomena: dani nisu po 8 sati ({pr.poDanu.join(' + ')}). To je dozvoljeno ako je tako dogovoreno s direktorom.</p>
      )}
      <Polje labela="Termin za prijem roditelja" id="rn-termin" pomoc="Štampa se uz strukturu sedmice (npr. „srijeda 12:00–13:00“).">
        <input id="rn-termin" type="text" value={termin} onChange={(e) => setTermin(e.target.value)} placeholder="npr. srijeda 12:00–13:00" />
      </Polje>
      <div className="red-dugmadi">
        <button type="button" className="dugme" onClick={() => setR(rasporedNorme(ZADANI_RASPORED))}>Zadani raspored</button>
        <button type="button" className="dugme" onClick={onZatvori}>Odustani</button>
        <button type="button" className="dugme primarno" onClick={() => void sacuvaj()}>Sačuvaj</button>
      </div>
    </Modal>
  );
}
