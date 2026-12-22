import { normIme } from './duplikati';

// Psihološki instrumenti za školskog psihologa (skrining, ne dijagnostika).
//
// Pitanja su u appu samo za instrumente čija licenca dozvoljava prevod i umnožavanje
// (javno vlasništvo ili izričita dozvola autora). Za ostale app sadrži samo bodovanje
// i tumačenje – obrazac se preuzima sa službene stranice (link u opisu).
// Granične vrijednosti su iz izvornih radova; za BiH nema normi, pa se rezultat
// tumači oprezno i najkorisniji je za poređenje istog djeteta kroz vrijeme.

export type Informant = 'dijete' | 'roditelj' | 'nastavnik';
export const NAZIV_INFORMANTA: Record<Informant, string> = {
  dijete: 'Učenik (samoprocjena)',
  roditelj: 'Roditelj',
  nastavnik: 'Nastavnik / razrednik',
};

export type Nivo = 'uredno' | 'granicno' | 'povisen' | 'alarm' | 'info';
export const NAZIV_NIVOA: Record<Nivo, string> = { uredno: 'Uobičajeno', granicno: 'Granično', povisen: 'Povišeno', alarm: 'Hitno', info: '' };

export interface Prag { od: number; nivo: Nivo; opis: string }
export interface Skala {
  id: string;
  naziv: string;
  /** redni brojevi stavki (od 1) */
  stavke?: number[];
  /** zbir drugih skala (npr. SDQ ukupne teškoće) */
  izSkala?: string[];
  nacin?: 'zbir' | 'prosjek';
  /** za direktan unos bodova skale (SDQ, WISC indeksi, rezultati zadataka) */
  max?: number;
  /** najmanja vrijednost koja se može upisati (npr. 40 za WISC indeks) */
  min?: number;
  /** norma za standardni rezultat (npr. 100 i 15) – app računa percentil */
  sr?: number;
  sd?: number;
  /** vrijednost je percentil – app računa ekvivalentni standardni rezultat */
  percentil?: boolean;
  /** za poređenje s drugim testiranim učenicima: je li bolje više ili manje (npr. vrijeme) */
  smjer?: 'vise' | 'manje';
  /** jedinica rezultata zadatka (s, ms) */
  jedinica?: string;
  pragovi?: Prag[] | Partial<Record<Informant, Prag[]>>;
}
export interface Opcija { v: number; t: string }
export interface DodatnoPitanje { id: string; tekst: string; opcije: Opcija[]; alarmOd?: number; poruka?: string; nivo?: Nivo }

/**
 * u-appu: pitanja, print i bodovanje u appu · bodovanje: službeni obrazac + bodovanje u appu
 * skale: unos bodova podskala (SDQ, WISC, Raven) · link: samo opis i link · alat: sociometrija, kalkulator
 * obrazac: obrazac za print · zadatak: izvedbeni zadatak na računaru/tabletu (app mjeri i boduje)
 */
export type Nacin = 'u-appu' | 'bodovanje' | 'skale' | 'link' | 'alat' | 'obrazac' | 'zadatak';

export interface Instrument {
  id: string;
  kratko: string;
  naziv: string;
  izvorni: string;
  oblast: Oblast;
  ikona: string;
  uzrast: string;
  informanti: Informant[];
  trajanje: string;
  trajanjeMin: number;
  brojPitanja: number;
  nacin: Nacin;
  mjeri: string;
  kada: string[];
  tumacenje: string[];
  uputa?: Partial<Record<Informant, string>>;
  /** početak rečenice iznad pitanja, npr. „U posljednje dvije sedmice moje dijete…“ */
  uvodStavki?: Partial<Record<Informant, string>>;
  stavke?: Partial<Record<Informant, string[]>>;
  odgovori?: Opcija[];
  obrnute?: number[];
  skale: Skala[];
  dodatna?: Partial<Record<Informant, DodatnoPitanje[]>>;
  /** upozorenje za odgovor: `od` = vrijednost ili više, `do` = vrijednost ili niže (npr. niska ocjena na skali 0–10) */
  alarmStavke?: { stavka: number; od?: number; do?: number; nivo?: Nivo; poruka: string }[];
  licenca: string;
  izvor: string;
  linkovi: { naziv: string; url: string }[];
  upozorenje?: string;
  prevod?: string;
  /** učenik ga smije popuniti sam na mobitelu (QR/link) – samo nekliničke skale */
  samostalno?: boolean;
  /** opisi za profil koji vidi učenik (po ID-u skale) */
  profil?: Record<string, ProfilSkale>;
  /** RIASEC: prikaži Hollandov kod i šestougao */
  hollandKod?: boolean;
  /** Kotač mog života: prikaži kotač (paukovu mrežu) svih skala i poređenje s ranijim mjerenjem */
  kotac?: boolean;
  /** posebno bodovanje stavke (npr. AQ-10: „slažem se“ = 1 samo na određenim pitanjima); prima redni broj i odgovor */
  bodStavke?: (stavka: number, v: number) => number;
  /** uputa iznad polja za unos bodova (nacin 'skale') */
  unosUputa?: string;
  dozvoljenDjelimicanUnosSkala?: boolean;
  /** kako se primjenjuje, umjesto „Popunio: …“ (npr. psiholog vodi zadatak) */
  nacinPrimjene?: string;
  /** indeksi koji čine profil (WISC): app računa jake i slabe strane u odnosu na prosjek indeksa */
  profilIndeksa?: string[];
  /** nazivi nivoa za ovaj instrument (npr. kod sposobnosti „Ispod prosjeka“ umjesto „Povišeno“) */
  naziviNivoa?: Partial<Record<Nivo, string>>;
  /** dugme i link za alat (sociometrija, kalkulator) */
  alat?: { dugme: string; link: string };
}

export interface ProfilSkale {
  opis: string;
  nisko?: string;
  visoko?: string;
  savjet?: string;
  zanimanja?: string;
  skole?: string;
  boja?: string;
}

export const OBLASTI = ['Opšti skrining', 'Anksioznost', 'Raspoloženje', 'Trauma i rizik', 'Pažnja i ponašanje', 'Neurorazvoj', 'Kognitivne sposobnosti', 'Emocionalna i socijalna inteligencija', 'Slika o sebi i dobrobit', 'Ličnost i karijera', 'Učenje i vještine', 'Odnosi u razredu', 'Praćenje'] as const;
export type Oblast = (typeof OBLASTI)[number];

export const NAZIV_NACINA: Record<Nacin, string> = {
  'u-appu': 'Upitnik u appu',
  bodovanje: 'Bodovanje u appu',
  skale: 'Tumačenje u appu',
  link: 'Službeni obrazac',
  alat: 'Alat u appu',
  obrazac: 'Obrazac za print',
  zadatak: 'Zadatak na računaru',
};

import { KOGNITIVNI } from './instrumentiKognitivni';

const RADNI_PREVOD = 'Radni prevod za školsku praksu (nije validiran na uzorku iz BiH). Rezultat tumači oprezno, kao skrining, i najviše ga koristi za poređenje istog djeteta kroz vrijeme.';

const OPC_PHQ: Opcija[] = [
  { v: 0, t: 'Nimalo' },
  { v: 1, t: 'Nekoliko dana' },
  { v: 2, t: 'Više od pola dana' },
  { v: 3, t: 'Skoro svaki dan' },
];
const OPC_TESKOCA: Opcija[] = [
  { v: 0, t: 'Nimalo teško' },
  { v: 1, t: 'Donekle teško' },
  { v: 2, t: 'Veoma teško' },
  { v: 3, t: 'Izuzetno teško' },
];
const OPC_DA_NE: Opcija[] = [{ v: 0, t: 'Ne' }, { v: 1, t: 'Da' }];

const raspon = (od: number, doBr: number) => Array.from({ length: doBr - od + 1 }, (_, i) => od + i);

const SDQ_TRI = (granicno: number, odstupa: number): Prag[] => [
  { od: 0, nivo: 'uredno', opis: 'Uobičajeno' },
  { od: granicno, nivo: 'granicno', opis: 'Granično' },
  { od: odstupa, nivo: 'povisen', opis: 'Odstupajuće (povišeno)' },
];
const SDQ_PROSOC: Prag[] = [
  { od: 0, nivo: 'povisen', opis: 'Odstupajuće (nisko)' },
  { od: 5, nivo: 'granicno', opis: 'Granično' },
  { od: 6, nivo: 'uredno', opis: 'Uobičajeno' },
];

const PRAG_PROFILA: Prag[] = [
  { od: 1, nivo: 'info', opis: 'Niže izraženo' },
  { od: 2.6, nivo: 'info', opis: 'Srednje' },
  { od: 3.6, nivo: 'info', opis: 'Izraženo' },
];
const PRAG_NAVIKA: Prag[] = [
  { od: 0, nivo: 'granicno', opis: 'Vrijedi raditi na ovome' },
  { od: 6, nivo: 'info', opis: 'Srednje' },
  { od: 9, nivo: 'uredno', opis: 'Dobra navika' },
];

const PRAG_KOTAC: Prag[] = [
  { od: 0, nivo: 'povisen', opis: 'Nisko (0–3) – vrijedi razgovarati' },
  { od: 4, nivo: 'info', opis: 'Srednje (4–6)' },
  { od: 7, nivo: 'uredno', opis: 'Dobro (7–10)' },
];
const PRAG_MPVS: Prag[] = [
  { od: 0, nivo: 'uredno', opis: 'Nije prijavljeno' },
  { od: 1, nivo: 'granicno', opis: 'Pojedinačno iskustvo' },
  { od: 2, nivo: 'povisen', opis: 'Ponavljano ili više oblika – razgovor' },
];
const OPC_AQ: Opcija[] = [
  { v: 1, t: 'Potpuno se slažem' },
  { v: 2, t: 'Djelimično se slažem' },
  { v: 3, t: 'Djelimično se ne slažem' },
  { v: 4, t: 'Uopšte se ne slažem' },
];
const PRAG_AQ10: Prag[] = [
  { od: 0, nivo: 'uredno', opis: 'Ispod granice za upućivanje' },
  { od: 6, nivo: 'povisen', opis: '6 ili više – razmotri specijalističku procjenu' },
];

const ALARM_SAMOPOVREDJIVANJE = 'Dijete je označilo misli o smrti ili samopovređivanju. Isti dan: razgovor s djetetom (procjena rizika, npr. C-SSRS), ne ostavljaj ga samog, obavijesti roditelje i direktora i postupi po protokolu (po potrebi Centar za mentalno zdravlje / hitna služba).';

