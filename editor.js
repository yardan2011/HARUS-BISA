let modeDev = false, modeFreecam = false, objekTerpilih = null;
let sedangDragKamera = false;
let objekTerpilihList = Array.of();
let daftarFolderOutliner = Array.of("Folder Utama");
let sedangBoxSelect = false;
let boxSelectStart = { x: 0, y: 0 };
let boxSelectEl = null;
let ghostMesh = null;
let rotasiPreview = { x: 0, y: 0, z: 0 };
let gagang3D = Array.of(), gagangAktif = null, stateSebelumDrag = null;
let clipboardObjek = null;
let undoStack = Array.of(), redoStack = Array.of();
const raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2();
const dragPlane = new THREE.Plane();
const dragOffset = new THREE.Vector3();
const dragIntersect = new THREE.Vector3();
let resizeStartBox = new THREE.Box3();
let resizeStartScale = new THREE.Vector3();
let resizeStartPos = new THREE.Vector3();

boxSelectEl = document.createElement("div");
boxSelectEl.style.cssText = Array.of(
  "position:fixed;border:2px dashed #00ffcc;",
  "background:rgba(0,255,204,0.18);pointer-events:none;",
  "display:none;z-index:999;"
).join("");
document.body.appendChild(boxSelectEl);

function rekamHistory(aksi, mesh, dataLama = null, dataBaru = null) {
  undoStack.push({ aksi, mesh, dataLama, dataBaru });
  if (undoStack.length > 50) undoStack.shift();
  redoStack = Array.of();
}

function terapkanGradientKeMesh(m, aktif, warnaA, warnaB, sudutDeg) {
  if (!m || !m.material) return;
  m.userData.gradOn = !!aktif;
  m.userData.gradColorA = warnaA || "#" + m.material.color.getHexString();
  m.userData.gradColorB = warnaB || "#38bdf8";
  m.userData.gradAngle = Number(sudutDeg) || 0;
  if (!aktif) {
    if (m.userData._gradTex) {
      m.userData._gradTex.dispose();
      m.userData._gradTex = null;
    }
    m.material.map = null;
    m.material.color.set(m.userData.gradColorA);
    m.material.needsUpdate = true;
    return;
  }
  const cv = document.createElement("canvas");
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext("2d");
  const rad = (m.userData.gradAngle * Math.PI) / 180;
  const dx = Math.cos(rad) * 64;
  const dy = Math.sin(rad) * 64;
  const grad = ctx.createLinearGradient(64 - dx, 64 - dy, 64 + dx, 64 + dy);
  grad.addColorStop(0, m.userData.gradColorA);
  grad.addColorStop(1, m.userData.gradColorB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  if (m.userData._gradTex) m.userData._gradTex.dispose();
  const tex = new THREE.CanvasTexture(cv);
  m.userData._gradTex = tex;
  m.material.color.setHex(0xffffff);
  m.material.map = tex;
  m.material.needsUpdate = true;
}

function ambilState(m) {
  return {
    pos: m.position.clone(),
    rot: m.rotation.clone(),
    scale: m.scale.clone(),
    warna: m.material.color.getHex(),
    materialType: m.userData.materialType || "plastic",
    anchored: !!m.userData.anchored,
    collision: m.userData.collision,
    shadow: m.userData.shadow,
    transparency: Number(m.userData.transparency) || 0,
    reflectance: Number(m.userData.reflectance) || 0,
    gradOn: !!m.userData.gradOn,
    gradColorA: m.userData.gradColorA || "#" + m.material.color.getHexString(),
    gradColorB: m.userData.gradColorB || "#38bdf8",
    gradAngle: Number(m.userData.gradAngle) || 0
  };
}

function terapkanState(m, s) {
  m.position.copy(s.pos);
  m.rotation.copy(s.rot);
  m.scale.copy(s.scale);
  m.material.color.setHex(s.warna);
  if (typeof terapkanTipeMaterial === "function") {
    terapkanTipeMaterial(m, s.materialType || "plastic");
  }
  const tr = Math.max(0, Math.min(0.95, Number(s.transparency) || 0));
  m.userData.transparency = tr;
  if (tr > 0) {
    m.material.transparent = true;
    m.material.opacity = 1 - tr;
  }
  const rf = Math.max(0, Math.min(1, Number(s.reflectance) || 0));
  m.userData.reflectance = rf;
  if (rf > 0) {
    m.material.metalness = Math.max(m.material.metalness || 0, rf);
    m.material.roughness = Math.min(m.material.roughness || 0.6, 1 - rf * 0.85);
  }
  terapkanGradientKeMesh(m, s.gradOn, s.gradColorA, s.gradColorB, s.gradAngle);
  m.userData.anchored = s.anchored;
  m.userData.collision = s.collision;
  m.userData.shadow = s.shadow;
  m.castShadow = s.shadow;
  m.receiveShadow = s.shadow;
  m.material.needsUpdate = true;
  updatePosisiGagang();
}
function undoAksi() {
  if (undoStack.length === 0) return;
  const item = undoStack.pop();
  redoStack.push(item);
  if (item.aksi === "tambah") {
    scene.remove(item.mesh);
    const idx = semuaObjekKota.indexOf(item.mesh);
    if (idx > -1) semuaObjekKota.splice(idx, 1);
    if (typeof inventoryMekanik !== "undefined" && inventoryMekanik[item.mesh.userData.jenis] !== undefined) {
      inventoryMekanik[item.mesh.userData.jenis]++;
      simpanInventory();
    }
    hapusHighlight();
    hapusGagang3D();
  } else if (item.aksi === "hapus") {
    scene.add(item.mesh);
    semuaObjekKota.push(item.mesh);
  } else if (item.aksi === "ubah") {
    terapkanState(item.mesh, item.dataLama);
  }
  renderOutlinerUI();
}

function redoAksi() {
  if (redoStack.length === 0) return;
  const item = redoStack.pop();
  undoStack.push(item);
  if (item.aksi === "tambah") {
    scene.add(item.mesh);
    semuaObjekKota.push(item.mesh);
  } else if (item.aksi === "hapus") {
    scene.remove(item.mesh);
    const idx = semuaObjekKota.indexOf(item.mesh);
    if (idx > -1) semuaObjekKota.splice(idx, 1);
  } else if (item.aksi === "ubah") {
    terapkanState(item.mesh, item.dataBaru);
  }
  renderOutlinerUI();
}

function copyObjekTerpilih() {
  if (objekTerpilihList.length === 0) return;
  clipboardObjek = objekTerpilihList.map(m => ({ jenis: m.userData.jenis, state: ambilState(m) }));
}

function pasteObjek() {
  if (!clipboardObjek || clipboardObjek.length === 0) return;
  hapusHighlight();
  clipboardObjek.forEach(item => {
    const s = item.state;
    const baru = taruhObjek(item.jenis, s.pos.x + 3, s.pos.z + 3, {
      y: s.pos.y,
      warna: "#" + s.warna.toString(16).padStart(6, "0"),
      materialType: s.materialType,
      rx: (s.rot.x * 180) / Math.PI,
      ry: (s.rot.y * 180) / Math.PI,
      rz: (s.rot.z * 180) / Math.PI,
      sx: s.scale.x, sy: s.scale.y, sz: s.scale.z,
      anchored: s.anchored, collision: s.collision, shadow: s.shadow
    });
    terapkanState(baru, { ...s, pos: baru.position.clone() });
    rekamHistory("tambah", baru);
    pilihObjek(baru, true);
  });
  if (objekTerpilih) buatGagang3D(objekTerpilih);
  renderOutlinerUI();
}

window.addEventListener("keydown", e => {
  const tag = document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.ctrlKey && e.code === "KeyZ") { e.preventDefault(); undoAksi(); return; }
  if (e.ctrlKey && e.code === "KeyY") { e.preventDefault(); redoAksi(); return; }
  if (e.ctrlKey && e.code === "KeyC" && modeDev) { e.preventDefault(); copyObjekTerpilih(); return; }
  if (e.ctrlKey && e.code === "KeyV" && modeDev) { e.preventDefault(); pasteObjek(); return; }
  if (modeDev && (e.code === "Delete" || e.code === "Backspace") && objekTerpilihList.length > 0) {
    e.preventDefault();
    objekTerpilihList.forEach(t => {
      rekamHistory("hapus", t);
      scene.remove(t);
      const idx = semuaObjekKota.indexOf(t);
      if (idx > -1) semuaObjekKota.splice(idx, 1);
      if (typeof inventoryMekanik !== "undefined" && inventoryMekanik[t.userData.jenis] !== undefined) {
        inventoryMekanik[t.userData.jenis]++;
        simpanInventory();
      }
    });
    hapusGagang3D();
    hapusHighlight();
    renderOutlinerUI();
    return;
  }
  if (e.code === "KeyE") {
    modeDev = !modeDev;
    const devUi = document.getElementById("dev-ui-container");
    if (devUi) devUi.style.display = modeDev ? "block" : "none";
    const propWin = document.getElementById("studio-props-pro");
    if (propWin) propWin.style.display = modeDev ? "block" : "none";
    if (modeDev) {
      if (typeof sinkronDropdownBuild === "function") sinkronDropdownBuild();
      gantiAlatBuild();
      renderOutlinerUI();
      sinkronExactTransformUI();
    } else {
      modeFreecam = false;
      const cbFree = document.getElementById("cek-freecam");
      if (cbFree) cbFree.checked = false;
      hapusGhost();
      hapusGagang3D();
      hapusHighlight();
      if (typeof rekamSnapshotEditMode === "function") rekamSnapshotEditMode();
    }
    const st = document.getElementById("status");
    if (st) st.innerText = modeDev ? "3D PRO STUDIO (Klik Kanan = Pilih)" : "Jalan Kaki";
  }
  if (modeDev && (e.code === "KeyR" || e.code === "KeyT")) {
    const sudut = e.code === "KeyR" ? 45 : 15;
    rotasiPreview.y = (rotasiPreview.y + sudut) % 360;
    if (ghostMesh) ghostMesh.rotation.y = (rotasiPreview.y * Math.PI) / 180;
    objekTerpilihList.forEach(obj => {
      const lama = ambilState(obj);
      obj.rotation.y += (sudut * Math.PI) / 180;
      rekamHistory("ubah", obj, lama, ambilState(obj));
    });
    updatePosisiGagang();
  }
});
function updateGhostPreview() {
  hapusGhost();
  if (!modeDev || document.getElementById("mode-alat").value !== "place") return;
  const jenis = document.getElementById("pilih-objek").value;
  const { geo, tinggiDasar } = buatGeometriDanMaterial(jenis, "#00ff88");
  ghostMesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.45 })
  );
  if (jenis === "tangga") ghostMesh.rotation.x = (30 * Math.PI) / 180;
  ghostMesh.rotation.y = (rotasiPreview.y * Math.PI) / 180;
  ghostMesh.userData.tinggi = tinggiDasar;
  scene.add(ghostMesh);
}

function hapusGhost() {
  if (ghostMesh) { scene.remove(ghostMesh); ghostMesh = null; }
}

function buatGagang3D(mesh) {
  hapusGagang3D();
  if (!mesh) return;
  const alat = document.getElementById("mode-alat").value;
  const list = alat === "resize"
    ? Array.of(
        { dir: "+x", color: 0xff2222 }, { dir: "-x", color: 0xff2222 },
        { dir: "+y", color: 0x22ff22 }, { dir: "-y", color: 0x22ff22 },
        { dir: "+z", color: 0x2288ff }, { dir: "-z", color: 0x2288ff }
      )
    : Array.of(
        { dir: "+x", color: 0xff2222 },
        { dir: "+y", color: 0x22ff22 },
        { dir: "+z", color: 0x2288ff }
      );
  const rad = alat === "resize" ? 0.65 : 0.75;
  list.forEach(item => {
    const bola = new THREE.Mesh(
      new THREE.SphereGeometry(rad, 16, 16),
      new THREE.MeshBasicMaterial({ color: item.color, depthTest: false })
    );
    bola.renderOrder = 999;
    bola.userData = { isHandle: true, dir: item.dir, axis: item.dir.at(1) };
    scene.add(bola);
    gagang3D.push(bola);
  });
  updatePosisiGagang();
}

function updatePosisiGagang() {
  if (!objekTerpilih) return;
  if (typeof sinkronExactTransformUI === "function") sinkronExactTransformUI();
  if (gagang3D.length === 0) return;
  const box = new THREE.Box3().setFromObject(objekTerpilih);
  const center = box.getCenter(new THREE.Vector3());
  gagang3D.forEach(bola => {
    const dir = bola.userData.dir;
    bola.position.copy(center);
    if (dir === "+x") bola.position.x = box.max.x + 0.9;
    if (dir === "-x") bola.position.x = box.min.x - 0.9;
    if (dir === "+y") bola.position.y = box.max.y + 0.9;
    if (dir === "-y") bola.position.y = box.min.y - 0.9;
    if (dir === "+z") bola.position.z = box.max.z + 0.9;
    if (dir === "-z") bola.position.z = box.min.z - 0.9;
  });
}

function hapusGagang3D() {
  gagang3D.forEach(b => scene.remove(b));
  gagang3D = Array.of();
  gagangAktif = null;
}

function gantiAlatBuild() {
  const alat = document.getElementById("mode-alat").value;
  hapusGhost();
  hapusGagang3D();
  if (alat === "place") {
    if (objekTerpilih) buatGagang3D(objekTerpilih);
    updateGhostPreview();
  } else if ((alat === "move" || alat === "resize" || alat === "rotate") && objekTerpilih) {
    buatGagang3D(objekTerpilih);
  }
}

function toggleFreecam() {
  const cb = document.getElementById("cek-freecam");
  modeFreecam = cb.checked;
  cb.blur();
  if (modeFreecam) {
    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, "YXZ");
    camera.rotation.order = "YXZ";
    camera.rotation.set(euler.x, euler.y, 0);
  } else {
    camera.rotation.set(0, 0, 0);
  }
}

