import { createPortal } from 'react-dom';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Ikona } from './Ikona';
import { SrociDugme } from './AI';
import { PametnaLista, SpomenutiUcenici, usePametniUnos } from './PametniUnos';
import { diktiranjeChatGPT, transkribuj, type VrstaTeksta } from '../lib/ai';
import { pocniSnimanje, snimanjePodrzano, type Snimac } from '../lib/snimac';
import { dodajDane, danasIso, parsirajPrikaz, prikaz } from '../lib/datum';
import { diktiranjePodrzano, dodajNaKraj, slusaj, type Slusanje } from '../lib/govor';
import { liciNaIme, ocistiSifru, PORUKA_IME } from '../lib/sifra';
import { prijedloziUcenika, type UcenikZaIzbor } from '../lib/izborUcenika';
export type { UcenikZaIzbor } from '../lib/izborUcenika';

// ---------- Okvir polja ----------

export function Polje(props: {
  labela: string;
  id?: string;
  obavezno?: boolean;
  greska?: string;
  upozorenje?: string;
  pomoc?: ReactNode;
  children: ReactNode;
  grupa?: boolean; // za chipove (nema <label for>)
}) {
  return (
    <div className={`polje ${props.greska ? 'ima-gresku' : ''}`} role={props.grupa ? 'group' : undefined} aria-labelledby={props.grupa ? `${props.id}-l` : undefined}>
      {props.grupa ? (
        <span className="labela" id={`${props.id}-l`}>{props.labela}{props.obavezno && <span className="obavezno" aria-hidden>*</span>}</span>
      ) : (
        <label htmlFor={props.id}>{props.labela}{props.obavezno && <span className="obavezno" aria-hidden>*</span>}</label>
      )}
      {props.children}
      {props.greska && <div className="greska-tekst" role="alert">{props.greska}</div>}
      {!props.greska && props.upozorenje && <div className="upozorenje-tekst" role="alert">{props.upozorenje}</div>}
      {props.pomoc && <div className="pomoc">{props.pomoc}</div>}
    </div>
  );
}

// ---------- Chipovi (izbor jednim dodirom) ----------

export function Chipovi({ id, labela, opcije, vrijednost, onChange, obavezno, greska, mozeOdznaciti = true }: {
  id: string; labela: string; opcije: string[]; vrijednost: string; onChange: (v: string) => void; obavezno?: boolean; greska?: string; mozeOdznaciti?: boolean;
}) {
  return (
    <Polje labela={labela} id={id} grupa obavezno={obavezno} greska={greska}>
      <div className="chipovi">
        {opcije.map((o) => (
          <button key={o} type="button" className="chip" aria-pressed={vrijednost === o}
            onClick={() => onChange(vrijednost === o && mozeOdznaciti ? '' : o)}>
            {o}
          </button>
        ))}
      </div>
    </Polje>
  );
}

// ---------- Padajuća lista ----------

export function Izbor({ labela, opcije, vrijednost, onChange, prazno = '— izaberi —' }: {
  labela: string; opcije: string[]; vrijednost: string; onChange: (v: string) => void; prazno?: string;
}) {
  const id = useId();
  return (
    <Polje labela={labela} id={id}>
      <select id={id} value={vrijednost} onChange={(e) => onChange(e.target.value)}>
        <option value="">{prazno}</option>
        {opcije.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </Polje>
  );
}

// ---------- Tekstualno polje koje se samo širi + diktiranje ----------

export function AutoTextarea({ poljeRef, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string; poljeRef?: RefObject<HTMLTextAreaElement> }) {
  const vlastiti = useRef<HTMLTextAreaElement>(null);
  const ref = poljeRef ?? vlastiti;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [props.value, ref]);
  return <textarea ref={ref} {...props} />;
}

