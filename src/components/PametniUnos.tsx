import { useMemo, useState, type KeyboardEvent, type RefObject } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { prijedloziUcenika } from '../lib/izborUcenika';
import { nadjiFraze, sifreUTekstu, tokenPrijeKursora, umetni, ZADANE_FRAZE, type Token } from '../lib/fraze';
import type { Ucenik } from '../types';

// „Pametno kucanje“ u tekst poljima:
//   @lan  → lista učenika (ime, šifra, razred) → ubacuje šifru (veza je sigurna, a AI ne vidi ime)
//   /povj → moje brze fraze i datumi (/danas, /za7…) → ubacuje gotov tekst
// Ispod polja piše ko je koja šifra spomenuta u tekstu.

export interface Stavka { kljuc: string; naslov: string; opis: string; umetak: string }

export function usePametniUnos(ukljuceno: boolean, vrijednost: string, onChange: (v: string) => void, ref: RefObject<HTMLTextAreaElement>) {
  const podaci = useLiveQuery(async () => {
    if (!ukljuceno) return null;
    const [ucenici, postavke] = await Promise.all([db.ucenici.toArray(), db.postavke.get('postavke')]);
    return { ucenici, fraze: postavke?.fraze ?? ZADANE_FRAZE };
  }, [ukljuceno]);
  const [token, setToken] = useState<(Token & { kursor: number }) | null>(null);
  const [aktivni, setAktivni] = useState(0);
  const poSifri = useMemo(() => new Map((podaci?.ucenici ?? []).map((u) => [u.sifra, u])), [podaci]);

  const stavke = useMemo<Stavka[]>(() => {
    if (!token || !podaci) return [];
    if (token.vrsta === '@') {
      if (!token.upit) return [];
      return prijedloziUcenika(podaci.ucenici, token.upit, [], 6).map((u) => ({
        kljuc: u.sifra, naslov: [u.ime, u.prezime].filter(Boolean).join(' ') || u.sifra,
        opis: [u.sifra, u.razred].filter(Boolean).join(' · '), umetak: u.sifra,
      }));
    }
    return nadjiFraze(podaci.fraze, token.upit).map((f) => ({ kljuc: f.kljuc, naslov: `/${f.kljuc}`, opis: f.tekst.trim(), umetak: f.tekst }));
  }, [token, podaci]);

  const osvjezi = (el: HTMLTextAreaElement) => {
    if (!ukljuceno) return;
    const kursor = el.selectionStart ?? el.value.length;
    const t = el.selectionStart === el.selectionEnd ? tokenPrijeKursora(el.value, kursor) : null;
    setToken(t ? { ...t, kursor } : null);
    setAktivni(0);
  };

  const izaberi = (s: Stavka) => {
    if (!token) return;
    const r = umetni(vrijednost, token, token.kursor, s.umetak);
    onChange(r.tekst);
    setToken(null);
    const el = ref.current;
    if (el) requestAnimationFrame(() => { el.focus(); el.setSelectionRange(r.kursor, r.kursor); });
  };

  const naTipku = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!token) return;
    if (e.key === 'Escape') { setToken(null); return; }
    if (!stavke.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setAktivni((a) => (a + 1) % stavke.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAktivni((a) => (a - 1 + stavke.length) % stavke.length); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); izaberi(stavke[Math.min(aktivni, stavke.length - 1)]); }
  };

  const spomenuti: Ucenik[] = ukljuceno && poSifri.size
    ? sifreUTekstu(vrijednost, (s) => poSifri.has(s)).slice(0, 4).map((s) => poSifri.get(s)!)
    : [];

  return {
    token, stavke, aktivni, osvjezi, izaberi, naTipku, spomenuti,
    zatvori: () => setToken(null),
    /** upravo otkucano „@“ bez slova – pokaži kratku uputu */
    samoAt: token?.vrsta === '@' && !token.upit,
  };
}

export function PametnaLista({ id, p, gore }: { id: string; p: ReturnType<typeof usePametniUnos>; gore?: boolean }) {
  if (!p.token || (!p.stavke.length && !p.samoAt)) return null;
  return (
    <ul id={id} role="listbox" className={`pametna-lista${gore ? ' gore' : ''}`} aria-label={p.token.vrsta === '@' ? 'Učenici' : 'Brze fraze'}>
      {p.samoAt && <li className="pametna-uputa">Kucaj ime, prezime ili šifru učenika…</li>}
      {p.stavke.map((s, i) => (
        <li key={s.kljuc} role="option" aria-selected={i === p.aktivni}>
          <button type="button" className={i === p.aktivni ? 'aktivno' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => p.izaberi(s)}>
            <strong>{s.naslov}</strong>
            <span className="blijedo pametna-opis">{s.opis}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function SpomenutiUcenici({ p }: { p: ReturnType<typeof usePametniUnos> }) {
  if (!p.spomenuti.length) return null;
  return (
    <div className="spomenuti" aria-label="Učenici spomenuti šifrom">
      {p.spomenuti.map((u) => (
        <span key={u.sifra} className="chip mali">{u.sifra} = {[u.ime, u.prezime].filter(Boolean).join(' ') || '—'}{u.razred ? ` · ${u.razred}` : ''}</span>
      ))}
    </div>
  );
}
