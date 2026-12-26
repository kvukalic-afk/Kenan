/* FITNESS CLUB ADIN — Evidencija šanka (frontend)
 * Izvor: src/app.jsx  →  build.cjs  →  Index.html (ne uređuj Index.html ručno)
 */

/* @logika-start — čista logika bez Reacta (testira se u Nodeu) */
var Logika = (function () {
  function uid(prefiks) {
    try {
      if (typeof crypto !== 'undefined' && crypto.randomUUID) return prefiks + crypto.randomUUID();
    } catch (e) { /* */ }
    var t = Date.now().toString(36), r = '';
    for (var i = 0; i < 4; i++) r += Math.random().toString(36).slice(2, 8);
    return prefiks + t + '-' + r;
  }

  function km(n) {
    var x = Math.round((Number(n) || 0) * 100) / 100;
    var neg = x < 0; x = Math.abs(x);
    var cijeli = Math.floor(x + 1e-9), dec = Math.round((x - cijeli) * 100);
    if (dec === 100) { cijeli += 1; dec = 0; }
    var s = String(cijeli).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '−' : '') + s + ',' + (dec < 10 ? '0' : '') + dec;
  }

  function dT(d) {
    var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[3] + '.' + m[2] + '.' + m[1] + '.' : String(d || '');
  }

  function trajanje(min) {
    if (min === null || min === undefined || isNaN(min)) return '';
    min = Math.max(0, Math.round(min));
    return Math.floor(min / 60) + ' h ' + (min % 60 < 10 ? '0' : '') + (min % 60) + ' min';
  }

  function danasSarajevo(d) {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sarajevo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d || new Date());
    } catch (e) {
      var x = d || new Date();
      return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2);
    }
  }

  /** Šta je NESTALO u smjeni: bilo je na zalihi (početno + dopuna > 0), a sada je 0 ili manje. */
  function nestalo(smjena, proizvodi, st) {
    var pocetna = (smjena && smjena.pocetna) || {};
    return (proizvodi || []).filter(function (p) {
      if (!p.prati_zalihu || !pocetna.hasOwnProperty(p.product_id)) return false;
      var m = mjera(p);
      if (m === 'ima') return trenutnoMjera(p, smjena, st) === 0;            // okus kojeg nema
      if (m === 'posto') return trenutnoMjera(p, smjena, st) <= 10;          // kanta pri kraju
      return ((Number(pocetna[p.product_id]) || 0) + st.dopunjeno(p.product_id)) > 0 && st.ocekivano[p.product_id] <= 0;
    });
  }

  /** Stanje aktivne smjene iz događaja: prodano, dopunjeno, očekivano, promet. */
  /** Kako se proizvod broji: 'kom' (komadi), 'ima' (ima/nema), 'posto' (% u kanti). */
  function mjera(p) {
    var j = String((p && p.jedinica) || '').toLowerCase();
    return j === 'ima' ? 'ima' : (j === '%' || j === 'posto') ? 'posto' : 'kom';
  }
  function opisMjere(p, v) {
    if (v === undefined || v === null || v === '') return '';
    var m = mjera(p);
    if (m === 'ima') return Number(v) > 0 ? 'ima' : 'NEMA';
    if (m === 'posto') return Number(v) + '%';
    return String(v);
  }

  /** Trenutno stanje za okuse/kante: ima/nema → 1/0 (dopuna znači "stiglo"), % → 100 ako je stigla nova kanta. */
  function trenutnoMjera(p, smjena, st) {
    var pocetna = (smjena && smjena.pocetna) || {};
    var poc = Number(pocetna[p.product_id]) || 0, dop = st ? st.dopunjeno(p.product_id) : 0;
    var m = mjera(p);
    if (m === 'ima') return (poc + dop) > 0 ? 1 : 0;
    if (m === 'posto') return dop > 0 ? 100 : poc;
    return null;
  }

  function stanjeSmjene(smjena, proizvodi) {
    var cijene = {}, po = {}, potOsobe = {}, uzeto = 0, mjere = {};
    (proizvodi || []).forEach(function (p) { cijene[p.product_id] = p.cijena; mjere[p.product_id] = mjera(p); });
    var promet = 0, kom = 0;
    ((smjena && smjena.dogadjaji) || []).forEach(function (e) {
      var pid = e.product_id, q = Number(e.kolicina) || 0;
      if (!po[pid]) po[pid] = { prodano: 0, dopunjeno: 0, potroseno: 0 };
      if (e.tip === 'SALE' || e.tip === 'UNDO_SALE') {
        if (e.tip === 'UNDO_SALE') q = -Math.abs(q);
        po[pid].prodano += q;
        kom += q;
        var uk = (e.ukupno !== undefined && e.ukupno !== null && e.ukupno !== '') ? Number(e.ukupno) : q * (cijene[pid] || 0);
        if (e.tip === 'UNDO_SALE') uk = -Math.abs(uk);
        promet += uk;
      } else if (e.tip === 'RESTOCK' || e.tip === 'ADJUSTMENT') {
        po[pid].dopunjeno += q;
      } else if (e.tip === 'POTROSNJA') {
        po[pid].potroseno += q;
        var ko = e.osoba || '—';
        potOsobe[ko] = potOsobe[ko] || {};
        potOsobe[ko][pid] = (potOsobe[ko][pid] || 0) + q;
      } else if (e.tip === 'KASA_IZLAZ') {
        uzeto += Math.abs(Number(e.iznos !== undefined ? e.iznos : e.cijena) || 0);
      }
    });
    var pocetna = (smjena && smjena.pocetna) || {};
    var ocekivano = {};
    Object.keys(pocetna).forEach(function (pid) {
      if (mjere[pid] && mjere[pid] !== 'kom') return; // ima/nema i % se ne obračunavaju po komadu
      var x = po[pid] || { prodano: 0, dopunjeno: 0, potroseno: 0 };
      ocekivano[pid] = (Number(pocetna[pid]) || 0) + x.dopunjeno - x.prodano - x.potroseno;
    });
    promet = Math.round(promet * 100) / 100;
    uzeto = Math.round(uzeto * 100) / 100;
    return {
      prodano: function (pid) { return po[pid] ? po[pid].prodano : 0; },
      dopunjeno: function (pid) { return po[pid] ? po[pid].dopunjeno : 0; },
      potroseno: function (pid) { return po[pid] ? po[pid].potroseno : 0; },
      potrosnjaOsobe: potOsobe,
      ocekivano: ocekivano,
      promet: promet,
      kom: kom,
      uzeto: uzeto,
      kasaPocetna: Number(smjena && smjena.kasa_pocetna) || 0,
      kasaTreba: Math.round(((Number(smjena && smjena.kasa_pocetna) || 0) + promet - uzeto) * 100) / 100
    };
  }

  /** Poređenje završnog brojanja i kase (radniku se očekivano ne pokazuje dok ne unese). */
  function iznosKase(v) {
    var tekst = String(v == null ? '' : v).trim();
    if (!/^\d+(?:[.,]\d{1,2})?$/.test(tekst)) return null;
    var iznos = Number(tekst.replace(',', '.'));
    return iznos <= 100000 ? iznos : null;
  }

  function provjeraZavrsnog(smjena, proizvodi, brojanje, kasa) {
    var st = stanjeSmjene(smjena, proizvodi);
    var razlike = [];
    Object.keys(st.ocekivano).forEach(function (pid) {
      var v = brojanje[pid];
      if (v === undefined || v === '') return;
      if (Number(v) !== st.ocekivano[pid]) razlike.push(pid);
    });
    var kasaBroj = iznosKase(kasa);
    var kasaRazlika = kasaBroj !== null ? Math.round((kasaBroj - st.kasaTreba) * 100) / 100 : null;
    return {
      razlikeRobe: razlike.length,
      razlikePid: razlike,
      kasaOcekivano: st.kasaTreba,
      kasaPocetna: st.kasaPocetna, promet: st.promet, uzeto: st.uzeto,
      kasaRazlika: kasaRazlika,
      trebaRazlog: razlike.length > 0 || (kasaRazlika !== null && kasaRazlika !== 0)
    };
  }

  function nedostaje(roba, vrijednosti) {
    return roba.filter(function (p) { var v = vrijednosti[p.product_id]; return v === undefined || v === null || v === ''; });
  }

  /** Preskočeno = nema: prazna polja postaju 0. */
  function saNulama(roba, vrijednosti) {
    var o = {};
    Object.keys(vrijednosti || {}).forEach(function (k) { o[k] = vrijednosti[k]; });
    nedostaje(roba, vrijednosti || {}).forEach(function (p) { o[p.product_id] = '0'; });
    return o;
  }

  /** Proizvodi onako kako se broje u ovoj smjeni (promjena načina brojanja važi od sljedeće smjene). */
  function uSmjeni(proizvodi, smjena) {
    var mj = smjena && smjena.mjere;
    if (!mj) return proizvodi || [];
    return (proizvodi || []).map(function (p) {
      var m = mj[p.product_id];
      if (!m || mjera({ jedinica: m }) === mjera(p)) return p;
      var o = {};
      for (var k in p) if (Object.prototype.hasOwnProperty.call(p, k)) o[k] = p[k];
      o.jedinica = m; o.paket = 0;
      return o;
    });
  }

  /** Šta je radnik promijenio poslije prve provjere — vlasnik to vidi kao napomenu u izvještaju. */
  function ispravke(prva, roba, vrijednosti, kasa) {
    if (!prva) return '';
    var dijelovi = [];
    roba.forEach(function (p) {
      var a = prva.roba ? prva.roba[p.product_id] : undefined, b = vrijednosti[p.product_id];
      if (a === undefined || a === null || a === '' || b === undefined || b === null || b === '') return;
      if (Number(a) !== Number(b)) dijelovi.push(p.naziv + ' ' + opisMjere(p, a) + ' → ' + opisMjere(p, b));
    });
    var ka = String(prva.kasa === undefined || prva.kasa === null ? '' : prva.kasa).replace(',', '.').trim();
    var kb = String(kasa === undefined || kasa === null ? '' : kasa).replace(',', '.').trim();
    if (ka !== '' && kb !== '' && Number(ka) !== Number(kb)) dijelovi.push('kasa ' + km(ka) + ' → ' + km(kb) + ' KM');
    return dijelovi.length ? 'Ispravljeno poslije provjere: ' + dijelovi.join('; ') : '';
  }

  /* ── red čekanja ── */
  function dodajURed(red, e) {
    if (red.some(function (x) { return x.event_id === e.event_id; })) return red;
    return red.concat([e]);
  }
  function ukloniIzReda(red, ids) {
    var s = {};
    ids.forEach(function (id) { s[id] = true; });
    return red.filter(function (e) { return !s[e.event_id]; });
  }
  function sljedeciBatch(red, max) {
    if (!red.length) return null;
    var sid = red[0].shift_id;
    return { shift_id: sid, events: red.filter(function (e) { return e.shift_id === sid; }).slice(0, max || 100) };
  }
  /** Pauza prije ponovnog pokušaja: 2 s, 4 s, 8 s, 16 s, 30 s ... */
  function pauza(pokusaj) { return Math.min(30000, 2000 * Math.pow(2, Math.max(0, pokusaj - 1))); }
  /** Događaji sa servera + lokalni koji još nisu stigli na server. */
  function spojiDogadjaje(serverski, lokalni) {
    var ima = {};
    (serverski || []).forEach(function (e) { ima[e.event_id] = true; });
    return (serverski || []).concat((lokalni || []).filter(function (e) { return !ima[e.event_id]; }));
  }
  /** Zaštita od duplog tapa: isti proizvod unutar `ms` se ignoriše. */
  function dozvoliTap(zadnji, pid, sada, ms) {
    if (zadnji[pid] && sada - zadnji[pid] < (ms || 150)) return false;
    zadnji[pid] = sada;
    return true;
  }

  /* ── članarine ── */
  function dodajMjesece(d, n) {
    var m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
    var y = +m[1], mj = +m[2] - 1 + n, dan = +m[3];
    y += Math.floor(mj / 12);
    mj = ((mj % 12) + 12) % 12;
    var maxDan = new Date(Date.UTC(y, mj + 1, 0)).getUTCDate();
    return y + '-' + ('0' + (mj + 1)).slice(-2) + '-' + ('0' + Math.min(dan, maxDan)).slice(-2);
  }
  function produzenje(istek, danas, mjeseci) {
    var aktivna = !!istek && istek >= danas;
    return { aktivna: aktivna, istek: dodajMjesece(aktivna ? istek : danas, mjeseci || 1) };
  }
  function normaliziraj(t) {
    return String(t || '').toLowerCase().replace(/[čć]/g, 'c').replace(/đ/g, 'dj').replace(/š/g, 's').replace(/ž/g, 'z').trim();
  }
  function traziClanove(clanovi, upit) {
    var q = normaliziraj(upit), cifre = q.replace(/\D/g, '');
    var l = (clanovi || []).filter(function (c) {
      if (!q) return true;
      return normaliziraj(c.ime).indexOf(q) >= 0 || (cifre.length >= 3 && String(c.telefon || '').replace(/\D/g, '').indexOf(cifre) >= 0);
    });
    l.sort(function (a, b) { return String(a.ime).localeCompare(String(b.ime)); });
    return l;
  }

  /** Vrsta proizvoda (stari podaci bez kolone tip se pogađaju isto kao na serveru). */
  function tip(p) {
    if (p.tip) return p.tip;
    if (p.prati_zalihu) return 'roba';
    if (p.clanarina_mjeseci > 0) return /trener|personal/i.test(p.naziv) ? 'trener' : 'clanarina';
    if (/dnevn/i.test(p.naziv) || p.product_id === 'dnevna') return 'dnevna';
    return 'usluga';
  }
  function podijeli(proizvodi) {
    var o = { dnevne: [], clanarine: [], treneri: [], roba: [], usluge: [] };
    (proizvodi || []).forEach(function (p) {
      var t = tip(p);
      (t === 'dnevna' ? o.dnevne : t === 'clanarina' ? o.clanarine : t === 'trener' ? o.treneri : t === 'roba' ? o.roba : o.usluge).push(p);
    });
    return o;
  }
  /** Paket = karta (može i bez) + trener (može i bez). */
  /** Prilagođena cijena (npr. "30,5") → broj ili null ako nije ispravna. */
  function cijenaIzUnosa(t) {
    var x = Number(String(t === undefined || t === null ? '' : t).replace(',', '.'));
    return String(t).trim() !== '' && isFinite(x) && x > 0 && x <= 2000 ? Math.round(x * 100) / 100 : null;
  }
  function paket(karta, trener, trenerIme, clan, danas, trenerCijena) {
    var stavke = [], ukupno = 0;
    if (karta) {
      var pk = produzenje(clan && clan.istek, danas, karta.clanarina_mjeseci);
      stavke.push({ p: karta, tekst: karta.naziv, cijena: karta.cijena, do: pk.istek });
      ukupno += karta.cijena;
    }
    if (trener) {
      var pt = produzenje(clan && clan.trener_do, danas, trener.clanarina_mjeseci);
      var cn = trenerCijena === undefined || trenerCijena === '' ? trener.cijena : cijenaIzUnosa(trenerCijena);
      stavke.push({ p: trener, tekst: trener.naziv + (trenerIme ? ' — ' + trenerIme : ''), cijena: cn === null ? 0 : cn, standardna: trener.cijena,
        prilagodjena: cn !== null && cn !== trener.cijena, do: pt.istek });
      ukupno += cn === null ? 0 : cn;
    }
    var spreman = stavke.length > 0 && (!trener || (!!trenerIme && (trenerCijena === undefined || trenerCijena === '' || cijenaIzUnosa(trenerCijena) !== null)));
    return { stavke: stavke, ukupno: Math.round(ukupno * 100) / 100, spreman: spreman };
  }

  /* ── raspored treninga ── */
  var DANI = ['pon', 'uto', 'sri', 'cet', 'pet', 'sub', 'ned'];
  var DANI_IME = { pon: 'Ponedjeljak', uto: 'Utorak', sri: 'Srijeda', cet: 'Četvrtak', pet: 'Petak', sub: 'Subota', ned: 'Nedjelja' };
  function danUSedmici(datum) {
    var m = String(datum).match(/^(\d{4})-(\d{2})-(\d{2})/);
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return DANI[(d.getUTCDay() + 6) % 7];
  }
  function zaDan(raspored, dan) {
    return (raspored || []).filter(function (r) { return r.dan === dan; })
      .sort(function (a, b) { return a.vrijeme < b.vrijeme ? -1 : a.vrijeme > b.vrijeme ? 1 : 0; });
  }
  /** Termini grupisani po terminu (za uređivanje): {termin_id, osobe, vrijeme, trener, napomena, dani:{pon:'…'}} */
  function termini(raspored) {
    var m = {}, red = [];
    (raspored || []).forEach(function (r) {
      if (!m[r.termin_id]) { m[r.termin_id] = { termin_id: r.termin_id, osobe: r.osobe, vrijeme: r.vrijeme, trener: r.trener, napomena: r.napomena, dani: {} }; red.push(m[r.termin_id]); }
      m[r.termin_id].dani[r.dan] = r.trening;
    });
    return red;
  }

  function grupisi(lista) {
    var red = [];
    lista.forEach(function (p) {
      var g = null;
      for (var i = 0; i < red.length; i++) if (red[i].ime === p.kategorija) g = red[i];
      if (!g) { g = { ime: p.kategorija, stavke: [] }; red.push(g); }
      g.stavke.push(p);
    });
    return red;
  }

  /** Tekst izvještaja za Viber/WhatsApp. */
  function tekstIzvjestaja(izv) {
    var L = [];
    L.push('FITNESS CLUB ADIN — smjena');
    L.push(izv.radnik + ', ' + dT(izv.datum) + ' ' + izv.pocetak + '–' + izv.kraj + (izv.trajanje_min !== null && izv.trajanje_min !== undefined ? ' (' + trajanje(izv.trajanje_min) + ')' : ''));
    L.push('Prodano: ' + izv.prodano_kom + ' kom · Promet: ' + km(izv.promet) + ' KM');
    if (izv.kasa_pocetna || izv.uzeto_iz_kase) {
      L.push('Kasa: početno ' + km(izv.kasa_pocetna || 0) + ' + promet ' + km(izv.promet) + (izv.uzeto_iz_kase ? ' − uzeto ' + km(izv.uzeto_iz_kase) : '') + ' = treba ' + km(izv.kasa_ocekivano) + ' KM');
    }
    if (izv.kasa_stvarno !== null && izv.kasa_stvarno !== undefined) {
      L.push('Kasa: ' + km(izv.kasa_stvarno) + ' KM' + (izv.kasa_razlika ? ' (razlika ' + (izv.kasa_razlika > 0 ? '+' : '') + km(izv.kasa_razlika) + ' KM)' : ' ✓'));
    }
    var problemi = (izv.stavke || []).filter(function (s) { return s.razlika_kom; });
    var ok = (izv.stavke || []).filter(function (s) { return s.razlika_kom === 0; }).length;
    var mj = (izv.stavke || []).filter(function (s) { return s.mjera; });
    if (mj.length) L.push(mj.map(function (s) { return s.naziv + ': ' + (s.mjera === 'ima' ? (s.stvarno > 0 ? 'ima' : 'nema') : (s.pocetno + '% → ' + (s.stvarno === null ? '?' : s.stvarno + '%'))); }).join(' · '));
    if (izv.bez_brojanja) L.push('Inventura: nije prebrojano');
    else L.push('Inventura: ✓ ' + ok + ' se poklapa' + (problemi.length ? ', ⚠ ' + problemi.length + ' s razlikom (' + km(izv.vrijednost_razlike) + ' KM)' : ''));
    problemi.forEach(function (s) {
      L.push('• ' + s.naziv + ': ' + (s.razlika_kom > 0 ? '+' : '') + s.razlika_kom + ' kom (' + km(s.razlika_km) + ' KM) — očekivano ' + s.ocekivano + ', prebrojano ' + s.stvarno);
    });
    if (izv.kasa_razlog) L.push('Razlog: ' + izv.kasa_razlog);
    (izv.usluge || []).forEach(function (u) { L.push(u.naziv + ': ' + u.kom + ' × = ' + km(u.km) + ' KM'); });
    (izv.potrosnja || []).forEach(function (x) { L.push('Potrošnja ' + x.osoba + ': ' + x.kom + '× ' + x.naziv); });
    (izv.kasa_izlazi || []).forEach(function (x) { L.push('Uzeto iz kase: ' + x.osoba + ' ' + km(x.iznos) + ' KM' + (x.napomena ? ' (' + x.napomena + ')' : '')); });
    (izv.treninzi_klijenata || []).forEach(function (t) { L.push('Trening Kenanovog klijenta ' + t.vrijeme + ': ' + t.klijent); });
    (izv.napomene || []).forEach(function (n) { L.push('Napomena ' + n.vrijeme + ': ' + n.tekst); });
    return L.join('\n');
  }

  /** Analiza rada kao tekst — vlasnik ga kopira i pošalje Claudeu da predloži popravke. */
  function tekstAnalize(a) {
    if (!a) return '';
    var L = [];
    var n1 = function (x) { return x === null || x === undefined ? '—' : String(x).replace('.', ','); };
    var lista = function (naslov, arr, f) { if (arr && arr.length) L.push(naslov + ': ' + arr.map(f).join(', ')); };
    L.push('ANALIZA RADA — Fitness Club Adin, ' + dT(a.od) + ' – ' + dT(a.do) + ' (' + a.dana + (a.dana % 10 === 1 && a.dana % 100 !== 11 ? ' dan)' : ' dana)'));
    L.push('Smjena: ' + a.smjena + ' · zapisa: ' + a.zapisa + (a.radnici && a.radnici.length ? ' · radnici: ' + a.radnici.map(function (r) { return r.ime; }).join(', ') : ''));
    if (!a.zapisa) L.push('Još nema zapisa — telefon bilježi od nove verzije aplikacije.');
    if (a.uvidi && a.uvidi.length) {
      L.push('');
      L.push('UVIDI:');
      a.uvidi.forEach(function (u, i) {
        L.push((i + 1) + '. [' + String(u.ozbiljnost).toUpperCase() + '] ' + u.naslov + (u.detalj ? ' — ' + u.detalj : '') + ' Prijedlog: ' + u.prijedlog);
      });
    }
    L.push('');
    var b = a.brojanje || { pocetak: {}, kraj: {} };
    L.push('BROJANJE: početak ' + (b.pocetak.n ? 'medijan ' + n1(b.pocetak.medijan_min) + ' min (najduže ' + n1(b.pocetak.max_min) + '), preskočeno ~' + n1(b.pocetak.preskoceno) + ', „prošli put" ~' + n1(b.pocetak.prosli_put) : 'nema podataka') +
      ' · kraj ' + (b.kraj.n ? 'medijan ' + n1(b.kraj.medijan_min) + ' min (najduže ' + n1(b.kraj.max_min) + '), preskočeno ~' + n1(b.kraj.preskoceno) : 'nema podataka'));
    var p = a.provjere;
    if (p && p.smjena) {
      L.push('PROVJERA NA KRAJU: iz prve se poklopilo ' + p.iz_prve + '/' + p.smjena + ', prosjek provjera ' + n1(p.prosjek_pokusaja) + ', ponovo brojano ' + p.ponovo + '×, ispravki ' + p.ispravke +
        (p.razlozi && p.razlozi.length ? ', razlozi: ' + p.razlozi.map(function (r) { return r.razlog + ' ' + r.n + '×'; }).join(', ') : ''));
    }
    lista('PONIŠTAVANJA', a.ponistavanja, function (x) { return x.naziv + ' ' + x.n + '×' + (x.brzo ? ' (' + x.brzo + ' odmah)' : ''); });
    lista('ISPRAVKE', a.ispravke, function (x) { return x.naziv + ' ' + x.n + '×'; });
    lista('DUPLI TAP', a.dupli_tap, function (x) { return x.naziv + ' ' + x.n + '×'; });
    lista('PRODAJA BEZ ZALIHE', a.bez_zalihe, function (x) { return x.naziv + ' ' + x.n + '×'; });
    lista('PROZORI', a.prozori, function (x) { return x.naziv + ' ' + x.otvoreno + '× (bez unosa ' + x.bez_akcije + ', Ø ' + x.prosjek_s + ' s)'; });
    lista('PORUKE O GREŠCI', a.greske, function (x) { return '„' + x.poruka + '" ' + x.n + '×'; });
    if (a.offline && a.offline.epizoda) L.push('BEZ INTERNETA: ' + a.offline.epizoda + ' puta, ukupno ' + a.offline.minuta + ' min, najviše ' + a.offline.max_cekalo + ' promjena na čekanju');
    if (a.preskoceno && (a.preskoceno.potvrdio || a.preskoceno.vratio)) L.push('PRESKAKANJE: potvrdio ' + a.preskoceno.potvrdio + '×, vratio se da upiše ' + a.preskoceno.vratio + '×, upozorenja ' + a.preskoceno.upozorenja);
    if (a.navigacija && (a.navigacija.vratio_se_na_prodaju || a.navigacija.odustao_od_pocetka)) {
      L.push('NAZAD: sa završnog brojanja na prodaju ' + a.navigacija.vratio_se_na_prodaju + '×, sa početnog brojanja na izbor imena ' + a.navigacija.odustao_od_pocetka + '×');
    }
    lista('RAZLIKE ROBE', a.razlike_robe, function (x) { return x.naziv + ' u ' + x.smjena + ' smj. (' + (x.kom > 0 ? '+' : '') + x.kom + ' kom)'; });
    lista('TEHNIČKE GREŠKE', a.js_greske, function (x) { return x.poruka + ' ' + x.n + '×'; });
    return L.join('\n');
  }

  return {
    tekstAnalize: tekstAnalize,
    uid: uid, km: km, dT: dT, trajanje: trajanje, danasSarajevo: danasSarajevo,
    iznosKase: iznosKase, stanjeSmjene: stanjeSmjene, provjeraZavrsnog: provjeraZavrsnog, nedostaje: nedostaje, saNulama: saNulama, uSmjeni: uSmjeni, ispravke: ispravke,
    dodajURed: dodajURed, ukloniIzReda: ukloniIzReda, sljedeciBatch: sljedeciBatch, pauza: pauza,
    spojiDogadjaje: spojiDogadjaje, dozvoliTap: dozvoliTap,
    dodajMjesece: dodajMjesece, produzenje: produzenje, normaliziraj: normaliziraj, traziClanove: traziClanove,
    grupisi: grupisi, tekstIzvjestaja: tekstIzvjestaja, tip: tip, podijeli: podijeli, paket: paket, cijenaIzUnosa: cijenaIzUnosa,
    nestalo: nestalo, mjera: mjera, opisMjere: opisMjere, trenutnoMjera: trenutnoMjera, DANI: DANI, DANI_IME: DANI_IME, danUSedmici: danUSedmici, zaDan: zaDan, termini: termini
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Logika;
/* @logika-end */

const { useState, useEffect, useRef, useCallback, useMemo } = React;
const { km, dT } = Logika;

/* ═══════ VEZA SA SERVEROM ═══════ */
const MREZNA = 'Nema veze sa serverom. Provjeri internet.';
function api(fn, ...args) {
  return new Promise((res, rej) => {
    const g = window.google;
    if (!g || !g.script || !g.script.run) {
      rej({ code: 'NEMA_GOOGLE', message: 'Aplikacija se mora otvoriti preko Google linka.', mreza: true });
      return;
    }
    let gotovo = false;
    const t = setTimeout(() => { if (!gotovo) { gotovo = true; rej({ code: 'TIMEOUT', message: MREZNA, mreza: true }); } }, 30000);
    g.script.run
      .withSuccessHandler(r => {
        if (gotovo) return; gotovo = true; clearTimeout(t);
        if (r && r.ok === false) rej({ code: r.code || 'GRESKA', message: r.message || 'Greška. Pokušaj ponovo.', mreza: false });
        else res(r || {});
      })
      .withFailureHandler(() => {
        if (gotovo) return; gotovo = true; clearTimeout(t);
        rej({ code: 'MREZA', message: MREZNA, mreza: true });
      })[fn](...args);
  });
}

/* ═══════ LOKALNA MEMORIJA (samo cache + red čekanja) ═══════ */
const LS = { RED: 'adin_red_v2', CACHE: 'adin_cache_v2', START: 'adin_start_v2', NACRT: 'adin_nacrt_v2' };
const ls = {
  get(k, pod) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : pod; } catch (e) { return pod; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* */ } }
};

