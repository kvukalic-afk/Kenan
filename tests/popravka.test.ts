import { describe, expect, it } from 'vitest';
import { analizirajPodatke, napraviPrepoznavac } from '../src/lib/popravka';
import type { BrzaBiljeska, Razgovor, Ucenik } from '../src/types';

const uc = (sifra: string, ime: string, prezime: string, razred: string) => ({ id: sifra, createdAt: '', updatedAt: '', sifra, ime, prezime, razred, status: 'Aktivan', uPracenju: false, napomena: '' }) as unknown as Ucenik;
const bilj = (id: string, sifra: string, tekst: string, extra: Partial<BrzaBiljeska> = {}) => ({ id, createdAt: '', updatedAt: '', datum: '2026-12-10', sifra, tekst, sroceno: '', obradjena: true, ...extra }) as BrzaBiljeska;
const razg = (id: string, sifra: string, biljeske: string) => ({ id, createdAt: '', updatedAt: '', datum: '2026-12-10', sifra, razred: '', vrstaKontakta: '', inicirao: '', razlog: '', biljeske, zakljucak: '', preporuke: '', sljedeciKorak: '', datumSljedecegKontakta: '', statusSlucaja: '' }) as Razgovor;

const ucenici = [
  uc('U062', 'Hana', 'Testčević', '7-2'),
  uc('U218', 'Hana', 'Testcevic', '5'),
  uc('U083', 'Vedran', 'Probnić', '7-2'),
  uc('U219', 'Individualni', 'razgovor', '5'),
];

describe('popravka podataka', () => {
  it('prepoznavač: puno ime bez kvačica, u padežu, i šifra', () => {
    const p = napraviPrepoznavac([ucenici[0], ucenici[2]]);
    expect(p('razgovor sa hanom testcevic')).toEqual(['U062']);
    expect(p('Probnić Vedran i U062')).toEqual(expect.arrayContaining(['U062', 'U083']));
    expect(p('sastanak s razrednikom')).toEqual([]);
  });

  it('nalazi duplikate i bira pravog učenika (s odjeljenjem)', () => {
    const p = analizirajPodatke({ ucenici, biljeske: [], razgovori: [], saradnja: [], testiranja: [] });
    expect(p.duplikati).toHaveLength(1);
    expect(p.duplikati[0].pravi).toBe('U062');
    expect(p.lazni.map((x) => x.u.sifra)).toEqual(['U219']);
  });

  it('bilješke: skida pogrešnog, prebacuje na spomenutog, dodjeljuje bez učenika, ne dira ručno izabrane', () => {
    const p = analizirajPodatke({
      ucenici, razgovori: [], saradnja: [], testiranja: [],
      biljeske: [
        bilj('b1', 'U218', 'Individualni razgovor sa Vedranom Probnićem.'),
        bilj('b2', 'U219', 'Sastanak s razrednicom 6-3.'),
        bilj('b3', '', 'Razgovor sa Testcevic Hanom.'),
        bilj('b4', 'U083', 'Danas tužan, ne želi pričati.', { sifraRucno: true }),
        bilj('b5', 'U062', 'Hana je došla sama.'),
      ],
    });
    expect(p.biljeskeSkini.map((x) => [x.zapis.id, x.na])).toEqual([['b1', 'U083'], ['b2', '']]);
    expect(p.biljeskeDodijeli.map((x) => [x.zapis.id, x.na])).toEqual([['b3', 'U062']]);
  });

  it('razgovori: pogrešan učenik i nepostojeća šifra', () => {
    const p = analizirajPodatke({
      ucenici, biljeske: [], saradnja: [], testiranja: [],
      razgovori: [razg('r1', 'U062', 'Razgovor s Vedranom Probnićem o ponašanju.'), razg('r2', 'U999', 'Nešto bez imena.'), razg('r3', 'U062', 'Bez imena u tekstu.')],
    });
    expect(p.razgovori.map((x) => [x.zapis.id, x.na])).toEqual([['r1', 'U083']]);
    expect(p.sirocad.map((x) => x.id)).toEqual(['r2']);
  });
});
