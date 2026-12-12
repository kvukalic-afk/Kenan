import { describe, expect, it } from 'vitest';
import {
  analizaProfila, BROJ_MATRICA, CORSI_KOCKA, CORSI_KOCKE, jeHiralan, kljucFigure, LIKOVI_ROTACIJE, matrica, MATRICE_SPEC, celija, NIZOVI_CIFARA, NIZOVI_CORSI,
  nivoRazreda, normalnaKDF, OZNAKE_B, omjerBA, percentilIz, percentilniRang, poIntervalima, prekiniRaspon, RASPORED, rezultatRaspona, rezultatStroop,
  ROTACIJA_POKUSAJI, SIFRIRANJE_NIZ, standardniIzPercentila, STROOP,
} from '../src/lib/zadaci';
import { bodovanje, instrument, INSTRUMENTI, opisPrimjene } from '../src/lib/instrumenti';
import { rezultatStroop as rezS, vrijednostiStroop } from '../src/lib/zadaci';

describe('raspon cifara i Corsi', () => {
  it('nizovi su fiksni, bez ponavljanja i bez susjednih cifara', () => {
    expect(NIZOVI_CIFARA.naprijed).toHaveLength(16);
    expect(NIZOVI_CIFARA.nazad).toHaveLength(14);
    for (const p of [...NIZOVI_CIFARA.naprijed, ...NIZOVI_CIFARA.nazad]) {
      expect(p.niz).toHaveLength(p.duzina);
      expect(new Set(p.niz).size).toBe(p.duzina);
      p.niz.forEach((x, i) => i > 0 && expect(Math.abs(x - p.niz[i - 1])).not.toBe(1));
    }
    expect(NIZOVI_CORSI.naprijed).toHaveLength(16);
    for (const p of NIZOVI_CORSI.naprijed) expect(new Set(p.niz).size).toBe(p.duzina);
  });
  it('kocke se ne preklapaju', () => {
    for (let i = 0; i < CORSI_KOCKE.length; i++) for (let j = i + 1; j < CORSI_KOCKE.length; j++) {
      const a = CORSI_KOCKE[i];
      const b = CORSI_KOCKE[j];
      expect(Math.abs(a.x - b.x) >= CORSI_KOCKA || Math.abs(a.y - b.y) >= CORSI_KOCKA).toBe(true);
    }
  });
  it('bodovanje i pravilo prekida', () => {
    const ishodi = [
      { smjer: 'naprijed' as const, duzina: 2, tacno: true }, { smjer: 'naprijed' as const, duzina: 2, tacno: true },
      { smjer: 'naprijed' as const, duzina: 3, tacno: false }, { smjer: 'naprijed' as const, duzina: 3, tacno: true },
      { smjer: 'naprijed' as const, duzina: 4, tacno: false }, { smjer: 'naprijed' as const, duzina: 4, tacno: false },
      { smjer: 'nazad' as const, duzina: 2, tacno: true }, { smjer: 'nazad' as const, duzina: 2, tacno: false },
    ];
    expect(prekiniRaspon(ishodi, 'naprijed', 4)).toBe(true);
    expect(prekiniRaspon(ishodi, 'naprijed', 3)).toBe(false);
    expect(rezultatRaspona(ishodi)).toEqual({ nap: 3, naz: 2, uk: 4 });
  });
});

describe('matrice', () => {
  it('svaka matrica ima 6 različitih ponuda i tačno jedan tačan odgovor', () => {
    expect(BROJ_MATRICA).toBe(16);
    for (let i = 0; i < MATRICE_SPEC.length; i++) {
      const m = matrica(i);
      expect(m.celije).toHaveLength(8);
      expect(m.opcije).toHaveLength(6);
      const kljucevi = m.opcije.map(kljucFigure);
      expect(new Set(kljucevi).size).toBe(6);
      const tacna = kljucFigure(celija(MATRICE_SPEC[i], 2, 2));
      expect(kljucevi.filter((k) => k === tacna)).toHaveLength(1);
      expect(m.tacna).toBe(kljucevi.indexOf(tacna));
      expect(matrica(i)).toEqual(m); // uvijek isto
    }
  });
  it('okretanje trokuta za 120° je isti izgled', () => {
    expect(kljucFigure({ oblik: 'trokut', broj: 1, ispuna: 'puno', velicina: 1, rotacija: 120 })).toBe(kljucFigure({ oblik: 'trokut', broj: 1, ispuna: 'puno', velicina: 1, rotacija: 0 }));
    expect(kljucFigure({ oblik: 'strelica', broj: 1, ispuna: 'puno', velicina: 1, rotacija: 90 })).not.toBe(kljucFigure({ oblik: 'strelica', broj: 1, ispuna: 'puno', velicina: 1, rotacija: 0 }));
  });
});

