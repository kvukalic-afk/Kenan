import { describe, expect, it } from 'vitest';
import { parsirajOdgovor } from '../src/lib/autoObrada';

describe('parsirajOdgovor', () => {
  it('čita JSON i iz teksta oko njega', () => {
    const r = parsirajOdgovor('Evo:\n```json\n{"sroceno":"Tekst.","kategorija":"Hodnik / u prolazu","sifra":" u056 ","osobe":["razrednik 7-1",""],"veza":"Ponavlja se.","prijedlog":""}\n```');
    expect(r).toEqual({ sroceno: 'Tekst.', kategorija: 'Hodnik / u prolazu', sifra: 'U056', osobe: ['razrednik 7-1'], veza: 'Ponavlja se.', prijedlog: '' });
  });
  it('vraća null za neispravan odgovor', () => {
    expect(parsirajOdgovor('nema json-a')).toBeNull();
    expect(parsirajOdgovor('{ loše')).toBeNull();
  });
});
