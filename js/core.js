/* ============================================================================
 * File: js/core.js (v1.0)
 * URL Backend, Hybrid Storage (Firebase/Sheets), Auth, State Global,
 * Helper Multi-Mapel & Multi-Kelas (Pasangan Mapel+Kelas), Kalender, Utilitas
 * ============================================================================ */

const DEFAULT_API_URL = "https:/" + "/" + ["script", "google", "com"].join(".") +
  "/macros/s/AKfycbxXEyLxcu3NG_8or10X2bVWW1JENVXcy2rHbHZeXZPhiIWxbvKVrBXn6ZpdKnf2sV2I/exec";
const DEFAULT_FIREBASE_URL = "https:/" + "/" + [
  "perangkat-ajar-sman1cb-default-rtdb",
  "asia-southeast1",
  "firebasedatabase",
  "app"
].join(".");
const FB_ROOT = "perangkat_ajar";
const LS_BOOT_KEY = "sman1cb_boot_v1";
const LS_LAST_GURU_KEY = "sman1cb_last_guru_v1";

let API_URL = "";
let APP_CFG = {};
let firebaseBootReady = false;
let guruActiveIdx = -1;
let currentUser = null;
let bankCPData = [];
let perangkatData = { tps: [], promes: {}, promesWeeks: {}, jpMap: {}, polaMap: {}, kktpRubriks: {}, jpPerPekan: 3 };
let arsipData = [];
let uploadedFile = null;
let lastGenerated = null;
let timerInterval = null;
let dragSrcId = null;
let ampuanDraft = [];
let selectedCetakCPIds = new Set();
let cetakCPInitialized = false;

// ============================================================================
// HELPER PENUGASAN MULTI-MAPEL & MULTI-KELAS GURU
// ============================================================================
function normalizePenugasanList(rawList, fallbackMapelStr) {
  const validKelas = ["X", "XI", "XII"];
  const out = [];
  const seen = {};

  function add(mapel, kelasList) {
    const m = String(mapel || "").trim();
    if (!m) return;
    const key = m.toLowerCase();
    const cleanK = (Array.isArray(kelasList) ? kelasList : validKelas)
      .map(k => String(k || "").trim().toUpperCase())
      .filter(k => validKelas.indexOf(k) !== -1);
    const uniqK = cleanK.length ? validKelas.filter(k => cleanK.indexOf(k) !== -1) : validKelas.slice();
    if (seen[key]) {
      uniqK.forEach(k => { if (seen[key].kelasList.indexOf(k) === -1) seen[key].kelasList.push(k); });
      seen[key].kelasList = validKelas.filter(k => seen[key].kelasList.indexOf(k) !== -1);
    } else {
      const rec = { mapel: m, kelasList: uniqK };
      seen[key] = rec;
      out.push(rec);
    }
  }

  if (Array.isArray(rawList) && rawList.length) {
    rawList.forEach(it => { if (it && it.mapel) add(it.mapel, it.kelasList); });
  }
  if (!out.length && fallbackMapelStr) {
    String(fallbackMapelStr).split(";").forEach(m => add(m, validKelas));
  }
  return out;
}

function getTeacherPenugasan() {
  if (!currentUser) return [];
  return normalizePenugasanList(currentUser.penugasan, currentUser.mapel);
}

function getTeacherMapels() {
  return getTeacherPenugasan().map(p => p.mapel);
}

function getKelasForMapel(mapel) {
  const m = String(mapel || "").trim().toLowerCase();
  const pen = getTeacherPenugasan();
  const found = pen.find(p => p.mapel.toLowerCase() === m);
  return found && found.kelasList.length ? found.kelasList.slice() : ["X", "XI", "XII"];
}

function isKurikulumUser() {
  return Boolean(currentUser && String(currentUser.role || "").toLowerCase() === "kurikulum");
}

function getMasterMapelNames() {
  const set = [];
  const seen = {};
  (APP_CFG.masterMapel || []).forEach(m => {
    const n = String(m.nama || "").trim();
    if (n && !seen[n.toLowerCase()]) { seen[n.toLowerCase()] = true; set.push(n); }
  });
  getTeacherMapels().forEach(n => {
    if (n && !seen[n.toLowerCase()]) { seen[n.toLowerCase()] = true; set.push(n); }
  });
  return set;
}

function getDefaultJpForMapel(mapel) {
  const m = String(mapel || "").trim().toLowerCase();
  const found = (APP_CFG.masterMapel || []).find(x => String(x.nama || "").trim().toLowerCase() === m);
  return found && found.jpDefault ? Number(found.jpDefault) : Number(perangkatData.jpPerPekan || 3);
}

function makePairKey(mapel, kelas) {
  return `${String(mapel || "").trim().toLowerCase()}||${String(kelas || "XII").trim().toUpperCase()}`;
}

function getJpForPair(mapel, kelas) {
  const key = makePairKey(mapel, kelas);
  if (perangkatData.jpMap && perangkatData.jpMap[key]) {
    return Number(perangkatData.jpMap[key]);
  }
  return getDefaultJpForMapel(mapel);
}

function setJpForPair(mapel, kelas, jpVal) {
  if (!perangkatData.jpMap || typeof perangkatData.jpMap !== "object") perangkatData.jpMap = {};
    if (!perangkatData.polaMap || typeof perangkatData.polaMap !== "object") perangkatData.polaMap = {};
  const val = Math.max(1, Math.min(12, Number(jpVal || 3)));
  perangkatData.jpMap[makePairKey(mapel, kelas)] = val;
  perangkatData.jpPerPekan = val;
}

function tpMatchesMapel(tp, mapel) {
  const target = String(mapel || "").trim().toLowerCase();
  if (!target || target === "all") return true;
  const tpM = String(tp.mapel || "").trim().toLowerCase();
  if (!tpM) {
    const primary = (getTeacherMapels()[0] || "").toLowerCase();
    return target === primary;
  }
  return tpM === target;
}

function getTpsForPair(mapel, kelas) {
  return (perangkatData.tps || []).filter(t => tpMatchesMapel(t, mapel) && t.kelas === kelas);
}

