/* ============================================================================
 * File: js/cetak.js (v1.1.5)
 * Cetak & Ekspor Cover Perangkat Ajar, Lembar Pengesahan (3 Pihak) & Perangkat Hulu
 * - Desain Opsi 2 persis ilustrasi (Pita Samping Ungu–Emas + Bingkai F4)
 * - Cetak PDF bersih TANPA header/footer browser (tanggal, URL, 1/1)
 * - Ekspor Word (.doc) pakai Tabel HTML + Logo Base64 tertanam
 * - Promes otomatis F4 Landscape dengan blok TTD Guru Mapel proporsional di kanan
 * ============================================================================ */

let embeddedLogoDataUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAMAAABlApw1AAADAFBMVEXbnx+dXldjbl4eWiJcnKXUZyCl1uElX1WbXhxoWlltKy+moR2YnpyQWV7Z0RpgJDFesszl29miKCSIKzJojWhdXijSpqPZ0015Ki5iyODYrUwbxOYgkiZVzZWv41Mqlp1mKyiTU1cTM1unKi2smmGbt8coKi4fFSBzSksmbZYRaGaWa2wfk895gSkojl5vGWOeo6CZOUE1xZ+HPEJtmZe5xLhyO0PTMSb/dXXaxLxOdo2sAFoYonRyyWt7REW12S6s6+eCKjEbVzw2//9jVS7//wAcN0p+PEJ0//KJQjuthYn/AH/UucEPnJwA/3+MOUalZpWokpGkusr/AP/N9PQQPoAA/wA/xUkk2rZEP0Fzi3Nq1L+qVQC1eYCPh3/MADPDfn/MZpnFsqvAnpHYw8YAAAAEvOyrEhH6/AkIwu8CAwX5+/mOFRKtDRH3+yoMttUSp8+QCgsUFgpzBQU2NxHs6CxJRxUSiK4Tl7UpJw7o6ekUmskRdpKUJytUVRd2dy7SRyXU1y0SaIzU19WPJwv/AAANVnB/AACpp0oLN0yqVVWoqCzUOCYLKDMOR1QNSGp7PT2pGiSMiCyUlysThpa0ty0GFy2nJStqZyvKyCwRZXLV9zYoqM4rurDKycxpaBh2dRrT5uvQpivN9kjq2CpOypSuJxWXHCMOVVOTNwxSVylKSSlNAwITeqfSSBuR42vSNRzxti4qlrIrt9SZRg6JejGqZhQpiK1s1IbTuCmRNDPKmCkUJBB+fn4HJ0kzOS2rAACt6lYTmBISq+Mxw6yNJy0RNzQuRy+VlUra5C1y13iHhhqOiUemWRKudhauiSsluOcSo7pzExDPVRpJR0e2hxioqKqxx9Cytk72+UUTdXIkHAwtVkxEOxOHiIeM3XDrySvt6RoRWocXubgA//8omcqwly67wy0PNxFTVlNQZk6ONTmm6WX///+rmklQVk/p6EcOaA4UdxIUiBHU10sQSTEQVhVVAABmWhbN2uUUohQxVTArd28sd4+rqBu0trVKkj0EAAABAHRSTlP/8v7///////8nXf//XP8h///ppf////+Z//////////ud/wT//w3/Vf8JH////xAa5P+gGP9X/wL//wMH/5r/CW8PBCEBD7AGqKMC/wYCcx5VEQET/wH/B/8LDAP/IAX/BUOXYwD//v/////+/f////7///////////////T/////////Af8C//8D//////8E/v///////f////////////////////n////////////////+//7///74//8D//8D/////9H///////////////////////////////////////8B/////wr/zv8B////////////A///////////trFcqwAAOJBJREFUeNrtfQdYU9nWdgqSUEQQEUUUZSyjo06/M3N7/Xr//t5bQs4hOeckJCQhoQUIRiRIlY4CShvGAVREEKxgR7323tsUHdvo2P619yk5CUGdb7xz7zzP3TNATCBZ71597bX3lqh+4EPyZwB/BvBnAH/IkTNblfNDBrBUNWkSfPvBAnhD9fqyhGDV4h8qgA9V/06aoNswFoD8IAFszPmvf7NMp0uQ/o8/JII/HIDFOX81Y5kuIUGX8HaQaumHPzgAS1WXEP0IQZN0rEr1v7/4QQHY+BPVdW7+0deGGW/Bcz8cABvB7oz9rBARj4dOlyr951+qVD/Z+IMAsBRc13szliUI9KOhfVsa9FNwbEsX/4kDWIzID5qxAZkfr6FLaPpsbNBvVKqvl176UwWQuxiFDfN+9O5I8lkIhRv+emwQZtKbf3oANqKpV733+qTtIDw6P9QjVdAlrEqNfD0IseC1pb/7EwKwcWkufA96PTK1KcEf+R4c8GITwjDvVenDdweQ+zWON4OCI1OXPZd4D4iEwtTPfv76T9EfX8/9IwNYimLNeUHBk7YXcoLiLTYJutExTMIYli794wHIQVp7HYhvSuAlR+eXYp1OzBod/z019d3XryMMX/xRAOQC9+cFR25vEgjUeVEoTLZfheZ+K3V7ZDDow5u53zuA3E1I7qc3Jej8kQhDr9eKh14vYoNOJ/BBBxgmgW197XsGAEHBbyelimdbx1GOCM9uWbPu8GGJRNIjYUf94X37lGtasjEOwR4JaFInjVPl5H6fADapZgP5Oh/BQMS37N0n6Wk8r6E0IwZlqqg/vG5NNrBjBM+2B8+GN/3eALymGjfeR7ox8etCwkzelF8NCQnJ5AHgl86HPT0MIPQiG6VFPyNnq3K/LwCvqYK13uTrtdlrDveYWEJLdwskl5MwrKXocYgxLf08h8N0TrKuBWPQ8XoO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";

