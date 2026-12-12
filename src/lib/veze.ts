// Povezivanje učenika po vezama.
//
// Iz teksta bilješke izvlači tragove i od njih pravi listu mogućih učenika:
//   • šifra (U045) ili puno ime i prezime          → učenik je „direktno“ spomenut
//   • samo ime ili samo prezime („sa Jasminom“)      → učenici s tim imenom
//   • odjeljenje: „7-2“, „VII-2“, „šestog trećeg“, „sedmi razred“, „sedmaci“
//   • razrednik po imenu/prezimenu („učenica kojoj je Ermina razrednica“) → njegovo odjeljenje
//   • „učenica / djevojčica / kćerka“ ili „učenik / dječak / sin“        → spol
// Sve se radi lokalno, na uređaju: imena se nikad ne šalju AI-ju. AI dobija samo šifre
// mogućih učenika i opis tragova bez imena (vidi vezeAI.ts).

import { bezKvacica, jeSumnjivoIme, NISU_IMENA } from './periodIzvjestaj';
import type { Razred, Ucenik } from '../types';

export type Spol = 'M' | 'Ž';
export type UcenikZaVeze = Pick<Ucenik, 'sifra' | 'ime' | 'prezime' | 'razred'> & { spol?: Spol | '' };
export type RazredZaVeze = Pick<Razred, 'razred' | 'razrednik'>;

/** mala slova bez kvačica: „Đulić“ → „djulic“ */
export const normTekst = (s: string) =>
  (s ?? '').toLocaleLowerCase('bs').replace(/[čć]/g, 'c').replace(/š/g, 's').replace(/ž/g, 'z').replace(/đ/g, 'dj');

// ---------- spol ----------

const MUSKA_NA_A = new Set(['mirza', 'hamza', 'alija', 'mustafa', 'musa', 'isa', 'jahja', 'zakarija', 'zekerija', 'luka', 'nikola', 'ilija', 'andrija', 'sasa', 'kosta', 'avdija', 'sabrija', 'fikrija', 'sukrija', 'hilmija', 'bajra', 'huska', 'adija']);
const ZENSKA_BEZ_A = new Set(['merjem', 'mejrem', 'meryem', 'elif', 'ajlin', 'ejlin', 'selin', 'nur', 'ines', 'zejneb', 'zejnep', 'emel', 'ajten', 'ajsel', 'nesrin', 'hatidze', 'hadidze', 'mirjam', 'miriam', 'ester', 'irem', 'nihal', 'dzenet', 'dzennet', 'esmer', 'ilham']);

/** Spol zaključen iz imena (Bosna: ženska imena uglavnom na -a, uz poznate izuzetke). */
export function spolIzImena(ime: string): Spol | undefined {
  const n = normTekst((ime ?? '').trim().split(/[\s-]+/)[0] ?? '');
  if (n.length < 2) return undefined;
  if (MUSKA_NA_A.has(n)) return 'M';
  if (ZENSKA_BEZ_A.has(n)) return 'Ž';
  return n.endsWith('a') ? 'Ž' : 'M';
}
export const spolUcenika = (u: UcenikZaVeze): Spol | undefined => (u.spol === 'M' || u.spol === 'Ž' ? u.spol : spolIzImena(u.ime));

// ---------- obrasci ----------

const G = (src: string) => `(?<!\\p{L})(?:${src})(?!\\p{L})`;
/** padežni i posvojni nastavci: Ermina/Ermine/Erminom/Erminin/Ermininoj, Tarik/Tarika/Tarikov…, Testić/Testića/Testićem */
const NASTAVAK = '(?:a|e|i|o|u|om|em|oj|ima|ama|in(?:a|o|u|e|oj|om|og|oga|ih|im|ima)?|[oe]v(?:a|o|u|e|oj|om|og|oga|ih|im|ima)?)?';
function oblik(rijec: string): string {
  const r = rijec.trim();
  const osnove = new Set([r]);
  const bez = r.replace(/[aeiou]$/i, '');
  if (bez.length >= 3) osnove.add(bez);
  return `(?:${[...osnove].sort((a, b) => b.length - a.length).map(bezKvacica).join('|')})${NASTAVAK}`;
}