function populateMapelSelect(selectId, mapelList, includeAllLabel) {
  const el = document.getElementById(selectId);
  if (!el) return "";
  const prev = el.value;
  const opts = [];
  if (includeAllLabel) opts.push(`<option value="ALL">${esc(includeAllLabel)}</option>`);
  mapelList.forEach(m => opts.push(`<option value="${esc(m)}">${esc(m)}</option>`));
  if (!opts.length) opts.push('<option value="">(Atur Mapel di Dashboard)</option>');
  el.innerHTML = opts.join("");
  const validValues = (includeAllLabel ? ["ALL"] : []).concat(mapelList);
  if (prev && validValues.indexOf(prev) !== -1) el.value = prev;
  else if (validValues.length) el.value = validValues[0];
  return el.value;
}

function populateKelasSelect(selectId, mapel, includeAllLabel) {
  const el = document.getElementById(selectId);
  if (!el) return "";
  const prev = el.value;
  let kelasList = [];
  if (!mapel || mapel === "ALL") {
    const set = new Set();
    getTeacherPenugasan().forEach(p => p.kelasList.forEach(k => set.add(k)));
    kelasList = ["X", "XI", "XII"].filter(k => set.has(k));
    if (!kelasList.length) kelasList = ["X", "XI", "XII"];
  } else {
    kelasList = getKelasForMapel(mapel);
  }
  const opts = [];
  if (includeAllLabel) opts.push(`<option value="ALL">${esc(includeAllLabel)}</option>`);
  kelasList.forEach(k => {
    const fase = k === "X" ? "Fase E" : "Fase F";
    opts.push(`<option value="${k}">Kelas ${k} (${fase})</option>`);
  });
  el.innerHTML = opts.join("");
  const valid = (includeAllLabel ? ["ALL"] : []).concat(kelasList);
  if (prev && valid.indexOf(prev) !== -1) el.value = prev;
  else if (valid.length) el.value = valid[0];
  return el.value;
}


// ============================================================================
// STRICT FILTERING CP (HANYA MAPEL & KELAS AMPUAN, KECUALI KURIKULUM)
// ============================================================================
function cpMatchesKelas(faseKelas, kls) {
  const fk = String(faseKelas || "").trim();
  if (!fk) return true;
  if (kls === "XII") return /\bXII\b/i.test(fk) || (/fase\s*f/i.test(fk) && !/\bXI\b/i.test(fk)) || /XI\s*[–\-]\s*XII/i.test(fk);
  if (kls === "XI") return /\bXI\b/i.test(fk) || (/fase\s*f/i.test(fk) && !/\bXII\b/i.test(fk)) || /XI\s*[–\-]\s*XII/i.test(fk);
  if (kls === "X") return /\bX\b/i.test(fk) || /fase\s*e/i.test(fk);
  return true;
}

function teacherCanSeeCP(cpObj) {
  if (!cpObj) return false;
  if (isKurikulumUser()) return true;
  const pen = getTeacherPenugasan();
  const cpM = String(cpObj.mapel || "").trim().toLowerCase();
  const matchPen = pen.find(p => p.mapel.toLowerCase() === cpM);
  if (!matchPen) return false;
  return matchPen.kelasList.some(k => cpMatchesKelas(cpObj.faseKelas, k));
}

function getAllowedBankCP(mapelFilter, kelasFilter) {
  const mTarget = String(mapelFilter || "").trim().toLowerCase();
  const kTarget = String(kelasFilter || "").trim().toUpperCase();
  return (bankCPData || []).filter(c => {
    if (!teacherCanSeeCP(c)) return false;
    if (mTarget && mTarget !== "all") {
      if (String(c.mapel || "").trim().toLowerCase() !== mTarget) return false;
    }
    if (kTarget && kTarget !== "ALL") {
      if (!cpMatchesKelas(c.faseKelas, kTarget)) return false;
    }
    return true;
  });
}

function populateCpFaseKelasSelect(mapel) {
  const el = document.getElementById("cpFaseKelas");
  if (!el) return;
  const prev = el.value;
  let opts = [];
  if (isKurikulumUser()) {
    opts = ["Fase E / X", "Fase F / XI", "Fase F / XII", "Fase F / XI–XII"];
  } else {
    const kList = getKelasForMapel(mapel);
    if (kList.indexOf("X") !== -1) opts.push("Fase E / X");
    if (kList.indexOf("XI") !== -1) opts.push("Fase F / XI");
    if (kList.indexOf("XII") !== -1) opts.push("Fase F / XII");
    if (kList.indexOf("XI") !== -1 && kList.indexOf("XII") !== -1) opts.push("Fase F / XI–XII");
    if (!opts.length) opts = ["Fase E / X", "Fase F / XI", "Fase F / XII"];
  }
  el.innerHTML = opts.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join("");
  if (prev && opts.indexOf(prev) !== -1) el.value = prev;
  else el.value = opts[opts.length - 1];
}

// ============================================================================
// POLA MASUK JP BILANGAN BULAT & KALKULATOR KUOTA PER SEMESTER
// ============================================================================
function getDefaultPolaForJp(jp) {
  const n = Math.max(1, Math.round(Number(jp || 3)));
  if (n === 1) return [1];
  if (n === 2) return [2];
  if (n === 3) return [3];
  if (n === 4) return [2, 2];
  if (n === 5) return [3, 2];
  if (n === 6) return [3, 3];
  if (n === 7) return [3, 2, 2];
  if (n === 8) return [3, 3, 2];
  return [n];
}

function parseIntegerPolaStr(str) {
  return String(str || "")
    .split(/[,;\s+]+/)
    .map(s => Math.round(Number(s.replace(",", "."))))
    .filter(n => !isNaN(n) && n > 0 && n <= 24);
}

function getPolaForPair(mapel, kelas) {
  const key = makePairKey(mapel, kelas);
  const jp = getJpForPair(mapel, kelas);
  if (perangkatData.polaMap && Array.isArray(perangkatData.polaMap[key]) && perangkatData.polaMap[key].length) {
    const clean = perangkatData.polaMap[key].map(x => Math.max(1, Math.round(Number(x)))).filter(x => x > 0);
    if (clean.length && clean.reduce((a, b) => a + b, 0) === jp) return clean;
  }
  return getDefaultPolaForJp(jp);
}

function setPolaForPair(mapel, kelas, polaArr) {
  if (!perangkatData.polaMap || typeof perangkatData.polaMap !== "object") perangkatData.polaMap = {};
  const clean = (Array.isArray(polaArr) ? polaArr : [])
    .map(x => Math.max(1, Math.round(Number(x))))
    .filter(x => !isNaN(x) && x > 0);
  if (!clean.length) return;
  const total = clean.reduce((a, b) => a + b, 0);
  perangkatData.polaMap[makePairKey(mapel, kelas)] = clean;
  setJpForPair(mapel, kelas, total);
}

