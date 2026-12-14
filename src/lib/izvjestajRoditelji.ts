// Nacrt izvještaja za roditelje iz testiranja učenika – jednostavan jezik, bez bodova i dijagnoza.
// Psiholog svaki dio pregleda i dopuni prije printa.
import { instrument, type Instrument, type Oblast } from './instrumenti';
import { analizaProfila } from './zadaci';
import type { Testiranje } from '../types';

/** Šta instrument mjeri, rečeno roditelju. */
const STA_MJERI: Record<string, string> = {
  psc17: 'kratki upitnik o raspoloženju, pažnji i ponašanju',
  sdq: 'upitnik o snagama i teškoćama (osjećaji, ponašanje, pažnja, odnosi s vršnjacima)',
  scared: 'upitnik o strahovima i brigama',
  gad7: 'kratki upitnik o brigama i napetosti',
  rcads: 'upitnik o brigama i raspoloženju',
  smfq: 'kratki upitnik o raspoloženju',
  phqa: 'kratki upitnik o raspoloženju',
  snap4: 'upitnik o pažnji i nemiru',
  rses: 'upitnik o tome kako dijete vidi samo sebe',
  chs: 'upitnik o nadi i vjeri u vlastite mogućnosti',
  kidscreen10: 'upitnik o tome kako se dijete osjeća i kako mu je u životu',
  ipip50: 'upitnik o osobinama ličnosti',
  riasec: 'upitnik o interesovanjima za zanimanja',
  vrijednosti: 'upitnik o tome šta je djetetu važno',
  navike: 'upitnik o navikama učenja',
  sel: 'upitnik o socijalnim i emocionalnim vještinama',
  who5: 'kratki upitnik o raspoloženju i energiji',
  pss10: 'upitnik o doživljaju stresa',
  gse: 'upitnik o vjeri u vlastite sposobnosti',
  mpvs: 'upitnik o odnosima s vršnjacima',
  smds: 'upitnik o korištenju društvenih mreža',
  aq10dijete: 'kratki upitnik o komunikaciji i socijalnim interesima',
  aq10adolescent: 'kratki upitnik o komunikaciji i socijalnim interesima',
  wisc5: 'test intelektualnih sposobnosti (WISC-V)',
  wisc4: 'test intelektualnih sposobnosti (WISC-IV)',
  raven: 'test logičkog zaključivanja na slikama (Raven)',
  matrice: 'zadatak logičkog zaključivanja na slikama',
  rasponcifara: 'zadatak pamćenja brojeva',
  corsi: 'zadatak pamćenja redoslijeda i položaja',
  rotacija: 'zadatak zamišljanja okretanja likova',
  povezivanje: 'zadatak pažnje i brzog prebacivanja',
  stroop: 'zadatak pažnje i kontrole brzih reakcija',
  sifriranje: 'zadatak brzine rada',
  fluentnost: 'zadatak brzog prisjećanja riječi',
  sseit: 'upitnik o prepoznavanju i upravljanju osjećajima',
  tsis: 'upitnik o snalaženju među ljudima',
  emocije: 'zadaci s pričama o osjećajima',
  teorijauma: 'zadaci s pričama o tome šta drugi misle i znaju',
};

/** Ove oblasti se roditeljima saopštavaju lično, ne u pisanom izvještaju. */
const LICNO: Oblast[] = ['Trauma i rizik', 'Odnosi u razredu', 'Praćenje'];

