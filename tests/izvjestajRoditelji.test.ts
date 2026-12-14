import { describe, expect, it } from 'vitest';
import { nacrtZaRoditelje } from '../src/lib/izvjestajRoditelji';
import { bodovanje, instrument } from '../src/lib/instrumenti';
import type { Testiranje } from '../src/types';

const t = (id: string, odg: Record<string, number>, datum = '2026-12-11'): Testiranje => {
  const r = bodovanje(instrument(id)!, 'dijete', odg);
  return { id, createdAt: '', updatedAt: '', datum, instrument: id, sifra: 'U1', razred: '3', informant: 'dijete', odgovori: odg,
    rezultat: r.skale.map((s) => ({ id: s.id, naziv: s.naziv, vrijednost: s.vrijednost, nivo: s.nivo, opis: s.opis })), upozorenja: r.upozorenja.map((u) => u.poruka), napomena: '' };
};

describe('izvještaj za roditelje', () => {
  it('povišen SCARED daje jednostavan opis i savjete za anksioznost, bez bodova', () => {
    const odg = Object.fromEntries(Array.from({ length: 41 }, (_, i) => [String(i + 1), 2]));
    const n = nacrtZaRoditelje([t('scared', odg)]);
    expect(n.radjeno).toMatch(/strahovima i brigama/);
    expect(n.vidjeli).toMatch(/dodatna podrška/);
    expect(n.vidjeli).not.toMatch(/\d{2}/);
    expect(n.kuca).toMatch(/dišite/);
  });
  it('WISC profil: snaga i slabost jednostavnim riječima; rizik se ne piše', () => {
    const n = nacrtZaRoditelje([t('wisc5', { 's:vci': 115, 's:vsi': 98, 's:fri': 100, 's:wmi': 78, 's:psi': 95, 's:uk': 96 }), t('cssrs', { '1': 1 })]);
    expect(n.vidjeli).toMatch(/u prosjeku/);
    expect(n.vidjeli).toMatch(/Posebno dobro: razumijevanje riječi/);
    expect(n.vidjeli).toMatch(/radna memorija/);
    expect(n.vidjeli).toMatch(/lično/);
    expect(n.radjeno).not.toMatch(/C-SSRS|samoubist/i);
  });
});
