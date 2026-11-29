/* ============================================================================
 * File: js/modul.js (v1.0)
 * Monitoring TP per Mapel & Kelas + Generator Modul Ajar 4-Tahap
 * + Pola JP Fleksibel per Pertemuan + Revisi Parsial + Unggah PDF/Foto
 * ============================================================================ */

function onMonMapelChange() {
  const mapel = document.getElementById("monMapel").value;
  populateKelasSelect("monKelas", mapel, "Semua Kelas");
  renderMonitoringTable();
}

function onModulMapelChange() {
  const mapel = document.getElementById("mMapel").value;
  populateKelasSelect("mKelas", mapel);
  fillCPSelects();
}

function onModulKelasChange() {
  fillCPSelects();
}

function parsePolaJP() {
  return parseIntegerPolaStr(document.getElementById("mPolaJP").value);
}

function isModulLockedToTp() {
  return Boolean((document.getElementById("mTpId").value || "").trim());
}

function setModulTpLockVisual(locked) {
  const totalEl = document.getElementById("mTotalJP");
  const relBtn = document.getElementById("btnReleaseTp");
  if (totalEl) {
    totalEl.readOnly = Boolean(locked);
    totalEl.classList.toggle("input-locked", Boolean(locked));
  }
  if (relBtn) relBtn.classList.toggle("hidden", !locked);
}

function resetModulToFreeMode() {
  document.getElementById("mTpId").value = "";
  document.getElementById("mOldModulId").value = "";
  document.getElementById("mOldLkpdId").value = "";
  document.getElementById("activeTpBadge").classList.add("hidden");
  setModulTpLockVisual(false);
  updateJpHint();
}

function onPolaJpInput() {
  const list = parsePolaJP();
  if (list.length) {
    const sum = list.reduce((a, b) => a + b, 0);
    if (!isModulLockedToTp()) {
      document.getElementById("mTotalJP").value = sum;
      document.getElementById("mPertemuan").value = list.length;
    } else {
      const lockedTotal = Math.max(1, Math.round(Number(document.getElementById("mTotalJP").value || sum)));
      const expanded = buildIntegerMeetingPattern(lockedTotal, list);
      document.getElementById("mPertemuan").value = expanded.length;
    }
  }
  updateJpHint();
}

function onTotalOrPtmInput() {
  if (document.getElementById("mPolaJP").value.trim()) {
    document.getElementById("mPolaJP").value = "";
  }
  updateJpHint();
}

function getEffectiveModulJpList() {
  const totalJP = Math.max(1, Math.round(Number(document.getElementById("mTotalJP").value || 2)));
  const manualPola = parsePolaJP();
  if (manualPola.length) {
    if (isModulLockedToTp()) {
      const manualSum = manualPola.reduce((a, b) => a + b, 0);
      return manualSum === totalJP ? manualPola : buildIntegerMeetingPattern(totalJP, manualPola);
    }
    return manualPola;
  }
  const ptm = Math.max(1, Math.min(totalJP, Math.round(Number(document.getElementById("mPertemuan").value || 1))));
  return splitTotalJpEvenlyIntegers(totalJP, ptm);
}

function updateJpHint() {
  const el = document.getElementById("jpHint");
  const list = getEffectiveModulJpList();
  const sum = list.reduce((a, b) => a + b, 0);
  const isUniform = list.every(v => v === list[0]);
  const blockPlan = buildModulBlockPlan(list);

  if (blockPlan.isBlockMode) {
    const blkDesc = blockPlan.blocks.map(b => `${b.label} (${b.jp} JP)`).join(" • ");
    el.textContent = `🔒 Total ${sum} JP (${list.length} Pertemuan${isUniform ? " × " + list[0] + " JP" : ""}) — Mode Blok Otomatis (${blockPlan.blocks.length} Siklus): ${blkDesc}`;
    el.style.color = "var(--primary)";
  } else if (isUniform) {
    el.textContent = `Total ${sum} JP (${list.length} Pertemuan × ${list[0]} JP = ${list[0] * 45} menit/pertemuan)`;
    el.style.color = "var(--muted)";
  } else {
    const detail = list.map((jp, i) => `P${i + 1}: ${jp} JP (${jp * 45} mnt)`).join(" • ");
    el.textContent = `Total ${sum} JP bulat (${list.length} Pertemuan): ${detail}`;
    el.style.color = "var(--primary)";
  }
}

