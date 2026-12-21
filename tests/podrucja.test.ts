import { describe, expect, it } from 'vitest';
import { evidencijaPoPodrucjima, PODRUCJA, podrucjeAktivnosti, podrucjeRazgovora, podrucjeSaradnje, PRIJEDLOG_PLANA, stavkeDnevnika, uMjesecu, vrijemeRealizacije } from '../src/lib/podrucja';

const T = '2026-11-01T00:00:00Z';

describe('područja rada (USK, 40 sati)', () => {
  it('norma je ukupno 40 sati sedmično u 11 područja', () => {
    expect(PODRUCJA).toHaveLength(11);
    expect(PODRUCJA.reduce((s, p) => s + p.sati, 0)).toBe(40);
  });
  it('svrstava rad u područja', () => {
    expect(podrucjeRazgovora({ vrstaKontakta: 'Razgovor s roditeljem' })).toBe(8);
    expect(podrucjeRazgovora({ vrstaKontakta: 'Razgovor s razrednikom/nastavnikom' })).toBe(4);
    expect(podrucjeRazgovora({ vrstaKontakta: 'Individualni razgovor s učenikom' })).toBe(5);
    expect(podrucjeSaradnje({ ustanovaOsoba: 'Centar za socijalni rad' })).toBe(7);
    expect(podrucjeAktivnosti({ vrsta: 'Stručno usavršavanje' })).toBe(10);
    expect(podrucjeAktivnosti({ vrsta: 'Dežurstvo' })).toBe(0);
    expect(podrucjeAktivnosti({ vrsta: 'Ostalo', podrucje: 3 })).toBe(3);
  });
  it('dnevnik i evidencioni list sabiraju sate', () => {
    const st = stavkeDnevnika({
      razgovori: [{ id: 'r', createdAt: T, updatedAt: T, datum: '2026-11-16', sifra: 'U1', razred: '7-1', vrstaKontakta: 'Individualni razgovor s učenikom', inicirao: '', razlog: 'Izostanci',
        biljeske: '', zakljucak: '', preporuke: '', sljedeciKorak: '', datumSljedecegKontakta: '', statusSlucaja: 'Otvoren' }],
      radionice: [], saradnja: [],
      aktivnosti: [{ id: 'a', createdAt: T, updatedAt: T, datum: '2026-11-17', vrsta: 'Zamjena nastavnika', razred: '7-1', cas: '3', umjestoKoga: '', predmet: 'Matematika', tema: '', zapazanja: '', napomena: '', trajanjeMin: 90 }],
    }, '2026-11-16', '2026-11-22');
    expect(st.map((s) => [s.podrucje, s.minuta])).toEqual([[5, 45], [5, 90]]);
    const ev = evidencijaPoPodrucjima(st, 1);
    expect(ev.find((r) => r.kod === 5)).toMatchObject({ norma: 10, ostvareno: 2.3 });
    expect(evidencijaPoPodrucjima(st, 4).find((r) => r.kod === 11)?.norma).toBe(40);
  });
  it('plan: vrijeme realizacije i mjesec', () => {
    expect(vrijemeRealizacije([])).toBe('tokom godine');
    expect(vrijemeRealizacije([1, 9, 6])).toBe('sep, jan, jun');
    expect(uMjesecu([], '2026-11')).toBe(true);
    expect(uMjesecu([9, 10], '2026-11')).toBe(false);
    expect(PRIJEDLOG_PLANA.every((p) => p.podrucje >= 1 && p.podrucje <= 11)).toBe(true);
    expect(new Set(PRIJEDLOG_PLANA.map((p) => p.podrucje)).size).toBe(11);
  });
});

it('ograničava dnevnik na odabrani datum u istom mjesecu', async () => {
  const { krajDnevnika, opisZaUvid } = await import('../src/lib/podrucja');
  expect(krajDnevnika('2026-11', '2026-11-17')).toBe('2026-11-17');
  expect(krajDnevnika('2028-02')).toBe('2028-02-29');
  expect(krajDnevnika('2026-11', '2026-12-01')).toBe('2026-11-30');
  expect(opisZaUvid('razgovor')).toBe('Razgovor s učenikom');
});