window.addEventListener("contextmenu", e => { if (modeDev) e.preventDefault(); });
window.addEventListener("mousedown", e => {
  if (!modeDev) return;
  if (modeFreecam && e.button === 2) { sedangDragKamera = true; return; }
  if (e.target.tagName !== "CANVAS") return;
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  if (e.button === 2 && !modeFreecam) {
    const kp = raycaster.intersectObjects(semuaObjekKota);
    if (kp.length > 0) {
      pilihObjek(kp.at(0).object, e.shiftKey);
      buatGagang3D(objekTerpilih);
    }
    return;
  }
  if (e.button !== 0) return;
  const alat = document.getElementById("mode-alat").value;
  if ((alat === "place" || alat === "move" || alat === "resize" || alat === "rotate") && gagang3D.length > 0) {
    const kena = raycaster.intersectObjects(gagang3D);
    if (kena.length > 0) {
      const hitObj = kena.at(0).object;
      gagangAktif = hitObj.userData.dir;
      stateSebelumDrag = ambilState(objekTerpilih);
      resizeStartBox.setFromObject(objekTerpilih);
      resizeStartScale.copy(objekTerpilih.scale);
      resizeStartPos.copy(objekTerpilih.position);
      const ak = new THREE.Vector3();
      camera.getWorldDirection(ak);
      const sb = hitObj.userData.axis;
      if (sb === "x" || sb === "z") {
        dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), kena.at(0).point);
      } else {
        ak.y = 0;
        if (ak.lengthSq() < 0.001) ak.set(0, 0, 1);
        dragPlane.setFromNormalAndCoplanarPoint(ak.normalize(), kena.at(0).point);
      }
      if (raycaster.ray.intersectPlane(dragPlane, dragIntersect)) {
        dragOffset.copy(objekTerpilih.position).sub(dragIntersect);
      }
      return;
    }
  }
  if (alat === "place" && ghostMesh) {
    const j = document.getElementById("pilih-objek").value;
    if (typeof inventoryMekanik !== "undefined" && inventoryMekanik[j] !== undefined) {
      if (inventoryMekanik[j] <= 0) { alert("Stok habis! Beli di Shop (tekan B)."); return; }
      inventoryMekanik[j]--;
      simpanInventory();
    }
    const baru = taruhObjek(j, ghostMesh.position.x, ghostMesh.position.z, {
      y: ghostMesh.position.y,
      ry: rotasiPreview.y,
      materialType: document.getElementById("pilih-material").value,
      anchored: (j === "switch_btn" || j === "toggle_lever" || j === "checkpoint" || j === "lava_block")
        ? true
        : document.getElementById("cek-anchor").checked,
      collision: document.getElementById("cek-collision").checked,
      shadow: document.getElementById("cek-shadow").checked
    });
    baru.userData.triggerBy = document.getElementById("input-trigger-objek").value.trim();
    rekamHistory("tambah", baru);
    pilihObjek(baru, false);
    buatGagang3D(baru);
    renderOutlinerUI();
  } else if (alat === "move" || alat === "resize" || alat === "rotate") {
    const kena = raycaster.intersectObjects(semuaObjekKota);
    if (kena.length > 0) {
      pilihObjek(kena.at(0).object, e.shiftKey);
      buatGagang3D(objekTerpilih);
    } else {
      if (!e.shiftKey) { hapusGagang3D(); hapusHighlight(); }
      sedangBoxSelect = true;
      boxSelectStart = { x: e.clientX, y: e.clientY };
      boxSelectEl.style.left = e.clientX + "px";
      boxSelectEl.style.top = e.clientY + "px";
      boxSelectEl.style.width = "0px";
      boxSelectEl.style.height = "0px";
      boxSelectEl.style.display = "block";
    }
  } else if (alat === "paint") {
    const kena = raycaster.intersectObjects(semuaObjekKota);
    if (kena.length > 0) {
      if (!objekTerpilihList.includes(kena.at(0).object)) pilihObjek(kena.at(0).object, e.shiftKey);
      objekTerpilihList.forEach(obj => {
        const lama = ambilState(obj);
        obj.material.color.set(document.getElementById("input-warna").value);
        terapkanTipeMaterial(obj, document.getElementById("pilih-material").value);
        rekamHistory("ubah", obj, lama, ambilState(obj));
      });
    }
  } else if (alat === "delete") {
    const kena = raycaster.intersectObjects(semuaObjekKota);
    if (kena.length > 0) {
      const t = kena.at(0).object;
      rekamHistory("hapus", t);
      scene.remove(t);
      const idx = semuaObjekKota.indexOf(t);
      if (idx > -1) semuaObjekKota.splice(idx, 1);
      if (typeof inventoryMekanik !== "undefined" && inventoryMekanik[t.userData.jenis] !== undefined) {
        inventoryMekanik[t.userData.jenis]++;
        simpanInventory();
      }
      hapusGagang3D();
      hapusHighlight();
      renderOutlinerUI();
    }
  }
});
window.addEventListener("mousemove", e => {
  if (modeFreecam && sedangDragKamera) {
    camera.rotation.y -= e.movementX * 0.004;
    camera.rotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, camera.rotation.x - e.movementY * 0.004));
    return;
  }
  if (!modeDev) return;
  if (sedangBoxSelect) {
    boxSelectEl.style.left = Math.min(boxSelectStart.x, e.clientX) + "px";
    boxSelectEl.style.top = Math.min(boxSelectStart.y, e.clientY) + "px";
    boxSelectEl.style.width = Math.abs(e.clientX - boxSelectStart.x) + "px";
    boxSelectEl.style.height = Math.abs(e.clientY - boxSelectStart.y) + "px";
    return;
  }
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const grid = parseFloat(document.getElementById("grid-size").value) || 1;
  const alat = document.getElementById("mode-alat").value;
  if ((alat === "place" || alat === "move") && gagangAktif && objekTerpilih) {
    if (raycaster.ray.intersectPlane(dragPlane, dragIntersect)) {
      const tp = dragIntersect.clone().add(dragOffset);
      const ax = gagangAktif.at(1);
      const dx = ax === "x" ? Math.round(tp.x / grid) * grid - objekTerpilih.position.x : 0;
      const dy = ax === "y" ? Math.round(tp.y / grid) * grid - objekTerpilih.position.y : 0;
      const dz = ax === "z" ? Math.round(tp.z / grid) * grid - objekTerpilih.position.z : 0;
      objekTerpilihList.forEach(obj => { obj.position.x += dx; obj.position.y += dy; obj.position.z += dz; });
      updatePosisiGagang();
    }
    return;
  }
  if (alat === "place" && ghostMesh && !gagangAktif) {
    const pijakan = typeof grupVisualPlot !== "undefined" ? grupVisualPlot.children : Array.of();
    const kena = raycaster.intersectObjects(Array.of(ground).concat(pijakan, semuaObjekKota));
    if (kena.length > 0) {
      const h = kena.at(0);
      ghostMesh.position.set(
        Math.round(h.point.x / grid) * grid,
        h.point.y + ghostMesh.userData.tinggi / 2,
        Math.round(h.point.z / grid) * grid
      );
    }
  }
  if (alat === "rotate" && gagangAktif && objekTerpilih) {
    const rad = e.movementX * 0.02;
    const ax = gagangAktif.at(1);
    objekTerpilihList.forEach(obj => {
      if (ax === "x") obj.rotation.x += rad;
      if (ax === "y") obj.rotation.y += rad;
      if (ax === "z") obj.rotation.z += rad;
    });
    updatePosisiGagang();
  }
  if (alat === "resize" && gagangAktif && objekTerpilih && raycaster.ray.intersectPlane(dragPlane, dragIntersect)) {
    const sz = new THREE.Vector3();
    resizeStartBox.getSize(sz);
    const sn = v => Math.round(v / grid) * grid;
    const bMin = resizeStartBox.min;
    const bMax = resizeStartBox.max;
    if (gagangAktif === "+x") { const n = Math.max(bMin.x + 0.2, sn(dragIntersect.x)) - bMin.x; objekTerpilih.scale.x = resizeStartScale.x * (n / sz.x); objekTerpilih.position.x = bMin.x + n / 2; }
    else if (gagangAktif === "-x") { const n = bMax.x - Math.min(bMax.x - 0.2, sn(dragIntersect.x)); objekTerpilih.scale.x = resizeStartScale.x * (n / sz.x); objekTerpilih.position.x = bMax.x - n / 2; }
    else if (gagangAktif === "+y") { const n = Math.max(bMin.y + 0.2, sn(dragIntersect.y)) - bMin.y; objekTerpilih.scale.y = resizeStartScale.y * (n / sz.y); objekTerpilih.position.y = bMin.y + n / 2; }
    else if (gagangAktif === "-y") { const n = bMax.y - Math.min(bMax.y - 0.2, sn(dragIntersect.y)); objekTerpilih.scale.y = resizeStartScale.y * (n / sz.y); objekTerpilih.position.y = bMax.y - n / 2; }
    else if (gagangAktif === "+z") { const n = Math.max(bMin.z + 0.2, sn(dragIntersect.z)) - bMin.z; objekTerpilih.scale.z = resizeStartScale.z * (n / sz.z); objekTerpilih.position.z = bMin.z + n / 2; }
    else if (gagangAktif === "-z") { const n = bMax.z - Math.min(bMax.z - 0.2, sn(dragIntersect.z)); objekTerpilih.scale.z = resizeStartScale.z * (n / sz.z); objekTerpilih.position.z = bMax.z - n / 2; }
    updatePosisiGagang();
  }
});
window.addEventListener("mouseup", e => {
  if (sedangBoxSelect) {
    sedangBoxSelect = false;
    boxSelectEl.style.display = "none";
    const minX = Math.min(boxSelectStart.x, e.clientX);
    const maxX = Math.max(boxSelectStart.x, e.clientX);
    const minY = Math.min(boxSelectStart.y, e.clientY);
    const maxY = Math.max(boxSelectStart.y, e.clientY);
    if (maxX - minX > 6 && maxY - minY > 6) {
      semuaObjekKota.forEach(obj => {
        const proj = obj.position.clone().project(camera);
        const sx = (proj.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-proj.y * 0.5 + 0.5) * window.innerHeight;
        if (sx >= minX && sx <= maxX && sy >= minY && sy <= maxY) pilihObjek(obj, true);
      });
      if (objekTerpilih) buatGagang3D(objekTerpilih);
    }
  }
  if (gagangAktif && objekTerpilih && stateSebelumDrag) {
    rekamHistory("ubah", objekTerpilih, stateSebelumDrag, ambilState(objekTerpilih));
  }
  sedangDragKamera = false;
  gagangAktif = null;
  stateSebelumDrag = null;
});

function updateFreecam(keys) {
  if (!modeFreecam) return;
  const speed = keys.ShiftLeft ? 1.8 : 0.7;
  const fwd = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
  const rgt = new THREE.Vector3(1, 0, 0).applyEuler(camera.rotation);
  if (keys.KeyW) camera.position.addScaledVector(fwd, speed);
  if (keys.KeyS) camera.position.addScaledVector(fwd, -speed);
  if (keys.KeyD) camera.position.addScaledVector(rgt, speed);
  if (keys.KeyA) camera.position.addScaledVector(rgt, -speed);
  if (keys.KeyQ || keys.Space) camera.position.y += speed;
  if (keys.KeyZ) camera.position.y -= speed;
}
function buatPanelStudioPropsPro() {
  const lamaA = document.getElementById("studio-props-pro");
  if (lamaA) lamaA.remove();
  const lamaB = document.getElementById("studio-tools-20");
  if (lamaB) lamaB.remove();

  const box = document.getElementById("box-generator");
  if (!box || document.getElementById("ed-inline-dock")) return;
  const body = box.querySelector(".panel-body") || box;

  const dock = document.createElement("div");
  dock.id = "ed-inline-dock";
  dock.style.cssText = Array.of(
    "margin-top:6px;padding-top:6px;",
    "border-top:1px solid rgba(56,189,248,0.28);",
    "display:grid;gap:5px;font-size:0.76em;"
  ).join("");

  dock.innerHTML = Array.of(
    "<div style='display:grid;grid-template-columns:repeat(3,1fr);gap:3px;'>",
    "<button type='button' id='ed-tab-xyz' title='Transform X/Y/Z'",
    " onclick=\"pilihSubTabEditor('xyz')\" style='margin:0;padding:4px;'>XYZ</button>",
    "<button type='button' id='ed-tab-mat' title='Material, Transparansi, Gradasi, Outline'",
    " onclick=\"pilihSubTabEditor('mat')\" style='margin:0;padding:4px;'>FX</button>",
    "<button type='button' id='ed-tab-msh' title='Mesh & 20 Alat Studio'",
    " onclick=\"pilihSubTabEditor('msh')\" style='margin:0;padding:4px;'>MESH</button>",
    "</div>",
    "<div id='ed-pane-xyz' style='display:grid;gap:4px;'>",
    "<div style='display:grid;grid-template-columns:16px repeat(3,1fr);gap:3px;align-items:center;'>",
    "<b>P</b>",
    "<input type='number' step='0.25' id='prop-px' oninput='terapkanExactTransform()'>",
    "<input type='number' step='0.25' id='prop-py' oninput='terapkanExactTransform()'>",
    "<input type='number' step='0.25' id='prop-pz' oninput='terapkanExactTransform()'>",
    "<b>R</b>",
    "<input type='number' step='5' id='prop-rx' oninput='terapkanExactTransform()'>",
    "<input type='number' step='5' id='prop-ry' oninput='terapkanExactTransform()'>",
    "<input type='number' step='5' id='prop-rz' oninput='terapkanExactTransform()'>",
    "<b>S</b>",
    "<input type='number' step='0.1' min='0.1' id='prop-sx' oninput='terapkanExactTransform()'>",
    "<input type='number' step='0.1' min='0.1' id='prop-sy' oninput='terapkanExactTransform()'>",
    "<input type='number' step='0.1' min='0.1' id='prop-sz' oninput='terapkanExactTransform()'>",
    "</div></div>",
    "<div id='ed-pane-mat' style='display:none;gap:4px;'>",
    "<label>Alpha <b id='rbx-tr-val'>0.00</b>",
    "<input type='range' id='rbx-tr' min='0' max='0.95' step='0.05' value='0'",
    " oninput='ubahAppearanceRoblox()' style='width:100%;'></label>",
    "<label>Gloss <b id='rbx-rf-val'>0.00</b>",
    "<input type='range' id='rbx-rf' min='0' max='1' step='0.05' value='0'",
    " oninput='ubahAppearanceRoblox()' style='width:100%;'></label>",
    "<div style='display:grid;grid-template-columns:auto 1fr 1fr 48px;gap:3px;align-items:center;'>",
    "<input type='checkbox' id='rbx-grad-on' title='Gradasi' onchange='ubahAppearanceRoblox()'>",
    "<input type='color' id='rbx-grad-a' value='#38bdf8' oninput='ubahAppearanceRoblox()'>",
    "<input type='color' id='rbx-grad-b' value='#6366f1' oninput='ubahAppearanceRoblox()'>",
    "<input type='number' id='rbx-grad-ang' value='45' step='15' oninput='ubahAppearanceRoblox()'>",
    "</div>",
    "<div id='ed-outline-slot' style='display:grid;grid-template-columns:auto 48px 1fr;gap:3px;align-items:center;'></div>",
    "</div>",
    "<div id='ed-pane-msh' style='display:none;grid-template-columns:repeat(5,1fr);gap:3px;'></div>"
  ).join("");

  body.appendChild(dock);
  pilihSubTabEditor("xyz");
  aktifkanDraggablePanels();
}

function pilihSubTabEditor(nama) {
  Array.of("xyz", "mat", "msh").forEach(k => {
    const p = document.getElementById("ed-pane-" + k);
    const b = document.getElementById("ed-tab-" + k);
    if (p) p.style.display = k === nama ? (k === "msh" ? "grid" : "grid") : "none";
    if (b) b.style.background = k === nama ? "#0284c7" : "#1e293b";
  });
}

function ubahAppearanceRoblox() {
  if (objekTerpilihList.length === 0) return;
  const tr = parseFloat(document.getElementById("rbx-tr").value) || 0;
  const rf = parseFloat(document.getElementById("rbx-rf").value) || 0;
  const gradOn = document.getElementById("rbx-grad-on").checked;
  const gradA = document.getElementById("rbx-grad-a").value;
  const gradB = document.getElementById("rbx-grad-b").value;
  const gradAng = parseFloat(document.getElementById("rbx-grad-ang").value) || 0;
  const lblTr = document.getElementById("rbx-tr-val");
  const lblRf = document.getElementById("rbx-rf-val");
  if (lblTr) lblTr.textContent = tr.toFixed(2);
  if (lblRf) lblRf.textContent = rf.toFixed(2);
  objekTerpilihList.forEach(o => {
    const lama = ambilState(o);
    o.userData.transparency = tr;
    o.material.transparent = tr > 0 || o.userData.materialType === "glass";
    o.material.opacity = tr > 0 ? 1 - tr : (o.userData.materialType === "glass" ? 0.4 : 1);
    o.userData.reflectance = rf;
    if (rf > 0) {
      o.material.metalness = rf;
      o.material.roughness = Math.max(0.05, 1 - rf * 0.9);
    }
    terapkanGradientKeMesh(o, gradOn, gradA, gradB, gradAng);
    rekamHistory("ubah", o, lama, ambilState(o));
  });
}

function hapusHighlight() {
  objekTerpilihList.forEach(o => {
    if (o && o.material) {
      if (o.userData.materialType === "neon") o.material.emissive.copy(o.material.color);
      else o.material.emissive.setHex(0x000000);
    }
  });
  objekTerpilihList = Array.of();
  objekTerpilih = null;
  const namaEl = document.getElementById("nama-terpilih");
  if (namaEl) namaEl.innerText = "Belum ada objek";
  renderOutlinerUI();
}

function pilihObjek(mesh, tambahMulti = false) {
  if (!tambahMulti) hapusHighlight();
  if (!objekTerpilihList.includes(mesh)) objekTerpilihList.push(mesh);
  objekTerpilih = mesh;
  if (mesh.userData.materialType !== "neon") mesh.material.emissive.setHex(0x333333);
  const namaEl = document.getElementById("nama-terpilih");
  if (namaEl) {
    namaEl.innerText = objekTerpilihList.length > 1
      ? "Terpilih: " + objekTerpilihList.length + " OBJEK"
      : "Terpilih: " + (mesh.userData.namaCustom || mesh.userData.jenis.toUpperCase());
  }
  document.getElementById("cek-anchor").checked = !!mesh.userData.anchored;
  document.getElementById("cek-collision").checked = mesh.userData.collision;
  document.getElementById("cek-shadow").checked = mesh.userData.shadow;
  document.getElementById("pilih-material").value = mesh.userData.materialType || "plastic";
  document.getElementById("input-warna").value = "#" + mesh.material.color.getHexString();
  const elTrig = document.getElementById("input-trigger-objek");
  if (elTrig) elTrig.value = mesh.userData.triggerBy || "";
  sinkronExactTransformUI();
  renderOutlinerUI();
}
function sinkronExactTransformUI() {
  if (!objekTerpilih) return;
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) el.value = Number(v.toFixed(2));
  };
  setVal("prop-px", objekTerpilih.position.x);
  setVal("prop-py", objekTerpilih.position.y);
  setVal("prop-pz", objekTerpilih.position.z);
  setVal("prop-rx", (objekTerpilih.rotation.x * 180) / Math.PI);
  setVal("prop-ry", (objekTerpilih.rotation.y * 180) / Math.PI);
  setVal("prop-rz", (objekTerpilih.rotation.z * 180) / Math.PI);
  setVal("prop-sx", objekTerpilih.scale.x);
  setVal("prop-sy", objekTerpilih.scale.y);
  setVal("prop-sz", objekTerpilih.scale.z);
  const tr = Number(objekTerpilih.userData.transparency) || 0;
  const rf = Number(objekTerpilih.userData.reflectance) || 0;
  const elTr = document.getElementById("rbx-tr");
  const elRf = document.getElementById("rbx-rf");
  if (elTr) elTr.value = String(tr);
  if (elRf) elRf.value = String(rf);
  const lblTr = document.getElementById("rbx-tr-val");
  const lblRf = document.getElementById("rbx-rf-val");
  if (lblTr) lblTr.textContent = tr.toFixed(2);
  if (lblRf) lblRf.textContent = rf.toFixed(2);
  const cbGrad = document.getElementById("rbx-grad-on");
  if (cbGrad) cbGrad.checked = !!objekTerpilih.userData.gradOn;
  const gA = document.getElementById("rbx-grad-a");
  const gB = document.getElementById("rbx-grad-b");
  const gAng = document.getElementById("rbx-grad-ang");
  if (gA && objekTerpilih.userData.gradColorA) gA.value = objekTerpilih.userData.gradColorA;
  if (gB && objekTerpilih.userData.gradColorB) gB.value = objekTerpilih.userData.gradColorB;
  if (gAng) gAng.value = String(objekTerpilih.userData.gradAngle || 0);
}

