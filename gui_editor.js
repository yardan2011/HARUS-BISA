const LEGACY_GUI_KEY = "GTA_SANDBOX_CUSTOM_GUI_V1";
const GUI_PLOT_PREFIX = "GTA_SANDBOX_GUI_PLOT_";
const GUI_FOLDERS_PREFIX = "GTA_SANDBOX_GUI_DIRS_";

let daftarGuiElements = [];
let daftarGuiFolders = ["Utama"];
let folderGuiTersembunyi = {};
let guiTerpilihId = null;
let modeGuiEditor = false;
let dragGuiState = null;
let _lastGuiPlotId = null;
const _guiWorldCache = {};

function getKeyGuiPlot(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  return pid ? (GUI_PLOT_PREFIX + pid) : LEGACY_GUI_KEY;
}

function getKeyGuiFolders(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  return pid ? (GUI_FOLDERS_PREFIX + pid) : (GUI_FOLDERS_PREFIX + "def");
}

function transpileGuiScript(kode) {
  const reDeclInit =
    /\b(int|double|float|boolean|String|long|short|byte|char)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=/g;
  const reDecl =
    /\b(int|double|float|boolean|String|long|short|byte|char)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*;/g;
  return String(kode || "")
    .replace(/System\.out\.println\s*\(/g, "cetakLogGui(")
    .replace(reDeclInit, "let $2 =")
    .replace(reDecl, "let $2;")
    .replace(/\b(\d+(?:\.\d+)?)[fFdDlL]\b/g, "$1");
}

function normalisasiElemenGui(g) {
  const acak = Math.floor(Math.random() * 999);
  return {
    id: g.id || ("gui_" + Date.now() + "_" + acak),
    nama: g.nama || "UI_Item",
    displayType: g.displayType || "screen",
    tipe: g.tipe || "button",
    folder: g.folder || "Utama",
    target3D: g.target3D || "",
    linkedObjFolder: g.linkedObjFolder || "",
    offsetY3D: g.offsetY3D !== undefined ? Number(g.offsetY3D) : 2.2,
    teks: g.teks !== undefined ? g.teks : "",
    imgUrl: g.imgUrl || "",
    unitMode: g.unitMode || "px",
    x: Number(g.x) || 40,
    y: Number(g.y) || 40,
    w: Math.max(4, Number(g.w) || 150),
    h: Math.max(4, Number(g.h) || 44),
    bg: g.bg || "#0284c7",
    bg2: g.bg2 || "",
    color: g.color || "#ffffff",
    strokeColor: g.strokeColor || "#38bdf8",
    strokeWidth: Number(g.strokeWidth) || 0,
    radius: g.radius !== undefined ? Number(g.radius) : 10,
    padding: g.padding !== undefined ? Number(g.padding) : 8,
    shadow: g.shadow !== undefined ? !!g.shadow : true,
    tween: g.tween || "none",
    sliderMin: g.sliderMin !== undefined ? Number(g.sliderMin) : 0,
    sliderMax: g.sliderMax !== undefined ? Number(g.sliderMax) : 100,
    sliderVal: g.sliderVal !== undefined ? Number(g.sliderVal) : 50,
    sliderVar: g.sliderVar || "Volume",
    script: g.script || "",
    hidden: !!g.hidden
  };
}

function bersihkanCacheWorldGui() {
  Object.keys(_guiWorldCache).forEach(k => {
    const entry = _guiWorldCache[k];
    if (entry.sprite && typeof scene !== "undefined") {
      scene.remove(entry.sprite);
    }
    if (entry.plane && entry.plane.parent) {
      entry.plane.parent.remove(entry.plane);
    }
    if (entry.tex) entry.tex.dispose();
    if (entry.mat) entry.mat.dispose();
    delete _guiWorldCache[k];
  });
}

function muatDataGuiUntukPlot(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  _lastGuiPlotId = pid;
  guiTerpilihId = null;
  bersihkanCacheWorldGui();

  if (!pid) {
    daftarGuiElements = [];
    daftarGuiFolders = ["Utama"];
    renderSemuaGuiDiLayar();
    return;
  }

  try {
    let raw = localStorage.getItem(getKeyGuiPlot(pid));
    if (raw === null && localStorage.getItem(LEGACY_GUI_KEY)) {
      raw = localStorage.getItem(LEGACY_GUI_KEY);
      localStorage.setItem(getKeyGuiPlot(pid), raw);
      localStorage.removeItem(LEGACY_GUI_KEY);
    }
    const parsed = raw ? JSON.parse(raw) : [];
    daftarGuiElements = parsed.map(normalisasiElemenGui);
  } catch (e) {
    daftarGuiElements = [];
  }

  try {
    const rawDirs = localStorage.getItem(getKeyGuiFolders(pid));
    daftarGuiFolders = rawDirs ? JSON.parse(rawDirs) : ["Utama"];
    if (!daftarGuiFolders.includes("Utama")) {
      daftarGuiFolders.unshift("Utama");
    }
  } catch (e) {
    daftarGuiFolders = ["Utama"];
  }

  isiFormPropertiGui();
  renderDaftarLayerGui();
  renderSemuaGuiDiLayar();
}

function simpanDataGui() {
  const clean = daftarGuiElements.map(g => {
    const copy = { ...g };
    delete copy._compiledFn;
    return copy;
  });
  localStorage.setItem(getKeyGuiPlot(), JSON.stringify(clean));
  localStorage.setItem(getKeyGuiFolders(), JSON.stringify(daftarGuiFolders));
  renderSemuaGuiDiLayar();
  renderDaftarLayerGui();
}

function initGuiEditor() {
  suntikStyleAnimasiGui();
  buatLayerRenderGui();
  buatPanelGuiEditor();
  suntikTombolGuiEditor();
  kaitkanEventPlotUntukGui();
  muatDataGuiUntukPlot();
}
function suntikStyleAnimasiGui() {
  if (document.getElementById("gui-pro-keyframes")) return;
  const st = document.createElement("style");
  st.id = "gui-pro-keyframes";
  st.textContent = [
    "@keyframes guiFadeIn{from{opacity:0}to{opacity:1}}",
    "@keyframes guiSlideUp{",
    "from{opacity:0;transform:translateY(14px)}",
    "to{opacity:1;transform:translateY(0)}}",
    "@keyframes guiPulse{",
    "0%,100%{transform:scale(1)}",
    "50%{transform:scale(1.04)}}"
  ].join("");
  document.head.appendChild(st);
}

function kaitkanEventPlotUntukGui() {
  const adaPilih = typeof pilihDanMuatPlot === "function";
  if (adaPilih && !pilihDanMuatPlot._guiHooked) {
    const asli = pilihDanMuatPlot;
    pilihDanMuatPlot = function (id) {
      asli(id);
      muatDataGuiUntukPlot(id);
    };
    pilihDanMuatPlot._guiHooked = true;
  }

  const adaCopy = typeof copyPlot === "function";
  if (adaCopy && !copyPlot._guiHooked) {
    const asli = copyPlot;
    copyPlot = function (id) {
      const sebelum = typeof daftarPlot !== "undefined"
        ? daftarPlot.map(p => p.id)
        : [];
      asli(id);
      if (typeof daftarPlot === "undefined") return;
      const baru = daftarPlot.find(p => !sebelum.includes(p.id));
      if (!baru) return;
      const rawEl = localStorage.getItem(getKeyGuiPlot(id));
      const rawDir = localStorage.getItem(getKeyGuiFolders(id));
      if (rawEl) localStorage.setItem(getKeyGuiPlot(baru.id), rawEl);
      if (rawDir) localStorage.setItem(getKeyGuiFolders(baru.id), rawDir);
    };
    copyPlot._guiHooked = true;
  }

  const adaDel = typeof deletePlot === "function";
  if (adaDel && !deletePlot._guiHooked) {
    const asli = deletePlot;
    deletePlot = function (id) {
      asli(id);
      localStorage.removeItem(getKeyGuiPlot(id));
      localStorage.removeItem(getKeyGuiFolders(id));
      muatDataGuiUntukPlot();
    };
    deletePlot._guiHooked = true;
  }
}

function suntikTombolGuiEditor() {
  const editBox = document.getElementById("box-generator");
  const belumAda = !document.getElementById("btn-buka-guieditor");
  if (editBox && belumAda) {
    const body = editBox.querySelector(".panel-body") || editBox;
    const btn = document.createElement("button");
    btn.id = "btn-buka-guieditor";
    btn.textContent = "🎨 UI Studio Pro (U)";
    btn.style.cssText = [
      "background:linear-gradient(135deg,#0284c7,#2563eb);",
      "color:#fff;border:none;margin-top:6px;"
    ].join("");
    btn.onclick = toggleGuiEditor;
    body.appendChild(btn);
  }
}

function buatLayerRenderGui() {
  if (document.getElementById("custom-gui-canvas")) return;
  const layer = document.createElement("div");
  layer.id = "custom-gui-canvas";
  layer.style.cssText =
    "position:fixed;inset:0;pointer-events:none;z-index:450;";
  document.body.appendChild(layer);
}
function buatPanelGuiEditor() {
  if (document.getElementById("gui-editor-panel")) return;
  const panel = document.createElement("div");
  panel.id = "gui-editor-panel";
  panel.style.cssText = [
    "position:fixed;top:52px;right:12px;width:360px;",
    "max-width:95vw;max-height:87vh;overflow-y:auto;",
    "background:#0f172a;border:1px solid #38bdf8;",
    "border-radius:14px;padding:12px;",
    "box-shadow:0 16px 40px rgba(0,0,0,0.8);",
    "z-index:5600;display:none;color:#f1f5f9;"
  ].join("");

  const b = [];
  b.push(
    "<div style='display:flex;justify-content:space-between;",
    "align-items:center;margin-bottom:8px;'>",
    "<b style='color:#38bdf8;'>UI STUDIO PRO (PER-PLOT)</b>",
    "<button class='btn-merah' onclick='toggleGuiEditor()'",
    " style='width:auto;margin:0;padding:3px 9px;'>X (U)</button>",
    "</div>"
  );
  b.push(
    "<div style='display:grid;",
    "grid-template-columns:repeat(3,1fr);gap:4px;",
    "margin-bottom:6px;'>",
    "<button class='btn-hijau'",
    " onclick=\"tambahElemenGui('button')\"",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Button</button>",
    "<button onclick=\"tambahElemenGui('label')\"",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Label</button>",
    "<button onclick=\"tambahElemenGui('frame')\"",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Frame</button>",
    "<button onclick=\"tambahElemenGui('image')\"",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Image</button>",
    "<button onclick=\"tambahElemenGui('slider')\"",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Slider</button>",
    "<button onclick='buatFolderGuiBaru()'",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Grup</button></div>"
  );
  b.push(
    "<div style='display:grid;grid-template-columns:1fr 1fr;",
    "gap:4px;margin-bottom:8px;'>",
    "<button onclick='bukaGeneratorAiGui()'",
    " style='margin:0;padding:5px;font-size:0.73em;",
    "background:#1d4ed8;'>AI Draft HUD</button>",
    "<button onclick='imporJsonGui()'",
    " style='margin:0;padding:5px;font-size:0.73em;",
    "background:#334155;'>Import JSON</button></div>"
  );
  b.push(
    "<div id='gui-prop-form' style='display:none;",
    "background:#1e293b;padding:9px;border-radius:10px;",
    "border:1px solid #38bdf855;margin-bottom:9px;",
    "font-size:0.78em;'>",
    "<div style='display:flex;justify-content:space-between;",
    "align-items:center;margin-bottom:5px;'>",
    "<b style='color:#38bdf8;'>Properti UI</b>",
    "<button class='btn-merah'",
    " onclick='hapusElemenGuiTerpilih()'",
    " style='width:auto;margin:0;padding:2px 7px;'>",
    "Hapus</button></div>",
    "<div style='display:grid;grid-template-columns:1fr 1fr;",
    "gap:5px;'>",
    "<div><label>Jenis UI:</label>",
    "<select id='gp-display' onchange='updatePropertiGui()'>",
    "<option value='screen'>ScreenGui (Layar)</option>",
    "<option value='surface'>SurfaceGui (Part)</option>",
    "<option value='billboard'>BillboardGui (3D)</option>",
    "</select></div>",
    "<div><label>Grup / Folder UI:</label>",
    "<select id='gp-folder' onchange='updatePropertiGui()'>",
    "</select></div></div>",
    "<div style='display:grid;grid-template-columns:1fr 1fr;",
    "gap:5px;margin-top:4px;'>",
    "<div><label>Nama ID:</label>",
    "<input type='text' id='gp-nama'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Target Part 3D:</label>",
    "<input type='text' id='gp-target3d'",
    " placeholder='Nama Part' oninput='updatePropertiGui()'>",
    "</div></div>",
    "<label style='display:block;margin-top:4px;'>",
    "Tautkan Folder Objek 3D (opsional):</label>",
    "<input type='text' id='gp-linkobj'",
    " placeholder='Folder Utama' oninput='updatePropertiGui()'>",
    "<label style='display:block;margin-top:4px;'>",
    "Teks ({globalVars.Koin}):</label>",
    "<input type='text' id='gp-teks'",
    " oninput='updatePropertiGui()'>",
    "<label style='display:block;margin-top:4px;'>",
    "URL Gambar / Upload Lokal:</label>",
    "<input type='text' id='gp-img' placeholder='https://...'",
    " oninput='updatePropertiGui()'>",
    "<input type='file' id='gp-img-file' accept='image/*'",
    " onchange='uploadGambarGui(this)'",
    " style='margin-top:3px;'>",
    "<div style='display:grid;",
    "grid-template-columns:repeat(3,1fr);gap:4px;",
    "margin-top:4px;'>",
    "<div><label>Satuan:</label>",
    "<select id='gp-unit' onchange='updatePropertiGui()'>",
    "<option value='px'>px</option>",
    "<option value='%'>% Layar</option></select></div>",
    "<div><label>Lebar:</label>",
    "<input type='number' id='gp-w'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Tinggi:</label>",
    "<input type='number' id='gp-h'",
    " oninput='updatePropertiGui()'></div></div>",
    "<div style='display:grid;",
    "grid-template-columns:repeat(3,1fr);gap:4px;",
    "margin-top:4px;'>",
    "<div><label>Latar 1:</label>",
    "<input type='color' id='gp-bg'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Gradasi:</label>",
    "<input type='color' id='gp-bg2'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Teks:</label>",
    "<input type='color' id='gp-color'",
    " oninput='updatePropertiGui()'></div></div>",
    "<div style='display:grid;",
    "grid-template-columns:repeat(3,1fr);gap:4px;",
    "margin-top:4px;'>",
    "<div><label>Stroke:</label>",
    "<input type='color' id='gp-stroke'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Tebal:</label>",
    "<input type='number' id='gp-strokew' min='0' max='10'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Radius:</label>",
    "<input type='number' id='gp-radius' min='0' max='60'",
    " oninput='updatePropertiGui()'></div></div>",
    "<div style='display:grid;grid-template-columns:1fr 1fr;",
    "gap:5px;margin-top:4px;'>",
    "<div><label>Padding (px):</label>",
    "<input type='number' id='gp-pad' min='0' max='40'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Tween / Animasi:</label>",
    "<select id='gp-tween' onchange='updatePropertiGui()'>",
    "<option value='none'>Tanpa Tween</option>",
    "<option value='fade'>Fade In</option>",
    "<option value='slide'>Slide Up</option>",
    "<option value='pulse'>Pulse</option></select>",
    "</div></div>",
    "<label class='checkbox-label'>",
    "<input type='checkbox' id='gp-shadow'",
    " onchange='updatePropertiGui()'>",
    "<span>Bayangan Jatuh (Drop Shadow)</span></label>",
    "<label class='checkbox-label'>",
    "<input type='checkbox' id='gp-hidden'",
    " onchange='updatePropertiGui()'>",
    "<span>Sembunyikan Elemen UI (Hide)</span></label>",
    "<label style='display:block;margin-top:5px;color:#fb923c;'>",
    "Script Klik / Slider (Java / JS):</label>",
    "<textarea id='gp-script' rows='3'",
    " onchange='updatePropertiGui()'",
    " style='width:100%;background:#090d16;color:#4ade80;",
    "border:1px solid #38bdf8;border-radius:6px;padding:5px;",
    "font-family:monospace;font-size:0.82em;'></textarea>",
    "</div>",
    "<b style='font-size:0.8em;color:#cbd5e1;'>",
    "Grup dan Elemen UI:</b>",
    "<div id='gui-layer-list' style='display:flex;",
    "flex-direction:column;gap:4px;margin-top:5px;'></div>"
  );

  panel.innerHTML = b.join("");
  document.body.appendChild(panel);
}
function buatFolderGuiBaru() {
  const nama = prompt("Nama Grup / Folder UI baru:");
  if (!nama || !nama.trim()) return;
  const bersih = nama.trim();
  if (!daftarGuiFolders.includes(bersih)) {
    daftarGuiFolders.push(bersih);
  }
  const aktif = daftarGuiElements.find(g => g.id === guiTerpilihId);
  if (aktif) aktif.folder = bersih;
  simpanDataGui();
  isiFormPropertiGui();
}

function toggleVisibilitasFolderGui(namaFolder) {
  folderGuiTersembunyi[namaFolder] = !folderGuiTersembunyi[namaFolder];
  const sembunyi = !!folderGuiTersembunyi[namaFolder];

  if (typeof semuaObjekKota !== "undefined") {
    const linked = new Set(
      daftarGuiElements
        .filter(g => g.folder === namaFolder && g.linkedObjFolder)
        .map(g => g.linkedObjFolder)
    );
    semuaObjekKota.forEach(o => {
      const f = o.userData.folder || "Folder Utama";
      if (linked.has(f)) o.visible = !sembunyi;
    });
  }
  renderSemuaGuiDiLayar();
  renderDaftarLayerGui();
}

function toggleHideElemenGui(id, ev) {
  if (ev) ev.stopPropagation();
  const el = daftarGuiElements.find(g => g.id === id);
  if (!el) return;
  el.hidden = !el.hidden;
  if (guiTerpilihId === id) {
    const cbHide = document.getElementById("gp-hidden");
    if (cbHide) cbHide.checked = el.hidden;
  }
  simpanDataGui();
}

function bukaGeneratorAiGui() {
  if (typeof plotAktifId === "undefined" || !plotAktifId) {
    return alert("Pilih Plot terlebih dahulu!");
  }
  const namaGrup = "HUD_Otomatis";
  if (!daftarGuiFolders.includes(namaGrup)) {
    daftarGuiFolders.push(namaGrup);
  }

  const preset = [
    {
      nama: "Bar_Koin",
      tipe: "label",
      folder: namaGrup,
      unitMode: "%",
      x: 2, y: 84, w: 22, h: 7,
      bg: "#0f172a", bg2: "#1e293b",
      teks: "Koin: {globalVars.Koin}",
      tween: "slide"
    },
    {
      nama: "Slider_Audio",
      tipe: "slider",
      folder: namaGrup,
      unitMode: "%",
      x: 26, y: 84, w: 24, h: 7,
      bg: "#1e293b", bg2: "#0f172a",
      teks: "Audio",
      sliderVar: "Audio",
      tween: "fade"
    }
  ];
  preset.forEach(p => daftarGuiElements.push(normalisasiElemenGui(p)));
  simpanDataGui();
}

function imporJsonGui() {
  const raw = prompt("Tempel JSON array elemen UI:");
  if (!raw) return;
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) throw new Error("Harus array JSON");
    arr.forEach(item => {
      const el = normalisasiElemenGui(item);
      if (!daftarGuiFolders.includes(el.folder)) {
        daftarGuiFolders.push(el.folder);
      }
      daftarGuiElements.push(el);
    });
    simpanDataGui();
  } catch (e) {
    alert("Format JSON tidak valid: " + e.message);
  }
}

