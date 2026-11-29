/* ============================================================================
 * File: js/cetak.js (v1.0)
 * Cetak & Ekspor Perangkat Hulu (F4 Tema Ungu Institusional)
 * - Cascading Mapel -> Kelas
 * - Format terpisah & standar Kurikulum Merdeka untuk CP, TP, ATP, KKTP, Prota, Promes
 * - Pemilih CP spesifik per mapel terpilih
 * - Tombol "Kirim ke Arsip Sekolah" (anti-dobel di Google Drive)
 * ============================================================================ */

function onCetakMapelChange() {
  const mapel = document.getElementById("cetakMapel").value;
  populateKelasSelect("cetakKelas", mapel);
  onCetakFilterChange(true);
}

function getFilteredCetakCPs() {
  const mapel = document.getElementById("cetakMapel").value;
  const kls = document.getElementById("cetakKelas").value;
  const scopeEl = document.getElementById("cetakCPScope");
  const scope = scopeEl ? scopeEl.value : "mapel";
  return getAllowedBankCP(mapel, scope === "kelas" ? kls : "ALL");
}

function onCetakFilterChange(resetSelection) {
  const jenis = document.getElementById("cetakJenis").value;
  const box = document.getElementById("cetakCPBox");
  const isCP = (jenis === "CP");
  box.classList.toggle("hidden", !isCP);
  if (isCP) {
    renderCetakCPPicker(Boolean(resetSelection) || !cetakCPInitialized);
  }
  renderHuluPreview();
}

function renderCetakCPPicker(autoSelectMatching) {
  const kls = document.getElementById("cetakKelas").value;
  const mapel = document.getElementById("cetakMapel").value;
  const list = getFilteredCetakCPs();
  const validIds = new Set(list.map(c => c.id));

  if (autoSelectMatching) {
    selectedCetakCPIds = new Set();
    const matchKls = list.filter(c => cpMatchesKelas(c.faseKelas, kls));
    const initial = matchKls.length ? matchKls : list;
    initial.forEach(c => selectedCetakCPIds.add(c.id));
    cetakCPInitialized = true;
  } else {
    selectedCetakCPIds = new Set(Array.from(selectedCetakCPIds).filter(id => validIds.has(id)));
  }

  const wrap = document.getElementById("cetakCPList");
  if (!list.length) {
    wrap.innerHTML = `<div class="helper">Belum ada data CP untuk <strong>${esc(mapel || 'mapel ini')}</strong> di Bank CP. Tambahkan dulu di menu <strong>Bank CP & Materi</strong>.</div>`;
  } else {
    wrap.innerHTML = list.map(c => {
      const checked = selectedCetakCPIds.has(c.id) ? "checked" : "";
      const snippet = String(c.teksCP || "").substring(0, 75) + (String(c.teksCP || "").length > 75 ? "..." : "");
      return `
        <label class="check-pill" style="align-items:flex-start;">
          <input type="checkbox" value="${esc(c.id)}" ${checked} onchange="onToggleCetakCP('${esc(c.id)}', this.checked)" style="margin-top:3px;" />
          <span style="line-height:1.3;">
            <strong style="color:var(--primary);">${esc(c.elemen || 'Umum')}</strong>
            <span class="badge" style="margin-left:4px;">${esc(c.faseKelas)}</span><br>
            <span style="font-size:0.72rem;color:var(--muted);">${esc(snippet)}</span>
          </span>
        </label>
      `;
    }).join("");
  }
  document.getElementById("cetakCPCount").textContent =
    `Terpilih ${selectedCetakCPIds.size} dari ${list.length} CP (${mapel || '-'}).`;
  renderHuluPreview();
}

function onToggleCetakCP(id, isChecked) {
  if (isChecked) selectedCetakCPIds.add(id);
  else selectedCetakCPIds.delete(id);
  const list = getFilteredCetakCPs();
  document.getElementById("cetakCPCount").textContent =
    `Terpilih ${selectedCetakCPIds.size} dari ${list.length} CP.`;
  renderHuluPreview();
}

function toggleAllCetakCP(selectAll) {
  const list = getFilteredCetakCPs();
  selectedCetakCPIds = new Set(selectAll ? list.map(c => c.id) : []);
  renderCetakCPPicker(false);
}

