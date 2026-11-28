// Detaljan izvještaj o radu za bilo koji period: šta je urađeno, kako, koja je korist,
// šta je zapaženo i šta je plan. Automatski nacrt se pravi iz evidencije (bez interneta),
// a AI ga može napisati kao tekući tekst (uz anonimizaciju).

import { prikaz, razlikaDana } from './datum';
import { anonimizuj, opisPerioda, type UlazPerioda } from './periodIzvjestaj';
import { evidencijaPoPodrucjima, satiTekst, stavkeDnevnika } from './podrucja';
import { instrument } from './instrumenti';
import { definicija } from './obrasci';
import type { BrzaBiljeska, PlanStavka, PopunjenObrazac, Testiranje } from '../types';

export interface UlazDetaljno extends UlazPerioda {
  brzeBiljeske: BrzaBiljeska[];
  testiranja: Testiranje[];
  obrasci: PopunjenObrazac[];
  plan: PlanStavka[];
}

export interface Sekcije { sta: string[]; kako: string[]; korist: string[]; zapazanja: string[]; plan: string[] }
export const NASLOVI_SEKCIJA: [keyof Sekcije, string][] = [
  ['sta', '1. Šta je urađeno'],
  ['kako', '2. Kako je rađeno – metode i oblici rada'],
  ['korist', '3. Korist i efekti rada'],
  ['zapazanja', '4. Zapažanja'],
  ['plan', '5. Preporuke i plan za naredni period'],
];

const u = (d: string, od: string, do_: string) => !!d && d >= od && d <= do_;
const ZATVORENI = ['Zatvoren', 'Upućen dalje'];
const RODITELJ = /roditelj|staratelj/i;
const SKOLA = /razrednik|nastavnik|pedagog|direktor|sociolog|asistent/i;

function oblik(n: number, a: string, b: string, c: string) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return a;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return b;
  return c;
}
function prebroj(lista: string[]): [string, number][] {
  const m = new Map<string, number>();
  for (const x of lista.filter(Boolean)) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}
const nabroji = (p: [string, number][], max = 4) => p.slice(0, max).map(([k, n]) => `${k.toLowerCase()} (${n})`).join(', ');
const kratko = (t: string, n = 160) => { const x = t.replace(/\s+/g, ' ').trim(); return x.length > n ? `${x.slice(0, n - 1)}…` : x; };

export interface Detaljno {
  sekcije: Sekcije;
  minuta: number;
  poPodrucjima: { kod: number; naziv: string; sati: number; norma: number }[];
  brojSedmica: number;
}

