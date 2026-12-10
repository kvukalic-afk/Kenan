import { describe, expect, it } from 'vitest';
import { cekaPotvrdu, ponuditiZatvaranje, pregledSedmice } from '../src/lib/sedmica';
import { napraviRazrjesavac } from '../src/lib/veze';
import type { BrzaBiljeska, Razgovor, Ucenik } from '../src/types';

// sve osobe su izmišljene
const ucenici = [
  { id: '1', sifra: 'U010', ime: 'Lana', prezime: 'Testić', razred: '7-2' },
  { id: '2', sifra: 'U011', ime: 'Dino', prezime: 'Primjerović', razred: '7-2' },
] as Ucenik[];
const razredi = [{ razred: '7-2', razrednik: 'Ermina Učiteljević' }];
const rjesavac = napraviRazrjesavac(ucenici, razredi);
const zapis = { createdAt: '2026-12-07T08:00:00Z', updatedAt: '2026-12-07T08:00:00Z' };
const b = (id: string, datum: string, x: Partial<BrzaBiljeska>): BrzaBiljeska =>
  ({ id, datum, sifra: '', tekst: '', sroceno: '', obradjena: true, ...zapis, ...x });
const razg = (id: string, datum: string, x: Partial<Razgovor>): Razgovor => ({
  id, datum, sifra: 'U010', razred: '7-2', vrstaKontakta: 'Individualni razgovor', inicirao: '', razlog: '', biljeske: 'tok', zakljucak: 'ok',
  preporuke: '', sljedeciKorak: '', datumSljedecegKontakta: '', statusSlucaja: 'Zatvoren', ...zapis, ...x,
});

describe('zatvori sedmicu', () => {
  const danas = '2026-12-10'; // četvrtak; sedmica 07.–11.12.
  const biljeske = [
    b('a', '2026-12-08', { sifra: 'U010', sifraZakljucena: true, sifraRazlog: 'razrednik → 7-2' }),
    b('b', '2026-12-09', { sifra: 'U010', sifraZakljucena: true, sifraRucno: true }), // već potvrđena
    b('c', '2026-12-09', { tekst: 'Učenica kojoj je Ermina razrednica plakala je na odmoru.' }), // bez učenika, kandidat U010
    b('d', '2026-12-09', { tekst: 'Učenica kojoj je Ermina razrednica.', sifraRucno: true }), // psiholog rekao: nije o učeniku
    b('e', '2026-12-10', { tekst: 'Sastanak aktiva', obradjena: false }),
  ];
  const ulaz = {
    razgovori: [
      razg('r1', '2026-12-08', { zakljucak: '', statusSlucaja: 'Otvoren' }),
      razg('r2', '2026-12-09', {}),
      razg('r3', '2026-11-20', { sifra: 'U011', statusSlucaja: 'U praćenju', datumSljedecegKontakta: '2026-12-01' }),
    ],
    radionice: [], saradnja: [], aktivnosti: [],
  };
  const ps = pregledSedmice({ danas, ulaz, biljeske, ucenici, rjesavac, zadnjaKopija: '2026-12-09T10:00:00Z' });

  it('nalazi šta je ostalo za sređivanje', () => {
    expect([ps.od, ps.do]).toEqual(['2026-12-07', '2026-12-11']);
    expect(ps.neobradjene).toBe(1);
    expect(ps.potvrda.map((x) => x.id)).toEqual(['a']);
    expect(ps.bezUcenika.map((x) => [x.b.id, x.moguci])).toEqual([['c', ['U010']]]);
    expect(ps.nepotpuni).toEqual([{ id: 'r1', sifra: 'U010', datum: '2026-12-08', fali: ['zaključak', 'sljedeći korak'] }]);
    expect(ps.kasne.map((z) => z.sifra)).toEqual(['U011']);
    expect(ps.trebaKopija).toBe(false);
    expect(ps.ostalo).toBe(5);
    expect(ps.brojke.razgovori).toBe(2);
    expect(ps.brojke.biljeske).toBe(5);
  });

  it('pomoćne provjere', () => {
    expect(cekaPotvrdu(biljeske[0])).toBe(true);
    expect(cekaPotvrdu(biljeske[1])).toBe(false);
    expect(ponuditiZatvaranje('2026-12-08', { ostalo: 3, potvrda: [] })).toBe(false); // utorak
    expect(ponuditiZatvaranje('2026-12-11', { ostalo: 3, potvrda: [] })).toBe(true); // petak
    expect(ponuditiZatvaranje('2026-12-08', { ostalo: 1, potvrda: [biljeske[0]] })).toBe(true);
    expect(ponuditiZatvaranje('2026-12-12', { ostalo: 0, potvrda: [] })).toBe(false);
  });
});