function preloadLogoBase64() {
  if (embeddedLogoDataUrl) return;
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = img.naturalWidth || 192;
        c.height = img.naturalHeight || 192;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0);
        embeddedLogoDataUrl = c.toDataURL("image/png");
      } catch (e) {}
    };
    img.src = "logo.png";
  } catch (e) {}
}

window.addEventListener("DOMContentLoaded", preloadLogoBase64);

function updatePrintPageOrientation_(isLandscape) {
  let st = document.getElementById("dynamicPrintPage");
  if (!st) {
    st = document.createElement("style");
    st.id = "dynamicPrintPage";
    document.head.appendChild(st);
  }
  // margin: 0 otomatis menghilangkan header/footer bawaan Chrome (tanggal, judul, URL, 1/1)
  st.textContent = isLandscape
    ? "@page { size: 330mm 215mm; margin: 0; }"
    : "@page { size: 215mm 330mm; margin: 0; }";
}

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
            <strong style="color:var(--primary);">${esc(cleanElemenLabel_(c.elemen))}</strong>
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

function cleanElemenLabel_(elStr) {
  return String(elStr || "Umum").replace(/:\s*$/, "").trim() || "Umum";
}

function getHuluPayload() {
  const jenis = document.getElementById("cetakJenis").value;
  const mapel = document.getElementById("cetakMapel").value || (getTeacherMapels()[0] || "Mata Pelajaran");
  const kls = document.getElementById("cetakKelas").value || "XII";
  const sem = document.getElementById("cetakSem").value;
  const fase = kls === "X" ? "Fase E" : "Fase F";
  const tps = getTpsForPair(mapel, kls);
  const jpPkn = getJpForPair(mapel, kls);

  let judul = "", headers = [], rows = [], tables = [], summaryNote = "", semLabel = "Ganjil & Genap";

  if (jenis === "Cover" || jenis === "Pengesahan") {
    judul = jenis === "Cover" ? "COVER PERANGKAT AJAR" : "LEMBAR PENGESAHAN";
    return {
      docType: jenis,
      judul,
      mapel,
      kelas: kls,
      fase,
      semester: "Ganjil & Genap",
      headers: [],
      rows: [],
      tables: [],
      summaryNote: ""
    };
  }

  if (jenis === "CP") {
    judul = "CAPAIAN PEMBELAJARAN (CP)";
    headers = ["No", "Elemen", "Fase / Kelas", "Rumusan Capaian Pembelajaran"];
    const visibleCps = getFilteredCetakCPs();
    const chosenCps = visibleCps.filter(c => selectedCetakCPIds.has(c.id));
    rows = chosenCps.map((c, i) => [String(i + 1), cleanElemenLabel_(c.elemen), c.faseKelas, c.teksCP]);
    if (chosenCps.length) {
      const uniqSems = Array.from(new Set(chosenCps.map(c => (c.semester || "").trim()).filter(Boolean)));
      if (uniqSems.length === 1 && (uniqSems[0] === "Ganjil" || uniqSems[0] === "Genap")) {
        semLabel = uniqSems[0];
      }
      const elNames = chosenCps.map(c => cleanElemenLabel_(c.elemen));
      summaryNote = `Memuat ${chosenCps.length} rumusan Capaian Pembelajaran terpilih (${elNames.join(", ")}).`;
    }
  } else if (jenis === "TP") {
    judul = "DAFTAR TUJUAN PEMBELAJARAN (TP)";
    headers = ["No", "Elemen CP", "Kode TP", "Lingkup Materi", "Rumusan Tujuan Pembelajaran", "Level SOLO"];
    const byElemen = tps.slice().sort((a, b) => cleanElemenLabel_(a.elemen).localeCompare(cleanElemenLabel_(b.elemen)));
    const uniqEl = Array.from(new Set(byElemen.map(t => cleanElemenLabel_(t.elemen))));
    rows = byElemen.map((t, i) => [
      String(i + 1),
      cleanElemenLabel_(t.elemen),
      t.kode,
      t.materiPokok,
      t.rumusan,
      t.solo || "Relational"
    ]);
    summaryNote = `Penjabaran Capaian Pembelajaran menjadi ${byElemen.length} Tujuan Pembelajaran yang tersebar pada ${uniqEl.length} elemen (${uniqEl.join(", ")}).`;
  } else if (jenis === "ATP") {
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
    semLabel = sem;
    const months = buildSemesterMonths(sem, kls, mapel);
    const tpsSem = tps.filter(t => t.semester === sem);
    const grid = getPromesGridData(mapel, kls, sem);
    headers = ["Kode", "Materi Pokok", "JP"];
    months.forEach(m => m.weeks.forEach(w => headers.push(`${m.bulan.substring(0, 3)}\nM${w.idx}`)));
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
    semester: semLabel,
    headers,
    rows,
    tables,
    summaryNote
  };
}

