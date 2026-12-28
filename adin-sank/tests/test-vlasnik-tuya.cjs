/* Testovi: vlasnički PIN, proizvodi iz aplikacije, napomene, Tuya (vrata, svjetla, ulazi) uz lažni Tuya server */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { napraviOkruzenje } = require('./gas-mock.cjs');

const SAT = new Date('2026-11-21T15:03:00Z');
const ok = r => { assert.equal(r.ok, true, JSON.stringify(r)); return JSON.parse(JSON.stringify(r)); };

function okruzenje() {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  return g;
}
function pocetno(g, x = {}) {
  const o = {};
  ok(g.getBootstrap()).proizvodi.filter(p => p.prati_zalihu).forEach(p => { o[p.product_id] = 0; });
  return Object.assign(o, x);
}

const { lazniTuya, ID, SECRET, BRAVA, SVJETLA } = require('./lazni-tuya.cjs');

test('PIN: pogrešan 5× zaključava, promjena PIN-a radi i ne vraća se iz CONFIG-a', () => {
  const g = okruzenje();
  for (let i = 0; i < 5; i++) assert.equal(g.checkPin('0000').code, 'PIN');
  assert.equal(g.checkPin('2308').code, 'PIN_BLOK', 'i tačan PIN blokiran dok traje zaključavanje');
  g.CacheService.getScriptCache().remove('pin_greske');
  assert.equal(g.changePin('2308', '12').code, 'NOVI_PIN');
  ok(g.changePin('2308', '4711'));
  assert.equal(g.checkPin('2308').code, 'PIN');
  ok(g.checkPin('4711'));
  ok(g.getAdminData('4711'));
});

test('vlasnik dodaje i mijenja proizvod iz aplikacije; radnik ga odmah vidi', () => {
  const g = okruzenje();
  assert.equal(g.saveProduct('1111', { naziv: 'Monster' }).code, 'PIN');
  assert.equal(g.saveProduct('2308', { naziv: 'Monster', cijena: 0 }).code, 'CIJENA');
  const r = ok(g.saveProduct('2308', { naziv: 'Monster Energy', kategorija: 'Energy', cijena: '4,50', nabavna: 2.6, prati_zalihu: true, minimum: 4 }));
  assert.equal(r.product_id, 'monster_energy');
  assert.equal(r.novi, true);
  const b = ok(g.getBootstrap());
  const m = b.proizvodi.find(p => p.product_id === 'monster_energy');
  assert.equal(m.cijena, 4.5);
  assert.equal(m.prati_zalihu, true);
  assert.equal(b.proizvodi[b.proizvodi.length - 1].product_id, 'monster_energy', 'novi ide na kraj');
  // isti naziv → novi ID, ne gazi postojeći
  assert.equal(ok(g.saveProduct('2308', { naziv: 'Monster Energy', cijena: 5 })).product_id, 'monster_energy_2');
  // promjena cijene i deaktivacija postojećeg
  ok(g.saveProduct('2308', { product_id: 'redbull', naziv: 'Red Bull', kategorija: 'Energy', cijena: 4.5, nabavna: 2.3, prati_zalihu: true, aktivan: true, minimum: 6 }));
  ok(g.saveProduct('2308', { product_id: 'kong', naziv: 'Kong', kategorija: 'Energy', cijena: 2, nabavna: 1, prati_zalihu: true, aktivan: false }));
  const b2 = ok(g.getBootstrap());
  assert.equal(b2.proizvodi.find(p => p.product_id === 'redbull').cijena, 4.5);
  assert.ok(!b2.proizvodi.some(p => p.product_id === 'kong'));
  assert.equal(g.__tabela('PROIZVODI').length, 22, 'ništa obrisano');
  // vlasnik vidi i neaktivne + nabavnu
  const a = ok(g.getAdminData('2308'));
  assert.equal(a.proizvodi.find(p => p.product_id === 'kong').aktivan, false);
  assert.equal(a.proizvodi.find(p => p.product_id === 'redbull').nabavna, 2.3);
});

test('napomene radnika: upisuju se, ne utiču na brojeve, vide se u izvještaju', () => {
  const g = okruzenje();
  ok(g.startShift({ shift_id: 'N', radnik: 'Edin', pocetna: pocetno(g, { redbull: 3 }) }));
  const r = ok(g.pushEvents('N', [
    { event_id: 'n1', shift_id: 'N', tip: 'NAPOMENA', napomena: 'Frižider curi' },
    { event_id: 'n2', shift_id: 'N', tip: 'NAPOMENA', napomena: '  ' },
    { event_id: 's1', shift_id: 'N', tip: 'SALE', product_id: 'redbull', kolicina: 1 }
  ]));
  assert.deepEqual(r.primljeno, ['n1', 's1']);
  assert.equal(r.odbijeni[0].code, 'PRAZNA_NAPOMENA');
  const z = ok(g.closeShift('N', pocetno(g, { redbull: 2 }), '4', ''));
  assert.equal(z.izvjestaj.promet, 4);
  assert.equal(z.izvjestaj.broj_razlika, 0);
  assert.deepEqual(z.izvjestaj.napomene, [{ vrijeme: '16:03', tekst: 'Frižider curi' }]);
  assert.equal(z.izvjestaj.pocetak_ts, '2026-11-21 16:03:00', 'početno brojanje vezano za tačnu sekundu');
});

test('Tuya: bez postavki jasna poruka; sve funkcije traže PIN; secret se nikad ne vraća', () => {
  const g = okruzenje();
  for (const [fn, args] of [['tuyaStatus', []], ['tuyaOtkljucaj', []], ['tuyaSvjetla', [true]], ['getUlazi', [7]], ['getTuyaSettings', []], ['tuyaAutomatika', [true]], ['saveTuyaSettings', [{}]]]) {
    assert.equal(g[fn]('9999', ...args).code, 'PIN', fn);
    g.CacheService.getScriptCache().remove('pin_greske');
  }
  assert.equal(ok(g.tuyaStatus('2308')).postavljeno, false);
  assert.equal(g.tuyaOtkljucaj('2308').code, 'NEMA_BRAVE');
  const t = lazniTuya([]);
  g.__postaviFetch(t.fetch);
  const sp = ok(g.saveTuyaSettings('2308', { access_id: ID, secret: SECRET, region: 'eu', brava_id: BRAVA, svjetla_id: SVJETLA }));
  assert.equal(sp.provjera, 'Veza s Tuyom radi.');
  const s = ok(g.getTuyaSettings('2308'));
  assert.equal(s.ima_secret, true);
  assert.ok(!JSON.stringify(s).includes(SECRET), 'secret ne ide na telefon');
  // prazan secret pri ponovnom čuvanju zadržava stari
  ok(g.saveTuyaSettings('2308', { access_id: ID, secret: '', region: 'eu', brava_id: BRAVA, svjetla_id: SVJETLA }));
  assert.equal(g.__props.TUYA_SECRET, SECRET);
  // pogrešan secret → razumljiva greška
  const los = napraviOkruzenje({ sada: SAT }); los.setupSpreadsheet(); los.__postaviFetch(t.fetch);
  assert.equal(los.saveTuyaSettings('2308', { access_id: ID, secret: 'krivo', region: 'eu' }).code, 'TUYA_PRIJAVA');
});

test('Tuya: status, otključavanje, svjetla, ponovna prijava kad token istekne', () => {
  const g = okruzenje();
  const t = lazniTuya([]);
  g.__postaviFetch(t.fetch);
  ok(g.saveTuyaSettings('2308', { access_id: ID, secret: SECRET, region: 'eu', brava_id: BRAVA, svjetla_id: SVJETLA }));
  const st = ok(g.tuyaStatus('2308'));
  assert.deepEqual(st.brava, { naziv: 'Ulazna vrata', online: true, baterija: 78, greska: '' });
  assert.equal(st.svjetla.upaljeno, false);
  assert.equal(ok(g.tuyaSvjetla('2308', true)).upaljeno, true);
  assert.equal(t.stanje.svjetlo, true);
  assert.equal(ok(g.tuyaStatus('2308')).svjetla.upaljeno, true);
  // token istekao na strani Tuye → aplikacija se sama ponovo prijavi
  t.stanje.tokeni++;
  ok(g.tuyaSvjetla('2308', false));
  assert.equal(t.stanje.svjetlo, false);
  assert.equal(ok(g.tuyaOtkljucaj('2308')).poruka, 'Vrata su otključana.');
  assert.equal(t.stanje.otkljucano, 1);
  assert.equal(t.stanje.losPotpis, 0, 'svaki zahtjev ispravno potpisan');
  assert.equal(g.__tabela('ULAZI')[0].nacin, 'Daljinski (vlasnik iz aplikacije)');
});

test('Tuya: ulazi s čipom/šifrom povezani s članovima; istekla članarina označena; bez duplikata', () => {
  const g = okruzenje();
  ok(g.startShift({ shift_id: 'C', radnik: 'Kenan', pocetna: pocetno(g) }));
  ok(g.pushEvents('C', [
    { event_id: 'c1', shift_id: 'C', tip: 'SALE', product_id: 'clan50', kolicina: 1, clan: { member_id: 'M1', ime: 'Amel Hodžić', telefon: '061' } },
    { event_id: 'c2', shift_id: 'C', tip: 'SALE', product_id: 'clan30', kolicina: 1, clan: { member_id: 'M2', ime: 'Lejla', telefon: '062' } }
  ]));
  // vlasnik upiše broj čipa za Amela; Lejla ima isteklu članarinu
  ok(g.saveMember('2308', { member_id: 'M1', ime: 'Amel Hodžić', telefon: '061', brava_id: 'CHIP-0042' }));
  g.__ss.getSheetByName('CLANOVI').getRange(3, 6).setValue('2026-11-01');
  const t0 = SAT.getTime();
  const logovi = [
    { id: 101, update_time: t0 - 3600000, status: [{ code: 'unlock_card', value: 'CHIP-0042' }], user_id: 'u1' },
    { id: 102, update_time: t0 - 1800000, status: [{ code: 'unlock_password', value: '7' }], unlock_name: 'Lejla' },
    { id: 103, update_time: t0 - 600000, status: { code: 'unlock_fingerprint', value: 3 }, user_id: 'nepoznat' }
  ];
  const t = lazniTuya(logovi);
  g.__postaviFetch(t.fetch);
  ok(g.saveTuyaSettings('2308', { access_id: ID, secret: SECRET, region: 'eu', brava_id: BRAVA }));
  const r = ok(g.getUlazi('2308', 7, true));
  assert.equal(r.poruka, 'Povučeno 3 novih ulaza.');
  assert.equal(r.danas, 3);
  const [treci, drugi, prvi] = r.ulazi; // najnoviji prvi
  assert.deepEqual([prvi.vrijeme, prvi.nacin, prvi.ime, prvi.clanarina, prvi.napomena], ['15:03', 'Čip / kartica', 'Amel Hodžić', 'aktivna do 21.12.2026.', '']);
  assert.equal(drugi.nacin, 'Šifra');
  assert.equal(drugi.ime, 'Lejla');
  assert.match(drugi.clanarina, /ISTEKLA/);
  assert.equal(drugi.napomena, 'Ušao bez važeće članarine');
  assert.equal(treci.nacin, 'Otisak prsta');
  assert.match(treci.napomena, /Nepoznat korisnik/);
  assert.equal(r.sumnjivi, 2);
  // ponovno povlačenje ne duplira
  assert.equal(ok(g.getUlazi('2308', 7, true)).poruka, 'Nema novih ulaza.');
  assert.equal(g.__tabela('ULAZI').length, 3);
});