function renderMonitoringTable() {
  const mapel = document.getElementById("monMapel").value;
  const kls = document.getElementById("monKelas").value;
  const list = perangkatData.tps.filter(t => {
    if (!isKurikulumUser()) {
      const mLow = String(t.mapel || getTeacherMapels()[0] || "").trim().toLowerCase();
      const pen = getTeacherPenugasan().find(p => p.mapel.toLowerCase() === mLow);
      if (!pen || pen.kelasList.indexOf(t.kelas) === -1) return false;
    }
    return (mapel === "ALL" || tpMatchesMapel(t, mapel)) && (kls === "ALL" || t.kelas === kls);
  });
  const tbody = document.getElementById("monitoringBody");
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);">Belum ada TP terdaftar pada filter ini. Susun di menu Kelola TP & ATP, atau langsung buat modul bebas di bawah.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map(t => {
    const log = arsipData.find(a => a.guruId === currentUser.id && a.tpId === t.id && a.jenis === "Modul Ajar");
    const statusBadge = log
      ? '<span class="badge badge-ok">✓ Sudah Ada Modul</span>'
      : '<span class="badge badge-err">Belum Ada Modul</span>';
    const links = log ? `
      <div class="flex-gap" style="margin-top:5px;">
        ${log.modul ? `<a class="btn btn-primary btn-sm" href="${log.modul.docxUrl}" target="_blank">Modul .docx</a>
                       <a class="btn btn-gold btn-sm" href="${log.modul.pdfUrl}" target="_blank">.pdf</a>` : ''}
        ${log.lkpd ? `<a class="btn btn-secondary btn-sm" href="${log.lkpd.docxUrl}" target="_blank">LKPD .docx</a>` : ''}
      </div>` : '';
    return `<tr>
      <td style="text-align:center;"><strong>${esc(t.kode)}</strong></td>
      <td>
        <span class="badge" style="margin-bottom:3px;">${esc(t.mapel || currentUser.mapel || '-')}</span><br>
        <strong>${esc(t.materiPokok)}</strong><br>
        <span class="helper">${esc(t.rumusan)}</span>
      </td>
      <td style="text-align:center;">Kls ${esc(t.kelas)}<br>${esc(t.semester)}<br><strong>${t.jp} JP</strong></td>
      <td style="text-align:center;">${statusBadge}</td>
      <td>
        <button class="btn ${log ? 'btn-secondary' : 'btn-primary'} btn-sm" onclick="prepareModulFromTP('${esc(t.id)}','${esc(log?.modul?.id || '')}','${esc(log?.lkpd?.id || '')}')">
          ${log ? '↻ Buat Ulang (Timpa Drive)' : '✨ Buat Modul'}
        </button>
        ${links}
      </td>
    </tr>`;
  }).join("");
}

function prepareModulFromTP(tpId, oldModId, oldLkpdId) {
  const t = perangkatData.tps.find(x => x.id === tpId);
  if (!t) return;
  document.getElementById("mTpId").value = t.id;
  document.getElementById("mOldModulId").value = oldModId || "";
  document.getElementById("mOldLkpdId").value = oldLkpdId || "";
  document.getElementById("activeTpBadge").textContent = `Terhubung ke TP ${t.kode} (${t.mapel || ''})`;
  document.getElementById("activeTpBadge").classList.remove("hidden");

  const targetMapel = t.mapel || getTeacherMapels()[0] || "";
  const mSel = document.getElementById("mMapel");
  if (targetMapel && !Array.from(mSel.options).some(o => o.value === targetMapel)) {
    const opt = document.createElement("option");
    opt.value = targetMapel; opt.textContent = targetMapel;
    mSel.appendChild(opt);
  }
  mSel.value = targetMapel;
  populateKelasSelect("mKelas", targetMapel);

  const kSel = document.getElementById("mKelas");
  if (t.kelas && Array.from(kSel.options).some(o => o.value === t.kelas)) {
    kSel.value = t.kelas;
  }
  fillCPSelects();

  document.getElementById("mSemester").value = t.semester || "Ganjil";
  document.getElementById("mElemen").value = t.elemen || "";
  document.getElementById("mMateri").value = t.materiPokok || "";
  document.getElementById("mTpAcuan").value = t.rumusan || "";

  const totalJp = Math.max(1, Math.round(Number(t.jp || 6)));
  const polaMasuk = getPolaForPair(targetMapel, t.kelas || "XII");
  const meetingList = buildIntegerMeetingPattern(totalJp, polaMasuk);
  const isUniform = meetingList.every(v => v === meetingList[0]);

  document.getElementById("mTotalJP").value = totalJp;
  document.getElementById("mPertemuan").value = meetingList.length;
  // Jika seragam atau pertemuan panjang (>8), biarkan kotak Pola JP kosong agar rapi (sistem memakai pola mapel secara otomatis)
  document.getElementById("mPolaJP").value = (isUniform || meetingList.length > 8) ? "" : meetingList.join(", ");
  setModulTpLockVisual(true);
  updateJpHint();

  const cpObj = bankCPData.find(c => c.id === t.cpId);
  if (cpObj) {
    document.getElementById("pickBankCP").value = cpObj.id;
    document.getElementById("mCP").value = cpObj.teksCP || "";
    document.getElementById("mRingkasan").value = cpObj.ringkasanMateri || "";
  }
  scrollToGenerator();
  showAlert(`Form terisi otomatis dari TP ${t.kode} (${targetMapel} Kelas ${t.kelas}). Cek pola JP & ringkasan materi lalu klik Buat Modul.`, "info");
}

