import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { Dokument, FormatiranTekst } from './Print';
import { prikaz } from '../lib/datum';
import { useImenik, usePostavke } from '../lib/podaci';
import { detaljanIzvjestaj, NASLOVI_SEKCIJA } from '../lib/detaljanIzvjestaj';
import { brojPerioda, nazivDana, opisPerioda, stavkePerioda, vrstaPerioda } from '../lib/periodIzvjestaj';
import { procitajDetaljno } from '../screens/IzvjestajPeriod';
import { satiTekst } from '../lib/podrucja';
import { punoIme } from '../types';
import './print.css';

/** Detaljan izvještaj o radu za period: tekst (ili nacrt) + sati po područjima + hronološki pregled. */
export function PrintDetaljno({ od, do: doDatum, biljeske }: { od: string; do: string; biljeske: boolean }) {
  const postavke = usePostavke();
  const { poSifri } = useImenik();
  const ulaz = useLiveQuery(async () => {
    const [ucenici, razgovori, radionice, saradnja, aktivnosti, brzeBiljeske, testiranja, obrasci, plan] = await Promise.all([
      db.ucenici.toArray(), db.razgovori.toArray(), db.radionice.toArray(), db.saradnja.toArray(), db.aktivnosti.toArray(),
      db.brzeBiljeske.toArray(), db.testiranja.toArray(), db.obrasci.toArray(), db.plan.toArray(),
    ]);
    return { ucenici, razgovori, radionice, saradnja, aktivnosti, brzeBiljeske, testiranja, obrasci, plan };
  }, []);
  if (!ulaz) return <p style={{ padding: 24 }}>Učitavam…</p>;
  const imena = postavke.imenaUDokumentima !== false;
  const imeZa = (s: string) => (imena && punoIme(poSifri.get(s)) ? `${punoIme(poSifri.get(s))} (${s})` : s);
  const d = detaljanIzvjestaj(ulaz, od, doDatum, { biljeske, imeZa });
  const tekst = procitajDetaljno(od, doDatum).trim();
  const b = brojPerioda(ulaz, od, doDatum);
  const stavke = stavkePerioda(ulaz, od, doDatum);
  const vrsta = vrstaPerioda(od, doDatum);
  const satiUkupno = d.poPodrucjima.reduce((s, p) => s + p.sati, 0);
  const sNormom = vrsta === 'sedmica' || vrsta === 'mjesec' || d.brojSedmica >= 2;

  return (
    <Dokument naslov="IZVJEŠTAJ O RADU PSIHOLOGA" podnaslov={`${vrsta === 'dan' ? `${nazivDana(od)}, ` : ''}${opisPerioda(od, doDatum)}`}
      nazivFajla={`Detaljan_izvjestaj_${od}_${doDatum}`} postavke={postavke}>
      {tekst ? <FormatiranTekst tekst={tekst} /> : NASLOVI_SEKCIJA.map(([k, n]) => (
        <div key={k} className="blok-sekcije">
          <h2>{n}</h2>
          <ul className="p-lista">{d.sekcije[k].map((x, i) => <li key={i}>{x}</li>)}</ul>
        </div>
      ))}

      <h2 style={{ breakBefore: 'page' }}>Prilog 1: Pregled u brojevima</h2>
      <table className="tabela">
        <tbody>
          <tr><td>Razgovori (broj učenika)</td><td className="n">{b.razgovori} ({b.ucenika})</td></tr>
          <tr><td>Radionice (broj učesnika)</td><td className="n">{b.radionice} ({b.ucesnici})</td></tr>
          <tr><td>Kontakti saradnje</td><td className="n">{b.saradnja}</td></tr>
          <tr><td>Primjene instrumenata</td><td className="n">{ulaz.testiranja.filter((t) => t.datum >= od && t.datum <= doDatum).length}</td></tr>
          <tr><td>Zamjene / časovi odjeljenske zajednice</td><td className="n">{b.zamjene} / {b.casoviOZ}</td></tr>
          <tr><td>Ostale aktivnosti</td><td className="n">{b.aktivnosti - b.zamjene - b.casoviOZ}</td></tr>
          <tr className="zbir"><td>Ukupno evidentirano vrijeme</td><td className="n">{satiTekst(d.minuta)}</td></tr>
        </tbody>
      </table>

      <h2>Prilog 2: Sati po područjima rada (Pedagoški standardi USK, čl. 13)</h2>
      <table className="tabela">
        <thead><tr><th>Područje rada</th>{sNormom && <th className="n" style={{ width: '16%' }}>Norma ({d.brojSedmica} sedm.)</th>}<th className="n" style={{ width: '16%' }}>Ostvareno (h)</th></tr></thead>
        <tbody>
          {d.poPodrucjima.map((p) => <tr key={p.kod}><td>{p.kod ? `${p.kod}. ` : ''}{p.naziv}</td>{sNormom && <td className="n">{p.norma || ''}</td>}<td className="n">{p.sati || ''}</td></tr>)}
          <tr className="zbir"><td>Ukupno</td>{sNormom && <td className="n">{d.poPodrucjima.reduce((s, p) => s + p.norma, 0)}</td>}<td className="n">{Math.round(satiUkupno * 10) / 10}</td></tr>
        </tbody>
      </table>
      <p className="malo-print">Vrijeme se računa iz trajanja upisanog uz svaku aktivnost (ako nije upisano: razgovor i radionica 45 min, saradnja 30 min).</p>

      <h2>Prilog 3: Hronološki pregled aktivnosti</h2>
      {stavke.length === 0 ? <p>Nema evidentiranih aktivnosti.</p> : (
        <table className="lista-tab">
          <thead><tr><th style={{ width: '15%' }}>Datum</th><th style={{ width: '30%' }}>Aktivnost</th><th style={{ width: '22%' }}>Učenik / razred</th><th>Opis</th></tr></thead>
          <tbody>
            {stavke.map((s) => (
              <tr key={s.id}>
                <td>{nazivDana(s.datum).slice(0, 3)}, {prikaz(s.datum)}</td>
                <td>{s.naslov}</td>
                <td>{s.ucenik ? imeZa(s.ucenik) : s.detalji.find((x) => x.startsWith('razred'))?.replace('razred ', '') ?? ''}</td>
                <td className="tekst-celija">{[s.umjesto && `umjesto: ${s.umjesto}`, ...s.detalji.filter((x) => !x.startsWith('razred'))].filter(Boolean).join('; ')}{biljeske && s.tekst ? `\n${s.tekst}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Dokument>
  );
}
