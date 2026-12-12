// Logika kognitivnih zadataka na računaru (bez React-a, da se može testirati).
// Svi nizovi i rasporedi su FIKSNI (generišu se iz stalnog sjemena), pa svaki učenik dobija isti zadatak –
// samo tako se rezultati mogu porediti među učenicima i kroz vrijeme.

/** Deterministički generator slučajnih brojeva (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function izmijesaj<T>(niz: readonly T[], r: () => number): T[] {
  const a = [...niz];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const prosjek = (x: number[]) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0);
const zaokruzi = (x: number, dec = 0) => Math.round(x * 10 ** dec) / 10 ** dec;

// ======================= Raspon (cifre i Corsi) =======================

export interface PokusajRaspona { duzina: number; niz: number[] }
export interface IshodRaspona { smjer: 'naprijed' | 'nazad'; duzina: number; tacno: boolean }

/** Niz bez ponavljanja; susjedni članovi se ne razlikuju za 1 (da ne nastanu „1-2-3“ nizovi). */
function nizBezPonavljanja(duzina: number, skup: number[], r: () => number, bezSusjednih: boolean): number[] {
  for (let pokusaj = 0; pokusaj < 5000; pokusaj++) {
    const n = izmijesaj(skup, r).slice(0, duzina);
    if (!bezSusjednih || n.every((x, i) => i === 0 || Math.abs(x - n[i - 1]) !== 1)) return n;
  }
  return izmijesaj(skup, r).slice(0, duzina);
}

function generisiRaspon(od: number, doDuzine: number, seed: number, skup: number[], bezSusjednih: boolean): PokusajRaspona[] {
  const r = rng(seed);
  const out: PokusajRaspona[] = [];
  for (let d = od; d <= doDuzine; d++) {
    for (let k = 0; k < 2; k++) out.push({ duzina: d, niz: nizBezPonavljanja(d, skup, r, bezSusjednih) });
  }
  return out;
}

const CIFRE = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const NIZOVI_CIFARA = {
  vjezba: { naprijed: [3, 8], nazad: [6, 2] },
  naprijed: generisiRaspon(2, 9, 18870, CIFRE, true),
  nazad: generisiRaspon(2, 8, 18871, CIFRE, true),
};

/** Kocke 0–8 na tabli 400 × 330 (gornji lijevi ugao, stranica 54). Nepravilan raspored kao u izvornom zadatku. */
export const CORSI_KOCKE: { x: number; y: number }[] = [
  { x: 60, y: 40 }, { x: 250, y: 22 }, { x: 336, y: 118 }, { x: 150, y: 104 }, { x: 30, y: 176 },
  { x: 236, y: 186 }, { x: 110, y: 262 }, { x: 330, y: 246 }, { x: 214, y: 272 },
];
export const CORSI_KOCKA = 54;
const KOCKE = [0, 1, 2, 3, 4, 5, 6, 7, 8];
export const NIZOVI_CORSI = {
  vjezba: [4, 1],
  naprijed: generisiRaspon(2, 9, 19720, KOCKE, false),
  nazad: generisiRaspon(2, 9, 19721, KOCKE, false),
};

/** Prekid: oba pokušaja iste dužine netačna. */
export function prekiniRaspon(ishodi: IshodRaspona[], smjer: IshodRaspona['smjer'], duzina: number): boolean {
  const ovi = ishodi.filter((i) => i.smjer === smjer && i.duzina === duzina);
  return ovi.length >= 2 && ovi.every((i) => !i.tacno);
}

export function rezultatRaspona(ishodi: IshodRaspona[]): { nap: number; naz: number; uk: number } {
  const najduzi = (s: IshodRaspona['smjer']) => Math.max(0, ...ishodi.filter((i) => i.smjer === s && i.tacno).map((i) => i.duzina));
  return { nap: najduzi('naprijed'), naz: najduzi('nazad'), uk: ishodi.filter((i) => i.tacno).length };
}