const RIMSKI: Record<string, string> = { I: '1', II: '2', III: '3', IV: '4', V: '5', VI: '6', VII: '7', VIII: '8', IX: '9' };
/** Odjeljenja iz ponuđenog spiska koja su doslovno napisana u tekstu: „6-3“, „6/3“, „6.3“, „VI-3“, „VI3“. */
export function odjeljenjaUTekstu(tekst: string, odjeljenja: string[]): string[] {
  const nadjeno = new Set<string>();
  for (const m of tekst.matchAll(/(?<![\p{L}\d])(IX|VIII|VII|VI|IV|V|III|II|I|[1-9])\s*[-./]?\s*([1-9])(?![\d])/gu)) {
    const o = `${RIMSKI[m[1]] ?? m[1]}-${m[2]}`;
    if (odjeljenja.includes(o)) nadjeno.add(o);
  }
  return [...nadjeno];
}

const REDNI: [string, number][] = [['prv', 1], ['drug', 2], ['trec', 3], ['cetvrt', 4], ['pet', 5], ['sest', 6], ['sedm', 7], ['osm', 8], ['devet', 9]];
const REDNI_SRC = REDNI.map(([s]) => s).join('|');
const REDNI_BROJ = (s: string) => REDNI.find(([k]) => k === s)?.[1] ?? 0;
const REDNI_NAST = '(?:i|og|oga|om|ome|oj|u|a|e|ih|im|eg|ega|em|emu)';

/** „šestog trećeg“ → 6-3, „sedmi razred / sedmog razreda“ → razred 7, „sedmaci / osmak“ → razred 7 / 8 (tekst već normalizovan) */
function redniBrojevi(n: string, odjeljenja: string[]): { odjeljenja: string[]; razredi: number[] } {
  const odj = new Set<string>(), raz = new Set<number>();
  for (const m of n.matchAll(new RegExp(G(`(${REDNI_SRC})${REDNI_NAST}\\s+(${REDNI_SRC})${REDNI_NAST}?`), 'gu'))) {
    const o = `${REDNI_BROJ(m[1])}-${REDNI_BROJ(m[2])}`;
    if (odjeljenja.includes(o)) odj.add(o);
  }
  for (const m of n.matchAll(new RegExp(G(`(${REDNI_SRC})${REDNI_NAST}?\\s+razred\\p{L}*`), 'gu'))) raz.add(REDNI_BROJ(m[1]));
  for (const m of n.matchAll(new RegExp(G('(sest|sedm|osm|devet)(?:ak|aci|aka|acima|akinj\\p{L}*|as|asi|asa|asic\\p{L}*)'), 'gu'))) raz.add(REDNI_BROJ(m[1]));
  return { odjeljenja: [...odj], razredi: [...raz].filter(Boolean) };
}

const ZENSKI = new RegExp(G('ucenic(?:a|u|om)|djevojcic\\p{L}*|curic\\p{L}*|kcerk\\p{L}*|kcer|kceri|cerk\\p{L}*|sedmakinj\\p{L}*|osmakinj\\p{L}*'), 'u');
const MUSKI = new RegExp(G('ucenik(?:u|om)?|djecak\\p{L}*|decak\\p{L}*|momcic\\p{L}*|sin|sina|sinu|sinom'), 'u');
/** jednina – jasno jedan učenik */
const OPIS = new RegExp(G('ucenic(?:a|u|om)|ucenik(?:u|om)?|djevojcic\\p{L}*|djecak\\p{L}*|decak\\p{L}*|curic\\p{L}*|momcic\\p{L}*|dijete|djeteta|djetetu|djetetom|kcerk\\p{L}*|sin|sina|sinu|sinom'), 'u');
/** može biti i jedan i više učenika */
const SLABO = new RegExp(G('ucenika|ucenici|ucenice|ucenicima|ucenik\\p{L}*'), 'u');

