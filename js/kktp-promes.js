/* ============================================================================
 * File: js/kktp-promes.js (v1.1)
 * 1. Kelola KKTP (Skala Interval Dinamis Sekolah + Rubrik 4 Tingkat per TP + AI)
 * 2. Program Tahunan (Prota) — Kalkulator Kuota JP per (Mapel + Kelas)
 * 3. Program Semester (Promes) — Grid Pekan Terkunci per (Mapel + Kelas + Sem)
 * ============================================================================ */

// ============================================================================
// 1. KELOLA KKTP
// ============================================================================
function onKktpMapelChange() {
  const mapel = document.getElementById("kktpMapel").value;
  populateKelasSelect("kktpKelas", mapel);
  renderKktpView();
}

function renderKktpView() {
  const standar = getStandarKktp();
  document.getElementById("kktpStandarBody").innerHTML = standar.map(s => {
    const isTuntas = /^tuntas/i.test(String(s.statusTuntas || ""));
    return `
      <tr>
        <td style="text-align:center;"><strong>${esc(s.level)}</strong></td>
        <td><strong style="color:var(--primary);">${esc(s.predikat)}</strong></td>
        <td style="text-align:center;"><strong>${s.batasBawah} – ${s.batasAtas}</strong></td>
        <td style="text-align:center;"><span class="badge ${isTuntas ? 'badge-ok' : 'badge-err'}">${esc(s.statusTuntas)}</span></td>
        <td>${esc(s.tindakLanjut)}</td>
      </tr>
    `;
  }).join("");

  const mapel = document.getElementById("kktpMapel").value;
  const kls = document.getElementById("kktpKelas").value;
  const tps = getTpsForPair(mapel, kls);
  const wrap = document.getElementById("kktpRubrikWrap");

  if (!tps.length) {
    wrap.innerHTML = `<p class="helper">Belum ada TP untuk <strong>${esc(mapel || '-')} Kelas ${esc(kls)}</strong>. Susun TP terlebih dahulu di menu <strong>Kelola TP & Olah ATP</strong>.</p>`;
    return;
  }

  const hdrLevels = standar.map(s => `<th>${esc(s.predikat)}<br><span style="font-weight:400;font-size:0.72rem;">(${s.batasBawah}–${s.batasAtas})</span></th>`).join("");
  const rowsHtml = tps.map(t => {
    const rub = (perangkatData.kktpRubriks && perangkatData.kktpRubriks[t.id]) || {};
    return `
      <tr>
        <td style="text-align:center;width:54px;"><strong>${esc(t.kode)}</strong></td>
        <td style="min-width:170px;">
          <strong style="color:var(--primary);">${esc(t.materiPokok)}</strong>
          <div class="helper">${esc(t.rumusan)}</div>
        </td>
        <td><textarea class="kktp-ta" placeholder="Capaian ${esc(standar[0]?.predikat || 'Level 1')}..." onchange="updateKktpCell('${esc(t.id)}','level1',this.value)">${esc(rub.level1 || '')}</textarea></td>
        <td><textarea class="kktp-ta" placeholder="Capaian ${esc(standar[1]?.predikat || 'Level 2')}..." onchange="updateKktpCell('${esc(t.id)}','level2',this.value)">${esc(rub.level2 || '')}</textarea></td>
        <td><textarea class="kktp-ta" placeholder="Capaian ${esc(standar[2]?.predikat || 'Level 3')}..." onchange="updateKktpCell('${esc(t.id)}','level3',this.value)">${esc(rub.level3 || '')}</textarea></td>
        <td><textarea class="kktp-ta" placeholder="Capaian ${esc(standar[3]?.predikat || 'Level 4')}..." onchange="updateKktpCell('${esc(t.id)}','level4',this.value)">${esc(rub.level4 || '')}</textarea></td>
      </tr>
    `;
  }).join("");

  wrap.innerHTML = `
    <table class="data-tbl">
      <thead>
        <tr>
          <th style="width:54px;text-align:center;">Kode</th>
          <th>Materi Pokok & Tujuan Pembelajaran (TP)</th>
          ${hdrLevels}
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;
}

function updateKktpCell(tpId, levelKey, val) {
  if (!perangkatData.kktpRubriks || typeof perangkatData.kktpRubriks !== "object") {
    perangkatData.kktpRubriks = {};
  }
  if (!perangkatData.kktpRubriks[tpId]) perangkatData.kktpRubriks[tpId] = {};
  perangkatData.kktpRubriks[tpId][levelKey] = String(val || "").trim();
}

async function aiGenerateKKTP() {
  hideAlert();
  const mapel = document.getElementById("kktpMapel").value;
  const kls = document.getElementById("kktpKelas").value;
  const tps = getTpsForPair(mapel, kls);
  if (!tps.length) {
    showDialog("Belum Ada TP", `Belum ada TP untuk ${mapel} Kelas ${kls}. Susun TP terlebih dahulu di menu Kelola TP & Olah ATP.`, "warn");
    return;
  }

  const btn = document.getElementById("btnAiKktp");
  btn.disabled = true; btn.textContent = "Menyusun Rubrik KKTP...";
  try {
    const res = await apiPost({
      action: "aiGenerateKKTP",
      guru: currentUser,
      payload: {
        mapel: mapel,
        kelas: kls,
        tps: tps.map(t => ({ id: t.id, kode: t.kode, materiPokok: t.materiPokok, rumusan: t.rumusan })),
        standarKktp: getStandarKktp()
      }
    });
    const items = (res && Array.isArray(res.items)) ? res.items : [];
    if (!items.length) throw new Error("AI tidak mengembalikan rubrik KKTP.");
    if (!perangkatData.kktpRubriks) perangkatData.kktpRubriks = {};

    items.forEach((it, idx) => {
      const targetId = it.tpId && tps.some(t => t.id === it.tpId) ? it.tpId : (tps[idx] ? tps[idx].id : null);
      if (!targetId) return;
      perangkatData.kktpRubriks[targetId] = {
        level1: String(it.level1 || "").trim(),
        level2: String(it.level2 || "").trim(),
        level3: String(it.level3 || "").trim(),
        level4: String(it.level4 || "").trim()
      };
    });
    await persistPerangkat(false);
    renderKktpView();
    showDialog("Rubrik KKTP Selesai", `Rubrik KKTP 4 tingkat untuk ${items.length} TP (${mapel} Kelas ${kls}) berhasil disusun dan disimpan!`, "ok");
  } catch (err) {
    showDialog("Gagal Menyusun KKTP", err.message, "err");
  } finally {
    btn.disabled = false; btn.textContent = "✨ Susun Rubrik KKTP (AI)";
  }
}

// ============================================================================
// 2. PROTA & PROMES (TERPISAH PER PASANGAN MAPEL + KELAS)
// ============================================================================
function onProtaMapelChange() {
  const mapel = document.getElementById("protaMapel").value;
  populateKelasSelect("protaKelas", mapel);
  renderProtaPromes();
}

function renderProtaPromes() {
  const mapel = document.getElementById("protaMapel").value;
  const kls = document.getElementById("protaKelas").value;
  const list = getTpsForPair(mapel, kls);
  const q = getQuotaStats(mapel, kls);

  document.getElementById("jpPerPekan").value = q.jpPkn;
  document.getElementById("protaPolaMasuk").value = q.pola.join(", ");

  document.getElementById("protaKalLockNote").textContent =
    `🔒 ${mapel} Kelas ${kls} (${q.jpPkn} JP/pkn, pola ${q.pola.join(" + ")}) — Ganjil: ${q.pknGanjil} pkn (${q.kuotaGanjil} JP) • Genap: ${q.pknGenap} pkn (${q.kuotaGenap} JP).`;

  document.getElementById("qPekanLbl").textContent = `Ganjil Kls ${kls}`;
  document.getElementById("qGanjil").textContent = `${q.usedGanjil} / ${q.kuotaGanjil} JP`;
  document.getElementById("qGanjil").style.color = q.sisaGanjil === 0 ? "var(--success)" : (q.sisaGanjil < 0 ? "var(--danger)" : "var(--warn)");
  document.getElementById("qGanjilSub").textContent = q.sisaGanjil === 0 ? "✓ Pas kuota" : (q.sisaGanjil > 0 ? `Kurang ${q.sisaGanjil} JP` : `Melebihi ${Math.abs(q.sisaGanjil)} JP!`);

  document.getElementById("qGenap").textContent = `${q.usedGenap} / ${q.kuotaGenap} JP`;
  document.getElementById("qGenap").style.color = q.sisaGenap === 0 ? "var(--success)" : (q.sisaGenap < 0 ? "var(--danger)" : "var(--warn)");
  document.getElementById("qGenapSub").textContent = q.sisaGenap === 0 ? "✓ Pas kuota" : (q.sisaGenap > 0 ? `Kurang ${q.sisaGenap} JP` : `Melebihi ${Math.abs(q.sisaGenap)} JP!`);

  document.getElementById("qInput").textContent = `${q.usedTotal} / ${q.kuotaTotal} JP`;
  document.getElementById("qPekan").textContent = `${q.pknTotal} pekan efektif`;
  const elSisa = document.getElementById("qSisa");
  elSisa.textContent = q.sisaTotal + " JP";
  elSisa.style.color = q.sisaTotal === 0 ? "var(--success)" : (q.sisaTotal < 0 ? "var(--danger)" : "var(--warn)");
  document.getElementById("qKuota").textContent = `Pola: ${q.pola.join(" + ")} JP`;

  const warnBox = document.getElementById("protaQuotaWarn");
  const msgs = [];
  if (q.sisaGanjil < 0) msgs.push(`Semester Ganjil melebihi kuota sebesar ${Math.abs(q.sisaGanjil)} JP — segera kurangi JP!`);
  else if (q.sisaGanjil > 0) msgs.push(`Semester Ganjil masih kurang ${q.sisaGanjil} JP dari kuota kalender (${q.kuotaGanjil} JP).`);
  if (q.sisaGenap < 0) msgs.push(`Semester Genap melebihi kuota sebesar ${Math.abs(q.sisaGenap)} JP — segera kurangi JP!`);
  else if (q.sisaGenap > 0) msgs.push(`Semester Genap masih kurang ${q.sisaGenap} JP dari kuota kalender (${q.kuotaGenap} JP).`);

  if (q.sisaGanjil < 0 || q.sisaGenap < 0) {
    warnBox.className = "alert show alert-err";
    warnBox.textContent = "⛔ " + msgs.join(" | ");
  } else if (msgs.length) {
    warnBox.className = "alert show alert-info";
    warnBox.textContent = "⚠️ Peringatan Kuota: " + msgs.join(" | ") + " Penambahan JP dikunci otomatis jika melebihi kuota semester.";
  } else if (list.length) {
    warnBox.className = "alert show alert-ok";
    warnBox.textContent = "✅ Alokasi JP Semester Ganjil dan Genap sudah tepat 100% sesuai Kalender Pendidikan.";
  } else {
    warnBox.className = "alert";
  }

  const tbody = document.getElementById("protaBody");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--muted);">Belum ada TP untuk ${esc(mapel || '-')} Kelas ${esc(kls)}.</td></tr>`;
  } else {
    tbody.innerHTML = list.map((t, i) => {
      const qEx = getQuotaStats(mapel, kls, t.id);
      const maxForRow = Math.max(Math.round(Number(t.jp || 0)), t.semester === "Ganjil" ? Math.max(0, qEx.sisaGanjil) : Math.max(0, qEx.sisaGenap));
      return `
        <tr>
          <td style="text-align:center;">${i + 1}</td>
          <td style="text-align:center;"><strong>${esc(t.kode)}</strong></td>
          <td><strong>${esc(t.materiPokok)}</strong><br><span class="helper">${esc(t.rumusan)}</span></td>
          <td>
            <select onchange="updateTPField('${esc(t.id)}','semester',this.value)">
              <option value="Ganjil" ${t.semester === 'Ganjil' ? 'selected' : ''}>Ganjil</option>
              <option value="Genap" ${t.semester === 'Genap' ? 'selected' : ''}>Genap</option>
            </select>
          </td>
          <td>
            <input type="number" min="1" max="${maxForRow}" value="${Math.round(Number(t.jp || 0))}" onchange="updateTPField('${esc(t.id)}','jp',Number(this.value))" />
          </td>
        </tr>
      `;
    }).join("");
  }
  renderPromesGrid();
}