describe('rotacija, povezivanje, Stroop, šifriranje', () => {
  it('svi likovi za rotaciju su hiralni', () => {
    for (const l of LIKOVI_ROTACIJE) expect(jeHiralan(l)).toBe(true);
    expect(jeHiralan([[0, 0], [1, 0], [0, 1], [1, 1]])).toBe(false);
    expect(ROTACIJA_POKUSAJI).toHaveLength(24);
    expect(ROTACIJA_POKUSAJI.filter((p) => p.ogledalo)).toHaveLength(12);
  });
  it('krugovi se ne preklapaju i dio B ide po abecedi', () => {
    for (const r of [RASPORED.a, RASPORED.b]) {
      expect(r).toHaveLength(25);
      for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) expect(Math.hypot(r[i].x - r[j].x, r[i].y - r[j].y)).toBeGreaterThanOrEqual(10.8);
    }
    expect(OZNAKE_B.slice(0, 10)).toEqual(['1', 'A', '2', 'B', '3', 'C', '4', 'Č', '5', 'Ć']);
    expect(OZNAKE_B[24]).toBe('13');
    expect(omjerBA(40, 100)).toBe(2.5);
  });
  it('Stroop: pola podudarnih, nepodudarne riječi se razlikuju od boje', () => {
    const m = STROOP.mjesovito;
    expect(m.filter((p) => p.vrsta === 'podudarno')).toHaveLength(24);
    for (const p of m) {
      if (p.vrsta === 'podudarno') expect(p.rijec).toBe(p.boja);
      else expect(p.rijec).not.toBe(p.boja);
    }
    const r = rezultatStroop([
      { vrsta: 'podudarno', tacno: true, rt: 600 }, { vrsta: 'podudarno', tacno: true, rt: 700 },
      { vrsta: 'nepodudarno', tacno: true, rt: 900 }, { vrsta: 'nepodudarno', tacno: false, rt: 400 },
    ]);
    expect(r).toEqual({ tac: 75, rtn: 0, rtk: 650, rti: 900, uk: 250 });
  });
  it('šifriranje: nema iste cifre zaredom', () => {
    SIFRIRANJE_NIZ.forEach((x, i) => i > 0 && expect(x).not.toBe(SIFRIRANJE_NIZ[i - 1]));
  });
  it('fluentnost po intervalima od 15 s', () => {
    expect(poIntervalima([1000, 5000, 16000, 59000, 61000])).toEqual([2, 1, 0, 2]);
  });
});

describe('standardni rezultati i poređenje', () => {
  it('percentili iz normalne raspodjele', () => {
    expect(normalnaKDF(0)).toBeCloseTo(0.5, 6);
    expect(percentilIz(115)).toBe(84);
    expect(percentilIz(70)).toBe(2);
    expect(percentilIz(130)).toBe(98);
    expect(standardniIzPercentila(50)).toBe(100);
    expect(standardniIzPercentila(84)).toBe(115);
  });
  it('profil indeksa: snage, slabosti i raspon', () => {
    const a = analizaProfila([{ id: 'vci', vrijednost: 110 }, { id: 'vsi', vrijednost: 100 }, { id: 'fri', vrijednost: 105 }, { id: 'wmi', vrijednost: 80 }, { id: 'psi', vrijednost: 105 }])!;
    expect(a.prosjek).toBe(100);
    expect(a.stavke.find((s) => s.id === 'wmi')!.oznaka).toBe('slabost');
    expect(a.ukupniUpitan).toBe(true);
    expect(analizaProfila([{ id: 'a', vrijednost: 100 }, { id: 'b', vrijednost: 100 }])).toBeNull();
  });
  it('percentilni rang i razred', () => {
    expect(percentilniRang(10, [5, 8, 10, 12], 'vise')).toBe(63);
    expect(percentilniRang(30, [40, 50, 20], 'manje')).toBe(67);
    expect(nivoRazreda('8-1')).toBe(8);
    expect(nivoRazreda('')).toBeNull();
  });
});

