// „Razvrstaj odmah“ – prepoznavanje ispričanog dana BEZ AI-ja (radi offline, ništa ne šalje).
// Tekst se dijeli na rečenice / dijelove („poslije toga“, „zatim“, „pa sam“…), svaki dio se
// prepozna po ključnim riječima i pretvori u blok (### AKTIVNOST, ### RADIONICA, ### RAZGOVOR…)
// koji zatim čita isti parser kao za AI odgovor – psiholog sve pregleda prije snimanja.

import { norm } from './unosIzTeksta';

type Blok = { naslov: string; polja: [string, string][] };

const VEZNICI = /\s*(?:[,;]\s*)?\b(?:poslije toga|nakon toga|nakon tog[a]?|poslije toga sam|zatim|potom|kasnije|onda sam|onda smo|pa sam|pa smo|a poslije|poslije sam|i poslije|nakon (?:toga|cega)|na kraju)\b\s*/giu;

/** Podijeli tekst na dijelove – svaka aktivnost svoj dio. */
export function podijeliDan(tekst: string): string[] {
  return (tekst || '')
    .replace(/\r/g, '')
    .split(/\n+|(?<=[^\d\s][.!?])\s+/u)
    .flatMap((r) => r.split(VEZNICI))
    .map((s) => s.replace(/^[\s,;.\-–—•*]+|[\s,;]+$/g, '').trim())
    .map((s) => s.replace(/^(?:sam|smo|je|i|a)\s+/iu, '').trim())
    .filter((s) => s.length > 2);
}

const velikoSlovo = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const recenica = (s: string) => velikoSlovo(s.trim()).replace(/([^.!?])$/, '$1.');

function razred(s: string): string {
  const m = /\b([1-9])\s*[-–./]\s*([1-9])\b/.exec(s);
  return m ? `${m[1]}-${m[2]}` : '';
}

/** Poznate teme/prezentacije psihologa. */
const POZNATE: [RegExp, string, string][] = [
  [/nadograd|kako (se )?uci|tehnik\w* ucenj|ucenj\w* ucenj|pamcenj/, 'Mozak u nadogradnji – kako učiti pametnije', 'Tehnike učenja'],
  [/jedan klik|cyber|sajber|elektronsk\w* nasilj|online nasilj|internet/, 'Jedan klik – online nasilje i dijeljenje sadržaja', 'Prevencija nasilja'],
  [/vulkan|ljutn/, 'Vulkan u meni – kako upravljati ljutnjom', 'Socio-emocionalno učenje'],
  [/pod pritiskom|stres|trem|anksioz/, 'Pod pritiskom – stres i trema', 'Socio-emocionalno učenje'],
  [/moje ne|pritisak vrsnjak|reci ne|granic/, 'Moje NE – pritisak vršnjaka i granice', 'Komunikacija i saradnja'],
];
const OBLASTI: [RegExp, string][] = [
  [/nasilj|bulling|buling|vrsnjack\w* nasilj|zlostavlj/, 'Prevencija nasilja'],
  [/ovisnost|droga|alkohol|vape|vejp|cigaret|pusenj|kocka/, 'Prevencija ovisnosti'],
  [/profesional|zanimanj|srednj\w* skol|upis u srednj|karijer/, 'Profesionalna orijentacija'],
  [/emocij|osjecanj|samopouzdanj|samopostovanj|empatij/, 'Socio-emocionalno učenje'],
  [/komunikacij|saradnj|tolerancij|prijateljstv|timsk/, 'Komunikacija i saradnja'],
  [/zdrav|ishran|spavanj|higijen|pubertet/, 'Zdravi stilovi života'],
  [/ucenj|uci|ucimo|pamc|koncentracij|paznj/, 'Tehnike učenja'],
];

function tema(seg: string, n: string): { tema: string; oblast: string } {
  for (const [re, t, o] of POZNATE) if (re.test(n)) return { tema: t, oblast: o };
  const m = /(?:na temu|temu|tema(?: je)?:?|o temi|vezano za|kako|o)\s+(.{3,})$/iu.exec(seg);
  const t = m ? velikoSlovo((/^kako/i.test(m[0]) ? 'kako ' : '') + m[1].replace(/[.!?]+$/, '').trim()) : '';
  const oblast = OBLASTI.find(([re]) => re.test(n))?.[1] ?? '';
  return { tema: t, oblast };
}

