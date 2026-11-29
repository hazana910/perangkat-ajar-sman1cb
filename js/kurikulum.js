/* ============================================================================
 * File: js/kurikulum.js (v1.0)
 * Panel Admin Kurikulum:
 * 1. Kalender Pendidikan per Jenjang (X / XI / XII) — Klik Kotak Pekan M1–M5
 * 2. Master Mata Pelajaran (07_Master_Mapel)
 * 3. Standar KKTP Sekolah (08_Standar_KKTP)
 * 4. Rekap Arsip Perangkat Ajar Seluruh Guru
 * ============================================================================ */

let masterMapelDraft = [];
let activeKurKalKelas = "X";

function renderKurikulumView() {
  renderKurikulumKalender();
  masterMapelDraft = (APP_CFG.masterMapel || []).map(m => Object.assign({}, m));
  renderKurikulumMapel();
  renderKurikulumKktp();
  renderKurikulumArsip();
}

function switchKurMainTab(tabName) {
  ["kalender", "mapel", "kktp", "arsip"].forEach(t => {
    document.getElementById("kurPanel_" + t).classList.toggle("hidden", t !== tabName);
    document.getElementById("kurMainTab_" + t).classList.toggle("active", t === tabName);
  });
}

// ============================================================================
// A. KALENDER PENDIDIKAN INTERAKTIF (KLIK KOTAK PEKAN M1–M5 PER JENJANG)
// ============================================================================
function switchKurKalKelas(kls) {
  activeKurKalKelas = kls;
  ["X", "XI", "XII"].forEach(k => {
    const btn = document.getElementById("kurKalKls_" + k);
    if (btn) btn.classList.toggle("active", k === kls);
  });
  renderKurikulumKalender();
}

function getKalWeekArrayFor(k, kls) {
  const info = getKalForKelas(k, kls);
  const total = info.total;
  const defs = info.kode ? info.kode.split(",").map(s => s.trim().toUpperCase()) : [];
  const arr = [];
  let locked = 0;
  for (let w = 0; w < total; w++) {
    const code = defs[w] || "";
    if (code && locked < info.tdkEfektif) {
      arr.push(code);
      locked++;
    } else {
      arr.push("");
    }
  }
  for (let w = 0; w < total && locked < info.tdkEfektif; w++) {
    if (!arr[w]) { arr[w] = "X"; locked++; }
  }
  return arr;
}

function writeKalWeekArrayTo(k, kls, arr) {
  const total = arr.length;
  const nonEff = arr.filter(c => Boolean(c)).length;
  const kodeStr = arr.join(",");
  k.totalPekan = total;
  if (kls === "X") {
    k.tdkEfektifX = nonEff; k.efektifX = total - nonEff; k.kodeX = kodeStr;
  } else if (kls === "XII") {
    k.tdkEfektifXII = nonEff; k.efektifXII = total - nonEff; k.kodeXII = kodeStr;
  } else {
    k.tdkEfektifXI = nonEff; k.efektifXI = total - nonEff; k.kodeXI = kodeStr;
  }
}

function clickKurKalWeek(monthIdx, weekIdx) {
  const kal = APP_CFG.kalender || [];
  const k = kal[monthIdx];
  if (!k) return;
  const brush = document.getElementById("kurKalBrush").value;
  const arr = getKalWeekArrayFor(k, activeKurKalKelas);
  arr[weekIdx] = brush;
  writeKalWeekArrayTo(k, activeKurKalKelas, arr);
  renderKurikulumKalender();
}

function changeKurKalTotalPekan(monthIdx, newTot) {
  const kal = APP_CFG.kalender || [];
  const k = kal[monthIdx];
  if (!k) return;
  const tot = Math.max(3, Math.min(5, Math.round(Number(newTot || 4))));
  ["X", "XI", "XII"].forEach(kls => {
    const arr = getKalWeekArrayFor(k, kls);
    while (arr.length < tot) arr.push("");
    writeKalWeekArrayTo(k, kls, arr.slice(0, tot));
  });
  renderKurikulumKalender();
}

function updateKurKalKet(monthIdx, val) {
  const kal = APP_CFG.kalender || [];
  if (kal[monthIdx]) kal[monthIdx].keterangan = val;
}

