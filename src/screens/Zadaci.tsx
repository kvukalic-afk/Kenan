// Kognitivni zadaci na računaru/tabletu + kalkulator standardnih rezultata + analiza profila.
// Svaki zadatak ima uputu, vježbu s povratnom informacijom i test bez povratne informacije.
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { Ikona } from '../components/Ikona';
import { formatVrijednosti, type Instrument, type Rezultat } from '../lib/instrumenti';
import {
  analizaProfila, BOJE_STROOP, BROJ_MATRICA, CORSI_KOCKA, CORSI_KOCKE, LIKOVI_ROTACIJE, matrica, nivoRazreda, NIZOVI_CIFARA, NIZOVI_CORSI, omjerBA,
  OZNAKE_A, OZNAKE_B, percentilIz, percentilniRang, poIntervalima, POVEZIVANJE_H, POVEZIVANJE_R, POVEZIVANJE_W, prekiniRaspon, protokolRaspona, RASPORED,
  rezultatRaspona, rezultatStroop, vrijednostiStroop, ROTACIJA_POKUSAJI, ROTACIJA_VJEZBA, SIFRIRANJE_NIZ, SIFRIRANJE_SEKUNDE, SIFRIRANJE_VJEZBA, SIMBOLI, standardniIzPercentila,
  STROOP, type Celije, type Figura, type IshodRaspona, type Oblik, type OdgovorStroop, type PokusajStroop,
} from '../lib/zadaci';

export interface IshodZadatka { vrijednosti: Record<string, number>; detalji: string }
type Gotovo = (i: IshodZadatka) => void;

const sada = () => performance.now();
const zaokruzi = (x: number, dec = 0) => Math.round(x * 10 ** dec) / 10 ** dec;

function useTipke(fn: (e: KeyboardEvent) => void, aktivno = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!aktivno) return;
    const h = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('input, textarea, select')) return;
      ref.current(e);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [aktivno]);
}

