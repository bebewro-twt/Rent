/**
 * RENT A CAR MANAGER - Backend Google Apps Script
 * Baza de date = Google Sheets. API = aceasta aplicatie web.
 *
 * PASI DE INSTALARE (pe scurt, detalii in INSTRUCTIUNI.md):
 *  1. Ruleaza functia  setup()  o singura data (creeaza toate foile).
 *  2. Ruleaza functia  seteazaSecret()  dupa ce ii pui valoarea mai jos.
 *  3. Ruleaza functia  instaleazaTriggere()  pentru alertele zilnice pe email.
 *  4. Deploy > New deployment > Web app > Execute as: Me > Access: Anyone.
 */

// ==========================================================================
// CONFIGURARE
// ==========================================================================

/** Numarul de zile inainte de expirare pentru care se trimit alerte. */
var ZILE_ALERTA = 30;

/** Adresa de email pentru alerte. Gol = adresa contului Google curent. */
var EMAIL_ALERTE = '';

// ==========================================================================
// SCHEMA BAZEI DE DATE
// ==========================================================================

var SCHEMA = {
  Masini: [
    ['id', 'number'],
    ['marca', 'text'],
    ['model', 'text'],
    ['an', 'number'],
    ['nrInmatriculare', 'text'],
    ['vin', 'text'],
    ['culoare', 'text'],
    ['transmisie', 'text'],
    ['combustibil', 'text'],
    ['nrLocuri', 'number'],
    ['kmActual', 'number'],
    ['tarifZi', 'number'],
    ['tarifSaptamana', 'number'],
    ['tarifLuna', 'number'],
    ['garantie', 'number'],
    ['status', 'text'],
    ['dataITP', 'date'],
    ['dataRCA', 'date'],
    ['dataCASCO', 'date'],
    ['dataRovinieta', 'date'],
    ['dataRevizie', 'date'],
    ['kmRevizie', 'number'],
    ['dataAchizitie', 'date'],
    ['pretAchizitie', 'number'],
    ['observatii', 'text'],
    ['activ', 'bool'],
    ['createdAt', 'text'],
    ['updatedAt', 'text'],
    // Poza masinii. Fisierul propriu-zis sta in Google Drive, aici pastram doar
    // identificatorul lui. Miniatura este mica si incape direct in celula, ca sa
    // se afiseze instant in lista flotei, fara o cerere separata pentru fiecare masina.
    ['pozaId', 'text'],
    ['pozaThumb', 'text'],
    // Masinile se cumpara frecvent in euro, desi inchirierea se face in lei.
    ['monedaAchizitie', 'text']
  ],
  Clienti: [
    ['id', 'number'],
    ['nume', 'text'],
    ['telefon', 'text'],
    ['email', 'text'],
    ['cnp', 'text'],
    ['serieCI', 'text'],
    ['nrCI', 'text'],
    ['permisNr', 'text'],
    ['permisCategorii', 'text'],
    ['permisExpira', 'date'],
    ['adresa', 'text'],
    ['oras', 'text'],
    ['judet', 'text'],
    ['tara', 'text'],
    ['companie', 'text'],
    ['cui', 'text'],
    ['blacklist', 'bool'],
    ['observatii', 'text'],
    ['createdAt', 'text'],
    ['updatedAt', 'text']
  ],
  Rezervari: [
    ['id', 'number'],
    ['masinaId', 'number'],
    ['clientId', 'number'],
    ['dataStart', 'date'],
    ['dataEnd', 'date'],
    ['oraStart', 'text'],
    ['oraEnd', 'text'],
    ['locPredare', 'text'],
    ['locReturnare', 'text'],
    ['tarifZi', 'number'],
    ['zile', 'number'],
    ['subtotal', 'number'],
    ['extra', 'number'],
    ['discount', 'number'],
    ['total', 'number'],
    ['avans', 'number'],
    ['achitat', 'number'],
    ['metodaPlata', 'text'],
    ['garantie', 'number'],
    ['garantieReturnata', 'bool'],
    ['kmPlecare', 'number'],
    ['kmSosire', 'number'],
    ['combustibilPlecare', 'text'],
    ['combustibilSosire', 'text'],
    ['soferSuplimentar', 'text'],
    ['status', 'text'],
    ['observatii', 'text'],
    ['createdAt', 'text'],
    ['updatedAt', 'text']
  ],
  Cheltuieli: [
    ['id', 'number'],
    ['masinaId', 'number'],
    ['categorie', 'text'],
    ['descriere', 'text'],
    ['suma', 'number'],
    ['data', 'date'],
    ['furnizor', 'text'],
    ['kmLaData', 'number'],
    ['nrDocument', 'text'],
    ['observatii', 'text'],
    ['createdAt', 'text'],
    ['updatedAt', 'text']
  ],
  Amenzi: [
    ['id', 'number'],
    ['masinaId', 'number'],
    ['rezervareId', 'number'],
    ['clientId', 'number'],
    ['dataAmenda', 'date'],
    ['locatie', 'text'],
    ['nrProcesVerbal', 'text'],
    ['motiv', 'text'],
    ['suma', 'number'],
    ['sumaRedusa', 'number'],
    ['termenPlata', 'date'],
    ['status', 'text'],
    ['sumaRecuperata', 'number'],
    ['observatii', 'text'],
    ['createdAt', 'text'],
    ['updatedAt', 'text']
  ],
  Setari: [
    ['cheie', 'text'],
    ['valoare', 'text']
  ]
};