function renderKurikulumKalender() {
  const kal = APP_CFG.kalender || [];
  const kls = activeKurKalKelas;

  document.getElementById("kurKalBody").innerHTML = kal.map((k, i) => {
    const arr = getKalWeekArrayFor(k, kls);
    const nonEff = arr.filter(Boolean).length;
    const eff = arr.length - nonEff;
    const pills = arr.map((code, wi) => {
      const cls = code ? `code-${esc(code)}` : "wk-pill-eff";
      const lbl = code ? `M${wi + 1}:${code}` : `M${wi + 1}:✓`;
      return `<button type="button" class="wk-pill-btn ${cls}" onclick="clickKurKalWeek(${i},${wi})" title="Klik untuk ganti status pekan M${wi + 1}">${esc(lbl)}</button>`;
    }).join("");

    return `
      <tr>
        <td>${esc(k.semester)}</td>
        <td><strong>${esc(k.bulan)}</strong></td>
        <td><input type="number" value="${arr.length}" min="3" max="5" onchange="changeKurKalTotalPekan(${i}, this.value)" /></td>
        <td><div class="wk-pill-group">${pills}</div></td>
        <td style="text-align:center;vertical-align:middle;font-weight:700;color:var(--danger);">${nonEff}</td>
        <td style="text-align:center;vertical-align:middle;font-weight:800;color:var(--success);">${eff}</td>
        <td><input type="text" value="${esc(k.keterangan)}" onchange="updateKurKalKet(${i}, this.value)" /></td>
      </tr>
    `;
  }).join("");

  const sumEl = document.getElementById("kurKalSummary");
  if (sumEl) {
    sumEl.textContent =
      `Ringkasan Pekan Efektif Setahun — Kelas X: ${sumPekanEfektif("X")} pkn (${sumPekanEfektif("X", "Ganjil")} Gjl + ${sumPekanEfektif("X", "Genap")} Gnp) | ` +
      `Kelas XI: ${sumPekanEfektif("XI")} pkn (${sumPekanEfektif("XI", "Ganjil")} Gjl + ${sumPekanEfektif("XI", "Genap")} Gnp) | ` +
      `Kelas XII: ${sumPekanEfektif("XII")} pkn (${sumPekanEfektif("XII", "Ganjil")} Gjl + ${sumPekanEfektif("XII", "Genap")} Gnp)`;
  }
}

