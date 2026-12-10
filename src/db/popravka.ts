// Primjena popravke podataka uz dnevnik izmjena – sve se može poništiti jednim dugmetom.

import { db } from './db';
import { obradiBiljesku } from '../lib/autoObrada';
import type { PlanPopravke } from '../lib/popravka';
import type { Ucenik } from '../types';

type TabelaPopravke = 'brzeBiljeske' | 'razgovori' | 'saradnja' | 'analize' | 'obrasci' | 'testiranja' | 'radionice' | 'ucenici';
interface Izmjena { t: TabelaPopravke; id: string; staro: Record<string, unknown> }
interface Dnevnik { vrijeme: string; izmjene: Izmjena[]; uklonjeni: Ucenik[] }

const KLJUC = 'popravka-zadnja';

export function zadnjaPopravka(): { vrijeme: string; broj: number } | null {
  try {
    const d = JSON.parse(localStorage.getItem(KLJUC) ?? 'null') as Dnevnik | null;
    return d ? { vrijeme: d.vrijeme, broj: d.izmjene.length + d.uklonjeni.length } : null;
  } catch { return null; }
}

export interface IzborPopravke {
  duplikati: Record<string, string>; // ključ = sifre grupe spojene zarezom → šifra pravog ('' = preskoči)
  lazni: Set<string>;
  biljeskeSkini: Set<string>;
  biljeskeDodijeli: Set<string>;
  razgovori: Set<string>;
  saradnja: Set<string>;
  odjeljenja: boolean;
  ai: boolean;
}

export const kljucGrupe = (g: { grupa: Ucenik[] }) => g.grupa.map((u) => u.sifra).join(',');