function scrollToGenerator() {
  document.getElementById("generatorCard").scrollIntoView({ behavior: "smooth" });
}

function applyBankCPToModul() {
  const id = document.getElementById("pickBankCP").value;
  const x = bankCPData.find(i => i.id === id);
  if (!x) return;
  document.getElementById("mElemen").value = x.elemen;
  document.getElementById("mCP").value = x.teksCP;
  document.getElementById("mRingkasan").value = x.ringkasanMateri || "";
}

function collectModulMeta() {
  const kelas = document.getElementById("mKelas").value;
  const dimensiDipilih = Array.from(document.querySelectorAll("#dimensiChecks input:checked")).map(el => el.value);
  const polaList = getEffectiveModulJpList();
  const totalJP = polaList.reduce((a, b) => a + b, 0);
  const jumlahPertemuan = polaList.length;

  return {
    tpId: document.getElementById("mTpId").value.trim(),
    oldModulId: document.getElementById("mOldModulId").value.trim(),
    oldLkpdId: document.getElementById("mOldLkpdId").value.trim(),
    mapel: document.getElementById("mMapel").value.trim(),
    kelas: kelas,
    fase: kelas === "X" ? "Fase E" : "Fase F",
    semester: document.getElementById("mSemester").value,
    elemen: document.getElementById("mElemen").value.trim(),
    materiPokok: document.getElementById("mMateri").value.trim(),
    tpAcuan: document.getElementById("mTpAcuan").value.trim(),
    totalJP: totalJP,
    jumlahPertemuan: jumlahPertemuan,
    jpPerPertemuanList: polaList,
    standarKktp: getStandarKktp(),
    modelPilihan: document.getElementById("mModel").value,
    dimensiDipilih: dimensiDipilih,
    cp: document.getElementById("mCP").value.trim(),
    ringkasanMateri: document.getElementById("mRingkasan").value.trim(),
    mode: document.getElementById("mMode").value,
    sertakanTTD: document.getElementById("mTTD").checked
  };
}