function applyPresetSmaKalender() {
  APP_CFG.kalender = [
    { semester: 'Ganjil', bulan: 'Juli', totalPekan: 4, tdkEfektifX: 2, tdkEfektifXI: 1, tdkEfektifXII: 1, keterangan: 'Libur Semester; MPLS khusus Kelas X', kodeX: 'LBS,MPLS,,', kodeXI: 'LBS,,,', kodeXII: 'LBS,,,' },
    { semester: 'Ganjil', bulan: 'Agustus', totalPekan: 4, tdkEfektifX: 0, tdkEfektifXI: 0, tdkEfektifXII: 0, keterangan: 'Kegiatan Belajar Efektif', kodeX: ',,,', kodeXI: ',,,', kodeXII: ',,,' },
    { semester: 'Ganjil', bulan: 'September', totalPekan: 4, tdkEfektifX: 1, tdkEfektifXI: 1, tdkEfektifXII: 1, keterangan: 'Sumatif Tengah Semester (STS)', kodeX: ',,STS,', kodeXI: ',,STS,', kodeXII: ',,STS,' },
    { semester: 'Ganjil', bulan: 'Oktober', totalPekan: 5, tdkEfektifX: 0, tdkEfektifXI: 0, tdkEfektifXII: 0, keterangan: 'Kegiatan Belajar Efektif', kodeX: ',,,,', kodeXI: ',,,,', kodeXII: ',,,,' },
    { semester: 'Ganjil', bulan: 'November', totalPekan: 4, tdkEfektifX: 0, tdkEfektifXI: 0, tdkEfektifXII: 0, keterangan: 'Kegiatan Belajar Efektif', kodeX: ',,,', kodeXI: ',,,', kodeXII: ',,,' },
    { semester: 'Ganjil', bulan: 'Desember', totalPekan: 4, tdkEfektifX: 3, tdkEfektifXI: 3, tdkEfektifXII: 3, keterangan: 'SAS, Remedial/Rapor & Libur Semester', kodeX: ',SAS,RMD,LBS', kodeXI: ',SAS,RMD,LBS', kodeXII: ',SAS,RMD,LBS' },
    { semester: 'Genap', bulan: 'Januari', totalPekan: 4, tdkEfektifX: 0, tdkEfektifXI: 0, tdkEfektifXII: 0, keterangan: 'Awal Semester Genap Efektif', kodeX: ',,,', kodeXI: ',,,', kodeXII: ',,,' },
    { semester: 'Genap', bulan: 'Februari', totalPekan: 4, tdkEfektifX: 0, tdkEfektifXI: 0, tdkEfektifXII: 0, keterangan: 'Kegiatan Belajar Efektif', kodeX: ',,,', kodeXI: ',,,', kodeXII: ',,,' },
    { semester: 'Genap', bulan: 'Maret', totalPekan: 4, tdkEfektifX: 2, tdkEfektifXI: 2, tdkEfektifXII: 2, keterangan: 'STS & Libur Awal/Hari Raya', kodeX: ',STS,LBS,LBS', kodeXI: ',STS,LBS,LBS', kodeXII: ',STS,LBS,LBS' },
    { semester: 'Genap', bulan: 'April', totalPekan: 5, tdkEfektifX: 1, tdkEfektifXI: 1, tdkEfektifXII: 5, keterangan: 'Kelas X-XI KBM/Agenda; Kelas XII PSAJ & Pasca-PSAJ', kodeX: ',,,AKS,', kodeXI: ',,,AKS,', kodeXII: 'PSAJ,PSAJ,X,X,X' },
    { semester: 'Genap', bulan: 'Mei', totalPekan: 4, tdkEfektifX: 0, tdkEfektifXI: 0, tdkEfektifXII: 4, keterangan: 'Kelas X-XI Efektif; Kelas XII Selesai KBM', kodeX: ',,,', kodeXI: ',,,', kodeXII: 'X,X,X,X' },
    { semester: 'Genap', bulan: 'Juni', totalPekan: 4, tdkEfektifX: 3, tdkEfektifXI: 3, tdkEfektifXII: 4, keterangan: 'Kelas X-XI SAT/Rapor/Libur; Kelas XII Selesai KBM', kodeX: ',SAS,RMD,LBS', kodeXI: ',SAS,RMD,LBS', kodeXII: 'X,X,X,X' }
  ];
  renderKurikulumKalender();
  showDialog("Preset Diterapkan", "Preset standar SMA sudah dimuat ke tabel. Klik '💾 Simpan Kalender' untuk menyimpannya ke Google Sheets.", "info");
}

async function saveKalenderKurikulum(btnEl) {
  hideAlert();
  const kal = APP_CFG.kalender || [];
  const updated = kal.map(k => {
    const aX = getKalWeekArrayFor(k, "X");
    const aXI = getKalWeekArrayFor(k, "XI");
    const aXII = getKalWeekArrayFor(k, "XII");
    return {
      semester: k.semester,
      bulan: k.bulan,
      totalPekan: aX.length,
      tdkEfektifX: aX.filter(Boolean).length,
      tdkEfektifXI: aXI.filter(Boolean).length,
      tdkEfektifXII: aXII.filter(Boolean).length,
      keterangan: String(k.keterangan || "").trim(),
      kodeX: aX.join(","),
      kodeXI: aXI.join(","),
      kodeXII: aXII.join(",")
    };
  });
  return withButtonLock(btnEl, "⏳ Menyimpan...", async () => {
    try {
      APP_CFG.kalender = await apiPost({ action: "saveKalender", rows: updated, guru: currentUser });
      try { localStorage.setItem(LS_BOOT_KEY, JSON.stringify(APP_CFG)); } catch (e) {}
      renderDashboard();
      renderKurikulumKalender();
      showDialog("Kalender Tersimpan", "Kalender Pendidikan per jenjang (X, XI, XII) berhasil disimpan ke Google Sheets untuk seluruh guru.", "ok");
    } catch (err) {
      showDialog("Gagal Menyimpan Kalender", err.message, "err");
    }
  });
}