var SETARI_INITIALE = [
  ['companieNume', 'Firma Mea SRL'],
  ['companieCUI', 'RO12345678'],
  ['companieRegCom', 'J40/1234/2020'],
  ['companieAdresa', 'Str. Exemplu nr. 1'],
  ['companieOras', 'Bucuresti'],
  ['companieTelefon', '07XX XXX XXX'],
  ['companieEmail', 'contact@firma.ro'],
  ['companieIBAN', 'RO00XXXX0000000000000000'],
  ['companieBanca', 'Banca Exemplu'],
  ['reprezentant', 'Nume Prenume'],
  ['moneda', 'RON'],
  ['emailAlerte', ''],
  ['zileAlerta', '30']
];

// ==========================================================================
// PUNCTE DE INTRARE WEB
// ==========================================================================

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  if (params.action === 'ping') {
    return json_({ ok: true, mesaj: 'API Rent a Car functioneaza', versiune: '1.0.0' });
  }
  return json_({ ok: true, mesaj: 'Foloseste POST pentru operatiuni.' });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json_({ ok: false, eroare: 'Cerere invalida: lipseste corpul cererii.' });
    }

    var req = JSON.parse(e.postData.contents);

    if (!verificaSecret_(req.secret)) {
      return json_({ ok: false, eroare: 'Neautorizat: secret invalid.' });
    }

    var rezultat = ruteaza_(req);
    return json_({ ok: true, date: rezultat });
  } catch (err) {
    return json_({ ok: false, eroare: String(err && err.message ? err.message : err) });
  }
}

function ruteaza_(req) {
  var actiune = req.action;

  switch (actiune) {
    case 'bootstrap':
      return incarcaTot_();
    case 'list':
      return citesteTot_(valideazaEntitate_(req.entity));
    case 'create':
      return creeaza_(valideazaEntitate_(req.entity), req.data);
    case 'update':
      return actualizeaza_(valideazaEntitate_(req.entity), req.id, req.data);
    case 'remove':
      return sterge_(valideazaEntitate_(req.entity), req.id);
    case 'incarcaPoza':
      return incarcaPoza_(req.id, req.data);
    case 'citestePoza':
      return citestePoza_(req.data && req.data.pozaId);
    case 'stergePoza':
      return stergePoza_(req.id);
    case 'salveazaSetari':
      return salveazaSetari_(req.data);
    case 'disponibilitate':
      return verificaDisponibilitate_(req.masinaId, req.dataStart, req.dataEnd, req.exclusRezervareId);
    case 'alerte':
      return calculeazaAlerte_();
    case 'trimiteAlerte':
      return trimiteAlerte_();
    case 'setup':
      return setup();
    default:
      throw new Error('Actiune necunoscuta: ' + actiune);
  }
}

// ==========================================================================
// SECURITATE
// ==========================================================================

