let hpPemain = 100, staminaPemain = 100, wantedLevel = 0;
let jetpackAktif = false, zoomKamera = 0, cheatBuffer = "";
const daftarPeluru = [], daftarPolisi = [];
const daftarPejalanKaki = [], daftarLedakan = [], daftarApiJet = [];

let daftarRakitan = [];
let rakitanAktif = null;
let kursiAktif = null;
let mengemudiRakitan = false;
let adalahSopirRakitan = false;
let magnetAktif = false;
let cooldownPortal = 0;
let titikCheckpointAktif = null;
let modeHarpoonTarik = "blok";
let kaitHarpoonAktif = [];
let nitroEnergi = 100;
let _lastFrameGtaMs = performance.now();

const rayJatuh = new THREE.Raycaster();
const _vTmpA = new THREE.Vector3();
const _vTmpB = new THREE.Vector3();
const _vTmpC = new THREE.Vector3();

function damp(a, b, lambda, dt) {
  return a + (b - a) * (1 - Math.exp(-lambda * dt));
}

function simpanMapBrowser() {
  const data = semuaObjekKota.map(m => ({
    jenis: m.userData.jenis,
    x: m.position.x, y: m.position.y, z: m.position.z,
    warna: "#" + m.material.color.getHexString(),
    rx: m.rotation.x * 180 / Math.PI,
    ry: m.rotation.y * 180 / Math.PI,
    rz: m.rotation.z * 180 / Math.PI,
    sx: m.scale.x, sy: m.scale.y, sz: m.scale.z,
    anchored: !!m.userData.anchored,
    collision: m.userData.collision,
    shadow: m.userData.shadow
  }));
  localStorage.setItem("GTA_MINI_SAVE", JSON.stringify(data));
  alert("Map berhasil disimpan (" + data.length + " objek)!");
}

function muatMapBrowser() {
  const raw = localStorage.getItem("GTA_MINI_SAVE");
  if (!raw) return alert("Belum ada data save di browser!");
  semuaObjekKota.forEach(o => scene.remove(o));
  semuaObjekKota.length = 0;
  JSON.parse(raw).forEach(d => taruhObjek(d.jenis, d.x, d.z, d));
  alert("Map berhasil dimuat!");
}

function hapusSaveBrowser() {
  localStorage.removeItem("GTA_MINI_SAVE");
  alert("Data save browser dihapus!");
}

window.addEventListener("wheel", (e) => {
  if (modeDev) return;
  zoomKamera = Math.max(-4, Math.min(18, zoomKamera + e.deltaY * 0.01));
  camera.fov = Math.max(45, Math.min(100, 75 + zoomKamera));
  camera.updateProjectionMatrix();
});

let audioCtx = null;
function bunyiSynth(freq, durasi, tipe = "sawtooth", vol = 0.08) {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = tipe;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioCtx.currentTime + durasi
    );
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + durasi);
  } catch (e) {}
}

let radioChannel = 0, radioInterval = null;
function gantiRadio() {
  radioChannel = (radioChannel + 1) % 4;
  clearInterval(radioInterval);
  const st = document.getElementById("status");
  if (radioChannel === 0) {
    if (st) st.innerText = "Radio: OFF";
    return;
  }
  const daftarNada = [,
 ,
    [261, 329, 392]
  ];
  const nada = daftarNada[radioChannel - 1];
  if (st) st.innerText = "Radio FM " + radioChannel;
  let step = 0;
  radioInterval = setInterval(() => {
    if (!diDalamMobil && !mengemudiRakitan) {
      clearInterval(radioInterval);
      return;
    }
    bunyiSynth(nada[step % nada.length], 0.24, "triangle", 0.05);
    step++;
  }, 340);
}
const lampuMobil = new THREE.SpotLight(0xffffcc, 0, 55, Math.PI / 5, 0.45);
mobil.add(lampuMobil);
lampuMobil.position.set(0, 0.5, -2);
const targetLampu = new THREE.Object3D();
targetLampu.position.set(0, 0, -16);
mobil.add(targetLampu);
lampuMobil.target = targetLampu;
let lampuNyala = false;

const clickInteraksiRay = new THREE.Raycaster();
const clickInteraksiMouse = new THREE.Vector2();

window.addEventListener("mousedown", (e) => {
  if (modeDev || e.button !== 0 || e.target.tagName !== "CANVAS") return;

  clickInteraksiMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  clickInteraksiMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  clickInteraksiRay.setFromCamera(clickInteraksiMouse, camera);

  if (daftarRakitan.length > 0) {
    const semuaKursiAktif = daftarRakitan.flatMap(r => r.kursiList);
    const kenaKursi = clickInteraksiRay.intersectObjects(
      semuaKursiAktif,
      true
    );
    if (kenaKursi.length > 0) {
      let targetKursi = kenaKursi[0].object;
      while (targetKursi && !targetKursi.userData.rakitanRef) {
        targetKursi = targetKursi.parent;
      }
      if (targetKursi) {
        dudukDiKursiRakitan(targetKursi);
        return;
      }
    }
  }

  if (mengemudiRakitan) return;

  const kandidatSaklar = semuaObjekKota.filter(
    o => o.userData.jenis === "toggle_lever"
  );
  const kenaSaklar = clickInteraksiRay.intersectObjects(
    kandidatSaklar,
    true
  );
  if (kenaSaklar.length > 0) {
    let target = kenaSaklar[0].object;
    while (target && !target.userData.jenis) target = target.parent;
    if (target) {
      target.userData.leverOn = !target.userData.leverOn;
      bunyiSynth(target.userData.leverOn ? 680 : 340, 0.15, "triangle");
      return;
    }
  }

  if (typeof toolDipakaiAktif !== "undefined" && toolDipakaiAktif) return;

  const asal = diDalamMobil ? mobil.position : player.position;
  const peluru = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffff00 })
  );
  peluru.position.set(asal.x, asal.y + 0.5, asal.z);
  const arah = new THREE.Vector3(
    -Math.sin(camYaw),
    -Math.sin(camPitch) * 0.5,
    -Math.cos(camYaw)
  ).normalize();
  scene.add(peluru);
  daftarPeluru.push({ mesh: peluru, dir: arah, umur: 65, besar: false });
  bunyiSynth(600, 0.11, "square", 0.06);
});

function buatLedakan(pos, radiusLedak = 7) {
  bunyiSynth(90, 0.38, "sawtooth", 0.1);
  for (let i = 0; i < 16; i++) {
    const warna = i % 3 === 0
      ? 0xffffff
      : (i % 2 === 0 ? 0xff4400 : 0xffcc00);
    const p = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.5, 0.5),
      new THREE.MeshBasicMaterial({ color: warna })
    );
    p.position.copy(pos);
    scene.add(p);
    daftarLedakan.push({
      mesh: p,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 0.75,
        Math.random() * 0.75 + 0.1,
        (Math.random() - 0.5) * 0.75
      ),
      life: 28
    });
  }
  semuaObjekKota.forEach(m => {
    if (!m.userData.anchored) {
      const jarak = m.position.distanceTo(pos);
      if (jarak < radiusLedak && jarak > 0.001) {
        const dorong = m.position.clone().sub(pos).normalize();
        const kekuatan = (1 - jarak / radiusLedak) * 2.5;
        m.userData.velX = (m.userData.velX || 0) + dorong.x * kekuatan;
        m.userData.velY = (m.userData.velY || 0) +
          Math.max(0.35, dorong.y * kekuatan);
        m.userData.velZ = (m.userData.velZ || 0) + dorong.z * kekuatan;
      }
    }
  });
}
function setAnchorSemuaBlok(statusAnchor) {
  semuaObjekKota.forEach(m => {
    m.userData.anchored = statusAnchor;
    m.userData.velY = 0;
    m.userData.velX = 0;
    m.userData.velZ = 0;
  });
  if (typeof objekTerpilihList !== "undefined" &&
      objekTerpilihList.length > 0) {
    const cb = document.getElementById("cek-anchor");
    if (cb) cb.checked = statusAnchor;
  }
  if (typeof rekamSnapshotEditMode === "function") rekamSnapshotEditMode();
  alert(statusAnchor ? "Semua blok di-Anchor!" : "Semua blok Un-Anchored!");
}

function cariBlokMenyambung(kursiAwal, kandidatBlok) {
  const terhubung = [kursiAwal];
  const antrean = [kursiAwal];
  const toleransiSentuh = 0.85;
  while (antrean.length > 0) {
    const aktif = antrean.shift();
    const boxA = new THREE.Box3()
      .setFromObject(aktif)
      .expandByScalar(toleransiSentuh);
    kandidatBlok.forEach(calon => {
      if (!terhubung.includes(calon)) {
        const boxB = new THREE.Box3().setFromObject(calon);
        if (boxA.intersectsBox(boxB)) {
          terhubung.push(calon);
          antrean.push(calon);
        }
      }
    });
  }
  return terhubung;
}

function lepasSemuaHarpoon() {
  kaitHarpoonAktif.forEach(k => {
    if (k.garis) {
      scene.remove(k.garis);
      k.garis.geometry.dispose();
      k.garis.material.dispose();
    }
  });
  kaitHarpoonAktif = [];
}

function launchRakitan() {
  if (daftarRakitan.length > 0) {
    kembalikanRakitanKePlot();
    return;
  }
  if (typeof rekamSnapshotEditMode === "function") rekamSnapshotEditMode();

  const kandidatDinamis = semuaObjekKota.filter(m => !m.userData.anchored);
  if (kandidatDinamis.length === 0) {
    return alert("Tidak ada blok Un-Anchored!");
  }

  const semuaKursi = kandidatDinamis.filter(
    m => m.userData.jenis === "car_seat" || m.userData.jenis === "pilot_seat"
  );
  if (semuaKursi.length === 0) {
    return alert("Pasang minimal 1 Car Seat atau Pilot Seat (Un-Anchored)!");
  }

  const blokSudahDipakai = new Set();
  daftarRakitan = [];

  semuaKursi.forEach(kursiAwal => {
    if (blokSudahDipakai.has(kursiAwal)) return;

    const sisa = kandidatDinamis.filter(m => !blokSudahDipakai.has(m));
    const blokKendaraan = cariBlokMenyambung(kursiAwal, sisa);
    blokKendaraan.forEach(b => blokSudahDipakai.add(b));

    const kursiList = blokKendaraan.filter(
      m => m.userData.jenis === "car_seat" || m.userData.jenis === "pilot_seat"
    );

    let dayaDorong = 0.45;
    let bisaTerbang = kursiList.some(k => k.userData.jenis === "pilot_seat");
    let jumlahJet = 0;
    const daftarMeriam = [], daftarMesinApi = [];
    const daftarMagnet = [], daftarRoda = [], daftarHarpoon = [];

    blokKendaraan.forEach(m => {
      const j = m.userData.jenis;
      if (j === "wheel_std") { dayaDorong += 0.16; daftarRoda.push(m); }
      if (j === "wheel_monster") { dayaDorong += 0.26; daftarRoda.push(m); }
      if (j === "boat_motor") dayaDorong += 0.30;
      if (j === "thruster") { dayaDorong += 0.55; daftarMesinApi.push(m); }
      if (j === "ultra_thruster") {
        dayaDorong += 0.90;
        daftarMesinApi.push(m);
      }
      if (j === "jet_turbine") {
        dayaDorong += 1.25;
        bisaTerbang = true;
        jumlahJet++;
        daftarMesinApi.push(m);
      }
      if (j === "balloon_block") { bisaTerbang = true; jumlahJet++; }
      if (j === "cannon" || j === "big_cannon") daftarMeriam.push(m);
      if (j === "magnet") daftarMagnet.push(m);
      if (j === "harpoon") daftarHarpoon.push(m);
    });

    const grup = new THREE.Group();
    grup.rotation.order = "YXZ";
    grup.position.copy(kursiAwal.position);
    scene.add(grup);

    const bodyPivot = new THREE.Group();
    grup.add(bodyPivot);

    blokKendaraan.forEach(m => {
      const idx = semuaObjekKota.indexOf(m);
      if (idx > -1) semuaObjekKota.splice(idx, 1);
      bodyPivot.attach(m);
    });

    const dataRakitan = {
      id: "veh_" + (daftarRakitan.length + 1),
      grup,
      bodyPivot,
      kursiList,
      kursiSopir: kursiList[0],
      blok: blokKendaraan,
      topSpeed: Math.min(54, 18 + dayaDorong * 13),
      bisaTerbang,
      jumlahJet,
      daftarMeriam,
      daftarMesinApi,
      daftarMagnet,
      daftarRoda,
      daftarHarpoon,
      vel: new THREE.Vector3(),
      yaw: grup.rotation.y,
      steerAngle: 0,
      roll: 0,
      pitch: 0,
      targetY: grup.position.y,
      speedSigned: 0
    };

    kursiList.forEach((k, idx) => {
      k.userData.rakitanRef = dataRakitan;
      k.userData.isSopirSeat = (idx === 0);
    });
    daftarRakitan.push(dataRakitan);
  });

  if (modeDev) {
    modeDev = false;
    const devUi = document.getElementById("dev-ui-container");
    if (devUi) devUi.style.display = "none";
    hapusGhost();
    hapusGagang3D();
    hapusHighlight();
  }

  rakitanAktif = null;
  kursiAktif = null;
  mengemudiRakitan = false;
  adalahSopirRakitan = false;
  magnetAktif = false;
  player.visible = true;

  const st = document.getElementById("status");
  if (st) {
    st.innerText = daftarRakitan.length +
      " kendaraan siap (klik kursi untuk duduk)";
  }
  const btn = document.getElementById("btn-launch-rakitan");
  if (btn) {
    btn.innerText = "Kembalikan ke Plot";
    btn.style.background = "#ff4444";
    btn.style.color = "#fff";
  }
}

