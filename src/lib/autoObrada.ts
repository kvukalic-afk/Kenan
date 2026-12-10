// Automatska AI obrada brze bilješke: odmah nakon spremanja AI je
//  1) stručno sroči, 2) razvrsta (vrsta bilješke, učenik, osobe), 3) uporedi s ranijim zapisima
//  o istom učeniku/osobama i 4) arhivira (označi obrađenom).
// Sve što ide AI-ju se prvo anonimizuje (imena → šifre).

import { db } from '../db/db';
import { anonimizujSve, generisi, imaKljuc } from './ai';
import { KATEGORIJE_BILJESKI } from './unosIzTeksta';
import { ucitajSvePodatke } from './podaci';
import { sviZapisi } from './zapisi';
import { jeIspravnaSifra, ocistiSifru } from './sifra';
import { spominjeUcenika } from './provjeraBiljeski';
import type { BrzaBiljeska } from '../types';

export const OBRADA_SISTEM = `Ti si iskusan školski psiholog u osnovnoj školi u BiH. Dobijaš jednu sirovu bilješku kolege i kratak pregled ranijih zapisa.
Zadatak:
1. "sroceno": prepiši bilješku stručno, jasno i sažeto (ijekavica, bosanski jezik, bez izmišljanja činjenica).
2. "kategorija": izaberi TAČNO jednu od ponuđenih vrsta.
3. "sifra": šifra učenika (npr. U056) SAMO ako se ta šifra doslovno pojavljuje u tekstu NOVE BILJEŠKE; nikad je ne uzimaj iz ranijih zapisa; inače "". Ako je razgovor s razrednikom/nastavnikom/roditeljem bez konkretnog učenika – "".
4. "osobe": uloge osoba (npr. "razrednik 7-1", "majka", "nastavnik matematike"), bez imena.
4a. "razred": odjeljenje na koje se bilješka odnosi, TAČNO u obliku iz liste PONUĐENA ODJELJENJA (npr. "6-3"). Prepoznaj ga iz teksta: "šesti razred", "VI-3", "6/3", "razrednica šestog trećeg", "učenik šestog razreda"… Ako je spomenut samo razred bez broja odjeljenja (npr. "šesti razred") a postoji samo jedno takvo odjeljenje, uzmi njega; inače "". Ako je učenik (šifra) poznat, može ostati "".
5. "veza": 1–2 rečenice – poveži s ranijim zapisima (ponavlja li se, pogoršanje/poboljšanje, šta je ranije dogovoreno). Ako nema veze, "".
6. "prijedlog": jedan kratak sljedeći korak ako je potreban, inače "".
Vrati SAMO JSON objekat s ključevima sroceno, kategorija, sifra, razred, osobe, veza, prijedlog.`;

export interface RezultatObrade { sroceno: string; kategorija: string; sifra: string; razred?: string; osobe: string[]; veza: string; prijedlog: string }

export function parsirajOdgovor(t: string): RezultatObrade | null {
  const m = /\{[\s\S]*\}/.exec(t);
  if (!m) return null;
  try {
    const o = JSON.parse(m[0]) as Partial<RezultatObrade>;
    return {
      sroceno: String(o.sroceno ?? '').trim(),
      kategorija: String(o.kategorija ?? '').trim(),
      sifra: ocistiSifru(String(o.sifra ?? '')),
      razred: String(o.razred ?? '').trim(),
      osobe: Array.isArray(o.osobe) ? o.osobe.map(String).map((x) => x.trim()).filter(Boolean) : [],
      veza: String(o.veza ?? '').trim(),
      prijedlog: String(o.prijedlog ?? '').trim(),
    };
  } catch { return null; }
}

