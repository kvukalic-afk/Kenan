import { describe, expect, it } from 'vitest';
import { normalizuj, obrazacUcenika, pretraziZapise, spominjanja, sviZapisi, type SviPodaci } from '../src/lib/zapisi';

const t = '2026-11-20T10:00:00.000Z';
const prazno: SviPodaci = { razgovori: [], saradnja: [], radionice: [], aktivnosti: [], brzeBiljeske: [], analize: [], obrasci: [], testiranja: [] };
const razg = (id: string, sifra: string, biljeske: string) => ({
  id, sifra, biljeske, datum: '2026-11-20', createdAt: t, updatedAt: t, razred: '7-1', vrstaKontakta: 'Individualni razgovor s učenikom', inicirao: '', razlog: 'Odnosi s vršnjacima / nasilje',
  zakljucak: '', preporuke: '', sljedeciKorak: '', datumSljedecegKontakta: '', statusSlucaja: 'Otvoren',
});
const jasmina = { sifra: 'U062', ime: 'Jasmina', prezime: 'Hadžić' };

describe('spominjanja učenika', () => {
  it('pronalazi ime i prezime u padežima, oba redoslijeda i šifru', () => {
    const re = obrazacUcenika(jasmina)!;
    expect(re.test('razgovarali smo o Jasmini Hadžić')).toBe(true);
    expect(re.test('slike Jasmine Hadžić su podijeljene')).toBe(true);
    expect(re.test('Hadžić Jasmina je rekla')).toBe(true);
    expect(re.test('vidi zapis U062.')).toBe(true);
    expect(re.test('učenik U0621')).toBe(false);
    expect(re.test('Jasmin Hadžić je brat')).toBe(true); // isto prezime + muška varijanta imena se ne razlikuje sigurno
    expect(re.test('Amina Hadžić')).toBe(false);
  });

  it('vraća zapise drugih učenika u kojima se spominje, plus obrasce i sociometriju', () => {
    const d: SviPodaci = {
      ...prazno,
      razgovori: [razg('r1', 'U063', 'Izjavio je da je Jasminine slike vidio na grupi; Jasmina Hadžić nije bila prisutna.'), razg('r2', 'U062', 'Njen razgovor')],
      obrasci: [{ id: 'o1', vrsta: 'sluzbena-biljeska', datum: '2026-11-21', sifra: 'U062', polja: { tekst: 'bilješka' }, createdAt: t, updatedAt: t }],
      testiranja: [{ id: 's1', instrument: 'sociometrija', datum: '2026-11-22', sifra: '', razred: '7-1', informant: 'dijete', odgovori: {}, rezultat: [], upozorenja: [], napomena: '', izbori: { U063: ['U062'], U062: ['U063'], U064: [] }, createdAt: t, updatedAt: t }],
    };
    const z = sviZapisi(d);
    const s = spominjanja(jasmina, z, new Set(['razgovor:r2']));
    expect(s.map((x) => x.zapis.kljuc).sort()).toEqual(['obrazac:o1', 'razgovor:r1', 'testiranje:s1']);
    expect(s.find((x) => x.zapis.kljuc === 'razgovor:r1')).toMatchObject({ nacin: 'tekst' });
    expect(s.find((x) => x.zapis.kljuc === 'testiranje:s1')!.opis).toMatch(/Izabran\/a 1 put.*uzajamnih: 1/);
  });
});

describe('pretraga', () => {
  it('ne zavisi od dijakritika i traži sve riječi', () => {
    expect(normalizuj('Đuro Čaušević')).toBe('djuro causevic');
    const d: SviPodaci = { ...prazno, razgovori: [razg('r1', 'U063', 'Učenik se žali na glavobolju prije kontrolnog iz matematike.')] };
    const z = sviZapisi(d);
    expect(pretraziZapise(z, 'glavobolj matemat')).toHaveLength(1);
    expect(pretraziZapise(z, 'zali')).toHaveLength(1);
    expect(pretraziZapise(z, 'U063')).toHaveLength(1);
    expect(pretraziZapise(z, 'fizika')).toHaveLength(0);
  });
});
