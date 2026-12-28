const STORAGE_PLOT_KEY = "GTA_SANDBOX_PLOTS_V1";
let daftarPlot = [];
let plotAktifId = null;
let snapshotEditMode = [];
let snapshotSceneVars = {};
const grupVisualPlot = new THREE.Group();
scene.add(grupVisualPlot);

const LOKASI_PLOT = { x: 0, z: 0, lebar: 60, panjang: 60 };

if (typeof mobil !== "undefined") mobil.visible = false;
if (typeof uangItem !== "undefined") uangItem.visible = false;

function rekamSnapshotEditMode() {
  if (typeof rakitanAktif !== "undefined" && rakitanAktif) return;
  if (typeof sceneVars !== "undefined") snapshotSceneVars = JSON.parse(JSON.stringify(sceneVars));
  snapshotEditMode = semuaObjekKota.map(m => ({
    jenis: m.userData.jenis,
    namaCustom: m.userData.namaCustom || "",
    folder: m.userData.folder || "Folder Utama",
    triggerBy: m.userData.triggerBy || "",
    objVars: JSON.parse(JSON.stringify(m.userData.objVars || {})),
    x: m.position.x, y: m.position.y, z: m.position.z,
    warna: "#" + m.material.color.getHexString(),
    materialType: m.userData.materialType || "plastic",
    customScript: m.userData.customScript || "",
    rx: (m.rotation.x * 180) / Math.PI,
    ry: (m.rotation.y * 180) / Math.PI,
    rz: (m.rotation.z * 180) / Math.PI,
    sx: m.scale.x, sy: m.scale.y, sz: m.scale.z,
    anchored: !!m.userData.anchored,
    collision: m.userData.collision,
    shadow: m.userData.shadow
  }));
}

function pulihkanDariSnapshotEditMode() {
  if (typeof sceneVars !== "undefined") {
    sceneVars = JSON.parse(JSON.stringify(snapshotSceneVars || {}));
    if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true);
  }
  if (snapshotEditMode.length === 0) return;
  for (let i = semuaObjekKota.length - 1; i >= 0; i--) scene.remove(semuaObjekKota[i]);
  semuaObjekKota.length = 0;

  snapshotEditMode.forEach(d => {
    const m = taruhObjek(d.jenis, d.x, d.z, d);
    if (m) {
      m.userData.milikPlot = true;
      m.userData.namaCustom = d.namaCustom || "";
      m.userData.folder = d.folder || "Folder Utama";
      m.userData.triggerBy = d.triggerBy || "";
      m.userData.objVars = JSON.parse(JSON.stringify(d.objVars || {}));
      m.userData.customScript = d.customScript || "";
    }
  });
}

function initPlotSystem() {
  const raw = localStorage.getItem(STORAGE_PLOT_KEY);
  if (raw) { try { daftarPlot = JSON.parse(raw); } catch (e) { daftarPlot = []; } }
  if (daftarPlot.length === 0) {
    daftarPlot = [{ id: "plot_" + Date.now(), nama: "Plot Kosong #1", tanggal: new Date().toLocaleDateString("id-ID"), objek: [], vars: {} }];
    simpanSemuaDataPlot();
  }
  renderDaftarPlotUI();
}

function simpanSemuaDataPlot() { localStorage.setItem(STORAGE_PLOT_KEY, JSON.stringify(daftarPlot)); }
function renderDaftarPlotUI() {
  const container = document.getElementById("plot-list-container");
  if (!container) return;
  container.innerHTML = "";

  daftarPlot.forEach((plot) => {
    const isAktif = plot.id === plotAktifId;
    const statusIsi = plot.objek.length === 0 ? "Baseplate Kosong (0 Blok)" : `${plot.objek.length} Blok Terpasang`;
    const card = document.createElement("div");
    card.className = "plot-card" + (isAktif ? " aktif" : "");
    card.innerHTML = `
      <div class="plot-info">
        <b>⬜ ${plot.nama} ${isAktif ? '<span class="badge-aktif">AKTIF</span>' : ""}</b>
        <small>🧱 ${statusIsi} | 📅 ${plot.tanggal}</small>
      </div>
      <div class="plot-actions">
        <button class="btn-hijau" onclick="pilihDanMuatPlot('${plot.id}')">▶️ Pilih</button>
        <button onclick="renamePlot('${plot.id}')">✏️ Rename</button>
        <button onclick="copyPlot('${plot.id}')">📋 Copy</button>
        <button class="btn-merah" onclick="deletePlot('${plot.id}')">🗑️ Hapus</button>
      </div>
    `;
    container.appendChild(card);
  });
}