function terapkanExactTransform() {
  if (!objekTerpilih) return;
  const getNum = (id, def) => {
    const el = document.getElementById(id);
    const v = el ? parseFloat(el.value) : NaN;
    return isNaN(v) ? def : v;
  };
  objekTerpilih.position.set(
    getNum("prop-px", objekTerpilih.position.x),
    getNum("prop-py", objekTerpilih.position.y),
    getNum("prop-pz", objekTerpilih.position.z)
  );
  objekTerpilih.rotation.set(
    (getNum("prop-rx", 0) * Math.PI) / 180,
    (getNum("prop-ry", 0) * Math.PI) / 180,
    (getNum("prop-rz", 0) * Math.PI) / 180
  );
  objekTerpilih.scale.set(
    Math.max(0.1, getNum("prop-sx", 1)),
    Math.max(0.1, getNum("prop-sy", 1)),
    Math.max(0.1, getNum("prop-sz", 1))
  );
  updatePosisiGagang();
}

function ubahTriggerObjek() {
  if (objekTerpilihList.length === 0) return;
  const n = document.getElementById("input-trigger-objek").value.trim();
  objekTerpilihList.forEach(o => { o.userData.triggerBy = n; });
}

function ubahPropertiObjek() {
  if (objekTerpilihList.length === 0) return;
  const anc = document.getElementById("cek-anchor").checked;
  const col = document.getElementById("cek-collision").checked;
  const sh = document.getElementById("cek-shadow").checked;
  objekTerpilihList.forEach(obj => {
    const lama = ambilState(obj);
    obj.userData.anchored = anc;
    obj.userData.velY = 0;
    obj.userData.collision = col;
    obj.userData.shadow = sh;
    obj.castShadow = sh;
    obj.receiveShadow = sh;
    obj.material.needsUpdate = true;
    rekamHistory("ubah", obj, lama, ambilState(obj));
  });
  renderOutlinerUI();
}

function ubahMaterialAktif() {
  if (objekTerpilihList.length === 0) return;
  const t = document.getElementById("pilih-material").value;
  objekTerpilihList.forEach(o => {
    const l = ambilState(o);
    terapkanTipeMaterial(o, t);
    rekamHistory("ubah", o, l, ambilState(o));
  });
}

function updateWarnaAktif() {
  if (objekTerpilihList.length === 0) return;
  const w = document.getElementById("input-warna").value;
  objekTerpilihList.forEach(o => {
    const l = ambilState(o);
    o.material.color.set(w);
    o.userData.gradColorA = w;
    if (o.userData.gradOn) {
      terapkanGradientKeMesh(o, true, w, o.userData.gradColorB, o.userData.gradAngle);
    } else {
      terapkanTipeMaterial(o, o.userData.materialType || "plastic");
    }
    rekamHistory("ubah", o, l, ambilState(o));
  });
}

function ubahWaktu() {
  const w = document.getElementById("pilih-waktu").value;
  if (typeof setAtmosferScene === "function") { setAtmosferScene(w); return; }
  if (w === "siang") { scene.background.setHex(0x87ceeb); scene.fog.color.setHex(0x87ceeb); matahari.intensity = 1; }
  else if (w === "sore") { scene.background.setHex(0xff8c42); scene.fog.color.setHex(0xff8c42); matahari.intensity = 0.7; }
  else { scene.background.setHex(0x0b1021); scene.fog.color.setHex(0x0b1021); matahari.intensity = 0.25; }
}

function buatFolderOutliner() {
  const n = prompt("Nama Folder baru:");
  if (!n || !n.trim()) return;
  const b = n.trim();
  if (!daftarFolderOutliner.includes(b)) daftarFolderOutliner.push(b);
  objekTerpilihList.forEach(o => { o.userData.folder = b; });
  renderOutlinerUI();
}

function pindahObjekKeFolder(n) {
  objekTerpilihList.forEach(o => { o.userData.folder = n; });
  renderOutlinerUI();
}

function renameObjekOutliner(m, e) {
  e.stopPropagation();
  const b = prompt("Ganti nama:", m.userData.namaCustom || m.userData.jenis.toUpperCase());
  if (b && b.trim()) { m.userData.namaCustom = b.trim(); renderOutlinerUI(); }
}

function toggleMinimizePanel(btn) {
  const p = btn.closest(".draggable-panel");
  if (!p) return;
  const l = p.classList.toggle("panel-minimized");
  btn.innerText = l ? "+" : "-";
}

function aktifkanDraggablePanels() {
  document.querySelectorAll(".draggable-panel").forEach(panel => {
    const header = panel.querySelector(".panel-header");
    if (!header || header.dataset.dragInit) return;
    header.dataset.dragInit = "1";
    let dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;
    const mulai = (cx, cy) => {
      dragging = true;
      const r = panel.getBoundingClientRect();
      panel.style.transform = "none";
      panel.style.right = "auto";
      panel.style.bottom = "auto";
      panel.style.left = r.left + "px";
      panel.style.top = r.top + "px";
      startX = cx; startY = cy; origLeft = r.left; origTop = r.top;
    };
    const geser = (cx, cy) => {
      if (!dragging) return;
      panel.style.left = Math.max(0, Math.min(window.innerWidth - 60, origLeft + (cx - startX))) + "px";
      panel.style.top = Math.max(0, Math.min(window.innerHeight - 36, origTop + (cy - startY))) + "px";
    };
    header.addEventListener("mousedown", e => { if (e.target.tagName !== "BUTTON") mulai(e.clientX, e.clientY); });
    window.addEventListener("mousemove", e => geser(e.clientX, e.clientY));
    window.addEventListener("mouseup", () => { dragging = false; });
    header.addEventListener("touchstart", e => { if (e.target.tagName !== "BUTTON") mulai(e.touches.item(0).clientX, e.touches.item(0).clientY); }, { passive: true });
    window.addEventListener("touchmove", e => { if (dragging && e.touches.length === 1) geser(e.touches.item(0).clientX, e.touches.item(0).clientY); }, { passive: true });
    window.addEventListener("touchend", () => { dragging = false; });
  });
}

buatPanelStudioPropsPro();
aktifkanDraggablePanels();
if (typeof buatGeometriDanMaterial === "function" && !buatGeometriDanMaterial._shapePlusHooked) {
  const _asliGeoShape = buatGeometriDanMaterial;
  buatGeometriDanMaterial = function (jenis, warnaCustom) {
    if (jenis === "bulat_gratis") {
      return {
        geo: new THREE.SphereGeometry(1.1, 24, 18),
        mat: new THREE.MeshStandardMaterial({ color: warnaCustom || 0x38bdf8 }),
        tinggiDasar: 2.2
      };
    }
    if (jenis === "segitiga_gratis") {
      const sh = new THREE.Shape();
      sh.moveTo(-1.1, -0.95);
      sh.lineTo(1.1, -0.95);
      sh.lineTo(0, 1.05);
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false });
      geo.center();
      return {
        geo,
        mat: new THREE.MeshStandardMaterial({ color: warnaCustom || 0xf59e0b }),
        tinggiDasar: 2.0
      };
    }
    return _asliGeoShape(jenis, warnaCustom);
  };
  buatGeometriDanMaterial._shapePlusHooked = true;
}

if (typeof sinkronDropdownBuild === "function" && !sinkronDropdownBuild._shapePlusHooked) {
  const _asliSyncDrop = sinkronDropdownBuild;
  sinkronDropdownBuild = function () {
    _asliSyncDrop();
    const sel = document.getElementById("pilih-objek");
    if (!sel) return;
    Array.of(
      Array.of("bulat_gratis", "Bulat / Sphere (Gratis)"),
      Array.of("segitiga_gratis", "Segitiga / Prisma (Gratis)")
    ).forEach(pair => {
      const id = pair.at(0);
      if (sel.querySelector("option[value='" + id + "']")) return;
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = pair.at(1);
      sel.insertBefore(opt, sel.firstChild);
    });
  };
  sinkronDropdownBuild._shapePlusHooked = true;
}

function terapkanOutlineObjek(mesh, aktif, warnaHex) {
  if (!mesh) return;
  if (mesh.userData._outlineLine) {
    mesh.remove(mesh.userData._outlineLine);
    mesh.userData._outlineLine.geometry.dispose();
    mesh.userData._outlineLine.material.dispose();
    mesh.userData._outlineLine = null;
  }
  mesh.userData.outlineOn = !!aktif;
  mesh.userData.outlineColor = warnaHex || "#00ffcc";
  if (!aktif || !mesh.geometry) return;
  const edges = new THREE.EdgesGeometry(mesh.geometry, 18);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: mesh.userData.outlineColor })
  );
  line.scale.setScalar(1.012);
  mesh.add(line);
  mesh.userData._outlineLine = line;
}
function meshLoopCut(mesh, sumbu, potongan) {
  if (!mesh || !mesh.geometry) return;
  const n = Math.max(1, Math.min(12, parseInt(potongan, 10) || 2));
  const lama = ambilState(mesh);
  const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
  const size = new THREE.Vector3();
  box.getSize(size);
  const idx = sumbu === "y" ? 1 : (sumbu === "z" ? 2 : 0);
  const baruGeo = new THREE.BoxGeometry(
    Math.max(0.2, size.x),
    Math.max(0.2, size.y),
    Math.max(0.2, size.z),
    idx === 0 ? n + 1 : 2,
    idx === 1 ? n + 1 : 2,
    idx === 2 ? n + 1 : 2
  );
  mesh.geometry.dispose();
  mesh.geometry = baruGeo;
  mesh.userData.loopCuts = (mesh.userData.loopCuts || 0) + n;
  if (mesh.userData.outlineOn) terapkanOutlineObjek(mesh, true, mesh.userData.outlineColor);
  rekamHistory("ubah", mesh, lama, ambilState(mesh));
}

function meshKnifeSplit(mesh, sumbu, rasio) {
  if (!mesh) return;
  const r = Math.max(0.15, Math.min(0.85, parseFloat(rasio) || 0.5));
  const box = new THREE.Box3().setFromObject(mesh);
  const size = new THREE.Vector3();
  box.getSize(size);
  const bagianA = r;
  const bagianB = 1 - r;
  const klon = taruhObjek(mesh.userData.jenis, mesh.position.x, mesh.position.z, {
    y: mesh.position.y,
    warna: "#" + mesh.material.color.getHexString(),
    materialType: mesh.userData.materialType || "plastic",
    rx: (mesh.rotation.x * 180) / Math.PI,
    ry: (mesh.rotation.y * 180) / Math.PI,
    rz: (mesh.rotation.z * 180) / Math.PI,
    sx: mesh.scale.x, sy: mesh.scale.y, sz: mesh.scale.z,
    anchored: !!mesh.userData.anchored,
    collision: mesh.userData.collision,
    shadow: mesh.userData.shadow
  });
  if (sumbu === "x") {
    mesh.scale.x *= bagianA;
    mesh.position.x = box.min.x + size.x * bagianA * 0.5;
    klon.scale.x *= bagianB;
    klon.position.x = box.min.x + size.x * (bagianA + bagianB * 0.5) + 0.08;
  } else if (sumbu === "y") {
    mesh.scale.y *= bagianA;
    mesh.position.y = box.min.y + size.y * bagianA * 0.5;
    klon.scale.y *= bagianB;
    klon.position.y = box.min.y + size.y * (bagianA + bagianB * 0.5) + 0.08;
  } else {
    mesh.scale.z *= bagianA;
    mesh.position.z = box.min.z + size.z * bagianA * 0.5;
    klon.scale.z *= bagianB;
    klon.position.z = box.min.z + size.z * (bagianA + bagianB * 0.5) + 0.08;
  }
  rekamHistory("tambah", klon);
  pilihObjek(klon, true);
  renderOutlinerUI();
}

function meshBevelModifier(mesh, tebal, segmen) {
  if (!mesh || !mesh.geometry) return;
  const bSize = Math.max(0.02, Math.min(0.45, parseFloat(tebal) || 0.12));
  const seg = Math.max(1, Math.min(6, parseInt(segmen, 10) || 2));
  const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
  const sz = new THREE.Vector3();
  box.getSize(sz);
  const hw = Math.max(0.15, sz.x * 0.5 - bSize);
  const hh = Math.max(0.15, sz.y * 0.5 - bSize);
  const sh = new THREE.Shape();
  sh.moveTo(-hw, -hh);
  sh.lineTo(hw, -hh);
  sh.lineTo(hw, hh);
  sh.lineTo(-hw, hh);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: Math.max(0.15, sz.z - bSize * 2),
    bevelEnabled: true,
    bevelThickness: bSize,
    bevelSize: bSize,
    bevelSegments: seg
  });
  geo.center();
  mesh.geometry.dispose();
  mesh.geometry = geo;
  if (mesh.userData.outlineOn) terapkanOutlineObjek(mesh, true, mesh.userData.outlineColor);
}

function meshDirectPolygonModifier(mesh, kepadatan, twistRad) {
  if (!mesh || !mesh.geometry) return;
  const seg = Math.max(1, Math.min(16, parseInt(kepadatan, 10) || 4));
  const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
  const sz = new THREE.Vector3();
  box.getSize(sz);
  const geo = mesh.userData.jenis === "bulat_gratis"
    ? new THREE.SphereGeometry(Math.max(0.4, sz.x * 0.5), seg * 3, seg * 2)
    : new THREE.BoxGeometry(Math.max(0.2, sz.x), Math.max(0.2, sz.y), Math.max(0.2, sz.z), seg, seg, seg);
  const tw = parseFloat(twistRad) || 0;
  if (Math.abs(tw) > 0.001) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const ang = vy * tw;
      const c = Math.cos(ang), s = Math.sin(ang);
      pos.setX(i, vx * c - vz * s);
      pos.setZ(i, vx * s + vz * c);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  mesh.geometry.dispose();
  mesh.geometry = geo;
  if (mesh.userData.outlineOn) terapkanOutlineObjek(mesh, true, mesh.userData.outlineColor);
}
let _dragOutlinerMesh = null;

function groupSeleksiKeFolderBaru() {
  if (!objekTerpilihList.length) return;
  const nm = prompt("Nama Group / Folder baru:", "Group_" + (daftarFolderOutliner.length + 1));
  if (!nm || !nm.trim()) return;
  const bersih = nm.trim();
  if (!daftarFolderOutliner.includes(bersih)) daftarFolderOutliner.push(bersih);
  objekTerpilihList.forEach(m => {
    m.userData.folder = bersih;
    m.userData.groupId = bersih;
  });
  renderOutlinerUI();
}

function ungroupSeleksi() {
  if (!objekTerpilihList.length) return;
  objekTerpilihList.forEach(m => {
    m.userData.folder = "Folder Utama";
    m.userData.groupId = "";
  });
  renderOutlinerUI();
}