test('Tuya: automatsko povlačenje ulaza svakih 5 min (uključi/isključi bez dupliranja okidača)', () => {
  const g = okruzenje();
  ok(g.tuyaAutomatika('2308', true));
  ok(g.tuyaAutomatika('2308', true));
  assert.equal(g.__okidaci().length, 1);
  assert.equal(g.__okidaci()[0].min, 5);
  assert.equal(ok(g.getTuyaSettings('2308')).automatika, true);
  ok(g.tuyaAutomatika('2308', false));
  assert.equal(g.__okidaci().length, 0);
  // okidač bez postavki ne pada
  assert.deepEqual(JSON.parse(JSON.stringify(g.sinhronizujUlaze())), { novih: 0 });
});

test('Tuya potpis odgovara službenom algoritmu (nezavisna provjera)', () => {
  const g = napraviOkruzenje();
  const sig = g.tuyaPotpis_('cid', 'sec', 'tok', '1700000000000', 'n1', 'POST', '/v1.0/x?a=1&b=2', '{"k":1}');
  const str = 'POST\n' + crypto.createHash('sha256').update('{"k":1}').digest('hex') + '\n\n/v1.0/x?a=1&b=2';
  assert.equal(sig, crypto.createHmac('sha256', 'sec').update('cidtok1700000000000n1' + str).digest('hex').toUpperCase());
  assert.equal(g.sha256Hex_(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
});

test('PAKET: mjesečna karta 40 + trener 60 — oboje u kasi, član dobija kartu i trenera, vlasnik vidi evidenciju', () => {
  const g = okruzenje();
  // vlasnik postavi kartu na 40 KM (primjer iz prakse)
  ok(g.saveProduct('2308', { product_id: 'clan30', naziv: 'Mjesečna karta', kategorija: 'Članarine', cijena: 40, nabavna: 0, tip: 'clanarina', aktivan: true }));
  const b = ok(g.getBootstrap());
  assert.deepEqual(b.treneri, ['Kenan', 'Edin']);
  assert.equal(b.proizvodi.find(p => p.product_id === 'trener').tip, 'trener');
  assert.equal(b.proizvodi.find(p => p.product_id === 'dnevna').tip, 'dnevna');
  ok(g.startShift({ shift_id: 'K', radnik: 'Edin', pocetna: pocetno(g) }));
  const clan = { member_id: 'M-P', ime: 'Nermin', telefon: '061', trener: 'Edin' };
  const r = ok(g.pushEvents('K', [
    { event_id: 'k1', shift_id: 'K', tip: 'SALE', product_id: 'clan30', kolicina: 1, clan },
    { event_id: 'k2', shift_id: 'K', tip: 'SALE', product_id: 'trener', kolicina: 1, clan },
    { event_id: 'k3', shift_id: 'K', tip: 'SALE', product_id: 'dnevna', kolicina: 1 },
    { event_id: 'k4', shift_id: 'K', tip: 'SALE', product_id: 'trener', kolicina: 1, clan: { member_id: 'M-X', ime: 'Bez trenera' } }
  ]));
  assert.deepEqual(r.primljeno, ['k1', 'k2', 'k3']);
  assert.equal(r.odbijeni[0].message, 'Izaberi trenera.');
  const c = g.__tabela('CLANOVI').find(x => x.member_id === 'M-P');
  assert.equal(c.istek, '2026-12-21');
  assert.equal(c.trener, 'Edin');
  assert.equal(c.trener_do, '2026-12-21');
  assert.equal(g.__tabela('CLANOVI').length, 1, 'odbijeni paket bez trenera ne stvara člana');
  const z = ok(g.closeShift('K', pocetno(g), '103', ''));
  assert.equal(z.izvjestaj.promet, 103);
  assert.deepEqual(z.izvjestaj.usluge.map(u => [u.naziv, u.km]), [['Dnevna karta', 3], ['Mjesečna karta', 40], ['Lični trener (mjesečno)', 60]]);
  const a = ok(g.getAdminData('2308'));
  assert.equal(a.karte.mjesec.dnevne.kom, 1);
  assert.equal(a.karte.mjesec.mjesecne.promet, 40);
  assert.equal(a.karte.mjesec.nove, 1);
  assert.equal(a.karte.mjesec.trener.promet, 60);
  assert.equal(a.karte.mjesec.trener.profit, 0, 'trenerov novac ne ulazi u profit (ni u platu radnika) dok vlasnik ne promijeni');
  assert.equal(a.karte.aktivnih_karti, 1);
  assert.equal(a.karte.sa_trenerom[0].ime, 'Nermin');
  assert.equal(a.karte.po_treneru.Edin, 1);
  assert.equal(a.danas.profit, 43);
});

test('Postavke: vlasnik mijenja spisak radnika i trenera', () => {
  const g = okruzenje();
  assert.equal(g.saveLists('0000', { radnici: ['X'] }).code, 'PIN');
  assert.equal(g.saveLists('2308', { treneri: ' , ' }).code, 'TRENERI');
  const r = ok(g.saveLists('2308', { radnici: ['Edin', 'Amra', 'Edin', ' '], treneri: 'Edin, Kenan, Amar' }));
  assert.deepEqual(r.radnici, ['Edin', 'Amra']);
  assert.deepEqual(r.treneri, ['Edin', 'Kenan', 'Amar']);
  const b = ok(g.getBootstrap());
  assert.deepEqual(b.radnici, ['Edin', 'Amra']);
  assert.deepEqual(b.treneri, ['Edin', 'Kenan', 'Amar']);
});

test('saveProduct: tip određuje ponašanje (roba se broji, karta ne)', () => {
  const g = okruzenje();
  ok(g.saveProduct('2308', { naziv: 'Godišnja karta', kategorija: 'Članarine', cijena: 350, tip: 'clanarina', prati_zalihu: true }));
  ok(g.saveProduct('2308', { naziv: 'Proteinska čokoladica', kategorija: 'Suplementi', cijena: 3, nabavna: 1.5, tip: 'roba' }));
  const b = ok(g.getBootstrap());
  const god = b.proizvodi.find(p => p.naziv === 'Godišnja karta');
  assert.equal(god.prati_zalihu, false);
  assert.equal(god.clanarina_mjeseci, 1);
  assert.equal(god.tip, 'clanarina');
  assert.equal(b.proizvodi.find(p => p.naziv === 'Proteinska čokoladica').prati_zalihu, true);
  ok(g.saveProduct('2308', { product_id: god.product_id, naziv: 'Godišnja karta', kategorija: 'Članarine', cijena: 350, tip: 'clanarina', clanarina_mjeseci: 12 }));
  assert.equal(ok(g.getBootstrap()).proizvodi.find(p => p.naziv === 'Godišnja karta').clanarina_mjeseci, 12);
});

test('radnik dodaje novo piće: odmah se prodaje i broji, vlasnik vidi „dodao", cijene postojećih ne može mijenjati', () => {
  const g = okruzenje();
  // prije smjene (na početnom brojanju)
  const r0 = ok(g.addProductRadnik({ naziv: 'Bang Energy', kategorija: 'Energy', cijena: '4,00', tip: 'roba', radnik: 'Edin' }));
  assert.equal(r0.proizvod.product_id, 'bang_energy');
  assert.equal(r0.proizvod.prati_zalihu, true);
  assert.equal(r0.u_smjenu, false);
  assert.equal(g.addProductRadnik({ naziv: 'red bull', cijena: 9, radnik: 'Edin' }).code, 'POSTOJI', 'ne može "prepraviti" Red Bull');
  assert.equal(g.addProductRadnik({ naziv: 'X', cijena: 2 }).code, 'NAZIV');
  assert.equal(g.addProductRadnik({ naziv: 'Skupo', cijena: 0 }).code, 'CIJENA');
  ok(g.saveProduct('2308', { product_id: 'kong', naziv: 'Kong', kategorija: 'Energy', cijena: 2, nabavna: 1, tip: 'roba', aktivan: false }));
  assert.match(g.addProductRadnik({ naziv: 'Kong', cijena: 2 }).message, /isključio/);

  // usred smjene: novo piće ulazi u inventuru s 0 + dopuna
  ok(g.startShift({ shift_id: 'R', radnik: 'Edin', pocetna: pocetno(g) }));
  const r1 = ok(g.addProductRadnik({ naziv: 'Monster Mango', kategorija: 'Energy', cijena: 4.5, tip: 'roba', radnik: 'Edin', shift_id: 'R' }));
  assert.equal(r1.u_smjenu, true);
  ok(g.pushEvents('R', [
    { event_id: 'r1', shift_id: 'R', tip: 'RESTOCK', product_id: 'monster_mango', kolicina: 6 },
    { event_id: 'r2', shift_id: 'R', tip: 'SALE', product_id: 'monster_mango', kolicina: 1 }
  ]));
  const brojanje = pocetno(g);
  assert.equal(brojanje.monster_mango, 0, 'novo piće se traži i u završnom brojanju');
  brojanje.monster_mango = 5;
  const z = ok(g.closeShift('R', brojanje, '4.5', ''));
  const mm = z.izvjestaj.stavke.find(s => s.product_id === 'monster_mango');
  assert.deepEqual([mm.pocetno, mm.dopunjeno, mm.prodano_klik, mm.ocekivano, mm.razlika_kom], [0, 6, 1, 5, 0]);
  // vlasnik vidi ko je dodao; kad sačuva (potvrdi), oznaka nestaje
  let a = ok(g.getAdminData('2308'));
  assert.match(a.proizvodi.find(p => p.product_id === 'monster_mango').dodao, /^Edin 2026-11-21 16:03/);
  ok(g.saveProduct('2308', { product_id: 'monster_mango', naziv: 'Monster Mango', kategorija: 'Energy', cijena: 4.5, nabavna: 2.4, tip: 'roba', aktivan: true }));
  a = ok(g.getAdminData('2308'));
  assert.equal(a.proizvodi.find(p => p.product_id === 'monster_mango').dodao, '');
});

test('raspored treninga: primjer Enes (ned–čet 19h), uređivanje po danima, brisanje, prikaz radniku', () => {
  const g = okruzenje();
  let b = ok(g.getBootstrap());
  assert.deepEqual(b.raspored.map(r => r.dan), ['pon', 'uto', 'sri', 'cet', 'ned']);
  assert.ok(b.raspored.every(r => r.vrijeme === '19:00' && /Enes Velić/.test(r.osobe)));
  assert.equal(g.danUSedmici_('2026-11-22'), 'ned');
  assert.equal(g.danUSedmici_('2026-11-23'), 'pon');
  // vlasnik upiše šta trenira po danima; srijedu ukloni, doda petak
  const r = ok(g.saveTermin('2308', { termin_id: 'T-enes', osobe: 'Enes Velić + supruga, Nino', vrijeme: '19:00', trener: 'Kenan',
    dani: { ned: 'Noge', pon: 'Prsa + triceps', uto: 'Leđa + biceps', cet: 'Ramena', pet: 'Kardio' } }));
  assert.deepEqual(r.raspored.map(x => x.dan + ':' + x.trening), ['pon:Prsa + triceps', 'uto:Leđa + biceps', 'cet:Ramena', 'pet:Kardio', 'ned:Noge']);
  assert.ok(r.raspored.every(x => x.trener === 'Kenan'));
  // drugi termin isti dan, ranije — sortira se po vremenu
  ok(g.saveTermin('2308', { osobe: 'Amra', vrijeme: '7:30', dani: { pon: 'Full body' } }));
  b = ok(g.getBootstrap());
  const pon = b.raspored.filter(x => x.dan === 'pon');
  assert.deepEqual(pon.map(x => x.vrijeme + ' ' + x.osobe.split(' ')[0]), ['07:30 Amra', '19:00 Enes']);
  // validacija i PIN
  assert.equal(g.saveTermin('1111', {}).code, 'PIN');
  assert.equal(g.saveTermin('2308', { osobe: 'X', vrijeme: '19:00', dani: {} }).code, 'DANI');
  assert.equal(g.saveTermin('2308', { osobe: 'X', vrijeme: 'navečer', dani: { pon: '' } }).code, 'VRIJEME');
  // brisanje: nestane iz rasporeda, redovi ostaju (neaktivni)
  const n = g.__tabela('TRENINZI').length;
  ok(g.deleteTermin('2308', 'T-enes'));
  assert.ok(!ok(g.getBootstrap()).raspored.some(x => x.termin_id === 'T-enes'));
  assert.equal(g.__tabela('TRENINZI').length, n);
  // ponovni setup ne vraća obrisani primjer
  g.setupSpreadsheet();
  assert.ok(!ok(g.getBootstrap()).raspored.some(x => x.termin_id === 'T-enes'));
});

test('kasa na početku + potrošnja osoblja + uzeto iz kase: tačan obračun kase i zalihe', () => {
  const g = okruzenje();
  assert.equal(g.startShift({ shift_id: 'X', radnik: 'Edin', pocetna: pocetno(g), kasa_pocetna: '-5' }).code, 'KASA');
  const s = ok(g.startShift({ shift_id: 'K1', radnik: 'Edin', pocetna: pocetno(g, { protein: 10, redbull: 6 }), kasa_pocetna: '50,00' }));
  assert.equal(s.smjena.kasa_pocetna, 50);
  const r = ok(g.pushEvents('K1', [
    { event_id: 'a1', shift_id: 'K1', tip: 'SALE', product_id: 'redbull', kolicina: 1 },                 // +4 KM
    { event_id: 'a2', shift_id: 'K1', tip: 'POTROSNJA', product_id: 'protein', kolicina: 2, osoba: 'Edin' },
    { event_id: 'a3', shift_id: 'K1', tip: 'POTROSNJA', product_id: 'redbull', kolicina: 1, osoba: 'Kenan' },
    { event_id: 'a4', shift_id: 'K1', tip: 'POTROSNJA', product_id: 'protein', kolicina: -1, osoba: 'Edin' }, // ispravka
    { event_id: 'a5', shift_id: 'K1', tip: 'POTROSNJA', product_id: 'protein', kolicina: -5, osoba: 'Edin' }, // više nego što ima
    { event_id: 'a6', shift_id: 'K1', tip: 'POTROSNJA', product_id: 'protein', kolicina: 1 },                 // bez osobe
    { event_id: 'a7', shift_id: 'K1', tip: 'POTROSNJA', product_id: 'dnevna', kolicina: 1, osoba: 'Edin' },   // nije roba
    { event_id: 'a8', shift_id: 'K1', tip: 'KASA_IZLAZ', iznos: '20', osoba: 'Kenan', napomena: 'za struju' },
    { event_id: 'a9', shift_id: 'K1', tip: 'KASA_IZLAZ', iznos: '0', osoba: 'Kenan' }
  ]));
  assert.deepEqual(r.primljeno, ['a1', 'a2', 'a3', 'a4', 'a8']);
  assert.deepEqual(r.odbijeni.map(o => o.code), ['NEMA_STA_PONISTITI', 'OSOBA', 'NE_PRATI_ZALIHU', 'IZNOS']);
  // protein: 10 − 1 (Edin neto) = 9 ; red bull: 6 − 1 prodan − 1 Kenan = 4 ; kasa: 50 + 4 − 20 = 34
  const z = ok(g.closeShift('K1', pocetno(g, { protein: 9, redbull: 4 }), '34', ''));
  const iz = z.izvjestaj;
  assert.equal(iz.broj_razlika, 0, 'potrošnja nije manjak');
  assert.equal(iz.kasa_pocetna, 50);
  assert.equal(iz.uzeto_iz_kase, 20);
  assert.equal(iz.kasa_ocekivano, 34);
  assert.equal(iz.kasa_razlika, 0);
  assert.equal(iz.promet, 4, 'potrošnja i uzeto ne utiču na promet');
  assert.deepEqual(iz.potrosnja.map(x => x.osoba + ':' + x.naziv + ':' + x.kom), ['Edin:Protein:1', 'Kenan:Red Bull:1']);
  assert.equal(iz.potrosnja[0].nabavna, 2.37); // 2,30 × 1,03
  assert.equal(iz.kasa_izlazi[0].napomena, 'za struju');
  const pr = iz.stavke.find(x => x.product_id === 'protein');
  assert.deepEqual([pr.potroseno, pr.ocekivano, pr.prodano_inventura], [1, 9, 0]);
  const sm = g.__tabela('SMJENE')[0];
  assert.deepEqual([sm.kasa_pocetna, sm.kasa_ocekivano, sm.uzeto_iz_kase], [50, 34, 20]);
  assert.equal(g.__tabela('INVENTURA').find(x => x.product_id === 'protein').potroseno, 1);
  // vlasnik vidi ko je koliko potrošio / uzeo
  const a = ok(g.getAdminData('2308'));
  const edin = a.osoblje.mjesec.find(o => o.osoba === 'Edin');
  const kenan = a.osoblje.mjesec.find(o => o.osoba === 'Kenan');
  assert.equal(edin.kom, 1);
  assert.deepEqual(edin.stavke, [{ naziv: 'Protein', kom: 1 }]);
  assert.equal(kenan.uzeto, 20);
  assert.equal(kenan.nabavna, 2.37);
});

test('nova pića (Mega Watt, Hell, Monster) i stanje koje je javio vlasnik: podsjetnik, ne zamjena brojanja', () => {
  const g = okruzenje();
  const b = ok(g.getBootstrap());
  const prod = id => b.proizvodi.find(p => p.product_id === id);
  assert.deepEqual([prod('mega_watt').cijena, prod('hell_0_5_l').cijena, prod('monster').cijena], [2, 3, 4]);
  assert.ok(['mega_watt', 'hell_0_5_l', 'monster'].every(id => prod(id).prati_zalihu && prod(id).kategorija === 'Energy'));
  const pr = g.__tabela('PROIZVODI');
  assert.deepEqual([pr.find(p => p.product_id === 'mega_watt').nabavna_cijena, pr.find(p => p.product_id === 'hell_0_5_l').nabavna_cijena, pr.find(p => p.product_id === 'monster').nabavna_cijena], [1, 1.65, 2.8]);
  assert.deepEqual(JSON.parse(JSON.stringify(b.prijavljeno)), { powerade: 2, voda1: 23, voda05: 72, redbull: 8, sultan_kola: 12, mega_watt: 66, hell_0_5_l: 10, monster: 4 });
  // ponovni setup ne dodaje duplikate
  g.setupSpreadsheet();
  assert.equal(g.__tabela('PROIZVODI').filter(p => p.naziv === 'Monster').length, 1);
  // podsjetnik ne popunjava brojanje: smjena traži prave brojeve; ne nestaje pri startu, nego tek kad se smjena zatvori s brojanjem
  assert.equal(g.startShift({ shift_id: 'Z', radnik: 'Kenan', pocetna: {} }).code, 'NIJE_SVE_PREBROJANO');
  ok(g.startShift({ shift_id: 'Z', radnik: 'Kenan', pocetna: pocetno(g, { mega_watt: 70, monster: 4 }) }));
  assert.equal(ok(g.getBootstrap()).prijavljeno.mega_watt, 66, 'podsjetnik ostaje dok smjena traje');
  ok(g.closeShift('Z', pocetno(g, { mega_watt: 70, monster: 4 }), '0', 'Ne znam'));
  assert.deepEqual(JSON.parse(JSON.stringify(ok(g.getBootstrap()).prijavljeno)), {});
});

test('nove cijene vlasnika (26.11.) se primjenjuju jednom, a ručne izmjene se ne gaze', () => {
  const g = napraviOkruzenje({ sada: SAT, cijene: true });
  g.setupSpreadsheet();
  // vlasnik je prije toga ručno promijenio samo Red Bull nabavnu (2,40) — ta vrijednost ostaje
  g.__ss.getSheetByName('PROIZVODI').getRange(4, 5).setValue(2.4);
  g.__props.SEED_CIJENE_1126 = '';
  delete g.__props.SEED_CIJENE_1126;
  g.setupSpreadsheet();
  const p = id => g.__tabela('PROIZVODI').find(x => x.product_id === id);
  assert.deepEqual([p('voda05').nabavna_cijena, p('voda1').nabavna_cijena, p('powerade').cijena, p('powerade').nabavna_cijena, p('dnevna').cijena, p('clan30').cijena],
    [0.6, 0.9, 3, 1.79, 4, 40]);
  assert.equal(p('redbull').nabavna_cijena, 2.4, 'ručna izmjena ostaje');
  assert.equal(p('redbull').cijena, 4);
  // drugi put se ne dira ništa
  g.__ss.getSheetByName('PROIZVODI').getRange(2, 4).setValue(1.5);
  g.setupSpreadsheet();
  assert.equal(p('voda05').cijena, 1.5);
});

test('svježa instalacija: prva upotreba odmah daje nove cijene', () => {
  const g = napraviOkruzenje({ sada: SAT, cijene: true });
  const b = ok(g.getBootstrap());
  const c = id => b.proizvodi.find(x => x.product_id === id).cijena;
  assert.deepEqual([c('powerade'), c('dnevna'), c('clan30'), c('redbull'), c('voda05')], [3, 4, 40, 4, 1]);
});

test('paketi trenera: plan 40, asistencija+plan 60, grupni 70, personalni 140 + prilagođena cijena; trenerov novac ne ulazi u profit', () => {
  const g = napraviOkruzenje({ sada: SAT, treneri: true });
  g.setupSpreadsheet();
  const b = ok(g.getBootstrap());
  const t = b.proizvodi.filter(p => p.tip === 'trener');
  assert.deepEqual(t.map(p => p.naziv + ':' + p.cijena), ['Asistencija + plan:60', 'Plan treninga ili ishrane:40', 'Grupni trening (termin):70', 'Personalni trening:140']);
  ok(g.startShift({ shift_id: 'T', radnik: 'Edin', pocetna: pocetno(g) }));
  const clan = { member_id: 'M-T', ime: 'Lejla', telefon: '061', trener: 'Kenan' };
  const r = ok(g.pushEvents('T', [
    { event_id: 't1', shift_id: 'T', tip: 'SALE', product_id: 'clan30', kolicina: 1, clan },
    { event_id: 't2', shift_id: 'T', tip: 'SALE', product_id: 'trener_personalni', kolicina: 1, clan },
    { event_id: 't3', shift_id: 'T', tip: 'SALE', product_id: 'trener_plan', kolicina: 1, clan, cijena_override: '30,00' },
    { event_id: 't4', shift_id: 'T', tip: 'SALE', product_id: 'trener_grupni', kolicina: 1, clan, cijena_override: '-5' },
    { event_id: 't5', shift_id: 'T', tip: 'SALE', product_id: 'clan30', kolicina: 1, clan, cijena_override: '5' } // karta se ne može "prilagoditi" ovdje
  ]));
  assert.deepEqual(r.primljeno, ['t1', 't2', 't3', 't5']);
  assert.equal(r.odbijeni[0].code, 'CIJENA');
  const d = g.__tabela('DOGADJAJI');
  const red = id => d.find(x => x.event_id === id);
  assert.deepEqual([red('t2').cijena, red('t2').ukupno, red('t3').cijena, red('t3').ukupno], [140, 140, 30, 30]);
  assert.match(red('t3').napomena, /Prilagođena cijena 30 KM \(standardno 40 KM\)/);
  assert.equal(red('t5').ukupno, 30, 'za kartu se cijena ne prilagođava');
  const z = ok(g.closeShift('T', pocetno(g), '230', ''));
  assert.equal(z.izvjestaj.promet, 230);
  const a = ok(g.getAdminData('2308'));
  assert.equal(a.karte.mjesec.trener.promet, 170);
  assert.equal(a.karte.mjesec.trener.profit, 0, 'sav novac za trenere ide treneru');
});

test('dva naloga: Kenan (2308) vidi sve, Edin (2580) samo evidenciju i rad — ograničenje je na serveru', () => {
  const g = okruzenje();
  assert.equal(ok(g.getAdminData('2308')).ja, 'Kenan');
  const e = ok(g.getAdminData('2580'));
  assert.equal(e.ja, 'Edin');
  assert.equal(e.ograniceno, true);
  for (const k of ['danas', 'd7', 'sedmica', 'prosla', 'plata', 'mjesec', 'karte', 'osoblje']) assert.equal(e[k], undefined, k + ' ne smije otići Edinu');
  assert.deepEqual(e.proizvodi, []);
  assert.ok(e.zalihe.length > 0 && Array.isArray(e.raspored) && Array.isArray(e.svi_clanovi));
  // sve što je samo za Kenana odbija Edina
  for (const [fn, args] of [['saveProduct', [{ naziv: 'X', cijena: 1 }]], ['saveLists', [{ radnici: ['A'] }]], ['getDani', [30]], ['getDan', ['2026-11-21']],
    ['tuyaOtkljucaj', []], ['tuyaStatus', []], ['getTuyaSettings', []], ['getUlazi', [7]], ['tuyaAutomatika', [true]], ['saveTuyaSettings', [{}]]]) {
    const r = g[fn]('2580', ...args);
    assert.equal(r.code, 'DOZVOLA', fn);
  }
  // evidencija i rad Edin može: članovi, raspored, zatvaranje zaboravljene smjene
  ok(g.saveTermin('2580', { osobe: 'Amra', vrijeme: '08:00', dani: { pon: 'Noge' } }));
  ok(g.saveMember('2580', { ime: 'Novi Član', telefon: '061' }));
  // izvještaj smjene za Edina je bez novca
  ok(g.startShift({ shift_id: 'E1', radnik: 'Kenan', pocetna: pocetno(g, { redbull: 5 }) }));
  ok(g.pushEvents('E1', [{ event_id: 'e1', shift_id: 'E1', tip: 'SALE', product_id: 'redbull', kolicina: 2 }]));
  ok(g.closeShift('E1', pocetno(g, { redbull: 2 }), '8', 'Ne znam'));
  const dEdin = ok(g.getShiftDetails('2580', 'E1')).izvjestaj;
  assert.equal(dEdin.ograniceno, true);
  assert.equal(dEdin.promet, undefined);
  assert.equal(dEdin.kasa_stvarno, undefined);
  assert.equal(dEdin.stavke.find(s => s.product_id === 'redbull').razlika_kom, -1, 'razlika robe se vidi (evidencija)');
  assert.equal(dEdin.stavke.find(s => s.product_id === 'redbull').razlika_km, undefined);
  assert.equal(ok(g.getHistory('2580', 10)).smjene[0].promet, undefined);
  assert.equal(ok(g.getShiftDetails('2308', 'E1')).izvjestaj.promet, 8);
  assert.equal(ok(g.getHistory('2308', 10)).smjene[0].promet, 8);
  // PIN-ovi: svako mijenja svoj, ne mogu imati isti
  assert.match(g.changePin('2580', '2308').message, /drugi vlasnik/);
  assert.equal(ok(g.changePin('2308', '1357')).vlasnik, 'Kenan');
  assert.equal(g.checkPin('2308').code, 'PIN');
  assert.equal(ok(g.getAdminData('1357')).ja, 'Kenan');
  assert.equal(ok(g.getAdminData('2580')).ja, 'Edin');
});

test('detektor grešaka: minus robe, minus kase, manjak — gdje je i kako provjeriti; pregledano se pamti', () => {
  const g = okruzenje();
  // smjena u toku: prodano više nego što ima + uzeto više nego što je u kasi
  ok(g.startShift({ shift_id: 'D1', radnik: 'Edin', pocetna: pocetno(g, { redbull: 1, protein: 5 }), kasa_pocetna: '10' }));
  ok(g.pushEvents('D1', [
    { event_id: 'd1', shift_id: 'D1', tip: 'SALE', product_id: 'redbull', kolicina: 3 },     // 1 − 3 = −2
    { event_id: 'd2', shift_id: 'D1', tip: 'KASA_IZLAZ', iznos: '50', osoba: 'Kenan' }       // 10 + 12 − 50 < 0
  ]));
  let a = ok(g.getAdminData('2308'));
  const minusRoba = a.greske.find(x => x.vrsta === 'minus_roba');
  assert.equal(minusRoba.ozbiljnost, 'kriticno');
  assert.match(minusRoba.naslov, /Minus robe: Red Bull \(-2 kom\)/);
  assert.match(minusRoba.gdje, /Smjena u toku: Edin, od 16:03/);
  assert.match(minusRoba.kako, /Prebroji Red Bull/);
  assert.match(minusRoba.kako, /DOPUNA ZALIHE/);
  const minusKasa = a.greske.find(x => x.vrsta === 'minus_kasa');
  assert.match(minusKasa.naslov, /Minus u kasi: -28,00 KM/);
  assert.match(minusKasa.kako, /Uzeto iz kase/);
  // zatvorena smjena: manjak robe i kase
  const brojanje = pocetno(g, { redbull: 0, protein: 3 });
  const z = ok(g.closeShift('D1', brojanje, '0', 'Ne znam'));
  a = ok(g.getAdminData('2308'));
  const manjak = a.greske.find(x => x.vrsta === 'manjak_robe' && /Protein/.test(x.naslov));
  assert.match(manjak.naslov, /Manjak robe: Protein -2 kom \(-6,00 KM\)/);
  assert.match(manjak.gdje, /^Smjena 21\.11\.2026\., Edin, 16:03–16:03/);
  assert.match(manjak.kako, /Vlasnik → Smjene → 21\.11\.2026\. \(Edin\)/);
  assert.ok(a.greske.some(x => x.vrsta === 'minus_roba' && /evidencija/.test(x.naslov)));
  assert.ok(a.greske.some(x => x.vrsta === 'visak_kase'), 'kasa je bila u minusu, pa je upisanih 0 zapravo višak');
  // pravi manjak u kasi: treba 4, upisano 1
  const g3 = okruzenje();
  ok(g3.startShift({ shift_id: 'M', radnik: 'Kenan', pocetna: pocetno(g3, { redbull: 5 }), kasa_pocetna: '0' }));
  ok(g3.pushEvents('M', [{ event_id: 'm1', shift_id: 'M', tip: 'SALE', product_id: 'redbull', kolicina: 1 }]));
  ok(g3.closeShift('M', pocetno(g3, { redbull: 4 }), '1', 'Greška u kucanju'));
  const mk = ok(g3.getAdminData('2308')).greske.find(x => x.vrsta === 'manjak_kase');
  assert.match(mk.naslov, /Manjak u kasi: -3,00 KM/);
  assert.match(mk.kako, /Greška u kucanju/);
  assert.equal(mk.ozbiljnost, 'upozorenje');
  // Edin vidi samo greške s robom (ne novac)
  const e = ok(g.getAdminData('2580'));
  assert.ok(e.greske.length > 0 && e.greske.every(x => /roba$/.test(x.vrsta)));
  // pregledano
  const ids = a.greske.map(x => x.id);
  assert.equal(a.greske.filter(x => !x.pregledano).length, ids.length);
  ok(g.ackGreske('2308', ids.slice(0, 2)));
  const b = ok(g.getAdminData('2308'));
  assert.equal(b.greske.filter(x => !x.pregledano).length, ids.length - 2);
  assert.equal(b.greske.filter(x => x.pregledano).length, 2);
  assert.ok(b.greske[b.greske.length - 1].pregledano, 'pregledane idu na kraj liste');
  // čista smjena: nema grešaka
  const g2 = okruzenje();
  ok(g2.startShift({ shift_id: 'C', radnik: 'Kenan', pocetna: pocetno(g2, { redbull: 5 }), kasa_pocetna: '20' }));
  ok(g2.pushEvents('C', [{ event_id: 'c1', shift_id: 'C', tip: 'SALE', product_id: 'redbull', kolicina: 1 }]));
  ok(g2.closeShift('C', pocetno(g2, { redbull: 4 }), '24', ''));
  assert.deepEqual(ok(g2.getAdminData('2308')).greske, []);
});

test('statistika po danima (samo Kenan): pregled dana + detalji dana', () => {
  const g = okruzenje();
  ok(g.startShift({ shift_id: 'S1', radnik: 'Edin', pocetna: pocetno(g, { redbull: 10 }), kasa_pocetna: '0' }));
  ok(g.pushEvents('S1', [
    { event_id: 'x1', shift_id: 'S1', tip: 'SALE', product_id: 'redbull', kolicina: 2 },
    { event_id: 'x2', shift_id: 'S1', tip: 'SALE', product_id: 'dnevna', kolicina: 1 },
    { event_id: 'x3', shift_id: 'S1', tip: 'POTROSNJA', product_id: 'redbull', kolicina: 1, osoba: 'Kenan' },
    { event_id: 'x4', shift_id: 'S1', tip: 'NAPOMENA', napomena: 'Radi frižider' }
  ]));
  ok(g.closeShift('S1', pocetno(g, { redbull: 7 }), '11', ''));
  const dani = ok(g.getDani('2308', 30));
  const danas = dani.dani.find(x => x.datum === '2026-11-21');
  assert.deepEqual([danas.promet, danas.smjena, danas.dnevne, danas.radnici.join()], [11, 1, 1, 'Edin']);
  assert.equal(danas.dan, 'sub');
  assert.equal(dani.prosjek_promet, 11);
  assert.equal(dani.najbolji.datum, '2026-11-21');
  const dan = ok(g.getDan('2308', '2026-11-21'));
  assert.equal(dan.promet, 11);
  assert.equal(dan.smjene[0].radnik, 'Edin');
  assert.equal(dan.proizvodi[0].naziv, 'Red Bull');
  assert.equal(dan.sati[16], 11, 'promet po satu (16h)');
  assert.deepEqual(dan.osoblje.map(o => o.osoba + ':' + o.stavke[0].naziv), ['Kenan:Red Bull']);
  assert.equal(dan.napomene[0].tekst, 'Radi frižider');
  assert.equal(g.getDan('2308', 'sutra').code, 'DATUM');
});

test('korekcija javljenog stanja: Red Bull 8, Voda 0,5 L 72 — i kad je podsjetnik već iskorišten', () => {
  const g = napraviOkruzenje({ sada: SAT, korekcija: true });
  g.setupSpreadsheet();
  assert.deepEqual(JSON.parse(JSON.stringify(ok(g.getBootstrap()).prijavljeno)), { powerade: 2, voda1: 23, voda05: 72, redbull: 8, sultan_kola: 12, mega_watt: 66, hell_0_5_l: 10, monster: 4 });
  g.setupSpreadsheet(); // drugi put se ne oduzima ponovo
  assert.equal(ok(g.getBootstrap()).prijavljeno.redbull, 8);
  // podsjetnik ostaje i nakon starta, a gasi se kad se smjena zatvori s brojanjem
  ok(g.startShift({ shift_id: 'K1', radnik: 'Edin', pocetna: pocetno(g) }));
  assert.equal(ok(g.getBootstrap()).prijavljeno.redbull, 8);
  ok(g.closeShift('K1', pocetno(g), '0', 'Ne znam'));
  assert.deepEqual(JSON.parse(JSON.stringify(ok(g.getBootstrap()).prijavljeno)), {});
  // ako je podsjetnik već bio iskorišten (smjena u toku), vraća se korigiran
  const g2 = napraviOkruzenje({ sada: SAT, korekcija: true });
  g2.setupSpreadsheet(); g2.__props.PRIJAVLJENO_STANJE = ''; delete g2.__props.PRIJAVLJENO_STANJE; delete g2.__props.SEED_KOREKCIJA_1126B;
  g2.setupSpreadsheet();
  const p = ok(g2.getBootstrap()).prijavljeno;
  assert.deepEqual([p.redbull, p.voda05, p.mega_watt], [8, 72, 66]);
});

test('provjera sistema i popravka: pokaže šta fali i jednim klikom doda nova pića (i kad je migracija ranije zakazala)', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  // simulacija kvara: pića nikad nisu stigla u tabelu, a podsjetnik je potrošen
  const sh = g.__ss.getSheetByName('PROIZVODI');
  const v = sh.getDataRange().getValues();
  const idx = v.map((r, i) => (['Mega Watt', 'Hell 0,5 L', 'Monster'].includes(r[2]) ? i + 1 : 0)).filter(Boolean);
  idx.forEach(i => { for (let c = 1; c <= 13; c++) sh.getRange(i, c).setValue(''); });
  delete g.__props.PRIJAVLJENO_STANJE;
  assert.equal(g.provjeraSistema('2580').code, 'DOZVOLA');
  const prije = ok(g.provjeraSistema('2308'));
  assert.deepEqual(prije.pica.map(p => p.postoji), [false, false, false]);
  const r = ok(g.popraviSistem('2308'));
  assert.deepEqual(r.stanje.pica.map(p => p.postoji + ':' + p.cijena), ['true:2', 'true:3', 'true:4']);
  assert.deepEqual(JSON.parse(JSON.stringify(r.stanje.prijavljeno)).mega_watt, 66);
  assert.ok(r.poruke.some(m => /dodano piće Monster/.test(m)));
  assert.equal(r.stanje.verzija_tabele, r.stanje.verzija_koda);
  const b = ok(g.getBootstrap());
  assert.ok(['mega_watt', 'hell_0_5_l', 'monster'].every(id => b.proizvodi.some(p => p.product_id === id)));
  // ponovna popravka ne pravi duplikate
  ok(g.popraviSistem('2308'));
  assert.equal(g.__tabela('PROIZVODI').filter(p => p.naziv === 'Monster').length, 1);
});

test('POČETAK OD NULE: arhivira i čisti smjene/događaje/inventuru/ulaze; proizvodi, članovi, raspored ostaju; novi start bez podsjetnika', () => {
  const g = okruzenje();
  ok(g.startShift({ shift_id: 'R1', radnik: 'Kenan', pocetna: pocetno(g, { redbull: 5 }), kasa_pocetna: '10' }));
  ok(g.pushEvents('R1', [{ event_id: 'r1', shift_id: 'R1', tip: 'SALE', product_id: 'redbull', kolicina: 2 }]));
  ok(g.closeShift('R1', pocetno(g, { redbull: 3 }), '18', ''));
  ok(g.startShift({ shift_id: 'R2', radnik: 'Edin', pocetna: pocetno(g), kasa_pocetna: '0' })); // ostavljena otvorena
  ok(g.saveMember('2308', { ime: 'Član Ostaje', telefon: '061' }));
  const brojProizvoda = g.__tabela('PROIZVODI').length, brojTermina = g.__tabela('TRENINZI').length, brojClanova = g.__tabela('CLANOVI').length;
  assert.equal(g.resetNaNulu('2580', 'NULA').code, 'DOZVOLA');
  assert.equal(g.resetNaNulu('2308', 'da').code, 'POTVRDA');
  assert.equal(g.__tabela('SMJENE').length, 2, 'bez potvrde ništa se ne briše');
  const r = ok(g.resetNaNulu('2308', 'nula'));
  assert.deepEqual([r.arhivirano.SMJENE, r.arhivirano.DOGADJAJI > 0, r.arhivirano.INVENTURA > 0], [2, true, true]);
  // očišćeno
  for (const t of ['SMJENE', 'DOGADJAJI', 'INVENTURA', 'ULAZI']) assert.equal(g.__tabela(t).length, 0, t);
  // zaglavlja ostaju
  assert.equal(g.__ss.getSheetByName('SMJENE').getRange(1, 1).getValue(), 'shift_id');
  // arhiva sadrži staro (zaglavlje + 2 smjene)
  const arh = g.__ss.getSheets().filter(x => /^ARHIVA .* SMJENE$/.test(x.getName()));
  assert.equal(arh.length, 1);
  assert.equal(arh[0].getLastRow(), 3);
  // ostaje: proizvodi, članovi, raspored
  assert.equal(g.__tabela('PROIZVODI').length, brojProizvoda);
  assert.equal(g.__tabela('CLANOVI').length, brojClanova);
  assert.equal(g.__tabela('TRENINZI').length, brojTermina);
  // novi početak: nema aktivne smjene, nema podsjetnika "prošli put" ni "vlasnik javio"
  const b = ok(g.getBootstrap());
  assert.equal(b.aktivna, null);
  assert.deepEqual(JSON.parse(JSON.stringify(b.prijedlog)), {});
  assert.deepEqual(JSON.parse(JSON.stringify(b.prijavljeno)), {});
  g.setupSpreadsheet(); g.popraviSistem('2308');
  assert.deepEqual(JSON.parse(JSON.stringify(ok(g.getBootstrap()).prijavljeno)), {}, 'popravka ne vraća podsjetnik');
  // Edin počinje: prebroji sve + gotovinu u kasi
  assert.equal(g.startShift({ shift_id: 'N1', radnik: 'Edin', pocetna: pocetno(g, { redbull: 7 }) }).ok, true);
  assert.equal(ok(g.getBootstrap()).aktivna.kasa_pocetna, 0);
});

test('protein po okusima (mjerice): vanilija/čokolada/malina, kreatin na mjerice, dopuna u kantama; jedinica i paket se mogu mijenjati', () => {
  const g = napraviOkruzenje({ sada: SAT, varijante: true });
  g.setupSpreadsheet();
  const b = ok(g.getBootstrap());
  const pr = id => b.proizvodi.find(p => p.product_id === id);
  assert.deepEqual(['protein', 'protein_cokolada', 'protein_malina'].map(id => pr(id).naziv), ['Protein vanilija', 'Protein čokolada', 'Protein malina']);
  assert.ok(['protein', 'protein_cokolada', 'protein_malina', 'kreatin'].every(id => pr(id).jedinica === 'mjerica' && pr(id).paket === 30));
  assert.ok(['protein', 'protein_cokolada', 'protein_malina'].every(id => pr(id).cijena === 3 && pr(id).prati_zalihu));
  g.setupSpreadsheet();
  assert.equal(g.__tabela('PROIZVODI').filter(p => /^Protein/.test(p.naziv)).length, 3, 'nema duplikata');
  // vlasnik mijenja veličinu kante
  ok(g.saveProduct('2308', { product_id: 'protein_malina', naziv: 'Protein malina', kategorija: 'Suplementi', cijena: 3, nabavna: 2.3, tip: 'roba', jedinica: 'mjerica', paket: 40 }));
  assert.equal(ok(g.getBootstrap()).proizvodi.find(p => p.product_id === 'protein_malina').paket, 40);
  // nestalo: smjena u toku, malina je bila na zalihi i potrošena do nule
  ok(g.startShift({ shift_id: 'P', radnik: 'Edin', pocetna: pocetno(g, { protein_malina: 2, protein: 5 }) }));
  ok(g.pushEvents('P', [
    { event_id: 'p1', shift_id: 'P', tip: 'SALE', product_id: 'protein_malina', kolicina: 1 },
    { event_id: 'p2', shift_id: 'P', tip: 'POTROSNJA', product_id: 'protein_malina', kolicina: 1, osoba: 'Kenan' }
  ]));
  const z = ok(g.getAdminData('2308')).zalihe;
  assert.equal(z.find(x => x.product_id === 'protein_malina').nestalo, true);
  assert.equal(z.find(x => x.product_id === 'protein').nestalo, false);
  assert.equal(z.find(x => x.product_id === 'rodeo').nestalo, false, 'što nikad nije bilo na zalihi nije "nestalo"');
});

test('protein: ima/nema po okusu; kreatin: % u kanti — bez brojanja mjerica i bez lažnih razlika', () => {
  const g = napraviOkruzenje({ sada: SAT, varijante: true, mjere: true });
  g.setupSpreadsheet();
  const b = ok(g.getBootstrap());
  const pr = id => b.proizvodi.find(p => p.product_id === id);
  assert.deepEqual(['protein', 'protein_cokolada', 'protein_malina'].map(id => pr(id).jedinica), ['ima', 'ima', 'ima']);
  assert.equal(pr('kreatin').jedinica, '%');
  // početak: vanilija ima, čokolada ima, malina nema; kreatin 80 %
  assert.equal(g.startShift({ shift_id: 'M', radnik: 'Edin', pocetna: pocetno(g, { protein: 1, protein_cokolada: 1, protein_malina: 0, kreatin: 180 }) }).code, 'NEISPRAVAN_BROJ', '% ne može preko 100');
  ok(g.startShift({ shift_id: 'M', radnik: 'Edin', pocetna: pocetno(g, { protein: 1, protein_cokolada: 1, protein_malina: 0, kreatin: 80 }) }));
  ok(g.pushEvents('M', [
    { event_id: 'm1', shift_id: 'M', tip: 'SALE', product_id: 'protein', kolicina: 1 },
    { event_id: 'm2', shift_id: 'M', tip: 'SALE', product_id: 'protein', kolicina: 1 },
    { event_id: 'm3', shift_id: 'M', tip: 'SALE', product_id: 'kreatin', kolicina: 1 }
  ]));
  const a = ok(g.getAdminData('2308'));
  const z = id => a.zalihe.find(x => x.product_id === id);
  assert.deepEqual([z('protein_malina').mjera, z('protein_malina').nestalo], ['ima', true]);
  assert.deepEqual([z('kreatin').mjera, z('kreatin').kolicina], ['posto', 80]);
  assert.ok(!a.greske.some(x => /Protein|Kreatin/.test(x.naslov)), 'prodaja bez brojanja mjerica nije "minus robe"');
  // kraj: vanilija ostala, čokolada nestala, kreatin 70 %
  const zv = ok(g.closeShift('M', pocetno(g, { protein: 1, protein_cokolada: 0, protein_malina: 0, kreatin: 70 }), '8', ''));
  const st = id => zv.izvjestaj.stavke.find(x => x.product_id === id);
  assert.equal(zv.izvjestaj.broj_razlika, 0, 'nema razlika za okuse i postotak');
  assert.deepEqual([st('protein').mjera, st('protein').stvarno, st('protein').razlika_kom], ['ima', 1, null]);
  assert.deepEqual([st('kreatin').pocetno, st('kreatin').stvarno], [80, 70]);
  assert.equal(zv.izvjestaj.promet, 8);
  const inv = g.__tabela('INVENTURA').find(r => r.product_id === 'kreatin');
  assert.deepEqual([inv.pocetno_stanje, inv.stvarno_zavrsno, inv.razlika_kom], [80, 70, '']);
  // sljedeća smjena dobija "prošli put" za okuse i %
  const p = ok(g.getBootstrap()).prijedlog;
  assert.deepEqual([p.protein, p.protein_cokolada, p.kreatin], [1, 0, 70]);
});

test('otvorena smjena se zatvara jednom, po odobrenju vlasnika, i može početi novi dan', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  ok(g.startShift({ shift_id: 'ED', radnik: 'Edin', pocetna: pocetno(g, { redbull: 4 }), kasa_pocetna: '20' }));
  ok(g.pushEvents('ED', [{ event_id: 'e1', shift_id: 'ED', tip: 'SALE', product_id: 'redbull', kolicina: 1 }]));
  delete g.__props.SEED_ZATVORI_1127; delete g.__props.VERZIJA_SEME;
  const b = ok(g.getBootstrap());
  assert.equal(b.aktivna, null, 'smjena je zatvorena pri otvaranju nove verzije');
  const sm = g.__tabela('SMJENE')[0];
  assert.equal(sm.status, 'CLOSED');
  assert.match(sm.kasa_razlog, /odobrenju vlasnika/);
  assert.equal(sm.promet, 4);
  assert.equal(sm.kasa_ocekivano, 24);
  // novi dan
  ok(g.startShift({ shift_id: 'NOVI', radnik: 'Edin', pocetna: pocetno(g, { redbull: 3 }), kasa_pocetna: '24' }));
  // migracija se ne ponavlja: nova smjena ostaje otvorena i nakon ponovnog setupa
  g.setupSpreadsheet();
  assert.equal(ok(g.getBootstrap()).aktivna.shift_id, 'NOVI');
});