function Scena({ naslov, napredak, onPrekini, children }: { naslov: string; napredak?: string; onPrekini?: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [cijeli, setCijeli] = useState(false);
  useEffect(() => {
    const h = () => setCijeli(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', h);
    return () => {
      document.removeEventListener('fullscreenchange', h);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);
  return (
    <div className="zadatak-scena" ref={ref}>
      <div className="zadatak-traka">
        <strong>{naslov}</strong>
        {napredak && <span className="zadatak-napredak">{napredak}</span>}
        <span className="rastegni" />
        {document.fullscreenEnabled && (
          <button type="button" className="dugme" onClick={() => void (cijeli ? document.exitFullscreen() : ref.current?.requestFullscreen())}>
            {cijeli ? 'Izađi iz cijelog ekrana' : '⛶ Cijeli ekran'}
          </button>
        )}
        {onPrekini && <button type="button" className="dugme" onClick={onPrekini}>Prekini</button>}
      </div>
      <div className="zadatak-sadrzaj">{children}</div>
    </div>
  );
}

function Uputa({ naslov, children, dugme, onDalje, sporedno }: { naslov: string; children: ReactNode; dugme: string; onDalje: () => void; sporedno?: ReactNode }) {
  useTipke((e) => { if (e.key === 'Enter') { e.preventDefault(); onDalje(); } });
  return (
    <div className="zadatak-uputa">
      <h3>{naslov}</h3>
      {children}
      <div className="red-dugmadi">
        {sporedno}
        <button type="button" className="dugme primarno" onClick={onDalje} autoFocus>{dugme}</button>
      </div>
    </div>
  );
}

export function ZadatakPokretac({ ins, onGotovo, onOdustani }: { ins: Instrument; onGotovo: Gotovo; onOdustani: () => void }) {
  const p = { onGotovo, onOdustani };
  switch (ins.id) {
    case 'matrice': return <Matrice {...p} />;
    case 'rasponcifara': return <RasponCifara {...p} />;
    case 'corsi': return <Corsi {...p} />;
    case 'rotacija': return <Rotacija {...p} />;
    case 'povezivanje': return <Povezivanje {...p} />;
    case 'stroop': return <Stroop {...p} />;
    case 'sifriranje': return <Sifriranje {...p} />;
    case 'fluentnost': return <Fluentnost {...p} />;
    default: return <p>Nepoznat zadatak.</p>;
  }
}
interface PropsZadatka { onGotovo: Gotovo; onOdustani: () => void }

// ======================= Matrice =======================

const POZICIJE: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[30, 50], [70, 50]],
  3: [[50, 28], [28, 71], [72, 71]],
  4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
};
const VELICINE = [12, 18, 25];

function pravilni(n: number, r: number, poc = -90): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const a = ((poc + (360 * i) / n) * Math.PI) / 180;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
}
function putanjaOblika(o: Oblik, s: number): string {
  const poly = (t: [number, number][]) => `M${t.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
  switch (o) {
    case 'kvadrat': return poly([[-s * 0.85, -s * 0.85], [s * 0.85, -s * 0.85], [s * 0.85, s * 0.85], [-s * 0.85, s * 0.85]]);
    case 'trokut': return poly(pravilni(3, s * 1.15));
    case 'romb': return poly([[0, -s * 1.15], [s * 0.78, 0], [0, s * 1.15], [-s * 0.78, 0]]);
    case 'sestougao': return poly(pravilni(6, s, 0));
    case 'strelica': return poly([[0, -s], [s * 0.82, -s * 0.05], [s * 0.3, -s * 0.05], [s * 0.3, s], [-s * 0.3, s], [-s * 0.3, -s * 0.05], [-s * 0.82, -s * 0.05]]);
    case 'krst': { const a = s * 0.33; return poly([[-a, -s], [a, -s], [a, -a], [s, -a], [s, a], [a, a], [a, s], [-a, s], [-a, a], [-s, a], [-s, -a], [-a, -a]]); }
    case 'zvijezda': return poly(Array.from({ length: 10 }, (_, i) => pravilni(10, i % 2 ? s * 0.45 : s * 1.1)[i]));
    default: return `M${-s} 0a${s} ${s} 0 1 0 ${2 * s} 0a${s} ${s} 0 1 0 ${-2 * s} 0Z`;
  }
}

function FiguraSvg({ f }: { f: Figura }) {
  const id = `pr${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const s = VELICINE[f.velicina] * (f.broj === 1 ? 1 : f.broj === 2 ? 0.72 : 0.58);
  const ispuna = f.ispuna === 'puno' ? 'currentColor' : f.ispuna === 'sivo' ? 'var(--mat-sivo)' : f.ispuna === 'pruge' ? `url(#${id})` : 'var(--povrsina)';
  const d = putanjaOblika(f.oblik, s);
  return (
    <svg viewBox="0 0 100 100" className="mat-svg" aria-hidden>
      <defs>
        <pattern id={id} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="5" height="5" fill="var(--povrsina)" /><line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" strokeWidth="2.2" />
        </pattern>
      </defs>
      {(POZICIJE[f.broj] ?? POZICIJE[1]).map(([x, y], i) => (
        <path key={i} d={d} transform={`translate(${x} ${y}) rotate(${f.rotacija})`} fill={ispuna} stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

function MatricaPrikaz({ indeks, izabrano, tacnaOznaka, onIzbor }: { indeks: number; izabrano?: number; tacnaOznaka?: boolean; onIzbor: (i: number) => void }) {
  const m = useMemo(() => matrica(indeks), [indeks]);
  return (
    <div className="mat">
      <div className="mat-mreza" role="img" aria-label="Matrica 3 × 3 kojoj nedostaje donje desno polje">
        {m.celije.map((f, i) => <div key={i} className="mat-polje"><FiguraSvg f={f} /></div>)}
        <div className="mat-polje mat-upitnik">?</div>
      </div>
      <div className="mat-opcije" role="group" aria-label="Ponuđeni odgovori">
        {m.opcije.map((f, i) => (
          <button key={i} type="button" className={`mat-opcija ${izabrano === i ? 'izabrano' : ''} ${tacnaOznaka && i === m.tacna ? 'tacna' : ''}`} onClick={() => onIzbor(i)}>
            <FiguraSvg f={f} /><span>{i + 1}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Matrice({ onGotovo, onOdustani }: PropsZadatka) {
  const [faza, setFaza] = useState<'uvod' | 'primjer' | 'test'>('uvod');
  const [izborPrimjera, setIzborPrimjera] = useState<number>();
  const [i, setI] = useState(1);
  const odg = useRef<{ tacno: boolean; izbor: number; ms: number }[]>([]);
  const t0 = useRef(0);
  const tZad = useRef(0);
  const primjer = useMemo(() => matrica(0), []);

  const zavrsi = (prekinuto = false) => {
    const o = odg.current;
    const tac = o.filter((x) => x.tacno).length;
    const tok = o.map((x, k) => `${k + 1}${x.tacno ? '✓' : `✗(${x.izbor + 1})`}`).join(' ');
    onGotovo({
      vrijednosti: { uk: tac, vri: zaokruzi((sada() - t0.current) / 1000) },
      detalji: `${prekinuto ? `Prekinuto nakon ${o.length}. zadatka (ostali netačni). ` : ''}Tok: ${tok}. Vrijeme po zadatku (s): ${o.map((x) => zaokruzi(x.ms / 1000)).join(', ')}.`,
    });
  };
  const izbor = (k: number) => {
    const m = matrica(i);
    odg.current.push({ tacno: k === m.tacna, izbor: k, ms: sada() - tZad.current });
    tZad.current = sada();
    if (i >= BROJ_MATRICA) zavrsi();
    else setI(i + 1);
  };
  useTipke((e) => {
    const n = Number(e.key);
    if (n >= 1 && n <= 6) {
      if (faza === 'test') izbor(n - 1);
      else if (faza === 'primjer' && izborPrimjera === undefined) setIzborPrimjera(n - 1);
    }
  }, faza !== 'uvod');

  return (
    <Scena naslov="Matrice" napredak={faza === 'test' ? `Zadatak ${i} od ${BROJ_MATRICA}` : 'Uputa'} onPrekini={faza === 'test' && odg.current.length ? () => zavrsi(true) : onOdustani}>
      {faza === 'uvod' && (
        <Uputa naslov="Uputa (pročitaj djetetu)" dugme="Pokaži primjer" onDalje={() => setFaza('primjer')}>
          <p>„Pogledaj ove slike. Slike se mijenjaju po nekom pravilu – s lijeva na desno i odozgo prema dolje. Jedna slika nedostaje. Ispod je šest slika, a samo jedna tačno pristaje na mjesto upitnika. Pokaži koja.“</p>
          <p className="malo blijedo">Dijete bira mišem, prstom ili tipkama 1–6. Nema vremenskog ograničenja, ali bilježi se vrijeme. Nakon primjera nema povratne informacije.</p>
        </Uputa>
      )}
      {faza === 'primjer' && (
        <>
          <MatricaPrikaz indeks={0} izabrano={izborPrimjera} tacnaOznaka={izborPrimjera !== undefined} onIzbor={(k) => izborPrimjera === undefined && setIzborPrimjera(k)} />
          {izborPrimjera !== undefined && (
            <div className="zadatak-povratna">
              {izborPrimjera === primjer.tacna ? <p>✓ Tačno! U svakom redu broj kvadrata raste: jedan, dva, tri.</p> : <p>Pogledaj: u svakom redu broj kvadrata raste – jedan, dva, tri. Zato su tri kvadrata (označeno zeleno).</p>}
              <div className="red-dugmadi">
                {izborPrimjera !== primjer.tacna && <button type="button" className="dugme" onClick={() => setIzborPrimjera(undefined)}>Pokušaj ponovo</button>}
                <button type="button" className="dugme primarno" onClick={() => { setFaza('test'); t0.current = sada(); tZad.current = sada(); }}>Počni zadatke</button>
              </div>
            </div>
          )}
        </>
      )}
      {faza === 'test' && <MatricaPrikaz key={i} indeks={i} onIzbor={izbor} />}
    </Scena>
  );
}

// ======================= Raspon cifara (vodi psiholog) =======================

function glasZaCifre(): SpeechSynthesisVoice | undefined {
  if (!('speechSynthesis' in window)) return undefined;
  return window.speechSynthesis.getVoices().find((v) => /^(bs|hr|sr)/i.test(v.lang));
}
function izgovori(niz: number[]) {
  const glas = glasZaCifre();
  if (!glas) return;
  window.speechSynthesis.cancel();
  niz.forEach((c, k) => setTimeout(() => {
    const u = new SpeechSynthesisUtterance(String(c));
    u.voice = glas; u.lang = glas.lang; u.rate = 0.9;
    window.speechSynthesis.speak(u);
  }, k * 1000));
}

function RasponCifara({ onGotovo, onOdustani }: PropsZadatka) {
  const [faza, setFaza] = useState<'uvod' | 'naprijed' | 'uvodNazad' | 'nazad'>('uvod');
  const [i, setI] = useState(0);
  const [ishodi, setIshodi] = useState<IshodRaspona[]>([]);
  const [imaGlas, setImaGlas] = useState(false);
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const p = () => setImaGlas(!!glasZaCifre());
    p();
    window.speechSynthesis.addEventListener?.('voiceschanged', p);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', p);
  }, []);
  const smjer: IshodRaspona['smjer'] = faza === 'nazad' ? 'nazad' : 'naprijed';
  const lista = NIZOVI_CIFARA[smjer];
  const zavrsi = (sve: IshodRaspona[]) => {
    const r = rezultatRaspona(sve);
    onGotovo({ vrijednosti: { uk: r.uk, nap: r.nap, naz: r.naz }, detalji: protokolRaspona(sve) });
  };
  const oznaci = (tacno: boolean) => {
    const p = lista[i];
    const nova = [...ishodi, { smjer, duzina: p.duzina, tacno }];
    setIshodi(nova);
    const kraj = (i % 2 === 1 && prekiniRaspon(nova, smjer, p.duzina)) || i + 1 >= lista.length;
    if (!kraj) setI(i + 1);
    else if (smjer === 'naprijed') { setFaza('uvodNazad'); setI(0); }
    else zavrsi(nova);
  };
  useTipke((e) => {
    if (e.key === 't' || e.key === 'T') oznaci(true);
    if (e.key === 'n' || e.key === 'N') oznaci(false);
  }, faza === 'naprijed' || faza === 'nazad');
  const p = lista[i];

  return (
    <Scena naslov="Raspon cifara" napredak={faza === 'naprijed' || faza === 'nazad' ? `${faza === 'naprijed' ? 'Unaprijed' : 'Unazad'} · niz od ${p.duzina} cifara, ${i % 2 + 1}. pokušaj` : 'Uputa'} onPrekini={ishodi.length ? () => zavrsi(ishodi) : onOdustani}>
      {faza === 'uvod' && (
        <Uputa naslov="Unaprijed – uputa (pročitaj djetetu)" dugme="Počni" onDalje={() => setFaza('naprijed')}>
          <p>„Reći ću ti nekoliko brojeva. Slušaj pažljivo, a kad završim, ponovi ih istim redom. Na primjer, ako kažem {NIZOVI_CIFARA.vjezba.naprijed.join(' – ')}, ti kažeš {NIZOVI_CIFARA.vjezba.naprijed.join(' – ')}.“</p>
          <p className="malo blijedo">Čitaj ravnomjerno, jednu cifru u sekundi, bez grupisanja i naglašavanja; na kraju niza spusti ton. Ne ponavljaj niz. Označi Tačno (tipka T) ili Netačno (N). App prekida kad dijete pogriješi oba pokušaja iste dužine.</p>
        </Uputa>
      )}
      {faza === 'uvodNazad' && (
        <Uputa naslov="Unazad – uputa (pročitaj djetetu)" dugme="Počni unazad" onDalje={() => setFaza('nazad')}>
          <p>„Sad ću opet reći nekoliko brojeva, ali ti ih ponovi OBRNUTIM redom – od zadnjeg prema prvom. Ako kažem {NIZOVI_CIFARA.vjezba.nazad.join(' – ')}, ti kažeš {[...NIZOVI_CIFARA.vjezba.nazad].reverse().join(' – ')}.“</p>
          <p className="malo blijedo">Ako dijete pogriješi primjer, objasni ga još jednom. Zatim počni.</p>
        </Uputa>
      )}
      {(faza === 'naprijed' || faza === 'nazad') && (
        <div className="raspon">
          <div className="raspon-niz" aria-label="Niz za čitanje">{p.niz.join('  ')}</div>
          {faza === 'nazad' && <div className="raspon-ocekivano">Tačan odgovor: <strong>{[...p.niz].reverse().join(' ')}</strong></div>}
          <div className="raspon-dugmad">
            <button type="button" className="dugme zadatak-ne" onClick={() => oznaci(false)}>✗ Netačno <kbd>N</kbd></button>
            <button type="button" className="dugme primarno" onClick={() => oznaci(true)}>✓ Tačno <kbd>T</kbd></button>
          </div>
          {imaGlas && <button type="button" className="dugme" onClick={() => izgovori(p.niz)}>🔊 Neka app izgovori niz</button>}
        </div>
      )}
    </Scena>
  );
}

// ======================= Corsi kocke =======================

function Corsi({ onGotovo, onOdustani }: PropsZadatka) {
  type Faza = 'uvod' | 'vjezba' | 'naprijed' | 'uvodNazad' | 'vjezbaNazad' | 'nazad';
  const [faza, setFaza] = useState<Faza>('uvod');
  const [i, setI] = useState(0);
  const [stanje, setStanje] = useState<'prikaz' | 'odgovor' | 'pauza'>('pauza');
  const [upaljena, setUpaljena] = useState<number | null>(null);
  const [klikovi, setKlikovi] = useState<number[]>([]);
  const [povratna, setPovratna] = useState('');
  const [ishodi, setIshodi] = useState<IshodRaspona[]>([]);
  const [krug, setKrug] = useState(0);
  const nazad = faza === 'nazad' || faza === 'vjezbaNazad';
  const vjezba = faza === 'vjezba' || faza === 'vjezbaNazad';
  const lista = nazad ? NIZOVI_CORSI.nazad : NIZOVI_CORSI.naprijed;
  const niz = vjezba ? NIZOVI_CORSI.vjezba : lista[i]?.niz ?? [];

  useEffect(() => {
    if (!['vjezba', 'naprijed', 'vjezbaNazad', 'nazad'].includes(faza)) return;
    setKlikovi([]); setPovratna(''); setStanje('prikaz');
    const t: number[] = [];
    niz.forEach((b, k) => {
      t.push(window.setTimeout(() => setUpaljena(b), 600 + k * 1000));
      t.push(window.setTimeout(() => setUpaljena(null), 600 + k * 1000 + 700));
    });
    t.push(window.setTimeout(() => setStanje('odgovor'), 600 + niz.length * 1000));
    return () => t.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faza, i, krug]);

  const zavrsi = (sve: IshodRaspona[]) => {
    const r = rezultatRaspona(sve);
    onGotovo({ vrijednosti: { uk: r.uk, nap: r.nap, naz: r.naz }, detalji: protokolRaspona(sve) });
  };
  const klik = (b: number) => {
    if (stanje !== 'odgovor') return;
    const k = [...klikovi, b];
    setKlikovi(k);
    setUpaljena(b);
    window.setTimeout(() => setUpaljena((x) => (x === b ? null : x)), 250);
    if (k.length < niz.length) return;
    const ocekivano = nazad ? [...niz].reverse() : niz;
    const tacno = k.every((x, j) => x === ocekivano[j]);
    setStanje('pauza');
    if (vjezba) {
      setPovratna(tacno ? '✓ Tačno!' : `Nije tačno. Redoslijed je bio ${ocekivano.map((x) => niz.indexOf(x) + 1).join(' – ')}. Pokušajmo još jednom.`);
      return;
    }
    const smjer: IshodRaspona['smjer'] = nazad ? 'nazad' : 'naprijed';
    const nova = [...ishodi, { smjer, duzina: niz.length, tacno }];
    setIshodi(nova);
    const kraj = (i % 2 === 1 && prekiniRaspon(nova, smjer, niz.length)) || i + 1 >= lista.length;
    window.setTimeout(() => {
      if (!kraj) setI(i + 1);
      else if (!nazad) { setI(0); setFaza('uvodNazad'); }
      else zavrsi(nova);
    }, 900);
  };

  const ploca = (
    <div className="corsi">
      <svg viewBox="0 0 400 330" className="corsi-ploca" role="group" aria-label="Kocke">
        {CORSI_KOCKE.map((p, b) => (
          <rect key={b} x={p.x} y={p.y} width={CORSI_KOCKA} height={CORSI_KOCKA} rx="8" className={`corsi-kocka ${upaljena === b ? 'upaljena' : ''} ${stanje === 'odgovor' ? 'aktivna' : ''}`}
            onPointerDown={(e) => { e.preventDefault(); klik(b); }} />
        ))}
      </svg>
      <div className="corsi-status">
        {stanje === 'prikaz' && 'Gledaj…'}
        {stanje === 'odgovor' && `Sad ti: klikni ${nazad ? 'OBRNUTIM' : 'istim'} redom (${klikovi.length}/${niz.length})`}
        {stanje === 'pauza' && !povratna && ' '}
      </div>
      {povratna && (
        <div className="zadatak-povratna">
          <p>{povratna}</p>
          <div className="red-dugmadi">
            <button type="button" className="dugme" onClick={() => setKrug((x) => x + 1)}>Ponovi vježbu</button>
            <button type="button" className="dugme primarno" onClick={() => { setI(0); setFaza(nazad ? 'nazad' : 'naprijed'); }}>Počni zadatak</button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Scena naslov="Corsijeve kocke" napredak={vjezba ? 'Vježba' : faza === 'naprijed' || faza === 'nazad' ? `${nazad ? 'Unazad' : 'Unaprijed'} · ${niz.length} kocke, ${i % 2 + 1}. pokušaj` : 'Uputa'} onPrekini={ishodi.length ? () => zavrsi(ishodi) : onOdustani}>
      {faza === 'uvod' && (
        <Uputa naslov="Uputa (pročitaj djetetu)" dugme="Vježba" onDalje={() => setFaza('vjezba')}>
          <p>„Gledaj kocke. Neke će redom zasvijetliti. Kad prestanu, klikni na iste kocke istim redom kojim su svijetlile.“</p>
          <p className="malo blijedo">Kocke svijetle jedna u sekundi. Dijete odgovara mišem ili prstom. Prekid nakon dva netačna pokušaja iste dužine.</p>
        </Uputa>
      )}
      {faza === 'uvodNazad' && (
        <Uputa naslov="Unazad – uputa" dugme="Vježba unazad" onDalje={() => setFaza('vjezbaNazad')}>
          <p>„Sad klikni kocke OBRNUTIM redom – od zadnje koja je zasvijetlila prema prvoj.“</p>
        </Uputa>
      )}
      {['vjezba', 'naprijed', 'vjezbaNazad', 'nazad'].includes(faza) && ploca}
    </Scena>
  );
}

// ======================= Mentalna rotacija =======================

function LikSvg({ celije, ugao, ogledalo }: { celije: Celije; ugao: number; ogledalo: boolean }) {
  const cx = (Math.min(...celije.map((c) => c[0])) + Math.max(...celije.map((c) => c[0])) + 1) / 2;
  const cy = (Math.min(...celije.map((c) => c[1])) + Math.max(...celije.map((c) => c[1])) + 1) / 2;
  return (
    <svg viewBox="-3.4 -3.4 6.8 6.8" className="rot-lik" aria-hidden>
      <g transform={`rotate(${ugao}) scale(${ogledalo ? -1 : 1} 1) translate(${-cx} ${-cy})`}>
        {celije.map(([x, y]) => <rect key={`${x},${y}`} x={x} y={y} width="1" height="1" className="rot-celija" />)}
      </g>
    </svg>
  );
}

function Rotacija({ onGotovo, onOdustani }: PropsZadatka) {
  const [faza, setFaza] = useState<'uvod' | 'vjezba' | 'uvodTest' | 'test'>('uvod');
  const [i, setI] = useState(0);
  const [prikazan, setPrikazan] = useState(false);
  const [povratna, setPovratna] = useState('');
  const t0 = useRef(0);
  const odg = useRef<{ tacno: boolean; rt: number; ugao: number }[]>([]);
  const lista = faza === 'vjezba' ? ROTACIJA_VJEZBA : ROTACIJA_POKUSAJI;
  const p = lista[i];

  useEffect(() => {
    if (faza !== 'vjezba' && faza !== 'test') return;
    setPrikazan(false); setPovratna('');
    const t = window.setTimeout(() => { setPrikazan(true); t0.current = sada(); }, 500);
    return () => clearTimeout(t);
  }, [faza, i]);

  const zavrsi = () => {
    const o = odg.current;
    const tacni = o.filter((x) => x.tacno);
    const ugao = (u: number) => { const x = o.filter((y) => Math.min(y.ugao, 360 - y.ugao) === u); return `${u}°: ${x.filter((y) => y.tacno).length}/${x.length}`; };
    onGotovo({
      vrijednosti: { uk: tacni.length, rt: tacni.length ? zaokruzi(tacni.reduce((a, b) => a + b.rt, 0) / tacni.length / 1000, 2) : 0 },
      detalji: `Tačno po uglu okretanja – ${[45, 90, 135, 180].map(ugao).join(', ')}. Odgovoreno ${o.length} od ${ROTACIJA_POKUSAJI.length}.`,
    });
  };
  const odgovori = (isti: boolean) => {
    if (!prikazan || povratna) return;
    const tacno = isti === !p.ogledalo;
    if (faza === 'vjezba') {
      setPovratna(tacno ? '✓ Tačno!' : p.ogledalo ? 'Ovo je bio ODRAZ u ogledalu – koliko god ga okrećeš, ne poklapa se.' : 'Ovo je bio ISTI lik, samo okrenut.');
      window.setTimeout(() => { if (i + 1 >= ROTACIJA_VJEZBA.length) setFaza('uvodTest'); else setI(i + 1); }, tacno ? 900 : 2200);
      return;
    }
    odg.current.push({ tacno, rt: sada() - t0.current, ugao: p.ugao });
    if (i + 1 >= ROTACIJA_POKUSAJI.length) zavrsi();
    else setI(i + 1);
  };
  useTipke((e) => {
    if (e.key === 'ArrowLeft' || e.key === 's' || e.key === 'S') odgovori(true);
    if (e.key === 'ArrowRight' || e.key === 'o' || e.key === 'O') odgovori(false);
  }, faza === 'vjezba' || faza === 'test');

  return (
    <Scena naslov="Mentalna rotacija" napredak={faza === 'test' ? `${i + 1} od ${ROTACIJA_POKUSAJI.length}` : faza === 'vjezba' ? `Vježba ${i + 1} od ${ROTACIJA_VJEZBA.length}` : 'Uputa'} onPrekini={faza === 'test' && odg.current.length ? zavrsi : onOdustani}>
      {faza === 'uvod' && (
        <Uputa naslov="Uputa (pročitaj djetetu)" dugme="Vježba" onDalje={() => { setI(0); setFaza('vjezba'); }}>
          <p>„Vidjet ćeš dva lika. Desni je okrenut. Zamisli da ga okrećeš: ako se može poklopiti s lijevim, pritisni ISTI. Ako je kao njegov odraz u ogledalu i nikako se ne može poklopiti, pritisni OGLEDALO. Odgovaraj što brže možeš, ali pazi da bude tačno.“</p>
          <p className="malo blijedo">Tipke: ← ili S = isti, → ili O = ogledalo. Vježba ima povratnu informaciju, test nema.</p>
        </Uputa>
      )}
      {faza === 'uvodTest' && (
        <Uputa naslov="Sad ide pravi zadatak" dugme="Počni" onDalje={() => { setI(0); setFaza('test'); }}>
          <p>„Sad više neću govoriti je li tačno. Radi što brže i tačnije možeš.“</p>
        </Uputa>
      )}
      {(faza === 'vjezba' || faza === 'test') && (
        <div className="rot">
          <div className="rot-par">
            {prikazan ? (<><LikSvg celije={LIKOVI_ROTACIJE[p.lik]} ugao={0} ogledalo={false} /><LikSvg celije={LIKOVI_ROTACIJE[p.lik]} ugao={p.ugao} ogledalo={p.ogledalo} /></>) : <div className="rot-fiks">+</div>}
          </div>
          {povratna && <div className="zadatak-povratna"><p>{povratna}</p></div>}
          <div className="raspon-dugmad">
            <button type="button" className="dugme primarno" disabled={!prikazan} onClick={() => odgovori(true)}><kbd>←</kbd> Isti</button>
            <button type="button" className="dugme primarno" disabled={!prikazan} onClick={() => odgovori(false)}>Ogledalo <kbd>→</kbd></button>
          </div>
        </div>
      )}
    </Scena>
  );
}

// ======================= Povezivanje A/B =======================

type FazaPov = 'uvodA' | 'vjezbaA' | 'testA' | 'uvodB' | 'vjezbaB' | 'testB';
const KONF_POV: Record<'vjezbaA' | 'testA' | 'vjezbaB' | 'testB', { poz: { x: number; y: number }[]; oznake: string[] }> = {
  vjezbaA: { poz: RASPORED.vjezbaA, oznake: OZNAKE_A.slice(0, 8) },
  testA: { poz: RASPORED.a, oznake: OZNAKE_A },
  vjezbaB: { poz: RASPORED.vjezbaB, oznake: OZNAKE_B.slice(0, 8) },
  testB: { poz: RASPORED.b, oznake: OZNAKE_B },
};
const MAKS_POV = 300;

function Povezivanje({ onGotovo, onOdustani }: PropsZadatka) {
  const [faza, setFaza] = useState<FazaPov>('uvodA');
  const [sljedeci, setSljedeci] = useState(0);
  const [pogresan, setPogresan] = useState<number | null>(null);
  const greske = useRef(0);
  const t0 = useRef(0);
  const rez = useRef<{ a?: number; b?: number; ga?: number; gb?: number; prekid: string[] }>({ prekid: [] });
  const k = faza in KONF_POV ? KONF_POV[faza as keyof typeof KONF_POV] : null;

  const pocni = (f: FazaPov) => { setFaza(f); setSljedeci(0); greske.current = 0; t0.current = sada(); };
  const zavrsiDio = (vrijeme: number) => {
    if (faza === 'testA') { rez.current.a = vrijeme; rez.current.ga = greske.current; setFaza('uvodB'); }
    else if (faza === 'testB') {
      rez.current.b = vrijeme; rez.current.gb = greske.current;
      const r = rez.current;
      onGotovo({
        vrijednosti: { a: r.a ?? 0, b: r.b ?? 0, ga: r.ga ?? 0, gb: r.gb ?? 0, uk: omjerBA(r.a ?? 0, r.b ?? 0) },
        detalji: `Dio A: ${formatVrijednosti(r.a ?? 0)} s, greške: ${r.ga}. Dio B: ${formatVrijednosti(r.b ?? 0)} s, greške: ${r.gb}.${r.prekid.length ? ` Prekinuto zbog vremena (${MAKS_POV} s): ${r.prekid.join(', ')}.` : ''}`,
      });
    } else if (faza === 'vjezbaA') pocni('testA');
    else if (faza === 'vjezbaB') pocni('testB');
  };
  useEffect(() => {
    if (faza !== 'testA' && faza !== 'testB') return;
    const t = window.setInterval(() => {
      if ((sada() - t0.current) / 1000 >= MAKS_POV) { rez.current.prekid.push(faza === 'testA' ? 'A' : 'B'); zavrsiDio(MAKS_POV); }
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faza]);

  const klik = (n: number) => {
    if (!k) return;
    if (n < sljedeci) return;
    if (n !== sljedeci) {
      greske.current++;
      setPogresan(n);
      window.setTimeout(() => setPogresan((x) => (x === n ? null : x)), 500);
      return;
    }
    if (n + 1 >= k.oznake.length) {
      const vrijeme = zaokruzi((sada() - t0.current) / 1000, 1);
      setSljedeci(n + 1);
      window.setTimeout(() => zavrsiDio(vrijeme), faza.startsWith('vjezba') ? 700 : 300);
    } else setSljedeci(n + 1);
  };

  const napredak = faza.startsWith('vjezba') ? 'Vježba' : faza === 'testA' ? 'Dio A' : faza === 'testB' ? 'Dio B' : 'Uputa';
  return (
    <Scena naslov="Povezivanje brojeva i slova" napredak={napredak} onPrekini={onOdustani}>
      {faza === 'uvodA' && (
        <Uputa naslov="Dio A – uputa (pročitaj djetetu)" dugme="Vježba" onDalje={() => pocni('vjezbaA')}>
          <p>„Na ekranu su krugovi s brojevima. Klikni ih redom, od 1 do kraja: 1, 2, 3… što brže možeš, ali bez preskakanja. Linija će se sama crtati.“</p>
          <p className="malo blijedo">Pogrešan klik zatreperi crveno i broji se kao greška – dijete samo nastavlja dalje. Vrijeme se mjeri od početka dijela do zadnjeg kruga (najviše {MAKS_POV} s).</p>
        </Uputa>
      )}
      {faza === 'uvodB' && (
        <Uputa naslov="Dio B – uputa (pročitaj djetetu)" dugme="Vježba" onDalje={() => pocni('vjezbaB')}>
          <p>„Sad su na krugovima brojevi i slova. Idi naizmjenično: broj pa slovo, po redu – 1, A, 2, B, 3, C, 4, Č, 5, Ć… Brojevi idu redom, slova po abecedi.“</p>
          <p className="malo blijedo">Slova: A, B, C, Č, Ć, D, Dž, Đ, E, F, G, H. Prije početka provjeri da dijete zna abecedu.</p>
        </Uputa>
      )}
      {k && (
        <div className="pov">
          {faza.startsWith('vjezba') && sljedeci === 0 && <p className="malo blijedo" style={{ textAlign: 'center', margin: '0 0 6px' }}>Vježba – počni od kruga „1“.</p>}
          <svg viewBox={`0 0 ${POVEZIVANJE_W} ${POVEZIVANJE_H}`} className="pov-ploca" role="group" aria-label="Krugovi za povezivanje">
            {sljedeci > 1 && <polyline points={k.poz.slice(0, sljedeci).map((p) => `${p.x},${p.y}`).join(' ')} className="pov-linija" />}
            {k.poz.map((p, n) => (
              <g key={n} className={`pov-krug ${n < sljedeci ? 'gotov' : ''} ${pogresan === n ? 'pogresan' : ''}`} onPointerDown={(e) => { e.preventDefault(); klik(n); }}>
                <circle cx={p.x} cy={p.y} r={POVEZIVANJE_R} />
                <text x={p.x} y={p.y} dy="0.36em" textAnchor="middle">{k.oznake[n]}</text>
                {n === 0 && <text x={p.x} y={p.y + POVEZIVANJE_R + 2.6} textAnchor="middle" className="pov-oznaka">početak</text>}
                {n === k.oznake.length - 1 && <text x={p.x} y={p.y + POVEZIVANJE_R + 2.6} textAnchor="middle" className="pov-oznaka">kraj</text>}
              </g>
            ))}
          </svg>
        </div>
      )}
    </Scena>
  );
}

// ======================= Stroop =======================

type FazaStroop = 'uvod' | 'vjezba' | 'uvodNeutralno' | 'neutralno' | 'uvodMjesovito' | 'mjesovito';
function Stroop({ onGotovo, onOdustani }: PropsZadatka) {
  const [faza, setFaza] = useState<FazaStroop>('uvod');
  const [i, setI] = useState(0);
  const [stanje, setStanje] = useState<'fiks' | 'podrazaj' | 'povratna'>('fiks');
  const [povratna, setPovratna] = useState('');
  const t0 = useRef(0);
  const odg = useRef<OdgovorStroop[]>([]);
  const tajmeri = useRef<number[]>([]);
  const lista: PokusajStroop[] = faza === 'vjezba' ? STROOP.vjezba : faza === 'neutralno' ? STROOP.neutralno : STROOP.mjesovito;
  const radi = faza === 'vjezba' || faza === 'neutralno' || faza === 'mjesovito';
  const p = lista[i];
  const odgovoriRef = useRef<(b: number | null) => void>(() => undefined);

  useEffect(() => {
    if (!radi) return;
    setStanje('fiks'); setPovratna('');
    tajmeri.current = [
      window.setTimeout(() => { setStanje('podrazaj'); t0.current = sada(); }, 450),
      window.setTimeout(() => odgovoriRef.current(null), 450 + 3000),
    ];
    return () => tajmeri.current.forEach(clearTimeout);
  }, [faza, i, radi]);

  const dalje = () => {
    if (i + 1 < lista.length) { setI(i + 1); return; }
    setI(0);
    if (faza === 'vjezba') setFaza('uvodNeutralno');
    else if (faza === 'neutralno') setFaza('uvodMjesovito');
    else {
      const r = rezultatStroop(odg.current);
      const greske = (v: string) => odg.current.filter((x) => x.vrsta === v && !x.tacno).length;
      onGotovo({ vrijednosti: vrijednostiStroop(r), detalji: `Greške/propusti – neutralno: ${greske('neutralno')}, podudarno: ${greske('podudarno')}, nepodudarno: ${greske('nepodudarno')} (od 24 svaki).` });
    }
  };
  odgovoriRef.current = (b: number | null) => {
    if (stanje === 'povratna') return;
    if (b !== null && stanje !== 'podrazaj') return;
    tajmeri.current.forEach(clearTimeout);
    const tacno = b === p.boja;
    if (faza === 'vjezba') {
      setStanje('povratna');
      setPovratna(tacno ? '✓ Tačno' : b === null ? 'Brže! Pritisni boju slova.' : 'Gledaj BOJU slova, ne riječ.');
      window.setTimeout(dalje, tacno ? 600 : 1600);
      return;
    }
    odg.current.push({ vrsta: p.vrsta, tacno, rt: b === null ? 3000 : sada() - t0.current });
    dalje();
  };
  useTipke((e) => {
    const b = BOJE_STROOP.findIndex((x) => x.taster === e.key);
    if (b >= 0) odgovoriRef.current(b);
  }, radi);

  return (
    <Scena naslov="Boje i riječi (Stroop)" napredak={radi ? `${faza === 'vjezba' ? 'Vježba' : faza === 'neutralno' ? 'Dio 1' : 'Dio 2'} · ${i + 1}/${lista.length}` : 'Uputa'} onPrekini={onOdustani}>
      {faza === 'uvod' && (
        <Uputa naslov="Uputa (pročitaj djetetu)" dugme="Vježba" onDalje={() => setFaza('vjezba')}>
          <p>„Na ekranu će se pojavljivati riječi ili znakovi u boji. Ti pritisni dugme iste BOJE kojom je napisano – ne ono što piše. Ako piše PLAVA, a slova su crvena, pritisni CRVENA. Radi što brže možeš, a da bude tačno.“</p>
          <p className="malo blijedo">Najbolje odgovarati tipkama 1 – crvena, 2 – plava, 3 – zelena, 4 – žuta (prst na svakoj tipki). Prije početka provjeri da dijete razlikuje boje i tečno čita.</p>
        </Uputa>
      )}
      {faza === 'uvodNeutralno' && <Uputa naslov="Dio 1" dugme="Počni" onDalje={() => setFaza('neutralno')}><p>„Sad dolaze samo znakovi XXXX u boji. Pritisni njihovu boju.“</p></Uputa>}
      {faza === 'uvodMjesovito' && <Uputa naslov="Dio 2" dugme="Počni" onDalje={() => setFaza('mjesovito')}><p>„Sad dolaze riječi. Pazi: pritisni BOJU slova, a ne ono što piše.“</p></Uputa>}
      {radi && (
        <div className="stroop">
          <div className="stroop-pozornica" aria-live="off">
            {stanje === 'fiks' && <span className="stroop-fiks">+</span>}
            {stanje !== 'fiks' && p && <span className="stroop-rijec" style={{ color: BOJE_STROOP[p.boja].boja }}>{p.rijec === null ? 'XXXX' : BOJE_STROOP[p.rijec].rijec}</span>}
          </div>
          <div className="zadatak-povratna-mjesto">{povratna}</div>
          <div className="stroop-dugmad">
            {BOJE_STROOP.map((b) => (
              <button key={b.id} type="button" className="stroop-dugme" onPointerDown={(e) => { e.preventDefault(); odgovoriRef.current(b.id); }}>
                <span className="stroop-boja" style={{ background: b.boja }} />{b.taster} · {b.rijec.toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      )}
    </Scena>
  );
}

// ======================= Šifriranje simbola =======================

function Simbol({ c }: { c: number }) {
  return <svg viewBox="0 0 24 24" className="sif-simbol" aria-hidden><path d={SIMBOLI[c - 1]} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Sifriranje({ onGotovo, onOdustani }: PropsZadatka) {
  const [faza, setFaza] = useState<'uvod' | 'vjezba' | 'uvodTest' | 'test'>('uvod');
  const [i, setI] = useState(0);
  const [povratna, setPovratna] = useState('');
  const [preostalo, setPreostalo] = useState(SIFRIRANJE_SEKUNDE);
  const brojac = useRef({ tac: 0, gre: 0 });
  const t0 = useRef(0);
  const gotovo = useRef(false);

  useEffect(() => {
    if (faza !== 'test') return;
    t0.current = sada();
    const t = window.setInterval(() => {
      const ost = Math.max(0, SIFRIRANJE_SEKUNDE - Math.floor((sada() - t0.current) / 1000));
      setPreostalo(ost);
      if (ost === 0 && !gotovo.current) {
        gotovo.current = true;
        clearInterval(t);
        const b = brojac.current;
        onGotovo({ vrijednosti: { uk: b.tac, gre: b.gre }, detalji: `Za ${SIFRIRANJE_SEKUNDE} s: ${b.tac} tačnih, ${b.gre} grešaka (ukupno ${b.tac + b.gre} odgovora).` });
      }
    }, 200);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [faza]);

  const odgovori = (c: number) => {
    if (faza === 'vjezba') {
      if (povratna) return;
      const ok = c === SIFRIRANJE_VJEZBA[i];
      setPovratna(ok ? '✓ Tačno' : `Ovaj znak je broj ${SIFRIRANJE_VJEZBA[i]} – pogledaj ključ gore.`);
      window.setTimeout(() => { setPovratna(''); if (i + 1 >= SIFRIRANJE_VJEZBA.length) { setI(0); setFaza('uvodTest'); } else setI(i + 1); }, ok ? 500 : 1600);
    } else if (faza === 'test' && !gotovo.current) {
      if (c === SIFRIRANJE_NIZ[i]) brojac.current.tac++;
      else brojac.current.gre++;
      setI(i + 1);
    }
  };
  useTipke((e) => { const n = Number(e.key); if (n >= 1 && n <= 9) odgovori(n); }, faza === 'vjezba' || faza === 'test');
  const trenutni = faza === 'vjezba' ? SIFRIRANJE_VJEZBA[i] : SIFRIRANJE_NIZ[i % SIFRIRANJE_NIZ.length];

  return (
    <Scena naslov="Šifriranje simbola" napredak={faza === 'test' ? `Preostalo ${preostalo} s` : faza === 'vjezba' ? 'Vježba' : 'Uputa'} onPrekini={onOdustani}>
      {faza === 'uvod' && (
        <Uputa naslov="Uputa (pročitaj djetetu)" dugme="Vježba" onDalje={() => setFaza('vjezba')}>
          <p>„Gore je ključ: svaki znak ima svoj broj. U sredini će se pojavljivati znakovi. Za svaki pritisni njegov broj – što brže možeš, ali tačno.“</p>
          <p className="malo blijedo">Odgovara se tipkama 1–9 (gornji red ili numerička tastatura) ili dugmadima na ekranu. Test traje {SIFRIRANJE_SEKUNDE} sekundi.</p>
        </Uputa>
      )}
      {faza === 'uvodTest' && <Uputa naslov="Sad ide pravi zadatak" dugme={`Počni (${SIFRIRANJE_SEKUNDE} s)`} onDalje={() => { setI(0); setFaza('test'); }}><p>„Radi što brže možeš dok ne kažem stop. Ako pogriješiš, samo nastavi.“</p></Uputa>}
      {(faza === 'vjezba' || faza === 'test') && (
        <div className="sif">
          <div className="sif-kljuc" aria-label="Ključ">
            {SIMBOLI.map((_, k) => <div key={k}><Simbol c={k + 1} /><span>{k + 1}</span></div>)}
          </div>
          <div className="sif-podrazaj"><Simbol c={trenutni} /></div>
          <div className="zadatak-povratna-mjesto">{povratna}</div>
          {faza === 'test' && <div className="sif-vrijeme"><span style={{ width: `${(preostalo / SIFRIRANJE_SEKUNDE) * 100}%` }} /></div>}
          <div className="sif-tipke">
            {Array.from({ length: 9 }, (_, k) => <button key={k} type="button" className="dugme" onPointerDown={(e) => { e.preventDefault(); odgovori(k + 1); }}>{k + 1}</button>)}
          </div>
        </div>
      )}
    </Scena>
  );
}

// ======================= Verbalna fluentnost (vodi psiholog) =======================

const ZADACI_FLU = [
  { id: 'sem', naziv: 'Životinje', uputa: '„Reci mi što više životinja možeš. Bilo kojih – domaćih, divljih, ptica, riba… Imaš jednu minutu. Spremno? Počni!“' },
  { id: 'fon', naziv: 'Riječi na glas S', uputa: '„Sad mi reci što više riječi koje počinju glasom S, kao „sunce“. Ne govori imena ljudi ni gradova i ne ponavljaj istu riječ s drugim nastavkom. Imaš jednu minutu. Počni!“' },
] as const;

function Fluentnost({ onGotovo, onOdustani }: PropsZadatka) {
  const [k, setK] = useState(0);
  const [faza, setFaza] = useState<'uvod' | 'traje' | 'gotovo'>('uvod');
  const [vremena, setVremena] = useState<number[]>([]);
  const [pon, setPon] = useState(0);
  const [gre, setGre] = useState(0);
  const [rijeci, setRijeci] = useState('');
  const [preostalo, setPreostalo] = useState(60);
  const t0 = useRef(0);
  const rez = useRef<{ tacne: number; pon: number; gre: number; tekst: string }[]>([]);

  useEffect(() => {
    if (faza !== 'traje') return;
    t0.current = sada();
    const t = window.setInterval(() => {
      const ost = Math.max(0, 60 - Math.floor((sada() - t0.current) / 1000));
      setPreostalo(ost);
      if (ost === 0) { clearInterval(t); setFaza('gotovo'); }
    }, 200);
    return () => clearInterval(t);
  }, [faza]);

  const plus = () => { if (faza === 'traje') setVremena((v) => [...v, sada() - t0.current]); };
  useTipke((e) => { if (e.key === ' ') { e.preventDefault(); plus(); } }, faza === 'traje');

  const sacuvajDio = () => {
    const z = ZADACI_FLU[k];
    rez.current[k] = { tacne: vremena.length, pon, gre, tekst: `${z.naziv}: ${vremena.length} tačnih (po 15 s: ${poIntervalima(vremena).join('/')}), ponavljanja ${pon}, neprihvatljivo ${gre}${rijeci.trim() ? `. Riječi: ${rijeci.trim()}` : ''}` };
    if (k === 0) { setK(1); setFaza('uvod'); setVremena([]); setPon(0); setGre(0); setRijeci(''); setPreostalo(60); return; }
    const [a, b] = rez.current;
    onGotovo({ vrijednosti: { sem: a.tacne, fon: b.tacne, pon: a.pon + b.pon, gre: a.gre + b.gre }, detalji: `${a.tekst}. ${b.tekst}.` });
  };
  const z = ZADACI_FLU[k];

  return (
    <Scena naslov="Verbalna fluentnost" napredak={`${k + 1}/2 · ${z.naziv}`} onPrekini={onOdustani}>
      {faza === 'uvod' && (
        <Uputa naslov={`${z.naziv} – uputa (pročitaj djetetu)`} dugme="Počni – 60 s" onDalje={() => setFaza('traje')}>
          <p>{z.uputa}</p>
          <p className="malo blijedo">Za svaku tačnu riječ pritisni „+1 riječ“ (ili razmaknicu). Ponavljanja i riječi koje ne pripadaju označi posebno. Riječi možeš i zapisati (nije obavezno).</p>
        </Uputa>
      )}
      {faza !== 'uvod' && (
        <div className="flu">
          <div className={`flu-vrijeme ${faza === 'gotovo' ? 'gotovo' : ''}`}>{faza === 'gotovo' ? 'Vrijeme je isteklo' : `${preostalo} s`}</div>
          <div className="flu-brojevi">
            <div><strong>{vremena.length}</strong><span>tačnih</span></div>
            <div><strong>{pon}</strong><span>ponavljanja</span></div>
            <div><strong>{gre}</strong><span>neprihvatljivo</span></div>
          </div>
          <div className="flu-dugmad">
            <button type="button" className="dugme primarno flu-plus" disabled={faza !== 'traje'} onClick={plus}>+1 riječ <kbd>razmak</kbd></button>
            <button type="button" className="dugme" disabled={faza !== 'traje'} onClick={() => setPon((x) => x + 1)}>Ponavljanje</button>
            <button type="button" className="dugme" disabled={faza !== 'traje'} onClick={() => setGre((x) => x + 1)}>Neprihvatljivo</button>
            <button type="button" className="dugme" disabled={!vremena.length} onClick={() => setVremena((v) => v.slice(0, -1))}>Poništi zadnju</button>
          </div>
          <textarea rows={2} value={rijeci} onChange={(e) => setRijeci(e.target.value)} placeholder="Riječi (nije obavezno), npr. pas, mačka, krava…" aria-label="Izgovorene riječi" />
          {faza === 'gotovo' && <button type="button" className="dugme primarno" onClick={sacuvajDio}>{k === 0 ? 'Dalje: riječi na glas S' : 'Završi zadatak'}</button>}
        </div>
      )}
    </Scena>
  );
}

// ======================= Kalkulator standardnih rezultata =======================

const VRSTE = [
  { id: 'ss', naziv: 'Standardni (IQ, indeks)', sr: 100, sd: 15, min: 40, max: 160, korak: 1 },
  { id: 'sk', naziv: 'Skalirani (subtest)', sr: 10, sd: 3, min: 1, max: 19, korak: 1 },
  { id: 't', naziv: 'T-vrijednost', sr: 50, sd: 10, min: 10, max: 90, korak: 1 },
  { id: 'z', naziv: 'z-vrijednost', sr: 0, sd: 1, min: -4, max: 4, korak: 0.01 },
  { id: 'p', naziv: 'Percentil', sr: 0, sd: 0, min: 0.1, max: 99.9, korak: 0.1 },
] as const;

export function kategorijaIQ(ss: number): string {
  if (ss >= 130) return 'Izuzetno visoko';
  if (ss >= 120) return 'Vrlo visoko';
  if (ss >= 110) return 'Visoko prosječno';
  if (ss >= 90) return 'Prosječno';
  if (ss >= 80) return 'Nisko prosječno';
  if (ss >= 70) return 'Vrlo nisko';
  return 'Izuzetno nisko';
}

export function Kalkulator() {
  const [vrsta, setVrsta] = useState<(typeof VRSTE)[number]['id']>('ss');
  const [unos, setUnos] = useState('');
  const v = VRSTE.find((x) => x.id === vrsta)!;
  const broj = Number(unos.replace(',', '.'));
  const z = unos.trim() === '' || Number.isNaN(broj) ? null
    : vrsta === 'p' ? (broj > 0 && broj < 100 ? (standardniIzPercentila(broj, 0, 1000) / 1000) : null)
    : (broj - v.sr) / v.sd;
  const fmt = (x: number, dec = 0) => formatVrijednosti(zaokruzi(x, dec));
  return (
    <section className="kartica">
      <h2>Pretvori rezultat</h2>
      <div className="chipovi" role="group" aria-label="Vrsta rezultata" style={{ marginBottom: 10 }}>
        {VRSTE.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={vrsta === x.id} onClick={() => setVrsta(x.id)}>{x.naziv}</button>)}
      </div>
      <label className="kalk-unos">
        <span>{v.naziv}{v.id !== 'p' ? ` (prosjek ${v.sr}, SD ${v.sd})` : ''}</span>
        <input type="text" inputMode="decimal" value={unos} onChange={(e) => setUnos(e.target.value)} placeholder={`${v.min} – ${v.max}`} autoFocus />
      </label>
      {z !== null && (
        <table className="instr-rez-tabela kalk-tabela">
          <tbody>
            <tr><th scope="row">Standardni (100/15)</th><td className="broj">{fmt(100 + 15 * z)}</td><td>{kategorijaIQ(Math.round(100 + 15 * z))}</td></tr>
            <tr><th scope="row">Skalirani (10/3)</th><td className="broj">{fmt(10 + 3 * z)}</td><td /></tr>
            <tr><th scope="row">T-vrijednost (50/10)</th><td className="broj">{fmt(50 + 10 * z)}</td><td /></tr>
            <tr><th scope="row">z-vrijednost</th><td className="broj">{fmt(z, 2)}</td><td /></tr>
            <tr className="ukupno"><th scope="row">Percentil</th><td className="broj">{formatVrijednosti(percentilIz(z, 0, 1))}</td><td className="blijedo malo">Bolje od oko {Math.round(percentilIz(z, 0, 1))} od 100 vršnjaka</td></tr>
          </tbody>
        </table>
      )}
      <p className="malo blijedo" style={{ marginTop: 10 }}>Kategorija je prema WISC-V. Pretvaranje pretpostavlja normalnu raspodjelu – za ekstremne rezultate je približno.</p>
    </section>
  );
}

// ======================= Percentili i profil indeksa (WISC, Raven) =======================

export function StandardniPanel({ ins, rez }: { ins: Instrument; rez: Rezultat }) {
  const redovi = ins.skale.map((sk) => ({ sk, r: rez.skale.find((x) => x.id === sk.id) })).filter((x) => x.r && x.r.vrijednost !== null && (x.sk.sd || x.sk.percentil));
  if (!redovi.length) return null;
  const profil = ins.profilIndeksa
    ? analizaProfila(ins.profilIndeksa.map((id) => ({ id, vrijednost: rez.skale.find((s) => s.id === id)?.vrijednost ?? NaN })).filter((x) => !Number.isNaN(x.vrijednost)))
    : null;
  const naziv = (id: string) => ins.skale.find((s) => s.id === id)?.naziv ?? id;
  return (
    <section className="kartica">
      <h2>Percentili{profil ? ' i profil' : ''}</h2>
      <div className="prof-indeksi">
        {redovi.map(({ sk, r }) => {
          const v = r!.vrijednost!;
          const ss = sk.percentil ? standardniIzPercentila(v) : sk.sd ? 100 + ((v - (sk.sr ?? 100)) / sk.sd) * 15 : v;
          const pct = Math.max(0, Math.min(100, ((ss - 40) / 120) * 100));
          const oznaka = profil?.stavke.find((s) => s.id === sk.id)?.oznaka;
          return (
            <div key={sk.id} className={`prof-red ${sk.id === 'uk' ? 'ukupno' : ''}`}>
              <div className="prof-naslov">
                <strong>{sk.naziv}</strong>
                <span>{sk.percentil ? `${formatVrijednosti(v)}. percentil · ekvivalent ≈ ${ss}` : `${formatVrijednosti(v)} · ${formatVrijednosti(percentilIz(v, sk.sr, sk.sd))}. percentil`}</span>
              </div>
              <div className="prof-traka" aria-hidden>
                <span className="prof-prosjek" />
                <span className={`prof-tacka ${r!.nivo}`} style={{ left: `${pct}%` }} />
              </div>
              <div className="malo blijedo">{r!.opis}{oznaka === 'snaga' ? ' · ⬆ relativna snaga' : oznaka === 'slabost' ? ' · ⬇ relativna slabost' : ''}</div>
            </div>
          );
        })}
      </div>
      {profil && (
        <div className="prof-analiza">
          <p><strong>Prosjek indeksa: {formatVrijednosti(profil.prosjek)}</strong> · raspon (najviši – najniži): {profil.raspon} bodova.</p>
          {profil.stavke.filter((s) => s.oznaka).map((s) => (
            <p key={s.id}>{s.oznaka === 'snaga' ? '⬆' : '⬇'} {naziv(s.id)}: {s.razlika > 0 ? '+' : ''}{formatVrijednosti(s.razlika)} od prosjeka indeksa – {s.oznaka === 'snaga' ? 'relativna snaga' : 'relativna slabost'}.</p>
          ))}
          {!profil.stavke.some((s) => s.oznaka) && <p>Nijedan indeks ne odstupa od prosjeka indeksa za 15 ili više bodova – profil je ujednačen.</p>}
          {profil.ukupniUpitan && <div className="instr-upozorenje"><Ikona ime="zastava" /> Razlika najvišeg i najnižeg indeksa je {profil.raspon} bodova (≥ 23). Ukupni IQ zato slabo opisuje sposobnosti – u nalazu opiši profil indeksa.</div>}
          <p className="malo blijedo">Prag od 15 bodova je orijentacioni (1 SD). Tačne kritične vrijednosti za uzrast djeteta su u priručniku testa.</p>
        </div>
      )}
    </section>
  );
}

// ======================= Poređenje s drugim testiranim učenicima =======================

const MIN_ZA_POREDJENJE = 8;
export function LokalnoPoredjenje({ ins, rez, razred, testId }: { ins: Instrument; rez: Rezultat; razred: string; testId?: string }) {
  const nivo = nivoRazreda(razred);
  const drugi = useLiveQuery(async () => (await db.testiranja.where('instrument').equals(ins.id).toArray()).filter((t) => t.id !== testId && nivoRazreda(t.razred) === nivo), [ins.id, testId, nivo]);
  if (!drugi || nivo === null) return null;
  const skale = ins.skale.filter((s) => s.smjer && rez.skale.find((r) => r.id === s.id)?.vrijednost != null);
  return (
    <section className="kartica">
      <h2>Poređenje s tvojim učenicima ({nivo}. razred)</h2>
      {drugi.length < MIN_ZA_POREDJENJE ? (
        <p className="malo blijedo">Za poređenje treba bar {MIN_ZA_POREDJENJE} testiranih učenika {nivo}. razreda (sad ih je {drugi.length}). Kad ih bude više, ovdje ćeš vidjeti gdje je ovaj učenik u odnosu na njih – to je tvoja „lokalna norma“.</p>
      ) : (
        <>
          <table className="instr-rez-tabela">
            <tbody>
              {skale.map((s) => {
                const v = rez.skale.find((r) => r.id === s.id)!.vrijednost!;
                const vr = drugi.map((t) => t.rezultat.find((r) => r.id === s.id)?.vrijednost).filter((x): x is number => typeof x === 'number');
                if (vr.length < MIN_ZA_POREDJENJE) return null;
                const pr = percentilniRang(v, vr, s.smjer!);
                return <tr key={s.id}><th scope="row">{s.naziv}</th><td className="broj">{formatVrijednosti(v)}{s.jedinica ? ` ${s.jedinica}` : ''}</td><td>bolje od oko {pr} % ({vr.length} učenika)</td></tr>;
              })}
            </tbody>
          </table>
          <p className="malo blijedo" style={{ marginTop: 8 }}>Poređenje je samo s učenicima koje si testirao/la u appu – nije standardizovana norma.</p>
        </>
      )}
    </section>
  );
}