export const INSTRUMENTI: Instrument[] = [
  // ---------------- Opšti skrining ----------------
  {
    id: 'psc17',
    kratko: 'PSC-17',
    naziv: 'Lista simptoma kod djece – kratka verzija',
    izvorni: 'Pediatric Symptom Checklist-17',
    oblast: 'Opšti skrining',
    ikona: '🩺',
    uzrast: '4–16 godina (1.–9. razred)',
    informanti: ['roditelj'],
    trajanje: '5 minuta',
    trajanjeMin: 15,
    brojPitanja: 17,
    nacin: 'u-appu',
    mjeri: 'Brzi opšti skrining psihosocijalnih teškoća u tri područja: emocionalne teškoće (internalizacija), pažnja i ponašanje prema drugima (eksternalizacija).',
    kada: [
      'Prvi razgovor s roditeljem kad nije jasno u čemu je problem.',
      'Učenik „za kojeg nastavnici kažu da nešto nije u redu“, a nema jasnog povoda.',
      'Prije i poslije podrške, za praćenje promjene.',
    ],
    tumacenje: [
      'Povišen rezultat na jednoj podskali usmjerava dalju procjenu: emocije (SMFQ, SCARED), pažnja (SNAP-IV, opservacija na času), ponašanje (razgovor s razrednikom, SDQ za nastavnika).',
      'PSC-17 je skrining, a ne dijagnoza. Pozitivan rezultat znači „vrijedi pogledati detaljnije“.',
    ],
    uputa: { roditelj: 'Emocionalno i tjelesno zdravlje idu zajedno. Roditelji često prvi primijete promjene u ponašanju, osjećanjima ili učenju djeteta. Za svaku tvrdnju označite koliko često se odnosi na Vaše dijete.' },
    uvodStavki: { roditelj: 'Moje dijete…' },
    stavke: {
      roditelj: [
        'Nemirno je, ne može mirno sjediti',
        'Tužno je, nesretno',
        'Previše sanjari',
        'Odbija da dijeli s drugima',
        'Ne razumije osjećanja drugih',
        'Osjeća se beznadežno',
        'Teško se koncentriše',
        'Tuče se s drugom djecom',
        'Loše misli o sebi, potcjenjuje se',
        'Krivi druge za svoje probleme',
        'Izgleda da manje uživa u stvarima nego ranije',
        'Ne poštuje pravila',
        'Ponaša se kao da je „navijeno“, stalno u pokretu',
        'Zadirkuje druge',
        'Mnogo se brine',
        'Uzima stvari koje mu ne pripadaju',
        'Lako mu odluta pažnja',
      ],
    },
    odgovori: [{ v: 0, t: 'Nikad' }, { v: 1, t: 'Ponekad' }, { v: 2, t: 'Često' }],
    skale: [
      { id: 'int', naziv: 'Emocionalne teškoće (internalizacija)', stavke: [2, 6, 9, 11, 15], pragovi: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 5, nivo: 'povisen', opis: 'Pozitivan skrining (≥ 5)' }] },
      { id: 'paz', naziv: 'Pažnja', stavke: [1, 3, 7, 13, 17], pragovi: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 7, nivo: 'povisen', opis: 'Pozitivan skrining (≥ 7)' }] },
      { id: 'eks', naziv: 'Ponašanje prema drugima (eksternalizacija)', stavke: [4, 5, 8, 10, 12, 14, 16], pragovi: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 7, nivo: 'povisen', opis: 'Pozitivan skrining (≥ 7)' }] },
      { id: 'uk', naziv: 'Ukupno', stavke: raspon(1, 17), pragovi: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 15, nivo: 'povisen', opis: 'Pozitivan skrining (≥ 15)' }] },
    ],
    licenca: 'Besplatan (Massachusetts General Hospital). Prevodi su dozvoljeni, a autori mole da im se pošalje kopija prevoda.',
    izvor: 'Gardner, W., Murphy, J. M., Childs, G. i sar. (1999). The PSC-17: A brief Pediatric Symptom Checklist with psychosocial problem subscales. Ambulatory Child Health, 5, 225–236.',
    linkovi: [{ naziv: 'PSC – Massachusetts General Hospital', url: 'https://www.massgeneral.org/psychiatry/treatments-and-services/pediatric-symptom-checklist' }],
    prevod: RADNI_PREVOD,
  },
  {
    id: 'sdq',
    kratko: 'SDQ',
    naziv: 'Upitnik snaga i poteškoća',
    izvorni: 'Strengths and Difficulties Questionnaire',
    oblast: 'Opšti skrining',
    ikona: '🧭',
    uzrast: '4–17 godina; samoprocjena od 11 godina',
    informanti: ['roditelj', 'nastavnik', 'dijete'],
    trajanje: '5–10 minuta',
    trajanjeMin: 20,
    brojPitanja: 25,
    nacin: 'skale',
    mjeri: 'Najkorišteniji opšti skrining u školama: emocionalni simptomi, problemi u ponašanju, hiperaktivnost i nepažnja, problemi s vršnjacima i prosocijalno ponašanje (snaga).',
    kada: [
      'Razrednik popunjava za učenika o kojem je zabrinut (verzija za nastavnika je odlična za školu).',
      'Poređenje viđenja roditelja, nastavnika i samog učenika (11+).',
      'Prije upućivanja Centru za mentalno zdravlje ili Stručnom tijelu.',
    ],
    tumacenje: [
      'Popuni službeni bosanski obrazac, saberi bodove podskala po uputstvu (sdqinfo.org) i upiši ih u app – app pokaže da li je rezultat uobičajen, graničan ili odstupajući.',
      'Granice su iz izvornih (britanskih) normi; validacija postoji i za Hrvatsku. Razlike između roditelja i nastavnika su same po sebi korisna informacija (npr. teškoće samo u školi).',
      'Prosocijalno ponašanje je snaga: nizak rezultat je odstupajući.',
    ],
    skale: [
      { id: 'emo', naziv: 'Emocionalni simptomi', max: 10, pragovi: { roditelj: SDQ_TRI(4, 5), nastavnik: SDQ_TRI(5, 6), dijete: SDQ_TRI(6, 7) } },
      { id: 'pon', naziv: 'Problemi u ponašanju', max: 10, pragovi: { roditelj: SDQ_TRI(3, 4), nastavnik: SDQ_TRI(3, 4), dijete: SDQ_TRI(4, 5) } },
      { id: 'hip', naziv: 'Hiperaktivnost / nepažnja', max: 10, pragovi: { roditelj: SDQ_TRI(6, 7), nastavnik: SDQ_TRI(6, 7), dijete: SDQ_TRI(6, 7) } },
      { id: 'vrs', naziv: 'Problemi s vršnjacima', max: 10, pragovi: { roditelj: SDQ_TRI(3, 4), nastavnik: SDQ_TRI(4, 5), dijete: SDQ_TRI(4, 6) } },
      { id: 'pro', naziv: 'Prosocijalno ponašanje (snaga)', max: 10, pragovi: { roditelj: SDQ_PROSOC, nastavnik: SDQ_PROSOC, dijete: SDQ_PROSOC } },
      { id: 'uk', naziv: 'Ukupne teškoće', izSkala: ['emo', 'pon', 'hip', 'vrs'], pragovi: { roditelj: SDQ_TRI(14, 17), nastavnik: SDQ_TRI(12, 16), dijete: SDQ_TRI(16, 20) } },
    ],
    licenca: 'Besplatan za nekomercijalnu upotrebu na papiru. Ne smije se mijenjati ni prevoditi, a elektronske verzije traže dozvolu (Youthinmind). Zato se koristi zvanični bosanski obrazac, a app samo tumači bodove podskala.',
    izvor: 'Goodman, R. (1997). The Strengths and Difficulties Questionnaire: A research note. Journal of Child Psychology and Psychiatry, 38, 581–586.',
    linkovi: [
      { naziv: 'SDQ obrasci (izaberi „Bosnian“)', url: 'https://www.sdqinfo.org/a0.html' },
      { naziv: 'Validacija na hrvatskom uzorku (Hrčak)', url: 'https://hrcak.srce.hr/193756' },
    ],
  },

  // ---------------- Anksioznost ----------------
  {
    id: 'scared',
    kratko: 'SCARED',
    naziv: 'Skrining anksioznosti kod djece',
    izvorni: 'Screen for Child Anxiety Related Emotional Disorders',
    oblast: 'Anksioznost',
    ikona: '🌧',
    uzrast: '8–18 godina',
    informanti: ['dijete', 'roditelj'],
    trajanje: '10–15 minuta',
    trajanjeMin: 30,
    brojPitanja: 41,
    nacin: 'bodovanje',
    mjeri: 'Anksioznost s pet podskala: panika i tjelesni simptomi, generalizovana anksioznost, separaciona anksioznost, socijalna anksioznost i izbjegavanje škole.',
    kada: [
      'Tjelesne tegobe bez medicinskog uzroka (bol u stomaku, stezanje u grudima) u situacijama pritiska.',
      'Strah od ocjenjivanja, odbijanje škole, česti odlasci kući.',
      'Dijete koje se teško odvaja od roditelja ili izbjegava govor pred razredom.',
    ],
    tumacenje: [
      'Ukupno ≥ 25 upućuje na mogući anksiozni poremećaj; ≥ 30 je specifičnije.',
      'Podskala „panika / tjelesni simptomi“ je posebno korisna kod djece s tjelesnim tegobama.',
      'Za mlađu djecu (8–11) pitanja čitaj naglas i objasni nepoznate riječi.',
    ],
    odgovori: [
      { v: 0, t: 'Nije tačno ili skoro nikad' },
      { v: 1, t: 'Donekle ili ponekad tačno' },
      { v: 2, t: 'Veoma ili često tačno' },
    ],
    skale: [
      { id: 'pan', naziv: 'Panika / tjelesni simptomi', stavke: [1, 6, 9, 12, 15, 18, 19, 22, 24, 27, 30, 34, 38], pragovi: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 7, nivo: 'povisen', opis: 'Povišeno (≥ 7)' }] },
      { id: 'gad', naziv: 'Generalizovana anksioznost', stavke: [5, 7, 14, 21, 23, 28, 33, 35, 37], pragovi: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 9, nivo: 'povisen', opis: 'Povišeno (≥ 9)' }] },
      { id: 'sep', naziv: 'Separaciona anksioznost', stavke: [4, 8, 13, 16, 20, 25, 29, 31], pragovi: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 5, nivo: 'povisen', opis: 'Povišeno (≥ 5)' }] },
      { id: 'soc', naziv: 'Socijalna anksioznost', stavke: [3, 10, 26, 32, 39, 40, 41], pragovi: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 8, nivo: 'povisen', opis: 'Povišeno (≥ 8)' }] },
      { id: 'skl', naziv: 'Izbjegavanje škole', stavke: [2, 11, 17, 36], pragovi: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 3, nivo: 'povisen', opis: 'Povišeno (≥ 3)' }] },
      { id: 'uk', naziv: 'Ukupno', stavke: raspon(1, 41), pragovi: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 25, nivo: 'povisen', opis: 'Moguć anksiozni poremećaj (≥ 25)' }, { od: 30, nivo: 'povisen', opis: 'Visoka vjerovatnoća anksioznog poremećaja (≥ 30)' }] },
    ],
    licenca: 'Besplatan (Univerzitet u Pittsburghu, B. Birmaher). Za prevod i objavljivanje prevoda autor traži dozvolu, pa app ne sadrži pitanja – samo bodovanje. Za bosanski prevod piši autoru (adresa je na obrascu).',
    izvor: 'Birmaher, B., Brent, D. A., Chiappetta, L. i sar. (1999). Psychometric properties of the SCARED: A replication study. Journal of the American Academy of Child and Adolescent Psychiatry, 38(10), 1230–1236.',
    linkovi: [
      { naziv: 'SCARED – obrazac za dijete (PDF)', url: 'https://pediatricbipolar.pitt.edu/sites/default/files/assets/SCAREDChildVersion_1.19.18.pdf' },
      { naziv: 'SCARED – opis i verzije (AIMS)', url: 'https://aims.uw.edu/resource/screen-for-child-anxiety-related-disorders-scared' },
    ],
  },
  {
    id: 'gad7',
    kratko: 'GAD-7',
    naziv: 'Skala generalizovane anksioznosti',
    izvorni: 'Generalized Anxiety Disorder-7',
    oblast: 'Anksioznost',
    ikona: '🌀',
    uzrast: '11+ godina (6.–9. razred)',
    informanti: ['dijete'],
    trajanje: '2–3 minute',
    trajanjeMin: 10,
    brojPitanja: 7,
    nacin: 'u-appu',
    mjeri: 'Kratki skrining izražene brige i napetosti u posljednje dvije sedmice.',
    kada: [
      'Stariji učenik koji kaže da je „stalno pod stresom“, napet ili ne može prestati da brine.',
      'Prije i poslije savjetodavnog rada (praćenje promjene).',
    ],
    tumacenje: [
      '5–9 blaga, 10–14 umjerena, 15–21 izražena anksioznost. Rezultat ≥ 10 traži dalju procjenu.',
      'Kod mlađe djece radije koristi SCARED.',
    ],
    uputa: { dijete: 'Koliko su te često u posljednje dvije sedmice mučili sljedeći problemi? Za svaki red označi jedan odgovor.' },
    stavke: {
      dijete: [
        'Osjećao/la sam se nervozno, uznemireno ili napeto',
        'Nisam mogao/la prestati da se brinem ili da kontrolišem brigu',
        'Previše sam se brinuo/la o različitim stvarima',
        'Teško mi je bilo da se opustim',
        'Bio/la sam toliko nemiran/na da mi je bilo teško mirno sjediti',
        'Lako sam se iznervirao/la ili postao/la razdražljiv/a',
        'Plašio/la sam se kao da bi se moglo desiti nešto strašno',
      ],
    },
    odgovori: OPC_PHQ,
    skale: [
      { id: 'uk', naziv: 'Ukupno (0–21)', stavke: raspon(1, 7), pragovi: [
        { od: 0, nivo: 'uredno', opis: 'Minimalna anksioznost (0–4)' },
        { od: 5, nivo: 'granicno', opis: 'Blaga anksioznost (5–9)' },
        { od: 10, nivo: 'povisen', opis: 'Umjerena anksioznost (10–14) – dalja procjena' },
        { od: 15, nivo: 'povisen', opis: 'Izražena anksioznost (15–21) – dalja procjena' },
      ] },
    ],
    dodatna: { dijete: [{ id: 'tesk', tekst: 'Ako ti se dešava nešto od navedenog, koliko ti to otežava školske obaveze, stvari kod kuće ili slaganje s drugima?', opcije: OPC_TESKOCA }] },
    licenca: 'Pfizer: dozvoljeno umnožavanje, prevod, prikaz i distribucija bez posebne dozvole.',
    izvor: 'Spitzer, R. L., Kroenke, K., Williams, J. B. W. i Löwe, B. (2006). A brief measure for assessing generalized anxiety disorder: The GAD-7. Archives of Internal Medicine, 166, 1092–1097.',
    linkovi: [{ naziv: 'PHQ i GAD-7 – službena stranica i prevodi', url: 'https://www.phqscreeners.com/' }],
    prevod: RADNI_PREVOD,
  },
  {
    id: 'rcads',
    kratko: 'RCADS',
    naziv: 'Revidirana skala anksioznosti i depresivnosti kod djece',
    izvorni: 'Revised Child Anxiety and Depression Scale',
    oblast: 'Anksioznost',
    ikona: '📐',
    uzrast: '8–18 godina',
    informanti: ['dijete', 'roditelj'],
    trajanje: '10–15 minuta (kratka verzija 5 minuta)',
    trajanjeMin: 30,
    brojPitanja: 47,
    nacin: 'link',
    mjeri: 'Šest podskala: separaciona, generalizovana i socijalna anksioznost, panika, opsesivno-kompulzivni simptomi i depresivnost. Postoji i kratka verzija od 25 pitanja.',
    kada: [
      'Detaljnija procjena kad SCARED ili SMFQ pokažu povišen rezultat.',
      'Kad treba istovremeno pogledati anksioznost i depresivnost.',
    ],
    tumacenje: [
      'Bodovanje i T-vrijednosti po uzrastu i spolu su u Excel tabeli na stranici RCADS-a. T ≥ 65 je granično, T ≥ 70 klinički povišeno.',
      'Službeni srpski prevod je na ćirilici; s mlađom djecom pitanja čitaj naglas.',
    ],
    skale: [],
    licenca: 'Besplatan za upotrebu (UCLA, B. Chorpita). Postoji službeni srpski prevod. Uslove korištenja provjeri na stranici RCADS-a.',
    izvor: 'Chorpita, B. F., Yim, L., Moffitt, C., Umemoto, L. A. i Francis, S. E. (2000). Assessment of symptoms of DSM-IV anxiety and depression in children: A revised child anxiety and depression scale. Behaviour Research and Therapy, 38, 835–855.',
    linkovi: [
      { naziv: 'RCADS – verzije i prevodi (UCLA)', url: 'https://rcads.ucla.edu/versions' },
      { naziv: 'RCADS – često postavljana pitanja', url: 'https://rcads.ucla.edu/FAQ' },
    ],
  },

  // ---------------- Raspoloženje ----------------
  {
    id: 'smfq',
    kratko: 'SMFQ',
    naziv: 'Kratki upitnik raspoloženja i osjećanja',
    izvorni: 'Short Mood and Feelings Questionnaire',
    oblast: 'Raspoloženje',
    ikona: '🌥',
    uzrast: '8–16 godina (3.–9. razred)',
    informanti: ['dijete', 'roditelj'],
    trajanje: '3–5 minuta',
    trajanjeMin: 15,
    brojPitanja: 13,
    nacin: 'u-appu',
    mjeri: 'Depresivne simptome u posljednje dvije sedmice: tuga, gubitak zadovoljstva, umor, samokritičnost, usamljenost.',
    kada: [
      'Dijete koje je povučeno, tužno, plačljivo ili je naglo „palo“ u uspjehu.',
      'Nakon gubitka, razvoda roditelja, vršnjačkog nasilja.',
      'Mlađi učenici, kod kojih PHQ-A još nije prikladan.',
    ],
    tumacenje: [
      'Ukupno ≥ 12 je najčešće korištena granica za mogućnost depresije i traži dalju procjenu i razgovor s roditeljima.',
      'Rezultat 8–11 je povišen, ali ispod granice: prati dijete i ponovi upitnik za 4–6 sedmica.',
      'Za roditeljsku verziju nema jedinstvene granice; koristi isti prag orijentaciono i poredi s djetetovim odgovorima.',
    ],
    uputa: {
      dijete: 'Ovo je lista rečenica o tome kako se možeš osjećati ili ponašati. Za svaku rečenicu označi koliko je bila tačna za tebe u posljednje dvije sedmice.',
      roditelj: 'Ovo je lista rečenica o tome kako se dijete može osjećati ili ponašati. Za svaku rečenicu označite koliko je bila tačna za Vaše dijete u posljednje dvije sedmice.',
    },
    uvodStavki: { dijete: 'U posljednje dvije sedmice…', roditelj: 'U posljednje dvije sedmice moje dijete…' },
    stavke: {
      dijete: [
        'Osjećao/la sam se jadno ili nesretno',
        'Ni u čemu nisam uživao/la',
        'Bio/la sam toliko umoran/na da sam samo sjedio/la i ništa nisam radio/la',
        'Bio/la sam veoma nemiran/na',
        'Osjećao/la sam da više ništa ne valjam',
        'Mnogo sam plakao/la',
        'Bilo mi je teško da razmišljam ili da se koncentrišem',
        'Mrzio/la sam sebe',
        'Bio/la sam loša osoba',
        'Osjećao/la sam se usamljeno',
        'Mislio/la sam da me niko zaista ne voli',
        'Mislio/la sam da nikad neću biti dobar/ra kao druga djeca',
        'Sve sam radio/la pogrešno',
      ],
      roditelj: [
        'Osjećalo se jadno ili nesretno',
        'Ni u čemu nije uživalo',
        'Bilo je toliko umorno da je samo sjedilo i ništa nije radilo',
        'Bilo je veoma nemirno',
        'Osjećalo je da više ništa ne valja',
        'Mnogo je plakalo',
        'Bilo mu je teško da razmišlja ili da se koncentriše',
        'Mrzilo je sebe',
        'Govorilo je ili mislilo da je loša osoba',
        'Osjećalo se usamljeno',
        'Mislilo je da ga niko zaista ne voli',
        'Mislilo je da nikad neće biti dobro kao druga djeca',
        'Mislilo je da sve radi pogrešno',
      ],
    },
    odgovori: [{ v: 0, t: 'Nije tačno' }, { v: 1, t: 'Ponekad' }, { v: 2, t: 'Tačno' }],
    skale: [
      { id: 'uk', naziv: 'Ukupno (0–26)', stavke: raspon(1, 13), pragovi: [
        { od: 0, nivo: 'uredno', opis: 'Ispod granice' },
        { od: 8, nivo: 'granicno', opis: 'Povišeno, ispod granice (8–11) – pratiti' },
        { od: 12, nivo: 'povisen', opis: 'Iznad granice (≥ 12) – moguća depresivnost, dalja procjena' },
      ] },
    ],
    licenca: 'Besplatan za kliničku i istraživačku upotrebu (Duke University), uz navođenje autora.',
    izvor: 'Angold, A., Costello, E. J., Messer, S. C., Pickles, A., Winder, F. i Silver, D. (1995). The development of a short questionnaire for use in epidemiological studies of depression in children and adolescents. International Journal of Methods in Psychiatric Research, 5, 237–249.',
    linkovi: [{ naziv: 'MFQ i SMFQ – Duke University', url: 'https://psychiatry.duke.edu/research/research-programs-areas/assessment-intervention/developmental-epidemiology-instruments-0' }],
    prevod: RADNI_PREVOD,
  },
  {
    id: 'phqa',
    kratko: 'PHQ-A',
    naziv: 'Upitnik raspoloženja za adolescente',
    izvorni: 'PHQ-9 Modified for Adolescents (PHQ-A)',
    oblast: 'Raspoloženje',
    ikona: '🌫',
    uzrast: '11–17 godina (6.–9. razred)',
    informanti: ['dijete'],
    trajanje: '3–5 minuta',
    trajanjeMin: 15,
    brojPitanja: 9,
    nacin: 'u-appu',
    mjeri: 'Depresivne simptome kod adolescenata u posljednje dvije sedmice, s pitanjima o mislima o smrti i ranijim pokušajima.',
    kada: [
      'Stariji učenik s tugom, razdražljivošću, povlačenjem, padom uspjeha.',
      'Uvijek kad postoji sumnja na samopovređivanje – uz obavezan razgovor.',
    ],
    tumacenje: [
      '0–4 minimalno, 5–9 blago, 10–14 umjereno, 15–19 umjereno teško, 20–27 teško. Rezultat ≥ 10 traži dalju procjenu i razgovor s roditeljima.',
      'Svaki odgovor osim „nimalo“ na pitanju 9 i odgovor „da“ na pitanjima o mislima o samoubistvu ili pokušaju traže ISTI DAN razgovor i postupanje po protokolu – bez obzira na ukupan rezultat.',
      'Ne daj ovaj upitnik ako tog dana nemaš vremena za razgovor poslije njega.',
    ],
    upozorenje: 'Sadrži pitanja o mislima o smrti i samopovređivanju. Koristi ga samo kad isti dan možeš razgovarati s učenikom i postupiti po protokolu.',
    uputa: { dijete: 'Koliko su te često u posljednje dvije sedmice mučili sljedeći problemi? Za svaki red označi odgovor koji najbolje opisuje kako si se osjećao/la.' },
    stavke: {
      dijete: [
        'Osjećao/la sam se potišteno, depresivno, razdražljivo ili bez nade',
        'Malo šta me zanimalo ili mi pričinjavalo zadovoljstvo',
        'Teško sam zaspao/la, budio/la sam se tokom noći ili sam previše spavao/la',
        'Imao/la sam slab apetit, gubio/la težinu ili sam se prejedao/la',
        'Osjećao/la sam se umorno ili bez energije',
        'Loše sam mislio/la o sebi – da sam neuspješan/na ili da sam iznevjerio/la sebe ili porodicu',
        'Teško sam se koncentrisao/la na stvari kao što su školski zadaci, čitanje ili gledanje televizije',
        'Kretao/la sam se ili govorio/la toliko sporo da su drugi to mogli primijetiti – ili suprotno, bio/la sam toliko nemiran/na da sam se kretao/la mnogo više nego obično',
        'Imao/la sam misli da bi mi bilo bolje da sam mrtav/va ili da se na neki način povrijedim',
      ],
    },
    odgovori: OPC_PHQ,
    skale: [
      { id: 'uk', naziv: 'Ukupno (0–27)', stavke: raspon(1, 9), pragovi: [
        { od: 0, nivo: 'uredno', opis: 'Minimalni simptomi (0–4)' },
        { od: 5, nivo: 'granicno', opis: 'Blagi simptomi (5–9)' },
        { od: 10, nivo: 'povisen', opis: 'Umjereni simptomi (10–14) – dalja procjena' },
        { od: 15, nivo: 'povisen', opis: 'Umjereno teški simptomi (15–19) – upućivanje' },
        { od: 20, nivo: 'alarm', opis: 'Teški simptomi (20–27) – hitno upućivanje' },
      ] },
    ],
    alarmStavke: [{ stavka: 9, od: 1, poruka: ALARM_SAMOPOVREDJIVANJE }],
    dodatna: {
      dijete: [
        { id: 'godina', tekst: 'Da li si se u posljednjih godinu dana većinu dana osjećao/la depresivno ili tužno, iako si se ponekad osjećao/la dobro?', opcije: OPC_DA_NE, alarmOd: 1, nivo: 'info', poruka: 'Dugotrajno tužno raspoloženje (godinu dana) – pitaj u razgovoru i uzmi u obzir pri upućivanju.' },
        { id: 'tesk', tekst: 'Ako ti se dešava nešto od navedenog, koliko ti to otežava školske obaveze, stvari kod kuće ili slaganje s drugima?', opcije: OPC_TESKOCA },
        { id: 'misli', tekst: 'Da li je u posljednjih mjesec dana bilo trenutaka kada si ozbiljno razmišljao/la o tome da oduzmeš sebi život?', opcije: OPC_DA_NE, alarmOd: 1, poruka: ALARM_SAMOPOVREDJIVANJE },
        { id: 'pokusaj', tekst: 'Da li si ikada u životu pokušao/la da oduzmeš sebi život?', opcije: OPC_DA_NE, alarmOd: 1, poruka: 'Raniji pokušaj samoubistva je najjači faktor rizika. Isti dan procjena rizika, obavještavanje roditelja i direktora, upućivanje Centru za mentalno zdravlje.' },
      ],
    },
    licenca: 'Pfizer: dozvoljeno umnožavanje, prevod, prikaz i distribucija bez posebne dozvole (PHQ-9; verzija za adolescente uz dozvolu autora).',
    izvor: 'Johnson, J. G., Harris, E. S., Spitzer, R. L. i Williams, J. B. W. (2002). The Patient Health Questionnaire for Adolescents. Journal of Adolescent Health, 30, 196–204.',
    linkovi: [{ naziv: 'PHQ – službena stranica i prevodi', url: 'https://www.phqscreeners.com/' }],
    prevod: RADNI_PREVOD,
  },

  // ---------------- Trauma i rizik ----------------
  {
    id: 'cries8',
    kratko: 'CRIES-8',
    naziv: 'Revidirana skala uticaja događaja za djecu',
    izvorni: "Children's Revised Impact of Event Scale (8 items)",
    oblast: 'Trauma i rizik',
    ikona: '⚡',
    uzrast: '8+ godina',
    informanti: ['dijete'],
    trajanje: '3–5 minuta',
    trajanjeMin: 15,
    brojPitanja: 8,
    nacin: 'bodovanje',
    mjeri: 'Posttraumatske reakcije nakon teškog događaja: nametanje misli i slika (intruzija) i izbjegavanje.',
    kada: [
      'Nakon nesreće, smrti bliske osobe, nasilja, požara, poplave.',
      'Dijete koje „stalno misli o tome“ ili izbjegava sve što ga podsjeća na događaj.',
      'Najranije 2–4 sedmice nakon događaja (prve reakcije su često prolazne).',
    ],
    tumacenje: [
      'Ukupno ≥ 17 upućuje na mogući PTSP i traži procjenu kod stručnjaka (Centar za mentalno zdravlje).',
      'Odgovori se boduju 0 – 1 – 3 – 5 (nimalo – rijetko – ponekad – često).',
    ],
    odgovori: [{ v: 0, t: 'Nimalo' }, { v: 1, t: 'Rijetko' }, { v: 3, t: 'Ponekad' }, { v: 5, t: 'Često' }],
    skale: [
      { id: 'uk', naziv: 'Ukupno (0–40)', stavke: raspon(1, 8), pragovi: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 17, nivo: 'povisen', opis: 'Iznad granice (≥ 17) – moguć PTSP, upućivanje' }] },
    ],
    licenca: 'Besplatan (Children and War Foundation), uz registraciju. Postoji službena bosanska verzija. Ne smije se mijenjati, pa app ne sadrži pitanja – samo bodovanje.',
    izvor: 'Perrin, S., Meiser-Stedman, R. i Smith, P. (2005). The Children’s Revised Impact of Event Scale (CRIES): Validity as a screening instrument for PTSD. Behavioural and Cognitive Psychotherapy, 33, 487–498.',
    linkovi: [{ naziv: 'Children and War Foundation – CRIES (bosanski)', url: 'https://www.childrenandwar.org/measures/' }],
  },
  {
    id: 'cssrs',
    kratko: 'C-SSRS',
    naziv: 'Columbia skala procjene suicidalnog rizika',
    izvorni: 'Columbia-Suicide Severity Rating Scale (Screener)',
    oblast: 'Trauma i rizik',
    ikona: '🛟',
    uzrast: '6+ godina (verzija za djecu)',
    informanti: ['dijete'],
    trajanje: '5 minuta (strukturisan razgovor)',
    trajanjeMin: 30,
    brojPitanja: 6,
    nacin: 'link',
    mjeri: 'Prisustvo i ozbiljnost misli o samoubistvu i suicidalnog ponašanja – vodi razgovor kroz nekoliko jasnih pitanja.',
    kada: [
      'Dijete spominje smrt, samopovređivanje, „nema smisla“, ima ožiljke ili posjekotine.',
      'Pozitivan odgovor na pitanje 9 u PHQ-A.',
      'Nakon samoubistva u školi ili okruženju.',
    ],
    tumacenje: [
      'Prije upotrebe obavezna je besplatna online obuka (oko 30 minuta).',
      'Rezultat određuje hitnost: odmah obavijestiti roditelje i direktora, ne ostavljati dijete samo, upućivanje Centru za mentalno zdravlje ili hitnoj službi.',
    ],
    skale: [],
    licenca: 'Besplatan za škole i zdravstvo, uz besplatnu obuku. Postoje bosanska i hrvatska verzija.',
    izvor: 'Posner, K., Brown, G. K., Stanley, B. i sar. (2011). The Columbia–Suicide Severity Rating Scale. American Journal of Psychiatry, 168, 1266–1277.',
    linkovi: [
      { naziv: 'C-SSRS – prevodi (bosanski, hrvatski)', url: 'https://cssrs.columbia.edu/the-columbia-scale-c-ssrs/translations/' },
      { naziv: 'C-SSRS – besplatna obuka', url: 'https://cssrs.columbia.edu/training/training-research-setting/' },
    ],
  },

  // ---------------- Pažnja i ponašanje ----------------
  {
    id: 'snap4',
    kratko: 'SNAP-IV',
    naziv: 'Skala procjene pažnje, hiperaktivnosti i prkosa',
    izvorni: 'Swanson, Nolan and Pelham Rating Scale – IV (26 items)',
    oblast: 'Pažnja i ponašanje',
    ikona: '🎯',
    uzrast: '6–18 godina',
    informanti: ['nastavnik', 'roditelj'],
    trajanje: '10 minuta',
    trajanjeMin: 20,
    brojPitanja: 26,
    nacin: 'bodovanje',
    mjeri: 'Simptome nepažnje (1–9), hiperaktivnosti i impulsivnosti (10–18) te prkosnog ponašanja (19–26), kako ih vidi nastavnik ili roditelj.',
    kada: [
      'Nastavnik se žali na nepažnju, nemir, upadanje u riječ.',
      'Prije upućivanja na pregled zbog sumnje na ADHD – uvijek procjena i nastavnika i roditelja.',
      'Za praćenje efekta prilagodbi u nastavi.',
    ],
    tumacenje: [
      'Računa se prosjek po pitanju za svaku podskalu i poredi s granicom za gornjih 5 % (posebno za nastavnika i roditelja).',
      'Povišen rezultat NIJE dijagnoza ADHD-a; potrebna je procjena kod nadležnog (pedijatar, dječiji psihijatar), uz podatke iz više okruženja.',
    ],
    odgovori: [{ v: 0, t: 'Nimalo' }, { v: 1, t: 'Malo' }, { v: 2, t: 'Prilično' }, { v: 3, t: 'Jako mnogo' }],
    skale: [
      { id: 'paz', naziv: 'Nepažnja (1–9)', stavke: raspon(1, 9), nacin: 'prosjek', pragovi: {
        nastavnik: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 2.56, nivo: 'povisen', opis: 'Gornjih 5 % (nastavnik ≥ 2,56)' }],
        roditelj: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 1.78, nivo: 'povisen', opis: 'Gornjih 5 % (roditelj ≥ 1,78)' }],
      } },
      { id: 'hip', naziv: 'Hiperaktivnost / impulsivnost (10–18)', stavke: raspon(10, 18), nacin: 'prosjek', pragovi: {
        nastavnik: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 1.78, nivo: 'povisen', opis: 'Gornjih 5 % (nastavnik ≥ 1,78)' }],
        roditelj: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 1.44, nivo: 'povisen', opis: 'Gornjih 5 % (roditelj ≥ 1,44)' }],
      } },
      { id: 'odd', naziv: 'Prkosno ponašanje (19–26)', stavke: raspon(19, 26), nacin: 'prosjek', pragovi: {
        nastavnik: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 1.38, nivo: 'povisen', opis: 'Gornjih 5 % (nastavnik ≥ 1,38)' }],
        roditelj: [{ od: 0, nivo: 'uredno', opis: 'Ispod granice' }, { od: 1.88, nivo: 'povisen', opis: 'Gornjih 5 % (roditelj ≥ 1,88)' }],
      } },
    ],
    licenca: '© J. M. Swanson. Kliničari ga smiju umnožavati za rad sa svojim klijentima; elektronska reprodukcija traži dozvolu, pa app ne sadrži pitanja – samo bodovanje.',
    izvor: 'Swanson, J. M. (1992). School-based assessments and interventions for ADD students. Irvine, CA: KC Publishing; Bussing, R. i sar. (2008). Parent and teacher SNAP-IV ratings. Assessment, 15(3), 317–328.',
    linkovi: [
      { naziv: 'SNAP-IV obrazac (PDF)', url: 'https://depts.washington.edu/dbpeds/Screening%20Tools/SNAP.pdf' },
      { naziv: 'SNAP-IV uputstvo za bodovanje (PDF)', url: 'https://www.addrc.org/wp-content/uploads/2009/10/snap-iv-instructions.pdf' },
    ],
  },

  // ---------------- Slika o sebi i dobrobit ----------------
  {
    id: 'rses',
    kratko: 'RSES',
    naziv: 'Rosenbergova skala samopoštovanja',
    izvorni: 'Rosenberg Self-Esteem Scale',
    oblast: 'Slika o sebi i dobrobit',
    ikona: '🪞',
    uzrast: '11+ godina (od 5. razreda uz čitanje naglas)',
    informanti: ['dijete'],
    trajanje: '3 minute',
    trajanjeMin: 10,
    brojPitanja: 10,
    nacin: 'u-appu',
    mjeri: 'Opšte samopoštovanje – kako učenik vrednuje sebe.',
    kada: [
      'Učenik koji se potcjenjuje, odustaje unaprijed, „ne valjam ni za šta“.',
      'Rad na samopouzdanju (prije i poslije), vršnjačko nasilje, perfekcionizam.',
    ],
    tumacenje: [
      'Raspon 0–30. Orijentaciono: ispod 15 nisko samopoštovanje, 15–25 uobičajeno, iznad 25 visoko.',
      'Pitanja 2, 5, 6, 8 i 9 se boduju obrnuto (app to radi sam).',
    ],
    uputa: { dijete: 'Ispod su tvrdnje o tome kako se općenito osjećaš prema sebi. Za svaku tvrdnju označi koliko se slažeš s njom.' },
    stavke: {
      dijete: [
        'Uglavnom sam zadovoljan/na sobom',
        'Ponekad mislim da uopšte ne valjam',
        'Mislim da imam niz dobrih osobina',
        'Mogu raditi stvari jednako dobro kao većina drugih ljudi',
        'Mislim da nemam mnogo toga na šta bih mogao/la biti ponosan/na',
        'Ponekad se zaista osjećam beskorisno',
        'Mislim da sam vrijedna osoba, barem jednako kao drugi',
        'Volio/la bih kad bih više poštovao/la sebe',
        'Sve u svemu, sklon/a sam misliti da sam neuspješan/na',
        'Imam pozitivan stav prema sebi',
      ],
    },
    odgovori: [{ v: 0, t: 'Uopšte se ne slažem' }, { v: 1, t: 'Ne slažem se' }, { v: 2, t: 'Slažem se' }, { v: 3, t: 'Potpuno se slažem' }],
    obrnute: [2, 5, 6, 8, 9],
    skale: [
      { id: 'uk', naziv: 'Samopoštovanje (0–30)', stavke: raspon(1, 10), pragovi: [
        { od: 0, nivo: 'povisen', opis: 'Nisko samopoštovanje (orijentaciono < 15)' },
        { od: 15, nivo: 'uredno', opis: 'Uobičajen raspon (15–25)' },
        { od: 26, nivo: 'uredno', opis: 'Visoko samopoštovanje (> 25)' },
      ] },
    ],
    licenca: 'Javno vlasništvo (Univerzitet Maryland): slobodna upotreba, prevodi i prilagodbe, uz navođenje autora.',
    izvor: 'Rosenberg, M. (1965). Society and the adolescent self-image. Princeton, NJ: Princeton University Press.',
    linkovi: [{ naziv: 'RSES – Univerzitet Maryland', url: 'https://socy.umd.edu/about-us/rosenberg-self-esteem-scale' }],
    prevod: RADNI_PREVOD,
  },
  {
    id: 'chs',
    kratko: 'CHS',
    naziv: 'Skala nade za djecu',
    izvorni: "Children's Hope Scale",
    oblast: 'Slika o sebi i dobrobit',
    ikona: '🌱',
    uzrast: '8–16 godina (3.–9. razred)',
    informanti: ['dijete'],
    trajanje: '2 minute',
    trajanjeMin: 10,
    brojPitanja: 6,
    nacin: 'u-appu',
    mjeri: 'Nadu kao snagu: vjeru da može postići ciljeve (volja) i da zna načine kako (putevi). Korisno za savjetodavni rad usmjeren na snage.',
    kada: [
      'Učenik koji brzo odustaje ili ne vidi izlaz.',
      'Profesionalna orijentacija i postavljanje ciljeva.',
      'Praćenje napretka u savjetodavnom radu (raste li nada).',
    ],
    tumacenje: [
      'Raspon 6–36. Nema utvrđenih granica; u izvornim uzorcima prosjek je bio oko 25.',
      'Podskale: volja (pitanja 1, 3, 5) i putevi (2, 4, 6). Niska volja – rad na motivaciji i uspjesima; niski putevi – učenje rješavanja problema.',
    ],
    uputa: { dijete: 'Ispod su rečenice o tome kako djeca misle o sebi i o tome kako im ide. Pročitaj svaku rečenicu i označi koliko često je ona tačna za tebe.' },
    stavke: {
      dijete: [
        'Mislim da mi ide prilično dobro',
        'Mogu smisliti mnogo načina da dođem do stvari koje su mi u životu najvažnije',
        'Ide mi jednako dobro kao drugoj djeci mog uzrasta',
        'Kad imam problem, mogu smisliti mnogo načina da ga riješim',
        'Mislim da će mi ono što sam ranije radio/la pomoći u budućnosti',
        'Čak i kad drugi žele odustati, znam da mogu naći način da riješim problem',
      ],
    },
    odgovori: [{ v: 1, t: 'Nikad' }, { v: 2, t: 'Rijetko' }, { v: 3, t: 'Ponekad' }, { v: 4, t: 'Često' }, { v: 5, t: 'Skoro uvijek' }, { v: 6, t: 'Uvijek' }],
    skale: [
      { id: 'vol', naziv: 'Volja (1, 3, 5)', stavke: [1, 3, 5] },
      { id: 'put', naziv: 'Putevi (2, 4, 6)', stavke: [2, 4, 6] },
      { id: 'uk', naziv: 'Ukupno (6–36)', stavke: raspon(1, 6) },
    ],
    licenca: 'Besplatan, nije zaštićen autorskim pravom; navesti izvor.',
    izvor: 'Snyder, C. R., Hoza, B., Pelham, W. E. i sar. (1997). The development and validation of the Children’s Hope Scale. Journal of Pediatric Psychology, 22(3), 399–421.',
    linkovi: [{ naziv: 'Children’s Hope Scale – opis', url: 'https://cih.jhu.edu/measurement/childrens-hope-scale/' }],
    prevod: RADNI_PREVOD,
  },
  {
    id: 'kidscreen10',
    kratko: 'KIDSCREEN-10',
    naziv: 'Indeks kvaliteta života djece',
    izvorni: 'KIDSCREEN-10 Index',
    oblast: 'Slika o sebi i dobrobit',
    ikona: '☀️',
    uzrast: '8–18 godina',
    informanti: ['dijete', 'roditelj'],
    trajanje: '3 minute',
    trajanjeMin: 10,
    brojPitanja: 10,
    nacin: 'link',
    mjeri: 'Opštu dobrobit i kvalitet života: energija, raspoloženje, slobodno vrijeme, porodica, vršnjaci, škola.',
    kada: [
      'Istraživanje dobrobiti cijelog razreda ili škole (npr. na početku i kraju godine).',
      'Evaluacija preventivnog programa.',
    ],
    tumacenje: ['Bodovanje u T-vrijednostima je u priručniku KIDSCREEN. Postoji validirana srpska verzija.'],
    skale: [],
    licenca: 'Slobodan pristup službenim obrascima bez registracije. Koristi objavljenu jezičku verziju i poštuj uslove nosioca prava.',
    izvor: 'Ravens-Sieberer, U. i sar. (2010). Reliability, construct and criterion validity of the KIDSCREEN-10 score. Quality of Life Research, 19, 1487–1500.',
    linkovi: [{ naziv: 'Službene jezičke verzije', url: 'https://www.kidscreen.org/english/questionnaires/language-versions-view-and-download/' }, { naziv: 'Uslovi korištenja', url: 'https://www.kidscreen.org/english/terms-of-use/' }],
  },

  // ---------------- Ličnost i karijera ----------------
  {
    id: 'ipip50',
    kratko: 'IPIP-50',
    naziv: 'Moja ličnost – Velikih pet',
    izvorni: 'IPIP Big-Five Factor Markers (50 items)',
    oblast: 'Ličnost i karijera',
    ikona: '🧬',
    uzrast: '13+ godina (8.–9. razred)',
    informanti: ['dijete'],
    trajanje: '10 minuta',
    trajanjeMin: 20,
    brojPitanja: 50,
    nacin: 'u-appu',
    samostalno: true,
    mjeri: 'Pet širokih crta ličnosti: društvenost, saradljivost, savjesnost, emocionalnu stabilnost i otvorenost za ideje. Učeniku daje jezik da opiše sebe i poveže to sa školom i zanimanjem.',
    kada: [
      'Profesionalna orijentacija u 8. i 9. razredu – zajedno s upitnikom interesa (RIASEC).',
      'Radionica „Ko sam ja?“ i individualni razgovor o izboru srednje škole.',
      'Kao povod za razgovor o snagama, ne kao etiketa.',
    ],
    tumacenje: [
      'Rezultat je prosjek od 1 do 5 za svaku crtu. Orijentaciono: do 2,5 niže, 2,6–3,5 srednje, od 3,6 izraženo.',
      'Nema dobrih i loših crta: tih učenik nije „lošiji“ od društvenog, samo mu odgovaraju drugačiji poslovi i načini učenja.',
      'Za tinejdžere su crte još u razvoju – profil opisuje kako se učenik danas vidi.',
    ],
    uputa: { dijete: 'Ispod su rečenice koje opisuju ponašanje ljudi. Za svaku označi koliko tačno opisuje TEBE – kakav/kakva si sada, a ne kakav/kakva bi volio/la biti. Nema tačnih ni netačnih odgovora.' },
    stavke: {
      dijete: [
        'Ja sam „duša društva“.',
        'Malo me brine šta se dešava drugima.',
        'Uvijek sam pripremljen/a.',
        'Lako me uhvati stres.',
        'Imam bogat rječnik.',
        'Ne pričam mnogo.',
        'Zanimaju me ljudi.',
        'Ostavljam svoje stvari razbacane.',
        'Uglavnom sam opušten/a.',
        'Teško razumijem apstraktne ideje.',
        'Osjećam se ugodno među ljudima.',
        'Vrijeđam ljude.',
        'Pazim na detalje.',
        'Brinem se zbog stvari.',
        'Imam bogatu maštu.',
        'Držim se po strani.',
        'Saosjećam s osjećanjima drugih.',
        'Često zabrljam stvari.',
        'Rijetko sam tužan/na.',
        'Ne zanimaju me apstraktne ideje.',
        'Ja započinjem razgovore.',
        'Ne zanimaju me tuđi problemi.',
        'Obaveze završim odmah.',
        'Lako me nešto uznemiri.',
        'Imam odlične ideje.',
        'Nemam mnogo toga da kažem.',
        'Imam meko srce.',
        'Često zaboravim vratiti stvari na svoje mjesto.',
        'Lako se uzrujam.',
        'Nemam dobru maštu.',
        'U društvu razgovaram s mnogo različitih ljudi.',
        'Drugi me baš i ne zanimaju.',
        'Volim red.',
        'Raspoloženje mi se lako mijenja.',
        'Brzo shvatam stvari.',
        'Ne volim privlačiti pažnju na sebe.',
        'Odvojim vrijeme za druge.',
        'Izbjegavam svoje obaveze.',
        'Imam česte i nagle promjene raspoloženja.',
        'Koristim teške i stručne riječi.',
        'Ne smeta mi da budem u centru pažnje.',
        'Osjećam emocije drugih.',
        'Držim se rasporeda.',
        'Lako se iznerviram.',
        'Provodim vrijeme razmišljajući o stvarima.',
        'Tih/a sam među nepoznatim ljudima.',
        'Učinim da se ljudi oko mene osjećaju opušteno.',
        'Precizan/na sam i temeljit/a u svom radu.',
        'Često sam tužan/na.',
        'Pun/a sam ideja.',
      ],
    },
    odgovori: [
      { v: 1, t: 'Uopšte nije tačno' },
      { v: 2, t: 'Uglavnom nije tačno' },
      { v: 3, t: 'Ni da ni ne' },
      { v: 4, t: 'Uglavnom tačno' },
      { v: 5, t: 'Potpuno tačno' },
    ],
    obrnute: [6, 16, 26, 36, 46, 2, 12, 22, 32, 8, 18, 28, 38, 4, 14, 24, 29, 34, 39, 44, 49, 10, 20, 30],
    skale: [
      { id: 'E', naziv: 'Društvenost (ekstraverzija)', stavke: [1, 6, 11, 16, 21, 26, 31, 36, 41, 46], nacin: 'prosjek', pragovi: PRAG_PROFILA },
      { id: 'A', naziv: 'Saradljivost i toplina', stavke: [2, 7, 12, 17, 22, 27, 32, 37, 42, 47], nacin: 'prosjek', pragovi: PRAG_PROFILA },
      { id: 'C', naziv: 'Savjesnost i organizovanost', stavke: [3, 8, 13, 18, 23, 28, 33, 38, 43, 48], nacin: 'prosjek', pragovi: PRAG_PROFILA },
      { id: 'S', naziv: 'Emocionalna stabilnost', stavke: [4, 9, 14, 19, 24, 29, 34, 39, 44, 49], nacin: 'prosjek', pragovi: PRAG_PROFILA },
      { id: 'O', naziv: 'Otvorenost i radoznalost', stavke: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50], nacin: 'prosjek', pragovi: PRAG_PROFILA },
    ],
    profil: {
      E: { boja: '#e8833a', opis: 'Koliko te ljudi i društvo „pune energijom“.', visoko: 'Voliš društvo, lako započinješ razgovor i ne smeta ti da budeš u centru pažnje. Odgovaraju ti poslovi s puno kontakta s ljudima.', nisko: 'Energiju puniš u miru i manjem društvu. Dobro razmišljaš prije nego što progovoriš i možeš se dugo koncentrisati na jedan posao.' },
      A: { boja: '#d6577a', opis: 'Koliko ti je stalo do drugih i do slaganja s ljudima.', visoko: 'Topao/la si, saosjećaš s drugima i ljudi se uz tebe osjećaju dobro. To je snaga za poslove pomaganja, brige i rada u timu.', nisko: 'Direktan/na si i ne bojiš se neslaganja. To pomaže u pregovaranju i takmičenju; pazi da drugi tvoju iskrenost ne dožive kao grubost.' },
      C: { boja: '#2f7d6b', opis: 'Koliko si organizovan/na, uporan/na i odgovoran/na prema obavezama.', visoko: 'Organizovan/na si i završavaš ono što počneš. Ta crta najbolje predviđa uspjeh u školi i na poslu.', nisko: 'Spontan/a si i fleksibilan/na. Pomoći će ti planer, podsjetnici i dijeljenje velikih zadataka na male korake.' },
      S: { boja: '#3a7bd5', opis: 'Koliko ostaješ smiren/a pod pritiskom.', visoko: 'Uglavnom si smiren/a i stres ti ne remeti rad. To je prednost u zahtjevnim i hitnim poslovima.', nisko: 'Osjećanja doživljavaš snažno i brže te uhvati stres. To nije mana – vrijedi naučiti tehnike smirivanja, a ako ti je često teško, razgovaraj sa školskim psihologom.' },
      O: { boja: '#7a5cc2', opis: 'Koliko voliš nove ideje, maštu i razmišljanje.', visoko: 'Radoznao/la si, maštovit/a i voliš nove ideje. Odgovaraju ti kreativni, istraživački i stručni poslovi.', nisko: 'Voliš konkretno, provjereno i praktično. Odgovaraju ti poslovi s jasnim zadacima i vidljivim rezultatom.' },
    },
    licenca: 'Javno vlasništvo (International Personality Item Pool, ipip.ori.org): slobodna upotreba, prevod i prilagodba. Postoji validirana hrvatska verzija (Mlačić i Goldberg, 2007), korištena i s adolescentima.',
    izvor: 'Goldberg, L. R. (1992). The development of markers for the Big-Five factor structure. Psychological Assessment, 4, 26–42; Mlačić, B. i Goldberg, L. R. (2007). An analysis of a cross-cultural personality inventory: The IPIP Big-Five factor markers in Croatia. Journal of Personality Assessment, 88(2), 168–177.',
    linkovi: [
      { naziv: 'International Personality Item Pool', url: 'https://ipip.ori.org/' },
      { naziv: 'Hrvatski markeri Velepetoroga modela (Hrčak)', url: 'https://hrcak.srce.hr/clanak/35801' },
    ],
    prevod: RADNI_PREVOD,
  },
  {
    id: 'riasec',
    kratko: 'RIASEC',
    naziv: 'Moji interesi – upitnik za izbor zanimanja',
    izvorni: 'Upitnik interesa po Hollandovoj teoriji (školska verzija)',
    oblast: 'Ličnost i karijera',
    ikona: '🧭',
    uzrast: '7.–9. razred',
    informanti: ['dijete'],
    trajanje: '10 minuta',
    trajanjeMin: 20,
    brojPitanja: 48,
    nacin: 'u-appu',
    samostalno: true,
    hollandKod: true,
    mjeri: 'Šest tipova interesa po Hollandu: praktični (R), istraživački (I), umjetnički (A), socijalni (S), poduzetnički (E) i organizacijski (C). Rezultat je Hollandov kod od tri slova i prijedlog zanimanja i smjerova srednje škole.',
    kada: [
      'Profesionalna orijentacija u 9. razredu (prije upisa u srednju školu), može i u 7. i 8.',
      'Radionica „Moj put“ i individualni razgovor s neodlučnim učenikom.',
      'Roditeljski sastanak o upisu: učenik donese svoj profil.',
    ],
    tumacenje: [
      'Za svaki tip zbir je 0–16. Hollandov kod čine tri najizraženija tipa (npr. SAE).',
      'Kod pokazuje šta učenik VOLI, a ne šta MOŽE – za odluku su važni i ocjene, sposobnosti, zdravlje i mogućnosti upisa.',
      'Ako su svi rezultati niski ili isti, učenik možda još ne poznaje dovoljno zanimanja: pokaži mu opise zanimanja i posjetite srednje škole.',
    ],
    uputa: { dijete: 'Za svaku aktivnost označi koliko bi volio/la da je radiš – bez obzira na to da li to već znaš raditi i koliko se zarađuje. Prati prvi utisak.' },
    stavke: {
      dijete: [
        'Popravljati bicikl, motor ili kućne aparate',
        'Izvoditi eksperimente u laboratoriji',
        'Crtati, slikati ili dizajnirati',
        'Pomagati drugima kad imaju problem',
        'Voditi grupu ili tim',
        'Voditi evidenciju, tabele i spiskove',
        'Raditi s alatom i mašinama',
        'Rješavati teške matematičke zadatke',
        'Pisati priče, pjesme ili tekstove',
        'Objašnjavati drugima ono što ne razumiju',
        'Prodavati nešto ili ubjeđivati druge',
        'Raditi na računaru s brojevima i podacima',
        'Uzgajati biljke ili brinuti o životinjama',
        'Istraživati kako funkcioniše ljudsko tijelo',
        'Svirati, pjevati ili komponovati',
        'Brinuti o bolesnima ili starijima',
        'Pokrenuti svoj posao ili projekat',
        'Sređivati dokumente i papire po redu',
        'Praviti nešto od drveta ili metala',
        'Čitati o svemiru, prirodi ili novim otkrićima',
        'Glumiti ili nastupati pred publikom',
        'Raditi s malom djecom',
        'Organizovati događaje i akcije',
        'Pratiti troškove i računati novac',
        'Voziti traktor, kamion ili raditi s teškim mašinama',
        'Programirati ili otkrivati kako radi računar',
        'Fotografisati, snimati i montirati video',
        'Slušati druge i davati im savjete',
        'Govoriti pred drugima i zastupati svoje mišljenje',
        'Raditi po jasnim pravilima i uputstvima',
        'Postavljati električne instalacije ili popravljati kvarove',
        'Analizirati podatke i tražiti uzrok problema',
        'Uređivati prostor, odjeću ili izgled stvari',
        'Volontirati i učestvovati u humanitarnim akcijama',
        'Donositi odluke i preuzimati odgovornost',
        'Provjeravati greške u tekstovima ili brojevima',
        'Raditi vani, u prirodi ili na gradilištu',
        'Proučavati biljke, životinje ili hemijske tvari',
        'Smišljati nove, neobične ideje',
        'Raditi u timu s drugim ljudima',
        'Pregovarati i dogovarati se oko cijene ili uslova',
        'Planirati raspored i voditi kalendar',
        'Sastavljati namještaj ili uređaje po uputstvu',
        'Postavljati pitanja i tražiti dokaze dok nešto ne shvatim',
        'Praviti rukotvorine ili ukrase',
        'Miriti druge kad se posvađaju',
        'Takmičiti se i biti najbolji/a',
        'Raditi u kancelariji, banci ili pošti',
      ],
    },
    odgovori: [{ v: 0, t: 'Ne bih volio/la' }, { v: 1, t: 'Svejedno mi je' }, { v: 2, t: 'Volio/la bih' }],
    skale: [
      { id: 'R', naziv: 'R – Praktični', stavke: [1, 7, 13, 19, 25, 31, 37, 43] },
      { id: 'I', naziv: 'I – Istraživački', stavke: [2, 8, 14, 20, 26, 32, 38, 44] },
      { id: 'A', naziv: 'A – Umjetnički', stavke: [3, 9, 15, 21, 27, 33, 39, 45] },
      { id: 'S', naziv: 'S – Socijalni', stavke: [4, 10, 16, 22, 28, 34, 40, 46] },
      { id: 'E', naziv: 'E – Poduzetnički', stavke: [5, 11, 17, 23, 29, 35, 41, 47] },
      { id: 'C', naziv: 'C – Organizacijski', stavke: [6, 12, 18, 24, 30, 36, 42, 48] },
    ],
    profil: {
      R: { boja: '#b8692e', opis: 'Praktičar: voliš konkretan rad rukama, alat, mašine, prirodu i životinje. Najbolje učiš radeći.', zanimanja: 'automehaničar, električar, stolar, mašinski tehničar, poljoprivredni i veterinarski tehničar, građevinar, vozač, vatrogasac', skole: 'mašinska, elektro, građevinska, poljoprivredna i veterinarska, saobraćajna škola; zanatska zanimanja' },
      I: { boja: '#3a7bd5', opis: 'Istraživač: voliš da razumiješ kako stvari rade, postavljaš pitanja i rješavaš teške zadatke.', zanimanja: 'ljekar, farmaceut, inženjer, programer, biolog, hemičar, laborant, matematičar, istraživač', skole: 'gimnazija (prirodno-matematički smjer), medicinska (laboratorijski tehničar), tehnička škola – računarstvo' },
      A: { boja: '#7a5cc2', opis: 'Umjetnik: voliš da stvaraš, izražavaš se i radiš na svoj način, bez previše pravila.', zanimanja: 'grafički dizajner, arhitekt, novinar, muzičar, glumac, fotograf, video montažer, frizer, kozmetičar, kuhar', skole: 'umjetnička i muzička škola, gimnazija (jezički/opšti smjer), grafički smjer, frizerska, ugostiteljska škola' },
      S: { boja: '#d6577a', opis: 'Pomagač: voliš ljude, objašnjavanje, brigu o drugima i rad u timu.', zanimanja: 'nastavnik, odgajatelj, medicinska sestra/tehničar, fizioterapeut, psiholog, socijalni radnik, policajac', skole: 'medicinska škola, gimnazija (opšti smjer), smjerovi za njegu i zdravstvo' },
      E: { boja: '#e8833a', opis: 'Poduzetnik: voliš voditi, ubjeđivati, organizovati i preuzimati rizik.', zanimanja: 'menadžer, poduzetnik, pravnik, trgovac, agent prodaje, ugostitelj, voditelj, političar', skole: 'ekonomska, trgovačka, ugostiteljsko-turistička škola, gimnazija' },
      C: { boja: '#2f7d6b', opis: 'Organizator: voliš red, jasna pravila, brojeve i tačnost.', zanimanja: 'računovođa, bankarski službenik, administrativni radnik, ekonomski tehničar, carinik, IT podrška, logističar', skole: 'ekonomska škola, upravna i birotehnička, gimnazija, smjer za logistiku' },
    },
    licenca: 'Upitnik izrađen za ovu aplikaciju prema Hollandovoj teoriji (RIASEC), s aktivnostima prilagođenim učenicima u BiH. Nije standardizovan test – služi za razgovor i istraživanje interesa.',
    izvor: 'Holland, J. L. (1997). Making vocational choices: A theory of vocational personalities and work environments (3. izd.). Odessa, FL: PAR.',
    linkovi: [
      { naziv: 'HZZ „Moj izbor“ – online upitnik interesa (hrvatski; provjeri dostupnost)', url: 'https://razvojkarijere.hzz.hr/moj-izbor-upitnik-interesa-ikompetencija/' },
      { naziv: 'HZZ – opisi zanimanja', url: 'https://razvojkarijere.hzz.hr/zanimanje/' },
    ],
  },
  {
    id: 'vrijednosti',
    kratko: 'Vrijednosti',
    naziv: 'Šta mi je važno u poslu – radne vrijednosti',
    izvorni: 'Upitnik radnih vrijednosti (školska verzija)',
    oblast: 'Ličnost i karijera',
    ikona: '⚖️',
    uzrast: '8.–9. razred',
    informanti: ['dijete'],
    trajanje: '5 minuta',
    trajanjeMin: 15,
    brojPitanja: 18,
    nacin: 'u-appu',
    samostalno: true,
    mjeri: 'Šest radnih vrijednosti: postignuće, samostalnost, priznanje, odnosi s ljudima, sigurnost i dobri uslovi rada. Pomaže učeniku da shvati šta mu je važno u budućem poslu, a ne samo šta voli raditi.',
    kada: [
      'Uz upitnik interesa (RIASEC) – dvije osobe s istim interesima mogu željeti vrlo različite poslove.',
      'Razgovor s učenikom kojem roditelji „biraju školu“: šta je važno njemu, a šta njima.',
    ],
    tumacenje: [
      'Prosjek 1–5 za svaku vrijednost. Gledaj redoslijed: dvije-tri najviše su učenikove najvažnije radne vrijednosti.',
      'Dobro pitanje za razgovor: „Koje zanimanje iz tvog Hollandovog koda ispunjava i ove vrijednosti?“',
    ],
    uputa: { dijete: 'Zamisli svoj budući posao. Koliko ti je važno da u tom poslu…' },
    uvodStavki: { dijete: 'Važno mi je…' },
    stavke: {
      dijete: [
        'da vidim rezultate svog rada',
        'da sam odlučujem kako ću raditi',
        'da me drugi cijene i poštuju zbog posla',
        'da radim s ljudima s kojima se slažem',
        'da imam siguran i stalan posao',
        'da imam dobru platu',
        'da koristim ono u čemu sam najbolji/a',
        'da mogu smišljati nove ideje i načine rada',
        'da mogu napredovati i postati šef',
        'da pomažem drugima',
        'da imam pravednog šefa koji me podržava',
        'da posao bude raznolik, a ne stalno isti',
        'da osjećam da sam nešto postigao/la',
        'da imam slobodu i ne radim pod stalnim nadzorom',
        'da moj posao bude ugledan',
        'da radim nešto korisno za zajednicu',
        'da znam tačno šta se od mene očekuje',
        'da imam dovoljno vremena za porodicu i slobodno vrijeme',
      ],
    },
    odgovori: [{ v: 1, t: 'Nije važno' }, { v: 2, t: 'Malo' }, { v: 3, t: 'Srednje' }, { v: 4, t: 'Veoma' }, { v: 5, t: 'Najvažnije' }],
    skale: [
      { id: 'pos', naziv: 'Postignuće', stavke: [1, 7, 13], nacin: 'prosjek' },
      { id: 'sam', naziv: 'Samostalnost i kreativnost', stavke: [2, 8, 14], nacin: 'prosjek' },
      { id: 'pri', naziv: 'Priznanje i napredovanje', stavke: [3, 9, 15], nacin: 'prosjek' },
      { id: 'odn', naziv: 'Ljudi i pomaganje', stavke: [4, 10, 16], nacin: 'prosjek' },
      { id: 'sig', naziv: 'Sigurnost i podrška', stavke: [5, 11, 17], nacin: 'prosjek' },
      { id: 'usl', naziv: 'Plata i uslovi rada', stavke: [6, 12, 18], nacin: 'prosjek' },
    ],
    profil: {
      pos: { boja: '#2f7d6b', opis: 'Želiš da vidiš rezultate i koristiš svoje sposobnosti. Traži poslove s jasnim ciljevima i mogućnošću da budeš dobar/dobra u nečemu.' },
      sam: { boja: '#7a5cc2', opis: 'Želiš slobodu i prostor za svoje ideje. Odgovaraju ti kreativni poslovi, vlastiti posao ili rad bez stalnog nadzora.' },
      pri: { boja: '#e8833a', opis: 'Važni su ti ugled, napredovanje i vođenje. Traži poslove u kojima se trud vidi i nagrađuje.' },
      odn: { boja: '#d6577a', opis: 'Važni su ti ljudi i pomaganje. Odgovaraju ti timski rad i poslovi koji su korisni drugima.' },
      sig: { boja: '#3a7bd5', opis: 'Važni su ti sigurnost, jasna pravila i podrška. Odgovaraju ti stabilne firme i ustanove.' },
      usl: { boja: '#b8692e', opis: 'Važni su ti plata, raznolikost i vrijeme za sebe. Raspitaj se o uslovima rada u zanimanjima koja te zanimaju.' },
    },
    licenca: 'Upitnik izrađen za ovu aplikaciju prema konceptu radnih vrijednosti (O*NET Work Importance). Nije standardizovan test.',
    izvor: 'Prema: McCloy, R. i sar. (1999). Development of the O*NET Computerized Work Importance Profiler. National Center for O*NET Development.',
    linkovi: [],
  },
  // ---------------- Učenje i vještine ----------------
  {
    id: 'navike',
    kratko: 'Navike učenja',
    naziv: 'Kako učim – upitnik navika učenja',
    izvorni: 'Upitnik navika učenja (školska verzija)',
    oblast: 'Učenje i vještine',
    ikona: '📚',
    uzrast: '5.–9. razred',
    informanti: ['dijete'],
    trajanje: '5 minuta',
    trajanjeMin: 15,
    brojPitanja: 20,
    nacin: 'u-appu',
    samostalno: true,
    mjeri: 'Pet područja učenja: planiranje, pažnja, strategije razumijevanja, ponavljanje i samoprovjera te motivacija. Uz svaki slabiji rezultat učenik dobije konkretan savjet.',
    kada: [
      'Učenik koji „uči, a ne zna“, pad uspjeha, prelazak iz razredne u predmetnu nastavu (5. razred).',
      'Radionica „Kako učiti pametno“ – prije i poslije.',
      'Razgovor s roditeljima o pomoći u učenju.',
    ],
    tumacenje: [
      'Za svako područje zbir 0–12: do 5 vrijedi raditi na tome, 6–8 srednje, 9–12 dobra navika.',
      'Pitanja 6, 12, 14 i 20 se boduju obrnuto.',
      'Upitnik pokazuje navike, ne sposobnosti. Kod izraženih teškoća u čitanju, pisanju ili računanju razmisli o procjeni teškoća učenja.',
    ],
    uputa: { dijete: 'Kako obično učiš? Za svaku rečenicu označi koliko često to radiš.' },
    stavke: {
      dijete: [
        'Napravim plan kada ću učiti za kontrolni.',
        'Dok učim, mobitel mi je van domašaja.',
        'Učim tako da razumijem, a ne samo napamet.',
        'Prije kontrolnog sam sebe ispitam.',
        'Kad mi nešto ne ide, ne odustajem lako.',
        'Za učenje se uhvatim tek veče prije kontrolnog.',
        'Učim na mirnom mjestu, bez televizora.',
        'Pravim kratke bilješke, mape ili šeme.',
        'Gradivo ponovim nekoliko puta, s razmakom od nekoliko dana.',
        'Znam zašto mi je važno ono što učim.',
        'Imam svoj raspored obaveza za sedmicu.',
        'Misli mi lutaju dok učim.',
        'Novo gradivo povezujem s onim što već znam.',
        'Samo pročitam lekciju i mislim da je znam.',
        'Kad dobijem lošu ocjenu, razmislim šta mogu drugačije.',
        'Unaprijed pripremim knjige, sveske i pribor.',
        'Učim u kraćim dijelovima, uz male pauze.',
        'Kad nešto ne razumijem, pitam nastavnika ili druga.',
        'Objasnim gradivo naglas, kao da ga predajem nekome.',
        'Učim samo kad me neko natjera.',
      ],
    },
    odgovori: [{ v: 0, t: 'Nikad' }, { v: 1, t: 'Ponekad' }, { v: 2, t: 'Često' }, { v: 3, t: 'Uvijek' }],
    obrnute: [6, 12, 14, 20],
    skale: [
      { id: 'plan', naziv: 'Planiranje i organizacija', stavke: [1, 6, 11, 16], pragovi: PRAG_NAVIKA },
      { id: 'paz', naziv: 'Pažnja i mjesto za učenje', stavke: [2, 7, 12, 17], pragovi: PRAG_NAVIKA },
      { id: 'str', naziv: 'Učenje s razumijevanjem', stavke: [3, 8, 13, 18], pragovi: PRAG_NAVIKA },
      { id: 'pon', naziv: 'Ponavljanje i samoprovjera', stavke: [4, 9, 14, 19], pragovi: PRAG_NAVIKA },
      { id: 'mot', naziv: 'Motivacija i upornost', stavke: [5, 10, 15, 20], pragovi: PRAG_NAVIKA },
    ],
    profil: {
      plan: { boja: '#2f7d6b', opis: 'Znaš li unaprijed kada ćeš šta učiti?', savjet: 'Upiši kontrolne u kalendar i počni učiti 3–4 dana ranije, po malo svaki dan. Uveče pripremi torbu za sutra.' },
      paz: { boja: '#3a7bd5', opis: 'Može li tvoja pažnja ostati na gradivu?', savjet: 'Mobitel u drugu sobu. Uči 25 minuta, pa 5 minuta pauze (tehnika „pomodoro“).' },
      str: { boja: '#7a5cc2', opis: 'Razumiješ li ono što učiš?', savjet: 'Nakon svakog dijela napiši 3 ključne riječi i nacrtaj mapu. Pitaj „zašto?“ i poveži s nečim što znaš.' },
      pon: { boja: '#e8833a', opis: 'Provjeravaš li da li zaista znaš?', savjet: 'Zatvori knjigu i prisjeti se što više možeš, pa provjeri. Ispitivanje sebe je najbolji način učenja. Ponovi sutra i za tri dana.' },
      mot: { boja: '#d6577a', opis: 'Učiš li i kad te niko ne tjera?', savjet: 'Postavi mali cilj („danas 2 zadatka“) i nagradi se kad ga ispuniš. Greške su informacija šta treba vježbati, a ne dokaz da „nisi za to“.' },
    },
    licenca: 'Upitnik izrađen za ovu aplikaciju prema istraživanjima djelotvornih strategija učenja. Nije standardizovan test.',
    izvor: 'Prema: Dunlosky, J. i sar. (2013). Improving students’ learning with effective learning techniques. Psychological Science in the Public Interest, 14(1), 4–58.',
    linkovi: [],
  },
  {
    id: 'sel',
    kratko: 'SEL vještine',
    naziv: 'Moje socio-emocionalne vještine – samoprocjena',
    izvorni: 'Samoprocjena po CASEL modelu (školska verzija)',
    oblast: 'Učenje i vještine',
    ikona: '🤝',
    uzrast: '4.–9. razred',
    informanti: ['dijete'],
    trajanje: '5 minuta',
    trajanjeMin: 15,
    brojPitanja: 15,
    nacin: 'u-appu',
    samostalno: true,
    mjeri: 'Pet socio-emocionalnih kompetencija po CASEL modelu: samosvijest, samoregulacija, socijalna svjesnost, vještine u odnosima i odgovorno odlučivanje.',
    kada: [
      'Na prvoj i posljednjoj radionici programa (procjena prije i poslije).',
      'Izbor učenika za grupu vještina – uz zapažanja razrednika.',
    ],
    tumacenje: [
      'Za svaku kompetenciju zbir 3–12. Najkorisnije je poređenje prije i poslije programa kod istog učenika i grupe.',
      'Samoprocjena mlađe djece je često previsoka – dopuni je zapažanjima razrednika.',
    ],
    uputa: { dijete: 'Koliko se ove rečenice odnose na tebe? Odgovaraj iskreno – ovo nije test i nema loših odgovora.' },
    stavke: {
      dijete: [
        'Znam prepoznati i imenovati šta osjećam.',
        'Kad sam ljut/a, mogu se smiriti prije nego što nešto uradim.',
        'Primijetim kad je nekome tužno ili teško.',
        'Znam reći šta mi smeta bez vikanja i vrijeđanja.',
        'Prije odluke razmislim o posljedicama.',
        'Znam u čemu sam dobar/dobra.',
        'Mogu završiti zadatak i kad mi je dosadan.',
        'Mogu zamisliti kako se osjeća neko drugi.',
        'Pažljivo saslušam druge kad pričaju.',
        'Mogu reći „ne“ kad me drugi nagovaraju na nešto loše.',
        'Primijetim kad mi tijelo pokazuje da sam pod stresom.',
        'Kad mi nešto ne uspije, pokušam ponovo.',
        'Poštujem ljude koji su drugačiji od mene.',
        'Sukobe s drugima rješavam dogovorom.',
        'Kad pogriješim, preuzmem odgovornost.',
      ],
    },
    odgovori: [{ v: 1, t: 'Uopšte ne' }, { v: 2, t: 'Malo' }, { v: 3, t: 'Uglavnom' }, { v: 4, t: 'Potpuno' }],
    skale: [
      { id: 'ss', naziv: 'Samosvijest', stavke: [1, 6, 11] },
      { id: 'sr', naziv: 'Samoregulacija', stavke: [2, 7, 12] },
      { id: 'sv', naziv: 'Socijalna svjesnost', stavke: [3, 8, 13] },
      { id: 'od', naziv: 'Vještine u odnosima', stavke: [4, 9, 14] },
      { id: 'oo', naziv: 'Odgovorno odlučivanje', stavke: [5, 10, 15] },
      { id: 'uk', naziv: 'Ukupno (15–60)', stavke: raspon(1, 15) },
    ],
    profil: {
      ss: { boja: '#7a5cc2', opis: 'Poznaješ svoja osjećanja i snage.', savjet: 'Nekoliko puta dnevno se zapitaj: „Šta sada osjećam i gdje to osjećam u tijelu?“' },
      sr: { boja: '#3a7bd5', opis: 'Upravljaš osjećanjima i ponašanjem.', savjet: 'Kad osjetiš ljutnju: STOP – tri duboka udaha – pa tek onda reaguj.' },
      sv: { boja: '#d6577a', opis: 'Razumiješ druge i njihova osjećanja.', savjet: 'Kad se neko čudno ponaša, zapitaj se: „Šta bi on/ona mogao/la osjećati?“' },
      od: { boja: '#e8833a', opis: 'Gradiš dobre odnose i rješavaš sukobe.', savjet: 'Vježbaj „ja-poruke“: „Smeta mi kad…, jer…, volio/la bih da…“' },
      oo: { boja: '#2f7d6b', opis: 'Donosiš promišljene i odgovorne odluke.', savjet: 'Prije odluke: „Šta može biti posljedica – za mene i za druge?“' },
      uk: { boja: '#5a6a70', opis: 'Ukupna procjena socio-emocionalnih vještina.' },
    },
    licenca: 'Upitnik izrađen za ovu aplikaciju prema CASEL okviru socio-emocionalnog učenja. Nije standardizovan test – služi za praćenje programa radionica.',
    izvor: 'CASEL (2020). CASEL’s SEL framework: What are the core competence areas and where are they promoted? Chicago: CASEL.',
    linkovi: [{ naziv: 'CASEL – okvir socio-emocionalnog učenja', url: 'https://casel.org/fundamentals-of-sel/' }],
  },

  // ---------------- Odnosi u razredu ----------------
  {
    id: 'sociometrija',
    kratko: 'Sociometrija',
    naziv: 'Sociometrijsko ispitivanje razreda',
    izvorni: 'Sociometrijski test (J. L. Moreno)',
    oblast: 'Odnosi u razredu',
    ikona: '🕸',
    uzrast: '2.–9. razred',
    informanti: ['dijete'],
    trajanje: '10 minuta u razredu + unos',
    trajanjeMin: 45,
    brojPitanja: 1,
    nacin: 'alat',
    mjeri: 'Odnose u odjeljenju: ko je koga izabrao, uzajamna prijateljstva, najbiraniji učenici i djeca bez ijednog izbora.',
    kada: [
      'Na početku godine u novom odjeljenju (5. razred, novi učenici).',
      'Sumnja na izolaciju, isključivanje ili vršnjačko nasilje.',
      'Formiranje grupa, raspored sjedenja, plan rada razrednika.',
    ],
    tumacenje: [
      'Koristi samo pozitivne kriterije („s kim bi…“). Negativni kriteriji („s kim ne bi…“) mogu povrijediti djecu i ne preporučuju se u školi.',
      'Dijete bez ijednog izbora ili bez uzajamnog izbora treba pažnju: opservacija na odmoru, razgovor s razrednikom, uključivanje u grupni rad.',
      'Rezultati su povjerljivi: ne objavljuju se razredu i ne pokazuju učenicima.',
    ],
    skale: [],
    alat: { dugme: 'Novo sociometrijsko ispitivanje', link: '#/instrumenti/sociometrija/primjena' },
    licenca: 'Metoda, nije zaštićena.',
    izvor: 'Moreno, J. L. (1934). Who shall survive? Washington, DC: Nervous and Mental Disease Publishing.',
    linkovi: [],
  },

  // ---------------- Praćenje ----------------
  {
    id: 'dnevnik',
    kratko: 'Dnevnik praćenja',
    naziv: 'Dnevnik praćenja tegoba i ponašanja (ABC)',
    izvorni: 'ABC (Antecedent – Behavior – Consequence) praćenje',
    oblast: 'Praćenje',
    ikona: '🗓',
    uzrast: 'svi razredi',
    informanti: ['nastavnik', 'roditelj'],
    trajanje: '1 minuta po događaju, 2 sedmice',
    trajanjeMin: 15,
    brojPitanja: 0,
    nacin: 'obrazac',
    mjeri: 'Kada, gdje i nakon čega se javljaju tegobe ili ponašanje, koliko su jaki i šta slijedi poslije (npr. odlazak kući). Pokazuje obrasce koje razgovor ne otkrije.',
    kada: [
      'Česte tjelesne tegobe u školi (bol u stomaku, glavobolja, stezanje u grudima).',
      'Ispadi u ponašanju, odbijanje rada, plač.',
      'Prije i poslije uvođenja prilagodbi.',
    ],
    tumacenje: [
      'Traži obrasce: isti predmet ili čas, prije provjere znanja, nakon kritike, ponedjeljkom, poslije odmora.',
      'Ako tegoba redovno vodi kući, odlazak kući može je nesvjesno održavati – dogovori plan „kratka pauza, pa povratak na čas“.',
    ],
    skale: [],
    licenca: 'Obrazac izrađen za ovu aplikaciju.',
    izvor: 'Uobičajena metoda funkcionalne procjene ponašanja (ABC bilježenje).',
    linkovi: [],
  },
  // ---------------- Dodano: dobrobit, stres, samoefikasnost, vršnjačko nasilje, društvene mreže, autizam ----------------
  {
    id: 'kotac',
    kratko: 'Kotač života',
    naziv: 'Kotač mog života',
    izvorni: 'Wheel of Life – radni alat za savjetodavni razgovor',
    oblast: 'Slika o sebi i dobrobit',
    ikona: '🛞',
    uzrast: '9+ godina (3.–9. razred, mlađima pročitati naglas)',
    informanti: ['dijete'],
    trajanje: '5 minuta (cijeli susret 25 minuta)',
    trajanjeMin: 25,
    brojPitanja: 8,
    nacin: 'u-appu',
    samostalno: true,
    kotac: true,
    mjeri: 'Koliko je učenik zadovoljan s 8 oblasti svog života (0–10). Na prvom susretu za pet minuta daje pregled cijelog života, a učenik sam bira oblast na kojoj želi raditi. Ponovljen nakon 4–6 sedmica pokazuje da li se nešto promijenilo.',
    kada: [
      'Prvi susret s učenikom, posebno kad ne znaš zašto je došao ili kad „nema problem“.',
      'Početak savjetodavnog rada (polazno mjerenje) i provjera nakon 4–6 sedmica.',
      'Kad treba brzo vidjeti gdje je problem: škola, prijatelji, kuća, raspoloženje ili sigurnost.',
    ],
    tumacenje: [
      'Ovo je alat za razgovor, a ne standardizirani test. Ne postavlja se dijagnoza, a brojke se ne porede s drugom djecom.',
      'Važnije od brojke je pitanje: „Zašto si na 5, a ne na 2? Šta već radiš što pomaže?“ Odgovor otkriva snage i ono što već funkcioniše.',
      'Učenik sam bira jednu oblast i jedan mali korak za 7 dana, uz plan „ako mi nešto bude smetalo, onda ću…“.',
      '„Kako se osjećam“ ili „Sigurnost“ 3 ili niže: ostavi kotač, razgovaraj o tome i po potrebi postupi po protokolu.',
      'Napredak: porast od 2 ili više boda u izabranoj oblasti nakon 4–6 sedmica znači da rad ima učinka.',
    ],
    uputa: { dijete: 'Za svaku oblast svog života označi koliko si sada zadovoljan/zadovoljna: 0 = nimalo, 10 = potpuno. Nema tačnih ni pogrešnih odgovora.' },
    stavke: {
      dijete: [
        'Škola i učenje',
        'Prijatelji',
        'Porodica i kuća',
        'Kako se osjećam',
        'San i tijelo',
        'Slobodno vrijeme',
        'Sigurnost (u školi i na internetu)',
        'Budućnost i snovi',
      ],
    },
    odgovori: raspon(0, 10).map((v) => ({ v, t: String(v) })),
    skale: [
      ...(['skola', 'prijatelji', 'porodica', 'osjecanja', 'tijelo', 'slobodno', 'sigurnost', 'buducnost'] as const).map((id, i) => ({
        id,
        naziv: ['Škola i učenje', 'Prijatelji', 'Porodica i kuća', 'Kako se osjećam', 'San i tijelo', 'Slobodno vrijeme', 'Sigurnost', 'Budućnost i snovi'][i],
        stavke: [i + 1],
        pragovi: PRAG_KOTAC,
      })),
      { id: 'uk', naziv: 'Prosjek svih oblasti (0–10)', stavke: raspon(1, 8), nacin: 'prosjek', pragovi: PRAG_KOTAC },
    ],
    alarmStavke: [
      { stavka: 4, do: 3, nivo: 'povisen', poruka: '„Kako se osjećam“ je 3 ili niže. Prije plana razgovaraj o raspoloženju; po potrebi WHO-5 ili SMFQ i procjena rizika.' },
      { stavka: 7, do: 3, nivo: 'povisen', poruka: '„Sigurnost“ je 3 ili niže. Pitaj šta se dešava (vršnjačko nasilje, internet, kuća) i po potrebi postupi po protokolu.' },
    ],
    profil: {
      skola: { opis: 'Učenje, ocjene, nastavnici, snalaženje u školi.', boja: '#3b6fb6' },
      prijatelji: { opis: 'Druženje, prihvaćenost, odnosi s vršnjacima.', boja: '#e08a2c' },
      porodica: { opis: 'Odnosi i atmosfera kod kuće.', boja: '#2f7d6b' },
      osjecanja: { opis: 'Raspoloženje u posljednje vrijeme: veselo, mirno, tužno, ljuto, zabrinuto.', boja: '#8a4fbf' },
      tijelo: { opis: 'San, odmor, energija, ishrana i kretanje.', boja: '#5a9e3a' },
      slobodno: { opis: 'Hobiji i stvari koje te vesele, osim telefona.', boja: '#d0506a' },
      sigurnost: { opis: 'Osjećaš li se sigurno u školi, na putu, kod kuće i na internetu.', boja: '#b3261e' },
      buducnost: { opis: 'Planovi, želje, šta te čeka.', boja: '#10465a' },
      uk: { opis: 'Prosjek svih oblasti. Važnije je pogledati koja je oblast najniža i šta bi je podiglo za jedan korak.', boja: '#3b1f78' },
    },
    licenca: 'Opći savjetodavni alat (javno dostupna ideja „kotača života“); oblasti i obrazac prilagođeni za ovu aplikaciju.',
    izvor: 'Prilagodba „kotača života“ za školsko savjetovanje; pitanja skaliranja i izuzetaka iz kratke terapije usmjerene na rješenja (de Shazer, Berg); plan „ako…, onda…“ (Gollwitzer).',
    linkovi: [],
  },
  {
    id: 'who5',
    kratko: 'WHO-5',
    naziv: 'Indeks dobrobiti Svjetske zdravstvene organizacije',
    izvorni: 'WHO-5 Well-Being Index',
    oblast: 'Slika o sebi i dobrobit',
    ikona: '🌤',
    uzrast: '10+ godina (5.–9. razred)',
    informanti: ['dijete'],
    trajanje: '1–2 minute',
    trajanjeMin: 5,
    brojPitanja: 5,
    nacin: 'u-appu',
    mjeri: 'Opšte raspoloženje i životnu energiju u posljednje dvije sedmice – pozitivno sročenih 5 pitanja, pa je ugodan i za cijelo odjeljenje.',
    kada: [
      'Brzi „termometar“ dobrobiti na početku savjetodavnog rada i nakon nekoliko susreta.',
      'Grupni skrining odjeljenja (npr. nakon stresnog događaja), uz saglasnost roditelja.',
      'Kad učenik djeluje umorno, bez volje ili povučeno, a ne želi pričati o „problemima“.',
    ],
    tumacenje: [
      'Zbir 0–25; pomnožen s 4 daje postotak (0–100 %).',
      'Zbir ≤ 12 (≤ 50 %) znači nisku dobrobit – vrijedi provjeriti raspoloženje (npr. PHQ-A ili SMFQ).',
      'Zbir ≤ 7 (≤ 28 %) često prati depresivnost – obavezno razgovor i dalja procjena.',
      'Promjena od 10 % (2–3 boda) između dva mjerenja smatra se značajnom.',
    ],
    uputa: { dijete: 'Za svaku tvrdnju označi koliko se odnosi na to kako si se osjećao/la u posljednje dvije sedmice.' },
    uvodStavki: { dijete: 'U posljednje dvije sedmice…' },
    stavke: {
      dijete: [
        'Bio/la sam veseo/vesela i dobro raspoložen/a.',
        'Osjećao/la sam se mirno i opušteno.',
        'Osjećao/la sam se aktivno i puno energije.',
        'Budio/la sam se svjež/a i odmoran/odmorna.',
        'Moj svakodnevni život bio je ispunjen stvarima koje me zanimaju.',
      ],
    },
    odgovori: [
      { v: 0, t: 'Nikada' },
      { v: 1, t: 'Ponekad' },
      { v: 2, t: 'Manje od pola vremena' },
      { v: 3, t: 'Više od pola vremena' },
      { v: 4, t: 'Većinu vremena' },
      { v: 5, t: 'Sve vrijeme' },
    ],
    skale: [
      { id: 'uk', naziv: 'Dobrobit (0–25)', stavke: raspon(1, 5), pragovi: [
        { od: 0, nivo: 'povisen', opis: 'Vrlo niska dobrobit (≤ 28 %) – razgovor i provjera depresivnosti' },
        { od: 8, nivo: 'granicno', opis: 'Niska dobrobit (≤ 50 %) – provjeri raspoloženje' },
        { od: 13, nivo: 'uredno', opis: 'Uobičajena dobrobit' },
      ] },
    ],
    licenca: 'Slobodno za upotrebu (WHO / Psihijatrijski centar Sjælland); ne zahtijeva dozvolu.',
    izvor: 'Topp, C. W., Østergaard, S. D., Søndergaard, S. i Bech, P. (2015). The WHO-5 Well-Being Index: A systematic review of the literature. Psychotherapy and Psychosomatics, 84, 167–176.',
    linkovi: [{ naziv: 'WHO-5 – službena stranica i prevodi', url: 'https://www.psykiatri-regionh.dk/who-5/' }],
    prevod: RADNI_PREVOD,
  },
  {
    id: 'pss10',
    kratko: 'PSS-10',
    naziv: 'Skala doživljenog stresa',
    izvorni: 'Perceived Stress Scale (10 items)',
    oblast: 'Slika o sebi i dobrobit',
    ikona: '🎈',
    uzrast: '12+ godina (7.–9. razred)',
    informanti: ['dijete'],
    trajanje: '3–4 minute',
    trajanjeMin: 10,
    brojPitanja: 10,
    nacin: 'u-appu',
    mjeri: 'Koliko učenik svoj život u posljednjih mjesec dana doživljava nepredvidivim, nekontrolisanim i preopterećujućim.',
    kada: [
      'Učenik kaže da je „pod stresom“, preopterećen školom, takmičenjima ili situacijom kod kuće.',
      'Prije i poslije radionica o upravljanju stresom ili savjetodavnog rada.',
      'Uz GAD-7 kad treba razlučiti opšti stres od izražene anksioznosti.',
    ],
    tumacenje: [
      'Zbir 0–40 (pitanja 4, 5, 7 i 8 boduju se obrnuto – app to radi sam).',
      'Orijentaciono: 0–13 nizak, 14–26 umjeren, 27–40 visok doživljeni stres.',
      'Ne mjeri poremećaj nego doživljaj opterećenja – visok rezultat je povod za razgovor o izvorima stresa i podršci.',
    ],
    uputa: { dijete: 'Pitanja se odnose na tvoja osjećanja i misli u posljednjih mjesec dana. Za svako pitanje označi koliko često si se tako osjećao/la ili mislio/la.' },
    uvodStavki: { dijete: 'U posljednjih mjesec dana, koliko često si…' },
    stavke: {
      dijete: [
        'bio/la uznemiren/a zbog nečega što se neočekivano desilo?',
        'osjećao/la da ne možeš kontrolisati važne stvari u svom životu?',
        'bio/la nervozan/na i „pod stresom“?',
        'bio/la siguran/na da možeš riješiti svoje lične probleme?',
        'osjećao/la da stvari idu onako kako želiš?',
        'shvatio/la da ne možeš izaći na kraj sa svim što moraš uraditi?',
        'uspio/la kontrolisati ono što te nervira?',
        'osjećao/la da sve držiš pod kontrolom?',
        'bio/la ljut/a zbog stvari na koje nisi mogao/la uticati?',
        'osjećao/la da se teškoće gomilaju toliko da ih ne možeš savladati?',
      ],
    },
    odgovori: [
      { v: 0, t: 'Nikad' },
      { v: 1, t: 'Skoro nikad' },
      { v: 2, t: 'Ponekad' },
      { v: 3, t: 'Prilično često' },
      { v: 4, t: 'Vrlo često' },
    ],
    obrnute: [4, 5, 7, 8],
    skale: [
      { id: 'uk', naziv: 'Doživljeni stres (0–40)', stavke: raspon(1, 10), pragovi: [
        { od: 0, nivo: 'uredno', opis: 'Nizak stres (0–13)' },
        { od: 14, nivo: 'granicno', opis: 'Umjeren stres (14–26)' },
        { od: 27, nivo: 'povisen', opis: 'Visok stres (27–40) – razgovor o izvorima i podršci' },
      ] },
    ],
    licenca: 'Slobodno za neprofitnu, obrazovnu i istraživačku upotrebu (S. Cohen).',
    izvor: 'Cohen, S., Kamarck, T. i Mermelstein, R. (1983). A global measure of perceived stress. Journal of Health and Social Behavior, 24, 385–396.',
    linkovi: [{ naziv: 'Laboratorija S. Cohena – skale', url: 'https://www.cmu.edu/dietrich/psychology/stress-immunity-disease-lab/scales/index.html' }],
    prevod: RADNI_PREVOD,
  },
  {
    id: 'gse',
    kratko: 'GSE',
    naziv: 'Skala opšte samoefikasnosti („Mogu ja to“)',
    izvorni: 'General Self-Efficacy Scale',
    oblast: 'Slika o sebi i dobrobit',
    ikona: '💪',
    uzrast: '12+ godina (7.–9. razred)',
    informanti: ['dijete'],
    trajanje: '3 minute',
    trajanjeMin: 10,
    brojPitanja: 10,
    nacin: 'u-appu',
    mjeri: 'Vjeru učenika da može savladati teške zadatke i neočekivane situacije – važnu za motivaciju, upornost i nošenje sa stresom.',
    kada: [
      'Učenik brzo odustaje, kaže „ne mogu“, izbjegava zadatke ili ima pad uspjeha.',
      'Profesionalna orijentacija i razgovor o ciljevima (8. i 9. razred).',
      'Prije i poslije radionica o rješavanju problema i postavljanju ciljeva.',
    ],
    tumacenje: [
      'Zbir 10–40; prosjek u većini zemalja je oko 29.',
      'Orijentaciono: 10–24 niža, 25–32 prosječna, 33–40 visoka samoefikasnost.',
      'Nizak rezultat nije „slab učenik“ – to je povod da se planiraju mala uspješna iskustva i pohvala truda.',
    ],
    uputa: { dijete: 'Za svaku rečenicu označi koliko je tačna za tebe.' },
    stavke: {
      dijete: [
        'Ako se dovoljno potrudim, uvijek uspijem riješiti teške probleme.',
        'Ako mi se neko suprotstavi, nađem načine da ostvarim ono što želim.',
        'Lako mi je da se držim svojih ciljeva i da ih ostvarim.',
        'Siguran/na sam da bih uspješno izašao/la na kraj s neočekivanim događajima.',
        'Zahvaljujući svojoj snalažljivosti, znam kako da se nosim s nepredviđenim situacijama.',
        'Mogu riješiti većinu problema ako uložim potreban trud.',
        'Mogu ostati smiren/a pred teškoćama jer se mogu osloniti na svoje sposobnosti.',
        'Kad imam problem, obično nađem nekoliko rješenja.',
        'Kad sam u nevolji, obično se sjetim rješenja.',
        'Obično mogu izaći na kraj sa svim što mi se desi.',
      ],
    },
    odgovori: [
      { v: 1, t: 'Nimalo tačno' },
      { v: 2, t: 'Jedva tačno' },
      { v: 3, t: 'Donekle tačno' },
      { v: 4, t: 'Potpuno tačno' },
    ],
    skale: [
      { id: 'uk', naziv: 'Samoefikasnost (10–40)', stavke: raspon(1, 10), pragovi: [
        { od: 10, nivo: 'granicno', opis: 'Niža vjera u sebe – vrijedi raditi na ovome' },
        { od: 25, nivo: 'info', opis: 'Prosječna samoefikasnost' },
        { od: 33, nivo: 'uredno', opis: 'Visoka samoefikasnost' },
      ] },
    ],
    samostalno: true,
    profil: {
      uk: {
        opis: 'Koliko vjeruješ da možeš savladati teške zadatke i neočekivane situacije.',
        nisko: 'Ponekad ti se čini da ti teške stvari ne idu. To se uči: male, uspješno završene korake pamti i zapiši – oni grade vjeru u sebe.',
        visoko: 'Vjeruješ u svoje sposobnosti i ne odustaješ lako. To je velika snaga za školu i za život.',
        savjet: 'Veliki zadatak podijeli na male korake i nakon svakog sebi reci šta je uspjelo.',
        boja: '#2f7d6b',
      },
    },
    licenca: 'Slobodno za neprofitnu i istraživačku upotrebu uz navođenje izvora (R. Schwarzer i M. Jerusalem).',
    izvor: 'Schwarzer, R. i Jerusalem, M. (1995). Generalized Self-Efficacy scale. U: J. Weinman, S. Wright i M. Johnston (ur.), Measures in health psychology (str. 35–37). Windsor: NFER-NELSON.',
    linkovi: [{ naziv: 'GSE – službena stranica, prevodi i norme', url: 'https://userpage.fu-berlin.de/~health/selfscal.htm' }],
    prevod: RADNI_PREVOD,
  },
  {
    id: 'mpvs',
    kratko: 'MPVS',
    naziv: 'Skala izloženosti vršnjačkom nasilju',
    izvorni: 'Multidimensional Peer-Victimization Scale',
    oblast: 'Odnosi u razredu',
    ikona: '🛡',
    uzrast: '10–16 godina (5.–9. razred)',
    informanti: ['dijete'],
    trajanje: '5 minuta',
    trajanjeMin: 10,
    brojPitanja: 16,
    nacin: 'u-appu',
    mjeri: 'Koliko često je učenik ove školske godine bio žrtva četiri oblika vršnjačkog nasilja: fizičkog, verbalnog, socijalnog (isključivanje, okretanje drugih protiv njega) i napada na stvari.',
    kada: [
      'Sumnja da je učenik žrtva nasilja (povlačenje, izbjegavanje škole, česte tjelesne tegobe, oštećene stvari).',
      'Anonimni ili grupni skrining odjeljenja uz sociometriju, prije programa prevencije nasilja.',
      'Praćenje nakon intervencije – da li je nasilje prestalo.',
    ],
    tumacenje: [
      'Svaka podskala 0–8, ukupno 0–32. Nema službenih graničnih vrijednosti – gledaj konkretne odgovore.',
      'Odgovor „više puta“ na bilo koje pitanje znači ponavljanje – to je bitno obilježje vršnjačkog nasilja i traži razgovor i plan zaštite.',
      'Fizički napad („pretukao/la me“) – postupi po protokolu o postupanju u slučaju nasilja (obavještavanje roditelja, direktora, po potrebi CSR i policije).',
      'Dva dodatna pitanja o nasilju putem interneta i mobitela ne ulaze u zbir, ali ih uzmi u obzir.',
    ],
    uputa: { dijete: 'Koliko često su ti drugi učenici ove školske godine uradili nešto od navedenog? Za svaki red označi jedan odgovor. Odgovori su povjerljivi.' },
    uvodStavki: { dijete: 'Ove školske godine drugi učenik/učenica…' },
    stavke: {
      dijete: [
        'me udario/la šakom.',
        'me šutnuo/la.',
        'me fizički povrijedio/la na neki drugi način.',
        'me pretukao/la.',
        'me nazivao/la pogrdnim imenima.',
        'mi se rugao/la zbog mog izgleda.',
        'mi se rugao/la zbog nečeg drugog.',
        'me psovao/la.',
        'pokušao/la da me uvali u nevolju s mojim prijateljima.',
        'pokušao/la da okrene moje prijatelje protiv mene.',
        'odbijao/la da razgovara sa mnom.',
        'nagovarao/la druge da ne razgovaraju sa mnom.',
        'uzeo/la nešto moje bez pitanja.',
        'pokušao/la da mi polomi nešto.',
        'mi je ukrao/la nešto.',
        'namjerno mi je oštetio/la stvari.',
      ],
    },
    odgovori: [
      { v: 0, t: 'Nijednom' },
      { v: 1, t: 'Jednom' },
      { v: 2, t: 'Više puta' },
    ],
    skale: [
      { id: 'fiz', naziv: 'Fizičko nasilje (0–8)', stavke: [1, 2, 3, 4], pragovi: PRAG_MPVS },
      { id: 'verb', naziv: 'Verbalno nasilje (0–8)', stavke: [5, 6, 7, 8], pragovi: PRAG_MPVS },
      { id: 'soc', naziv: 'Socijalno isključivanje (0–8)', stavke: [9, 10, 11, 12], pragovi: PRAG_MPVS },
      { id: 'stv', naziv: 'Napadi na stvari (0–8)', stavke: [13, 14, 15, 16], pragovi: PRAG_MPVS },
      { id: 'uk', naziv: 'Ukupno (0–32)', izSkala: ['fiz', 'verb', 'soc', 'stv'], pragovi: [
        { od: 0, nivo: 'uredno', opis: 'Nije prijavljeno nasilje' },
        { od: 1, nivo: 'granicno', opis: 'Pojedinačna iskustva – razgovaraj s učenikom' },
        { od: 6, nivo: 'povisen', opis: 'Učestala izloženost – razgovor i plan zaštite' },
      ] },
    ],
    alarmStavke: [{ stavka: 4, od: 1, poruka: 'Učenik navodi da ga je vršnjak pretukao. Isti dan razgovor, obavještavanje roditelja i direktora i postupanje po protokolu o nasilju.' }],
    dodatna: {
      dijete: [
        { id: 'online', tekst: 'Neko mi je preko interneta ili mobitela slao uvredljive ili prijeteće poruke.', opcije: [{ v: 0, t: 'Nijednom' }, { v: 1, t: 'Jednom' }, { v: 2, t: 'Više puta' }], alarmOd: 2, nivo: 'povisen', poruka: 'Ponavljano nasilje putem interneta/mobitela – razgovor, sačuvati dokaze (snimke ekrana), obavijestiti roditelje.' },
        { id: 'slika', tekst: 'Neko je bez mog dopuštenja objavio ili proslijedio moju sliku, snimak ili nešto o meni da me ismije.', opcije: [{ v: 0, t: 'Nijednom' }, { v: 1, t: 'Jednom' }, { v: 2, t: 'Više puta' }], alarmOd: 1, nivo: 'povisen', poruka: 'Objavljivanje slika/snimaka bez dozvole – razgovor, sačuvati dokaze, obavijestiti roditelje i direktora; kod intimnih snimaka odmah policija.' },
      ],
    },
    licenca: 'Objavljeno u naučnom časopisu; slobodno za istraživačku i školsku upotrebu uz navođenje izvora.',
    izvor: 'Mynard, H. i Joseph, S. (2000). Development of the multidimensional peer-victimization scale. Aggressive Behavior, 26, 169–178.',
    linkovi: [{ naziv: 'Joseph i Stockton (2018) – pregled skale', url: 'https://eprints.nottingham.ac.uk/53379' }],
    prevod: RADNI_PREVOD,
  },
  {
    id: 'smds',
    kratko: 'SMD skala',
    naziv: 'Problematična upotreba društvenih mreža',
    izvorni: 'Social Media Disorder Scale (9 items)',
    oblast: 'Pažnja i ponašanje',
    ikona: '📱',
    uzrast: '10–16 godina (5.–9. razred)',
    informanti: ['dijete'],
    trajanje: '2 minute',
    trajanjeMin: 5,
    brojPitanja: 9,
    nacin: 'u-appu',
    mjeri: 'Znakove zavisnosti od društvenih mreža (TikTok, Instagram, Snapchat, WhatsApp, YouTube…) po devet kriterija: zaokupljenost, tolerancija, apstinencija, neuspjelo smanjivanje, zapostavljanje drugih aktivnosti, problemi, laganje, bijeg od osjećanja i sukobi.',
    kada: [
      'Roditelji ili razrednik se žale na mobitel: neispavanost, pad uspjeha, sukobi kod kuće.',
      'Radionice o zdravom korištenju interneta – učenik sam vidi svoj rezultat.',
      'Uz procjenu raspoloženja kad mobitel služi za „bijeg“ od tuge ili problema.',
    ],
    tumacenje: [
      'Svako „Da“ je 1 bod (0–9).',
      '5 ili više: problematična upotreba prema autorima skale – razgovor s učenikom i roditeljima, plan korištenja.',
      '2–4: pojedini znakovi – vrijedi razgovarati o navikama i snu.',
      'Pitanje 8 („bijeg od loših osjećanja“) provjeri posebno – može ukazivati na tugu ili anksioznost.',
    ],
    uputa: { dijete: 'Pitanja se odnose na posljednjih godinu dana i na društvene mreže (TikTok, Instagram, Snapchat, WhatsApp, YouTube i slično). Odgovori iskreno – Da ili Ne.' },
    uvodStavki: { dijete: 'U posljednjih godinu dana, da li si…' },
    stavke: {
      dijete: [
        'često razmišljao/la samo o trenutku kada ćeš opet moći koristiti društvene mreže?',
        'često bio/la nezadovoljan/na jer si želio/la provoditi još više vremena na društvenim mrežama?',
        'se često osjećao/la loše kada nisi mogao/la koristiti društvene mreže?',
        'pokušao/la manje vremena provoditi na društvenim mrežama, ali nisi uspio/la?',
        'često zapostavljao/la druge aktivnosti (npr. hobije, sport) jer si htio/la biti na društvenim mrežama?',
        'se često svađao/la s drugima zbog korištenja društvenih mreža?',
        'često lagao/la roditelje ili prijatelje o tome koliko vremena provodiš na društvenim mrežama?',
        'često koristio/la društvene mreže da pobjegneš od loših osjećanja?',
        'imao/la ozbiljan sukob s roditeljima, bratom ili sestrom zbog korištenja društvenih mreža?',
      ],
    },
    odgovori: OPC_DA_NE,
    skale: [
      { id: 'uk', naziv: 'Kriteriji (0–9)', stavke: raspon(1, 9), pragovi: [
        { od: 0, nivo: 'uredno', opis: 'Bez znakova problematične upotrebe' },
        { od: 2, nivo: 'granicno', opis: 'Pojedini znakovi – razgovor o navikama' },
        { od: 5, nivo: 'povisen', opis: 'Problematična upotreba (≥ 5) – razgovor s učenikom i roditeljima' },
      ] },
    ],
    samostalno: true,
    profil: {
      uk: {
        opis: 'Koliko znakova pretjeranog korištenja društvenih mreža primjećuješ kod sebe.',
        nisko: 'Društvene mreže koristiš bez većih problema. Samo nastavi paziti na san i vrijeme za druge stvari.',
        visoko: 'Društvene mreže ti uzimaju više vremena i snage nego što bi htio/la. To se može promijeniti – uz mali plan i podršku.',
        savjet: 'Probaj večer bez mobitela sat vremena prije spavanja i isključi obavještenja koja ti ne trebaju.',
        boja: '#3d6fb6',
      },
    },
    licenca: 'Objavljeno u naučnom časopisu; slobodno za istraživačku i školsku upotrebu uz navođenje izvora.',
    izvor: 'van den Eijnden, R. J. J. M., Lemmens, J. S. i Valkenburg, P. M. (2016). The Social Media Disorder Scale. Computers in Human Behavior, 61, 478–487.',
    linkovi: [{ naziv: 'Članak (otvoreni pristup)', url: 'https://dspace.library.uu.nl/handle/1874/342224' }],
    prevod: RADNI_PREVOD,
  },
  {
    id: 'aq10dijete',
    kratko: 'AQ-10 dijete',
    naziv: 'Kratki skrining autističnih osobina (4–11 godina)',
    izvorni: 'Autism Spectrum Quotient – 10 items, Child version',
    oblast: 'Neurorazvoj',
    ikona: '🧭',
    uzrast: '4–11 godina (1.–5. razred)',
    informanti: ['roditelj'],
    trajanje: '3 minute',
    trajanjeMin: 10,
    brojPitanja: 10,
    nacin: 'u-appu',
    mjeri: 'Kratki skrining osobina autističnog spektra (socijalna komunikacija, mašta, prebacivanje pažnje, pažnja na detalje) – pomaže odlučiti da li uputiti dijete na specijalističku procjenu.',
    kada: [
      'Učitelj/ica opisuje teškoće u druženju, razumijevanju tuđih namjera, krutost i burne reakcije na promjene.',
      'Prije razgovora s roditeljima o upućivanju na dijagnostičku procjenu.',
      'Nikad kao dijagnoza – dijagnozu postavlja tim stručnjaka (psihijatar, psiholog, logoped).',
    ],
    tumacenje: [
      'Svako pitanje 0 ili 1 bod (app boduje sam). Za pitanja 1, 5, 7 i 10 bod daje „slažem se“, za ostala „ne slažem se“.',
      'Zbir 6 ili više: razmotri upućivanje na specijalističku procjenu (granica koju preporučuju autori skale).',
      'Popunjava roditelj (može i učitelj koji dobro poznaje dijete). Rezultat uvijek tumači uz razgovor i opažanje.',
    ],
    uputa: { roditelj: 'Za svaku tvrdnju označi koliko se slažete da opisuje Vaše dijete.' },
    stavke: {
      roditelj: [
        'Često primijeti tihe zvukove koje drugi ne čuju.',
        'Obično se više usmjeri na cjelinu nego na sitne detalje.',
        'U društvu lako prati razgovore nekoliko različitih osoba.',
        'Lako prelazi s jedne aktivnosti na drugu.',
        'Ne zna kako da održi razgovor s vršnjacima.',
        'Dobro se snalazi u običnom, usputnom razgovoru („ćaskanju“).',
        'Kad mu/joj se čita priča, teško shvata namjere ili osjećanja likova.',
        'U predškolskom dobu je volio/la igre pretvaranja („kao da“) s drugom djecom.',
        'Lako po licu shvati šta neko misli ili osjeća.',
        'Teško stiče nove prijatelje.',
      ],
    },
    odgovori: OPC_AQ,
    bodStavke: (br, v) => ([1, 5, 7, 10].includes(br) ? (v <= 2 ? 1 : 0) : (v >= 3 ? 1 : 0)),
    skale: [
      { id: 'uk', naziv: 'AQ-10 (0–10)', stavke: raspon(1, 10), pragovi: PRAG_AQ10 },
    ],
    licenca: 'Autism Research Centre, Univerzitet u Cambridgeu: slobodno za kliničku i istraživačku upotrebu, ne za komercijalnu.',
    izvor: 'Allison, C., Auyeung, B. i Baron-Cohen, S. (2012). Toward brief „red flags“ for autism screening: The Short Autism Spectrum Quotient and the Short Quantitative Checklist in 1,000 cases and 3,000 controls. Journal of the American Academy of Child & Adolescent Psychiatry, 51, 202–212.',
    linkovi: [{ naziv: 'Autism Research Centre – testovi', url: 'https://www.autismresearchcentre.com/tests/' }],
    upozorenje: 'Skrining, ne dijagnoza. Rezultat ne saopštavaj kao „dijete je autistično“ – razgovaraj o konkretnim opažanjima i o koristi stručne procjene.',
    prevod: RADNI_PREVOD,
  },
  {
    id: 'aq10adolescent',
    kratko: 'AQ-10 adolescent',
    naziv: 'Kratki skrining autističnih osobina (12–15 godina)',
    izvorni: 'Autism Spectrum Quotient – 10 items, Adolescent version',
    oblast: 'Neurorazvoj',
    ikona: '🧭',
    uzrast: '12–15 godina (6.–9. razred)',
    informanti: ['roditelj'],
    trajanje: '3 minute',
    trajanjeMin: 10,
    brojPitanja: 10,
    nacin: 'u-appu',
    mjeri: 'Kratki skrining osobina autističnog spektra kod starijih učenika – pomaže odlučiti da li uputiti na specijalističku procjenu.',
    kada: [
      'Razrednik opisuje izolaciju, teškoće u razumijevanju socijalnih situacija, krute rutine ili veoma uska interesovanja.',
      'Prije razgovora s roditeljima o upućivanju na dijagnostičku procjenu.',
    ],
    tumacenje: [
      'Svako pitanje 0 ili 1 bod (app boduje sam). Za pitanja 1, 5, 8 i 10 bod daje „slažem se“, za ostala „ne slažem se“.',
      'Zbir 6 ili više: razmotri upućivanje na specijalističku procjenu.',
      'Nije isti upitnik kao verzija za mlađu djecu – pitanja se razlikuju.',
    ],
    uputa: { roditelj: 'Za svaku tvrdnju označi koliko se slažete da opisuje Vaše dijete.' },
    stavke: {
      roditelj: [
        'Stalno primjećuje obrasce (pravilnosti) u stvarima.',
        'Obično se više usmjeri na cjelinu nego na sitne detalje.',
        'U društvu lako prati razgovore nekoliko različitih osoba.',
        'Ako ga/je nešto prekine, vrlo brzo se vrati onome što je radio/la.',
        'Često ne zna kako da održi razgovor.',
        'Dobro se snalazi u običnom, usputnom razgovoru („ćaskanju“).',
        'Kad je bio/la mlađi/a, volio/la je igre pretvaranja („kao da“) s drugom djecom.',
        'Teško mu/joj je zamisliti kako bi bilo biti neko drugi.',
        'Društvene situacije su mu/joj lake.',
        'Teško stiče nove prijatelje.',
      ],
    },
    odgovori: OPC_AQ,
    bodStavke: (br, v) => ([1, 5, 8, 10].includes(br) ? (v <= 2 ? 1 : 0) : (v >= 3 ? 1 : 0)),
    skale: [
      { id: 'uk', naziv: 'AQ-10 (0–10)', stavke: raspon(1, 10), pragovi: PRAG_AQ10 },
    ],
    licenca: 'Autism Research Centre, Univerzitet u Cambridgeu: slobodno za kliničku i istraživačku upotrebu, ne za komercijalnu.',
    izvor: 'Allison, C., Auyeung, B. i Baron-Cohen, S. (2012). Toward brief „red flags“ for autism screening. Journal of the American Academy of Child & Adolescent Psychiatry, 51, 202–212.',
    linkovi: [{ naziv: 'Autism Research Centre – testovi', url: 'https://www.autismresearchcentre.com/tests/' }],
    upozorenje: 'Skrining, ne dijagnoza. Rezultat ne saopštavaj kao „dijete je autistično“ – razgovaraj o konkretnim opažanjima i o koristi stručne procjene.',
    prevod: RADNI_PREVOD,
  },
  ...KOGNITIVNI,
];