function getLogoSrcForExport() {
  return embeddedLogoDataUrl || APP_CFG.logoThumbUrl || "logo.png";
}

function getTanggalPengesahan_() {
  const bulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const now = new Date();
  return `${APP_CFG.kotaTtd || 'Bekasi'}, ${bulan[now.getMonth()]} ${now.getFullYear()}`;
}

function getDynamicCoverSizes_(mapelText, guruNama) {
  const mLen = String(mapelText || "").trim().length;
  const nLen = String(guruNama || "").trim().length;
  let titlePt = 27;
  if (mLen > 48) titlePt = 19;
  else if (mLen > 36) titlePt = 22;
  else if (mLen > 24) titlePt = 25;

  let namePt = 17.5, lblPt = 14, nipPt = 13.5, subPt = 14;
  if (nLen > 44) {
    namePt = 13; lblPt = 12.5; nipPt = 12; subPt = 12.5;
  } else if (nLen > 32) {
    namePt = 14.5; lblPt = 13; nipPt = 12.5; subPt = 13;
  } else if (nLen > 22) {
    namePt = 16; lblPt = 13.5; nipPt = 13; subPt = 13.5;
  }
  return { titlePt, namePt, lblPt, nipPt, subPt };
}

function getDynamicSigFontPt_(namaLeft, namaRight, basePt) {
  const longest = Math.max(String(namaLeft || "").length, String(namaRight || "").length);
  if (longest > 44) return Math.max(8.4, basePt - 1.4);
  if (longest > 34) return Math.max(8.8, basePt - 0.8);
  return basePt;
}

function buildDynamicSigHtml_(forWord, isPengesahan) {
  const schoolName = APP_CFG.sekolah || "SMAN 1 Cabangbungin";
  const kepsek = APP_CFG.namaKepsek || "-";
  const nipKepsek = APP_CFG.nipKepsek || "-";
  const guruNama = currentUser.nama || "-";
  const nipGuru = currentUser.nip || "-";
  const tgl = getTanggalPengesahan_();
  const basePt = isPengesahan ? 10.5 : 9.6;
  const fPt = getDynamicSigFontPt_(kepsek, guruNama, basePt);

  if (forWord) {
    // Tabel 2 kolom + nested table align="right" auto-width agar karakter terakhir baris terpanjang TTD Guru rata persis tepi kanan tabel di MS Word
    const longRight = Math.max(tgl.length, 19, guruNama.length, ("NIP. " + nipGuru).length);
    const wrapStyle = longRight > 36 ? "white-space:normal;" : "white-space:nowrap;";
    const topMt = isPengesahan ? "14px" : "22px";
    return `
      <table style="width:100%;border-collapse:collapse;border:none;margin-top:${topMt};font-size:${fPt}pt;line-height:1.48;">
        <tr>
          <td style="width:50%;border:none;padding:0 8px 0 0;vertical-align:top;text-align:left;">
            Mengetahui,<br>Kepala ${esc(schoolName)}<br><br><br><br>
            <u><strong>${esc(kepsek)}</strong></u><br>
            NIP. ${esc(nipKepsek)}
          </td>
          <td style="width:50%;border:none;padding:0;vertical-align:top;text-align:right;">
            <table align="right" style="width:auto;border-collapse:collapse;border:none;font-size:${fPt}pt;line-height:1.48;">
              <tr>
                <td style="border:none;padding:0;text-align:left;${wrapStyle}">
                  ${esc(tgl)}<br>Guru Mata Pelajaran<br><br><br><br>
                  <u><strong>${esc(guruNama)}</strong></u><br>
                  NIP. ${esc(nipGuru)}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    `;
  }

  const extraCls = isPengesahan ? " is-pengesahan" : "";
  return `
    <div class="sig-row-dynamic${extraCls}" style="font-size:${fPt}pt;">
      <div class="sig-col-left">
        Mengetahui,<br>Kepala ${esc(schoolName)}
        <div class="sig-gap"></div>
        <u><strong>${esc(kepsek)}</strong></u><br>
        NIP. ${esc(nipKepsek)}
      </div>
      <div class="sig-col-right">
        ${esc(tgl)}<br>Guru Mata Pelajaran
        <div class="sig-gap"></div>
        <u><strong>${esc(guruNama)}</strong></u><br>
        NIP. ${esc(nipGuru)}
      </div>
    </div>
  `;
}

