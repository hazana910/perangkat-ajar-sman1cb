/* ============================================================================
 * File: js/perangkat.js (v1.2.2)
 * 1. Dashboard + Pengaturan Mapel & Kelas Ampuan Guru (sinkron ke 02_Guru)
 * 2. Bank CP & Materi (strict per mapel & kelas ampu + pilihan Semester CP)
 * 3. Kelola TP & Olah ATP (kunci semester CP, hitung kuota kalender,
 *    pola masuk JP/pekan sinkron Prota, penguncian kuota per semester)
 * ============================================================================ */

// ============================================================================
// 0. ISOLASI DATA PER AKUN GURU (v1.1.9 — HANYA PEMBUAT & KURIKULUM YANG MELIHAT)
// ============================================================================
function isOwnCP_(cpObj) {
  if (!cpObj || !currentUser) return false;
  if (isKurikulumUser()) return true;
  const myId = String(currentUser.id || "").trim();
  const myNama = String(currentUser.nama || "").trim().toLowerCase();
  const ownerId = String(cpObj.pembuatId || "").trim();
  const ownerNama = String(cpObj.diubahOleh || "").trim().toLowerCase();
  if (ownerId && myId) return ownerId === myId;
  if (!ownerId && ownerNama && myNama) return ownerNama === myNama;
  return false;
}

function enforcePrivateDataScope_() {
  if (!currentUser || isKurikulumUser()) return;
  const myId = String(currentUser.id || "").trim();
  if (Array.isArray(bankCPData)) {
    bankCPData = bankCPData.filter(isOwnCP_);
  }
  if (Array.isArray(arsipData) && myId) {
    arsipData = arsipData.filter(x => String((x && x.guruId) || "").trim() === myId);
  }
}

// Bungkus fungsi pembaca data dari core.js secara aman tanpa perlu mengubah core.js
(function installPrivateScopeWrappers_() {
  if (typeof window.getAllowedBankCP === "function" && !window._wrappedAllowedCPv119) {
    const _baseGetAllowedBankCP = window.getAllowedBankCP;
    window.getAllowedBankCP = function(mapelFilter, kelasFilter) {
      const list = _baseGetAllowedBankCP(mapelFilter, kelasFilter) || [];
      if (isKurikulumUser()) return list;
      return list.filter(isOwnCP_);
    };
    window._wrappedAllowedCPv119 = true;
  }
  if (typeof window.loadBankCP === "function" && !window._wrappedLoadCPv119) {
    const _baseLoadBankCP = window.loadBankCP;
    window.loadBankCP = async function(force) {
      const res = await _baseLoadBankCP(force);
      enforcePrivateDataScope_();
      return res;
    };
    window._wrappedLoadCPv119 = true;
  }
  if (typeof window.loadArsip === "function" && !window._wrappedLoadArsipv119) {
    const _baseLoadArsip = window.loadArsip;
    window.loadArsip = async function(force) {
      const res = await _baseLoadArsip(force);
      enforcePrivateDataScope_();
      return res;
    };
    window._wrappedLoadArsipv119 = true;
  }
})();

// ============================================================================
// 0B. SAKELAR MODE MAINTENANCE (v1.2.2 — KONTROL DARI TAB 01_Config SHEETS)
// ============================================================================
let _lastMaintPingTs_ = 0;

function cleanMaintenanceMsg_(raw) {
  return String(raw || "").replace(/^\s*\[MAINTENANCE\]\s*/i, "").trim();
}

function isSystemInMaintenance_() {
  if (typeof APP_CFG === "undefined" || !APP_CFG) return false;
  if (APP_CFG.isMaintenance === true) return true;
  const st = String(APP_CFG.statusSistem || "").trim().toUpperCase();
  return st === "NONAKTIF" || st === "MAINTENANCE" || st === "TUTUP" || st === "OFF" || st === "FALSE";
}

function getMaintenanceMessage_() {
  const custom = (typeof APP_CFG !== "undefined" && APP_CFG && APP_CFG.pesanMaintenance)
    ? cleanMaintenanceMsg_(APP_CFG.pesanMaintenance)
    : "";
  return custom || "Sistem sedang ditutup sementara oleh Admin Kurikulum untuk pemeliharaan dan pembaruan layanan. Tautan aplikasi tetap aktif — silakan coba kembali beberapa saat lagi.";
}

function applyMaintenanceGate_() {
  const maintEl = document.getElementById("maintenanceView");
  if (!maintEl) return false;

  if (isSystemInMaintenance_()) {
    const msgEl = document.getElementById("maintMessage");
    if (msgEl) msgEl.textContent = getMaintenanceMessage_();
    const schEl = document.getElementById("maintSchoolName");
    if (schEl && typeof APP_CFG !== "undefined" && APP_CFG && APP_CFG.sekolah) {
      schEl.textContent = APP_CFG.sekolah;
    }
    const logoEl = document.getElementById("maintLogo");
    if (logoEl && typeof APP_CFG !== "undefined" && APP_CFG && APP_CFG.logoThumbUrl) {
      logoEl.src = APP_CFG.logoThumbUrl;
    }

    // Hentikan sesi aktif jika guru sebelumnya sudah masuk, lalu tampilkan layar pengumuman resmi
    try { sessionStorage.removeItem("sman1cb_user_v2"); } catch (e) {}
    if (typeof currentUser !== "undefined" && currentUser) {
      currentUser = null;
    }

    ["loginView", "appLayout", "appTopbar", "sidebarBackdrop", "appLoading", "globalAlertWrap"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.add("hidden");
    });
    maintEl.classList.remove("hidden");
    return true;
  }

  // Jika status kembali AKTIF, sembunyikan layar maintenance dan pastikan layar login muncul bila belum masuk
  if (!maintEl.classList.contains("hidden")) {
    maintEl.classList.add("hidden");
    const hasUser = (typeof currentUser !== "undefined" && Boolean(currentUser));
    if (!hasUser) {
      const loginEl = document.getElementById("loginView");
      if (loginEl) loginEl.classList.remove("hidden");
    }
  }
  return false;
}

async function checkSystemStatusNow(btnEl) {
  const statusLbl = document.getElementById("maintCheckStatus");
  if (statusLbl) statusLbl.textContent = "Memeriksa status sistem ke server...";
  const runner = async () => {
    try {
      _lastMaintPingTs_ = Date.now();
      const boot = await apiPost({ action: "bootstrap" });
      if (boot && typeof APP_CFG !== "undefined" && APP_CFG) {
        Object.assign(APP_CFG, boot);
      }
      const locked = applyMaintenanceGate_();
      if (locked) {
        if (statusLbl) {
          const jam = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
          statusLbl.textContent = `Sistem masih dalam Mode Maintenance (dicek pukul ${jam} WIB).`;
        }
      } else {
        if (statusLbl) statusLbl.textContent = "✅ Sistem sudah aktif kembali! Memuat halaman login...";
        // Bersihkan cache lokal bootstrap lama agar reload memuat konfigurasi AKTIF terbaru secara utuh
        try {
          Object.keys(localStorage).forEach(k => {
            if (/boot|cfg/i.test(k) && /sman1cb|perangkat/i.test(k)) localStorage.removeItem(k);
          });
        } catch (e) {}
        setTimeout(() => { window.location.reload(); }, 350);
      }
    } catch (err) {
      if (statusLbl) statusLbl.textContent = "Gagal memeriksa status: " + cleanMaintenanceMsg_(err.message || String(err));
    }
  };
  if (typeof withButtonLock === "function" && btnEl) {
    return withButtonLock(btnEl, "⏳ Mengecek...", runner);
  }
  return runner();
}

