import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { Dokument } from './Print';
import { danasIso, nazivSkolskeGodine, prikaz } from '../lib/datum';
import { useRuta } from '../lib/router';
import { useImenik, usePostavke } from '../lib/podaci';
import { formatVrijednosti, instrument, NAZIV_INFORMANTA, type Informant } from '../lib/instrumenti';
import { punoIme } from '../types';
import { spolUcenika } from '../lib/veze';
import './print.css';

export type VrstaEvidencije = 'roditelji' | 'skola' | 'institucije' | 'radionice' | 'testiranja' | 'pracenje' | 'nasilje';

export const EVIDENCIJE: Record<VrstaEvidencije, { naslov: string; kratko: string; opis: string }> = {
  pracenje: { naslov: 'SPISAK UČENIKA U PRAĆENJU', kratko: 'Spisak učenika u praćenju', opis: 'Učenici označeni „u praćenju“ i svi s otvorenim slučajem: broj kontakata, razlog, status, sljedeći kontakt.' },
  roditelji: { naslov: 'EVIDENCIJA SARADNJE S RODITELJIMA', kratko: 'Saradnja s roditeljima', opis: 'Svi razgovori i kontakti s roditeljima/starateljima: datum, učenik, način, razlog, dogovor.' },
  skola: { naslov: 'EVIDENCIJA SARADNJE S NASTAVNICIMA I STRUČNOM SLUŽBOM', kratko: 'Saradnja s nastavnicima i stručnom službom', opis: 'Razrednici, nastavnici, pedagog, direktor: konsultacije, dogovori i preporuke.' },
  institucije: { naslov: 'EVIDENCIJA SARADNJE S INSTITUCIJAMA', kratko: 'Saradnja s institucijama', opis: 'Centar za socijalni rad, Centar za mentalno zdravlje, dom zdravlja, policija, Pedagoški zavod i drugi.' },
  radionice: { naslov: 'EVIDENCIJA RADIONICA I GRUPNOG RADA', kratko: 'Radionice i grupni rad', opis: 'Sve radionice: datum, razred, tema, oblast, ciljna grupa, broj učesnika, trajanje.' },
  nasilje: { naslov: 'EVIDENTNI LIST PRIJAVA SLUČAJEVA NASILJA KOJE UKLJUČUJE DJECU', kratko: 'Evidentni list slučajeva nasilja (Obrazac 2)', opis: 'Obrazac 2 Protokola o postupanju: datum prijave, dijete, vrsta i nivo nasilja, opis, poduzete radnje i preventivne mjere – iz obrazaca „Zapisnik o postupanju“ i „Evidencija – slučaj nasilja“ te razgovora s razlogom nasilja.' },
  testiranja: { naslov: 'EVIDENCIJA PSIHOLOŠKIH ISPITIVANJA', kratko: 'Psihološka ispitivanja', opis: 'Primijenjeni instrumenti i sociometrija: ko, kada, šta i opšti nivo rezultata (bez odgovora).' },
};

const RODITELJ = /roditelj|staratelj/i;
const SKOLA = /razrednik|nastavnik|pedagog|direktor|sociolog|asistent/i;
const u = (d: string, od: string, do_: string) => !!d && d >= od && d <= do_;