export function TekstPolje({ labela, vrijednost, onChange, kratko, placeholder, obavezno, greska, ai, aiKontekst, autoFokus, spominjanje }: {
  labela: string; vrijednost: string; onChange: (v: string) => void; kratko?: boolean; placeholder?: string; obavezno?: boolean; greska?: string;
  /** Prikaži dugme "✨ Sroči stručno" (AI) za ovu vrstu teksta. */
  ai?: VrstaTeksta; aiKontekst?: string; autoFokus?: boolean;
  /** „@ime“ ubacuje šifru učenika, „/fraza“ gotov tekst. Zadano uključeno za duža polja; 'gore' = lista iznad polja (polje na dnu ekrana). */
  spominjanje?: boolean | 'gore';
}) {
  const id = useId();
  const tekstRef = useRef<HTMLTextAreaElement>(null);
  const pametno = usePametniUnos((spominjanje ?? !kratko) !== false, vrijednost, onChange, tekstRef);
  const chatgpt = diktiranjeChatGPT() && snimanjePodrzano();
  const podrzano = chatgpt || diktiranjePodrzano();
  const [stanje, setStanje] = useState<'miruje' | 'slusa' | 'obrada'>('miruje');
  const [greskaMik, setGreskaMik] = useState('');
  const [sekundi, setSekundi] = useState(0);
  const [nivo, setNivo] = useState(0);
  const slusanje = useRef<Slusanje | null>(null);
  const snimac = useRef<Snimac | null>(null);
  const trenutno = useRef(vrijednost);
  trenutno.current = vrijednost;

  useEffect(() => () => { slusanje.current?.zaustavi(); snimac.current?.odustani(); }, []);
  useEffect(() => {
    if (stanje !== 'slusa' || !chatgpt) return;
    const pocetak = Date.now();
    const t = window.setInterval(() => {
      setSekundi(Math.floor((Date.now() - pocetak) / 1000));
      setNivo(snimac.current?.nivo() ?? 0);
    }, 120);
    return () => window.clearInterval(t);
  }, [stanje, chatgpt]);

  const prebaciChatGPT = async () => {
    if (stanje === 'obrada') return;
    if (stanje === 'slusa' && snimac.current) {
      const s = snimac.current;
      snimac.current = null;
      setStanje('obrada');
      try {
        const audio = await s.zaustavi();
        const tekst = await transkribuj(audio);
        if (tekst) onChange(dodajNaKraj(trenutno.current, tekst));
      } catch (e) {
        setGreskaMik((e as Error).message);
      } finally {
        setStanje('miruje');
      }
      return;
    }
    setGreskaMik('');
    try {
      snimac.current = await pocniSnimanje();
      setSekundi(0);
      setStanje('slusa');
    } catch {
      setGreskaMik('Mikrofon nije dozvoljen. Dozvoli ga u postavkama preglednika ili koristi mikrofon na tastaturi.');
    }
  };

  const prebaciPreglednik = () => {
    if (stanje === 'slusa') {
      slusanje.current?.zaustavi();
      return;
    }
    setGreskaMik('');
    const s = slusaj(
      (t) => onChange(dodajNaKraj(trenutno.current, t)),
      (g) => {
        setStanje('miruje');
        slusanje.current = null;
        if (g === 'not-allowed' || g === 'service-not-allowed') setGreskaMik('Mikrofon nije dozvoljen. Dozvoli ga u postavkama preglednika ili koristi mikrofon na tastaturi.');
        else if (g === 'network') setGreskaMik('Diktiranje u pregledniku traži internet. Offline koristi mikrofon na tastaturi telefona.');
        else if (g && g !== 'no-speech' && g !== 'aborted') setGreskaMik('Diktiranje nije uspjelo. Pokušaj ponovo.');
      },
    );
    if (s) {
      slusanje.current = s;
      setStanje('slusa');
    } else setGreskaMik('Diktiranje nije dostupno. Koristi mikrofon na tastaturi telefona.');
  };

  const pomoc = !podrzano ? 'Koristi mikrofon na tastaturi telefona'
    : stanje === 'obrada' ? 'ChatGPT pretvara govor u tekst…'
    : stanje === 'slusa' ? (chatgpt ? `Snimam ${Math.floor(sekundi / 60)}:${String(sekundi % 60).padStart(2, '0')} – dodirni ■ za kraj.` : 'Slušam… dodirni ponovo za kraj.')
    : undefined;

  return (
    <Polje labela={labela} id={id} obavezno={obavezno} greska={greska || greskaMik || undefined} pomoc={pomoc}>
      <div className={`pametno-polje${podrzano ? ' s-mikrofonom' : ''}`}>
        <AutoTextarea id={id} poljeRef={tekstRef} value={vrijednost} onChange={(e) => { onChange(e.target.value); pametno.osvjezi(e.target); }} className={kratko ? 'kratko' : ''}
          rows={kratko ? 1 : 3} placeholder={placeholder} spellCheck lang="bs" autoFocus={autoFokus}
          onKeyDown={pametno.naTipku} onClick={(e) => pametno.osvjezi(e.currentTarget)} onBlur={() => setTimeout(pametno.zatvori, 150)}
          aria-autocomplete="list" aria-controls={pametno.token ? `${id}-pametno` : undefined} aria-expanded={!!pametno.token && pametno.stavke.length > 0} />
        <PametnaLista id={`${id}-pametno`} p={pametno} gore={spominjanje === 'gore'} />
        {podrzano && (
          <button type="button" className={`mikrofon ${stanje === 'slusa' ? 'slusa' : ''} ${stanje === 'obrada' ? 'obrada' : ''} ${chatgpt ? 'chatgpt' : ''}`}
            onClick={() => (chatgpt ? void prebaciChatGPT() : prebaciPreglednik())} disabled={stanje === 'obrada'}
            aria-label={stanje === 'slusa' ? `Zaustavi diktiranje (${labela})` : `Diktiraj: ${labela}`} aria-pressed={stanje === 'slusa'}
            title={chatgpt ? 'Diktiranje (ChatGPT)' : 'Diktiranje'}>
            {stanje === 'obrada' ? <span className="vrtuljak" aria-hidden /> : <Ikona ime={stanje === 'slusa' ? 'stop' : 'mikrofon'} />}
          </button>
        )}
      </div>
      {stanje === 'slusa' && chatgpt && (
        <div className="talas" aria-hidden>
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} style={{ transform: `scaleY(${0.15 + nivo * (0.4 + 0.6 * Math.abs(Math.sin(i * 1.7 + sekundi)))})` }} />
          ))}
        </div>
      )}
      <SpomenutiUcenici p={pametno} />
      {ai && vrijednost.trim().length > 15 && (
        <div style={{ marginTop: 6 }}><SrociDugme tekst={vrijednost} vrsta={ai} kontekst={aiKontekst} onPrihvati={onChange} mali /></div>
      )}
    </Polje>
  );
}