const SAVJETI: Partial<Record<Oblast, string[]>> = {
  'Anksioznost': [
    'Saslušajte brige bez umanjivanja („nije to ništa“) i bez pretjerane zabrinutosti pred djetetom. Recite: „Vidim da ti je teško, tu sam.“',
    'Kad ga uhvati strah, zajedno polako dišite: udah na nos dok brojite do 4, polako izdahnite na usta.',
    'Ne dozvolite da strah vodi do izbjegavanja (npr. izostajanja iz škole) – izbjegavanje strah obično pojača.',
  ],
  'Raspoloženje': [
    'Svaki dan nađite malo vremena za razgovor bez telefona i televizora.',
    'Planirajte zajedničke aktivnosti koje dijete voli i pazite na san, ishranu i kretanje.',
    'Ako primijetite povlačenje, gubitak volje ili rečenice tipa „nema smisla“, odmah se javite psihologu.',
  ],
  'Pažnja i ponašanje': [
    'Dajte kratke, jasne upute – jednu po jednu – i provjerite je li dijete razumjelo.',
    'Učenje podijelite u kratke dijelove s pauzama, na mirnom mjestu bez ekrana.',
    'Pohvalite trud odmah i konkretno („lijepo si sam započeo zadaću“).',
  ],
  'Neurorazvoj': [
    'Držite se predvidive dnevne rutine i unaprijed najavite promjene.',
    'Govorite jasno i konkretno; poštujte potrebu za odmorom od buke i gužve.',
  ],
  'Kognitivne sposobnosti': [
    'Čitajte zajedno i razgovarajte o pročitanom; igrajte društvene igre, slagalice i igre pamćenja.',
    'Ne poredite dijete s braćom, sestrama ili drugom djecom – poredite ga sa njim samim.',
    'Ako mu treba više vremena za zadatke, dozvolite to; bolje manje i mirno nego mnogo u žurbi.',
  ],
  'Emocionalna i socijalna inteligencija': [
    'Imenujte osjećaje u svakodnevnim situacijama („čini mi se da si ljut jer…“).',
    'Razgovarajte o likovima iz crtića i knjiga – šta osjećaju i zašto.',
    'Omogućite druženje s vršnjacima i zajedničke aktivnosti.',
  ],
  'Slika o sebi i dobrobit': [
    'Hvalite trud i napredak, ne samo ocjene; izbjegavajte poređenje.',
    'Dajte djetetu male odgovornosti u kojima može uspjeti.',
  ],
  'Učenje i vještine': [
    'Dogovorite stalno vrijeme i mjesto za učenje i kratki planer obaveza.',
    'Učenje u blokovima od 20–30 minuta s kratkim pauzama.',
  ],
  'Ličnost i karijera': [
    'Razgovarajte o djetetovim interesovanjima i podržite vannastavne aktivnosti u tim oblastima.',
  ],
};
const OPSTI_SAVJETI = [
  'Redovan san, doručak i vrijeme za igru napolju pomažu i tijelu i raspoloženju.',
  'Pohvalite trud i hrabrost, a ne samo uspjeh.',
];

const NAZIVI_INDEKSA: Record<string, string> = {
  vci: 'razumijevanje riječi i pojmova',
  vsi: 'snalaženje s oblicima i prostorom',
  fri: 'logičko zaključivanje i rješavanje novih problema',
  pri: 'zaključivanje na slikovnom materijalu',
  wmi: 'zadržavanje i obrada informacija „u glavi“ (radna memorija)',
  psi: 'brzina rada na jednostavnim zadacima',
};

/** Podskale rečene roditelju; podskala koje nema ovdje se ne imenuje. */
const PODSKALE: Record<string, string> = {
  'scared:pan': 'strah koji se jako osjeti u tijelu (lupanje srca, mučnina, vrtoglavica)',
  'scared:gad': 'mnogo briga i premišljanja',
  'scared:sep': 'briga kad je odvojeno od porodice ili za roditelje',
  'scared:soc': 'nelagoda među ljudima i pred drugima',
  'scared:skl': 'nelagoda vezana za školu (npr. bolovi u školi)',
  'sdq:emo': 'brige i tuga', 'sdq:pon': 'ponašanje', 'sdq:hip': 'pažnja i nemir', 'sdq:vrs': 'odnosi s vršnjacima',
  'snap4:paz': 'pažnja', 'snap4:hip': 'nemir i impulsivnost', 'snap4:odd': 'tvrdoglavost i ljutnja',
  'rcads:sep': 'briga kad je odvojeno od porodice', 'rcads:soc': 'nelagoda među ljudima', 'rcads:gad': 'mnogo briga', 'rcads:pan': 'strah koji se osjeti u tijelu', 'rcads:ocd': 'misli koje se vraćaju', 'rcads:dep': 'tuga i manjak volje',
};
const listaRijeci = (x: string[]) => (x.length <= 1 ? x.join('') : `${x.slice(0, -1).join(', ')} i ${x[x.length - 1]}`);

function sposobnosti(t: Testiranje, ins: Instrument, jake: string[], podrska: string[]): string {
  const uk = t.rezultat.find((r) => r.id === 'uk');
  let s = '';
  if (uk?.vrijednost != null) {
    s = uk.nivo === 'uredno' ? 'Ukupni rezultat je u prosjeku za uzrast.'
      : uk.nivo === 'granicno' ? 'Ukupni rezultat je nešto ispod prosjeka za uzrast.'
      : uk.nivo === 'povisen' || uk.nivo === 'alarm' ? 'Ukupni rezultat je ispod prosjeka za uzrast, pa će djetetu u učenju trebati dodatna podrška.'
      : 'Ukupni rezultat je iznad prosjeka za uzrast.';
  }
  if (ins.profilIndeksa) {
    const p = analizaProfila(ins.profilIndeksa.map((id) => ({ id, vrijednost: t.rezultat.find((r) => r.id === id)?.vrijednost ?? NaN })).filter((x) => !Number.isNaN(x.vrijednost)));
    for (const x of p?.stavke ?? []) {
      if (x.oznaka === 'snaga') jake.push(NAZIVI_INDEKSA[x.id] ?? x.id);
      if (x.oznaka === 'slabost') podrska.push(NAZIVI_INDEKSA[x.id] ?? x.id);
    }
  }
  return s;
}