function verificaSecret_(secret) {
  var asteptat = PropertiesService.getScriptProperties().getProperty('GAS_SECRET');
  if (!asteptat) {
    throw new Error('GAS_SECRET nu este setat. Ruleaza functia seteazaSecret() in editor.');
  }
  if (!secret || String(secret).length !== asteptat.length) return false;

  // Comparatie in timp constant, ca sa nu se poata ghici secretul caracter cu caracter.
  var diferenta = 0;
  for (var i = 0; i < asteptat.length; i++) {
    diferenta |= asteptat.charCodeAt(i) ^ String(secret).charCodeAt(i);
  }
  return diferenta === 0;
}

/**
 * Ruleaza aceasta functie O SINGURA DATA din editor, dupa ce inlocuiesti
 * valoarea de mai jos cu secretul tau (acelasi pe care il pui in Vercel).
 */
function seteazaSecret() {
  // Modifica DOAR linia de mai jos, dintre apostrofuri. Restul functiei ramane neatins.
  var SECRET = 'PUNE-AICI-SECRETUL-TAU-LUNG-SI-ALEATOR';

  if (SECRET.length < 32 || SECRET.indexOf('PUNE-AICI') === 0) {
    throw new Error('Pune in variabila SECRET de mai sus secretul generat cu genereazaSecret().');
  }
  PropertiesService.getScriptProperties().setProperty('GAS_SECRET', SECRET);
  Logger.log('Secret salvat cu succes. Pune aceeasi valoare in variabila GAS_SECRET pe Vercel.');
}

/** Genereaza un secret aleator puternic pe care il poti folosi. */
function genereazaSecret() {
  var secret = Utilities.getUuid() + Utilities.getUuid();
  secret = secret.replace(/-/g, '');
  Logger.log('Secret generat (copiaza-l): ' + secret);
  return secret;
}

// ==========================================================================
// SETUP
// ==========================================================================

function setup() {
  var ss = getSS_();
  var create = [];

  for (var nume in SCHEMA) {
    var foaie = ss.getSheetByName(nume);
    if (!foaie) {
      foaie = ss.insertSheet(nume);
      create.push(nume);
    }
    scrieAntet_(foaie, SCHEMA[nume]);
  }

  // Populeaza setarile initiale doar daca foaia e goala.
  var foaieSetari = ss.getSheetByName('Setari');
  if (foaieSetari.getLastRow() <= 1) {
    foaieSetari.getRange(2, 1, SETARI_INITIALE.length, 2).setValues(SETARI_INITIALE);
  }

  // Sterge foaia implicita goala, daca exista.
  var implicita = ss.getSheetByName('Sheet1') || ss.getSheetByName('Foaie1');
  if (implicita && ss.getSheets().length > 1 && implicita.getLastRow() === 0) {
    ss.deleteSheet(implicita);
  }

  var mesaj = 'Setup complet. Foi create: ' + (create.length ? create.join(', ') : 'niciuna (existau deja)');
  Logger.log(mesaj);
  return { mesaj: mesaj, foi: Object.keys(SCHEMA) };
}

function scrieAntet_(foaie, campuri) {
  var antet = campuri.map(function (c) { return c[0]; });

  // O foaie noua are 26 de coloane, iar schema poate cere mai multe.
  var lipsa = antet.length - foaie.getMaxColumns();
  if (lipsa > 0) foaie.insertColumnsAfter(foaie.getMaxColumns(), lipsa);

  foaie.getRange(1, 1, 1, antet.length).setValues([antet])
    .setFontWeight('bold')
    .setBackground('#23262f')
    .setFontColor('#ffffff');
  foaie.setFrozenRows(1);

  // Coloanele de tip data se formateaza ca text, ca sa nu le converteasca Sheets.
  for (var i = 0; i < campuri.length; i++) {
    if (campuri[i][1] === 'date' || campuri[i][0] === 'createdAt' || campuri[i][0] === 'updatedAt') {
      foaie.getRange(2, i + 1, Math.max(foaie.getMaxRows() - 1, 1), 1).setNumberFormat('@');
    }
  }
}

function instaleazaTriggere() {
  var existente = ScriptApp.getProjectTriggers();
  for (var i = 0; i < existente.length; i++) {
    if (existente[i].getHandlerFunction() === 'trimiteAlerteZilnice') {
      ScriptApp.deleteTrigger(existente[i]);
    }
  }
  ScriptApp.newTrigger('trimiteAlerteZilnice').timeBased().atHour(8).everyDays(1).create();
  Logger.log('Trigger zilnic instalat pentru ora 08:00.');
  return { mesaj: 'Trigger zilnic instalat pentru ora 08:00.' };
}