function getHuluPayload() {
  const jenis = document.getElementById("cetakJenis").value;
  const mapel = document.getElementById("cetakMapel").value || (getTeacherMapels()[0] || "Mata Pelajaran");
  const kls = document.getElementById("cetakKelas").value || "XII";
  const sem = document.getElementById("cetakSem").value;
  const fase = kls === "X" ? "Fase E" : "Fase F";
  const tps = getTpsForPair(mapel, kls);
  const jpPkn = getJpForPair(mapel, kls);

  let judul = "", headers = [], rows = [], tables = [], summaryNote = "";

  if (jenis === "CP") {
    judul = "CAPAIAN PEMBELAJARAN (CP)";
    headers = ["No", "Elemen", "Fase / Kelas", "Rumusan Capaian Pembelajaran"];
    const visibleCps = getFilteredCetakCPs();
    const chosenCps = visibleCps.filter(c => selectedCetakCPIds.has(c.id));
    rows = chosenCps.map((c, i) => [String(i + 1), c.elemen || "-", c.faseKelas, c.teksCP]);
    if (chosenCps.length) {
      summaryNote = `Memuat ${chosenCps.length} rumusan Capaian Pembelajaran terpilih (${chosenCps.map(c => c.elemen || 'Umum').join(', ')}).`;
    }
  } else if (jenis === "TP") {
    // Dokumen TP: Dikelompokkan berdasarkan Elemen CP (bedah kompetensi & lingkup materi)
    judul = "DAFTAR TUJUAN PEMBELAJARAN (TP)";
    headers = ["No", "Elemen CP", "Kode TP", "Lingkup Materi", "Rumusan Tujuan Pembelajaran", "Level SOLO"];
    const byElemen = tps.slice().sort((a, b) => String(a.elemen || "Umum").localeCompare(String(b.elemen || "Umum")));
    const uniqEl = Array.from(new Set(byElemen.map(t => t.elemen || "Umum")));
    rows = byElemen.map((t, i) => [
      String(i + 1),
      t.elemen || "Umum",
      t.kode,
      t.materiPokok,
      t.rumusan,
      t.solo || "Relational"
    ]);
    summaryNote = `Penjabaran Capaian Pembelajaran menjadi ${byElemen.length} Tujuan Pembelajaran yang tersebar pada ${uniqEl.length} elemen (${uniqEl.join(", ")}).`;
  } else if (jenis === "ATP") {
    // Dokumen ATP: Urutan kronologis alur pembelajaran lintas semester (Ganjil -> Genap)
    judul = "ALUR TUJUAN PEMBELAJARAN (ATP)";
    headers = ["Alur", "Kode", "Materi Pokok & Rumusan Tujuan Pembelajaran", "Semester", "JP", "Progresi / SOLO"];
    const ordered = tps.filter(t => t.semester === "Ganjil").concat(tps.filter(t => t.semester !== "Ganjil"));
    const totJP = ordered.reduce((a, b) => a + Number(b.jp || 0), 0);
    rows = ordered.map((t, i) => [
      String(i + 1),
      t.kode,
      `${t.materiPokok}\n${t.rumusan}`,
      `Sem. ${t.semester}`,
      `${t.jp} JP`,
      t.solo || "Relational"
    ]);
    summaryNote = `Alur pengajaran kronologis dari konsep dasar ke kompleks selama 1 tahun (${ordered.length} tahap, total ${totJP} JP; ${jpPkn} JP/pekan).`;
  } else if (jenis === "KKTP") {
    // Dokumen KKTP: 2 Tabel (1. Standar Interval Nilai & Tindak Lanjut Sekolah, 2. Matriks Rubrik 4 Tingkat per TP)
    judul = "KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP)";
    const standar = getStandarKktp();
    const skalaRows = standar.map(s => [
      String(s.level),
      s.predikat,
      `${s.batasBawah} – ${s.batasAtas}`,
      s.statusTuntas,
      s.tindakLanjut
    ]);
    const rubrikHeaders = ["Kode", "Materi Pokok & Rumusan TP"].concat(
      standar.map(s => `${s.predikat}\n(${s.batasBawah}–${s.batasAtas})`)
    );
    const rubrikRows = tps.map(t => {
      const r = (perangkatData.kktpRubriks && perangkatData.kktpRubriks[t.id]) || {};
      return [
        t.kode,
        `${t.materiPokok}\n${t.rumusan}`,
        r.level1 || "(Belum diisi — susun di menu Kelola KKTP)",
        r.level2 || "(Belum diisi)",
        r.level3 || "(Belum diisi)",
        r.level4 || "(Belum diisi)"
      ];
    });
    const firstTuntas = standar.find(x => /^tuntas/i.test(String(x.statusTuntas || "")));
    const minTuntas = firstTuntas ? firstTuntas.batasBawah : 75;
    summaryNote = `Menggunakan pendekatan gabungan Interval Nilai (0–100) dan Rubrik 4 Tingkat sesuai Standar Sekolah (batas ketuntasan minimal ≥ ${minTuntas}).`;
    tables = [
      {
        title: "A. Skala Interval Nilai & Kriteria Tindak Lanjut (Standar Sekolah)",
        widthKey: "KKTP_SKALA",
        headers: ["Level", "Predikat", "Interval", "Status", "Keterangan & Tindak Lanjut"],
        rows: skalaRows,
        centerCols: [0, 2, 3],
        boldCols: [0, 1, 2],
        firstColTint: true,
        fontSize: 8.3
      },
      {
        title: "B. Matriks Rubrik Ketercapaian Tujuan Pembelajaran (Per TP)",
        widthKey: "KKTP_RUBRIK",
        headers: rubrikHeaders,
        rows: rubrikRows,
        centerCols: [0],
        boldCols: [0],
        firstColTint: true,
        fontSize: 7.7
      }
    ];
  } else if (jenis === "Prota") {
    judul = "PROGRAM TAHUNAN (PROTA)";
    headers = ["No", "Kode", "Materi Pokok", "Tujuan Pembelajaran", "Semester", "Alokasi JP"];
    rows = tps.map((t, i) => [String(i + 1), t.kode, t.materiPokok, t.rumusan, t.semester, String(t.jp) + " JP"]);
    const totJP = tps.reduce((a, b) => a + Number(b.jp || 0), 0);
    const efTotal = sumPekanEfektif(kls);
    rows.push(["", "", "JUMLAH TOTAL ALOKASI WAKTU SETAHUN", "", "", totJP + " JP"]);
    summaryNote = `Acuan Kalender Kelas ${kls}: ${efTotal} pekan efektif × ${jpPkn} JP/pekan = ${efTotal * jpPkn} JP. Total teralokasi: ${totJP} JP.`;
  } else {
    judul = `PROGRAM SEMESTER (PROMES) — SEMESTER ${sem.toUpperCase()}`;
    const months = buildSemesterMonths(sem, kls, mapel);
    const tpsSem = tps.filter(t => t.semester === sem);
    const grid = getPromesGridData(mapel, kls, sem);
    headers = ["Kode", "Materi Pokok", "JP"];
    months.forEach(m => m.weeks.forEach(w => headers.push(`${m.bulan.substring(0, 3)} M${w.idx}`)));
    rows = tpsSem.map(t => {
      const r = [t.kode, t.materiPokok, String(t.jp)];
      months.forEach((m, mi) => m.weeks.forEach((w, wi) => {
        if (w.locked) {
          r.push(w.defaultCode || "X");
        } else {
          const v = grid[t.id] ? grid[t.id][`${mi}_${wi}`] : "";
          r.push(v || "");
        }
      }));
      return r;
    });
    summaryNote = `Pekan Efektif Kelas ${kls} Semester ${sem}: ${sumPekanEfektif(kls, sem)} pekan (${jpPkn} JP/pekan). Kode: LBS = Libur | MPLS = Pengenalan Lingkungan Sekolah | STS = Sumatif Tengah Semester | SAS = Sumatif Akhir Semester | PSAJ = Sumatif Akhir Jenjang | UH = Sumatif Lingkup Materi | RMD = Remedial/Pengayaan | AKS = Agenda Sekolah.`;
  }

  return {
    docType: jenis,
    judul,
    mapel,
    kelas: kls,
    fase,
    semester: jenis === "Promes" ? sem : "Ganjil & Genap",
    headers,
    rows,
    tables,
    summaryNote
  };
}