/** Kratak pregled ranijih zapisa (zadnjih 30 dana + sve o šiframa iz teksta), već anonimizovan izvor. */
async function kontekst(b: BrzaBiljeska): Promise<string> {
  const zapisi = sviZapisi(await ucitajSvePodatke()).filter((z) => z.kljuc !== `biljeska:${b.id}`);
  const sifreUTekstu = new Set([b.sifra, ...(b.tekst.match(/\bU\d{2,4}\b/gi) ?? []).map((s) => s.toUpperCase())].filter(Boolean));
  const granica = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const relevantni = zapisi
    .filter((z) => z.sifre.some((s) => sifreUTekstu.has(s)) || [...sifreUTekstu].some((s) => z.tekst.includes(s)) || z.datum >= granica)
    .sort((a, c) => c.datum.localeCompare(a.datum))
    .slice(0, 25);
  return relevantni.map((z) => `- ${z.datum} · ${z.naslov}${z.sifre.length ? ` · ${z.sifre.join(', ')}` : ''}: ${z.tekst.replace(/\s+/g, ' ').slice(0, 240)}`).join('\n');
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

/** Obradi jednu bilješku. Vraća true ako je obrađena. Baca AIGreska ako AI nije dostupan. */
export async function obradiBiljesku(id: string, opcije: { zadrziTekst?: boolean } = {}): Promise<boolean> {
  const b = await db.brzeBiljeske.get(id);
  if (!b) return false;
  const ucenici = await db.ucenici.toArray();
  const sifre = new Set(ucenici.map((u) => u.sifra));
  const odjeljenja = [...new Set([...(await db.razredi.toArray()).map((r) => r.razred), ...ucenici.map((u) => u.razred)].filter(Boolean))].sort();
  const poruka = await anonimizujSve(
    `PONUĐENE VRSTE: ${KATEGORIJE_BILJESKI.join(' | ')}\nPONUĐENA ODJELJENJA: ${odjeljenja.join(', ') || '(nema)'}\n\nRANIJI ZAPISI:\n${(await kontekst(b)) || '(nema)'}\n\n` +
    `NOVA BILJEŠKA (${b.datum}${b.sifra ? `, označen učenik ${b.sifra}` : ''}${b.osobe?.length ? `, osobe: ${b.osobe.join(', ')}` : ''}):\n${b.tekst}`,
  );
  const odgovor = await generisi({ sistem: OBRADA_SISTEM, poruke: [{ uloga: 'user', tekst: poruka }], napor: 'low', maxTokens: 1500 });
  const r = parsirajOdgovor(odgovor);
  if (!r) return false;
  const kategorija = KATEGORIJE_BILJESKI.includes(r.kategorija) ? r.kategorija : b.kategorija;
  // AI smije dodati učenika samo ako ga psiholog nije sam izabrao i ako šifra stvarno postoji
  // – i samo ako je taj učenik stvarno spomenut u tekstu bilješke (imenom ili šifrom), a ne pogođen iz ranijih zapisa
  const tekstAnon = (await anonimizujSve(b.tekst)).toUpperCase();
  const spomenut = jeIspravnaSifra(r.sifra) && new RegExp(`\\b${r.sifra}\\b`).test(tekstAnon);
  // postojeći učenik ostaje ako ga je izabrao psiholog ili je spomenut u tekstu; inače ga zamijeni AI-jev (spomenuti) učenik
  const stari = ucenici.find((u) => u.sifra === b.sifra);
  const stariVazi = !!b.sifra && (!!b.sifraRucno || (!!stari && spominjeUcenika(`${b.tekst}\n${b.sroceno ?? ''}`, stari)));
  const aiVazi = spomenut && sifre.has(r.sifra);
  const sifra = stariVazi ? b.sifra : aiVazi ? r.sifra : b.sifra;
  const osobe = [...new Set([...(b.osobe ?? []), ...r.osobe])];
  // odjeljenje: ručno izabrano > AI > razred učenika > "razrednik X-Y" iz osoba
  const izOsoba = osobe.map((o) => /razrednik\S*\s+(\S+)/i.exec(o)?.[1]).find((x) => x && odjeljenja.includes(x));
  // odjeljenje: ručno > tačno jedno odjeljenje napisano u tekstu (npr. „6-3“) > odjeljenje učenika > AI > „razrednik X-Y“
  const doslovno = odjeljenjaUTekstu(b.tekst, odjeljenja);
  const razred = b.razred || (doslovno.length === 1 ? doslovno[0] : '') || ucenici.find((u) => u.sifra === sifra)?.razred || (r.razred && odjeljenja.includes(r.razred) ? r.razred : '') || izOsoba || '';
  await db.brzeBiljeske.update(id, {
    sroceno: opcije.zadrziTekst && b.sroceno?.trim() ? b.sroceno : r.sroceno || b.sroceno, kategorija, sifra, razred, osobe,
    aiVeza: r.veza, aiPrijedlog: r.prijedlog, aiObradjeno: new Date().toISOString(),
    obradjena: true, updatedAt: new Date().toISOString(),
  });
  return true;
}

/** Obradi sve neobrađene redom. Vraća broj obrađenih. */
export async function obradiSveNeobradjene(napredak?: (gotovo: number, ukupno: number) => void): Promise<number> {
  const lista = (await db.brzeBiljeske.toArray()).filter((b) => !b.obradjena);
  let n = 0;
  for (const [i, b] of lista.entries()) {
    if (await obradiBiljesku(b.id)) n++;
    napredak?.(i + 1, lista.length);
  }
  return n;
}

/** Ponovo razvrstaj SVE bilješke: ukloni učenika tamo gdje nije spomenut u tekstu, pa AI ponovo
 *  odredi učenika / odjeljenje / razrednika. Vraća broj obrađenih. */
export async function razvrstajSve(napredak?: (gotovo: number, ukupno: number) => void): Promise<number> {
  const ucenici = await db.ucenici.toArray();
  const lista = await db.brzeBiljeske.toArray();
  let n = 0;
  for (const [i, b] of lista.entries()) {
    const u = ucenici.find((x) => x.sifra === b.sifra);
    const ocisti = b.sifra && !b.sifraRucno && (!u || !spominjeUcenika(`${b.tekst}\n${b.sroceno ?? ''}`, u));
    await db.brzeBiljeske.update(b.id, { ...(ocisti ? { sifra: '' } : {}), razred: '' });
    if (await obradiBiljesku(b.id, { zadrziTekst: true })) n++;
    napredak?.(i + 1, lista.length);
  }
  return n;
}

export const autoObradaMoguca = imaKljuc;
