import { describe, expect, it } from 'vitest';
import { razrijesi, razrijesiPoRecenicama, napraviRazrjesavac, spolIzImena, zamijeniRazrednike } from '../src/lib/veze';
import { anonimizuj, zamijeniPunaImena } from '../src/lib/periodIzvjestaj';

// sve osobe su izmišljene
const ucenici = [
  { sifra: 'U010', ime: 'Lana', prezime: 'Testić', razred: '7-2' },
  { sifra: 'U011', ime: 'Dino', prezime: 'Primjerović', razred: '7-2' },
  { sifra: 'U012', ime: 'Hana', prezime: 'Testčević', razred: '8-1' },
  { sifra: 'U013', ime: 'Mirza', prezime: 'Probni', razred: '7-2' },
  { sifra: 'U014', ime: 'Lana', prezime: 'Izmišljenović', razred: '6-3' },
  { sifra: 'U015', ime: 'Emir', prezime: 'Đokić', razred: '6-3' },
  { sifra: 'U016', ime: 'Merjem', prezime: 'Probić', razred: '8-1' },
];
const razredi = [
  { razred: '7-2', razrednik: 'Ermina Učiteljević' },
  { razred: '8-1', razrednik: 'Senad Primjer' },
  { razred: '6-3', razrednik: 'Hana Nastavnić' }, // isto ime kao učenica U012
];
const r = (t: string, aktivni?: Set<string>) => razrijesi(t, ucenici, razredi, aktivni);

describe('spol iz imena', () => {
  it('ženska na -a, muška izuzeci, ženska bez -a', () => {
    expect(spolIzImena('Lana')).toBe('Ž');
    expect(spolIzImena('Mirza')).toBe('M');
    expect(spolIzImena('Dino')).toBe('M');
    expect(spolIzImena('Merjem')).toBe('Ž');
  });
});

describe('povezivanje učenika po vezama', () => {
  it('učenica kojoj je Ermina razrednica → jedina učenica u 7-2', () => {
    const x = r('Danas mi je došla učenica kojoj je Ermina razrednica, žali se na glavobolje.');
    expect(x.odjeljenja).toEqual(['7-2']);
    expect(x.spol).toBe('Ž');
    expect(x.kandidati.map((k) => k.sifra)).toEqual(['U010']);
    expect(x.jedini).toBe('U010');
    expect(x.siguran).toBe(false); // bez imena – AI/psiholog potvrđuje
    expect(x.razlog).toContain('Ermina Učiteljević');
    expect(x.tragoviAI).not.toMatch(/Ermina|Učiteljević|Lana/);
  });

  it('posvojno i padeži: „Erminina učenica“, „kod Ermine u razredu“', () => {
    expect(r('Erminina učenica je opet plakala.').kandidati.map((k) => k.sifra)).toEqual(['U010']);
    expect(r('Dječak kod Ermine u razredu stalno kasni.').kandidati.map((k) => k.sifra).sort()).toEqual(['U011', 'U013']);
  });

  it('samo ime + razrednik → siguran', () => {
    const x = r('Razgovarao sam s Lanom, razrednica joj je Ermina.');
    expect(x.jedini).toBe('U010');
    expect(x.siguran).toBe(true);
  });

  it('samo ime, dvije Lane → dva kandidata; s odjeljenjem jedna', () => {
    expect(r('Lana je danas bila tužna.').kandidati.map((k) => k.sifra).sort()).toEqual(['U010', 'U014']);
    const x = r('Lana iz 6-3 je danas bila tužna.');
    expect(x.jedini).toBe('U014');
    expect(x.siguran).toBe(true);
  });

  it('bez kvačica i redni brojevi: „ucenica sestog treceg“', () => {
    expect(r('ucenica sestog treceg razreda, Lana').jedini).toBe('U014');
    expect(r('sedmaci su imali radionicu, jedan dječak je ostao poslije').kandidati.map((k) => k.sifra).sort()).toEqual(['U011', 'U013']);
  });

  it('puno ime → direktno, bez kandidata', () => {
    const x = r('Individualni razgovor sa Hanom Testcevic.');
    expect(x.direktno).toEqual(['U012']);
    expect(x.kandidati).toEqual([]);
  });

  it('isto ime razrednika i učenice: kontekst odlučuje', () => {
    // „Hana“ je i razrednica 6-3 i učenica U012
    expect(r('Hana, razrednica, kaže da jedan dječak puno izostaje.').odjeljenja).toEqual(['6-3']);
    const x = r('Razgovor sa Hanom o ocjenama.');
    expect(x.odjeljenja).toEqual([]);
    expect(x.kandidati.map((k) => k.sifra)).toEqual(['U012']);
  });

  it('majka istog imena nije razrednica', () => {
    expect(r('Zvala je majka Ermina, njena kćerka ne želi u školu.').odjeljenja).toEqual([]);
  });

  it('sastanak s razrednicom bez učenika → nema učenika, ali ima odjeljenje', () => {
    const x = r('Sastanak sa razrednicom Erminom o rasporedu dežurstava.');
    expect(x.kandidati).toEqual([]);
    expect(x.direktno).toEqual([]);
    expect(x.odjeljenja).toEqual(['7-2']);
  });

  it('opis bez imena i razreda → samo nedavno aktivni', () => {
    const x = r('Ona djevojčica od prošle sedmice opet je bila kod mene.', new Set(['U010', 'U011', 'U016']));
    expect(x.kandidati.map((k) => k.sifra).sort()).toEqual(['U010', 'U016']);
    expect(x.jedini).toBe('');
  });

  it('po rečenicama: tragovi se ne miješaju', () => {
    const rj = napraviRazrjesavac(ucenici, razredi);
    const x = razrijesiPoRecenicama('Zamjena u 8-1. Poslije toga razgovor sa Lanom iz 6-3.', rj);
    expect(x.kandidati.map((k) => k.sifra)).toEqual(['U014']);
  });
});

describe('anonimizacija razrednika', () => {
  it('samo ime razrednika → „razrednik 7-2“, imena učenika ostaju zaštićena', () => {
    const t = 'Učenica kojoj je Ermina razrednica, Lana Testić, i Erminina koleginica.';
    const a = anonimizuj(zamijeniRazrednike(zamijeniPunaImena(t, ucenici), razredi, ucenici), ucenici);
    expect(a).toContain('razrednik 7-2');
    expect(a).toContain('U010');
    expect(a).not.toMatch(/Ermin|Lana|Testić/);
  });

  it('učenica istog imena kao razrednica se ne pretvara u razrednika', () => {
    const t = 'Razgovor sa Hanom Testčević.';
    expect(zamijeniRazrednike(zamijeniPunaImena(t, ucenici), razredi, ucenici)).toBe('Razgovor sa U012.');
  });
});