function uploadGambarGui(inputEl) {
  const file = inputEl && inputEl.files ? inputEl.files[0] : null;
  const el = daftarGuiElements.find(g => g.id === guiTerpilihId);
  if (!file || !el) return;
  const reader = new FileReader();
  reader.onload = () => {
    el.imgUrl = String(reader.result || "");
    const inpUrl = document.getElementById("gp-img");
    if (inpUrl) inpUrl.value = el.imgUrl;
    simpanDataGui();
  };
  reader.readAsDataURL(file);
}
function toggleGuiEditor() {
  if (typeof plotAktifId === "undefined" || !plotAktifId) {
    return alert("Pilih Plot terlebih dahulu!");
  }
  const panel = document.getElementById("gui-editor-panel");
  if (!panel) return;
  modeGuiEditor = panel.style.display === "none";
  panel.style.display = modeGuiEditor ? "block" : "none";
  if (modeGuiEditor) {
    renderDaftarLayerGui();
    isiFormPropertiGui();
  }
  renderSemuaGuiDiLayar();
}

function tambahElemenGui(tipe) {
  if (typeof plotAktifId === "undefined" || !plotAktifId) {
    return alert("Pilih Plot terlebih dahulu!");
  }
  const teksAwal = tipe === "button"
    ? "Klik Saya"
    : (tipe === "label"
      ? "Koin: {globalVars.Koin}"
      : (tipe === "slider" ? "Level" : ""));
  const baru = normalisasiElemenGui({
    tipe,
    nama: tipe.toUpperCase() + "_" + (daftarGuiElements.length + 1),
    folder: daftarGuiFolders[0] || "Utama",
    teks: teksAwal,
    x: Math.round(window.innerWidth / 2 - 75),
    y: Math.round(window.innerHeight / 2 - 24),
    w: tipe === "frame" ? 210 : (tipe === "image" ? 120 : 155),
    h: tipe === "frame" ? 130 : (tipe === "image" ? 120 : 44),
    bg: tipe === "button" ? "#0284c7" : "#1e293b",
    bg2: tipe === "button" ? "#1d4ed8" : "#0f172a",
    script: tipe === "button"
      ? 'globalVars["Koin"] = (globalVars["Koin"] || 0) + 1;'
      : ""
  });
  daftarGuiElements.push(baru);
  guiTerpilihId = baru.id;
  simpanDataGui();
  isiFormPropertiGui();
}

