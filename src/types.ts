export interface Zapis {
  id: string;
  createdAt: string; // ISO vrijeme
  updatedAt: string; // ISO vrijeme
}

export type StatusUcenika = 'Aktivan' | 'Ispisan' | 'Premješten';
export const STATUSI_UCENIKA: StatusUcenika[] = ['Aktivan', 'Ispisan', 'Premješten'];

export interface Ucenik extends Zapis {
  sifra: string;
  ime: string;
  prezime: string;
  razred: string;
  status: StatusUcenika;
  uPracenju: boolean;
  napomena: string;
  /** učenik s teškoćama u razvoju / učenju (Zakon USK čl. 23) */
  sTeskocama?: boolean;
  /** nalazi i podrška: CRIP, komisija, nalaz psihologa, Stručno tijelo… */
  teskoce?: string;
  /** otvoren zadatak (npr. ispuniti obrazac); prazno = nema */
  teskoceZadatak?: string;
  /** spol; prazno = zaključi iz imena */
  spol?: 'M' | 'Ž' | '';
}

/** Razred (odjeljenje) i njegov razrednik – razrednik se upisuje jednom po razredu. */
export interface Razred extends Zapis {
  razred: string; // npr. "7-1"
  razrednik: string;
}

export interface Razgovor extends Zapis {
  datum: string; // YYYY-MM-DD
  sifra: string;
  razred: string;
  vrstaKontakta: string;
  inicirao: string;
  razlog: string;
  biljeske: string;
  zakljucak: string;
  preporuke: string;
  sljedeciKorak: string;
  datumSljedecegKontakta: string; // YYYY-MM-DD ili ''
  statusSlucaja: string;
  trajanjeMin?: number | null; // za dnevnik rada (zadano 45)
}

export interface Radionica extends Zapis {
  datum: string;
  razred: string;
  tema: string;
  oblast: string;
  ciljnaGrupa: string;
  brojUcesnika: number | null;
  trajanjeMin: number | null;
  cilj: string;
  tokAktivnosti: string;
  zapazanja: string;
  ucenicizaPracenje: string[];
  evaluacija: string;
  napomena: string;
}

export interface Saradnja extends Zapis {
  datum: string;
  sifra: string; // opcionalno ('')
  ustanovaOsoba: string;
  opisOsobe: string;
  nacin: string;
  razlog: string;
  dogovorIshod: string;
  trajanjeMin?: number | null; // za dnevnik rada (zadano 30)
}

/** Ostale aktivnosti psihologa: zamjene, čas odjeljenske zajednice, dežurstvo, sjednice… */
export interface Aktivnost extends Zapis {
  datum: string;
  vrsta: string;
  razred: string;
  cas: string; // broj časa, npr. "3"
  umjestoKoga: string; // nastavnik/razrednik kojeg je psiholog mijenjao
  predmet: string;
  tema: string;
  zapazanja: string;
  napomena: string;
  trajanjeMin?: number | null; // za dnevnik rada (zadano 45)
  podrucje?: number | null; // područje rada po USK standardima (1–11), prazno = automatski
}

/** Stavka plana rada psihologa (godišnji program; mjesečni plan se dobija po mjesecima). */
export interface PlanStavka extends Zapis {
  skolskaGodina: number; // početna godina, npr. 2026 za 2026/2027
  podrucje: number; // 1–11 po USK pedagoškim standardima
  sadrzaj: string;
  mjeseci: number[]; // 1–12; prazno = tokom cijele godine
  saradnici: string;
  realizovano: string[]; // mjeseci "YYYY-MM" u kojima je stavka realizovana
  napomena: string;
}

/** Brza bilješka zapisana u hodu (hodnik, odmor…), kasnije sročena i/ili pretvorena u razgovor. */
export interface BrzaBiljeska extends Zapis {
  datum: string;
  sifra: string; // opcionalno
  tekst: string; // originalno zapisano
  sroceno: string; // tekst koji je sročio AI (i psiholog prihvatio/uredio)
  obradjena: boolean;
  kategorija?: string; // npr. "Hodnik / u prolazu", "Informativni razgovor"
  osobe?: string[]; // o kome/sa kim: "razrednik 7-1", "nastavnik matematike", "majka"…
  razred?: string; // odjeljenje na koje se bilješka odnosi (npr. "6-3") – AI ili psiholog
  sifraRucno?: boolean; // učenika je izabrao psiholog (AI i popravka ga ne mijenjaju)
  sifraZakljucena?: boolean; // učenik nije napisan imenom – povezan po tragovima (razrednik, razred, ime…); čeka potvrdu
  sifraRazlog?: string; // zašto je povezan (za prikaz psihologu)
  aiVeza?: string; // AI: veza s ranijim zapisima
  aiPrijedlog?: string; // AI: prijedlog sljedećeg koraka
  aiObradjeno?: string; // kada je AI obradio (ISO)
}

/** AI analiza / zaključak iz prikupljenih bilješki i zapisa (sačuvana za kasnije). */
export interface Analiza extends Zapis {
  datum: string;
  naslov: string;
  opseg: string; // opis šta je analizirano (period, učenik, kategorija…)
  sifra: string; // ako se odnosi na jednog učenika
  tekst: string;
  brojIzvora: number;
  /** prazno/'analiza' = analiza zapisa; ostalo su dokumenti iz „Pametnih alata“ */
  vrsta?: 'analiza' | 'priprema-radionice' | 'letak';
}