test('automatsko zatvaranje ne dira smjenu započetu nakon odobrenja (novi dan ostaje otvoren)', () => {
  const g = napraviOkruzenje({ sada: new Date('2026-11-27T13:05:00Z') }); // 14:05 u Sarajevu, poslije objave
  g.setupSpreadsheet();
  ok(g.startShift({ shift_id: 'DAN2', radnik: 'Edin', pocetna: pocetno(g, { redbull: 3 }), kasa_pocetna: '24' }));
  delete g.__props.SEED_ZATVORI_1127; delete g.__props.VERZIJA_SEME;
  assert.equal(ok(g.getBootstrap()).aktivna.shift_id, 'DAN2', 'svježe prebrojana smjena se ne zatvara');
  assert.equal(g.__tabela('SMJENE')[0].status, 'OPEN');
  assert.equal(g.__props.SEED_ZATVORI_1127, '1', 'migracija je obavljena i više se ne pokreće');
});

/** Kao da su redovi INVENTURE upisani prije verzije koja pamti način brojanja. */
function obrisiMjere(g) {
  const sh = g.__ss.getSheetByName('INVENTURA');
  const c = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf('mjera') + 1;
  assert.ok(c > 0, 'INVENTURA ima kolonu mjera');
  for (let r = 2; r <= sh.getLastRow(); r++) sh.getRange(r, c).setValue('');
}