function pilihElemenGui(id) {
  guiTerpilihId = id;
  isiFormPropertiGui();
  renderDaftarLayerGui();
  renderSemuaGuiDiLayar();
}

function isiFormPropertiGui() {
  const form = document.getElementById("gui-prop-form");
  const el = daftarGuiElements.find(g => g.id === guiTerpilihId);
  if (!form || !el) {
    if (form) form.style.display = "none";
    return;
  }
  form.style.display = "block";
  const selDir = document.getElementById("gp-folder");
  selDir.innerHTML = daftarGuiFolders
    .map(f => `<option value="${f}">${f}</option>`)
    .join("");

  document.getElementById("gp-display").value = el.displayType;
  selDir.value = el.folder;
  document.getElementById("gp-nama").value = el.nama;
  document.getElementById("gp-target3d").value = el.target3D;
  document.getElementById("gp-linkobj").value = el.linkedObjFolder;
  document.getElementById("gp-teks").value = el.teks;
  document.getElementById("gp-img").value = el.imgUrl;
  document.getElementById("gp-unit").value = el.unitMode;
  document.getElementById("gp-w").value = el.w;
  document.getElementById("gp-h").value = el.h;
  document.getElementById("gp-bg").value = el.bg;
  document.getElementById("gp-bg2").value = el.bg2 || el.bg;
  document.getElementById("gp-color").value = el.color;
  document.getElementById("gp-stroke").value = el.strokeColor;
  document.getElementById("gp-strokew").value = el.strokeWidth;
  document.getElementById("gp-radius").value = el.radius;
  document.getElementById("gp-pad").value = el.padding;
  document.getElementById("gp-tween").value = el.tween;
  document.getElementById("gp-shadow").checked = !!el.shadow;
  const cbHide = document.getElementById("gp-hidden");
  if (cbHide) cbHide.checked = !!el.hidden;
  document.getElementById("gp-script").value = el.script || "";
}