(function installMaintenanceHooks_() {
  if (typeof window.apiPost === "function" && !window._wrappedApiPostMaint122) {
    const _baseApiPost = window.apiPost;
    window.apiPost = async function(payload) {
      const act = payload && payload.action;
      if (act && act !== "bootstrap" && isSystemInMaintenance_()) {
        applyMaintenanceGate_();
        throw new Error(getMaintenanceMessage_());
      }
      try {
        const res = await _baseApiPost(payload);
        if (act === "bootstrap" && res && typeof APP_CFG !== "undefined" && APP_CFG) {
          APP_CFG.statusSistem = res.statusSistem || "AKTIF";
          APP_CFG.isMaintenance = Boolean(res.isMaintenance);
          APP_CFG.pesanMaintenance = cleanMaintenanceMsg_(res.pesanMaintenance || "");
          applyMaintenanceGate_();
        }
        return res;
      } catch (err) {
        const rawMsg = String((err && err.message) || err || "");
        if ((err && err.maintenance) || /^\s*\[MAINTENANCE\]/i.test(rawMsg) || /ditutup sementara oleh admin kurikulum/i.test(rawMsg)) {
          const cleanMsg = cleanMaintenanceMsg_(rawMsg);
          if (typeof APP_CFG !== "undefined" && APP_CFG) {
            APP_CFG.statusSistem = "NONAKTIF";
            APP_CFG.isMaintenance = true;
            if (cleanMsg) APP_CFG.pesanMaintenance = cleanMsg;
          }
          applyMaintenanceGate_();
          throw new Error(cleanMsg || getMaintenanceMessage_());
        }
        throw err;
      }
    };
    window._wrappedApiPostMaint122 = true;
  }

  if (typeof window.fetchFreshBootstrap === "function" && !window._wrappedBootMaint122) {
    const _baseFetchBoot = window.fetchFreshBootstrap;
    window.fetchFreshBootstrap = async function(force) {
      const res = await _baseFetchBoot(force);
      applyMaintenanceGate_();
      return res;
    };
    window._wrappedBootMaint122 = true;
  }

  if (typeof window.doLogin === "function" && !window._wrappedDoLoginMaint122) {
    const _baseDoLogin = window.doLogin;
    window.doLogin = async function() {
      if (isSystemInMaintenance_()) {
        applyMaintenanceGate_();
        return;
      }
      return _baseDoLogin.apply(this, arguments);
    };
    window._wrappedDoLoginMaint122 = true;
  }

  // Cek awal saat halaman dimuat + 1x sinkronisasi latar belakang ke server Apps Script
  applyMaintenanceGate_();
  setTimeout(function() {
    if (typeof window.apiPost === "function") {
      _lastMaintPingTs_ = Date.now();
      window.apiPost({ action: "bootstrap" }).catch(function() {});
    }
  }, 1200);

  // Saat guru kembali ke tab browser, cek status maksimal 1x per 30 detik agar hemat kuota server
  document.addEventListener("visibilitychange", function() {
    if (!document.hidden && typeof window.apiPost === "function" && (Date.now() - _lastMaintPingTs_ >= 30000)) {
      _lastMaintPingTs_ = Date.now();
      window.apiPost({ action: "bootstrap" }).catch(function() {});
    }
  });
})();

function renderDashboard() {
  enforcePrivateDataScope_();
  const visibleCPs = getAllowedBankCP("ALL", "ALL");
  const totalJP = perangkatData.tps.reduce((a, b) => a + Math.round(Number(b.jp || 0)), 0);
  const myModuls = arsipData.filter(x => x.guruId === currentUser.id && x.jenis === "Modul Ajar");

  const efX = sumPekanEfektif("X");
  const efXI = sumPekanEfektif("XI");
  const efXII = sumPekanEfektif("XII");

  document.getElementById("stCP").textContent = visibleCPs.length;
  document.getElementById("stTP").textContent = perangkatData.tps.length;
  document.getElementById("stJP").textContent = totalJP + " JP";
  document.getElementById("stJPSub").textContent = `${getTeacherPenugasan().length} mapel ampu aktif`;
  document.getElementById("stModul").textContent = myModuls.length;
  document.getElementById("stModulSub").textContent = `${perangkatData.tps.length} TP terdaftar`;

  renderAmpuanEditor();

  const kal = APP_CFG.kalender || [];
  const bySem = {
    Ganjil: { t: 0, efX: 0, efXI: 0, efXII: 0, ag: [] },
    Genap:  { t: 0, efX: 0, efXI: 0, efXII: 0, ag: [] }
  };
  kal.forEach(k => {
    const s = bySem[k.semester] || bySem.Ganjil;
    const gx = getKalForKelas(k, "X");
    const gxi = getKalForKelas(k, "XI");
    const gxii = getKalForKelas(k, "XII");
    s.t += gx.total;
    s.efX += gx.efektif;
    s.efXI += gxi.efektif;
    s.efXII += gxii.efektif;
    if ((gx.tdkEfektif > 0 || gxi.tdkEfektif > 0 || gxii.tdkEfektif > 0) && k.keterangan) {
      s.ag.push(`${k.bulan}: ${k.keterangan}`);
    }
  });

  document.getElementById("dashKalBody").innerHTML = ["Ganjil", "Genap"].map(sem => `
    <tr>
      <td><strong>Semester ${sem}</strong></td>
      <td style="text-align:center;">${bySem[sem].t} pekan</td>
      <td style="text-align:center;"><strong>${bySem[sem].efX} pkn</strong></td>
      <td style="text-align:center;"><strong>${bySem[sem].efXI} pkn</strong></td>
      <td style="text-align:center;"><strong>${bySem[sem].efXII} pkn</strong></td>
      <td>${esc(bySem[sem].ag.join(" • ") || "-")}</td>
    </tr>
  `).join("") + `
    <tr style="background:#F4EFFA;font-weight:700;">
      <td>Total 1 Tahun</td>
      <td style="text-align:center;">${bySem.Ganjil.t + bySem.Genap.t} pekan</td>
      <td style="text-align:center;color:var(--primary);">${efX} pkn</td>
      <td style="text-align:center;color:var(--primary);">${efXI} pkn</td>
      <td style="text-align:center;color:var(--primary);">${efXII} pkn</td>
      <td class="helper">Kalender dikunci satu pintu oleh Panel Kurikulum</td>
    </tr>
  `;
}

function renderAmpuanEditor() {
  const sel = document.getElementById("ampMapelSelect");
  if (sel) {
    const master = getMasterMapelNames();
    const prev = sel.value;
    sel.innerHTML = master.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join("");
    if (prev && master.indexOf(prev) !== -1) sel.value = prev;
  }

  const noAmpBox = document.getElementById("noAmpuanAlert");
  if (noAmpBox) noAmpBox.classList.toggle("hidden", getTeacherPenugasan().length > 0 || isKurikulumUser());

  const wrap = document.getElementById("ampuanListWrap");
  if (!ampuanDraft.length) {
    wrap.innerHTML = '<div class="helper">Belum ada mapel ampu. Pilih mata pelajaran & centang kelas di atas lalu klik <strong>+ Tambah</strong>, lalu klik <strong>💾 Simpan Profil Ampuan</strong>.</div>';
    return;
  }
  wrap.innerHTML = ampuanDraft.map((item, idx) => `
    <div class="ampuan-item">
      <div>
        <strong style="color:var(--primary);">${esc(item.mapel)}</strong>
        <div class="flex-gap" style="margin-top:4px;">
          ${item.kelasList.map(k => `<span class="badge">Kelas ${esc(k)}</span>`).join("")}
        </div>
      </div>
      <button type="button" class="btn btn-danger btn-sm" onclick="removeAmpuanItem(${idx})">Hapus</button>
    </div>
  `).join("");
}

