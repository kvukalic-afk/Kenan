import type { MojDokument } from '../types';
import type { AIDokument } from './ai';

const GRANICA = 20 * 1024 * 1024;

export async function pripremiPriloge(dokumenti: MojDokument[], anonimizuj: (tekst: string) => Promise<string>): Promise<AIDokument[]> {
  if (dokumenti.reduce((n, d) => n + d.podaci.size, 0) > GRANICA) {
    throw new Error('Prilozi zajedno prelaze 20 MB. Odaberi manje fajlova.');
  }
  const rezultat: AIDokument[] = [];
  for (const d of dokumenti) {
    if (!d.zaAI || (d.tip !== 'application/pdf' && !d.tip.startsWith('text/'))) {
      throw new Error('Ovaj dokument nije dostupan za slanje.');
    }
    const pdf = d.tip === 'application/pdf';
    const bajtovi = pdf ? new Uint8Array(await d.podaci.arrayBuffer())
      : new TextEncoder().encode(await anonimizuj(await d.podaci.text()));
    let binarno = '';
    for (let i = 0; i < bajtovi.length; i += 0x8000) {
      binarno += String.fromCharCode(...bajtovi.subarray(i, i + 0x8000));
    }
    rezultat.push({ naziv: await anonimizuj(d.naziv), tip: pdf ? 'application/pdf' : 'text/plain', base64: btoa(binarno) });
  }
  return rezultat;
}
