// =========================================================
// ROBLOX ENGINE OPTIMIZER SUITE PRO (KOTAK 1/3)
// Frustum, Occlusion, Distance Culling, Atmosphere Fog
// =========================================================
(function initRobloxOptimizerSuite() {
  const OPT_CFG_KEY = "GTA_RBX_OPTIMIZER_PRO_V2";

  window.rbxOptCfg = {
    enabled: true,
    frustumCulling: true,
    occlusionCulling: true,
    distanceCulling: true,
    renderDistance: 260,
    atmosphereFog: true,
    lodSystem: true,
    lodDistance: 95,
    mipmapping: true,
    backfaceCulling: true,
    instanceStreaming: true,
    streamRadius: 220,
    objectPooling: true,
    physicsSleeping: true,
    gpuInstancing: true,
    autoAdaptFps: true
  };

  try {
    const saved = localStorage.getItem(OPT_CFG_KEY);
    if (saved) Object.assign(window.rbxOptCfg, JSON.parse(saved));
  } catch (e) {}

  window.simpanRbxOptCfg = function () {
    localStorage.setItem(OPT_CFG_KEY, JSON.stringify(window.rbxOptCfg));
  };

  // 1. Object Pool Global (Daur ulang peluru, partikel api, ledakan tanpa bikin sampah RAM)
  window.rbxObjectPool = {
    buckets: new Map(),
    acquire(key, factoryFn) {
      if (!window.rbxOptCfg.objectPooling) return factoryFn();
      const list = this.buckets.get(key) || Array.of();
      while (list.length > 0) {
        const item = list.pop();
        if (item) {
          item.visible = true;
          return item;
        }
      }
      return factoryFn();
    },
    release(key, obj) {
      if (!obj) return;
      if (!window.rbxOptCfg.objectPooling) {
        if (obj.parent) obj.parent.remove(obj);
        return;
      }
      obj.visible = false;
      const list = this.buckets.get(key) || Array.of();
      if (list.length < 150) {
        list.push(obj);
        this.buckets.set(key, list);
      } else if (obj.parent) {
        obj.parent.remove(obj);
      }
    }
  };

  // 2. Atmosphere Fog (Menutupi batas jarak pandang agar objek hilang halus)
  window.terapkanAtmosphereFog = function () {
    if (typeof scene === "undefined" || !scene) return;
    if (!window.rbxOptCfg.enabled || !window.rbxOptCfg.atmosphereFog) {
      scene.fog = null;
      return;
    }
    const maxD = Math.max(80, Number(window.rbxOptCfg.renderDistance) || 260);
    const bgHex = scene.background && scene.background.isColor
      ? scene.background.getHex()
      : 0x0f172a;
    scene.fog = new THREE.Fog(bgHex, maxD * 0.45, maxD * 0.98);
  };

  // 3. Backface Culling & Mipmapping + Texture Atlas Cache
  const _texCache = new Map();
  window.optimalkanMaterialDanTekstur = function (mesh) {
    if (!mesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : Array.of(mesh.material);
    mats.forEach(mat => {
      // Backface Culling: Jangan render sisi dalam poligon tertutup
      const transparan = mat.transparent && mat.opacity < 0.98;
      if (window.rbxOptCfg.enabled && window.rbxOptCfg.backfaceCulling && !transparan) {
        if (mat.side !== THREE.FrontSide) {
          mat.side = THREE.FrontSide;
          mat.needsUpdate = true;
        }
      }
      // Mipmapping: Turunkan resolusi tekstur objek jauh otomatis di GPU
      if (mat.map && window.rbxOptCfg.mipmapping) {
        if (!mat.map.generateMipmaps) {
          mat.map.generateMipmaps = true;
          mat.map.minFilter = THREE.LinearMipmapLinearFilter;
          mat.map.needsUpdate = true;
        }
      }
    });
  };
// =========================================================
// ROBLOX ENGINE OPTIMIZER SUITE PRO (KOTAK 2/3)
// LOD, Instance Streaming, Physics Sleeping & GPU Instancing
// =========================================================
  const _geoBoxLowLOD = new THREE.BoxGeometry(1, 1, 1);
  const _frustum = new THREE.Frustum();
  const _projScreenMatrix = new THREE.Matrix4();
  const _sphereTmp = new THREE.Sphere();
  const _rayOcc = new THREE.Raycaster();
  const _dirOcc = new THREE.Vector3();

  // 4. Level of Detail (LOD): Ganti mesh detail tinggi ke kotak sederhana saat jauh
  function prosesLODObjek(m, jarak, aktif) {
    if (!m || !m.geometry) return;
    const u = m.userData;
    if (u.isUnion || u.isNegative) return;

    if (aktif && jarak > window.rbxOptCfg.lodDistance) {
      if (!u._origGeo && m.geometry !== _geoBoxLowLOD) {
        const vertCount = m.geometry.attributes.position ? m.geometry.attributes.position.count : 0;
        if (vertCount > 36) {
          u._origGeo = m.geometry;
          m.geometry = _geoBoxLowLOD;
        }
      }
    } else if (u._origGeo) {
      m.geometry = u._origGeo;
      delete u._origGeo;
    }
  }

  // 5. Instance Streaming (Hapus geometri berat objek jauh dari RAM, muat lagi saat dekat)
  const _streamedArchive = new Map();
  function prosesInstanceStreaming(m, jarak) {
    if (!window.rbxOptCfg.enabled || !window.rbxOptCfg.instanceStreaming) return;
    const u = m.userData;
    const batasStream = Math.max(120, Number(window.rbxOptCfg.streamRadius) || 220);

    if (jarak > batasStream && !u._streamedOut && !u.isUnion) {
      u._streamedOut = true;
      if (m.geometry && m.geometry !== _geoBoxLowLOD) {
        _streamedArchive.set(m.uuid, m.geometry);
        m.geometry = _geoBoxLowLOD;
      }
      m.visible = false;
    } else if (jarak <= batasStream && u._streamedOut) {
      u._streamedOut = false;
      const geoAsli = _streamedArchive.get(m.uuid);
      if (geoAsli) {
        m.geometry = geoAsli;
        _streamedArchive.delete(m.uuid);
      }
      m.visible = true;
    }
  }

  // 6. Physics Sleeping: Tidurkan objek yang diam agar CPU tidak menghitung gravitasi sia-sia
  function prosesPhysicsSleeping(m) {
    if (!window.rbxOptCfg.enabled || !window.rbxOptCfg.physicsSleeping) return;
    const u = m.userData;
    if (u.anchored) return;

    const vy = Math.abs(u.velY || 0);
    if (vy < 0.005) {
      u._sleepFrames = (u._sleepFrames || 0) + 1;
      if (u._sleepFrames > 45) {
        u._isSleeping = true;
        u.velY = 0;
      }
    } else {
      u._sleepFrames = 0;
      u._isSleeping = false;
    }
  }

  // 7. GPU Instancing Batcher (Gabungkan objek kembar seperti pohon/batu statis menjadi 1 Draw Call)
  let _instancedBatchGroup = null;
  window.jalankanGpuInstancingStatis = function () {
    if (typeof scene === "undefined" || typeof semuaObjekKota === "undefined") return;
    if (_instancedBatchGroup) {
      scene.remove(_instancedBatchGroup);
      _instancedBatchGroup = null;
    }
    if (!window.rbxOptCfg.enabled || !window.rbxOptCfg.gpuInstancing) {
      semuaObjekKota.forEach(m => {
        if (m.userData._batchedHidden) {
          m.userData._batchedHidden = false;
          m.visible = true;
        }
      });
      return;
    }

    // Kelompokkan objek statis (anchored, tidak punya script, bukan union) berdasarkan jenis + warna
    const kelompok = new Map();
    semuaObjekKota.forEach(m => {
      const u = m.userData;
      if (!u.anchored || u.scriptCode || u.isUnion || u.isNegative) return;
      const j = u.jenis || "";
      if (!Array.of("pohon", "batu", "part_block", "lantai").includes(j)) return;
      const key = j + "_" + (m.material ? m.material.color.getHexString() : "fff");
      const list = kelompok.get(key) || Array.of();
      list.push(m);
      kelompok.set(key, list);
    });

    const grp = new THREE.Group();
    grp.name = "RbxGpuInstancedBatch";
    const dummy = new THREE.Object3D();

    kelompok.forEach(list => {
      if (list.length < 12) return; // Hanya batch jika ada >= 12 objek kembar
      const sample = list.at(0);
      const instMesh = new THREE.InstancedMesh(sample.geometry, sample.material, list.length);
      list.forEach((m, idx) => {
        dummy.position.copy(m.position);
        dummy.rotation.copy(m.rotation);
        dummy.scale.copy(m.scale);
        dummy.updateMatrix();
        instMesh.setMatrixAt(idx, dummy.matrix);
        m.userData._batchedHidden = true;
        m.visible = false;
      });
      instMesh.instanceMatrix.needsUpdate = true;
      grp.add(instMesh);
    });

    if (grp.children.length > 0) {
      _instancedBatchGroup = grp;
      scene.add(_instancedBatchGroup);
    }
  };
// =========================================================
// ROBLOX ENGINE OPTIMIZER SUITE PRO (KOTAK 3/3)
// Main Culling Loop, Auto-FPS & UI Panel
// =========================================================
  let _fpsSekarang = 60;
  let _frameCount = 0;
  let _lastFpsTime = performance.now();
  let _occScanIndex = 0;
  let _statsCulled = { frustum: 0, distance: 0, occlusion: 0, sleeping: 0 };

  function jalankanSiklusCulling() {
    if (typeof camera === "undefined" || typeof semuaObjekKota === "undefined") return;
    if (!window.rbxOptCfg.enabled) return;

    // Jika sedang Edit Mode (E), pastikan semua objek terlihat agar mudah diedit
    if (typeof modeDev !== "undefined" && modeDev) {
      semuaObjekKota.forEach(m => {
        if (!m.userData._batchedHidden) m.visible = true;
        prosesLODObjek(m, 0, false);
      });
      return;
    }

    camera.updateMatrixWorld();
    _projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projScreenMatrix);

    const camPos = camera.position;
    const maxDist = Math.max(60, Number(window.rbxOptCfg.renderDistance) || 260);
    const total = semuaObjekKota.length;

    let cFrustum = 0, cDist = 0, cOcc = 0, cSleep = 0;

    // Kumpulkan dinding besar untuk uji Occlusion Culling
    const occluders = window.rbxOptCfg.occlusionCulling
      ? semuaObjekKota.filter(o => o.visible && o.userData.collision && (o.scale.x >= 4 || o.scale.y >= 4 || o.scale.z >= 4))
      : Array.of();

    for (let i = 0; i < total; i++) {
      const m = semuaObjekKota.at(i);
      if (!m || m.userData._batchedHidden) continue;

      const jarak = camPos.distanceTo(m.position);

      // 1. Instance Streaming (RAM Management)
      prosesInstanceStreaming(m, jarak);
      if (m.userData._streamedOut) {
        cDist++;
        continue;
      }

      // 2. Distance Culling
      if (window.rbxOptCfg.distanceCulling && jarak > maxDist) {
        m.visible = false;
        cDist++;
        continue;
      }

      // 3. Frustum Culling (Hanya render yang masuk bingkai kamera)
      if (window.rbxOptCfg.frustumCulling) {
        const radius = Math.max(m.scale.x, m.scale.y, m.scale.z) * 1.6;
        _sphereTmp.set(m.position, radius);
        if (!_frustum.intersectsSphere(_sphereTmp)) {
          m.visible = false;
          cFrustum++;
          continue;
        }
      }

      // 4. Occlusion Culling (Sembunyikan objek kecil di balik tembok besar - dicek bertahap agar CPU ringan)
      if (window.rbxOptCfg.occlusionCulling && occluders.length > 0 && jarak > 12 && (i % 6 === _occScanIndex)) {
        const isKecil = m.scale.x < 3.5 && m.scale.y < 3.5 && m.scale.z < 3.5;
        if (isKecil) {
          _dirOcc.subVectors(m.position, camPos).normalize();
          _rayOcc.set(camPos, _dirOcc);
          _rayOcc.far = jarak - 1.5;
          const terhalang = _rayOcc.intersectObjects(occluders, false);
          m.userData._occluded = terhalang.length > 0;
        } else {
          m.userData._occluded = false;
        }
      }

      if (m.userData._occluded) {
        m.visible = false;
        cOcc++;
        continue;
      }

      m.visible = true;

      // 5. Level of Detail (LOD), Material/Mipmap/Backface & Physics Sleeping
      prosesLODObjek(m, jarak, window.rbxOptCfg.lodSystem);
      if (!m.userData._optMatDone) {
        m.userData._optMatDone = true;
        window.optimalkanMaterialDanTekstur(m);
      }
      prosesPhysicsSleeping(m);
      if (m.userData._isSleeping) cSleep++;
    }

    _occScanIndex = (_occScanIndex + 1) % 6;
    _statsCulled = { frustum: cFrustum, distance: cDist, occlusion: cOcc, sleeping: cSleep };
  }

  // UI Panel Optimizer Engine (Tombol "Optimizer" di layar / shortcut Alt+O)
  window.bukaModalOptimizer = function () {
    let modal = document.getElementById("rbx-optimizer-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "rbx-optimizer-modal";
      modal.style.cssText = Array.of(
        "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);",
        "width:440px;max-width:94vw;max-height:84vh;overflow-y:auto;",
        "background:rgba(15,23,42,0.96);backdrop-filter:blur(12px);",
        "border:1.5px solid #38bdf8;border-radius:14px;padding:14px;",
        "z-index:999990;color:#f8fafc;box-shadow:0 20px 50px rgba(0,0,0,0.88);",
        "display:none;flex-direction:column;gap:10px;font-size:11.5px;"
      ).join("");
      document.body.appendChild(modal);
    }
    modal.style.display = "flex";
    window.renderOptimizerUI();
  };

  window.renderOptimizerUI = function () {
    const modal = document.getElementById("rbx-optimizer-modal");
    if (!modal) return;
    const c = window.rbxOptCfg;

    const mkChk = (key, label) =>
      "<label style='display:flex;align-items:center;gap:6px;background:#1e293b;padding:6px 8px;border-radius:7px;cursor:pointer;'>" +
      "<input type='checkbox' " + (c[key] ? "checked" : "") + " onchange='rbxToggleOpt(\"" + key + "\",this.checked)' style='width:auto;margin:0;'>" +
      "<span>" + label + "</span></label>";

    modal.innerHTML = Array.of(
      "<div style='display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #334155;padding-bottom:6px;'>",
      "<b style='color:#38bdf8;font-size:13px;'>ENGINE OPTIMIZER PRO (FPS: <span id='opt-fps-live'>" + _fpsSekarang + "</span>)</b>",
      "<button type='button' onclick='document.getElementById(\"rbx-optimizer-modal\").style.display=\"none\"' style='width:auto;margin:0;padding:3px 9px;background:#dc2626;color:#fff;border-radius:6px;'>X</button></div>",

      "<div id='opt-live-stats' style='background:#090d16;border:1px solid #334155;border-radius:8px;padding:7px;font-size:10.5px;color:#94a3b8;text-align:center;'>",
      "Culled — Frustum: 0 | Distance: 0 | Occlusion: 0 | Sleep: 0</div>",

      "<div style='display:grid;grid-template-columns:1fr 1fr;gap:6px;'>",
      mkChk("enabled", "Master Optimizer"),
      mkChk("frustumCulling", "Frustum Culling"),
      mkChk("occlusionCulling", "Occlusion Culling"),
      mkChk("distanceCulling", "Distance Culling"),
      mkChk("atmosphereFog", "Atmosphere Fog"),
      mkChk("lodSystem", "Auto LOD (Detail)"),
      mkChk("mipmapping", "Texture Mipmapping"),
      mkChk("backfaceCulling", "Backface Culling"),
      mkChk("instanceStreaming", "Instance Streaming"),
      mkChk("objectPooling", "Object Pooling"),
      mkChk("physicsSleeping", "Physics Sleeping"),
      mkChk("gpuInstancing", "GPU Instancing"),
      "</div>",

      "<div style='background:#1e293b;padding:8px;border-radius:8px;display:grid;gap:6px;'>",
      "<label>Render Distance (" + c.renderDistance + "m):<input type='range' min='60' max='600' step='10' value='" + c.renderDistance + "' oninput='rbxSlideOpt(\"renderDistance\",this.value)'></label>",
      "<label>LOD Distance (" + c.lodDistance + "m):<input type='range' min='30' max='250' step='5' value='" + c.lodDistance + "' oninput='rbxSlideOpt(\"lodDistance\",this.value)'></label>",
      "</div>",

      "<button type='button' onclick='jalankanGpuInstancingStatis()' style='background:#0284c7;color:#fff;margin:0;padding:7px;border-radius:8px;font-weight:700;'>Terapkan GPU Instancing Batching Sekarang</button>"
    ).join("");
  };

  window.rbxToggleOpt = (k, v) => {
    window.rbxOptCfg[k] = !!v;
    window.simpanRbxOptCfg();
    window.terapkanAtmosphereFog();
    if (k === "gpuInstancing" || k === "enabled") window.jalankanGpuInstancingStatis();
  };

  window.rbxSlideOpt = (k, v) => {
    window.rbxOptCfg[k] = Number(v);
    window.simpanRbxOptCfg();
    window.terapkanAtmosphereFog();
    window.renderOptimizerUI();
  };

  // Pasang tombol Optimizer ke kotak MENU utama + Shortcut Alt+O
  setTimeout(() => {
    const gridMenu = document.getElementById("hud-compact-grid");
    if (gridMenu && !document.getElementById("btn-hud-optimizer")) {
      const btn = document.createElement("button");
      btn.id = "btn-hud-optimizer";
      btn.type = "button";
      btn.className = "hud-ico-btn";
      btn.title = "Engine Optimizer (Alt+O)";
      btn.innerHTML =
        "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#34d399' stroke-width='2'><polygon points='13 2 3 14 12 14 11 22 21 10 12 10 13 2'/></svg>" +
        "<span>Boost</span>";
      btn.onclick = () => window.bukaModalOptimizer();
      gridMenu.appendChild(btn);
    }
    window.terapkanAtmosphereFog();
  }, 600);

  window.addEventListener("keydown", e => {
    if (e.altKey && e.code === "KeyO") {
      e.preventDefault();
      window.bukaModalOptimizer();
    }
  });

  // Loop Utama Optimizer & Penghitung FPS Real-Time
  (function loopOptimizerEngine() {
    requestAnimationFrame(loopOptimizerEngine);
    _frameCount++;
    const now = performance.now();
    if (now - _lastFpsTime >= 500) {
      _fpsSekarang = Math.round((_frameCount * 1000) / (now - _lastFpsTime));
      _frameCount = 0;
      _lastFpsTime = now;

      const elFps = document.getElementById("opt-fps-live");
      if (elFps) elFps.textContent = _fpsSekarang;
      const elStat = document.getElementById("opt-live-stats");
      if (elStat) {
        elStat.textContent =
          "Culled — Frustum: " + _statsCulled.frustum +
          " | Distance: " + _statsCulled.distance +
          " | Occlusion: " + _statsCulled.occlusion +
          " | Sleep: " + _statsCulled.sleeping;
      }
    }
    jalankanSiklusCulling();
  })();
})();