function updatePropertiGui() {
  const el = daftarGuiElements.find(g => g.id === guiTerpilihId);
  if (!el) return;
  el.displayType = document.getElementById("gp-display").value;
  el.folder = document.getElementById("gp-folder").value || "Utama";
  el.nama = document.getElementById("gp-nama").value;
  el.target3D = document.getElementById("gp-target3d").value.trim();
  el.linkedObjFolder = document.getElementById("gp-linkobj").value.trim();
  el.teks = document.getElementById("gp-teks").value;
  el.imgUrl = document.getElementById("gp-img").value.trim();
  el.unitMode = document.getElementById("gp-unit").value;
  el.w = Math.max(4, Number(document.getElementById("gp-w").value) || 100);
  el.h = Math.max(4, Number(document.getElementById("gp-h").value) || 36);
  el.bg = document.getElementById("gp-bg").value;
  el.bg2 = document.getElementById("gp-bg2").value;
  el.color = document.getElementById("gp-color").value;
  el.strokeColor = document.getElementById("gp-stroke").value;
  el.strokeWidth = Number(document.getElementById("gp-strokew").value) || 0;
  el.radius = Number(document.getElementById("gp-radius").value) || 0;
  el.padding = Number(document.getElementById("gp-pad").value) || 0;
  el.tween = document.getElementById("gp-tween").value;
  el.shadow = document.getElementById("gp-shadow").checked;
  const cbHide = document.getElementById("gp-hidden");
  if (cbHide) el.hidden = cbHide.checked;
  el.script = document.getElementById("gp-script").value;
  el._compiledFn = null;
  simpanDataGui();
}

function hapusElemenGuiTerpilih() {
  if (!guiTerpilihId) return;
  daftarGuiElements = daftarGuiElements.filter(g => g.id !== guiTerpilihId);
  guiTerpilihId = null;
  bersihkanCacheWorldGui();
  isiFormPropertiGui();
  simpanDataGui();
}
function renderDaftarLayerGui() {
  const list = document.getElementById("gui-layer-list");
  if (!list) return;
  const semuaDir = [
    ...new Set([
      ...daftarGuiFolders,
      ...daftarGuiElements.map(g => g.folder || "Utama")
    ])
  ];

  list.innerHTML = semuaDir.map(dir => {
    const isi = daftarGuiElements.filter(
      g => (g.folder || "Utama") === dir
    );
    const hideDir = !!folderGuiTersembunyi[dir];
    const itemsHtml = isi.map(g => {
      const sel = g.id === guiTerpilihId;
      const tag = g.displayType === "screen"
        ? "SCR"
        : (g.displayType === "surface" ? "SRF" : "BLB");
      const labelMata = g.hidden ? "Show" : "Hide";
      const warnaItem = sel ? "#0284c7" : "#0f172a";
      return [
        `<div onclick="pilihElemenGui('${g.id}')"`,
        " style='padding:4px 8px 4px 16px;border-radius:6px;",
        "cursor:pointer;font-size:0.76em;display:flex;",
        "justify-content:space-between;align-items:center;",
        `opacity:${g.hidden ? 0.55 : 1};background:${warnaItem};'>`,
        `<span>[${tag}] ${g.nama}</span>`,
        `<span onclick="toggleHideElemenGui('${g.id}', event)"`,
        " style='padding:1px 6px;background:#334155;",
        `border-radius:4px;'>${labelMata}</span></div>`
      ].join("");
    }).join("");

    const labelDir = hideDir ? "Show" : "Hide";
    return [
      "<div style='background:#1e293b;border-radius:6px;padding:4px;'>",
      `<div onclick="toggleVisibilitasFolderGui('${dir}')"`,
      " style='display:flex;justify-content:space-between;",
      "cursor:pointer;font-size:0.78em;color:#38bdf8;",
      "font-weight:bold;padding:2px 4px;'>",
      `<span>[${dir}] (${isi.length})</span>`,
      `<span>${labelDir}</span></div>`,
      `${itemsHtml}</div>`
    ].join("");
  }).join("");
}

function formatTeksDenganVariabel(template) {
  if (!template) return "";
  return String(template).replace(
    /\{(globalVars|sceneVars|extVars)\.([a-zA-Z0-9_]+)\}/g,
    (_, scope, key) => {
      const store = scope === "globalVars"
        ? (typeof globalVars !== "undefined" ? globalVars : {})
        : (scope === "sceneVars"
          ? (typeof sceneVars !== "undefined" ? sceneVars : {})
          : (typeof extVars !== "undefined" ? extVars : {}));
      return store[key] !== undefined ? store[key] : 0;
    }
  );
}