export interface NacrtRoditelji { radjeno: string; vidjeli: string; jake: string; kuca: string; skola: string; dalje: string }

/** Nacrt izvještaja iz sačuvanih testiranja (najnovije primjene svakog instrumenta). */
export function nacrtZaRoditelje(testiranja: Testiranje[]): NacrtRoditelji {
  const najnovije = new Map<string, Testiranje>();
  for (const t of [...testiranja].sort((a, b) => a.datum.localeCompare(b.datum))) najnovije.set(t.instrument, t);
  const radjeno: string[] = ['razgovor s djetetom o tome kako se osjeća u školi i kod kuće'];
  const vidjeli: string[] = [];
  const jake: string[] = [];
  const podrska: string[] = [];
  const oblastiPodrske = new Set<Oblast>();
  let licno = false;

  for (const t of najnovije.values()) {
    const ins = instrument(t.instrument);
    if (!ins || ins.id === 'kalkulator' || ins.id === 'sociometrija') continue;
    if (LICNO.includes(ins.oblast)) { licno = true; continue; }
    radjeno.push(STA_MJERI[ins.id] ?? ins.naziv);
    const naslov = (STA_MJERI[ins.id] ?? ins.naziv).replace(/^\w/, (c) => c.toUpperCase());
    if (ins.nacin === 'zadatak') {
      vidjeli.push(`${naslov}: zadatak je urađen; rezultat opisuje kako je dijete radilo i nije ocjena sposobnosti. ${t.misljenje?.trim() ? '' : '[dopiši zapažanje: kako je radilo, koliko se trudilo]'}`.trim());
      continue;
    }
    if (ins.naziviNivoa) {
      const s = sposobnosti(t, ins, jake, podrska);
      if (s) vidjeli.push(`${naslov}: ${s}`);
      if (/ispod/.test(s)) oblastiPodrske.add(ins.oblast);
      continue;
    }
    const skale = t.rezultat.filter((r) => r.id !== 'uk' && r.vrijednost !== null);
    const ime = (r: { id: string }) => PODSKALE[`${ins.id}:${r.id}`];
    const visoko = skale.filter((r) => r.nivo === 'povisen' || r.nivo === 'alarm').map(ime).filter(Boolean);
    const granicno = skale.filter((r) => r.nivo === 'granicno').map(ime).filter(Boolean);
    const uk = t.rezultat.find((r) => r.id === 'uk');
    const ukLos = uk && (uk.nivo === 'povisen' || uk.nivo === 'alarm');
    if (visoko.length || ukLos || t.upozorenja.length) {
      vidjeli.push(`${naslov}: ${visoko.length ? `izraženije nego kod većine vršnjaka – ${listaRijeci(visoko)}` : 'neke teškoće su izraženije nego kod većine vršnjaka'}. Djetetu bi koristila dodatna podrška.`);
      oblastiPodrske.add(ins.oblast);
    } else if (granicno.length || uk?.nivo === 'granicno') {
      vidjeli.push(`${naslov}: ${granicno.length ? listaRijeci(granicno) : 'neki odgovori'} nešto izraženije nego kod većine vršnjaka – pratit ćemo.`);
      oblastiPodrske.add(ins.oblast);
    } else if (skale.some((r) => r.nivo === 'uredno') || uk?.nivo === 'uredno') {
      vidjeli.push(`${naslov}: odgovori su u granicama onoga što je uobičajeno za uzrast.`);
    } else {
      vidjeli.push(`${naslov}: [dopiši šta je upitnik pokazao]`);
    }
  }
  if (jake.length) vidjeli.push(`Posebno dobro: ${listaRijeci(jake)}.`);
  if (podrska.length) vidjeli.push(`Više podrške treba za: ${listaRijeci(podrska)}.`);

  const savjeti = [...oblastiPodrske].flatMap((o) => SAVJETI[o] ?? []);
  return {
    radjeno: radjeno.map((x) => `• ${x}`).join('\n'),
    vidjeli: [...vidjeli, licno ? 'O dijelu razgovora ćemo pričati lično, na sastanku.' : ''].filter(Boolean).join('\n\n') || '[dopiši šta je uočeno]',
    jake: ['sarađivao/la je i trudio/la se tokom rada', ...jake.map((j) => `dobro: ${j}`), '[dopiši još jake strane]'].map((x) => `• ${x}`).join('\n'),
    kuca: (savjeti.length ? [...savjeti, OPSTI_SAVJETI[0]] : OPSTI_SAVJETI).map((x) => `• ${x}`).join('\n'),
    skola: 'Uz vašu saglasnost, s razrednikom/učiteljicom ću dogovoriti kako djetetu pomoći u razredu. Nastavit ću razgovore s djetetom i pratiti kako se osjeća.',
    dalje: 'Molim vas da dođete na razgovor u školu u narednih sedam dana. Termin možemo dogovoriti preko razrednika ili direktno sa mnom.',
  };
}