export function instrument(id: string): Instrument | undefined {
  return INSTRUMENTI.find((i) => i.id === id);
}

// ---------------- Bodovanje ----------------

/** Ključevi: '1'…'N' za pitanja, 'd:<id>' za dodatna pitanja, 's:<id>' za direktan unos bodova skale. */
export type Odgovori = Record<string, number>;

export interface RezultatSkale {
  id: string;
  naziv: string;
  vrijednost: number | null;
  odgovoreno: number;
  ukupno: number;
  nivo: Nivo;
  opis: string;
}
export interface Upozorenje { nivo: Nivo; poruka: string }
export interface Rezultat {
  skale: RezultatSkale[];
  upozorenja: Upozorenje[];
  odgovoreno: number;
  ukupnoPitanja: number;
}

/** Ko je dao odgovore / kako je instrument primijenjen – za liste, karton i print. */
export function opisPrimjene(ins: Instrument | undefined, informant: string): string {
  if (ins?.nacinPrimjene) return ins.nacinPrimjene;
  if (ins?.nacin === 'zadatak') return 'Zadatak na računaru (vodi psiholog)';
  if (ins?.unosUputa) return 'Prepisano iz zapisnika testa';
  return NAZIV_INFORMANTA[informant as Informant] ?? informant;
}

