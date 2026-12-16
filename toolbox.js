// =========================================================
// KOTAK 1/5: PENYIMPANAN, IDENTITAS & KEMAS OBJEK TOOLBOX
// =========================================================

const TBX_CATALOG_KEY = "GTA_SANDBOX_TOOLBOX_CATALOG_V1";
const TBX_INSTALLED_PREFIX = "GTA_SANDBOX_TBX_INST_";

let tbxCatalog = Array.of();
let tbxInstalledIds = Array.of();
let tbxTabAktif = "jelajah";
let tbxEditItemId = null;
let tbxCariQuery = "";
let tbxFilterKat = "Semua";
let tbxDraftFoto = "";
let _lastTbxPlotId = null;

function tbxGetUid() {
  if (typeof socGetUid === "function") return socGetUid();
  return localStorage.getItem("GTA_SANDBOX_USER_ID") || "usr_creator";
}

function tbxGetAuthorName() {
  if (typeof socPastikanProfilSaya === "function") {
    const p = socPastikanProfilSaya();
    if (p && p.displayName) return p.displayName;
  }
  return tbxGetUid().replace(/^usr_/, "");
}

function tbxGetKeyInstalled(pid) {
  const id = pid || (typeof plotAktifId !== "undefined" ? plotAktifId : "default");
  return TBX_INSTALLED_PREFIX + id;
}

function tbxBacaKatalog() {
  try {
    const raw = localStorage.getItem(TBX_CATALOG_KEY);
    tbxCatalog = raw ? JSON.parse(raw) : Array.of();
    if (!Array.isArray(tbxCatalog)) tbxCatalog = Array.of();
  } catch (e) {
    tbxCatalog = Array.of();
  }
}

function tbxSimpanKatalog() {
  try {
    localStorage.setItem(TBX_CATALOG_KEY, JSON.stringify(tbxCatalog));
  } catch (e) {
    alert("Penyimpanan browser penuh! Gunakan foto ukuran kecil atau hapus aset lama.");
  }
}