function dudukDiKursiRakitan(kursiMesh) {
  const r = kursiMesh && kursiMesh.userData
    ? kursiMesh.userData.rakitanRef
    : null;
  if (!r) return;

  rakitanAktif = r;
  kursiAktif = kursiMesh;
  mengemudiRakitan = true;
  adalahSopirRakitan = !!kursiMesh.userData.isSopirSeat;
  magnetAktif = false;
  r.targetY = r.grup.position.y;

  kursiMesh.getWorldPosition(_vTmpA);
  player.position.set(_vTmpA.x, _vTmpA.y + 0.85, _vTmpA.z);
  player.rotation.y = r.yaw;
  player.visible = true;
  bunyiSynth(adalahSopirRakitan ? 520 : 420, 0.09, "triangle", 0.05);

  const st = document.getElementById("status");
  if (st) {
    if (!adalahSopirRakitan) {
      st.innerText = "PENUMPANG " + r.id.toUpperCase() + " (F turun)";
    } else {
      st.innerText = r.bisaTerbang
        ? "TERBANG " + r.id.toUpperCase() + " (WASD + Space/Z)"
        : "MENGEMUDI " + r.id.toUpperCase() + " (Space=Drift, Shift=Nitro)";
    }
  }
}

function kembalikanRakitanKePlot() {
  lepasSemuaHarpoon();
  daftarRakitan.forEach(r => scene.remove(r.grup));
  daftarRakitan = [];
  rakitanAktif = null;
  kursiAktif = null;
  mengemudiRakitan = false;
  adalahSopirRakitan = false;
  magnetAktif = false;
  nitroEnergi = 100;

  if (typeof pulihkanDariSnapshotEditMode === "function") {
    pulihkanDariSnapshotEditMode();
  }
  player.visible = true;
  player.position.set(0, 1.5, 0);
  const st = document.getElementById("status");
  if (st) st.innerText = "Jalan Kaki";
  const btn = document.getElementById("btn-launch-rakitan");
  if (btn) {
    btn.innerText = "Launch Rakitan";
    btn.style.background = "#00cc88";
    btn.style.color = "#000";
  }
}
const GLOBAL_VARS_KEY = "GTA_GDEV_GLOBAL_VARS_V1";
const LB_PLOT_PREFIX = "GTA_GDEV_LB_PLOT_";
let globalVars = {};
let sceneVars = {};
let extVars = {};
let leaderboardEntries = [];
let _lastLbPlotId = null;
let scopeVarAktif = "scene";
let lastVarsHash = "";

try {
  const rg = localStorage.getItem(GLOBAL_VARS_KEY);
  if (rg) globalVars = JSON.parse(rg);
} catch (e) {}

function getKeyLbPlot() {
  const pid = typeof plotAktifId !== "undefined" && plotAktifId
    ? plotAktifId
    : "default";
  return LB_PLOT_PREFIX + pid;
}

function muatLeaderboardPlot() {
  const pid = typeof plotAktifId !== "undefined"
    ? plotAktifId
    : null;
  _lastLbPlotId = pid;
  try {
    const raw = localStorage.getItem(getKeyLbPlot());
    leaderboardEntries = raw ? JSON.parse(raw) : [];
  } catch (e) {
    leaderboardEntries = [];
  }
}

function simpanLeaderboardList() {
  localStorage.setItem(
    getKeyLbPlot(),
    JSON.stringify(leaderboardEntries)
  );
}

function simpanGlobalVars() {
  localStorage.setItem(
    GLOBAL_VARS_KEY,
    JSON.stringify(globalVars)
  );
}

function adaDiLeaderboard(scope, nama) {
  return leaderboardEntries.some(
    x => x.scope === scope && x.nama === nama
  );
}

function tambahKeLeaderboardManual(scope, nama, labelCustom) {
  const nm = String(nama || "").trim();
  if (!nm) return alert("Nama variabel leaderboard wajib diisi!");
  const sc = scope === "global" ? "global" : "scene";
  const lbl = String(labelCustom || "").trim() || nm;
  const ada = leaderboardEntries.find(
    x => x.scope === sc && x.nama === nm
  );
  if (ada) {
    ada.label = lbl;
  } else {
    leaderboardEntries.push({ scope: sc, nama: nm, label: lbl });
  }
  simpanLeaderboardList();
  renderVarManagerUI();
  updateLeaderboardUI(true);
}

function toggleLeaderboardVar(scope, nama) {
  if (adaDiLeaderboard(scope, nama)) {
    leaderboardEntries = leaderboardEntries.filter(
      x => !(x.scope === scope && x.nama === nama)
    );
    simpanLeaderboardList();
    renderVarManagerUI();
    updateLeaderboardUI(true);
    return;
  }
  const lbl = prompt("Label tampilan di leaderboard:", nama);
  if (lbl === null) return;
  tambahKeLeaderboardManual(scope, nama, lbl);
}

function inputLeaderboardDariForm() {
  const scEl = document.getElementById("lb-in-scope");
  const nmEl = document.getElementById("lb-in-nama");
  const lbEl = document.getElementById("lb-in-label");
  if (!nmEl) return;
  tambahKeLeaderboardManual(
    scEl ? scEl.value : "scene",
    nmEl.value,
    lbEl ? lbEl.value : ""
  );
  nmEl.value = "";
  if (lbEl) lbEl.value = "";
}

function pastikanFormInputLeaderboard() {
  const list = document.getElementById("var-list-container");
  if (!list || document.getElementById("lb-manual-box")) return;
  const box = document.createElement("div");
  box.id = "lb-manual-box";
  box.style.cssText = [
    "margin-top:8px;padding:8px;border-radius:8px;",
    "background:#0f172a;border:1px solid #38bdf855;",
    "display:grid;gap:5px;font-size:0.8em;"
  ].join("");
  box.innerHTML = [
    "<b style='color:#38bdf8;'>Input Leaderboard (Per-Plot)</b>",
    "<select id='lb-in-scope' style='margin:0;'>",
    "<option value='scene'>Scene Vars</option>",
    "<option value='global'>Global Vars</option></select>",
    "<input type='text' id='lb-in-nama'",
    " placeholder='Nama variabel (misal: Koin)'",
    " style='margin:0;'>",
    "<input type='text' id='lb-in-label'",
    " placeholder='Label kustom (misal: Gold)'",
    " style='margin:0;'>",
    "<button class='btn-hijau'",
    " onclick='inputLeaderboardDariForm()'",
    " style='margin:0;'>+ Masukkan ke Leaderboard</button>"
  ].join("");
  list.parentNode.insertBefore(box, list);
}
function bukaVarModal() {
  muatLeaderboardPlot();
  pastikanFormInputLeaderboard();
  const tab = document.getElementById("tab-scope-" + scopeVarAktif);
  pilihScopeVariabel(scopeVarAktif, tab);
  document.getElementById("var-modal").style.display = "flex";
}

function tutupVarModal() {
  document.getElementById("var-modal").style.display = "none";
}

function pilihScopeVariabel(scope, btnEl) {
  scopeVarAktif = scope;
  document.querySelectorAll("#var-modal .shop-tab")
    .forEach(b => b.classList.remove("aktif"));
  if (btnEl) btnEl.classList.add("aktif");
  const adaObj = typeof objekTerpilih !== "undefined" &&
    objekTerpilih;
  const namaObj = adaObj
    ? (objekTerpilih.userData.namaCustom ||
      objekTerpilih.userData.jenis)
    : "Pilih objek dulu!";
  const info = {
    scene: '<b>Scene Vars</b>: <b>sceneVars["Nama"]</b>',
    global: '<b>Global Vars</b>: <b>globalVars["Nama"]</b>',
    object: "<b>Object Vars</b> (" + namaObj +
      '): <b>objVars["Nama"]</b>',
    ext: '<b>Extension Vars</b>: <b>extVars["Nama"]</b>'
  };
  document.getElementById("var-scope-info").innerHTML =
    info[scope] || "";
  renderVarManagerUI();
}

function ubahTipeInputVariabel() {
  const tipe = document.getElementById("input-var-tipe").value;
  const wadah = document.getElementById("wadah-nilai-var");
  if (tipe === "boolean") {
    wadah.innerHTML = [
      "<select id='input-var-nilai' style='margin:0;'>",
      "<option value='true'>True</option>",
      "<option value='false'>False</option></select>"
    ].join("");
  } else if (tipe === "number") {
    wadah.innerHTML =
      "<input type='number' id='input-var-nilai' value='0'" +
      " style='margin:0;'>";
  } else if (tipe === "array") {
    wadah.innerHTML =
      "<input type='text' id='input-var-nilai'" +
      " value='[\"A\",\"B\"]' style='margin:0;'>";
  } else if (tipe === "structure") {
    wadah.innerHTML =
      "<input type='text' id='input-var-nilai'" +
      " value='{\"HP\":100}' style='margin:0;'>";
  } else {
    wadah.innerHTML =
      "<input type='text' id='input-var-nilai'" +
      " placeholder='Teks...' style='margin:0;'>";
  }
}

function getTargetStoreVar() {
  if (scopeVarAktif === "global") return globalVars;
  if (scopeVarAktif === "ext") return extVars;
  if (scopeVarAktif === "object") {
    if (typeof objekTerpilih === "undefined" || !objekTerpilih) {
      return null;
    }
    if (!objekTerpilih.userData.objVars) {
      objekTerpilih.userData.objVars = {};
    }
    return objekTerpilih.userData.objVars;
  }
  return sceneVars;
}

function tambahVariabelBaru() {
  const store = getTargetStoreVar();
  if (!store) return alert("Klik kanan 1 objek dulu di Edit Mode!");
  const nama = document.getElementById("input-var-nama").value.trim();
  const tipe = document.getElementById("input-var-tipe").value;
  const rawVal = document.getElementById("input-var-nilai").value;
  if (!nama) return alert("Nama variabel tidak boleh kosong!");

  let val;
  try {
    if (tipe === "number") val = parseFloat(rawVal) || 0;
    else if (tipe === "boolean") val = (rawVal === "true");
    else if (tipe === "array") {
      val = JSON.parse(rawVal);
      if (!Array.isArray(val)) throw new Error();
    } else if (tipe === "structure") {
      val = JSON.parse(rawVal);
      if (typeof val !== "object" || Array.isArray(val)) {
        throw new Error();
      }
    } else val = String(rawVal);
  } catch (e) {
    return alert("Format JSON Array/Structure tidak valid!");
  }

  store[nama] = val;
  if (scopeVarAktif === "global") simpanGlobalVars();
  document.getElementById("input-var-nama").value = "";
  renderVarManagerUI();
  updateLeaderboardUI(true);
}