function jalankanScriptGui(elData, nilaiInput) {
  if (!elData.script || !elData.script.trim()) return;
  try {
    if (!elData._compiledFn) {
      elData._compiledFn = new Function(
        "player", "scene", "globalVars", "sceneVars", "extVars",
        "saklar", "tombol", "cari", "ledak", "bunyiSynth",
        "simpanGlobalVars", "cetakLogGui", "value",
        transpileGuiScript(elData.script)
      );
    }
    const helperCari = n => typeof cariObjekBerdasarkanNama === "function"
      ? cariObjekBerdasarkanNama(n)
      : null;
    const helperLedak = (pos = player.position, r = 7) => {
      if (typeof buatLedakan === "function") buatLedakan(pos, r);
    };
    const helperLog = p => {
      if (typeof tulisLogConsole === "function") {
        tulisLogConsole("[GUI] " + p);
      }
    };
    elData._compiledFn(
      typeof player !== "undefined" ? player : null,
      typeof scene !== "undefined" ? scene : null,
      typeof globalVars !== "undefined" ? globalVars : {},
      typeof sceneVars !== "undefined" ? sceneVars : {},
      typeof extVars !== "undefined" ? extVars : {},
      typeof statusSaklarNama !== "undefined" ? statusSaklarNama : {},
      typeof statusTombolNama !== "undefined" ? statusTombolNama : {},
      helperCari,
      helperLedak,
      typeof bunyiSynth === "function" ? bunyiSynth : () => {},
      typeof simpanGlobalVars === "function" ? simpanGlobalVars : () => {},
      helperLog,
      nilaiInput
    );
    if (typeof updateLeaderboardUI === "function") {
      updateLeaderboardUI(true);
    }
    renderSemuaGuiDiLayar();
  } catch (err) {
    console.warn("GUI Script Error:", err);
  }
}
function gambarKanvasWorldGui(canvas, g) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, g.bg || "#0f172a");
  grad.addColorStop(1, g.bg2 || g.bg || "#1e293b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (g.strokeWidth > 0) {
    ctx.strokeStyle = g.strokeColor || "#38bdf8";
    ctx.lineWidth = g.strokeWidth * 2;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
  }
  ctx.fillStyle = g.color || "#ffffff";
  ctx.font = "bold 28px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    formatTeksDenganVariabel(g.teks || g.nama),
    canvas.width / 2,
    canvas.height / 2
  );
}

function sinkronWorldGui3D() {
  if (typeof scene === "undefined" ||
      typeof cariObjekBerdasarkanNama !== "function") {
    return;
  }
  daftarGuiElements.forEach(g => {
    if (g.displayType === "screen") return;
    const hide = g.hidden || !!folderGuiTersembunyi[g.folder || "Utama"];
    const target = g.target3D ? cariObjekBerdasarkanNama(g.target3D) : null;
    if (!target || hide) {
      const old = _guiWorldCache[g.id];
      if (old && old.sprite) old.sprite.visible = false;
      if (old && old.plane) old.plane.visible = false;
      return;
    }

    let entry = _guiWorldCache[g.id];
    if (!entry) {
      const cv = document.createElement("canvas");
      cv.width = 512;
      cv.height = 160;
      const tex = new THREE.CanvasTexture(cv);
      entry = { cv, tex, sprite: null, plane: null, mat: null };
      _guiWorldCache[g.id] = entry;
    }
    gambarKanvasWorldGui(entry.cv, g);
    entry.tex.needsUpdate = true;

    if (g.displayType === "billboard") {
      if (!entry.sprite) {
        entry.mat = new THREE.SpriteMaterial({
          map: entry.tex,
          transparent: true
        });
        entry.sprite = new THREE.Sprite(entry.mat);
        entry.sprite.scale.set(3.8, 1.2, 1);
        scene.add(entry.sprite);
      }
      entry.sprite.visible = true;
      entry.sprite.position.set(
        target.position.x,
        target.position.y + g.offsetY3D,
        target.position.z
      );
    } else if (g.displayType === "surface") {
      if (!entry.plane) {
        entry.mat = new THREE.MeshBasicMaterial({
          map: entry.tex,
          transparent: true,
          side: THREE.DoubleSide
        });
        entry.plane = new THREE.Mesh(
          new THREE.PlaneGeometry(3.2, 1.1),
          entry.mat
        );
        entry.plane.position.set(0, 0, -1.05);
        target.add(entry.plane);
      } else if (entry.plane.parent !== target) {
        target.add(entry.plane);
      }
      entry.plane.visible = true;
    }
  });
}
function renderSemuaGuiDiLayar() {
  const canvas = document.getElementById("custom-gui-canvas");
  if (!canvas) return;
  canvas.innerHTML = "";
  if (typeof plotAktifId === "undefined" || !plotAktifId) return;
  if (typeof modeDev !== "undefined" && modeDev && !modeGuiEditor) return;

  daftarGuiElements.forEach(g => {
    if (g.displayType !== "screen") return;
    if (g.hidden || folderGuiTersembunyi[g.folder || "Utama"]) return;

    const unit = g.unitMode === "%" ? "%" : "px";
    const dom = document.createElement(g.tipe === "button" ? "button" : "div");
    dom.dataset.guiId = g.id;

    const animCss = g.tween === "fade"
      ? "guiFadeIn 0.35s ease"
      : (g.tween === "slide"
        ? "guiSlideUp 0.35s ease"
        : (g.tween === "pulse" ? "guiPulse 1.6s infinite" : "none"));
    const bgCss = g.bg2
      ? `linear-gradient(135deg,${g.bg},${g.bg2})`
      : g.bg;
    const borderCss = modeGuiEditor && g.id === guiTerpilihId
      ? "2px dashed #fde047"
      : `${g.strokeWidth}px solid ${g.strokeColor}`;
    const shadowCss = g.shadow ? "0 8px 22px rgba(0,0,0,0.45)" : "none";

    dom.style.cssText = [
      "position:fixed",
      `left:${g.x}${unit}`,
      `top:${g.y}${unit}`,
      `width:${g.w}${unit}`,
      `height:${g.h}${unit}`,
      `background:${bgCss}`,
      `color:${g.color}`,
      `border:${borderCss}`,
      `border-radius:${g.radius}px`,
      `padding:${g.padding}px`,
      `box-shadow:${shadowCss}`,
      `animation:${animCss}`,
      "display:flex;align-items:center;justify-content:center;gap:6px",
      "font-weight:700;font-size:0.88em;pointer-events:auto",
      `z-index:${g.tipe === "frame" ? 451 : 455};margin:0;overflow:hidden`
    ].join(";");

    if (g.tipe === "image" && g.imgUrl) {
      const img = document.createElement("img");
      img.src = g.imgUrl;
      img.style.cssText = "width:100%;height:100%;object-fit:contain;";
      dom.appendChild(img);
    } else if (g.tipe === "slider") {
      const lbl = document.createElement("span");
      lbl.textContent = formatTeksDenganVariabel(g.teks || "Slider");
      const rng = document.createElement("input");
      rng.type = "range";
      rng.min = g.sliderMin;
      rng.max = g.sliderMax;
      rng.value = g.sliderVal;
      rng.style.width = "60%";
      rng.oninput = e => {
        g.sliderVal = Number(e.target.value);
        if (typeof globalVars !== "undefined") {
          globalVars[g.sliderVar || "Slider"] = g.sliderVal;
        }
        jalankanScriptGui(g, g.sliderVal);
      };
      dom.append(lbl, rng);
    } else {
      dom.textContent = formatTeksDenganVariabel(g.teks);
    }

    if (modeGuiEditor) {
      dom.onmousedown = e => {
        if (e.target.tagName === "INPUT") return;
        e.stopPropagation();
        pilihElemenGui(g.id);
        dragGuiState = {
          id: g.id,
          startX: e.clientX,
          startY: e.clientY,
          origX: g.x,
          origY: g.y
        };
      };
    } else if (g.tipe === "button") {
      dom.onclick = e => {
        e.stopPropagation();
        jalankanScriptGui(g, true);
      };
    }
    canvas.appendChild(dom);
  });
  sinkronWorldGui3D();
}