function updateTPField(id, field, val) {
  hideAlert();
  const t = perangkatData.tps.find(x => x.id === id);
  if (!t) return;
  const mapel = document.getElementById("protaMapel").value;
  const kls = document.getElementById("protaKelas").value;
  const qEx = getQuotaStats(mapel, kls, t.id);

  if (field === "jp") {
    const reqJp = Math.max(1, Math.round(Number(val || 1)));
    const maxAllowed = t.semester === "Ganjil" ? Math.max(0, qEx.sisaGanjil) : Math.max(0, qEx.sisaGenap);
    if (reqJp > maxAllowed) {
      t.jp = Math.max(1, Math.min(Math.round(Number(t.jp || 1)), maxAllowed));
      showAlert(`🔒 Penambahan JP dikunci! Maksimal untuk TP ${t.kode} di Semester ${t.semester} adalah ${maxAllowed} JP agar tidak melampaui kuota kalender.`, "err");
    } else {
      t.jp = reqJp;
    }
    reconcilePromesWithTp(t);
  } else if (field === "semester") {
    const targetSem = val === "Genap" ? "Genap" : "Ganjil";
    const avail = targetSem === "Ganjil" ? qEx.sisaGanjil : qEx.sisaGenap;
    const tpJp = Math.round(Number(t.jp || 1));
    if (avail < tpJp) {
      showAlert(`🔒 Tidak bisa memindahkan TP ${t.kode} (${tpJp} JP) ke Semester ${targetSem} karena sisa kuota hanya ${Math.max(0, avail)} JP.`, "err");
      renderProtaPromes();
      return;
    }
    t.semester = targetSem;
    reconcilePromesWithTp(t);
  }
  renderProtaPromes();
}