function addAmpuanItem() {
  hideAlert();
  const mapel = (document.getElementById("ampMapelSelect").value || "").trim();
  const kelasList = [];
  if (document.getElementById("ampKlsX").checked) kelasList.push("X");
  if (document.getElementById("ampKlsXI").checked) kelasList.push("XI");
  if (document.getElementById("ampKlsXII").checked) kelasList.push("XII");

  if (!mapel) { showAlert("Pilih mata pelajaran terlebih dahulu.", "err"); return; }
  if (!kelasList.length) { showAlert("Centang minimal 1 jenjang kelas (X / XI / XII).", "err"); return; }

  const idx = ampuanDraft.findIndex(x => x.mapel.toLowerCase() === mapel.toLowerCase());
  if (idx !== -1) ampuanDraft[idx].kelasList = kelasList;
  else ampuanDraft.push({ mapel, kelasList });
  renderAmpuanEditor();
  showAlert(`Pasangan "${mapel} (${kelasList.join(', ')})" ditambahkan. Klik "💾 Simpan Profil Ampuan" agar tersinkron ke Google Sheets.`, "info");
}

function removeAmpuanItem(idx) {
  ampuanDraft.splice(idx, 1);
  renderAmpuanEditor();
}

async function saveAmpuanToServer() {
  hideAlert();
  if (!ampuanDraft.length) {
    showDialog("Data Belum Lengkap", "Tambahkan minimal 1 mata pelajaran beserta kelas yang Anda ajar terlebih dahulu.", "warn");
    return;
  }
  return withButtonLock("btnSaveAmpuan", "⏳ Menyimpan...", async () => {
    try {
      const res = await apiPost({ action: "saveGuruAmpuan", guru: currentUser, penugasan: ampuanDraft });
      currentUser.mapel = res.mapel;
      currentUser.mapelList = res.mapelList;
      currentUser.penugasan = res.penugasan;
      sessionStorage.setItem("sman1cb_user_v2", JSON.stringify(currentUser));
      ampuanDraft = getTeacherPenugasan().map(p => ({ mapel: p.mapel, kelasList: p.kelasList.slice() }));

      updateDashMetaHeader();
      refreshAllAmpuanSelectors();
      fetchFreshBootstrap(true).catch(() => {});
      renderDashboard();
      showDialog("Profil Ampuan Tersimpan", "Mapel & Kelas Ampuan berhasil disimpan dan tersinkron ke database sekolah (tab 02_Guru).", "ok");
    } catch (err) {
      showDialog("Gagal Menyimpan", err.message, "err");
    }
  });
}

// ============================================================================
// 2. BANK CP & MATERI (STRICT MAPEL & KELAS AMPUAN + SEMESTER)
// ============================================================================
function onCpMapelChange() {
  const mapel = document.getElementById("cpMapel").value;
  populateCpFaseKelasSelect(mapel);
}

function renderBankCP() {
  enforcePrivateDataScope_();
  const filterMapel = document.getElementById("filterCPMapel").value || "ALL";
  const q = (document.getElementById("searchCP").value || "").toLowerCase();
  const list = getAllowedBankCP(filterMapel, "ALL").filter(x =>
    (x.mapel + " " + x.faseKelas + " " + x.elemen + " " + (x.semester || "") + " " + (x.diubahOleh || "") + " " + x.teksCP).toLowerCase().includes(q)
  );

  const wrap = document.getElementById("bankCPList");
  if (!list.length) {
    wrap.innerHTML = '<p class="helper">Belum ada data CP milik Anda untuk mata pelajaran & kelas ini. Tambahkan lewat form di atas.</p>';
    return;
  }
  const showOwner = isKurikulumUser();
  wrap.innerHTML = list.map(x => `
    <div class="card" style="padding:12px;margin-bottom:8px;">
      <div class="row-between">
        <strong style="color:var(--primary);">${esc(x.mapel)} — ${esc(x.elemen || 'Umum')}</strong>
        <div class="flex-gap">
          ${showOwner && x.diubahOleh ? `<span class="badge badge-ok">👤 ${esc(x.diubahOleh)}</span>` : ''}
          <span class="badge">${esc(x.faseKelas)}</span>
          <span class="badge badge-warn">${esc(x.semester || 'Ganjil & Genap')}</span>
        </div>
      </div>
      <p style="font-size:0.83rem;margin:6px 0;">${esc(x.teksCP.substring(0, 220))}${x.teksCP.length > 220 ? '...' : ''}</p>
      <div class="row-between">
        <span class="helper">Dibuat oleh ${esc(x.diubahOleh)} (${esc(x.waktuUbah)})</span>
        <div class="flex-gap">
          <button class="btn btn-primary btn-sm" onclick="useCPForTP('${esc(x.id)}')">Pecah Jadi TP</button>
          <button class="btn btn-secondary btn-sm" onclick="editCP('${esc(x.id)}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteCP('${esc(x.id)}', this)">🗑️ Hapus</button>
        </div>
      </div>
    </div>
  `).join("");
}

function useCPForTP(id) {
  const x = bankCPData.find(i => i.id === id);
  if (x) {
    const tpMapelEl = document.getElementById("tpMapel");
    const hasOpt = Array.from(tpMapelEl.options).some(o => o.value === x.mapel);
    if (hasOpt) {
      tpMapelEl.value = x.mapel;
      populateKelasSelect("tpKelas", x.mapel);
    }
    const klsEl = document.getElementById("tpKelas");
    const wantKls = /\bXII\b/i.test(x.faseKelas) ? "XII" : (/\bXI\b/i.test(x.faseKelas) ? "XI" : (/\bX\b/i.test(x.faseKelas) ? "X" : ""));
    if (wantKls && Array.from(klsEl.options).some(o => o.value === wantKls)) {
      klsEl.value = wantKls;
    }
    fillCPSelects();
    document.getElementById("tpPickCP").value = id;
    document.getElementById("tpElemen").value = x.elemen || "";
    onTpPickCPChange();
  }
  goView("tpatp");
}