window.addEventListener("mousemove", e => {
  if (!dragGuiState) return;
  const el = daftarGuiElements.find(g => g.id === dragGuiState.id);
  if (!el) return;
  const dx = e.clientX - dragGuiState.startX;
  const dy = e.clientY - dragGuiState.startY;
  if (el.unitMode === "%") {
    const px = dragGuiState.origX + (dx / window.innerWidth) * 100;
    const py = dragGuiState.origY + (dy / window.innerHeight) * 100;
    el.x = Math.max(0, Math.min(95, Math.round(px)));
    el.y = Math.max(0, Math.min(95, Math.round(py)));
  } else {
    const maxX = window.innerWidth - 30;
    const maxY = window.innerHeight - 20;
    el.x = Math.max(0, Math.min(maxX, dragGuiState.origX + dx));
    el.y = Math.max(0, Math.min(maxY, dragGuiState.origY + dy));
  }
  const dom = document.querySelector(`[data-gui-id="${el.id}"]`);
  const unit = el.unitMode === "%" ? "%" : "px";
  if (dom) {
    dom.style.left = el.x + unit;
    dom.style.top = el.y + unit;
  }
});

window.addEventListener("mouseup", () => {
  if (dragGuiState) {
    dragGuiState = null;
    simpanDataGui();
  }
});

window.addEventListener("keydown", e => {
  const tag = document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.code === "KeyU") {
    const devOn = typeof modeDev !== "undefined" && modeDev;
    if (devOn || modeGuiEditor) toggleGuiEditor();
  }
  if (e.code === "KeyE") {
    setTimeout(() => {
      const devOff = typeof modeDev !== "undefined" && !modeDev;
      if (devOff && modeGuiEditor) {
        modeGuiEditor = false;
        const panel = document.getElementById("gui-editor-panel");
        if (panel) panel.style.display = "none";
      }
      renderSemuaGuiDiLayar();
    }, 30);
  }
});

setInterval(() => {
  const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
  if (pid !== _lastGuiPlotId) muatDataGuiUntukPlot(pid);
  sinkronWorldGui3D();

  const adaTemplate = daftarGuiElements.some(
    g => g.displayType === "screen" && g.teks && g.teks.includes("{")
  );
  if (!modeGuiEditor && adaTemplate) {
    document
      .querySelectorAll("#custom-gui-canvas [data-gui-id]")
      .forEach(dom => {
        const g = daftarGuiElements.find(i => i.id === dom.dataset.guiId);
        if (g && g.tipe !== "image" && g.tipe !== "slider") {
          dom.textContent = formatTeksDenganVariabel(g.teks);
        }
      });
  }
}, 250);

initGuiEditor();
const _g3Bus = typeof BroadcastChannel !== "undefined"
  ? new BroadcastChannel("GTA_SANDBOX_UI3D_BUS")
  : null;
const _g3Tab = typeof _socTabId !== "undefined"
  ? _socTabId
  : "gui_" + Math.random().toString(36).slice(2, 8);
const _g3Remote = new Map();
const _g3MeshLokal = new Map();
const _g3MeshRemote = new Map();
let _g3Pilih = "";

function g3Room() {
  return typeof socGetRoomIdAktif === "function" ? socGetRoomIdAktif() : "lobby";
}

function g3Key() {
  const pid = typeof plotAktifId !== "undefined" && plotAktifId ? plotAktifId : "default";
  return "GTA_SANDBOX_UI3D_PLOT_" + pid;
}

function g3Baca() {
  try {
    const raw = localStorage.getItem(g3Key());
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function g3Simpan(list) {
  localStorage.setItem(g3Key(), JSON.stringify(list));
}

function g3Script(item) {
  if (!item || !item.script || !String(item.script).trim()) return;
  try {
    new Function("ui", "player", item.script)(
      item,
      typeof player !== "undefined" ? player : null
    );
  } catch (e) {}
}

function g3GambarCanvas(item, ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = item.bg || "#0f172a";
  ctx.globalAlpha = item.opacity !== undefined ? Number(item.opacity) : 0.9;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  if (item.barOn) {
    const maxHp = Math.max(1, Number(item.maxHp) || 100);
    const pct = Math.max(0, Math.min(1, (Number(item.hp) || 0) / maxHp));
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(14, h - 36, w - 28, 22);
    ctx.fillStyle = item.barColor || "#22c55e";
    ctx.fillRect(14, h - 36, (w - 28) * pct, 22);
  }
  ctx.fillStyle = item.textColor || "#f8fafc";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(item.teks || "UI"), w / 2, item.barOn ? h * 0.36 : h * 0.5);
}

function g3RenderScreen(list) {
  let layer = document.getElementById("gui-screen-overlay-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "gui-screen-overlay-layer";
    layer.style.cssText =
      "position:fixed;inset:0;pointer-events:none;z-index:5200;overflow:hidden;";
    document.body.appendChild(layer);
  }
  const items = list.filter(it => it.mode === "screen");
  const ids = new Set(items.map(it => it.id));
  Array.from(layer.children).forEach(el => {
    if (!ids.has(el.dataset.uid)) el.remove();
  });
  items.forEach(it => {
    let el = layer.querySelector("[data-uid='" + it.id + "']");
    if (!el) {
      el = document.createElement("div");
      el.dataset.uid = it.id;
      layer.appendChild(el);
    }
    const pct = Math.max(
      0,
      Math.min(100, ((Number(it.hp) || 0) / Math.max(1, Number(it.maxHp) || 100)) * 100)
    );
    el.style.cssText =
      "position:fixed;transform:translate(-50%,-50%) rotate(" + (Number(it.rz) || 0) + "deg);" +
      "left:" + (Number(it.sx) || 50) + "%;top:" + (Number(it.sy) || 14) + "%;" +
      "width:" + Math.max(40, Number(it.sw) || 180) + "px;" +
      "height:" + Math.max(24, Number(it.sh) || 54) + "px;" +
      "background:" + (it.bg || "#0f172a") + ";color:" + (it.textColor || "#f8fafc") + ";" +
      "border-radius:8px;padding:4px 8px;display:grid;align-content:center;gap:4px;" +
      "font-weight:700;font-size:12px;text-align:center;";
    el.innerHTML =
      "<div>" + String(it.teks || "UI Screen") + "</div>" +
      (it.barOn
        ? "<div style='height:8px;background:#1e293b;border-radius:4px;overflow:hidden;'>" +
          "<div style='height:100%;width:" + pct + "%;background:" + (it.barColor || "#22c55e") + ";'></div></div>"
        : "");
  });
}

function g3UpdateMesh(map, key, item, anchor) {
  if (typeof THREE === "undefined" || typeof scene === "undefined") return;
  let ent = map.get(key);
  if (!ent) {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 96;
    const ctx = cv.getContext("2d");
    const tex = new THREE.CanvasTexture(cv);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
    );
    ent = { mesh, cv, ctx, tex };
    map.set(key, ent);
  }
  g3GambarCanvas(item, ent.ctx, ent.cv.width, ent.cv.height);
  ent.tex.needsUpdate = true;
  const parent = item.attach === "player" && anchor ? anchor : scene;
  if (ent.mesh.parent !== parent) parent.add(ent.mesh);
  ent.mesh.position.set(Number(item.x) || 0, Number(item.y) || 2.7, Number(item.z) || 0);
  ent.mesh.scale.set(
    Math.max(0.1, Number(item.w) || 2),
    Math.max(0.1, Number(item.h) || 0.72),
    1
  );
  if (item.billboard && typeof camera !== "undefined") {
    ent.mesh.lookAt(camera.position);
  } else {
    const d2r = Math.PI / 180;
    ent.mesh.rotation.set(
      (Number(item.rx) || 0) * d2r,
      (Number(item.ry) || 0) * d2r,
      (Number(item.rz) || 0) * d2r
    );
  }
}
function g3CariHost() {
  const list = document.querySelectorAll("[id*='gui'], [id*='ui-editor'], [id*='ui-studio']");
  for (let i = 0; i < list.length; i++) {
    const el = list[i];
    const body = el.querySelector(".panel-body") || el;
    if (body && body.id !== "gui-screen-overlay-layer") return body;
  }
  return null;
}