const RAZLOZI: [RegExp, string][] = [
  [/izostan|izostaj|ne dolazi|markir/, 'Izostanci'],
  [/nasilj|svadj|svad|tuc|udari|vrijedj|zadirkiv|ismijav|vrsnjak/, 'Odnosi s vršnjacima / nasilje'],
  [/ocjen|uci|ucenj|test|kontroln|slab\w* uspjeh|zadac/, 'Problemi u učenju'],
  [/ponasan|nemir|agresiv|disciplin|ometa/, 'Problemi u ponašanju'],
  [/anksio|strah|plac|plak|tuz|tug|stres|panik|nervoz|samopovredj|depres/, 'Emocionalne teškoće'],
  [/porodic|razvod|roditelji se|kuci problem|kod kuce/, 'Porodične okolnosti'],
  [/profesional|srednj\w* skol|zanimanj/, 'Profesionalna orijentacija'],
  [/nov\w* ucenik|nov\w* ucenic|prilagodj|prvi razred|prvac/, 'Prilagođavanje (novi učenik / 1. razred)'],
];

function datumPolje(n: string, seg: string): [string, string][] {
  const d = /\b(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})\b/.exec(seg);
  if (d) return [['datum', `${d[1].padStart(2, '0')}.${d[2].padStart(2, '0')}.${d[3]}`]];
  if (/\bjuc?er\b/.test(n)) return [['datum', 'jucer']];
  return [['datum', 'danas']];
}

function brojeviPolja(n: string): [string, string][] {
  const o: [string, string][] = [];
  const t = /\b(\d{2,3}) ?min/.exec(n);
  if (t) o.push(['trajanje', t[1]]);
  return o;
}

const ODRASLI: [RegExp, string, string][] = [
  [/centr\w* za socijaln|\bcsr\b|\bczsr\b|socijaln\w* radni|socijaln\w* sluzb/, 'Centar za socijalni rad', ''],
  [/centr\w* za mentaln|\bcmz\b/, 'Centar za mentalno zdravlje', ''],
  [/policij|policajac|inspektor/, 'Policija', ''],
  [/dom\w* zdravlj|ljekar|doktor|pedijat|logoped|psihijat/, 'Dom zdravlja / ljekar', ''],
  [/ministarstv|pedagosk\w* zavod|savjetnik/, 'Ministarstvo / Pedagoški zavod', ''],
  [/majk|mama|mamom|majci|otac|oca|ocem|tata|tatom|roditelj|staratelj|baka|djed/, 'Roditelj/staratelj', ''],
  [/razrednic|razrednik/, 'Razrednik', ''],
  [/nastavnic|nastavnik|uciteljic|ucitelj/, 'Nastavnik', ''],
  [/pedagog/, 'Pedagog', ''],
  [/direktor/, 'Direktor', ''],
];
const opisOsobe = (n: string) => {
  const m = /(majk\w*|mama\w*|otac|oca|ocem|tat\w*|bak\w*|djed\w*|staratelj\w*|razrednic\w*|razrednik\w*|nastavnic\w*|nastavnik\w*|uciteljic\w*|pedagog\w*|direktor\w*)/.exec(n);
  if (!m) return '';
  const r = m[1];
  const os = /^(majk|mama)/.test(r) ? 'majka' : /^(otac|oca|ocem|tat)/.test(r) ? 'otac' : /^bak/.test(r) ? 'baka' : /^djed/.test(r) ? 'djed'
    : /^razrednic/.test(r) ? 'razrednica' : /^razrednik/.test(r) ? 'razrednik' : /^(nastavnic|uciteljic)/.test(r) ? 'nastavnica' : /^nastavnik/.test(r) ? 'nastavnik'
      : /^pedagog/.test(r) ? 'pedagog' : /^direktor/.test(r) ? 'direktor' : 'staratelj';
  const rz = razred(n.replace(/ (\d) (\d)\b/, ' $1-$2'));
  return rz && /razred/.test(os) ? `${os} ${rz}` : os;
};

const ima = (n: string, re: RegExp) => re.test(n);