function hapusVariabel(nama) {
  const store = getTargetStoreVar();
  if (!store) return;
  delete store[nama];
  leaderboardEntries = leaderboardEntries.filter(
    x => !(x.scope === scopeVarAktif && x.nama === nama)
  );
  simpanLeaderboardList();
  if (scopeVarAktif === "global") simpanGlobalVars();
  renderVarManagerUI();
  updateLeaderboardUI(true);
}

function renderVarManagerUI() {
  const list = document.getElementById("var-list-container");
  if (!list) return;
  const store = getTargetStoreVar();
  if (!store) {
    list.innerHTML =
      "<div style='color:#f87171;'>Pilih objek dulu.</div>";
    return;
  }
  const keysVar = Object.keys(store);
  if (keysVar.length === 0) {
    list.innerHTML =
      "<div style='color:#94a3b8;'>Belum ada variabel.</div>";
    return;
  }
  const prefix = scopeVarAktif === "global"
    ? "globalVars"
    : (scopeVarAktif === "object"
      ? "objVars"
      : (scopeVarAktif === "ext" ? "extVars" : "sceneVars"));
  const bisaBoard = scopeVarAktif === "global" ||
    scopeVarAktif === "scene";

  list.innerHTML = keysVar.map(k => {
    const v = store[k];
    const tipe = Array.isArray(v) ? "Array" : typeof v;
    const tampil = typeof v === "object"
      ? JSON.stringify(v)
      : String(v);
    const aktif = adaDiLeaderboard(scopeVarAktif, k);
    const labelBtn = aktif ? "Lepas LB" : "+ LB";
    const btnBoard = bisaBoard
      ? `<button onclick="toggleLeaderboardVar('${scopeVarAktif}','${k}')"` +
        " style='width:auto;margin:0;padding:3px 7px;'>" +
        labelBtn + "</button>"
      : "";
    return [
      "<div style='display:flex;justify-content:space-between;",
      "gap:5px;align-items:center;background:#1e293b;",
      "padding:7px 10px;border-radius:8px;'>",
      `<span><small>[${tipe}]</small> `,
      `<b>${prefix}["${k}"]</b> = ${tampil}</span>`,
      "<div style='display:flex;gap:4px;'>",
      btnBoard,
      `<button class='btn-merah' onclick="hapusVariabel('${k}')"`,
      " style='width:auto;margin:0;padding:3px 8px;'>X</button>",
      "</div></div>"
    ].join("");
  }).join("");
}

function updateLeaderboardUI(paksa = false) {
  const pid = typeof plotAktifId !== "undefined"
    ? plotAktifId
    : null;
  if (pid !== _lastLbPlotId) {
    muatLeaderboardPlot();
    paksa = true;
  }

  const panel = document.getElementById("leaderboard-panel");
  const list = document.getElementById("leaderboard-list");
  if (!panel || !list) return;

  const tampilList = leaderboardEntries.filter(item => {
    const src = item.scope === "global" ? globalVars : sceneVars;
    return src && src[item.nama] !== undefined;
  });

  if (tampilList.length === 0 || modeDev) {
    panel.style.display = "none";
    return;
  }

  panel.style.display = "block";
  const snapshot = tampilList.map(item => {
    const src = item.scope === "global" ? globalVars : sceneVars;
    return [item.scope, item.label || item.nama, src[item.nama]];
  });
  const hash = JSON.stringify(snapshot);
  if (!paksa && hash === lastVarsHash) return;
  lastVarsHash = hash;

  const fmt = (v) => typeof v === "boolean"
    ? (v ? "True" : "False")
    : (typeof v === "object" ? JSON.stringify(v) : v);
  list.innerHTML = snapshot.map(([sc, lbl, val]) => {
    const tag = sc === "global" ? "[G]" : "[S]";
    return `<div>${tag} ${lbl}: <b>${fmt(val)}</b></div>`;
  }).join("");
}

muatLeaderboardPlot();
let tombol3DAktif = false;
let statusTombolNama = {};
let statusSaklarNama = {};

const PRESET_SCRIPTS = {
  putar:
    'if (saklar["Saklar1"] || tombol["Tombol1"]) ' +
    "obj.rotation.y += 0.08;",
  tombol: [
    'if (saklar["Saklar1"] || tombol["Tombol1"]) {',
    "  if (obj.position.y < 10) obj.position.y += 0.12;",
    "} else {",
    "  if (obj.position.y > 2) obj.position.y -= 0.12;",
    "}"
  ].join("\n"),
  koin: [
    "if (sentuhPemain && obj.visible) {",
    "  obj.visible = false;",
    '  globalVars["Koin"] = (globalVars["Koin"] || 0) + 10;',
    "  simpanGlobalVars();",
    '  bunyiSynth(880, 0.2, "sine");',
    "}"
  ].join("\n"),
  bool_kunci: [
    "if (sentuhPemain) {",
    '  sceneVars["PunyaKunci"] = true;',
    "  obj.visible = false;",
    "}"
  ].join("\n"),
  obj_hp: [
    'if (objVars["HP"] === undefined) objVars["HP"] = 100;',
    'if (sentuhPemain) objVars["HP"] -= 1;',
    'if (objVars["HP"] <= 0) { ledak(); obj.visible = false; }'
  ].join("\n"),
  ranjau: [
    'const aktif = sentuhPemain || tombol["Tombol1"] ||',
    '  saklar["Saklar1"];',
    "if (aktif && !obj.userData.sudahMeledak) {",
    "  obj.userData.sudahMeledak = true;",
    "  ledak();",
    "  obj.visible = false;",
    "}"
  ].join("\n")
};

function bukaScriptEditor() {
  const kosong = typeof objekTerpilihList === "undefined" ||
    objekTerpilihList.length === 0;
  if (kosong) {
    return alert("Pilih minimal 1 objek dulu di Edit Mode!");
  }
  document.getElementById("script-target-nama").innerText =
    objekTerpilihList.length + " Objek";
  document.getElementById("input-kode-script").value =
    objekTerpilihList[0].userData.customScript || "";
  document.getElementById("script-error-msg").innerText = "";
  document.getElementById("script-modal").style.display = "flex";
}

function tutupScriptEditor() {
  document.getElementById("script-modal").style.display = "none";
}

function pakaiPresetScript(nama) {
  document.getElementById("input-kode-script").value =
    PRESET_SCRIPTS[nama] || "";
}

function kompilasiScriptObjek(kode) {
  return new Function(
    "obj", "globalVars", "sceneVars", "objVars", "localVars",
    "extVars", "vars", "player", "waktu", "sentuhPemain",
    "tombol", "saklar", "cari", "keys", "ledak", kode
  );
}

function simpanScriptKeObjek() {
  const inp = document.getElementById("input-kode-script");
  const kode = inp.value.trim();
  const errEl = document.getElementById("script-error-msg");
  try {
    const fnTest = kode ? kompilasiScriptObjek(kode) : null;
    objekTerpilihList.forEach(m => {
      m.userData.customScript = kode;
      m.userData.compiledScript = fnTest;
      m.userData.scriptErrorLogged = false;
      m.userData.sudahMeledak = false;
      m.userData.asalY = m.position.y;
      m.visible = true;
    });
    if (typeof renderOutlinerUI === "function") {
      renderOutlinerUI();
    }
    if (typeof rekamSnapshotEditMode === "function") {
      rekamSnapshotEditMode();
    }
    tutupScriptEditor();
  } catch (err) {
    errEl.innerText = "Syntax Error: " + err.message;
  }
}

function hapusScriptObjek() {
  objekTerpilihList.forEach(m => {
    m.userData.customScript = "";
    m.userData.compiledScript = null;
  });
  document.getElementById("input-kode-script").value = "";
  if (typeof renderOutlinerUI === "function") {
    renderOutlinerUI();
  }
  tutupScriptEditor();
}