function tambahPlotBaru() {
  const inputNama = document.getElementById("input-nama-plot-baru");
  const nama = inputNama.value.trim() || ("Plot Kosong #" + (daftarPlot.length + 1));
  inputNama.value = "";
  daftarPlot.push({ id: "plot_" + Date.now() + "_" + Math.floor(Math.random() * 1000), nama, tanggal: new Date().toLocaleDateString("id-ID"), objek: [], vars: {} });
  simpanSemuaDataPlot(); renderDaftarPlotUI();
}

function renamePlot(id) {
  const plot = daftarPlot.find(p => p.id === id);
  if (!plot) return;
  const namaBaru = prompt("Masukkan nama baru untuk plot ini:", plot.nama);
  if (namaBaru === null) return;
  const bersih = namaBaru.trim();
  if (!bersih) return alert("⚠️ Nama plot tidak boleh kosong!");
  plot.nama = bersih; simpanSemuaDataPlot(); renderDaftarPlotUI();
  if (plotAktifId === id) { const hudEl = document.getElementById("hud-plot-nama"); if (hudEl) hudEl.innerText = plot.nama; }
}

function pilihDanMuatPlot(id) {
  const plot = daftarPlot.find(p => p.id === id);
  if (!plot) return;

  if (typeof rakitanAktif !== "undefined" && rakitanAktif) {
    scene.remove(rakitanAktif.grup); rakitanAktif = null; mengemudiRakitan = false;
    const btn = document.getElementById("btn-launch-rakitan");
    if (btn) { btn.innerText = "🚀 Launch Rakitan"; btn.style.background = "#00cc88"; btn.style.color = "#000"; }
  }

  plotAktifId = id;
  for (let i = semuaObjekKota.length - 1; i >= 0; i--) scene.remove(semuaObjekKota[i]);
  semuaObjekKota.length = 0;

  if (typeof sceneVars !== "undefined") {
    sceneVars = JSON.parse(JSON.stringify(plot.vars || {}));
    if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true);
  }

  buatBaseplatePlot();
  plot.objek.forEach(d => {
    const m = taruhObjek(d.jenis, LOKASI_PLOT.x + d.relX, LOKASI_PLOT.z + d.relZ, {
      y: d.y, warna: d.warna, materialType: d.materialType || "plastic",
      rx: d.rx, ry: d.ry, rz: d.rz, sx: d.sx, sy: d.sy, sz: d.sz,
      anchored: d.anchored, collision: d.collision, shadow: d.shadow
    });
    if (m) {
      m.userData.milikPlot = true;
      m.userData.namaCustom = d.namaCustom || "";
      m.userData.folder = d.folder || "Folder Utama";
      m.userData.triggerBy = d.triggerBy || "";
      m.userData.objVars = JSON.parse(JSON.stringify(d.objVars || {}));
      m.userData.customScript = d.customScript || "";
    }
  });

  rekamSnapshotEditMode();
  diDalamMobil = false; player.visible = true; player.position.set(0, 1.1, 0);
  document.getElementById("plot-modal").style.display = "none";
  document.getElementById("hud-plot-nama").innerText = plot.nama;
  renderDaftarPlotUI();
}
function savePlotAktif() {
  if (!plotAktifId) return alert("Pilih plot terlebih dahulu!");
  if (typeof rakitanAktif !== "undefined" && rakitanAktif) return alert("⚠️ Klik 'Kembalikan ke Plot' dulu sebelum Save!");
  const plot = daftarPlot.find(p => p.id === plotAktifId);
  if (!plot) return;

  rekamSnapshotEditMode();
  plot.vars = typeof sceneVars !== "undefined" ? JSON.parse(JSON.stringify(sceneVars)) : {};
  plot.objek = semuaObjekKota.map(m => {
    m.userData.milikPlot = true;
    return {
      jenis: m.userData.jenis,
      namaCustom: m.userData.namaCustom || "",
      folder: m.userData.folder || "Folder Utama",
      triggerBy: m.userData.triggerBy || "",
      objVars: JSON.parse(JSON.stringify(m.userData.objVars || {})),
      relX: m.position.x - LOKASI_PLOT.x, y: m.position.y, relZ: m.position.z - LOKASI_PLOT.z,
      warna: "#" + m.material.color.getHexString(),
      materialType: m.userData.materialType || "plastic",
      customScript: m.userData.customScript || "",
      rx: (m.rotation.x * 180) / Math.PI, ry: (m.rotation.y * 180) / Math.PI, rz: (m.rotation.z * 180) / Math.PI,
      sx: m.scale.x, sy: m.scale.y, sz: m.scale.z,
      anchored: !!m.userData.anchored, collision: m.userData.collision, shadow: m.userData.shadow
    };
  });

  plot.tanggal = new Date().toLocaleDateString("id-ID");
  simpanSemuaDataPlot(); renderDaftarPlotUI();
  alert(`✅ Plot "${plot.nama}" berhasil disimpan! (${plot.objek.length} blok)`);
}