function renderCoverHtml_(p, forWord) {
  const imgSrc = forWord ? getLogoSrcForExport() : "logo.png";
  const schoolName = APP_CFG.sekolah || "SMAN 1 Cabangbungin";
  const kabKota = APP_CFG.kabupatenKota || "Kabupaten Bekasi";
  const tp = APP_CFG.tahunPelajaran || "2026/2027";
  const guruNama = currentUser.nama || "-";
  const nipGuru = currentUser.nip || "-";
  const sz = getDynamicCoverSizes_(p.mapel, guruNama);

  if (forWord) {
    return `
      <table style="width:100%;border-collapse:collapse;border:2pt solid #2E1049;">
        <tr>
          <td rowspan="3" style="width:18mm;height:29.5cm;background:#4A1D6E;border-right:3pt solid #B8860B;padding:0;">&nbsp;</td>
          <td style="height:11.5cm;padding:18mm 17mm 4mm 17mm;vertical-align:top;font-family:Arial,sans-serif;color:#1F2937;border:none;">
            <img src="${esc(imgSrc)}" width="108" height="108" alt="Logo" style="display:block;margin-bottom:16px;" />
            <div style="font-size:12pt;font-weight:bold;color:#2E1049;letter-spacing:0.8px;line-height:1.45;">PERANGKAT AJAR<br>KURIKULUM MERDEKA</div>
            <div style="font-size:${sz.titlePt}pt;font-weight:bold;color:#4A1D6E;margin:24px 0 0;padding-bottom:12px;border-bottom:2.5pt solid #B8860B;line-height:1.15;">${esc(p.mapel.toUpperCase())}</div>
          </td>
        </tr>
        <tr>
          <td style="height:12.5cm;padding:6mm 14mm;vertical-align:middle;text-align:center;font-family:Arial,sans-serif;line-height:1.58;color:#1F2937;border:none;">
            <div style="font-size:${sz.lblPt}pt;color:#374151;margin-bottom:4px;">Disusun oleh:</div>
            <div style="font-size:${sz.namePt}pt;font-weight:bold;color:#1F2937;line-height:1.3;">${esc(guruNama)}</div>
            <div style="font-size:${sz.nipPt}pt;margin-top:3px;">NIP. ${esc(nipGuru)}</div>
            <div style="font-size:${sz.subPt}pt;margin-top:20px;line-height:1.55;">Kelas ${esc(p.kelas)} (${esc(p.fase)})<br>Tahun Pelajaran ${esc(tp)}</div>
          </td>
        </tr>
        <tr>
          <td style="height:5.2cm;padding:4mm 17mm 16mm 17mm;vertical-align:bottom;font-family:Arial,sans-serif;font-size:13pt;font-weight:bold;color:#2E1049;line-height:1.45;border:none;">
            ${esc(schoolName.toUpperCase())}<br>${esc(kabKota.toUpperCase())}
          </td>
        </tr>
      </table>
    `;
  }

  return `
    <div class="opsi2-page">
      <table class="opsi2-frame-tbl">
        <tr>
          <td class="opsi2-stripe-td" rowspan="3">&nbsp;</td>
          <td class="opsi2-top-td">
            <img class="cover-logo" src="${esc(imgSrc)}" alt="Logo ${esc(schoolName)}" onerror="this.style.display='none'" />
            <div class="cover-kicker">PERANGKAT AJAR<br>KURIKULUM MERDEKA</div>
            <h2 class="cover-title" style="font-size:${sz.titlePt}pt;">${esc(p.mapel)}</h2>
          </td>
        </tr>
        <tr>
          <td class="opsi2-mid-td">
            <div class="cover-middle">
              <div class="cover-middle-lbl" style="font-size:${sz.lblPt}pt;">Disusun oleh:</div>
              <div class="cover-middle-name" style="font-size:${sz.namePt}pt;">${esc(guruNama)}</div>
              <div class="cover-middle-nip" style="font-size:${sz.nipPt}pt;">NIP. ${esc(nipGuru)}</div>
              <div class="cover-middle-sub" style="font-size:${sz.subPt}pt;">
                Kelas ${esc(p.kelas)} (${esc(p.fase)})<br>
                Tahun Pelajaran ${esc(tp)}
              </div>
            </div>
          </td>
        </tr>
        <tr>
          <td class="opsi2-bot-td">
            <div class="cover-footer">${esc(schoolName.toUpperCase())}<br>${esc(kabKota.toUpperCase())}</div>
          </td>
        </tr>
      </table>
    </div>
  `;
}