function buildIntegerMeetingPattern(totalJP, polaMasuk) {
  const total = Math.max(1, Math.round(Number(totalJP || 2)));
  const pola = (Array.isArray(polaMasuk) && polaMasuk.length)
    ? polaMasuk.map(x => Math.max(1, Math.round(Number(x)))).filter(x => x > 0)
    : [3];
  const out = [];
  let rem = total;
  let idx = 0;
  while (rem > 0 && out.length < 120) {
    const slot = pola[idx % pola.length];
    if (rem <= slot) {
      if (rem === 1 && out.length > 0 && out[out.length - 1] >= 3) {
        out[out.length - 1] -= 1;
        out.push(2);
      } else {
        out.push(rem);
      }
      rem = 0;
    } else {
      out.push(slot);
      rem -= slot;
    }
    idx++;
  }
  return out;
}

function buildModulBlockPlan(jpList) {
  const list = Array.isArray(jpList) && jpList.length ? jpList : [3];
  if (list.length <= 8) {
    return {
      isBlockMode: false,
      blocks: list.map((jp, i) => ({
        nomor: i + 1,
        label: `P${i + 1}`,
        jp,
        menit: jp * 45
      }))
    };
  }
  const numBlocks = list.length <= 12 ? 4 : (list.length <= 20 ? 5 : 6);
  const baseSize = Math.floor(list.length / numBlocks);
  const rem = list.length % numBlocks;
  const blocks = [];
  let cursor = 0;
  for (let b = 0; b < numBlocks; b++) {
    const count = baseSize + (b < rem ? 1 : 0);
    const slice = list.slice(cursor, cursor + count);
    const pStart = cursor + 1;
    const pEnd = cursor + count;
    const sumJp = slice.reduce((a, x) => a + x, 0);
    blocks.push({
      nomor: b + 1,
      label: pStart === pEnd ? `P${pStart}` : `P${pStart}–P${pEnd}`,
      jp: sumJp,
      menit: sumJp * 45
    });
    cursor += count;
  }
  return { isBlockMode: true, blocks };
}

function splitTotalJpEvenlyIntegers(totalJP, numMeetings) {
  const total = Math.max(1, Math.round(Number(totalJP || 2)));
  const ptm = Math.max(1, Math.min(total, Math.round(Number(numMeetings || 1))));
  const base = Math.floor(total / ptm);
  const rem = total % ptm;
  const arr = [];
  for (let i = 0; i < ptm; i++) arr.push(base + (i < rem ? 1 : 0));
  return arr;
}

function getQuotaStats(mapel, kelas, excludeTpId) {
  const jpPkn = getJpForPair(mapel, kelas);
  const pola = getPolaForPair(mapel, kelas);
  const pknGanjil = sumPekanEfektif(kelas, "Ganjil");
  const pknGenap = sumPekanEfektif(kelas, "Genap");
  const kuotaGanjil = pknGanjil * jpPkn;
  const kuotaGenap = pknGenap * jpPkn;

  const tps = getTpsForPair(mapel, kelas).filter(t => !excludeTpId || t.id !== excludeTpId);
  const usedGanjil = tps.filter(t => t.semester === "Ganjil").reduce((a, b) => a + Math.round(Number(b.jp || 0)), 0);
  const usedGenap = tps.filter(t => t.semester === "Genap").reduce((a, b) => a + Math.round(Number(b.jp || 0)), 0);

  return {
    jpPkn,
    pola,
    pknGanjil,
    pknGenap,
    pknTotal: pknGanjil + pknGenap,
    kuotaGanjil,
    kuotaGenap,
    kuotaTotal: kuotaGanjil + kuotaGenap,
    usedGanjil,
    usedGenap,
    usedTotal: usedGanjil + usedGenap,
    sisaGanjil: kuotaGanjil - usedGanjil,
    sisaGenap: kuotaGenap - usedGenap,
    sisaTotal: (kuotaGanjil + kuotaGenap) - (usedGanjil + usedGenap)
  };
}

function reconcilePromesWithTp(tpObj) {
  if (!tpObj || !perangkatData.promes) return;
  const mapel = tpObj.mapel || getTeacherMapels()[0] || "";
  const kls = tpObj.kelas || "XII";
  ["Ganjil", "Genap"].forEach(sem => {
    const key = `${String(mapel).trim().toLowerCase()}||${kls}_${sem}`;
    const grid = perangkatData.promes[key];
    if (!grid || !grid[tpObj.id]) return;
    if (tpObj.semester !== sem) {
      delete grid[tpObj.id];
      return;
    }
    const targetJp = Math.max(0, Math.round(Number(tpObj.jp || 0)));
    const entries = Object.keys(grid[tpObj.id]).sort();
    let running = 0;
    entries.forEach(cellKey => {
      const val = Number(grid[tpObj.id][cellKey]);
      if (!isNaN(val) && val > 0) {
        if (running + val > targetJp) {
          const allowed = Math.max(0, targetJp - running);
          grid[tpObj.id][cellKey] = allowed > 0 ? String(allowed) : "";
          running += allowed;
        } else {
          running += val;
        }
      }
    });
  });
}

function refreshAllAmpuanSelectors() {
  const myMapels = getTeacherMapels();
  const cpFormMapels = isKurikulumUser() ? getMasterMapelNames() : myMapels;

  // Bank CP
  const cpM = populateMapelSelect("cpMapel", cpFormMapels);
  populateCpFaseKelasSelect(cpM);
  populateMapelSelect("filterCPMapel", isKurikulumUser() ? getMasterMapelNames() : myMapels, isKurikulumUser() ? "Semua Mapel Sekolah" : (myMapels.length > 1 ? "Semua Mapel Saya" : ""));

  // TP & ATP
  const tpM = populateMapelSelect("tpMapel", myMapels);
  populateKelasSelect("tpKelas", tpM);

  // KKTP
  const kkM = populateMapelSelect("kktpMapel", myMapels);
  populateKelasSelect("kktpKelas", kkM);

  // Prota & Promes
  const prM = populateMapelSelect("protaMapel", myMapels);
  populateKelasSelect("protaKelas", prM);

  // Cetak Hulu
  const ctM = populateMapelSelect("cetakMapel", myMapels);
  populateKelasSelect("cetakKelas", ctM);

  // Monitoring & Generator Modul
  const mnM = populateMapelSelect("monMapel", myMapels, myMapels.length > 1 ? "Semua Mapel Saya" : "");
  populateKelasSelect("monKelas", mnM, "Semua Kelas");

  const modM = populateMapelSelect("mMapel", myMapels);
  populateKelasSelect("mKelas", modM);

  fillCPSelects();
}