function kosongkanPlotAktif() {
  if (!confirm("Kosongkan semua blok di atas baseplate ini?")) return;
  for (let i = semuaObjekKota.length - 1; i >= 0; i--) scene.remove(semuaObjekKota[i]);
  semuaObjekKota.length = 0; snapshotEditMode = [];
  hapusGagang3D(); hapusHighlight();
}

function copyPlot(id) {
  const sumber = daftarPlot.find(p => p.id === id);
  if (!sumber) return;
  daftarPlot.push({ id: "plot_" + Date.now() + "_" + Math.floor(Math.random() * 1000), nama: sumber.nama + " (Copy)", tanggal: new Date().toLocaleDateString("id-ID"), objek: JSON.parse(JSON.stringify(sumber.objek)), vars: JSON.parse(JSON.stringify(sumber.vars || {})) });
  simpanSemuaDataPlot(); renderDaftarPlotUI();
}

function deletePlot(id) {
  if (daftarPlot.length <= 1) return alert("⚠️ Minimal harus menyisakan 1 plot!");
  const target = daftarPlot.find(p => p.id === id);
  if (!target || !confirm(`Yakin ingin menghapus "${target.nama}" secara permanen?`)) return;
  daftarPlot = daftarPlot.filter(p => p.id !== id);
  simpanSemuaDataPlot();
  if (plotAktifId === id) pilihDanMuatPlot(daftarPlot[0].id);
  else renderDaftarPlotUI();
}

function exportBlueprintPlot() { rekamSnapshotEditMode(); prompt("Salin (Ctrl+C) kode Blueprint:", btoa(JSON.stringify(snapshotEditMode))); }

function importBlueprintPlot() {
  const kode = prompt("Tempel (Ctrl+V) kode Blueprint di sini:");
  if (!kode) return;
  try {
    const data = JSON.parse(atob(kode.trim()));
    for (let i = semuaObjekKota.length - 1; i >= 0; i--) scene.remove(semuaObjekKota[i]);
    semuaObjekKota.length = 0;
    data.forEach(d => {
      const m = taruhObjek(d.jenis, d.x, d.z, d);
      if (m) { m.userData.namaCustom = d.namaCustom || ""; m.userData.triggerBy = d.triggerBy || ""; m.userData.objVars = d.objVars || {}; m.userData.customScript = d.customScript || ""; }
    });
    rekamSnapshotEditMode(); alert("✅ Blueprint berhasil dimuat!");
  } catch (e) { alert("❌ Kode Blueprint tidak valid!"); }
}

