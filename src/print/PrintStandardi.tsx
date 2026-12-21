// Dokumenti po Pedagoškim standardima i normativima za osnovno obrazovanje (Sl. glasnik USK 20/2024):
// struktura 40-satne radne sedmice psihologa (čl. 13. st. 2) i evidencija rada po radnom zadatku.

import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { Dokument } from './Print';
import { danasIso, nazivSkolskeGodine, prikaz } from '../lib/datum';
import { useRuta } from '../lib/router';
import { useImenik, usePostavke } from '../lib/podaci';
import {
  DANI_SEDMICE, IZVOR_NORME, kratkiNazivZadatka, OSTALI_POSLOVI, PODRUCJA, podrucje, opisZaUvid, provjeriRaspored, radnihSedmicaIzmedju, rasporedNorme,
  satiTekst, stavkeDnevnika, vrijemeRealizacije, zaokruzi,
} from '../lib/podrucja';
import { nazivDana } from '../lib/periodIzvjestaj';
import { definicija } from '../lib/obrasci';
import { instrument } from '../lib/instrumenti';
import { punoIme } from '../types';
import './print.css';

/** Neposredni odgojno-obrazovni rad stručnog saradnika – čl. 11. st. 4. */
export const NEPOSREDNI_RAD = [
  'opservacija redovne, izborne, dopunske i dodatne nastave, vannastavnih aktivnosti i kvalitete realizacije uloge razredništva',
  'savjetodavni rad s učenicima i njihovim roditeljima, nastavnicima, direktorom, stručnim saradnicima i ostalim sudionicima, individualno ili grupno',
  'realizacija časova odjeljenske zajednice',
  'opservacija nastavnog procesa radi učešća u izradi individualiziranih odgojno-obrazovnih programa i realizacije Programa sekundarne prevencije',
  'kolektivno i individualno usavršavanje',
  'prisustvovanje sjednicama stručnih organa',
  'vođenje pedagoške dokumentacije i ostali poslovi vezani za odgojno-obrazovni rad',
];

function Potpisi({ imePsihologa }: { imePsihologa: string }) {
  return (
    <div className="potpisi">
      <div className="potpis-polje"><div className="linija-potpisa" /><div>Psiholog{imePsihologa ? `: ${imePsihologa}` : ''}</div></div>
      <div className="potpis-polje mp">M.P.</div>
      <div className="potpis-polje"><div className="linija-potpisa" /><div>Saglasan: direktor škole</div></div>
    </div>
  );
}

export function PrintNorma({ godina }: { godina: number }) {
  const postavke = usePostavke();
  const r = rasporedNorme(postavke.rasporedNorme);
  const pr = provjeriRaspored(r);
  return (
    <Dokument naslov="STRUKTURA 40-SATNE RADNE SEDMICE PSIHOLOGA" podnaslov={`Školska ${nazivSkolskeGodine(godina)}. godina`}
      nazivFajla={`Struktura_radne_sedmice_psihologa_${godina}-${godina + 1}`} postavke={postavke}>
      <p className="tekst-obrasca">
        Na osnovu člana 13. stav (2) Pedagoških standarda i normativa za osnovno obrazovanje (Službeni glasnik USK, broj 20/2024)
        utvrđuje se struktura 40-satne radne sedmice psihologa škole za školsku {nazivSkolskeGodine(godina)}. godinu.
        Struktura i sedmični raspored služe kao osnov za godišnji program rada i rješenje o zaduženju.
      </p>

      <h2>1. Radni zadaci i sedmična norma (čl. 13. st. 2)</h2>
      <table className="tabela">
        <thead><tr><th className="n" style={{ width: '7%' }}>R. br.</th><th>Radni zadatak</th><th className="n" style={{ width: '13%' }}>Sati sedmično</th><th className="n" style={{ width: '10%' }}>Udio</th></tr></thead>
        <tbody>
          {PODRUCJA.map((p) => (
            <tr key={p.kod}><td className="n">{p.kod}.</td><td>{p.naziv}</td><td className="n">{p.sati}</td><td className="n">{Math.round((p.sati / 40) * 1000) / 10} %</td></tr>
          ))}
          <tr className="zbir ukupno"><td /><td>UKUPNO</td><td className="n">40</td><td className="n">100 %</td></tr>
        </tbody>
      </table>

      <h2>2. Sedmični raspored po danima</h2>
      <table className="tabela">
        <thead>
          <tr><th>Radni zadatak</th>{DANI_SEDMICE.map((d) => <th key={d} className="n">{d.slice(0, 3)}</th>)}<th className="n">Σ</th></tr>
        </thead>
        <tbody>
          {PODRUCJA.map((p) => (
            <tr key={p.kod}>
              <td>{p.kod}. {kratkiNazivZadatka(p.kod)}</td>
              {r[p.kod].map((h, i) => <td key={i} className="n">{h || ''}</td>)}
              <td className="n">{r[p.kod].reduce((a, b) => a + b, 0)}</td>
            </tr>
          ))}
          <tr className="zbir ukupno"><td>UKUPNO</td>{pr.poDanu.map((h, i) => <td key={i} className="n">{h}</td>)}<td className="n">{pr.ukupno}</td></tr>
        </tbody>
      </table>
      {pr.odstupanja.length > 0 && (
        <p style={{ fontSize: '9pt' }}>Napomena: raspored odstupa od norme za zadatke {pr.odstupanja.map((o) => `${o.kod} (${o.zbir} h umjesto ${o.norma} h)`).join(', ')}.</p>
      )}
      <p style={{ fontSize: '10pt' }}>Termin za prijem roditelja/staratelja: <strong>{postavke.terminRoditelji || '______________________'}</strong></p>

      <h2>3. Neposredni odgojno-obrazovni rad (čl. 11. st. 4)</h2>
      <p style={{ fontSize: '10pt', margin: '0 0 4pt' }}>U neposredni odgojno-obrazovni rad stručnog saradnika ubraja se:</p>
      <ul style={{ fontSize: '10pt', marginTop: 0 }}>{NEPOSREDNI_RAD.map((x) => <li key={x}>{x};</li>)}</ul>

      <h2>4. Napomene</h2>
      <ul style={{ fontSize: '10pt', marginTop: 0 }}>
        <li>Druge stručne poslove po nalogu direktora i organa upravljanja (čl. 13. st. 3) psiholog obavlja pod uslovom da se ne odnose na poslove iz 40-satne radne sedmice direktora i nastavnog osoblja; oni se u dnevniku rada vode odvojeno („{OSTALI_POSLOVI.naziv}“).</li>
        <li>Ostvarenje norme po zadacima prati se mjesečno kroz dnevnik rada i evidencioni list, a zbirno u polugodišnjem i godišnjem izvještaju.</li>
        <li>Normativ (čl. 11. st. 5): škola s 250–400 učenika ima, uz jednog pedagoga, 0,5 izvršioca psihologa; škola s više od 400 učenika 1 izvršioca psihologa.</li>
      </ul>
      <p style={{ fontSize: '9pt' }}>Izvor: {IZVOR_NORME}</p>
      <Potpisi imePsihologa={postavke.imePsihologa} />
    </Dokument>
  );
}