// ---------- Datum (DD.MM.YYYY) ----------

export function DatumPolje({ labela, vrijednost, onChange, obavezno, greska, brzi }: {
  labela: string; vrijednost: string; onChange: (iso: string) => void; obavezno?: boolean; greska?: string; brzi?: { naziv: string; dana: number }[];
}) {
  const id = useId();
  const [tekst, setTekst] = useState(prikaz(vrijednost));
  const [neispravno, setNeispravno] = useState(false);
  const skriveni = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (parsirajPrikaz(tekst) !== vrijednost && !(tekst === '' && vrijednost === '')) setTekst(prikaz(vrijednost));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vrijednost]);

  const promjena = (t: string) => {
    // automatske tačke: 19112026 → 19.11.2026
    let v = t.replace(/[^\d.]/g, '');
    if (/^\d{8}$/.test(v)) v = `${v.slice(0, 2)}.${v.slice(2, 4)}.${v.slice(4)}`;
    setTekst(v);
    if (v === '') { setNeispravno(false); onChange(''); return; }
    const iso = parsirajPrikaz(v);
    setNeispravno(!iso);
    if (iso) onChange(iso);
  };

  const otvoriKalendar = () => {
    const el = skriveni.current;
    if (!el) return;
    el.value = vrijednost || danasIso();
    try {
      (el as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
    } catch {
      el.focus();
      el.click();
    }
  };

  return (
    <Polje labela={labela} id={id} obavezno={obavezno} greska={greska || (neispravno ? 'Upiši datum kao DD.MM.YYYY' : undefined)}>
      <div className="datum-red" style={{ position: 'relative' }}>
        <input id={id} type="text" inputMode="decimal" placeholder="DD.MM.YYYY" value={tekst} autoComplete="off"
          onChange={(e) => promjena(e.target.value)} onBlur={() => { if (!neispravno && vrijednost) setTekst(prikaz(vrijednost)); }} />
        <button type="button" className="dugme" onClick={otvoriKalendar} aria-label={`Kalendar: ${labela}`}><Ikona ime="kalendar" /></button>
        <input ref={skriveni} type="date" className="skriveni-datum" tabIndex={-1} aria-hidden lang="bs"
          onChange={(e) => { if (e.target.value) { onChange(e.target.value); setTekst(prikaz(e.target.value)); setNeispravno(false); } }} />
      </div>
      {brzi && (
        <div className="brzi-datumi">
          {brzi.map((b) => (
            <button key={b.naziv} type="button" className="chip mali" onClick={() => onChange(b.dana === 0 ? danasIso() : dodajDane(danasIso(), b.dana))}>{b.naziv}</button>
          ))}
          {vrijednost && !obavezno && <button type="button" className="chip mali" onClick={() => onChange('')}>Bez datuma</button>}
        </div>
      )}
    </Polje>
  );
}