function getPromesKey(mapel, kls, sem) {
  return `${String(mapel || "").trim().toLowerCase()}||${kls}_${sem}`;
}

function getPromesGridData(mapel, kls, sem) {
  if (!perangkatData.promes || typeof perangkatData.promes !== "object") perangkatData.promes = {};
  const newKey = getPromesKey(mapel, kls, sem);
  if (!perangkatData.promes[newKey]) {
    // Kompatibel mundur: baca data lama `${kls}_${sem}` bila mapel utama
    const legacyKey = `${kls}_${sem}`;
    const primary = (getTeacherMapels()[0] || "").toLowerCase();
    if (perangkatData.promes[legacyKey] && String(mapel || "").toLowerCase() === primary) {
      perangkatData.promes[newKey] = perangkatData.promes[legacyKey];
    } else {
      perangkatData.promes[newKey] = {};
    }
  }
  return perangkatData.promes[newKey];
}

function getPromesWeeksOverride(mapel, kls, sem) {
  if (!perangkatData.promesWeeks || typeof perangkatData.promesWeeks !== "object") perangkatData.promesWeeks = {};
  const key = getPromesKey(mapel, kls, sem);
  if (!perangkatData.promesWeeks[key]) perangkatData.promesWeeks[key] = {};
  return perangkatData.promesWeeks[key];
}