test('protein po okusima prelazi na % — otvorena smjena se završi kako je počela, stari redovi su „kom"', () => {
  const g = napraviOkruzenje({ sada: new Date('2026-11-26T10:00:00Z'), varijante: true, mjere: true });
  g.setupSpreadsheet();
  // stara smjena (prije objave 27.11. u 13:55)
  ok(g.startShift({ shift_id: 'STARA', radnik: 'Edin', pocetna: pocetno(g, { redbull: 4 }), kasa_pocetna: '0' }));
  ok(g.closeShift('STARA', pocetno(g, { redbull: 4 }), '0', ''));
  // današnja smjena: protein ima/nema, kreatin %
  g.__postaviSat(new Date('2026-11-27T13:30:00Z'));
  ok(g.startShift({ shift_id: 'DANAS', radnik: 'Edin', pocetna: pocetno(g, { protein: 1, protein_cokolada: 0, protein_malina: 1, kreatin: 60, redbull: 5 }), kasa_pocetna: '10' }));
  ok(g.pushEvents('DANAS', [{ event_id: 'p1', shift_id: 'DANAS', tip: 'SALE', product_id: 'protein', kolicina: 1 }]));
  obrisiMjere(g);
  delete g.__props.SEED_PROTEIN_POSTO_1127; delete g.__props.VERZIJA_SEME;
  const b = ok(g.getBootstrap());
  const pr = id => b.proizvodi.find(p => p.product_id === id);
  assert.deepEqual(['protein', 'protein_cokolada', 'protein_malina'].map(id => pr(id).jedinica), ['%', '%', '%']);
  assert.equal(pr('kreatin').jedinica, '%');
  assert.deepEqual([b.aktivna.mjere.protein, b.aktivna.mjere.kreatin, b.aktivna.mjere.redbull], ['ima', '%', 'kom'], 'otvorena smjena zadržava svoj način');
  assert.ok(g.__tabela('INVENTURA').filter(r => r.shift_id === 'STARA').every(r => r.mjera === 'kom'), 'stara smjena: sve na komade');
  const a = ok(g.getAdminData('2308'));
  assert.deepEqual([a.zalihe.find(x => x.product_id === 'protein').mjera, a.zalihe.find(x => x.product_id === 'protein').kolicina], ['ima', 1]);
  // završno brojanje po starom načinu (ima/nema) — bez lažnih razlika
  const zv = ok(g.closeShift('DANAS', pocetno(g, { protein: 1, protein_cokolada: 0, protein_malina: 0, kreatin: 50, redbull: 5 }), '13', ''));
  const st = id => zv.izvjestaj.stavke.find(x => x.product_id === id);
  assert.deepEqual([st('protein').mjera, st('protein').stvarno, st('kreatin').stvarno], ['ima', 1, 50]);
  assert.equal(zv.izvjestaj.broj_razlika, 0);
  // novi dan: protein u %; ima/nema nije podsjetnik za %
  const b2 = ok(g.getBootstrap());
  assert.ok(!('protein' in b2.prijedlog) && !('protein_malina' in b2.prijedlog), 'nema „prošli put" iz ima/nema');
  assert.deepEqual([b2.prijedlog.kreatin, b2.prijedlog.redbull], [50, 5]);
  assert.equal(g.startShift({ shift_id: 'SUTRA', radnik: 'Edin', pocetna: pocetno(g, { protein: 140 }), kasa_pocetna: '13' }).code, 'NEISPRAVAN_BROJ', '% ne može preko 100');
  const s3 = ok(g.startShift({ shift_id: 'SUTRA', radnik: 'Edin', pocetna: pocetno(g, { protein: 80, protein_malina: 35, kreatin: 50, redbull: 5 }), kasa_pocetna: '13' }));
  assert.deepEqual([s3.smjena.mjere.protein, s3.smjena.mjere.redbull], ['%', 'kom']);
  assert.equal(g.__tabela('INVENTURA').find(r => r.shift_id === 'SUTRA' && r.product_id === 'protein_malina').mjera, '%');
  // detalji stare smjene se i dalje računaju na komade
  const det = ok(g.getShiftDetails('2308', 'DANAS')).izvjestaj;
  assert.equal(det.stavke.find(x => x.product_id === 'protein').mjera, 'ima');
});