export function PrintEvidencija({ vrsta }: { vrsta: VrstaEvidencije }) {
  const ruta = useRuta();
  const postavke = usePostavke();
  const { poSifri, razrednik } = useImenik();
  const g = postavke.skolskaGodinaPocetak;
  const od = ruta.upit.get('od') || [`${g}-09-01`, postavke.pocetakRada ?? ''].sort().pop()!;
  const doD = ruta.upit.get('do') || danasIso();
  const uvid = ruta.upit.get('uvid') === '1';
  const p = useLiveQuery(async () => {
    const [ucenici, razgovori, saradnja, radionice, testiranja, obrasci] = await Promise.all([db.ucenici.toArray(), db.razgovori.toArray(), db.saradnja.toArray(), db.radionice.toArray(), db.testiranja.toArray(), db.obrasci.toArray()]);
    return { ucenici, razgovori, saradnja, radionice, testiranja, obrasci };
  }, []);
  const def = EVIDENCIJE[vrsta];
  if (!def) return <p style={{ padding: 24 }}>Nepoznata evidencija.</p>;
  if (!p) return <p style={{ padding: 24 }}>Učitavam…</p>;
  const imena = postavke.imenaUDokumentima !== false && !uvid;
  const uc = (s: string) => {
    if (!s) return '';
    const x = poSifri.get(s);
    return `${imena && punoIme(x) ? `${punoIme(x)} (${s})` : s}${x?.razred ? `, ${x.razred}` : ''}`;
  };
  const podnaslov = `${nazivSkolskeGodine(g)} · od ${prikaz(od)} do ${prikaz(doD)}${uvid ? ' · verzija za uvid (šifre, bez sadržaja)' : ''}`;
  const nazivFajla = `Evidencija_${vrsta}_${od}_${doD}`;

  let tabela: JSX.Element;
  let broj = 0;
  if (vrsta === 'roditelji' || vrsta === 'skola' || vrsta === 'institucije') {
    const izSaradnje = p.saradnja.filter((s) => u(s.datum, od, doD)).filter((s) =>
      vrsta === 'roditelji' ? RODITELJ.test(s.ustanovaOsoba) : vrsta === 'skola' ? !RODITELJ.test(s.ustanovaOsoba) && SKOLA.test(s.ustanovaOsoba) : !RODITELJ.test(s.ustanovaOsoba) && !SKOLA.test(s.ustanovaOsoba))
      .map((s) => ({ id: s.id, datum: s.datum, ucenik: s.sifra, ko: [s.ustanovaOsoba, s.opisOsobe].filter(Boolean).join(' – '), nacin: s.nacin, razlog: s.razlog, ishod: s.dogovorIshod, min: s.trajanjeMin ?? 30 }));
    const izRazgovora = vrsta === 'institucije' ? [] : p.razgovori.filter((r) => u(r.datum, od, doD) && (vrsta === 'roditelji' ? /roditelj/i.test(r.vrstaKontakta) : /razrednik|nastavnik/i.test(r.vrstaKontakta)))
      .map((r) => ({ id: r.id, datum: r.datum, ucenik: r.sifra, ko: vrsta === 'roditelji' ? 'Roditelj/staratelj' : 'Razrednik/nastavnik', nacin: 'Razgovor', razlog: r.razlog, ishod: [r.preporuke, r.sljedeciKorak].filter(Boolean).join(' '), min: r.trajanjeMin ?? 45 }));
    const redovi = [...izSaradnje, ...izRazgovora].sort((a, b) => a.datum.localeCompare(b.datum));
    broj = redovi.length;
    tabela = (
      <table className="lista-tab">
        <thead><tr><th className="n" style={{ width: '4%' }}>Rb</th><th style={{ width: '10%' }}>Datum</th><th style={{ width: '16%' }}>Učenik</th><th style={{ width: '13%' }}>{vrsta === 'roditelji' ? 'Ko' : 'Osoba / ustanova'}</th><th style={{ width: '9%' }}>Način</th><th>Razlog</th>{!uvid && <th style={{ width: '22%' }}>Dogovor / ishod</th>}<th className="n" style={{ width: '5%' }}>Min</th></tr></thead>
        <tbody>
          {redovi.map((r, i) => (
            <tr key={r.id}><td className="n">{i + 1}</td><td>{prikaz(r.datum)}</td><td>{uc(r.ucenik)}</td><td>{r.ko}</td><td>{r.nacin}</td><td className="tekst-celija">{r.razlog}</td>{!uvid && <td className="tekst-celija">{r.ishod}</td>}<td className="n">{r.min}</td></tr>
          ))}
        </tbody>
      </table>
    );
  } else if (vrsta === 'radionice') {
    const redovi = p.radionice.filter((r) => u(r.datum, od, doD)).sort((a, b) => a.datum.localeCompare(b.datum));
    broj = redovi.length;
    tabela = (
      <table className="lista-tab">
        <thead><tr><th className="n" style={{ width: '5%' }}>Rb</th><th style={{ width: '11%' }}>Datum</th><th style={{ width: '9%' }}>Razred</th><th>Tema</th><th style={{ width: '20%' }}>Oblast</th><th style={{ width: '11%' }}>Ciljna grupa</th><th className="n" style={{ width: '8%' }}>Učesn.</th><th className="n" style={{ width: '6%' }}>Min</th></tr></thead>
        <tbody>
          {redovi.map((r, i) => <tr key={r.id}><td className="n">{i + 1}</td><td>{prikaz(r.datum)}</td><td>{r.razred}</td><td>{r.tema}</td><td>{r.oblast}</td><td>{r.ciljnaGrupa}</td><td className="n">{r.brojUcesnika ?? ''}</td><td className="n">{r.trajanjeMin ?? 45}</td></tr>)}
          <tr className="zbir"><td colSpan={6}>Ukupno učesnika</td><td className="n">{redovi.reduce((s, r) => s + (Number(r.brojUcesnika) || 0), 0)}</td><td /></tr>
        </tbody>
      </table>
    );
  } else if (vrsta === 'nasilje') {
    const izObrazaca = p.obrasci.filter((o) => (o.vrsta === 'nasilje' || o.vrsta === 'zapisnik-postupanje') && u(o.datum, od, doD)).map((o) => ({
      id: o.id, datum: o.datum, sifra: o.sifra, vrstaN: [o.polja.oblik, o.polja.nivo].filter(Boolean).join(', '), opis: o.polja.opis ?? '',
      radnje: [o.polja.koraci ?? o.polja.mjere, o.polja.izvijesten && `Izviješteni: ${o.polja.izvijesten}`, o.polja.obavijesteni && `Obaviješteni: ${o.polja.obavijesteni}`, o.polja.rjesenje].filter(Boolean).join('\n'),
      prevencija: o.polja.pracenje ?? '',
    }));
    const vec = new Set(izObrazaca.map((r) => `${r.datum}|${r.sifra}`));
    const izRazgovora = p.razgovori.filter((r) => u(r.datum, od, doD) && /nasilj/i.test(r.razlog) && !vec.has(`${r.datum}|${r.sifra}`)).map((r) => ({
      id: r.id, datum: r.datum, sifra: r.sifra, vrstaN: r.razlog, opis: r.biljeske, radnje: [r.zakljucak, r.sljedeciKorak].filter(Boolean).join('\n'), prevencija: r.preporuke,
    }));
    const redovi = [...izObrazaca, ...izRazgovora].sort((a, b) => a.datum.localeCompare(b.datum));
    broj = redovi.length;
    const dijete = (s: string) => {
      const x = s ? poSifri.get(s) : undefined;
      if (!x) return s;
      return [uc(s), spolUcenika(x)].filter(Boolean).join(' · ');
    };
    tabela = (
      <table className="lista-tab">
        <thead><tr><th className="n" style={{ width: '4%' }}>Rb</th><th style={{ width: '10%' }}>Datum prijave</th><th style={{ width: '15%' }}>Dijete (razred, spol)</th><th style={{ width: '12%' }}>Vrsta / nivo nasilja</th>{!uvid && <th>Opis situacije</th>}<th style={{ width: uvid ? undefined : '22%' }}>Poduzete radnje</th><th style={{ width: '16%' }}>Preventivne mjere</th></tr></thead>
        <tbody>
          {redovi.map((r, i) => (
            <tr key={r.id}><td className="n">{i + 1}</td><td>{prikaz(r.datum)}</td><td>{dijete(r.sifra)}</td><td>{r.vrstaN}</td>{!uvid && <td className="tekst-celija">{r.opis}</td>}<td className="tekst-celija">{r.radnje}</td><td className="tekst-celija">{r.prevencija}</td></tr>
          ))}
        </tbody>
      </table>
    );
  } else if (vrsta === 'testiranja') {
    const redovi = p.testiranja.filter((t) => u(t.datum, od, doD)).sort((a, b) => a.datum.localeCompare(b.datum));
    broj = redovi.length;
    tabela = (
      <table className="lista-tab">
        <thead><tr><th className="n" style={{ width: '5%' }}>Rb</th><th style={{ width: '11%' }}>Datum</th><th style={{ width: '22%' }}>Učenik / razred</th><th style={{ width: '20%' }}>Instrument</th><th style={{ width: '14%' }}>Popunio</th><th>{uvid ? 'Napomena' : 'Opšti rezultat'}</th></tr></thead>
        <tbody>
          {redovi.map((t, i) => {
            const ins = instrument(t.instrument);
            const gl = t.rezultat.find((r) => r.id === 'uk') ?? t.rezultat[0];
            const povisen = t.rezultat.some((r) => r.nivo === 'povisen' || r.nivo === 'alarm') || t.upozorenja.length > 0;
            return (
              <tr key={t.id}>
                <td className="n">{i + 1}</td><td>{prikaz(t.datum)}</td>
                <td>{t.sifra ? uc(t.sifra) : `Razred ${t.razred}`}</td>
                <td>{ins?.kratko ?? t.instrument}{ins ? ` – ${ins.naziv}` : ''}</td>
                <td>{t.instrument === 'sociometrija' ? 'učenici razreda' : NAZIV_INFORMANTA[t.informant as Informant] ?? t.informant}</td>
                <td className="tekst-celija">{uvid ? (povisen ? 'potrebno praćenje' : 'urađeno') : t.instrument === 'sociometrija' ? t.rezultat.map((r) => `${r.naziv}: ${formatVrijednosti(r.vrijednost)}`).join('; ') : gl ? `${gl.naziv}: ${formatVrijednosti(gl.vrijednost)}${gl.opis ? ` – ${gl.opis}` : ''}${t.upozorenja.length ? ' · ⚠ upozorenje' : ''}` : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  } else {
    // pracenje
    const poUceniku = new Map<string, typeof p.razgovori>();
    for (const r of p.razgovori) { const l = poUceniku.get(r.sifra) ?? []; l.push(r); poUceniku.set(r.sifra, l); }
    const redovi = p.ucenici.map((x) => {
      const l = (poUceniku.get(x.sifra) ?? []).sort((a, b) => a.datum.localeCompare(b.datum) || a.createdAt.localeCompare(b.createdAt));
      const z = l[l.length - 1];
      return { x, l, z };
    }).filter(({ x, z }) => x.uPracenju || (z && !['Zatvoren', 'Upućen dalje'].includes(z.statusSlucaja)))
      .sort((a, b) => a.x.razred.localeCompare(b.x.razred, 'bs', { numeric: true }) || (a.x.prezime || '').localeCompare(b.x.prezime || '', 'bs'));
    broj = redovi.length;
    tabela = (
      <table className="lista-tab">
        <thead><tr><th className="n" style={{ width: '5%' }}>Rb</th><th style={{ width: '22%' }}>Učenik</th><th style={{ width: '15%' }}>Razrednik</th><th className="n" style={{ width: '7%' }}>Kont.</th><th style={{ width: '11%' }}>Prvi / zadnji</th><th>Razlog (zadnji)</th><th style={{ width: '11%' }}>Status</th><th style={{ width: '10%' }}>Sljedeći</th></tr></thead>
        <tbody>
          {redovi.map(({ x, l, z }, i) => (
            <tr key={x.id}>
              <td className="n">{i + 1}</td><td>{uc(x.sifra)}</td><td>{razrednik.get(x.razred) ?? ''}</td><td className="n">{l.length}</td>
              <td>{l[0] ? `${prikaz(l[0].datum)}${l.length > 1 ? `\n${prikaz(z!.datum)}` : ''}` : '—'}</td>
              <td>{z?.razlog ?? (x.napomena && !uvid ? x.napomena : '')}</td><td>{z?.statusSlucaja ?? 'u praćenju'}</td><td>{z?.datumSljedecegKontakta ? prikaz(z.datumSljedecegKontakta) : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <Dokument naslov={def.naslov} podnaslov={podnaslov} nazivFajla={nazivFajla} postavke={postavke}>
      <p className="malo-print">{def.opis} Ukupno zapisa: <strong>{broj}</strong>.</p>
      {vrsta === 'nasilje' && <p className="malo-print">Nivoi: I – rješava razrednik/škola; II – uz stručnu službu i roditelje; III – uz vanjske institucije (CSR, policija, zdravstvo). Sumnja na zlostavljanje djeteta se ne istražuje u školi – odmah se prijavljuje nadležnima.</p>}
      {broj === 0 ? <p>U ovom periodu nema zapisa.</p> : tabela}
    </Dokument>
  );
}

export function PrintTeskoce() {
  const postavke = usePostavke();
  const { razrednik } = useImenik();
  const ucenici = useLiveQuery(() => db.ucenici.toArray(), []);
  if (!ucenici) return <p style={{ padding: 24 }}>Učitavam…</p>;
  const imena = postavke.imenaUDokumentima !== false;
  const lista = ucenici.filter((u) => u.sTeskocama).sort((a, b) => a.razred.localeCompare(b.razred, 'bs', { numeric: true }) || (a.prezime || '').localeCompare(b.prezime || '', 'bs'));
  return (
    <Dokument naslov="SPISAK UČENIKA S TEŠKOĆAMA" podnaslov={`${nazivSkolskeGodine(postavke.skolskaGodinaPocetak)} · stanje na dan ${prikaz(danasIso())}`} nazivFajla="Spisak_ucenika_s_teskocama" postavke={postavke}>
      <p className="malo-print">Zakon o osnovnom odgoju i obrazovanju USK, čl. 23 – individualni program za svakog učenika s teškoćama. Ukupno: <strong>{lista.length}</strong>.</p>
      <table className="lista-tab">
        <thead><tr><th className="n" style={{ width: '5%' }}>Rb</th><th style={{ width: '24%' }}>Učenik</th><th style={{ width: '8%' }}>Razred</th><th style={{ width: '16%' }}>Razrednik</th><th>Nalazi / podrška</th><th style={{ width: '18%' }}>Otvoreno</th></tr></thead>
        <tbody>{lista.map((u, i) => <tr key={u.id}><td className="n">{i + 1}</td><td>{imena && punoIme(u) ? `${punoIme(u)} (${u.sifra})` : u.sifra}</td><td>{u.razred}</td><td>{razrednik.get(u.razred) ?? ''}</td><td className="tekst-celija">{u.teskoce}</td><td>{u.teskoceZadatak}</td></tr>)}</tbody>
      </table>
      {postavke.teskoceKontakti && <p className="malo-print" style={{ whiteSpace: 'pre-wrap' }}>Kontakti: {postavke.teskoceKontakti}</p>}
    </Dokument>
  );
}