function buildSemesterMonths(sem, kelas, mapel) {
  const kls = kelas || "XII";
  const kal = (APP_CFG.kalender || []).filter(k => k.semester === sem);
  const overrides = (mapel && perangkatData.promesWeeks)
    ? (perangkatData.promesWeeks[getPromesKey(mapel, kls, sem)] || {})
    : {};

  return kal.map((k, mi) => {
    const info = getKalForKelas(k, kls);
    const n = info.total;
    const tdkEf = info.tdkEfektif;
    const defs = info.kode ? info.kode.split(",").map(s => s.trim().toUpperCase()) : [];

    const weeks = [];
    let lockedCount = 0;

    if (info.efektif === 0) {
      for (let w = 0; w < n; w++) {
        weeks.push({ idx: w + 1, locked: true, defaultCode: defs[w] || "X" });
      }
    } else {
      for (let w = 0; w < n; w++) {
        const code = defs[w] || "";
        if (code && lockedCount < tdkEf) {
          weeks.push({ idx: w + 1, locked: true, defaultCode: code });
          lockedCount++;
        } else {
          weeks.push({ idx: w + 1, locked: false, defaultCode: "" });
        }
      }
      // Jika jumlah kode dari kalender kurang dari tdkEf, isi kekurangannya mulai dari pekan kosong paling awal (misal pekan 2 setelah LBS di pekan 1)
      for (let w = 0; w < n && lockedCount < tdkEf; w++) {
        if (!weeks[w].locked) {
          weeks[w].locked = true;
          weeks[w].defaultCode = "X";
          lockedCount++;
        }
      }
    }

    // Terapkan penyesuaian posisi pekan dari guru (jika ada)
    weeks.forEach((wk, wi) => {
      const ovKey = `${mi}_${wi}`;
      if (Object.prototype.hasOwnProperty.call(overrides, ovKey)) {
        const code = String(overrides[ovKey] || "").trim().toUpperCase();
        wk.locked = Boolean(code);
        wk.defaultCode = code;
      }
    });

    const actualEff = weeks.filter(w => !w.locked).length;
    return { bulan: k.bulan, efektifKalender: info.efektif, efektif: actualEff, weeks };
  });
}

