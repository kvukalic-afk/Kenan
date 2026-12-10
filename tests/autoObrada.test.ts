import { describe, expect, it } from 'vitest';
import { parsirajOdgovor } from '../src/lib/autoObrada';

describe('parsirajOdgovor', () => {
  it('čita JSON i iz teksta oko njega', () => {
    const r = parsirajOdgovor('Evo:\n```json\n{"sroceno":"Tekst.","kategorija":"Hodnik / u prolazu","sifra":" u056 ","osobe":["razrednik 7-1",""],"veza":"Ponavlja se.","prijedlog":""}\n```');
    expect(r).toEqual({ sroceno: 'Tekst.', kategorija: 'Hodnik / u prolazu', sifra: 'U056', sifraRazlog: '', razred: '', osobe: ['razrednik 7-1'], veza: 'Ponavlja se.', prijedlog: '' });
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

import { izaberiUcenika } from '../src/lib/autoObrada';
import { razrijesi } from '../src/lib/veze';
describe('izbor učenika (AI + tragovi)', () => {
  // izmišljeni učenici i razrednica
  const ucenici = [
    { sifra: 'U010', ime: 'Lana', prezime: 'Testić', razred: '7-2' },
    { sifra: 'U011', ime: 'Dino', prezime: 'Primjerović', razred: '7-2' },
    { sifra: 'U012', ime: 'Hana', prezime: 'Testčević', razred: '7-2' },
    { sifra: 'U020', ime: 'Tarik', prezime: 'Izmišljenović', razred: '8-1' },
  ].map((u) => ({ ...u, id: u.sifra, status: 'Aktivan', uPracenju: false, napomena: '', createdAt: '', updatedAt: '' })) as never[];
  const razredi = [{ razred: '7-2', razrednik: 'Ermina Učiteljević' }];
  const tekst = 'Došla je učenica kojoj je Ermina razrednica, opet zbog ocjena.';
  const rz = razrijesi(tekst, ucenici, razredi);
  const b = { sifra: '', tekst, sroceno: '' };
  it('AI bira jednu od mogućih učenica → prihvaćeno, ali označeno kao zaključeno', () => {
    expect(rz.kandidati.map((k) => k.sifra).sort()).toEqual(['U010', 'U012']);
    const x = izaberiUcenika(b, { sifra: 'U012', sifraRazlog: 'raniji zapis o ocjenama' }, rz, ucenici, tekst.toUpperCase());
    expect(x).toEqual({ sifra: 'U012', zakljucena: true, razlog: 'raniji zapis o ocjenama' });
  });
  it('AI bira učenika koji ne odgovara tragovima → odbijeno', () => {
    expect(izaberiUcenika(b, { sifra: 'U020' }, rz, ucenici, tekst.toUpperCase()).sifra).toBe('');
    expect(izaberiUcenika(b, { sifra: 'U011' }, rz, ucenici, tekst.toUpperCase()).sifra).toBe(''); // dječak
  });
  it('ručno izabran učenik ostaje', () => {
    expect(izaberiUcenika({ ...b, sifra: 'U020', sifraRucno: true }, { sifra: 'U012' }, rz, ucenici, '').sifra).toBe('U020');
  });
});