/** useState koji se čuva u localStorage (nacrti brojanja preživljavaju refresh). */
function useNacrt(kljuc, pocetno) {
  const [v, setV] = useState(() => ls.get(LS.NACRT + ':' + kljuc, pocetno));
  const postavi = useCallback(f => {
    setV(staro => { const novo = typeof f === 'function' ? f(staro) : f; ls.set(LS.NACRT + ':' + kljuc, novo); return novo; });
  }, [kljuc]);
  return [v, postavi];
}
function obrisiNacrte() {
  try { Object.keys(localStorage).forEach(k => { if (k.indexOf(LS.NACRT) === 0) localStorage.removeItem(k); }); } catch (e) { /* */ }
}

function vibriraj(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* */ } }

/** Kopiraj tekst (clipboard, pa stari način); vraća true ako je uspjelo. */
async function kopirajTekst(tekst) {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(tekst); return true; } } catch (e) { /* */ }
  try {
    const ta = document.createElement('textarea'); ta.value = tekst; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); document.body.removeChild(ta);
    return !!ok;
  } catch (e) { return false; }
}

/* ═══════ TRAG RADA: tiho bilježenje gdje radnik zapinje (Kenan vidi analizu u „Rad") ═══════
 * Samo radnje u aplikaciji (poništavanja, dupli tapovi, trajanje brojanja, prozori bez unosa, poruke o greškama,
 * rad bez interneta). Nikad ne smije usporiti ili pokvariti prodaju: sve je u try/catch i šalje se rijetko. */
const VERZIJA = '__VERZIJA__';
const Trag = (() => {
  const KLJUC = 'adin_trag_v1';
  let kontekst = { radnik: '', shift_id: '', ekran: '' };
  let saljem = false, zadnje = 0;
  const uredjaj = (() => {
    try { const u = navigator.userAgent || ''; return /iPhone|iPad|iPod/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : 'računar'; } catch (e) { return ''; }
  })();
  const red = () => { const r = ls.get(KLJUC, []); return Array.isArray(r) ? r : []; };
  async function posalji(odmah) {
    const r = red();
    if (!r.length || saljem) return;
    if (!odmah && r.length < 30 && Date.now() - zadnje < 4 * 60000) return;
    saljem = true; zadnje = Date.now();
    try {
      const odg = await api('zabiljeziTrag', r.slice(0, 150));
      const gotovo = {};
      (odg.primljeno || []).forEach(id => { gotovo[id] = true; });
      ls.set(KLJUC, red().filter(x => !gotovo[x.id]));
    } catch (e) { /* pokuša kasnije */ } finally { saljem = false; }
  }
  function zabiljezi(vrsta, d) {
    try {
      d = d || {};
      const r = red();
      r.push({
        id: Logika.uid('T'), ms: Date.now(), vrsta,
        ekran: d.ekran || kontekst.ekran, radnik: kontekst.radnik, shift_id: kontekst.shift_id, pid: d.pid || '',
        trajanje: d.trajanje === undefined ? '' : Math.round(d.trajanje * 10) / 10,
        broj: d.broj === undefined || d.broj === null ? '' : d.broj,
        detalji: d.detalji === undefined || d.detalji === null ? '' : (typeof d.detalji === 'string' ? d.detalji : JSON.stringify(d.detalji)).slice(0, 300),
        verzija: VERZIJA, uredjaj
      });
      ls.set(KLJUC, r.slice(-400));
      if (r.length >= 30) posalji();
    } catch (e) { /* trag nikad ne smije smetati radu */ }
  }
  return {
    zabiljezi, posalji,
    postavi(k) { kontekst = { ...kontekst, ...k }; },
    sekundi(od) { return (Date.now() - od) / 1000; },
    naCekanju() { return red().length; }
  };
})();

/* ═══════ APLIKACIJA ═══════ */
function App() {
  const [faza, setFaza] = useState('ucitavanje');
  const [podaci, setPodaci] = useState({ proizvodi: [], prijedlog: {}, radnici: ['Kenan', 'Edin'], razlozi: [], clanovi: [] });
  const [smjena, setSmjenaS] = useState(null);
  const [radnik, setRadnik] = useState('');
  const [red, setRed] = useState(() => ls.get(LS.RED, []));
  const [sinh, setSinh] = useState('ok');
  const [greska, setGreska] = useState('');
  const [toast, setToast] = useState(null);
  const [izvjestaj, setIzvjestaj] = useState(null);
  const [radi, setRadi] = useState(false);

  const redRef = useRef(red);
  const smjenaRef = useRef(smjena);
  const saljeRef = useRef(false);
  const pokusajRef = useRef(0);
  const timerRef = useRef(null);
  const toastTimer = useRef(null);
  const ispravkaRef = useRef('');
  const offlineRef = useRef(null);
  const ekranRef = useRef({ ime: 'ucitavanje', od: Date.now() });

  /* ── trag rada: kontekst, ekrani, poruke o greškama, tehničke greške, slanje ── */
  useEffect(() => {
    Trag.postavi({ radnik: (smjena && smjena.radnik) || radnik || '', shift_id: (smjena && smjena.shift_id) || '' });
  }, [smjena && smjena.shift_id, smjena && smjena.radnik, radnik]); // eslint-disable-line
  useEffect(() => {
    const e0 = ekranRef.current;
    if (e0.ime !== faza) {
      if (e0.ime !== 'ucitavanje' && e0.ime !== 'admin' && faza !== 'admin') {
        Trag.zabiljezi('ekran', { ekran: e0.ime, trajanje: Trag.sekundi(e0.od), detalji: faza });
      }
      ekranRef.current = { ime: faza, od: Date.now() };
    }
    Trag.postavi({ ekran: faza });
  }, [faza]);
  useEffect(() => { if (greska) Trag.zabiljezi('greska', { detalji: greska }); }, [greska]);
  useEffect(() => {
    const salji = setInterval(() => Trag.posalji(), 60000);
    const sakriven = () => { if (document.visibilityState === 'hidden') Trag.posalji(true); };
    const jsGreska = e => Trag.zabiljezi('js_greska', { detalji: String((e && e.message) || 'greška') + (e && e.lineno ? ' @' + e.lineno + ':' + e.colno : '') });
    const obecanje = e => { if (e && e.reason instanceof Error) Trag.zabiljezi('js_greska', { detalji: 'promise: ' + e.reason.message }); };
    document.addEventListener('visibilitychange', sakriven);
    window.addEventListener('error', jsGreska);
    window.addEventListener('unhandledrejection', obecanje);
    const prvo = setTimeout(() => Trag.posalji(true), 8000);
    return () => {
      clearInterval(salji); clearTimeout(prvo);
      document.removeEventListener('visibilitychange', sakriven);
      window.removeEventListener('error', jsGreska);
      window.removeEventListener('unhandledrejection', obecanje);
    };
  }, []);
  // proizvodi onako kako se broje u otvorenoj smjeni (promjena načina brojanja važi od sljedeće smjene)
  const proizvodiSmjene = useMemo(() => Logika.uSmjeni(podaci.proizvodi, smjena), [podaci.proizvodi, smjena && smjena.mjere]); // eslint-disable-line

  const setSmjena = useCallback(f => {
    setSmjenaS(s => { const n = typeof f === 'function' ? f(s) : f; smjenaRef.current = n; return n; });
  }, []);
  const spremiRed = useCallback(r => { redRef.current = r; setRed(r); ls.set(LS.RED, r); }, []);

  const pokaziToast = useCallback((tekst, vrsta) => {
    if (vrsta === 'err') Trag.zabiljezi('greska', { detalji: 'obavijest: ' + tekst });
    clearTimeout(toastTimer.current);
    setToast({ tekst, vrsta: vrsta || 'info' });
    toastTimer.current = setTimeout(() => setToast(null), vrsta === 'err' ? 6000 : 3500);
  }, []);

  /* ── učitavanje ── */
  const ucitaj = useCallback(async () => {
    try {
      const r = await api('getBootstrap');
      const p = { proizvodi: r.proizvodi, prijedlog: r.prijedlog || {}, prijavljeno: r.prijavljeno || {}, radnici: r.radnici || [], treneri: r.treneri || [], klijenti: r.klijenti_kenana || [], razlozi: r.razlozi || [], clanovi: r.clanovi || [], raspored: r.raspored || [] };
      setPodaci(p);
      ls.set(LS.CACHE, p);
      if (r.aktivna) {
        const lokalni = redRef.current.filter(e => e.shift_id === r.aktivna.shift_id);
        setSmjena({ ...r.aktivna, dogadjaji: Logika.spojiDogadjaje(r.aktivna.dogadjaji, lokalni) });
        setFaza('smjena');
      } else {
        setSmjena(null);
        setFaza(f => (f === 'ucitavanje' || f === 'smjena' || f === 'greska') ? 'radnik' : f);
      }
      return true;
    } catch (e) {
      const c = ls.get(LS.CACHE, null);
      if (c && c.proizvodi && c.proizvodi.length) {
        const clanovi = (c.clanovi || []).map(({brava_id, napomena, ...clan}) => {
          const cifre = String(clan.telefon || '').replace(/\D/g, '');
          return {...clan, telefon: cifre.length >= 4 ? '••• ' + cifre.slice(-4) : ''};
        });
        const ociscen = {...c, clanovi};
        ls.set(LS.CACHE, ociscen);
        setPodaci(ociscen);
        setFaza(f => (f === 'ucitavanje' ? 'radnik' : f));
        pokaziToast('Nema interneta — prikazujem zadnje sačuvane podatke.', 'err');
      } else {
        setGreska(e.mreza ? 'Nema veze sa serverom. Provjeri internet pa pokušaj ponovo.' : e.message);
        setFaza('greska');
      }
      return false;
    }
  }, [setSmjena, pokaziToast]);

  useEffect(() => { ucitaj(); }, [ucitaj]);

  /* ── slanje reda čekanja ── */
  const obradiOdbijene = useCallback((odbijeni) => {
    if (!odbijeni.length) return;
    const ids = {};
    odbijeni.forEach(o => { ids[o.event_id] = true; });
    setSmjena(s => s ? { ...s, dogadjaji: s.dogadjaji.filter(e => !ids[e.event_id]) } : s);
    const zatvorena = odbijeni.some(o => o.code === 'SMJENA_ZATVORENA' || o.code === 'NEMA_SMJENE');
    if (zatvorena) {
      pokaziToast('Ova smjena je zatvorena na drugom uređaju. ' + (odbijeni.every(o => o.code === 'SMJENA_ZATVORENA') ? odbijeni[0].message : 'Pogledaj stanje prije novog unosa.'), 'err');
      ucitaj();
    } else {
      pokaziToast('Jedna promjena nije prihvaćena: ' + odbijeni[0].message, 'err');
    }
  }, [setSmjena, pokaziToast, ucitaj]);

  const posalji = useCallback(async () => {
    if (saljeRef.current) return;
    const batch = Logika.sljedeciBatch(redRef.current, 100);
    if (!batch) { setSinh('ok'); return; }
    saljeRef.current = true;
    setSinh('salje');
    let dalje = 0;
    try {
      const ocisceni = batch.events.map(e => {
        const o = { event_id: e.event_id, shift_id: e.shift_id, tip: e.tip, product_id: e.product_id, kolicina: e.kolicina, napomena: e.napomena || '', klijent_ms: e.klijent_ms };
        if (e.clan) o.clan = e.clan;
        if (e.osoba) o.osoba = e.osoba;
        if (e.iznos !== undefined) o.iznos = e.iznos;
        if (e.izlaz_km !== undefined) o.izlaz_km = e.izlaz_km;
        if (e.izlaz_eur !== undefined) o.izlaz_eur = e.izlaz_eur;
        if (e.cijena_override !== undefined) o.cijena_override = e.cijena_override;
        return o;
      });
      const rez = await api('pushEvents', batch.shift_id, ocisceni);
      if (rez.iznosi && Object.keys(rez.iznosi).length) {
        setSmjena(s => s && s.shift_id === batch.shift_id ? { ...s, dogadjaji: s.dogadjaji.map(e =>
          Object.prototype.hasOwnProperty.call(rez.iznosi, e.event_id) ? { ...e, ukupno: rez.iznosi[e.event_id] } : e) } : s);
      }
      const gotovi = [].concat(rez.primljeno || [], rez.duplikati || [], (rez.odbijeni || []).map(o => o.event_id));
      spremiRed(Logika.ukloniIzReda(redRef.current, gotovi));
      obradiOdbijene(rez.odbijeni || []);
      if (rez.clanovi && rez.clanovi.length) {
        setPodaci(p => {
          const m = {}; p.clanovi.forEach(c => { m[c.member_id] = c; });
          rez.clanovi.forEach(c => { m[c.member_id] = c; });
          const n = { ...p, clanovi: Object.keys(m).map(k => m[k]) };
          ls.set(LS.CACHE, n);
          return n;
        });
      }
      pokusajRef.current = 0;
      if (offlineRef.current) {
        Trag.zabiljezi('offline', { trajanje: Trag.sekundi(offlineRef.current.od), broj: offlineRef.current.max });
        offlineRef.current = null;
      }
      setSinh(redRef.current.length ? 'salje' : 'ok');
      if (redRef.current.length) dalje = 50;
    } catch (e) {
      if (!e.mreza && e.code !== 'ZAUZETO') {
        // server je odbio cijeli zahtjev (ne bi se smjelo desiti) — ne gubimo podatke, pokušavamo kasnije
      }
      pokusajRef.current += 1;
      if (e.mreza) {
        if (!offlineRef.current) offlineRef.current = { od: Date.now(), max: 0 };
        offlineRef.current.max = Math.max(offlineRef.current.max, redRef.current.length);
      }
      setSinh('greska');
      dalje = Logika.pauza(pokusajRef.current);
    } finally {
      saljeRef.current = false;
    }
    if (dalje) zakazi(dalje);
  }, [spremiRed, obradiOdbijene]); // eslint-disable-line

  const zakazi = useCallback((ms) => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => { posalji(); }, ms);
  }, [posalji]);

  useEffect(() => {
    const naMrezu = () => { pokusajRef.current = 0; zakazi(0); };
    const vidljivo = () => { if (document.visibilityState === 'visible' && redRef.current.length) zakazi(0); };
    window.addEventListener('online', naMrezu);
    document.addEventListener('visibilitychange', vidljivo);
    const stalno = setInterval(() => { if (redRef.current.length && !saljeRef.current && pokusajRef.current === 0) zakazi(0); }, 15000);
    if (redRef.current.length) zakazi(500);
    return () => { window.removeEventListener('online', naMrezu); document.removeEventListener('visibilitychange', vidljivo); clearInterval(stalno); };
  }, [zakazi]);

  /** Pošalji sve što čeka; vraća true ako je red prazan. */
  const isprazniRed = useCallback(async () => {
    for (let i = 0; i < 8 && redRef.current.length; i++) {
      while (saljeRef.current) await new Promise(r => setTimeout(r, 100));
      clearTimeout(timerRef.current);
      const prije = redRef.current.length;
      await posalji();
      if (redRef.current.length >= prije) break; // nije uspjelo
    }
    return redRef.current.length === 0;
  }, [posalji]);

  /* ── akcije ── */
  const zapocni = async (pocetna, kasaPocetna) => {
    const st = ls.get(LS.START, null);
    const shift_id = (st && st.radnik === radnik) ? st.shift_id : Logika.uid('S');
    ls.set(LS.START, { shift_id, radnik });
    setRadi(true); setGreska('');
    try {
      const r = await api('startShift', { shift_id, radnik, pocetna, kasa_pocetna: kasaPocetna });
      ls.del(LS.START);
      obrisiNacrte();
      const lokalni = redRef.current.filter(e => e.shift_id === r.smjena.shift_id);
      setSmjena({ ...r.smjena, dogadjaji: Logika.spojiDogadjaje(r.smjena.dogadjaji, lokalni) });
      setFaza('smjena');
      window.scrollTo(0, 0);
      if (r.postojeca && r.smjena.shift_id !== shift_id) {
        pokaziToast('Smjena je već bila otvorena (' + r.smjena.radnik + ', od ' + r.smjena.vrijeme_pocetka + '). Nastavljaš nju.');
      }
    } catch (e) {
      setGreska(e.mreza ? 'Nema veze sa serverom. Ništa nije izgubljeno — provjeri internet pa klikni ponovo.' : e.message);
    } finally { setRadi(false); }
  };

  const dodaj = useCallback((tip, product_id, kolicina, napomena, clan, dodatno) => {
    const s = smjenaRef.current;
    if (!s) return null;
    const e = {
      event_id: Logika.uid('E'), shift_id: s.shift_id, tip, product_id,
      kolicina: tip === 'UNDO_SALE' ? -Math.abs(kolicina) : kolicina,
      napomena: napomena || '', klijent_ms: Date.now()
    };
    if (clan) e.clan = clan;
    if (dodatno) Object.assign(e, dodatno);
    // prvo lokalno (red + ekran), pa slanje u pozadini
    spremiRed(Logika.dodajURed(redRef.current, e));
    setSmjena(x => x ? { ...x, dogadjaji: x.dogadjaji.concat([e]) } : x);
    zakazi(400);
    return e;
  }, [spremiRed, setSmjena, zakazi]);

  const zavrsi = async (brojanje, kasa, razlog, ispravka) => {
    setRadi(true); setGreska('');
    try {
      const s0 = smjenaRef.current;
      if (ispravka && s0 && ispravkaRef.current !== s0.shift_id + '|' + ispravka) {
        dodaj('NAPOMENA', '', 0, ispravka);
        ispravkaRef.current = s0.shift_id + '|' + ispravka;
      }
      const prazno = await isprazniRed();
      if (!prazno) {
        setGreska('Još ' + redRef.current.length + ' promjena nije poslano na server. Provjeri internet pa klikni ponovo. Ništa nije izgubljeno.');
        return;
      }
      const s = smjenaRef.current;
      const r = await api('closeShift', s.shift_id, brojanje, kasa, razlog || '');
      obrisiNacrte();
      setIzvjestaj(r.izvjestaj);
      setSmjena(null);
      setFaza('izvjestaj');
      setTimeout(() => Trag.posalji(true), 1500);
      window.scrollTo(0, 0);
      api('getBootstrap').then(b => setPodaci(p => {
        const n = { ...p, prijedlog: b.prijedlog || {}, prijavljeno: b.prijavljeno || {}, proizvodi: b.proizvodi || p.proizvodi };
        ls.set(LS.CACHE, n);
        return n;
      })).catch(() => {});
    } catch (e) {
      setGreska(e.mreza ? 'Nema veze sa serverom. Ništa nije izgubljeno — provjeri internet pa klikni ponovo.' : e.message);
    } finally { setRadi(false); }
  };

  /** Radnik je dodao novi proizvod: osvježi listu; ako je smjena u toku i roba se broji, uđe u njenu inventuru. */
  const noviProizvod = useCallback((r, kol) => {
    setPodaci(p => { const n = { ...p, proizvodi: r.proizvodi || p.proizvodi }; ls.set(LS.CACHE, n); return n; });
    if (r.u_smjenu && r.proizvod) {
      setSmjena(s => s ? { ...s, pocetna: { ...s.pocetna, [r.proizvod.product_id]: 0 } } : s);
      if (kol > 0) dodaj('RESTOCK', r.proizvod.product_id, kol, 'Novi proizvod');
    }
    pokaziToast('✓ Dodano: ' + r.proizvod.naziv + (kol > 0 ? ' (+' + kol + ' kom)' : '') + '. Vlasnik će ga vidjeti označenog kao novo.', 'ok');
  }, [setSmjena, dodaj, pokaziToast]);

  /* ── render ── */
  const zaglavlje = (
    <div className="head">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Amblem v={34} />
        <div>
        <div className="logo">FITNESS CLUB <span className="zl">ADIN</span></div>
        <div className="logoSub">{faza === 'admin' ? 'VLASNIČKI PREGLED' : 'RECEPCIJA · ŠANK'}</div>
        </div>
      </div>
      <Sync stanje={sinh} broj={red.length} nacrt={faza === 'pocetna' || faza === 'zavrsna'} />
    </div>
  );
  const toastEl = toast && <div className="toast" style={{ borderColor: toast.vrsta === 'err' ? 'var(--red)' : toast.vrsta === 'ok' ? 'var(--green)' : 'var(--line)' }}
>{toast.tekst}</div>;

  if (faza === 'ucitavanje') return (
    <div className="splash"><Amblem v={96} /><div className="logo" style={{ fontSize: 15, marginTop: 18 }}>FITNESS CLUB <span className="zl">ADIN</span></div><div className="logoSub" style={{ marginTop: 8 }}>UČITAVAM…</div></div>
  );
  if (faza === 'greska') return <>{zaglavlje}<div className="wrap"><div className="err">{greska}</div>
    <button className="btn" onClick={() => location.reload()}>Pokušaj ponovo</button></div></>;

  return (
    <>
      {zaglavlje}
      {toastEl}
      {faza === 'radnik' && <Radnik radnici={podaci.radnici} izabran={radnik} raspored={podaci.raspored || []}
        onDalje={ime => {
          for (const dio of ['kasa_pocetna', 'pocetno']) {
            const stari = LS.NACRT + ':' + dio;
            const prethodni = ls.get(stari, null);
            if (prethodni !== null && ls.get(stari + ':' + ime, null) === null) ls.set(stari + ':' + ime, prethodni);
            ls.del(stari);
          }
          ls.set(LS.NACRT + ':radnik', ime);
          setRadnik(ime); setGreska(''); setFaza('pocetna'); window.scrollTo(0, 0); }}
        onAdmin={() => setFaza('admin')} />}

      {faza === 'pocetna' && <Pocetna proizvodi={podaci.proizvodi} prijedlog={podaci.prijedlog} prijavljeno={podaci.prijavljeno || {}} radnik={radnik} onNovi={noviProizvod}
        greska={greska} radi={radi} nazad={() => { setGreska(''); setFaza('radnik'); }} onStart={zapocni} />}

      {faza === 'smjena' && smjena && <Smjena smjena={smjena} radnici={podaci.radnici || []} raspored={podaci.raspored || []} proizvodi={proizvodiSmjene} clanovi={podaci.clanovi} treneri={podaci.treneri || []} klijenti={podaci.klijenti || []} onNovi={noviProizvod}
        dodaj={dodaj} pokaziToast={pokaziToast} setClanovi={c => setPodaci(p => ({ ...p, clanovi: c }))}
        onAdmin={() => { setFaza('admin'); window.scrollTo(0, 0); }}
        onZavrsi={() => { setGreska(''); setFaza('zavrsna'); window.scrollTo(0, 0); }} />}

      {faza === 'zavrsna' && smjena && <Zavrsna smjena={smjena} proizvodi={proizvodiSmjene} razlozi={podaci.razlozi}
        greska={greska} radi={radi} cekaju={red.length}
        nazad={() => { setGreska(''); setFaza('smjena'); }} onGotovo={zavrsi} />}

      {faza === 'izvjestaj' && izvjestaj && <Izvjestaj izv={izvjestaj} pokaziToast={pokaziToast}
        onNovo={() => { setIzvjestaj(null); setRadnik(''); setFaza('radnik'); window.scrollTo(0, 0); }} />}

      {faza === 'admin' && <Admin nazad={() => { ucitaj(); setFaza(smjenaRef.current ? 'smjena' : 'radnik'); }} pokaziToast={pokaziToast} />}
    </>
  );
}