/** riječi koje počinju velikim slovom na početku rečenice, a i imena su */
const NIJE_IME_SAMO = new Set(['ali', 'ako', 'ona', 'ono', 'oni', 'one', 'ova', 'ovo', 'taj', 'kad', 'kada', 'jer', 'sad', 'sada', 'onda', 'tada', 'sutra', 'danas', 'jucer', 'nada', 'zora', 'vesna', 'mama', 'tata', 'nana', 'baka', 'djed', 'seka', 'braco']);

/** razgovor o drugoj osobi s istim imenom (majka Ermina, pedagogica Ermina) */
const NIJE_RAZREDNIK_PRIJE = /(majk|mam|otac|oca|ocu|ocem|tat|roditelj|bak|nan|djed|tetk|ujak|amidz|brat|sestr|pedagog|direktor|sekretar|psiholog|logoped|defektolog)\p{L}*[\s,:]*$/u;
/** „razrednica Ermina“, „nastavnica Ermina“ */
const PRIJE_RAZREDNIK = /(razredn|nastavn|ucitelj|profesor|koleg)\p{L}*\s*[,:]?\s*$/u;
/** „Ermina razrednica“, „kojoj je Ermina razrednica“, „Ermina, njena razrednica“, „Ermina mi je rekla, razrednica…“ */
const POSLIJE_RAZREDNIK = /^\s*,?\s*(?:(?:je|mi|nam|joj|mu|im|su|ce|kaze|kazala|rekla|rekao|javila|javio|bila|bio|kao)\s+){0,3}(?:njen\p{L}*\s+|njegov\p{L}*\s+|nasa\s+|nas\s+)?(?:razredn|nastavn|ucitelj|profesor|koleg)/u;
/** posvojno: „Erminina učenica“, „Erminin razred“ */
const POSVOJNI_NASTAVAK = /(?:in|ina|ino|inu|ine|inoj|inom|inog|inoga|inih|inim|ov|ova|ovo|ovu|ove|ovoj|ovom|ovog|ovih|ev|eva|evu|evoj)$/;
const POSVOJNO_POSLIJE = /^\s*(?:ucenic|ucenik|razred|odjeljen|djec|djevojc|djecak|curic)/;

interface SastavljenRazred { r: RazredZaVeze; ime: string; prezime: string; puno?: RegExp; reIme?: RegExp; rePrezime?: RegExp }

function sastaviRazrednike(razredi: RazredZaVeze[]): SastavljenRazred[] {
  return razredi.filter((r) => r.razred && (r.razrednik ?? '').trim()).map((r) => {
    const d = r.razrednik.trim().split(/\s+/);
    const ime = d[0], prezime = d.slice(1).join(' ');
    const s: SastavljenRazred = { r, ime, prezime };
    if (ime && prezime) s.puno = new RegExp(G(`${oblik(ime)}\\s+${oblik(prezime)}|${oblik(prezime)}\\s+${oblik(ime)}`), 'giu');
    if (ime.length >= 3) s.reIme = new RegExp(G(oblik(ime)), 'gu');
    if (prezime.length >= 3) s.rePrezime = new RegExp(G(oblik(prezime)), 'giu');
    return s;
  });
}

/** Da li je riječ na tom mjestu razrednik (a ne učenik, roditelj ili neko drugi istog imena). */
function jeRazrednikNaMjestu(tekst: string, od: number, rijec: string, imaUcenikTogImena: boolean): boolean {
  const prije = normTekst(tekst.slice(Math.max(0, od - 30), od));
  if (NIJE_RAZREDNIK_PRIJE.test(normTekst(tekst.slice(Math.max(0, od - 22), od)))) return false;
  const poslije = normTekst(tekst.slice(od + rijec.length, od + rijec.length + 60));
  if (PRIJE_RAZREDNIK.test(prije) || POSLIJE_RAZREDNIK.test(poslije)) return true;
  if (/kod\s*$/.test(prije) && /^\s*u\s+razred/.test(poslije)) return true;
  if (POSVOJNI_NASTAVAK.test(normTekst(rijec)) && POSVOJNO_POSLIJE.test(poslije)) return true;
  return !imaUcenikTogImena;
}