function renderHtmlTableBlock(headers, rows, headerColor, docType) {
  const fSize = headers.length > 8 ? "7pt" : (docType === "KKTP" ? "7.8pt" : "8.4pt");
  const thead = `<tr>${headers.map(h => `<th style="background:${headerColor};color:#fff;padding:6px 5px;border:1px solid #D6C7E3;font-size:${fSize};white-space:pre-line;">${esc(h)}</th>`).join("")}</tr>`;
  const tbody = rows.length
    ? rows.map((r, ri) => `<tr>${r.map((c, ci) => {
        const isCode = /^(LBS|MPLS|STS|SAS|PSAJ|RMD|AKS|UH|X)$/.test(c);
        const bg = isCode ? "" : (ri % 2 === 1 ? "background:#FAF7FD;" : "");
        const cls = isCode ? `class="code-${c}"` : "";
        return `<td ${cls} style="${bg}padding:5px;border:1px solid #D6C7E3;font-size:${fSize};white-space:pre-line;${ci === 0 ? 'text-align:center;font-weight:700;' : ''}">${esc(c)}</td>`;
      }).join("")}</tr>`).join("")
    : `<tr><td colspan="${headers.length}" style="text-align:center;padding:12px;border:1px solid #D6C7E3;">${docType === "CP" ? "Silakan centang minimal satu CP pada daftar di atas." : "Belum ada data untuk ditampilkan pada mapel & kelas ini."}</td></tr>`;
  return `<table style="width:100%;border-collapse:collapse;margin-bottom:10px;"><thead>${thead}</thead><tbody>${tbody}</tbody></table>`;
}