/* ═══════ BREND: AMBLEM KLUBA ═══════ */
function Amblem({ v }) {
  const n = v || 34;
  return (
    <svg width={n} height={n} viewBox="0 0 64 64" aria-hidden="true" style={{ flexShrink: 0, display: 'block' }}>
      <defs>
        <linearGradient id="adinZlato" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F7D58B" /><stop offset=".5" stopColor="#E8A33D" /><stop offset="1" stopColor="#B8741F" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="#141417" stroke="url(#adinZlato)" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="25.5" fill="none" stroke="url(#adinZlato)" strokeOpacity=".35" strokeWidth="1" />
      <path d="M21 46 L32 16 L43 46" fill="none" stroke="url(#adinZlato)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="13" y="33" width="38" height="3.2" rx="1.6" fill="url(#adinZlato)" />
      <rect x="10" y="28.5" width="4.5" height="12.2" rx="1.6" fill="url(#adinZlato)" />
      <rect x="49.5" y="28.5" width="4.5" height="12.2" rx="1.6" fill="url(#adinZlato)" />
    </svg>
  );
}

/* ═══════ DANAS NA TRENINGU (podsjetnik na vrhu) ═══════ */
function DanasTrening({ raspored }) {
  const [sutra, setSutra] = useState(false);
  const danas = Logika.danasSarajevo();
  const sutraDatum = Logika.danasSarajevo(new Date(Date.now() + 86400000));
  const dan = Logika.danUSedmici(sutra ? sutraDatum : danas);
  const lista = Logika.zaDan(raspored, dan);
  return (
    <div className="card trening" data-testid="danas-trening">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <div className="lab" style={{ marginBottom: 0, color: 'var(--gold)' }}>🏋️ {sutra ? 'SUTRA' : 'DANAS'} NA TRENINGU · {Logika.DANI_IME[dan].toUpperCase()}</div>
        <button className="linkbtn" style={{ padding: '4px 0' }} onClick={() => setSutra(!sutra)}>{sutra ? '← danas' : 'sutra →'}</button>
      </div>
      {!lista.length && <div className="sit">Nema zakazanih treninga.</div>}
      {lista.map((t, i) => (
        <div key={t.termin_id + i} className="termin">
          <div className="vr">{t.vrijeme}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>{t.osobe}</div>
            <div style={{ fontSize: 14, color: t.trening ? 'var(--text)' : 'var(--dim)' }}>{t.trening || 'plan nije upisan'}</div>
            {(t.trener || t.napomena) && <div className="sit">{t.trener ? 'trener ' + t.trener : ''}{t.trener && t.napomena ? ' · ' : ''}{t.napomena}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ═══════ SYNC INDIKATOR ═══════ */
function Sync({ stanje, broj, nacrt }) {
  if (!broj && nacrt) return <div className="sync" data-testid="sync">Nacrt na uređaju</div>;
  if (broj === 0 && stanje !== 'greska') {
    return <div className="sync" data-testid="sync"><span className="dot" style={{ background: 'var(--green)' }} />✓ Sve spremljeno</div>;
  }
  const boja = stanje === 'greska' ? 'var(--red)' : 'var(--gold)';
  const tekst = broj === 1 ? '1 čeka' : broj + ' čekaju';
  return (
    <div className="sync" data-testid="sync">
      <span className="dot" style={{ background: boja }} />
      <span>⟳ {tekst} sinhronizaciju{stanje === 'greska' ? <><br /><span style={{ color: 'var(--red)' }}>nema veze, pokušavam ponovo</span></> : null}</span>
    </div>
  );
}

/* ═══════ 1. KO JE NA SMJENI ═══════ */
function Radnik({ radnici, izabran, onDalje, onAdmin, raspored }) {
  const lista = radnici && radnici.length ? radnici : ['Kenan', 'Edin'];
  const [izbor, setIzbor] = useState(izabran && lista.indexOf(izabran) < 0 ? 'Drugi' : (izabran || null));
  const [drugi, setDrugi] = useState(izabran && lista.indexOf(izabran) < 0 ? izabran : '');
  const ime = izbor === 'Drugi' ? drugi.trim() : izbor;
  const prethodni = ls.get(LS.NACRT + ':radnik', '');
  const imaNacrt = prethodni && (ls.get(LS.NACRT + ':kasa_pocetna:' + prethodni, '') !== '' ||
    Object.keys(ls.get(LS.NACRT + ':pocetno:' + prethodni, {})).length > 0);

  return (
    <div className="wrap">
      <div className="hero">
        <Amblem v={72} />
        <div>
          <div className="lab" style={{ marginBottom: 4 }}>STIJENA · CAZIN</div>
          <div className="h1">Ko je na smjeni?</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {lista.concat(['Drugi']).map(r => (
          <button key={r} className={'pick' + (izbor === r ? ' on' : '')} onClick={() => setIzbor(r)}>{r}</button>
        ))}
      </div>
      {!izbor && imaNacrt && <button className="btn2" onClick={() => onDalje(prethodni)}>Nastavi brojanje · {prethodni}</button>}
      {izbor === 'Drugi' && (
        <input className="inp" value={drugi} autoFocus maxLength={60}
          onChange={e => setDrugi(e.target.value)} placeholder="Upiši ime" />
      )}
      <button className="btn" disabled={!ime} onClick={() => onDalje(ime)}>Dalje — prebroji robu</button>
      <DanasTrening raspored={raspored} />
      <div style={{ textAlign: 'center', marginTop: 30 }}>
        <button className="linkbtn" onClick={onAdmin}>Vlasnik ›</button>
      </div>
      <div className="sit" style={{ textAlign: 'center', opacity: .5 }}>verzija __VERZIJA__</div>
    </div>
  );
}

/* ═══════ BROJAČ (−  18  +) ═══════ */
/** „prošli put" / „vlasnik javio" — tap upiše istu vrijednost (radnik ne mora kucati). */
function Podsjetnik({ pid, mjera, pod, prij, v, set, onTap }) {
  const imaPrij = prij !== undefined && prij !== null;
  const x = imaPrij ? prij : pod;
  if (x === undefined || x === null) return null;
  const opis = mjera === 'ima' ? (Number(x) > 0 ? 'ima' : 'nema') : mjera === 'posto' ? (Number(x) > 0 ? x + '%' : 'prazna') : String(x);
  const ko = imaPrij ? 'vlasnik javio' : 'prošli put';
  // nula se ne tapka: preskočeno je ionako 0
  if (!(Number(x) > 0)) return <div className="sit">{ko}: {opis}</div>;
  const isto = v !== undefined && v !== null && v !== '' && Number(v) === Number(x);
  return (
    <button type="button" className={'podsj' + (isto ? ' isto' : '') + (imaPrij ? ' vl' : '')} data-isto={pid} onClick={() => { set(String(x)); if (onTap) onTap(); }}>
      {(isto ? '✓ ' : '↺ ') + ko + ': ' + opis}
    </button>
  );
}

function Brojac({ pid, naziv, pod, prij, v, set, mjera, oznaka, onPodsjetnik, paket }) {
  const [pk, setPk] = useState({ p: '', k: '' });
  const n = v === '' || v === undefined ? null : Number(v);
  const prazno = v === '' || v === undefined;
  const kl = 'row' + (prazno ? ' prazno' : '') + (oznaka ? ' sumnja' : '');
  const hint = <Podsjetnik pid={pid} mjera={mjera} pod={pod} prij={prij} v={v} set={set} onTap={onPodsjetnik} />;
  if (mjera === 'ima') {
    return (
      <div className={kl}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15.5, fontWeight: 500 }}>{naziv}</div>
          {hint}
        </div>
        <div className="cnt">
          <button className={'chip' + (n === 1 ? ' on' : '')} data-ima={pid} style={{ minWidth: 64 }} onClick={() => set('1')}>✓ Ima</button>
          <button className={'chip' + (n === 0 ? ' on' : '')} data-nema={pid} style={{ minWidth: 64, color: n === 0 ? 'var(--red)' : undefined }} onClick={() => set('0')}>Nema</button>
        </div>
      </div>
    );
  }
  if (mjera === 'posto') {
    return (
      <div className={kl} style={{ flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15.5, fontWeight: 500 }}>{naziv}</div>
          <div className="sit">koliko je ostalo u kanti</div>
          {hint}
        </div>
        <div className="cnt">
          <input className={'cin' + (prazno ? ' prazno' : '')} data-pid={pid} aria-label={naziv + (mjera === 'posto' ? ' u postocima' : ' u komadima')} inputMode="numeric" pattern="[0-9]*" value={v === undefined ? '' : v} placeholder="0" maxLength={3}
            onFocus={e => e.target.select()} onChange={e => { const t = e.target.value.replace(/\D/g, ''); set(t === '' ? '' : String(Math.min(100, Number(t)))); }} />
          <span style={{ color: 'var(--dim)', fontSize: 16 }}>%</span>
        </div>
        <div style={{ display: 'flex', gap: 6, width: '100%', marginTop: 8 }}>
          {[100, 75, 50, 25, 0].map(x => <button key={x} className={'chip' + (n === x ? ' on' : '')} style={{ flex: 1, minHeight: 40, padding: '6px 0' }} onClick={() => set(String(x))}>{x === 0 ? 'prazna' : x + '%'}</button>)}
        </div>
      </div>
    );
  }
  return (
    <div className={kl} style={paket > 0 ? { flexWrap: 'wrap' } : undefined}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 15.5, fontWeight: 500 }}>{naziv}</div>
        {hint}
        {prij !== undefined && prij !== null && pod !== undefined && pod !== null && pod !== prij && <div className="sit">prošli put: {pod}</div>}
      </div>
      <div className="cnt">
        <button className="cbtn" aria-label={'manje ' + naziv} onClick={() => set(String(Math.max(0, (n || 0) - 1)))}>−</button>
        <input className={'cin' + (prazno ? ' prazno' : '')} data-pid={pid} aria-label={naziv + (mjera === 'posto' ? ' u postocima' : ' u komadima')} inputMode="numeric" pattern="[0-9]*"
          value={v === undefined ? '' : v} placeholder="0" maxLength={4}
          onFocus={e => e.target.select()}
          onChange={e => set(e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, ''))} />
        <button className="cbtn" aria-label={'više ' + naziv} onClick={() => set(String((n || 0) + 1))}>+</button>
      </div>
      {paket > 0 && (() => {
        const promijeni = (p, k) => {
          setPk({ p, k });
          if (p === '' && k === '') return;
          set(String((Number(p) || 0) * paket + (Number(k) || 0)));
        };
        const cisto = t => t.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 3);
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', marginTop: 8, fontSize: 14, color: 'var(--dim)' }}>
            <input className="cin" data-paketi={pid} aria-label={naziv + ' cijelih paketa'} inputMode="numeric" pattern="[0-9]*" value={pk.p} placeholder="0"
              style={{ width: 52, height: 40, fontSize: 18 }} onFocus={e => e.target.select()} onChange={e => promijeni(cisto(e.target.value), pk.k)} />
            <span>pak. × {paket} +</span>
            <input className="cin" data-ostatak={pid} aria-label={naziv + ' komada van paketa'} inputMode="numeric" pattern="[0-9]*" value={pk.k} placeholder="0"
              style={{ width: 52, height: 40, fontSize: 18 }} onFocus={e => e.target.select()} onChange={e => promijeni(pk.p, cisto(e.target.value))} />
            <span>kom{n !== null ? ' = ' + n : ''}</span>
          </div>
        );
      })()}
    </div>
  );
}

/** Potvrda: što nije upisano računa se kao 0 (nema). Upozori ako je toga prošli put bilo. */
function Preskoceno({ lista, prijedlog, prijavljeno, dugme, zatvori, potvrdi }) {
  const odVlasnika = p => !!prijavljeno && prijavljeno[p.product_id] !== undefined && prijavljeno[p.product_id] !== null;
  const bilo = p => {
    const x = odVlasnika(p) ? prijavljeno[p.product_id] : prijedlog ? prijedlog[p.product_id] : undefined;
    return x !== undefined && x !== null && Number(x) > 0 ? x : null;
  };
  const sumnja = lista.filter(p => bilo(p) !== null);
  const ostali = lista.filter(p => bilo(p) === null);
  const trag = potvrdio => Trag.zabiljezi('preskoceno', { broj: lista.length, detalji: { potvrdio, upozorenja: sumnja.length, sumnja: sumnja.map(p => p.product_id).slice(0, 8) } });
  const nazad = () => { trag(false); zatvori(); };
  return (
    <Sheet naslov="Preskočeno = nema" zatvori={nazad}>
      <div className="info">Ovo nisi upisao, pa se računa da toga <b style={{ color: 'var(--text)' }}>nema (0)</b>.</div>
      {sumnja.length > 0 && (
        <div className="warn" data-testid="preskoceno-sumnja">
          <b>⚠ Ovoga je bilo — provjeri da stvarno nema:</b>
          {sumnja.map(p => <div key={p.product_id} style={{ marginTop: 4 }}>{p.naziv} — {odVlasnika(p) ? 'vlasnik javio' : 'prošli put'} {Logika.opisMjere(p, bilo(p))}</div>)}
        </div>
      )}
      {ostali.length > 0 && <div className="card" data-testid="preskoceno" style={{ fontSize: 14, lineHeight: 1.6 }}>{ostali.map(p => p.naziv).join(', ')}</div>}
      <button className="btn" data-testid="preskoceno-ok" onClick={() => { trag(true); potvrdi(); }}>{dugme}</button>
      <button className="btn2" style={{ marginTop: 10 }} onClick={nazad}>Vrati se i upiši</button>
    </Sheet>
  );
}

/* ═══════ 2. POČETNA INVENTURA ═══════ */
function Pocetna({ proizvodi, prijedlog, prijavljeno, radnik, greska, radi, nazad, onStart, onNovi }) {
  const roba = proizvodi.filter(p => p.prati_zalihu);
  const [novi, setNovi] = useState(false);
  const [potvrda, setPotvrda] = useState(false);
  const [kasa, setKasa] = useNacrt('kasa_pocetna:' + radnik, '');
  const kasaOk = Logika.iznosKase(kasa) !== null;
  const [v, setV] = useNacrt('pocetno:' + radnik, {});
  const fali = Logika.nedostaje(roba, v);
  const mjeri = useRef({ od: Date.now(), prosli: 0, dirano: {}, zapisano: false });
  const post = (id, nov) => { mjeri.current.dirano[id] = 1; setV(s => ({ ...s, [id]: nov })); };
  const kreni = (vr) => {
    if (!mjeri.current.zapisano) {
      mjeri.current.zapisano = true;
      Trag.zabiljezi('brojanje', { ekran: 'pocetna', trajanje: Trag.sekundi(mjeri.current.od), broj: roba.length,
        detalji: { preskoceno: fali.length, prosli: mjeri.current.prosli, dirano: Object.keys(mjeri.current.dirano).length } });
    }
    const o = {}; roba.forEach(p => { o[p.product_id] = Number(vr[p.product_id]); }); onStart(o, String(kasa).replace(',', '.'));
  };

  return (
    <div className="wrap" style={{ paddingBottom: 32 }}>
      <div className="h1">Prebroji početno stanje</div>
      <div className="info">
        <b style={{ color: 'var(--text)' }}>{radnik}</b> · Prebroji robu u frižideru i na polici. <b style={{ color: 'var(--text)' }}>Čega nema — samo preskoči</b> (računa se 0).
        Ako je isto kao prošli put, samo tapni <b style={{ color: 'var(--text)' }}>↺ prošli put</b> ispod naziva.
      </div>
      {Logika.grupisi(roba).map(g => (
        <div key={g.ime}>
          <div className="grp">{g.ime.toUpperCase()}</div>
          <div className="card0">
            {g.stavke.map(p => (
              <Brojac key={p.product_id} pid={p.product_id} naziv={p.naziv} mjera={Logika.mjera(p)} paket={(!p.jedinica || p.jedinica === 'kom') ? p.paket : 0} pod={prijedlog[p.product_id]} prij={prijavljeno[p.product_id]}
                v={v[p.product_id]} set={n => post(p.product_id, n)} onPodsjetnik={() => { mjeri.current.prosli += 1; }} />
            ))}
          </div>
        </div>
      ))}
      <button className="btn2 novo" onClick={() => setNovi(true)}>＋ Ima nešto čega nema na listi? Dodaj novo piće</button>
      {novi && <NoviProizvod proizvodi={proizvodi} radnik={radnik} zatvori={() => setNovi(false)}
        gotovo={(r, kol) => { setNovi(false); onNovi(r, kol); }} />}
      <div className="grp">💶 GOTOVINA U KASI NA POČETKU</div>
      <div className={'card kasa-card' + (kasaOk ? '' : ' prazno')}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <input className="inp" data-testid="kasa-pocetna" aria-label="Gotovina na početku u KM" inputMode="decimal" value={kasa} placeholder="0,00"
            style={{ fontSize: 26, fontWeight: 700, textAlign: 'center', minHeight: 62 }}
            onChange={e => setKasa(e.target.value)} />
          <span style={{ fontSize: 17, color: 'var(--dim)' }}>KM</span>
        </div>
        {kasa && !kasaOk && <div className="err" role="alert">Upiši iznos od 0 do 100.000 KM, s najviše dvije decimale.</div>}
        <div className="sit" style={{ marginTop: 8 }}>Prebroji sav novac u kasi (i kusur). Ako je prazna, upiši 0.</div>
      </div>
      {greska && <div className="err">{greska}</div>}
      <button className="btn" disabled={!kasaOk || radi} onClick={() => { if (fali.length) setPotvrda(true); else kreni(v); }}>
        {radi ? 'Počinjem…' : !kasaOk ? 'Upiši gotovinu u kasi' : 'ZAPOČNI SMJENU'}
      </button>
      {fali.length > 0 && <div className="sit" data-testid="preskoceno-broj" style={{ textAlign: 'center', marginTop: -2, marginBottom: 6 }}>
        {fali.length === 1 ? '1 proizvod nije upisan' : fali.length + ' proizvoda nije upisano'} — računa se da ih nema (0)</div>}
      <button className="btn2" onClick={nazad}>Nazad</button>
      {potvrda && <Preskoceno lista={fali} prijedlog={prijedlog} prijavljeno={prijavljeno} dugme="Tačno — ZAPOČNI SMJENU"
        zatvori={() => setPotvrda(false)}
        potvrdi={() => { const nv = Logika.saNulama(roba, v); setV(nv); setPotvrda(false); kreni(nv); }} />}
    </div>
  );
}