/** Mjesta u tekstu gdje se spominje razrednik (puno ime, prezime ili samo ime u kontekstu). */
function razredniciUTekstu(tekst: string, razrednici: SastavljenRazred[], imenaUcenika: Set<string>, prezimenaUcenika: Set<string>) {
  let maska = tekst;
  const out: { od: number; duz: number; r: RazredZaVeze }[] = [];
  const uzmi = (od: number, duz: number, r: RazredZaVeze) => { out.push({ od, duz, r }); };
  for (const z of razrednici) if (z.puno) for (const m of tekst.matchAll(z.puno)) uzmi(m.index ?? 0, m[0].length, z.r);
  for (const x of out) maska = maska.slice(0, x.od) + ' '.repeat(x.duz) + maska.slice(x.od + x.duz);
  const pune = out.length;
  for (const z of razrednici) {
    for (const [re, rijec, skup] of [[z.rePrezime, z.prezime, prezimenaUcenika], [z.reIme, z.ime, imenaUcenika]] as const) {
      if (!re) continue;
      for (const m of maska.matchAll(re)) {
        const od = m.index ?? 0;
        if (out.slice(0, pune).some((x) => od >= x.od && od < x.od + x.duz)) continue;
        if (jeRazrednikNaMjestu(tekst, od, m[0], skup.has(normTekst(rijec)))) uzmi(od, m[0].length, z.r);
      }
    }
  }
  return out;
}

/** Zamijeni razrednike u tekstu oznakom „razrednik 7-2“ (za AI – bez imena nastavnika).
 *  Učenici moraju biti već zamijenjeni šiframa (da se isto prezime učenika ne zamijeni). */
export function zamijeniRazrednike(tekst: string, razredi: RazredZaVeze[], ucenici: Pick<Ucenik, 'ime' | 'prezime'>[]): string {
  if (!tekst) return tekst;
  const imena = new Set(ucenici.map((u) => normTekst((u.ime ?? '').trim())).filter(Boolean));
  const prezimena = new Set(ucenici.map((u) => normTekst((u.prezime ?? '').trim())).filter(Boolean));
  const mjesta = razredniciUTekstu(tekst, sastaviRazrednike(razredi), imena, prezimena);
  const poMjestu = new Map<number, { duz: number; razredi: Set<string> }>();
  for (const m of mjesta) {
    const x = poMjestu.get(m.od) ?? { duz: m.duz, razredi: new Set<string>() };
    x.razredi.add(m.r.razred); x.duz = Math.max(x.duz, m.duz);
    poMjestu.set(m.od, x);
  }
  let t = tekst, kraj = Infinity;
  for (const [od, x] of [...poMjestu].sort((a, b) => b[0] - a[0])) {
    if (od + x.duz > kraj) continue; // preklapanje
    t = t.slice(0, od) + `razrednik ${[...x.razredi].sort().join(' ili ')}` + t.slice(od + x.duz);
    kraj = od;
  }
  return t;
}

// ---------- rezultat ----------

export interface Kandidat { sifra: string; razlozi: string[] }
export type Jacina = 'nema' | 'slaba' | 'opis' | 'ime';
export interface Razrjesenje {
  /** spomenuti šifrom ili punim imenom */
  direktno: string[];
  /** mogući učenici kad nije niko spomenut direktno (ili isto ime ima više učenika) */
  kandidati: Kandidat[];
  /** tačno jedan mogući učenik */
  jedini: string;
  /** jedini + trag je dovoljno jak (ime) – smije se povezati i bez AI-ja */
  siguran: boolean;
  jacina: Jacina;
  odjeljenja: string[];
  razredi: number[];
  spol?: Spol;
  /** objašnjenje za psihologa (lokalno – smije sadržavati imena) */
  razlog: string;
  /** opis tragova za AI – bez imena */
  tragoviAI: string;
  /** gdje je u tekstu nađeno samo ime / prezime kojeg učenika (pozicije u ulaznom tekstu) */
  mjesta?: { sifra: string; od: number; duz: number }[];
}