function renderHuluPreview() {
  const p = getHuluPayload();
  const withTTD = document.getElementById("cetakTTD").checked;
  const logoSrc = APP_CFG.logoThumbUrl || "logo.png";
  const logoHtml = `<img src="${esc(logoSrc)}" alt="Logo" onerror="this.onerror=null;this.src='logo.png'" />`;
  const bulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const now = new Date();
  const tgl = `${APP_CFG.kotaTtd || 'Bekasi'}, ${bulan[now.getMonth()]} ${now.getFullYear()}`;

  let tablesHtml = "";
  if (p.tables && p.tables.length) {
    tablesHtml = p.tables.map((t, idx) =>
      `${t.title ? `<div style="font-weight:700;color:#4A1D6E;font-size:9.4pt;margin:10px 0 5px;">${esc(t.title)}</div>` : ""}` +
      renderHtmlTableBlock(t.headers, t.rows, idx === 0 ? "#4A1D6E" : "#6B3596", p.docType)
    ).join("");
  } else {
    tablesHtml = renderHtmlTableBlock(p.headers, p.rows, "#4A1D6E", p.docType);
  }

  document.getElementById("printSheet").innerHTML = `
    <div class="print-kop">
      <div>
        <h2>${esc(p.judul)}</h2>
        <div class="sub">${esc(p.mapel.toUpperCase())} — ${esc(p.fase.toUpperCase())} (KELAS ${esc(p.kelas)})</div>
        <div class="addr">${esc((APP_CFG.sekolah || 'SMAN 1 Cabangbungin').toUpperCase())} • ${esc((APP_CFG.kabupatenKota || 'KABUPATEN BEKASI').toUpperCase())}</div>
      </div>
      ${logoHtml}
    </div>
    <table style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:8.8pt;">
      <tr>
        <td style="background:#F4EFFA;border:1px solid #D6C7E3;padding:4px 7px;font-weight:700;color:#4A1D6E;width:18%;">Satuan Pendidikan</td>
        <td style="border:1px solid #D6C7E3;padding:4px 7px;width:32%;">${esc(APP_CFG.sekolah)}</td>
        <td style="background:#F4EFFA;border:1px solid #D6C7E3;padding:4px 7px;font-weight:700;color:#4A1D6E;width:18%;">Fase / Kelas</td>
        <td style="border:1px solid #D6C7E3;padding:4px 7px;width:32%;">${esc(p.fase)} / Kelas ${esc(p.kelas)}</td>
      </tr>
      <tr>
        <td style="background:#F4EFFA;border:1px solid #D6C7E3;padding:4px 7px;font-weight:700;color:#4A1D6E;">Mata Pelajaran</td>
        <td style="border:1px solid #D6C7E3;padding:4px 7px;">${esc(p.mapel)}</td>
        <td style="background:#F4EFFA;border:1px solid #D6C7E3;padding:4px 7px;font-weight:700;color:#4A1D6E;">Semester / TP</td>
        <td style="border:1px solid #D6C7E3;padding:4px 7px;">${esc(p.semester)} • ${esc(APP_CFG.tahunPelajaran)}</td>
      </tr>
      <tr>
        <td style="background:#F4EFFA;border:1px solid #D6C7E3;padding:4px 7px;font-weight:700;color:#4A1D6E;">Guru Penyusun</td>
        <td style="border:1px solid #D6C7E3;padding:4px 7px;" colspan="3">${esc(currentUser.nama)} (NIP. ${esc(currentUser.nip || '-')})</td>
      </tr>
    </table>
    ${p.summaryNote ? `<div style="background:#F4EFFA;border-left:4px solid #4A1D6E;padding:6px 10px;font-size:8.4pt;margin-bottom:10px;">${esc(p.summaryNote)}</div>` : ''}
    ${tablesHtml}
    ${withTTD ? `
      <div class="print-sig">
        <div style="width:58%;padding-left:10px;">Mengetahui,<br>Kepala ${esc(APP_CFG.sekolah)}<br><br><br><br><u><strong>${esc(APP_CFG.namaKepsek)}</strong></u><br>NIP. ${esc(APP_CFG.nipKepsek)}</div>
        <div style="width:40%;padding-left:18px;">${esc(tgl)}<br>Guru Mata Pelajaran<br><br><br><br><u><strong>${esc(currentUser.nama)}</strong></u><br>NIP. ${esc(currentUser.nip || '-')}</div>
      </div>
    ` : ''}
  `;
}