function cariObjekBerdasarkanNama(nama) {
  return semuaObjekKota.find(
    m => (m.userData.namaCustom || m.userData.jenis) === nama
  ) || null;
}
function jalankanSemuaScriptObjek() {
  updateLeaderboardUI();
  if (modeDev) return;
  const waktu = performance.now() * 0.001;
  tombol3DAktif = false;
  statusTombolNama = {};
  statusSaklarNama = {};

  semuaObjekKota.forEach(o => {
    const namaObj = o.userData.namaCustom || o.userData.jenis;
    const ind = o.userData.partIndikator;
    if (o.userData.jenis === "switch_btn") {
      const dXZ = Math.hypot(
        player.position.x - o.position.x,
        player.position.z - o.position.z
      );
      const dY = Math.abs(player.position.y - o.position.y);
      if (dXZ < 1.8 && dY < 2.5) {
        tombol3DAktif = true;
        statusTombolNama[namaObj] = true;
        if (ind) {
          ind.material.color.setHex(0x00ff66);
          ind.material.emissive.setHex(0x00aa44);
          ind.position.y = 0.18;
        }
      } else if (ind) {
        ind.material.color.setHex(0xff2244);
        ind.material.emissive.setHex(0x440000);
        ind.position.y = 0.3;
      }
    } else if (o.userData.jenis === "toggle_lever") {
      if (o.userData.leverOn) {
        tombol3DAktif = true;
        statusSaklarNama[namaObj] = true;
        if (ind) {
          ind.material.color.setHex(0x00ff66);
          ind.material.emissive.setHex(0x00aa44);
          ind.rotation.x = 0.45;
        }
      } else if (ind) {
        ind.material.color.setHex(0xf59e0b);
        ind.material.emissive.setHex(0x331100);
        ind.rotation.x = -0.45;
      }
    }
  });

  semuaObjekKota.forEach(obj => {
    const j = obj.userData.jenis;
    const trg = (obj.userData.triggerBy || "").trim();
    const dayaNyala = trg
      ? !!(statusSaklarNama[trg] || statusTombolNama[trg])
      : false;
    const jarakDatar = Math.hypot(
      player.position.x - obj.position.x,
      player.position.z - obj.position.z
    );
    const dekatPemain = jarakDatar < 2.2 &&
      Math.abs(player.position.y - obj.position.y) < 2.8;

    if (j === "spinner_motor" && dayaNyala) {
      obj.rotation.y += 0.05;
      const boxSpin = new THREE.Box3()
        .setFromObject(obj)
        .expandByScalar(0.5);
      semuaObjekKota.forEach(lain => {
        if (lain !== obj && !lain.userData.anchored) {
          const boxLain = new THREE.Box3().setFromObject(lain);
          if (boxSpin.intersectsBox(boxLain)) {
            const dx = lain.position.x - obj.position.x;
            const dz = lain.position.z - obj.position.z;
            const c = Math.cos(0.05);
            const s = Math.sin(0.05);
            lain.position.x = obj.position.x + (dx * c - dz * s);
            lain.position.z = obj.position.z + (dx * s + dz * c);
            lain.rotation.y += 0.05;
          }
        }
      });
    } else if (j === "auto_door") {
      obj.userData.anchored = true;
      if (obj.userData.asalY === undefined) {
        obj.userData.asalY = obj.position.y;
      }
      const targetY = dayaNyala
        ? obj.userData.asalY + 5.2
        : obj.userData.asalY;
      obj.position.y += (targetY - obj.position.y) * 0.12;
    } else if (j === "wind_fan" && dayaNyala) {
      obj.rotation.y += 0.25;
      const diAtas = player.position.y >= obj.position.y &&
        player.position.y < obj.position.y + 18;
      if (jarakDatar < 2.4 && diAtas) {
        velY = 0.25;
        diTanah = false;
      }
    } else if (j === "spotlight_block" && obj.userData.partIndikator) {
      obj.userData.partIndikator.material.color.setHex(
        dayaNyala ? 0xfef08a : 0x475569
      );
      obj.userData.partIndikator.material.emissive.setHex(
        dayaNyala ? 0xfacc15 : 0x000000
      );
    } else if (
      j === "tnt_barrel" &&
      dayaNyala &&
      !obj.userData.sudahMeledak
    ) {
      obj.userData.sudahMeledak = true;
      buatLedakan(obj.position, 14);
      obj.visible = false;
    } else if (j === "jump_pad" && dekatPemain) {
      velY = 0.72;
      diTanah = false;
      bunyiSynth(560, 0.2, "sine");
    } else if (j === "speed_pad" && dekatPemain) {
      const maju = new THREE.Vector3(
        -Math.sin(obj.rotation.y),
        0,
        -Math.cos(obj.rotation.y)
      );
      player.position.addScaledVector(maju, 0.75);
    } else if (
      j === "spike_trap" &&
      dekatPemain &&
      !obj.userData.cdHit
    ) {
      obj.userData.cdHit = 30;
      hpPemain = Math.max(0, hpPemain - 15);
      const hpEl = document.getElementById("hp-val");
      if (hpEl) hpEl.innerText = hpPemain;
      bunyiSynth(120, 0.2, "sawtooth");
    } else if (j === "checkpoint" && dekatPemain) {
      titikCheckpointAktif = obj.position.clone();
      titikCheckpointAktif.y += 1.6;
      obj.material.color.setHex(0x22c55e);
      bunyiSynth(740, 0.14, "sine");
    } else if (j === "lava_block" && dekatPemain) {
      if (titikCheckpointAktif) {
        player.position.copy(titikCheckpointAktif);
      } else {
        player.position.set(0, 1.5, 0);
      }
      velY = 0;
      bunyiSynth(150, 0.22, "sawtooth");
    } else if (
      j === "treasure_chest" &&
      dekatPemain &&
      obj.visible
    ) {
      obj.visible = false;
      totalUang += 500;
      if (typeof simpanUangKeBrowser === "function") {
        simpanUangKeBrowser();
      }
      bunyiSynth(880, 0.3, "sine");
    }
    if (obj.userData.cdHit > 0) obj.userData.cdHit--;

    if (obj.userData.customScript && !obj.userData.compiledScript) {
      try {
        obj.userData.compiledScript = kompilasiScriptObjek(
          obj.userData.customScript
        );
      } catch (e) {
        obj.userData.customScript = "";
      }
    }
    if (obj.userData.compiledScript) {
      if (!obj.userData.objVars) obj.userData.objVars = {};
      const localVars = {};
      const box = new THREE.Box3()
        .setFromObject(obj)
        .expandByScalar(0.6);
      const sentuhPemain = box.containsPoint(player.position);
      const ledak = () => buatLedakan(obj.position, 10);
      try {
        obj.userData.compiledScript(
          obj, globalVars, sceneVars, obj.userData.objVars,
          localVars, extVars, sceneVars, player, waktu,
          sentuhPemain, statusTombolNama, statusSaklarNama,
          cariObjekBerdasarkanNama, keys, ledak
        );
      } catch (err) {
        if (!obj.userData.scriptErrorLogged) {
          obj.userData.scriptErrorLogged = true;
          console.warn("Object Script Error:", err);
        }
      }
    }
  });
}
function tembakMeriamRakitan() {
  if (!rakitanAktif || !mengemudiRakitan) return;
  if (!adalahSopirRakitan) return;
  if (rakitanAktif.daftarMeriam.length === 0) return;

  rakitanAktif.daftarMeriam.forEach(meriam => {
    meriam.getWorldPosition(_vTmpA);
    const arah = new THREE.Vector3(0, 0, -1)
      .applyQuaternion(rakitanAktif.grup.quaternion)
      .normalize();
    const besar = meriam.userData.jenis === "big_cannon";
    const rad = besar ? 0.55 : 0.32;
    const bola = new THREE.Mesh(
      new THREE.SphereGeometry(rad, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xff5500 })
    );
    bola.position.copy(_vTmpA).addScaledVector(arah, 1.8);
    scene.add(bola);
    daftarPeluru.push({
      mesh: bola,
      dir: arah,
      umur: 80,
      besar
    });
  });
  bunyiSynth(140, 0.25, "sawtooth", 0.09);
}

function toggleHarpoonRakitan() {
  if (!rakitanAktif || !mengemudiRakitan) return;
  if (!adalahSopirRakitan) return;
  const listHp = rakitanAktif.daftarHarpoon || [];
  if (listHp.length === 0) return;

  if (kaitHarpoonAktif.length > 0) {
    lepasSemuaHarpoon();
    bunyiSynth(260, 0.12, "triangle", 0.06);
    return;
  }

  const arah = new THREE.Vector3(0, 0, -1)
    .applyQuaternion(rakitanAktif.grup.quaternion)
    .normalize();
  const rayH = new THREE.Raycaster();

  listHp.forEach(hp => {
    const asal = new THREE.Vector3();
    hp.getWorldPosition(asal);
    rayH.set(asal, arah);
    rayH.far = 55;
    const kena = rayH.intersectObjects(semuaObjekKota, false);
    if (kena.length === 0) return;

    const target = kena[0].object;
    const pts = [asal.clone(), target.position.clone()];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: 0xfbbf24 });
    const garis = new THREE.Line(geo, mat);
    scene.add(garis);

    kaitHarpoonAktif.push({
      rakitan: rakitanAktif,
      harpoon: hp,
      target,
      garis
    });
  });

  if (kaitHarpoonAktif.length > 0) {
    bunyiSynth(640, 0.16, "sawtooth", 0.07);
  }
}

function updateHarpoonAktif(dt) {
  for (let i = kaitHarpoonAktif.length - 1; i >= 0; i--) {
    const k = kaitHarpoonAktif[i];
    const valid = k.target &&
      k.target.parent &&
      daftarRakitan.includes(k.rakitan);
    if (!valid) {
      if (k.garis) scene.remove(k.garis);
      kaitHarpoonAktif.splice(i, 1);
      continue;
    }

    const asal = new THREE.Vector3();
    k.harpoon.getWorldPosition(asal);
    const tujuan = k.target.position;
    const selisih = tujuan.clone().sub(asal);
    const jarak = selisih.length();

    if (jarak < 2.2 || jarak > 75) {
      scene.remove(k.garis);
      kaitHarpoonAktif.splice(i, 1);
      continue;
    }

    const dir = selisih.divideScalar(jarak);
    const tarikBlok = modeHarpoonTarik === "blok" &&
      !k.target.userData.anchored;
    if (tarikBlok) {
      k.target.position.addScaledVector(dir, -22 * dt);
      k.target.userData.velY = 0;
    } else {
      k.rakitan.vel.addScaledVector(dir, 28 * dt);
    }

    const pos = k.garis.geometry.attributes.position;
    pos.setXYZ(0, asal.x, asal.y, asal.z);
    pos.setXYZ(1, tujuan.x, tujuan.y, tujuan.z);
    pos.needsUpdate = true;
  }
}
window.addEventListener("keydown", (e) => {
  const tag = document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.code === "Space" && mengemudiRakitan) {
    e.preventDefault();
  }

  const sopir = mengemudiRakitan && adalahSopirRakitan;
  if (e.code === "KeyG" && sopir) {
    tembakMeriamRakitan();
  }
  if (e.code === "KeyH" && sopir) {
    toggleHarpoonRakitan();
  }
  if (e.code === "KeyB" && sopir) {
    modeHarpoonTarik = modeHarpoonTarik === "blok"
      ? "kendaraan"
      : "blok";
    const st = document.getElementById("status");
    if (st) st.innerText = "Harpoon: " + modeHarpoonTarik;
  }
  const adaMagnet = sopir &&
    rakitanAktif &&
    rakitanAktif.daftarMagnet.length > 0;
  if (e.code === "KeyM" && adaMagnet) {
    magnetAktif = !magnetAktif;
    const st = document.getElementById("status");
    if (st) {
      st.innerText = magnetAktif
        ? "MAGNET AKTIF"
        : "Magnet Mati";
    }
  }
  if (e.code === "KeyF" && mengemudiRakitan && !modeDev) {
    const keluar = player.position.clone()
      .add(new THREE.Vector3(2.5, 0.5, 0));
    mengemudiRakitan = false;
    adalahSopirRakitan = false;
    kursiAktif = null;
    rakitanAktif = null;
    magnetAktif = false;
    player.visible = true;
    player.position.copy(keluar);
    const st = document.getElementById("status");
    if (st) {
      st.innerText = daftarRakitan.length +
        " kendaraan siap (klik kursi)";
    }
  }

  if (!modeDev && !mengemudiRakitan) {
    if (e.code === "KeyH" && diDalamMobil) {
      bunyiSynth(320, 0.3, "sawtooth");
    }
    if (e.code === "KeyL" && diDalamMobil) {
      lampuNyala = !lampuNyala;
      lampuMobil.intensity = lampuNyala ? 2.5 : 0;
    }
    if (e.code === "KeyR" && diDalamMobil) gantiRadio();
    if (e.code === "KeyJ") {
      jetpackAktif = !jetpackAktif;
      const st = document.getElementById("status");
      if (st) {
        st.innerText = jetpackAktif
          ? "JETPACK AKTIF"
          : "Jalan Kaki";
      }
    }
    if (e.key.length === 1) {
      const gabung = cheatBuffer + e.key.toUpperCase();
      cheatBuffer = gabung.slice(-10);
      if (cheatBuffer.endsWith("HESOYAM")) {
        hpPemain = 100;
        totalUang += 250000;
        const hpEl = document.getElementById("hp-val");
        if (hpEl) hpEl.innerText = hpPemain;
        if (typeof simpanUangKeBrowser === "function") {
          simpanUangKeBrowser();
        }
        bunyiSynth(880, 0.3, "sine");
      }
    }
  }
});

const mapCanvas = document.getElementById("minimap");
const mapCtx = mapCanvas
  ? mapCanvas.getContext("2d")
  : null;

function gambarMinimap() {
  if (!mapCtx) return;
  mapCtx.clearRect(0, 0, 140, 140);
  const pusat = 70;
  const skala = 0.6;
  const ref = rakitanAktif
    ? rakitanAktif.grup.position
    : player.position;
  semuaObjekKota.forEach(o => {
    const dx = (o.position.x - ref.x) * skala;
    const dz = (o.position.z - ref.z) * skala;
    if (Math.abs(dx) < 70 && Math.abs(dz) < 70) {
      mapCtx.fillStyle = "#888";
      mapCtx.fillRect(pusat + dx - 2, pusat + dz - 2, 4, 4);
    }
  });
  daftarRakitan.forEach(r => {
    const dx = (r.grup.position.x - ref.x) * skala;
    const dz = (r.grup.position.z - ref.z) * skala;
    if (Math.abs(dx) < 70 && Math.abs(dz) < 70) {
      const aktif = r === rakitanAktif;
      mapCtx.fillStyle = aktif ? "#38bdf8" : "#facc15";
      mapCtx.fillRect(pusat + dx - 3, pusat + dz - 3, 6, 6);
    }
  });
  mapCtx.fillStyle = "#00ffcc";
  mapCtx.beginPath();
  mapCtx.arc(pusat, pusat, 4, 0, Math.PI * 2);
  mapCtx.fill();
}