test('promjena načina brojanja usred smjene važi tek od sljedeće smjene', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  ok(g.startShift({ shift_id: 'A', radnik: 'Edin', pocetna: pocetno(g, { redbull: 6 }), kasa_pocetna: '0' }));
  const rb = ok(g.getAdminData('2308')).proizvodi.find(p => p.product_id === 'redbull');
  ok(g.saveProduct('2308', Object.assign({}, rb, { nabavna: rb.nabavna_cijena !== undefined ? rb.nabavna_cijena : rb.nabavna, jedinica: '%' })));
  const b = ok(g.getBootstrap());
  assert.equal(b.proizvodi.find(p => p.product_id === 'redbull').jedinica, '%');
  assert.equal(b.aktivna.mjere.redbull, 'kom', 'otvorena smjena i dalje broji komade');
  ok(g.pushEvents('A', [{ event_id: 'r1', shift_id: 'A', tip: 'SALE', product_id: 'redbull', kolicina: 2 }]));
  const zv = ok(g.closeShift('A', pocetno(g, { redbull: 3 }), '8', 'Ne znam'));
  assert.equal(zv.izvjestaj.stavke.find(x => x.product_id === 'redbull').razlika_kom, -1, 'razlika se računa na komade');
  const b2 = ok(g.getBootstrap());
  assert.ok(!('redbull' in b2.prijedlog), 'komadi nisu podsjetnik za %');
});