function clickPromesWeekAgenda(mi, wi) {
  const mapel = document.getElementById("protaMapel").value;
  const kls = document.getElementById("protaKelas").value;
  const sem = document.getElementById("promesSem").value;
  const brush = document.getElementById("promesWeekBrush").value;
  const overrides = getPromesWeeksOverride(mapel, kls, sem);
  const cellKey = `${mi}_${wi}`;

  overrides[cellKey] = brush;

  // Jika pekan dijadikan non-efektif, bersihkan angka JP di kolom tersebut agar tidak dobel
  if (brush) {
    const grid = getPromesGridData(mapel, kls, sem);
    Object.keys(grid).forEach(tpId => {
      if (grid[tpId] && grid[tpId][cellKey]) grid[tpId][cellKey] = "";
    });
  }
  renderPromesGrid();
}

function resetPromesWeeksToKalender() {
  const mapel = document.getElementById("protaMapel").value;
  const kls = document.getElementById("protaKelas").value;
  const sem = document.getElementById("promesSem").value;
  const key = getPromesKey(mapel, kls, sem);
  if (perangkatData.promesWeeks && perangkatData.promesWeeks[key]) {
    delete perangkatData.promesWeeks[key];
  }
  renderPromesGrid();
  showDialog("Pekan Direset", "Posisi pekan efektif & tidak efektif sudah dikembalikan mengikuti Kalender Kurikulum.", "info");
}