function renderPengesahanHtml_(p, forWord) {
  const schoolName = APP_CFG.sekolah || "SMAN 1 Cabangbungin";
  const tp = APP_CFG.tahunPelajaran || "2026/2027";
  const nipGuru = currentUser.nip || "-";
  const namaPengawas = String(APP_CFG.namaPengawas || "").trim();
  const nipPengawas = String(APP_CFG.nipPengawas || "").trim();
  const pengawasWeb1 = namaPengawas
    ? `<u><strong>${esc(namaPengawas)}</strong></u>`
    : `<span class="sig-blank-name">&nbsp;</span>`;
  const pengawasWeb2 = nipPengawas
    ? `NIP. ${esc(nipPengawas)}`
    : `NIP. <span class="sig-blank-nip">&nbsp;</span>`;
  const pengawasWord1 = namaPengawas
    ? `<u><strong>${esc(namaPengawas)}</strong></u>`
    : `<u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u>`;
  const pengawasWord2 = nipPengawas
    ? `NIP. ${esc(nipPengawas)}`
    : `NIP. ______________________________`;
  const statement = `Perangkat Ajar ini telah diperiksa dan disahkan untuk digunakan dalam pelaksanaan pembelajaran mata pelajaran <strong>${esc(p.mapel)}</strong> Kelas <strong>${esc(p.kelas)}</strong> (${esc(p.fase)}) pada <strong>${esc(schoolName)}</strong>.`;

  if (forWord) {
    return `
      <table style="width:100%;border-collapse:collapse;border:2pt solid #2E1049;">
        <tr>
          <td style="width:18mm;height:29.5cm;background:#4A1D6E;border-right:3pt solid #B8860B;padding:0;">&nbsp;</td>
          <td style="padding:18mm 17mm 16mm 17mm;vertical-align:top;font-family:Arial,sans-serif;color:#1F2937;">
            <div style="font-size:20pt;font-weight:bold;color:#4A1D6E;padding-bottom:9px;border-bottom:2.5pt solid #B8860B;margin-bottom:16px;">LEMBAR PENGESAHAN</div>
            <p style="font-size:10.8pt;line-height:1.6;margin:10px 0 22px;text-align:justify;">${statement}</p>
            <table style="width:100%;border-collapse:collapse;font-size:10.3pt;margin-bottom:34px;">
              <tr><td style="width:31%;background:#F4EFFA;font-weight:bold;color:#4A1D6E;border:1pt solid #4A1D6E;padding:8px 11px;">Satuan Pendidikan</td><td style="border:1pt solid #4A1D6E;padding:8px 11px;">${esc(schoolName)}</td></tr>
              <tr><td style="background:#F4EFFA;font-weight:bold;color:#4A1D6E;border:1pt solid #4A1D6E;padding:8px 11px;">Mata Pelajaran</td><td style="border:1pt solid #4A1D6E;padding:8px 11px;">${esc(p.mapel)}</td></tr>
              <tr><td style="background:#F4EFFA;font-weight:bold;color:#4A1D6E;border:1pt solid #4A1D6E;padding:8px 11px;">Fase / Kelas</td><td style="border:1pt solid #4A1D6E;padding:8px 11px;">${esc(p.fase)} / Kelas ${esc(p.kelas)}</td></tr>
              <tr><td style="background:#F4EFFA;font-weight:bold;color:#4A1D6E;border:1pt solid #4A1D6E;padding:8px 11px;">Tahun Pelajaran</td><td style="border:1pt solid #4A1D6E;padding:8px 11px;">${esc(tp)}</td></tr>
              <tr><td style="background:#F4EFFA;font-weight:bold;color:#4A1D6E;border:1pt solid #4A1D6E;padding:8px 11px;">Guru Penyusun</td><td style="border:1pt solid #4A1D6E;padding:8px 11px;">${esc(currentUser.nama)}</td></tr>
              <tr><td style="background:#F4EFFA;font-weight:bold;color:#4A1D6E;border:1pt solid #4A1D6E;padding:8px 11px;">NIP</td><td style="border:1pt solid #4A1D6E;padding:8px 11px;">${esc(nipGuru)}</td></tr>
            </table>
            ${buildDynamicSigHtml_(true, true)}
            <table style="width:100%;border-collapse:collapse;border:none;font-size:10.3pt;margin-top:42px;line-height:1.48;">
              <tr>
                <td style="border:none;text-align:center;padding:0;">Mengesahkan,<br>Pengawas Sekolah<br><br><br><br>${pengawasWord1}<br>${pengawasWord2}</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    `;
  }

  return `
    <div class="opsi2-page">
      <table class="opsi2-frame-tbl">
        <tr>
          <td class="opsi2-stripe-td">&nbsp;</td>
          <td class="opsi2-full-td">
            <h2 class="pengesahan-title">LEMBAR PENGESAHAN</h2>
            <p class="pengesahan-statement">${statement}</p>
            <table class="pengesahan-tbl">
              <tr><td class="pk">Satuan Pendidikan</td><td class="pv">${esc(schoolName)}</td></tr>
              <tr><td class="pk">Mata Pelajaran</td><td class="pv">${esc(p.mapel)}</td></tr>
              <tr><td class="pk">Fase / Kelas</td><td class="pv">${esc(p.fase)} / Kelas ${esc(p.kelas)}</td></tr>
              <tr><td class="pk">Tahun Pelajaran</td><td class="pv">${esc(tp)}</td></tr>
              <tr><td class="pk">Guru Penyusun</td><td class="pv">${esc(currentUser.nama)}</td></tr>
              <tr><td class="pk">NIP</td><td class="pv">${esc(nipGuru)}</td></tr>
            </table>
            ${buildDynamicSigHtml_(false, true)}
            <div class="pengesahan-pengawas">
              Mengesahkan,<br>Pengawas Sekolah
              <div class="sig-gap"></div>
              ${pengawasWeb1}<br>${pengawasWeb2}
            </div>
          </td>
        </tr>
      </table>
    </div>
  `;
}