/* ── trag rada: gdje radnik zapinje ── */
const tragZapis = (id, vrsta, x = {}) => Object.assign({ id, vrsta, ms: Date.parse('2026-11-21T15:00:00Z'), radnik: 'Edin', shift_id: 'S1', ekran: 'smjena', verzija: 't', uredjaj: 'iPhone' }, x);

test('trag rada: prima zapise jednom (idempotentno), bez formula, ograničen tekst; zauzet server = kasnije', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  const paket = [
    tragZapis('T-aaaa1', 'ponisti', { pid: 'redbull', trajanje: 1.24 }),
    tragZapis('T-aaaa2', 'greska', { detalji: '=HYPERLINK("http://zlo")' }),
    tragZapis('T-aaaa3', 'prozor', { detalji: 'dopuna', broj: 0, trajanje: 12 }),
    { id: 'los id!', vrsta: 'ponisti' }, { id: 'T-aaaa4', vrsta: 'Ne Valja' }, null
  ];
  assert.deepEqual(ok(g.zabiljeziTrag(paket)).primljeno, ['T-aaaa1', 'T-aaaa2', 'T-aaaa3']);
  assert.deepEqual(ok(g.zabiljeziTrag(paket.slice(0, 2))).primljeno, ['T-aaaa1', 'T-aaaa2'], 'ponovno slanje se potvrdi');
  const t = g.__tabela('AKTIVNOST');
  assert.equal(t.length, 3, 'duplikati se ne upisuju');
  assert.equal(t[0].vrsta, 'ponisti'); assert.equal(t[0].product_id, 'redbull'); assert.equal(t[0].trajanje_s, 1.2);
  assert.equal(t[0].datum, '2026-11-21'); assert.equal(t[0].vrijeme, '16:00:00');
  assert.ok(t[1].detalji.startsWith("'="), 'tekst koji počinje s = ne postaje formula');
  assert.equal(ok(g.zabiljeziTrag([tragZapis('T-dug1', 'greska', { detalji: 'x'.repeat(1000) })])).primljeno.length, 1);
  assert.equal(g.__tabela('AKTIVNOST')[3].detalji.length, 300);
  // dok se prodaja upisuje (lock zauzet), trag čeka — ne smeta prodaji
  g.__stats.aktivniLock = true;
  const r = ok(g.zabiljeziTrag([tragZapis('T-kasn1', 'ponisti')]));
  g.__stats.aktivniLock = false;
  assert.deepEqual([r.kasnije, r.primljeno.length], [true, 0]);
  assert.equal(g.getAnalizaRada('2580', 14).code, 'DOZVOLA', 'analiza je samo za Kenana');
});