function updateFisikaKendaraanSmooth(r, kontrol, dt) {
  const gas = kontrol
    ? ((keys["KeyW"] ? 1 : 0) - (keys["KeyS"] ? 1 : 0))
    : 0;
  const setir = kontrol
    ? ((keys["KeyA"] ? 1 : 0) - (keys["KeyD"] ? 1 : 0))
    : 0;
  const drift = kontrol && !r.bisaTerbang && !!keys["Space"];
  const pakaiNitro = kontrol &&
    !r.bisaTerbang &&
    gas > 0 &&
    !!keys["ShiftLeft"] &&
    nitroEnergi > 2;

  if (pakaiNitro) {
    nitroEnergi = Math.max(0, nitroEnergi - 28 * dt);
  } else {
    nitroEnergi = Math.min(100, nitroEnergi + 14 * dt);
  }

  r.steerAngle = damp(r.steerAngle, setir, drift ? 8 : 6, dt);

  const fwd = _vTmpB.set(-Math.sin(r.yaw), 0, -Math.cos(r.yaw));
  const rgt = _vTmpC.set(Math.cos(r.yaw), 0, -Math.sin(r.yaw));
  let fwdSpd = r.vel.dot(fwd);
  let latSpd = r.vel.dot(rgt);

  if (gas !== 0) {
    const baseAcc = gas > 0 ? 18 : 15;
    const accel = baseAcc * (pakaiNitro ? 1.65 : 1);
    const maxAtas = r.topSpeed * (pakaiNitro ? 1.3 : 1);
    fwdSpd += gas * accel * dt;
    fwdSpd = Math.max(-r.topSpeed * 0.45, Math.min(maxAtas, fwdSpd));
  } else {
    fwdSpd = damp(fwdSpd, 0, 2.2, dt);
  }

  latSpd = damp(latSpd, 0, drift ? 1.8 : 9.5, dt);

  const faktor = r.bisaTerbang
    ? 1
    : Math.min(1, Math.abs(fwdSpd) / 4.5);
  const mundur = fwdSpd < -0.5 ? -1 : 1;
  const belok = (drift ? 2.85 : 2.15) * faktor * mundur;
  r.yaw += r.steerAngle * belok * dt;

  const fx = -Math.sin(r.yaw);
  const fz = -Math.cos(r.yaw);
  const rx = Math.cos(r.yaw);
  const rz = -Math.sin(r.yaw);
  r.vel.x = fx * fwdSpd + rx * latSpd;
  r.vel.z = fz * fwdSpd + rz * latSpd;
  r.grup.position.x += r.vel.x * dt;
  r.grup.position.z += r.vel.z * dt;
  r.grup.rotation.y = r.yaw;

  if (r.bisaTerbang) {
    if (kontrol) {
      if (keys["Space"] || keys["KeyQ"]) r.targetY += 16 * dt;
      if (keys["KeyZ"] || keys["ShiftLeft"]) {
        r.targetY = Math.max(1.2, r.targetY - 16 * dt);
      }
      if (r.jumlahJet > 0 && gas > 0 && Math.abs(fwdSpd) > 10) {
        r.targetY += 4 * dt;
      }
    }
    r.grup.position.y = damp(r.grup.position.y, r.targetY, 7, dt);
  } else {
    const yTanah = cariTinggiLantai(
      r.grup.position.x,
      r.grup.position.y + 1,
      r.grup.position.z,
      1.5
    );
    r.grup.position.y = damp(r.grup.position.y, yTanah, 14, dt);
  }

  const rasio = Math.min(1, Math.abs(fwdSpd) / 14);
  const tRoll = -r.steerAngle * rasio * (drift ? 0.14 : 0.08);
  const tPitch = gas * (pakaiNitro ? 0.075 : 0.045);
  r.roll = damp(r.roll, tRoll, 9, dt);
  r.pitch = damp(r.pitch, tPitch, 8, dt);
  r.bodyPivot.rotation.z = r.roll;
  r.bodyPivot.rotation.x = r.pitch;
  r.speedSigned = fwdSpd;

  r.daftarRoda.forEach(roda => {
    roda.rotation.x -= fwdSpd * dt * 1.4;
  });

  const peluang = pakaiNitro ? 0.95 : 0.65;
  if (kontrol && gas > 0 && Math.random() < peluang) {
    r.daftarMesinApi.forEach(mesin => {
      mesin.getWorldPosition(_vTmpA);
      const isJet = mesin.userData.jenis === "jet_turbine";
      const warna = pakaiNitro || isJet ? 0x00ffff : 0xff6600;
      const api = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.42, 0.42),
        new THREE.MeshBasicMaterial({ color: warna })
      );
      api.position.set(
        _vTmpA.x - fx * 1.5,
        _vTmpA.y,
        _vTmpA.z - fz * 1.5
      );
      scene.add(api);
      daftarApiJet.push({ mesh: api, life: 10 });
    });
  }
}
function loopGtaFeatures() {
  requestAnimationFrame(loopGtaFeatures);
  const now = performance.now();
  const selisihDt = (now - _lastFrameGtaMs) / 1000;
  const dt = Math.min(0.05, Math.max(0.001, selisihDt));
  _lastFrameGtaMs = now;

  if (cooldownPortal > 0) cooldownPortal--;
  jalankanSemuaScriptObjek();
  updateHarpoonAktif(dt);

  const diMobil = typeof diDalamMobil !== "undefined" &&
    diDalamMobil;
  if (diMobil && typeof mobil !== "undefined") {
    player.position.copy(mobil.position);
  }

  const daftarPortal = semuaObjekKota.filter(
    m => m.userData.jenis === "portal"
  );
  if (daftarPortal.length >= 2 && cooldownPortal === 0) {
    const subjek = rakitanAktif ? rakitanAktif.grup : player;
    for (let i = 0; i < daftarPortal.length; i++) {
      const d = subjek.position.distanceTo(
        daftarPortal[i].position
      );
      if (d < 2.8) {
        const tujuan = daftarPortal[(i + 1) % daftarPortal.length];
        subjek.position.set(
          tujuan.position.x + 3,
          tujuan.position.y + 1,
          tujuan.position.z
        );
        if (rakitanAktif) {
          rakitanAktif.targetY = subjek.position.y;
        }
        cooldownPortal = 60;
        bunyiSynth(950, 0.25, "sine");
        break;
      }
    }
  }

  if (!modeDev) {
    const pijakan = typeof grupVisualPlot !== "undefined"
      ? grupVisualPlot.children
      : [];
    const animList = typeof animasiSedangDiputar !== "undefined"
      ? animasiSedangDiputar
      : [];
    semuaObjekKota.forEach(m => {
      const namaM = m.userData.namaCustom || m.userData.jenis;
      const dianim = animList.some(
        p => p.anim &&
          p.anim.targetTipe === "object" &&
          p.anim.targetNama === namaM
      );
      const diam = m.userData.anchored ||
        m.userData.customScript ||
        m.userData.jenis === "auto_door" ||
        dianim;
      if (diam) {
        m.userData.velY = 0;
        return;
      }
      if (m.userData.velX) {
        m.position.x += m.userData.velX;
        m.userData.velX *= 0.9;
      }
      if (m.userData.velZ) {
        m.position.z += m.userData.velZ;
        m.userData.velZ *= 0.9;
      }

      const box = new THREE.Box3().setFromObject(m);
      const halfY = (box.max.y - box.min.y) / 2;
      const asal = new THREE.Vector3(
        m.position.x,
        box.min.y + 0.15,
        m.position.z
      );
      const solid = semuaObjekKota.filter(
        o => o !== m && o.userData.collision
      );
      rayJatuh.set(asal, new THREE.Vector3(0, -1, 0));
      const listCek = [ground, ...pijakan, ...solid];
      const kena = rayJatuh.intersectObjects(listCek);
      const bawah = kena.length > 0
        ? kena[0].point.y + halfY
        : halfY;

      if (m.position.y > bawah + 0.03) {
        m.userData.velY = (m.userData.velY || 0) - 0.02;
        m.position.y += m.userData.velY;
        if (m.position.y <= bawah) {
          m.position.y = bawah;
          m.userData.velY = 0;
        }
      } else {
        m.position.y = bawah;
        m.userData.velY = 0;
      }
    });
  }

  daftarRakitan.forEach(r => {
    const disetir = mengemudiRakitan &&
      r === rakitanAktif &&
      adalahSopirRakitan;
    updateFisikaKendaraanSmooth(r, disetir, dt);
  });

  if (rakitanAktif && mengemudiRakitan) {
    if (kursiAktif) {
      kursiAktif.getWorldPosition(_vTmpA);
      player.position.set(_vTmpA.x, _vTmpA.y + 0.85, _vTmpA.z);
      player.rotation.y = rakitanAktif.yaw;
    } else {
      player.position.copy(rakitanAktif.grup.position);
    }

    if (magnetAktif && adalahSopirRakitan) {
      const posG = rakitanAktif.grup.position;
      semuaObjekKota.forEach(m => {
        const dekat = m.position.distanceTo(posG) < 28;
        if (!m.userData.anchored && dekat) {
          m.position.lerp(posG, 0.06);
          m.userData.velY = 0;
        }
      });
    }

    const putarManual =
      typeof sedangPutarKamera !== "undefined" &&
      sedangPutarKamera;
    if (!putarManual) {
      const selisihYaw = rakitanAktif.yaw - camYaw;
      const diff = Math.atan2(
        Math.sin(selisihYaw),
        Math.cos(selisihYaw)
      );
      camYaw += diff * (1 - Math.exp(-3.8 * dt));
    }

    const bonus = Math.min(
      3.5,
      Math.abs(rakitanAktif.speedSigned) * 0.08
    );
    const jarak = 13.5 + bonus;
    const cosP = Math.cos(camPitch);
    const tx = player.position.x + jarak * Math.sin(camYaw) * cosP;
    const ty = Math.max(
      1.5,
      player.position.y + jarak * Math.sin(camPitch) + 2.8
    );
    const tz = player.position.z + jarak * Math.cos(camYaw) * cosP;
    camera.position.x = damp(camera.position.x, tx, 10, dt);
    camera.position.y = damp(camera.position.y, ty, 10, dt);
    camera.position.z = damp(camera.position.z, tz, 10, dt);
    camera.lookAt(
      player.position.x,
      player.position.y + 1,
      player.position.z
    );

    const spEl = document.getElementById("speedo");
    if (spEl) {
      const kmh = Math.round(
        Math.abs(rakitanAktif.speedSigned) * 3.6
      );
      const nit = Math.round(nitroEnergi);
      spEl.innerText = kmh + " KM/H | N:" + nit + "%";
    }
  }

  for (let i = daftarApiJet.length - 1; i >= 0; i--) {
    const a = daftarApiJet[i];
    a.mesh.scale.multiplyScalar(0.88);
    a.life--;
    if (a.life <= 0) {
      scene.remove(a.mesh);
      daftarApiJet.splice(i, 1);
    }
  }
  for (let i = daftarPeluru.length - 1; i >= 0; i--) {
    const p = daftarPeluru[i];
    p.mesh.position.addScaledVector(p.dir, 1.5);
    p.umur--;
    if (p.umur <= 0) {
      buatLedakan(p.mesh.position, p.besar ? 12 : 7);
      scene.remove(p.mesh);
      daftarPeluru.splice(i, 1);
    }
  }
  for (let i = daftarLedakan.length - 1; i >= 0; i--) {
    const ex = daftarLedakan[i];
    ex.mesh.position.add(ex.vel);
    ex.life--;
    if (ex.life <= 0) {
      scene.remove(ex.mesh);
      daftarLedakan.splice(i, 1);
    }
  }
  if (jetpackAktif && !diDalamMobil && !mengemudiRakitan && !modeDev) {
    if (keys["Space"]) {
      player.position.y += 0.35;
      velY = 0;
    }
    if (keys["KeyZ"]) {
      player.position.y = Math.max(1.1, player.position.y - 0.35);
      velY = 0;
    }
  }
  gambarMinimap();
}
loopGtaFeatures();
// =========================================================
// VEHICLE PHYSICS, SUSPENSION, COLLISION & DAMAGE PRO (1/4)
// =========================================================
(function initVehiclePhysicsProSuite() {
  const rayRoda = new THREE.Raycaster();
  const rayDindingVeh = new THREE.Raycaster();
  const _downVec = new THREE.Vector3(0, -1, 0);
  const _tmpWPos = new THREE.Vector3();

  const _asliLaunch = launchRakitan;
  launchRakitan = function () {
    _asliLaunch();
    if (!daftarRakitan || daftarRakitan.length === 0) return;

    daftarRakitan.forEach(r => {
      r.maxHp = Math.max(100, r.blok.length * 25);
      r.hp = r.maxHp;
      r.rusak = false;
      r.timerRepair = 0;
      r.terrainPitch = 0;
      r.terrainRoll = 0;
      r.punyaBoatMotor = r.blok.some(b => b.userData.jenis === "boat_motor");
      r.punyaSayap = r.blok.some(
        b => b.userData.jenis === "jet_turbine" || b.userData.jenis === "pilot_seat"
      );

      r.rodaDepan = Array.of();
      r.rodaBelakang = Array.of();
      const posKursi = r.kursiSopir ? r.kursiSopir.position : new THREE.Vector3();

      r.daftarRoda.forEach(roda => {
        const radius = roda.userData.jenis === "wheel_monster" ? 1.4 : 0.8;
        roda.userData._wheelRadius = radius;
        roda.userData._baseLocalY = roda.position.y;

        const steerPivot = new THREE.Group();
        steerPivot.position.copy(roda.position);
        r.bodyPivot.add(steerPivot);
        steerPivot.attach(roda);
        roda.position.set(0, 0, 0);
        roda.userData._steerPivot = steerPivot;

        if (steerPivot.position.z < posKursi.z - 0.1) {
          r.rodaDepan.push(roda);
        } else {
          r.rodaBelakang.push(roda);
        }
      });

      let minWheelBottom = 0;
      if (r.daftarRoda.length > 0) {
        minWheelBottom = Infinity;
        r.daftarRoda.forEach(roda => {
          const pv = roda.userData._steerPivot || roda;
          const bottomY = pv.position.y - (roda.userData._wheelRadius || 0.8);
          if (bottomY < minWheelBottom) minWheelBottom = bottomY;
        });
      } else {
        const box = new THREE.Box3().setFromObject(r.bodyPivot);
        minWheelBottom = box.min.y - r.grup.position.y;
      }
      r.groundClearance = Math.max(0.2, -minWheelBottom);
    });
  };

  window.perbaikiKendaraanAktif = function () {
    if (!rakitanAktif) return;
    rakitanAktif.hp = rakitanAktif.maxHp;
    rakitanAktif.rusak = false;
    rakitanAktif.timerRepair = 0;
    rakitanAktif.blok.forEach(b => {
      b.visible = true;
    });
    if (typeof bunyiSynth === "function") bunyiSynth(620, 0.2, "sine", 0.08);
    const st = document.getElementById("status");
    if (st) st.innerText = "Kendaraan Diperbaiki! (HP 100%)";
  };

  window.addEventListener("keydown", e => {
    if (e.code === "KeyE") {
      if (typeof daftarRakitan !== "undefined" && daftarRakitan.length > 0) {
        if (typeof kembalikanRakitanKePlot === "function") {
          kembalikanRakitanKePlot();
        }
      }
    } else if (e.code === "KeyR" && mengemudiRakitan && rakitanAktif) {
      window.perbaikiKendaraanAktif();
    }
  }, true);

  function ukurTinggiMedan(wx, wy, wz, blokKendaraan) {
    const solid = semuaObjekKota.filter(
      o => o.userData.collision && o.visible && !blokKendaraan.includes(o)
    );
    const pijakan = typeof grupVisualPlot !== "undefined" ? grupVisualPlot.children : Array.of();
    rayRoda.set(new THREE.Vector3(wx, wy + 3.5, wz), _downVec);
    const kena = rayRoda.intersectObjects(Array.of(ground).concat(pijakan, solid), false);
    return kena.length > 0 ? kena.at(0).point.y : 0;
  }
// =========================================================
// VEHICLE PHYSICS, SUSPENSION, COLLISION & DAMAGE PRO (2/4)
// =========================================================
  updateFisikaKendaraanSmooth = function (r, kontrol, dt) {
    if (r.rusak) {
      r.vel.multiplyScalar(0.9);
      r.speedSigned = 0;
      r.timerRepair -= dt;
      if (r.timerRepair <= 0) {
        r.hp = r.maxHp;
        r.rusak = false;
        r.blok.forEach(b => { b.visible = true; });
      }
      return;
    }

    const gas = kontrol ? ((keys["KeyW"] ? 1 : 0) - (keys["KeyS"] ? 1 : 0)) : 0;
    const setir = kontrol ? ((keys["KeyA"] ? 1 : 0) - (keys["KeyD"] ? 1 : 0)) : 0;
    const drift = kontrol && !r.bisaTerbang && !!keys["Space"];
    const pakaiNitro = kontrol && !r.bisaTerbang && gas > 0 && !!keys["ShiftLeft"] && nitroEnergi > 2;

    if (pakaiNitro) nitroEnergi = Math.max(0, nitroEnergi - 28 * dt);
    else nitroEnergi = Math.min(100, nitroEnergi + 14 * dt);

    r.steerAngle = damp(r.steerAngle, setir, drift ? 8 : 6, dt);

    if (r.rodaDepan) {
      r.rodaDepan.forEach(roda => {
        if (roda.userData._steerPivot) {
          roda.userData._steerPivot.rotation.y = r.steerAngle * 0.48;
        }
      });
    }

    const fwd = _vTmpB.set(-Math.sin(r.yaw), 0, -Math.cos(r.yaw));
    const rgt = _vTmpC.set(Math.cos(r.yaw), 0, -Math.sin(r.yaw));
    let fwdSpd = r.vel.dot(fwd);
    let latSpd = r.vel.dot(rgt);

    if (gas !== 0) {
      const baseAcc = gas > 0 ? 19 : 15;
      const accel = baseAcc * (pakaiNitro ? 1.65 : 1);
      const maxAtas = r.topSpeed * (pakaiNitro ? 1.32 : 1);
      fwdSpd += gas * accel * dt;
      fwdSpd = Math.max(-r.topSpeed * 0.45, Math.min(maxAtas, fwdSpd));
    } else {
      fwdSpd = damp(fwdSpd, 0, r.punyaBoatMotor ? 1.2 : 2.3, dt);
    }

    latSpd = damp(latSpd, 0, drift ? 1.7 : (r.punyaBoatMotor ? 3.5 : 9.5), dt);

    const faktor = r.bisaTerbang ? 1 : Math.min(1, Math.abs(fwdSpd) / 4.2);
    const mundur = fwdSpd < -0.5 ? -1 : 1;
    const belok = (drift ? 2.85 : 2.15) * faktor * mundur;
    r.yaw += r.steerAngle * belok * dt;

    const fx = -Math.sin(r.yaw);
    const fz = -Math.cos(r.yaw);
    const rx = Math.cos(r.yaw);
    const rz = -Math.sin(r.yaw);
    r.vel.x = fx * fwdSpd + rx * latSpd;
    r.vel.z = fz * fwdSpd + rz * latSpd;

    const speedMag = Math.hypot(r.vel.x, r.vel.z);
    if (!r.bisaTerbang && speedMag > 0.2) {
      const arahGerak = new THREE.Vector3(r.vel.x, 0, r.vel.z).normalize();
      const solid = semuaObjekKota.filter(
        o => o.userData.collision && o.visible && !r.blok.includes(o)
      );
      rayDindingVeh.set(
        new THREE.Vector3(r.grup.position.x, r.grup.position.y + 0.6, r.grup.position.z),
        arahGerak
      );
      rayDindingVeh.far = 2.6 + speedMag * dt;
      const kenaDinding = rayDindingVeh.intersectObjects(solid, false);
      if (kenaDinding.length > 0) {
        r.vel.multiplyScalar(-0.35);
        fwdSpd *= -0.35;
        if (speedMag > 14) {
          terapkanDamageKendaraan(r, Math.round((speedMag - 12) * 3));
        }
      }
    }

    r.grup.position.x += r.vel.x * dt;
    r.grup.position.z += r.vel.z * dt;
    r.grup.rotation.y = r.yaw;
    r.grup.updateMatrixWorld(true);
// =========================================================
// VEHICLE PHYSICS, SUSPENSION, COLLISION & DAMAGE PRO (3/4)
// =========================================================
    if (r.bisaTerbang) {
      if (kontrol) {
        if (keys["Space"] || keys["KeyQ"]) r.targetY += 16 * dt;
        if (keys["KeyZ"] || keys["ShiftLeft"]) {
          r.targetY = Math.max(1.2, r.targetY - 16 * dt);
        }
      }
      if (r.jumlahJet > 0 && fwdSpd > 14) {
        r.targetY += (fwdSpd - 14) * 0.28 * dt;
      } else if (
        r.grup.position.y > 2.5 &&
        fwdSpd < 8 &&
        !(kontrol && (keys["Space"] || keys["KeyQ"]))
      ) {
        r.targetY = Math.max(1.2, r.targetY - 4.5 * dt);
      }
      r.grup.position.y = damp(r.grup.position.y, r.targetY, 7, dt);
      r.terrainPitch = damp(r.terrainPitch, 0, 5, dt);
      r.terrainRoll = damp(r.terrainRoll, 0, 5, dt);
    } else if (r.daftarRoda.length >= 2) {
      let sumGroundY = 0;
      let frontY = 0, frontCnt = 0;
      let backY = 0, backCnt = 0;
      let leftY = 0, leftCnt = 0;
      let rightY = 0, rightCnt = 0;

      r.daftarRoda.forEach(roda => {
        const pv = roda.userData._steerPivot || roda;
        pv.getWorldPosition(_tmpWPos);
        const gY = ukurTinggiMedan(_tmpWPos.x, r.grup.position.y, _tmpWPos.z, r.blok);
        sumGroundY += gY;

        const targetLocalY = (gY - r.grup.position.y) + (roda.userData._wheelRadius || 0.8);
        const minY = roda.userData._baseLocalY - 0.45;
        const maxY = roda.userData._baseLocalY + 0.55;
        pv.position.y = damp(pv.position.y, Math.max(minY, Math.min(maxY, targetLocalY)), 18, dt);

        if (pv.position.z < 0) { frontY += gY; frontCnt++; }
        else { backY += gY; backCnt++; }

        if (pv.position.x < 0) { leftY += gY; leftCnt++; }
        else { rightY += gY; rightCnt++; }
      });

      const avgGroundY = sumGroundY / r.daftarRoda.length;
      const targetBodyY = avgGroundY + (r.groundClearance || 0.8);
      r.grup.position.y = damp(r.grup.position.y, targetBodyY, 15, dt);

      const avgFront = frontCnt > 0 ? frontY / frontCnt : avgGroundY;
      const avgBack = backCnt > 0 ? backY / backCnt : avgGroundY;
      const avgLeft = leftCnt > 0 ? leftY / leftCnt : avgGroundY;
      const avgRight = rightCnt > 0 ? rightY / rightCnt : avgGroundY;

      const targetTerrainPitch = Math.max(-0.55, Math.min(0.55, Math.atan2(avgFront - avgBack, 3.2)));
      const targetTerrainRoll = Math.max(-0.45, Math.min(0.45, Math.atan2(avgRight - avgLeft, 2.4)));

      r.terrainPitch = damp(r.terrainPitch, targetTerrainPitch, 10, dt);
      r.terrainRoll = damp(r.terrainRoll, targetTerrainRoll, 10, dt);
    } else {
      const yTanah = ukurTinggiMedan(r.grup.position.x, r.grup.position.y, r.grup.position.z, r.blok);
      const gelombangAir = r.punyaBoatMotor ? Math.sin(performance.now() * 0.004) * 0.12 : 0;
      r.grup.position.y = damp(r.grup.position.y, yTanah + (r.groundClearance || 0.8) + gelombangAir, 14, dt);
      r.terrainPitch = damp(r.terrainPitch, r.punyaBoatMotor ? Math.cos(performance.now() * 0.003) * 0.04 : 0, 8, dt);
      r.terrainRoll = damp(r.terrainRoll, 0, 8, dt);
    }

    const rasio = Math.min(1, Math.abs(fwdSpd) / 14);
    const dynRoll = -r.steerAngle * rasio * (drift ? 0.15 : 0.08);
    const dynPitch = gas * (pakaiNitro ? 0.075 : 0.045);
    r.roll = damp(r.roll, r.terrainRoll + dynRoll, 10, dt);
    r.pitch = damp(r.pitch, r.terrainPitch + dynPitch, 10, dt);

    r.bodyPivot.rotation.z = r.roll;
    r.bodyPivot.rotation.x = r.pitch;
    r.speedSigned = fwdSpd;

    r.daftarRoda.forEach(roda => {
      roda.rotation.x -= fwdSpd * dt * 1.45;
    });

    const peluang = pakaiNitro || drift ? 0.9 : 0.55;
    if (kontrol && (gas > 0 || drift) && Math.random() < peluang) {
      r.daftarMesinApi.forEach(mesin => {
        mesin.getWorldPosition(_vTmpA);
        const isJet = mesin.userData.jenis === "jet_turbine";
        const warna = pakaiNitro || isJet ? 0x00ffff : 0xff6600;
        const api = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.42, 0.42),
          new THREE.MeshBasicMaterial({ color: warna })
        );
        api.position.set(_vTmpA.x - fx * 1.5, _vTmpA.y, _vTmpA.z - fz * 1.5);
        scene.add(api);
        daftarApiJet.push({ mesh: api, life: 10 });
      });
    }
  };