/** Stavka kontrolne liste za inspekciju (ručna potvrda). id = "2026:dnevnik:2026-10" i sl. */
export interface KontrolnaStavka extends Zapis {
  gotovo: boolean;
  napomena: string;
}

/** Popunjen obrazac (saglasnost, poziv, mišljenje, službena bilješka…) – čuva se u arhivi. */
export interface PopunjenObrazac extends Zapis {
  vrsta: string;
  datum: string;
  sifra: string;
  polja: Record<string, string>;
}

/** Dokument koji je psiholog dodao (PDF pravilnika, kolektivni ugovor, rješenje…). */
export interface MojDokument extends Zapis {
  naziv: string;
  kategorija: string;
  tip: string; // MIME
  velicina: number;
  podaci: Blob;
  zaAI: boolean; // smije li AI asistent čitati ovaj dokument
}

/** Primjena psihološkog instrumenta (upitnik, skala) ili sociometrija razreda. */
export interface Testiranje extends Zapis {
  datum: string;
  instrument: string; // id iz lib/instrumenti
  sifra: string; // učenik; '' za ispitivanje razreda (sociometrija)
  razred: string;
  informant: string; // 'dijete' | 'roditelj' | 'nastavnik'
  odgovori: Record<string, number>;
  /** rezultat u trenutku spremanja */
  rezultat: { id: string; naziv: string; vrijednost: number | null; nivo: string; opis: string }[];
  upozorenja: string[];
  napomena: string;
  /** tok zadatka na računaru (po zadacima, vremena, greške) */
  detalji?: string;
  /** mišljenje psihologa i AI izvještaj (nalaz) */
  misljenje?: string;
  izvjestaj?: string;
  /** sociometrija */
  kriterij?: string;
  brojIzbora?: number;
  izbori?: Record<string, string[]>;
  odsutni?: string[];
  /** povezani unos u dnevniku rada (Psihološko testiranje / ispitivanje) */
  aktivnostId?: string;
}

export interface Postavke {
  id: 'postavke';
  nazivSkole: string;
  imePsihologa: string;
  skolskaGodinaPocetak: number;
  pinHash: string; // '' = PIN isključen; format "salt:hash" (base64)
  /** Broj cifara PIN-a – da se app otključa čim se upiše zadnja cifra. */
  pinDuzina?: number;
  /** Nakon koliko sekundi van appa se traži PIN (0 ili prazno = odmah). */
  zakljucajNakonSek?: number;
  /** datum početka rada u ovoj školi (YYYY-MM-DD) – pomjera rokove za novozaposlenog */
  pocetakRada?: string;
  /** prvo zaposlenje u školi (pripravnički staž) */
  pripravnik?: boolean;
  /** e-mail na koji učenici šalju rezultate samostalnog popunjavanja (QR) */
  emailPsihologa?: string;
  /** kontakti za učenike s teškoćama (Stručno tijelo, CRIP…) */
  teskoceKontakti?: string;
  /** sedmični raspored 40 sati po radnim zadacima čl. 13: kod → [pon, uto, sri, čet, pet] */
  rasporedNorme?: Record<string, number[]>;
  /** termin za prijem roditelja (npr. „srijeda 12–13 h“) – štampa se u strukturi sedmice */
  terminRoditelji?: string;
  imenaUDokumentima?: boolean; // imena učenika u printu i Excelu (zadano: da)
  /** brze fraze za „/“ u tekst poljima (prazno = zadane) */
  fraze?: { kljuc: string; tekst: string }[];
  zadnjaKopija: string; // ISO ili ''
  updatedAt: string;
}

export type Kategorija =
  | 'vrstaKontakta'
  | 'inicirao'
  | 'razlog'
  | 'statusSlucaja'
  | 'oblast'
  | 'ciljnaGrupa'
  | 'ustanovaOsoba'
  | 'nacin'
  | 'vrstaAktivnosti';

export interface StavkaSifrarnika extends Zapis {
  kategorija: Kategorija;
  naziv: string;
  redoslijed: number;
  sakriveno: boolean;
}

export type Tabela = 'ucenici' | 'razgovori' | 'radionice' | 'saradnja' | 'sifrarnik' | 'razredi' | 'aktivnosti' | 'plan' | 'brzeBiljeske' | 'analize' | 'kontrola' | 'obrasci' | 'dokumenti' | 'testiranja';

export interface Obrisano {
  id: string;
  tabela: Tabela;
  deletedAt: string;
}

export type VrstaUnosa = 'razgovor' | 'radionica' | 'saradnja' | 'aktivnost';

export interface Nacrt {
  kljuc: string; // npr. "razgovor:novi" ili "razgovor:<id>"
  vrsta: VrstaUnosa;
  editId: string;
  podaci: Record<string, unknown>;
  updatedAt: string;
}

export function punoIme(u: Pick<Ucenik, 'ime' | 'prezime'> | undefined | null): string {
  if (!u) return '';
  return [u.ime, u.prezime].map((x) => (x ?? '').trim()).filter(Boolean).join(' ');
}