function tbxMuatTerpasang(pid) {
  _lastTbxPlotId = pid || (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  try {
    const raw = localStorage.getItem(tbxGetKeyInstalled(_lastTbxPlotId));
    tbxInstalledIds = raw ? JSON.parse(raw) : Array.of();
    if (!Array.isArray(tbxInstalledIds)) tbxInstalledIds = Array.of();
  } catch (e) {
    tbxInstalledIds = Array.of();
  }
}

function tbxSimpanTerpasang() {
  localStorage.setItem(tbxGetKeyInstalled(), JSON.stringify(tbxInstalledIds));
}

function tbxKemasObjekList(listMesh) {
  if (!listMesh || listMesh.length === 0) return Array.of();
  let sumX = 0, minY = Infinity, sumZ = 0;
  listMesh.forEach(function (m) {
    sumX += m.position.x;
    sumZ += m.position.z;
    if (m.position.y < minY) minY = m.position.y;
  });
  const cx = sumX / listMesh.length;
  const cz = sumZ / listMesh.length;
  const baseY = minY === Infinity ? 0 : minY;

  return listMesh.map(function (m) {
    return {
      jenis: m.userData.jenis || "lantai",
      namaCustom: m.userData.namaCustom || "",
      folder: m.userData.folder || "Folder Utama",
      triggerBy: m.userData.triggerBy || "",
      customScript: m.userData.customScript || "",
      objVars: JSON.parse(JSON.stringify(m.userData.objVars || {})),
      relX: Number((m.position.x - cx).toFixed(3)),
      relY: Number((m.position.y - baseY).toFixed(3)),
      relZ: Number((m.position.z - cz).toFixed(3)),
      rx: Number(((m.rotation.x * 180) / Math.PI).toFixed(2)),
      ry: Number(((m.rotation.y * 180) / Math.PI).toFixed(2)),
      rz: Number(((m.rotation.z * 180) / Math.PI).toFixed(2)),
      sx: Number(m.scale.x.toFixed(3)),
      sy: Number(m.scale.y.toFixed(3)),
      sz: Number(m.scale.z.toFixed(3)),
      warna: m.material ? "#" + m.material.color.getHexString() : "#38bdf8",
      materialType: m.userData.materialType || "plastic",
      anchored: !!m.userData.anchored,
      collision: m.userData.collision !== false,
      shadow: m.userData.shadow !== false,
      transparency: Number(m.userData.transparency) || 0,
      reflectance: Number(m.userData.reflectance) || 0
    };
  });
}

function tbxAmbilTargetDariPilihan(sumberMode) {
  if (sumberMode === "seleksi") {
    return typeof objekTerpilihList !== "undefined" ? objekTerpilihList.slice() : Array.of();
  }
  if (sumberMode === "folder") {
    const selFolder = document.getElementById("tbx-pilih-folder");
    const namaF = selFolder ? selFolder.value : "Folder Utama";
    if (typeof semuaObjekKota === "undefined") return Array.of();
    return semuaObjekKota.filter(function (o) {
      return (o.userData.folder || "Folder Utama") === namaF;
    });
  }
  return Array.of();
}

function tbxAmbilFotoCanvas() {
  try {
    const cv = (typeof renderer !== "undefined" && renderer)
      ? renderer.domElement
      : document.querySelector("canvas");
    if (!cv) return "";
    const mini = document.createElement("canvas");
    mini.width = 320;
    mini.height = 180;
    mini.getContext("2d").drawImage(cv, 0, 0, 320, 180);
    return mini.toDataURL("image/jpeg", 0.72);
  } catch (e) {
    return "";
  }
}
// =========================================================
// KOTAK 2/5: UPLOAD, EDIT & UPDATE VERSI (CREATOR ONLY)
// =========================================================

function tbxPublishAtauUpdate() {
  const nama = document.getElementById("tbx-in-nama").value.trim();
  const deskripsi = document.getElementById("tbx-in-desc").value.trim();
  const kategori = document.getElementById("tbx-in-kat").value;
  const sumberMode = document.getElementById("tbx-in-sumber").value;

  if (!nama) return alert("Nama aset Toolbox wajib diisi!");

  const targetMeshList = tbxAmbilTargetDariPilihan(sumberMode);
  if (!tbxEditItemId && targetMeshList.length === 0) {
    return alert("Pilih minimal 1 objek (atau folder berisi objek) di Edit Mode terlebih dahulu!");
  }

  const meUid = tbxGetUid();
  const meName = tbxGetAuthorName();
  const paketObjek = targetMeshList.length > 0 ? tbxKemasObjekList(targetMeshList) : null;
  const adaScript = paketObjek ? paketObjek.some(function (o) { return o.customScript && o.customScript.trim(); }) : false;

  if (tbxEditItemId) {
    const idx = tbxCatalog.findIndex(function (x) { return x.id === tbxEditItemId; });
    if (idx === -1) return;
    const item = tbxCatalog.at(idx);
    if (item.authorId !== meUid) {
      return alert("Akses ditolak: Hanya pembuat asli yang dapat mengedit aset ini!");
    }

    item.nama = nama;
    item.deskripsi = deskripsi || item.deskripsi;
    item.kategori = kategori;
    if (tbxDraftFoto) item.foto = tbxDraftFoto;
    if (paketObjek && paketObjek.length > 0) {
      item.objects = paketObjek;
      item.jumlahBlok = paketObjek.length;
      item.hasScript = adaScript;
    }
    item.versi = (item.versi || 1) + 1;
    item.updatedAt = new Date().toLocaleDateString("id-ID");

    tbxSimpanKatalog();
    tbxResetForm();
    tbxPilihTab("jelajah");
    alert("Berhasil Update \"" + item.nama + "\" ke Versi " + item.versi + "!");
  } else {
    const fotoFinal = tbxDraftFoto || tbxAmbilFotoCanvas();
    const baru = {
      id: "tbx_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      authorId: meUid,
      authorName: meName,
      nama: nama,
      deskripsi: deskripsi || "Aset rakitan siap pakai.",
      kategori: kategori,
      foto: fotoFinal,
      versi: 1,
      jumlahBlok: paketObjek.length,
      hasScript: adaScript,
      downloads: 0,
      createdAt: new Date().toLocaleDateString("id-ID"),
      objects: paketObjek
    };
    tbxCatalog.unshift(baru);
    tbxSimpanKatalog();
    tbxResetForm();
    tbxPilihTab("jelajah");
    alert("Berhasil Upload \"" + baru.nama + "\" ke Toolbox!");
  }
}

function tbxMulaiEditItem(id) {
  const item = tbxCatalog.find(function (x) { return x.id === id; });
  if (!item) return;
  if (item.authorId !== tbxGetUid()) {
    return alert("Hanya pembuat asli yang bisa mengedit aset ini!");
  }

  tbxEditItemId = item.id;
  tbxDraftFoto = item.foto || "";
  tbxPilihTab("upload");

  document.getElementById("tbx-in-nama").value = item.nama;
  document.getElementById("tbx-in-desc").value = item.deskripsi;
  document.getElementById("tbx-in-kat").value = item.kategori;
  document.getElementById("tbx-form-title").textContent = "Edit & Update Aset (v" + item.versi + " -> v" + (item.versi + 1) + ")";
  document.getElementById("tbx-btn-submit").textContent = "Simpan Perubahan & Update Versi";
  document.getElementById("tbx-btn-batal").style.display = "block";
  document.getElementById("tbx-edit-hint").style.display = "block";

  const prev = document.getElementById("tbx-foto-preview");
  if (prev && tbxDraftFoto) {
    prev.src = tbxDraftFoto;
    prev.style.display = "block";
  }
}

function tbxResetForm() {
  tbxEditItemId = null;
  tbxDraftFoto = "";
  const inNama = document.getElementById("tbx-in-nama");
  if (!inNama) return;
  inNama.value = "";
  document.getElementById("tbx-in-desc").value = "";
  document.getElementById("tbx-form-title").textContent = "Upload Aset Baru ke Toolbox";
  document.getElementById("tbx-btn-submit").textContent = "Upload ke Toolbox";
  document.getElementById("tbx-btn-batal").style.display = "none";
  document.getElementById("tbx-edit-hint").style.display = "none";
  const prev = document.getElementById("tbx-foto-preview");
  if (prev) {
    prev.src = "";
    prev.style.display = "none";
  }
}

function tbxHapusDariKatalog(id) {
  const item = tbxCatalog.find(function (x) { return x.id === id; });
  if (!item || item.authorId !== tbxGetUid()) return;
  if (!confirm("Hapus permanen \"" + item.nama + "\" dari katalog publik Toolbox?")) return;

  tbxCatalog = tbxCatalog.filter(function (x) { return x.id !== id; });
  tbxSimpanKatalog();
  tbxRenderUI();
}
// =========================================================
// KOTAK 3/5: DOWNLOAD, SPAWN & UNINSTALL ASET DI PLOT
// =========================================================

function tbxDownloadDanSpawn(id) {
  if (typeof plotAktifId === "undefined" || !plotAktifId) {
    return alert("Masuk ke dalam Plot terlebih dahulu!");
  }
  const item = tbxCatalog.find(function (x) { return x.id === id; });
  if (!item || !Array.isArray(item.objects)) return;

  if (!tbxInstalledIds.includes(id)) {
    tbxInstalledIds.push(id);
    tbxSimpanTerpasang();
    item.downloads = (item.downloads || 0) + 1;
    tbxSimpanKatalog();
  }

  let spawnX = 0, spawnY = 1.5, spawnZ = 0;
  if (typeof player !== "undefined") {
    spawnX = Math.round(player.position.x + 4);
    spawnY = Math.max(0.5, Number(player.position.y.toFixed(2)));
    spawnZ = Math.round(player.position.z + 4);
  }

  const folderBaru = "TBX_" + item.nama.replace(/[^a-zA-Z0-9]/g, "_").slice(0, 14);
  if (typeof daftarFolderOutliner !== "undefined" && !daftarFolderOutliner.includes(folderBaru)) {
    daftarFolderOutliner.push(folderBaru);
  }

  if (typeof hapusHighlight === "function") hapusHighlight();
  const spawnedMeshes = Array.of();

  item.objects.forEach(function (d) {
    if (typeof taruhObjek !== "function") return;
    const m = taruhObjek(d.jenis, spawnX + d.relX, spawnZ + d.relZ, {
      y: spawnY + d.relY,
      warna: d.warna,
      materialType: d.materialType,
      rx: d.rx,
      ry: d.ry,
      rz: d.rz,
      sx: d.sx,
      sy: d.sy,
      sz: d.sz,
      anchored: d.anchored,
      collision: d.collision,
      shadow: d.shadow,
      customScript: d.customScript || "",
      triggerBy: d.triggerBy || ""
    });

    if (m) {
      m.userData.namaCustom = d.namaCustom || "";
      m.userData.folder = item.objects.length > 1 ? folderBaru : (d.folder || "Folder Utama");
      m.userData.tbxSourceId = item.id;
      m.userData.objVars = JSON.parse(JSON.stringify(d.objVars || {}));
      if (typeof rekamHistory === "function") rekamHistory("tambah", m);
      if (typeof pilihObjek === "function") pilihObjek(m, true);
      spawnedMeshes.push(m);
    }
  });

  if (spawnedMeshes.length > 0 && typeof buatGagang3D === "function") {
    buatGagang3D(spawnedMeshes.at(0));
  }
  if (typeof renderOutlinerUI === "function") renderOutlinerUI();
  if (typeof bunyiSynth === "function") bunyiSynth(660, 0.16, "triangle", 0.06);

  tbxRenderUI();
  const st = document.getElementById("status");
  if (st) st.innerText = "Toolbox: \"" + item.nama + "\" ditambahkan (" + spawnedMeshes.length + " blok)!";
}

function tbxUninstallDariPlot(id) {
  const item = tbxCatalog.find(function (x) { return x.id === id; });
  const nama = item ? item.nama : id;
  if (!confirm("Uninstall \"" + nama + "\" dan hapus semua objeknya dari plot ini?")) return;

  if (typeof semuaObjekKota !== "undefined") {
    for (let i = semuaObjekKota.length - 1; i >= 0; i--) {
      const m = semuaObjekKota.at(i);
      if (m && m.userData && m.userData.tbxSourceId === id) {
        if (typeof scene !== "undefined") scene.remove(m);
        semuaObjekKota.splice(i, 1);
      }
    }
  }

  tbxInstalledIds = tbxInstalledIds.filter(function (x) { return x !== id; });
  tbxSimpanTerpasang();

  if (typeof hapusGagang3D === "function") hapusGagang3D();
  if (typeof hapusHighlight === "function") hapusHighlight();
  if (typeof renderOutlinerUI === "function") renderOutlinerUI();
  tbxRenderUI();
}
// =========================================================
// KOTAK 4/5: TAMPILAN JENDELA MODAL & FORM UPLOAD TOOLBOX
// =========================================================

function tbxToggleModal() {
  const devOn = typeof modeDev !== "undefined" && modeDev;
  if (!devOn) return alert("Masuk ke Edit Mode (tekan E) terlebih dahulu untuk membuka Toolbox!");

  const modal = document.getElementById("toolbox-studio-modal");
  if (!modal) return;
  const buka = getComputedStyle(modal).display === "none";
  modal.style.display = buka ? "flex" : "none";
  if (buka) {
    tbxBacaKatalog();
    tbxMuatTerpasang();
    tbxSinkronDropdownFolder();
    tbxRenderUI();
  }
}
window.tbxToggleModal = tbxToggleModal;

function tbxPilihTab(tab) {
  tbxTabAktif = tab;
  Array.of("jelajah", "terpasang", "upload").forEach(function (k) {
    const btn = document.getElementById("tbx-tab-" + k);
    if (btn) {
      btn.style.background = k === tab ? "#0284c7" : "#1e293b";
      btn.style.color = k === tab ? "#fff" : "#cbd5e1";
    }
  });
  const paneJelajah = document.getElementById("tbx-pane-jelajah");
  const paneUpload = document.getElementById("tbx-pane-upload");
  if (paneJelajah) paneJelajah.style.display = (tab === "jelajah" || tab === "terpasang") ? "grid" : "none";
  if (paneUpload) paneUpload.style.display = tab === "upload" ? "grid" : "none";

  if (tab === "upload") tbxSinkronDropdownFolder();
  tbxRenderUI();
}

function tbxSinkronDropdownFolder() {
  const sel = document.getElementById("tbx-pilih-folder");
  if (!sel) return;
  const folders = typeof daftarFolderOutliner !== "undefined" ? daftarFolderOutliner : Array.of("Folder Utama");
  sel.innerHTML = folders.map(function (f) {
    return "<option value='" + f + "'>Folder: " + f + "</option>";
  }).join("");
}

function tbxBuatUI() {
  if (document.getElementById("toolbox-studio-modal")) return;

  const modal = document.createElement("div");
  modal.id = "toolbox-studio-modal";
  modal.style.cssText = Array.of(
    "position:fixed;inset:0;background:rgba(5,10,20,0.82);backdrop-filter:blur(8px);",
    "display:none;align-items:center;justify-content:center;z-index:5950;"
  ).join("");

  modal.innerHTML = Array.of(
    "<div style='width:720px;max-width:95vw;max-height:88vh;background:#0f172a;border:1px solid #38bdf8;border-radius:16px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 55px rgba(0,0,0,0.85);color:#f1f5f9;'>",
    "<div style='display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#1e293b;border-bottom:1px solid #334155;'>",
    "<div style='display:flex;align-items:center;gap:8px;'><span style='font-size:1.3em;'>📦</span><b style='color:#38bdf8;font-size:1em;'>TOOLBOX MARKETPLACE (CREATOR ASSETS)</b></div>",
    "<button type='button' class='btn-merah' onclick='tbxToggleModal()' style='width:auto;margin:0;padding:4px 10px;'>X (B)</button>",
    "</div>",
    "<div style='display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:10px 14px;background:#090d16;'>",
    "<button type='button' id='tbx-tab-jelajah' onclick=\"tbxPilihTab('jelajah')\" style='margin:0;padding:7px;background:#0284c7;'>🌐 Jelajahi Katalog</button>",
    "<button type='button' id='tbx-tab-terpasang' onclick=\"tbxPilihTab('terpasang')\" style='margin:0;padding:7px;background:#1e293b;'>📥 Terpasang (<span id='tbx-count-inst'>0</span>)</button>",
    "<button type='button' id='tbx-tab-upload' onclick=\"tbxPilihTab('upload')\" style='margin:0;padding:7px;background:#1e293b;'>📤 Upload / Export</button>",
    "</div>",
    "<div id='tbx-pane-jelajah' style='padding:12px 14px;overflow-y:auto;display:grid;gap:10px;'>",
    "<div style='display:grid;grid-template-columns:1fr 165px;gap:6px;'>",
    "<input type='text' id='tbx-cari' placeholder='Cari model, script, atau nama creator...' style='margin:0;'>",
    "<select id='tbx-filter-kat' style='margin:0;'>",
    "<option value='Semua'>Semua Kategori</option>",
    "<option value='Model & Bangunan'>Model & Bangunan</option>",
    "<option value='Objek + Script'>Objek + Script</option>",
    "<option value='Kendaraan & Mesin'>Kendaraan & Mesin</option>",
    "<option value='Sistem / Folder'>Sistem / Folder</option>",
    "</select></div>",
    "<div id='tbx-grid-list' style='display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:10px;'></div>",
    "</div>",
    "<div id='tbx-pane-upload' style='padding:14px;overflow-y:auto;display:none;gap:8px;'>",
    "<b id='tbx-form-title' style='color:#38bdf8;font-size:0.95em;'>Upload Aset Baru ke Toolbox</b>",
    "<div id='tbx-edit-hint' style='display:none;background:#1e293b;padding:7px 10px;border-radius:8px;color:#facc15;font-size:0.8em;'>Tips Update: Seleksi objek baru di Edit Mode jika ingin memperbarui bentuk & script aset ini.</div>",
    "<div style='display:grid;grid-template-columns:1fr 1fr;gap:8px;'>",
    "<div><label style='font-size:0.8em;color:#94a3b8;'>Sumber Objek di Plot:</label>",
    "<select id='tbx-in-sumber' style='margin:2px 0 0 0;'>",
    "<option value='seleksi'>Objek / Grup Terpilih (Seleksi)</option>",
    "<option value='folder'>Seluruh Isi Folder Outliner</option>",
    "</select></div>",
    "<div id='tbx-wrap-folder' style='display:none;'><label style='font-size:0.8em;color:#94a3b8;'>Pilih Folder:</label>",
    "<select id='tbx-pilih-folder' style='margin:2px 0 0 0;'></select></div>",
    "<div><label style='font-size:0.8em;color:#94a3b8;'>Kategori Toolbox:</label>",
    "<select id='tbx-in-kat' style='margin:2px 0 0 0;'>",
    "<option value='Model & Bangunan'>Model & Bangunan</option>",
    "<option value='Objek + Script'>Objek + Script</option>",
    "<option value='Kendaraan & Mesin'>Kendaraan & Mesin</option>",
    "<option value='Sistem / Folder'>Sistem / Folder</option>",
    "</select></div></div>",
    "<input type='text' id='tbx-in-nama' placeholder='Nama Aset (Contoh: Rumah Minimalis / Pintu Laser)...' style='margin:0;'>",
    "<textarea id='tbx-in-desc' rows='2' placeholder='Deskripsi singkat cara pakai atau fitur aset...' style='width:100%;background:#090d16;color:#f8fafc;border:1px solid #334155;border-radius:8px;padding:7px;'></textarea>",
    "<div style='background:#1e293b;padding:9px;border-radius:10px;display:grid;gap:6px;'>",
    "<b style='font-size:0.82em;color:#38bdf8;'>Foto Preview Aset (Wajib Meyakinkan):</b>",
    "<div style='display:flex;gap:6px;flex-wrap:wrap;'>",
    "<button type='button' id='tbx-btn-snap' style='width:auto;margin:0;padding:5px 10px;background:#0f766e;'>📷 Foto dari Layar 3D</button>",
    "<label style='background:#334155;padding:5px 10px;border-radius:7px;cursor:pointer;font-size:0.82em;font-weight:600;'>📁 Upload Foto Galeri<input type='file' id='tbx-in-file' accept='image/*' style='display:none;'></label>",
    "</div>",
    "<img id='tbx-foto-preview' style='display:none;width:180px;height:102px;object-fit:cover;border-radius:8px;border:1px solid #38bdf8;'>",
    "</div>",
    "<div style='display:flex;gap:6px;margin-top:4px;'>",
    "<button type='button' id='tbx-btn-submit' class='btn-hijau' onclick='tbxPublishAtauUpdate()' style='margin:0;padding:8px;'>🚀 Upload ke Toolbox</button>",
    "<button type='button' id='tbx-btn-batal' onclick='tbxResetForm()' style='display:none;width:auto;margin:0;padding:8px;background:#334155;'>Batal Edit</button>",
    "</div></div></div>"
  ).join("");

  document.body.appendChild(modal);

  document.getElementById("tbx-cari").oninput = function (e) {
    tbxCariQuery = e.target.value.toLowerCase();
    tbxRenderUI();
  };
  document.getElementById("tbx-filter-kat").onchange = function (e) {
    tbxFilterKat = e.target.value;
    tbxRenderUI();
  };
  document.getElementById("tbx-in-sumber").onchange = function (e) {
    document.getElementById("tbx-wrap-folder").style.display = e.target.value === "folder" ? "block" : "none";
  };

  document.getElementById("tbx-btn-snap").onclick = function () {
    modal.style.display = "none";
    requestAnimationFrame(function () {
      tbxDraftFoto = tbxAmbilFotoCanvas();
      modal.style.display = "flex";
      const prev = document.getElementById("tbx-foto-preview");
      if (prev && tbxDraftFoto) {
        prev.src = tbxDraftFoto;
        prev.style.display = "block";
      }
    });
  };

  document.getElementById("tbx-in-file").onchange = function (e) {
    const file = e.target.files && e.target.files.item(0);
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      const img = new Image();
      img.onload = function () {
        const cv = document.createElement("canvas");
        cv.width = 320;
        cv.height = 180;
        cv.getContext("2d").drawImage(img, 0, 0, 320, 180);
        tbxDraftFoto = cv.toDataURL("image/jpeg", 0.72);
        const prev = document.getElementById("tbx-foto-preview");
        if (prev) {
          prev.src = tbxDraftFoto;
          prev.style.display = "block";
        }
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };
}
// =========================================================
// KOTAK 5/5: RENDER KATALOG, HAK AKSES CREATOR & INIT
// =========================================================

function tbxRenderUI() {
  const grid = document.getElementById("tbx-grid-list");
  const countEl = document.getElementById("tbx-count-inst");
  if (countEl) countEl.textContent = String(tbxInstalledIds.length);
  if (!grid) return;

  const meUid = tbxGetUid();
  let list = tbxCatalog.slice();

  if (tbxTabAktif === "terpasang") {
    list = list.filter(function (item) { return tbxInstalledIds.includes(item.id); });
  }
  if (tbxFilterKat !== "Semua") {
    list = list.filter(function (item) { return item.kategori === tbxFilterKat; });
  }
  if (tbxCariQuery) {
    list = list.filter(function (item) {
      const gab = (item.nama + " " + item.deskripsi + " " + item.authorName).toLowerCase();
      return gab.includes(tbxCariQuery);
    });
  }

  if (list.length === 0) {
    const pesanKosong = tbxTabAktif === "terpasang"
      ? "Belum ada aset Toolbox yang di-download di plot ini."
      : "Belum ada aset ditemukan di Toolbox.";
    grid.innerHTML = "<div style='grid-column:1/-1;text-align:center;padding:24px;color:#94a3b8;'>" + pesanKosong + "</div>";
    return;
  }

  grid.innerHTML = list.map(function (item) {
    const isCreator = item.authorId === meUid;
    const isInstalled = tbxInstalledIds.includes(item.id);
    const thumbHtml = item.foto
      ? "<img src='" + item.foto + "' style='width:100%;height:110px;object-fit:cover;border-radius:8px;background:#090d16;'>"
      : "<div style='width:100%;height:110px;border-radius:8px;background:linear-gradient(135deg,#1e293b,#0f172a);display:flex;align-items:center;justify-content:center;color:#64748b;font-size:2em;'>📦</div>";

    const badgeScript = item.hasScript
      ? "<span style='background:#7e22ce;color:#fff;padding:1px 5px;border-radius:4px;font-size:0.7em;'>+Script</span>"
      : "";

    const creatorControls = isCreator
      ? "<div style='display:grid;grid-template-columns:1fr auto;gap:4px;margin-top:4px;'>" +
        "<button type='button' onclick=\"tbxMulaiEditItem('" + item.id + "')\" style='margin:0;padding:4px;background:#d97706;font-size:0.76em;'>Edit / Update</button>" +
        "<button type='button' class='btn-merah' onclick=\"tbxHapusDariKatalog('" + item.id + "')\" style='width:auto;margin:0;padding:4px 7px;font-size:0.76em;'>Hapus</button></div>"
      : "";

    const actionButtons = isInstalled
      ? "<div style='display:grid;grid-template-columns:1fr auto;gap:4px;margin-top:6px;'>" +
        "<button type='button' class='btn-hijau' onclick=\"tbxDownloadDanSpawn('" + item.id + "')\" style='margin:0;padding:5px;font-size:0.78em;'>+ Tambah Lagi</button>" +
        "<button type='button' class='btn-merah' onclick=\"tbxUninstallDariPlot('" + item.id + "')\" style='width:auto;margin:0;padding:5px 8px;font-size:0.78em;'>Uninstall</button></div>"
      : "<button type='button' onclick=\"tbxDownloadDanSpawn('" + item.id + "')\" style='margin-top:6px;padding:5px;background:#0284c7;font-size:0.8em;'>Download & Pasang</button>";

    return Array.of(
      "<div style='background:#1e293b;border:1px solid " + (isCreator ? "#f59e0b88" : "rgba(148,163,184,0.25)") + ";border-radius:11px;padding:9px;display:flex;flex-direction:column;justify-content:space-between;'>",
      "<div>",
      thumbHtml,
      "<div style='display:flex;justify-content:space-between;align-items:center;margin-top:6px;'>",
      "<b style='font-size:0.9em;color:#f8fafc;'>" + item.nama + "</b>",
      "<span style='font-size:0.72em;color:#38bdf8;'>v" + (item.versi || 1) + "</span>",
      "</div>",
      "<div style='font-size:0.74em;color:#94a3b8;margin-top:2px;'>oleh <b style='color:" + (isCreator ? "#facc15" : "#cbd5e1") + ";'>@" + item.authorName + (isCreator ? " (Kamu)" : "") + "</b></div>",
      "<div style='display:flex;gap:5px;align-items:center;margin-top:4px;font-size:0.74em;color:#cbd5e1;'>",
      "<span>🧱 " + item.jumlahBlok + " Blok</span>",
      "<span>⬇️ " + (item.downloads || 0) + "</span>",
      badgeScript,
      "</div>",
      "<p style='font-size:0.76em;color:#94a3b8;margin:5px 0 0 0;line-height:1.3;'>" + item.deskripsi + "</p>",
      "</div>",
      "<div>",
      actionButtons,
      creatorControls,
      "</div></div>"
    ).join("");
  }).join("");
}

function initToolboxSystem() {
  tbxBacaKatalog();
  tbxMuatTerpasang();
  tbxBuatUI();

  setInterval(function () {
    const editBox = document.getElementById("box-generator");
    if (editBox && !document.getElementById("btn-buka-toolbox")) {
      const body = editBox.querySelector(".panel-body") || editBox;
      const btn = document.createElement("button");
      btn.id = "btn-buka-toolbox";
      btn.type = "button";
      btn.textContent = "📦 Toolbox Marketplace (B)";
      btn.style.cssText = "background:linear-gradient(135deg,#0284c7,#0369a1);color:#fff;border:none;margin-top:6px;font-weight:700;";
      btn.onclick = tbxToggleModal;
      body.insertBefore(btn, body.firstChild);
    }

    const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
    if (pid !== _lastTbxPlotId) {
      tbxMuatTerpasang(pid);
      tbxRenderUI();
    }

    const devOn = typeof modeDev !== "undefined" && modeDev;
    const modal = document.getElementById("toolbox-studio-modal");
    if (!devOn && modal && getComputedStyle(modal).display !== "none") {
      modal.style.display = "none";
    }
  }, 300);

  window.addEventListener("keydown", function (e) {
    const tag = document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    const devOn = typeof modeDev !== "undefined" && modeDev;
    if (e.code === "KeyB" && devOn) {
      e.preventDefault();
      tbxToggleModal();
    }
  });
}

initToolboxSystem();
// =========================================================
// KOTAK 6A/6: EKSTRAKTOR UNIVERSAL PLUGIN, ANIMASI & EFEK
// =========================================================

window.TBX_BRIDGE = window.TBX_BRIDGE || {
  spawningPack: null,
  spawnIdx: 0
};

(function initToolboxUniversalExtractor() {
  const br = window.TBX_BRIDGE;

  // 1. Kloning aman semua userData buatan plugin
  br.ekstrakUserDataAman = function (ud) {
    if (!ud || typeof ud !== "object") return {};
    const bersih = {};
    const abaikan = new Set([
      "compiledScript", "partIndikator", "_gradTex", "_outlineLine",
      "_culledByOpt", "_batchedHidden", "cctvLed", "rakitanRef"
    ]);
    Object.keys(ud).forEach(function (k) {
      if (abaikan.has(k)) return;
      const val = ud[k];
      if (val === null || typeof val === "number" || typeof val === "string" || typeof val === "boolean") {
        bersih[k] = val;
      } else if (Array.isArray(val) || (typeof val === "object" && !val.isObject3D && !val.isTexture && !val.isMaterial)) {
        try { bersih[k] = JSON.parse(JSON.stringify(val)); } catch (e) {}
      }
    });
    return bersih;
  };

  // 2. Ekstrak seluruh tekstur (PBR / Kanvas) pada material
  br.ekstrakTeksturMaterial = function (mat) {
    if (!mat) return null;
    const ambilSrc = function (tex) {
      if (!tex || !tex.image) return "";
      if (tex.image.src) return tex.image.src;
      if (tex.image.toDataURL) {
        try { return tex.image.toDataURL("image/jpeg", 0.72); } catch (e) { return ""; }
      }
      return "";
    };
    const m = ambilSrc(mat.map);
    const n = ambilSrc(mat.normalMap);
    const r = ambilSrc(mat.roughnessMap);
    const e = ambilSrc(mat.emissiveMap);
    if (!m && !n && !r && !e) return null;
    return {
      map: m, normal: n, roughness: r, emissive: e,
      repeatX: mat.map ? mat.map.repeat.x : 1,
      repeatY: mat.map ? mat.map.repeat.y : 1
    };
  };

  // 3. Ekstrak semua child 3D tambahan dari plugin (Lampu, Sub-Mesh)
  br.ekstrakChildPlugins = function (mesh) {
    if (!mesh || !Array.isArray(mesh.children) || mesh.children.length === 0) return Array.of();
    const list = Array.of();
    const jumlahBawaan = mesh.userData._defaultChildCount || 0;

    mesh.children.forEach(function (ch, idx) {
      if (idx < jumlahBawaan) return;
      if (ch.isPointLight || ch.isSpotLight) {
        list.push({
          kind: ch.isSpotLight ? "spot" : "point",
          color: ch.color ? ch.color.getHex() : 0xffffff,
          intensity: ch.intensity !== undefined ? ch.intensity : 1.5,
          distance: ch.distance || 25,
          decay: ch.decay || 1,
          angle: ch.angle || 0.6,
          penumbra: ch.penumbra || 0.4,
          px: ch.position.x, py: ch.position.y, pz: ch.position.z,
          tx: ch.target ? ch.target.position.x : 0,
          ty: ch.target ? ch.target.position.y : -5,
          tz: ch.target ? ch.target.position.z : 0
        });
      } else if (ch.isMesh && ch.geometry && ch.material) {
        const box = new THREE.Box3().setFromBufferAttribute(ch.geometry.attributes.position);
        const sz = new THREE.Vector3();
        box.getSize(sz);
        list.push({
          kind: "submesh",
          sx: Math.max(0.05, sz.x * ch.scale.x),
          sy: Math.max(0.05, sz.y * ch.scale.y),
          sz: Math.max(0.05, sz.z * ch.scale.z),
          px: ch.position.x, py: ch.position.y, pz: ch.position.z,
          rx: ch.rotation.x, ry: ch.rotation.y, rz: ch.rotation.z,
          color: ch.material.color ? ch.material.color.getHex() : 0xffffff,
          emissive: ch.material.emissive ? ch.material.emissive.getHex() : 0x000000,
          opacity: ch.material.opacity !== undefined ? ch.material.opacity : 1,
          transparent: !!ch.material.transparent
        });
      }
    });
    return list;
  };

  // 4. Kumpulkan Plugin ON, Animasi Pro, dan UI 3D terkait
  br.bundelKeterkaitanPlugin = function (listMesh) {
    const namaSet = new Set();
    const folderSet = new Set();
    listMesh.forEach(function (m) {
      if (m.userData.namaCustom) namaSet.add(m.userData.namaCustom);
      if (m.userData.jenis) namaSet.add(m.userData.jenis);
      folderSet.add(m.userData.folder || "Folder Utama");
    });

    const activePlugins = Array.of();
    if (typeof daftarPluginLokal !== "undefined" && Array.isArray(daftarPluginLokal)) {
      daftarPluginLokal.forEach(function (plg) {
        if (plg && plg.aktif !== false && plg.script) {
          activePlugins.push(JSON.parse(JSON.stringify(plg)));
        }
      });
    }

    const relatedAnims = Array.of();
    if (typeof daftarAnim !== "undefined" && Array.isArray(daftarAnim)) {
      daftarAnim.forEach(function (a) {
        if ((a.targetTipe === "object" && namaSet.has(a.targetNama)) ||
            (a.targetTipe === "folder" && folderSet.has(a.targetNama))) {
          relatedAnims.push(JSON.parse(JSON.stringify(a)));
        }
      });
    }

    const relatedGuis = Array.of();
    if (typeof daftarGuiElements !== "undefined" && Array.isArray(daftarGuiElements)) {
      daftarGuiElements.forEach(function (g) {
        if (g.displayType !== "screen" && g.target3D && namaSet.has(g.target3D)) {
          relatedGuis.push(JSON.parse(JSON.stringify(g)));
        }
      });
    }

    return { plugins: activePlugins, anims: relatedAnims, guis: relatedGuis };
  };
})();
// =========================================================
// KOTAK 6B/6: PEMULIH EFEK & HOOK UPLOAD / DOWNLOAD TOOLBOX
// =========================================================

(function initToolboxUniversalRestorer() {
  const br = window.TBX_BRIDGE;
  if (!br) return alert("Pastikan Kotak 6A sudah ditempel di atas Kotak 6B!");

  function pulihkanObjekUniversal(mesh, dataObj) {
    if (!mesh || !dataObj) return;

    if (dataObj.extraUserData) {
      Object.assign(mesh.userData, JSON.parse(JSON.stringify(dataObj.extraUserData)));
    }

    if (dataObj.texData && mesh.material) {
      const loader = new THREE.TextureLoader();
      const muatTex = function (src, isColor) {
        if (!src) return null;
        const tex = loader.load(src);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(dataObj.texData.repeatX || 1, dataObj.texData.repeatY || 1);
        if (isColor && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      };
      if (dataObj.texData.map) {
        mesh.material.color.setHex(0xffffff);
        mesh.material.map = muatTex(dataObj.texData.map, true);
      }
      if (dataObj.texData.normal) mesh.material.normalMap = muatTex(dataObj.texData.normal, false);
      if (dataObj.texData.roughness) mesh.material.roughnessMap = muatTex(dataObj.texData.roughness, false);
      if (dataObj.texData.emissive) mesh.material.emissiveMap = muatTex(dataObj.texData.emissive, true);
      mesh.material.needsUpdate = true;
    }

    if (Array.isArray(dataObj.childPlugins)) {
      dataObj.childPlugins.forEach(function (ch) {
        if (ch.kind === "spot") {
          const sp = new THREE.SpotLight(ch.color, ch.intensity, ch.distance, ch.angle, ch.penumbra, ch.decay);
          sp.position.set(ch.px, ch.py, ch.pz);
          const tgt = new THREE.Object3D();
          tgt.position.set(ch.tx, ch.ty, ch.tz);
          mesh.add(tgt);
          sp.target = tgt;
          mesh.add(sp);
        } else if (ch.kind === "point") {
          const pt = new THREE.PointLight(ch.color, ch.intensity, ch.distance, ch.decay);
          pt.position.set(ch.px, ch.py, ch.pz);
          mesh.add(pt);
        } else if (ch.kind === "submesh") {
          const sub = new THREE.Mesh(
            new THREE.BoxGeometry(ch.sx, ch.sy, ch.sz),
            new THREE.MeshStandardMaterial({
              color: ch.color, emissive: ch.emissive,
              transparent: ch.transparent || ch.opacity < 1, opacity: ch.opacity
            })
          );
          sub.position.set(ch.px, ch.py, ch.pz);
          sub.rotation.set(ch.rx, ch.ry, ch.rz);
          mesh.add(sub);
        }
      });
    }
  }

  function pasangDependensiEksternal(bundle) {
    if (!bundle) return;

    if (Array.isArray(bundle.plugins) && typeof daftarPluginLokal !== "undefined") {
      let adaBaru = false;
      bundle.plugins.forEach(function (plg) {
        const sudahAda = daftarPluginLokal.some(function (x) { return x.id === plg.id || x.nama === plg.nama; });
        if (!sudahAda) {
          daftarPluginLokal.push(JSON.parse(JSON.stringify(plg)));
          adaBaru = true;
        }
        try {
          new Function(
            "plugin", "scene", "semuaObjek", "seleksi",
            "taruhObjek", "globalVars", "sceneVars", "notif",
            plg.script
          )(
            plg, scene, semuaObjekKota, objekTerpilihList,
            taruhObjek, globalVars, sceneVars, function () {}
          );
        } catch (e) {}
      });
      if (adaBaru && typeof simpanPluginPlot === "function") simpanPluginPlot();
    }

    if (Array.isArray(bundle.anims) && typeof daftarAnim !== "undefined") {
      bundle.anims.forEach(function (a) {
        const salin = JSON.parse(JSON.stringify(a));
        salin.id = "anim_tbx_" + Date.now() + "_" + Math.floor(Math.random() * 999);
        daftarAnim.push(salin);
      });
      if (bundle.anims.length && typeof saveAnim === "function") saveAnim();
    }

    if (Array.isArray(bundle.guis) && typeof daftarGuiElements !== "undefined") {
      bundle.guis.forEach(function (g) {
        const salin = JSON.parse(JSON.stringify(g));
        salin.id = "gui_tbx_" + Date.now() + "_" + Math.floor(Math.random() * 999);
        daftarGuiElements.push(salin);
      });
      if (bundle.guis.length && typeof simpanDataGui === "function") simpanDataGui();
    }
  }

  if (typeof taruhObjek === "function" && !taruhObjek._tbxUniversalHooked) {
    const _asliTaruh = taruhObjek;
    taruhObjek = function (jenis, x, z, opsi) {
      const mesh = _asliTaruh(jenis, x, z, opsi);
      if (mesh) {
        mesh.userData._defaultChildCount = mesh.children.length;
        if (br.spawningPack && Array.isArray(br.spawningPack.objects)) {
          const dataObj = br.spawningPack.objects.at(br.spawnIdx);
          br.spawnIdx++;
          if (dataObj) pulihkanObjekUniversal(mesh, dataObj);
        }
      }
      return mesh;
    };
    taruhObjek._tbxUniversalHooked = true;
  }

  if (typeof tbxKemasObjekList === "function" && !tbxKemasObjekList._universalHooked) {
    const _asliKemas = tbxKemasObjekList;
    tbxKemasObjekList = function (listMesh) {
      const hasil = _asliKemas(listMesh);
      if (Array.isArray(listMesh) && Array.isArray(hasil)) {
        listMesh.forEach(function (m, i) {
          if (hasil.at(i)) {
            hasil.at(i).extraUserData = br.ekstrakUserDataAman(m.userData);
            hasil.at(i).texData = br.ekstrakTeksturMaterial(m.material);
            hasil.at(i).childPlugins = br.ekstrakChildPlugins(m);
          }
        });
      }
      return hasil;
    };
    tbxKemasObjekList._universalHooked = true;
  }

  if (typeof tbxPublishAtauUpdate === "function" && !tbxPublishAtauUpdate._universalHooked) {
    const _asliPub = tbxPublishAtauUpdate;
    tbxPublishAtauUpdate = function () {
      const sumber = document.getElementById("tbx-in-sumber") ? document.getElementById("tbx-in-sumber").value : "seleksi";
      const targetMesh = typeof tbxAmbilTargetDariPilihan === "function" ? tbxAmbilTargetDariPilihan(sumber) : Array.of();
      const depBundle = br.bundelKeterkaitanPlugin(targetMesh);

      _asliPub();

      if (Array.isArray(tbxCatalog) && tbxCatalog.length > 0) {
        const terbaru = tbxEditItemId
          ? tbxCatalog.find(function (x) { return x.id === tbxEditItemId; })
          : tbxCatalog.at(0);
        if (terbaru) {
          terbaru.pluginBundle = depBundle;
          if (typeof tbxSimpanKatalog === "function") tbxSimpanKatalog();
        }
      }
    };
    tbxPublishAtauUpdate._universalHooked = true;
  }

  if (typeof tbxDownloadDanSpawn === "function" && !tbxDownloadDanSpawn._universalHooked) {
    const _asliDown = tbxDownloadDanSpawn;
    tbxDownloadDanSpawn = function (id) {
      br.spawningPack = typeof tbxCatalog !== "undefined"
        ? tbxCatalog.find(function (x) { return x.id === id; }) || null
        : null;
      br.spawnIdx = 0;

      if (br.spawningPack && br.spawningPack.pluginBundle) {
        pasangDependensiEksternal(br.spawningPack.pluginBundle);
      }
      _asliDown(id);
      br.spawningPack = null;
    };
    tbxDownloadDanSpawn._universalHooked = true;
  }
})();
// =========================================================
// FIX WARNA & MATERIAL DARI PLUGIN SAAT UPLOAD/DOWNLOAD TOOLBOX
// =========================================================

(function fixWarnaPluginToolbox() {
  let _sedangTbxDownload = false;
  let _dataItemAktif = null;
  let _idxObjekAktif = 0;

  // 1. Rekam seluruh konfigurasi warna & shader material yang diatur plugin
  function rekamMaterialPlugin(mesh) {
    if (!mesh || !mesh.material) return null;
    const mat = mesh.material;
    const ambilTex = function (t) {
      if (!t || !t.image) return "";
      if (t.image.src) return t.image.src;
      if (t.image.toDataURL) {
        try { return t.image.toDataURL("image/png"); } catch (e) { return ""; }
      }
      return "";
    };

    const getHex = function (col) {
      if (!col) return "#ffffff";
      return "#" + (THREE.SRGBColorSpace ? col.getHexString(THREE.SRGBColorSpace) : col.getHexString());
    };

    return {
      color: getHex(mat.color),
      emissive: getHex(mat.emissive),
      emissiveIntensity: mat.emissiveIntensity !== undefined ? mat.emissiveIntensity : 0,
      roughness: mat.roughness !== undefined ? mat.roughness : 0.5,
      metalness: mat.metalness !== undefined ? mat.metalness : 0,
      opacity: mat.opacity !== undefined ? mat.opacity : 1,
      transparent: !!mat.transparent,
      vertexColors: !!mat.vertexColors,
      map: ambilTex(mat.map),
      normalMap: ambilTex(mat.normalMap),
      roughnessMap: ambilTex(mat.roughnessMap),
      emissiveMap: ambilTex(mat.emissiveMap),
      repeatX: mat.map ? mat.map.repeat.x : 1,
      repeatY: mat.map ? mat.map.repeat.y : 1
    };
  }

  // 2. Terapkan kembali konfigurasi material plugin ke objek hasil download
  function terapkanMaterialPlugin(mesh, snap) {
    if (!mesh || !mesh.material || !snap) return;
    mesh.material = mesh.material.clone();
    const mat = mesh.material;

    const setCol = function (targetCol, hex) {
      if (!targetCol || !hex) return;
      if (THREE.SRGBColorSpace) targetCol.setStyle(hex, THREE.SRGBColorSpace);
      else targetCol.set(hex);
    };

    setCol(mat.color, snap.color);
    if (mat.emissive) setCol(mat.emissive, snap.emissive);
    if (mat.emissiveIntensity !== undefined) mat.emissiveIntensity = snap.emissiveIntensity;
    if (mat.roughness !== undefined) mat.roughness = snap.roughness;
    if (mat.metalness !== undefined) mat.metalness = snap.metalness;
    mat.opacity = snap.opacity;
    mat.transparent = snap.transparent || snap.opacity < 1;

    const loader = new THREE.TextureLoader();
    const muat = function (src, isColor) {
      if (!src) return null;
      const t = loader.load(src);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(snap.repeatX || 1, snap.repeatY || 1);
      if (isColor && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };

    if (snap.map) mat.map = muat(snap.map, true);
    if (snap.normalMap) mat.normalMap = muat(snap.normalMap, false);
    if (snap.roughnessMap) mat.roughnessMap = muat(snap.roughnessMap, false);
    if (snap.emissiveMap) mat.emissiveMap = muat(snap.emissiveMap, true);
    mat.needsUpdate = true;
  }

  // Hook saat Upload ke Toolbox
  if (typeof tbxKemasObjekList === "function" && !tbxKemasObjekList._matSnapHooked) {
    const _asliKemas = tbxKemasObjekList;
    tbxKemasObjekList = function (listMesh) {
      const hasil = _asliKemas(listMesh);
      if (Array.isArray(listMesh) && Array.isArray(hasil)) {
        listMesh.forEach(function (m, i) {
          if (hasil.at(i)) {
            hasil.at(i).matSnapshot = rekamMaterialPlugin(m);
          }
        });
      }
      return hasil;
    };
    tbxKemasObjekList._matSnapHooked = true;
  }

  // Hook saat Download dari Toolbox
  if (typeof tbxDownloadDanSpawn === "function" && !tbxDownloadDanSpawn._matSnapHooked) {
    const _asliDown = tbxDownloadDanSpawn;
    tbxDownloadDanSpawn = function (id) {
      _sedangTbxDownload = true;
      _dataItemAktif = typeof tbxCatalog !== "undefined"
        ? tbxCatalog.find(function (x) { return x.id === id; }) || null
        : null;
      _idxObjekAktif = 0;
      _asliDown(id);
      _sedangTbxDownload = false;
      _dataItemAktif = null;
    };
    tbxDownloadDanSpawn._matSnapHooked = true;
  }

  if (typeof taruhObjek === "function" && !taruhObjek._matSnapHooked) {
    const _asliTaruh = taruhObjek;
    taruhObjek = function (jenis, x, z, opsi) {
      const mesh = _asliTaruh(jenis, x, z, opsi);
      if (mesh && _sedangTbxDownload && _dataItemAktif && Array.isArray(_dataItemAktif.objects)) {
        const objData = _dataItemAktif.objects.at(_idxObjekAktif);
        _idxObjekAktif++;
        if (objData && objData.matSnapshot) {
          terapkanMaterialPlugin(mesh, objData.matSnapshot);
        }
      }
      return mesh;
    };
    taruhObjek._matSnapHooked = true;
  }
})();