// =========================================================
// VEHICLE PHYSICS, SUSPENSION, COLLISION & DAMAGE PRO (4/4)
// =========================================================
  function terapkanDamageKendaraan(r, dmg) {
    if (!r || r.rusak || dmg <= 0) return;
    r.hp = Math.max(0, r.hp - dmg);
    if (typeof bunyiSynth === "function") bunyiSynth(110, 0.14, "sawtooth", 0.07);

    if (r.hp <= 0) {
      r.rusak = true;
      r.timerRepair = 6.0;
      if (typeof buatLedakan === "function") buatLedakan(r.grup.position, 9);
      const st = document.getElementById("status");
      if (st) st.innerText = "KENDARAAN RUSAK! Tekan R / Repair atau E untuk kembali";
    }
  }

  let _lastVehProMs = performance.now();
  let _engineSoundTimer = 0;

  (function loopVehicleProExtras() {
    requestAnimationFrame(loopVehicleProExtras);
    const now = performance.now();
    const dt = Math.min(0.05, (now - _lastVehProMs) / 1000);
    _lastVehProMs = now;

    for (let i = 0; i < daftarRakitan.length; i++) {
      const a = daftarRakitan.at(i);
      if (a.hp < a.maxHp * 0.35 && Math.random() < 0.25) {
        const asap = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.55, 0.55),
          new THREE.MeshBasicMaterial({
            color: a.rusak ? 0x18181b : 0x64748b,
            transparent: true,
            opacity: 0.7
          })
        );
        asap.position.set(
          a.grup.position.x + (Math.random() - 0.5),
          a.grup.position.y + 1.2,
          a.grup.position.z + (Math.random() - 0.5)
        );
        scene.add(asap);
        daftarApiJet.push({ mesh: asap, life: 16 });
      }

      for (let j = i + 1; j < daftarRakitan.length; j++) {
        const b = daftarRakitan.at(j);
        const selisih = a.grup.position.clone().sub(b.grup.position);
        const dist = selisih.length();
        if (dist > 0.01 && dist < 3.6) {
          const normal = selisih.divideScalar(dist);
          const overlap = 3.6 - dist;
          a.grup.position.addScaledVector(normal, overlap * 0.5);
          b.grup.position.addScaledVector(normal, -overlap * 0.5);

          const relSpeed = a.vel.distanceTo(b.vel);
          a.vel.addScaledVector(normal, Math.max(4, relSpeed * 0.5));
          b.vel.addScaledVector(normal, -Math.max(4, relSpeed * 0.5));

          if (relSpeed > 12) {
            const dmg = Math.round((relSpeed - 10) * 2.5);
            terapkanDamageKendaraan(a, dmg);
            terapkanDamageKendaraan(b, dmg);
          }
        }
      }
    }

    if (mengemudiRakitan && rakitanAktif) {
      const spEl = document.getElementById("speedo");
      if (spEl) {
        const kmh = Math.round(Math.abs(rakitanAktif.speedSigned) * 3.6);
        const nit = Math.round(nitroEnergi);
        const hpPct = Math.round((rakitanAktif.hp / Math.max(1, rakitanAktif.maxHp)) * 100);
        spEl.innerText = kmh + " KM/H | N:" + nit + "% | HP:" + hpPct + "%";
      }

      _engineSoundTimer -= dt;
      const spd = Math.abs(rakitanAktif.speedSigned);
      if (spd > 1.5 && _engineSoundTimer <= 0 && typeof bunyiSynth === "function") {
        _engineSoundTimer = Math.max(0.08, 0.22 - spd * 0.004);
        const freq = 65 + Math.min(180, spd * 4.5);
        bunyiSynth(freq, 0.09, "sawtooth", 0.025);
      }
    }

    const actBox = document.getElementById("mob-actions");
    if (actBox) {
      let vehBar = document.getElementById("mob-veh-controls");
      if (!vehBar) {
        vehBar = document.createElement("div");
        vehBar.id = "mob-veh-controls";
        vehBar.style.cssText =
          "grid-column:1/-1;display:none;grid-template-columns:repeat(4,auto);gap:4px;margin-bottom:4px;";

        const buatBtnVeh = (lbl, bg, onDown, onUp) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "mob-btn";
          b.textContent = lbl;
          b.style.cssText =
            "background:" + bg + " !important;color:#fff !important;padding:6px 8px !important;font-size:0.74em !important;";
          b.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); onDown(); }, { passive: false });
          b.addEventListener("mousedown", e => { e.stopPropagation(); onDown(); });
          if (onUp) {
            b.addEventListener("touchend", e => { e.preventDefault(); onUp(); }, { passive: false });
            b.addEventListener("mouseup", onUp);
          }
          return b;
        };

        const bNitro = buatBtnVeh("Nitro", "#0284c7", () => { keys["ShiftLeft"] = true; }, () => { keys["ShiftLeft"] = false; });
        const bShoot = buatBtnVeh("Tembak", "#dc2626", () => { if (typeof tembakMeriamRakitan === "function") tembakMeriamRakitan(); });
        const bHarp = buatBtnVeh("Harpoon", "#d97706", () => { if (typeof toggleHarpoonRakitan === "function") toggleHarpoonRakitan(); });
        const bRep = buatBtnVeh("Repair", "#16a34a", () => { window.perbaikiKendaraanAktif(); });

        vehBar.append(bNitro, bShoot, bHarp, bRep);
        actBox.insertBefore(vehBar, actBox.firstChild);
      }

      const sedangNaik = (typeof mengemudiRakitan !== "undefined" && mengemudiRakitan) ||
                         (typeof diDalamMobil !== "undefined" && diDalamMobil);
      vehBar.style.display = sedangNaik ? "grid" : "none";
    }
  })();
})();
// =========================================================
// PATCH FIX: ANTI-JATUH SEBELUM LAUNCH & ARAH PUTARAN RODA
// =========================================================
(function fixAntiJatuhDanPutaranRoda() {
  // 1. Tahan blok kendaraan yang tersambung ke kursi agar tidak jatuh berantakan sebelum di-Launch
  setInterval(() => {
    if (typeof modeDev !== "undefined" && modeDev) return;
    if (typeof daftarRakitan !== "undefined" && daftarRakitan.length > 0) return;
    if (typeof semuaObjekKota === "undefined") return;

    const kandidat = semuaObjekKota.filter(m => !m.userData.anchored);
    const semuaKursi = kandidat.filter(
      m => m.userData.jenis === "car_seat" || m.userData.jenis === "pilot_seat"
    );
    if (semuaKursi.length === 0) return;

    const blokKendaraanSet = new Set();
    semuaKursi.forEach(kursi => {
      if (typeof cariBlokMenyambung === "function") {
        cariBlokMenyambung(kursi, kandidat).forEach(b => blokKendaraanSet.add(b));
      }
    });

    blokKendaraanSet.forEach(b => {
      if (b.userData._holdY === undefined) b.userData._holdY = b.position.y;
      b.position.y = b.userData._holdY;
      b.userData.velY = 0;
    });
  }, 16);

  // Bersihkan _holdY saat masuk kembali ke Edit Mode agar posisi baru bisa disimpan
  window.addEventListener("keydown", e => {
    if (e.code === "KeyE" && typeof semuaObjekKota !== "undefined") {
      semuaObjekKota.forEach(m => { delete m.userData._holdY; });
    }
  });

  // 2. Balikkan arah putaran roda (+= agar berputar maju sesuai arah jalan)
  if (typeof updateFisikaKendaraanSmooth === "function" && !updateFisikaKendaraanSmooth._wheelSpinFixed) {
    const _asliFisika = updateFisikaKendaraanSmooth;
    updateFisikaKendaraanSmooth = function (r, kontrol, dt) {
      _asliFisika(r, kontrol, dt);
      if (r && Array.isArray(r.daftarRoda) && !r.rusak) {
        r.daftarRoda.forEach(roda => {
          // Koreksi putaran mundur dari fungsi sebelumnya lalu putar maju yang benar
          roda.rotation.x += (r.speedSigned || 0) * dt * 2.9;
        });
      }
    };
    updateFisikaKendaraanSmooth._wheelSpinFixed = true;
  }
})();
// =========================================================
// PATCH: AUTO-ALIGN ARAH KURSI & STEERING RODA DEPAN
// =========================================================
(function fixArahKursiKendaraan() {
  if (typeof dudukDiKursiRakitan === "function" && !dudukDiKursiRakitan._camAlignHooked) {
    const _asliDuduk = dudukDiKursiRakitan;
    dudukDiKursiRakitan = function (kursiMesh) {
      _asliDuduk(kursiMesh);
      if (rakitanAktif && typeof camYaw !== "undefined") {
        // Otomatis arahkan kamera langsung ke belakang punggung sopir sesuai arah hadap kursi
        camYaw = rakitanAktif.yaw;
      }
    };
    dudukDiKursiRakitan._camAlignHooked = true;
  }
})();
// =========================================================
// PATCH FINAL: ARAH KURSI AKURAT, ANTI-JATUH & PUTARAN BAN LURUS
// =========================================================
(function fixTotalArahDanPutaranRoda() {
  // 1. Tahan blok kendaraan yang tersambung ke kursi agar tidak jatuh sebelum di-Launch
  setInterval(() => {
    if (typeof modeDev !== "undefined" && modeDev) return;
    if (typeof daftarRakitan !== "undefined" && daftarRakitan.length > 0) return;
    if (typeof semuaObjekKota === "undefined") return;

    const kandidat = semuaObjekKota.filter(m => !m.userData.anchored);
    const semuaKursi = kandidat.filter(
      m => m.userData.jenis === "car_seat" || m.userData.jenis === "pilot_seat"
    );
    if (semuaKursi.length === 0) return;

    const blokKendaraanSet = new Set();
    semuaKursi.forEach(kursi => {
      if (typeof cariBlokMenyambung === "function") {
        cariBlokMenyambung(kursi, kandidat).forEach(b => blokKendaraanSet.add(b));
      }
    });

    blokKendaraanSet.forEach(b => {
      if (b.userData._holdY === undefined) b.userData._holdY = b.position.y;
      b.position.y = b.userData._holdY;
      b.userData.velY = 0;
    });
  }, 16);

  window.addEventListener("keydown", e => {
    if (e.code === "KeyE" && typeof semuaObjekKota !== "undefined") {
      semuaObjekKota.forEach(m => { delete m.userData._holdY; });
    }
  });

  // 2. Selaraskan arah maju kendaraan (yaw) dengan arah hadap kursi sopir!
  const _asliLaunchFix = launchRakitan;
  launchRakitan = function () {
    _asliLaunchFix();
    if (!daftarRakitan || daftarRakitan.length === 0) return;

    daftarRakitan.forEach(r => {
      if (!r.kursiSopir) return;
      // Ambil arah hadap kursi sopir di dunia sebelum di-attach
      const yawKursi = r.kursiSopir.rotation.y;
      if (Math.abs(yawKursi) > 0.001) {
        // Putar grup utama ke arah kursi, dan putar balik bodyPivot agar posisi visual blok tetap di tempatnya
        r.yaw = yawKursi;
        r.grup.rotation.y = yawKursi;
        r.bodyPivot.rotation.y = -yawKursi;
        r.grup.updateMatrixWorld(true);

        // Hitung ulang mana roda depan dan roda belakang berdasarkan arah hadap kursi yang baru
        r.rodaDepan = Array.of();
        r.rodaBelakang = Array.of();
        const invGrup = r.grup.matrixWorld.clone().invert();
        const posKursiLokal = r.kursiSopir.getWorldPosition(new THREE.Vector3()).applyMatrix4(invGrup);

        r.daftarRoda.forEach(roda => {
          const pv = roda.userData._steerPivot || roda;
          const posRodaLokal = pv.getWorldPosition(new THREE.Vector3()).applyMatrix4(invGrup);
          // Di koordinat grup kendaraan, arah depan adalah -Z
          if (posRodaLokal.z < posKursiLokal.z - 0.1) {
            r.rodaDepan.push(roda);
          } else {
            r.rodaBelakang.push(roda);
          }
        });
      }
    });
  };

  // 3. Putar roda tepat pada poros as-nya (rotateX lokal) bukan miring ke samping
  const _asliFisikaFix = updateFisikaKendaraanSmooth;
  updateFisikaKendaraanSmooth = function (r, kontrol, dt) {
    // Simpan rotasi roda sebelum fungsi lama mengubahnya
    const rotSebelum = r.daftarRoda.map(roda => roda.rotation.clone());
    _asliFisikaFix(r, kontrol, dt);

    if (r && Array.isArray(r.daftarRoda) && !r.rusak) {
      const spd = r.speedSigned || 0;
      r.daftarRoda.forEach((roda, idx) => {
        // Kembalikan rotasi acak dari fungsi lama, lalu putar murni pada poros as roda (-X adalah maju)
        roda.rotation.copy(rotSebelum[idx]);
        roda.rotateX(-spd * dt * 1.6);
      });
    }
  };

  // 4. Arahkan kamera otomatis ke belakang kursi sopir saat duduk
  const _asliDudukFix = dudukDiKursiRakitan;
  dudukDiKursiRakitan = function (kursiMesh) {
    _asliDudukFix(kursiMesh);
    if (rakitanAktif && typeof camYaw !== "undefined") {
      camYaw = rakitanAktif.yaw;
    }
  };
})();
// =========================================================
// PATCH FINAL: ANTI-JATUH TOTAL & SAMBUNGAN ATAS-BAWAH BAN
// =========================================================
(function fixTotalBodiAtasBan() {
  // 1. Kunci gravitasi blok Un-Anchored sebelum Launch di level render loop
  const _asliAnim = window.requestAnimationFrame;
  let _hooked = false;
  if (!_hooked) {
    _hooked = true;
    setInterval(() => {
      if ((typeof modeDev !== "undefined" && modeDev) || typeof semuaObjekKota === "undefined") return;
      if (typeof daftarRakitan !== "undefined" && daftarRakitan.length > 0) return;
      semuaObjekKota.forEach(m => {
        if (!m.userData.anchored) {
          if (!m.userData._lockSpawn) m.userData._lockSpawn = m.position.clone();
          m.position.copy(m.userData._lockSpawn);
          m.userData.velX = m.userData.velY = m.userData.velZ = 0;
        }
      });
    }, 1);
  }

  window.addEventListener("keydown", e => {
    if (e.code === "KeyE" && typeof semuaObjekKota !== "undefined") {
      semuaObjekKota.forEach(m => delete m.userData._lockSpawn);
    }
  });

  // 2. Pastikan updateMatrixWorld(true) dipanggil & toleransi vertikal diperluas saat Launch
  cariBlokMenyambung = function (kursiAwal, kandidatBlok) {
    const terhubung = [kursiAwal];
    const antrean = [kursiAwal];
    while (antrean.length > 0) {
      const aktif = antrean.shift();
      aktif.updateMatrixWorld(true);
      const boxA = new THREE.Box3().setFromObject(aktif);
      boxA.min.x -= 1.2; boxA.max.x += 1.2;
      boxA.min.y -= 2.2; boxA.max.y += 2.2;
      boxA.min.z -= 1.2; boxA.max.z += 1.2;
      kandidatBlok.forEach(calon => {
        if (!terhubung.includes(calon)) {
          calon.updateMatrixWorld(true);
          if (boxA.intersectsBox(new THREE.Box3().setFromObject(calon))) {
            terhubung.push(calon);
            antrean.push(calon);
          }
        }
      });
    }
    return terhubung;
  };
})();
// =========================================================
// AUTO-WELD OTOMATIS: SEAT <-> BODI <-> BAN MENYATU PENUH
// =========================================================
(function initAutoWeldKendaraan() {
  function scanKelompokMenyambung(kursiAwal, semuaBlok) {
    const grup = [kursiAwal];
    const antrean = [kursiAwal];
    while (antrean.length > 0) {
      const cur = antrean.shift();
      cur.updateMatrixWorld(true);
      const boxA = new THREE.Box3().setFromObject(cur).expandByScalar(1.35);
      semuaBlok.forEach(calon => {
        if (calon !== cur && !grup.includes(calon) && !calon.userData.anchored) {
          calon.updateMatrixWorld(true);
          if (boxA.intersectsBox(new THREE.Box3().setFromObject(calon))) {
            grup.push(calon);
            antrean.push(calon);
          }
        }
      });
    }
    return grup;
  }

  // Jalankan penguncian Auto-Weld setiap frame selama di luar Edit Mode & belum Launch
  (function loopAutoWeld() {
    requestAnimationFrame(loopAutoWeld);
    if ((typeof modeDev !== "undefined" && modeDev) || typeof semuaObjekKota === "undefined") return;
    if (typeof daftarRakitan !== "undefined" && daftarRakitan.length > 0) return;

    const semuaKursi = semuaObjekKota.filter(
      m => !m.userData.anchored && (m.userData.jenis === "car_seat" || m.userData.jenis === "pilot_seat")
    );

    semuaKursi.forEach(kursi => {
      const rakitanBlok = scanKelompokMenyambung(kursi, semuaObjekKota);
      rakitanBlok.forEach(b => {
        if (!b.userData._weldPos) b.userData._weldPos = b.position.clone();
        b.position.copy(b.userData._weldPos);
        b.userData.velX = b.userData.velY = b.userData.velZ = 0;
      });
    });
  })();

  // Reset titik weld saat masuk Edit Mode (E) agar bisa diatur ulang posisinya
  window.addEventListener("keydown", e => {
    if (e.code === "KeyE" && typeof semuaObjekKota !== "undefined") {
      semuaObjekKota.forEach(m => delete m.userData._weldPos);
    }
  });
})();
// =========================================================
// PATCH: KUNCI POSISI PRESISI SEAT & BODI SAAT LAUNCH
// =========================================================
(function fixPosisiPresisiSeatDanBodi() {
  const _asliLaunchPresisi = launchRakitan;
  launchRakitan = function () {
    // 1. Rekam posisi dunia persis sebelum Launch
    const posisiAsliMap = new Map();
    if (typeof semuaObjekKota !== "undefined") {
      semuaObjekKota.forEach(m => posisiAsliMap.set(m, m.position.clone()));
    }

    _asliLaunchPresisi();
    if (!daftarRakitan || daftarRakitan.length === 0) return;

    daftarRakitan.forEach(r => {
      // 2. Kembalikan setiap blok ke koordinat presisi relatif terhadap grup
      r.blok.forEach(b => {
        const asal = posisiAsliMap.get(b);
        if (!asal) return;
        const targetObj = b.userData._steerPivot || b;
        // Konversi posisi dunia asli ke lokal bodyPivot
        r.grup.updateMatrixWorld(true);
        r.bodyPivot.updateMatrixWorld(true);
        const lokal = r.bodyPivot.worldToLocal(asal.clone());
        targetObj.position.copy(lokal);
        if (b.userData._steerPivot) {
          b.position.set(0, 0, 0);
          b.userData._baseLocalY = targetObj.position.y;
        }
      });

      // 3. Hitung ulang groundClearance dari titik terbawah ban yang sudah presisi
      r.grup.updateMatrixWorld(true);
      let minBottomLocalY = Infinity;
      const listUkur = r.daftarRoda.length > 0 ? r.daftarRoda : r.blok;
      listUkur.forEach(item => {
        const pv = item.userData._steerPivot || item;
        const rad = item.userData._wheelRadius || 0.4;
        const btm = pv.position.y - rad;
        if (btm < minBottomLocalY) minBottomLocalY = btm;
      });
      r.groundClearance = Math.max(0.1, -minBottomLocalY);
    });
  };
})();
// =========================================================
// PATCH: MOTOR 2-RODA CORNER LEANING & WHEELIE PRO
// =========================================================
(function initMotorLeaningPro() {
  if (typeof updateFisikaKendaraanSmooth !== "function") return;
  const _asliFisikaMotor = updateFisikaKendaraanSmooth;

  updateFisikaKendaraanSmooth = function (r, kontrol, dt) {
    _asliFisikaMotor(r, kontrol, dt);
    if (!r || r.rusak || r.bisaTerbang) return;

    // Deteksi otomatis mode motor jika jumlah roda tepat 2
    if (Array.isArray(r.daftarRoda) && r.daftarRoda.length === 2) {
      const spd = Math.abs(r.speedSigned || 0);
      const faktorKecepatan = Math.min(1, spd / 12);

      // Corner Leaning: Miring ke dalam hingga ~28 derajat (0.48 rad) saat belok
      const targetLean = -r.steerAngle * 0.48 * faktorKecepatan;
      r.roll = damp(r.roll, (r.terrainRoll || 0) + targetLean, 9, dt);

      // Wheelie: Angkat ban depan saat akselerasi + Shift (Nitro)
      const lagiWheelie = kontrol && keys["KeyW"] && keys["ShiftLeft"] && spd > 5;
      const targetWheelie = lagiWheelie ? 0.28 : 0;
      r.pitch = damp(r.pitch, (r.terrainPitch || 0) + targetWheelie, 7, dt);

      r.bodyPivot.rotation.z = r.roll;
      r.bodyPivot.rotation.x = r.pitch;
    }
  };
})();
// =========================================================
// PATCH: PEMAIN & NPC YANG BERDIRI DI BAK MOBIL IKUT TERBAWA
// =========================================================
(function initPassengerPlatformCarry() {
  const _rayBak = new THREE.Raycaster();
  const _down = new THREE.Vector3(0, -1, 0);

  setInterval(() => {
    if ((typeof modeDev !== "undefined" && modeDev) || typeof daftarRakitan === "undefined" || !daftarRakitan.length) return;
    if (typeof mengemudiRakitan !== "undefined" && mengemudiRakitan) return;
    if (typeof player === "undefined") return;

    // Cek apakah pemain berdiri tepat di atas blok salah satu kendaraan yang sedang jalan
    _rayBak.set(new THREE.Vector3(player.position.x, player.position.y + 0.5, player.position.z), _down);
    _rayBak.far = 2.4;

    for (let i = 0; i < daftarRakitan.length; i++) {
      const r = daftarRakitan[i];
      const kena = _rayBak.intersectObjects(r.blok, true);
      if (kena.length > 0) {
        // Geser posisi pemain mengikuti kecepatan mobil (vel.x, vel.z)
        player.position.x += r.vel.x * 0.016;
        player.position.z += r.vel.z * 0.016;
        break;
      }
    }
  }, 16);
})();
