import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { formatVrijednosti, hollandKod, rasponSkale, type Instrument, type Rezultat, type RezultatSkale } from '../lib/instrumenti';

/** Šestougao interesa (RIASEC) – vrhovi R, I, A, S, E, C. */
export function Sestougao({ ins, rez, velicina = 220 }: { ins: Instrument; rez: Pick<Rezultat, 'skale'>; velicina?: number }) {
  const c = velicina / 2;
  const r = velicina / 2 - 26;
  const tipovi = ['R', 'I', 'A', 'S', 'E', 'C'];
  const tacka = (i: number, k: number) => {
    const ugao = (-90 + i * 60) * (Math.PI / 180);
    return [c + Math.cos(ugao) * r * k, c + Math.sin(ugao) * r * k] as const;
  };
  const vrijednosti = tipovi.map((t) => {
    const s = rez.skale.find((x) => x.id === t);
    const sk = ins.skale.find((x) => x.id === t);
    const { max } = sk ? rasponSkale(ins, sk) : { max: 1 };
    return Math.max(0.04, Math.min(1, (s?.vrijednost ?? 0) / (max || 1)));
  });
  const poligon = (k: number) => tipovi.map((_, i) => tacka(i, k).join(',')).join(' ');
  const kod = hollandKod(rez);
  return (
    <svg className="sestougao" viewBox={`0 0 ${velicina} ${velicina}`} width={velicina} height={velicina} role="img" aria-label={`Hollandov kod ${kod}`}>
      {[1, 0.66, 0.33].map((k) => <polygon key={k} points={poligon(k)} fill="none" stroke="currentColor" strokeOpacity={0.18} />)}
      {tipovi.map((_, i) => { const [x, y] = tacka(i, 1); return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="currentColor" strokeOpacity={0.12} />; })}
      <polygon points={tipovi.map((_, i) => tacka(i, vrijednosti[i]).join(',')).join(' ')} fill="#2f7d6b" fillOpacity={0.28} stroke="#2f7d6b" strokeWidth={2} />
      {tipovi.map((t, i) => {
        const [x, y] = tacka(i, 1.16);
        const istaknut = kod.includes(t);
        return (
          <g key={t}>
            <circle cx={x} cy={y} r={11} fill={istaknut ? (ins.profil?.[t]?.boja ?? '#2f7d6b') : 'transparent'} stroke={ins.profil?.[t]?.boja ?? '#888'} strokeWidth={1.5} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={12} fontWeight={800} fill={istaknut ? '#fff' : 'currentColor'}>{t}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Kotač mog života: paukova mreža svih oblasti (0–10), uz isprekidano ranije mjerenje. */
export function KotacZivota({ ins, rez, prethodni, velicina = 300, prazan = false }: {
  ins: Instrument; rez?: Pick<Rezultat, 'skale'>; prethodni?: { datum: string; skale: { id: string; vrijednost: number | null }[] }; velicina?: number; prazan?: boolean;
}) {
  const oblasti = ins.skale.filter((s) => s.id !== 'uk');
  const n = oblasti.length;
  const sirina = velicina * 1.6;
  const cx = sirina / 2;
  const cy = velicina / 2;
  const r = velicina / 2 - 30;
  const ugao = (i: number) => (-90 + (i * 360) / n) * (Math.PI / 180);
  const tacka = (i: number, k: number) => [cx + Math.cos(ugao(i)) * r * k, cy + Math.sin(ugao(i)) * r * k] as const;
  const vr = (skale: { id: string; vrijednost: number | null }[] | undefined, id: string) => skale?.find((x) => x.id === id)?.vrijednost ?? null;
  const poligon = (skale: { id: string; vrijednost: number | null }[]) =>
    oblasti.map((o, i) => tacka(i, Math.max(0, Math.min(10, vr(skale, o.id) ?? 0)) / 10).join(',')).join(' ');
  const imaSada = !prazan && rez && oblasti.some((o) => vr(rez.skale, o.id) !== null);
  return (
    <svg className="kotac-zivota" viewBox={`0 0 ${sirina} ${velicina}`} width="100%" style={{ maxWidth: sirina }} role="img" aria-label="Kotač mog života">
      {Array.from({ length: 10 }, (_, k) => k + 1).map((k) => (
        <circle key={k} cx={cx} cy={cy} r={(r * k) / 10} fill="none" stroke="currentColor" strokeOpacity={k % 5 === 0 ? 0.35 : 0.12} strokeDasharray={k % 5 === 0 ? undefined : '2 3'} />
      ))}
      {oblasti.map((o, i) => {
        const [x, y] = tacka(i, 1);
        return <line key={o.id} x1={cx} y1={cy} x2={x} y2={y} stroke="currentColor" strokeOpacity={0.45} />;
      })}
      {prazan && oblasti.map((o, i) => Array.from({ length: 10 }, (_, k) => k + 1).map((k) => {
        const [x, y] = tacka(i, k / 10);
        const nx = -Math.sin(ugao(i)) * 3, ny = Math.cos(ugao(i)) * 3;
        return <line key={`${o.id}-${k}`} x1={x - nx} y1={y - ny} x2={x + nx} y2={y + ny} stroke="currentColor" strokeOpacity={0.6} />;
      }))}
      {prethodni && <polygon points={poligon(prethodni.skale)} fill="none" stroke="#888" strokeWidth={2} strokeDasharray="5 4" />}
      {imaSada && <polygon points={poligon(rez!.skale)} fill="#3b1f78" fillOpacity={0.18} stroke="#3b1f78" strokeWidth={2.2} />}
      {imaSada && oblasti.map((o, i) => {
        const v = vr(rez!.skale, o.id);
        if (v === null) return null;
        const [x, y] = tacka(i, v / 10);
        return <circle key={o.id} cx={x} cy={y} r={4} fill={ins.profil?.[o.id]?.boja ?? '#3b1f78'} />;
      })}
      {oblasti.map((o, i) => {
        const [x, y] = tacka(i, 1.13);
        const c = Math.cos(ugao(i));
        const sidro = Math.abs(c) < 0.3 ? 'middle' : c > 0 ? 'start' : 'end';
        const v = imaSada ? vr(rez!.skale, o.id) : null;
        const p = prethodni ? vr(prethodni.skale, o.id) : null;
        return (
          <text key={o.id} x={x} y={y + 4} textAnchor={sidro} fontSize={14} fontWeight={700} fill="currentColor">
            {o.naziv}
            {v !== null && <tspan fill={ins.profil?.[o.id]?.boja ?? '#3b1f78'}> {v}</tspan>}
            {v !== null && p !== null && v !== p && <tspan fontSize={10} fill={v > p ? '#2f7d4f' : '#b3261e'}> ({v > p ? '+' : ''}{v - p})</tspan>}
          </text>
        );
      })}
      <circle cx={cx} cy={cy} r={2.5} fill="currentColor" />
    </svg>
  );
}

function tekstNivoa(ins: Instrument, s: RezultatSkale): string {
  const p = ins.profil?.[s.id];
  if (!p || s.vrijednost === null) return '';
  const sk = ins.skale.find((x) => x.id === s.id);
  if (!sk) return '';
  const { min, max } = rasponSkale(ins, sk);
  const udio = (s.vrijednost - min) / ((max - min) || 1);
  if (p.visoko && udio >= 0.65) return p.visoko;
  if (p.nisko && udio <= 0.375) return p.nisko;
  if (p.visoko && p.nisko) return 'U sredini si: nekad ovako, nekad onako – zavisi od situacije i ljudi oko tebe.';
  return '';
}

/** Profil za učenika: trake, opisi i savjeti (koristi se na ekranu, na mobitelu učenika i u printu). */
export function ProfilPrikaz({ ins, rez, prethodni }: { ins: Instrument; rez: Pick<Rezultat, 'skale'>; prethodni?: { datum: string; skale: { id: string; vrijednost: number | null }[] } }) {
  if (!ins.profil) return null;
  const skale = rez.skale.filter((s) => ins.profil?.[s.id] && s.vrijednost !== null);
  if (!skale.length) return null;
  const kod = ins.hollandKod ? hollandKod(rez) : '';
  const poRedu = ins.id === 'vrijednosti' ? [...skale].sort((a, b) => (b.vrijednost ?? 0) - (a.vrijednost ?? 0)) : skale;
  const najnizi = new Set(ins.id === 'sel' ? [...skale].filter((s) => s.id !== 'uk').sort((a, b) => (a.vrijednost ?? 0) - (b.vrijednost ?? 0)).slice(0, 2).map((s) => s.id) : []);

  return (
    <div className="profil">
      {ins.kotac && (
        <div className="profil-kotac">
          <KotacZivota ins={ins} rez={rez} prethodni={prethodni} />
          {prethodni && <p className="profil-mali">Puna linija: sada. Isprekidana linija: mjerenje od {prethodni.datum.split('-').reverse().join('.')}.</p>}
        </div>
      )}
      {ins.hollandKod && (
        <div className="profil-holland">
          <Sestougao ins={ins} rez={rez} />
          <div>
            <div className="profil-kod-oznaka">Tvoj Hollandov kod</div>
            <div className="profil-kod">{kod.split('').map((t) => <span key={t} style={{ background: ins.profil?.[t]?.boja }}>{t}</span>)}</div>
            <p className="profil-mali">Tri slova pokazuju tvoja najjača interesovanja, od najjačeg. Zanimanja koja kombinuju ta tri tipa obično najviše odgovaraju.</p>
          </div>
        </div>
      )}
      {poRedu.map((s, i) => {
        const p = ins.profil![s.id];
        const sk = ins.skale.find((x) => x.id === s.id)!;
        const { min, max } = rasponSkale(ins, sk);
        const pct = Math.round(((s.vrijednost! - min) / ((max - min) || 1)) * 100);
        const istaknut = (ins.hollandKod && kod.includes(s.id)) || (ins.id === 'vrijednosti' && i < 3);
        const savjet = p.savjet && (s.nivo === 'granicno' || najnizi.has(s.id) || (ins.id === 'navike' && s.nivo !== 'uredno'));
        return (
          <div key={s.id} className={`profil-red ${istaknut ? 'istaknut' : ''}`} style={{ ['--boja' as string]: p.boja ?? '#2f7d6b' }}>
            <div className="profil-naslov">
              <strong>{s.naziv}</strong>
              <span className="profil-vrijednost">{formatVrijednosti(s.vrijednost)}{s.opis && <em> · {s.opis}</em>}</span>
            </div>
            <div className="profil-traka"><span style={{ width: `${Math.max(3, pct)}%` }} /></div>
            <p className="profil-opis">{p.opis}{tekstNivoa(ins, s) ? ` ${tekstNivoa(ins, s)}` : ''}</p>
            {istaknut && ins.hollandKod && p.zanimanja && (
              <p className="profil-zanimanja"><strong>Zanimanja:</strong> {p.zanimanja}<br /><strong>Škole i smjerovi:</strong> {p.skole}</p>
            )}
            {savjet && <p className="profil-savjet">💡 {p.savjet}</p>}
          </div>
        );
      })}
    </div>
  );
}

/** QR kod kao SVG (generiše se u pregledniku, bez interneta). */
export function QRKod({ tekst, velicina = 180, className }: { tekst: string; velicina?: number; className?: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    let ziv = true;
    QRCode.toString(tekst, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#10465a', light: '#ffffff' } })
      .then((s) => { if (ziv) setSvg(s); })
      .catch(() => setSvg(''));
    return () => { ziv = false; };
  }, [tekst]);
  return <div className={`qr ${className ?? ''}`} style={{ width: velicina, height: velicina }} aria-label="QR kod" role="img" dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** Link za samostalno popunjavanje na mobitelu učenika. */
export function linkZaPopunjavanje(id: string, email?: string, skola?: string): string {
  const q = new URLSearchParams();
  if (email) q.set('m', email);
  if (skola) q.set('s', skola);
  const baza = `${location.origin}${location.pathname}`;
  return `${baza}#/popuni/${id}${q.toString() ? `?${q.toString()}` : ''}`;
}