/* ═══════ 3. AKTIVNA SMJENA ═══════ */
function Smjena({ smjena, raspored, proizvodi, clanovi, treneri, klijenti, radnici, dodaj, pokaziToast, setClanovi, onZavrsi, onNovi, onAdmin }) {
  const radnjeRef = useRef(null);
  const osobe = [];
  ['Edin', 'Kenan'].concat(radnici || [], treneri || [], [smjena.radnik]).forEach(o => { if (o && osobe.indexOf(o) < 0) osobe.push(o); });
  const [zadnji, setZadnji] = useState(null);  // {p, n}
  const [sheet, setSheet] = useState(null);    // dopuna | ispravka | clan | zavrsi
  const [hit, setHit] = useState(null);
  const [sada, setSada] = useState(Date.now());
  const tapovi = useRef({});
  const hitTimer = useRef(null);
  // trag: koji prozor je otvoren, koliko dugo i je li nešto urađeno (ili zatvoren bez unosa)
  const prozorRef = useRef(null);
  useEffect(() => {
    const s0 = prozorRef.current;
    if (s0 && s0.ime !== sheet) Trag.zabiljezi('prozor', { detalji: s0.ime, broj: s0.akcija, trajanje: Trag.sekundi(s0.od) });
    prozorRef.current = sheet ? (s0 && s0.ime === sheet ? s0 : { ime: sheet, od: Date.now(), akcija: 0 }) : null;
  }, [sheet]);
  const akcija = () => { if (prozorRef.current) prozorRef.current.akcija += 1; };
  const zapisi = (...a) => { akcija(); return dodaj(...a); };

  useEffect(() => { const t = setInterval(() => setSada(Date.now()), 30000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!zadnji) return;
    const t = setTimeout(() => setZadnji(null), 7000);
    return () => clearTimeout(t);
  }, [zadnji]);

  const st = Logika.stanjeSmjene(smjena, proizvodi);
  const dio = Logika.podijeli(proizvodi);
  const nestaloLista = Logika.nestalo(smjena, proizvodi, st);
  const obicni = dio.dnevne.concat(dio.roba, dio.usluge);
  const clanarine = dio.clanarine;
  const paketi = dio.clanarine.concat(dio.treneri);
  const brojClanarina = dio.clanarine.reduce((a, p) => a + st.prodano(p.product_id), 0);
  const brojTrenera = dio.treneri.reduce((a, p) => a + st.prodano(p.product_id), 0);

  const prodaj = (p) => {
    if (!Logika.dozvoliTap(tapovi.current, p.product_id, Date.now(), 150)) { Trag.zabiljezi('dupli_tap', { pid: p.product_id }); return; }
    if (p.prati_zalihu && st.ocekivano.hasOwnProperty(p.product_id) && st.ocekivano[p.product_id] <= 0) {
      Trag.zabiljezi('bez_zalihe', { pid: p.product_id, broj: st.ocekivano[p.product_id] });
    }
    zapisi('SALE', p.product_id, 1);
    setZadnji(z => (z && z.p.product_id === p.product_id) ? { p, n: z.n + 1, k: Date.now() } : { p, n: 1, k: Date.now() });
    setHit(p.product_id);
    clearTimeout(hitTimer.current);
    hitTimer.current = setTimeout(() => setHit(null), 320);
    vibriraj(12);
  };

  const ponisti = () => {
    if (!zadnji) return;
    // zaštita: brzi drugi tap na pločicu ne smije "pogoditi" PONIŠTI koje se upravo pojavilo
    if (Date.now() - zadnji.k < 500) { Trag.zabiljezi('dupli_tap', { pid: zadnji.p.product_id, detalji: 'traka' }); return; }
    Trag.zabiljezi('ponisti', { pid: zadnji.p.product_id, trajanje: Trag.sekundi(zadnji.k) });
    zapisi('UNDO_SALE', zadnji.p.product_id, 1, 'Poništeno na šanku');
    vibriraj([8, 40, 8]);
    setZadnji(z => (z && z.n > 1) ? { ...z, n: z.n - 1, k: Date.now() } : null);
  };

  const trajanjeTekst = (() => {
    const m = String(smjena.pocetak_ts || '').match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    let min;
    if (m) {
      const sad = new Date(sada);
      const sar = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sarajevo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(sad);
      const d = {}; sar.forEach(x => { d[x.type] = x.value; });
      min = (Date.UTC(+d.year, +d.month - 1, +d.day, +d.hour, +d.minute) - Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])) / 60000;
    } else {
      const [h, mi] = String(smjena.vrijeme_pocetka || '0:0').split(':').map(Number);
      const d = new Date(sada);
      min = (d.getHours() * 60 + d.getMinutes()) - (h * 60 + mi);
      if (min < 0) min += 1440;
    }
    min = Math.max(0, Math.round(min));
    return Math.floor(min / 60) + 'h ' + String(min % 60).padStart(2, '0') + 'm';
  })();

  const grupe = Logika.grupisi(dio.roba);
  if (dio.usluge.length) grupe.push({ ime: 'Usluge', stavke: dio.usluge });

  return (
    <>
      <div className="wrap" style={{ paddingBottom: 170 }}>
        <div className="card" style={{ padding: '12px 15px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="lab" style={{ marginBottom: 4 }}>SMJENA U TOKU</div>
              <div style={{ fontSize: 17, fontWeight: 600 }} data-testid="radnik">{smjena.radnik}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="sit">od {smjena.vrijeme_pocetka}</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--gold)' }}>{trajanjeTekst}</div>
            </div>
          </div>
        </div>

        {nestaloLista.length > 0 && (
          <div className="err nestalo" data-testid="nestalo">
            <b>NEMA / NESTALO:</b> {nestaloLista.map(p => p.naziv + (Logika.mjera(p) === 'posto' ? ' (' + Logika.trenutnoMjera(p, smjena, st) + '% u kanti)' : '')).join(', ')}
            <div className="sit" style={{ color: 'inherit', opacity: .85 }}>Provjeri u magacinu i dodaj kroz „+ DOPUNA ZALIHE".</div>
          </div>
        )}

        {Logika.zaDan(raspored, Logika.danUSedmici(Logika.danasSarajevo())).length > 0 && <DanasTrening raspored={raspored} />}

        {(dio.dnevne.length > 0 || paketi.length > 0) && (
          <div>
            <div className="grp">KARTE I ČLANARINE</div>
            <div className="grid">
              {dio.dnevne.map(p => {
                const kom = st.prodano(p.product_id);
                return (
                  <button key={p.product_id} data-tile={p.product_id} className={'tile karta' + (hit === p.product_id ? ' hit' : '')} onClick={() => prodaj(p)}>
                    {kom > 0 && <span className="badge">{kom}</span>}
                    <span className="ik">🎫</span>
                    <span className="nm">{p.naziv}</span>
                    <span className="bot"><span className="pr">{km(p.cijena)} KM</span><span className="st">1 tap</span></span>
                  </button>
                );
              })}
              {paketi.length > 0 && (
                <button className="tile karta zlatna" data-tile="clanarina" onClick={() => setSheet('clan')}>
                  {brojClanarina + brojTrenera > 0 && <span className="badge">{brojClanarina + brojTrenera}</span>}
                  <span className="ik">🏋️</span>
                  <span className="nm">Mjesečna karta{dio.treneri.length ? ' / trener' : ''}</span>
                  <span className="bot"><span className="pr">{clanarine.map(p => km(p.cijena).replace(',00', '')).join(' · ')}{dio.treneri.length ? ' + ' + dio.treneri.map(p => km(p.cijena).replace(',00', '')).join(' · ') : ''} KM</span></span>
                </button>
              )}
            </div>
          </div>
        )}

        {grupe.map(g => (
          <div key={g.ime}>
            <div className="grp">{g.ime.toUpperCase()}</div>
            <div className="grid">
              {g.stavke.map(p => {
                const kom = st.prodano(p.product_id);
                const mj = Logika.mjera(p);
                const ost = p.prati_zalihu && st.ocekivano.hasOwnProperty(p.product_id) ? st.ocekivano[p.product_id] : null;
                const nisko = mj !== 'kom' ? nestaloLista.indexOf(p) >= 0 : ost !== null && ost <= Math.max(2, p.minimum || 0);
                const opisM = mj !== 'kom' && smjena.pocetna.hasOwnProperty(p.product_id) ? Logika.opisMjere(p, Logika.trenutnoMjera(p, smjena, st)) : '';
                return (
                  <button key={p.product_id} data-tile={p.product_id}
                    className={'tile' + (hit === p.product_id ? ' hit' : '')} onClick={() => prodaj(p)}>
                    {kom > 0 && <span className="badge" key={kom}>{kom}</span>}
                    <span className="nm">{p.naziv}</span>
                    <span className="bot">
                      <span className="pr">{km(p.cijena)} KM</span>
                      {opisM && <span className={'st' + (nisko ? ' low' : '')}>{opisM}</span>}
                      {ost !== null && <span className={'st' + (nisko ? ' low' : '')}>{ost <= 0 && nestaloLista.indexOf(p) >= 0 ? 'NESTALO' : 'ima ' + ost}{p.jedinica && p.jedinica !== 'kom' ? ' ' + p.jedinica.slice(0, 4) + '.' : ''}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <button ref={radnjeRef} className="btn2" style={{ flex: 2 }} onClick={() => setSheet('dopuna')}>+ DOPUNA ZALIHE</button>
          <button className="btn2" style={{ flex: 1 }} onClick={() => setSheet('ispravka')}>Ispravka</button>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn2" style={{ flex: 1 }} onClick={() => setSheet('potrosnja')}>☕ Potrošnja osoblja</button>
          <button className="btn2" style={{ flex: 1 }} onClick={() => setSheet('uzeto')}>💶 Uzeto iz kase</button>
        </div>
        {(klijenti || []).length > 0 && <button className="btn2" data-testid="treninzi-klijenata" onClick={() => setSheet('klijenti')}>🏋️ Treninzi Kenanovih klijenata</button>}
        <button className="btn2 novo" onClick={() => setSheet('novi')}>＋ Novo piće / proizvod (nema na listi)</button>
        <button className="btn2" onClick={() => setSheet('napomena')}>✎ Napomena za vlasnika</button>
        <button className="linkbtn" onClick={onAdmin}>Vlasnik ›</button>
      </div>

      {zadnji && (
        <div className="undo" data-testid="undo" onClick={e => {
          // tap na traku (ne na dugme) = drugi brzi tap na pločicu ispod koji nije kucan
          if (!(e.target && e.target.closest && e.target.closest('button'))) Trag.zabiljezi('dupli_tap', { pid: zadnji.p.product_id, detalji: 'traka' });
        }}>
          <span>✓ {zadnji.p.naziv} +1{zadnji.n > 1 ? ' (×' + zadnji.n + ')' : ''}</span>
          <button onClick={ponisti}>PONIŠTI</button>
        </div>
      )}

      <div className="dock">
        <div>
          <div style={{ fontSize: 9.5, letterSpacing: 1.6, color: 'var(--dim)' }}>U KASI TREBA BITI</div>
          <div className="n" data-testid="promet"><AnimBroj v={st.kasaTreba} /><span className="u">KM</span></div>
          <div style={{ fontSize: 10.5, color: 'var(--dim)' }}>promet {km(st.promet)} · {st.kom} kom{st.uzeto ? ' · uzeto ' + km(st.uzeto) : ''}</div>
        </div>
        <button className="radnje" onClick={() => { radnjeRef.current.focus(); radnjeRef.current.scrollIntoView({block: 'center'}); }}>Radnje</button>
        <button onClick={() => setSheet('zavrsi')}>ZAVRŠI SMJENU</button>
      </div>

      {sheet === 'potrosnja' && <Potrosnja roba={proizvodi.filter(p => p.prati_zalihu && smjena.pocetna.hasOwnProperty(p.product_id))}
        osobe={osobe} st={st} smjena={smjena} zatvori={() => setSheet(null)}
        zapisi={(osoba, p, q) => { zapisi('POTROSNJA', p.product_id, q, '', null, { osoba }); vibriraj(10); }} />}

      {sheet === 'uzeto' && <UzetoIzKase osobe={osobe} kasaTreba={st.kasaTreba} zatvori={() => setSheet(null)}
        zapisi={(osoba, iznos, napomena, marke, euri) => {
          zapisi('KASA_IZLAZ', '', 0, napomena, null, { osoba, iznos, izlaz_km: marke, izlaz_eur: euri });
          setSheet(null); pokaziToast('✓ Zapisano: ' + osoba + ' uzeo ' + km(iznos) + ' KM iz kase.', 'ok');
        }} />}

      {sheet === 'novi' && <NoviProizvod proizvodi={proizvodi} radnik={smjena.radnik} shiftId={smjena.shift_id}
        zatvori={() => setSheet(null)} gotovo={(r, kol) => { akcija(); setSheet(null); onNovi(r, kol); }} />}

      {sheet === 'dopuna' && <Dopuna proizvodi={proizvodi.filter(p => p.prati_zalihu && smjena.pocetna.hasOwnProperty(p.product_id) && (Logika.mjera(p) !== 'ima' || Logika.trenutnoMjera(p, smjena, st) === 0))}
        noviProizvod={() => { akcija(); setSheet('novi'); }}
        zatvori={() => setSheet(null)}
        potvrdi={(p, kol) => {
          zapisi('RESTOCK', p.product_id, kol); setSheet(null);
          const m = Logika.mjera(p);
          pokaziToast(m === 'ima' ? '✓ ' + p.naziv + ': sada ima' : m === 'posto' ? '✓ ' + p.naziv + ': nova kanta (100%)' : '✓ Dopuna: ' + p.naziv + ' +' + kol, 'ok');
        }} />}

      {sheet === 'klijenti' && <TreninziKlijenata klijenti={klijenti || []} dogadjaji={smjena.dogadjaji || []} radnik={smjena.radnik} zatvori={() => setSheet(null)}
        zapisi={(klijent, napomena) => {
          zapisi('TRENING_KLIJENTA', '', 1, napomena || '', null, { osoba: klijent });
          vibriraj(15); pokaziToast('✓ Zapisan trening: ' + klijent, 'ok');
        }}
        ponisti={e => { zapisi('NAPOMENA', '', 0, 'Pogrešno zapisan trening klijenta: ' + e.osoba + ' (' + (e.vrijeme || '') + ')'); pokaziToast('Zapisano vlasniku da je trening greška.', 'ok'); }} />}

      {sheet === 'napomena' && <Napomena zatvori={() => setSheet(null)}
        posalji={t => { zapisi('NAPOMENA', '', 0, t); setSheet(null); pokaziToast('✓ Napomena zapisana. Vlasnik je vidi u izvještaju.', 'ok'); }} />}

      {sheet === 'ispravka' && <Ispravka proizvodi={obicni} st={st} zatvori={() => setSheet(null)}
        ponisti={p => { Trag.zabiljezi('ispravka', { pid: p.product_id }); zapisi('UNDO_SALE', p.product_id, 1, 'Ispravka'); vibriraj(10); }} />}

      {sheet === 'clan' && <Clanarina clanarine={dio.clanarine} trenerProizvodi={dio.treneri} treneri={treneri} clanovi={clanovi} zatvori={() => setSheet(null)}
        potvrdi={(clan, pk, trenerIme) => {
          const payload = { member_id: clan.member_id, ime: clan.ime, telefon: clan.telefon || '' };
          const azuriran = { ...clan };
          pk.stavke.forEach(st0 => {
            if (Logika.tip(st0.p) === 'trener') {
              zapisi('SALE', st0.p.product_id, 1, '', { ...payload, trener: trenerIme },
                st0.prilagodjena ? { cijena_override: String(st0.cijena), ukupno: st0.cijena } : undefined);
              azuriran.trener = trenerIme; azuriran.trener_do = st0.do;
            } else {
              zapisi('SALE', st0.p.product_id, 1, '', payload);
              azuriran.vrsta = st0.p.product_id; azuriran.istek = st0.do;
            }
          });
          delete azuriran.novi;
          setClanovi(clanovi.filter(c => c.member_id !== clan.member_id).concat([azuriran]));
          setSheet(null);
          pokaziToast('✓ ' + clan.ime + ': naplaćeno ' + km(pk.ukupno) + ' KM' + (azuriran.istek ? ', karta do ' + dT(azuriran.istek) : ''), 'ok');
          vibriraj(15);
        }} />}

      {sheet === 'zavrsi' && (
        <Sheet naslov="Završiti smjenu?" zatvori={() => setSheet(null)}>
          <div className="info">Ideš na završno brojanje robe i kase. Prodaja se poslije toga više ne kuca.</div>
          <button className="btn" onClick={() => { akcija(); setSheet(null); onZavrsi(); }}>Da, idem brojati</button>
          <button className="btn2" style={{ marginTop: 10 }} onClick={() => setSheet(null)}>Ne, nastavljam prodaju</button>
        </Sheet>
      )}
    </>
  );
}

/** Potrošnja osoblja/vlasnika: ko → tap na proizvod = 1 kom (ne ide u kasu, skida se sa zalihe). */
function Potrosnja({ roba, osobe, st, smjena, zatvori, zapisi }) {
  const [osoba, setOsoba] = useState(osobe[0] || '');
  const [hit, setHit] = useState(null);
  const moje = (st.potrosnjaOsobe && st.potrosnjaOsobe[osoba]) || {};
  const tap = (p, q) => {
    zapisi(osoba, p, q);
    setHit(p.product_id + q); setTimeout(() => setHit(null), 300);
  };
  return (
    <Sheet naslov="☕ Potrošnja osoblja / vlasnika" zatvori={zatvori}>
      <div className="sit" style={{ marginBottom: 10 }}>Ono što neko od vas popije ili uzme (protein, piće…) bez plaćanja. Ne ide u kasu, ali se skida sa zalihe — tako na kraju sve štima.</div>
      <div className="lab">NA ČIJI RAČUN?</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
        {osobe.map(o => <button key={o} data-osoba={o} className={'chip' + (osoba === o ? ' on' : '')} style={{ minWidth: 80 }} onClick={() => setOsoba(o)}>{o}</button>)}
      </div>
      <div className="lab">TAPNI ŠTA JE UZETO (1 TAP = 1 {(roba.length && roba.every(p => p.jedinica === roba[0].jedinica) ? roba[0].jedinica : 'KOM').toUpperCase()})</div>
      <div className="grid">
        {roba.map(p => {
          const n = moje[p.product_id] || 0;
          return (
            <button key={p.product_id} data-potrosnja={p.product_id} className={'tile mala' + (hit === p.product_id + 1 ? ' hit' : '')} disabled={!osoba} onClick={() => tap(p, 1)}>
              {n > 0 && <span className="badge" key={n}>{n}</span>}
              <span className="nm">{p.naziv}</span>
              <span className="bot"><span className="st">{st.ocekivano.hasOwnProperty(p.product_id) ? 'ima ' + st.ocekivano[p.product_id] : Logika.opisMjere(p, Logika.trenutnoMjera(p, smjena, st))}</span>
                {n > 0 && <span className="minus" role="button" onClick={e => { e.stopPropagation(); tap(p, -1); }}>−1</span>}</span>
            </button>
          );
        })}
      </div>
      <div className="lab" style={{ marginTop: 14 }}>U OVOJ SMJENI PO RAČUNU</div>
      <div className="kolone" data-testid="racuni">
        {['Edin', 'Kenan'].concat(Object.keys(st.potrosnjaOsobe || {}).filter(o => o !== 'Edin' && o !== 'Kenan')).map(o => {
          const m = (st.potrosnjaOsobe && st.potrosnjaOsobe[o]) || {};
          const stavke = Object.keys(m).filter(k => m[k] !== 0);
          const ime = pid => { const p = roba.find(x => x.product_id === pid); return p ? p.naziv : pid; };
          return (
            <div key={o} className={'kol' + (o === osoba ? ' on' : '')} data-racun={o}>
              <div className="kh">{o}<span>{stavke.reduce((a, k) => a + m[k], 0)}</span></div>
              {!stavke.length && <div className="sit">—</div>}
              {stavke.map(k => <div key={k} className="ln" style={{ padding: '3px 0', fontSize: 13 }}><span>{ime(k)}</span><b>{m[k]}</b></div>)}
            </div>
          );
        })}
      </div>
      <button className="btn" style={{ marginTop: 10 }} onClick={zatvori}>Gotovo</button>
    </Sheet>
  );
}

/** Treninzi Kenanovih klijenata: Edin svaki odrađeni trening zapiše jednim tapom (ne ide u kasu, samo evidencija). */
function TreninziKlijenata({ klijenti, dogadjaji, radnik, zatvori, zapisi, ponisti }) {
  const [potvrda, setPotvrda] = useState(null);
  const danas = dogadjaji.filter(e => e.tip === 'TRENING_KLIJENTA');
  const greske = dogadjaji.filter(e => e.tip === 'NAPOMENA' && /^Pogrešno zapisan trening klijenta/.test(e.napomena || ''));
  const broj = k => danas.filter(e => e.osoba === k).length;
  return (
    <Sheet naslov="🏋️ Treninzi Kenanovih klijenata" zatvori={zatvori}>
      <div className="sit" style={{ marginBottom: 10 }}>Kad zamijeniš Kenana i odradiš trening s nekim od njegovih klijenata, tapni ime. Upisuje se vrijeme i ko je trenirao ({radnik}). Ne ide u kasu.</div>
      {klijenti.map(k => (
        <button key={k} className="btn2" data-klijent={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', textAlign: 'left' }}
          onClick={() => setPotvrda(k)}>
          <span style={{ fontSize: 16, fontWeight: 600 }}>{k}</span>
          <span className="sit" style={{ marginTop: 0 }}>{broj(k) ? '✓ ' + broj(k) + '× u ovoj smjeni' : 'tapni kad odradiš trening'}</span>
        </button>
      ))}
      {potvrda && (
        <div className="card" style={{ borderColor: 'var(--gold)' }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Zapisati trening: {potvrda}?</div>
          <button className="btn" data-testid="trening-potvrdi" onClick={() => { zapisi(potvrda); setPotvrda(null); }}>DA, ODRADIO SAM TRENING</button>
          <button className="btn2" onClick={() => setPotvrda(null)}>Odustani</button>
        </div>
      )}
      {danas.length > 0 && <>
        <div className="lab" style={{ marginTop: 14 }}>ZAPISANO U OVOJ SMJENI</div>
        <div className="card">
          {danas.map(e => {
            const v = e.timestamp ? String(e.timestamp).slice(11, 16) : new Date(e.klijent_ms || Date.now()).toTimeString().slice(0, 5);
            return <div className="ln" key={e.event_id}><span>{v} · {e.osoba}</span>
              <button className="chip" style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }} onClick={() => ponisti({ osoba: e.osoba, vrijeme: v })}>greška?</button></div>;
          })}
        </div>
        {greske.length > 0 && <div className="sit">Prijavljeno vlasniku kao greška: {greske.length}</div>}
      </>}
      <button className="btn" style={{ marginTop: 10 }} onClick={zatvori}>Gotovo</button>
    </Sheet>
  );
}

/** Novac uzet iz kase (vlasnik uzeo, plaćen račun…) — da se kasa na kraju poklopi. */
function UzetoIzKase({ osobe, kasaTreba, zatvori, zapisi }) {
  const [osoba, setOsoba] = useState(osobe[0] || '');
  const [iznos, setIznos] = useState('');
  const [nap, setNap] = useState('');
  const [euri, setEuri] = useState('');
  const [imaEure, setImaEure] = useState(false);
  const marke = Logika.iznosKase(iznos || 0);
  const eur = Logika.iznosKase(euri || 0);
  const n = marke === null || eur === null ? null : (Math.round(marke * 100) + Math.round(Math.round(eur * 100) * 195583 / 100000)) / 100;
  const ispravno = n > 0 && n <= 100000;
  return (
    <Sheet naslov="💶 Uzeto iz kase" zatvori={zatvori}>
      <div className="sit" style={{ marginBottom: 10 }}>Upiši svaki put kad neko uzme novac iz kase (vlasnik, plaćanje dostavljaču…). U kasi sada treba biti {km(kasaTreba)} KM.</div>
      <div className="lab">KOLIKO (KM)</div>
      <input className="inp" data-testid="uzeto-iznos" aria-label="Iznos uzet iz kase u KM" inputMode="decimal" autoFocus value={iznos} placeholder="0,00" style={{ fontSize: 26, fontWeight: 700, textAlign: 'center' }}
        onChange={e => setIznos(e.target.value)} />
      {imaEure ? <label className="lab" style={{display: 'block', marginTop: 12}}>DODATNO U EURIMA (€)
        <input className="inp" data-testid="uzeto-eur" inputMode="decimal" value={euri} placeholder="0,00" onChange={e => setEuri(e.target.value)} />
      </label> : <button className="linkbtn" onClick={() => setImaEure(true)}>＋ Dodaj eure</button>}
      {imaEure && <div className="sit">1 € = 1,95583 KM{ispravno ? ' · Ukupno ' + km(n) + ' KM' : ''}</div>}
      {(iznos || euri) && !ispravno && <div className="err" role="alert">Upiši pozitivan iznos do 100.000 KM, s najviše dvije decimale.</div>}
      <div className="lab" style={{ marginTop: 12 }}>KO JE UZEO</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {osobe.map(o => <button key={o} className={'chip' + (osoba === o ? ' on' : '')} style={{ minWidth: 80 }} onClick={() => setOsoba(o)}>{o}</button>)}
      </div>
      <div className="lab" style={{ marginTop: 12 }}>ZAŠTO (NIJE OBAVEZNO)</div>
      <input className="inp" value={nap} maxLength={120} placeholder="npr. plaćena dostava pića" onChange={e => setNap(e.target.value)} />
      <button className="btn" style={{ marginTop: 14 }} disabled={!ispravno || !osoba} onClick={() => zapisi(osoba, n, nap.trim(), marke, eur)}>
        {ispravno ? 'Zapiši: ' + osoba + ' uzeo ' + km(n) + ' KM' : 'Upiši iznos'}
      </button>
    </Sheet>
  );
}

/** Broj koji "teče" do nove vrijednosti (animacija). */
function AnimBroj({ v }) {
  const [prikaz, setPrikaz] = useState(v);
  const od = useRef(v);
  useEffect(() => {
    const start = od.current, cilj = v;
    if (start === cilj) return;
    let raf, t0 = null;
    const korak = t => {
      if (t0 === null) t0 = t;
      const k = Math.min(1, (t - t0) / 380);
      const e = 1 - Math.pow(1 - k, 3);
      setPrikaz(start + (cilj - start) * e);
      if (k < 1) raf = requestAnimationFrame(korak); else od.current = cilj;
    };
    raf = requestAnimationFrame(korak);
    return () => { cancelAnimationFrame(raf); od.current = cilj; setPrikaz(cilj); };
  }, [v]);
  return <span className="animbroj">{km(prikaz)}</span>;
}

/** Animirana kvačica (sve se poklapa). */
function Kvacica({ v }) {
  const n = v || 64;
  return (
    <svg className="kvacica" width={n} height={n} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="none" stroke="var(--green)" strokeWidth="3" />
      <path d="M19 33 L28 42 L46 23" fill="none" stroke="var(--green)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Radnik dodaje novi proizvod (samo novi — postojeće cijene mijenja vlasnik). */
function NoviProizvod({ proizvodi, radnik, shiftId, zatvori, gotovo }) {
  const [naziv, setNaziv] = useState('');
  const [tip, setTip] = useState('roba');
  const kategorije = [];
  proizvodi.filter(p => Logika.tip(p) === 'roba').forEach(p => { if (kategorije.indexOf(p.kategorija) < 0) kategorije.push(p.kategorija); });
  const [kat, setKat] = useState(kategorije[0] || 'Ostalo');
  const [novaKat, setNovaKat] = useState(false);
  const [cijena, setCijena] = useState('');
  const [kol, setKol] = useState('');
  const [radi, setRadi] = useState(false);
  const [gr, setGr] = useState('');
  const c = Number(String(cijena).replace(',', '.'));
  const k = Number(kol) || 0;
  const posalji = async () => {
    setRadi(true); setGr('');
    try {
      const r = await api('addProductRadnik', { naziv: naziv.trim(), kategorija: tip === 'usluga' ? 'Usluge' : kat, cijena: c, tip, radnik, shift_id: shiftId || '' });
      gotovo(r, tip === 'roba' && shiftId ? k : 0);
    } catch (e) { setGr(e.mreza ? 'Za dodavanje novog proizvoda treba internet. Pokušaj ponovo.' : e.message); }
    finally { setRadi(false); }
  };
  return (
    <Sheet naslov="Novi proizvod" zatvori={zatvori}>
      <div className="lab">ŠTA JE?</div>
      <div className="two">
        <button className={'chip' + (tip === 'roba' ? ' on' : '')} style={{ flex: 1 }} onClick={() => setTip('roba')}>🥤 Piće / roba<div className="sit">broji se</div></button>
        <button className={'chip' + (tip === 'usluga' ? ' on' : '')} style={{ flex: 1 }} onClick={() => setTip('usluga')}>🧾 Usluga<div className="sit">ne broji se</div></button>
      </div>
      <div className="lab" style={{ marginTop: 14 }}>NAZIV</div>
      <input className="inp" data-testid="novi-naziv" autoFocus maxLength={60} value={naziv} onChange={e => setNaziv(e.target.value)} placeholder={tip === 'roba' ? 'npr. Monster Mango' : 'npr. Ormarić najam'} />
      {tip === 'roba' && <>
        <div className="lab" style={{ marginTop: 14 }}>GDJE SPADA</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {kategorije.map(x => <button key={x} className={'chip' + (!novaKat && kat === x ? ' on' : '')} onClick={() => { setNovaKat(false); setKat(x); }}>{x}</button>)}
          <button className={'chip' + (novaKat ? ' on' : '')} onClick={() => { setNovaKat(true); setKat(''); }}>+ drugo</button>
        </div>
        {novaKat && <input className="inp" style={{ marginTop: 8 }} placeholder="npr. Grickalice" value={kat} onChange={e => setKat(e.target.value)} />}
      </>}
      <div className="lab" style={{ marginTop: 14 }}>CIJENA ZA KUPCA (KM)</div>
      <input className="inp" data-testid="novi-cijena" inputMode="decimal" value={cijena} placeholder="0,00" onChange={e => setCijena(e.target.value.replace(/[^\d.,]/g, '').slice(0, 7))} />
      {tip === 'roba' && shiftId && <>
        <div className="lab" style={{ marginTop: 14 }}>KOLIKO KOMADA STAVLJAŠ SADA?</div>
        <input className="inp" data-testid="novi-kol" inputMode="numeric" value={kol} placeholder="0" onChange={e => setKol(e.target.value.replace(/\D/g, '').slice(0, 4))} />
      </>}
      <div className="sit" style={{ marginTop: 10 }}>Vlasnik dobija obavještenje i provjerava cijenu. Postojeće proizvode i cijene ovdje ne možeš mijenjati.</div>
      {gr && <div className="err" style={{ marginTop: 10 }}>{gr}</div>}
      <button className="btn" style={{ marginTop: 12 }} disabled={radi || naziv.trim().length < 2 || !(c > 0) || (tip === 'roba' && !String(kat).trim())} onClick={posalji}>
        {radi ? 'Dodajem…' : 'Dodaj' + (tip === 'roba' && shiftId && k > 0 ? ' (' + k + ' kom)' : '')}
      </button>
    </Sheet>
  );
}

function Dopuna({ proizvodi, zatvori, potvrdi, noviProizvod }) {
  const [p, setP] = useState(null);
  const [kol, setKol] = useState('');
  const n = Number(kol) || 0;
  return (
    <Sheet naslov={p ? 'Dopuna — ' + p.naziv : 'Šta si dopunio?'} zatvori={zatvori}>
      {!p ? (
        <div className="card0">
          {proizvodi.map(x => {
            const m = Logika.mjera(x);
            if (m !== 'kom') {
              return (
                <button key={x.product_id} className="listbtn" data-dopuna={x.product_id} onClick={() => potvrdi(x, 1)}>
                  <span>{x.naziv}</span><span className="sit" style={{ color: 'var(--gold)' }}>{m === 'ima' ? 'Stiglo — sada ima ✓' : 'Nova kanta (100%) ✓'}</span>
                </button>
              );
            }
            return (
              <button key={x.product_id} className="listbtn" data-dopuna={x.product_id} onClick={() => { setP(x); setKol(''); }}>
                <span>{x.naziv}</span><span className="sit">›</span>
              </button>
            );
          })}
          <button className="listbtn" style={{ color: 'var(--gold)' }} onClick={noviProizvod}>
            <span>＋ Novo piće koje nije na listi</span><span className="sit">›</span>
          </button>
        </div>
      ) : (
        <>
          <div className="sit" style={{ textAlign: 'center' }}>Koliko komada si stavio?</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, margin: '10px 0 14px' }}>
            <button className="cbtn" style={{ width: 60, height: 60, borderRadius: '50%' }} onClick={() => setKol(String(Math.max(1, n - 1)))}>−</button>
            <input className="cin" data-testid="dopuna-kol" inputMode="numeric" pattern="[0-9]*" value={kol} placeholder="0"
              style={{ width: 110, height: 64, fontSize: 34, color: 'var(--gold)' }} autoFocus
              onChange={e => setKol(e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 4))} />
            <button className="cbtn" style={{ width: 60, height: 60, borderRadius: '50%' }} onClick={() => setKol(String(n + 1))}>+</button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {[6, 12, 24].map(x => (
              <button key={x} className={'chip' + (n === x ? ' on' : '')} style={{ flex: 1 }} onClick={() => setKol(String(x))}>{x}</button>
            ))}
          </div>
          {p.paket > 0 && (
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              {[1, 2, 3].map(k => (
                <button key={k} data-kanta={k} className={'chip' + (n === k * p.paket ? ' on' : '')} style={{ flex: 1 }} onClick={() => setKol(String(k * p.paket))}>{k} {(p.jedinica && p.jedinica !== 'kom') ? (k === 1 ? 'kanta' : 'kante') : (k === 1 ? 'paket' : 'paketa')} · {k * p.paket}</button>
              ))}
            </div>
          )}
          <button className="btn" style={{ marginTop: 14 }} disabled={n < 1} onClick={() => potvrdi(p, n)}>
            {n < 1 ? 'Upiši količinu' : 'Dodaj ' + n + ' ' + (p.jedinica && p.jedinica !== 'kom' ? p.jedinica : 'kom')}
          </button>
          <button className="btn2" style={{ marginTop: 10 }} onClick={() => setP(null)}>Nazad na listu</button>
        </>
      )}
    </Sheet>
  );
}

function Napomena({ zatvori, posalji }) {
  const [t, setT] = useState('');
  return (
    <Sheet naslov="Napomena za vlasnika" zatvori={zatvori}>
      <textarea className="inp" data-testid="napomena" autoFocus maxLength={500} value={t} onChange={e => setT(e.target.value)}
        placeholder="npr. Frižider ne hladi, nestalo čaša, član X dolazi sutra platiti…" style={{ minHeight: 120, resize: 'vertical' }} />
      <button className="btn" style={{ marginTop: 12 }} disabled={!t.trim()} onClick={() => posalji(t.trim())}>Zapiši napomenu</button>
    </Sheet>
  );
}

function Ispravka({ proizvodi, st, zatvori, ponisti }) {
  const prodani = proizvodi.filter(p => st.prodano(p.product_id) > 0);
  return (
    <Sheet naslov="Ispravka prodaje" zatvori={zatvori}>
      <div className="info" style={{ marginBottom: 12 }}>Ako si pogrešno kucao, skini višak ovdje (−1 po kliku). Ništa se ne briše — ispravka se bilježi.</div>
      {!prodani.length && <div className="info">Još ništa nije prodano.</div>}
      {prodani.length > 0 && (
        <div className="card0">
          {prodani.map(p => (
            <div className="row" key={p.product_id}>
              <div><div style={{ fontSize: 15.5 }}>{p.naziv}</div><div className="sit">prodano {st.prodano(p.product_id)}</div></div>
              <button className="chip" style={{ minWidth: 72, color: 'var(--red)', borderColor: 'rgba(229,84,75,.5)' }} onClick={() => ponisti(p)}>−1</button>
            </div>
          ))}
        </div>
      )}
      <button className="btn2" style={{ marginTop: 12 }} onClick={zatvori}>Gotovo</button>
    </Sheet>
  );
}

/* ═══════ ČLANARINA / PAKET (3 koraka: član → karta + trener → naplati) ═══════ */
function Clanarina({ clanarine, trenerProizvodi, treneri, clanovi, zatvori, potvrdi }) {
  const [korak, setKorak] = useState('clan');  // clan | novi | paket
  const [upit, setUpit] = useState('');
  const [clan, setClan] = useState(null);
  const [ime, setIme] = useState('');
  const [tel, setTel] = useState('');
  const [karta, setKarta] = useState(null);
  const [trener, setTrener] = useState(null);
  const [trenerIme, setTrenerIme] = useState('');
  const [trenerCijena, setTrenerCijena] = useState('');
  const danas = Logika.danasSarajevo();
  const brojUpita = /^[+\d\s()-]+$/.test(upit) ? upit.replace(/\D/g, '').slice(-4) : '';
  const lista = Logika.traziClanove(clanovi, brojUpita || upit).slice(0, 40);
  const pk = Logika.paket(karta, trener, trenerIme, clan, danas, trenerCijena);
  const listaTrenera = treneri && treneri.length ? treneri : ['Kenan', 'Edin'];

  const izaberi = c => {
    setClan(c); setTrener(null); setTrenerIme(c.trener || '');
    setKarta(clanarine.find(p => p.product_id === c.vrsta) || (clanarine.length === 1 ? clanarine[0] : null));
    setKorak('paket');
  };
  const naslov = korak === 'clan' ? 'Mjesečna karta — ko plaća?' : korak === 'novi' ? 'Novi član' : (clan && clan.ime);
  const stanjeClana = c => {
    if (!c.istek) return { t: 'nema karte', b: 'var(--dim)' };
    const dana = Math.round((Date.parse(c.istek) - Date.parse(danas)) / 86400000);
    return dana < 0 ? { t: 'istekla ' + dT(c.istek), b: 'var(--red)' } : { t: 'do ' + dT(c.istek), b: dana <= 5 ? 'var(--gold)' : 'var(--green)' };
  };

  return (
    <Sheet naslov={naslov} zatvori={zatvori}>
      {korak === 'clan' && (
        <>
          <input className="inp" placeholder="Ime ili zadnje 4 cifre telefona…" value={upit} onChange={e => setUpit(e.target.value)} />
          <button className="btn" style={{ marginTop: 10 }} onClick={() => { setIme(upit.trim()); setKorak('novi'); }}>+ Novi član</button>
          <div className="card0" style={{ marginTop: 12 }}>
            {!lista.length && <div className="info" style={{ border: 'none' }}>{upit ? 'Nema takvog člana. Klikni „Novi član".' : 'Još nema upisanih članova.'}</div>}
            {lista.map(c => {
              const sc = stanjeClana(c);
              return (
                <button key={c.member_id} className="listbtn" onClick={() => izaberi(c)}>
                  <span>{c.ime}<div className="sit">{c.telefon}{c.trener_do && c.trener_do >= danas ? ' · 🏋️ ' + c.trener : ''}</div></span>
                  <span className="sit" style={{ color: sc.b, textAlign: 'right' }}>{sc.t}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
      {korak === 'novi' && (
        <>
          <div className="lab">IME I PREZIME</div>
          <input className="inp" value={ime} autoFocus maxLength={80} onChange={e => setIme(e.target.value)} placeholder="npr. Amel Hodžić" />
          <div className="lab" style={{ marginTop: 14 }}>TELEFON</div>
          <input className="inp" value={tel} inputMode="tel" maxLength={40} onChange={e => setTel(e.target.value)} placeholder="06x xxx xxx" />
          <button className="btn" style={{ marginTop: 14 }} disabled={ime.trim().length < 2}
            onClick={() => izaberi({ member_id: Logika.uid('M'), ime: ime.trim(), telefon: tel.trim(), istek: '', trener: '', trener_do: '', novi: true })}>Dalje</button>
          <button className="btn2" style={{ marginTop: 10 }} onClick={() => setKorak('clan')}>Nazad</button>
        </>
      )}
      {korak === 'paket' && clan && (
        <>
          <div className="sit" style={{ marginBottom: 12 }}>
            {clan.novi ? 'Novi član' : 'Karta: ' + stanjeClana(clan).t}{clan.trener_do ? ' · trener ' + clan.trener + ' do ' + dT(clan.trener_do) : ''}
          </div>
          {clanarine.length > 0 && <>
            <div className="lab">KARTA</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {clanarine.map(p => {
                const on = karta && karta.product_id === p.product_id;
                return (
                  <button key={p.product_id} data-karta={p.product_id} className={'pick' + (on ? ' on' : '')}
                    style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 60 }}
                    onClick={() => setKarta(on ? null : p)}>
                    <span style={{ fontSize: 16 }}>{on ? '✓ ' : ''}{p.naziv}<div className="sit">važiće do {dT(Logika.produzenje(clan.istek, danas, p.clanarina_mjeseci).istek)}</div></span>
                    <span style={{ color: 'var(--gold)', fontSize: 17 }}>{km(p.cijena)}</span>
                  </button>
                );
              })}
            </div>
          </>}
          {trenerProizvodi.length > 0 && <>
            <div className="lab" style={{ marginTop: 16 }}>LIČNI TRENER (DODATNO)</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {trenerProizvodi.map(p => {
                const on = trener && trener.product_id === p.product_id;
                return (
                  <button key={p.product_id} data-trener-paket={p.product_id} className={'pick' + (on ? ' on' : '')}
                    style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 56 }}
                    onClick={() => { setTrener(on ? null : p); setTrenerCijena(on ? '' : String(p.cijena).replace('.', ',')); }}>
                    <span style={{ fontSize: 16 }}>{on ? '✓ ' : '+ '}{p.naziv}</span>
                    <span style={{ color: 'var(--gold)', fontSize: 17 }}>{km(p.cijena)}</span>
                  </button>
                );
              })}
            </div>
            {trener && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {listaTrenera.map(t => <button key={t} data-trener={t} className={'chip' + (trenerIme === t ? ' on' : '')} style={{ flex: 1, minWidth: 90 }} onClick={() => setTrenerIme(t)}>{t}</button>)}
              </div>
            )}
            {trener && (
              <div style={{ marginTop: 12 }}>
                <div className="lab">CIJENA TRENERA ZA OVOG ČLANA (KM) — MOŽEŠ PROMIJENITI</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input className="inp" data-testid="trener-cijena" inputMode="decimal" value={trenerCijena}
                    style={{ fontSize: 22, fontWeight: 700, textAlign: 'center' }}
                    onChange={e => setTrenerCijena(e.target.value.replace(/[^\d.,]/g, '').slice(0, 7))} />
                  {Logika.cijenaIzUnosa(trenerCijena) !== trener.cijena && <button className="chip" onClick={() => setTrenerCijena(String(trener.cijena).replace('.', ','))}>standardno {km(trener.cijena)}</button>}
                </div>
                {Logika.cijenaIzUnosa(trenerCijena) === null && <div className="sit" style={{ color: 'var(--red)', marginTop: 6 }}>Upiši ispravnu cijenu.</div>}
              </div>
            )}
          </>}
          {pk.stavke.length > 0 && (
            <div className="card racun" style={{ marginTop: 16 }}>
              {pk.stavke.map((x, i) => <div className="ln" key={i}><span>{x.tekst}<div className="sit">do {dT(x.do)}{x.prilagodjena ? ' · prilagođena cijena (standardno ' + km(x.standardna) + ')' : ''}</div></span><b>{km(x.cijena)} KM</b></div>)}
              <div className="ln" style={{ borderTop: '1px solid var(--line)', marginTop: 4, paddingTop: 10 }}>
                <span style={{ fontWeight: 600 }}>UKUPNO</span><b style={{ color: 'var(--gold)', fontSize: 22 }} data-testid="paket-ukupno">{km(pk.ukupno)} KM</b>
              </div>
            </div>
          )}
          <button className="btn" style={{ marginTop: 14 }} disabled={!pk.spreman} onClick={() => potvrdi(clan, pk, trener ? trenerIme : '')}>
            {!pk.stavke.length ? 'Izaberi kartu ili trenera' : trener && !trenerIme ? 'Izaberi trenera' : 'NAPLAĆENO ' + km(pk.ukupno) + ' KM'}
          </button>
          <button className="btn2" style={{ marginTop: 10 }} onClick={() => setKorak(clan.novi ? 'novi' : 'clan')}>Nazad</button>
        </>
      )}
    </Sheet>
  );
}

/* ═══════ 4. ZAVRŠNA INVENTURA + KASA ═══════ */
function Zavrsna({ smjena, proizvodi, razlozi, greska, radi, cekaju, nazad, onGotovo }) {
  const poId = {};
  proizvodi.forEach(p => { poId[p.product_id] = p; });
  const roba = Object.keys(smjena.pocetna).map(pid => poId[pid] || { product_id: pid, naziv: pid, kategorija: 'Ostalo', cijena: 0 });
  const [v, setV] = useNacrt('zavrsno:' + smjena.shift_id, {});
  const [korak, setKorak] = useState('brojanje');
  const [kasa, setKasa] = useNacrt('kasa:' + smjena.shift_id, '');
  const [provjereno, setProvjereno] = useState(false);
  const [razlog, setRazlog] = useState('');
  const [potvrda, setPotvrda] = useState(false);
  const [ponovo, setPonovo] = useState([]);   // proizvodi koje treba prebrojati ponovo (zamrznuto, ne mijenja se dok kuca)
  const [prva, setPrva] = useNacrt('prva:' + smjena.shift_id, null);
  const mjeri = useRef({ od: Date.now(), krug: 0, provjera: 0 });
  const fali = Logika.nedostaje(roba, v);
  const pr = Logika.provjeraZavrsnog(smjena, proizvodi, v, kasa);
  const kasaOk = pr.kasaRazlika !== null;
  const lista = (razlozi && razlozi.length) ? razlozi : ['Greška u kucanju', 'Gratis / poklon', 'Lom ili isteklo', 'Ne znam'];

  const imena = pids => pids.map(pid => (poId[pid] || { naziv: pid }).naziv).join(', ');
  const naKasu = () => {
    mjeri.current.krug += 1;
    Trag.zabiljezi('brojanje', { ekran: 'zavrsna', trajanje: Trag.sekundi(mjeri.current.od), broj: roba.length, detalji: { preskoceno: fali.length, krug: mjeri.current.krug } });
    setKorak('kasa'); setProvjereno(false); setPonovo([]); window.scrollTo(0, 0);
  };
  const naBrojanje = () => {
    if (provjereno && pr.razlikePid.length) Trag.zabiljezi('ponovo', { broj: pr.razlikePid.length, detalji: { pids: pr.razlikePid.slice(0, 8) } });
    mjeri.current.od = Date.now();
    setPonovo(provjereno ? pr.razlikePid.slice() : []); setKorak('brojanje'); setProvjereno(false); window.scrollTo(0, 0);
  };

  if (korak === 'brojanje') {
    return (
      <div className="wrap" style={{ paddingBottom: 32 }}>
        <div className="h1">Prebroji završno stanje</div>
        {ponovo.length > 0
          ? <div className="warn" data-testid="ponovo">Ne poklapa se: <b>{imena(ponovo)}</b>. Prebroji ponovo označene (crveno). Ako je bilo tačno, ostavi kako jeste.</div>
          : <div className="info">Prebroji ponovo <b style={{ color: 'var(--text)' }}>sve</b>. Čega nema — samo preskoči (računa se 0). Poslije toga upisuješ gotovinu iz kase.</div>}
        {Logika.grupisi(roba).map(g => (
          <div key={g.ime}>
            <div className="grp">{g.ime.toUpperCase()}</div>
            <div className="card0">
              {g.stavke.map(p => (
                <Brojac key={p.product_id} pid={p.product_id} naziv={p.naziv} mjera={Logika.mjera(p)} paket={(!p.jedinica || p.jedinica === 'kom') ? p.paket : 0} v={v[p.product_id]} oznaka={ponovo.indexOf(p.product_id) >= 0}
                  set={n => setV(s => ({ ...s, [p.product_id]: n }))} />
              ))}
            </div>
          </div>
        ))}
        <button className="btn" onClick={() => { if (fali.length) setPotvrda(true); else naKasu(); }}>DALJE — KASA</button>
        {fali.length > 0 && <div className="sit" data-testid="preskoceno-broj" style={{ textAlign: 'center', marginTop: -2, marginBottom: 6 }}>
          {fali.length === 1 ? '1 proizvod nije upisan' : fali.length + ' proizvoda nije upisano'} — računa se da ih nema (0)</div>}
        <button className="btn2" onClick={nazad}>Nazad na prodaju</button>
        {potvrda && <Preskoceno lista={fali} dugme="Tačno — DALJE NA KASU" zatvori={() => setPotvrda(false)}
          potvrdi={() => { setV(Logika.saNulama(roba, v)); setPotvrda(false); naKasu(); }} />}
      </div>
    );
  }

  return (
    <div className="wrap" style={{ paddingBottom: 32 }}>
      <div className="h1">Gotovina u kasi</div>
      <div className="info">Prebroji sav novac u kasi i upiši iznos.</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <input className="inp" data-testid="kasa" aria-label="Gotovina na kraju u KM" inputMode="decimal" value={kasa} placeholder="0,00"
          style={{ fontSize: 30, fontWeight: 700, textAlign: 'center', minHeight: 70 }}
          onChange={e => { setKasa(e.target.value); setProvjereno(false); setRazlog(''); }} />
        <span style={{ fontSize: 18, color: 'var(--dim)' }}>KM</span>
      </div>
      {kasa && !kasaOk && <div className="err" role="alert">Upiši iznos od 0 do 100.000 KM, s najviše dvije decimale.</div>}
      {!provjereno && (
        <button className="btn" disabled={!kasaOk} onClick={() => {
          mjeri.current.provjera += 1;
          Trag.zabiljezi('provjera', { broj: mjeri.current.provjera, detalji: { roba: pr.razlikeRobe, kasa: pr.kasaRazlika, pids: pr.razlikePid.slice(0, 8) } });
          setProvjereno(true); if (!prva) setPrva({ roba: { ...v }, kasa });
        }}>PROVJERI</button>
      )}
      {provjereno && kasaOk && (
        <>
          <div className="card">
            {(pr.kasaPocetna > 0 || pr.uzeto > 0) && <>
              <div className="ln"><span>Na početku smjene</span><b>{km(pr.kasaPocetna)} KM</b></div>
              <div className="ln"><span>+ Promet</span><b>{km(pr.promet)} KM</b></div>
              {pr.uzeto > 0 && <div className="ln"><span>− Uzeto iz kase</span><b>{km(pr.uzeto)} KM</b></div>}
            </>}
            <div className="ln"><span>Treba biti u kasi</span><b>{km(pr.kasaOcekivano)} KM</b></div>
            <div className="ln"><span>Upisao si</span><b>{km(Number(String(kasa).replace(',', '.')))} KM</b></div>
            <div className="ln" style={{ borderTop: '1px solid var(--line)', marginTop: 4, paddingTop: 9 }}>
              <span>Kasa</span>
              <b style={{ color: pr.kasaRazlika === 0 ? 'var(--green)' : 'var(--red)' }}>
                {pr.kasaRazlika === 0 ? '✓ poklapa se' : (pr.kasaRazlika > 0 ? 'višak +' : 'manjak ') + km(pr.kasaRazlika) + ' KM'}
              </b>
            </div>
            <div className="ln"><span>Roba</span>
              <b style={{ color: pr.razlikeRobe ? 'var(--red)' : 'var(--green)' }}>
                {pr.razlikeRobe ? '⚠ ' + pr.razlikeRobe + (pr.razlikeRobe === 1 ? ' proizvod se ne poklapa' : ' proizvoda se ne poklapa') : '✓ sve se poklapa'}
              </b>
            </div>
            {pr.razlikeRobe > 0 && <div className="sit" data-testid="razlike-imena" style={{ marginTop: 4, color: 'var(--text)' }}>{imena(pr.razlikePid)}</div>}
          </div>
          {pr.razlikeRobe > 0 && <button className="btn2" data-testid="prebroji-ponovo" onClick={naBrojanje}>↺ Prebroji ponovo: {imena(pr.razlikePid)}</button>}
          {pr.trebaRazlog && (
            <>
              <div className="warn">Nešto se ne poklapa. Ako nisi siguran, vrati se i prebroji robu ponovo. Ako je sve tačno, izaberi razlog:</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {lista.map(r => <button key={r} className={'chip' + (razlog === r ? ' on' : '')} onClick={() => setRazlog(r)}>{r}</button>)}
              </div>
            </>
          )}
          {cekaju > 0 && <div className="warn">⟳ {cekaju} promjena još čeka slanje. Biće poslane prije zatvaranja.</div>}
          {greska && <div className="err">{greska}</div>}
          <button className="btn" disabled={radi || (pr.trebaRazlog && !razlog)}
            onClick={() => {
              const b = {}; roba.forEach(p => { b[p.product_id] = Number(v[p.product_id]); });
              const isp = Logika.ispravke(prva, roba, v, kasa);
              Trag.zabiljezi('zavrseno', { broj: mjeri.current.provjera, detalji: { razlog: pr.trebaRazlog ? razlog : '', ispravke: isp ? isp.split(';').length : 0 } });
              onGotovo(b, String(kasa).replace(',', '.'), pr.trebaRazlog ? razlog : '', isp);
            }}>
            {radi ? 'Zatvaram smjenu…' : 'ZAVRŠI SMJENU'}
          </button>
        </>
      )}
      <button className="btn2" onClick={naBrojanje}>Nazad na brojanje robe</button>
    </div>
  );
}

/* ═══════ 5. IZVJEŠTAJ SMJENE ═══════ */
function DetaljRazlike({ s }) {
  return (
    <div className="card" style={{ borderColor: 'var(--red)' }}>
      <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>{s.naziv}</div>
      <div className="ln"><span>Početno</span><b>{s.pocetno}</b></div>
      <div className="ln"><span>Dopunjeno</span><b>{s.dopunjeno}</b></div>
      <div className="ln"><span>Prodano (klikovi)</span><b>{s.prodano_klik}</b></div>
      {s.potroseno ? <div className="ln"><span>Potrošilo osoblje</span><b>{s.potroseno}</b></div> : null}
      <div className="ln"><span>Očekivano završno</span><b>{s.ocekivano}</b></div>
      <div className="ln"><span>Stvarno završno</span><b>{s.stvarno}</b></div>
      <div className="ln"><span>Prodano po inventuri</span><b>{s.prodano_inventura}</b></div>
      <div className="ln" style={{ borderTop: '1px solid var(--line)', marginTop: 6, paddingTop: 9 }}>
        <span style={{ color: 'var(--red)' }}>Razlika</span>
        <b style={{ color: 'var(--red)' }} data-testid={'razlika-' + s.product_id}>{s.razlika_kom > 0 ? '+' : ''}{s.razlika_kom} kom{s.razlika_km !== undefined ? ' · ' + km(s.razlika_km) + ' KM' : ''}</b>
      </div>
      <div className="sit" style={{ marginTop: 8, lineHeight: 1.5 }}>
        {s.razlika_kom < 0
          ? 'Fali ' + Math.abs(s.razlika_kom) + ' kom. Vjerovatno prodaja koja nije kucana.'
          : 'Ima ' + s.razlika_kom + ' kom više. Provjeri je li dopuna evidentirana ili je prodaja kucana greškom.'}
      </div>
    </div>
  );
}

function Izvjestaj({ izv, onNovo, pokaziToast, uAdminu }) {
  const problemi = (izv.stavke || []).filter(s => s.razlika_kom);
  const ok = (izv.stavke || []).filter(s => s.razlika_kom === 0).length;
  const mjereStavke = (izv.stavke || []).filter(s => s.mjera);
  const tekst = Logika.tekstIzvjestaja(izv);
  const [pokaziTekst, setPokaziTekst] = useState(false);

  const kopiraj = async () => {
    const uspjeh = await kopirajTekst(tekst);
    if (uspjeh) pokaziToast('✓ Izvještaj kopiran. Zalijepi ga u Viber ili WhatsApp.', 'ok');
    else setPokaziTekst(true);
  };

  return (
    <div className="wrap" style={{ paddingBottom: 32 }}>
      {!uAdminu && !izv.bez_brojanja && problemi.length === 0 && !izv.kasa_razlika && (
        <div className="savrseno"><Kvacica v={72} /><div style={{ fontSize: 19, fontWeight: 700, marginTop: 10 }}>Sve se poklapa!</div><div className="sit">Roba i kasa su tačni. Odlična smjena 👏</div></div>
      )}
      <div className="card" style={{ borderColor: izv.status === 'OPEN' ? 'var(--gold)' : 'var(--green)' }}>
        <div className="lab" style={{ color: izv.status === 'OPEN' ? 'var(--gold)' : 'var(--green)' }}>{izv.status === 'OPEN' ? 'SMJENA U TOKU' : 'SMJENA ZAVRŠENA'}</div>
        <div style={{ fontSize: 21, fontWeight: 600 }}>{izv.radnik}</div>
        <div className="sit">{dT(izv.datum)} · {izv.pocetak}{izv.kraj ? ' — ' + izv.kraj : ''}{izv.trajanje_min !== null ? ' · ' + Logika.trajanje(izv.trajanje_min) : ''}</div>
      </div>

      <div className="two">
        <div className="box">
          <div className="lab">PRODANO</div>
          <div className="big">{izv.prodano_kom}<span style={{ fontSize: 12, color: 'var(--dim)', marginLeft: 4 }}>kom</span></div>
        </div>
        {!izv.ograniceno && <div className="box">
          <div className="lab">PROMET</div>
          <div className="big" style={{ color: 'var(--gold)' }} data-testid="izv-promet"><AnimBroj v={izv.promet} /><span style={{ fontSize: 12, color: 'var(--dim)', marginLeft: 4 }}>KM</span></div>
        </div>}
      </div>

      {izv.kasa_stvarno !== null && izv.kasa_stvarno !== undefined && (
        <div className="card" style={{ borderColor: izv.kasa_razlika ? 'var(--red)' : 'var(--line)' }}>
          <div className="lab">KASA</div>
          {(izv.kasa_pocetna > 0 || izv.uzeto_iz_kase > 0) && <>
            <div className="ln"><span>Na početku</span><b>{km(izv.kasa_pocetna)} KM</b></div>
            <div className="ln"><span>+ Promet</span><b>{km(izv.promet)} KM</b></div>
            {izv.uzeto_iz_kase > 0 && <div className="ln"><span>− Uzeto iz kase</span><b>{km(izv.uzeto_iz_kase)} KM</b></div>}
          </>}
          <div className="ln"><span>Treba biti</span><b>{km(izv.kasa_ocekivano)} KM</b></div>
          <div className="ln"><span>U kasi</span><b>{km(izv.kasa_stvarno)} KM</b></div>
          <div className="ln"><span>Razlika</span><b data-testid="kasa-razlika" style={{ color: izv.kasa_razlika ? 'var(--red)' : 'var(--green)' }}>{izv.kasa_razlika ? km(izv.kasa_razlika) + ' KM' : '✓ 0,00 KM'}</b></div>
        </div>
      )}

      <div className="card">
        <div className="lab">INVENTURA</div>
        {izv.bez_brojanja ? <div style={{ fontSize: 14, color: 'var(--gold)' }}>Nije prebrojano (zatvorio vlasnik).</div> : <>
          <div style={{ fontSize: 15, color: 'var(--green)' }} data-testid="poklapa">✓ {ok} {ok === 1 ? 'proizvod se poklapa' : 'proizvoda se poklapa'}</div>
          {problemi.length > 0 && (
            <div style={{ fontSize: 15, color: 'var(--red)', marginTop: 5 }} data-testid="razlike">
              ⚠ {problemi.length} {problemi.length === 1 ? 'proizvod ima razliku' : 'proizvoda imaju razliku'} · {km(izv.vrijednost_razlike)} KM
            </div>
          )}
        </>}
        {izv.kasa_razlog && <div className="sit" style={{ marginTop: 8 }}>Razlog: {izv.kasa_razlog}</div>}
      </div>

      {(izv.upozorenja || []).map((u, i) => <div className="warn" key={i}>⚠ {u}</div>)}
      {problemi.map(s => <DetaljRazlike key={s.product_id} s={s} />)}

      {mjereStavke.length > 0 && (
        <div className="card">
          <div className="lab">PROTEIN I KREATIN</div>
          {mjereStavke.map(s => (
            <div className="ln" key={s.product_id}><span>{s.naziv}<div className="sit">prodano {s.prodano_klik}{s.potroseno ? ' · osoblje ' + s.potroseno : ''}</div></span>
              <b style={{ color: s.mjera === 'ima' && s.stvarno === 0 ? 'var(--red)' : 'var(--text)' }}>
                {s.mjera === 'ima' ? (s.stvarno === null ? (s.pocetno > 0 ? 'ima' : 'nema') : s.stvarno > 0 ? '✓ ima' : '✕ nema') : s.pocetno + '% → ' + (s.stvarno === null ? '?' : s.stvarno + '%')}
              </b></div>
          ))}
        </div>
      )}

      {izv.usluge && izv.usluge.length > 0 && (
        <div className="card">
          <div className="lab">KARTE, ČLANARINE I USLUGE</div>
          {izv.usluge.map(u => <div className="ln" key={u.product_id}><span>{u.naziv}</span><b>{u.kom} kom · {km(u.km)} KM</b></div>)}
        </div>
      )}

      {((izv.potrosnja || []).length > 0 || (izv.kasa_izlazi || []).length > 0) && (
        <div className="card">
          <div className="lab">OSOBLJE I VLASNICI</div>
          {(izv.potrosnja || []).map((x, i) => <div className="ln" key={'p' + i}><span>☕ {x.osoba} — {x.naziv}</span><b>{x.kom} kom <span className="sit">({km(x.nabavna)} KM nab.)</span></b></div>)}
          {(izv.kasa_izlazi || []).map((x, i) => <div className="ln" key={'k' + i}><span>💶 {x.osoba} uzeo iz kase{x.napomena ? ' — ' + x.napomena : ''}<div className="sit">{x.vrijeme}</div></span><b>{km(x.iznos)} KM</b></div>)}
        </div>
      )}

      {izv.treninzi_klijenata && izv.treninzi_klijenata.length > 0 && (
        <>
          <div className="grp">TRENINZI KENANOVIH KLIJENATA</div>
          <div className="card" data-testid="izv-treninzi">
            {izv.treninzi_klijenata.map((t, i) => <div className="ln" key={i} style={{ justifyContent: 'flex-start' }}><span className="sit" style={{ marginTop: 0, minWidth: 44 }}>{t.vrijeme}</span><span>{t.klijent}</span></div>)}
          </div>
        </>
      )}
      {izv.napomene && izv.napomene.length > 0 && (
        <div className="card">
          <div className="lab">NAPOMENE RADNIKA</div>
          {izv.napomene.map((n, i) => <div className="ln" key={i} style={{ justifyContent: 'flex-start' }}><span className="sit" style={{ marginTop: 0, minWidth: 44 }}>{n.vrijeme}</span><span>{n.tekst}</span></div>)}
        </div>
      )}

      {!izv.ograniceno && <button className="btn2" onClick={kopiraj}>Kopiraj izvještaj (Viber / WhatsApp)</button>}
      {pokaziTekst && <textarea className="inp" readOnly value={tekst} style={{ minHeight: 180, fontSize: 13 }} onFocus={e => e.target.select()} />}
      {!uAdminu && <button className="btn" onClick={onNovo}>Gotovo</button>}
    </div>
  );
}

/* ═══════ 6. VLASNIK ═══════ */
function Admin({ nazad, pokaziToast }) {
  const [pin, setPin] = useState(() => { try { return sessionStorage.getItem('adin_pin') || ''; } catch (e) { return ''; } });
  const [unos, setUnos] = useState('');
  const [ulogovan, setUlogovan] = useState(false);
  const [greska, setGreska] = useState('');
  const [tab, setTab] = useState('danas');
  const [d, setD] = useState(null);
  const [radi, setRadi] = useState(false);
  const [modal, setModal] = useState(false);
  const modalPokazan = useRef(false);

  const ucitaj = useCallback(async (p) => {
    setRadi(true); setGreska('');
    try {
      const r = await api('getAdminData', p);
      setD(r); setUlogovan(true); setPin(p);
      // Kenan: odmah pri ulasku upozorenje na greške (minus robe/para) — jednom po prijavi
      if (!modalPokazan.current) {
        modalPokazan.current = true;
        if (r.ja === 'Kenan' && (r.greske || []).some(g => !g.pregledano)) { setModal(true); vibriraj([20, 60, 20]); }
      }
      try { sessionStorage.setItem('adin_pin', p); } catch (e) { /* */ }
    } catch (e) {
      if (e.code === 'PIN') { setUlogovan(false); try { sessionStorage.removeItem('adin_pin'); } catch (x) { /* */ } }
      setGreska(e.message);
    } finally { setRadi(false); }
  }, []);

  useEffect(() => { if (pin) ucitaj(pin); }, []); // eslint-disable-line

  const nepregledane = d ? (d.greske || []).filter(g => !g.pregledano).length : 0;
  const kenan = !!(d && d.ja === 'Kenan');
  const tabovi = kenan
    ? [['danas', 'Danas'], ['greske', 'Greške'], ['rad', 'Rad'], ['dani', 'Dani'], ['raspored', 'Raspored'], ['karte', 'Karte'], ['vrata', 'Vrata'], ['smjene', 'Smjene'], ['clanovi', 'Članovi'], ['zalihe', 'Zalihe'], ['proizvodi', 'Proizvodi'], ['mjesec', 'Mjesec'], ['postavke', 'Postavke']]
    : [['danas', 'Danas'], ['greske', 'Greške'], ['raspored', 'Raspored'], ['smjene', 'Smjene'], ['clanovi', 'Članovi'], ['zalihe', 'Zalihe'], ['postavke', 'Postavke']];

  if (!ulogovan) {
    return (
      <div className="wrap">
        <div className="h1">Vlasnik</div>
        <div className="lab">PIN</div>
        <input className="inp" type="password" inputMode="numeric" pattern="[0-9]*" autoFocus value={unos}
          style={{ fontSize: 26, letterSpacing: 8, textAlign: 'center' }}
          onChange={e => setUnos(e.target.value.replace(/\D/g, '').slice(0, 8))}
          onKeyDown={e => { if (e.key === 'Enter' && unos) ucitaj(unos); }} />
        {greska && <div className="err">{greska}</div>}
        <button className="btn" disabled={!unos || radi} onClick={() => ucitaj(unos)}>{radi ? 'Provjeravam…' : 'Uđi'}</button>
        <button className="btn2" onClick={nazad}>Nazad</button>
      </div>
    );
  }

  return (
    <div className="wrap">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div className="lab" style={{ marginBottom: 2 }}>DOBRO DOŠAO{d && d.ja ? ' · ' + d.ja.toUpperCase() : ''}</div>
          <div className="h1" style={{ fontSize: 21 }}>{d && d.ja ? d.ja : 'Vlasnik'}{d && d.ograniceno ? <span className="sit" style={{ fontSize: 12, marginLeft: 8 }}>evidencija i rad</span> : null}</div>
        </div>
        <button className="chip" onClick={() => ucitaj(pin)} disabled={radi}>{radi ? '…' : '↻ Osvježi'}</button>
      </div>
      <div className="tabs">
        {tabovi.map(([k, n]) =>
          <button key={k} data-tab={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{n}{k === 'greske' && nepregledane > 0 ? <span className="tbadge">{nepregledane}</span> : null}</button>)}
      </div>
      {greska && <div className="err">{greska}</div>}
      {d && tab === 'danas' && <AdminDanas d={d} pin={pin} osvjezi={() => ucitaj(pin)} pokaziToast={pokaziToast} />}
      {d && tab === 'greske' && <AdminGreske d={d} pin={pin} osvjezi={() => ucitaj(pin)} pokaziToast={pokaziToast} />}
      {d && kenan && tab === 'dani' && <AdminDani pin={pin} />}
      {d && kenan && tab === 'rad' && <AdminRad pin={pin} pokaziToast={pokaziToast} />}
      {d && tab === 'zalihe' && <AdminZalihe d={d} />}
      {d && kenan && tab === 'karte' && <AdminKarte d={d} />}
      {d && tab === 'raspored' && <AdminRaspored d={d} pin={pin} osvjezi={() => ucitaj(pin)} pokaziToast={pokaziToast} />}
      {d && tab === 'clanovi' && <AdminClanovi d={d} pin={pin} osvjezi={() => ucitaj(pin)} pokaziToast={pokaziToast} />}
      {d && kenan && tab === 'proizvodi' && <AdminProizvodi d={d} pin={pin} osvjezi={() => ucitaj(pin)} pokaziToast={pokaziToast} />}
      {d && kenan && tab === 'vrata' && <AdminVrata pin={pin} pokaziToast={pokaziToast} />}
      {d && tab === 'postavke' && <AdminPostavke d={d} osvjezi={() => ucitaj(pin)} pin={pin} setPin={p => { setPin(p); try { sessionStorage.setItem('adin_pin', p); } catch (e) { /* */ } }} pokaziToast={pokaziToast} />}
      {d && tab === 'smjene' && <AdminSmjene pin={pin} pokaziToast={pokaziToast} />}
      {d && kenan && tab === 'mjesec' && <AdminMjesec d={d} />}
      {modal && d && <GreskeModal greske={(d.greske || []).filter(g => !g.pregledano)} zatvori={() => setModal(false)}
        vidiSve={() => { setModal(false); setTab('greske'); }}
        pregledano={async ids => { try { await api('ackGreske', pin, ids); } catch (e) { /* */ } setModal(false); ucitaj(pin); }} />}
      <button className="btn2" style={{ marginTop: 10 }} onClick={() => { try { sessionStorage.removeItem('adin_pin'); } catch (e) { /* */ } nazad(); }}>Izađi iz pregleda</button>
    </div>
  );
}

function Broj({ lab, v, boja, sit }) {
  return (
    <div className="box">
      <div className="lab">{lab}</div>
      <div className="big" style={{ fontSize: 24, color: boja || 'var(--text)' }}>{v}</div>
      {sit && <div className="sit">{sit}</div>}
    </div>
  );
}

/** Kenan: potvrdi šta je tog dana upisano na njega (novac iz kase, pića) — ili napiši šta nije tačno. */
function PotvrdaUzetog({ dan, pin, osvjezi, pokaziToast }) {
  const [nije, setNije] = useState(false);
  const [nap, setNap] = useState('');
  const [radi, setRadi] = useState(false);
  const posalji = async (tacno) => {
    setRadi(true);
    try { await api('potvrdiUzeto', pin, dan.datum, tacno, nap); pokaziToast(tacno ? '✓ Potvrđeno za ' + dT(dan.datum) : 'Zapisano šta nije tačno', 'ok'); osvjezi(); }
    catch (e) { pokaziToast(e.message, 'err'); } finally { setRadi(false); }
  };
  return (
    <div className="card" data-testid="potvrda-uzetog" style={{ borderColor: 'var(--gold)' }}>
      <div className="lab" style={{ color: 'var(--gold)' }}>POTVRDI ŠTA SI UZEO · {dT(dan.datum)}</div>
      {dan.stavke.map((x, i) => (
        <div className="ln" key={i} style={{ alignItems: 'flex-start' }}>
          <span style={{ fontSize: 13.5 }}>{x.vrijeme} · {x.opis}{x.vrsta === 'napomena' ? <span className="sit"> (napomena, {x.radnik})</span> : null}</span>
          <b>{x.iznos !== null ? km(x.iznos) + ' KM' : ''}</b>
        </div>
      ))}
      {dan.kasa.map((k, i) => (
        <div className="ln" key={'k' + i}><span style={{ fontSize: 13.5 }}>Kasa između smjena {km(k.prije)} → {km(k.poslije)}</span><b style={{ color: 'var(--red)' }}>{k.razlika > 0 ? '+' : ''}{km(k.razlika)} KM</b></div>
      ))}
      {!nije ? (
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <button className="btn" data-testid="potvrdi-tacno" style={{ flex: 2, marginTop: 0 }} disabled={radi} onClick={() => posalji(true)}>✓ Sve je tačno</button>
          <button className="btn2" style={{ flex: 1, marginTop: 0 }} onClick={() => setNije(true)}>✗ Nije tačno</button>
        </div>
      ) : (
        <>
          <textarea className="inp" placeholder="Šta nije tačno? (npr. nisam uzeo 49 KM)" value={nap} onChange={e => setNap(e.target.value)} style={{ minHeight: 70, marginTop: 8 }} />
          <button className="btn" disabled={radi || !nap.trim()} onClick={() => posalji(false)}>Zapiši</button>
        </>
      )}
    </div>
  );
}

function AdminDanas({ d, pin, osvjezi, pokaziToast }) {
  const [zatvaranje, setZatvaranje] = useState(false);
  const [nap, setNap] = useState('');
  const [radi, setRadi] = useState(false);
  const [gr, setGr] = useState('');
  const o = d.otvorena;
  const zatvori = async () => {
    setRadi(true); setGr('');
    try { await api('adminCloseShift', pin, o.shift_id, nap); setZatvaranje(false); pokaziToast('✓ Smjena zatvorena.', 'ok'); osvjezi(); }
    catch (e) { setGr(e.message); } finally { setRadi(false); }
  };
  return (
    <>
      {(d.za_provjeru || []).length > 0 && <section className="card">
        <h2 style={{fontSize: 18}}>Unosi nakon zatvaranja smjene</h2>
        <p className="sit">Telefon je ove unose poslao nakon zatvaranja. Provjeri ih s radnikom. Označavanje služi samo za evidenciju pregleda.</p>
        {d.za_provjeru.map(r => <div className="reviewItem" key={r.event_id}>
          <strong>{r.opis}</strong>
          <div className="sit">{r.radnik} · {r.vrijeme} · smjena {r.shift_id}</div>
          <div>{r.kolicina ? r.kolicina + ' kom ' : ''}{r.iznos !== '' ? r.iznos + ' KM ' : ''}{r.detalji}</div>
          <button className="btn2" disabled={radi} onClick={async () => {
            setRadi(true);
            try { await api('oznaciPregledano', pin, r.event_id); await osvjezi(); }
            catch (e) { pokaziToast(e.message, 'err'); } finally { setRadi(false); }
          }}>Označi pregledano</button>
        </div>)}
      </section>}
      {(d.potvrde || []).map(x => <PotvrdaUzetog key={x.datum} dan={x} pin={pin} osvjezi={osvjezi} pokaziToast={pokaziToast} />)}
      {o ? (
        <div className={o.stara ? 'err' : 'card'} style={o.stara ? {} : { borderColor: 'var(--gold)' }}>
          <div className="lab" style={{ color: o.stara ? 'var(--red)' : 'var(--gold)' }}>{o.stara ? '⚠ SMJENA OTVORENA PREDUGO' : 'SMJENA U TOKU'}</div>
          <div style={{ fontSize: 17, fontWeight: 600, color: 'var(--text)' }}>{o.radnik} · od {o.od} ({dT(o.datum)})</div>
          <div className="sit">{o.sati} h · {o.kom} kom{o.promet !== undefined ? ' · promet ' + km(o.promet) + ' KM' : ''}</div>
          {o.kasa_treba !== undefined && <div style={{ marginTop: 6, color: 'var(--text)', fontSize: 14 }}>💶 U kasi sada treba biti <b style={{ color: 'var(--gold)' }}>{km(o.kasa_treba)} KM</b> <span className="sit">(početno {km(o.kasa_pocetna)}{o.uzeto_iz_kase ? ', uzeto ' + km(o.uzeto_iz_kase) : ''})</span></div>}
          {o.stara && <div style={{ marginTop: 8, color: 'var(--text)', fontSize: 13 }}>Vjerovatno je zaboravljeno zatvaranje. Najbolje je da radnik sam završi smjenu s brojanjem. Ako to nije moguće, zatvori je ovdje.</div>}
          {!zatvaranje && <button className="btn2" style={{ marginTop: 10 }} onClick={() => setZatvaranje(true)}>Zatvori bez brojanja…</button>}
          {zatvaranje && <>
            <input className="inp" style={{ marginTop: 10 }} placeholder="Napomena (obavezno)" value={nap} onChange={e => setNap(e.target.value)} />
            {gr && <div className="err" style={{ marginTop: 8 }}>{gr}</div>}
            <button className="btn red" disabled={!nap.trim() || radi} onClick={zatvori}>{radi ? 'Zatvaram…' : 'Zatvori smjenu'}</button>
          </>}
        </div>
      ) : <div className="info">Trenutno nema otvorene smjene.</div>}
      {d.ograniceno && <div className="info">Ovdje vidiš evidenciju i rad: smjene, zalihe, članove i raspored. Promet, zarada i statistika su samo za Kenana.</div>}
      {(d.greske || []).filter(g => !g.pregledano).length > 0 && (
        <div className="err">⚠ {(d.greske || []).filter(g => !g.pregledano).length} {(d.greske || []).filter(g => !g.pregledano).length === 1 ? 'greška za provjeru' : 'grešaka za provjeru'}. Otvori tab „Greške" i vidi gdje i kako provjeriti.</div>
      )}
      {!d.ograniceno && <div className="two">
        <Broj lab="PROMET DANAS" v={km(d.danas.promet)} boja="var(--gold)" sit={d.danas.kom + ' kom'} />
        <Broj lab="PROFIT DANAS" v={km(d.danas.profit)} boja="var(--green)" />
      </div>}
      {!d.ograniceno && <div className="two">
        <Broj lab="PROFIT OVE SEDMICE" v={km(d.sedmica.profit)} sit={'promet ' + km(d.sedmica.promet) + ' KM'} />
        <Broj lab="ZADNJIH 7 DANA" v={km(d.d7.promet)} sit="promet KM" />
      </div>}
      {!d.ograniceno && <div className="card" style={{ borderColor: 'var(--gold)' }}>
        <div className="lab">PLATA RADNIKA ({Math.round(d.plata.udio * 100)}% SEDMIČNOG PROFITA)</div>
        <div className="ln"><span>Za prošlu sedmicu ({dT(d.periodi.proslaOd)}–{dT(d.periodi.proslaDo)}) — isplata u ponedjeljak</span><b style={{ color: 'var(--gold)', fontSize: 18 }}>{km(d.plata.prosla)} KM</b></div>
        <div className="ln"><span>Ova sedmica do sada</span><b>{km(d.plata.ova_do_sada)} KM</b></div>
        <div className="sit">Profit prošle sedmice: {km(d.prosla.profit)} KM (promet {km(d.prosla.promet)} KM)</div>
      </div>}
      {(d.clanovi.istice.length > 0 || d.clanovi.istekli.length > 0) && (
        <div className="warn">Članarine: {d.clanovi.istice.length} ističe u narednih 5 dana, {d.clanovi.istekli.length} isteklo. Vidi tab „Članovi".</div>
      )}
      {!d.ograniceno && <AdminOsoblje d={d} />}
      {(d.proizvodi || []).some(p => p.dodao) && <div className="warn">★ Radnik je dodao novi proizvod: {(d.proizvodi || []).filter(p => p.dodao).map(p => p.naziv).join(', ')}. Provjeri cijenu i upiši nabavnu u tabu „Proizvodi".</div>}
      {d.zalihe.some(z => z.nestalo) && <div className="err">NESTALO u ovoj smjeni: {d.zalihe.filter(z => z.nestalo).map(z => z.naziv).join(', ')}</div>}
      {d.zalihe.some(z => z.nisko && !z.nestalo) && <div className="warn">Nisko na zalihi: {d.zalihe.filter(z => z.nisko && !z.nestalo).map(z => z.naziv + ' (' + z.kolicina + (z.jedinica && z.jedinica !== 'kom' ? ' ' + z.jedinica : '') + ')').join(', ')}</div>}
    </>
  );
}

/* ═══════ DETEKTOR GREŠAKA ═══════ */
function GreskaKartica({ g, pregledano, mala }) {
  return (
    <div className="card greska" data-greska={g.vrsta} style={{ borderColor: g.ozbiljnost === 'kriticno' ? 'var(--red)' : 'rgba(232,163,61,.55)', opacity: g.pregledano ? .6 : 1 }}>
      <div style={{ fontSize: 15.5, fontWeight: 700, color: g.ozbiljnost === 'kriticno' ? 'var(--red)' : 'var(--gold)' }}>{g.ozbiljnost === 'kriticno' ? '⛔ ' : '⚠ '}{g.naslov}</div>
      <div className="lab" style={{ margin: '10px 0 3px' }}>GDJE</div>
      <div style={{ fontSize: 14 }}>{g.gdje}</div>
      <div className="lab" style={{ margin: '10px 0 3px' }}>KAKO PROVJERITI</div>
      <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--text)' }}>{g.kako}</div>
      {pregledano && !g.pregledano && <button className="btn2" style={{ marginTop: 10 }} onClick={() => pregledano(g)}>✓ Pregledao sam</button>}
    </div>
  );
}

/** Odmah pri prijavi vlasnika Kenana: šta ne štima, gdje i kako provjeriti. */
function GreskeModal({ greske, zatvori, vidiSve, pregledano }) {
  const prvi = greske.slice(0, 3);
  return (
    <Sheet naslov="⚠ Kenane, pronađene su greške" zatvori={zatvori}>
      <div className="sit" style={{ marginBottom: 10 }}>{greske.length} {greske.length === 1 ? 'stvar ne štima' : 'stvari ne štima'}. Evo prvih {prvi.length} (gdje je i kako provjeriti):</div>
      {prvi.map(g => <GreskaKartica key={g.id} g={g} />)}
      {greske.length > prvi.length && <div className="sit" style={{ textAlign: 'center', margin: '6px 0' }}>… i još {greske.length - prvi.length}</div>}
      <button className="btn" onClick={vidiSve}>Vidi sve greške</button>
      <button className="btn2" style={{ marginTop: 10 }} onClick={() => pregledano(greske.map(g => g.id))}>Sve sam pregledao</button>
      <button className="linkbtn" style={{ width: '100%' }} onClick={zatvori}>Podsjeti me kasnije</button>
    </Sheet>
  );
}

function AdminGreske({ d, pin, osvjezi, pokaziToast }) {
  const sve = d.greske || [];
  const nove = sve.filter(g => !g.pregledano), stare = sve.filter(g => g.pregledano);
  const [radi, setRadi] = useState(false);
  const potvrdi = async ids => {
    setRadi(true);
    try { await api('ackGreske', pin, ids); pokaziToast('✓ Označeno kao pregledano.', 'ok'); osvjezi(); } catch (e) { pokaziToast(e.message, 'err'); } finally { setRadi(false); }
  };
  return (
    <>
      <div className="info">Detektor traži <b style={{ color: 'var(--text)' }}>minus robe</b> (manjak, ili više prodano nego što je bilo) i <b style={{ color: 'var(--text)' }}>minus para</b> (manjak u kasi), u smjeni koja je u toku i u smjenama zadnjih 30 dana. Uz svaku grešku piše gdje je i kako provjeriti.</div>
      {!nove.length && <div className="good" data-testid="nema-gresaka">✓ Nema neprovjerenih grešaka. Sve štima.</div>}
      {nove.map(g => <GreskaKartica key={g.id} g={g} pregledano={g1 => potvrdi([g1.id])} />)}
      {nove.length > 1 && <button className="btn2" disabled={radi} onClick={() => potvrdi(nove.map(g => g.id))}>✓ Sve sam pregledao</button>}
      {stare.length > 0 && <>
        <div className="grp">VEĆ PREGLEDANO ({stare.length})</div>
        {stare.map(g => <GreskaKartica key={g.id} g={g} />)}
      </>}
    </>
  );
}

/* ═══════ STATISTIKA PO DANIMA (Kenan) ═══════ */
const DAN_KRATKO = { pon: 'pon', uto: 'uto', sri: 'sri', cet: 'čet', pet: 'pet', sub: 'sub', ned: 'ned' };

/* ═══════ VLASNIK: ANALIZA RADA — gdje radnik zapinje, griješi ili ga nešto muči ═══════ */
function AdminRad({ pin, pokaziToast }) {
  const [dana, setDana] = useState(14);
  const [a, setA] = useState(null);
  const [greska, setGreska] = useState('');
  const [radi, setRadi] = useState(false);
  const [tekst, setTekst] = useState('');
  useEffect(() => {
    let ziv = true;
    setRadi(true); setGreska(''); setTekst('');
    api('getAnalizaRada', pin, dana)
      .then(r => { if (ziv) setA(r); })
      .catch(e => { if (ziv) setGreska(e.message); })
      .finally(() => { if (ziv) setRadi(false); });
    return () => { ziv = false; };
  }, [pin, dana]);
  const boja = { visoka: 'var(--red)', srednja: 'var(--gold)', niska: 'var(--dim)' };
  const kopiraj = async () => {
    const t = Logika.tekstAnalize(a);
    if (await kopirajTekst(t)) pokaziToast('✓ Kopirano. Zalijepi u razgovor s Claudeom i napiši „predloži popravke".', 'ok');
    else setTekst(t);
  };
  const b = a && a.brojanje;
  const min = x => (x === null || x === undefined ? '—' : String(x).replace('.', ',') + ' min');
  return (
    <div>
      <div className="info">Telefon tiho bilježi gdje radnik zapinje: poništavanja, dupli tapovi, koliko traje brojanje, prozori zatvoreni bez unosa, poruke o greškama i rad bez interneta. Ovdje su uvidi s prijedlozima popravki.</div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        {[7, 14, 30].map(n => <button key={n} className={'chip' + (dana === n ? ' on' : '')} data-dana={n} onClick={() => setDana(n)}>{n} dana</button>)}
      </div>
      {greska && <div className="err">{greska}</div>}
      {radi && !a && <div className="sit">Učitavam…</div>}
      {a && <>
        <div className="two">
          <Broj lab="POČETNO BROJANJE" v={min(b.pocetak.medijan_min)} sit={b.pocetak.n ? b.pocetak.n + '× · „prošli put" ~' + (b.pocetak.prosli_put || 0) : 'nema podataka'} />
          <Broj lab="ZAVRŠNO BROJANJE" v={min(b.kraj.medijan_min)} sit={b.kraj.n ? b.kraj.n + '× · preskočeno ~' + (b.kraj.preskoceno || 0) : 'nema podataka'} />
        </div>
        <div className="two">
          <Broj lab="IZ PRVE SE POKLOPILO" v={a.provjere.smjena ? a.provjere.iz_prve + ' / ' + a.provjere.smjena : '—'} sit="završnih provjera" />
          <Broj lab="PONIŠTAVANJA" v={a.ponistavanja.reduce((x, y) => x + y.n, 0)} sit={a.ponistavanja[0] ? 'najviše ' + a.ponistavanja[0].naziv : 'nema'} />
        </div>
        <div className="grp">UVIDI I PRIJEDLOZI</div>
        {a.uvidi.length === 0
          ? <div className="good" data-testid="bez-uvida">{a.zapisa ? '✓ U ovom periodu nema većih problema.' : 'Još nema zapisa. Telefon bilježi od ove verzije aplikacije — pogledaj ponovo za par dana.'}</div>
          : a.uvidi.map((u, i) => (
            <div key={i} className="card" data-testid="uvid" style={{ borderLeft: '3px solid ' + (boja[u.ozbiljnost] || 'var(--line)') }}>
              <div style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.35 }}>{u.naslov}</div>
              {u.detalj && <div className="sit" style={{ marginTop: 5, lineHeight: 1.45 }}>{u.detalj}</div>}
              <div style={{ marginTop: 8, fontSize: 13.5, lineHeight: 1.5 }}>💡 {u.prijedlog}</div>
            </div>
          ))}
        {(a.prozori.length > 0 || a.greske.length > 0 || a.offline.epizoda > 0) && <div className="grp">DETALJI</div>}
        {a.prozori.length > 0 && (
          <div className="card">
            {a.prozori.map(x => <div className="ln" key={x.ime}><span>{x.naziv}</span><b>{x.otvoreno}× · bez unosa {x.bez_akcije}</b></div>)}
          </div>
        )}
        {a.greske.length > 0 && (
          <div className="card">
            {a.greske.map((x, i) => <div className="ln" key={i} style={{ alignItems: 'flex-start' }}><span style={{ fontSize: 13 }}>{x.poruka}</span><b>{x.n}×</b></div>)}
          </div>
        )}
        {a.offline.epizoda > 0 && <div className="sit">Bez interneta: {a.offline.epizoda}×, ukupno {a.offline.minuta} min.</div>}
        <button className="btn" data-testid="kopiraj-analizu" onClick={kopiraj}>📋 Kopiraj za Claude</button>
        <div className="sit" style={{ textAlign: 'center' }}>Zalijepi u razgovor s Claudeom i napiši „predloži popravke".</div>
        {tekst && <textarea className="inp" data-testid="analiza-tekst" readOnly value={tekst} style={{ minHeight: 220, fontSize: 12, marginTop: 10 }} onFocus={e => e.target.select()} />}
      </>}
    </div>
  );
}

function AdminDani({ pin }) {
  const [r, setR] = useState(null);
  const [gr, setGr] = useState('');
  const [dan, setDan] = useState(null);
  useEffect(() => { api('getDani', pin, 30).then(setR).catch(e => setGr(e.message)); }, [pin]);
  if (gr) return <div className="err">{gr}</div>;
  if (!r) return <div className="info">Učitavam…</div>;
  const radni = r.dani.filter(x => x.promet !== 0 || x.smjena > 0);
  const max = Math.max(1, ...radni.map(x => x.promet));
  return (
    <>
      <div className="two">
        <Broj lab="PROSJEK PO DANU" v={km(r.prosjek_promet)} boja="var(--gold)" sit="promet, zadnjih 30 dana" />
        <Broj lab="NAJBOLJI DAN" v={r.najbolji ? km(r.najbolji.promet) : '—'} boja="var(--green)" sit={r.najbolji ? dT(r.najbolji.datum) : ''} />
      </div>
      <div className="sit">Klikni dan za sve detalje: smjene, prodaja po proizvodu, promet po satu, osoblje, napomene i greške.</div>
      <div className="card0">
        {!radni.length && <div className="info" style={{ border: 'none' }}>Još nema podataka.</div>}
        {radni.map(x => (
          <button key={x.datum} className="listbtn dan" data-dan-red={x.datum} onClick={() => setDan(x.datum)} style={{ display: 'block' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{DAN_KRATKO[x.dan]} {dT(x.datum).slice(0, 6)}</span>
              <span style={{ color: 'var(--gold)', fontWeight: 700 }}>{km(x.promet)} KM</span>
            </div>
            <div className="stub"><i style={{ width: Math.max(2, Math.round(x.promet / max * 100)) + '%' }} /></div>
            <div className="sit" style={{ display: 'flex', flexWrap: 'wrap', gap: '2px 10px' }}>
              <span>zarada {km(x.profit)}</span>
              <span>{x.smjena} {x.smjena === 1 ? 'smjena' : 'smjene'}{x.radnici.length ? ' · ' + x.radnici.join(', ') : ''}</span>
              {x.dnevne + x.mjesecne + x.treneri > 0 && <span>🎫 {x.dnevne} · 🏋️ {x.mjesecne} · 💪 {x.treneri}</span>}
              {x.razlika_km < 0 && <span style={{ color: 'var(--red)' }}>manjak robe {km(x.razlika_km)}</span>}
              {x.kasa_razlika !== 0 && <span style={{ color: x.kasa_razlika < 0 ? 'var(--red)' : 'var(--gold)' }}>kasa {x.kasa_razlika > 0 ? '+' : ''}{km(x.kasa_razlika)}</span>}
            </div>
          </button>
        ))}
      </div>
      {dan && <DanDetalj datum={dan} pin={pin} zatvori={() => setDan(null)} />}
    </>
  );
}

function DanDetalj({ datum, pin, zatvori }) {
  const [x, setX] = useState(null);
  const [gr, setGr] = useState('');
  useEffect(() => { api('getDan', pin, datum).then(setX).catch(e => setGr(e.message)); }, [pin, datum]);
  const prvi = x ? x.sati.findIndex(v => v !== 0) : -1;
  const zadnji = x ? x.sati.length - 1 - [...x.sati].reverse().findIndex(v => v !== 0) : -1;
  const sMax = x ? Math.max(1, ...x.sati) : 1;
  return (
    <Sheet naslov={x ? Logika.DANI_IME[x.dan] + ', ' + dT(datum) : dT(datum)} zatvori={zatvori}>
      {gr && <div className="err">{gr}</div>}
      {!x && !gr && <div className="info">Učitavam…</div>}
      {x && <>
        <div className="two">
          <Broj lab="PROMET" v={km(x.promet)} boja="var(--gold)" sit={x.kom + ' kom'} />
          <Broj lab="ZARADA" v={km(x.profit)} boja="var(--green)" />
        </div>
        {x.greske.length > 0 && x.greske.map(g => <GreskaKartica key={g.id} g={g} />)}
        <div className="grp">SMJENE</div>
        <div className="card0">
          {!x.smjene.length && <div className="info" style={{ border: 'none' }}>Nije bilo smjena.</div>}
          {x.smjene.map(s => (
            <div className="row" key={s.shift_id} style={{ display: 'block' }}>
              <div className="ln" style={{ padding: 0 }}><b>{s.radnik} · {s.od}–{s.do || '…'}</b><b style={{ color: 'var(--gold)' }}>{km(s.promet)} KM</b></div>
              <div className="sit">kasa: početno {km(s.kasa_pocetna)}{s.kasa_stvarno !== null ? ', na kraju ' + km(s.kasa_stvarno) : ''}{s.kasa_razlika ? ' · razlika ' + km(s.kasa_razlika) : s.status === 'CLOSED' ? ' · ✓ poklapa se' : ''}</div>
              {(s.broj_razlika > 0 || s.kasa_razlog) && <div className="sit" style={{ color: 'var(--red)' }}>{s.broj_razlika > 0 ? s.broj_razlika + ' razlika robe (' + km(s.vrijednost_razlike) + ' KM)' : ''}{s.kasa_razlog ? ' · razlog: ' + s.kasa_razlog : ''}</div>}
            </div>
          ))}
        </div>
        {prvi >= 0 && <>
          <div className="grp">PROMET PO SATU</div>
          <div className="card sati">
            {x.sati.slice(prvi, zadnji + 1).map((v, i) => (
              <div key={i} className="stupac" title={km(v) + ' KM'}><i style={{ height: Math.max(3, Math.round(v / sMax * 70)) + 'px' }} /><span>{prvi + i}</span></div>
            ))}
          </div>
        </>}
        {x.proizvodi.length > 0 && <>
          <div className="grp">ŠTA SE PRODALO</div>
          <div className="card0">
            {x.proizvodi.map(p => <div className="row" key={p.naziv}><span style={{ fontSize: 14.5 }}>{p.naziv}</span><b style={{ fontSize: 14 }}>{p.kom} kom · {km(p.promet)} <span className="sit">({km(p.profit)})</span></b></div>)}
          </div>
        </>}
        {x.osoblje.length > 0 && <>
          <div className="grp">OSOBLJE I VLASNICI</div>
          <div className="card">
            {x.osoblje.map(o => <div className="ln" key={o.osoba} style={{ display: 'block' }}><b>{o.osoba}</b> <span className="sit">{o.stavke.map(i => i.kom + '× ' + i.naziv).join(', ')}{o.nabavna ? ' · ' + km(o.nabavna) + ' KM nab.' : ''}{o.uzeto ? ' · uzeo iz kase ' + km(o.uzeto) + ' KM' : ''}</span></div>)}
          </div>
        </>}
        {x.napomene.length > 0 && <>
          <div className="grp">NAPOMENE RADNIKA</div>
          <div className="card">{x.napomene.map((n, i) => <div className="ln" key={i} style={{ justifyContent: 'flex-start' }}><span className="sit" style={{ marginTop: 0, minWidth: 44 }}>{n.vrijeme}</span><span>{n.tekst} <span className="sit">({n.radnik})</span></span></div>)}</div>
        </>}
        {x.raspored.length > 0 && <>
          <div className="grp">RASPORED TRENINGA</div>
          <div className="card">{x.raspored.map((t, i) => <div className="ln" key={i} style={{ justifyContent: 'flex-start', gap: 12 }}><b style={{ color: 'var(--gold)' }}>{t.vrijeme}</b><span>{t.osobe}<div className="sit">{t.trening || 'plan nije upisan'}</div></span></div>)}</div>
        </>}
      </>}
    </Sheet>
  );
}

function AdminOsoblje({ d }) {
  const [gr, setGr] = useState('danas');
  const lista = (d.osoblje && d.osoblje[gr]) || [];
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="lab" style={{ marginBottom: 0 }}>☕ POTROŠNJA I 💶 UZETO — OSOBLJE / VLASNICI</div>
      </div>
      <div className="tabs" style={{ margin: '10px 0 6px' }}>
        <button className={gr === 'danas' ? 'on' : ''} onClick={() => setGr('danas')}>Danas</button>
        <button className={gr === 'mjesec' ? 'on' : ''} onClick={() => setGr('mjesec')}>Ovaj mjesec</button>
      </div>
      {!lista.length && <div className="sit">Ništa zabilježeno.</div>}
      {lista.map(o => (
        <div key={o.osoba} style={{ padding: '8px 0', borderTop: '1px solid rgba(255,255,255,.06)' }}>
          <div className="ln" style={{ padding: 0 }}><span style={{ fontWeight: 600 }}>{o.osoba}</span>
            <b>{o.kom ? o.kom + ' kom · ' + km(o.nabavna) + ' KM' : ''}{o.kom && o.uzeto ? ' · ' : ''}{o.uzeto ? 'uzeo ' + km(o.uzeto) + ' KM' : ''}</b></div>
          {o.stavke.length > 0 && <div className="sit">{o.stavke.map(x => x.kom + '× ' + x.naziv).join(', ')}</div>}
        </div>
      ))}
      <div className="sit" style={{ marginTop: 6 }}>Potrošnja je po nabavnoj cijeni (+3% prevoz). Ne ulazi u kasu ni u promet.</div>
    </div>
  );
}

function AdminRaspored({ d, pin, osvjezi, pokaziToast }) {
  const [uredi, setUredi] = useState(null);
  const raspored = d.raspored || [];
  const termini = Logika.termini(raspored);
  return (
    <>
      <div className="info">Ovo radnik vidi na početku dana i tokom smjene: ko dolazi, u koliko sati i šta taj dan trenira.</div>
      <button className="btn" onClick={() => setUredi({ termin_id: '', osobe: '', vrijeme: '19:00', trener: '', napomena: '', dani: {} })}>+ Novi termin</button>
      {Logika.DANI.map(dan => {
        const lista = Logika.zaDan(raspored, dan);
        return (
          <div key={dan}>
            <div className="grp">{Logika.DANI_IME[dan].toUpperCase()}</div>
            <div className="card0">
              {!lista.length && <div className="sit" style={{ padding: '12px 14px', marginTop: 0 }}>—</div>}
              {lista.map((t, i) => (
                <button key={t.termin_id + i} className="listbtn" data-termin={t.termin_id} onClick={() => setUredi(termini.find(x => x.termin_id === t.termin_id))}>
                  <span><b style={{ color: 'var(--gold)' }}>{t.vrijeme}</b> {t.osobe}<div className="sit">{t.trening || 'plan nije upisan'}{t.trener ? ' · ' + t.trener : ''}</div></span>
                  <span className="sit">uredi ›</span>
                </button>
              ))}
            </div>
          </div>
        );
      })}
      {uredi && <UrediTermin t={uredi} treneri={d.treneri || []} pin={pin} zatvori={() => setUredi(null)}
        gotovo={poruka => { setUredi(null); pokaziToast(poruka, 'ok'); osvjezi(); }} />}
    </>
  );
}

function UrediTermin({ t, treneri, pin, zatvori, gotovo }) {
  const [x, setX] = useState({ ...t, dani: { ...t.dani } });
  const [radi, setRadi] = useState(false);
  const [gr, setGr] = useState('');
  const prebaci = dan => setX(s => { const d = { ...s.dani }; if (d.hasOwnProperty(dan)) delete d[dan]; else d[dan] = ''; return { ...s, dani: d }; });
  const sacuvaj = async () => {
    setRadi(true); setGr('');
    try { await api('saveTermin', pin, x); gotovo('✓ Raspored sačuvan.'); } catch (e) { setGr(e.message); } finally { setRadi(false); }
  };
  const obrisi = async () => {
    setRadi(true); setGr('');
    try { await api('deleteTermin', pin, x.termin_id); gotovo('Termin uklonjen iz rasporeda.'); } catch (e) { setGr(e.message); } finally { setRadi(false); }
  };
  const izabrani = Logika.DANI.filter(d => x.dani.hasOwnProperty(d));
  return (
    <Sheet naslov={t.termin_id ? 'Uredi termin' : 'Novi termin'} zatvori={zatvori}>
      <div className="lab">KO TRENIRA</div>
      <input className="inp" data-testid="t-osobe" value={x.osobe} maxLength={120} placeholder="npr. Enes Velić + supruga, Nino" onChange={e => setX({ ...x, osobe: e.target.value })} />
      <div className="two" style={{ marginTop: 12 }}>
        <div style={{ flex: 1 }}><div className="lab">VRIJEME</div>
          <input className="inp" type="time" data-testid="t-vrijeme" value={x.vrijeme} onChange={e => setX({ ...x, vrijeme: e.target.value })} /></div>
      </div>
      <div className="lab" style={{ marginTop: 12 }}>TRENER</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button className={'chip' + (!x.trener ? ' on' : '')} onClick={() => setX({ ...x, trener: '' })}>bez trenera</button>
        {treneri.map(tr => <button key={tr} className={'chip' + (x.trener === tr ? ' on' : '')} onClick={() => setX({ ...x, trener: tr })}>{tr}</button>)}
      </div>
      <div className="lab" style={{ marginTop: 14 }}>DANI</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {Logika.DANI.map(dan => <button key={dan} data-dan={dan} className={'chip' + (x.dani.hasOwnProperty(dan) ? ' on' : '')} style={{ minWidth: 56 }} onClick={() => prebaci(dan)}>{Logika.DANI_IME[dan].slice(0, 3)}</button>)}
      </div>
      {izabrani.length > 0 && <div className="lab" style={{ marginTop: 14 }}>ŠTA TRENIRA KOJI DAN</div>}
      {izabrani.map(dan => (
        <div key={dan} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <div style={{ width: 84, flexShrink: 0, fontSize: 14, color: 'var(--dim)' }}>{Logika.DANI_IME[dan]}</div>
          <input className="inp" data-trening={dan} value={x.dani[dan]} maxLength={200} placeholder="npr. Noge + core"
            onChange={e => { const v = e.target.value; setX(s => ({ ...s, dani: { ...s.dani, [dan]: v } })); }} />
        </div>
      ))}
      <div className="lab" style={{ marginTop: 6 }}>NAPOMENA (NIJE OBAVEZNO)</div>
      <input className="inp" value={x.napomena || ''} maxLength={200} placeholder="npr. donijeti peškir, plaća krajem mjeseca" onChange={e => setX({ ...x, napomena: e.target.value })} />
      {gr && <div className="err" style={{ marginTop: 10 }}>{gr}</div>}
      <button className="btn" style={{ marginTop: 12 }} disabled={radi || !x.osobe.trim() || !x.vrijeme || !izabrani.length} onClick={sacuvaj}>{radi ? 'Čuvam…' : 'Sačuvaj'}</button>
      {t.termin_id && <button className="btn2" style={{ marginTop: 10, color: 'var(--red)' }} disabled={radi} onClick={obrisi}>Ukloni termin iz rasporeda</button>}
    </Sheet>
  );
}

function AdminKarte({ d }) {
  const k = d.karte;
  if (!k) return null;
  const red = (lab, x, dod) => (
    <div className="ln"><span>{lab}{dod ? <div className="sit">{dod}</div> : null}</span><b>{x.kom} kom · <span style={{ color: 'var(--gold)' }}>{km(x.promet)} KM</span></b></div>
  );
  return (
    <>
      <div className="two">
        <Broj lab="AKTIVNIH KARTI" v={k.aktivnih_karti} boja="var(--gold)" sit="članova s važećom kartom" />
        <Broj lab="S TRENEROM" v={k.sa_trenerom.length} boja="var(--green)" sit={Object.keys(k.po_treneru).map(t => t + ' ' + k.po_treneru[t]).join(' · ') || '—'} />
      </div>
      <div className="card">
        <div className="lab">DANAS</div>
        {red('🎫 Dnevne karte', k.danas.dnevne)}
        {red('🏋️ Mjesečne karte', k.danas.mjesecne)}
        {red('💪 Trener', k.danas.trener)}
      </div>
      <div className="card">
        <div className="lab">OVAJ MJESEC (OD {dT(d.periodi.mjesecOd)})</div>
        {red('🎫 Dnevne karte', k.mjesec.dnevne)}
        {red('🏋️ Mjesečne karte', k.mjesec.mjesecne, 'nove: ' + k.mjesec.nove + ' · produžene: ' + k.mjesec.produzene)}
        {red('💪 Trener', k.mjesec.trener)}
        <div className="ln" style={{ borderTop: '1px solid var(--line)', marginTop: 4, paddingTop: 9 }}>
          <span>Ukupno karte i treneri</span>
          <b style={{ color: 'var(--gold)' }}>{km(k.mjesec.dnevne.promet + k.mjesec.mjesecne.promet + k.mjesec.trener.promet)} KM</b>
        </div>
      </div>
      <div className="grp">ČLANOVI S TRENEROM</div>
      <div className="card0">
        {!k.sa_trenerom.length && <div className="info" style={{ border: 'none' }}>Trenutno niko.</div>}
        {k.sa_trenerom.map(c => (
          <div className="row" key={c.member_id} style={{ minHeight: 60 }}>
            <span style={{ fontSize: 15 }}>{c.ime}<div className="sit">trener <b style={{ color: 'var(--text)' }}>{c.trener}</b> do {dT(c.trener_do)}{c.istek ? ' · karta do ' + dT(c.istek) : ''}</div></span>
            <Telefon broj={c.telefon} />
          </div>
        ))}
      </div>
    </>
  );
}

function AdminZalihe({ d }) {
  return (
    <>
      <div className="info">{d.otvorena ? 'Očekivano stanje sada (početno + dopuna − prodaja u ovoj smjeni).' : 'Stanje sa zadnjeg brojanja.'} Crveno = na minimumu ili ispod (minimum se mijenja u tabeli PROIZVODI).</div>
      <div className="card0">
        {d.zalihe.map(z => (
          <div className="row" key={z.product_id} style={{ minHeight: 52 }}>
            <span style={{ fontSize: 15 }}>{z.naziv}<div className="sit">minimum {z.minimum}{z.jedinica && z.jedinica !== 'kom' ? ' · ' + z.jedinica : ''}</div></span>
            <b style={{ fontSize: z.nestalo || z.mjera ? 15 : 20, color: z.nisko || z.nestalo ? 'var(--red)' : 'var(--text)' }}>{z.mjera === 'ima' ? (z.kolicina === null ? '—' : z.kolicina > 0 ? '✓ ima' : '✕ nema') : z.mjera === 'posto' ? (z.kolicina === null ? '—' : z.kolicina + '%') : z.nestalo ? 'NESTALO' : z.kolicina === null ? '—' : z.kolicina}</b>
          </div>
        ))}
      </div>
    </>
  );
}

function Telefon({ broj }) {
  if (!broj) return null;
  return <a href={'tel:' + String(broj).replace(/[^\d+]/g, '')} className="chip" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap', flexShrink: 0 }}>📞 {broj}</a>;
}

function AdminClanovi({ d, pin, osvjezi, pokaziToast }) {
  const c = d.clanovi;
  const [upit, setUpit] = useState('');
  const [uredi, setUredi] = useState(null);
  const svi = Logika.traziClanove(d.svi_clanovi || [], upit);
  const red = (x, boja, tekst) => (
    <div className="row" key={x.member_id} style={{ minHeight: 60 }}>
      <span style={{ fontSize: 15 }}>{x.ime}<div className="sit" style={{ color: boja }}>{tekst}</div></span>
      <Telefon broj={x.telefon} />
    </div>
  );
  return (
    <>
      <div className="info">Aktivnih članarina: <b style={{ color: 'var(--text)' }}>{c.aktivnih}</b>. Članove i telefone možeš mijenjati u tabeli CLANOVI.</div>
      <div className="grp">ISTIČE U NAREDNIH 5 DANA</div>
      <div className="card0">
        {!c.istice.length && <div className="info" style={{ border: 'none' }}>Niko.</div>}
        {c.istice.map(x => red(x, 'var(--gold)', (x.dana === 0 ? 'ističe danas' : 'ističe za ' + x.dana + (x.dana === 1 ? ' dan' : ' dana')) + ' · ' + dT(x.istek)))}
      </div>
      <div className="grp">ISTEKLO (ZADNJIH 60 DANA)</div>
      <div className="card0">
        {!c.istekli.length && <div className="info" style={{ border: 'none' }}>Niko.</div>}
        {c.istekli.map(x => red(x, 'var(--red)', 'isteklo ' + dT(x.istek)))}
      </div>
      <div className="grp">SVI ČLANOVI ({(d.svi_clanovi || []).length})</div>
      <input className="inp" placeholder="Traži po imenu ili telefonu…" value={upit} onChange={e => setUpit(e.target.value)} />
      <div className="card0">
        {svi.slice(0, 60).map(x => (
          <button key={x.member_id} className="listbtn" onClick={() => setUredi({ ...x })}>
            <span>{x.ime}<div className="sit">{x.telefon || 'bez telefona'}{x.trener ? ' · 🏋️ ' + x.trener + (x.trener_do ? ' do ' + dT(x.trener_do) : '') : ''}{x.brava_id ? ' · čip: ' + x.brava_id : ''}{x.aktivan ? '' : ' · NEAKTIVAN'}</div></span>
            <span className="sit" style={{ textAlign: 'right' }}>{x.istek ? 'do ' + dT(x.istek) : ''}<br />uredi ›</span>
          </button>
        ))}
      </div>
      {uredi && <UrediClana c={uredi} pin={pin} zatvori={() => setUredi(null)} gotovo={() => { setUredi(null); pokaziToast('✓ Član sačuvan.', 'ok'); osvjezi(); }} />}
    </>
  );
}

function UrediClana({ c, pin, zatvori, gotovo }) {
  const [x, setX] = useState(c);
  const [radi, setRadi] = useState(false);
  const [gr, setGr] = useState('');
  const sacuvaj = async () => {
    setRadi(true); setGr('');
    try { await api('saveMember', pin, { member_id: x.member_id, ime: x.ime, telefon: x.telefon, napomena: x.napomena, brava_id: x.brava_id, aktivan: x.aktivan }); gotovo(); }
    catch (e) { setGr(e.message); } finally { setRadi(false); }
  };
  return (
    <Sheet naslov={'Član — ' + c.ime} zatvori={zatvori}>
      <div className="lab">IME I PREZIME</div>
      <input className="inp" value={x.ime} onChange={e => setX({ ...x, ime: e.target.value })} />
      <div className="lab" style={{ marginTop: 12 }}>TELEFON</div>
      <input className="inp" inputMode="tel" value={x.telefon || ''} onChange={e => setX({ ...x, telefon: e.target.value })} />
      <div className="lab" style={{ marginTop: 12 }}>ČIP / ŠIFRA U BRAVI (ID IZ TUYA APLIKACIJE)</div>
      <input className="inp" value={x.brava_id || ''} placeholder="npr. broj kartice ili ime korisnika u bravi" onChange={e => setX({ ...x, brava_id: e.target.value })} />
      <div className="sit" style={{ marginTop: 6 }}>Ovim se ulazak na vrata povezuje s članom i njegovom članarinom.</div>
      <div className="lab" style={{ marginTop: 12 }}>NAPOMENA</div>
      <input className="inp" value={x.napomena || ''} onChange={e => setX({ ...x, napomena: e.target.value })} />
      <button className={'chip' + (x.aktivan ? ' on' : '')} style={{ marginTop: 12, width: '100%' }} onClick={() => setX({ ...x, aktivan: !x.aktivan })}>
        {x.aktivan ? '✓ Aktivan član' : 'Neaktivan (sakriven radniku)'}
      </button>
      {gr && <div className="err" style={{ marginTop: 10 }}>{gr}</div>}
      <button className="btn" style={{ marginTop: 12 }} disabled={radi || !x.ime.trim()} onClick={sacuvaj}>{radi ? 'Čuvam…' : 'Sačuvaj'}</button>
    </Sheet>
  );
}

/* ═══════ VLASNIK: PROIZVODI ═══════ */
function AdminProizvodi({ d, pin, osvjezi, pokaziToast }) {
  const [uredi, setUredi] = useState(null);
  const kategorije = [];
  d.proizvodi.forEach(p => { if (kategorije.indexOf(p.kategorija) < 0) kategorije.push(p.kategorija); });
  return (
    <>
      {d.proizvodi.some(p => p.dodao) && <div className="warn">★ Radnik je dodao {d.proizvodi.filter(p => p.dodao).length} {d.proizvodi.filter(p => p.dodao).length === 1 ? 'novi proizvod' : 'nova proizvoda'}. Otvori ga, provjeri cijenu i upiši nabavnu.</div>}
      <div className="info">Ovdje dodaješ nove stvari i mijenjaš cijene. Proizvod se nikad ne briše, samo isključi (da historija ostane tačna). Radnik promjenu vidi kad ponovo otvori aplikaciju.</div>
      <button className="btn" onClick={() => setUredi({ product_id: '', naziv: '', kategorija: kategorije[0] || 'Ostalo', cijena: '', nabavna: '', minimum: 3, prati_zalihu: true, aktivan: true, clanarina_mjeseci: 0, tip: 'roba' })}>+ Novi proizvod / ponuda</button>
      {Logika.grupisi(d.proizvodi).map(g => (
        <div key={g.ime}>
          <div className="grp">{g.ime.toUpperCase()}</div>
          <div className="card0">
            {g.stavke.map(p => (
              <button key={p.product_id} className="listbtn" data-proizvod={p.product_id} onClick={() => setUredi({ ...p, cijena: String(p.cijena).replace('.', ','), nabavna: String(p.nabavna).replace('.', ',') })}
                style={p.aktivan ? (p.dodao ? { background: 'rgba(232,163,61,.08)' } : {}) : { opacity: .45 }}>
                <span>{p.naziv}{p.dodao && <div className="sit" style={{ color: 'var(--gold)' }}>★ NOVO — dodao {p.dodao}. Provjeri cijenu, upiši nabavnu i sačuvaj.</div>}<div className="sit">{p.aktivan ? '' : 'ISKLJUČEN · '}{{ roba: 'roba', dnevna: 'dnevna karta', clanarina: 'mjesečna karta', trener: 'trener', usluga: 'usluga' }[Logika.tip(p)]} · nabavna {km(p.nabavna)}{p.prati_zalihu ? ' · min ' + p.minimum : ''}</div></span>
                <b style={{ color: 'var(--gold)' }}>{km(p.cijena)} KM</b>
              </button>
            ))}
          </div>
        </div>
      ))}
      {uredi && <UrediProizvod p={uredi} kategorije={kategorije} pin={pin} zatvori={() => setUredi(null)}
        gotovo={novi => { setUredi(null); pokaziToast(novi ? '✓ Proizvod dodan.' : '✓ Proizvod sačuvan.', 'ok'); osvjezi(); }} />}
    </>
  );
}

function UrediProizvod({ p, kategorije, pin, zatvori, gotovo }) {
  const [x, setX] = useState(p);
  const [novaKat, setNovaKat] = useState(false);
  const [radi, setRadi] = useState(false);
  const [gr, setGr] = useState('');
  const broj = v => Number(String(v).replace(',', '.'));
  const tip = x.tip || Logika.tip(x);
  const clanarina = tip === 'clanarina' || tip === 'trener';
  const VRSTE = [['roba', 'Roba (broji se)'], ['dnevna', 'Dnevna karta'], ['clanarina', 'Mjesečna karta'], ['trener', 'Lični trener'], ['usluga', 'Ostala usluga']];
  const sacuvaj = async () => {
    setRadi(true); setGr('');
    try {
      const r = await api('saveProduct', pin, { ...x, tip, cijena: broj(x.cijena), nabavna: broj(x.nabavna || 0), clanarina_mjeseci: Number(x.clanarina_mjeseci) || 0, paket: Number(x.paket) || 0 });
      gotovo(r.novi);
    } catch (e) { setGr(e.message); } finally { setRadi(false); }
  };
  const decimal = v => v.replace(/[^\d.,]/g, '').slice(0, 8);
  return (
    <Sheet naslov={p.product_id ? p.naziv : 'Novi proizvod'} zatvori={zatvori}>
      <div className="lab">NAZIV</div>
      <input className="inp" data-testid="p-naziv" value={x.naziv} maxLength={60} onChange={e => setX({ ...x, naziv: e.target.value })} placeholder="npr. Monster" />
      <div className="lab" style={{ marginTop: 12 }}>KATEGORIJA</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {kategorije.map(k => <button key={k} className={'chip' + (!novaKat && x.kategorija === k ? ' on' : '')} onClick={() => { setNovaKat(false); setX({ ...x, kategorija: k }); }}>{k}</button>)}
        <button className={'chip' + (novaKat ? ' on' : '')} onClick={() => { setNovaKat(true); setX({ ...x, kategorija: '' }); }}>+ nova</button>
      </div>
      {novaKat && <input className="inp" style={{ marginTop: 8 }} placeholder="Naziv kategorije" value={x.kategorija} onChange={e => setX({ ...x, kategorija: e.target.value })} />}
      <div className="two" style={{ marginTop: 12 }}>
        <div style={{ flex: 1 }}><div className="lab">PRODAJNA (KM)</div>
          <input className="inp" data-testid="p-cijena" inputMode="decimal" value={x.cijena} onChange={e => setX({ ...x, cijena: decimal(e.target.value) })} placeholder="0,00" /></div>
        <div style={{ flex: 1 }}><div className="lab">{tip === 'trener' ? 'IDE TRENERU (KM)' : 'NABAVNA (KM)'}</div>
          <input className="inp" data-testid="p-nabavna" inputMode="decimal" value={x.nabavna} onChange={e => setX({ ...x, nabavna: decimal(e.target.value) })} placeholder="0,00" /></div>
      </div>
      <div className="lab" style={{ marginTop: 12 }}>VRSTA</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {VRSTE.map(([k, n]) => <button key={k} className={'chip' + (tip === k ? ' on' : '')} onClick={() => setX({ ...x, tip: k, prati_zalihu: k === 'roba', clanarina_mjeseci: (k === 'clanarina' || k === 'trener') ? (x.clanarina_mjeseci || 1) : 0 })}>{n}</button>)}
      </div>
      <div className="sit" style={{ marginTop: 6 }}>
        {tip === 'roba' ? 'Broji se na početku i kraju smjene.' : tip === 'dnevna' ? 'Jedan tap = jedna karta, na vrhu ekrana prodaje.' : tip === 'clanarina' ? 'Prodaje se članu; produžava datum važenja karte.' : tip === 'trener' ? 'Dodatak na kartu; bira se trener. Nabavna = koliko ide treneru (ako je ista kao cijena, ne ulazi u profit ni u platu radnika).' : 'Jedan tap = jedna prodaja, bez brojanja.'}
      </div>
      {clanarina && (
        <div style={{ marginTop: 12 }}><div className="lab">TRAJE (MJESECI)</div>
          <input className="inp" inputMode="numeric" value={x.clanarina_mjeseci} onChange={e => setX({ ...x, clanarina_mjeseci: e.target.value.replace(/\D/g, '').slice(0, 2) })} /></div>
      )}
      {tip === 'roba' && (
        <div style={{ marginTop: 12 }}><div className="lab">UPOZORI KAD PADNE NA ({(x.jedinica || 'kom').toUpperCase()})</div>
          <input className="inp" inputMode="numeric" value={x.minimum} onChange={e => setX({ ...x, minimum: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></div>
      )}
      {tip === 'roba' && (
        <>
          <div className="lab" style={{ marginTop: 12 }}>KAKO SE BROJI NA POČETKU I KRAJU SMJENE</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[['kom', 'Komadi'], ['ima', 'Samo ima / nema'], ['%', '% u kanti']].map(([j, n]) => <button key={j} className={'chip' + ((x.jedinica || 'kom') === j || (j === 'kom' && ['mjerica', 'porcija'].indexOf(x.jedinica) >= 0) ? ' on' : '')} onClick={() => setX({ ...x, jedinica: j })}>{n}</button>)}
          </div>
          <div className="sit" style={{ marginTop: 6 }}>{x.jedinica === 'ima' ? 'Npr. okusi proteina: radnik samo označi ima ili nema. Prodaja se kuca normalno, ali bez obračuna razlike.' : x.jedinica === '%' ? 'Npr. kreatin: radnik upiše koliko je % ostalo u kanti. Prodaja se kuca normalno, ali bez obračuna razlike.' : 'Broji se tačan broj komada i aplikacija javlja razliku.'}</div>
          {(!x.jedinica || x.jedinica === 'kom') && <>
            <div className="lab" style={{ marginTop: 12 }}>KOMADA U JEDNOM PAKOVANJU (ZA BRZU DOPUNU, NIJE OBAVEZNO)</div>
            <input className="inp" inputMode="numeric" value={x.paket || ''} placeholder="npr. 24" onChange={e => setX({ ...x, paket: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
          </>}
        </>
      )}
      <button className={'chip' + (x.aktivan ? ' on' : '')} style={{ marginTop: 12, width: '100%' }} onClick={() => setX({ ...x, aktivan: !x.aktivan })}>
        {x.aktivan ? '✓ Uključen (radnik ga vidi)' : 'Isključen (sakriven radniku)'}
      </button>
      {gr && <div className="err" style={{ marginTop: 10 }}>{gr}</div>}
      <button className="btn" style={{ marginTop: 12 }} disabled={radi || !x.naziv.trim() || !(broj(x.cijena) > 0) || !String(x.kategorija).trim()} onClick={sacuvaj}>
        {radi ? 'Čuvam…' : 'Sačuvaj'}
      </button>
    </Sheet>
  );
}

/* ═══════ VLASNIK: VRATA, SVJETLA, ULAZI (TUYA) ═══════ */
function AdminVrata({ pin, pokaziToast }) {
  const [post, setPost] = useState(null);
  const [st, setSt] = useState(null);
  const [ul, setUl] = useState(null);
  const [gr, setGr] = useState('');
  const [radi, setRadi] = useState('');
  const [potvrda, setPotvrda] = useState(false);
  const [forma, setForma] = useState(false);

  const ucitaj = useCallback(async () => {
    setGr('');
    try {
      const p = await api('getTuyaSettings', pin);
      setPost(p);
      if (!p.postavljeno) { setForma(true); return; }
      api('tuyaStatus', pin).then(setSt).catch(e => setGr(e.message));
      api('getUlazi', pin, 7, true).then(setUl).catch(e => setGr(e.message));
    } catch (e) { setGr(e.message); }
  }, [pin]);
  useEffect(() => { ucitaj(); }, [ucitaj]);

  const akcija = async (naziv, fn) => {
    setRadi(naziv); setGr('');
    try { await fn(); } catch (e) { setGr(e.message); } finally { setRadi(''); }
  };
  const otkljucaj = () => akcija('vrata', async () => {
    const r = await api('tuyaOtkljucaj', pin); setPotvrda(false); pokaziToast('🔓 ' + r.poruka, 'ok'); vibriraj(30);
    api('getUlazi', pin, 7, false).then(setUl).catch(() => {});
  });
  const svjetla = upali => akcija('svjetla', async () => {
    await api('tuyaSvjetla', pin, upali); setSt(s => s && s.svjetla ? { ...s, svjetla: { ...s.svjetla, upaljeno: upali } } : s);
    pokaziToast(upali ? '💡 Svjetla upaljena.' : 'Svjetla ugašena.', 'ok');
  });
  const automatika = uklj => akcija('auto', async () => {
    await api('tuyaAutomatika', pin, uklj); setPost(p => ({ ...p, automatika: uklj }));
    pokaziToast(uklj ? '✓ Ulazi se sami povlače svakih 5 minuta.' : 'Automatsko povlačenje isključeno.', 'ok');
  });

  if (!post) return <>{gr ? <div className="err">{gr}</div> : <div className="info">Učitavam…</div>}</>;

  return (
    <>
      {gr && <div className="err">{gr}</div>}
      {post.postavljeno && (
        <>
          <div className="card">
            <div className="lab">VRATA</div>
            {!st ? <div className="sit">Provjeravam bravu…</div> : !st.brava ? <div className="sit">ID brave nije upisan (Postavke veze ispod).</div> : (
              <div className="ln"><span>{st.brava.naziv}</span>
                <b style={{ color: st.brava.greska || !st.brava.online ? 'var(--red)' : 'var(--green)' }}>
                  {st.brava.greska || (st.brava.online ? 'na mreži' : 'NIJE NA MREŽI')}{st.brava.baterija !== null && st.brava.baterija !== undefined ? ' · 🔋 ' + st.brava.baterija + (typeof st.brava.baterija === 'number' ? '%' : '') : ''}
                </b></div>
            )}
            {post.brava_id && <button className="btn" style={{ marginTop: 10 }} onClick={() => setPotvrda(true)}>🔓 OTKLJUČAJ VRATA</button>}
          </div>
          {post.svjetla_id && (
            <div className="card">
              <div className="lab">SVJETLA</div>
              {st && st.svjetla && <div className="ln"><span>{st.svjetla.naziv}</span>
                <b style={{ color: st.svjetla.upaljeno ? 'var(--gold)' : 'var(--dim)' }}>{st.svjetla.greska || (st.svjetla.upaljeno === null ? '—' : st.svjetla.upaljeno ? '💡 upaljena' : 'ugašena')}</b></div>}
              <div className="two" style={{ marginTop: 8 }}>
                <button className="btn2" style={{ flex: 1, color: 'var(--gold)', borderColor: 'var(--gold)' }} disabled={!!radi} onClick={() => svjetla(true)}>Upali</button>
                <button className="btn2" style={{ flex: 1 }} disabled={!!radi} onClick={() => svjetla(false)}>Ugasi</button>
              </div>
              <div className="sit" style={{ marginTop: 8 }}>Automatsko paljenje kad član otključa (i gašenje 1 h poslije) podešava se u Tuya aplikaciji — vidi uputu TUYA_POVEZIVANJE.</div>
            </div>
          )}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="lab" style={{ marginBottom: 0 }}>ULAZI (7 DANA)</div>
              <button className="chip" disabled={!!radi} onClick={() => akcija('ulazi', async () => { const r = await api('getUlazi', pin, 7, true); setUl(r); if (r.poruka) pokaziToast(r.poruka); })}>↻ Povuci s brave</button>
            </div>
            {!ul ? <div className="sit" style={{ marginTop: 8 }}>Učitavam…</div> : <>
              <div style={{ fontSize: 14, marginTop: 10 }}>Danas: <b>{ul.danas}</b> ulazaka{ul.sumnjivi ? <span style={{ color: 'var(--red)' }}> · ⚠ {ul.sumnjivi} za provjeru</span> : null}</div>
              <button className={'chip' + (post.automatika ? ' on' : '')} style={{ width: '100%', marginTop: 10 }} disabled={!!radi} onClick={() => automatika(!post.automatika)}>
                {post.automatika ? '✓ Automatski svakih 5 min (klikni da isključiš)' : 'Uključi automatsko povlačenje ulaza'}
              </button>
            </>}
          </div>
          {ul && ul.ulazi.length > 0 && (
            <div className="card0">
              {ul.ulazi.map(u => (
                <div className="row" key={u.izvor_id} style={u.napomena ? { background: 'rgba(229,84,75,.07)' } : {}}>
                  <span style={{ fontSize: 14.5 }}>{u.ime || u.korisnik_brave || 'Nepoznat'}
                    <div className="sit">{u.nacin}{u.clanarina ? ' · ' + u.clanarina : ''}</div>
                    {u.napomena && <div className="sit" style={{ color: 'var(--red)' }}>⚠ {u.napomena}</div>}
                  </span>
                  <span className="sit" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{dT(u.datum).slice(0, 6)}<br /><b style={{ color: 'var(--text)', fontSize: 15 }}>{u.vrijeme}</b></span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {!forma && <button className="btn2" onClick={() => setForma(true)}>Postavke veze s Tuyom</button>}
      {forma && <TuyaForma post={post} pin={pin} gotovo={poruka => { setForma(false); pokaziToast('✓ ' + poruka, 'ok'); ucitaj(); }} />}
      {potvrda && (
        <Sheet naslov="Otključati vrata?" zatvori={() => setPotvrda(false)}>
          <div className="warn">Vrata će se otključati odmah, odakle god da si. Ulazak se bilježi kao "Daljinski (vlasnik)".</div>
          <button className="btn" style={{ marginTop: 12 }} disabled={radi === 'vrata'} onClick={otkljucaj}>{radi === 'vrata' ? 'Otključavam…' : 'Da, otključaj'}</button>
          <button className="btn2" style={{ marginTop: 10 }} onClick={() => setPotvrda(false)}>Odustani</button>
        </Sheet>
      )}
    </>
  );
}

function TuyaForma({ post, pin, gotovo }) {
  const [x, setX] = useState({ access_id: post.access_id || '', secret: '', region: post.region || 'eu', brava_id: post.brava_id || '', svjetla_id: post.svjetla_id || '', svjetla_kod: post.svjetla_kod || 'switch_1' });
  const [radi, setRadi] = useState(false);
  const [gr, setGr] = useState('');
  const polje = (k, lab, ph, tip) => (
    <div style={{ marginTop: 10 }}><div className="lab">{lab}</div>
      <input className="inp" type={tip || 'text'} autoCapitalize="off" autoCorrect="off" spellCheck={false} value={x[k]} placeholder={ph} onChange={e => setX({ ...x, [k]: e.target.value.trim() })} /></div>
  );
  return (
    <div className="card">
      <div className="lab">VEZA S TUYOM</div>
      <div className="sit">Podatke dobiješ na iot.tuya.com (korak po korak u uputi TUYA_POVEZIVANJE). Secret se čuva samo na Google serveru i nikad se više ne prikazuje.</div>
      {polje('access_id', 'ACCESS ID / CLIENT ID', '')}
      {polje('secret', 'ACCESS SECRET', post.ima_secret ? '•••••• (sačuvan — ostavi prazno)' : '', 'password')}
      <div className="lab" style={{ marginTop: 10 }}>DATA CENTAR</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {[['eu', 'Central Europe'], ['weu', 'Western Europe'], ['us', 'America'], ['in', 'India'], ['cn', 'China']].map(([k, n]) =>
          <button key={k} className={'chip' + (x.region === k ? ' on' : '')} onClick={() => setX({ ...x, region: k })}>{n}</button>)}
      </div>
      {polje('brava_id', 'DEVICE ID BRAVE', 'npr. bf12ab34cd56ef7890xyz')}
      {polje('svjetla_id', 'DEVICE ID PREKIDAČA ZA SVJETLA (NIJE OBAVEZNO)', '')}
      {polje('svjetla_kod', 'KOD PREKIDAČA', 'switch_1')}
      {gr && <div className="err" style={{ marginTop: 10 }}>{gr}</div>}
      <button className="btn" style={{ marginTop: 12 }} disabled={radi || !x.access_id} onClick={async () => {
        setRadi(true); setGr('');
        try { const r = await api('saveTuyaSettings', pin, x); gotovo(r.provjera); } catch (e) { setGr(e.message); } finally { setRadi(false); }
      }}>{radi ? 'Provjeravam vezu…' : 'Sačuvaj i provjeri vezu'}</button>
    </div>
  );
}

/* ═══════ VLASNIK: POSTAVKE ═══════ */
function AdminPostavke({ d, osvjezi, pin, setPin, pokaziToast }) {
  return (
    <>
      {d.ja === 'Kenan' && <ProvjeraSistema pin={pin} osvjezi={osvjezi} pokaziToast={pokaziToast} />}
      {d.ja === 'Kenan' && <ResetNaNulu pin={pin} osvjezi={osvjezi} pokaziToast={pokaziToast} />}
      {d.ja === 'Kenan' && <AdminListe d={d} pin={pin} osvjezi={osvjezi} pokaziToast={pokaziToast} />}
      <AdminPin pin={pin} setPin={setPin} pokaziToast={pokaziToast} />
    </>
  );
}

/** Početak od nule: arhivira i čisti smjene/prodaju/inventuru/ulaze. Proizvodi, cijene, članovi i raspored ostaju. */
function ResetNaNulu({ pin, osvjezi, pokaziToast }) {
  const [otvoreno, setOtvoreno] = useState(false);
  const [rijec, setRijec] = useState('');
  const [radi, setRadi] = useState(false);
  const [gr, setGr] = useState('');
  const [gotovo, setGotovo] = useState(null);
  const pokreni = async () => {
    setRadi(true); setGr('');
    try {
      const r = await api('resetNaNulu', pin, rijec);
      setGotovo(r); setOtvoreno(false); setRijec('');
      ls.del(LS.RED); ls.del(LS.START); obrisiNacrte();
      pokaziToast('✓ Sve je vraćeno na nulu. Radnik može početi.', 'ok'); osvjezi();
    } catch (e) { setGr(e.message); } finally { setRadi(false); }
  };
  return (
    <div className="card" style={{ borderColor: 'rgba(229,84,75,.45)' }}>
      <div className="lab" style={{ color: 'var(--red)' }}>POČETAK OD NULE</div>
      <div className="sit">Za čist početak: radnik prebroji sve piće i gotovinu u kasi, i to je prvo stanje. Ovo čisti probne i stare smjene, prodaju, inventuru i ulaze, i zatvara smjenu koja je ostala otvorena. Proizvodi, cijene, članovi i raspored ostaju.</div>
      <div className="info" style={{ marginTop: 8 }}>Prije čišćenja se sve <b style={{ color: 'var(--text)' }}>kopira u nove tabove ARHIVA…</b> u Google tabeli, pa se ništa ne gubi nepovratno.</div>
      {gotovo && <div className="good" style={{ marginTop: 10 }} data-testid="reset-gotovo">✓ Očišćeno. Arhivirano: smjena {gotovo.arhivirano.SMJENE}, događaja {gotovo.arhivirano.DOGADJAJI}, redova inventure {gotovo.arhivirano.INVENTURA}.</div>}
      {!otvoreno && <button className="btn2" style={{ marginTop: 12, color: 'var(--red)', borderColor: 'rgba(229,84,75,.5)' }} data-testid="reset-otvori" onClick={() => setOtvoreno(true)}>Vrati sve na nulu…</button>}
      {otvoreno && (
        <>
          <div className="lab" style={{ marginTop: 12 }}>ZA POTVRDU UPIŠI: NULA</div>
          <input className="inp" data-testid="reset-rijec" autoCapitalize="characters" value={rijec} onChange={e => setRijec(e.target.value)} placeholder="NULA" />
          {gr && <div className="err" style={{ marginTop: 8 }}>{gr}</div>}
          <button className="btn red" data-testid="reset-potvrdi" disabled={radi || rijec.trim().toUpperCase() !== 'NULA'} onClick={pokreni}>{radi ? 'Čistim…' : 'Da, vrati sve na nulu'}</button>
          <button className="btn2" style={{ marginTop: 8 }} onClick={() => { setOtvoreno(false); setRijec(''); setGr(''); }}>Odustani</button>
        </>
      )}
    </div>
  );
}

/** Provjera sistema: šta je u tabeli, šta fali, i popravka jednim klikom. */
function ProvjeraSistema({ pin, osvjezi, pokaziToast }) {
  const [x, setX] = useState(null);
  const [radi, setRadi] = useState(false);
  const [gr, setGr] = useState('');
  const [poruke, setPoruke] = useState([]);
  const provjeri = async () => {
    setRadi(true); setGr('');
    try { setX(await api('provjeraSistema', pin)); } catch (e) { setGr(e.message); } finally { setRadi(false); }
  };
  const popravi = async () => {
    setRadi(true); setGr('');
    try { const r = await api('popraviSistem', pin); setX(r.stanje); setPoruke(r.poruke || []); pokaziToast('✓ Provjera i popravka završene.', 'ok'); osvjezi(); }
    catch (e) { setGr(e.message); } finally { setRadi(false); }
  };
  const fali = x ? x.pica.filter(p => !p.postoji).length : 0;
  const staro = x && x.verzija_tabele !== x.verzija_koda;
  return (
    <div className="card">
      <div className="lab">PROVJERA SISTEMA</div>
      <div className="sit">Pokaže šta je u tabeli i šta fali (nova pića, cijene, paketi trenera), i jednim klikom doda ono što nedostaje. Ništa postojeće se ne briše.</div>
      {gr && <div className="err" style={{ marginTop: 10 }}>{gr}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button className="btn2" style={{ flex: 1 }} disabled={radi} onClick={provjeri} data-testid="provjeri">{radi ? '…' : 'Provjeri'}</button>
        <button className="btn" style={{ flex: 1, marginTop: 0, minHeight: 50 }} disabled={radi} onClick={popravi} data-testid="popravi">Popravi / dodaj što fali</button>
      </div>
      {x && (
        <div style={{ marginTop: 12 }} data-testid="provjera-rezultat">
          <div className="ln"><span>Verzija koda / tabele</span><b style={{ color: staro ? 'var(--red)' : 'var(--green)' }}>{x.verzija_koda} / {x.verzija_tabele}{staro ? ' ⚠' : ' ✓'}</b></div>
          {x.pregled_radi !== undefined && <div className="ln"><span>Tab PREGLED u Sheetu</span><b data-testid="pregled-radi" style={{ color: x.pregled_radi ? 'var(--green)' : 'var(--red)' }}>{x.pregled_radi ? 'formule rade ✓' : 'formule ne rade — klikni Popravi'}</b></div>}
          <div className="ln"><span>Proizvoda u tabeli</span><b>{x.proizvoda}</b></div>
          {x.pica.map(p => (
            <div className="ln" key={p.naziv}><span>{p.naziv}</span>
              <b style={{ color: p.postoji ? 'var(--green)' : 'var(--red)' }}>{p.postoji ? '✓ ' + km(p.cijena) + ' KM' + (p.aktivan === false ? ' (isključen)' : '') : '✕ NEMA'}</b></div>
          ))}
          {x.cijene.filter(c => !c.postoji).length > 0 && <div className="warn" style={{ marginTop: 8 }}>Fali: {x.cijene.filter(c => !c.postoji).map(c => c.id).join(', ')}</div>}
          <div className="ln"><span>Javljeno stanje (podsjetnik)</span><b style={{ fontSize: 12.5, textAlign: 'right' }}>{Object.keys(x.prijavljeno || {}).length ? Object.keys(x.prijavljeno).length + ' pića' : 'nema'}</b></div>
          {x.greske_migracija && <div className="err" style={{ marginTop: 8, whiteSpace: 'pre-wrap', fontSize: 12 }}>Greške pri nadogradnji:{'\n'}{x.greske_migracija}</div>}
          {fali > 0 && <div className="warn" style={{ marginTop: 8 }}>Fali {fali} {fali === 1 ? 'piće' : 'pića'}. Klikni „Popravi / dodaj što fali".</div>}
          {poruke.length > 0 && <div className="good" style={{ marginTop: 8, fontSize: 12.5 }}>{poruke.map((m, i) => <div key={i}>• {m}</div>)}</div>}
        </div>
      )}
    </div>
  );
}

function AdminListe({ d, pin, osvjezi, pokaziToast }) {
  const [radnici, setRadnici] = useState((d.radnici || []).join(', '));
  const [treneri, setTreneri] = useState((d.treneri || []).join(', '));
  const [radi, setRadi] = useState(false);
  const [gr, setGr] = useState('');
  return (
    <div className="card">
      <div className="lab">RADNICI I TRENERI</div>
      <div className="sit">Imena odvoji zarezom. Radnici su dugmad na prvom ekranu, a treneri se biraju pri prodaji paketa s trenerom.</div>
      <div className="lab" style={{ marginTop: 12 }}>RADNICI NA ŠANKU</div>
      <input className="inp" value={radnici} onChange={e => setRadnici(e.target.value)} placeholder="Kenan, Edin" />
      <div className="lab" style={{ marginTop: 12 }}>TRENERI</div>
      <input className="inp" value={treneri} onChange={e => setTreneri(e.target.value)} placeholder="Kenan, Edin" />
      {gr && <div className="err" style={{ marginTop: 10 }}>{gr}</div>}
      <button className="btn" style={{ marginTop: 12 }} disabled={radi} onClick={async () => {
        setRadi(true); setGr('');
        try { await api('saveLists', pin, { radnici, treneri }); pokaziToast('✓ Sačuvano. Radnik promjenu vidi kad ponovo otvori aplikaciju.', 'ok'); osvjezi(); }
        catch (e) { setGr(e.message); } finally { setRadi(false); }
      }}>Sačuvaj</button>
    </div>
  );
}

function AdminPin({ pin, setPin, pokaziToast }) {
  const [novi, setNovi] = useState('');
  const [opet, setOpet] = useState('');
  const [gr, setGr] = useState('');
  const [radi, setRadi] = useState(false);
  return (
    <div className="card">
      <div className="lab">PROMJENA PIN-A</div>
      <div className="sit">PIN štiti pregled, proizvode, vrata i svjetla. Radnik ga ne smije znati. Nakon 5 pogrešnih pokušaja pristup se zaključa na 10 minuta.</div>
      <input className="inp" style={{ marginTop: 10, letterSpacing: 6, textAlign: 'center' }} type="password" inputMode="numeric" placeholder="novi PIN (4–8 cifara)"
        value={novi} onChange={e => setNovi(e.target.value.replace(/\D/g, '').slice(0, 8))} />
      <input className="inp" style={{ marginTop: 8, letterSpacing: 6, textAlign: 'center' }} type="password" inputMode="numeric" placeholder="ponovi novi PIN"
        value={opet} onChange={e => setOpet(e.target.value.replace(/\D/g, '').slice(0, 8))} />
      {opet && novi !== opet && <div className="sit" style={{ color: 'var(--red)' }}>PIN-ovi se ne poklapaju.</div>}
      {gr && <div className="err" style={{ marginTop: 10 }}>{gr}</div>}
      <button className="btn" style={{ marginTop: 12 }} disabled={radi || novi.length < 4 || novi !== opet} onClick={async () => {
        setRadi(true); setGr('');
        try { await api('changePin', pin, novi); setPin(novi); setNovi(''); setOpet(''); pokaziToast('✓ PIN promijenjen.', 'ok'); }
        catch (e) { setGr(e.message); } finally { setRadi(false); }
      }}>Promijeni PIN</button>
    </div>
  );
}

function AdminSmjene({ pin, pokaziToast }) {
  const [lista, setLista] = useState(null);
  const [otvoren, setOtvoren] = useState(null);
  const [detalj, setDetalj] = useState(null);
  const [gr, setGr] = useState('');
  useEffect(() => { api('getHistory', pin, 40).then(r => setLista(r.smjene)).catch(e => { setGr(e.message); setLista([]); }); }, [pin]);
  const otvori = async (id) => {
    if (otvoren === id) { setOtvoren(null); return; }
    setOtvoren(id); setDetalj(null);
    try { const r = await api('getShiftDetails', pin, id); setDetalj(r.izvjestaj); } catch (e) { setGr(e.message); }
  };
  return (
    <>
      {gr && <div className="err">{gr}</div>}
      {!lista && <div className="info">Učitavam…</div>}
      {lista && !lista.length && <div className="info">Još nema smjena.</div>}
      {lista && lista.map(s => (
        <div className="card0" key={s.shift_id} style={s.broj_razlika || s.kasa_razlika ? { borderColor: 'rgba(229,84,75,.6)' } : {}}>
          <button onClick={() => otvori(s.shift_id)} className="listbtn" style={{ borderBottom: 'none' }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{dT(s.datum)} · {s.radnik}</div>
              <div className="sit">{s.pocetak}–{s.kraj || '…'} · {s.prodano} kom{s.status === 'OPEN' ? ' · U TOKU' : ''}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              {s.promet !== undefined && <div style={{ color: 'var(--gold)', fontWeight: 700 }}>{km(s.promet)} KM</div>}
              <div className="sit" style={{ color: s.broj_razlika || s.kasa_razlika ? 'var(--red)' : 'var(--green)' }}>
                {s.status === 'OPEN' ? '' : s.broj_razlika || s.kasa_razlika
                  ? [s.broj_razlika ? s.broj_razlika + ' razl. ' + km(s.vrijednost_razlike) : '', s.kasa_razlika ? 'kasa ' + km(s.kasa_razlika) : ''].filter(Boolean).join(' · ')
                  : 'sve se poklapa'}
              </div>
            </div>
          </button>
          {otvoren === s.shift_id && (
            <div style={{ borderTop: '1px solid var(--line)' }}>
              {!detalj ? <div className="info" style={{ border: 'none' }}>Učitavam…</div> : <Izvjestaj izv={detalj} uAdminu pokaziToast={pokaziToast} />}
            </div>
          )}
        </div>
      ))}
    </>
  );
}

function AdminMjesec({ d }) {
  const m = d.mjesec;
  const tk = (d.treninzi_klijenata || []);
  return (
    <>
      <div className="sit">Od {dT(d.periodi.mjesecOd)} do danas · {m.smjena} zatvorenih smjena</div>
      {tk.length > 0 && <>
        <div className="grp">TRENINZI MOJIH KLIJENATA (ZAMJENA)</div>
        <div className="card" data-testid="mjesec-treninzi">
          {tk.map(x => (
            <div key={x.klijent} style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
              <div className="ln" style={{ padding: 0 }}><span style={{ fontWeight: 600 }}>{x.klijent}</span><b>{x.n}×</b></div>
              {x.treninzi.length > 0 && <div className="sit">{x.treninzi.map(t => dT(t.datum).slice(0, 6) + ' ' + t.vrijeme + ' (' + t.radnik + ')').join(' · ')}</div>}
            </div>
          ))}
        </div>
      </>}
      <div className="two">
        <Broj lab="PROMET" v={km(m.promet)} boja="var(--gold)" sit={m.kom + ' kom'} />
        <Broj lab="PROFIT" v={km(m.profit)} boja="var(--green)" />
      </div>
      <div className="two">
        <Broj lab="MANJAK ROBE" v={km(m.manjak_km)} boja={m.manjak_km < 0 ? 'var(--red)' : 'var(--text)'} sit={m.visak_km ? 'višak ' + km(m.visak_km) + ' KM' : ''} />
        <Broj lab="RAZLIKE KASE" v={km(m.kasa_razlike)} boja={m.kasa_razlike ? 'var(--red)' : 'var(--text)'} />
      </div>
      <div className="card">
        <div className="lab">TOP PROIZVODI (PO PROMETU)</div>
        {!m.top.length && <div className="sit">Još nema prodaje.</div>}
        {m.top.map((t, i) => <div className="ln" key={t.product_id}><span>{i + 1}. {t.naziv}</span><b>{t.kom} kom · {km(t.promet)} KM <span style={{ color: 'var(--green)', fontWeight: 400 }}>({km(t.profit)})</span></b></div>)}
      </div>
      <div className="card">
        <div className="lab">PO RADNIKU</div>
        {!m.po_radniku.length && <div className="sit">Još nema prodaje.</div>}
        {m.po_radniku.map(r => <div className="ln" key={r.radnik}><span>{r.radnik}</span><b>{r.kom} kom · {km(r.promet)} KM</b></div>)}
      </div>
      <div className="sit">Detaljna tabela po proizvodima je u Google Sheetu, tab PREGLED.</div>
    </>
  );
}

/* ═══════ SITNO ═══════ */
function Sheet({ naslov, zatvori, children }) {
  const okvir = useRef(null);
  const naslovId = React.useId();
  useEffect(() => {
    const el = okvir.current;
    const prethodni = document.activeElement;
    if (el.showModal) el.showModal(); else el.setAttribute('open', '');
    return () => {
      if (el.close && el.open) el.close();
      if (prethodni && prethodni.isConnected) prethodni.focus();
    };
  }, []);
  return (
    <dialog ref={okvir} className="ovl" aria-labelledby={naslovId} onCancel={e => { e.preventDefault(); zatvori(); }} onClick={zatvori}>
      <div className="sheet" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span id={naslovId} style={{ fontSize: 17, fontWeight: 600 }}>{naslov}</span>
          <button onClick={zatvori} aria-label="Zatvori" style={{ width: 44, height: 44, background: 'none', border: 'none', color: 'var(--dim)', fontSize: 20 }}>✕</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