async function startGenerate() {
  hideAlert();
  const meta = collectModulMeta();
  if (!meta.mapel || !meta.materiPokok || !meta.cp) {
    showDialog("Form Belum Lengkap", "Mata Pelajaran, Materi Pokok, dan Capaian Pembelajaran (CP) wajib diisi.", "warn"); return;
  }

  const btn = document.getElementById("btnGenerate");
  btn.disabled = true;
  document.getElementById("resultPanel").classList.add("hidden");
  document.getElementById("progressPanel").classList.remove("hidden");
  resetSteps();
  startTimer();

  try {
    setStep(1, "active");
    const stage1 = await apiPost({ action: "generateStage1", guru: currentUser, payload: { meta, fileData: uploadedFile } });
    setStep(1, "done");

    setStep(2, "active");
    const stage2 = await apiPost({ action: "generateStage2", guru: currentUser, payload: { meta, stage1 } });
    setStep(2, "done");

    setStep(3, "active");
    const stage3 = await apiPost({ action: "generateStage3", guru: currentUser, payload: { meta, stage1 } });
    setStep(3, "done");

    setStep(4, "active");
    const docs = await apiPost({ action: "buildDocument", payload: { meta, guru: currentUser, stage1, stage2, stage3 } });
    setStep(4, "done");

    lastGenerated = { meta, stage1, stage2, stage3 };
    document.getElementById("mOldModulId").value = docs.modul.id;
    document.getElementById("mOldLkpdId").value = docs.lkpd.id;
    showResultDocs(docs);
    await loadArsip(true);
    renderMonitoringTable();
    showDialog("Modul Ajar Selesai", "Modul Ajar & Paket LKPD berhasil dibuat dan disimpan rapi di Arsip Google Drive sekolah.", "ok");
  } catch (err) {
    showDialog("Proses Terhenti", err.message, "err");
  } finally {
    stopTimer();
    btn.disabled = false;
  }
}

async function regeneratePart(partNum, btnEl) {
  if (!lastGenerated) return;
  hideAlert();
  const meta = collectModulMeta();
  let { stage1, stage2, stage3 } = lastGenerated;
  const runRegen = async () => {
    document.getElementById("progressPanel").classList.remove("hidden");
    startTimer();
    try {
      if (partNum === 1) {
        setStep(1, "active");
        stage1 = await apiPost({ action: "generateStage1", guru: currentUser, payload: { meta, fileData: uploadedFile } });
        setStep(1, "done");
      } else if (partNum === 2) {
        setStep(2, "active");
        stage2 = await apiPost({ action: "generateStage2", guru: currentUser, payload: { meta, stage1 } });
        setStep(2, "done");
      } else if (partNum === 3) {
        setStep(3, "active");
        stage3 = await apiPost({ action: "generateStage3", guru: currentUser, payload: { meta, stage1 } });
        setStep(3, "done");
      }
      setStep(4, "active");
      const docs = await apiPost({ action: "buildDocument", payload: { meta, guru: currentUser, stage1, stage2, stage3 } });
      setStep(4, "done");

      lastGenerated = { meta, stage1, stage2, stage3 };
      document.getElementById("mOldModulId").value = docs.modul.id;
      document.getElementById("mOldLkpdId").value = docs.lkpd.id;
      showResultDocs(docs);
      await loadArsip(true);
      renderMonitoringTable();
      showDialog("Revisi Parsial Selesai", `Tahap ${partNum} berhasil diperbarui dan dokumen di Google Drive sudah diganti dengan versi terbaru.`, "ok");
    } catch (err) {
      showDialog("Gagal Revisi Parsial", err.message, "err");
    } finally {
      stopTimer();
    }
  };
  if (btnEl) return withButtonLock(btnEl, "⏳ Memproses...", runRegen);
  return runRegen();
}

function showResultDocs(docs) {
  document.getElementById("resModDocx").href = docs.modul.docxUrl;
  document.getElementById("resModPdf").href = docs.modul.pdfUrl;
  document.getElementById("resModEdit").href = docs.modul.editUrl;
  document.getElementById("resLkpdDocx").href = docs.lkpd.docxUrl;
  document.getElementById("resLkpdPdf").href = docs.lkpd.pdfUrl;
  document.getElementById("resLkpdEdit").href = docs.lkpd.editUrl;
  document.getElementById("resultPanel").classList.remove("hidden");
}

function handleFileSelect(input) {
  const file = input.files[0];
  if (!file) return;
  if (file.size > 4 * 1024 * 1024) { showAlert("Ukuran file maksimal 4 MB.", "err"); input.value = ""; return; }
  const reader = new FileReader();
  reader.onload = () => {
    uploadedFile = { name: file.name, mimeType: file.type || "application/pdf", base64: reader.result.split(",")[1] };
    document.getElementById("fileInfo").textContent = `File siap dibaca AI: ${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
    document.getElementById("btnClearFile").classList.remove("hidden");
  };
  reader.readAsDataURL(file);
}

function clearFile() {
  uploadedFile = null;
  document.getElementById("mFile").value = "";
  document.getElementById("fileInfo").textContent = "AI membaca langsung PDF/foto halaman buku sebagai pagar substansi materi.";
  document.getElementById("btnClearFile").classList.add("hidden");
}