describe('Standardi USK: svrstavanje u radne zadatke i sedmični raspored', () => {
  it('svrstava opservaciju, institucije, kolektiv i teme ostalih aktivnosti', async () => {
    const { podrucjeRazgovora, podrucjeSaradnje, podrucjeAktivnosti } = await import('../src/lib/podrucja');
    expect(podrucjeRazgovora({ vrstaKontakta: 'Opservacija na času' })).toBe(2);
    expect(podrucjeSaradnje({ ustanovaOsoba: 'Pedagog' })).toBe(4);
    expect(podrucjeSaradnje({ ustanovaOsoba: 'Ministarstvo / Pedagoški zavod' })).toBe(7);
    expect(podrucjeSaradnje({ ustanovaOsoba: 'Ostalo', opisOsobe: 'socijalna radnica škole' })).toBe(4);
    expect(podrucjeSaradnje({ ustanovaOsoba: 'Ostalo', opisOsobe: 'majka učenika' })).toBe(8);
    expect(podrucjeSaradnje({ ustanovaOsoba: 'Ostalo', opisOsobe: '' })).toBe(7);
    expect(podrucjeAktivnosti({ vrsta: 'Pripremanje za rad', tema: 'Izrada godišnjeg plana rada' })).toBe(1);
    expect(podrucjeAktivnosti({ vrsta: 'Pripremanje za rad', tema: 'priprema radionice' })).toBe(11);
    expect(podrucjeAktivnosti({ vrsta: 'Ostalo', tema: 'Analiza uspjeha na kraju klasifikacionog perioda' })).toBe(2);
    expect(podrucjeAktivnosti({ vrsta: 'Ostalo', tema: 'Edukacija nastavnika o anksioznosti' })).toBe(6);
    expect(podrucjeAktivnosti({ vrsta: 'Ostalo', tema: 'Anketa o klimi u odjeljenju' })).toBe(9);
    expect(podrucjeAktivnosti({ vrsta: 'Ostalo', tema: 'nešto treće' })).toBe(0);
    expect(podrucjeAktivnosti({ vrsta: 'Opservacija nastave (hospitacija)' })).toBe(2);
    expect(podrucjeAktivnosti({ vrsta: 'Istraživanje / analiza (anketa, sociometrija)' })).toBe(9);
    expect(podrucjeAktivnosti({ vrsta: 'Planiranje i programiranje rada' })).toBe(1);
    expect(podrucjeAktivnosti({ vrsta: 'Ostalo', tema: 'Analiza', podrucje: 7 })).toBe(7);
  });
  it('zadani raspored daje normu iz čl. 13 i 8 sati dnevno', async () => {
    const { provjeriRaspored, rasporedNorme, ZADANI_RASPORED } = await import('../src/lib/podrucja');
    const pr = provjeriRaspored(rasporedNorme(ZADANI_RASPORED));
    expect(pr.odstupanja).toEqual([]);
    expect(pr.poDanu).toEqual([8, 8, 8, 8, 8]);
    expect(pr.ukupno).toBe(40);
    const izmijenjen = rasporedNorme({ ...ZADANI_RASPORED, 5: [3, 2, 2, 2, 2] });
    expect(provjeriRaspored(izmijenjen).odstupanja).toEqual([{ kod: 5, zbir: 11, norma: 10 }]);
    expect(rasporedNorme(null)[11]).toEqual([2, 2, 2, 2, 2]);
  });
  it('broji radne sedmice između datuma', async () => {
    const { radnihSedmicaIzmedju } = await import('../src/lib/podrucja');
    expect(radnihSedmicaIzmedju('2026-11-16', '2026-11-22')).toBe(1);
    expect(radnihSedmicaIzmedju('2026-11-16', '2026-12-21')).toBe(5.2);
    expect(radnihSedmicaIzmedju('2026-12-21', '2026-11-16')).toBe(0);
  });
});
