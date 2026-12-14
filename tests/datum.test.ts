import { expect, it } from 'vitest';
import { izIso, parsirajPrikaz } from '../src/lib/datum';
it('prihvata samo postojeći kalendarski datum i čuva prijestupni dan', () => {
  for (const t of ['2026-02-29', '2026-13-01', '2026-11-00', '31.11.2026']) expect(izIso(t)).toBeNull();
  expect(izIso('2028-02-29')).toBeInstanceOf(Date);
  expect(parsirajPrikaz('31.11.2026')).toBeNull();
});