export function protokolRaspona(ishodi: IshodRaspona[]): string {
  const dio = (s: IshodRaspona['smjer']) => {
    const po = new Map<number, string>();
    for (const i of ishodi.filter((x) => x.smjer === s)) po.set(i.duzina, (po.get(i.duzina) ?? '') + (i.tacno ? '✓' : '✗'));
    return [...po].map(([d, z]) => `${d}:${z}`).join(' ');
  };
  return `Unaprijed ${dio('naprijed') || '–'} · Unazad ${dio('nazad') || '–'}`;
}

// ======================= Matrice =======================

export type Oblik = 'krug' | 'kvadrat' | 'trokut' | 'romb' | 'sestougao' | 'strelica' | 'krst' | 'zvijezda';
export type Ispuna = 'prazno' | 'puno' | 'sivo' | 'pruge';
export interface Figura { oblik: Oblik; broj: number; ispuna: Ispuna; velicina: number; rotacija: number }
type Atribut = keyof Figura;

type Pravilo<T> =
  | { k: 'konst'; v: T }
  | { k: 'red'; v: [T, T, T] }
  | { k: 'kol'; v: [T, T, T] }
  | { k: 'latin'; v: [T, T, T]; pomak: 1 | 2 }
  | { k: 'prog'; start: number; kol: number; red: number };

export type SpecMatrice = { [A in Atribut]?: Pravilo<Figura[A]> };

const OSNOVA: Figura = { oblik: 'krug', broj: 1, ispuna: 'puno', velicina: 1, rotacija: 0 };

function vrijednost<T>(p: Pravilo<T>, r: number, c: number): T {
  switch (p.k) {
    case 'konst': return p.v;
    case 'red': return p.v[r];
    case 'kol': return p.v[c];
    case 'latin': return p.v[(c + r * p.pomak) % 3];
    case 'prog': return (p.start + p.kol * c + p.red * r) as T;
  }
}

export function celija(spec: SpecMatrice, r: number, c: number): Figura {
  const f: Figura = { ...OSNOVA };
  for (const a of Object.keys(spec) as Atribut[]) {
    const p = spec[a] as Pravilo<Figura[typeof a]>;
    (f as unknown as Record<string, unknown>)[a] = vrijednost(p, r, c);
  }
  f.rotacija = ((f.rotacija % 360) + 360) % 360;
  return f;
}

/** Simetrija oblika pri okretanju (stepeni) – okretanje za taj ugao ne mijenja izgled. */
const SIMETRIJA: Record<Oblik, number> = { krug: 1, kvadrat: 90, trokut: 120, romb: 180, sestougao: 60, strelica: 360, krst: 90, zvijezda: 72 };

/** Ključ izgleda: dvije figure su vizuelno iste ako imaju isti ključ. */
export function kljucFigure(f: Figura): string {
  const sim = SIMETRIJA[f.oblik];
  const rot = sim === 1 ? 0 : Math.round(((f.rotacija % sim) + sim) % sim);
  return `${f.oblik}|${f.broj}|${f.ispuna}|${f.velicina}|${rot}`;
}