// ==========================================================================
// ACCES LA DATE
// ==========================================================================

function getSS_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);

  var activ = SpreadsheetApp.getActiveSpreadsheet();
  if (!activ) {
    throw new Error('Nu s-a gasit niciun spreadsheet. Seteaza proprietatea SPREADSHEET_ID.');
  }
  return activ;
}

function valideazaEntitate_(entitate) {
  if (!entitate || !SCHEMA[entitate]) {
    throw new Error('Entitate invalida: ' + entitate);
  }
  return entitate;
}

function getFoaie_(entitate) {
  var foaie = getSS_().getSheetByName(entitate);
  if (!foaie) throw new Error('Foaia "' + entitate + '" nu exista. Ruleaza setup().');

  // Auto-migrare: daca versiuni noi ale scriptului adauga coloane la sfarsitul
  // schemei, le cream aici. Datele existente raman pe pozitiile lor.
  var campuri = SCHEMA[entitate];
  if (campuri && foaie.getMaxColumns() < campuri.length) {
    scrieAntet_(foaie, campuri);
  }
  return foaie;
}

/** Pozitia (0-based) a unui camp in schema entitatii. */
function indexCamp_(entitate, nume) {
  var campuri = SCHEMA[entitate];
  for (var i = 0; i < campuri.length; i++) {
    if (campuri[i][0] === nume) return i;
  }
  throw new Error('Campul "' + nume + '" nu exista in ' + entitate + '.');
}

function citesteTot_(entitate) {
  var foaie = getFoaie_(entitate);
  var ultimaLinie = foaie.getLastRow();
  var campuri = SCHEMA[entitate];
  if (ultimaLinie < 2) return [];

  var valori = foaie.getRange(2, 1, ultimaLinie - 1, campuri.length).getValues();
  var rezultat = [];

  for (var i = 0; i < valori.length; i++) {
    var rand = valori[i];
    if (rand.join('') === '') continue;

    var obiect = {};
    for (var j = 0; j < campuri.length; j++) {
      obiect[campuri[j][0]] = normalizeaza_(rand[j], campuri[j][1]);
    }
    rezultat.push(obiect);
  }
  return rezultat;
}

function normalizeaza_(valoare, tip) {
  if (valoare === '' || valoare === null || valoare === undefined) {
    return tip === 'number' ? 0 : (tip === 'bool' ? false : '');
  }
  if (tip === 'number') {
    var n = Number(valoare);
    return isNaN(n) ? 0 : n;
  }
  if (tip === 'bool') {
    return valoare === true || valoare === 'TRUE' || valoare === 'true' || valoare === 1;
  }
  if (tip === 'date') {
    if (Object.prototype.toString.call(valoare) === '[object Date]') {
      return Utilities.formatDate(valoare, fusOrar_(), 'yyyy-MM-dd');
    }
    return String(valoare).trim();
  }
  if (Object.prototype.toString.call(valoare) === '[object Date]') {
    return Utilities.formatDate(valoare, fusOrar_(), 'yyyy-MM-dd');
  }
  return String(valoare);
}

function fusOrar_() {
  return Session.getScriptTimeZone() || 'Europe/Bucharest';
}

function pregatesteValoare_(valoare, tip) {
  if (valoare === null || valoare === undefined) {
    return tip === 'number' ? 0 : (tip === 'bool' ? false : '');
  }
  if (tip === 'number') {
    var n = Number(valoare);
    return isNaN(n) ? 0 : n;
  }
  if (tip === 'bool') {
    return valoare === true || valoare === 'true' || valoare === 1;
  }
  return String(valoare);
}

function urmatorulId_(foaie, campuri) {
  var ultimaLinie = foaie.getLastRow();
  if (ultimaLinie < 2) return 1;

  var ids = foaie.getRange(2, 1, ultimaLinie - 1, 1).getValues();
  var max = 0;
  for (var i = 0; i < ids.length; i++) {
    var n = Number(ids[i][0]);
    if (!isNaN(n) && n > max) max = n;
  }
  return max + 1;
}