// ============================================================================
// HELPER STANDAR KKTP & KALENDER PER JENJANG (X, XI, XII)
// ============================================================================
function getStandarKktp() {
  const list = APP_CFG && Array.isArray(APP_CFG.standarKktp) && APP_CFG.standarKktp.length
    ? APP_CFG.standarKktp
    : [
        { level: 1, predikat: "Baru Berkembang", batasBawah: 0, batasAtas: 55, statusTuntas: "Belum Tuntas", tindakLanjut: "Belum mencapai ketuntasan; remedial di seluruh bagian materi." },
        { level: 2, predikat: "Layak", batasBawah: 56, batasAtas: 74, statusTuntas: "Belum Tuntas", tindakLanjut: "Belum mencapai ketuntasan; remedial di bagian yang diperlukan." },
        { level: 3, predikat: "Cakap", batasBawah: 75, batasAtas: 85, statusTuntas: "Tuntas", tindakLanjut: "Sudah mencapai ketuntasan; tidak perlu remedial." },
        { level: 4, predikat: "Mahir", batasBawah: 86, batasAtas: 100, statusTuntas: "Tuntas", tindakLanjut: "Sudah mencapai ketuntasan; perlu pengayaan atau tantangan lebih." }
      ];
  return list.slice(0, 4);
}

function getKalForKelas(k, kelas) {
  const total = Math.max(1, Number(k.totalPekan || 4));
  let ne = 0;
  let kode = "";
  if (kelas === "X") {
    ne = k.tdkEfektifX !== undefined ? Number(k.tdkEfektifX) : Number(k.pekanTidakEfektif || 0);
    kode = k.kodeX !== undefined ? String(k.kodeX) : String(k.kodeDefault || "");
  } else if (kelas === "XII") {
    ne = k.tdkEfektifXII !== undefined ? Number(k.tdkEfektifXII) : Number(k.pekanTidakEfektif || 0);
    kode = k.kodeXII !== undefined ? String(k.kodeXII) : String(k.kodeDefault || "");
  } else {
    ne = k.tdkEfektifXI !== undefined ? Number(k.tdkEfektifXI) : Number(k.pekanTidakEfektif || 0);
    kode = k.kodeXI !== undefined ? String(k.kodeXI) : String(k.kodeDefault || "");
  }
  ne = Math.min(total, Math.max(0, isNaN(ne) ? 0 : ne));
  return { total, tdkEfektif: ne, efektif: Math.max(0, total - ne), kode: kode.trim() };
}

function sumPekanEfektif(kelas, semFilter) {
  return (APP_CFG.kalender || [])
    .filter(k => !semFilter || k.semester === semFilter)
    .reduce((acc, k) => acc + getKalForKelas(k, kelas).efektif, 0);
}

// ============================================================================
// INIT, API, FIREBASE + LOCALSTORAGE CACHE, SEARCHABLE LOGIN & SERVER STATUS
// ============================================================================
function setServerStatus(isOnline) {
  const el = document.getElementById("lblServerStatus");
  if (!el) return;
  el.className = "pill pill-conn " + (isOnline ? "pill-online" : "pill-offline");
  el.innerHTML = '<span class="conn-dot"></span>' + (isOnline ? "Terhubung" : "Terputus");
}

window.addEventListener("online", () => setServerStatus(true));
window.addEventListener("offline", () => setServerStatus(false));

function initApp() {
  setServerStatus(navigator.onLine !== false);
  const savedLocal = localStorage.getItem("sman1cb_api_url_v2");
  if (DEFAULT_API_URL && DEFAULT_API_URL.indexOf("http") === 0) {
    API_URL = DEFAULT_API_URL;
  } else if (savedLocal && savedLocal.indexOf("http") === 0) {
    API_URL = savedLocal;
  } else {
    document.getElementById("setupUrlBox").classList.remove("hidden");
    return;
  }
  bootstrap();
}

function saveLocalApiUrl() {
  const val = document.getElementById("inputApiUrl").value.trim();
  const expectedPrefix = "https:/" + "/" + ["script", "google", "com"].join(".") + "/";
  if (val.indexOf(expectedPrefix) !== 0) {
    showLoginAlert("URL harus diawali alamat Web App Google Apps Script (/exec).", "err");
    return;
  }
  localStorage.setItem("sman1cb_api_url_v2", val);
  API_URL = val;
  document.getElementById("setupUrlBox").classList.add("hidden");
  bootstrap();
}

async function apiPost(body) {
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
      redirect: "follow"
    });
    const data = await res.json();
    setServerStatus(true);
    if (!data.ok) throw new Error(data.error || "Permintaan gagal.");
    return data.data;
  } catch (err) {
    if (!navigator.onLine || /failed to fetch|networkerror|load failed/i.test(String(err.message || err))) {
      setServerStatus(false);
    }
    throw err;
  }
}

function getFirebaseBase() {
  const cfgUrl = (APP_CFG && APP_CFG.firebaseDbUrl) ? String(APP_CFG.firebaseDbUrl).trim() : "";
  const raw = cfgUrl || DEFAULT_FIREBASE_URL;
  return raw ? raw.replace(/\/+$/, "") : "";
}

function useFirebase() {
  const base = getFirebaseBase();
  return Boolean(base && base.indexOf("https:") === 0);
}

function fbUrl(subPath) {
  return `${getFirebaseBase()}/${FB_ROOT}/${String(subPath || "").replace(/^\/+/, "")}.json`;
}

async function fbGet(subPath) {
  try {
    const res = await fetch(fbUrl(subPath));
    if (!res.ok) throw new Error("Firebase GET gagal (" + res.status + ")");
    setServerStatus(true);
    return await res.json();
  } catch (err) {
    if (!navigator.onLine || /failed to fetch|networkerror|load failed/i.test(String(err.message || err))) {
      setServerStatus(false);
    }
    throw err;
  }
}