export function detaljanIzvjestaj(ulaz: UlazDetaljno, od: string, do_: string, opcije: { biljeske: boolean; imeZa: (sifra: string) => string }): Detaljno {
  const razg = ulaz.razgovori.filter((r) => u(r.datum, od, do_));
  const sar = ulaz.saradnja.filter((s) => u(s.datum, od, do_));
  const rad = ulaz.radionice.filter((r) => u(r.datum, od, do_));
  const akt = ulaz.aktivnosti.filter((a) => u(a.datum, od, do_));
  const test = ulaz.testiranja.filter((t) => u(t.datum, od, do_));
  const obr = ulaz.obrasci.filter((o) => u(o.datum, od, do_));
  const bilj = ulaz.brzeBiljeske.filter((b) => u(b.datum, od, do_));

  const sRazg = razg.filter((r) => /učenik/i.test(r.vrstaKontakta) || !/roditelj|razrednik|nastavnik/i.test(r.vrstaKontakta));
  const razgRoditelji = razg.filter((r) => /roditelj/i.test(r.vrstaKontakta));
  const razgNastavnici = razg.filter((r) => /razrednik|nastavnik/i.test(r.vrstaKontakta));
  const sarRod = sar.filter((s) => RODITELJ.test(s.ustanovaOsoba));
  const sarSkola = sar.filter((s) => !RODITELJ.test(s.ustanovaOsoba) && SKOLA.test(s.ustanovaOsoba));
  const sarInst = sar.filter((s) => !RODITELJ.test(s.ustanovaOsoba) && !SKOLA.test(s.ustanovaOsoba));
  const ucenika = new Set(sRazg.map((r) => r.sifra)).size;
  const ucesnika = rad.reduce((s, r) => s + (Number(r.brojUcesnika) || 0), 0);
  const zamjene = akt.filter((a) => /zamjena/i.test(a.vrsta));
  const coz = akt.filter((a) => /odjeljensk/i.test(a.vrsta));
  const usavr = akt.filter((a) => /usavršavanj/i.test(a.vrsta));
  const ostaleAkt = akt.filter((a) => !zamjene.includes(a) && !coz.includes(a) && !usavr.includes(a));
  const testInd = test.filter((t) => t.instrument !== 'sociometrija');
  const socio = test.filter((t) => t.instrument === 'sociometrija');
  const povisenih = testInd.filter((t) => t.rezultat.some((r) => r.nivo === 'povisen' || r.nivo === 'alarm') || t.upozorenja.length).length;

  // zadnji status po učeniku na kraju perioda
  const zadnji = new Map<string, (typeof razg)[number]>();
  for (const r of [...ulaz.razgovori].filter((r) => r.datum <= do_).sort((a, b) => a.datum.localeCompare(b.datum) || a.createdAt.localeCompare(b.createdAt))) zadnji.set(r.sifra, r);
  const statusi = prebroj([...new Set(razg.map((r) => r.sifra))].map((s) => zadnji.get(s)?.statusSlucaja ?? ''));

  const dnevnik = stavkeDnevnika(ulaz, od, do_);
  const minuta = dnevnik.reduce((s, x) => s + x.minuta, 0);
  const dana = razlikaDana(od, do_) + 1;
  const brojSedmica = Math.max(1, Math.round(dana / 7));
  const poPodrucjima = evidencijaPoPodrucjima(dnevnik, brojSedmica).map((r) => ({ kod: r.kod, naziv: r.naziv, sati: r.ostvareno, norma: r.norma }));

  const S: Sekcije = { sta: [], kako: [], korist: [], zapazanja: [], plan: [] };

  // ---- 1. Šta je urađeno ----
  if (sRazg.length) S.sta.push(`Individualni rad s učenicima: ${sRazg.length} ${oblik(sRazg.length, 'razgovor', 'razgovora', 'razgovora')} s ${ucenika} ${oblik(ucenika, 'učenikom', 'učenika', 'učenika')}${prebroj(sRazg.map((r) => r.vrstaKontakta)).length > 1 ? ` (${nabroji(prebroj(sRazg.map((r) => r.vrstaKontakta)))})` : ''}. Razlozi: ${nabroji(prebroj(sRazg.map((r) => r.razlog))) || 'nisu navedeni'}.`);
  const rod = sarRod.length + razgRoditelji.length;
  if (rod) S.sta.push(`Rad s roditeljima: ${rod} ${oblik(rod, 'kontakt', 'kontakta', 'kontakata')}${sarRod.length ? ` (${nabroji(prebroj(sarRod.map((s) => s.nacin)))})` : ''}.`);
  const skola = sarSkola.length + razgNastavnici.length;
  if (skola) S.sta.push(`Saradnja s razrednicima, nastavnicima, stručnom službom i direktorom: ${skola} ${oblik(skola, 'kontakt', 'kontakta', 'kontakata')} (${nabroji(prebroj([...sarSkola.map((s) => s.ustanovaOsoba), ...razgNastavnici.map(() => 'razrednik/nastavnik')]))}).`);
  if (sarInst.length) S.sta.push(`Saradnja s institucijama: ${nabroji(prebroj(sarInst.map((s) => s.ustanovaOsoba)), 6)}.`);
  if (rad.length) S.sta.push(`Radionice i grupni rad: ${rad.length} ${oblik(rad.length, 'radionica', 'radionice', 'radionica')}${ucesnika ? ` s ukupno ${ucesnika} ${oblik(ucesnika, 'učesnikom', 'učesnika', 'učesnika')}` : ''}: ${rad.map((r) => `„${r.tema || 'bez teme'}“${r.razred ? ` (${r.razred})` : ''}`).join(', ')}.`);
  if (testInd.length) S.sta.push(`Psihološka procjena: ${testInd.length} ${oblik(testInd.length, 'primjena', 'primjene', 'primjena')} instrumenata (${nabroji(prebroj(testInd.map((t) => instrument(t.instrument)?.kratko ?? t.instrument)), 6)}).`);
  if (socio.length) S.sta.push(`Sociometrijsko ispitivanje odnosa u razredu: ${socio.map((t) => t.razred).join(', ')}.`);
  if (zamjene.length) S.sta.push(`Zamjene odsutnih nastavnika: ${zamjene.length}.`);
  if (coz.length) S.sta.push(`Časovi odjeljenske zajednice: ${coz.length}${coz.some((a) => a.tema) ? ` (${coz.filter((a) => a.tema).map((a) => `${a.razred ? `${a.razred}: ` : ''}${a.tema}`).slice(0, 4).join('; ')})` : ''}.`);
  if (usavr.length) S.sta.push(`Stručno usavršavanje: ${usavr.map((a) => a.tema || a.predmet || 'edukacija').join('; ')}.`);
  if (ostaleAkt.length) S.sta.push(`Ostale aktivnosti: ${nabroji(prebroj(ostaleAkt.map((a) => a.vrsta)), 6)}.`);
  if (obr.length) S.sta.push(`Pisana dokumentacija: ${nabroji(prebroj(obr.map((o) => definicija(o.vrsta)?.naziv ?? o.vrsta)), 6)}.`);
  if (bilj.length) S.sta.push(`Zabilješke i opservacije: ${bilj.length} (${nabroji(prebroj(bilj.map((b) => b.kategorija ?? 'bilješka')))}).`);
  if (minuta) S.sta.push(`Ukupno evidentirano vrijeme: ${satiTekst(minuta)}; najviše u područjima: ${poPodrucjima.filter((p) => p.sati > 0).sort((a, b) => b.sati - a.sati).slice(0, 3).map((p) => `${p.naziv.toLowerCase()} (${p.sati} h)`).join(', ')}.`);
  if (!S.sta.length) S.sta.push('U ovom periodu nije evidentirana nijedna aktivnost.');

  // ---- 2. Kako ----
  if (sRazg.length) S.kako.push('Individualni savjetodavni razgovori s učenicima: aktivno slušanje, procjena potreba i dogovor o konkretnim koracima podrške.');
  if (razg.some((r) => /opservacij/i.test(r.vrstaKontakta)) || bilj.some((b) => /opservacij/i.test(b.kategorija ?? ''))) S.kako.push('Opservacija učenika na času i u neformalnim situacijama (odmor, hodnik).');
  if (rad.length) S.kako.push(`Grupni rad kroz radionice (${nabroji(prebroj(rad.map((r) => r.oblast)), 3) || 'socio-emocionalno učenje'}): iskustveno učenje, rad u parovima i grupama, igra uloga, refleksija i izlazne kartice.`);
  if (testInd.length) S.kako.push(`Primjena psiholoških instrumenata kao skrininga (${[...new Set(testInd.map((t) => instrument(t.instrument)?.kratko ?? t.instrument))].join(', ')}), uz tumačenje u kontekstu razgovora i podataka nastavnika i roditelja.`);
  if (socio.length) S.kako.push('Sociometrijska metoda (pozitivni kriteriji izbora) za uvid u odnose i uključenost učenika u razredu.');
  if (rod) S.kako.push('Savjetodavni rad i konsultacije s roditeljima (individualni sastanci, telefonski kontakti), uz dogovor o zajedničkim koracima.');
  if (skola) S.kako.push('Konsultacije i timski rad s razrednicima, nastavnicima, pedagogom i direktorom.');
  if (sarInst.length) S.kako.push('Saradnja i razmjena informacija s vanjskim institucijama u skladu s protokolima i zaštitom podataka.');
  if (zamjene.length || coz.length) S.kako.push('Neposredan rad s odjeljenjima tokom zamjena i časova odjeljenske zajednice (razgovor, kratke vježbe, rad na odnosima u razredu).');
  if (obr.length || bilj.length) S.kako.push('Vođenje pisane dokumentacije: službene bilješke, zapisnici, obrasci i evidencija rada u skladu s Pedagoškim standardima USK.');

  // ---- 3. Korist ----
  if (ucenika) {
    const st = statusi.filter(([k]) => k).map(([k, n]) => `${k.toLowerCase()}: ${n}`).join(', ');
    S.korist.push(`${ucenika} ${oblik(ucenika, 'učenik je dobio', 'učenika je dobilo', 'učenika je dobilo')} individualnu psihološku podršku i jasan dogovor o daljim koracima${st ? ` (stanje slučajeva na kraju perioda – ${st})` : ''}.`);
  }
  if (rad.length) {
    const ciljevi = rad.map((r) => r.cilj).filter(Boolean).slice(0, 3).map((c) => kratko(c, 110));
    S.korist.push(`Kroz radionice je obuhvaćeno ${ucesnika || 'više'} učenika${ciljevi.length ? `; radionice su razvijale: ${ciljevi.join('; ')}` : ''}.`);
    for (const r of rad.filter((x) => x.evaluacija).slice(0, 3)) S.korist.push(`Evaluacija radionice „${r.tema}“: ${kratko(r.evaluacija, 180)}`);
  }
  if (rod) S.korist.push(`Roditelji su uključeni u podršku djeci (${rod} ${oblik(rod, 'kontakt', 'kontakta', 'kontakata')})${sarRod.filter((s) => s.dogovorIshod).length ? `; postignuto je ${sarRod.filter((s) => s.dogovorIshod).length} konkretnih dogovora` : ''}, čime je podrška kod kuće i u školi usklađena.`);
  if (skola) S.korist.push('Nastavnici i razrednici dobili su stručne preporuke za rad s učenicima, što doprinosi prilagođenom pristupu u nastavi.');
  if (testInd.length) S.korist.push(povisenih
    ? `Primjenom instrumenata pravovremeno je prepoznato ${povisenih} ${oblik(povisenih, 'učenik', 'učenika', 'učenika')} s povišenim rezultatom kojima je potrebna dalja procjena ili podrška.`
    : 'Primjenom instrumenata dobijeni su objektivniji podaci za plan podrške učenicima.');
  if (socio.length) {
    const bez = socio.reduce((s, t) => s + (t.rezultat.find((r) => r.id === 'bez')?.vrijednost ?? 0), 0);
    S.korist.push(`Sociometrijom je dobijen uvid u odnose u razredu${bez ? `; prepoznato je ${bez} ${oblik(bez, 'učenik', 'učenika', 'učenika')} bez ijednog izbora, za koje se planira rad na uključivanju` : ''}.`);
  }
  if (sarInst.length) S.korist.push('Koordinacija s institucijama doprinosi zaštiti, sigurnosti i dobrobiti učenika.');
  if (zamjene.length || coz.length) S.korist.push(`Osiguran je kontinuitet nastave${zamjene.length ? ` (${zamjene.length} ${oblik(zamjene.length, 'zamjena', 'zamjene', 'zamjena')})` : ''}, a vrijeme s odjeljenjima iskorišteno je za rad na razrednoj klimi i odnosima.`);
  if (usavr.length) S.korist.push('Stručnim usavršavanjem unaprijeđene su kompetencije za rad s učenicima, roditeljima i nastavnicima.');
  if (!S.korist.length) S.korist.push('Nema evidentiranih aktivnosti na osnovu kojih bi se procijenili efekti.');

  // ---- 4. Zapažanja ----
  for (const r of rad.filter((x) => x.zapazanja)) S.zapazanja.push(`Radionica „${r.tema}“${r.razred ? ` (${r.razred})` : ''}: ${kratko(r.zapazanja, 260)}`);
  for (const a of akt.filter((x) => x.zapazanja)) S.zapazanja.push(`${a.vrsta}${a.razred ? ` (${a.razred})` : ''}: ${kratko(a.zapazanja, 220)}`);
  if (sRazg.length) {
    const top = prebroj(sRazg.map((r) => r.razlog))[0];
    if (top) S.zapazanja.push(`Najčešći razlog obraćanja psihologu u ovom periodu: ${top[0].toLowerCase()} (${top[1]}).`);
  }
  if (opcije.biljeske) {
    for (const r of razg.filter((x) => x.zakljucak)) S.zapazanja.push(`${opcije.imeZa(r.sifra)} – ${prikaz(r.datum)}: ${kratko(r.zakljucak, 220)}`);
    for (const b of bilj) S.zapazanja.push(`${prikaz(b.datum)}${b.sifra ? ` (${opcije.imeZa(b.sifra)})` : ''}: ${kratko(b.sroceno || b.tekst, 220)}`);
  }
  if (!S.zapazanja.length) S.zapazanja.push('Nema posebno evidentiranih zapažanja (zapažanja se upisuju uz radionice, aktivnosti i bilješke).');

  // ---- 5. Plan ----
  const otvoreni = [...zadnji.values()].filter((r) => !ZATVORENI.includes(r.statusSlucaja) && (r.sljedeciKorak || r.datumSljedecegKontakta) && razg.some((x) => x.sifra === r.sifra));
  for (const r of otvoreni.slice(0, 10)) S.plan.push(`${opcije.imeZa(r.sifra)}: ${r.sljedeciKorak || 'nastaviti praćenje'}${r.datumSljedecegKontakta ? ` (sljedeći kontakt ${prikaz(r.datumSljedecegKontakta)})` : ''}.`);
  const mj = Number(do_.slice(5, 7));
  const sljedeciMjesec = mj === 12 ? 1 : mj + 1;
  for (const p of ulaz.plan.filter((p) => p.mjeseci.includes(sljedeciMjesec)).slice(0, 6)) S.plan.push(`Po planu rada: ${p.sadrzaj}.`);
  if (povisenih) S.plan.push('Za učenike s povišenim rezultatima na instrumentima: razgovor s roditeljima i, po potrebi, upućivanje na dalju procjenu.');
  if (!S.plan.length) S.plan.push('Nastaviti praćenje učenika i realizaciju godišnjeg programa rada psihologa.');

  return { sekcije: S, minuta, poPodrucjima, brojSedmica };
}