function renderPromesGrid() {
  const mapel = document.getElementById("protaMapel").value;
  const kls = document.getElementById("protaKelas").value;
  const sem = document.getElementById("promesSem").value;
  const grid = getPromesGridData(mapel, kls, sem);

  const months = buildSemesterMonths(sem, kls, mapel);
  const tps = getTpsForPair(mapel, kls).filter(t => t.semester === sem);
  const wrap = document.getElementById("promesGridWrap");
  const checkBox = document.getElementById("promesWeekCheckNote");

  // Cek kesesuaian jumlah pekan efektif per bulan terhadap ketentuan Kurikulum
  const diffs = [];
  months.forEach(m => {
    if (m.efektif !== m.efektifKalender) {
      diffs.push(`${m.bulan}: ${m.efektif} pkn efektif (Kurikulum: ${m.efektifKalender} pkn)`);
    }
  });
  if (checkBox) {
    if (diffs.length) {
      checkBox.className = "alert show alert-err";
      checkBox.textContent = "⚠️ Penyesuaian Posisi Pekan: " + diffs.join(" • ") + ". Pastikan jumlah pekan efektif sebulan tetap sesuai ketetapan Kurikulum.";
    } else {
      checkBox.className = "alert";
    }
  }

  if (!tps.length) {
    wrap.innerHTML = `<p class="helper">Belum ada TP untuk ${esc(mapel || '-')} Kelas ${esc(kls)} Semester ${esc(sem)}.</p>`;
    return;
  }

  let h1 = `<th rowspan="2" style="width:48px;">Kode</th><th rowspan="2" style="min-width:170px;text-align:left;padding-left:6px;">Materi Pokok / TP</th><th rowspan="2" style="width:48px;">Target</th><th rowspan="2" style="width:48px;">Plot</th>`;
  let h2 = "";
  months.forEach(m => {
    const mismatch = m.efektif !== m.efektifKalender ? ` ⚠️(${m.efektif}/${m.efektifKalender})` : (m.efektif === 0 ? " (0)" : "");
    h1 += `<th colspan="${m.weeks.length}">${esc(m.bulan)}${mismatch}</th>`;
    m.weeks.forEach(w => { h2 += `<th class="sub-wk">${w.idx}</th>`; });
  });

  // Baris interaktif Status Pekan agar guru bisa geser posisi X / LBS / MPLS
  let agendaCells = "";
  months.forEach((m, mi) => {
    m.weeks.forEach((w, wi) => {
      const code = w.locked ? (w.defaultCode || "X") : "✓";
      const cls = w.locked ? `code-${esc(code)}` : "wk-pill-eff";
      agendaCells += `<td class="wk-cell promes-agenda-cell ${cls}" title="Klik untuk ubah/geser status pekan ${esc(m.bulan)} M${w.idx}" onclick="clickPromesWeekAgenda(${mi},${wi})">${esc(code)}</td>`;
    });
  });
  const agendaRow = `<tr class="promes-agenda-row"><td colspan="4" style="text-align:left;padding-left:6px;font-weight:700;color:var(--primary);">📅 Status Pekan (Klik untuk geser/edit)</td>${agendaCells}</tr>`;

  const rowsHtml = tps.map(t => {
    if (!grid[t.id]) grid[t.id] = {};
    let plotted = 0;
    let cells = "";
    months.forEach((m, mi) => {
      m.weeks.forEach((w, wi) => {
        const cellKey = `${mi}_${wi}`;
        if (w.locked) {
          const code = w.defaultCode || "X";
          cells += `<td class="wk-cell wk-locked code-${esc(code)}" title="Pekan tidak efektif — ubah lewat baris 'Status Pekan' di atas" onclick="notifyLockedWeek()">${esc(code)}</td>`;
        } else {
          let val = grid[t.id][cellKey] || "";
          if (/^(LBS|MPLS|STS|SAS|PSAJ|AKS|X)$/.test(val)) val = "";
          const numVal = Number(val);
          if (!isNaN(numVal) && numVal > 0) plotted += numVal;
          const cls = val ? (isNaN(numVal) ? `code-${val}` : "code-JP") : "";
          cells += `<td class="wk-cell ${cls}" onclick="clickPromesCell('${esc(t.id)}','${cellKey}')">${esc(val)}</td>`;
        }
      });
    });
    const plotColor = plotted === Number(t.jp) ? "var(--success)" : (plotted > Number(t.jp) ? "var(--danger)" : "var(--warn)");
    return `<tr>
      <td><strong>${esc(t.kode)}</strong></td>
      <td style="text-align:left;padding-left:6px;">${esc(t.materiPokok)}</td>
      <td><strong>${t.jp}</strong></td>
      <td style="font-weight:800;color:${plotColor};">${plotted}</td>
      ${cells}
    </tr>`;
  }).join("");

  wrap.innerHTML = `<table class="promes-tbl"><thead><tr>${h1}</tr><tr>${h2}</tr></thead><tbody>${agendaRow}${rowsHtml}</tbody></table>`;
}