async function fbPut(subPath, payload) {
  try {
    const res = await fetch(fbUrl(subPath), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("Firebase PUT gagal (" + res.status + ")");
    setServerStatus(true);
    return await res.json();
  } catch (err) {
    if (!navigator.onLine || /failed to fetch|networkerror|load failed/i.test(String(err.message || err))) {
      setServerStatus(false);
    }
    throw err;
  }
}

function applyBootstrapConfig(cfg) {
  if (!cfg || typeof cfg !== "object") return;
  APP_CFG = cfg;
  const schoolName = cfg.sekolah || "SMAN 1 Cabangbungin";
  const hdrEl = document.getElementById("hdrSekolah");
  if (hdrEl) hdrEl.textContent = "Perangkat Ajar Digital — " + schoolName;
  const loginSchoolEl = document.getElementById("loginSchoolName");
  if (loginSchoolEl) loginSchoolEl.textContent = schoolName;

  // Logo sekolah lokal (logo.png) langsung aktif instan di login & topbar; fallback ke Drive jika file lokal tidak ada
  const driveLogoUrl = cfg.logoThumbUrl || "";
  ["loginLogo", "topbarLogo"].forEach(id => {
    const img = document.getElementById(id);
    if (img && driveLogoUrl) {
      img.onerror = () => {
        img.onerror = null;
        img.src = driveLogoUrl;
      };
    }
  });

  const gurus = Array.isArray(cfg.gurus) ? cfg.gurus : [];
  const statusEl = document.getElementById("loginGuruStatus");
  if (statusEl) {
    statusEl.textContent = gurus.length
      ? `${gurus.length} guru terdaftar — ketik sebagian nama untuk cari cepat.`
      : "Belum ada data guru di database.";
  }

  // Ingat nama guru terakhir di perangkat ini agar tidak perlu cari ulang
  const curId = document.getElementById("loginGuru")?.value || "";
  const lastId = localStorage.getItem(LS_LAST_GURU_KEY) || "";
  if (!curId && lastId && gurus.length) {
    const found = gurus.find(g => g.id === lastId);
    if (found) selectLoginGuru(found.id, true);
  }
}

async function bootstrap() {
  hideAlert();
  hideLoginAlert();

  // 1. INSTANT LOAD (< 50 ms) dari cache browser localStorage
  let hasCached = false;
  try {
    const rawCache = localStorage.getItem(LS_BOOT_KEY);
    if (rawCache) {
      const parsed = JSON.parse(rawCache);
      if (parsed && Array.isArray(parsed.gurus) && parsed.gurus.length) {
        applyBootstrapConfig(parsed);
        hasCached = true;
      }
    }
  } catch (e) {}

  // 2. Pulihkan sesi aktif langsung jika sudah login di tab ini
  const savedUser = sessionStorage.getItem("sman1cb_user_v2");
  const refreshPromise = fetchFreshBootstrap(hasCached);

  if (savedUser) {
    showLoading("Memulihkan Sesi...", "Menyiapkan data perangkat ajar Anda");
    try {
      currentUser = JSON.parse(savedUser);
      if (!hasCached) await refreshPromise;
      await enterApp(null);
      refreshPromise.catch(() => {});
      return;
    } catch (e) {
      hideLoading();
      sessionStorage.removeItem("sman1cb_user_v2");
    }
  }

  try {
    await refreshPromise;
  } catch (err) {
    if (!hasCached) {
      showLoginAlert("Gagal terhubung ke server: " + err.message, "err");
      document.getElementById("setupUrlBox").classList.remove("hidden");
    }
  }
}

async function fetchFreshBootstrap(silentFail) {
  // Prioritas 1: Baca langsung dari Firebase Realtime Database (< 200 ms, kuat 100+ guru serentak)
  if (useFirebase()) {
    try {
      const fbBoot = await fbGet("bootstrap");
      if (fbBoot && Array.isArray(fbBoot.gurus) && fbBoot.gurus.length) {
        firebaseBootReady = true;
        if (!fbBoot.firebaseDbUrl) fbBoot.firebaseDbUrl = getFirebaseBase();
        applyBootstrapConfig(fbBoot);
        try { localStorage.setItem(LS_BOOT_KEY, JSON.stringify(fbBoot)); } catch (e) {}
        return fbBoot;
      }
    } catch (e) {
      // Lanjut fallback ke Apps Script bila Firebase belum disinkron atau bermasalah
    }
  }

  // Prioritas 2: Fallback ke Apps Script bootstrap (sudah di-cache RAM 10 menit di server)
  try {
    const gasBoot = await apiPost({ action: "bootstrap" });
    applyBootstrapConfig(gasBoot);
    try { localStorage.setItem(LS_BOOT_KEY, JSON.stringify(gasBoot)); } catch (e) {}
    return gasBoot;
  } catch (err) {
    if (!silentFail) throw err;
    return null;
  }
}

// ============================================================================
// PENCARIAN NAMA GURU INSTAN (SIAP 100+ GURU, RAMAH HP)
// ============================================================================
function openGuruDropdown() {
  renderGuruDropdown(document.getElementById("loginGuruSearch")?.value || "");
}

function filterLoginGuru() {
  const q = document.getElementById("loginGuruSearch").value;
  document.getElementById("loginGuru").value = "";
  const clearBtn = document.getElementById("btnClearGuru");
  if (clearBtn) clearBtn.classList.toggle("hidden", !q.trim());
  guruActiveIdx = -1;
  renderGuruDropdown(q);
}

function renderGuruDropdown(query) {
  const listEl = document.getElementById("loginGuruList");
  if (!listEl) return;
  const gurus = Array.isArray(APP_CFG.gurus) ? APP_CFG.gurus : [];
  const q = String(query || "").trim().toLowerCase();
  const filtered = q
    ? gurus.filter(g => (g.nama + " " + (g.mapel || "")).toLowerCase().includes(q))
    : gurus;

  if (!filtered.length) {
    listEl.innerHTML = `<div class="guru-empty">${gurus.length ? 'Nama guru tidak ditemukan.' : 'Memuat daftar guru...'}</div>`;
  } else {
    listEl.innerHTML = filtered.slice(0, 60).map((g, idx) => `
      <div class="guru-option${idx === guruActiveIdx ? ' active' : ''}"
           data-id="${esc(g.id)}"
           onmousedown="event.preventDefault(); selectLoginGuru('${esc(g.id)}', false)">
        <span class="guru-option-name">${esc(g.nama)}</span>
        ${g.mapel ? `<span class="guru-option-mapel">${esc(g.mapel.split(";")[0])}</span>` : ''}
      </div>
    `).join("");
  }
  listEl.classList.remove("hidden");
}

function selectLoginGuru(guruId, isSilent) {
  const gurus = Array.isArray(APP_CFG.gurus) ? APP_CFG.gurus : [];
  const found = gurus.find(g => g.id === guruId);
  if (!found) return;
  document.getElementById("loginGuru").value = found.id;
  document.getElementById("loginGuruSearch").value = found.nama;
  const clearBtn = document.getElementById("btnClearGuru");
  if (clearBtn) clearBtn.classList.remove("hidden");
  const listEl = document.getElementById("loginGuruList");
  if (listEl) listEl.classList.add("hidden");
  if (!isSilent) {
    try { localStorage.setItem(LS_LAST_GURU_KEY, found.id); } catch (e) {}
    const pinEl = document.getElementById("loginPin");
    if (pinEl) setTimeout(() => pinEl.focus(), 30);
  }
}

function clearLoginGuru() {
  document.getElementById("loginGuru").value = "";
  const inp = document.getElementById("loginGuruSearch");
  inp.value = "";
  document.getElementById("btnClearGuru").classList.add("hidden");
  inp.focus();
  renderGuruDropdown("");
}

function onGuruSearchKeydown(e) {
  const listEl = document.getElementById("loginGuruList");
  if (!listEl || listEl.classList.contains("hidden")) return;
  const items = Array.from(listEl.querySelectorAll(".guru-option"));
  if (!items.length) return;
  if (e.key === "ArrowDown") {
    e.preventDefault();
    guruActiveIdx = Math.min(items.length - 1, guruActiveIdx + 1);
    items.forEach((el, i) => el.classList.toggle("active", i === guruActiveIdx));
    items[guruActiveIdx].scrollIntoView({ block: "nearest" });
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    guruActiveIdx = Math.max(0, guruActiveIdx - 1);
    items.forEach((el, i) => el.classList.toggle("active", i === guruActiveIdx));
    items[guruActiveIdx].scrollIntoView({ block: "nearest" });
  } else if (e.key === "Enter") {
    e.preventDefault();
    const pick = items[guruActiveIdx >= 0 ? guruActiveIdx : 0];
    if (pick) selectLoginGuru(pick.getAttribute("data-id"), false);
  }
}

function togglePinVisibility() {
  const inp = document.getElementById("loginPin");
  const btn = document.getElementById("btnTogglePin");
  if (!inp || !btn) return;
  const show = inp.type === "password";
  inp.type = show ? "text" : "password";
  btn.textContent = show ? "🙈" : "👁️";
}

document.addEventListener("click", (e) => {
  const wrap = document.getElementById("guruPickerWrap");
  const listEl = document.getElementById("loginGuruList");
  if (wrap && listEl && !wrap.contains(e.target)) {
    listEl.classList.add("hidden");
  }
});

// ============================================================================
// LOGIN & ENTER APP (SINGLE-REQUEST ARCHITECTURE)
// ============================================================================
function showLoginAlert(msg, type) {
  const el = document.getElementById("loginAlert");
  if (!el) { showAlert(msg, type); return; }
  el.textContent = msg;
  el.className = "alert show alert-" + (type || "err");
}

function hideLoginAlert() {
  const el = document.getElementById("loginAlert");
  if (el) el.className = "alert";
}

async function doLogin() {
  hideLoginAlert();
  hideAlert();
  let guruId = document.getElementById("loginGuru").value.trim();
  const typedName = (document.getElementById("loginGuruSearch").value || "").trim().toLowerCase();
  if (!guruId && typedName && Array.isArray(APP_CFG.gurus)) {
    const exact = APP_CFG.gurus.find(g => g.nama.toLowerCase() === typedName);
    if (exact) guruId = exact.id;
  }
  const pin = document.getElementById("loginPin").value.trim();
  if (!guruId) { showLoginAlert("Pilih nama Anda dari daftar guru terlebih dahulu.", "err"); return; }
  if (!pin) { showLoginAlert("Masukkan PIN akses Anda.", "err"); return; }

  const btn = document.getElementById("btnLogin");
  btn.disabled = true; btn.textContent = "Memeriksa...";
  showLoading("Memverifikasi PIN...", "Menghubungkan ke server sekolah");
  try {
    // Jika Firebase belum disinkron, minta Apps Script kirimkan bundle awal sekaligus dalam 1x request
    const needBundle = !firebaseBootReady;
    const res = await apiPost({ action: "login", guruId, pin, includeBundle: needBundle });
    const bundle = res && res._bundle ? res._bundle : null;
    if (res && res._bundle) delete res._bundle;

    currentUser = res;
    sessionStorage.setItem("sman1cb_user_v2", JSON.stringify(currentUser));
    try { localStorage.setItem(LS_LAST_GURU_KEY, currentUser.id); } catch (e) {}
    await enterApp(bundle);
  } catch (err) {
    hideLoading();
    showLoginAlert(err.message, "err");
  } finally {
    btn.disabled = false; btn.textContent = "Masuk";
  }
}

async function enterApp(initialBundle) {
  showLoading("Menyiapkan Halaman...", "Memuat mapel ampuan, Bank CP, ATP & arsip Anda");
  try {
    currentUser.penugasan = normalizePenugasanList(currentUser.penugasan, currentUser.mapel);
    currentUser.mapelList = currentUser.penugasan.map(p => p.mapel);
    if (currentUser.mapelList.length) currentUser.mapel = currentUser.mapelList[0];
    antuanInitDraft();

    // 1. Muat seluruh data dulu di balik layar sebelum Dashboard ditampilkan
    if (initialBundle) {
      bankCPData = Array.isArray(initialBundle.bankCP) ? initialBundle.bankCP : [];
      applyPerangkatData(initialBundle.perangkat);
      arsipData = Array.isArray(initialBundle.arsip) ? initialBundle.arsip : [];
      fillCPSelects();
    } else {
      await Promise.all([loadBankCP(false), loadPerangkat(), loadArsip(false)]);
    }

    // 2. Isi seluruh komponen Dashboard & dropdown selagi layar masih tertutup loading
    document.getElementById("lblUserName").textContent = `${currentUser.nama} (${currentUser.role})`;
    document.getElementById("dashWelcome").textContent = "Halo, " + currentUser.nama;
    updateDashMetaHeader();

    const isKur = isKurikulumUser();
    document.getElementById("navKurGroup").classList.toggle("hidden", !isKur);
    document.getElementById("navKurBtn").classList.toggle("hidden", !isKur);

    refreshAllAmpuanSelectors();
    renderDashboard();
    goView("dashboard");

    // 3. Tampilkan Dashboard dalam keadaan 100% siap pakai
    document.getElementById("loginView").classList.add("hidden");
    document.getElementById("appTopbar").classList.remove("hidden");
    document.getElementById("globalAlertWrap").classList.remove("hidden");
    document.getElementById("appLayout").classList.remove("hidden");
    document.getElementById("userBar").classList.remove("hidden");
    document.getElementById("btnMenuToggle").classList.remove("hidden");
  } finally {
    hideLoading();
  }
}

function antuanInitDraft() {
  ampuanDraft = getTeacherPenugasan().map(p => ({ mapel: p.mapel, kelasList: p.kelasList.slice() }));
}

function updateDashMetaHeader() {
  const pen = getTeacherPenugasan();
  const ringkas = pen.length
    ? pen.map(p => `${p.mapel} (${p.kelasList.join(", ")})`).join(" | ")
    : (currentUser.mapel || "Guru Mapel");
  document.getElementById("dashMeta").textContent = `${ringkas} • ${APP_CFG.sekolah} • TP ${APP_CFG.tahunPelajaran}`;
}

function logout() {
  sessionStorage.removeItem("sman1cb_user_v2");
  currentUser = null;
  toggleSidebar(false);
  document.getElementById("appLayout").classList.add("hidden");
  document.getElementById("appTopbar").classList.add("hidden");
  document.getElementById("globalAlertWrap").classList.add("hidden");
  document.getElementById("userBar").classList.add("hidden");
  document.getElementById("btnMenuToggle").classList.add("hidden");
  document.getElementById("loginView").classList.remove("hidden");
  document.getElementById("loginPin").value = "";
  hideLoginAlert();
}

function toggleSidebar(forceState) {
  const sb = document.getElementById("sidebar");
  const bd = document.getElementById("sidebarBackdrop");
  if (!sb) return;
  const open = typeof forceState === "boolean" ? forceState : !sb.classList.contains("open");
  sb.classList.toggle("open", open);
  if (bd) bd.classList.toggle("hidden", !open);
}

function goView(name) {
  hideAlert();
  if (name !== "dashboard" && name !== "kurikulum" && !isKurikulumUser() && getTeacherPenugasan().length === 0) {
    showDialog("Atur Mapel Ampuan Terlebih Dahulu", "Anda belum memilih Mata Pelajaran & Kelas yang diampu. Silakan pilih di Dashboard lalu klik '💾 Simpan Profil Ampuan' terlebih dahulu.", "warn");
    name = "dashboard";
  }
  ["dashboard", "bankcp", "tpatp", "kktp", "protapromes", "cetakhulu", "modul", "kurikulum"].forEach(v => {
    const el = document.getElementById("view-" + v);
    if (el) el.classList.toggle("hidden", v !== name);
  });
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-view") === name);
  });
  toggleSidebar(false);

  if (name === "dashboard") renderDashboard();
  if (name === "bankcp") renderBankCP();
  if (name === "tpatp") { fillCPSelects(); renderTPAndATP(); }
  if (name === "kktp") renderKktpView();
  if (name === "protapromes") renderProtaPromes();
  if (name === "cetakhulu") onCetakFilterChange(false);
  if (name === "modul") { fillCPSelects(); renderMonitoringTable(); }
  if (name === "kurikulum") renderKurikulumView();
}