export function brojStavki(ins: Instrument): number {
  return ins.nacin === 'u-appu' ? Math.max(0, ...Object.values(ins.stavke ?? {}).map((s) => s?.length ?? 0)) : ins.brojPitanja;
}

function vrijednostStavke(ins: Instrument, odg: Odgovori, br: number): number | undefined {
  const v = odg[String(br)];
  if (v === undefined || v === null || Number.isNaN(v)) return undefined;
  if (ins.bodStavke) return ins.bodStavke(br, v);
  if (ins.obrnute?.includes(br) && ins.odgovori?.length) {
    const vr = ins.odgovori.map((o) => o.v);
    return Math.min(...vr) + Math.max(...vr) - v;
  }
  return v;
}

export function pragoviZa(sk: Skala, inf: Informant): Prag[] {
  if (!sk.pragovi) return [];
  if (Array.isArray(sk.pragovi)) return sk.pragovi;
  return sk.pragovi[inf] ?? Object.values(sk.pragovi)[0] ?? [];
}

function procijeni(sk: Skala, inf: Informant, v: number): { nivo: Nivo; opis: string } {
  const p = pragoviZa(sk, inf);
  let izabran: Prag | undefined;
  for (const x of p) if (v >= x.od - 1e-9) izabran = x;
  return izabran ? { nivo: izabran.nivo, opis: izabran.opis } : { nivo: 'info', opis: '' };
}

