// =========================================================
// KOTAK 1/4: PENYIMPANAN, IDENTITAS & KEMAS OBJEK (BERSIH)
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

function tbxGetHexSRGB(col) {
  if (!col) return "#38bdf8";
  const hex = (typeof THREE !== "undefined" && THREE.SRGBColorSpace)
    ? col.getHexString(THREE.SRGBColorSpace)
    : col.getHexString();
  return "#" + hex;
}

function tbxEkstrakMaterial(mat) {
  if (!mat) return null;
  const ambilTex = function (t) {
    if (!t || !t.image) return "";
    if (t.image.src) return t.image.src;
    if (t.image.toDataURL) {
      try { return t.image.toDataURL("image/jpeg", 0.72); } catch (e) { return ""; }
    }
    return "";
  };
  return {
    color: tbxGetHexSRGB(mat.color),
    emissive: mat.emissive ? tbxGetHexSRGB(mat.emissive) : "#000000",
    emissiveIntensity: mat.emissiveIntensity !== undefined ? mat.emissiveIntensity : 0,
    roughness: mat.roughness !== undefined ? mat.roughness : 0.5,
    metalness: mat.metalness !== undefined ? mat.metalness : 0,
    opacity: mat.opacity !== undefined ? mat.opacity : 1,
    transparent: !!mat.transparent,
    map: ambilTex(mat.map),
    normalMap: ambilTex(mat.normalMap),
    roughnessMap: ambilTex(mat.roughnessMap),
    repeatX: mat.map ? mat.map.repeat.x : 1,
    repeatY: mat.map ? mat.map.repeat.y : 1
  };
}

function tbxEkstrakLampuAnak(mesh) {
  if (!mesh || !Array.isArray(mesh.children) || mesh.children.length === 0) return Array.of();
  const list = Array.of();
  mesh.children.forEach(function (ch) {
    if (ch.isPointLight || ch.isSpotLight) {
      list.push({
        tipe: ch.isSpotLight ? "spot" : "point",
        color: ch.color ? ch.color.getHex() : 0xffffff,
        intensity: ch.intensity !== undefined ? ch.intensity : 1.5,
        distance: ch.distance || 25,
        decay: ch.decay || 1,
        angle: ch.angle || 0.6,
        penumbra: ch.penumbra || 0.4,
        px: Number(ch.position.x.toFixed(3)),
        py: Number(ch.position.y.toFixed(3)),
        pz: Number(ch.position.z.toFixed(3)),
        tx: ch.target ? Number(ch.target.position.x.toFixed(3)) : 0,
        ty: ch.target ? Number(ch.target.position.y.toFixed(3)) : -5,
        tz: ch.target ? Number(ch.target.position.z.toFixed(3)) : 0
      });
    }
  });
  return list;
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
      warna: m.material ? tbxGetHexSRGB(m.material.color) : "#38bdf8",
      materialType: m.userData.materialType || "plastic",
      anchored: !!m.userData.anchored,
      collision: m.userData.collision !== false,
      shadow: m.userData.shadow !== false,
      matData: tbxEkstrakMaterial(m.material),
      lightsData: tbxEkstrakLampuAnak(m)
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
// KOTAK 2A: UPLOAD BARU, EDIT & UPDATE VERSI (CREATOR ONLY)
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
  if (!item || item.authorId !== tbxGetUid()) {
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
// KOTAK 2B: PULIHKAN MATERIAL/LAMPU, DOWNLOAD & UNINSTALL
// =========================================================

function tbxTerapkanEfekObjek(mesh, d) {
  if (!mesh || !d) return;

  if (d.matData && mesh.material) {
    mesh.material = mesh.material.clone();
    const mat = mesh.material;
    const snap = d.matData;
    const setCol = function (targetCol, hex) {
      if (!targetCol || !hex) return;
      if (THREE.SRGBColorSpace) targetCol.setStyle(hex, THREE.SRGBColorSpace);
      else targetCol.set(hex);
    };

    setCol(mat.color, snap.color);
    if (mat.emissive) setCol(mat.emissive, snap.emissive);
    if (snap.emissiveIntensity !== undefined) mat.emissiveIntensity = snap.emissiveIntensity;
    if (snap.roughness !== undefined) mat.roughness = snap.roughness;
    if (snap.metalness !== undefined) mat.metalness = snap.metalness;
    mat.opacity = snap.opacity;
    mat.transparent = snap.transparent || snap.opacity < 1;

    const loader = new THREE.TextureLoader();
    const muatTex = function (src, isColor) {
      if (!src) return null;
      const tex = loader.load(src);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(snap.repeatX || 1, snap.repeatY || 1);
      if (isColor && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };
    if (snap.map) mat.map = muatTex(snap.map, true);
    if (snap.normalMap) mat.normalMap = muatTex(snap.normalMap, false);
    if (snap.roughnessMap) mat.roughnessMap = muatTex(snap.roughnessMap, false);
    mat.needsUpdate = true;
  }

  if (Array.isArray(d.lightsData)) {
    d.lightsData.forEach(function (lt) {
      if (lt.tipe === "spot") {
        const sp = new THREE.SpotLight(lt.color, lt.intensity, lt.distance, lt.angle, lt.penumbra, lt.decay);
        sp.position.set(lt.px, lt.py, lt.pz);
        const tgt = new THREE.Object3D();
        tgt.position.set(lt.tx, lt.ty, lt.tz);
        mesh.add(tgt);
        sp.target = tgt;
        mesh.add(sp);
      } else {
        const pt = new THREE.PointLight(lt.color, lt.intensity, lt.distance, lt.decay);
        pt.position.set(lt.px, lt.py, lt.pz);
        mesh.add(pt);
      }
    });
  }
}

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
      tbxTerapkanEfekObjek(m, d);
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
  if (st) st.innerText = "Toolbox: \"" + item.nama + "\" dipasang (" + spawnedMeshes.length + " blok)!";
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
// KOTAK 3A: NAVIGASI TAB & KERANGKA MODAL TOOLBOX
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
  const lama = document.getElementById("toolbox-studio-modal");
  if (lama) lama.remove();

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
    "<div id='tbx-pane-upload' style='padding:14px;overflow-y:auto;display:none;gap:8px;'></div>",
    "</div>"
  ).join("");

  document.body.appendChild(modal);
  if (typeof tbxIsiFormUploadUI === "function") tbxIsiFormUploadUI();
}
// =========================================================
// KOTAK 3B: FORM UPLOAD, FOTO PREVIEW & EVENT FILTER UI
// =========================================================

function tbxIsiFormUploadUI() {
  const paneUp = document.getElementById("tbx-pane-upload");
  const modal = document.getElementById("toolbox-studio-modal");
  if (!paneUp || !modal) return;

  paneUp.innerHTML = Array.of(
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
    "</div>"
  ).join("");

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
// KOTAK 4A: RENDER KARTU KATALOG & HAK AKSES CREATOR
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
// =========================================================
// KOTAK 4B: INISIALISASI TOMBOL EDIT MODE & SHORTCUT (B)
// =========================================================

function initToolboxSystem() {
  tbxBacaKatalog();
  tbxMuatTerpasang();
  tbxBuatUI();
  if (typeof tbxIsiFormUploadUI === "function") tbxIsiFormUploadUI();

  if (!window._tbxLoopStarted) {
    window._tbxLoopStarted = true;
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
}

initToolboxSystem();
