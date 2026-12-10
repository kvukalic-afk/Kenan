import { describe, expect, it } from 'vitest';
import { parsirajOdgovor } from '../src/lib/autoObrada';

describe('parsirajOdgovor', () => {
  it('čita JSON i iz teksta oko njega', () => {
    const r = parsirajOdgovor('Evo:\n```json\n{"sroceno":"Tekst.","kategorija":"Hodnik / u prolazu","sifra":" u056 ","osobe":["razrednik 7-1",""],"veza":"Ponavlja se.","prijedlog":""}\n```');
    expect(r).toEqual({ sroceno: 'Tekst.', kategorija: 'Hodnik / u prolazu', sifra: 'U056', razred: '', osobe: ['razrednik 7-1'], veza: 'Ponavlja se.', prijedlog: '' });
  });
  it('vraća null za neispravan odgovor', () => {
    expect(parsirajOdgovor('nema json-a')).toBeNull();
    expect(parsirajOdgovor('{ loše')).toBeNull();
  });
});

describe('parsiranje razreda', () => {
  it('čita razred', async () => {
    const { parsirajOdgovor } = await import('../src/lib/autoObrada');
    expect(parsirajOdgovor('{"sroceno":"x","kategorija":"","sifra":"","razred":" 6-3 ","osobe":[],"veza":"","prijedlog":""}')?.razred).toBe('6-3');
  });
});

import { odjeljenjaUTekstu } from '../src/lib/autoObrada';
describe('odjeljenje iz teksta', () => {
  it('prepoznaje 6-3, VI-3, 6/3 i ne pogađa datume', () => {
    const o = ['6-3', '7-2', '8-1'];
    expect(odjeljenjaUTekstu('grupa iz 6-3 se svađala', o)).toEqual(['6-3']);
    expect(odjeljenjaUTekstu('učenici VI-3 i 7/2', o)).toEqual(['6-3', '7-2']);
    expect(odjeljenjaUTekstu('dana 10.12.2026 u 9-1', o)).toEqual([]);
  });
});