const zaokruzi2 = (x: number) => Math.round(x * 100) / 100;

export function bodovanje(ins: Instrument, inf: Informant, odg: Odgovori): Rezultat {
  const n = brojStavki(ins);
  let odgovoreno = 0;
  for (let i = 1; i <= n; i++) if (odg[String(i)] !== undefined) odgovoreno++;

  const poId = new Map<string, RezultatSkale>();
  const skale: RezultatSkale[] = [];
  for (const sk of ins.skale) {
    let vrijednost: number | null = null;
    let odg2 = 0;
    let uk = 0;
    if (sk.stavke) {
      uk = sk.stavke.length;
      const vr = sk.stavke.map((b) => vrijednostStavke(ins, odg, b)).filter((x): x is number => x !== undefined);
      odg2 = vr.length;
      if (vr.length) {
        const zbir = vr.reduce((a, b) => a + b, 0);
        vrijednost = sk.nacin === 'prosjek' ? zaokruzi2(zbir / vr.length) : zbir;
      }
    } else if (sk.izSkala) {
      uk = sk.izSkala.length;
      const dijelovi = sk.izSkala.map((id) => poId.get(id)?.vrijednost ?? null);
      odg2 = dijelovi.filter((x) => x !== null).length;
      if (odg2 === uk) vrijednost = (dijelovi as number[]).reduce((a, b) => a + b, 0);
    } else {
      uk = 1;
      const v = odg[`s:${sk.id}`];
      if (v !== undefined && !Number.isNaN(v)) { vrijednost = v; odg2 = 1; }
    }
    const potpuno = odg2 === uk;
    let nivo: Nivo = 'info';
    let opis = '';
    if (vrijednost !== null && potpuno) ({ nivo, opis } = procijeni(sk, inf, vrijednost));
    else if (vrijednost !== null) opis = `Nepotpuno: odgovoreno ${odg2} od ${uk}`;
    const r: RezultatSkale = { id: sk.id, naziv: sk.naziv, vrijednost, odgovoreno: odg2, ukupno: uk, nivo, opis };
    poId.set(sk.id, r);
    skale.push(r);
  }

  const upozorenja: Upozorenje[] = [];
  for (const a of ins.alarmStavke ?? []) {
    const v = odg[String(a.stavka)];
    if (v === undefined) continue;
    const okida = a.do !== undefined ? v <= a.do : v >= (a.od ?? 1);
    if (okida) upozorenja.push({ nivo: a.nivo ?? 'alarm', poruka: `Pitanje ${a.stavka}: ${a.poruka}` });
  }
  for (const d of ins.dodatna?.[inf] ?? []) {
    const v = odg[`d:${d.id}`];
    if (d.alarmOd !== undefined && v !== undefined && v >= d.alarmOd && d.poruka) {
      if (!upozorenja.some((u) => u.poruka.endsWith(d.poruka!))) upozorenja.push({ nivo: d.nivo ?? 'alarm', poruka: d.poruka });
    }
  }
  return { skale, upozorenja, odgovoreno, ukupnoPitanja: n };
}