// ============================================================================
// B. MASTER MATA PELAJARAN (07_Master_Mapel)
// ============================================================================
function renderKurikulumMapel() {
  const tbody = document.getElementById("kurMapelBody");
  if (!masterMapelDraft.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);">Belum ada data mapel. Klik "+ Tambah Mapel".</td></tr>';
    return;
  }
  tbody.innerHTML = masterMapelDraft.map((m, i) => `
    <tr>
      <td><input type="text" value="${esc(m.kode)}" oninput="updateMasterMapelDraft(${i},'kode',this.value)" placeholder="PAI" /></td>
      <td><input type="text" value="${esc(m.nama)}" oninput="updateMasterMapelDraft(${i},'nama',this.value)" placeholder="Nama Mata Pelajaran" /></td>
      <td>
        <select onchange="updateMasterMapelDraft(${i},'kelompok',this.value)">
          <option value="Umum" ${m.kelompok === 'Umum' ? 'selected' : ''}>Umum</option>
          <option value="Pilihan" ${m.kelompok === 'Pilihan' ? 'selected' : ''}>Pilihan</option>
          <option value="Mulok" ${m.kelompok === 'Mulok' ? 'selected' : ''}>Mulok</option>
        </select>
      </td>
      <td><input type="number" min="1" max="10" value="${Number(m.jpDefault || 3)}" oninput="updateMasterMapelDraft(${i},'jpDefault',Number(this.value))" /></td>
      <td style="text-align:center;"><button type="button" class="btn btn-danger btn-sm" onclick="removeMasterMapelRow(${i})">✕</button></td>
    </tr>
  `).join("");
}

function updateMasterMapelDraft(idx, field, val) {
  if (!masterMapelDraft[idx]) return;
  masterMapelDraft[idx][field] = val;
}

function addMasterMapelRow() {
  masterMapelDraft.push({ kode: "MP" + (masterMapelDraft.length + 1), nama: "", kelompok: "Umum", jpDefault: 2 });
  renderKurikulumMapel();
}

function removeMasterMapelRow(idx) {
  masterMapelDraft.splice(idx, 1);
  renderKurikulumMapel();
}

async function saveMasterMapelKurikulum(btnEl) {
  hideAlert();
  const validRows = masterMapelDraft.filter(m => String(m.nama || "").trim());
  if (!validRows.length) { showDialog("Data Kosong", "Isi minimal satu nama mata pelajaran.", "warn"); return; }
  return withButtonLock(btnEl, "⏳ Menyimpan...", async () => {
    try {
      APP_CFG.masterMapel = await apiPost({ action: "saveMasterMapel", rows: validRows, guru: currentUser });
      try { localStorage.setItem(LS_BOOT_KEY, JSON.stringify(APP_CFG)); } catch (e) {}
      masterMapelDraft = APP_CFG.masterMapel.map(m => Object.assign({}, m));
      renderKurikulumMapel();
      renderAmpuanEditor();
      refreshAllAmpuanSelectors();
      showDialog("Master Mapel Tersimpan", "Daftar Master Mapel berhasil disimpan ke tab 07_Master_Mapel.", "ok");
    } catch (err) {
      showDialog("Gagal Menyimpan", err.message, "err");
    }
  });
}

// ============================================================================
// C. STANDAR KKTP SEKOLAH (08_Standar_KKTP)
// ============================================================================
function renderKurikulumKktp() {
  const list = getStandarKktp();
  document.getElementById("kurKktpBody").innerHTML = list.map((s, i) => `
    <tr>
      <td style="text-align:center;"><strong>${i + 1}</strong></td>
      <td><input type="text" id="kkPred_${i}" value="${esc(s.predikat)}" /></td>
      <td><input type="number" id="kkMin_${i}" value="${s.batasBawah}" min="0" max="100" /></td>
      <td><input type="number" id="kkMax_${i}" value="${s.batasAtas}" min="0" max="100" /></td>
      <td>
        <select id="kkStat_${i}">
          <option value="Belum Tuntas" ${!/^tuntas/i.test(s.statusTuntas) ? 'selected' : ''}>Belum Tuntas</option>
          <option value="Tuntas" ${/^tuntas/i.test(s.statusTuntas) ? 'selected' : ''}>Tuntas</option>
        </select>
      </td>
      <td><input type="text" id="kkTl_${i}" value="${esc(s.tindakLanjut)}" /></td>
    </tr>
  `).join("");
}

