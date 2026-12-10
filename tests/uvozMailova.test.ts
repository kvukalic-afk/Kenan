import { describe, expect, it } from 'vitest';
import { parsirajMailove } from '../src/lib/uvozMailova';
import type { Ucenik } from '../src/types';

const uc = (sifra: string, ime: string, prezime: string): Ucenik => ({ id: sifra, createdAt: '', updatedAt: '', sifra, ime, prezime, razred: '9-3', status: 'aktivan', uPracenju: false, napomena: '' } as unknown as Ucenik);
const ucenici = [uc('U900', 'Zehra', 'Ćatić'), uc('U901', 'Nermin', 'Test')];
const mail = (u: string) => `Instrument: Moja ličnost – Velikih pet (IPIP-50)\nUčenik: ${u}, razred 9-3\nDatum: 09.12.2026\n\nODGOVORI: 3435345333 2155445513 4125445452 2255445353 4545554454\n`;

describe('uvoz iz e-mailova', () => {
  it('prepoznaje više mailova, ime bez kvačica, šifru i mišljenje', () => {
    const r = parsirajMailove(mail('zehra catic') + '\n' + mail('U901') + 'MIŠLJENJE: Stabilan profil.\n---\n' + '> ' + mail('zehra catic').replace(/\n/g, '\n> '), ucenici);
    expect(r).toHaveLength(2);
    expect(r[0].sifra).toBe('U900');
    expect(r[0].ins?.id).toBe('ipip50');
    expect(r[0].datum).toBe('2026-12-09');
    expect(r[1].sifra).toBe('U901');
    expect(r[1].misljenje).toBe('Stabilan profil.');
  });
});