function spawnPresetJetTempur() {
  if (typeof rakitanAktif !== "undefined" && rakitanAktif) kembalikanRakitanKePlot();
  [
    { jenis: "lantai", x: 0, y: 0.6, z: 0, sx: 0.7, sy: 1, sz: 1.4, warna: "#334155", materialType: "metal", anchored: false },
    { jenis: "pilot_seat", x: 0, y: 1.5, z: -1, warna: "#0ea5e9", anchored: false },
    { jenis: "jet_turbine", x: -2.2, y: 1.2, z: 2.5, warna: "#e2e8f0", anchored: false },
    { jenis: "jet_turbine", x: 2.2, y: 1.2, z: 2.5, warna: "#e2e8f0", anchored: false },
    { jenis: "big_cannon", x: 0, y: 1.2, z: -4.2, warna: "#ef4444", anchored: false },
    { jenis: "magnet", x: 0, y: 1.2, z: 3.5, warna: "#f59e0b", anchored: false }
  ].forEach(d => taruhObjek(d.jenis, d.x, d.z, d));
  rekamSnapshotEditMode(); alert("✈️ Preset Jet Tempur siap! Klik '🚀 Launch Rakitan' untuk terbang!");
}

function buatBaseplatePlot() {
  while (grupVisualPlot.children.length > 0) grupVisualPlot.remove(grupVisualPlot.children[0]);
  const baseplate = new THREE.Mesh(new THREE.BoxGeometry(LOKASI_PLOT.lebar, 0.2, LOKASI_PLOT.panjang), new THREE.MeshStandardMaterial({ color: 0x555b61 }));
  baseplate.position.set(LOKASI_PLOT.x, 0.1, LOKASI_PLOT.z); baseplate.receiveShadow = true;
  grupVisualPlot.add(baseplate);
}

function toggleMenuPlot() {
  const modal = document.getElementById("plot-modal");
  const buka = modal.style.display === "none";
  if (buka) renderDaftarPlotUI();
  modal.style.display = buka ? "flex" : "none";
}