function renderHtmlTableBlock(headers, rows, headerColor, docType) {
  const isPromes = (docType === "Promes");
  const fSize = isPromes ? "7pt" : (headers.length > 8 ? "7.2pt" : (docType === "KKTP" ? "7.8pt" : "8.4pt"));
  const codeColors = {
    LBS: "background:#FEE2E2;color:#991B1B;font-weight:700;",
    MPLS: "background:#FCE7F3;color:#9D174D;font-weight:700;",
    STS: "background:#FEF3C7;color:#92400E;font-weight:700;",
    SAS: "background:#FDE68A;color:#78350F;font-weight:700;",
    PSAJ: "background:#FED7AA;color:#9A3412;font-weight:700;",
    RMD: "background:#E0E7FF;color:#3730A3;font-weight:700;",
    AKS: "background:#DCFCE7;color:#166534;font-weight:700;",
    UH: "background:#DBEAFE;color:#1E40AF;font-weight:700;",
    X: "background:#E5E7EB;color:#374151;font-weight:700;"
  };
  const getColWidth = (ci) => {
    if (!isPromes) return "";
    if (ci === 0) return "width:4.5%;";
    if (ci === 1) return "width:21%;";
    if (ci === 2) return "width:3.5%;";
    const wkCols = Math.max(1, headers.length - 3);
    return `width:${(71 / wkCols).toFixed(2)}%;`;
  };
  const thPad = isPromes ? "5px 2px" : "6px 4px";
  const tdPad = isPromes ? "4px 2px" : "4px 5px";

  const thead = `<tr>${headers.map((h, ci) => `<th style="${getColWidth(ci)}background:${headerColor};color:#fff;padding:${thPad};border:1px solid #D6C7E3;font-size:${fSize};text-align:${isPromes && ci !== 1 ? 'center' : 'left'};white-space:pre-line;">${esc(h)}</th>`).join("")}</tr>`;
  const tbody = rows.length
    ? rows.map((r, ri) => `<tr>${r.map((c, ci) => {
        const isCode = Object.prototype.hasOwnProperty.call(codeColors, c);
        const isPromesNum = (isPromes && ci >= 3 && /^\d+$/.test(c));
        const bg = isCode ? codeColors[c] : (isPromesNum ? "background:#EADFF7;color:#4A1D6E;font-weight:700;" : (ri % 2 === 1 ? "background:#FAF7FD;" : ""));
        const cls = isCode ? `class="code-${c}"` : "";
        const align = (ci === 0 || (isPromes && ci >= 2)) ? "text-align:center;" : "";
        const weight = ci === 0 ? "font-weight:700;" : "";
        return `<td ${cls} style="${getColWidth(ci)}${bg}padding:${tdPad};border:1px solid #D6C7E3;font-size:${fSize};white-space:pre-line;${align}${weight}">${esc(c)}</td>`;
      }).join("")}</tr>`).join("")
    : `<tr><td colspan="${headers.length}" style="text-align:center;padding:12px;border:1px solid #D6C7E3;">${docType === "CP" ? "Silakan centang minimal satu CP pada daftar di atas." : "Belum ada data untuk ditampilkan pada mapel & kelas ini."}</td></tr>`;
  return `<table style="width:100%;border-collapse:collapse;margin-bottom:10px;"><thead>${thead}</thead><tbody>${tbody}</tbody></table>`;
}

