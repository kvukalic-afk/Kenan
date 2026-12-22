import { describe, expect, it } from 'vitest';
import { bodovanje, brziUnos, brojStavki, hollandKod, instrument, INSTRUMENTI, najvisiNivo, nizOdgovora, obradiSociometriju, OBLASTI, rasponSkale } from '../src/lib/instrumenti';

const sve = (n: number, v: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [String(i + 1), v]));

describe('definicije instrumenata', () => {
  it('ima 44 instrumenta s jedinstvenim ID-om i poznatom oblašću', () => {
    expect(INSTRUMENTI).toHaveLength(44);
    expect(new Set(INSTRUMENTI.map((i) => i.id)).size).toBe(44);
    for (const i of INSTRUMENTI) expect(OBLASTI).toContain(i.oblast);
  });

  it('skale pokrivaju samo postojeća pitanja i svaki informant ima pitanja', () => {
    for (const ins of INSTRUMENTI) {
      const n = brojStavki(ins);
      for (const sk of ins.skale) for (const b of sk.stavke ?? []) expect(b, `${ins.id}/${sk.id}`).toBeLessThanOrEqual(n);
      if (ins.nacin === 'u-appu') {
        for (const inf of ins.informanti) expect(ins.stavke?.[inf]?.length, `${ins.id}/${inf}`).toBe(ins.brojPitanja);
      }
    }
  });

  it('SCARED podskale dijele svih 41 pitanje bez preklapanja', () => {
    const s = instrument('scared')!;
    const sve41 = s.skale.filter((x) => x.id !== 'uk').flatMap((x) => x.stavke!);
    expect(sve41).toHaveLength(41);
    expect(new Set(sve41).size).toBe(41);
  });

  it('PSC-17 podskale pokrivaju 17 pitanja', () => {
    const p = instrument('psc17')!;
    const st = p.skale.filter((x) => x.id !== 'uk').flatMap((x) => x.stavke!);
    expect(new Set(st).size).toBe(17);
  });
});