// ---------- Šifra učenika s autocomplete-om ----------

const imeUcenika = (u: UcenikZaIzbor) => [u.ime, u.prezime].filter(Boolean).join(' ');

function RedPrijedloga({ u }: { u: UcenikZaIzbor }) {
  const ime = imeUcenika(u);
  return (
    <>
      <span><strong>{ime || u.sifra}</strong>{ime && <span className="blijedo"> · {u.sifra}</span>}</span>
      <span className="blijedo">{u.razred}</span>
    </>
  );
}

export function SifraPolje({ labela = 'Učenik (ime ili šifra)', vrijednost, onChange, onIzaberi, ucenici, obavezno, greska, autoFokus, predlozi: predlozenaSifra, razrednik, samoSifra }: {
  labela?: string; vrijednost: string; onChange: (s: string) => void; onIzaberi?: (u: UcenikZaIzbor) => void; ucenici: UcenikZaIzbor[];
  obavezno?: boolean; greska?: string; autoFokus?: boolean; predlozi?: string; razrednik?: (razred: string) => string | undefined;
  /** Polje za upis nove šifre (bez pretrage po imenu) – upozorava ako se upiše ime. */
  samoSifra?: boolean;
}) {
  const [sirovoIme, setSirovoIme] = useState(false);
  const id = useId();
  const [otvoreno, setOtvoreno] = useState(false);
  const [aktivni, setAktivni] = useState(-1);
  // tekst u polju: šifra ili ime koje se traži
  const [tekst, setTekst] = useState(vrijednost);
  useEffect(() => {
    if (ocistiSifru(tekst) !== vrijednost && !(liciNaIme(tekst) && vrijednost === '')) setTekst(vrijednost);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vrijednost]);

  const trazimIme = !samoSifra && liciNaIme(tekst);
  const prijedlozi = prijedloziUcenika(ucenici, tekst);
  const izabran = ucenici.find((u) => u.sifra === vrijednost);
  const tacno = !!izabran && !trazimIme;
  const upozorenje = samoSifra ? sirovoIme : trazimIme && prijedlozi.length === 0 && tekst.trim().length > 2;

  const izaberi = (u: UcenikZaIzbor) => {
    setTekst(u.sifra);
    onChange(u.sifra);
    onIzaberi?.(u);
    setOtvoreno(false);
  };

  const opisIzabranog = izabran
    ? [imeUcenika(izabran), izabran.razred && `razred ${izabran.razred}`, izabran.razred && razrednik?.(izabran.razred) && `razrednik: ${razrednik(izabran.razred)}`].filter(Boolean).join(' · ')
    : '';

  return (
    <Polje labela={labela} id={id} obavezno={obavezno} greska={greska}
      upozorenje={upozorenje ? (samoSifra ? PORUKA_IME : 'Nema učenika s tim imenom. Izaberi s liste ili upiši šifru (npr. U014).') : undefined}
      pomoc={!upozorenje && !greska ? (samoSifra ? 'Slova, brojevi, - i _ (do 20 znakova). Npr. U014' : opisIzabranog ? <strong style={{ color: 'var(--primarna)' }}>✓ {opisIzabranog}</strong> : 'Kucaj ime, prezime ili šifru (npr. U014).') : undefined}>
      <div className="autocomplete">
        <input id={id} type="text" className={trazimIme ? '' : 'sifra-unos'} value={tekst} autoComplete="off" spellCheck={false}
          autoFocus={autoFokus} maxLength={60} role="combobox" aria-expanded={otvoreno && prijedlozi.length > 0} aria-controls={`${id}-lista`} aria-autocomplete="list"
          onChange={(e) => {
            const sirovo = e.target.value;
            setSirovoIme(liciNaIme(sirovo));
            if (!samoSifra && liciNaIme(sirovo)) {
              setTekst(sirovo);
              if (vrijednost) onChange('');
            } else {
              const c = ocistiSifru(sirovo);
              setTekst(c);
              onChange(c);
            }
            setOtvoreno(true);
            setAktivni(-1);
          }}
          onFocus={() => setOtvoreno(true)}
          onBlur={() => setTimeout(() => setOtvoreno(false), 150)}
          onKeyDown={(e) => {
            if (!otvoreno || !prijedlozi.length) return;
            if (e.key === 'ArrowDown') { e.preventDefault(); setAktivni((a) => Math.min(a + 1, prijedlozi.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setAktivni((a) => Math.max(a - 1, 0)); }
            else if (e.key === 'Enter' && (aktivni >= 0 || (trazimIme && prijedlozi.length === 1))) { e.preventDefault(); izaberi(prijedlozi[Math.max(aktivni, 0)]); }
            else if (e.key === 'Escape') setOtvoreno(false);
          }} />
        {otvoreno && prijedlozi.length > 0 && !(tacno && prijedlozi.length === 1) && (
          <ul id={`${id}-lista`} role="listbox">
            {prijedlozi.map((u, i) => (
              <li key={u.sifra} role="option" aria-selected={i === aktivni}>
                <button type="button" className={i === aktivni ? 'aktivno' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => izaberi(u)}>
                  <RedPrijedloga u={u} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {predlozenaSifra && !vrijednost && !trazimIme && (
        <div className="brzi-datumi">
          <button type="button" className="chip mali" onClick={() => { setTekst(predlozenaSifra); onChange(predlozenaSifra); }}>Koristi slobodnu šifru {predlozenaSifra}</button>
        </div>
      )}
    </Polje>
  );
}

// ---------- Više šifri kao tagovi ----------

export function TagSifre({ labela, vrijednost, onChange, ucenici }: {
  labela: string; vrijednost: string[]; onChange: (v: string[]) => void; ucenici: UcenikZaIzbor[];
}) {
  const id = useId();
  const [unos, setUnos] = useState('');
  const [otvoreno, setOtvoreno] = useState(false);
  const [upozorenje, setUpozorenje] = useState(false);
  const prijedlozi = prijedloziUcenika(ucenici, unos, vrijednost);

  const dodaj = (s: string) => {
    const c = ocistiSifru(s);
    if (c && !vrijednost.includes(c)) onChange([...vrijednost, c]);
    setUnos('');
    setUpozorenje(false);
  };

  return (
    <Polje labela={labela} id={id} upozorenje={upozorenje ? 'Nema učenika s tim imenom. Izaberi s liste ili upiši šifru.' : undefined}
      pomoc="Kucaj ime ili šifru i izaberi s liste (ili Enter). Radionica će se vidjeti u kartonu tih učenika.">
      {vrijednost.length > 0 && (
        <div className="tagovi">
          {vrijednost.map((s) => (
            <span key={s} className="tag">{s}
              <button type="button" aria-label={`Ukloni ${s}`} onClick={() => onChange(vrijednost.filter((x) => x !== s))}>×</button>
            </span>
          ))}
        </div>
      )}
      <div className="autocomplete razdvoji">
        <input id={id} type="text" className="rastegni" value={unos} autoComplete="off" spellCheck={false} placeholder="ime ili šifra"
          onChange={(e) => {
            const v = e.target.value;
            if (/[,;\n]/.test(v)) { v.split(/[,;\n]/).forEach((x) => x.trim() && dodaj(x)); return; }
            setUpozorenje(false);
            setUnos(liciNaIme(v) ? v : ocistiSifru(v));
            setOtvoreno(true);
          }}
          onFocus={() => setOtvoreno(true)}
          onBlur={() => setTimeout(() => setOtvoreno(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (liciNaIme(unos)) { if (prijedlozi.length === 1) dodaj(prijedlozi[0].sifra); else setUpozorenje(prijedlozi.length === 0); }
              else if (unos) dodaj(unos);
            }
            else if (e.key === 'Backspace' && !unos && vrijednost.length) onChange(vrijednost.slice(0, -1));
          }} style={{ flex: 1 }} />
        <button type="button" className="dugme" onClick={() => (liciNaIme(unos) ? prijedlozi.length === 1 && dodaj(prijedlozi[0].sifra) : unos && dodaj(unos))} disabled={!unos}>Dodaj</button>
        {otvoreno && unos && prijedlozi.length > 0 && (
          <ul role="listbox">
            {prijedlozi.map((u) => (
              <li key={u.sifra}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => dodaj(u.sifra)}>
                  <RedPrijedloga u={u} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Polje>
  );
}

// ---------- Prekidač ----------

export function Prekidac({ labela, vrijednost, onChange }: { labela: string; vrijednost: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="prekidac">
      <input type="checkbox" role="switch" checked={vrijednost} onChange={(e) => onChange(e.target.checked)} />
      {labela}
    </label>
  );
}

// ---------- Modal i potvrda ----------

export function Modal({ naslov, children, onZatvori }: { naslov: string; children: ReactNode; onZatvori: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prethodni = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>('input, select, textarea, button')?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onZatvori();
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('keydown', esc);
      prethodni?.focus?.();
    };
  }, [onZatvori]);
  // Portal u <body>: roditelj s animacijom (transform) ili providnošću bi inače „zarobio“
  // fiksni prozor unutar kartice – prozor se odsiječe i dugmad (Sačuvaj) se ne vide.
  return createPortal(
    <div className="modal-pozadina" onClick={(e) => e.target === e.currentTarget && onZatvori()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={naslov} ref={ref}>
        <h2>{naslov}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Potvrda({ naslov, tekst, potvrdi = 'Potvrdi', opasno, onPotvrdi, onOdustani }: {
  naslov: string; tekst: ReactNode; potvrdi?: string; opasno?: boolean; onPotvrdi: () => void; onOdustani: () => void;
}) {
  return (
    <Modal naslov={naslov} onZatvori={onOdustani}>
      <div>{tekst}</div>
      <div className="red-dugmadi">
        <button type="button" className="dugme" onClick={onOdustani}>Odustani</button>
        <button type="button" className={`dugme ${opasno ? 'opasno puno' : 'primarno'}`} onClick={onPotvrdi}>{potvrdi}</button>
      </div>
    </Modal>
  );
}

// ---------- Prazno stanje ----------

export function Prazno({ children }: { children: ReactNode }) {
  return (
    <div className="prazno">
      <Ikona ime="prazno" />
      <div>{children}</div>
    </div>
  );
}

// ---------- Horizontalni bar grafikon ----------

export function Grafikon({ naslov, podaci }: { naslov: string; podaci: { naziv: string; broj: number }[] }) {
  const max = Math.max(1, ...podaci.map((p) => p.broj));
  const ukupno = podaci.reduce((s, p) => s + p.broj, 0);
  return (
    <section className="kartica">
      <h2>{naslov}</h2>
      {podaci.length === 0 ? (
        <p className="blijedo malo">Nema podataka za ovaj period.</p>
      ) : (
        <ul className="grafikon">
          {podaci.map((p) => (
            <li key={p.naziv}>
              <span>{p.naziv}</span>
              <span className="vr">{p.broj} <span className="blijedo malo">({Math.round((p.broj / ukupno) * 100)}%)</span></span>
              <span className="traka-g" aria-hidden><span style={{ width: `${(p.broj / max) * 100}%` }} /></span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------- Trajanje (za dnevnik rada) ----------

export function TrajanjePolje({ vrijednost, onChange }: { vrijednost: number | null | undefined; onChange: (v: number | null) => void }) {
  const id = useId();
  return (
    <Polje labela="Trajanje (minuta)" id={id} pomoc="Za dnevnik rada i evidenciju 40-satne sedmice.">
      <div className="razdvoji">
        <input id={id} type="number" inputMode="numeric" min={0} style={{ width: 100 }} value={vrijednost ?? ''}
          onChange={(e) => onChange(e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))))} />
        {[15, 30, 45, 60, 90].map((m) => (
          <button key={m} type="button" className="chip mali" aria-pressed={vrijednost === m} onClick={() => onChange(m)}>{m}</button>
        ))}
      </div>
    </Polje>
  );
}