export function PrintPodrucje({ godina, kod }: { godina: number; kod: number }) {
  const ruta = useRuta();
  const postavke = usePostavke();
  const { poSifri } = useImenik();
  const danas = danasIso();
  const krajGodine = `${godina + 1}-08-31`;
  const od = ruta.upit.get('od') || [`${godina}-09-01`, postavke.pocetakRada ?? ''].sort().pop()!;
  const doD = ruta.upit.get('do') || (danas < krajGodine ? danas : krajGodine);
  const uvid = ruta.upit.get('uvid') === '1';
  const p = useLiveQuery(async () => {
    const [razgovori, radionice, saradnja, aktivnosti, plan, obrasci, testiranja] = await Promise.all([
      db.razgovori.toArray(), db.radionice.toArray(), db.saradnja.toArray(), db.aktivnosti.toArray(),
      db.plan.where('skolskaGodina').equals(godina).toArray(), db.obrasci.toArray(), db.testiranja.toArray(),
    ]);
    return { razgovori, radionice, saradnja, aktivnosti, plan, obrasci, testiranja };
  }, [godina]);
  if (!p) return <p style={{ padding: 24 }}>Učitavam…</p>;

  const zad = podrucje(kod);
  const stavke = stavkeDnevnika(p, od, doD).filter((s) => s.podrucje === kod);
  const sedmica = radnihSedmicaIzmedju(od, doD);
  const norma = zad.sati * sedmica;
  const ukupnoMin = stavke.reduce((s, x) => s + x.minuta, 0);
  const imena = !uvid && postavke.imenaUDokumentima !== false;
  const ucenik = (s: string) => {
    if (!s) return '';
    const x = poSifri.get(s);
    return imena && punoIme(x) ? `${punoIme(x)} (${s})` : [s, x?.razred].filter(Boolean).join(', ');
  };
  const plan = p.plan.filter((s) => s.podrucje === kod);
  const uPer = (d: string) => !!d && d >= od && d <= doD;
  const obrasci = kod === 3 ? p.obrasci.filter((o) => uPer(o.datum)).sort((a, b) => a.datum.localeCompare(b.datum)) : [];
  const testiranja = kod === 9 || kod === 5 ? p.testiranja.filter((t) => uPer(t.datum)).sort((a, b) => a.datum.localeCompare(b.datum)) : [];
  const naziv = kod ? `${kod}. ${zad.naziv}` : zad.naziv;

  return (
    <Dokument naslov="EVIDENCIJA RADA PO RADNOM ZADATKU" podnaslov={`${naziv} · ${nazivSkolskeGodine(godina)} · od ${prikaz(od)} do ${prikaz(doD)}${uvid ? ' · za uvid' : ''}`}
      nazivFajla={`Evidencija_zadatak_${String(kod).padStart(2, '0')}_${od}_${doD}${uvid ? '_uvid' : ''}`} postavke={postavke}>
      <table className="podaci-tab">
        <tbody>
          <tr><th>Radni zadatak</th><td>{naziv}</td></tr>
          <tr><th>Sedmična norma</th><td>{kod ? `${zad.sati} h (čl. 13. st. 2 Pedagoških standarda USK)` : 'izvan 40-satne sedmice (čl. 13. st. 3)'}</td></tr>
          <tr><th>Period</th><td>{prikaz(od)} – {prikaz(doD)} (≈ {sedmica} radnih sedmica)</td></tr>
          <tr><th>Evidentirano</th><td><strong>{satiTekst(ukupnoMin)}</strong>{kod ? ` (norma za period ≈ ${zaokruzi(norma)} h)` : ''} · {stavke.length} unosa</td></tr>
        </tbody>
      </table>

      {kod > 0 && plan.length > 0 && (
        <>
          <h2>Planirano godišnjim programom</h2>
          <table className="lista-tab">
            <thead><tr><th className="n" style={{ width: '6%' }}>Rb</th><th>Sadržaj rada</th><th style={{ width: '20%' }}>Vrijeme realizacije</th><th style={{ width: '20%' }}>Realizovano (mjeseci)</th></tr></thead>
            <tbody>
              {plan.map((s, i) => (
                <tr key={s.id}><td className="n">{i + 1}.</td><td className="tekst-celija">{s.sadrzaj}</td><td>{vrijemeRealizacije(s.mjeseci)}</td><td>{s.realizovano.length ? [...s.realizovano].sort().map((m) => `${m.slice(5)}/${m.slice(2, 4)}`).join(', ') : ''}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2>Realizovano (dnevnik rada)</h2>
      {stavke.length === 0 ? <p>U ovom periodu nema evidentiranog rada za ovaj zadatak.</p> : (
        <table className="lista-tab">
          <thead><tr><th className="n" style={{ width: '5%' }}>Rb</th><th style={{ width: '14%' }}>Datum</th><th>Opis rada</th><th style={{ width: '20%' }}>Učenik</th><th className="n" style={{ width: '10%' }}>Trajanje</th></tr></thead>
          <tbody>
            {stavke.map((s, i) => (
              <tr key={s.id}>
                <td className="n">{i + 1}</td>
                <td>{`${nazivDana(s.datum).slice(0, 3)}, ${prikaz(s.datum)}`}</td>
                <td className="tekst-celija">{uvid ? opisZaUvid(s.vrsta) : s.opis}</td>
                <td>{ucenik(s.sifra)}</td>
                <td className="n">{satiTekst(s.minuta)}</td>
              </tr>
            ))}
            <tr className="zbir"><td colSpan={4}>Ukupno</td><td className="n">{satiTekst(ukupnoMin)}</td></tr>
          </tbody>
        </table>
      )}

      {kod === 3 && (
        <>
          <h2>Sačinjeni dokumenti (obrasci)</h2>
          {obrasci.length === 0 ? <p>Nema popunjenih obrazaca u periodu.</p> : (
            <table className="lista-tab">
              <thead><tr><th className="n" style={{ width: '5%' }}>Rb</th><th style={{ width: '14%' }}>Datum</th><th>Dokument</th><th style={{ width: '26%' }}>Učenik</th></tr></thead>
              <tbody>{obrasci.map((o, i) => <tr key={o.id}><td className="n">{i + 1}</td><td>{prikaz(o.datum)}</td><td>{definicija(o.vrsta)?.naziv ?? o.vrsta}</td><td>{ucenik(o.sifra)}</td></tr>)}</tbody>
            </table>
          )}
        </>
      )}

      {(kod === 9 || kod === 5) && testiranja.length > 0 && (
        <>
          <h2>{kod === 9 ? 'Ispitivanja, upitnici i sociometrija' : 'Psihološka ispitivanja učenika'}</h2>
          <table className="lista-tab">
            <thead><tr><th className="n" style={{ width: '5%' }}>Rb</th><th style={{ width: '14%' }}>Datum</th><th>Instrument</th><th style={{ width: '26%' }}>Učenik / razred</th></tr></thead>
            <tbody>{testiranja.map((t, i) => { const ins = instrument(t.instrument); return <tr key={t.id}><td className="n">{i + 1}</td><td>{prikaz(t.datum)}</td><td>{ins ? `${ins.kratko} – ${ins.naziv}` : t.instrument}</td><td>{t.sifra ? ucenik(t.sifra) : `razred ${t.razred}`}</td></tr>; })}</tbody>
          </table>
        </>
      )}

      <p style={{ fontSize: '9pt' }}>
        Evidentirani su unosi iz aplikacije (razgovori, radionice, saradnja, ostale aktivnosti) svrstani u radni zadatak automatski ili ručno; zadano trajanje kad nije upisano: razgovor 45, radionica 45, saradnja 30, aktivnost 45 min. Norma = sedmična norma × broj radnih sedmica (bez praznika). Izvor: {IZVOR_NORME}
      </p>
    </Dokument>
  );
}
