import { describe, expect, it } from 'vitest';
import { anonimizuj } from '../src/lib/periodIzvjestaj';
import { spominjeUcenika } from '../src/lib/provjeraBiljeski';

const hana = { sifra: 'U062', ime: 'Hana', prezime: 'Testčević' };
const duplikat = { sifra: 'U218', ime: 'Hana', prezime: 'Testcevic' };

describe('imena bez kvačica', () => {
  it('prepoznaje ime napisano bez kvačica i u padežu', () => {
    expect(anonimizuj('Individualni razgovor sa HAnom Testcevic danas.', [hana])).toBe('Individualni razgovor sa U062 danas.');
    expect(anonimizuj('Razgovor: Testcevic Hana, 7-2', [hana])).toBe('Razgovor: U062, 7-2');
  });
  it('Đ i dj su isto', () => {
    expect(anonimizuj('Djulic Emir je došao.', [{ sifra: 'U001', ime: 'Emir', prezime: 'Đulić' }])).toBe('U001 je došao.');
    expect(anonimizuj('Emir Đulić je došao.', [{ sifra: 'U001', ime: 'Emir', prezime: 'Djulic' }])).toBe('U001 je došao.');
  });
  it('duplikat istog imena ne dobija šifru', () => {
    const t = anonimizuj('Razgovor sa Hanom Testcevic.', [hana, duplikat]);
    expect(t).not.toContain('U218');
    expect(t).not.toContain('U062');
  });
  it('spominjeUcenika radi bez kvačica', () => {
    expect(spominjeUcenika('razgovarao sa testcevic hanom', hana)).toBe(true);
    expect(spominjeUcenika('sastanak s razrednikom', hana)).toBe(false);
  });
});