// 16 zadataka + primjer, od lakših prema težim (pravila po Carpenter, Just i Shell, 1990)
export const MATRICE_SPEC: SpecMatrice[] = [
  /* primjer */ { oblik: { k: 'konst', v: 'kvadrat' }, broj: { k: 'kol', v: [1, 2, 3] } },
  { oblik: { k: 'konst', v: 'krug' }, broj: { k: 'kol', v: [1, 2, 3] } },
  { oblik: { k: 'red', v: ['kvadrat', 'krug', 'trokut'] }, ispuna: { k: 'kol', v: ['prazno', 'sivo', 'puno'] } },
  { oblik: { k: 'konst', v: 'strelica' }, rotacija: { k: 'prog', start: 0, kol: 90, red: 0 } },
  { oblik: { k: 'latin', v: ['krug', 'kvadrat', 'trokut'], pomak: 1 }, ispuna: { k: 'konst', v: 'prazno' } },
  { oblik: { k: 'red', v: ['romb', 'krug', 'sestougao'] }, broj: { k: 'kol', v: [1, 2, 3] } },
  { oblik: { k: 'konst', v: 'kvadrat' }, velicina: { k: 'kol', v: [0, 1, 2] }, ispuna: { k: 'red', v: ['prazno', 'sivo', 'puno'] } },
  { oblik: { k: 'latin', v: ['krug', 'trokut', 'kvadrat'], pomak: 1 }, ispuna: { k: 'latin', v: ['puno', 'prazno', 'sivo'], pomak: 2 } },
  { oblik: { k: 'konst', v: 'strelica' }, rotacija: { k: 'prog', start: 0, kol: 45, red: 90 } },
  { oblik: { k: 'latin', v: ['krug', 'kvadrat', 'sestougao'], pomak: 1 }, broj: { k: 'latin', v: [1, 2, 3], pomak: 2 } },
  { oblik: { k: 'red', v: ['trokut', 'romb', 'krug'] }, broj: { k: 'prog', start: 1, kol: 1, red: 1 } },
  { oblik: { k: 'latin', v: ['kvadrat', 'krug', 'trokut'], pomak: 1 }, ispuna: { k: 'latin', v: ['prazno', 'sivo', 'puno'], pomak: 2 }, velicina: { k: 'kol', v: [0, 1, 2] } },
  { oblik: { k: 'konst', v: 'trokut' }, rotacija: { k: 'prog', start: 0, kol: 90, red: 45 }, ispuna: { k: 'latin', v: ['prazno', 'puno', 'pruge'], pomak: 1 } },
  { oblik: { k: 'latin', v: ['sestougao', 'krug', 'romb'], pomak: 1 }, broj: { k: 'latin', v: [1, 2, 3], pomak: 2 }, ispuna: { k: 'red', v: ['prazno', 'sivo', 'puno'] } },
  { oblik: { k: 'konst', v: 'strelica' }, rotacija: { k: 'latin', v: [0, 90, 180], pomak: 1 }, broj: { k: 'kol', v: [1, 2, 3] }, ispuna: { k: 'latin', v: ['puno', 'prazno', 'sivo'], pomak: 2 } },
  { oblik: { k: 'latin', v: ['krug', 'kvadrat', 'trokut'], pomak: 1 }, broj: { k: 'latin', v: [1, 2, 3], pomak: 2 }, velicina: { k: 'red', v: [2, 1, 0] } },
  { oblik: { k: 'konst', v: 'strelica' }, rotacija: { k: 'prog', start: 45, kol: 90, red: 45 }, broj: { k: 'latin', v: [1, 2, 3], pomak: 1 }, ispuna: { k: 'latin', v: ['prazno', 'sivo', 'puno'], pomak: 2 } },
];
export const BROJ_MATRICA = MATRICE_SPEC.length - 1;

const DOMENA: { [A in Atribut]: Figura[A][] } = {
  oblik: ['krug', 'kvadrat', 'trokut', 'romb', 'sestougao', 'strelica'],
  broj: [1, 2, 3, 4, 5],
  ispuna: ['prazno', 'puno', 'sivo', 'pruge'],
  velicina: [0, 1, 2],
  rotacija: [0, 45, 90, 135, 180, 225, 270, 315],
};

export interface Matrica { celije: Figura[]; opcije: Figura[]; tacna: number }

/** 8 poznatih ćelija, 6 ponuđenih odgovora (jedan tačan), uvijek isti za isti zadatak. */
export function matrica(indeks: number): Matrica {
  const spec = MATRICE_SPEC[indeks];
  const sve: Figura[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) sve.push(celija(spec, r, c));
  const tacna = sve[8];
  const kljucTacne = kljucFigure(tacna);
  const r = rng(5000 + indeks);
  const promjenjivi = (Object.keys(spec) as Atribut[]).filter((a) => spec[a]!.k !== 'konst');
  const atributi = promjenjivi.length ? promjenjivi : (['oblik'] as Atribut[]);

  // vrijednosti koje se pojavljuju u matrici su najuvjerljiviji „mamci“
  const uMatrici = (a: Atribut) => [...new Set(sve.map((f) => f[a]))];
  const vidjeni = new Set<string>([kljucTacne]);
  const grupa = (lista: Figura[]) => {
    const out: Figura[] = [];
    for (const f of lista) {
      const k = kljucFigure(f);
      if (!vidjeni.has(k)) { vidjeni.add(k); out.push(f); }
    }
    return izmijesaj(out, r);
  };
  // 1) jedna promjena, vrijednost iz matrice
  const g1 = grupa(atributi.flatMap((a) => uMatrici(a).map((v) => ({ ...tacna, [a]: v }) as Figura)));
  // 2) dvije promjene, vrijednosti iz matrice
  const g2 = grupa(atributi.flatMap((a) => atributi.filter((b) => a < b).flatMap((b) => uMatrici(a).flatMap((va) => uMatrici(b).map((vb) => ({ ...tacna, [a]: va, [b]: vb }) as Figura)))));
  // 3) vrijednosti iz šire domene (npr. drugi oblik ili broj)
  const g3 = grupa(([...atributi, 'oblik', 'broj'] as Atribut[]).flatMap((a) => (DOMENA[a] as unknown[]).map((v) => ({ ...tacna, [a]: v }) as Figura)));
  const mamci = [...g1.slice(0, 3), ...g2.slice(0, 1), ...g3, ...g1.slice(3), ...g2.slice(1)].slice(0, 5);
  const opcije = izmijesaj([tacna, ...mamci], r);
  return { celije: sve.slice(0, 8), opcije, tacna: opcije.findIndex((o) => kljucFigure(o) === kljucTacne) };
}