function buildWordBodyHtml_(p) {
  if (p.docType === "Cover") return renderCoverHtml_(p, true);
  if (p.docType === "Pengesahan") return renderPengesahanHtml_(p, true);

  const withTTD = document.getElementById("cetakTTD").checked;
  const isLandscape = (p.docType === "Promes");
  const imgSrc = getLogoSrcForExport();
  const schoolName = APP_CFG.sekolah || "SMAN 1 Cabangbungin";
  const kabKota = APP_CFG.kabupatenKota || "Kabupaten Bekasi";

  let tablesHtml = "";
  if (p.tables && p.tables.length) {
    tablesHtml = p.tables.map((t, idx) =>
      `${t.title ? `<div style="font-weight:bold;color:#4A1D6E;font-size:9.4pt;margin:10px 0 5px;">${esc(t.title)}</div>` : ""}` +
      renderHtmlTableBlock(t.headers, t.rows, idx === 0 ? "#4A1D6E" : "#6B3596", p.docType)
    ).join("");
  } else {
    tablesHtml = renderHtmlTableBlock(p.headers, p.rows, "#4A1D6E", p.docType);
  }

  const noteHtml = p.summaryNote
    ? `<table style="width:100%;border-collapse:collapse;margin-bottom:10px;"><tr><td style="background:#F4EFFA;border-left:3pt solid #4A1D6E;border-top:none;border-right:none;border-bottom:none;padding:6px 10px;font-size:8.4pt;">${esc(p.summaryNote)}</td></tr></table>`
    : "";

  const sigHtml = withTTD ? buildDynamicSigHtml_(true, false) : "";

  return `
    <table style="width:100%;border-collapse:collapse;border-bottom:2pt solid #4A1D6E;margin-bottom:10px;">
      <tr>
        <td style="border:none;padding:0 0 8px;vertical-align:middle;">
          <div style="font-size:14pt;font-weight:bold;color:#4A1D6E;">${esc(p.judul)}</div>
          <div style="font-size:9.5pt;font-weight:bold;color:#B8860B;margin-top:2px;">${esc(p.mapel.toUpperCase())} — ${esc(p.fase.toUpperCase())} (KELAS ${esc(p.kelas)})</div>
          <div style="font-size:8.5pt;color:#5B5268;margin-top:2px;">${esc(schoolName.toUpperCase())} • ${esc(kabKota.toUpperCase())}</div>
        </td>
        <td style="width:74px;border:none;padding:0 0 8px;text-align:right;vertical-align:middle;">
          <img src="${esc(imgSrc)}" width="62" height="62" alt="Logo" />
        </td>
      </tr>
    </table>
    <table style="width:100%;border-collapse:collapse;margin-bottom:10px;font-size:8.8pt;">
      <tr>
        <td style="background:#F4EFFA;border:1pt solid #D6C7E3;padding:4px 7px;font-weight:bold;color:#4A1D6E;width:18%;">Satuan Pendidikan</td>
        <td style="border:1pt solid #D6C7E3;padding:4px 7px;width:32%;">${esc(schoolName)}</td>
        <td style="background:#F4EFFA;border:1pt solid #D6C7E3;padding:4px 7px;font-weight:bold;color:#4A1D6E;width:18%;">Fase / Kelas</td>
        <td style="border:1pt solid #D6C7E3;padding:4px 7px;width:32%;">${esc(p.fase)} / Kelas ${esc(p.kelas)}</td>
      </tr>
      <tr>
        <td style="background:#F4EFFA;border:1pt solid #D6C7E3;padding:4px 7px;font-weight:bold;color:#4A1D6E;">Mata Pelajaran</td>
        <td style="border:1pt solid #D6C7E3;padding:4px 7px;">${esc(p.mapel)}</td>
        <td style="background:#F4EFFA;border:1pt solid #D6C7E3;padding:4px 7px;font-weight:bold;color:#4A1D6E;">Semester / TP</td>
        <td style="border:1pt solid #D6C7E3;padding:4px 7px;">${esc(p.semester)} • ${esc(APP_CFG.tahunPelajaran)}</td>
      </tr>
      <tr>
        <td style="background:#F4EFFA;border:1pt solid #D6C7E3;padding:4px 7px;font-weight:bold;color:#4A1D6E;">Guru Penyusun</td>
        <td style="border:1pt solid #D6C7E3;padding:4px 7px;" colspan="3">${esc(currentUser.nama)} (NIP. ${esc(currentUser.nip || '-')})</td>
      </tr>
    </table>
    ${noteHtml}
    ${tablesHtml}
    ${sigHtml}
  `;
}