function renderOutlinerUI() {
  const tree = document.getElementById("outliner-tree");
  if (!tree) return;
  tree.innerHTML = "";

  const barGrp = document.createElement("div");
  barGrp.style.cssText = "display:flex;gap:4px;margin-bottom:5px;";
  const bGrp = document.createElement("button");
  bGrp.textContent = "Group";
  bGrp.style.cssText = "margin:0;padding:3px 6px;font-size:0.75em;";
  bGrp.onclick = groupSeleksiKeFolderBaru;
  const bUng = document.createElement("button");
  bUng.textContent = "Ungroup";
  bUng.style.cssText = "margin:0;padding:3px 6px;font-size:0.75em;";
  bUng.onclick = ungroupSeleksi;
  barGrp.append(bGrp, bUng);
  tree.appendChild(barGrp);

  const gabung = daftarFolderOutliner.concat(
    semuaObjekKota.map(o => o.userData.folder || "Folder Utama")
  );
  const semuaFolder = Array.from(new Set(gabung));
  semuaFolder.forEach(folder => {
    const isi = semuaObjekKota.filter(
      o => (o.userData.folder || "Folder Utama") === folder
    );
    const header = document.createElement("div");
    header.style.cssText = Array.of(
      "background:#1e293b;padding:5px 7px;border-radius:5px;",
      "color:#00ffcc;font-weight:bold;display:flex;",
      "justify-content:space-between;align-items:center;cursor:pointer;"
    ).join("");
    header.innerHTML =
      "<span>" + folder + " (" + isi.length + ")</span>" +
      "<span style='background:#00cc88;color:#000;padding:1px 5px;" +
      "border-radius:4px;font-size:0.8em;'>Drop</span>";
    header.onclick = () => pindahObjekKeFolder(folder);
    header.ondragover = ev => { ev.preventDefault(); header.style.outline = "1px dashed #38bdf8"; };
    header.ondragleave = () => { header.style.outline = "none"; };
    header.ondrop = ev => {
      ev.preventDefault();
      header.style.outline = "none";
      if (_dragOutlinerMesh) {
        _dragOutlinerMesh.userData.folder = folder;
        _dragOutlinerMesh = null;
        renderOutlinerUI();
      } else if (objekTerpilihList.length) {
        pindahObjekKeFolder(folder);
      }
    };
    tree.appendChild(header);

    isi.forEach((mesh, idx) => {
      const sel = objekTerpilihList.includes(mesh);
      const label = mesh.userData.namaCustom || mesh.userData.jenis.toUpperCase() + " #" + (idx + 1);
      const item = document.createElement("div");
      item.draggable = true;
      item.ondragstart = () => { _dragOutlinerMesh = mesh; };
      item.style.cssText =
        "padding:4px 8px 4px 14px;border-radius:4px;cursor:grab;" +
        "display:flex;justify-content:space-between;align-items:center;" +
        "background:" + (sel ? "#334155" : "transparent") + ";" +
        "color:" + (sel ? "#ffdd77" : "#cbd5e1") + ";";
      item.innerHTML =
        "<span style='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;'>" + label + "</span>" +
        "<span style='font-size:0.8em;opacity:0.8;'>Edit</span>";
      item.onclick = e => { pilihObjek(mesh, e.shiftKey); buatGagang3D(objekTerpilih); };
      item.querySelector("span:last-child").onclick = e => renameObjekOutliner(mesh, e);
      tree.appendChild(item);
    });
  });
}
function buatPanelStudio20Fitur() {
  buatPanelStudioPropsPro();
  const outSlot = document.getElementById("ed-outline-slot");
  const grid = document.getElementById("ed-pane-msh");
  if (!outSlot || !grid || grid.dataset.ready === "1") return;
  grid.dataset.ready = "1";

  const cbOut = document.createElement("input");
  cbOut.type = "checkbox";
  cbOut.title = "Outline ON/OFF";
  const colOut = document.createElement("input");
  colOut.type = "color";
  colOut.value = "#00ffcc";
  const btnOut = document.createElement("button");
  btnOut.type = "button";
  btnOut.textContent = "Outline";
  btnOut.style.cssText = "margin:0;padding:3px 5px;";
  btnOut.onclick = () => {
    objekTerpilihList.forEach(m => terapkanOutlineObjek(m, cbOut.checked, colOut.value));
  };
  outSlot.append(cbOut, colOut, btnOut);

  const ikon20 = Array.of(
    Array.of("●", "Tambah Bulat", () => {
      const m = taruhObjek("bulat_gratis", 0, 0, { y: 2, anchored: true });
      pilihObjek(m, false); renderOutlinerUI();
    }),
    Array.of("▲", "Tambah Segitiga", () => {
      const m = taruhObjek("segitiga_gratis", 2.5, 0, { y: 2, anchored: true });
      pilihObjek(m, false); renderOutlinerUI();
    }),
    Array.of("║", "Loop Cut X", () => { if (objekTerpilih) meshLoopCut(objekTerpilih, "x", 3); }),
    Array.of("═", "Loop Cut Y", () => { if (objekTerpilih) meshLoopCut(objekTerpilih, "y", 3); }),
    Array.of("✂X", "Knife Split X", () => { if (objekTerpilih) meshKnifeSplit(objekTerpilih, "x", 0.5); }),
    Array.of("✂Y", "Knife Split Y", () => { if (objekTerpilih) meshKnifeSplit(objekTerpilih, "y", 0.5); }),
    Array.of("◢", "Bevel Halus", () => { if (objekTerpilih) meshBevelModifier(objekTerpilih, 0.14, 3); }),
    Array.of("🌀", "Direct Poly Twist", () => { if (objekTerpilih) meshDirectPolygonModifier(objekTerpilih, 6, 0.45); }),
    Array.of("#", "Wireframe", () => { objekTerpilihList.forEach(m => { m.material.wireframe = !m.material.wireframe; }); }),
    Array.of("◩", "Flat Shading", () => { objekTerpilihList.forEach(m => { m.material.flatShading = !m.material.flatShading; m.material.needsUpdate = true; }); }),
    Array.of("⇆", "Double Side", () => {
      objekTerpilihList.forEach(m => {
        m.material.side = m.material.side === THREE.DoubleSide ? THREE.FrontSide : THREE.DoubleSide;
        m.material.needsUpdate = true;
      });
    }),
    Array.of("↓", "Turunkan ke Tanah", () => {
      objekTerpilihList.forEach(m => { const b = new THREE.Box3().setFromObject(m); m.position.y -= b.min.y; });
      updatePosisiGagang();
    }),
    Array.of("⌖", "Pusat X=0 Z=0", () => {
      objekTerpilihList.forEach(m => { m.position.x = 0; m.position.z = 0; });
      updatePosisiGagang();
    }),
    Array.of("⇄", "Mirror X", () => {
      objekTerpilihList.forEach(m => { m.position.x = -m.position.x; m.rotation.y = -m.rotation.y; });
      updatePosisiGagang();
    }),
    Array.of("⧉", "Duplicate", () => { copyObjekTerpilih(); pasteObjek(); }),
    Array.of("▦", "Array +4 X", () => {
      if (!objekTerpilih) return;
      for (let i = 1; i <= 4; i++) {
        const k = taruhObjek(objekTerpilih.userData.jenis, objekTerpilih.position.x + i * 2.5, objekTerpilih.position.z, { y: objekTerpilih.position.y, anchored: true });
        rekamHistory("tambah", k);
      }
      renderOutlinerUI();
    }),
    Array.of("☑", "Select All", () => { semuaObjekKota.forEach(m => pilihObjek(m, true)); }),
    Array.of("⇄*", "Invert Selection", () => {
      const lama = objekTerpilihList.slice();
      hapusHighlight();
      semuaObjekKota.forEach(m => { if (!lama.includes(m)) pilihObjek(m, true); });
    }),
    Array.of("⚓", "Toggle Anchor", () => {
      objekTerpilihList.forEach(m => { m.userData.anchored = !m.userData.anchored; });
      renderOutlinerUI();
    }),
    Array.of("◎", "Focus Kamera", () => {
      if (!objekTerpilih || typeof camera === "undefined") return;
      camera.position.set(objekTerpilih.position.x + 6, objekTerpilih.position.y + 4, objekTerpilih.position.z + 6);
      camera.lookAt(objekTerpilih.position);
    })
  );

  ikon20.forEach(item => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = item.at(0);
    b.title = item.at(1);
    b.style.cssText = "margin:0;padding:4px 0;font-size:0.9em;text-align:center;";
    b.onclick = item.at(2);
    grid.appendChild(b);
  });
}

buatPanelStudio20Fitur();
if (typeof sinkronDropdownBuild === "function") sinkronDropdownBuild();
function rekamUndoGeometri(mesh, fnUbah) {
  if (!mesh || !mesh.geometry) return;
  const geoLama = mesh.geometry.clone();
  const stateLama = ambilState(mesh);
  fnUbah();
  if (mesh.userData.outlineOn) {
    terapkanOutlineObjek(mesh, true, mesh.userData.outlineColor);
  }
  undoStack.push({
    aksi: "geo",
    mesh,
    geoLama,
    geoBaru: mesh.geometry.clone(),
    stateLama,
    stateBaru: ambilState(mesh)
  });
  if (undoStack.length > 50) undoStack.shift();
  redoStack = Array.of();
}

if (typeof undoAksi === "function" && !undoAksi._geoHooked) {
  const _asliUndoGeo = undoAksi;
  undoAksi = function () {
    const atas = undoStack.at(-1);
    if (atas && atas.aksi === "geo") {
      undoStack.pop();
      redoStack.push(atas);
      atas.mesh.geometry.dispose();
      atas.mesh.geometry = atas.geoLama.clone();
      terapkanState(atas.mesh, atas.stateLama);
      if (atas.mesh.userData.outlineOn) {
        terapkanOutlineObjek(atas.mesh, true, atas.mesh.userData.outlineColor);
      }
      renderOutlinerUI();
      return;
    }
    _asliUndoGeo();
  };
  undoAksi._geoHooked = true;
}

function potongSegitigaDenganBidang(geoInput, normalLokal, offsetD, sisi) {
  const src = geoInput.index ? geoInput.toNonIndexed() : geoInput.clone();
  const pos = src.attributes.position;
  const hasil = Array.of();
  const jarak = v => v.dot(normalLokal) - offsetD;
  const lerpTitik = (a, b, da, db) =>
    new THREE.Vector3().lerpVectors(a, b, da / (da - db));
  for (let i = 0; i < pos.count; i += 3) {
    const tri = Array.of(
      new THREE.Vector3().fromBufferAttribute(pos, i),
      new THREE.Vector3().fromBufferAttribute(pos, i + 1),
      new THREE.Vector3().fromBufferAttribute(pos, i + 2)
    );
    const poly = Array.of();
    for (let j = 0; j < 3; j++) {
      const a = tri.at(j);
      const b = tri.at((j + 1) % 3);
      const da = jarak(a) * sisi;
      const db = jarak(b) * sisi;
      if (da >= 0) poly.push(a);
      if ((da >= 0 && db < 0) || (da < 0 && db >= 0)) {
        poly.push(lerpTitik(a, b, da, db));
      }
    }
    for (let k = 1; k + 1 < poly.length; k++) {
      Array.of(poly.at(0), poly.at(k), poly.at(k + 1)).forEach(pt => {
        hasil.push(pt.x, pt.y, pt.z);
      });
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(hasil, 3));
  out.computeVertexNormals();
  return out;
}

function sisipkanLoopPadaBidang(geoInput, normalLokal, offsetD) {
  const gA = potongSegitigaDenganBidang(geoInput, normalLokal, offsetD, 1);
  const gB = potongSegitigaDenganBidang(geoInput, normalLokal, offsetD, -1);
  const aPos = gA.attributes.position.array;
  const bPos = gB.attributes.position.array;
  const gabung = new Float32Array(aPos.length + bPos.length);
  gabung.set(aPos, 0);
  gabung.set(bPos, aPos.length);
  gA.dispose();
  gB.dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(gabung, 3));
  out.computeVertexNormals();
  return out;
}

function meshLoopCut(mesh, sumbu, jumlah, geser) {
  if (!mesh || !mesh.geometry) return;
  const n = Math.max(1, Math.min(12, parseInt(jumlah, 10) || 1));
  const slide = Math.max(-0.45, Math.min(0.45, parseFloat(geser) || 0));
  const normal = sumbu === "y"
    ? new THREE.Vector3(0, 1, 0)
    : (sumbu === "z" ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0));
  rekamUndoGeometri(mesh, () => {
    const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
    const minV = sumbu === "y" ? box.min.y : (sumbu === "z" ? box.min.z : box.min.x);
    const maxV = sumbu === "y" ? box.max.y : (sumbu === "z" ? box.max.z : box.max.x);
    const span = Math.max(0.05, maxV - minV);
    let g = mesh.geometry.clone();
    for (let i = 1; i <= n; i++) {
      const rasio = Math.max(0.05, Math.min(0.95, i / (n + 1) + slide));
      const baru = sisipkanLoopPadaBidang(g, normal, minV + span * rasio);
      g.dispose();
      g = baru;
    }
    mesh.geometry.dispose();
    mesh.geometry = g;
    mesh.userData.loopCuts = (mesh.userData.loopCuts || 0) + n;
  });
}

function meshKnifeBidang(mesh, normalLokal, offsetD, pisahkan) {
  if (!mesh || !mesh.geometry) return;
  const gA = potongSegitigaDenganBidang(mesh.geometry, normalLokal, offsetD, 1);
  const gB = potongSegitigaDenganBidang(mesh.geometry, normalLokal, offsetD, -1);
  if (gA.attributes.position.count < 3 || gB.attributes.position.count < 3) {
    gA.dispose();
    gB.dispose();
    return;
  }
  if (!pisahkan) {
    rekamUndoGeometri(mesh, () => {
      gA.dispose();
      gB.dispose();
      const baru = sisipkanLoopPadaBidang(mesh.geometry, normalLokal, offsetD);
      mesh.geometry.dispose();
      mesh.geometry = baru;
    });
    return;
  }
  mesh.geometry.dispose();
  mesh.geometry = gA;
  const klon = taruhObjek(mesh.userData.jenis, mesh.position.x, mesh.position.z, {
    y: mesh.position.y,
    warna: "#" + mesh.material.color.getHexString(),
    materialType: mesh.userData.materialType || "plastic",
    rx: (mesh.rotation.x * 180) / Math.PI,
    ry: (mesh.rotation.y * 180) / Math.PI,
    rz: (mesh.rotation.z * 180) / Math.PI,
    sx: mesh.scale.x, sy: mesh.scale.y, sz: mesh.scale.z,
    anchored: !!mesh.userData.anchored,
    collision: mesh.userData.collision,
    shadow: mesh.userData.shadow
  });
  klon.geometry.dispose();
  klon.geometry = gB;
  klon.position.add(
    normalLokal.clone().applyEuler(mesh.rotation).multiplyScalar(-0.14)
  );
  rekamHistory("tambah", klon);
  pilihObjek(klon, true);
  renderOutlinerUI();
}
function buatShapeDasarMesh(mesh) {
  const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
  const sz = new THREE.Vector3();
  box.getSize(sz);
  const sh = new THREE.Shape();
  if (mesh.userData.jenis === "segitiga_gratis") {
    sh.moveTo(-sz.x * 0.45, -sz.y * 0.45);
    sh.lineTo(sz.x * 0.45, -sz.y * 0.45);
    sh.lineTo(0, sz.y * 0.45);
    sh.closePath();
  } else {
    const hw = Math.max(0.12, sz.x * 0.46);
    const hh = Math.max(0.12, sz.y * 0.46);
    sh.moveTo(-hw, -hh);
    sh.lineTo(hw, -hh);
    sh.lineTo(hw, hh);
    sh.lineTo(-hw, hh);
    sh.closePath();
  }
  return { sh, sz };
}

function meshBevelModifier(mesh, tebal, segmen) {
  if (!mesh || !mesh.geometry) return;
  const bSize = Math.max(0.01, Math.min(0.6, parseFloat(tebal) || 0.12));
  const seg = Math.max(1, Math.min(8, parseInt(segmen, 10) || 2));
  rekamUndoGeometri(mesh, () => {
    const { sh, sz } = buatShapeDasarMesh(mesh);
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.12, sz.z - bSize * 2),
      bevelEnabled: true,
      bevelThickness: bSize,
      bevelSize: bSize,
      bevelSegments: seg
    });
    geo.center();
    mesh.geometry.dispose();
    mesh.geometry = geo;
  });
}

function meshDirectPolygonModifier(mesh, kepadatan, twistRad, taper) {
  if (!mesh || !mesh.geometry) return;
  const seg = Math.max(1, Math.min(18, parseInt(kepadatan, 10) || 4));
  const tw = parseFloat(twistRad) || 0;
  const tp = Math.max(-0.6, Math.min(0.6, parseFloat(taper) || 0));
  rekamUndoGeometri(mesh, () => {
    const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    let geo;
    if (mesh.userData.jenis === "bulat_gratis") {
      geo = new THREE.SphereGeometry(Math.max(0.35, sz.x * 0.5), seg * 3, seg * 2);
    } else if (mesh.userData.jenis === "segitiga_gratis") {
      const { sh } = buatShapeDasarMesh(mesh);
      geo = new THREE.ExtrudeGeometry(sh, {
        depth: Math.max(0.2, sz.z),
        steps: seg,
        curveSegments: seg,
        bevelEnabled: false
      });
      geo.center();
    } else {
      geo = new THREE.BoxGeometry(
        Math.max(0.2, sz.x),
        Math.max(0.2, sz.y),
        Math.max(0.2, sz.z),
        seg, seg, seg
      );
    }
    const pos = geo.attributes.position;
    const hHalf = Math.max(0.25, sz.y * 0.5);
    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i);
      const vy = pos.getY(i);
      let vz = pos.getZ(i);
      const skalaTaper = 1 + (vy / hHalf) * tp;
      vx *= skalaTaper;
      vz *= skalaTaper;
      if (Math.abs(tw) > 0.001) {
        const ang = vy * tw;
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        const nx = vx * c - vz * s;
        vz = vx * s + vz * c;
        vx = nx;
      }
      pos.setX(i, vx);
      pos.setZ(i, vz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    mesh.geometry.dispose();
    mesh.geometry = geo;
  });
}

let modeKnifeInteraktif = false;
let knifeTitikA = null;
let knifeGarisPreview = null;