window.addEventListener("keydown", (e) => {
  if (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA") return;
  if (e.code === "KeyP") toggleMenuPlot();
});

initPlotSystem();
// =========================================================
// EXPORT GAME STANDALONE PER-PLOT V6 (KOTAK 1/2)
// =========================================================
(function initPlotGameExporter() {
  // 1. Mode Standalone: Jika file ini dibuka sebagai Game Hasil Export
  if (window.IS_STANDALONE_PLAYER && window.STANDALONE_GAME_DATA) {
    const gData = window.STANDALONE_GAME_DATA;
    const pid = gData.plot.id;

    const styleLock = document.createElement("style");
    styleLock.textContent = [
      "#soc-auth-gate, #plot-modal, #shop-modal, #hud, .hud-clean-box,",
      ".dev-box, #dev-ui-container, #box-generator, #box-kamera, #box-outliner,",
      "#rbx-properties-win, #btn-quick-edit-hud, #btn-standalone-dialogue-editor,",
      "#btn-avatar-sebelah-profil, #soc-chat-fab, #soc-chat-dock, #leaderboard-panel { display: none !important; }"
    ].join(" ");
    document.head.appendChild(styleLock);

    window.addEventListener("keydown", e => {
      if (["KeyE", "KeyP", "KeyB", "KeyT", "KeyU"].includes(e.code)) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    }, true);

    localStorage.setItem("GTA_SANDBOX_SESSION_UID", "usr_standalone");
    sessionStorage.setItem("GTA_SANDBOX_TAB_UID", "usr_standalone");
    localStorage.setItem("GTA_SANDBOX_PLOTS_USER_usr_standalone", JSON.stringify([gData.plot]));
    localStorage.setItem("GTA_SANDBOX_PLOTS_V1", JSON.stringify([gData.plot]));

    if (gData.anims) localStorage.setItem("GTA_SANDBOX_ANIMS_PLOT_" + pid, gData.anims);
    if (gData.npcs) localStorage.setItem("GTA_SANDBOX_NPCS_PLOT_" + pid, gData.npcs);
    if (gData.gui) localStorage.setItem("GTA_SANDBOX_GUI_PLOT_" + pid, gData.gui);
    if (gData.guiDirs) localStorage.setItem("GTA_SANDBOX_GUI_DIRS_" + pid, gData.guiDirs);
    if (gData.tools) localStorage.setItem("GTA_SANDBOX_TOOLS_PLOT_" + pid, gData.tools);
    if (gData.nodes) localStorage.setItem("GTA_SANDBOX_NODES_PLOT_" + pid, gData.nodes);
    if (gData.plugins) localStorage.setItem("GTA_SANDBOX_PLUGINS_PLOT_" + pid, gData.plugins);

    window.addEventListener("load", () => {
      setTimeout(() => {
        if (typeof daftarPlot !== "undefined") {
          daftarPlot.length = 0;
          daftarPlot.push(JSON.parse(JSON.stringify(gData.plot)));
        }
        if (typeof pilihDanMuatPlot === "function") {
          pilihDanMuatPlot(pid);
        } else if (typeof buatBaseplatePlot === "function") {
          buatBaseplatePlot();
        }
        if (typeof muatToolsUntukPlot === "function") muatToolsUntukPlot(pid);
        if (typeof muatDataGuiUntukPlot === "function") muatDataGuiUntukPlot(pid);
        if (typeof muatDataNpcUntukPlot === "function") muatDataNpcUntukPlot(pid);
        if (typeof window.muatDialogGraphsPlot === "function") window.muatDialogGraphsPlot(pid);

        const ld = document.getElementById("standalone-loading-screen");
        if (ld) {
          ld.style.opacity = "0";
          setTimeout(() => ld.remove(), 450);
        }
      }, 700);
    });
    return;
  }

  let _draftIconDataUrl = "";

  // 2. Buka Jendela Export Game dengan Input Gambar Ikon Aplikasi
  window.bukaModalExportGame = function () {
    if (typeof plotAktifId === "undefined" || !plotAktifId) {
      return alert("Pilih dan masuk ke dalam salah satu Plot terlebih dahulu, lalu tekan P lagi!");
    }
    if (typeof savePlotAktif === "function") savePlotAktif();

    const plot = daftarPlot.find(p => p.id === plotAktifId);
    if (!plot) return;

    let modal = document.getElementById("exp-game-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "exp-game-modal";
      modal.style.cssText = "position:fixed;inset:0;background:rgba(5,10,20,0.88);backdrop-filter:blur(8px);z-index:999995;display:none;align-items:center;justify-content:center;";
      document.body.appendChild(modal);
    }

    modal.innerHTML = Array.of(
      "<div style='width:390px;max-width:92vw;background:#0f172a;border:1.5px solid #38bdf8;border-radius:14px;padding:18px;color:#f8fafc;display:grid;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,0.9);'>",
      "<div style='display:flex;justify-content:space-between;align-items:center;'>",
      "<b style='color:#38bdf8;font-size:14px;'>EXPORT PLOT JADI GAME</b>",
      "<button type='button' id='exp-close' style='width:auto;margin:0;padding:3px 9px;background:#dc2626;color:#fff;'>X</button>",
      "</div>",
      "<div style='display:flex;align-items:center;gap:12px;background:#1e293b;padding:10px;border-radius:10px;'>",
      "<img id='exp-icon-prev' src='' style='width:58px;height:58px;border-radius:12px;object-fit:cover;background:#090d16;border:1.5px solid #38bdf8;display:none;'>",
      "<div id='exp-icon-placeholder' style='width:58px;height:58px;border-radius:12px;background:#090d16;border:1.5px dashed #475569;display:flex;align-items:center;justify-content:center;font-size:10px;color:#64748b;text-align:center;'>No Icon</div>",
      "<div style='flex:1;display:grid;gap:4px;'>",
      "<b style='font-size:12px;color:#f8fafc;'>Ikon Aplikasi / Game</b>",
      "<label style='display:inline-block;text-align:center;background:#0284c7;color:#fff;font-size:11px;font-weight:700;padding:5px 8px;border-radius:6px;cursor:pointer;'>",
      "🖼️ Pilih Gambar Ikon (PNG/JPG)",
      "<input type='file' id='exp-icon-picker' accept='image/*' style='display:none;'>",
      "</label>",
      "</div></div>",
      "<label style='font-size:11.5px;color:#cbd5e1;'>Judul Game:<input type='text' id='exp-judul' value='" + plot.nama.replace(/'/g, "") + "'></label>",
      "<label style='font-size:11.5px;color:#cbd5e1;'>Warna Loading Screen:<input type='color' id='exp-warna' value='#38bdf8'></label>",
      "<div style='background:#1e293b;padding:8px 10px;border-radius:8px;font-size:11px;color:#94a3b8;line-height:1.4;'>",
      "Klik tombol di bawah lalu pilih folder proyek game kamu (<b style='color:#facc15;'>folder PPP</b>) agar semua file JS & CSS menyatu jadi 1 file game utuh.</div>",
      "<label style='display:block;text-align:center;background:linear-gradient(135deg,#0284c7,#7c3aed);color:#fff;font-weight:700;padding:10px;border-radius:9px;cursor:pointer;'>",
      "📂 Pilih Folder Proyek & Download Game",
      "<input type='file' id='exp-folder-picker' webkitdirectory multiple style='display:none;'>",
      "</label>",
      "</div>"
    ).join("");

    modal.style.display = "flex";
    document.getElementById("exp-close").onclick = () => { modal.style.display = "none"; };

    // Konversi otomatis gambar ikon ke ukuran standar 192x192 PNG
    document.getElementById("exp-icon-picker").onchange = function () {
      const file = this.files && this.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          const cv = document.createElement("canvas");
          cv.width = 192;
          cv.height = 192;
          cv.getContext("2d").drawImage(img, 0, 0, 192, 192);
          _draftIconDataUrl = cv.toDataURL("image/png");
          const prev = document.getElementById("exp-icon-prev");
          const ph = document.getElementById("exp-icon-placeholder");
          if (prev) { prev.src = _draftIconDataUrl; prev.style.display = "block"; }
          if (ph) ph.style.display = "none";
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    };

    if (typeof window._prosesBundlingExportPlot === "function") {
      window._prosesBundlingExportPlot(plot, modal, () => _draftIconDataUrl);
    }
  };
// =========================================================
// EXPORT GAME STANDALONE PER-PLOT V6 (KOTAK 2/2 - SAMBUNGAN)
// =========================================================
  window._prosesBundlingExportPlot = function (plot, modal, getIconFn) {
    document.getElementById("exp-folder-picker").onchange = async function () {
      const files = this.files;
      if (!files || files.length === 0) return;

      const judulGame = document.getElementById("exp-judul").value.trim() || plot.nama;
      const warnaTema = document.getElementById("exp-warna").value || "#38bdf8";
      const iconUrl = typeof getIconFn === "function" ? getIconFn() : "";

      const fileMap = new Map();
      for (const f of files) {
        fileMap.set(f.name.toLowerCase(), await f.text());
      }

      const pid = plot.id;
      const paketGame = {
        meta: { title: judulGame, theme: warnaTema, icon: iconUrl },
        plot: JSON.parse(JSON.stringify(plot)),
        anims: localStorage.getItem("GTA_SANDBOX_ANIMS_PLOT_" + pid),
        npcs: localStorage.getItem("GTA_SANDBOX_NPCS_PLOT_" + pid),
        gui: localStorage.getItem("GTA_SANDBOX_GUI_PLOT_" + pid),
        guiDirs: localStorage.getItem("GTA_SANDBOX_GUI_DIRS_" + pid),
        tools: localStorage.getItem("GTA_SANDBOX_TOOLS_PLOT_" + pid),
        nodes: localStorage.getItem("GTA_SANDBOX_NODES_PLOT_" + pid),
        plugins: localStorage.getItem("GTA_SANDBOX_PLUGINS_PLOT_" + pid)
      };

      let headAssets = "";
      document.querySelectorAll("style").forEach(st => {
        headAssets += "<style>" + st.textContent + "</style>\n";
      });
      document.querySelectorAll("link[rel='stylesheet']").forEach(link => {
        const namaFile = link.href.split("/").pop().split("?")[0].toLowerCase();
        if (fileMap.has(namaFile)) {
          headAssets += "<style>" + fileMap.get(namaFile) + "</style>\n";
        }
      });

      // Suntikkan tag Favicon & Apple-Touch-Icon jika pengguna memilih gambar ikon
      const iconMetaTags = iconUrl
        ? "<link rel='icon' type='image/png' href='" + iconUrl + "'>\n<link rel='apple-touch-icon' href='" + iconUrl + "'>\n"
        : "";

      const loadingIconHtml = iconUrl
        ? "<img src='" + iconUrl + "' style='width:84px;height:84px;border-radius:18px;object-fit:cover;box-shadow:0 8px 25px rgba(0,0,0,0.6);border:2px solid " + warnaTema + ";'>"
        : "";

      let scriptTags = "";
      document.querySelectorAll("script").forEach(sc => {
        if (sc.src) {
          const namaFile = sc.src.split("/").pop().split("?")[0].toLowerCase();
          if (fileMap.has(namaFile)) {
            scriptTags += "<script>" + fileMap.get(namaFile) + "<\/script>\n";
          } else {
            scriptTags += "<script src='" + sc.src + "'><\/script>\n";
          }
        } else if (sc.textContent.trim()) {
          scriptTags += "<script>" + sc.textContent + "<\/script>\n";
        }
      });

      const cloneBody = document.body.cloneNode(true);
      const hapusSelector = [
        "canvas", "script", "#hud", ".dev-box", "#plot-modal", "#shop-modal",
        "#soc-auth-gate", "#soc-hub-modal", "#node-logic-studio-modal",
        "#toolbox-studio-modal", "#plugin-studio-modal", "#rbx-properties-win",
        "#anim-studio-modal", "#tool-maker-modal", "#gui-editor-panel",
        "#avatar-modal", "#npc-modal", "#btn-quick-edit-hud", "#exp-game-modal",
        "#btn-standalone-dialogue-editor", "#soc-chat-fab", "#soc-chat-dock"
      ].join(", ");
      cloneBody.querySelectorAll(hapusSelector).forEach(el => el.remove());

      const htmlFinal = [
        "<!DOCTYPE html><html lang='id'><head><meta charset='UTF-8'>",
        "<meta name='viewport' content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no'>",
        "<title>" + judulGame + "</title>",
        iconMetaTags,
        headAssets,
        "</head><body>",
        "<div id='standalone-loading-screen' style='position:fixed;inset:0;z-index:9999999;background:#090d16;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;transition:opacity 0.45s;'>",
        loadingIconHtml,
        "<h2 style='color:" + warnaTema + ";margin:0;'>" + judulGame + "</h2>",
        "<div style='width:260px;height:8px;background:#1e293b;border-radius:99px;overflow:hidden;'>",
        "<div style='width:100%;height:100%;background:" + warnaTema + ";'></div></div>",
        "<small style='color:#94a3b8;'>Memuat Dunia 3D...</small></div>",
        cloneBody.innerHTML,
        "<script>window.IS_STANDALONE_PLAYER=true;window.STANDALONE_GAME_DATA=" + JSON.stringify(paketGame) + ";<\/script>",
        scriptTags,
        "</body></html>"
      ].join("\n");

      const blob = new Blob([htmlFinal], { type: "text/html;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = judulGame.replace(/[^a-zA-Z0-9_-]/g, "_") + "_WebGL.html";
      a.click();
      URL.revokeObjectURL(a.href);
      modal.style.display = "none";
    };
  };

  // 3. Pasang Tombol Export di Menu Plot (P)
  function pasangTombolExportPlot() {
    const plotWin = document.getElementById("plot-window");
    if (!plotWin || document.getElementById("btn-export-plot-game")) return;

    const btn = document.createElement("button");
    btn.id = "btn-export-plot-game";
    btn.type = "button";
    btn.textContent = "📦 Export Plot Ini Jadi Game (WebGL / APK)";
    btn.style.cssText = "background:linear-gradient(135deg,#0284c7,#7c3aed);color:#fff;font-weight:700;padding:10px;margin:8px 0;border-radius:9px;border:none;cursor:pointer;width:100%;display:block;";
    btn.onclick = window.bukaModalExportGame;

    const listCont = document.getElementById("plot-list-container");
    if (listCont && listCont.parentNode) {
      listCont.parentNode.insertBefore(btn, listCont);
    } else {
      plotWin.appendChild(btn);
    }
  }

  pasangTombolExportPlot();
  const obs = new MutationObserver(pasangTombolExportPlot);
  obs.observe(document.body, { childList: true, subtree: true });
})();