function creeaza_(entitate, date) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var foaie = getFoaie_(entitate);
    var campuri = SCHEMA[entitate];
    var acum = new Date().toISOString();
    var id = urmatorulId_(foaie, campuri);

    var rand = campuri.map(function (camp) {
      var nume = camp[0];
      if (nume === 'id') return id;
      if (nume === 'createdAt' || nume === 'updatedAt') return acum;
      return pregatesteValoare_(date ? date[nume] : '', camp[1]);
    });

    foaie.appendRow(rand);

    var obiect = {};
    for (var i = 0; i < campuri.length; i++) {
      obiect[campuri[i][0]] = normalizeaza_(rand[i], campuri[i][1]);
    }
    return obiect;
  } finally {
    lock.releaseLock();
  }
}

function gasesteLinie_(foaie, id) {
  var ultimaLinie = foaie.getLastRow();
  if (ultimaLinie < 2) return -1;

  var ids = foaie.getRange(2, 1, ultimaLinie - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (Number(ids[i][0]) === Number(id)) return i + 2;
  }
  return -1;
}

function actualizeaza_(entitate, id, date) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var foaie = getFoaie_(entitate);
    var campuri = SCHEMA[entitate];
    var linie = gasesteLinie_(foaie, id);
    if (linie === -1) throw new Error('Inregistrarea cu id ' + id + ' nu a fost gasita in ' + entitate);

    var existent = foaie.getRange(linie, 1, 1, campuri.length).getValues()[0];
    var acum = new Date().toISOString();

    var rand = campuri.map(function (camp, index) {
      var nume = camp[0];
      if (nume === 'id') return Number(id);
      if (nume === 'createdAt') return existent[index];
      if (nume === 'updatedAt') return acum;
      if (date && Object.prototype.hasOwnProperty.call(date, nume)) {
        return pregatesteValoare_(date[nume], camp[1]);
      }
      return existent[index];
    });

    foaie.getRange(linie, 1, 1, campuri.length).setValues([rand]);

    var obiect = {};
    for (var i = 0; i < campuri.length; i++) {
      obiect[campuri[i][0]] = normalizeaza_(rand[i], campuri[i][1]);
    }
    return obiect;
  } finally {
    lock.releaseLock();
  }
}

function sterge_(entitate, id) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var foaie = getFoaie_(entitate);
    var linie = gasesteLinie_(foaie, id);
    if (linie === -1) throw new Error('Inregistrarea cu id ' + id + ' nu a fost gasita in ' + entitate);

    // Stergerea unei masini elibereaza si poza ei din Drive.
    if (entitate === 'Masini') {
      stergeFisierDrive_(String(foaie.getRange(linie, indexCamp_('Masini', 'pozaId') + 1).getValue() || ''));
    }

    foaie.deleteRow(linie);
    return { id: Number(id), sters: true };
  } finally {
    lock.releaseLock();
  }
}

// ==========================================================================
// POZE MASINI
//
// Fisierele stau in Google Drive, intr-un folder creat automat. In Sheets
// pastram doar identificatorul fisierului, pentru ca o celula accepta maxim
// 50.000 de caractere, mult sub dimensiunea unei poze.
// ==========================================================================

/** Limita de siguranta pentru miniatura salvata in celula. */
var MAX_THUMB = 45000;

function folderPoze_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('POZE_FOLDER_ID');

  if (id) {
    try {
      var existent = DriveApp.getFolderById(id);
      if (!existent.isTrashed()) return existent;
    } catch (err) {
      // folderul a fost sters sau mutat; il recream mai jos
    }
  }

  var folder = DriveApp.createFolder('Rent a Car - Poze masini');
  props.setProperty('POZE_FOLDER_ID', folder.getId());
  return folder;
}

function stergeFisierDrive_(id) {
  if (!id) return;
  try {
    DriveApp.getFileById(id).setTrashed(true);
  } catch (err) {
    // fisierul nu mai exista; nu este un motiv sa esueze operatiunea
  }
}

/**
 * Verifica daca identificatorul apartine unei masini din flota.
 * Fara acest filtru, endpointul ar putea citi orice fisier din Drive-ul
 * contului pe care ruleaza scriptul.
 */