window.addEventListener("pointerdown", e => {
  if (!modeKnifeInteraktif || !modeDev || !objekTerpilih) return;
  if (e.target.tagName !== "CANVAS" || e.button !== 0) return;
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const kena = raycaster.intersectObject(objekTerpilih, false);
  if (!kena.length) return;
  e.stopImmediatePropagation();
  e.preventDefault();
  const ptWorld = kena.at(0).point.clone();
  if (!knifeTitikA) {
    knifeTitikA = ptWorld;
    return;
  }
  const lokalA = objekTerpilih.worldToLocal(knifeTitikA.clone());
  const lokalB = objekTerpilih.worldToLocal(ptWorld.clone());
  const garis = lokalB.clone().sub(lokalA);
  const arahCam = new THREE.Vector3();
  camera.getWorldDirection(arahCam);
  const camLokal = arahCam.transformDirection(
    objekTerpilih.matrixWorld.clone().invert()
  );
  const normal = new THREE.Vector3().crossVectors(garis, camLokal).normalize();
  if (normal.lengthSq() > 0.001) {
    const cbSplit = document.getElementById("msh-kn-split");
    meshKnifeBidang(objekTerpilih, normal, normal.dot(lokalA), !!(cbSplit && cbSplit.checked));
  }
  knifeTitikA = null;
  if (knifeGarisPreview) {
    scene.remove(knifeGarisPreview);
    knifeGarisPreview.geometry.dispose();
    knifeGarisPreview = null;
  }
}, true);

window.addEventListener("pointermove", e => {
  if (!modeKnifeInteraktif || !knifeTitikA || !objekTerpilih) return;
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const kena = raycaster.intersectObject(objekTerpilih, false);
  if (!kena.length) return;
  const pts = Array.of(knifeTitikA.clone(), kena.at(0).point.clone());
  if (!knifeGarisPreview) {
    knifeGarisPreview = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xfacc15, depthTest: false })
    );
    knifeGarisPreview.renderOrder = 1500;
    scene.add(knifeGarisPreview);
  } else {
    knifeGarisPreview.geometry.setFromPoints(pts);
  }
});
function pilihToolMesh(kode) {
  Array.of("lc", "kn", "bv", "dp").forEach(k => {
    const el = document.getElementById("msh-cfg-" + k);
    const btn = document.getElementById("msh-sub-" + k);
    if (el) el.style.display = k === kode ? "grid" : "none";
    if (btn) btn.style.background = k === kode ? "#0284c7" : "#1e293b";
  });
}

(function pasangMeshProKotak12() {
  const mshPane = document.getElementById("ed-pane-msh");
  const outSlot = document.getElementById("ed-outline-slot");
  if (outSlot) outSlot.innerHTML = "";
  if (mshPane) {
    mshPane.innerHTML = "";
    delete mshPane.dataset.ready;
  }
  if (typeof buatPanelStudio20Fitur === "function") {
    buatPanelStudio20Fitur();
  }
  if (!mshPane) return;
  mshPane.style.gridTemplateColumns = "1fr";

  const cfgBox = document.createElement("div");
  cfgBox.style.cssText = Array.of(
    "background:rgba(9,13,22,0.75);padding:5px;border-radius:6px;",
    "border:1px solid rgba(56,189,248,0.25);display:grid;gap:4px;"
  ).join("");
  cfgBox.innerHTML = Array.of(
    "<div style='display:grid;grid-template-columns:repeat(4,1fr);gap:2px;'>",
    "<button type='button' id='msh-sub-lc' onclick=\"pilihToolMesh('lc')\" style='margin:0;padding:2px;'>LC</button>",
    "<button type='button' id='msh-sub-kn' onclick=\"pilihToolMesh('kn')\" style='margin:0;padding:2px;'>KN</button>",
    "<button type='button' id='msh-sub-bv' onclick=\"pilihToolMesh('bv')\" style='margin:0;padding:2px;'>BV</button>",
    "<button type='button' id='msh-sub-dp' onclick=\"pilihToolMesh('dp')\" style='margin:0;padding:2px;'>DP</button>",
    "</div>",
    "<div id='msh-cfg-lc' style='display:grid;grid-template-columns:44px 48px 1fr auto;gap:3px;align-items:center;'>",
    "<select id='msh-lc-axis' style='margin:0;padding:2px;'><option value='x'>X</option><option value='y'>Y</option><option value='z'>Z</option></select>",
    "<input type='number' id='msh-lc-cnt' min='1' max='12' value='2' title='Jumlah Loop' style='margin:0;padding:2px;'>",
    "<input type='range' id='msh-lc-sld' min='-0.45' max='0.45' step='0.05' value='0' title='Geser Loop'>",
    "<button type='button' id='msh-lc-go' style='margin:0;padding:2px 6px;'>OK</button>",
    "</div>",
    "<div id='msh-cfg-kn' style='display:none;grid-template-columns:1fr auto auto;gap:3px;align-items:center;'>",
    "<button type='button' id='msh-kn-tog' style='margin:0;padding:3px;'>Knife: OFF</button>",
    "<label style='display:flex;gap:2px;align-items:center;'><input type='checkbox' id='msh-kn-split' checked>Split</label>",
    "<button type='button' id='msh-kn-mid' style='margin:0;padding:3px 5px;'>50%</button>",
    "</div>",
    "<div id='msh-cfg-bv' style='display:none;grid-template-columns:1fr 52px auto;gap:3px;align-items:center;'>",
    "<input type='number' id='msh-bv-w' min='0.02' max='0.6' step='0.02' value='0.14' title='Lebar Bevel' style='margin:0;padding:2px;'>",
    "<input type='number' id='msh-bv-s' min='1' max='8' value='3' title='Segmen Bevel' style='margin:0;padding:2px;'>",
    "<button type='button' id='msh-bv-go' style='margin:0;padding:2px 6px;'>OK</button>",
    "</div>",
    "<div id='msh-cfg-dp' style='display:none;grid-template-columns:46px 1fr 1fr auto;gap:3px;align-items:center;'>",
    "<input type='number' id='msh-dp-seg' min='1' max='18' value='6' title='Kepadatan Poly' style='margin:0;padding:2px;'>",
    "<input type='number' id='msh-dp-tw' step='0.1' value='0' title='Twist' style='margin:0;padding:2px;'>",
    "<input type='number' id='msh-dp-tp' min='-0.6' max='0.6' step='0.05' value='0' title='Taper' style='margin:0;padding:2px;'>",
    "<button type='button' id='msh-dp-go' style='margin:0;padding:2px 6px;'>OK</button>",
    "</div>"
  ).join("");
  mshPane.insertBefore(cfgBox, mshPane.firstChild);

  document.getElementById("msh-lc-go").onclick = () => {
    if (!objekTerpilih) return;
    meshLoopCut(
      objekTerpilih,
      document.getElementById("msh-lc-axis").value,
      document.getElementById("msh-lc-cnt").value,
      document.getElementById("msh-lc-sld").value
    );
  };
  const btnKn = document.getElementById("msh-kn-tog");
  btnKn.onclick = () => {
    modeKnifeInteraktif = !modeKnifeInteraktif;
    knifeTitikA = null;
    btnKn.textContent = modeKnifeInteraktif ? "Knife: ON (2 Klik)" : "Knife: OFF";
    btnKn.style.background = modeKnifeInteraktif ? "#d97706" : "#1e293b";
  };
  document.getElementById("msh-kn-mid").onclick = () => {
    if (!objekTerpilih) return;
    const cbSplit = document.getElementById("msh-kn-split");
    meshKnifeBidang(objekTerpilih, new THREE.Vector3(1, 0, 0), 0, !!(cbSplit && cbSplit.checked));
  };
  document.getElementById("msh-bv-go").onclick = () => {
    if (!objekTerpilih) return;
    meshBevelModifier(
      objekTerpilih,
      document.getElementById("msh-bv-w").value,
      document.getElementById("msh-bv-s").value
    );
  };
  document.getElementById("msh-dp-go").onclick = () => {
    if (!objekTerpilih) return;
    meshDirectPolygonModifier(
      objekTerpilih,
      document.getElementById("msh-dp-seg").value,
      document.getElementById("msh-dp-tw").value,
      document.getElementById("msh-dp-tp").value
    );
  };
  pilihToolMesh("lc");
})();
// =========================================================
// ROBLOX STUDIO PROPERTIES + CSG SOLID MODELING SUITE (1/4)
// =========================================================
(function initRobloxStudioInspectorAndCSG() {
  // 1. Tambahkan Blok Dasar (Block, Cylinder, Sphere, Wedge) ke Katalog & Geometri
  if (typeof OBJEK_DASAR_GRATIS !== "undefined" && Array.isArray(OBJEK_DASAR_GRATIS)) {
    const ekstraDasar = Array.of(
      { id: "part_block", label: "Block (Part)" },
      { id: "part_cylinder", label: "Cylinder (Silinder)" },
      { id: "part_sphere", label: "Sphere (Bola)" },
      { id: "part_wedge", label: "Wedge (Segitiga)" }
    );
    ekstraDasar.forEach(item => {
      if (!OBJEK_DASAR_GRATIS.some(x => x.id === item.id)) {
        OBJEK_DASAR_GRATIS.unshift(item);
      }
    });
  }

  if (typeof buatGeometriDanMaterial === "function" && !buatGeometriDanMaterial._rbxBaseHooked) {
    const _asliGeoRbx = buatGeometriDanMaterial;
    buatGeometriDanMaterial = function (jenis, warnaCustom) {
      if (jenis === "part_block") {
        return {
          geo: new THREE.BoxGeometry(2, 2, 2),
          mat: new THREE.MeshStandardMaterial({ color: warnaCustom || 0x94a3b8 }),
          tinggiDasar: 2
        };
      }
      if (jenis === "part_cylinder") {
        return {
          geo: new THREE.CylinderGeometry(1, 1, 2, 24),
          mat: new THREE.MeshStandardMaterial({ color: warnaCustom || 0x38bdf8 }),
          tinggiDasar: 2
        };
      }
      if (jenis === "part_sphere") {
        return {
          geo: new THREE.SphereGeometry(1.1, 24, 18),
          mat: new THREE.MeshStandardMaterial({ color: warnaCustom || 0xf43f5e }),
          tinggiDasar: 2.2
        };
      }
      if (jenis === "part_wedge") {
        const sh = new THREE.Shape();
        sh.moveTo(-1, -1);
        sh.lineTo(1, -1);
        sh.lineTo(1, 1);
        sh.closePath();
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 2, bevelEnabled: false });
        geo.center();
        return {
          geo,
          mat: new THREE.MeshStandardMaterial({ color: warnaCustom || 0xf59e0b }),
          tinggiDasar: 2
        };
      }
      return _asliGeoRbx(jenis, warnaCustom);
    };
    buatGeometriDanMaterial._rbxBaseHooked = true;
  }

  // 2. Normalisasi Properti Roblox (BasePart + Properti Khusus Tiap Jenis Objek)
  window.rbxEnsureProps = function (m) {
    if (!m || !m.userData) return null;
    const u = m.userData;
    const j = u.jenis || "part_block";
    if (!u.rbx) {
      const classMap = {
        car_seat: "VehicleSeat",
        pilot_seat: "PilotSeat",
        wheel_std: "WheelPart",
        wheel_monster: "MonsterWheelPart",
        thruster: "ThrusterPart",
        ultra_thruster: "UltraThrusterPart",
        jet_turbine: "JetEnginePart",
        cannon: "WeaponPart",
        big_cannon: "HeavyWeaponPart",
        spotlight_block: "SpotLightPart",
        portal: "PortalPart"
      };
      u.rbx = {
        className: u.isUnion ? "UnionOperation" : (u.isNegative ? "NegativePart" : (classMap[j] || "Part")),
        archivable: true,
        canTouch: true,
        canQuery: true,
        massless: false,
        locked: false,
        density: 1.0,
        friction: 0.5,
        elasticity: 0.2,
        collisionGroup: "Default",
        linVel: Array.of(0, 0, 0),
        angVel: Array.of(0, 0, 0),
        pivotOffset: Array.of(0, 0, 0),
        surfaceTop: "Smooth",
        surfaceBottom: "Smooth",
        tags: "",
        attributes: {},
        // Properti Khusus Berdasarkan Jenis Objek
        special: {
          maxSpeed: j === "wheel_monster" ? 55 : 40,
          steerAngle: 28,
          suspensionHeight: 0.5,
          thrustForce: j === "jet_turbine" ? 120 : 65,
          firePower: j === "big_cannon" ? 12 : 7,
          cooldown: 0.5,
          lightRange: 35,
          lightBrightness: 2.0,
          walkSpeed: 16,
          jumpPower: 50
        }
      };
    }
    if (u.isUnion) u.rbx.className = "UnionOperation";
    else if (u.isNegative) u.rbx.className = "NegativePart";
    return u.rbx;
  };

  // Terapkan Efek Properti Roblox ke Mesh 3D (agar langsung berfungsi & terlihat)
  window.rbxApplyVisualAndPhysics = function (m) {
    if (!m) return;
    const p = window.rbxEnsureProps(m);
    if (m.userData.isNegative) {
      m.material.color.setHex(0xef4444);
      m.material.transparent = true;
      m.material.opacity = 0.42;
      m.userData.collision = false;
    }
    m.material.needsUpdate = true;
  };

  // Sinkronkan Penyimpanan & Publish Plot agar Semua Properti + Geometri CSG Tersimpan & Terlihat Orang Lain
  if (typeof rekamSnapshotEditMode === "function" && !rekamSnapshotEditMode._rbxPropHooked) {
    const _asliSnap = rekamSnapshotEditMode;
    rekamSnapshotEditMode = function () {
      _asliSnap();
      if (!Array.isArray(snapshotEditMode)) return;
      semuaObjekKota.forEach((m, idx) => {
        if (!snapshotEditMode[idx]) return;
        snapshotEditMode[idx].rbxProps = JSON.parse(JSON.stringify(window.rbxEnsureProps(m)));
        snapshotEditMode[idx].transparency = Number(m.userData.transparency) || 0;
        snapshotEditMode[idx].reflectance = Number(m.userData.reflectance) || 0;
        snapshotEditMode[idx].isNegative = !!m.userData.isNegative;
        snapshotEditMode[idx].isUnion = !!m.userData.isUnion;
        if (m.userData.isUnion && m.geometry && m.geometry.attributes.position) {
          snapshotEditMode[idx].csgPos = Array.from(m.geometry.attributes.position.array);
        }
      });
    };
    rekamSnapshotEditMode._rbxPropHooked = true;
  }

  function pulihkanExtraRbxPadaMesh(m, d) {
    if (!m || !d) return;
    if (d.rbxProps) m.userData.rbx = JSON.parse(JSON.stringify(d.rbxProps));
    if (d.isNegative) m.userData.isNegative = true;
    if (d.isUnion && Array.isArray(d.csgPos)) {
      m.userData.isUnion = true;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(d.csgPos, 3));
      geo.computeVertexNormals();
      m.geometry.dispose();
      m.geometry = geo;
    }
    if (d.transparency > 0) {
      m.userData.transparency = d.transparency;
      m.material.transparent = true;
      m.material.opacity = 1 - d.transparency;
    }
    if (d.reflectance > 0) {
      m.userData.reflectance = d.reflectance;
      m.material.metalness = d.reflectance;
    }
    window.rbxApplyVisualAndPhysics(m);
  }

  if (typeof pulihkanDariSnapshotEditMode === "function" && !pulihkanDariSnapshotEditMode._rbxHooked) {
    const _asliPulih = pulihkanDariSnapshotEditMode;
    pulihkanDariSnapshotEditMode = function () {
      const snapCopy = Array.isArray(snapshotEditMode) ? snapshotEditMode.slice() : Array.of();
      _asliPulih();
      semuaObjekKota.forEach((m, i) => pulihkanExtraRbxPadaMesh(m, snapCopy[i]));
    };
    pulihkanDariSnapshotEditMode._rbxHooked = true;
  }

  if (typeof savePlotAktif === "function" && !savePlotAktif._rbxSaveHooked) {
    const _asliSavePlot = savePlotAktif;
    savePlotAktif = function () {
      _asliSavePlot();
      if (typeof daftarPlot === "undefined" || !plotAktifId) return;
      const plot = daftarPlot.find(p => p.id === plotAktifId);
      if (!plot || !Array.isArray(plot.objek)) return;
      semuaObjekKota.forEach((m, idx) => {
        if (!plot.objek[idx]) return;
        plot.objek[idx].rbxProps = JSON.parse(JSON.stringify(window.rbxEnsureProps(m)));
        plot.objek[idx].transparency = Number(m.userData.transparency) || 0;
        plot.objek[idx].reflectance = Number(m.userData.reflectance) || 0;
        plot.objek[idx].isNegative = !!m.userData.isNegative;
        plot.objek[idx].isUnion = !!m.userData.isUnion;
        if (m.userData.isUnion && m.geometry && m.geometry.attributes.position) {
          plot.objek[idx].csgPos = Array.from(m.geometry.attributes.position.array);
        }
      });
      if (typeof simpanSemuaDataPlot === "function") simpanSemuaDataPlot();
    };
    savePlotAktif._rbxSaveHooked = true;
  }

  if (typeof pilihDanMuatPlot === "function" && !pilihDanMuatPlot._rbxLoadHooked) {
    const _asliMuatPlot = pilihDanMuatPlot;
    pilihDanMuatPlot = function (id) {
      _asliMuatPlot(id);
      const plot = typeof daftarPlot !== "undefined" ? daftarPlot.find(p => p.id === id) : null;
      if (plot && Array.isArray(plot.objek)) {
        semuaObjekKota.forEach((m, idx) => pulihkanExtraRbxPadaMesh(m, plot.objek[idx]));
      }
    };
    pilihDanMuatPlot._rbxLoadHooked = true;
  }