const PRAZNO: Razrjesenje = { direktno: [], kandidati: [], jedini: '', siguran: false, jacina: 'nema', odjeljenja: [], razredi: [], razlog: '', tragoviAI: '' };

interface Sastavljen { u: UcenikZaVeze; puno?: RegExp; ime?: RegExp; prezime?: RegExp }
/**
 * Napravi (jednom) prepoznavač za dati spisak učenika i razreda. Vraća funkciju koja za tekst
 * vraća direktno spomenute i moguće učenike s razlozima.
 * `aktivni` – šifre učenika s kojima se nedavno radilo (za opise bez imena i bez razreda).
 */
export function napraviRazrjesavac(ucenici: UcenikZaVeze[], razredi: RazredZaVeze[], aktivni: Set<string> = new Set()) {
  const pravi = ucenici.filter((u) => !jeSumnjivoIme(u.ime, u.prezime));
  const postoji = new Set(ucenici.map((u) => u.sifra));
  const sviOdj = [...new Set([...razredi.map((r) => r.razred), ...ucenici.map((u) => u.razred)].filter(Boolean))].sort();
  const imenaUcenika = new Set(pravi.map((u) => normTekst((u.ime ?? "").trim())).filter(Boolean));
  const prezimenaUcenika = new Set(pravi.map((u) => normTekst((u.prezime ?? "").trim())).filter(Boolean));

  const sastavljeni: Sastavljen[] = pravi.map((u) => {
    const ime = (u.ime ?? '').trim(), prez = (u.prezime ?? '').trim();
    const s: Sastavljen = { u };
    if (ime && prez) s.puno = new RegExp(G(`${oblik(ime)}\\s+${oblik(prez)}|${oblik(prez)}\\s+${oblik(ime)}`), 'giu');
    if (ime.length >= 3 && !NIJE_IME_SAMO.has(normTekst(ime)) && !NISU_IMENA.has(ime.toLowerCase())) s.ime = new RegExp(G(oblik(ime)), 'gu');
    if (prez.length >= 3 && !NISU_IMENA.has(prez.toLowerCase())) s.prezime = new RegExp(G(oblik(prez)), 'giu');
    return s;
  });
  const razrednici = sastaviRazrednike(razredi);

  return (tekst: string): Razrjesenje => {
    if (!tekst?.trim()) return PRAZNO;
    let maska = tekst;
    const zamaskiraj = (od: number, duz: number) => { maska = maska.slice(0, od) + ' '.repeat(duz) + maska.slice(od + duz); };
    const direktno = new Set<string>();
    const razloziPo = new Map<string, Set<string>>();
    const dodajRazlog = (s: string, r: string) => razloziPo.set(s, new Set([...(razloziPo.get(s) ?? []), r]));
    const istoImeVise = new Set<string>();

    // 1) šifre
    for (const m of tekst.matchAll(/\bU\d{2,4}\b/gi)) if (postoji.has(m[0].toUpperCase())) direktno.add(m[0].toUpperCase());

    // 2) puna imena (isto ime i prezime kod više učenika → nisu „direktno“, nego kandidati)
    const poMjestu = new Map<string, { od: number; duz: number; sifre: Set<string> }>();
    for (const s of sastavljeni) {
      if (!s.puno) continue;
      for (const m of maska.matchAll(s.puno)) {
        const k = `${m.index}`;
        const x = poMjestu.get(k) ?? { od: m.index ?? 0, duz: m[0].length, sifre: new Set<string>() };
        x.sifre.add(s.u.sifra); x.duz = Math.max(x.duz, m[0].length);
        poMjestu.set(k, x);
      }
    }
    for (const x of poMjestu.values()) {
      if (x.sifre.size === 1) direktno.add([...x.sifre][0]);
      else for (const s of x.sifre) { istoImeVise.add(s); dodajRazlog(s, 'isto ime i prezime ima više učenika'); }
    }
    for (const x of poMjestu.values()) zamaskiraj(x.od, x.duz);

    // 3) razrednici → odjeljenja
    const odjRazlog = new Map<string, Set<string>>();
    const dodajOdj = (o: string, r: string) => odjRazlog.set(o, new Set([...(odjRazlog.get(o) ?? []), r]));
    for (const m of razredniciUTekstu(maska, razrednici, imenaUcenika, prezimenaUcenika)) {
      dodajOdj(m.r.razred, `razrednik ${m.r.razrednik.trim()} → ${m.r.razred}`);
      zamaskiraj(m.od, m.duz);
    }

    // 4) samo ime / samo prezime učenika
    const poImenu = new Map<string, number>(); // šifra → broj pogodaka (ime + prezime = 2)
    const mjesta: { sifra: string; od: number; duz: number }[] = [];
    for (const s of sastavljeni) {
      if (direktno.has(s.u.sifra)) continue;
      for (const [re, naziv] of [[s.ime, 'ime'], [s.prezime, 'prezime']] as const) {
        if (!re) continue;
        re.lastIndex = 0;
        const sve = [...maska.matchAll(re)];
        const m = sve[0];
        if (m) { poImenu.set(s.u.sifra, (poImenu.get(s.u.sifra) ?? 0) + 1); dodajRazlog(s.u.sifra, `${naziv} „${m[0]}“ iz teksta`); }
        for (const x of sve) mjesta.push({ sifra: s.u.sifra, od: x.index ?? 0, duz: x[0].length });
      }
    }

    // 5) odjeljenje, razred, spol
    const n = normTekst(tekst);
    for (const o of odjeljenjaUTekstu(tekst, sviOdj)) dodajOdj(o, `odjeljenje ${o} napisano u tekstu`);
    const rb = redniBrojevi(n, sviOdj);
    for (const o of rb.odjeljenja) dodajOdj(o, `odjeljenje ${o} (rednim brojevima)`);
    const odjeljenja = [...odjRazlog.keys()].sort();
    const razrediBr = rb.razredi.filter((g) => !odjeljenja.some((o) => o.startsWith(`${g}-`)));
    const z = ZENSKI.test(n), mu = MUSKI.test(n);
    const spol: Spol | undefined = z && !mu ? 'Ž' : mu && !z ? 'M' : undefined;

    const jacina: Jacina = direktno.size || poImenu.size || istoImeVise.size ? 'ime' : OPIS.test(n) || /\[ucenik/.test(n) ? 'opis' : SLABO.test(n) ? 'slaba' : 'nema';
    const baza = { odjeljenja, razredi: razrediBr, spol };

    if (direktno.size && !poImenu.size && !istoImeVise.size) {
      return { ...PRAZNO, ...baza, direktno: [...direktno], jacina: 'ime', razlog: 'spomenut imenom i prezimenom ili šifrom' };
    }
    if (jacina === 'nema') return { ...PRAZNO, ...baza, direktno: [...direktno] };

    // 6) mogući učenici
    let lista: UcenikZaVeze[];
    let izvor: string;
    if (istoImeVise.size || poImenu.size) {
      lista = pravi.filter((u) => istoImeVise.has(u.sifra) || poImenu.has(u.sifra));
      izvor = 'ime';
    } else {
      lista = pravi.filter((u) => !direktno.has(u.sifra));
      izvor = 'opis';
    }
    const uOdj = (u: UcenikZaVeze) => odjeljenja.includes(u.razred) || razrediBr.some((g) => (u.razred ?? '').startsWith(`${g}-`));
    if (odjeljenja.length || razrediBr.length) {
      const f = lista.filter(uOdj);
      if (f.length || izvor !== 'ime') lista = f;
      for (const u of f) dodajRazlog(u.sifra, `odjeljenje ${u.razred}`);
    } else if (izvor === 'opis') {
      // ni ime ni razred: samo učenici s kojima se nedavno radilo
      lista = lista.filter((u) => aktivni.has(u.sifra));
      for (const u of lista) dodajRazlog(u.sifra, 'nedavno u radu');
    }
    if (spol) {
      const f = lista.filter((u) => { const s = spolUcenika(u); return !s || s === spol; });
      if (f.length) { lista = f; for (const u of f) dodajRazlog(u.sifra, spol === 'Ž' ? 'učenica' : 'učenik'); }
    }
    // ime + prezime pogođeni odvojeno → ispred
    lista.sort((a, b) => (poImenu.get(b.sifra) ?? 0) - (poImenu.get(a.sifra) ?? 0));
    const najbolji = lista.filter((u) => (poImenu.get(u.sifra) ?? 0) === (poImenu.get(lista[0]?.sifra ?? '') ?? 0));
    const jedini = lista.length === 1 ? lista[0].sifra : izvor === 'ime' && najbolji.length === 1 && (poImenu.get(najbolji[0].sifra) ?? 0) >= 2 ? najbolji[0].sifra : '';
    const siguran = !!jedini && izvor === 'ime' && !istoImeVise.has(jedini);

    const kandidati = lista.slice(0, 40).map((u) => ({ sifra: u.sifra, razlozi: [...(razloziPo.get(u.sifra) ?? [])] }));
    // kratko objašnjenje za psihologa: „ime „Lanom“ · „7-2“ u tekstu“, „razrednik Ermina Učiteljević → 7-2 · učenica“
    const imeDio = jedini ? [...(razloziPo.get(jedini) ?? [])].filter((x) => x.startsWith('ime') || x.startsWith('prezime')).map((x) => x.replace(' iz teksta', '')) : [];
    const dijelovi = [
      ...(imeDio.length ? imeDio : [izvor === 'ime' ? (istoImeVise.size ? 'isto ime i prezime ima više učenika' : 'samo ime ili prezime u tekstu') : 'opisan bez imena']),
      ...odjeljenja.map((o) => [...(odjRazlog.get(o) ?? [])].map((x) => x.replace(/^odjeljenje (\S+) napisano u tekstu$/, '„$1“ u tekstu')).join(', ')),
      ...razrediBr.map((g) => `${g}. razred`),
      spol ? (spol === 'Ž' ? 'učenica' : 'učenik') : '',
    ].filter(Boolean);
    const tragoviAI = [
      izvor === 'ime' ? 'učenik je u tekstu naveden samo imenom ili prezimenom (u tekstu „[učenik]“) – mogući učenici s tim imenom su ispod' : 'učenik je opisan posredno, bez imena',
      odjeljenja.length ? `odjeljenje: ${odjeljenja.join(' ili ')}${[...odjRazlog.values()].some((x) => [...x].some((y) => y.startsWith('razrednik'))) ? ' (preko razrednika)' : ''}` : '',
      razrediBr.length ? `razred: ${razrediBr.join(' ili ')}.` : '',
      spol ? (spol === 'Ž' ? 'traži se učenica (ženski spol)' : 'traži se učenik (muški spol)') : '',
      jacina === 'slaba' ? 'oprez: tekst možda govori o grupi učenika, a ne o jednom' : '',
    ].filter(Boolean).join('; ');
    return {
      direktno: [...direktno], kandidati, jedini, siguran, jacina: izvor === 'ime' ? 'ime' : jacina, ...baza,
      razlog: dijelovi.join(' · '), tragoviAI, mjesta,
    };
  };
}

export const razrijesi = (tekst: string, ucenici: UcenikZaVeze[], razredi: RazredZaVeze[], aktivni?: Set<string>) =>
  napraviRazrjesavac(ucenici, razredi, aktivni)(tekst);

/** Razrješavanje dužeg teksta (npr. ispričan dan) po rečenicama – tragovi iz jedne rečenice ne
 *  utiču na drugu (uzima se i prethodna rečenica kao kontekst). Spaja rezultate. */
export function razrijesiPoRecenicama(tekst: string, r: (t: string) => Razrjesenje): Razrjesenje {
  const recenice = tekst.split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
  if (recenice.length <= 1) return r(tekst);
  const sve = recenice.map((x, i) => r(i ? `${recenice[i - 1]} ${x}` : x));
  const direktno = [...new Set(sve.flatMap((x) => x.direktno))];
  const kand = new Map<string, Set<string>>();
  for (const x of sve) for (const k of x.kandidati) kand.set(k.sifra, new Set([...(kand.get(k.sifra) ?? []), ...k.razlozi]));
  const kandidati = [...kand].map(([sifra, raz]) => ({ sifra, razlozi: [...raz] }));
  const sJedinim = sve.filter((x) => x.kandidati.length);
  return {
    direktno, kandidati,
    jedini: kandidati.length === 1 ? kandidati[0].sifra : '',
    siguran: kandidati.length === 1 && sJedinim.every((x) => x.siguran),
    jacina: sve.some((x) => x.jacina === 'ime') ? 'ime' : sve.some((x) => x.jacina === 'opis') ? 'opis' : sve.some((x) => x.jacina === 'slaba') ? 'slaba' : 'nema',
    odjeljenja: [...new Set(sve.flatMap((x) => x.odjeljenja))].sort(),
    razredi: [...new Set(sve.flatMap((x) => x.razredi))],
    razlog: [...new Set(sJedinim.map((x) => x.razlog))].join(' | '),
    tragoviAI: [...new Set(sJedinim.map((x) => x.tragoviAI))].join(' | '),
  };
}

/**
 * Prije anonimizacije: učenik napisan samo imenom ili prezimenom („sa Lanom“), kojeg je
 * aplikacija SIGURNO prepoznala (jedini s tim imenom, ili ime + odjeljenje), dobija svoju šifru
 * („sa U062“) – da AI zna tačno o kome je riječ, umjesto da vidi samo „[učenik]“.
 * `poznati`: šifre koje je psiholog sam izabrao za ovaj zapis – njihovo ime u tekstu se uvijek šifrira.
 * Radi po rečenicama (prethodna rečenica je kontekst za odjeljenje / razrednika).
 */
export function sifrirajPrepoznate(
  tekst: string,
  rj: (t: string) => Razrjesenje,
  poznati: string[] = [],
): string {
  if (!tekst?.trim()) return tekst;
  const dijelovi = tekst.split(/((?<=[.!?])[ \t]+|\n+)/);
  let prethodna = '';
  return dijelovi.map((d, i) => {
    if (i % 2 === 1 || !d.trim()) return d;
    // prvo sama rečenica; tek ako nije dovoljna, uz prethodnu (npr. odjeljenje rečeno ranije)
    let rz = rj(d), pomak = 0;
    if (!(rz.siguran && rz.jedini) && prethodna) {
      const uz = rj(`${prethodna} ${d}`);
      if (uz.siguran && uz.jedini) { rz = uz; pomak = prethodna.length + 1; }
    }
    prethodna = d;
    const ciljevi = new Set(poznati);
    if (rz.siguran && rz.jedini) ciljevi.add(rz.jedini);
    const mjesta = (rz.mjesta ?? [])
      .filter((m) => ciljevi.has(m.sifra) && m.od >= pomak)
      .map((m) => ({ ...m, od: m.od - pomak }))
      .sort((a, b) => b.od - a.od || b.duz - a.duz);
    let t = d, kraj = Infinity;
    for (const m of mjesta) {
      if (m.od + m.duz > kraj) continue; // preklapanje (ime i prezime jedno do drugog već zamijenjeni)
      t = t.slice(0, m.od) + m.sifra + t.slice(m.od + m.duz);
      kraj = m.od;
    }
    return t.replace(/\b(U\d{2,4})\s+\1\b/g, '$1'); // „Lana Testić“ (ime + prezime odvojeno) → jedna šifra
  }).join('');
}