function notifyLockedWeek() {
  showDialog("Pekan Tidak Efektif", "Untuk memindahkan atau mengubah status pekan tidak efektif (misal memindah X dari pekan 4 ke pekan 2), pilih kuas '1. Kuas Agenda Pekan' lalu klik pada baris '📅 Status Pekan' tepat di atas tabel.", "info");
}

function clickPromesCell(tpId, cellKey) {
  const mapel = document.getElementById("protaMapel").value;
  const kls = document.getElementById("protaKelas").value;
  const sem = document.getElementById("promesSem").value;
  const grid = getPromesGridData(mapel, kls, sem);
  const brush = document.getElementById("promesBrush").value;
  const jpPkn = getJpForPair(mapel, kls);

  if (!grid[tpId]) grid[tpId] = {};
  if (brush === "CLEAR") grid[tpId][cellKey] = "";
  else if (brush === "JP") grid[tpId][cellKey] = String(jpPkn);
  else grid[tpId][cellKey] = brush;

  renderPromesGrid();
}

function autoDistributePromes() {
  const mapel = document.getElementById("protaMapel").value;
  const kls = document.getElementById("protaKelas").value;
  const sem = document.getElementById("promesSem").value;
  const key = getPromesKey(mapel, kls, sem);
  const months = buildSemesterMonths(sem, kls, mapel);
  const tps = getTpsForPair(mapel, kls).filter(t => t.semester === sem);
  const jpPkn = getJpForPair(mapel, kls);

  const slots = [];
  months.forEach((m, mi) => {
    m.weeks.forEach((w, wi) => {
      if (!w.locked) slots.push(`${mi}_${wi}`);
    });
  });

  const pola = getPolaForPair(mapel, kls);
  const weekQueues = slots.map(() => pola.slice());
  const newGrid = {};
  let slotIdx = 0;

  tps.forEach(t => {
    newGrid[t.id] = {};
    let rem = Math.round(Number(t.jp || 0));
    while (rem > 0 && slotIdx < slots.length) {
      const qWk = weekQueues[slotIdx];
      if (!qWk || !qWk.length) {
        slotIdx++;
        continue;
      }
      const head = qWk[0];
      const cellKey = slots[slotIdx];
      const prevVal = Number(newGrid[t.id][cellKey] || 0);
      if (rem >= head) {
        newGrid[t.id][cellKey] = String(prevVal + head);
        rem -= head;
        qWk.shift();
      } else {
        newGrid[t.id][cellKey] = String(prevVal + rem);
        qWk[0] = head - rem;
        rem = 0;
      }
      if (!qWk.length) slotIdx++;
    }
  });
  perangkatData.promes[key] = newGrid;
  renderPromesGrid();
  showDialog("Distribusi JP Diterapkan", `JP sudah didistribusikan ke ${slots.length} pekan efektif (${mapel} Kelas ${kls} - ${sem}). Klik '💾 Simpan Prota & Promes' untuk menyimpan.`, "info");
}