// =========================================================
// ROBLOX STUDIO PROPERTIES + CSG SOLID MODELING SUITE (2A)
// =========================================================
  function ekstrakSegitigaWorld(mesh) {
    mesh.updateMatrixWorld(true);
    const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    const pos = src.attributes.position;
    const tris = Array.of();
    for (let i = 0; i < pos.count; i += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      const b = new THREE.Vector3().fromBufferAttribute(pos, i + 1).applyMatrix4(mesh.matrixWorld);
      const c = new THREE.Vector3().fromBufferAttribute(pos, i + 2).applyMatrix4(mesh.matrixWorld);
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      tris.push({ a, b, c, n });
    }
    src.dispose();
    return tris;
  }

  function belahTrisDenganPlane(tris, planeNormal, planeD, ambilDepan) {
    const out = Array.of();
    const dist = p => planeNormal.dot(p) - planeD;
    const lerpPt = (p1, p2, d1, d2) => new THREE.Vector3().lerpVectors(p1, p2, d1 / (d1 - d2));

    tris.forEach(t => {
      const pts = Array.of(t.a, t.b, t.c);
      const poly = Array.of();
      for (let i = 0; i < 3; i++) {
        const p1 = pts.at(i);
        const p2 = pts.at((i + 1) % 3);
        const d1 = dist(p1) * (ambilDepan ? 1 : -1);
        const d2 = dist(p2) * (ambilDepan ? 1 : -1);
        if (d1 >= -1e-5) poly.push(p1);
        if ((d1 > 1e-5 && d2 < -1e-5) || (d1 < -1e-5 && d2 > 1e-5)) {
          poly.push(lerpPt(p1, p2, d1, d2));
        }
      }
      for (let k = 1; k + 1 < poly.length; k++) {
        out.push({ a: poly.at(0), b: poly.at(k), c: poly.at(k + 1), n: t.n.clone() });
      }
    });
    return out;
  }

  function potongMeshDenganPemotong(targetTris, cutterMesh, modeIntersect) {
    cutterMesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromBufferAttribute(cutterMesh.geometry.attributes.position);
    const invCut = cutterMesh.matrixWorld.clone().invert();
    const min = box.min;
    const max = box.max;

    const planes = Array.of(
      { n: new THREE.Vector3(1, 0, 0), d: max.x },
      { n: new THREE.Vector3(-1, 0, 0), d: -min.x },
      { n: new THREE.Vector3(0, 1, 0), d: max.y },
      { n: new THREE.Vector3(0, -1, 0), d: -min.y },
      { n: new THREE.Vector3(0, 0, 1), d: max.z },
      { n: new THREE.Vector3(0, 0, -1), d: -min.z }
    );

    let sisa = targetTris.map(t => ({
      a: t.a.clone().applyMatrix4(invCut),
      b: t.b.clone().applyMatrix4(invCut),
      c: t.c.clone().applyMatrix4(invCut),
      n: t.n.clone()
    }));

    if (modeIntersect) {
      planes.forEach(pl => {
        sisa = belahTrisDenganPlane(sisa, pl.n, pl.d, false);
      });
    } else {
      let dalam = sisa.slice();
      const luarKumpul = Array.of();
      planes.forEach(pl => {
        const diLuar = belahTrisDenganPlane(dalam, pl.n, pl.d, true);
        diLuar.forEach(x => luarKumpul.push(x));
        dalam = belahTrisDenganPlane(dalam, pl.n, pl.d, false);
      });
      const boxPositif = new THREE.Box3();
      targetTris.forEach(t => {
        boxPositif.expandByPoint(t.a);
        boxPositif.expandByPoint(t.b);
        boxPositif.expandByPoint(t.c);
      });
      const cutTrisLokal = ekstrakSegitigaWorld(cutterMesh).map(t => ({
        a: t.a.clone().applyMatrix4(invCut),
        b: t.b.clone().applyMatrix4(invCut),
        c: t.c.clone().applyMatrix4(invCut),
        n: t.n.clone().negate()
      }));
      cutTrisLokal.forEach(ct => {
        const midWorld = ct.a.clone().add(ct.b).add(ct.c).divideScalar(3).applyMatrix4(cutterMesh.matrixWorld);
        if (boxPositif.containsPoint(midWorld)) {
          luarKumpul.push({ a: ct.c, b: ct.b, c: ct.a, n: ct.n });
        }
      });
      sisa = luarKumpul;
    }

    return sisa.map(t => ({
      a: t.a.applyMatrix4(cutterMesh.matrixWorld),
      b: t.b.applyMatrix4(cutterMesh.matrixWorld),
      c: t.c.applyMatrix4(cutterMesh.matrixWorld),
      n: t.n
    }));
  }
// =========================================================
// ROBLOX STUDIO PROPERTIES + CSG SOLID MODELING SUITE (2B)
// =========================================================
  window.csgNegateSeleksi = function () {
    if (!objekTerpilihList || objekTerpilihList.length === 0) return;
    objekTerpilihList.forEach(m => {
      const lama = ambilState(m);
      m.userData.isNegative = !m.userData.isNegative;
      if (m.userData.isNegative) {
        m.userData._prevHex = "#" + m.material.color.getHexString();
        m.userData._prevCol = m.userData.collision;
        m.material.color.setHex(0xef4444);
        m.material.transparent = true;
        m.material.opacity = 0.42;
        m.userData.collision = false;
      } else {
        m.material.color.set(m.userData._prevHex || "#94a3b8");
        m.material.transparent = false;
        m.material.opacity = 1.0;
        m.userData.collision = m.userData._prevCol !== undefined ? m.userData._prevCol : true;
      }
      window.rbxEnsureProps(m);
      if (typeof rekamHistory === "function") rekamHistory("ubah", m, lama, ambilState(m));
    });
    if (typeof renderOutlinerUI === "function") renderOutlinerUI();
    if (typeof window.rbxRenderPropertiesUI === "function") window.rbxRenderPropertiesUI();
  };

  window.csgUnionSeleksi = function (modeIntersect) {
    if (!objekTerpilihList || objekTerpilihList.length < 2) {
      return alert("Pilih minimal 2 objek (misal 1 Part Positif + 1 NegativePart) untuk Union / Intersect!");
    }
    const positif = objekTerpilihList.filter(m => !m.userData.isNegative);
    const negatif = objekTerpilihList.filter(m => !!m.userData.isNegative);
    if (positif.length === 0) return alert("Minimal harus ada 1 objek Positif!");

    const utama = positif.at(0);
    const arsipBahan = objekTerpilihList.map(m => ({
      jenis: m.userData.jenis,
      isNegative: !!m.userData.isNegative,
      x: m.position.x, y: m.position.y, z: m.position.z,
      rx: (m.rotation.x * 180) / Math.PI,
      ry: (m.rotation.y * 180) / Math.PI,
      rz: (m.rotation.z * 180) / Math.PI,
      sx: m.scale.x, sy: m.scale.y, sz: m.scale.z,
      warna: m.userData._prevHex || ("#" + m.material.color.getHexString()),
      materialType: m.userData.materialType || "plastic",
      anchored: !!m.userData.anchored,
      collision: m.userData.collision !== false
    }));

    let gabunganTris = Array.of();
    if (modeIntersect && positif.length >= 2) {
      gabunganTris = ekstrakSegitigaWorld(positif.at(0));
      for (let i = 1; i < positif.length; i++) {
        gabunganTris = potongMeshDenganPemotong(gabunganTris, positif.at(i), true);
      }
    } else {
      positif.forEach(p => {
        ekstrakSegitigaWorld(p).forEach(t => gabunganTris.push(t));
      });
      negatif.forEach(neg => {
        gabunganTris = potongMeshDenganPemotong(gabunganTris, neg, false);
      });
    }

    if (gabunganTris.length === 0) return alert("Hasil potongan kosong (objek terpotong habis)!");

    const invUtama = utama.matrixWorld.clone().invert();
    const posArr = Array.of();
    gabunganTris.forEach(t => {
      Array.of(t.a, t.b, t.c).forEach(v => {
        const lv = v.clone().applyMatrix4(invUtama);
        posArr.push(lv.x, lv.y, lv.z);
      });
    });

    const geoBaru = new THREE.BufferGeometry();
    geoBaru.setAttribute("position", new THREE.Float32BufferAttribute(posArr, 3));
    geoBaru.computeVertexNormals();

    utama.geometry.dispose();
    utama.geometry = geoBaru;
    utama.userData.isUnion = true;
    utama.userData.isNegative = false;
    utama.userData._unionSource = arsipBahan;
    utama.userData.namaCustom = modeIntersect ? "IntersectOperation" : "UnionOperation";
    window.rbxEnsureProps(utama);

    objekTerpilihList.forEach(m => {
      if (m === utama) return;
      scene.remove(m);
      const idx = semuaObjekKota.indexOf(m);
      if (idx > -1) semuaObjekKota.splice(idx, 1);
    });

    if (typeof pilihObjek === "function") pilihObjek(utama, false);
    if (typeof buatGagang3D === "function") buatGagang3D(utama);
    if (typeof renderOutlinerUI === "function") renderOutlinerUI();
    if (typeof window.rbxRenderPropertiesUI === "function") window.rbxRenderPropertiesUI();
  };

  window.csgSeparateSeleksi = function () {
    if (!objekTerpilih || !objekTerpilih.userData.isUnion || !Array.isArray(objekTerpilih.userData._unionSource)) {
      return alert("Pilih objek hasil UnionOperation untuk dipisahkan!");
    }
    const targetUnion = objekTerpilih;
    const sumber = targetUnion.userData._unionSource;
    scene.remove(targetUnion);
    const idx = semuaObjekKota.indexOf(targetUnion);
    if (idx > -1) semuaObjekKota.splice(idx, 1);

    if (typeof hapusHighlight === "function") hapusHighlight();
    sumber.forEach(d => {
      const m = taruhObjek(d.jenis, d.x, d.z, d);
      if (m) {
        if (d.isNegative) {
          m.userData.isNegative = true;
          window.rbxApplyVisualAndPhysics(m);
        }
        if (typeof pilihObjek === "function") pilihObjek(m, true);
      }
    });
    if (typeof renderOutlinerUI === "function") renderOutlinerUI();
    if (typeof window.rbxRenderPropertiesUI === "function") window.rbxRenderPropertiesUI();
  };
// =========================================================
// ROBLOX STUDIO PROPERTIES + CSG SOLID MODELING SUITE (3A)
// =========================================================
  const RBX_ICONS = {
    arrow: "<svg width='11' height='11' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.5'><polyline points='6 9 12 15 18 9'/></svg>",
    appearance: "<svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='#38bdf8' stroke-width='2'><circle cx='12' cy='12' r='9'/><circle cx='12' cy='12' r='3'/></svg>",
    data: "<svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='#facc15' stroke-width='2'><path d='M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z'/></svg>",
    transform: "<svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='#4ade80' stroke-width='2'><polyline points='5 9 2 12 5 15'/><polyline points='9 5 12 2 15 5'/><polyline points='15 19 12 22 9 19'/><polyline points='19 9 22 12 19 15'/><line x1='2' y1='12' x2='22' y2='12'/><line x1='12' y1='2' x2='12' y2='22'/></svg>",
    behavior: "<svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='#fb923c' stroke-width='2'><rect x='3' y='3' width='18' height='18' rx='3'/><path d='M9 12l2 2 4-4'/></svg>",
    assembly: "<svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='#c084fc' stroke-width='2'><polygon points='12 2 2 7 12 12 22 7 12 2'/><polyline points='2 17 12 22 22 17'/><polyline points='2 12 12 17 22 12'/></svg>",
    surface: "<svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='#f472b6' stroke-width='2'><rect x='3' y='3' width='7' height='7'/><rect x='14' y='3' width='7' height='7'/><rect x='14' y='14' width='7' height='7'/><rect x='3' y='14' width='7' height='7'/></svg>",
    special: "<svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='#2dd4bf' stroke-width='2'><polygon points='13 2 3 14 12 14 11 22 21 10 12 10 13 2'/></svg>"
  };

  function buatJendelaPropertiesRoblox() {
    if (document.getElementById("rbx-properties-win")) return;
    const win = document.createElement("div");
    win.id = "rbx-properties-win";
    win.className = "draggable-panel";
    win.style.cssText = Array.of(
      "position:fixed;bottom:14px;right:12px;width:275px;max-width:92vw;",
      "max-height:48vh;background:rgba(15,23,42,0.92);backdrop-filter:blur(12px);",
      "border:1px solid rgba(56,189,248,0.45);border-radius:12px;",
      "box-shadow:0 12px 34px rgba(0,0,0,0.75);z-index:220;display:none;",
      "color:#f1f5f9;font-size:11px;overflow:hidden;flex-direction:column;"
    ).join("");

    win.innerHTML = Array.of(
      "<div class='panel-header' style='padding:6px 9px;display:flex;justify-content:space-between;align-items:center;'>",
      "<span style='display:flex;align-items:center;gap:5px;'>", RBX_ICONS.behavior, " PROPERTIES</span>",
      "<button type='button' class='btn-min' onclick='toggleMinimizePanel(this)'>-</button>",
      "</div>",
      "<div class='panel-body' style='padding:6px;overflow-y:auto;display:grid;gap:5px;'>",
      "<div style='display:grid;grid-template-columns:repeat(4,1fr);gap:3px;'>",
      "<button type='button' title='Negate (Ctrl+Shift+N)' onclick='csgNegateSeleksi()' style='margin:0;padding:4px 2px;font-size:10px;background:#991b1b;color:#fff;'>Negate</button>",
      "<button type='button' title='Union (Ctrl+Shift+G)' onclick='csgUnionSeleksi(false)' style='margin:0;padding:4px 2px;font-size:10px;background:#0284c7;color:#fff;'>Union</button>",
      "<button type='button' title='Intersect' onclick='csgUnionSeleksi(true)' style='margin:0;padding:4px 2px;font-size:10px;background:#0f766e;color:#fff;'>Intersect</button>",
      "<button type='button' title='Separate (Ctrl+Shift+U)' onclick='csgSeparateSeleksi()' style='margin:0;padding:4px 2px;font-size:10px;background:#475569;color:#fff;'>Separate</button>",
      "</div>",
      "<input type='text' id='rbx-prop-search' placeholder='Filter Properties...' style='margin:0;padding:4px 7px;font-size:10.5px;'>",
      "<div id='rbx-prop-tree' style='display:grid;gap:4px;'></div>",
      "</div>"
    ).join("");

    document.body.appendChild(win);
    document.getElementById("rbx-prop-search").oninput = () => window.rbxRenderPropertiesUI();
    if (typeof aktifkanDraggablePanels === "function") aktifkanDraggablePanels();
  }

  function buatKategoriAccordion(judul, iconSvg, rowsHtml) {
    const inpSearch = document.getElementById("rbx-prop-search");
    const filter = inpSearch ? inpSearch.value.toLowerCase() : "";
    const cocok = rowsHtml.filter(r => !filter || r.label.toLowerCase().includes(filter));
    if (cocok.length === 0) return "";

    const isi = cocok.map(r => Array.of(
      "<div style='display:grid;grid-template-columns:108px 1fr;gap:4px;align-items:center;",
      "padding:3px 6px;border-bottom:1px solid rgba(51,65,85,0.45);background:rgba(15,23,42,0.55);'>",
      "<span style='color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' title='", r.label, "'>", r.label, "</span>",
      "<div>", r.control, "</div></div>"
    ).join("")).join("");

    return Array.of(
      "<details open style='border:1px solid #334155;border-radius:7px;overflow:hidden;background:#1e293b;'>",
      "<summary style='padding:4px 7px;cursor:pointer;font-weight:700;color:#38bdf8;display:flex;align-items:center;gap:5px;list-style:none;'>",
      RBX_ICONS.arrow, iconSvg, "<span>", judul, "</span></summary>",
      "<div>", isi, "</div></details>"
    ).join("");
  }