export const DETALJNO_SISTEM = `Ti si iskusan školski psiholog u osnovnoj školi u Unsko-sanskom kantonu (BiH) i pišeš detaljan izvještaj o svom radu za direktora i pedagoga.
Napiši izvještaj s tačno ovih pet naslova, svaki u posebnom redu, bez markdown zvjezdica:
1. Šta je urađeno
2. Kako je rađeno – metode i oblici rada
3. Korist i efekti rada
4. Zapažanja
5. Preporuke i plan za naredni period
Pod svakim naslovom 1–3 pasusa tekućeg, stručnog teksta (ne samo nabrajanje). U dijelu „Korist i efekti“ objasni stručno zašto je urađeno važno za učenike, roditelje, nastavnike i školu – oslanjaj se na podatke, ne preuveličavaj i ne izmišljaj rezultate.
Bosanski jezik, ijekavica, službeni stil. Koristi samo date podatke. Učenike navodi samo šiframa, bez imena. Ne dodaji naslov dokumenta, datum ni potpis.`;

export function detaljnoZaAI(ulaz: UlazDetaljno, od: string, do_: string, biljeske: boolean): string {
  const d = detaljanIzvjestaj(ulaz, od, do_, { biljeske, imeZa: (s) => s });
  const blok = NASLOVI_SEKCIJA.map(([k, n]) => `${n}\n${d.sekcije[k].map((x) => `- ${x}`).join('\n')}`).join('\n\n');
  return anonimizuj([
    `Period: ${opisPerioda(od, do_)}`,
    `Sati po područjima rada (Pedagoški standardi USK, čl. 13): ${d.poPodrucjima.filter((p) => p.sati > 0).map((p) => `${p.kod}. ${p.naziv}: ${p.sati} h`).join('; ') || 'nema'}`,
    '',
    'Podaci iz evidencije, već razvrstani po dijelovima izvještaja:',
    blok,
  ].join('\n'), ulaz.ucenici);
}