function g3RenderPanel(box) {
  const list = g3Baca();
  if (!_g3Pilih && list.length) _g3Pilih = list[0].id;
  const aktif = list.find(x => x.id === _g3Pilih) || null;
  box.innerHTML = "<b style='color:#38bdf8;'>UI Screen / UI 3D</b>";

  const row = document.createElement("div");
  row.style.cssText = "display:grid;grid-template-columns:1fr 1fr auto;gap:4px;";
  const tambah = mode => {
    const baru = {
      id: "ui_" + Date.now(),
      mode,
      attach: "player",
      billboard: true,
      teks: mode === "screen" ? "HP 100" : "HP",
      barOn: true,
      hp: 100,
      maxHp: 100,
      barColor: "#22c55e",
      bg: "#0f172a",
      textColor: "#f8fafc",
      sx: 50, sy: 14, sw: 190, sh: 54,
      x: 0, y: 2.7, z: 0,
      rx: 0, ry: 0, rz: 0,
      w: 2.0, h: 0.72,
      script: ""
    };
    list.push(baru);
    _g3Pilih = baru.id;
    g3Simpan(list);
    g3RenderPanel(box);
  };

  const bScr = document.createElement("button");
  bScr.type = "button";
  bScr.textContent = "+ UI Screen";
  bScr.style.margin = "0";
  bScr.onclick = () => tambah("screen");

  const b3d = document.createElement("button");
  b3d.type = "button";
  b3d.className = "btn-hijau";
  b3d.textContent = "+ UI 3D";
  b3d.style.margin = "0";
  b3d.onclick = () => tambah("3d");

  const bDel = document.createElement("button");
  bDel.type = "button";
  bDel.className = "btn-merah";
  bDel.textContent = "X";
  bDel.style.cssText = "width:auto;margin:0;padding:4px 8px;";
  bDel.onclick = () => {
    if (!aktif) return;
    const sisa = list.filter(x => x.id !== aktif.id);
    const old = _g3MeshLokal.get(aktif.id);
    if (old && old.mesh.parent) old.mesh.parent.remove(old.mesh);
    _g3MeshLokal.delete(aktif.id);
    _g3Pilih = sisa.length ? sisa[0].id : "";
    g3Simpan(sisa);
    g3RenderPanel(box);
  };
  row.append(bScr, b3d, bDel);
  box.appendChild(row);

  if (list.length) {
    const sel = document.createElement("select");
    list.forEach(it => {
      const o = document.createElement("option");
      o.value = it.id;
      o.textContent = "[" + String(it.mode || "3d").toUpperCase() + "] " + it.teks;
      if (it.id === _g3Pilih) o.selected = true;
      sel.appendChild(o);
    });
    sel.onchange = () => {
      _g3Pilih = sel.value;
      g3RenderPanel(box);
    };
    box.appendChild(sel);
  }
  if (!aktif) return;

  const selMode = document.createElement("select");
  [["screen", "Tipe: UI Screen (Layar)"], ["3d", "Tipe: UI 3D (Player/World)"]].forEach(p => {
    const o = document.createElement("option");
    o.value = p[0];
    o.textContent = p[1];
    if ((aktif.mode || "3d") === p[0]) o.selected = true;
    selMode.appendChild(o);
  });
  selMode.onchange = () => {
    aktif.mode = selMode.value;
    g3Simpan(list);
    g3RenderPanel(box);
  };
  box.appendChild(selMode);

  const field = (label, key, tipe) => {
    const r = document.createElement("label");
    r.style.cssText =
      "display:grid;grid-template-columns:78px 1fr;gap:4px;align-items:center;font-size:11px;";
    r.innerHTML = "<span>" + label + "</span>";
    const inp = document.createElement("input");
    inp.type = tipe || "text";
    inp.step = "0.1";
    inp.value = aktif[key] !== undefined ? aktif[key] : "";
    inp.style.margin = "0";
    inp.oninput = () => {
      aktif[key] = tipe === "number" ? Number(inp.value) : inp.value;
      g3Simpan(list);
    };
    r.appendChild(inp);
    box.appendChild(r);
  };

  field("Teks", "teks", "text");
  field("HP", "hp", "number");
  field("Max HP", "maxHp", "number");

  if (aktif.mode === "screen") {
    field("Layar X%", "sx", "number");
    field("Layar Y%", "sy", "number");
    field("Lebar px", "sw", "number");
    field("Tinggi px", "sh", "number");
    field("Rotate Z", "rz", "number");
  } else {
    const selAt = document.createElement("select");
    ["player", "world"].forEach(m => {
      const o = document.createElement("option");
      o.value = m;
      o.textContent = "Tempel di: " + m;
      if (aktif.attach === m) o.selected = true;
      selAt.appendChild(o);
    });
    selAt.onchange = () => {
      aktif.attach = selAt.value;
      g3Simpan(list);
    };
    box.appendChild(selAt);

    const lb = document.createElement("label");
    lb.style.cssText = "display:flex;gap:6px;align-items:center;font-size:11px;";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = !!aktif.billboard;
    cb.style.width = "auto";
    cb.onchange = () => {
      aktif.billboard = cb.checked;
      g3Simpan(list);
    };
    lb.append(cb, document.createTextNode("Hadap kamera (Billboard)"));
    box.appendChild(lb);

    field("Pos X", "x", "number");
    field("Pos Y", "y", "number");
    field("Pos Z", "z", "number");
    field("Rot X", "rx", "number");
    field("Rot Y", "ry", "number");
    field("Rot Z", "rz", "number");
    field("Lebar W", "w", "number");
    field("Tinggi H", "h", "number");
  }

  const ta = document.createElement("textarea");
  ta.rows = 3;
  ta.placeholder = "Script (contoh: ui.teks = 'HP ' + Math.round(ui.hp);)";
  ta.value = aktif.script || "";
  ta.oninput = () => {
    aktif.script = ta.value;
    g3Simpan(list);
  };
  box.appendChild(ta);
}
if (_g3Bus) {
  _g3Bus.onmessage = ev => {
    const d = ev.data;
    if (!d || d.tabId === _g3Tab) return;
    if ((d.roomId || "lobby") !== g3Room()) {
      _g3Remote.delete(d.tabId);
      return;
    }
    _g3Remote.set(d.tabId, {
      items: (d.items || []).filter(x => x.mode !== "screen"),
      lastMs: performance.now()
    });
  };
}

setInterval(() => {
  const host = g3CariHost();
  if (host) {
    let box = document.getElementById("gui-mode-screen-3d-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "gui-mode-screen-3d-box";
      box.style.cssText =
        "margin-top:10px;padding-top:10px;border-top:1px solid #334155;display:grid;gap:6px;";
      host.appendChild(box);
      g3RenderPanel(box);
    } else if (box.parentNode !== host || box !== host.lastElementChild) {
      host.appendChild(box);
    }
  }
  if (_g3Bus) {
    _g3Bus.postMessage({ tabId: _g3Tab, roomId: g3Room(), items: g3Baca() });
  }
}, 160);