function editCP(id) {
  const x = bankCPData.find(i => i.id === id);
  if (!x) return;
  if (!canDeleteCP(x)) { showDialog('Akses Dibatasi', 'Anda hanya dapat mengedit CP milik Anda sendiri.', 'warn'); return; }
  document.getElementById("cpEditId").value = x.id;
  const sel = document.getElementById("cpMapel");
  if (!Array.from(sel.options).some(o => o.value === x.mapel)) {
    const opt = document.createElement("option");
    opt.value = x.mapel; opt.textContent = x.mapel;
    sel.appendChild(opt);
  }
  sel.value = x.mapel;
  populateCpFaseKelasSelect(x.mapel);

  const fkSel = document.getElementById("cpFaseKelas");
  if (!Array.from(fkSel.options).some(o => o.value === x.faseKelas)) {
    const opt = document.createElement("option");
    opt.value = x.faseKelas; opt.textContent = x.faseKelas;
    fkSel.appendChild(opt);
  }
  fkSel.value = x.faseKelas;

  document.getElementById("cpSemester").value = (x.semester === "Ganjil" || x.semester === "Genap") ? x.semester : "Ganjil & Genap";
  document.getElementById("cpElemen").value = x.elemen;
  document.getElementById("cpTeks").value = x.teksCP;
  document.getElementById("cpRingkasan").value = x.ringkasanMateri;
  document.getElementById("cpFormTitle").textContent = "Edit Bank CP: " + x.mapel;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetCPForm() {
  document.getElementById("cpEditId").value = "";
  document.getElementById("cpElemen").value = "";
  document.getElementById("cpTeks").value = "";
  document.getElementById("cpRingkasan").value = "";
  document.getElementById("cpSemester").value = "Ganjil";
  document.getElementById("cpFormTitle").textContent = "Tambah / Edit Bank CP & Ringkasan Materi";
}

function canDeleteCP(cpObj) {
  if (!cpObj || !currentUser) return false;
  if (isKurikulumUser()) return true;
  if (cpObj.pembuatId && currentUser.id) {
    return String(cpObj.pembuatId).trim() === String(currentUser.id).trim();
  }
  if (!cpObj.pembuatId && cpObj.diubahOleh && currentUser.nama) {
    return String(cpObj.diubahOleh).trim().toLowerCase() === String(currentUser.nama).trim().toLowerCase();
  }
  return false;
}

function openDeleteCpConfirmModal_(previewInfo, onConfirmFn) {
  const existing = document.getElementById("cpDeleteConfirmModal");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "cpDeleteConfirmModal";
  overlay.className = "modal-backdrop";

  const isOtherOwner = previewInfo.ownerId && currentUser && String(previewInfo.ownerId) !== String(currentUser.id);
  const ownerLine = isOtherOwner
    ? `<div style="font-size:0.82rem;color:var(--secondary);margin-bottom:8px;">Pemilik CP: <strong>${esc(previewInfo.ownerNama || previewInfo.ownerId)}</strong></div>`
    : "";

  const huluLine = previewInfo.removedHuluArsipCount > 0
    ? `<li><strong>Arsip Perangkat Hulu (kosong/tanpa CP lain):</strong> ${previewInfo.removedHuluArsipCount} dokumen</li>`
    : "";
  const safeOtherNote = previewInfo.keptOtherHuluCount > 0
    ? `✅ ${previewInfo.keptOtherHuluCount} arsip perangkat hulu gabungan yang masih bersangkutan dengan CP lain tetap dipertahankan aman (otomatis ter-update saat Anda mengirim file baru).`
    : `✅ Seluruh TP, Modul Ajar, dan arsip yang bersangkutan dengan CP lain tetap dipertahankan aman.`;

  overlay.innerHTML = `
    <div class="modal-box modal-err" style="max-width:490px;">
      <div class="modal-head">
        <span class="modal-icon">⚠️</span>
        <h3 class="modal-title" style="color:var(--danger);">Konfirmasi Hapus CP & Data Terkait</h3>
      </div>
      <div class="modal-msg" style="white-space:normal;margin-bottom:12px;">
        <div style="margin-bottom:6px;">Anda akan menghapus CP berikut secara permanen:</div>
        <div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;padding:8px 10px;margin-bottom:10px;font-size:0.85rem;">
          <strong style="color:#991B1B;">${esc(previewInfo.mapel)} — ${esc(previewInfo.elemen || 'Umum')}</strong>
          <span class="badge" style="margin-left:4px;">${esc(previewInfo.faseKelas)}</span>
        </div>
        ${ownerLine}
        <div style="font-weight:700;font-size:0.84rem;color:var(--primary);margin-bottom:4px;">Seluruh data yang terkait dengan CP ini juga akan ikut dihapus:</div>
        <ul style="margin:4px 0 10px 18px;padding:0;font-size:0.84rem;line-height:1.55;">
          <li><strong>TP & Urutan ATP terkait:</strong> ${previewInfo.removedTpCount} TP</li>
          <li><strong>Rubrik KKTP terkait:</strong> ${previewInfo.removedKktpCount} rubrik</li>
          <li><strong>Plot Grid Promes terkait:</strong> ${previewInfo.removedPromesCount} baris</li>
          <li><strong>Modul Ajar & LKPD (Arsip + Drive):</strong> ${previewInfo.removedModulArsipCount} arsip (${previewInfo.driveFileCount} file Google Drive dipindah ke Trash)</li>
          ${huluLine}
        </ul>
        <div style="background:#F0FDF4;border:1px solid #BBF7D0;color:#166534;border-radius:8px;padding:7px 9px;font-size:0.78rem;line-height:1.45;">
          ${safeOtherNote}
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" id="btnCancelDelCP" class="btn btn-secondary btn-sm">Batal</button>
        <button type="button" id="btnConfirmDelCP" class="btn btn-danger btn-sm" style="background:#B91C1C;color:#fff;">🗑️ Ya, Hapus Permanen</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  const closeMe = () => { if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay); };
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeMe(); });
  document.getElementById("btnCancelDelCP").addEventListener("click", closeMe);
  document.getElementById("btnConfirmDelCP").addEventListener("click", async () => {
    const okBtn = document.getElementById("btnConfirmDelCP");
    const cancelBtn = document.getElementById("btnCancelDelCP");
    okBtn.disabled = true;
    okBtn.textContent = "⏳ Menghapus & membersihkan Drive...";
    if (cancelBtn) cancelBtn.disabled = true;
    try {
      await onConfirmFn();
      closeMe();
    } catch (err) {
      closeMe();
      showDialog("Gagal Menghapus CP", err.message || String(err), "err");
    }
  });
}

function applyLocalCascadeDeleteCp_(cpId, removedTpIds) {
  if (!perangkatData || !Array.isArray(perangkatData.tps)) return;
  const idSet = new Set((Array.isArray(removedTpIds) ? removedTpIds : []).map(x => String(x || "").trim()).filter(Boolean));
  const affectedPairs = [];
  const seenPairs = {};

  perangkatData.tps.forEach(t => {
    if (!t) return;
    if (String(t.cpId || "").trim() === String(cpId).trim() || idSet.has(String(t.id || "").trim())) {
      if (t.id) idSet.add(String(t.id).trim());
      const pKey = String(t.mapel || "").trim().toLowerCase() + "||" + String(t.kelas || "").trim().toUpperCase();
      if (!seenPairs[pKey] && t.mapel && t.kelas) {
        seenPairs[pKey] = true;
        affectedPairs.push({ mapel: t.mapel, kelas: t.kelas });
      }
    }
  });

  if (!idSet.size) return;
  perangkatData.tps = perangkatData.tps.filter(t => t && !idSet.has(String(t.id || "").trim()) && String(t.cpId || "").trim() !== String(cpId).trim());

  affectedPairs.forEach(pair => renumberPairCodes(pair.mapel, pair.kelas));

  if (perangkatData.kktpRubriks && typeof perangkatData.kktpRubriks === "object") {
    idSet.forEach(tid => { delete perangkatData.kktpRubriks[tid]; });
  }
  if (perangkatData.promes && typeof perangkatData.promes === "object") {
    Object.keys(perangkatData.promes).forEach(gKey => {
      const grid = perangkatData.promes[gKey];
      if (!grid || typeof grid !== "object") return;
      idSet.forEach(tid => { delete grid[tid]; });
    });
  }
}

async function deleteCP(id, btnEl) {
  const cpObj = bankCPData.find(x => x.id === id);
  if (!cpObj) return;
  if (!canDeleteCP(cpObj)) {
    showDialog(
      "Akses Hapus Dibatasi",
      `CP "${cpObj.elemen || cpObj.mapel}" ini dibuat oleh ${cpObj.diubahOleh || "guru lain"}.\n\nHanya pembuat asli CP atau admin Kurikulum yang dapat menghapusnya.`,
      "warn"
    );
    return;
  }

  const isSelfOwner = (cpObj.pembuatId && currentUser && String(cpObj.pembuatId).trim() === String(currentUser.id || "").trim()) ||
                      (!cpObj.pembuatId && cpObj.diubahOleh && currentUser && String(cpObj.diubahOleh).trim().toLowerCase() === String(currentUser.nama || "").trim().toLowerCase());
  const localTpIds = isSelfOwner && perangkatData && Array.isArray(perangkatData.tps)
    ? perangkatData.tps.filter(t => t && String(t.cpId || "").trim() === String(id).trim()).map(t => t.id).filter(Boolean)
    : [];

  let previewInfo = null;
  await withButtonLock(btnEl, "⏳ Mengecek...", async () => {
    try {
      previewInfo = await apiPost({ action: "previewDeleteBankCP", id, guru: currentUser, localTpIds });
    } catch (err) {
      showDialog("Gagal Memeriksa Dampak Hapus", err.message || String(err), "err");
    }
  });
  if (!previewInfo) return;

  openDeleteCpConfirmModal_(previewInfo, async () => {
    const res = await apiPost({ action: "deleteBankCP", id, guru: currentUser, localTpIds });
    if (res && currentUser && String(res.ownerId || "") === String(currentUser.id || "")) {
      applyLocalCascadeDeleteCp_(id, res.removedTpIds || localTpIds);
    }
    await loadBankCP(true);
    await loadArsip(true);
    fillCPSelects();
    renderBankCP();
    renderDashboard();
    if (typeof renderTPAndATP === "function") try { renderTPAndATP(); } catch (e) {}
    if (typeof renderKktpView === "function") try { renderKktpView(); } catch (e) {}
    if (typeof renderProtaPromes === "function") try { renderProtaPromes(); } catch (e) {}
    if (typeof renderMonitoringTable === "function") try { renderMonitoringTable(); } catch (e) {}
    if (typeof renderKurikulumArsip === "function" && isKurikulumUser()) try { renderKurikulumArsip(); } catch (e) {}

    const summaryLines = [
      `• CP "${cpObj.mapel} — ${cpObj.elemen || 'Umum'}" dihapus dari Bank CP.`,
      `• ${res.removedTpCount || 0} TP/ATP, ${res.removedKktpCount || 0} rubrik KKTP, dan ${res.removedPromesCount || 0} baris Promes terkait dibersihkan.`,
      `• ${res.removedModulArsipCount || 0} arsip Modul Ajar & ${res.trashedDriveCount || 0} file Google Drive terkait dipindahkan ke Trash.`
    ];
    if (res.removedHuluArsipCount > 0) {
      summaryLines.push(`• ${res.removedHuluArsipCount} arsip perangkat hulu yang sudah tidak memiliki CP/TP ikut dibersihkan.`);
    }
    if (res.keptOtherHuluCount > 0) {
      summaryLines.push(`• ${res.keptOtherHuluCount} arsip gabungan yang bersangkutan dengan CP lain tetap dipertahankan aman.`);
    }
    showDialog("CP & Data Terkait Berhasil Dihapus", summaryLines.join("\n"), "ok");
  });
}

async function saveCP(btnEl) {
  hideAlert();
  const data = {
    id: document.getElementById("cpEditId").value,
    mapel: document.getElementById("cpMapel").value.trim(),
    faseKelas: document.getElementById("cpFaseKelas").value.trim(),
    semester: document.getElementById("cpSemester").value,
    elemen: document.getElementById("cpElemen").value.trim(),
    teksCP: document.getElementById("cpTeks").value.trim(),
    ringkasanMateri: document.getElementById("cpRingkasan").value.trim()
  };
  if (!data.mapel || !data.faseKelas || !data.teksCP) {
    showDialog("Form Belum Lengkap", "Mapel, Fase/Kelas, dan Teks CP wajib diisi.", "warn"); return;
  }
  return withButtonLock(btnEl || "btnSaveCP", "⏳ Menyimpan...", async () => {
    try {
      await apiPost({ action: "saveBankCP", data, guru: currentUser });
      resetCPForm();
      await loadBankCP(true);
      renderBankCP();
      showDialog("Bank CP Tersimpan", "Data CP (termasuk Semester) berhasil disimpan ke Bank CP Sekolah.", "ok");
    } catch (err) {
      showDialog("Gagal Menyimpan CP", err.message, "err");
    }
  });
}

// ============================================================================
// 3. KELOLA TP & OLAH ATP (SINKRON POLA JP & KUNCI KUOTA PER SEMESTER)
// ============================================================================
function onTpMapelChange() {
  const mapel = document.getElementById("tpMapel").value;
  populateKelasSelect("tpKelas", mapel);
  fillCPSelects();
  renderTPAndATP();
}

function onTpKelasChange() {
  fillCPSelects();
  renderTPAndATP();
}

function onPairScheduleChange(source) {
  const mapel = document.getElementById(source === "prota" ? "protaMapel" : "tpMapel").value;
  const kls = document.getElementById(source === "prota" ? "protaKelas" : "tpKelas").value;
  const rawJp = Number(document.getElementById(source === "prota" ? "jpPerPekan" : "tpJpPekan").value || 3);
  const jp = Math.max(1, Math.min(10, Math.round(rawJp)));
  setPolaForPair(mapel, kls, getDefaultPolaForJp(jp));
  if (source === "prota") renderProtaPromes();
  else renderTPAndATP();
}

function onPairPolaChange(source) {
  const mapel = document.getElementById(source === "prota" ? "protaMapel" : "tpMapel").value;
  const kls = document.getElementById(source === "prota" ? "protaKelas" : "tpKelas").value;
  const inputId = source === "prota" ? "protaPolaMasuk" : "tpPolaMasuk";
  const parsed = parseIntegerPolaStr(document.getElementById(inputId).value);
  if (!parsed.length) {
    showAlert("Pola masuk harus berupa angka bulat positif dipisah koma, contoh: 2, 2 atau 3, 2.", "err");
    return;
  }
  setPolaForPair(mapel, kls, parsed);
  if (source === "prota") renderProtaPromes();
  else renderTPAndATP();
}

function onTpPickCPChange() {
  const cpId = document.getElementById("tpPickCP").value;
  const cpObj = bankCPData.find(x => x.id === cpId);
  const semEl = document.getElementById("tpAiSemester");
  if (cpObj) {
    if (cpObj.elemen) document.getElementById("tpElemen").value = cpObj.elemen;
    if (cpObj.semester === "Ganjil" || cpObj.semester === "Genap") {
      semEl.value = cpObj.semester;
      semEl.disabled = true;
      document.getElementById("tpSem").value = cpObj.semester;
    } else {
      semEl.disabled = false;
      semEl.value = "Ganjil & Genap";
    }
  } else {
    semEl.disabled = false;
  }
  syncAiQuotaCap();
  updateManualTpQuotaHint();
}

function getAiMaxQuota() {
  const mapel = document.getElementById("tpMapel").value;
  const kls = document.getElementById("tpKelas").value;
  const q = getQuotaStats(mapel, kls);
  const targetSem = document.getElementById("tpAiSemester").value;
  if (targetSem === "Ganjil") return Math.max(0, q.sisaGanjil);
  if (targetSem === "Genap") return Math.max(0, q.sisaGenap);
  return Math.max(0, q.sisaGanjil) + Math.max(0, q.sisaGenap);
}

function syncAiQuotaCap() {
  const maxQ = getAiMaxQuota();
  const inp = document.getElementById("tpAiTotalJP");
  const hint = document.getElementById("tpAiCapHint");
  const btn = document.getElementById("btnAiTP");
  inp.max = maxQ;
  inp.value = maxQ > 0 ? maxQ : 0;
  if (maxQ <= 0) {
    hint.textContent = "Kuota semester ini sudah penuh (0 JP tersisa).";
    hint.style.color = "var(--danger)";
    btn.disabled = true;
  } else {
    hint.textContent = `Sisa kuota kalender: maks. ${maxQ} JP (boleh diperkecil bila ada >1 CP).`;
    hint.style.color = "var(--primary)";
    btn.disabled = false;
  }
}

function clampAiTotalJP() {
  const maxQ = getAiMaxQuota();
  const inp = document.getElementById("tpAiTotalJP");
  const val = Math.round(Number(inp.value || 0));
  if (val > maxQ) {
    inp.value = maxQ;
    showAlert(`Alokasi JP tidak bisa melebihi sisa kuota kalender (${maxQ} JP).`, "err");
  }
}

function updateManualTpQuotaHint() {
  const mapel = document.getElementById("tpMapel").value;
  const kls = document.getElementById("tpKelas").value;
  const editId = document.getElementById("tpEditId").value;
  const sem = document.getElementById("tpSem").value;
  const q = getQuotaStats(mapel, kls, editId || null);
  const maxAllowed = sem === "Ganjil" ? Math.max(0, q.sisaGanjil) : Math.max(0, q.sisaGenap);

  const jpEl = document.getElementById("tpJP");
  const btn = document.getElementById("btnSaveManualTP");
  const hint = document.getElementById("manualTpQuotaHint");

  jpEl.max = maxAllowed;
  if (maxAllowed <= 0) {
    btn.disabled = true;
    hint.textContent = `🔒 Kuota Semester ${sem} sudah penuh (0 JP tersisa). Kurangi JP TP lain dulu.`;
    hint.style.color = "var(--danger)";
  } else {
    btn.disabled = false;
    hint.textContent = `Sisa kuota Sem. ${sem}: ${maxAllowed} JP.`;
    hint.style.color = "var(--muted)";
    if (Number(jpEl.value) > maxAllowed) jpEl.value = maxAllowed;
  }
}

function clampManualTpJP() {
  const mapel = document.getElementById("tpMapel").value;
  const kls = document.getElementById("tpKelas").value;
  const editId = document.getElementById("tpEditId").value;
  const sem = document.getElementById("tpSem").value;
  const q = getQuotaStats(mapel, kls, editId || null);
  const maxAllowed = sem === "Ganjil" ? Math.max(0, q.sisaGanjil) : Math.max(0, q.sisaGenap);
  const jpEl = document.getElementById("tpJP");
  if (Math.round(Number(jpEl.value || 0)) > maxAllowed) {
    jpEl.value = maxAllowed;
    showAlert(`JP dikunci di batas sisa kuota Semester ${sem} (${maxAllowed} JP).`, "err");
  }
}

async function aiGenerateTPs() {
  hideAlert();
  const mapel = document.getElementById("tpMapel").value;
  const kelas = document.getElementById("tpKelas").value;
  const cpId = document.getElementById("tpPickCP").value;
  const cpObj = bankCPData.find(x => x.id === cpId);
  if (!cpObj) { showDialog("CP Belum Dipilih", "Pilih CP acuan terlebih dahulu sebelum memecah CP.", "warn"); return; }

  const targetSemester = (cpObj.semester === "Ganjil" || cpObj.semester === "Genap")
    ? cpObj.semester
    : document.getElementById("tpAiSemester").value;
  const maxQ = getAiMaxQuota();
  if (maxQ <= 0) {
    showDialog("Kuota JP Penuh", `Kuota JP untuk Semester ${targetSemester} sudah penuh (0 JP tersisa). Kurangi JP TP lain terlebih dahulu.`, "warn");
    return;
  }

  const totalAlokasiJP = Math.max(1, Math.min(maxQ, Math.round(Number(document.getElementById("tpAiTotalJP").value || maxQ))));
  const jumlahTP = Math.max(1, Math.min(totalAlokasiJP, Math.round(Number(document.getElementById("tpAiCount").value || 3))));
  const jpPkn = getJpForPair(mapel, kelas);
  const polaMasuk = getPolaForPair(mapel, kelas);

  const btn = document.getElementById("btnAiTP");
  btn.disabled = true; btn.textContent = "Menyusun TP...";
  try {
    // Hitung offset sesi dari TP yang sudah ada di semester target agar Bab 2 melanjutkan pola [3, 2] secara mulus
    let startSessionOffset = 0;
    if (targetSemester === "Ganjil" || targetSemester === "Genap") {
      const existingSemJp = getTpsForPair(mapel, kelas)
        .filter(t => t.semester === targetSemester)
        .reduce((a, b) => a + Math.round(Number(b.jp || 0)), 0);
      if (existingSemJp > 0 && polaMasuk.length > 1) {
        let acc = 0, idxS = 0;
        while (acc < existingSemJp && idxS < 240) {
          acc += polaMasuk[idxS % polaMasuk.length];
          idxS++;
        }
        startSessionOffset = idxS % polaMasuk.length;
      }
    }
    const res = await apiPost({
      action: "aiGenerateTP",
      guru: currentUser,
      payload: {
        mapel: mapel || cpObj.mapel,
        kelas: kelas,
        elemen: cpObj.elemen,
        teksCP: cpObj.teksCP,
        ringkasanMateri: cpObj.ringkasanMateri,
        jumlahTP: jumlahTP,
        jpPerPekan: jpPkn,
        polaMasuk: polaMasuk,
        targetSemester: targetSemester,
        totalAlokasiJP: totalAlokasiJP,
        startSessionOffset: startSessionOffset
      }
    });
    const items = (res && res.tps) ? res.tps : [];
    if (!items.length) throw new Error("AI tidak mengembalikan daftar TP.");

    // Pastikan total tidak pernah melewati kuota masing-masing semester (pagar lapis-2)
    const qNow = getQuotaStats(mapel, kelas);
    let remGanjil = Math.max(0, qNow.sisaGanjil);
    let remGenap = Math.max(0, qNow.sisaGenap);

    const baseTime = Date.now();
    const existingCount = getTpsForPair(mapel, kelas).length;
    items.forEach((it, idx) => {
      let sem = (targetSemester === "Ganjil" || targetSemester === "Genap")
        ? targetSemester
        : (it.semester === "Genap" ? "Genap" : "Ganjil");
      let jp = Math.max(1, Math.round(Number(it.jp || 2)));
      if (sem === "Ganjil") {
        if (remGanjil <= 0 && targetSemester === "Ganjil & Genap" && remGenap > 0) {
          sem = "Genap";
          jp = Math.min(jp, remGenap);
          remGenap -= jp;
        } else {
          jp = Math.min(jp, remGanjil);
          remGanjil -= jp;
        }
      } else {
        if (remGenap <= 0 && targetSemester === "Ganjil & Genap" && remGanjil > 0) {
          sem = "Ganjil";
          jp = Math.min(jp, remGanjil);
          remGanjil -= jp;
        } else {
          jp = Math.min(jp, remGenap);
          remGenap -= jp;
        }
      }
      if (jp <= 0) return;
      perangkatData.tps.push({
        id: "TP-" + baseTime + "-" + idx,
        cpId: cpObj.id,
        mapel: mapel || cpObj.mapel,
        kelas: kelas,
        kode: it.kode || `${kelas}.${existingCount + idx + 1}`,
        elemen: it.elemen || cpObj.elemen || "",
        materiPokok: it.materiPokok || "",
        rumusan: it.rumusan || "",
        solo: it.solo || "Relational",
        semester: sem,
        jp: jp
      });
    });
    renumberPairCodes(mapel, kelas);
    await persistPerangkat(false);
    renderTPAndATP();
    showDialog("TP Berhasil Disusun", `${items.length} TP (${targetSemester}, total ${totalAlokasiJP} JP sesuai kalender) berhasil dibuat dan disimpan ke ATP!`, "ok");
  } catch (err) {
    showDialog("Gagal Memecah CP", err.message, "err");
  } finally {
    btn.disabled = false; btn.textContent = "✨ Pecah CP";
  }
}

async function saveManualTP(btnEl) {
  hideAlert();
  const editId = document.getElementById("tpEditId").value;
  const mapel = document.getElementById("tpMapel").value;
  const kelas = document.getElementById("tpKelas").value;
  const cpId = document.getElementById("tpPickCP").value;
  const cpObj = bankCPData.find(x => x.id === cpId);
  const materiPokok = document.getElementById("tpMateri").value.trim();
  const rumusan = document.getElementById("tpRumusan").value.trim();
  const sem = document.getElementById("tpSem").value;
  const jp = Math.max(1, Math.round(Number(document.getElementById("tpJP").value || 0)));

  if (!mapel) { showDialog("Mapel Belum Diatur", "Atur Mata Pelajaran Ampuan di Dashboard terlebih dahulu.", "warn"); return; }
  if (!materiPokok || !rumusan) { showDialog("Form Belum Lengkap", "Materi Pokok dan Rumusan TP wajib diisi.", "warn"); return; }

  const q = getQuotaStats(mapel, kelas, editId || null);
  const maxAllowed = sem === "Ganjil" ? Math.max(0, q.sisaGanjil) : Math.max(0, q.sisaGenap);
  if (jp > maxAllowed) {
    showDialog("Melebihi Kuota JP", `JP (${jp}) melebihi sisa kuota Semester ${sem} (${maxAllowed} JP). Kurangi JP TP lain terlebih dahulu.`, "warn");
    return;
  }

  const existing = editId ? perangkatData.tps.find(t => t.id === editId) : null;
  const rec = {
    id: editId || ("TP-" + Date.now()),
    cpId: cpId || (existing ? existing.cpId || "" : ""),
    mapel: mapel,
    kelas: kelas,
    kode: document.getElementById("tpKode").value.trim() || `${kelas}.${getTpsForPair(mapel, kelas).length + 1}`,
    elemen: document.getElementById("tpElemen").value.trim() || (cpObj ? cpObj.elemen : ""),
    materiPokok: materiPokok,
    rumusan: rumusan,
    solo: document.getElementById("tpSolo").value,
    semester: sem,
    jp: jp
  };

  const idx = perangkatData.tps.findIndex(t => t.id === rec.id);
  if (idx !== -1) {
    perangkatData.tps[idx] = rec;
    reconcilePromesWithTp(rec);
  } else {
    perangkatData.tps.push(rec);
  }

  resetTPForm();
  renderTPAndATP();
  await persistPerangkat(true, btnEl || "btnSaveManualTP");
}

function editTP(id) {
  const t = perangkatData.tps.find(x => x.id === id);
  if (!t) return;
  document.getElementById("tpEditId").value = t.id;
  if (t.mapel) {
    document.getElementById("tpMapel").value = t.mapel;
    populateKelasSelect("tpKelas", t.mapel);
  }
  document.getElementById("tpKelas").value = t.kelas;
  fillCPSelects();
  if (t.cpId) document.getElementById("tpPickCP").value = t.cpId;
  document.getElementById("tpKode").value = t.kode;
  document.getElementById("tpElemen").value = t.elemen;
  document.getElementById("tpSolo").value = t.solo || "Relational";
  document.getElementById("tpSem").value = t.semester || "Ganjil";
  document.getElementById("tpJP").value = Math.round(Number(t.jp || 4));
  document.getElementById("tpMateri").value = t.materiPokok;
  document.getElementById("tpRumusan").value = t.rumusan;
  updateManualTpQuotaHint();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteTP(id) {
  if (!confirm("Hapus TP ini dari ATP?")) return;
  const mapel = document.getElementById("tpMapel").value;
  const kelas = document.getElementById("tpKelas").value;
  const target = perangkatData.tps.find(x => x.id === id);
  perangkatData.tps = perangkatData.tps.filter(x => x.id !== id);
  if (target) { target.jp = 0; reconcilePromesWithTp(target); }
  if (perangkatData.kktpRubriks && perangkatData.kktpRubriks[id]) {
    delete perangkatData.kktpRubriks[id];
  }
  renumberPairCodes(mapel, kelas);
  renderTPAndATP();
  persistPerangkat(false);
}

async function clearTPByPair(btnEl) {
  const mapel = document.getElementById("tpMapel").value;
  const kelas = document.getElementById("tpKelas").value;
  if (!confirm(`Hapus semua TP untuk ${mapel} Kelas ${kelas}?`)) return;
  perangkatData.tps.forEach(t => {
    if (tpMatchesMapel(t, mapel) && t.kelas === kelas) {
      t.jp = 0; reconcilePromesWithTp(t);
    }
  });
  perangkatData.tps = perangkatData.tps.filter(x => !(tpMatchesMapel(x, mapel) && x.kelas === kelas));
  renderTPAndATP();
  await persistPerangkat(true, btnEl);
}

function resetTPForm() {
  document.getElementById("tpEditId").value = "";
  document.getElementById("tpKode").value = "";
  document.getElementById("tpMateri").value = "";
  document.getElementById("tpRumusan").value = "";
  updateManualTpQuotaHint();
}

function renderTPAndATP() {
  const mapel = document.getElementById("tpMapel").value;
  const kls = document.getElementById("tpKelas").value;
  const q = getQuotaStats(mapel, kls);

  document.getElementById("tpJpPekan").value = q.jpPkn;
  document.getElementById("tpPolaMasuk").value = q.pola.join(", ");
  document.getElementById("tpQGanjil").textContent = `${q.usedGanjil} / ${q.kuotaGanjil} JP`;
  document.getElementById("tpQGanjilSub").textContent = q.sisaGanjil === 0 ? "✓ Pas penuh" : (q.sisaGanjil > 0 ? `Kurang ${q.sisaGanjil} JP` : `Lebih ${Math.abs(q.sisaGanjil)} JP!`);
  document.getElementById("tpQGenap").textContent = `${q.usedGenap} / ${q.kuotaGenap} JP`;
  document.getElementById("tpQGenapSub").textContent = q.sisaGenap === 0 ? "✓ Pas penuh" : (q.sisaGenap > 0 ? `Kurang ${q.sisaGenap} JP` : `Lebih ${Math.abs(q.sisaGenap)} JP!`);
  document.getElementById("tpQTotal").textContent = `${q.usedTotal} / ${q.kuotaTotal} JP`;
  document.getElementById("tpQTotalSub").textContent = `Pola: ${q.pola.join(" + ")} JP (${q.pknTotal} pkn)`;

  const stEl = document.getElementById("tpQStatus");
  const stSub = document.getElementById("tpQStatusSub");
  if (q.sisaGanjil < 0 || q.sisaGenap < 0) {
    stEl.textContent = "⛔ Melebihi Kuota";
    stEl.style.color = "var(--danger)";
    stSub.textContent = "Kurangi JP agar pas kalender";
  } else if (q.sisaGanjil === 0 && q.sisaGenap === 0 && q.kuotaTotal > 0) {
    stEl.textContent = "✅ Kuota Pas 100%";
    stEl.style.color = "var(--success)";
    stSub.textContent = "Siap cetak Prota & Promes";
  } else {
    stEl.textContent = `⚠️ Sisa ${q.sisaTotal} JP`;
    stEl.style.color = "var(--warn)";
    stSub.textContent = "Belum memenuhi kuota kalender";
  }

  onTpPickCPChange();
  updateManualTpQuotaHint();

  const list = getTpsForPair(mapel, kls);
  const wrap = document.getElementById("atpListWrap");
  if (!list.length) {
    wrap.innerHTML = `<p class="helper">Belum ada TP untuk <strong>${esc(mapel || '-')} Kelas ${esc(kls)}</strong>. Pilih CP di atas lalu klik "✨ Pecah CP" atau tambah manual.</p>`;
    return;
  }
  wrap.innerHTML = list.map((t, idx) => `
    <div class="atp-card" draggable="true" data-id="${esc(t.id)}"
         ondragstart="onDragStart(event,'${esc(t.id)}')"
         ondragover="event.preventDefault()"
         ondrop="onDropATP(event,'${esc(t.id)}')"
         ondragend="event.currentTarget.classList.remove('dragging')">
      <div style="display:flex;gap:10px;align-items:flex-start;flex:1;">
        <div class="atp-num">${idx + 1}</div>
        <div>
          <div class="flex-gap">
            <strong style="color:var(--primary);font-size:0.9rem;">${esc(t.kode)} — ${esc(t.materiPokok)}</strong>
            ${t.elemen ? `<span class="badge">${esc(t.elemen)}</span>` : ''}
            <span class="badge">${esc(t.solo || 'Relational')}</span>
            <span class="badge badge-warn">Sem ${esc(t.semester)} • ${Math.round(Number(t.jp || 0))} JP</span>
          </div>
          <div style="font-size:0.83rem;margin-top:3px;">${esc(t.rumusan)}</div>
        </div>
      </div>
      <div class="flex-gap" style="flex-shrink:0;">
        <button class="btn btn-secondary btn-sm" title="Naik" onclick="moveTP('${esc(t.id)}', -1)">↑</button>
        <button class="btn btn-secondary btn-sm" title="Turun" onclick="moveTP('${esc(t.id)}', 1)">↓</button>
        <button class="btn btn-secondary btn-sm" onclick="editTP('${esc(t.id)}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteTP('${esc(t.id)}')">✕</button>
      </div>
    </div>
  `).join("");
}

function onDragStart(e, id) { dragSrcId = id; e.currentTarget.classList.add("dragging"); }

function onDropATP(e, targetId) {
  e.preventDefault();
  if (!dragSrcId || dragSrcId === targetId) return;
  const mapel = document.getElementById("tpMapel").value;
  const kls = document.getElementById("tpKelas").value;
  const fromIdx = perangkatData.tps.findIndex(x => x.id === dragSrcId);
  const toIdx = perangkatData.tps.findIndex(x => x.id === targetId);
  if (fromIdx === -1 || toIdx === -1) return;
  const [moved] = perangkatData.tps.splice(fromIdx, 1);
  perangkatData.tps.splice(toIdx, 0, moved);
  renumberPairCodes(mapel, kls);
  renderTPAndATP();
}

function moveTP(id, dir) {
  const mapel = document.getElementById("tpMapel").value;
  const kls = document.getElementById("tpKelas").value;
  const indices = [];
  perangkatData.tps.forEach((t, i) => { if (tpMatchesMapel(t, mapel) && t.kelas === kls) indices.push(i); });
  const pos = indices.findIndex(i => perangkatData.tps[i].id === id);
  const newPos = pos + dir;
  if (pos === -1 || newPos < 0 || newPos >= indices.length) return;
  const iA = indices[pos], iB = indices[newPos];
  [perangkatData.tps[iA], perangkatData.tps[iB]] = [perangkatData.tps[iB], perangkatData.tps[iA]];
  renumberPairCodes(mapel, kls);
  renderTPAndATP();
}

function renumberPairCodes(mapel, kls) {
  let n = 1;
  perangkatData.tps.forEach(t => {
    if (tpMatchesMapel(t, mapel) && t.kelas === kls) {
      t.mapel = mapel;
      t.kode = `${kls}.${n++}`;
    }
  });
}


function autoDistributeSemesterJp() {
  const mapel = document.getElementById("tpMapel").value;
  const kls = document.getElementById("tpKelas").value;
  const q = getQuotaStats(mapel, kls);
  const tpsAll = getTpsForPair(mapel, kls);
  if (!tpsAll.length) {
    showDialog("Belum Ada TP", `Belum ada TP untuk ${mapel} Kelas ${kls}. Tambahkan atau pecah CP terlebih dahulu.`, "warn");
    return;
  }
  const pola = q.pola;
  const unit = (pola.length && pola.every(v => v === pola[0])) ? pola[0] : 1;
  let updatedCount = 0;

  ["Ganjil", "Genap"].forEach(sem => {
    const tpsSem = tpsAll.filter(t => t.semester === sem);
    if (!tpsSem.length) return;
    const quota = sem === "Ganjil" ? q.kuotaGanjil : q.kuotaGenap;
    if (quota <= 0) return;

    const n = tpsSem.length;
    const sessions = [];
    if (pola.length > 0 && unit === 1) {
      let acc = 0, pIdx = 0;
      while (acc < quota && sessions.length < 240) {
        const s = Math.min(pola[pIdx % pola.length], quota - acc);
        sessions.push(s);
        acc += s;
        pIdx++;
      }
    }

    if (sessions.length >= n) {
      const m = sessions.length;
      const baseS = Math.floor(m / n);
      const remS = m % n;
      let cursor = 0;
      tpsSem.forEach((t, i) => {
        const cnt = baseS + (i < remS ? 1 : 0);
        let sumJp = 0;
        for (let k = 0; k < cnt && cursor < m; k++) sumJp += sessions[cursor++];
        t.jp = Math.max(1, sumJp);
        reconcilePromesWithTp(t);
        updatedCount++;
      });
    } else if (unit > 1 && quota >= n * unit && quota % unit === 0) {
      const totalUnits = Math.floor(quota / unit);
      const baseU = Math.floor(totalUnits / n);
      const remU = totalUnits % n;
      tpsSem.forEach((t, i) => {
        t.jp = (baseU + (i < remU ? 1 : 0)) * unit;
        reconcilePromesWithTp(t);
        updatedCount++;
      });
    } else {
      const base = Math.floor(quota / n);
      const rem = quota % n;
      tpsSem.forEach((t, i) => {
        t.jp = Math.max(1, base + (i < rem ? 1 : 0));
        reconcilePromesWithTp(t);
        updatedCount++;
      });
    }
  });

  renderTPAndATP();
  showDialog(
    "JP Dibagi Otomatis",
    `Alokasi JP untuk ${updatedCount} TP sudah dibagi bulat sesuai kuota kalender & pola masuk (${pola.join(" + ")} JP). Anda tetap bebas mengedit bobot JP tiap TP, lalu klik '💾 Simpan Urutan ATP'.`,
    "ok"
  );
}