function pozaApartineFlotei_(pozaId) {
  var foaie = getFoaie_('Masini');
  var ultimaLinie = foaie.getLastRow();
  if (ultimaLinie < 2) return false;

  var coloana = indexCamp_('Masini', 'pozaId') + 1;
  var valori = foaie.getRange(2, coloana, ultimaLinie - 1, 1).getValues();

  for (var i = 0; i < valori.length; i++) {
    if (String(valori[i][0]) === String(pozaId)) return true;
  }
  return false;
}

function incarcaPoza_(masinaId, date) {
  if (!masinaId) throw new Error('Lipseste identificatorul masinii.');
  if (!date || !date.base64) throw new Error('Lipseste continutul imaginii.');

  var mime = date.mime || 'image/jpeg';
  var thumb = date.thumb ? String(date.thumb) : '';
  if (thumb.length > MAX_THUMB) thumb = '';

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var foaie = getFoaie_('Masini');
    var linie = gasesteLinie_(foaie, masinaId);
    if (linie === -1) throw new Error('Masina cu id ' + masinaId + ' nu a fost gasita.');

    var colPoza = indexCamp_('Masini', 'pozaId') + 1;
    var colThumb = indexCamp_('Masini', 'pozaThumb') + 1;

    // Inlocuirea unei poze nu trebuie sa lase fisiere orfane in Drive.
    stergeFisierDrive_(String(foaie.getRange(linie, colPoza).getValue() || ''));

    var octeti = Utilities.base64Decode(date.base64);
    var nume = 'masina-' + masinaId + '-' + new Date().getTime() + extensiePentru_(mime);
    var fisier = folderPoze_().createFile(Utilities.newBlob(octeti, mime, nume));

    foaie.getRange(linie, colPoza).setValue(fisier.getId());
    foaie.getRange(linie, colThumb).setValue(thumb);
    foaie.getRange(linie, indexCamp_('Masini', 'updatedAt') + 1).setValue(new Date().toISOString());

    return { pozaId: fisier.getId(), pozaThumb: thumb };
  } finally {
    lock.releaseLock();
  }
}

function citestePoza_(pozaId) {
  if (!pozaId) throw new Error('Lipseste identificatorul pozei.');
  if (!pozaApartineFlotei_(pozaId)) throw new Error('Poza nu apartine niciunei masini din flota.');

  var blob = DriveApp.getFileById(pozaId).getBlob();
  return {
    base64: Utilities.base64Encode(blob.getBytes()),
    mime: blob.getContentType() || 'image/jpeg'
  };
}

function stergePoza_(masinaId) {
  if (!masinaId) throw new Error('Lipseste identificatorul masinii.');

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var foaie = getFoaie_('Masini');
    var linie = gasesteLinie_(foaie, masinaId);
    if (linie === -1) throw new Error('Masina cu id ' + masinaId + ' nu a fost gasita.');

    var colPoza = indexCamp_('Masini', 'pozaId') + 1;
    stergeFisierDrive_(String(foaie.getRange(linie, colPoza).getValue() || ''));

    foaie.getRange(linie, colPoza).setValue('');
    foaie.getRange(linie, indexCamp_('Masini', 'pozaThumb') + 1).setValue('');

    return { masinaId: Number(masinaId), sters: true };
  } finally {
    lock.releaseLock();
  }
}

function extensiePentru_(mime) {
  if (mime === 'image/png') return '.png';
  if (mime === 'image/webp') return '.webp';
  return '.jpg';
}

// ==========================================================================
// SETARI
// ==========================================================================

function citesteSetari_() {
  var randuri = citesteTot_('Setari');
  var obiect = {};
  for (var i = 0; i < randuri.length; i++) {
    obiect[randuri[i].cheie] = randuri[i].valoare;
  }
  return obiect;
}