export async function primijeniPopravku(plan: PlanPopravke, izbor: IzborPopravke, napredak: (tekst: string) => void): Promise<{ promijenjeno: number; ai: number; aiGreske: number }> {
  const dn: Dnevnik = { vrijeme: new Date().toISOString(), izmjene: [], uklonjeni: [] };
  const t = dn.vrijeme;
  const zapamti = (tab: TabelaPopravke, id: string, staro: Record<string, unknown>) => dn.izmjene.push({ t: tab, id, staro });
  const sacuvajDnevnik = () => { try { localStorage.setItem(KLJUC, JSON.stringify(dn)); } catch { /* prevelik – poništavanje neće biti moguće */ } };

  // spajanje duplikata: šifra → pravi
  const alias = new Map<string, string>();
  for (const g of plan.duplikati) {
    const pravi = izbor.duplikati[kljucGrupe(g)];
    if (pravi) for (const u of g.grupa) if (u.sifra !== pravi) alias.set(u.sifra, pravi);
  }
  const kome = (s: string) => alias.get(s) ?? s;

  napredak('Ispravljam bilješke…');
  for (const x of plan.biljeskeSkini) if (izbor.biljeskeSkini.has(x.zapis.id)) {
    zapamti('brzeBiljeske', x.zapis.id, { sifra: x.zapis.sifra, razred: x.zapis.razred ?? '' });
    await db.brzeBiljeske.update(x.zapis.id, { sifra: kome(x.na), razred: '', updatedAt: t });
  }
  for (const x of plan.biljeskeDodijeli) if (izbor.biljeskeDodijeli.has(x.zapis.id)) {
    zapamti('brzeBiljeske', x.zapis.id, { sifra: x.zapis.sifra, razred: x.zapis.razred ?? '' });
    await db.brzeBiljeske.update(x.zapis.id, { sifra: kome(x.na), updatedAt: t });
  }
  napredak('Ispravljam razgovore i saradnju…');
  for (const x of plan.razgovori) if (izbor.razgovori.has(x.zapis.id)) {
    zapamti('razgovori', x.zapis.id, { sifra: x.zapis.sifra, razred: x.zapis.razred });
    const u = await db.ucenici.where('sifra').equals(kome(x.na)).first();
    await db.razgovori.update(x.zapis.id, { sifra: kome(x.na), ...(u?.razred ? { razred: u.razred } : {}), updatedAt: t });
  }
  for (const x of plan.saradnja) if (izbor.saradnja.has(x.zapis.id)) {
    zapamti('saradnja', x.zapis.id, { sifra: x.zapis.sifra });
    await db.saradnja.update(x.zapis.id, { sifra: kome(x.na), updatedAt: t });
  }

  napredak('Spajam duplikate…');
  const tabele = ['razgovori', 'saradnja', 'brzeBiljeske', 'analize', 'obrasci', 'testiranja'] as const;
  for (const [iz, u] of alias) {
    const stari = await db.ucenici.where('sifra').equals(iz).first();
    const novi = await db.ucenici.where('sifra').equals(u).first();
    if (!stari || !novi) continue;
    for (const tab of tabele) {
      const zapisi = await (db[tab] as typeof db.razgovori).where('sifra').equals(iz).toArray();
      for (const z of zapisi) { zapamti(tab, z.id, { sifra: iz }); await (db[tab] as typeof db.razgovori).update(z.id, { sifra: u, updatedAt: t }); }
    }
    for (const r of await db.radionice.filter((r) => (r.ucenicizaPracenje ?? []).includes(iz)).toArray()) {
      zapamti('radionice', r.id, { ucenicizaPracenje: r.ucenicizaPracenje });
      await db.radionice.update(r.id, { ucenicizaPracenje: [...new Set(r.ucenicizaPracenje.map((s) => (s === iz ? u : s)))], updatedAt: t });
    }
    const dopuna: Partial<Ucenik> = {};
    if (stari.sTeskocama && !novi.sTeskocama) dopuna.sTeskocama = true;
    if (stari.teskoce && !(novi.teskoce ?? '').includes(stari.teskoce)) dopuna.teskoce = [novi.teskoce, stari.teskoce].filter(Boolean).join('; ');
    if (stari.teskoceZadatak && !novi.teskoceZadatak) dopuna.teskoceZadatak = stari.teskoceZadatak;
    if (stari.napomena && !(novi.napomena ?? '').includes(stari.napomena)) dopuna.napomena = [novi.napomena, stari.napomena].filter(Boolean).join('\n');
    if (stari.uPracenju && !novi.uPracenju) dopuna.uPracenju = true;
    if (Object.keys(dopuna).length) {
      zapamti('ucenici', novi.id, Object.fromEntries(Object.keys(dopuna).map((k) => [k, (novi as unknown as Record<string, unknown>)[k] ?? null])));
      await db.ucenici.update(novi.id, { ...dopuna, updatedAt: t });
    }
    dn.uklonjeni.push(stari);
    await db.ucenici.delete(stari.id);
    await db.obrisano.put({ id: stari.id, tabela: 'ucenici', deletedAt: t });
  }

  napredak('Uklanjam lažne učenike…');
  for (const x of plan.lazni) if (izbor.lazni.has(x.u.sifra) && x.zapisa === 0) {
    for (const tab of ['saradnja', 'brzeBiljeske', 'analize', 'obrasci'] as const) {
      const zapisi = await (db[tab] as typeof db.saradnja).where('sifra').equals(x.u.sifra).toArray();
      for (const z of zapisi) { zapamti(tab, z.id, { sifra: x.u.sifra }); await (db[tab] as typeof db.saradnja).update(z.id, { sifra: '', updatedAt: t }); }
    }
    dn.uklonjeni.push(x.u);
    await db.ucenici.delete(x.u.id);
    await db.obrisano.put({ id: x.u.id, tabela: 'ucenici', deletedAt: t });
  }

  if (izbor.odjeljenja) {
    napredak('Dopunjavam odjeljenja…');
    const razredPo = new Map((await db.ucenici.toArray()).map((u) => [u.sifra, u.razred]));
    for (const b of await db.brzeBiljeske.toArray()) {
      const r = b.sifra ? razredPo.get(b.sifra) : '';
      if (r && !b.razred) { zapamti('brzeBiljeske', b.id, { razred: b.razred ?? '' }); await db.brzeBiljeske.update(b.id, { razred: r }); }
    }
  }
  sacuvajDnevnik();

  let ai = 0, aiGreske = 0;
  if (izbor.ai) {
    const lista = await db.brzeBiljeske.toArray();
    for (const [i, b] of lista.entries()) {
      napredak(`🤖 AI ponovo čita i razvrstava bilješke ${i + 1}/${lista.length}…`);
      zapamti('brzeBiljeske', b.id, { sifra: b.sifra, razred: b.razred ?? '', kategorija: b.kategorija ?? '', osobe: b.osobe ?? [], sroceno: b.sroceno, aiVeza: b.aiVeza ?? '', aiPrijedlog: b.aiPrijedlog ?? '', obradjena: b.obradjena });
      try { if (await obradiBiljesku(b.id, { zadrziTekst: true })) ai++; else aiGreske++; } catch { aiGreske++; if (aiGreske >= 3 && ai === 0) break; }
      if (i % 10 === 9) sacuvajDnevnik();
    }
    sacuvajDnevnik();
  }
  return { promijenjeno: dn.izmjene.length + dn.uklonjeni.length, ai, aiGreske };
}

/** Vrati sve kako je bilo prije zadnje popravke. */
export async function ponistiPopravku(): Promise<number> {
  let dn: Dnevnik | null = null;
  try { dn = JSON.parse(localStorage.getItem(KLJUC) ?? 'null') as Dnevnik | null; } catch { /* */ }
  if (!dn) return 0;
  for (const u of dn.uklonjeni) { await db.ucenici.put(u); await db.obrisano.delete(u.id); }
  for (const iz of [...dn.izmjene].reverse()) await (db[iz.t] as typeof db.razgovori).update(iz.id, iz.staro);
  try { localStorage.removeItem(KLJUC); } catch { /* */ }
  return dn.izmjene.length + dn.uklonjeni.length;
}