/**
 * Brzi unos s papira: niz cifara redom (razmaci, zarezi i crtice se preskaču).
 * Cifra koja nije ponuđeni odgovor se odbacuje i prijavljuje.
 */
export function brziUnos(ins: Instrument, tekst: string): { odgovori: Odgovori; greske: number[] } {
  const dozvoljeno = new Set((ins.odgovori ?? []).map((o) => o.v));
  // iz e-maila sa samostalnog popunjavanja: uzmi samo red „ODGOVORI: …“
  const izMaila = /ODGOVORI:\s*([0-9 ]+)/i.exec(tekst);
  if (izMaila) tekst = izMaila[1];
  // odgovori veći od 9 (npr. skala 0–10) upisuju se odvojeni razmakom ili zarezom
  const viseCifara = Math.max(0, ...dozvoljeno) > 9;
  const cifre = viseCifara
    ? tekst.split(/[^0-9]+/).filter(Boolean).map(Number)
    : tekst.replace(/[^0-9]/g, '').split('').map(Number);
  const odgovori: Odgovori = {};
  const greske: number[] = [];
  const n = brojStavki(ins);
  cifre.slice(0, n).forEach((c, i) => {
    if (dozvoljeno.has(c)) odgovori[String(i + 1)] = c;
    else greske.push(i + 1);
  });
  return { odgovori, greske };
}