function salveazaSetari_(date) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var foaie = getFoaie_('Setari');
    var ultimaLinie = foaie.getLastRow();
    var existente = ultimaLinie >= 2 ? foaie.getRange(2, 1, ultimaLinie - 1, 2).getValues() : [];
    var indexPeCheie = {};

    for (var i = 0; i < existente.length; i++) {
      indexPeCheie[String(existente[i][0])] = i + 2;
    }

    for (var cheie in date) {
      var valoare = String(date[cheie] === null || date[cheie] === undefined ? '' : date[cheie]);
      if (indexPeCheie[cheie]) {
        foaie.getRange(indexPeCheie[cheie], 2).setValue(valoare);
      } else {
        foaie.appendRow([cheie, valoare]);
      }
    }
    return citesteSetari_();
  } finally {
    lock.releaseLock();
  }
}

// ==========================================================================
// LOGICA DE BUSINESS
// ==========================================================================

function incarcaTot_() {
  return {
    masini: citesteTot_('Masini'),
    clienti: citesteTot_('Clienti'),
    rezervari: citesteTot_('Rezervari'),
    cheltuieli: citesteTot_('Cheltuieli'),
    amenzi: citesteTot_('Amenzi'),
    setari: citesteSetari_(),
    alerte: calculeazaAlerte_()
  };
}

/** Doua intervale se suprapun daca fiecare incepe inainte ca celalalt sa se termine. */
function seSuprapun_(start1, end1, start2, end2) {
  return start1 <= end2 && start2 <= end1;
}

function verificaDisponibilitate_(masinaId, dataStart, dataEnd, exclusRezervareId) {
  var rezervari = citesteTot_('Rezervari');
  var conflicte = [];

  for (var i = 0; i < rezervari.length; i++) {
    var r = rezervari[i];
    if (Number(r.masinaId) !== Number(masinaId)) continue;
    if (r.status === 'anulata' || r.status === 'finalizata') continue;
    if (exclusRezervareId && Number(r.id) === Number(exclusRezervareId)) continue;

    if (seSuprapun_(dataStart, dataEnd, r.dataStart, r.dataEnd)) {
      conflicte.push(r);
    }
  }
  return { disponibil: conflicte.length === 0, conflicte: conflicte };
}

function calculeazaAlerte_() {
  var setari = citesteSetari_();
  var zilePrag = Number(setari.zileAlerta) || ZILE_ALERTA;
  var azi = new Date();
  var aziText = Utilities.formatDate(azi, fusOrar_(), 'yyyy-MM-dd');
  var alerte = [];

  var masini = citesteTot_('Masini');
  var documente = [
    ['dataITP', 'ITP'],
    ['dataRCA', 'RCA'],
    ['dataCASCO', 'CASCO'],
    ['dataRovinieta', 'Rovinieta'],
    ['dataRevizie', 'Revizie']
  ];

  for (var i = 0; i < masini.length; i++) {
    var m = masini[i];
    if (m.activ === false) continue;

    for (var j = 0; j < documente.length; j++) {
      var camp = documente[j][0];
      var eticheta = documente[j][1];
      if (!m[camp]) continue;

      var zile = diferentaZile_(aziText, m[camp]);
      if (zile <= zilePrag) {
        alerte.push({
          tip: 'document',
          categorie: eticheta,
          masinaId: m.id,
          titlu: eticheta + ' - ' + m.marca + ' ' + m.model + ' (' + m.nrInmatriculare + ')',
          data: m[camp],
          zileRamase: zile,
          severitate: zile < 0 ? 'expirat' : (zile <= 7 ? 'urgent' : 'atentie')
        });
      }
    }
  }

  var amenzi = citesteTot_('Amenzi');
  for (var k = 0; k < amenzi.length; k++) {
    var a = amenzi[k];
    if (a.status === 'platita' || a.status === 'anulata' || a.status === 'contestata') continue;
    if (!a.termenPlata) continue;

    var zileAmenda = diferentaZile_(aziText, a.termenPlata);
    if (zileAmenda <= zilePrag) {
      alerte.push({
        tip: 'amenda',
        categorie: 'Amenda',
        masinaId: a.masinaId,
        titlu: 'Amenda ' + (a.nrProcesVerbal || '#' + a.id) + ' - termen de plata',
        data: a.termenPlata,
        zileRamase: zileAmenda,
        severitate: zileAmenda < 0 ? 'expirat' : (zileAmenda <= 7 ? 'urgent' : 'atentie')
      });
    }
  }

  var rezervari = citesteTot_('Rezervari');
  for (var l = 0; l < rezervari.length; l++) {
    var r = rezervari[l];
    if (r.status !== 'activa') continue;

    var zileRetur = diferentaZile_(aziText, r.dataEnd);
    if (zileRetur <= 1) {
      alerte.push({
        tip: 'retur',
        categorie: 'Retur',
        masinaId: r.masinaId,
        rezervareId: r.id,
        titlu: 'Retur masina - rezervarea #' + r.id,
        data: r.dataEnd,
        zileRamase: zileRetur,
        severitate: zileRetur < 0 ? 'expirat' : 'urgent'
      });
    }
  }

  alerte.sort(function (a, b) { return a.zileRamase - b.zileRamase; });
  return alerte;
}

