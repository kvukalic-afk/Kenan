import { describe, expect, it } from 'vitest';
import { nadjiUcenika, parsirajTekst, type Kontekst } from '../src/lib/unosIzTeksta';
import { napraviRazrjesavac, sifrirajPrepoznate } from '../src/lib/veze';
import { popuniUcenika } from '../src/lib/autoObrada';
import { sifreUImena } from '../src/lib/izborUcenika';
import { pocetneStavke } from '../src/db/defaults';

// sve osobe su izmišljene
const ucenici = [
  { sifra: 'U010', ime: 'Lana', prezime: 'Testić', razred: '7-2' },
  { sifra: 'U011', ime: 'Dino', prezime: 'Primjerović', razred: '7-2' },
  { sifra: 'U012', ime: 'Hana', prezime: 'Testčević', razred: '8-1' },
  { sifra: 'U014', ime: 'Lana', prezime: 'Izmišljenović', razred: '6-3' },
  { sifra: 'U016', ime: 'Merjem', prezime: 'Probić', razred: '8-1' },
];
const razredi = [{ razred: '7-2', razrednik: 'Ermina Učiteljević' }, { razred: '8-1', razrednik: 'Testo Primjer' }];
const k: Kontekst = { ucenici, sifrarnik: pocetneStavke(), danas: '2026-12-11', razredi };

describe('učenik u bloku (Ispričaj dan / Unos iz teksta)', () => {
  it('šifra s dodacima, malim slovima ili uz ime', () => {
    expect(nadjiUcenika('U011 (Dino)', k).sifra).toBe('U011');
    expect(nadjiUcenika('u011', k).sifra).toBe('U011');
    expect(nadjiUcenika('Dino Primjerović – U011, 7-2', k).sifra).toBe('U011');
  });
  it('samo ime više nije „nova šifra DINO“, nego prepoznat učenik', () => {
    const r = nadjiUcenika('Dino', k);
    expect(r.sifra).toBe('U011');
    expect(r.postoji).toBe(true);
  });
  it('padeži, obrnut red, razred uz ime', () => {
    expect(nadjiUcenika('Dinom Primjerovićem', k).sifra).toBe('U011');
    expect(nadjiUcenika('Primjerović Dino, 7-2', k).sifra).toBe('U011');
    expect(nadjiUcenika('Lana iz 7-2', k).sifra).toBe('U010');
  });
  it('isto ime kod više učenika → izbor, ne pogađanje; tekst bloka može suziti', () => {
    const r = nadjiUcenika('Lana', k);
    expect(r.sifra).toBe('');
    expect(r.kandidati).toEqual(expect.arrayContaining(['U010', 'U014']));
    expect(nadjiUcenika('Lana', k, undefined, 'Razgovor s učenicom iz 6-3 o izostancima.').sifra).toBe('U014');
  });
  it('??? i [učenik] → traži se u tekstu bloka', () => {
    expect(nadjiUcenika('???', k).neodredjen).toBe(true);
    expect(nadjiUcenika('[učenik]', k, undefined, 'Merjem je došla sama, uznemirena.').sifra).toBe('U016');
  });
  it('blok s imenom: nema greške „Nepoznat učenik“', () => {
    const p = parsirajTekst('### RAZGOVOR\nucenik: Dinom\nrazlog: izostanci\nbiljeske: Razgovor o izostancima.', k);
    expect(p[0].greske).toEqual([]);
    expect((p[0].podaci as { sifra: string }).sifra).toBe('U011');
    expect((p[0].podaci as { razred: string }).razred).toBe('7-2');
  });
  it('nepoznat učenik u razgovoru: greška + mogući učenici za izbor; bilješka se ne blokira', () => {
    const p = parsirajTekst('### RAZGOVOR\nucenik: Lana\nrazlog: izostanci\n\n### BILJEŠKA\nucenik: ???\ntekst: Kratko viđena na hodniku.', k);
    expect(p[0].greske.length).toBe(1);
    expect(p[0].ucenikProblem).toBeTruthy();
    expect(p[0].kandidati).toEqual(expect.arrayContaining(['U010', 'U014']));
    expect(p[1].greske).toEqual([]);
  });
  it('nova šifra s brojem i razredom i dalje kreira učenika', () => {
    const p = parsirajTekst('### RAZGOVOR\nucenik: U099\nrazred: 6-1\nrazlog: izostanci', k);
    expect(p[0].greske).toEqual([]);
    expect(p[0].noviUcenici).toEqual([{ sifra: 'U099', razred: '6-1' }]);
  });
});

describe('AI vidi šifru prepoznatog učenika umjesto „[učenik]“', () => {
  const rj = napraviRazrjesavac(ucenici, razredi);
  it('jedini s tim imenom → šifra, po rečenicama', () => {
    expect(sifrirajPrepoznate('Razgovarao sam sa Dinom o izostancima. Merjem je plakala.', rj))
      .toBe('Razgovarao sam sa U011 o izostancima. U016 je plakala.');
  });
  it('isto ime kod dvoje → ne dira; uz odjeljenje → šifra', () => {
    expect(sifrirajPrepoznate('Lana je došla.', rj)).toBe('Lana je došla.');
    expect(sifrirajPrepoznate('Lana iz 6-3 je došla.', rj)).toBe('U014 iz 6-3 je došla.');
  });
  it('psiholog izabrao učenika → njegovo ime se šifrira i kad je dvosmisleno', () => {
    expect(sifrirajPrepoznate('Lana je došla.', rj, ['U010'])).toBe('U010 je došla.');
  });
  it('ime razrednika se ne dira', () => {
    expect(sifrirajPrepoznate('Ermina kaže da Dino kasni.', rj)).toBe('Ermina kaže da U011 kasni.');
  });
});

describe('sročeni tekst', () => {
  it('[učenik] / „nepoznati učenik“ → šifra kad je bilješka o jednom učeniku', () => {
    expect(popuniUcenika('Razgovor s [učenik] o stresu. Nepoznati učenik navodi umor.', 'U011', { direktno: [], kandidati: [] }))
      .toBe('Razgovor s U011 o stresu. učenik U011 navodi umor.');
    expect(popuniUcenika('Razgovor s [učenik].', 'U011', { direktno: ['U012'], kandidati: [] })).toBe('Razgovor s [učenik].');
  });
  it('šifre se na uređaju prikazuju s imenom', () => {
    const m = new Map(ucenici.map((u) => [u.sifra, u]));
    expect(sifreUImena('Razgovor s U011.', m)).toBe('Razgovor s Dino Primjerović (U011).');
  });
});

import { prijedloziUcenika } from '../src/lib/izborUcenika';
describe('polje Učenik: ime u padežu', () => {
  it('„Dinom“, „Merjemom Probić“ nađu učenika', () => {
    expect(prijedloziUcenika(ucenici, 'Dinom').map((u) => u.sifra)).toEqual(['U011']);
    expect(prijedloziUcenika(ucenici, 'sa Merjemom').map((u) => u.sifra)).toEqual(['U016']);
    expect(prijedloziUcenika(ucenici, 'Merjemom Probić').map((u) => u.sifra)).toEqual(['U016']);
  });
});