/** Najmanja i najveća moguća vrijednost skale (za trake u profilu). */
export function rasponSkale(ins: Instrument, sk: Skala): { min: number; max: number } {
  const v = (ins.odgovori ?? []).map((o) => o.v);
  const lo = v.length ? Math.min(...v) : 0;
  const hi = v.length ? Math.max(...v) : 1;
  if (sk.stavke && ins.bodStavke) {
    const po = sk.stavke.map((br) => v.map((x) => ins.bodStavke!(br, x)));
    const min = po.reduce((a, b) => a + Math.min(...b), 0);
    const max = po.reduce((a, b) => a + Math.max(...b), 0);
    return sk.nacin === 'prosjek' ? { min: min / po.length, max: max / po.length } : { min, max };
  }
  if (sk.stavke) return sk.nacin === 'prosjek' ? { min: lo, max: hi } : { min: lo * sk.stavke.length, max: hi * sk.stavke.length };
  if (sk.izSkala) {
    const dijelovi = sk.izSkala.map((id) => ins.skale.find((s) => s.id === id)).filter((s): s is Skala => !!s).map((s) => rasponSkale(ins, s));
    return { min: dijelovi.reduce((a, d) => a + d.min, 0), max: dijelovi.reduce((a, d) => a + d.max, 0) };
  }
  return { min: 0, max: sk.max ?? 10 };
}