function hasHuluRows(p) {
  if (p.tables && p.tables.length) {
    return p.tables.some(t => t.rows && t.rows.length > 0);
  }
  return Boolean(p.rows && p.rows.length > 0);
}

function downloadHuluWord() {
  const p = getHuluPayload();
  if (!hasHuluRows(p)) {
    showDialog("Data Masih Kosong", `Belum ada data ${p.docType} untuk ${p.mapel} Kelas ${p.kelas}.`, "warn");
    return;
  }
  const content = document.getElementById("printSheet").innerHTML;
  const nsW3 = "http:/" + "/" + ["www", "w3", "org"].join(".") + "/TR/REC-html40";
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="${nsW3}">
    <head><meta charset="utf-8"><style>
      @page WordSection1 { size: 21.5cm 33.0cm; margin: 1.4cm 1.6cm; }
      div.WordSection1 { page: WordSection1; font-family: Arial, sans-serif; color: #1F2937; }
      table { border-collapse: collapse; width: 100%; }
      .code-LBS { background: #FEE2E2; } .code-MPLS { background: #FCE7F3; }
      .code-STS { background: #FEF3C7; } .code-SAS { background: #FDE68A; }
      .code-PSAJ { background: #FED7AA; } .code-RMD { background: #E0E7FF; }
      .code-AKS { background: #DCFCE7; } .code-UH { background: #DBEAFE; }
    </style></head><body><div class="WordSection1">${content}</div></body></html>`;
  const blob = new Blob(["\ufeff", html], { type: "application/msword" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const semSuffix = p.docType === 'Promes' && p.semester ? `_${p.semester}` : '';
  a.download = `${p.docType}_${p.mapel.replace(/\s+/g, '_')}_Kelas_${p.kelas}${semSuffix}.doc`;
  a.click();
}

async function archiveHuluToDrive() {
  hideAlert();
  const p = getHuluPayload();
  if (!hasHuluRows(p)) {
    showDialog("Data Masih Kosong", `Belum ada data ${p.docType} untuk dikirim ke Arsip Sekolah.`, "warn");
    return;
  }
  const btn = document.getElementById("btnArchiveHulu");
  btn.disabled = true; btn.textContent = "Mengirim ke Arsip Sekolah...";
  try {
    const res = await apiPost({
      action: "buildHuluDoc",
      payload: {
        docType: p.docType,
        guru: currentUser,
        meta: {
          judulDokumen: p.judul,
          mapel: p.mapel,
          kelas: p.kelas,
          fase: p.fase,
          semester: p.semester,
          materiPokok: p.judul,
          sertakanTTD: document.getElementById("cetakTTD").checked
        },
        headers: p.headers,
        rows: p.rows,
        tables: p.tables,
        summaryNote: p.summaryNote
      }
    });
    document.getElementById("huluDriveResult").innerHTML =
      `✅ Tersimpan di Arsip Sekolah (versi lama otomatis diganti): <a href="${res.docxUrl}" target="_blank">Unduh .docx</a> • <a href="${res.pdfUrl}" target="_blank">Unduh .pdf</a> • <a href="${res.editUrl}" target="_blank">Buka Google Docs</a>`;
    await loadArsip(true);
    showDialog("Tersimpan di Arsip Sekolah", `Dokumen ${p.docType} (${p.mapel} Kelas ${p.kelas}) berhasil disimpan ke Google Drive sekolah (versi lama otomatis diganti).`, "ok");
  } catch (err) {
    showDialog("Gagal Mengirim Arsip", err.message, "err");
  } finally {
    btn.disabled = false; btn.textContent = "☁️ Kirim ke Arsip Sekolah";
  }
}