describe('novi instrumenti: kognitivni, EI, socijalna inteligencija', () => {
  it('su u katalogu s ispravnim stavkama', () => {
    for (const id of ['wisc5', 'wisc4', 'raven', 'kalkulator', 'matrice', 'rasponcifara', 'corsi', 'rotacija', 'povezivanje', 'stroop', 'sifriranje', 'fluentnost', 'sseit', 'tsis', 'emocije', 'teorijauma']) {
      expect(instrument(id), id).toBeTruthy();
    }
    expect(new Set(INSTRUMENTI.map((i) => i.id)).size).toBe(INSTRUMENTI.length);
    expect(instrument('sseit')!.stavke!.dijete).toHaveLength(33);
    expect(instrument('tsis')!.stavke!.dijete).toHaveLength(21);
    expect(instrument('emocije')!.stavke!.dijete).toHaveLength(11);
    expect(instrument('teorijauma')!.stavke!.dijete).toHaveLength(10);
    const sviTsis = instrument('tsis')!.skale.flatMap((s) => s.stavke ?? []).sort((a, b) => a - b);
    expect(sviTsis).toEqual(Array.from({ length: 21 }, (_, i) => i + 1));
  });
  it('SSEIT: obrnuto bodovanje 5, 28, 33', () => {
    const ins = instrument('sseit')!;
    const odg = Object.fromEntries(Array.from({ length: 33 }, (_, i) => [String(i + 1), 5]));
    expect(bodovanje(ins, 'dijete', odg).skale[0].vrijednost).toBe(30 * 5 + 3 * 1);
  });
  it('TSIS: podskale i obrnute stavke (1–7)', () => {
    const ins = instrument('tsis')!;
    const odg = Object.fromEntries(Array.from({ length: 21 }, (_, i) => [String(i + 1), 7]));
    const r = bodovanje(ins, 'dijete', odg);
    expect(r.skale.find((s) => s.id === 'sip')!.vrijednost).toBe(49);
    expect(r.skale.find((s) => s.id === 'sa')!.vrijednost).toBe(7);
    expect(r.skale.find((s) => s.id === 'ss')!.vrijednost).toBe(3 * 7 + 4 * 1);
  });
  it('WISC i Raven: kategorije iz upisanih indeksa', () => {
    const w = bodovanje(instrument('wisc5')!, 'dijete', { 's:uk': 85, 's:wmi': 68 });
    expect(w.skale.find((s) => s.id === 'uk')!.opis).toBe('Nisko prosječno (80–89)');
    expect(w.skale.find((s) => s.id === 'wmi')!.nivo).toBe('povisen');
    const r = bodovanje(instrument('raven')!, 'dijete', { 's:uk': 25 });
    expect(r.skale.find((s) => s.id === 'uk')!.opis).toMatch(/Stepen IV/);
    expect(bodovanje(instrument('raven')!, 'dijete', { 's:uk': 26 }).skale.find((s) => s.id === 'uk')!.opis).toMatch(/Stepen III/);
  });
});

describe('spremanje i opis primjene', () => {
  it('Stroop bez valjanih vremena ne sprema 0 ms', () => {
    const v = vrijednostiStroop(rezS([{ vrsta: 'neutralno', tacno: true, rt: 120 }, { vrsta: 'nepodudarno', tacno: true, rt: 700 }]));
    expect(v).toEqual({ tac: 100, rti: 700 });
    const r = bodovanje(instrument('stroop')!, 'dijete', Object.fromEntries(Object.entries(v).map(([k, x]) => [`s:${k}`, x])));
    expect(r.skale.find((s) => s.id === 'uk')!.vrijednost).toBeNull();
  });
  it('zadaci i prepisani testovi nemaju „samoprocjenu“ kao informanta', () => {
    expect(opisPrimjene(instrument('matrice'), 'dijete')).toMatch(/računaru/);
    expect(opisPrimjene(instrument('wisc5'), 'dijete')).toMatch(/zapisnika/);
    expect(opisPrimjene(instrument('teorijauma'), 'dijete')).toMatch(/pričama/);
    expect(opisPrimjene(instrument('sseit'), 'dijete')).toMatch(/Učenik/);
  });
});
