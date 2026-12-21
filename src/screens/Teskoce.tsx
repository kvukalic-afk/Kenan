import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { sacuvajPostavke, sacuvajUcenika } from '../db/repo';
import { Ikona } from '../components/Ikona';
import { Modal, Polje, Prazno } from '../components/Polja';
import { Zaglavlje } from '../components/Okvir';
import { useToast } from '../components/Toast';
import { useImenik, usePostavke } from '../lib/podaci';
import { parsirajSpisak, uskladi } from '../lib/teskoce';
import { punoIme, type Ucenik } from '../types';

export function Teskoce({ urediSifru }: { urediSifru?: string }) {
  const toast = useToast();
  const postavke = usePostavke();
  const { razrednik } = useImenik();
  const ucenici = useLiveQuery(() => db.ucenici.toArray(), []) ?? [];
  const [samoZadaci, setSamoZadaci] = useState(false);
  const [uredi, setUredi] = useState<Ucenik | null>(null);
  const [otvorenoIz, setOtvorenoIz] = useState(false);
  const [uvoz, setUvoz] = useState(false);
  const [kontakti, setKontakti] = useState<string | null>(null);
  const lista = useMemo(() => ucenici.filter((u) => u.sTeskocama && (!samoZadaci || u.teskoceZadatak))
    .sort((a, b) => a.razred.localeCompare(b.razred, 'bs', { numeric: true }) || (a.prezime || '').localeCompare(b.prezime || '', 'bs')), [ucenici, samoZadaci]);
  if (urediSifru && !otvorenoIz) {
    const u = ucenici.find((x) => x.sifra === urediSifru);
    if (u) { setOtvorenoIz(true); setUredi(u); }
  }
  const brojZadataka = ucenici.filter((u) => u.sTeskocama && u.teskoceZadatak).length;

  return (
    <>
      <Zaglavlje naslov="Učenici s teškoćama" nazadNa="/ucenici" />
      <main className="sadrzaj">
        <div className="info-traka"><Ikona ime="zastava" /><span>Zakon USK čl. 23: individualni program za svakog učenika s teškoćama, uz nalaz (CRIP, Stručno tijelo, komisija). Standardi USK čl. 35–38: Stručno tijelo (CRIP Bihać, drugostepeno CRIP Cazin) vodi Registar i izrađuje lično usmjereni plan podrške. Spisak je povjerljiv.</span></div>
        <div className="red-dugmadi" style={{ marginBottom: 10 }}>
          <button type="button" className="dugme primarno" onClick={() => setUvoz(true)}><Ikona ime="plus" /> Dodaj / uvezi spisak</button>
          <a className="dugme" href="#/print/teskoce"><Ikona ime="print" /> Print spiska</a>
          <button type="button" className="dugme" onClick={() => setKontakti(postavke.teskoceKontakti ?? '')}>☎ Kontakti</button>
        </div>
        {postavke.teskoceKontakti && <p className="malo blijedo" style={{ whiteSpace: 'pre-wrap', marginTop: 0 }}>☎ {postavke.teskoceKontakti}</p>}
        <div className="chipovi" style={{ marginBottom: 8 }}>
          <button type="button" className="chip mali" aria-pressed={!samoZadaci} onClick={() => setSamoZadaci(false)}>Svi ({ucenici.filter((u) => u.sTeskocama).length})</button>
          <button type="button" className="chip mali" aria-pressed={samoZadaci} onClick={() => setSamoZadaci(true)}>Otvoreni zadaci ({brojZadataka})</button>
        </div>
        {lista.length === 0 ? <Prazno>Nema učenika na spisku. Dodaj ih dugmetom iznad.</Prazno> : (
          <ul className="lista">
            {lista.map((u) => (
              <li key={u.id}>
                <div className="stavka">
                  <span className="vrsta instrument" aria-hidden />
                  <a className="glavno" href={`#/ucenici/${encodeURIComponent(u.sifra)}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                    <span className="red1">{punoIme(u) || u.sifra} <span className="blijedo malo">{u.razred}{razrednik.get(u.razred) ? ` · ${razrednik.get(u.razred)}` : ''}</span></span>
                    <span className="red2">{u.teskoce || 'nalaz nije upisan'}</span>
                    {u.teskoceZadatak && <span className="oznaka narandzasta" style={{ marginTop: 4, display: 'inline-block' }}>⏳ {u.teskoceZadatak}</span>}
                  </a>
                  <button type="button" className="ikona-dugme" aria-label="Uredi" onClick={() => setUredi(u)}><Ikona ime="uredi" /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
      {uredi && <UrediTeskoce u={uredi} onZatvori={() => setUredi(null)} />}
      {uvoz && <UvozSpiska ucenici={ucenici} onZatvori={() => setUvoz(false)} />}
      {kontakti !== null && (
        <Modal naslov="Kontakti (Stručno tijelo, CRIP…)" onZatvori={() => setKontakti(null)}>
          <textarea rows={5} value={kontakti} onChange={(e) => setKontakti(e.target.value)} placeholder={'npr. Prvostepeno stručno tijelo / CRIP Bihać (JU OŠ „Harmani II“) – telefon\nCRIP Cazin (JU OŠ „Cazin II“) – telefon'} />
          <div className="red-dugmadi"><button type="button" className="dugme primarno" onClick={async () => { await sacuvajPostavke({ teskoceKontakti: kontakti.trim() }); setKontakti(null); toast('Sačuvano ✓'); }}>Sačuvaj</button></div>
        </Modal>
      )}
    </>
  );
}

export function UrediTeskoce({ u, onZatvori }: { u: Ucenik; onZatvori: () => void }) {
  const toast = useToast();
  const [nalaz, setNalaz] = useState(u.teskoce ?? '');
  const [zadatak, setZadatak] = useState(u.teskoceZadatak ?? '');
  const snimi = async (naSpisku: boolean) => {
    await sacuvajUcenika({ ...u, sTeskocama: naSpisku, teskoce: nalaz.trim(), teskoceZadatak: zadatak.trim() });
    toast(naSpisku ? 'Sačuvano ✓' : 'Uklonjen sa spiska');
    onZatvori();
  };
  return (
    <Modal naslov={`Teškoće – ${punoIme(u) || u.sifra}`} onZatvori={onZatvori}>
      <Polje labela="Nalazi i podrška (CRIP, komisija, psiholog, Stručno tijelo, godina)" id="t-nalaz">
        <textarea id="t-nalaz" rows={3} value={nalaz} onChange={(e) => setNalaz(e.target.value)} placeholder="npr. CRIP 2024, 2025; nalaz psihologa 2024" />
      </Polje>
      <Polje labela="Otvoren zadatak (prazno kad je gotovo)" id="t-zad">
        <input id="t-zad" type="text" value={zadatak} onChange={(e) => setZadatak(e.target.value)} placeholder="npr. ispuniti obrazac za Stručno tijelo" />
      </Polje>
      <div className="chipovi" style={{ marginBottom: 8 }}>
        {['ispuniti obrazac', 'poslati obrazac', 'ispuniti zahtjev', 'provjeriti nalaz', 'pribaviti nalaz i mišljenje psihologa'].map((x) => <button key={x} type="button" className="chip mali" onClick={() => setZadatak(x)}>{x}</button>)}
        {zadatak && <button type="button" className="chip mali" onClick={() => setZadatak('')}>✓ gotovo</button>}
      </div>
      <div className="red-dugmadi">
        {u.sTeskocama && <button type="button" className="dugme opasno" onClick={() => void snimi(false)}>Ukloni sa spiska</button>}
        <button type="button" className="dugme primarno" onClick={() => void snimi(true)}>Sačuvaj</button>
      </div>
    </Modal>
  );
}

function UvozSpiska({ ucenici, onZatvori }: { ucenici: Ucenik[]; onZatvori: () => void }) {
  const toast = useToast();
  const [tekst, setTekst] = useState('');
  const plan = useMemo(() => uskladi(parsirajSpisak(tekst), ucenici), [tekst, ucenici]);
  const sacuvaj = async () => {
    for (const s of plan) {
      if (s.ucenik) await sacuvajUcenika({ ...s.ucenik, sTeskocama: true, teskoce: [s.ucenik.teskoce, s.r.nalaz].filter(Boolean).join('; '), teskoceZadatak: s.r.zadatak || s.ucenik.teskoceZadatak || '' });
      else await sacuvajUcenika({ sifra: s.novaSifra!, ime: s.ime, prezime: s.prezime, razred: s.r.razred, status: 'Aktivan', uPracenju: false, napomena: '', sTeskocama: true, teskoce: s.r.nalaz, teskoceZadatak: s.r.zadatak });
    }
    toast(`Upisano ${plan.length} učenika ✓`);
    onZatvori();
  };
  return (
    <Modal naslov="Dodaj učenike s teškoćama" onZatvori={onZatvori}>
      <p className="malo blijedo" style={{ marginTop: 0 }}>Jedan učenik po redu: <code>Ime Prezime ; razred ; nalazi ; zadatak</code>. Razred može biti „III“ ili „6-3“. Postojeći učenici se prepoznaju po imenu, a novi dobiju sljedeću šifru.</p>
      <textarea rows={8} value={tekst} onChange={(e) => setTekst(e.target.value)} placeholder={'Ime Prezime ; III ; CRIP 2024, 2025 ;\nIme Prezime ; VIII ; ; poslati obrazac'} style={{ fontFamily: 'ui-monospace, monospace', fontSize: '0.85rem' }} />
      {plan.length > 0 && (
        <ul className="malo" style={{ maxHeight: 220, overflow: 'auto', paddingLeft: 18 }}>
          {plan.map((s) => <li key={s.r.red}><strong>{s.ime} {s.prezime}</strong> · {s.ucenik ? `postojeći ${s.ucenik.sifra} (${s.ucenik.razred})` : `NOVI ${s.novaSifra}, razred ${s.r.razred || '?'}`}{s.r.nalaz ? ` · ${s.r.nalaz}` : ''}{s.r.zadatak ? ` · ⏳ ${s.r.zadatak}` : ''}</li>)}
        </ul>
      )}
      <div className="red-dugmadi"><button type="button" className="dugme primarno" disabled={!plan.length} onClick={() => void sacuvaj()}>Upiši {plan.length || ''}</button></div>
    </Modal>
  );
}