/** Hollandov kod: tri najizraženija tipa (RIASEC), npr. „SAE“. */
export function hollandKod(rez: Pick<Rezultat, 'skale'>): string {
  return rez.skale.filter((s) => s.vrijednost !== null && /^[RIASEC]$/.test(s.id))
    .sort((a, b) => (b.vrijednost ?? 0) - (a.vrijednost ?? 0) || 'RIASEC'.indexOf(a.id) - 'RIASEC'.indexOf(b.id))
    .slice(0, 3).map((s) => s.id).join('');
}

/** Odgovori kao niz cifara (za e-mail i brzi unos). */
export function nizOdgovora(ins: Instrument, odg: Odgovori): string {
  const niz = Array.from({ length: brojStavki(ins) }, (_, i) => String(odg[String(i + 1)] ?? '_'));
  // dvocifreni odgovori (skala 0–10) odvajaju se razmakom da bi se mogli ponovo učitati
  if (Math.max(0, ...(ins.odgovori ?? []).map((o) => o.v)) > 9) return niz.join(' ');
  return niz.join('').replace(/(.{10})/g, '$1 ').trim();
}

export function formatVrijednosti(v: number | null): string {
  if (v === null) return '–';
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ',');
}

/** Kratak tekstualni sažetak (za karton, print i dnevnik). */
export function sazetak(ins: Instrument, rez: Rezultat): string {
  const glavne = rez.skale.filter((s) => s.vrijednost !== null);
  const dijelovi = glavne.map((s) => `${s.naziv}: ${formatVrijednosti(s.vrijednost)}${s.opis ? ` (${s.opis})` : ''}`);
  const alarmi = rez.upozorenja.filter((u) => u.nivo === 'alarm').length;
  return `${ins.kratko} – ${dijelovi.join('; ') || 'bez rezultata'}${alarmi ? ` · ⚠ ${alarmi} upozorenje` : ''}`;
}

export function najvisiNivo(rez: Pick<Rezultat, 'skale' | 'upozorenja'>): Nivo {
  const red: Nivo[] = ['info', 'uredno', 'granicno', 'povisen', 'alarm'];
  let max = 0;
  for (const s of rez.skale) max = Math.max(max, red.indexOf(s.nivo));
  for (const u of rez.upozorenja) max = Math.max(max, red.indexOf(u.nivo));
  return red[max];
}

// ---------------- Sociometrija ----------------

export const KRITERIJI_SOCIOMETRIJE = [
  'S kim bi najradije sjedio/la u klupi?',
  'S kim bi najradije radio/la zajednički zadatak?',
  'S kim bi se najradije družio/la na odmoru i poslije škole?',
];

export interface RedSociometrije {
  sifra: string;
  dao: number;
  primio: number;
  uzajamni: number;
  odsutan: boolean;
  status: string;
  nivo: Nivo;
}
export interface RezultatSociometrije {
  redovi: RedSociometrije[];
  parovi: [string, string][];
  prosjek: number;
  sd: number;
  ukupnoIzbora: number;
  udioUzajamnih: number;
  bezIzbora: string[];
  bezUzajamnog: string[];
  najbiraniji: string[];
}

export function obradiSociometriju(sifre: string[], izbori: Record<string, string[]>, odsutni: string[] = []): RezultatSociometrije {
  const uRazredu = new Set(sifre);
  const odsutno = new Set(odsutni);
  const cisto = new Map<string, string[]>();
  for (const s of sifre) {
    if (odsutno.has(s)) { cisto.set(s, []); continue; }
    const lista = [...new Set((izbori[s] ?? []).filter((x) => x !== s && uRazredu.has(x)))];
    cisto.set(s, lista);
  }
  const primio = new Map<string, number>(sifre.map((s) => [s, 0]));
  for (const lista of cisto.values()) for (const x of lista) primio.set(x, (primio.get(x) ?? 0) + 1);
  const bira = (a: string, b: string) => cisto.get(a)?.includes(b) ?? false;

  const parovi: [string, string][] = [];
  for (let i = 0; i < sifre.length; i++) {
    for (let j = i + 1; j < sifre.length; j++) if (bira(sifre[i], sifre[j]) && bira(sifre[j], sifre[i])) parovi.push([sifre[i], sifre[j]]);
  }
  const uzajamni = (s: string) => parovi.filter(([a, b]) => a === s || b === s).length;

  const vrijednosti = sifre.map((s) => primio.get(s) ?? 0);
  const prosjek = vrijednosti.length ? vrijednosti.reduce((a, b) => a + b, 0) / vrijednosti.length : 0;
  const sd = vrijednosti.length ? Math.sqrt(vrijednosti.reduce((a, b) => a + (b - prosjek) ** 2, 0) / vrijednosti.length) : 0;
  const ukupnoIzbora = [...cisto.values()].reduce((a, l) => a + l.length, 0);
  const prisutnih = sifre.filter((s) => !odsutno.has(s)).length;

  const redovi: RedSociometrije[] = sifre.map((s) => {
    const p = primio.get(s) ?? 0;
    const u = uzajamni(s);
    let status = 'Prosječno';
    let nivo: Nivo = 'uredno';
    if (p === 0) { status = 'Bez ijednog izbora'; nivo = 'povisen'; }
    else if (p === 1) { status = 'Malo izbora'; nivo = 'granicno'; }
    else if (prisutnih >= 5 && p >= prosjek + sd && p >= 3) { status = 'Najbiraniji/a'; nivo = 'info'; }
    if (p > 0 && u === 0 && !odsutno.has(s)) { status += ' · bez uzajamnog'; if (nivo === 'uredno' || nivo === 'info') nivo = 'granicno'; }
    return { sifra: s, dao: cisto.get(s)?.length ?? 0, primio: p, uzajamni: u, odsutan: odsutno.has(s), status, nivo };
  });

  return {
    redovi,
    parovi,
    prosjek: zaokruzi2(prosjek),
    sd: zaokruzi2(sd),
    ukupnoIzbora,
    udioUzajamnih: ukupnoIzbora ? zaokruzi2((parovi.length * 2) / ukupnoIzbora) : 0,
    bezIzbora: redovi.filter((r) => r.primio === 0).map((r) => r.sifra),
    bezUzajamnog: redovi.filter((r) => r.uzajamni === 0 && !r.odsutan).map((r) => r.sifra),
    najbiraniji: redovi.filter((r) => r.status.startsWith('Najbiraniji')).map((r) => r.sifra),
  };
}

export function filtrirajInstrumente(upit: string, inf: Informant | '', oblast: string) {
  const tekst = normIme(upit);
  return INSTRUMENTI.filter((i) => (!inf || i.informanti.includes(inf)) && (!oblast || i.oblast === oblast)
    && normIme([i.kratko, i.naziv, i.izvorni, i.oblast].join(' ')).includes(tekst));
}

export function provjeriOdgovore(ins: Instrument, odgovori: Odgovori): string {
  if (ins.nacin === 'zadatak') {
    const unesene = ins.skale.map((s) => odgovori['s:' + s.id]).filter((v) => v !== undefined);
    return unesene.length && unesene.every(Number.isFinite) ? '' : 'Prvo uradi zadatak i zabilježi rezultat.';
  }
  if (ins.nacin === 'skale') {
    const skale = ins.skale.filter((s) => !s.izSkala);
    const unesene = skale.filter((s) => odgovori['s:' + s.id] !== undefined);
    for (const s of unesene) {
      const v = odgovori['s:' + s.id];
      if (!Number.isInteger(v) || v < (s.min ?? 0) || v > (s.max ?? 10)) return 'Provjeri unesene bodove za skalu „' + s.naziv + '“.';
    }
    if (ins.dozvoljenDjelimicanUnosSkala) return unesene.length ? '' : 'Upiši barem jedan rezultat iz zapisnika.';
    return unesene.length === skale.length ? '' : `Dopuni bodove podskala. Preostalo: ${skale.length - unesene.length}.`;
  }
  const nedostaju = Array.from({ length: brojStavki(ins) }, (_, i) => i + 1)
    .filter((i) => !ins.odgovori?.some((o) => o.v === odgovori[String(i)])).length;
  return nedostaju ? `Dopuni odgovore prije snimanja. Preostalo: ${nedostaju}.` : '';
}