// ============================================================================
// DATA LOADERS (FIREBASE-FIRST + FALLBACK SHEETS)
// ============================================================================
function applyPerangkatData(data) {
  perangkatData = Object.assign({ tps: [], promes: {}, promesWeeks: {}, jpMap: {}, polaMap: {}, kktpRubriks: {}, jpPerPekan: 3 }, data || {});
  if (!Array.isArray(perangkatData.tps)) perangkatData.tps = [];
  if (!perangkatData.promes || typeof perangkatData.promes !== "object") perangkatData.promes = {};
  if (!perangkatData.promesWeeks || typeof perangkatData.promesWeeks !== "object") perangkatData.promesWeeks = {};
  if (!perangkatData.jpMap || typeof perangkatData.jpMap !== "object") perangkatData.jpMap = {};
  if (!perangkatData.polaMap || typeof perangkatData.polaMap !== "object") perangkatData.polaMap = {};
  if (!perangkatData.kktpRubriks || typeof perangkatData.kktpRubriks !== "object") perangkatData.kktpRubriks = {};
}

async function loadBankCP(forceServer) {
  try {
    if (!forceServer && useFirebase() && firebaseBootReady) {
      const fbCp = await fbGet("bankCP");
      if (Array.isArray(fbCp)) {
        bankCPData = fbCp;
        fillCPSelects();
        return;
      }
    }
    bankCPData = await apiPost({ action: "getBankCP" });
    fillCPSelects();
  } catch (err) {
    showAlert("Gagal memuat Bank CP: " + err.message, "err");
  }
}