test('trag rada: analiza pronalazi gdje radnik zapinje i predlaže popravke', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  let i = 0;
  const z = (vrsta, x) => tragZapis('T-z' + (++i) + 'xx', vrsta, x);
  const paket = [];
  for (let k = 0; k < 5; k++) paket.push(z('ponisti', { pid: 'redbull', trajanje: k < 4 ? 2 : 40 }));
  for (let k = 0; k < 3; k++) paket.push(z('dupli_tap', { pid: 'voda05' }));
  for (let k = 0; k < 2; k++) paket.push(z('bez_zalihe', { pid: 'monster', broj: 0 }));
  for (let k = 0; k < 4; k++) paket.push(z('prozor', { detalji: 'dopuna', broj: k === 0 ? 1 : 0, trajanje: 20 }));
  paket.push(z('prozor', { detalji: 'clan', broj: 1, trajanje: 30 }));
  paket.push(z('brojanje', { ekran: 'pocetna', trajanje: 11 * 60, detalji: JSON.stringify({ preskoceno: 9, prosli: 2 }) }));
  paket.push(z('brojanje', { ekran: 'pocetna', trajanje: 13 * 60, shift_id: 'S2', detalji: JSON.stringify({ preskoceno: 7, prosli: 4 }) }));
  paket.push(z('brojanje', { ekran: 'zavrsna', trajanje: 5 * 60, detalji: JSON.stringify({ preskoceno: 3, krug: 1 }) }));
  paket.push(z('provjera', { broj: 1, detalji: JSON.stringify({ roba: 2, kasa: 0 }) }));
  paket.push(z('ponovo', { broj: 2 }));
  paket.push(z('provjera', { broj: 2, detalji: JSON.stringify({ roba: 0, kasa: 0 }) }));
  paket.push(z('zavrseno', { broj: 2, detalji: JSON.stringify({ razlog: '', ispravke: 2 }) }));
  paket.push(z('provjera', { broj: 1, shift_id: 'S2', detalji: JSON.stringify({ roba: 1, kasa: -2 }) }));
  paket.push(z('zavrseno', { broj: 1, shift_id: 'S2', detalji: JSON.stringify({ razlog: 'Ne znam', ispravke: 0 }) }));
  for (let k = 0; k < 3; k++) paket.push(z('greska', { detalji: 'Nema veze sa serverom. Provjeri internet.' }));
  paket.push(z('offline', { trajanje: 40 * 60, broj: 12 }));
  paket.push(z('js_greska', { detalji: 'TypeError: x is undefined' }));
  paket.push(z('preskoceno', { detalji: JSON.stringify({ potvrdio: false, upozorenja: 2 }) }));
  paket.push(z('preskoceno', { detalji: JSON.stringify({ potvrdio: true, upozorenja: 1 }) }));
  assert.equal(ok(g.zabiljeziTrag(paket)).primljeno.length, paket.length);
  // stari zapis (prije perioda) se ne broji
  ok(g.zabiljeziTrag([tragZapis('T-stari1', 'ponisti', { pid: 'redbull', ms: Date.parse('2026-10-01T10:00:00Z') })]));

  const a = ok(g.getAnalizaRada('2308', 14));
  assert.equal(a.zapisa, paket.length);
  assert.deepEqual([a.brojanje.pocetak.n, a.brojanje.pocetak.medijan_min, a.brojanje.pocetak.prosli_put], [2, 12, 3]);
  assert.equal(a.brojanje.kraj.medijan_min, 5);
  assert.deepEqual([a.ponistavanja[0].naziv, a.ponistavanja[0].n, a.ponistavanja[0].brzo], ['Red Bull', 5, 4]);
  assert.deepEqual([a.dupli_tap[0].product_id, a.dupli_tap[0].n], ['voda05', 3]);
  const dop = a.prozori.find(x => x.ime === 'dopuna');
  assert.deepEqual([dop.otvoreno, dop.bez_akcije, dop.naziv], [4, 3, 'Dopuna zalihe']);
  assert.deepEqual([a.provjere.smjena, a.provjere.iz_prve, a.provjere.ponovo, a.provjere.ispravke], [2, 0, 1, 2]);
  assert.deepEqual(a.provjere.razlozi, [{ razlog: 'Ne znam', n: 1 }]);
  assert.deepEqual([a.offline.epizoda, a.offline.minuta, a.offline.max_cekalo], [1, 40, 12]);
  assert.deepEqual([a.preskoceno.potvrdio, a.preskoceno.vratio, a.preskoceno.upozorenja], [1, 1, 3]);
  const naslovi = a.uvidi.map(u => u.naslov);
  assert.match(naslovi.join('|'), /Početno brojanje traje oko 12 min/);
  assert.match(naslovi.join('|'), /Često poništavanje: Red Bull \(5×\)/);
  assert.match(naslovi.join('|'), /Brzi dupli tap: Voda 0,5 L/);
  assert.match(naslovi.join('|'), /Prodaje se Monster dok je po evidenciji 0/);
  assert.match(naslovi.join('|'), /„Dopuna zalihe" se često zatvori bez unosa \(3 od 4\)/);
  assert.match(naslovi.join('|'), /Tehnička greška/);
  assert.match(naslovi.join('|'), /Telefon je često bez interneta/);
  assert.ok(!/Mjesečna karta/.test(naslovi.join('|')), 'prozor koji se koristi nije problem');
  assert.equal(a.uvidi[0].ozbiljnost, 'visoka');
  assert.ok(a.uvidi.every(u => u.prijedlog && u.detalj !== undefined), 'svaki uvid ima prijedlog');
});

test('trag rada: tabela se sama skraćuje (najstariji zapisi se brišu)', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  const sh = g.__ss.getSheetByName('AKTIVNOST');
  const kol = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const c = kol.indexOf('trag_id');
  for (let r = 2; r <= 25001; r++) { const red = new Array(kol.length).fill(''); red[c] = 'T-st' + r; red[kol.indexOf('vrsta')] = 'ekran'; sh.data[r - 1] = red; }
  assert.equal(sh.getLastRow(), 25001);
  ok(g.zabiljeziTrag([tragZapis('T-novi1', 'ponisti', { pid: 'redbull' })]));
  assert.equal(sh.getLastRow(), 20002, 'obrisano 5.000 najstarijih');
  assert.equal(sh.getRange(2, c + 1).getValue(), 'T-st5002');
  assert.equal(sh.getRange(sh.getLastRow(), c + 1).getValue(), 'T-novi1');
});

test('PREGLED: formule se pišu dok je Sheet na en_US (evropski jezik je davao #ERROR!), jezik se vrati; pokvaren PREGLED se popravi jednom', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  assert.deepEqual(g.__ss.localeHistorija, ['en_US', 'bs_BA'], 'pri pisanju en_US, pa nazad na bs_BA');
  assert.equal(g.__ss.getSpreadsheetLocale(), 'bs_BA');
  const pg = g.__ss.getSheetByName('PREGLED');
  assert.match(String(pg.getRange('B3').getValue()), /^=TEXT\(TODAY\(\),"yyyy-mm-dd"\)$/);
  assert.equal(ok(g.provjeraSistema('2308')).pregled_radi, true);
  // stari, pokvareni PREGLED (kao kod vlasnika): #ERROR! → migracija ga jednom prepiše
  pg.getRange('B3').setValue('#ERROR!');
  assert.equal(ok(g.provjeraSistema('2308')).pregled_radi, false);
  delete g.__props.SEED_PREGLED_1128; delete g.__props.VERZIJA_SEME;
  g.__ss.localeHistorija.length = 0;
  ok(g.getBootstrap());
  assert.match(String(pg.getRange('B3').getValue()), /^=TEXT/);
  assert.deepEqual(g.__ss.localeHistorija, ['en_US', 'bs_BA']);
  assert.equal(ok(g.provjeraSistema('2308')).pregled_radi, true);
  // radi samo jednom
  pg.getRange('B3').setValue('#ERROR!');
  delete g.__props.VERZIJA_SEME;
  ok(g.getBootstrap());
  assert.equal(pg.getRange('B3').getValue(), '#ERROR!', 'migracija se ne ponavlja (za to je dugme Popravi)');
  ok(g.popraviSistem('2308'));
  assert.match(String(pg.getRange('B3').getValue()), /^=TEXT/, 'Popravi prepiše pokvaren PREGLED');
});

test('ELITE: postojeći personalni trening 100 KM postaje 140 KM jednom (vlasnik može kasnije mijenjati)', () => {
  const g = napraviOkruzenje({ sada: SAT, treneri: true });
  g.setupSpreadsheet();
  const t = g.__tabela('PROIZVODI'); const sh = g.__ss.getSheetByName('PROIZVODI');
  const kol = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const red = t.findIndex(p => p.product_id === 'trener_personalni') + 2;
  sh.getRange(red, kol.indexOf('cijena') + 1).setValue(100);
  delete g.__props.SEED_ELITE_1128; delete g.__props.VERZIJA_SEME;
  ok(g.getBootstrap());
  assert.equal(g.__tabela('PROIZVODI').find(p => p.product_id === 'trener_personalni').cijena, 140);
  sh.getRange(red, kol.indexOf('cijena') + 1).setValue(120);
  delete g.__props.VERZIJA_SEME; ok(g.getBootstrap());
  assert.equal(g.__tabela('PROIZVODI').find(p => p.product_id === 'trener_personalni').cijena, 120, 'ne ponavlja se');
});

test('treninzi Kenanovih klijenata: Edin bilježi svaki trening; ne ide u kasu; Kenan vidi po klijentu', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  const b = ok(g.getBootstrap());
  assert.deepEqual(b.klijenti_kenana, ['Adnan Ružnić', 'Enes Velić', 'Eman Bajrić', 'Irnes Đurić']);
  ok(g.startShift({ shift_id: 'TK', radnik: 'Edin', pocetna: pocetno(g), kasa_pocetna: '10' }));
  const r = ok(g.pushEvents('TK', [
    { event_id: 'k1', shift_id: 'TK', tip: 'TRENING_KLIJENTA', product_id: '', kolicina: 1, osoba: 'Enes Velić' },
    { event_id: 'k2', shift_id: 'TK', tip: 'TRENING_KLIJENTA', product_id: '', kolicina: 1, osoba: 'Adnan Ružnić' },
    { event_id: 'k3', shift_id: 'TK', tip: 'TRENING_KLIJENTA', product_id: '', kolicina: 1, osoba: '' }
  ]));
  assert.deepEqual(r.primljeno, ['k1', 'k2']);
  assert.equal(r.odbijeni[0].code, 'OSOBA');
  const z = ok(g.closeShift('TK', pocetno(g), '10', ''));
  assert.equal(z.izvjestaj.promet, 0, 'trening klijenta ne ide u kasu');
  assert.deepEqual(z.izvjestaj.treninzi_klijenata.map(t => t.klijent), ['Enes Velić', 'Adnan Ružnić']);
  const a = ok(g.getAdminData('2308'));
  const enes = a.treninzi_klijenata.find(x => x.klijent === 'Enes Velić');
  assert.deepEqual([enes.n, enes.treninzi[0].radnik], [1, 'Edin']);
  assert.equal(a.treninzi_klijenata.find(x => x.klijent === 'Eman Bajrić').n, 0);
});