describe('bodovanje', () => {
  it('PSC-17: granice podskala', () => {
    const p = instrument('psc17')!;
    const odg = sve(17, 0);
    for (const b of [2, 6, 9, 11, 15]) odg[String(b)] = 1; // emocionalne = 5
    const r = bodovanje(p, 'roditelj', odg);
    expect(r.skale.find((s) => s.id === 'int')).toMatchObject({ vrijednost: 5, nivo: 'povisen' });
    expect(r.skale.find((s) => s.id === 'paz')).toMatchObject({ vrijednost: 0, nivo: 'uredno' });
    expect(r.skale.find((s) => s.id === 'uk')).toMatchObject({ vrijednost: 5, nivo: 'uredno' });
  });

  it('Rosenberg: obrnuto bodovanje', () => {
    const r = instrument('rses')!;
    // svi „Potpuno se slažem“ (3): pozitivne 5×3 = 15, obrnute 5×0 = 0
    expect(bodovanje(r, 'dijete', sve(10, 3)).skale[0].vrijednost).toBe(15);
    // idealan odgovor: pozitivne 3, negativne 0 → 30
    const idealno = sve(10, 3);
    for (const b of [2, 5, 6, 8, 9]) idealno[String(b)] = 0;
    expect(bodovanje(r, 'dijete', idealno).skale[0]).toMatchObject({ vrijednost: 30, nivo: 'uredno' });
    expect(bodovanje(r, 'dijete', sve(10, 0)).skale[0].vrijednost).toBe(15);
  });

  it('PHQ-A: pitanje 9 i dodatna pitanja daju hitno upozorenje', () => {
    const p = instrument('phqa')!;
    const odg = sve(9, 0);
    expect(bodovanje(p, 'dijete', odg).upozorenja).toHaveLength(0);
    odg['9'] = 1;
    const r = bodovanje(p, 'dijete', odg);
    expect(r.upozorenja[0].nivo).toBe('alarm');
    expect(najvisiNivo(r)).toBe('alarm');
    const r2 = bodovanje(p, 'dijete', { ...sve(9, 0), 'd:misli': 1 });
    expect(r2.upozorenja.some((u) => u.nivo === 'alarm')).toBe(true);
  });

  it('SNAP-IV: prosjek i različite granice za nastavnika i roditelja', () => {
    const s = instrument('snap4')!;
    const odg = sve(26, 0);
    for (let i = 1; i <= 9; i++) odg[String(i)] = 2; // prosjek 2
    const nast = bodovanje(s, 'nastavnik', odg).skale.find((x) => x.id === 'paz')!;
    const rod = bodovanje(s, 'roditelj', odg).skale.find((x) => x.id === 'paz')!;
    expect(nast).toMatchObject({ vrijednost: 2, nivo: 'uredno' });
    expect(rod).toMatchObject({ vrijednost: 2, nivo: 'povisen' });
  });

  it('SDQ: unos podskala, ukupno i obrnuta prosocijalna skala', () => {
    const s = instrument('sdq')!;
    const r = bodovanje(s, 'nastavnik', { 's:emo': 5, 's:pon': 3, 's:hip': 7, 's:vrs': 1, 's:pro': 4 });
    expect(r.skale.find((x) => x.id === 'uk')).toMatchObject({ vrijednost: 16, nivo: 'povisen' });
    expect(r.skale.find((x) => x.id === 'pro')).toMatchObject({ nivo: 'povisen' });
    expect(r.skale.find((x) => x.id === 'emo')).toMatchObject({ nivo: 'granicno' });
    const rod = bodovanje(s, 'roditelj', { 's:emo': 5, 's:pon': 3, 's:hip': 7, 's:vrs': 1, 's:pro': 8 });
    expect(rod.skale.find((x) => x.id === 'emo')).toMatchObject({ nivo: 'povisen' });
    expect(rod.skale.find((x) => x.id === 'pro')).toMatchObject({ nivo: 'uredno' });
  });

  it('nepotpun upitnik nema procjenu', () => {
    const g = instrument('gad7')!;
    const r = bodovanje(g, 'dijete', { '1': 3, '2': 3, '3': 3, '4': 3 });
    expect(r.skale[0]).toMatchObject({ vrijednost: 12, nivo: 'info' });
    expect(r.skale[0].opis).toMatch(/Nepotpuno/);
  });

  it('SCARED: granica ukupnog skora i podskale panike', () => {
    const s = instrument('scared')!;
    const odg = sve(41, 0);
    for (const b of [1, 6, 9, 12, 15, 18, 19]) odg[String(b)] = 1;
    const r = bodovanje(s, 'dijete', odg);
    expect(r.skale.find((x) => x.id === 'pan')).toMatchObject({ vrijednost: 7, nivo: 'povisen' });
    expect(r.skale.find((x) => x.id === 'uk')).toMatchObject({ vrijednost: 7, nivo: 'uredno' });
  });

  it('brzi unos s papira odbacuje nedozvoljene cifre (CRIES 0-1-3-5)', () => {
    const c = instrument('cries8')!;
    const { odgovori, greske } = brziUnos(c, '0 1 3 5, 2 5 5 3');
    expect(odgovori).toEqual({ '1': 0, '2': 1, '3': 3, '4': 5, '6': 5, '7': 5, '8': 3 });
    expect(greske).toEqual([5]);
    expect(bodovanje(c, 'dijete', { ...odgovori, '5': 5 }).skale[0]).toMatchObject({ vrijednost: 27, nivo: 'povisen' });
  });
});

describe('sociometrija', () => {
  it('broji primljene izbore, uzajamne parove i djecu bez izbora', () => {
    const r = obradiSociometriju(['A', 'B', 'C', 'D', 'E'], {
      A: ['B', 'C'], B: ['A', 'C'], C: ['A', 'B'], D: ['A', 'X', 'D'], E: [],
    }, ['E']);
    const red = (s: string) => r.redovi.find((x) => x.sifra === s)!;
    expect(red('A')).toMatchObject({ primio: 3, uzajamni: 2, dao: 2 });
    expect(red('D')).toMatchObject({ primio: 0, dao: 1, status: 'Bez ijednog izbora' });
    expect(red('E').odsutan).toBe(true);
    expect(r.parovi).toHaveLength(3);
    expect(r.bezIzbora).toEqual(['D', 'E']);
    expect(r.ukupnoIzbora).toBe(7);
  });
});