// =========================================================
// ROBLOX STUDIO PROPERTIES + CSG SOLID MODELING SUITE (3B)
// =========================================================
  window.rbxRenderPropertiesUI = function () {
    buatJendelaPropertiesRoblox();
    const tree = document.getElementById("rbx-prop-tree");
    if (!tree) return;

    if (!objekTerpilih) {
      const selWaktu = document.getElementById("pilih-waktu");
      const jam = selWaktu ? selWaktu.value : "siang";
      tree.innerHTML = buatKategoriAccordion("Lighting (Environment)", RBX_ICONS.appearance, Array.of(
        {
          label: "TimeOfDay",
          control: "<select onchange=\"document.getElementById('pilih-waktu').value=this.value;ubahWaktu();\" style='margin:0;padding:2px;'>" +
            "<option value='siang' " + (jam === "siang" ? "selected" : "") + ">14:00 (Siang)</option>" +
            "<option value='sore' " + (jam === "sore" ? "selected" : "") + ">17:30 (Sore)</option>" +
            "<option value='malam' " + (jam === "malam" ? "selected" : "") + ">00:00 (Malam)</option>" +
            "<option value='neon' " + (jam === "neon" ? "selected" : "") + ">Neon Night</option></select>"
        },
        {
          label: "Brightness",
          control: "<input type='number' step='0.1' value='" + (typeof matahari !== "undefined" ? matahari.intensity.toFixed(2) : "1.0") + "' oninput='if(typeof matahari!==\"undefined\")matahari.intensity=parseFloat(this.value)||1' style='margin:0;padding:2px;'>"
        }
      ));
      return;
    }

    const m = objekTerpilih;
    const p = window.rbxEnsureProps(m);
    const j = m.userData.jenis || "part_block";
    const hexColor = "#" + m.material.color.getHexString();
    const deg = 180 / Math.PI;

    const htmlAppearance = buatKategoriAccordion("Appearance", RBX_ICONS.appearance, Array.of(
      { label: "Color", control: "<input type='color' value='" + hexColor + "' oninput='rbxSetProp(\"color\",this.value)' style='height:20px;margin:0;'>" },
      {
        label: "Material",
        control: "<select onchange='rbxSetProp(\"material\",this.value)' style='margin:0;padding:2px;'>" +
          Array.of("plastic", "wood", "metal", "glass", "neon", "stone", "lava", "hologram").map(mt =>
            "<option value='" + mt + "' " + ((m.userData.materialType || "plastic") === mt ? "selected" : "") + ">" + mt.toUpperCase() + "</option>"
          ).join("") + "</select>"
      },
      { label: "Transparency", control: "<input type='number' min='0' max='0.95' step='0.05' value='" + (m.userData.transparency || 0) + "' oninput='rbxSetProp(\"transparency\",this.value)' style='margin:0;padding:2px;'>" },
      { label: "Reflectance", control: "<input type='number' min='0' max='1' step='0.05' value='" + (m.userData.reflectance || 0) + "' oninput='rbxSetProp(\"reflectance\",this.value)' style='margin:0;padding:2px;'>" },
      { label: "CastShadow", control: "<input type='checkbox' " + (m.userData.shadow ? "checked" : "") + " onchange='rbxSetProp(\"shadow\",this.checked)'>" }
    ));

    const htmlData = buatKategoriAccordion("Data", RBX_ICONS.data, Array.of(
      { label: "Name", control: "<input type='text' value='" + (m.userData.namaCustom || j) + "' onchange='rbxSetProp(\"name\",this.value)' style='margin:0;padding:2px;'>" },
      { label: "Parent", control: "<input type='text' value='" + (m.userData.folder || "Folder Utama") + "' onchange='rbxSetProp(\"parent\",this.value)' style='margin:0;padding:2px;'>" },
      { label: "Archivable", control: "<input type='checkbox' " + (p.archivable ? "checked" : "") + " onchange='rbxSetProp(\"archivable\",this.checked)'>" },
      { label: "ClassName", control: "<span style='color:#94a3b8;font-family:monospace;'>" + p.className + "</span>" }
    ));

    const htmlTransform = buatKategoriAccordion("Transform", RBX_ICONS.transform, Array.of(
      {
        label: "Size",
        control: "<div style='display:grid;grid-template-columns:repeat(3,1fr);gap:2px;'>" +
          "<input type='number' step='0.1' value='" + m.scale.x.toFixed(2) + "' oninput='rbxSetVec(\"scale\",0,this.value)' style='margin:0;padding:2px;'>" +
          "<input type='number' step='0.1' value='" + m.scale.y.toFixed(2) + "' oninput='rbxSetVec(\"scale\",1,this.value)' style='margin:0;padding:2px;'>" +
          "<input type='number' step='0.1' value='" + m.scale.z.toFixed(2) + "' oninput='rbxSetVec(\"scale\",2,this.value)' style='margin:0;padding:2px;'></div>"
      },
      {
        label: "Position",
        control: "<div style='display:grid;grid-template-columns:repeat(3,1fr);gap:2px;'>" +
          "<input type='number' step='0.25' value='" + m.position.x.toFixed(2) + "' oninput='rbxSetVec(\"pos\",0,this.value)' style='margin:0;padding:2px;'>" +
          "<input type='number' step='0.25' value='" + m.position.y.toFixed(2) + "' oninput='rbxSetVec(\"pos\",1,this.value)' style='margin:0;padding:2px;'>" +
          "<input type='number' step='0.25' value='" + m.position.z.toFixed(2) + "' oninput='rbxSetVec(\"pos\",2,this.value)' style='margin:0;padding:2px;'></div>"
      },
      {
        label: "Orientation",
        control: "<div style='display:grid;grid-template-columns:repeat(3,1fr);gap:2px;'>" +
          "<input type='number' step='5' value='" + (m.rotation.x * deg).toFixed(1) + "' oninput='rbxSetVec(\"rot\",0,this.value)' style='margin:0;padding:2px;'>" +
          "<input type='number' step='5' value='" + (m.rotation.y * deg).toFixed(1) + "' oninput='rbxSetVec(\"rot\",1,this.value)' style='margin:0;padding:2px;'>" +
          "<input type='number' step='5' value='" + (m.rotation.z * deg).toFixed(1) + "' oninput='rbxSetVec(\"rot\",2,this.value)' style='margin:0;padding:2px;'></div>"
      },
      {
        label: "Pivot Offset",
        control: "<div style='display:grid;grid-template-columns:repeat(3,1fr);gap:2px;'>" +
          "<input type='number' step='0.1' value='" + p.pivotOffset.at(0) + "' oninput='rbxSetSpecial(\"pivot0\",this.value)' style='margin:0;padding:2px;'>" +
          "<input type='number' step='0.1' value='" + p.pivotOffset.at(1) + "' oninput='rbxSetSpecial(\"pivot1\",this.value)' style='margin:0;padding:2px;'>" +
          "<input type='number' step='0.1' value='" + p.pivotOffset.at(2) + "' oninput='rbxSetSpecial(\"pivot2\",this.value)' style='margin:0;padding:2px;'></div>"
      }
    ));

    tree.innerHTML = htmlAppearance + htmlData + htmlTransform + window.rbxRenderBagianBawah(m, p, j);
  };
// =========================================================
// ROBLOX STUDIO PROPERTIES + CSG SOLID MODELING SUITE (4A)
// =========================================================
  window.rbxRenderBagianBawah = function (m, p, j) {
    const htmlBehavior = buatKategoriAccordion("Part & Behavior", RBX_ICONS.behavior, Array.of(
      { label: "Anchored", control: "<input type='checkbox' " + (m.userData.anchored ? "checked" : "") + " onchange='rbxSetProp(\"anchored\",this.checked)'>" },
      { label: "CanCollide", control: "<input type='checkbox' " + (m.userData.collision ? "checked" : "") + " onchange='rbxSetProp(\"collision\",this.checked)'>" },
      { label: "CanTouch", control: "<input type='checkbox' " + (p.canTouch ? "checked" : "") + " onchange='rbxSetProp(\"canTouch\",this.checked)'>" },
      { label: "CanQuery", control: "<input type='checkbox' " + (p.canQuery ? "checked" : "") + " onchange='rbxSetProp(\"canQuery\",this.checked)'>" },
      { label: "Massless", control: "<input type='checkbox' " + (p.massless ? "checked" : "") + " onchange='rbxSetProp(\"massless\",this.checked)'>" },
      { label: "Locked", control: "<input type='checkbox' " + (p.locked ? "checked" : "") + " onchange='rbxSetProp(\"locked\",this.checked)'>" },
      { label: "Density", control: "<input type='number' step='0.1' value='" + p.density + "' oninput='rbxSetProp(\"density\",this.value)' style='margin:0;padding:2px;'>" },
      { label: "Friction", control: "<input type='number' step='0.1' value='" + p.friction + "' oninput='rbxSetProp(\"friction\",this.value)' style='margin:0;padding:2px;'>" },
      { label: "Elasticity", control: "<input type='number' step='0.1' value='" + p.elasticity + "' oninput='rbxSetProp(\"elasticity\",this.value)' style='margin:0;padding:2px;'>" }
    ));

    const htmlAssembly = buatKategoriAccordion("Assembly & Collision", RBX_ICONS.assembly, Array.of(
      { label: "CollisionGroup", control: "<input type='text' value='" + p.collisionGroup + "' onchange='rbxSetProp(\"collisionGroup\",this.value)' style='margin:0;padding:2px;'>" },
      { label: "LinearVel Y", control: "<input type='number' step='0.5' value='" + p.linVel.at(1) + "' oninput='rbxSetProp(\"linVelY\",this.value)' style='margin:0;padding:2px;'>" }
    ));

    const htmlSurface = buatKategoriAccordion("Surface & Attributes", RBX_ICONS.surface, Array.of(
      {
        label: "TopSurface",
        control: "<select onchange='rbxSetProp(\"surfaceTop\",this.value)' style='margin:0;padding:2px;'>" +
          Array.of("Smooth", "Studs", "Hinge", "Weld").map(s => "<option value='" + s + "' " + (p.surfaceTop === s ? "selected" : "") + ">" + s + "</option>").join("") + "</select>"
      },
      { label: "Tags", control: "<input type='text' placeholder='tag1, tag2' value='" + (p.tags || "") + "' onchange='rbxSetProp(\"tags\",this.value)' style='margin:0;padding:2px;'>" },
      {
        label: "Attributes",
        control: "<button type='button' onclick='rbxTambahAttribute()' style='margin:0;padding:2px 6px;font-size:10px;background:#0284c7;'>+ Custom Attribute</button>"
      }
    ));

    const specialRows = Array.of();
    if (j === "wheel_std" || j === "wheel_monster") {
      specialRows.push(
        { label: "WheelMaxSpeed", control: "<input type='number' value='" + p.special.maxSpeed + "' oninput='rbxSetSpecial(\"maxSpeed\",this.value)' style='margin:0;padding:2px;'>" },
        { label: "SteerAngle (Deg)", control: "<input type='number' value='" + p.special.steerAngle + "' oninput='rbxSetSpecial(\"steerAngle\",this.value)' style='margin:0;padding:2px;'>" },
        { label: "SuspensionHeight", control: "<input type='number' step='0.1' value='" + p.special.suspensionHeight + "' oninput='rbxSetSpecial(\"suspensionHeight\",this.value)' style='margin:0;padding:2px;'>" }
      );
    } else if (j === "car_seat" || j === "pilot_seat") {
      specialRows.push(
        { label: "MaxSpeed", control: "<input type='number' value='" + p.special.maxSpeed + "' oninput='rbxSetSpecial(\"maxSpeed\",this.value)' style='margin:0;padding:2px;'>" },
        { label: "TurnSpeed", control: "<input type='number' value='" + p.special.steerAngle + "' oninput='rbxSetSpecial(\"steerAngle\",this.value)' style='margin:0;padding:2px;'>" }
      );
    } else if (j === "thruster" || j === "ultra_thruster" || j === "jet_turbine" || j === "boat_motor") {
      specialRows.push(
        { label: "ThrustForce", control: "<input type='number' value='" + p.special.thrustForce + "' oninput='rbxSetSpecial(\"thrustForce\",this.value)' style='margin:0;padding:2px;'>" }
      );
    } else if (j === "cannon" || j === "big_cannon") {
      specialRows.push(
        { label: "BlastRadius", control: "<input type='number' value='" + p.special.firePower + "' oninput='rbxSetSpecial(\"firePower\",this.value)' style='margin:0;padding:2px;'>" },
        { label: "Cooldown (s)", control: "<input type='number' step='0.1' value='" + p.special.cooldown + "' oninput='rbxSetSpecial(\"cooldown\",this.value)' style='margin:0;padding:2px;'>" }
      );
    } else if (j === "spotlight_block" || j === "lampu") {
      specialRows.push(
        { label: "LightRange", control: "<input type='number' value='" + p.special.lightRange + "' oninput='rbxSetSpecial(\"lightRange\",this.value)' style='margin:0;padding:2px;'>" },
        { label: "Brightness", control: "<input type='number' step='0.2' value='" + p.special.lightBrightness + "' oninput='rbxSetSpecial(\"lightBrightness\",this.value)' style='margin:0;padding:2px;'>" }
      );
    } else {
      specialRows.push(
        { label: "WalkSpeedMod", control: "<input type='number' value='" + p.special.walkSpeed + "' oninput='rbxSetSpecial(\"walkSpeed\",this.value)' style='margin:0;padding:2px;'>" },
        { label: "JumpPowerMod", control: "<input type='number' value='" + p.special.jumpPower + "' oninput='rbxSetSpecial(\"jumpPower\",this.value)' style='margin:0;padding:2px;'>" }
      );
    }

    const htmlSpecial = buatKategoriAccordion("Object Specific (" + p.className + ")", RBX_ICONS.special, specialRows);
    return htmlBehavior + htmlAssembly + htmlSurface + htmlSpecial;
  };
