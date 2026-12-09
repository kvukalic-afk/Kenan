import { describe, it, expect } from 'vitest';
import { spominjeUcenika, sumnjiveBiljeske } from '../src/lib/provjeraBiljeski';
import type { BrzaBiljeska } from '../src/types';

const u = { sifra: 'U218', ime: 'Testo', prezime: 'Primjerović' };
const b = (id: string, tekst: string, sifra = 'U218') => ({ id, tekst, sifra, sroceno: '', datum: '2026-12-01', obradjena: true, createdAt: '', updatedAt: '' }) as BrzaBiljeska;

describe('provjera bilješki', () => {
  it('prepoznaje spominjanje', () => {
    expect(spominjeUcenika('Razgovor s U218 o ocjenama', u)).toBe(true);
    expect(spominjeUcenika('Testo Primjerović je plakao', u)).toBe(true);
    expect(spominjeUcenika('Primjeroviću sam rekao…', u)).toBe(true);
    expect(spominjeUcenika('Učenik šestog razreda, razgovor o ocjenama', u)).toBe(false);
  });
  it('vraća samo nespomenute', () => {
    const r = sumnjiveBiljeske([b('1', 'učenik šestog razreda'), b('2', 'Testo je došao'), b('3', 'razrednica VI-3', 'U001')], u);
    expect(r.map((x) => x.id)).toEqual(['1']);
  });
});