describe('instrumenti za ličnost, karijeru i učenje', () => {
  it('samostalni instrumenti imaju opis profila za svaku skalu', () => {
    const sam = INSTRUMENTI.filter((i) => i.samostalno);
    expect(sam.map((i) => i.id).sort()).toEqual(['gse', 'ipip50', 'kotac', 'navike', 'riasec', 'sel', 'smds', 'sseit', 'tsis', 'vrijednosti']);
    for (const i of sam) for (const s of i.skale) expect(i.profil?.[s.id], `${i.id}/${s.id}`).toBeTruthy();
  });

  it('IPIP-50: pet skala po 10 pitanja, obrnuto bodovanje daje prosjek 1–5', () => {
    const p = instrument('ipip50')!;
    const sveSt = p.skale.flatMap((s) => s.stavke!);
    expect(new Set(sveSt).size).toBe(50);
    const r = bodovanje(p, 'dijete', sve(50, 5));
    // pola pozitivnih (5) i pola obrnutih (1) kod društvenosti → 3
    expect(r.skale.find((s) => s.id === 'E')!.vrijednost).toBe(3);
    const idealno: Record<string, number> = {};
    for (let i = 1; i <= 50; i++) idealno[String(i)] = p.obrnute!.includes(i) ? 1 : 5;
    for (const s of bodovanje(p, 'dijete', idealno).skale) expect(s).toMatchObject({ vrijednost: 5, opis: 'Izraženo' });
  });

  it('RIASEC: Hollandov kod od tri najizraženija tipa', () => {
    const r = instrument('riasec')!;
    const odg = sve(48, 0);
    for (const b of [4, 10, 16, 22, 28, 34, 40, 46]) odg[String(b)] = 2; // S = 16
    for (const b of [3, 9, 15, 21]) odg[String(b)] = 2; // A = 8
    for (const b of [5, 11]) odg[String(b)] = 2; // E = 4
    const rez = bodovanje(r, 'dijete', odg);
    expect(hollandKod(rez)).toBe('SAE');
    expect(rasponSkale(r, r.skale[0])).toEqual({ min: 0, max: 16 });
  });

  it('navike učenja: obrnuta pitanja i savjet za slabije područje', () => {
    const n = instrument('navike')!;
    const r = bodovanje(n, 'dijete', sve(20, 0));
    // planiranje: 1, 11, 16 = 0, 6 obrnuto = 3 → 3 → „vrijedi raditi“
    expect(r.skale.find((s) => s.id === 'plan')).toMatchObject({ vrijednost: 3, nivo: 'granicno' });
  });

  it('brzi unos prepoznaje red „ODGOVORI:“ iz e-maila', () => {
    const s = instrument('sel')!;
    const mail = 'Učenik: Test, razred 9-1\nDatum: 28.11.2026\nODGOVORI: 12341 23412 34123\nKraj';
    const { odgovori } = brziUnos(s, mail);
    expect(Object.keys(odgovori)).toHaveLength(15);
    expect(odgovori['1']).toBe(1);
    expect(nizOdgovora(s, odgovori)).toBe('1234123412 34123');
  });
});