// =========================================================
// ROBLOX STUDIO PROPERTIES + CSG SOLID MODELING SUITE (4B)
// =========================================================
  window.rbxSetProp = function (kunci, val) {
    if (!objekTerpilihList || objekTerpilihList.length === 0) return;
    objekTerpilihList.forEach(m => {
      const p = window.rbxEnsureProps(m);
      if (kunci === "color") {
        m.material.color.set(val);
        m.userData.warnaHex = val;
      } else if (kunci === "material") {
        if (typeof terapkanTipeMaterial === "function") terapkanTipeMaterial(m, val);
      } else if (kunci === "transparency") {
        const tr = Math.max(0, Math.min(0.95, parseFloat(val) || 0));
        m.userData.transparency = tr;
        m.material.transparent = tr > 0;
        m.material.opacity = 1 - tr;
      } else if (kunci === "reflectance") {
        const rf = Math.max(0, Math.min(1, parseFloat(val) || 0));
        m.userData.reflectance = rf;
        m.material.metalness = rf;
        m.material.roughness = Math.max(0.05, 1 - rf * 0.9);
      } else if (kunci === "shadow") {
        m.userData.shadow = !!val;
        m.castShadow = !!val;
        m.receiveShadow = !!val;
      } else if (kunci === "name") {
        m.userData.namaCustom = String(val || "").trim();
      } else if (kunci === "parent") {
        const fld = String(val || "").trim() || "Folder Utama";
        m.userData.folder = fld;
        if (typeof daftarFolderOutliner !== "undefined" && !daftarFolderOutliner.includes(fld)) {
          daftarFolderOutliner.push(fld);
        }
      } else if (kunci === "anchored") {
        m.userData.anchored = !!val;
        m.userData.velY = 0;
      } else if (kunci === "collision") {
        m.userData.collision = !!val;
      } else if (kunci === "linVelY") {
        p.linVel = Array.of(0, parseFloat(val) || 0, 0);
        m.userData.velY = p.linVel.at(1);
      } else if (kunci in p) {
        p[kunci] = val;
      }
      m.material.needsUpdate = true;
    });
    if (typeof renderOutlinerUI === "function") renderOutlinerUI();
  };

  window.rbxSetVec = function (tipe, axisIdx, val) {
    if (!objekTerpilih) return;
    const num = parseFloat(val);
    if (isNaN(num)) return;
    if (tipe === "pos") {
      if (axisIdx === 0) objekTerpilih.position.x = num;
      if (axisIdx === 1) objekTerpilih.position.y = num;
      if (axisIdx === 2) objekTerpilih.position.z = num;
    } else if (tipe === "scale") {
      const s = Math.max(0.1, num);
      if (axisIdx === 0) objekTerpilih.scale.x = s;
      if (axisIdx === 1) objekTerpilih.scale.y = s;
      if (axisIdx === 2) objekTerpilih.scale.z = s;
    } else if (tipe === "rot") {
      const rad = (num * Math.PI) / 180;
      if (axisIdx === 0) objekTerpilih.rotation.x = rad;
      if (axisIdx === 1) objekTerpilih.rotation.y = rad;
      if (axisIdx === 2) objekTerpilih.rotation.z = rad;
    }
    if (typeof updatePosisiGagang === "function") updatePosisiGagang();
  };

  window.rbxSetSpecial = function (key, val) {
    if (!objekTerpilihList || objekTerpilihList.length === 0) return;
    const num = parseFloat(val) || 0;
    objekTerpilihList.forEach(m => {
      const p = window.rbxEnsureProps(m);
      if (key === "pivot0") p.pivotOffset.splice(0, 1, num);
      else if (key === "pivot1") p.pivotOffset.splice(1, 1, num);
      else if (key === "pivot2") p.pivotOffset.splice(2, 1, num);
      else p.special[key] = num;
    });
  };

  window.rbxTambahAttribute = function () {
    if (!objekTerpilih) return;
    const k = prompt("Nama Attribute (misal: Harga / Level):");
    if (!k || !k.trim()) return;
    const v = prompt("Nilai Attribute untuk " + k.trim() + ":");
    if (v === null) return;
    const p = window.rbxEnsureProps(objekTerpilih);
    p.attributes[k.trim()] = v;
    window.rbxRenderPropertiesUI();
  };

  if (typeof pilihObjek === "function" && !pilihObjek._rbxPropHooked) {
    const _asliPilihRbx = pilihObjek;
    pilihObjek = function (mesh, tambahMulti) {
      _asliPilihRbx(mesh, tambahMulti);
      window.rbxRenderPropertiesUI();
    };
    pilihObjek._rbxPropHooked = true;
  }

  window.addEventListener("keydown", e => {
    const tag = document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.code === "KeyE") {
      setTimeout(() => {
        const win = document.getElementById("rbx-properties-win");
        if (win) {
          win.style.display = modeDev ? "flex" : "none";
          if (modeDev) window.rbxRenderPropertiesUI();
        }
      }, 40);
    }
    if (modeDev && e.ctrlKey && e.shiftKey) {
      if (e.code === "KeyN") { e.preventDefault(); window.csgNegateSeleksi(); }
      if (e.code === "KeyG") { e.preventDefault(); window.csgUnionSeleksi(false); }
      if (e.code === "KeyU") { e.preventDefault(); window.csgSeparateSeleksi(); }
    }
  });

  buatJendelaPropertiesRoblox();
  if (typeof sinkronDropdownBuild === "function") sinkronDropdownBuild();
})();
// =========================================================
// PATCH: WHEEL ROLE SELECTOR (FRONT STEER / REAR DRIVE) DI PROPERTIES
// =========================================================
(function initWheelRoleProperties() {
  // 1. Tambahkan properti "wheelRole" ke dalam rbxEnsureProps
  if (typeof window.rbxEnsureProps === "function" && !window.rbxEnsureProps._wheelRoleHooked) {
    const _asliEnsure = window.rbxEnsureProps;
    window.rbxEnsureProps = function (m) {
      const p = _asliEnsure(m);
      if (p && p.special && !p.special.wheelRole) {
        p.special.wheelRole = "auto"; // "auto" | "front" | "rear" | "both"
      }
      return p;
    };
    window.rbxEnsureProps._wheelRoleHooked = true;
  }

  // 2. Handler untuk mengubah teks/dropdown di Properties khusus ban
  window.rbxSetSpecialText = function (key, val) {
    if (!objekTerpilihList || objekTerpilihList.length === 0) return;
    objekTerpilihList.forEach(m => {
      const p = window.rbxEnsureProps(m);
      if (p && p.special) {
        p.special[key] = String(val);
      }
    });
    if (typeof window.rbxRenderPropertiesUI === "function") {
      window.rbxRenderPropertiesUI();
    }
  };

  // 3. Suntikkan dropdown "WheelRole" di bagian atas Object Specific saat klik Ban
  if (typeof window.rbxRenderBagianBawah === "function" && !window.rbxRenderBagianBawah._wheelRoleHooked) {
    const _asliBagianBawah = window.rbxRenderBagianBawah;
    window.rbxRenderBagianBawah = function (m, p, j) {
      let html = _asliBagianBawah(m, p, j);
      if (j === "wheel_std" || j === "wheel_monster") {
        const curRole = (p.special && p.special.wheelRole) || "auto";
        const opsi = Array.of(
          Array.of("auto", "Auto (Otomatis)"),
          Array.of("front", "Front (Depan - Belok)"),
          Array.of("rear", "Rear (Belakang - Jalan)"),
          Array.of("both", "All-Wheel (Belok + Jalan)")
        );
        const selectHtml =
          "<select onchange='rbxSetSpecialText(\"wheelRole\",this.value)' style='margin:0;padding:2px;font-weight:bold;color:#38bdf8;'>" +
          opsi.map(pair =>
            "<option value='" + pair.at(0) + "' " + (curRole === pair.at(0) ? "selected" : "") + ">" + pair.at(1) + "</option>"
          ).join("") + "</select>";

        const rowRole =
          "<div style='display:grid;grid-template-columns:108px 1fr;gap:4px;align-items:center;" +
          "padding:3px 6px;border-bottom:1px solid rgba(51,65,85,0.45);background:rgba(2,132,199,0.16);'>" +
          "<span style='color:#7dd3fc;font-weight:700;'>WheelRole</span>" +
          "<div>" + selectHtml + "</div></div>";

        const marker = "Object Specific (" + p.className + ")</span></summary><div>";
        if (html.includes(marker)) {
          html = html.replace(marker, marker + rowRole);
        }
      }
      return html;
    };
    window.rbxRenderBagianBawah._wheelRoleHooked = true;
  }

  // 4. Terapkan pengaturan Front / Rear saat kendaraan di-Launch
  if (typeof launchRakitan === "function" && !launchRakitan._wheelRoleHooked) {
    const _asliLaunchRole = launchRakitan;
    launchRakitan = function () {
      _asliLaunchRole();
      if (!daftarRakitan || daftarRakitan.length === 0) return;

      daftarRakitan.forEach(r => {
        if (!r.daftarRoda || r.daftarRoda.length === 0) return;

        // Cek apakah user menyetel WheelRole secara manual pada ban-ban kendaraan ini
        const adaSettingManual = r.daftarRoda.some(roda => {
          const role = roda.userData.rbx && roda.userData.rbx.special && roda.userData.rbx.special.wheelRole;
          return role && role !== "auto";
        });

        if (adaSettingManual) {
          r.rodaDepan = Array.of();
          r.rodaBelakang = Array.of();

          r.daftarRoda.forEach(roda => {
            const role = (roda.userData.rbx && roda.userData.rbx.special && roda.userData.rbx.special.wheelRole) || "auto";
            if (role === "front" || role === "both") {
              r.rodaDepan.push(roda);
            }
            if (role === "rear" || role === "both" || role === "auto") {
              r.rodaBelakang.push(roda);
            }
          });
        }
      });
    };
    launchRakitan._wheelRoleHooked = true;
  }

  // 5. Pastikan hanya ban penggerak (Rear / Both) yang berputar memberi dorongan, ban Front fokus belok & menggelinding
  if (typeof updateFisikaKendaraanSmooth === "function" && !updateFisikaKendaraanSmooth._wheelRoleDriveHooked) {
    const _asliFisikaRole = updateFisikaKendaraanSmooth;
    updateFisikaKendaraanSmooth = function (r, kontrol, dt) {
      // Hitung rasio traksi berdasarkan jumlah ban penggerak (Rear)
      const jmlPenggerak = (r.rodaBelakang && r.rodaBelakang.length) || 0;
      const tanpaPenggerak = r.daftarRoda && r.daftarRoda.length > 0 && jmlPenggerak === 0;

      // Jika semua ban disetel Front tanpa ada ban Rear sama sekali, kurangi daya dorong
      const topAsli = r.topSpeed;
      if (tanpaPenggerak) r.topSpeed = topAsli * 0.35;
      _asliFisikaRole(r, kontrol, dt);
      r.topSpeed = topAsli;
    };
    updateFisikaKendaraanSmooth._wheelRoleDriveHooked = true;
  }
})();
// =========================================================
// PATCH: PLAYER-TO-VEHICLE SOLID COLLISION (ANTI-NEMBUS & BISA NAIK BAK/ATAP)
// =========================================================
(function initPlayerToVehicleCollision() {
  const _vehBox = new THREE.Box3();
  const _partBox = new THREE.Box3();

  (function loopTabrakanPemainKeKendaraan() {
    requestAnimationFrame(loopTabrakanPemainKeKendaraan);

    if (typeof player === "undefined" || !player) return;
    if (typeof modeDev !== "undefined" && modeDev) return;
    if (typeof mengemudiRakitan !== "undefined" && mengemudiRakitan) return;
    if (typeof daftarRakitan === "undefined" || daftarRakitan.length === 0) return;

    const pRadius = 0.55;
    const pHeight = 2.4;

    daftarRakitan.forEach(r => {
      if (!r || !r.grup || !Array.isArray(r.blok)) return;
      r.grup.updateMatrixWorld(true);

      // Hitung bounding box gabungan seluruh blok solid kendaraan (kecuali ban/kursi kecil)
      _vehBox.makeEmpty();
      let adaBlokSolid = false;

      r.blok.forEach(b => {
        if (!b.visible) return;
        const j = b.userData.jenis || "";
        // Abaikan kursi agar pemain tetap mudah mendekat & klik kursi untuk duduk
        if (j === "car_seat" || j === "pilot_seat") return;
        if (b.userData.collision === false) return;

        _partBox.setFromObject(b);
        _vehBox.union(_partBox);
        adaBlokSolid = true;
      });

      if (!adaBlokSolid || _vehBox.isEmpty()) return;

      const px = player.position.x;
      const py = player.position.y;
      const pz = player.position.z;

      // Cek apakah pemain berada dalam rentang X dan Z kendaraan
      const inX = px + pRadius > _vehBox.min.x && px - pRadius < _vehBox.max.x;
      const inZ = pz + pRadius > _vehBox.min.z && pz - pRadius < _vehBox.max.z;

      if (!inX || !inZ) return;

      // 1. Jika pemain melompat di atas atap / bak mobil -> berdiri di atasnya & ikut bergerak!
      if (py >= _vehBox.max.y - 0.55 && py <= _vehBox.max.y + 0.35 && (typeof velY === "undefined" || velY <= 0)) {
        player.position.y = _vehBox.max.y;
        if (typeof velY !== "undefined") velY = 0;
        if (typeof diTanah !== "undefined") diTanah = true;
        // Ikut terbawa laju kendaraan jika berdiri di atas bak mobil
        if (r.vel) {
          player.position.x += r.vel.x * 0.016;
          player.position.z += r.vel.z * 0.016;
        }
        return;
      }

      // 2. Jika pemain menabrak dari samping / depan / belakang -> tolak keluar (anti-nembus)
      if (py < _vehBox.max.y - 0.45 && py + pHeight > _vehBox.min.y + 0.1) {
        const penLeft = (px + pRadius) - _vehBox.min.x;
        const penRight = _vehBox.max.x - (px - pRadius);
        const penFront = (pz + pRadius) - _vehBox.min.z;
        const penBack = _vehBox.max.z - (pz - pRadius);

        const minPen = Math.min(penLeft, penRight, penFront, penBack);
        if (minPen === penLeft) player.position.x = _vehBox.min.x - pRadius;
        else if (minPen === penRight) player.position.x = _vehBox.max.x + pRadius;
        else if (minPen === penFront) player.position.z = _vehBox.min.z - pRadius;
        else if (minPen === penBack) player.position.z = _vehBox.max.z + pRadius;
      }
    });
  })();
})();
// =========================================================
// PATCH: PAKSA REFRESH DROPDOWN BLOK DASAR (CYLINDER, SPHERE, WEDGE)
// =========================================================
(function refreshDropdownBlokDasar() {
  const cobaRefresh = () => {
    if (typeof sinkronDropdownBuild === "function") {
      sinkronDropdownBuild();
    }
  };
  cobaRefresh();
  setTimeout(cobaRefresh, 300);
})();
// =========================================================
// AUTO-RESTORE SCENE SAAT KEMBALI KE EDIT MODE (TEKAN E)
// Mengembalikan posisi, rotasi, ukuran, warna, saklar & objek
// persis seperti sebelum Play Mode dimulai
// =========================================================
(function initAutoRestoreOnEditMode() {
  let _backupPlayState = null;

  function rekamKeadaanSebelumPlay() {
    if (typeof semuaObjekKota === "undefined") return;
    _backupPlayState = {
      sceneVars: typeof sceneVars !== "undefined" ? JSON.parse(JSON.stringify(sceneVars)) : {},
      objek: semuaObjekKota.map(m => ({
        mesh: m,
        jenis: m.userData.jenis,
        pos: m.position.clone(),
        rot: m.rotation.clone(),
        scale: m.scale.clone(),
        visible: m.visible,
        warna: m.material ? m.material.color.getHex() : 0xffffff,
        opacity: m.material ? m.material.opacity : 1,
        transparent: m.material ? !!m.material.transparent : false,
        materialType: m.userData.materialType || "plastic",
        anchored: !!m.userData.anchored,
        collision: m.userData.collision !== false,
        shadow: m.userData.shadow !== false,
        namaCustom: m.userData.namaCustom || "",
        folder: m.userData.folder || "Folder Utama",
        triggerBy: m.userData.triggerBy || "",
        customScript: m.userData.customScript || "",
        objVars: JSON.parse(JSON.stringify(m.userData.objVars || {}))
      }))
    };
  }

  function pulihkanKeadaanSebelumPlay() {
    if (!_backupPlayState) return;

    // 1. Jika ada kendaraan yang sedang di-Launch, kembalikan dulu ke plot
    if (typeof daftarRakitan !== "undefined" && daftarRakitan.length > 0) {
      if (typeof kembalikanRakitanKePlot === "function") {
        kembalikanRakitanKePlot();
      }
    }

    // 2. Hapus objek baru yang sempat di-spawn saat Play Mode (misal dari Node/Script)
    const meshAsliSet = new Set(_backupPlayState.objek.map(item => item.mesh));
    for (let i = semuaObjekKota.length - 1; i >= 0; i--) {
      const m = semuaObjekKota[i];
      if (!meshAsliSet.has(m)) {
        if (typeof scene !== "undefined") scene.remove(m);
        semuaObjekKota.splice(i, 1);
      }
    }

    // 3. Kembalikan seluruh objek asli (termasuk yang sempat terhapus/meledak/bergeser)
    _backupPlayState.objek.forEach(item => {
      const m = item.mesh;
      if (!m) return;

      if (typeof scene !== "undefined" && !m.parent) scene.add(m);
      if (!semuaObjekKota.includes(m)) semuaObjekKota.push(m);

      m.position.copy(item.pos);
      m.rotation.copy(item.rot);
      m.scale.copy(item.scale);
      m.visible = item.visible;

      if (m.material) {
        m.material.color.setHex(item.warna);
        m.material.opacity = item.opacity;
        m.material.transparent = item.transparent;
        if (typeof terapkanTipeMaterial === "function") {
          terapkanTipeMaterial(m, item.materialType);
        }
        m.material.needsUpdate = true;
      }

      m.userData.anchored = item.anchored;
      m.userData.collision = item.collision;
      m.userData.shadow = item.shadow;
      m.userData.namaCustom = item.namaCustom;
      m.userData.folder = item.folder;
      m.userData.triggerBy = item.triggerBy;
      m.userData.customScript = item.customScript;
      m.userData.objVars = JSON.parse(JSON.stringify(item.objVars));

      // Reset status fisika & mekanik sementara
      m.userData.velX = 0;
      m.userData.velY = 0;
      m.userData.velZ = 0;
      m.userData.leverOn = false;
      m.userData.sudahMeledak = false;
      m.userData.asalY = item.pos.y;
      delete m.userData._lockSpawn;
      delete m.userData._weldPos;
      delete m.userData._holdY;
    });

    // 4. Reset variabel scene, saklar, dan animasi yang berjalan saat Play
    if (typeof sceneVars !== "undefined") {
      sceneVars = JSON.parse(JSON.stringify(_backupPlayState.sceneVars));
      if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true);
    }
    if (typeof statusTombolNama !== "undefined") statusTombolNama = {};
    if (typeof statusSaklarNama !== "undefined") statusSaklarNama = {};
    if (typeof window.stopAnim === "function") window.stopAnim();
    if (typeof renderOutlinerUI === "function") renderOutlinerUI();
    if (typeof updatePosisiGagang === "function") updatePosisiGagang();
  }

  // Rekam posisi awal saat pertama kali plot dimuat
  if (typeof pilihDanMuatPlot === "function" && !pilihDanMuatPlot._autoRestoreHooked) {
    const _asliMuat = pilihDanMuatPlot;
    pilihDanMuatPlot = function (id) {
      _asliMuat(id);
      rekamKeadaanSebelumPlay();
    };
    pilihDanMuatPlot._autoRestoreHooked = true;
  }

  // Tangkap tombol E sebelum handler bawaan berjalan
  window.addEventListener("keydown", e => {
    if (e.code !== "KeyE") return;
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    const sedangEditSekarang = typeof modeDev !== "undefined" && modeDev;
    if (sedangEditSekarang) {
      // User baru selesai mengedit & akan masuk ke Play Mode -> Simpan snapshot terbaru
      rekamKeadaanSebelumPlay();
    } else {
      // User sedang Play Mode & ingin kembali ke Edit Mode -> Kembalikan semua ke posisi awal!
      pulihkanKeadaanSebelumPlay();
    }
  }, true);
})();