test('dnevni mail vlasniku: šta je uzeto na Kenana + razlika kase između smjena; potvrda u aplikaciji', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  ok(g.startShift({ shift_id: 'A', radnik: 'Edin', pocetna: pocetno(g, { redbull: 5 }), kasa_pocetna: '100' }));
  ok(g.closeShift('A', pocetno(g, { redbull: 5 }), '100', ''));
  ok(g.startShift({ shift_id: 'B', radnik: 'Edin', pocetna: pocetno(g, { redbull: 5 }), kasa_pocetna: '51' }));
  ok(g.pushEvents('B', [
    { event_id: 'u1', shift_id: 'B', tip: 'KASA_IZLAZ', product_id: '', kolicina: 0, iznos: '20', osoba: 'Kenan', napomena: 'kusur' },
    { event_id: 'u2', shift_id: 'B', tip: 'POTROSNJA', product_id: 'redbull', kolicina: 1, osoba: 'Kenan' },
    { event_id: 'u3', shift_id: 'B', tip: 'POTROSNJA', product_id: 'redbull', kolicina: 1, osoba: 'Edin' },
    { event_id: 'u4', shift_id: 'B', tip: 'NAPOMENA', product_id: '', kolicina: 0, napomena: 'Uzeto 3 marke iz kase za kafe' }
  ]));
  g.posaljiDnevniMail();
  assert.equal(g.__mailovi.length, 1);
  const m = g.__mailovi[0];
  assert.equal(m.to, 'vlasnik@test');
  assert.match(m.body, /Uzeto iz kase: kusur — 20,00 KM/);
  assert.match(m.body, /Red Bull — 4,00 KM/);
  assert.match(m.body, /Uzeto 3 marke iz kase za kafe/);
  assert.match(m.body, /Kasa između smjena: 100 → 51 KM \(-49 KM/);
  assert.match(m.subj, /dnevni izvještaj \+ potvrdi/);
  assert.match(m.body, /PROMET: 0,00 KM/);
  assert.match(m.body, /DNEVNE KARTE: 0 kom/);
  assert.match(m.body, /SMJENE \(2\):/);
  assert.match(m.body, /Edin .* · kasa 100,00 → 100,00 KM/);
  assert.ok(!/Edin\)/.test(m.body.split('\n')[1] || ''), 'Edinova potrošnja nije na Kenanu');
  let a = ok(g.getAdminData('2308'));
  assert.equal(a.potvrde.length, 1);
  assert.equal((ok(g.getAdminData('2580')).potvrde || []).length, 0, 'Edin ne vidi');
  assert.equal(g.potvrdiUzeto('2308', a.potvrde[0].datum, false, '').code, 'NAPOMENA');
  ok(g.potvrdiUzeto('2308', a.potvrde[0].datum, true, ''));
  assert.equal(ok(g.getAdminData('2308')).potvrde.length, 0);
  g.ukljuciDnevniMail();
  const okid = g.__okidaci().filter(t => t.getHandlerFunction() === 'posaljiDnevniMail');
  assert.deepEqual([okid.length, okid[0].sat], [1, 22]);
});

test('dnevni izvještaj: broji dnevne, mjesečne, treninge i pića; stiže i kad ništa nije uzeto', () => {
  const g = napraviOkruzenje({ sada: SAT, treneri: true });
  g.setupSpreadsheet();
  ok(g.startShift({ shift_id: 'D', radnik: 'Edin', pocetna: pocetno(g, { redbull: 5 }), kasa_pocetna: '0' }));
  const clan = { member_id: 'M-X', ime: 'Test', telefon: '', trener: 'Edin' };
  ok(g.pushEvents('D', [
    { event_id: 'd1', shift_id: 'D', tip: 'SALE', product_id: 'dnevna', kolicina: 1 },
    { event_id: 'd2', shift_id: 'D', tip: 'SALE', product_id: 'dnevna', kolicina: 1 },
    { event_id: 'd3', shift_id: 'D', tip: 'SALE', product_id: 'clan30', kolicina: 1, clan },
    { event_id: 'd4', shift_id: 'D', tip: 'SALE', product_id: 'trener_grupni', kolicina: 1, clan },
    { event_id: 'd5', shift_id: 'D', tip: 'SALE', product_id: 'redbull', kolicina: 1 }
  ]));
  g.posaljiDnevniMail();
  const b = g.__mailovi[0].body;
  assert.match(g.__mailovi[0].subj, /dnevni izvještaj$/);
  assert.match(b, /DNEVNE KARTE: 2 kom · 6,00 KM/);
  assert.match(b, /MJESEČNE ČLANARINE: 1 kom/);
  assert.match(b, /TRENINZI \/ PAKETI: 1 kom · 70,00 KM/);
  assert.match(b, /Red Bull: 1 × = 4,00 KM/);
  assert.match(b, /JOŠ OTVORENA/);
  assert.match(b, /Danas ništa nije upisano na tebe/);
});

test('dostava 12.12.: nabavne +10%, novi Somersby, dopuna u otvorenu smjenu (jednom)', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  ok(g.startShift({ shift_id: 'DS', radnik: 'Edin', pocetna: pocetno(g, { voda05: 5 }), kasa_pocetna: '0' }));
  delete g.__props.SEED_DOSTAVA_1212; delete g.__props.VERZIJA_SEME;
  const b = ok(g.getBootstrap());
  const p = id => g.__tabela('PROIZVODI').find(x => x.product_id === id);
  assert.deepEqual([p('voda05').nabavna_cijena, p('voda1').nabavna_cijena, p('powerade').nabavna_cijena, p('somersby').nabavna_cijena], [0.66, 0.77, 1.98, 1.93]);
  assert.ok(b.proizvodi.some(x => x.product_id === 'somersby'));
  const z = ok(g.closeShift('DS', pocetno(g, { voda05: 53, voda1: 48, powerade: 42, somersby: 24 }), '0', ''));
  assert.equal(z.izvjestaj.broj_razlika, 0, 'dopuna je upisana pa se sve poklapa');
  delete g.__props.VERZIJA_SEME; ok(g.getBootstrap());
  assert.equal(g.__tabela('DOGADJAJI').filter(d => d.tip_dogadjaja === 'RESTOCK').length, 4, 'ne ponavlja se');
});

test('dostava 26.12.: nabavne, Laško Malt, dopuna u otvorenu smjenu', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  ok(g.startShift({ shift_id: 'D6', radnik: 'Edin', pocetna: pocetno(g, { voda05: 5 }), kasa_pocetna: '0' }));
  delete g.__props.SEED_DOSTAVA_1226; delete g.__props.VERZIJA_SEME;
  ok(g.getBootstrap());
  const p = id => g.__tabela('PROIZVODI').find(x => x.product_id === id);
  assert.deepEqual([p('voda05').nabavna_cijena, p('voda1').nabavna_cijena, p('powerade').nabavna_cijena, p('lasko_malt').nabavna_cijena, p('lasko_malt').cijena], [0.55, 0.77, 1.87, 1.43, 3]);
  const z = ok(g.closeShift('D6', pocetno(g, { voda05: 77, voda1: 42, powerade: 60, lasko_malt: 24 }), '0', ''));
  assert.equal(z.izvjestaj.broj_razlika, 0);
});

test('dostava 26.12. bez otvorene smjene: čeka i ulazi u „prošli put", briše se pri otvaranju', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  ok(g.startShift({ shift_id: 'D7', radnik: 'Edin', pocetna: pocetno(g, { voda05: 5 }), kasa_pocetna: '0' }));
  ok(g.closeShift('D7', pocetno(g, { voda05: 5 }), '0', ''));
  delete g.__props.SEED_DOSTAVA_1226; delete g.__props.VERZIJA_SEME;
  const b = ok(g.getBootstrap());
  assert.ok(g.__props.DOSTAVA_NA_CEKANJU);
  assert.equal(b.prijedlog.voda05, 77);
  assert.equal(b.prijedlog.lasko_malt, 24);
  ok(g.startShift({ shift_id: 'D8', radnik: 'Edin', pocetna: pocetno(g, { voda05: 77 }), kasa_pocetna: '0' }));
  assert.equal(g.__props.DOSTAVA_NA_CEKANJU, undefined);
});

test('paketi 26.12.: broj komada u paketu za pića', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  delete g.__props.SEED_PAKETI_1226; delete g.__props.VERZIJA_SEME;
  const b = ok(g.getBootstrap());
  const p = id => b.proizvodi.find(x => x.product_id === id);
  assert.deepEqual([p('powerade').paket, p('voda1').paket, p('voda05').paket, p('mega_watt').paket, p('hell_0_5_l').paket], [12, 6, 12, 24, 24]);
});

test('djeca 28.12.: upisana jednom, bez naplate', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  delete g.__props.SEED_DJECA_1228; delete g.__props.VERZIJA_SEME;
  ok(g.getBootstrap());
  delete g.__props.SEED_DJECA_1228; delete g.__props.VERZIJA_SEME;
  ok(g.getBootstrap());
  const c = g.__tabela('CLANOVI').filter(x => String(x.member_id).startsWith('M-djeca-'));
  assert.equal(c.length, 4);
  assert.match(c.find(x => x.ime === 'Ahmed Malić').napomena, /70 KM/);
  assert.equal(g.__tabela('DOGADJAJI').filter(d => d.tip_dogadjaja === 'SALE').length, 0);
});

test('zatvaranje Kenanove smjene 27.12. po brojanju 28.12.', () => {
  const g = napraviOkruzenje({ sada: SAT });
  g.setupSpreadsheet();
  const id = g.SMJENA_KENAN_1227;
  ok(g.startShift({ shift_id: id, radnik: 'Kenan', pocetna: pocetno(g, { voda05: 70, voda1: 40, redbull: 5, mega_watt: 16, powerade: 30, kreatin: 100 }), kasa_pocetna: '399' }));
  ok(g.pushEvents(id, [{ event_id: 'k1', tip: 'SALE', product_id: 'voda1', kolicina: 1, cijena: 2, ukupno: 2, timestamp: '2026-12-27 17:09:00' }]));
  delete g.__props.SEED_ZATVORI_1227; delete g.__props.VERZIJA_SEME;
  ok(g.getBootstrap());
  const s = g.__tabela('SMJENE').find(x => x.shift_id === id);
  assert.equal(s.status, 'CLOSED');
  assert.equal(Number(s.kasa_stvarno), 401);
  assert.equal(Number(s.kasa_ocekivano), 399, 'Kenanova prodaja izašla iz kase');
  const inv = pid => g.__tabela('INVENTURA').find(x => x.shift_id === id && x.product_id === pid);
  assert.equal(Number(inv('mega_watt').razlika_kom), 0);
  assert.equal(Number(inv('powerade').razlika_kom), 0, 'nebrojano = očekivano');
  assert.equal(Number(inv('voda1').stvarno_zavrsno), 37);
});