(function g3Loop() {
  requestAnimationFrame(g3Loop);
  const list = g3Baca();
  list.forEach(g3Script);
  g3RenderScreen(list);

  const list3d = list.filter(x => x.mode !== "screen");
  const ids3d = new Set(list3d.map(x => x.id));
  _g3MeshLokal.forEach((ent, id) => {
    if (!ids3d.has(id)) {
      if (ent.mesh.parent) ent.mesh.parent.remove(ent.mesh);
      _g3MeshLokal.delete(id);
    }
  });
  list3d.forEach(it => {
    g3UpdateMesh(_g3MeshLokal, it.id, it, typeof player !== "undefined" ? player : null);
  });

  const now = performance.now();
  const remKeys = new Set();
  _g3Remote.forEach((pack, tid) => {
    if (now - pack.lastMs > 4000) return;
    const rem = typeof _socRemoteAvatars !== "undefined" ? _socRemoteAvatars.get(tid) : null;
    pack.items.forEach(it => {
      if (it.attach === "player" && !rem) return;
      const rk = tid + ":" + it.id;
      remKeys.add(rk);
      g3UpdateMesh(_g3MeshRemote, rk, it, rem ? rem.rig : null);
    });
  });
  _g3MeshRemote.forEach((ent, rk) => {
    if (!remKeys.has(rk)) {
      if (ent.mesh.parent) ent.mesh.parent.remove(ent.mesh);
      _g3MeshRemote.delete(rk);
    }
  });
})();
function g3SinkronEditMode() {
  if (typeof semuaObjekKota === "undefined" || !Array.isArray(semuaObjekKota)) return;
  const devOn = typeof modeDev !== "undefined" && modeDev;
  const list = g3Baca();
  let berubah = false;

  _g3MeshLokal.forEach((ent, id) => {
    const item = list.find(x => x.id === id);
    const mesh = ent.mesh;
    const bolehGizmo = devOn && item && item.mode === "3d" && item.attach === "world";
    const idx = semuaObjekKota.indexOf(mesh);

    if (bolehGizmo) {
      mesh.userData.isUi3dGizmo = true;
      mesh.userData.ui3dId = id;
      if (idx === -1) semuaObjekKota.push(mesh);

      const r2d = 180 / Math.PI;
      const nx = Number(mesh.position.x.toFixed(2));
      const ny = Number(mesh.position.y.toFixed(2));
      const nz = Number(mesh.position.z.toFixed(2));
      const nw = Number(Math.max(0.1, mesh.scale.x).toFixed(2));
      const nh = Number(Math.max(0.1, mesh.scale.y).toFixed(2));
      const nrx = Number((mesh.rotation.x * r2d).toFixed(1));
      const nry = Number((mesh.rotation.y * r2d).toFixed(1));
      const nrz = Number((mesh.rotation.z * r2d).toFixed(1));

      if (
        Math.abs(nx - (Number(item.x) || 0)) > 0.02 ||
        Math.abs(ny - (Number(item.y) || 0)) > 0.02 ||
        Math.abs(nz - (Number(item.z) || 0)) > 0.02 ||
        Math.abs(nw - (Number(item.w) || 2)) > 0.02 ||
        Math.abs(nh - (Number(item.h) || 0.72)) > 0.02 ||
        (!item.billboard &&
          (Math.abs(nrx - (Number(item.rx) || 0)) > 0.5 ||
            Math.abs(nry - (Number(item.ry) || 0)) > 0.5 ||
            Math.abs(nrz - (Number(item.rz) || 0)) > 0.5))
      ) {
        item.x = nx;
        item.y = ny;
        item.z = nz;
        item.w = nw;
        item.h = nh;
        if (!item.billboard) {
          item.rx = nrx;
          item.ry = nry;
          item.rz = nrz;
        }
        berubah = true;
      }
    } else if (idx !== -1) {
      semuaObjekKota.splice(idx, 1);
    }
  });

  if (berubah) g3Simpan(list);
}

setInterval(g3SinkronEditMode, 120);
(function g3AktifkanDragDanKecilkanPanelGui() {
  let sedangDrag = null;
  let offsetX = 0;
  let offsetY = 0;
  let panelKecil = false;

  function cariJendelaGui() {
    const body = typeof g3CariHost === "function" ? g3CariHost() : null;
    if (!body) return null;
    return body.closest("[id*='gui'], [id*='ui-editor'], [id*='ui-studio']") || body.parentElement || body;
  }

  function pasangKontrol() {
    const win = cariJendelaGui();
    if (!win || win.dataset.g3DragReady) return;
    win.dataset.g3DragReady = "1";

    const bar = win.firstElementChild;
    if (!bar) return;
    bar.style.cursor = "grab";
    bar.style.userSelect = "none";
    bar.style.touchAction = "none";

    const btnMin = document.createElement("button");
    btnMin.type = "button";
    btnMin.textContent = "-";
    btnMin.title = "Kecilkan / Buka Panel";
    btnMin.style.cssText =
      "width:auto;margin:0 0 0 6px;padding:1px 7px;font-size:11px;background:#334155;color:#f8fafc;cursor:pointer;";
    btnMin.addEventListener("pointerdown", e => e.stopPropagation());
    btnMin.onclick = () => {
      panelKecil = !panelKecil;
      btnMin.textContent = panelKecil ? "+" : "-";
      Array.from(win.children).forEach(child => {
        if (child !== bar) child.style.display = panelKecil ? "none" : "";
      });
    };
    bar.appendChild(btnMin);

    bar.addEventListener("pointerdown", e => {
      if (e.target.tagName === "BUTTON" || e.target.tagName === "INPUT") return;
      const rect = win.getBoundingClientRect();
      win.style.position = "fixed";
      win.style.left = rect.left + "px";
      win.style.top = rect.top + "px";
      win.style.right = "auto";
      win.style.bottom = "auto";
      win.style.transform = "none";
      sedangDrag = win;
      offsetX = e.clientX - rect.left;
      offsetY = e.clientY - rect.top;
      bar.style.cursor = "grabbing";
    });
  }

  window.addEventListener("pointermove", e => {
    if (!sedangDrag) return;
    const x = Math.max(0, Math.min(window.innerWidth - 60, e.clientX - offsetX));
    const y = Math.max(0, Math.min(window.innerHeight - 36, e.clientY - offsetY));
    sedangDrag.style.left = x + "px";
    sedangDrag.style.top = y + "px";
  });

  window.addEventListener("pointerup", () => {
    if (!sedangDrag) return;
    if (sedangDrag.firstElementChild) sedangDrag.firstElementChild.style.cursor = "grab";
    sedangDrag = null;
  });

  setInterval(pasangKontrol, 250);
})();
(function g3PaksaTampil3D() {
  if (typeof g3UpdateMesh !== "function") return;
  const _asliUpdate = g3UpdateMesh;
  g3UpdateMesh = function (map, key, item, anchor) {
    _asliUpdate(map, key, item, anchor);
    const ent = map.get(key);
    if (!ent || !ent.mesh) return;
    ent.mesh.visible = true;
    ent.mesh.frustumCulled = false;
    ent.mesh.renderOrder = 999;
    if (ent.mesh.material) {
      ent.mesh.material.depthTest = item.attach !== "player";
      ent.mesh.material.side = THREE.DoubleSide;
      ent.mesh.material.needsUpdate = true;
    }
  };
})();