describe('novi instrumenti (WHO-5, PSS-10, GSE, MPVS, SMD, AQ-10)', () => {
  it('WHO-5: zbir i granice niske dobrobiti', () => {
    const w = instrument('who5')!;
    expect(bodovanje(w, 'dijete', sve(5, 1)).skale[0]).toMatchObject({ vrijednost: 5, nivo: 'povisen' });
    expect(bodovanje(w, 'dijete', sve(5, 2)).skale[0]).toMatchObject({ vrijednost: 10, nivo: 'granicno' });
    expect(bodovanje(w, 'dijete', sve(5, 3)).skale[0]).toMatchObject({ vrijednost: 15, nivo: 'uredno' });
  });

  it('PSS-10: pitanja 4, 5, 7 i 8 se boduju obrnuto', () => {
    const p = instrument('pss10')!;
    // sve „vrlo često“ (4): 6 direktnih × 4 + 4 obrnuta × 0 = 24
    expect(bodovanje(p, 'dijete', sve(10, 4)).skale[0]).toMatchObject({ vrijednost: 24, nivo: 'granicno' });
    const visok = { ...sve(10, 4), 4: 0, 5: 0, 7: 0, 8: 0 };
    expect(bodovanje(p, 'dijete', visok).skale[0]).toMatchObject({ vrijednost: 40, nivo: 'povisen' });
    expect(bodovanje(p, 'dijete', { ...sve(10, 0), 4: 4, 5: 4, 7: 4, 8: 4 }).skale[0]).toMatchObject({ vrijednost: 0, nivo: 'uredno' });
  });

  it('GSE: zbir 10–40', () => {
    const g = instrument('gse')!;
    expect(bodovanje(g, 'dijete', sve(10, 1)).skale[0].vrijednost).toBe(10);
    expect(bodovanje(g, 'dijete', sve(10, 4)).skale[0]).toMatchObject({ vrijednost: 40, nivo: 'uredno' });
    expect(bodovanje(g, 'dijete', sve(10, 3)).skale[0]).toMatchObject({ vrijednost: 30, nivo: 'info' });
  });

  it('MPVS: četiri podskale po 4 pitanja, ukupno i alarm za fizički napad', () => {
    const m = instrument('mpvs')!;
    const pod = m.skale.filter((x) => x.stavke).flatMap((x) => x.stavke!);
    expect(new Set(pod).size).toBe(16);
    const r = bodovanje(m, 'dijete', { ...sve(16, 0), 6: 2 });
    expect(r.skale.find((x) => x.id === 'verb')).toMatchObject({ vrijednost: 2, nivo: 'povisen' });
    expect(r.skale.find((x) => x.id === 'uk')).toMatchObject({ vrijednost: 2, nivo: 'granicno' });
    expect(r.upozorenja).toHaveLength(0);
    expect(bodovanje(m, 'dijete', { ...sve(16, 0), 4: 1 }).upozorenja[0].nivo).toBe('alarm');
    expect(rasponSkale(m, m.skale.find((x) => x.id === 'uk')!)).toEqual({ min: 0, max: 32 });
  });

  it('SMD skala: 5 ili više „Da“ je problematična upotreba', () => {
    const s = instrument('smds')!;
    expect(bodovanje(s, 'dijete', { ...sve(9, 0), 1: 1, 2: 1, 3: 1, 4: 1 }).skale[0]).toMatchObject({ vrijednost: 4, nivo: 'granicno' });
    expect(bodovanje(s, 'dijete', { ...sve(9, 0), 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }).skale[0]).toMatchObject({ vrijednost: 5, nivo: 'povisen' });
  });

  it('AQ-10 dijete: „slažem se“ boduje samo pitanja 1, 5, 7 i 10, ostala „ne slažem se“', () => {
    const a = instrument('aq10dijete')!;
    // sve „potpuno se slažem“ (1) → samo 4 boda
    expect(bodovanje(a, 'roditelj', sve(10, 1)).skale[0]).toMatchObject({ vrijednost: 4, nivo: 'uredno' });
    // sve „uopšte se ne slažem“ (4) → 6 bodova → upućivanje
    expect(bodovanje(a, 'roditelj', sve(10, 4)).skale[0]).toMatchObject({ vrijednost: 6, nivo: 'povisen' });
    // najviši rezultat: slaže se na 1,5,7,10, ne slaže na ostalima
    const max = { ...sve(10, 3), 1: 2, 5: 2, 7: 2, 10: 2 };
    expect(bodovanje(a, 'roditelj', max).skale[0].vrijednost).toBe(10);
    expect(rasponSkale(a, a.skale[0])).toEqual({ min: 0, max: 10 });
  });

  it('AQ-10 adolescent: „slažem se“ boduje pitanja 1, 5, 8 i 10', () => {
    const a = instrument('aq10adolescent')!;
    const max = { ...sve(10, 4), 1: 1, 5: 1, 8: 1, 10: 1 };
    expect(bodovanje(a, 'roditelj', max).skale[0]).toMatchObject({ vrijednost: 10, nivo: 'povisen' });
    expect(bodovanje(a, 'roditelj', { ...sve(10, 1), 7: 4 }).skale[0].vrijednost).toBe(5);
  });

  it('brzi unos s papira radi i za nove instrumente', () => {
    const a = instrument('aq10dijete')!;
    const { odgovori, greske } = brziUnos(a, '1234 1234 12');
    expect(greske).toHaveLength(0);
    expect(Object.keys(odgovori)).toHaveLength(10);
  });
});

describe('Kotač mog života', () => {
  const ins = instrument('kotac')!;
  it('boduje 8 oblasti 0–10 i prosjek', () => {
    const odg = Object.fromEntries([7, 5, 8, 2, 6, 9, 3, 10].map((v, i) => [String(i + 1), v]));
    const rez = bodovanje(ins, 'dijete', odg);
    expect(rez.skale.find((s) => s.id === 'osjecanja')?.vrijednost).toBe(2);
    expect(rez.skale.find((s) => s.id === 'osjecanja')?.nivo).toBe('povisen');
    expect(rez.skale.find((s) => s.id === 'buducnost')?.nivo).toBe('uredno');
    expect(rez.skale.find((s) => s.id === 'uk')?.vrijednost).toBe(6.25);
    // niska ocjena „Kako se osjećam“ i „Sigurnost“ daje upozorenje
    expect(rez.upozorenja.map((u) => u.poruka.slice(0, 10))).toEqual(['Pitanje 4:', 'Pitanje 7:']);
    expect(rez.upozorenja.every((u) => u.nivo === 'povisen')).toBe(true);
  });
  it('brzi unos prima dvocifrene odgovore odvojene razmakom', () => {
    const { odgovori, greske } = brziUnos(ins, '7 5 8 10, 6 9 4 10');
    expect(odgovori['4']).toBe(10);
    expect(odgovori['8']).toBe(10);
    expect(greske).toEqual([]);
    expect(nizOdgovora(ins, odgovori)).toBe('7 5 8 10 6 9 4 10');
  });
  it('bez upozorenja kad su oblasti iznad 3', () => {
    const odg = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [String(i + 1), 5]));
    expect(bodovanje(ins, 'dijete', odg).upozorenja).toEqual([]);
  });
});