function resetStandarKktpPreset() {
  APP_CFG.standarKktp = [
    { level: 1, predikat: "Baru Berkembang", batasBawah: 0, batasAtas: 55, statusTuntas: "Belum Tuntas", tindakLanjut: "Belum mencapai ketuntasan; remedial di seluruh bagian materi." },
    { level: 2, predikat: "Layak", batasBawah: 56, batasAtas: 74, statusTuntas: "Belum Tuntas", tindakLanjut: "Belum mencapai ketuntasan; remedial di bagian yang diperlukan." },
    { level: 3, predikat: "Cakap", batasBawah: 75, batasAtas: 85, statusTuntas: "Tuntas", tindakLanjut: "Sudah mencapai ketuntasan; tidak perlu remedial." },
    { level: 4, predikat: "Mahir", batasBawah: 86, batasAtas: 100, statusTuntas: "Tuntas", tindakLanjut: "Sudah mencapai ketuntasan; perlu pengayaan atau tantangan lebih." }
  ];
  renderKurikulumKktp();
  showDialog("Preset KKTP Dimuat", "Preset Standar PPA Kurikulum Merdeka dimuat. Klik '💾 Simpan Standar KKTP' untuk menerapkan.", "info");
}

async function saveStandarKktpKurikulum(btnEl) {
  hideAlert();
  const rows = [0, 1, 2, 3].map(i => ({
    level: i + 1,
    predikat: document.getElementById("kkPred_" + i).value.trim(),
    batasBawah: Number(document.getElementById("kkMin_" + i).value || 0),
    batasAtas: Number(document.getElementById("kkMax_" + i).value || 100),
    statusTuntas: document.getElementById("kkStat_" + i).value,
    tindakLanjut: document.getElementById("kkTl_" + i).value.trim()
  }));
  return withButtonLock(btnEl, "⏳ Menyimpan...", async () => {
    try {
      APP_CFG.standarKktp = await apiPost({ action: "saveStandarKktp", rows, guru: currentUser });
      try { localStorage.setItem(LS_BOOT_KEY, JSON.stringify(APP_CFG)); } catch (e) {}
      renderKurikulumKktp();
      showDialog("Standar KKTP Tersimpan", "Standar KKTP Sekolah berhasil disimpan ke tab 08_Standar_KKTP dan berlaku untuk seluruh guru.", "ok");
    } catch (err) {
      showDialog("Gagal Menyimpan", err.message, "err");
    }
  });
}

// ============================================================================
// D. REKAP ARSIP PERANGKAT AJAR SELURUH GURU
// ============================================================================
async function refreshKurikulumArsip() {
  await loadArsip(true);
  renderKurikulumArsip();
  showDialog("Arsip Diperbarui", "Rekap arsip perangkat ajar seluruh guru berhasil disegarkan.", "info");
}

function renderKurikulumArsip() {
  const q = (document.getElementById("searchArsip").value || "").toLowerCase();
  const list = arsipData.filter(x =>
    (x.namaGuru + " " + x.mapel + " " + x.materiPokok + " " + x.jenis + " " + x.kelasSem).toLowerCase().includes(q)
  );
  const tbody = document.getElementById("kurArsipBody");
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);">Belum ada arsip tersimpan.</td></tr>';
    return;
  }
  tbody.innerHTML = list.map(x => `
    <tr>
      <td style="font-size:0.76rem;">${esc(x.timestamp)}</td>
      <td><strong>${esc(x.namaGuru)}</strong></td>
      <td>${esc(x.mapel)}<br><span class="badge">${esc(x.kelasSem)}</span></td>
      <td><span class="badge badge-warn">${esc(x.jenis)}</span><br>${esc(x.materiPokok)}</td>
      <td>
        <div class="flex-gap">
          ${x.modul ? `<a class="btn btn-primary btn-sm" href="${x.modul.docxUrl}" target="_blank">.docx</a>
                       <a class="btn btn-gold btn-sm" href="${x.modul.pdfUrl}" target="_blank">.pdf</a>
                       <a class="btn btn-secondary btn-sm" href="${x.modul.editUrl}" target="_blank">Docs</a>` : ''}
          ${x.lkpd ? `<a class="btn btn-secondary btn-sm" href="${x.lkpd.docxUrl}" target="_blank">LKPD</a>` : ''}
        </div>
      </td>
    </tr>
  `).join("");
}