function fillCPSelects() {
  const tpMapel = document.getElementById("tpMapel")?.value || "";
  const tpKelas = document.getElementById("tpKelas")?.value || "";
  const mMapel = document.getElementById("mMapel")?.value || "";
  const mKelas = document.getElementById("mKelas")?.value || "";

  // STRICT: hanya CP milik mapel & kelas yang dipilih (TIDAK pernah bocor ke mapel/kelas lain)
  const tpList = tpMapel ? getAllowedBankCP(tpMapel, tpKelas) : [];
  const modList = mMapel ? getAllowedBankCP(mMapel, mKelas) : [];

  const makeOpts = (arr, emptyMsg) => {
    if (!arr.length) return `<option value="">-- ${esc(emptyMsg)} --</option>`;
    return '<option value="">-- Pilih CP Tersimpan --</option>' +
      arr.map(x => `<option value="${esc(x.id)}">${esc(x.elemen || 'Umum')} (${esc(x.faseKelas)} • ${esc(x.semester || 'Ganjil & Genap')})</option>`).join("");
  };

  const elTp = document.getElementById("tpPickCP");
  const elMod = document.getElementById("pickBankCP");
  if (elTp) {
    const prev = elTp.value;
    elTp.innerHTML = makeOpts(tpList, "Belum ada CP untuk mapel & kelas ini");
    if (prev && tpList.some(c => c.id === prev)) elTp.value = prev;
  }
  if (elMod) {
    const prev = elMod.value;
    elMod.innerHTML = makeOpts(modList, "Belum ada CP untuk mapel & kelas ini");
    if (prev && modList.some(c => c.id === prev)) elMod.value = prev;
  }
  cetakCPInitialized = false;
}

