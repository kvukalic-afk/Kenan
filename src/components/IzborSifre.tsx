import { useCallback, useState } from 'react';
import { useImenik } from '../lib/podaci';
import { prijedloziUcenika } from '../lib/izborUcenika';
import { Modal } from './Polja';

export function IzborSifre({ onIzaberi }: { onIzaberi: (sifra: string) => void }) {
  const [otvoreno, setOtvoreno] = useState(false);
  const [upit, setUpit] = useState('');
  const { ucenici } = useImenik();
  const zatvori = useCallback(() => setOtvoreno(false), []);
  const lista = otvoreno ? prijedloziUcenika(ucenici, upit) : [];
  return <>
    <button className="dugme malo" type="button" onClick={() => { setUpit(''); setOtvoreno(true); }}>Ubaci šifru učenika</button>
    {otvoreno && <Modal naslov="Pronađi učenika" onZatvori={zatvori}>
      <label className="polje">Ime, prezime, razred ili šifra
        <input type="search" autoComplete="off" value={upit} onChange={(e) => setUpit(e.target.value)} />
      </label>
      <ul className="lista">{lista.map((u) => <li key={u.sifra}>
        <button className="stavka" type="button" onClick={() => { onIzaberi(u.sifra); setOtvoreno(false); }}>
          <strong>{[u.ime, u.prezime].filter(Boolean).join(' ')}</strong> {u.sifra} · {u.razred}
        </button>
      </li>)}</ul>
      {!lista.length && <p role="status">Nema učenika za ovaj upit.</p>}
      <button className="dugme" type="button" onClick={zatvori}>Zatvori</button>
    </Modal>}
  </>;
}