function diferentaZile_(dataDeLa, dataPanaLa) {
  var a = parseData_(dataDeLa);
  var b = parseData_(dataPanaLa);
  if (!a || !b) return 99999;
  return Math.round((b - a) / 86400000);
}

function parseData_(text) {
  if (!text) return null;
  var parti = String(text).trim().substring(0, 10).split('-');
  if (parti.length !== 3) return null;
  return Date.UTC(Number(parti[0]), Number(parti[1]) - 1, Number(parti[2]));
}

// ==========================================================================
// ALERTE PE EMAIL
// ==========================================================================

function trimiteAlerteZilnice() {
  trimiteAlerte_();
}

function trimiteAlerte_() {
  var alerte = calculeazaAlerte_();
  if (!alerte.length) {
    return { trimis: false, mesaj: 'Nicio alerta activa.' };
  }

  var setari = citesteSetari_();
  var destinatar = setari.emailAlerte || EMAIL_ALERTE || Session.getEffectiveUser().getEmail();
  if (!destinatar) {
    return { trimis: false, mesaj: 'Nu este configurata nicio adresa de email.' };
  }

  var expirate = alerte.filter(function (a) { return a.severitate === 'expirat'; });
  var urgente = alerte.filter(function (a) { return a.severitate === 'urgent'; });

  var html = '<div style="font-family:Arial,sans-serif;max-width:640px">';
  html += '<h2 style="color:#23262f">Alerte Rent a Car</h2>';
  html += '<p style="color:#657590">Raport generat pe ' + Utilities.formatDate(new Date(), fusOrar_(), 'dd.MM.yyyy') + '</p>';
  html += '<p><b>' + expirate.length + '</b> expirate &middot; <b>' + urgente.length + '</b> urgente &middot; <b>' + alerte.length + '</b> in total</p>';
  html += '<table style="border-collapse:collapse;width:100%">';
  html += '<tr style="background:#23262f;color:#fff"><th style="padding:8px;text-align:left">Tip</th><th style="padding:8px;text-align:left">Descriere</th><th style="padding:8px;text-align:left">Data</th><th style="padding:8px;text-align:left">Status</th></tr>';

  for (var i = 0; i < alerte.length; i++) {
    var a = alerte[i];
    var culoare = a.severitate === 'expirat' ? '#dc2626' : (a.severitate === 'urgent' ? '#ea580c' : '#ca8a04');
    var statusText = a.zileRamase < 0
      ? 'Expirat de ' + Math.abs(a.zileRamase) + ' zile'
      : (a.zileRamase === 0 ? 'Expira azi' : 'In ' + a.zileRamase + ' zile');

    html += '<tr style="border-bottom:1px solid #eceef2">';
    html += '<td style="padding:8px">' + a.categorie + '</td>';
    html += '<td style="padding:8px">' + a.titlu + '</td>';
    html += '<td style="padding:8px">' + a.data + '</td>';
    html += '<td style="padding:8px;color:' + culoare + ';font-weight:bold">' + statusText + '</td>';
    html += '</tr>';
  }

  html += '</table></div>';

  MailApp.sendEmail({
    to: destinatar,
    subject: 'Alerte Rent a Car: ' + expirate.length + ' expirate, ' + urgente.length + ' urgente',
    htmlBody: html
  });

  return { trimis: true, destinatar: destinatar, numarAlerte: alerte.length };
}

// ==========================================================================
// UTILITARE
// ==========================================================================

function json_(obiect) {
  return ContentService
    .createTextOutput(JSON.stringify(obiect))
    .setMimeType(ContentService.MimeType.JSON);
}