function renderHuluPreview() {
  const p = getHuluPayload();
  const sheet = document.getElementById("printSheet");
  const isLandscape = (p.docType === "Promes");
  const isFullSheet = (p.docType === "Cover" || p.docType === "Pengesahan");
  updatePrintPageOrientation_(isLandscape);
  sheet.classList.toggle("is-landscape", isLandscape);
  sheet.classList.toggle("is-fullsheet", isFullSheet);

  const semSel = document.getElementById("cetakSem");
  if (semSel) semSel.disabled = !isLandscape;
  const ttdChk = document.getElementById("cetakTTD");
  if (ttdChk) ttdChk.disabled = isFullSheet;

  if (p.docType === "Cover") {
    sheet.innerHTML = renderCoverHtml_(p, false);
    return;
  }
  if (p.docType === "Pengesahan") {
    sheet.innerHTML = renderPengesahanHtml_(p, false);
    return;
  }

  const withTTD = document.getElementById("cetakTTD").checked;
  const logoHtml = `<img src="logo.png" alt="Logo" onerror="this.style.display='none'" />`;

  let tablesHtml = "";
  if (p.tables && p.tables.length) {
    tablesHtml = p.tables.map((t, idx) =>
      `${t.title ? `<div style="font-weight:700;color:#4A1D6E;font-size:9.4pt;margin:10px 0 5px;">${esc(t.title)}</div>` : ""}` +
      renderHtmlTableBlock(t.headers, t.rows, idx === 0 ? "#4A1D6E" : "#6B3596", p.docType)
    ).join("");
  } else {
    tablesHtml = renderHtmlTableBlock(p.headers, p.rows, "#4A1D6E", p.docType);
  }

  const innerDocHtml = `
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
    ${withTTD ? buildDynamicSigHtml_(false, false) : ''}
  `;

  // Bungkus dengan .print-margin-tbl agar saat cetak (@page margin:0) setiap halaman tetap punya margin kertas rapi tanpa header/footer browser
  sheet.innerHTML = `
    <table class="print-margin-tbl">
      <thead><tr><td class="pm-top"></td></tr></thead>
      <tbody><tr><td class="pm-body">${innerDocHtml}</td></tr></tbody>
      <tfoot><tr><td class="pm-bot"></td></tr></tfoot>
    </table>
  `;
}

function hasHuluRows(p) {
  if (p.docType === "Cover" || p.docType === "Pengesahan") return true;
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
  const isLandscape = (p.docType === "Promes");
  const isFullSheet = (p.docType === "Cover" || p.docType === "Pengesahan");
  const pageCss = isLandscape
    ? "@page WordSection1 { size: 33.0cm 21.5cm; mso-page-orientation: landscape; margin: 1.0cm 1.2cm; }"
    : (isFullSheet
      ? "@page WordSection1 { size: 21.5cm 33.0cm; mso-page-orientation: portrait; margin: 0.9cm 0.9cm; }"
      : "@page WordSection1 { size: 21.5cm 33.0cm; mso-page-orientation: portrait; margin: 1.4cm 1.6cm; }");
  const content = buildWordBodyHtml_(p);
  const nsW3 = "http:/" + "/" + ["www", "w3", "org"].join(".") + "/TR/REC-html40";
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="${nsW3}">
    <head><meta charset="utf-8"><style>
      ${pageCss}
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
  if (p.docType === "Cover" || p.docType === "Pengesahan") {
    showDialog("Gunakan Cetak / Unduh Word", `Untuk ${p.judul}, silakan langsung gunakan tombol '🖨️ Cetak / Simpan PDF (F4)' atau '📄 Unduh Word (.doc F4)'.`, "info");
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