async function loadPerangkat() {
  try {
    let data = null;
    if (useFirebase()) {
      data = await fbGet("perangkat/" + encodeURIComponent(currentUser.id));
      // Jika node Firebase masih kosong (migrasi pertama dari Sheets), cek Sheets sekali lalu salin otomatis ke Firebase
      if (!data) {
        const sheetData = await apiPost({ action: "getPerangkat", guruId: currentUser.id });
        if (sheetData && Array.isArray(sheetData.tps) && sheetData.tps.length) {
          data = sheetData;
          fbPut("perangkat/" + encodeURIComponent(currentUser.id), data).catch(() => {});
        }
      }
    } else {
      data = await apiPost({ action: "getPerangkat", guruId: currentUser.id });
    }
    applyPerangkatData(data);
  } catch (err) {
    showAlert("Gagal memuat data perangkat: " + err.message, "err");
  }
}

async function persistPerangkat(showToast, btnEl) {
  const runner = async () => {
    try {
      if (useFirebase()) {
        await fbPut("perangkat/" + encodeURIComponent(currentUser.id), perangkatData);
      } else {
        await apiPost({ action: "savePerangkat", guru: currentUser, data: perangkatData });
      }
      if (showToast) {
        showDialog("Berhasil Disimpan", "Perubahan perangkat (ATP / KKTP / Prota / Promes) berhasil disimpan ke database.", "ok");
      }
    } catch (err) {
      showDialog("Gagal Menyimpan", "Terjadi kendala saat menyimpan perangkat:\n" + err.message, "err");
    }
  };
  if (btnEl) return withButtonLock(btnEl, "⏳ Menyimpan...", runner);
  return runner();
}

async function loadArsip(forceServer) {
  try {
    if (!forceServer && useFirebase() && firebaseBootReady) {
      const fbArs = await fbGet("arsip");
      if (Array.isArray(fbArs)) {
        const isKur = isKurikulumUser();
        arsipData = isKur ? fbArs : fbArs.filter(x => x && x.guruId === currentUser.id);
        return;
      }
    }
    arsipData = await apiPost({ action: "getArsip", guru: currentUser });
  } catch (err) {
    showAlert("Gagal memuat arsip: " + err.message, "err");
  }
}

// ============================================================================
// UTILITAS UMUM
// ============================================================================
function startTimer() {
  stopTimer();
  let sec = 0;
  document.getElementById("timerLabel").textContent = "0 dtk";
  timerInterval = setInterval(() => {
    sec++;
    document.getElementById("timerLabel").textContent = sec + " dtk";
  }, 1000);
}

function stopTimer() {
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
}

function resetSteps() {
  [1, 2, 3, 4].forEach(i => {
    const el = document.getElementById("st" + i);
    el.className = "step-item";
    el.textContent = el.textContent.replace(/^[⏳⚙️✅]\s*/, "⏳ ");
  });
}

function setStep(num, state) {
  const el = document.getElementById("st" + num);
  el.className = "step-item " + state;
  el.textContent = el.textContent.replace(/^[⏳⚙️✅]\s*/, state === "done" ? "✅ " : "⚙️ ");
}

function cleanTextarea(id) {
  const el = document.getElementById(id);
  if (!el || !el.value.trim()) return;
  el.value = el.value
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/([^\n.!?:;])\n(?![\n•▪\-\dA-Z]\.?[\s)])/g, "$1 ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  showAlert("Teks copas PDF dirapikan.", "info");
}

function showAlert(msg, type) {
  const el = document.getElementById("globalAlert");
  el.textContent = msg;
  el.className = "alert show alert-" + (type || "info");
}

function hideAlert() {
  document.getElementById("globalAlert").className = "alert";
}

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}


// ============================================================================
// DIALOG TENGAH LAYAR & KUNCI TOMBOL ANTI-SPAM (v1.0)
// ============================================================================
function showLoading(title, sub) {
  const el = document.getElementById("appLoading");
  if (!el) return;
  const tEl = document.getElementById("appLoadingTitle");
  const sEl = document.getElementById("appLoadingSub");
  if (tEl && title) tEl.textContent = title;
  if (sEl && sub !== undefined) sEl.textContent = sub;
  el.classList.remove("hidden");
}

function hideLoading() {
  const el = document.getElementById("appLoading");
  if (el) el.classList.add("hidden");
}

function showDialog(title, msg, type) {
  const overlay = document.getElementById("appModal");
  const box = document.getElementById("appModalBox");
  const iconEl = document.getElementById("appModalIcon");
  const titleEl = document.getElementById("appModalTitle");
  const msgEl = document.getElementById("appModalMsg");
  if (!overlay || !box) { showAlert(msg, type); return; }

  const t = type || "info";
  const icons = { ok: "✅", err: "⛔", warn: "⚠️", info: "ℹ️" };
  box.className = "modal-box modal-" + t;
  iconEl.textContent = icons[t] || "ℹ️";
  titleEl.textContent = title || (t === "ok" ? "Berhasil" : (t === "err" ? "Terjadi Kesalahan" : "Perhatian"));
  msgEl.textContent = String(msg || "");
  overlay.classList.remove("hidden");
  const okBtn = document.getElementById("appModalOkBtn");
  if (okBtn) setTimeout(() => okBtn.focus(), 30);
}

function closeDialog() {
  const overlay = document.getElementById("appModal");
  if (overlay) overlay.classList.add("hidden");
}

async function withButtonLock(btnOrId, loadingText, asyncFn) {
  const btn = typeof btnOrId === "string" ? document.getElementById(btnOrId) : btnOrId;
  if (!btn) return await asyncFn();
  if (btn.disabled) return;
  const origText = btn.textContent;
  btn.disabled = true;
  btn.textContent = loadingText || "⏳ Menyimpan...";
  try {
    return await asyncFn();
  } finally {
    btn.disabled = false;
    btn.textContent = origText;
  }
}

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeDialog();
});

window.addEventListener("DOMContentLoaded", initApp);