/** Prepoznaj jedan dio teksta. null = nije prepoznat (pridruži prethodnom). */
function prepoznaj(seg: string): Blok | null {
  const n = norm(seg);
  const rz = razred(seg);
  const dat = datumPolje(n, seg);
  const bro = brojeviPolja(n);
  const s = recenica(seg);
  const aktivnost = (vrsta: string, dodatno: [string, string][] = []): Blok => ({
    naslov: 'AKTIVNOST', polja: [...dat, ['vrsta', vrsta], ...(rz ? [['razred', rz] as [string, string]] : []), ...dodatno, ['zapazanja', s], ...bro],
  });

  // 1) zamjena
  if (ima(n, /zamjen|mijenja\w* (kolegu|koleginic|nastavni|razredn)|umjesto (nastavni|razredn|kolege)/)) {
    const cas = /\b([1-8]) ?(?:i )?cas/.exec(n)?.[1] ?? /\bcas ([1-8])\b/.exec(n)?.[1] ?? '';
    const umj = /umjesto ([^,.;]+)/i.exec(seg)?.[1]?.trim() ?? '';
    const pred = /\b(matematik\w*|bosansk\w*|engleski\w*|njemack\w*|historij\w*|geografij\w*|biologij\w*|fizik\w*|hemij\w*|muzick\w*|likovn\w*|tjelesn\w*|informatik\w*|tehnick\w*|vjeronauk\w*|priroda i drustvo|moja okolina)/.exec(n)?.[1] ?? '';
    return aktivnost('Zamjena nastavnika', [...(cas ? [['cas', cas] as [string, string]] : []), ...(umj ? [['umjesto', umj] as [string, string]] : []), ...(pred ? [['predmet', velikoSlovo(pred)] as [string, string]] : [])]);
  }
  // 2) čas odjeljenske zajednice (i edukacija/prezentacija na njemu)
  if (ima(n, /odjeljensk\w* zajednic|\bcoz\b|razredn\w* cas|cas razrednik/)) {
    const t = tema(seg, n);
    return aktivnost('Čas odjeljenske zajednice', t.tema ? [['tema', t.tema]] : []);
  }
  // 3) radionica, predavanje, edukacija, prezentacija za učenike/roditelje/nastavnike
  const zaMene = ima(n, /\b(bio|bila|prisustvova\w*|pohadja\w*|zavrsi\w*)\b.*\b(seminar|edukacij|obuk|webinar|vebinar|konferencij|predavanj|usavrsavanj)|strucn\w* usavrsavanj|\bseminar|webinar|vebinar|obuk[ae]\b/);
  if (!zaMene && ima(n, /radionic|predavanj|edukacij|prezentacij|preventivn\w* (program|aktivnost)|roditeljsk\w* sastan/)) {
    const t = tema(seg, n);
    const grupa = /roditelj/.test(n) ? 'Roditelji' : /nastavni|kolektiv|vijec/.test(n) ? 'Nastavnici' : 'Učenici';
    const ucesnika = /\b(\d{1,3}) ?(ucenik|ucenic|ucesnik|roditelj|nastavnik|djece)/.exec(n)?.[1];
    return {
      naslov: 'RADIONICA',
      polja: [...dat, ...(rz ? [['razred', rz] as [string, string]] : []), ['tema', t.tema || 'Radionica'], ...(t.oblast ? [['oblast', t.oblast] as [string, string]] : []),
        ['ciljna grupa', grupa], ...(ucesnika ? [['broj ucesnika', ucesnika] as [string, string]] : []), ['tok aktivnosti', s], ...bro],
    };
  }
  if (zaMene) return aktivnost('Stručno usavršavanje', [['tema', tema(seg, n).tema || s.replace(/\.$/, '')]]);
  // 4) ostale vrste aktivnosti
  if (ima(n, /dezur/)) return aktivnost('Dežurstvo');
  if (ima(n, /sjednic|nastavnick\w* vijec|odjeljensk\w* vijec|\baktiv\b|strucn\w* aktiv|kolegij/)) return aktivnost('Sjednica vijeća / aktiva');
  if (ima(n, /upis\w* u prvi|spremnost\w* za skol|budu\w* prva|predskolsk|testiranj\w* prva/)) return aktivnost('Ispitivanje spremnosti za školu (upis u 1. razred)');
  if (ima(n, /testira|testiranj|ispitiva|upitnik|skrining|screening|\bscared\b|\bsdq\b|\bwisc\b|raven|sociometrij|anketira/) && !ima(n, /\bkontroln/)) return aktivnost('Psihološko testiranje / ispitivanje');
  if (ima(n, /dokumentacij|izvjestaj|zapisnik|karton|evidencij|nalaz|misljenj\w* za|dopis/)) return aktivnost('Psihološka dokumentacija');
  if (ima(n, /priprem|pripremi\w*|planira\w*|izradi\w* materijal|pravi\w* materijal|napravi\w* (prezentacij|materijal|letak|plakat)/)) return aktivnost('Pripremanje za rad');

  // 5) saradnja s odraslima / ustanovama (razgovor s majkom, sastanak s CSR…)
  const odrasli = ODRASLI.find(([re]) => re.test(n));
  const razgovorS = ima(n, /razgovor|sastan|sastao|sastala|konsult|dogovor|pozva|zvao|zvala|nazva|telefon|mail|e mail|dopis|javi\w*|savjetova|posjet|dosao|dosla|dosli/);
  if (odrasli && razgovorS && !(odrasli[1] === 'Razrednik' && /\b(rekl|reka|javil|javio|spomenul)/.test(n) && !/razgovor|sastan/.test(n))) {
    const nacin = /telefon|pozva|zvao|zvala|nazva/.test(n) ? 'Telefon' : /mail/.test(n) ? 'E-mail' : /dopis/.test(n) ? 'Dopis' : /online|viber|zoom|teams/.test(n) ? 'Online' : 'Sastanak';
    const dog = /dogovor\w*\s+(.+)$/i.exec(seg)?.[1] ?? '';
    return {
      naslov: 'SARADNJA',
      polja: [...dat, ['ucenik', '???'], ['ustanova', odrasli[1]], ['opis', opisOsobe(n)], ['nacin', nacin], ['razlog', s], ...(dog ? [['dogovor', recenica(dog)] as [string, string]] : []), ...bro],
    };
  }
  // 6) razgovor s učenikom
  if (ima(n, /razgovor|razgovara|savjetova|savjetodavn|pricao sa|pricala sa|pricao s|pricala s|sjeli smo|dosao kod mene|dosla kod mene|dosli kod mene|individualn/)
    || (/\bU\d{2,4}\b/.test(seg) && !ima(n, /hodnik|na odmoru|u prolazu|rekl\w* mi|reka\w* mi|javil\w* mi|javio mi|opserv|telefon|poruk/))) {
    const razlog = RAZLOZI.find(([re]) => re.test(n))?.[1] ?? '';
    const grupni = /grupn|s (vise|nekoliko|grupom)|sa (vise|nekoliko|grupom)|ucenicim|ucenicama/.test(n);
    const sifra = /\bU\d{2,4}\b/i.exec(seg)?.[0]?.toUpperCase() ?? '???';
    return {
      naslov: 'RAZGOVOR',
      polja: [...dat, ['ucenik', sifra], ['vrsta', grupni ? 'Grupni razgovor' : 'Individualni razgovor s učenikom'], ...(razlog ? [['razlog', razlog] as [string, string]] : []), ['biljeske', s], ...bro],
    };
  }
  // 7) bilješka: hodnik, odmor, telefon, opservacija, nečija informacija
  if (ima(n, /hodnik|na odmoru|u prolazu|rekl\w* mi|reka\w* mi|javil\w* mi|javio mi|spomenu|primijeti|primjeti|vidio sam|vidjela sam|opserv|posmatra|hospit|prisustvova\w* cas|telefon|poruk|viber/)) {
    const kat = /telefon|poruk|viber|pozva|zvao|zvala/.test(n) ? 'Telefon / poruka' : /opserv|posmatra|hospit|prisustvova\w* cas/.test(n) ? 'Opservacija'
      : /hodnik|odmor|prolaz/.test(n) ? 'Hodnik / u prolazu' : 'Informativni razgovor';
    const os = opisOsobe(n);
    return { naslov: 'BILJEŠKA', polja: [...dat, ['vrsta', kat], ['ucenik', '???'], ...(os ? [['osobe', os] as [string, string]] : []), ['tekst', s]] };
  }
  return null;
}

/** Cijeli ispričani dan → tekst blokova za parsirajTekst. */
export function prepoznajDan(tekst: string): string {
  const blokovi: Blok[] = [];
  for (const seg of podijeliDan(tekst)) {
    const b = prepoznaj(seg);
    if (b) { blokovi.push(b); continue; }
    // neprepoznat dio – nastavak prethodne aktivnosti (dopuni opis), ili samostalna bilješka
    const pret = blokovi[blokovi.length - 1];
    const opis = pret?.polja.find(([k]) => ['zapazanja', 'tok aktivnosti', 'biljeske', 'razlog', 'tekst'].includes(k));
    if (opis) opis[1] = `${opis[1]} ${recenica(seg)}`;
    else blokovi.push({ naslov: 'BILJEŠKA', polja: [['datum', 'danas'], ['vrsta', 'Ostalo'], ['tekst', recenica(seg)]] });
  }
  return blokovi.map((b) => `### ${b.naslov}\n${b.polja.map(([k, v]) => `${k}: ${v}`).join('\n')}`).join('\n\n');
}