// ======================= Mentalna rotacija =======================

export type Celije = [number, number][];
/** Hiralni likovi (pentomina F, L, N, P, Y i jedan heksomino): odraz se ne može dobiti okretanjem. */
export const LIKOVI_ROTACIJE: Celije[] = [
  [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
  [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
  [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
  [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
  [[1, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
  [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [1, 2]],
];

function normalizuj(c: Celije): string {
  const mx = Math.min(...c.map((p) => p[0]));
  const my = Math.min(...c.map((p) => p[1]));
  return c.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((p) => p.join(',')).join(';');
}
const okreni90 = (c: Celije): Celije => c.map(([x, y]) => [-y, x]);
const odraz = (c: Celije): Celije => c.map(([x, y]) => [-x, y]);

/** Je li lik hiralan (odraz nije nijedna rotacija originala)? */
export function jeHiralan(c: Celije): boolean {
  const rot: string[] = [];
  let t = c;
  for (let i = 0; i < 4; i++) { rot.push(normalizuj(t)); t = okreni90(t); }
  return !rot.includes(normalizuj(odraz(c)));
}

export interface PokusajRotacije { lik: number; ugao: number; ogledalo: boolean }
export const ROTACIJA_VJEZBA: PokusajRotacije[] = [
  { lik: 0, ugao: 0, ogledalo: false },
  { lik: 1, ugao: 0, ogledalo: true },
  { lik: 3, ugao: 90, ogledalo: false },
  { lik: 4, ugao: 90, ogledalo: true },
];
export const ROTACIJA_POKUSAJI: PokusajRotacije[] = (() => {
  const r = rng(31710);
  const p: PokusajRotacije[] = [];
  const uglovi = [45, 90, 135, 180];
  LIKOVI_ROTACIJE.forEach((_, lik) => uglovi.forEach((ugao, i) => p.push({ lik, ugao: (ugao * (r() < 0.5 ? 1 : -1) + 360) % 360, ogledalo: (lik + i) % 2 === 1 })));
  return izmijesaj(p, r);
})();

// ======================= Povezivanje (Trail Making) =======================

export const POVEZIVANJE_W = 120;
export const POVEZIVANJE_H = 80;
export const POVEZIVANJE_R = 4.3;
export const OZNAKE_A = Array.from({ length: 25 }, (_, i) => String(i + 1));
const SLOVA = ['A', 'B', 'C', 'Č', 'Ć', 'D', 'Dž', 'Đ', 'E', 'F', 'G', 'H'];
export const OZNAKE_B = Array.from({ length: 25 }, (_, i) => (i % 2 === 0 ? String(i / 2 + 1) : SLOVA[(i - 1) / 2]));

export function rasporedKrugova(n: number, seed: number, minRazmak = 11): { x: number; y: number }[] {
  const r = rng(seed);
  for (let pokusaj = 0; pokusaj < 200; pokusaj++) {
    const t: { x: number; y: number }[] = [];
    let k = 0;
    while (t.length < n && k < 20000) {
      k++;
      const p = { x: 7 + r() * (POVEZIVANJE_W - 14), y: 7 + r() * (POVEZIVANJE_H - 14) };
      if (t.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= minRazmak)) t.push(p);
    }
    if (t.length === n) return t.map((p) => ({ x: zaokruzi(p.x, 1), y: zaokruzi(p.y, 1) }));
  }
  throw new Error('Raspored nije moguć');
}
export const RASPORED = {
  vjezbaA: rasporedKrugova(8, 4101, 16),
  a: rasporedKrugova(25, 4102),
  vjezbaB: rasporedKrugova(8, 4103, 16),
  b: rasporedKrugova(25, 4104),
};

export function omjerBA(a: number, b: number): number {
  return a > 0 ? zaokruzi(b / a, 2) : 0;
}

// ======================= Stroop =======================

export const BOJE_STROOP = [
  { id: 0, rijec: 'CRVENA', boja: '#f05252', taster: '1' },
  { id: 1, rijec: 'PLAVA', boja: '#4b8df8', taster: '2' },
  { id: 2, rijec: 'ZELENA', boja: '#34c77b', taster: '3' },
  { id: 3, rijec: 'ŽUTA', boja: '#facc15', taster: '4' },
] as const;
export type VrstaStroop = 'neutralno' | 'podudarno' | 'nepodudarno';
export interface PokusajStroop { rijec: number | null; boja: number; vrsta: VrstaStroop }

function nizStroop(n: number, seed: number, mjesovito: boolean): PokusajStroop[] {
  const r = rng(seed);
  const p: PokusajStroop[] = [];
  for (let i = 0; i < n; i++) {
    const boja = i % 4;
    if (!mjesovito) p.push({ rijec: null, boja, vrsta: 'neutralno' });
    else if (i % 2 === 0) p.push({ rijec: boja, boja, vrsta: 'podudarno' });
    else p.push({ rijec: (boja + 1 + Math.floor(i / 8) % 3) % 4, boja, vrsta: 'nepodudarno' });
  }
  // izbjegni istu boju tri puta zaredom
  for (let k = 0; k < 50; k++) {
    const m = izmijesaj(p, r);
    if (m.every((x, i) => i < 2 || !(x.boja === m[i - 1].boja && x.boja === m[i - 2].boja))) return m;
  }
  return izmijesaj(p, r);
}
export const STROOP = {
  vjezba: nizStroop(8, 7700, true),
  neutralno: nizStroop(24, 7701, false),
  mjesovito: nizStroop(48, 7702, true),
};

export interface OdgovorStroop { vrsta: VrstaStroop; tacno: boolean; rt: number }
export function rezultatStroop(o: OdgovorStroop[]): { tac: number; rtn: number; rtk: number; rti: number; uk: number } {
  const rt = (v: VrstaStroop) => zaokruzi(prosjek(o.filter((x) => x.vrsta === v && x.tacno && x.rt >= 200).map((x) => x.rt)));
  const rtk = rt('podudarno');
  const rti = rt('nepodudarno');
  return { tac: o.length ? zaokruzi((o.filter((x) => x.tacno).length / o.length) * 100) : 0, rtn: rt('neutralno'), rtk, rti, uk: rti && rtk ? rti - rtk : 0 };
}
/** Vrijednosti za spremanje: prosjek 0 znači „nema valjanih odgovora“ i ne sprema se (prikazuje se kao –). */
export function vrijednostiStroop(r: ReturnType<typeof rezultatStroop>): Record<string, number> {
  const v: Record<string, number> = { tac: r.tac };
  if (r.rtn) v.rtn = r.rtn;
  if (r.rtk) v.rtk = r.rtk;
  if (r.rti) v.rti = r.rti;
  if (r.rtk && r.rti) v.uk = r.uk;
  return v;
}

// ======================= Šifriranje simbola =======================

/** Originalni simboli (SVG putanje u kvadratu 24 × 24) za cifre 1–9. */
export const SIMBOLI: string[] = [
  'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M12 11v2',
  'M12 4v16M4 12h16',
  'M12 4L20 19H4Z',
  'M8 4v16M16 4v16',
  'M4 5L12 19L20 5',
  'M5 5h14v14H5ZM5 19L19 5',
  'M4 9h16M4 15h16',
  'M12 5v14M5 19h14',
  'M5 19V12a7 7 0 0 1 14 0v7',
];
export const SIFRIRANJE_SEKUNDE = 90;
export const SIFRIRANJE_VJEZBA = [3, 7, 1, 5, 9, 2];
export const SIFRIRANJE_NIZ: number[] = (() => {
  const r = rng(9090);
  const n: number[] = [];
  while (n.length < 240) {
    const x = 1 + Math.floor(r() * 9);
    if (x !== n[n.length - 1]) n.push(x);
  }
  return n;
})();

// ======================= Verbalna fluentnost =======================

export interface Fluentnost { tacne: number[]; ponavljanja: number; greske: number }
/** Broj tačnih riječi po intervalima od 15 s (vremena u ms od početka). */
export function poIntervalima(vremena: number[], trajanje = 60000, korak = 15000): number[] {
  const n = Math.ceil(trajanje / korak);
  const out = Array<number>(n).fill(0);
  for (const t of vremena) out[Math.min(n - 1, Math.floor(t / korak))]++;
  return out;
}

// ======================= Poređenje s drugim učenicima =======================

/** Percentilni rang: koliki dio drugih rezultata je lošiji (polovina jednakih se računa). */
export function percentilniRang(vrijednost: number, drugi: number[], smjer: 'vise' | 'manje'): number {
  if (!drugi.length) return NaN;
  const losiji = drugi.filter((d) => (smjer === 'vise' ? d < vrijednost : d > vrijednost)).length;
  const isti = drugi.filter((d) => d === vrijednost).length;
  return Math.round(((losiji + isti / 2) / drugi.length) * 100);
}

/** Razred kao broj („8-1“ → 8). */
export function nivoRazreda(razred: string): number | null {
  const m = /^\s*(\d{1,2})/.exec(razred ?? '');
  return m ? Number(m[1]) : null;
}

// ======================= Standardni rezultati =======================

/** Kumulativna normalna raspodjela (Abramowitz i Stegun 7.1.26, greška < 1,5·10⁻⁷). */
export function normalnaKDF(z: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}
/** Inverzna normalna (bisekcija – dovoljno precizno za psihometriju). */
export function normalnaInverz(p: number): number {
  const q = Math.min(Math.max(p, 1e-6), 1 - 1e-6);
  let lo = -6;
  let hi = 6;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (normalnaKDF(m) < q) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
/** Percentil iz standardnog rezultata (npr. IQ 115 → 84). */
export function percentilIz(v: number, sr = 100, sd = 15): number {
  const p = normalnaKDF((v - sr) / sd) * 100;
  return p < 1 ? zaokruzi(p, 1) : p > 99 ? zaokruzi(p, 1) : Math.round(p);
}
export function standardniIzPercentila(p: number, sr = 100, sd = 15): number {
  return Math.round(sr + sd * normalnaInverz(p / 100));
}

export interface AnalizaProfila {
  prosjek: number;
  raspon: number;
  stavke: { id: string; vrijednost: number; razlika: number; oznaka: 'snaga' | 'slabost' | '' }[];
  ukupniUpitan: boolean;
}
/** Jake i slabe strane: razlika od prosjeka indeksa ≥ prag (15 = 1 SD); raspon ≥ 23 (1,5 SD) → ukupni IQ tumačiti oprezno. */
export function analizaProfila(vrijednosti: { id: string; vrijednost: number }[], prag = 15): AnalizaProfila | null {
  if (vrijednosti.length < 3) return null;
  const pr = prosjek(vrijednosti.map((v) => v.vrijednost));
  const raspon = Math.max(...vrijednosti.map((v) => v.vrijednost)) - Math.min(...vrijednosti.map((v) => v.vrijednost));
  return {
    prosjek: zaokruzi(pr, 1),
    raspon,
    stavke: vrijednosti.map((v) => {
      const razlika = zaokruzi(v.vrijednost - pr, 1);
      return { ...v, razlika, oznaka: razlika >= prag ? 'snaga' : razlika <= -prag ? 'slabost' : '' };
    }),
    ukupniUpitan: raspon >= 23,
  };
}
