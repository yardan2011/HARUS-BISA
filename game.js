const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25)); // Hemat GPU & RAM Firefox
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const player = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial({ color: 0x00ffcc }));
player.position.set(0, 1.2, 0);
player.castShadow = true;
scene.add(player);

const mobil = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 4.2), new THREE.MeshStandardMaterial({ color: 0xff2222 }));
mobil.position.set(-4, 0.6, -6);
mobil.castShadow = true;
mobil.visible = false;
scene.add(mobil);

const uangItem = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffd700 }));
uangItem.position.set(6, 4.5, 10.5);
uangItem.visible = false;
scene.add(uangItem);

let diDalamMobil = false, totalUang = 2500, velY = 0, keys = {}, diTanah = true;
let modeFirstPerson = false, camYaw = 0, camPitch = 0.25, sedangPutarKamera = false;
const downRay = new THREE.Raycaster(), wallRay = new THREE.Raycaster(), upRay = new THREE.Raycaster();

window.addEventListener("blur", () => { keys = {}; sedangPutarKamera = false; });
window.addEventListener("mousedown", (e) => {
  if (e.target.tagName !== "CANVAS") {
    if (!e.target.classList.contains("mob-btn")) keys = {};
    return;
  }
  if (!modeDev && (e.button === 0 || e.button === 2)) sedangPutarKamera = true;
});
window.addEventListener("mouseup", () => { sedangPutarKamera = false; });
window.addEventListener("contextmenu", (e) => { if (!modeDev) e.preventDefault(); });

window.addEventListener("mousemove", (e) => {
  if (typeof modeFreecam !== "undefined" && modeFreecam) return;
  if (!modeDev && sedangPutarKamera) {
    camYaw -= e.movementX * 0.006;
    camPitch = Math.max(modeFirstPerson ? -1.4 : -0.2, Math.min(1.4, camPitch + e.movementY * 0.006));
  }
});

window.addEventListener("keydown", (e) => {
  if (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA") return;
  keys[e.code] = true;
  if (e.code === "KeyC" && !e.ctrlKey) {
    modeFirstPerson = !modeFirstPerson;
    player.visible = !diDalamMobil && !modeFirstPerson;
    camPitch = modeFirstPerson ? 0 : 0.25;
  }
  if (e.code === "KeyF" && !modeFreecam && mobil.visible) {
    if (!diDalamMobil && player.position.distanceTo(mobil.position) < 4.5) {
      diDalamMobil = true; player.visible = false;
      document.getElementById("status").innerText = "Mengemudi";
    } else if (diDalamMobil) {
      diDalamMobil = false; player.visible = !modeFirstPerson;
      player.position.set(mobil.position.x + 2.5, mobil.position.y + 1, mobil.position.z);
      document.getElementById("status").innerText = "Jalan Kaki";
    }
  }
});
window.addEventListener("keyup", (e) => { keys[e.code] = false; });
function cariTinggiLantai(x, ySekarang, z, tinggiAktor) {
  const objekSolid = semuaObjekKota.filter(o => o.userData.collision && o.visible);
  const pijakanPlot = typeof grupVisualPlot !== "undefined" ? grupVisualPlot.children : [];
  const titikAsal = new THREE.Vector3(x, ySekarang + 0.35, z);
  downRay.set(titikAsal, new THREE.Vector3(0, -1, 0));
  const kena = downRay.intersectObjects([ground, ...pijakanPlot, ...objekSolid]);
  if (kena.length > 0) return kena[0].point.y + (tinggiAktor / 2);
  return tinggiAktor / 2;
}

function cekBenturanAtas(x, ySekarang, z, tinggiAktor, jarakNaik) {
  const objekSolid = semuaObjekKota.filter(o => o.userData.collision && o.visible);
  if (objekSolid.length === 0) return null;
  const titikDada = new THREE.Vector3(x, ySekarang, z);
  upRay.set(titikDada, new THREE.Vector3(0, 1, 0));
  const kena = upRay.intersectObjects(objekSolid);
  const batasKepala = (tinggiAktor / 2) + Math.max(0.15, jarakNaik);
  if (kena.length > 0 && kena[0].distance <= batasKepala) {
    return kena[0].point.y - (tinggiAktor / 2) - 0.02;
  }
  return null;
}

function nabrakDinding(posBaru, arahGerak, radius, tinggiKaki) {
  if (arahGerak.lengthSq() === 0) return false;
  const objekSolid = semuaObjekKota.filter(o => o.userData.collision && o.visible);
  const titikPinggang = new THREE.Vector3(posBaru.x, tinggiKaki + 0.85, posBaru.z);
  wallRay.set(titikPinggang, arahGerak.clone().normalize());
  const kena = wallRay.intersectObjects(objekSolid);
  return kena.length > 0 && kena[0].distance < radius;
}

function animate() {
  requestAnimationFrame(animate);
  if (typeof modeFreecam !== "undefined" && modeFreecam) updateFreecam(keys);
  else if (typeof mengemudiRakitan === "undefined" || !mengemudiRakitan) {
    if (diDalamMobil) {
      const lamaPos = mobil.position.clone();
      const arahMobil = new THREE.Vector3(-Math.sin(mobil.rotation.y), 0, -Math.cos(mobil.rotation.y));
      if (keys["KeyW"]) {
        mobil.position.addScaledVector(arahMobil, 0.6);
        if (keys["KeyA"]) mobil.rotation.y += 0.04;
        if (keys["KeyD"]) mobil.rotation.y -= 0.04;
      }
      if (keys["KeyS"]) mobil.position.addScaledVector(arahMobil, -0.35);
      if (nabrakDinding(mobil.position, arahMobil, 2.2, mobil.position.y - 0.6)) mobil.position.copy(lamaPos);
      mobil.position.y = cariTinggiLantai(mobil.position.x, mobil.position.y, mobil.position.z, 1.2);
    } else {
      const speed = 0.24;
      const majuX = -Math.sin(camYaw), majuZ = -Math.cos(camYaw);
      const kananX = Math.cos(camYaw), kananZ = -Math.sin(camYaw);
      const gerakVec = new THREE.Vector3(0, 0, 0);

      if (keys["KeyW"]) { gerakVec.x += majuX; gerakVec.z += majuZ; }
      if (keys["KeyS"]) { gerakVec.x -= majuX; gerakVec.z -= majuZ; }
      if (keys["KeyA"]) { gerakVec.x -= kananX; gerakVec.z -= kananZ; }
      if (keys["KeyD"]) { gerakVec.x += kananX; gerakVec.z += kananZ; }

      if (gerakVec.lengthSq() > 0) {
        gerakVec.normalize();
        player.rotation.y = camYaw;
        const targetPos = player.position.clone().addScaledVector(gerakVec, speed);
        if (!nabrakDinding(targetPos, gerakVec, 0.65, player.position.y - 1)) {
          player.position.x = targetPos.x;
          player.position.z = targetPos.z;
        }
      }

      const targetY = cariTinggiLantai(player.position.x, player.position.y, player.position.z, 2);
      if (keys["Space"] && diTanah) { velY = 0.28; diTanah = false; }

      // Cek benturan kepala ke atas saat melompat ke bawah objek solid (Collision = ON)
      if (velY > 0) {
        const batasAtapY = cekBenturanAtas(player.position.x, player.position.y, player.position.z, 2, velY);
        if (batasAtapY !== null && player.position.y + velY >= batasAtapY) {
          player.position.y = Math.max(targetY, batasAtapY);
          velY = 0;
        } else {
          player.position.y += velY;
        }
      } else {
        player.position.y += velY;
      }

      if (player.position.y > targetY + 0.05) { velY -= 0.016; diTanah = false; }
      else { player.position.y = targetY; velY = 0; diTanah = true; }
    }
    const target = diDalamMobil ? mobil : player;
    if (modeFirstPerson) {
      camera.rotation.order = "YXZ";
      camera.position.set(target.position.x, target.position.y + (diDalamMobil ? 0.9 : 0.7), target.position.z);
      camera.rotation.y = camYaw; camera.rotation.x = -camPitch;
    } else {
      const jarak = diDalamMobil ? 11 : 8;
      camera.position.set(
        target.position.x + jarak * Math.sin(camYaw) * Math.cos(camPitch),
        Math.max(0.8, target.position.y + jarak * Math.sin(camPitch) + 2),
        target.position.z + jarak * Math.cos(camYaw) * Math.cos(camPitch)
      );
      camera.lookAt(target.position.x, target.position.y + 1, target.position.z);
    }
  }

  if (typeof modeDev !== "undefined" && modeDev) {
    document.getElementById("info-koordinat").innerText = `X:${Math.round(camera.position.x)} Y:${Math.round(camera.position.y)} Z:${Math.round(camera.position.z)}`;
  }
  renderer.render(scene, camera);
}
animate();

// =========================================================
// KONTROL SENTUH MOBILE & KLIK TOMBOL LAYAR (HP + PC)
// =========================================================
function toggleMobileUI() {
  const el = document.getElementById("mobile-controls");
  if (!el) return;
  el.style.display = (el.style.display === "none") ? "block" : "none";
}

if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
  const el = document.getElementById("mobile-controls");
  if (el) el.style.display = "block";
}

document.querySelectorAll(".mob-btn[data-key]").forEach(btn => {
  const kode = btn.getAttribute("data-key");
  const tekan = (e) => { e.preventDefault(); e.stopPropagation(); keys[kode] = true; };
  const lepas = (e) => { e.preventDefault(); e.stopPropagation(); keys[kode] = false; };

  btn.addEventListener("touchstart", tekan, { passive: false });
  btn.addEventListener("touchend", lepas, { passive: false });
  btn.addEventListener("touchcancel", lepas, { passive: false });
  btn.addEventListener("mousedown", tekan);
  btn.addEventListener("mouseup", lepas);
  btn.addEventListener("mouseleave", lepas);
});

let touchLastX = 0, touchLastY = 0, pinchDistAwal = 0;

renderer.domElement.addEventListener("touchstart", (e) => {
  if (e.touches.length === 1) {
    const t = e.touches[0];
    touchLastX = t.clientX; touchLastY = t.clientY;
    if (modeDev) {
      window.dispatchEvent(new MouseEvent("mousemove", { clientX: t.clientX, clientY: t.clientY }));
      window.dispatchEvent(new MouseEvent("mousedown", { button: 0, clientX: t.clientX, clientY: t.clientY }));
    }
  } else if (e.touches.length === 2) {
    pinchDistAwal = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  }
}, { passive: true });

renderer.domElement.addEventListener("touchmove", (e) => {
  if (e.touches.length === 1) {
    const t = e.touches[0];
    if (modeDev) {
      window.dispatchEvent(new MouseEvent("mousemove", {
        clientX: t.clientX, clientY: t.clientY,
        movementX: t.clientX - touchLastX, movementY: t.clientY - touchLastY
      }));
    } else {
      camYaw -= (t.clientX - touchLastX) * 0.007;
      camPitch = Math.max(-0.2, Math.min(1.4, camPitch + (t.clientY - touchLastY) * 0.007));
    }
    touchLastX = t.clientX; touchLastY = t.clientY;
  } else if (e.touches.length === 2) {
    const distBaru = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    camera.fov = Math.max(45, Math.min(100, camera.fov + (pinchDistAwal - distBaru) * 0.05));
    camera.updateProjectionMatrix();
    pinchDistAwal = distBaru;
  }
}, { passive: true });

renderer.domElement.addEventListener("touchend", () => {
  if (modeDev) window.dispatchEvent(new MouseEvent("mouseup", { button: 0 }));
}, { passive: true });
// =========================================================
// TOMBOL AKSES CEPAT MOBILE (EDIT MODE, PLOT, KAMERA, F)
// =========================================================
(function pasangTombolPintasanMobile() {
  const actBox = document.getElementById("mob-actions");
  if (!actBox || document.getElementById("mob-btn-edit")) return;

  const buatBtnMobile = (id, label, warna, aksiFn) => {
    const b = document.createElement("button");
    b.id = id;
    b.type = "button";
    b.className = "mob-btn";
    b.textContent = label;
    b.style.cssText = `background:${warna} !important;color:#fff !important;font-weight:800;`;
    b.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); aksiFn(); }, { passive: false });
    b.addEventListener("click", e => { e.stopPropagation(); aksiFn(); });
    actBox.appendChild(b);
  };

  // Tombol Masuk/Keluar Edit Mode (E)
  buatBtnMobile("mob-btn-edit", "Build (E)", "#0284c7", () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE" }));
  });

  // Tombol Buka Menu Plot (P)
  buatBtnMobile("mob-btn-plot", "Plot (P)", "#7e22ce", () => {
    if (typeof toggleMenuPlot === "function") toggleMenuPlot();
  });

  // Tombol Ganti Kamera 1st/3rd Person (C)
  buatBtnMobile("mob-btn-cam", "Cam (C)", "#0f766e", () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyC" }));
  });

  // Tombol Interaksi / Masuk Mobil / Berdiri (F)
  buatBtnMobile("mob-btn-use", "Aksi (F)", "#d97706", () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyF" }));
  });
})();
// =========================================================
// AUTO-CREATE OVERLAY ROTATE LANDSCAPE & ORIENTATION HANDLER
// =========================================================
(function initMobileLandscapePrompt() {
  if (!document.getElementById("mob-rotate-overlay")) {
    const ov = document.createElement("div");
    ov.id = "mob-rotate-overlay";
    ov.innerHTML = [
      "<div style='font-size:44px;'>📱🔄</div>",
      "<b style='font-size:17px;color:#38bdf8;'>Putar Layar ke Landscape</b>",
      "<p style='margin:0;font-size:13px;color:#cbd5e1;max-width:280px;'>",
      "Miringkan HP Anda ke posisi mendatar (Landscape) agar kontrol dan tampilan game tertata rapi.</p>",
      "<button id='btn-force-landscape' type='button' style='width:auto;padding:8px 16px;background:#0284c7;color:#fff;border:none;border-radius:8px;font-weight:bold;margin-top:6px;'>",
      "Kunci Layar Landscape (Fullscreen)</button>",
      "<button id='btn-bypass-portrait' type='button' style='width:auto;padding:5px 12px;background:#1e293b;color:#94a3b8;font-size:11px;margin-top:4px;'>",
      "Tetap Main Portrait</button>"
    ].join("");
    document.body.appendChild(ov);

    // Tombol paksa Fullscreen + Lock Landscape (didukung Chrome Android)
    document.getElementById("btn-force-landscape").onclick = async () => {
      try {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
        if (screen.orientation && screen.orientation.lock) {
          await screen.orientation.lock("landscape");
        }
      } catch (e) {}
    };

    // Tombol lewati jika user tetap ingin main tegak
    document.getElementById("btn-bypass-portrait").onclick = () => {
      ov.style.setProperty("display", "none", "important");
    };
  }

  // Perbarui ukuran kamera & renderer otomatis setiap kali layar diputar (Portrait <-> Landscape)
  const handleOrientasiUlang = () => {
    setTimeout(() => {
      if (typeof camera !== "undefined" && typeof renderer !== "undefined") {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      }
      if (typeof renderBackpackHotbar === "function") renderBackpackHotbar();
      if (typeof renderSemuaGuiDiLayar === "function") renderSemuaGuiDiLayar();
    }, 120);
  };

  window.addEventListener("orientationchange", handleOrientasiUlang);
  window.addEventListener("resize", handleOrientasiUlang);
})();
// =========================================================
// PATCH: PAKSA ROMBAK PANEL "STATUS & AKSI UTAMA" KE ICON HUD
// =========================================================
(function forceRombakStatusUtamaHud() {
  if (!document.getElementById("style-force-clean-hud")) {
    const st = document.createElement("style");
    st.id = "style-force-clean-hud";
    st.textContent = Array.of(
      ".hud-clean-box { width: 225px !important; max-width: 90vw !important; padding: 6px !important; }",
      ".hud-clean-box .panel-header { padding: 4px 8px !important; font-size: 11px !important; }",
      ".hud-clean-box .panel-body { padding: 6px !important; }",
      "#hud-compact-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }",
      ".hud-ico-btn { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; padding: 7px 2px !important; margin: 0 !important; border-radius: 8px !important; background: rgba(30,41,59,0.92) !important; border: 1px solid rgba(148,163,184,0.28) !important; color: #f1f5f9 !important; font-size: 9px !important; font-weight: 600 !important; cursor: pointer; }",
      ".hud-ico-btn:hover { background: rgba(2,132,199,0.45) !important; border-color: #38bdf8 !important; }",
      ".hud-ico-btn.primary { background: linear-gradient(135deg,#0284c7,#2563eb) !important; border-color: #38bdf8 !important; color: #fff !important; }"
    ).join("\n");
    document.head.appendChild(st);
  }

  const ICONS = {
    edit: "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'><path d='M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z'/></svg>",
    shop: "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#38bdf8' stroke-width='2'><circle cx='9' cy='21' r='1'/><circle cx='20' cy='21' r='1'/><path d='M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6'/></svg>",
    plot: "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#4ade80' stroke-width='2'><path d='M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'/><polyline points='9 22 9 12 15 12 15 22'/></svg>",
    save: "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#34d399' stroke-width='2'><path d='M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z'/><polyline points='17 21 17 13 7 13 7 21'/><polyline points='7 3 7 8 15 8'/></svg>",
    social: "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#c084fc' stroke-width='2'><circle cx='12' cy='12' r='10'/><line x1='2' y1='12' x2='22' y2='12'/><path d='M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z'/></svg>",
    avatar: "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#f472b6' stroke-width='2'><path d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/><circle cx='12' cy='7' r='4'/></svg>",
    launch: "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#fb923c' stroke-width='2'><path d='M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z'/><path d='M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z'/></svg>",
    phone: "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#a78bfa' stroke-width='2'><rect x='5' y='2' width='14' height='20' rx='2' ry='2'/><line x1='12' y1='18' x2='12.01' y2='18'/></svg>"
  };

  function cariDanRombak() {
    // Cari elemen header yang mengandung teks "STATUS & AKSI UTAMA"
    const semuaEl = document.querySelectorAll(".panel-header, div, span, b");
    let targetPanel = null;
    for (const el of semuaEl) {
      if (el.textContent && el.textContent.includes("STATUS & AKSI UTAMA")) {
        targetPanel = el.closest(".draggable-panel") || el.parentElement;
        break;
      }
    }
    if (!targetPanel || targetPanel.dataset.hudRombakDone === "1") return;
    targetPanel.dataset.hudRombakDone = "1";
    targetPanel.classList.add("hud-clean-box");

    // Ganti judul header
    const hdr = targetPanel.querySelector(".panel-header span") || targetPanel.firstElementChild;
    if (hdr) hdr.textContent = "MENU";

    const body = targetPanel.querySelector(".panel-body") || targetPanel.lastElementChild;
    if (!body) return;

    // Pindahkan tombol asli ke wadah tersembunyi (bukan dihapus) agar kliknya 100% memicu tombol asli
    const wadahAsli = document.createElement("div");
    wadahAsli.style.display = "none";
    while (body.firstChild) wadahAsli.appendChild(body.firstChild);
    body.appendChild(wadahAsli);

    const klikTombolTeks = kataKunci => {
      const btns = wadahAsli.querySelectorAll("button");
      for (const b of btns) {
        if (b.textContent && b.textContent.toLowerCase().includes(kataKunci)) {
          b.click();
          return;
        }
      }
    };

    const grid = document.createElement("div");
    grid.id = "hud-compact-grid";

    const daftarBtn = Array.of(
      { label: "Build", icon: ICONS.edit, cls: "primary", tip: "Edit Mode (E)", fn: () => typeof toggleModeDev === "function" ? toggleModeDev() : klikTombolTeks("build") },
      { label: "Shop", icon: ICONS.shop, cls: "", tip: "Shop (B)", fn: () => klikTombolTeks("shop") },
      { label: "Plot", icon: ICONS.plot, cls: "", tip: "Plot (P)", fn: () => klikTombolTeks("plot") },
      { label: "Save", icon: ICONS.save, cls: "", tip: "Save Plot", fn: () => klikTombolTeks("save") },
      { label: "Social", icon: ICONS.social, cls: "", tip: "Social & Publish", fn: () => klikTombolTeks("social") },
      { label: "Avatar", icon: ICONS.avatar, cls: "", tip: "Avatar & Cosmetics", fn: () => klikTombolTeks("avatar") },
      { label: "Launch", icon: ICONS.launch, cls: "", tip: "Launch / Return Rakitan", fn: () => klikTombolTeks("rakitan") },
      { label: "HP UI", icon: ICONS.phone, cls: "", tip: "Kontrol Layar HP", fn: () => klikTombolTeks("hp") }
    );

    daftarBtn.forEach(item => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hud-ico-btn " + item.cls;
      btn.title = item.tip;
      btn.innerHTML = item.icon + "<span>" + item.label + "</span>";
      btn.onclick = item.fn;
      grid.appendChild(btn);
    });

    body.appendChild(grid);
  }

  cariDanRombak();
  setInterval(cariDanRombak, 400);
})();
// =========================================================
// PATCH: SEMBUNYIKAN TOMBOL PANJANG BAWAH & AKTIFKAN IKON SOCIAL/AVATAR
// =========================================================
(function fixCleanSocialAvatarButtons() {
  // 1. Sembunyikan tombol panjang yang disuntikkan di luar grid ikon pada panel MENU
  const st = document.createElement("style");
  st.textContent = Array.of(
    ".hud-clean-box .panel-body > button,",
    ".hud-clean-box .panel-body > div:not(#hud-compact-grid) { display: none !important; }"
  ).join("\n");
  document.head.appendChild(st);

  // 2. Pastikan klik tombol ikon Social & Avatar memicu tombol/fungsi aslinya dengan akurat
  setInterval(() => {
    const grid = document.getElementById("hud-compact-grid");
    if (!grid || grid.dataset.wired === "1") return;

    const btns = grid.querySelectorAll(".hud-ico-btn");
    btns.forEach(b => {
      const label = (b.textContent || "").trim().toLowerCase();
      if (label === "social") {
        b.onclick = () => {
          if (typeof bukaModalHub === "function") return bukaModalHub();
          const semuaBtn = document.querySelectorAll("button");
          for (const asli of semuaBtn) {
            if (asli !== b && asli.textContent && asli.textContent.toLowerCase().includes("social")) {
              asli.click();
              break;
            }
          }
        };
      } else if (label === "avatar") {
        b.onclick = () => {
          if (typeof bukaModalAvatar === "function") return bukaModalAvatar();
          const semuaBtn = document.querySelectorAll("button");
          for (const asli of semuaBtn) {
            if (asli !== b && asli.textContent && asli.textContent.toLowerCase().includes("avatar")) {
              asli.click();
              break;
            }
          }
        };
      }
    });
    grid.dataset.wired = "1";
  }, 300);
})();
// =========================================================
// PATCH: AKTIFKAN TOMBOL IKON "BUILD" UNTUK MASUK/KELUAR EDIT MODE
// =========================================================
(function fixTombolBuildEditMode() {
  setInterval(() => {
    const grid = document.getElementById("hud-compact-grid");
    if (!grid) return;

    const btns = grid.querySelectorAll(".hud-ico-btn");
    btns.forEach(b => {
      const label = (b.textContent || "").trim().toLowerCase();
      if (label === "build" && b.dataset.buildWired !== "1") {
        b.dataset.buildWired = "1";
        b.onclick = () => {
          // 1. Picu langsung keybind "KeyE" persis seperti menekan huruf E di keyboard
          window.dispatchEvent(new KeyboardEvent("keydown", {
            key: "e",
            code: "KeyE",
            keyCode: 69,
            which: 69,
            bubbles: true
          }));

          // 2. Fallback jika masih ada tombol asli "btn-dev" di wadah tersembunyi
          const btnDevAsli = document.getElementById("btn-dev");
          if (btnDevAsli) btnDevAsli.click();
        };
      }
    });
  }, 300);
})();
// =========================================================
// SETTINGS STUDIO: KEYBINDS & CUSTOM HUD GAYA FF (KOTAK 1/3)
// =========================================================
(function initSettingsAndCustomHudStudio() {
  const SET_KEYBINDS_KEY = "GTA_RBX_CUSTOM_KEYBINDS_V1";
  const SET_HUD_LAYOUT_KEY = "GTA_RBX_CUSTOM_HUD_FF_V1";

  // 1. Daftar Keybind Bawaan -> Target Key Asli Game
  const DEFAULT_KEYBINDS = {
    build: { label: "Edit Mode (Build)", asli: "KeyE", custom: "KeyE" },
    plot: { label: "Menu Plot", asli: "KeyP", custom: "KeyP" },
    social: { label: "Social Hub", asli: "KeyH", custom: "KeyH" },
    shop: { label: "Buka Shop", asli: "KeyB", custom: "KeyB" },
    car: { label: "Masuk / Keluar Mobil", asli: "KeyF", custom: "KeyF" },
    nitro: { label: "Nitro Kendaraan", asli: "ShiftLeft", custom: "ShiftLeft" },
    drift: { label: "Drift / Lompat / Naik", asli: "Space", custom: "Space" },
    repair: { label: "Perbaiki Kendaraan", asli: "KeyR", custom: "KeyR" },
    cannon: { label: "Tembak Meriam", asli: "KeyG", custom: "KeyG" },
    magnet: { label: "Magnet Objek", asli: "KeyM", custom: "KeyM" }
  };

  window.rbxKeybinds = JSON.parse(JSON.stringify(DEFAULT_KEYBINDS));
  try {
    const savedKb = localStorage.getItem(SET_KEYBINDS_KEY);
    if (savedKb) {
      const parsed = JSON.parse(savedKb);
      Object.keys(DEFAULT_KEYBINDS).forEach(k => {
        if (parsed[k] && parsed[k].custom) window.rbxKeybinds[k].custom = parsed[k].custom;
      });
    }
  } catch (e) {}

  window.simpanRbxKeybinds = function () {
    localStorage.setItem(SET_KEYBINDS_KEY, JSON.stringify(window.rbxKeybinds));
  };

  // Remap Keybind secara real-time (jika user tekan tombol custom, teruskan event ke tombol asli)
  window.addEventListener("keydown", e => {
    if (e._isRemapped) return;
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    for (const k of Object.keys(window.rbxKeybinds)) {
      const item = window.rbxKeybinds[k];
      if (item.custom === e.code && item.asli !== e.code) {
        e.stopImmediatePropagation();
        e.preventDefault();
        const evBaru = new KeyboardEvent("keydown", {
          code: item.asli,
          key: item.asli.replace("Key", "").toLowerCase(),
          bubbles: true
        });
        evBaru._isRemapped = true;
        window.dispatchEvent(evBaru);
        break;
      }
    }
  }, true);

  // 2. Data Layout Custom HUD (Terpisah untuk PC dan Mobile)
  window.rbxHudProfile = "pc"; // "pc" | "mobile"
  window.rbxHudLayouts = { pc: {}, mobile: {} };
  try {
    const savedHud = localStorage.getItem(SET_HUD_LAYOUT_KEY);
    if (savedHud) Object.assign(window.rbxHudLayouts, JSON.parse(savedHud));
  } catch (e) {}

  window.terapkanSemuaCustomHud = function () {
    const data = window.rbxHudLayouts[window.rbxHudProfile] || {};
    Object.keys(data).forEach(idEl => {
      const el = document.getElementById(idEl);
      const cfg = data[idEl];
      if (!el || !cfg) return;
      if (cfg.left) { el.style.right = "auto"; el.style.left = cfg.left; }
      if (cfg.top) { el.style.bottom = "auto"; el.style.top = cfg.top; }
      if (cfg.scale) {
        el.style.transformOrigin = "top left";
        el.style.transform = "scale(" + cfg.scale + ")";
      }
      if (cfg.opacity !== undefined) el.style.opacity = String(cfg.opacity);
    });
  };

  // 3. Ganti Tombol "Shop" di Kotak MENU menjadi Tombol Ikon "Setting"
  const ICON_GEAR = "<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#38bdf8' stroke-width='2'><circle cx='12' cy='12' r='3'/><path d='M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z'/></svg>";

  function gantiShopKeSetting() {
    const gridMenu = document.getElementById("hud-compact-grid");
    if (!gridMenu) return;
    gridMenu.querySelectorAll(".hud-ico-btn").forEach(btn => {
      const lbl = (btn.textContent || "").trim().toLowerCase();
      if (lbl === "shop" && btn.dataset.isSetting !== "1") {
        btn.dataset.isSetting = "1";
        btn.style.display = "flex";
        btn.title = "Settings & Custom HUD";
        btn.innerHTML = ICON_GEAR + "<span>Setting</span>";
        btn.onclick = () => window.bukaModalSetting();
      }
    });
  }

  gantiShopKeSetting();
  setTimeout(() => {
    gantiShopKeSetting();
    window.terapkanSemuaCustomHud();
  }, 600);
// =========================================================
// SETTINGS STUDIO: KEYBINDS & CUSTOM HUD GAYA FF (KOTAK 2/3)
// =========================================================
  let _hudEditAktif = false;
  let _hudTargetTerpilih = null;

  const DAFTAR_ELEMEN_HUD = Array.of(
    { id: "box-main", nama: "Kotak MENU Utama" },
    { id: "chat-toggle", nama: "Tombol Chat" },
    { id: "mob-dpad", nama: "D-Pad Gerak (HP)" },
    { id: "mob-actions", nama: "Tombol Aksi (HP)" },
    { id: "speedo", nama: "Speedometer" },
    { id: "hotbar-inventory", nama: "Hotbar Tas" }
  );

  window.mulaiEditCustomHudFF = function (profil) {
    window.rbxHudProfile = profil || window.rbxHudProfile;
    _hudEditAktif = true;

    const modalSet = document.getElementById("rbx-setting-modal");
    if (modalSet) modalSet.style.display = "none";

    // Paksa tampilkan kontrol HP sementara jika sedang mengedit preset Mobile
    if (window.rbxHudProfile === "mobile") {
      const dpad = document.getElementById("mob-dpad");
      const act = document.getElementById("mob-actions");
      if (dpad) dpad.style.display = "grid";
      if (act) act.style.display = "grid";
    }

    // Buat Bar Kontrol Mengambang di Atas Layar (Gaya Custom HUD Free Fire)
    let bar = document.getElementById("ff-hud-editor-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ff-hud-editor-bar";
      bar.style.cssText = Array.of(
        "position:fixed;top:12px;left:50%;transform:translateX(-50%);",
        "background:rgba(15,23,42,0.95);border:2px solid #facc15;border-radius:12px;",
        "padding:8px 14px;z-index:999995;color:#f8fafc;display:flex;gap:10px;",
        "align-items:center;flex-wrap:wrap;box-shadow:0 12px 35px rgba(0,0,0,0.85);font-size:11px;"
      ).join("");
      document.body.appendChild(bar);
    }

    bar.innerHTML = Array.of(
      "<b style='color:#facc15;'>CUSTOM HUD (" + window.rbxHudProfile.toUpperCase() + ")</b>",
      "<span id='ff-hud-sel-name' style='color:#38bdf8;'>Klik & Geser Tombol HUD</span>",
      "<label style='display:flex;align-items:center;gap:4px;margin:0;'>Size:<input id='ff-hud-scale' type='range' min='0.5' max='1.8' step='0.05' value='1' style='width:80px;margin:0;'></label>",
      "<label style='display:flex;align-items:center;gap:4px;margin:0;'>Transparansi:<input id='ff-hud-op' type='range' min='0.2' max='1' step='0.05' value='1' style='width:80px;margin:0;'></label>",
      "<button type='button' id='ff-hud-reset' style='width:auto;margin:0;padding:4px 9px;background:#475569;color:#fff;border-radius:6px;'>Reset</button>",
      "<button type='button' id='ff-hud-save' style='width:auto;margin:0;padding:4px 12px;background:#16a34a;color:#fff;font-weight:700;border-radius:6px;'>Simpan & Selesai</button>"
    ).join("");
    bar.style.display = "flex";

    // Pasang bingkai kuning & fungsi Drag pada setiap elemen HUD
    DAFTAR_ELEMEN_HUD.forEach(item => {
      const el = document.getElementById(item.id);
      if (!el) return;
      el.dataset.ffOrigOutline = el.style.outline || "";
      el.style.outline = "2px dashed #facc15";
      el.style.cursor = "move";

      let dragging = false, sx = 0, sy = 0, ol = 0, ot = 0;

      const onDown = (cx, cy) => {
        if (!_hudEditAktif) return;
        _hudTargetTerpilih = el;
        document.getElementById("ff-hud-sel-name").textContent = "Terpilih: " + item.nama;

        const curData = (window.rbxHudLayouts[window.rbxHudProfile] && window.rbxHudLayouts[window.rbxHudProfile][item.id]) || {};
        document.getElementById("ff-hud-scale").value = curData.scale || 1;
        document.getElementById("ff-hud-op").value = curData.opacity !== undefined ? curData.opacity : 1;

        const r = el.getBoundingClientRect();
        el.style.right = "auto";
        el.style.bottom = "auto";
        el.style.left = r.left + "px";
        el.style.top = r.top + "px";
        dragging = true;
        sx = cx; sy = cy; ol = r.left; ot = r.top;
      };

      const onMove = (cx, cy) => {
        if (!dragging || !_hudEditAktif) return;
        const nx = Math.max(0, Math.min(window.innerWidth - 40, ol + (cx - sx)));
        const ny = Math.max(0, Math.min(window.innerHeight - 40, ot + (cy - sy)));
        el.style.left = nx + "px";
        el.style.top = ny + "px";
      };

      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        const prof = window.rbxHudLayouts[window.rbxHudProfile];
        if (!prof[item.id]) prof[item.id] = {};
        prof[item.id].left = el.style.left;
        prof[item.id].top = el.style.top;
      };

      el._ffDown = e => {
        if (!_hudEditAktif) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        const pt = e.touches ? e.touches.item(0) : e;
        onDown(pt.clientX, pt.clientY);
      };
      el._ffMove = e => {
        if (!dragging) return;
        const pt = e.touches ? e.touches.item(0) : e;
        onMove(pt.clientX, pt.clientY);
      };
      el._ffUp = onUp;

      el.addEventListener("mousedown", el._ffDown, true);
      el.addEventListener("touchstart", el._ffDown, { capture: true, passive: false });
      window.addEventListener("mousemove", el._ffMove);
      window.addEventListener("touchmove", el._ffMove, { passive: true });
      window.addEventListener("mouseup", el._ffUp);
      window.addEventListener("touchend", el._ffUp);
    });

    document.getElementById("ff-hud-scale").oninput = e => {
      if (!_hudTargetTerpilih) return;
      const sc = parseFloat(e.target.value) || 1;
      _hudTargetTerpilih.style.transformOrigin = "top left";
      _hudTargetTerpilih.style.transform = "scale(" + sc + ")";
      const prof = window.rbxHudLayouts[window.rbxHudProfile];
      if (!prof[_hudTargetTerpilih.id]) prof[_hudTargetTerpilih.id] = {};
      prof[_hudTargetTerpilih.id].scale = sc;
    };

    document.getElementById("ff-hud-op").oninput = e => {
      if (!_hudTargetTerpilih) return;
      const op = parseFloat(e.target.value) || 1;
      _hudTargetTerpilih.style.opacity = String(op);
      const prof = window.rbxHudLayouts[window.rbxHudProfile];
      if (!prof[_hudTargetTerpilih.id]) prof[_hudTargetTerpilih.id] = {};
      prof[_hudTargetTerpilih.id].opacity = op;
    };

    document.getElementById("ff-hud-reset").onclick = () => {
      window.rbxHudLayouts[window.rbxHudProfile] = {};
      localStorage.setItem(SET_HUD_LAYOUT_KEY, JSON.stringify(window.rbxHudLayouts));
      alert("Layout HUD " + window.rbxHudProfile.toUpperCase() + " direset! Refresh halaman untuk posisi awal.");
    };

    document.getElementById("ff-hud-save").onclick = () => {
      _hudEditAktif = false;
      localStorage.setItem(SET_HUD_LAYOUT_KEY, JSON.stringify(window.rbxHudLayouts));
      bar.style.display = "none";
      DAFTAR_ELEMEN_HUD.forEach(item => {
        const el = document.getElementById(item.id);
        if (!el) return;
        el.style.outline = el.dataset.ffOrigOutline || "";
        el.style.cursor = "";
        if (el._ffDown) el.removeEventListener("mousedown", el._ffDown, true);
        if (el._ffDown) el.removeEventListener("touchstart", el._ffDown, true);
      });
      window.bukaModalSetting();
    };
  };
// =========================================================
// SETTINGS STUDIO: KEYBINDS & CUSTOM HUD GAYA FF (KOTAK 3/3)
// =========================================================
  let _tabSettingAktif = "hud";
  let _listeningKeyAction = null;

  window.bukaModalSetting = function () {
    let modal = document.getElementById("rbx-setting-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "rbx-setting-modal";
      modal.style.cssText = Array.of(
        "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);",
        "width:560px;max-width:95vw;max-height:84vh;overflow-y:auto;",
        "background:rgba(15,23,42,0.96);backdrop-filter:blur(14px);",
        "border:1.5px solid #38bdf8;border-radius:14px;padding:14px;",
        "z-index:999990;color:#f8fafc;box-shadow:0 22px 55px rgba(0,0,0,0.9);",
        "display:none;flex-direction:column;gap:10px;font-size:11.5px;"
      ).join("");
      modal.addEventListener("pointerdown", e => e.stopPropagation());
      document.body.appendChild(modal);
    }
    modal.style.display = "flex";
    window.renderModalSettingUI();
  };

  window.renderModalSettingUI = function () {
    const modal = document.getElementById("rbx-setting-modal");
    if (!modal) return;

    const tabs = Array.of(
      Array.of("hud", "Custom HUD (PC / HP)"),
      Array.of("keybinds", "Keybinds (Keyboard)"),
      Array.of("general", "Audio & Kamera")
    );

    const tabHtml = tabs.map(t => {
      const akt = _tabSettingAktif === t.at(0);
      return "<button type='button' onclick='rbxSwitchTabSetting(\"" + t.at(0) + "\")' " +
        "style='width:auto;margin:0;padding:6px 12px;border-radius:7px;font-weight:700;" +
        "background:" + (akt ? "#0284c7" : "#1e293b") + ";color:#fff;border:1px solid " + (akt ? "#38bdf8" : "#334155") + ";'>" +
        t.at(1) + "</button>";
    }).join("");

    modal.innerHTML = Array.of(
      "<div style='display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #334155;padding-bottom:8px;'>",
      "<b style='color:#38bdf8;font-size:13.5px;'>GAME SETTINGS & CONTROLS</b>",
      "<button type='button' onclick='document.getElementById(\"rbx-setting-modal\").style.display=\"none\"' style='width:auto;margin:0;padding:3px 10px;background:#dc2626;color:#fff;border-radius:6px;'>X</button></div>",
      "<div style='display:flex;gap:6px;flex-wrap:wrap;'>", tabHtml, "</div>",
      "<div id='rbx-setting-body' style='display:grid;gap:8px;'></div>"
    ).join("");

    const body = document.getElementById("rbx-setting-body");

    if (_tabSettingAktif === "hud") {
      body.innerHTML = Array.of(
        "<div style='background:#1e293b;padding:12px;border-radius:10px;border:1px solid #334155;display:grid;gap:10px;'>",
        "<b style='color:#facc15;'>CUSTOM HUD LAYOUT (GAYA FREE FIRE)</b>",
        "<p style='margin:0;color:#cbd5e1;font-size:11px;'>Pilih mode perangkat di bawah ini, lalu geser posisi, ubah ukuran (Size), dan atur transparansi tombol HUD langsung di layar!</p>",
        "<div style='display:grid;grid-template-columns:1fr 1fr;gap:8px;'>",
        "<button type='button' onclick='mulaiEditCustomHudFF(\"pc\")' style='margin:0;padding:10px;background:linear-gradient(135deg,#0284c7,#2563eb);color:#fff;font-weight:700;border-radius:8px;'>Custom HUD PC</button>",
        "<button type='button' onclick='mulaiEditCustomHudFF(\"mobile\")' style='margin:0;padding:10px;background:linear-gradient(135deg,#7c3aed,#db2777);color:#fff;font-weight:700;border-radius:8px;'>Custom HUD Mobile (HP)</button>",
        "</div>",
        "<div style='display:flex;gap:6px;align-items:center;'>",
        "<span style='color:#94a3b8;'>Terapkan Profil Aktif:</span>",
        "<button type='button' onclick='rbxHudProfile=\"pc\";terapkanSemuaCustomHud();' style='width:auto;margin:0;padding:4px 10px;background:#334155;'>Pakai Layout PC</button>",
        "<button type='button' onclick='rbxHudProfile=\"mobile\";terapkanSemuaCustomHud();' style='width:auto;margin:0;padding:4px 10px;background:#334155;'>Pakai Layout HP</button>",
        "</div></div>"
      ).join("");
      return;
    }

    if (_tabSettingAktif === "keybinds") {
      const rows = Object.keys(window.rbxKeybinds).map(k => {
        const it = window.rbxKeybinds[k];
        const sedangRekam = _listeningKeyAction === k;
        return "<div style='display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:6px 10px;border-radius:7px;border:1px solid #334155;'>" +
          "<span>" + it.label + "</span>" +
          "<button type='button' onclick='rbxRekamKeybind(\"" + k + "\")' style='width:auto;margin:0;padding:4px 12px;background:" + (sedangRekam ? "#d97706" : "#0f172a") + ";border:1px solid #38bdf8;color:#38bdf8;font-family:monospace;'>" +
          (sedangRekam ? "Tekan Tombol..." : it.custom) + "</button></div>";
      }).join("");

      body.innerHTML = Array.of(
        "<div style='display:grid;gap:5px;max-height:46vh;overflow-y:auto;'>", rows, "</div>",
        "<button type='button' onclick='rbxResetKeybinds()' style='background:#475569;color:#fff;padding:6px;border-radius:7px;'>Reset Semua Keybind ke Default</button>"
      ).join("");
      return;
    }

    if (_tabSettingAktif === "general") {
      body.innerHTML = Array.of(
        "<div style='background:#1e293b;padding:12px;border-radius:10px;display:grid;gap:8px;'>",
        "<label>Sensitivitas Kamera:<input type='range' min='0.001' max='0.01' step='0.001' value='0.004' oninput='if(typeof camSens!==\"undefined\")camSens=parseFloat(this.value)'></label>",
        "<label>Field of View (FOV Kamera):<input type='range' min='50' max='110' step='5' value='75' oninput='if(typeof camera!==\"undefined\"){camera.fov=Number(this.value);camera.updateProjectionMatrix();}'></label>",
        "</div>"
      ).join("");
    }
  };

  window.rbxSwitchTabSetting = t => {
    _tabSettingAktif = t;
    _listeningKeyAction = null;
    window.renderModalSettingUI();
  };

  window.rbxRekamKeybind = actionKey => {
    _listeningKeyAction = actionKey;
    window.renderModalSettingUI();
    const handler = e => {
      e.preventDefault();
      e.stopImmediatePropagation();
      window.rbxKeybinds[actionKey].custom = e.code;
      window.simpanRbxKeybinds();
      _listeningKeyAction = null;
      window.removeEventListener("keydown", handler, true);
      window.renderModalSettingUI();
    };
    window.addEventListener("keydown", handler, true);
  };

  window.rbxResetKeybinds = () => {
    Object.keys(DEFAULT_KEYBINDS).forEach(k => {
      window.rbxKeybinds[k].custom = DEFAULT_KEYBINDS[k].asli;
    });
    window.simpanRbxKeybinds();
    window.renderModalSettingUI();
  };
})();
// =========================================================
// PATCH CUSTOM HUD V3 FULL: PC, MOBILE & EDIT MODE (KOTAK 1/3)
// =========================================================
(function upgradeCustomHudFullV3() {
  const SET_HUD_LAYOUT_KEY = "GTA_RBX_CUSTOM_HUD_FF_V1";
  if (!window.rbxHudLayouts) window.rbxHudLayouts = { pc: {}, mobile: {}, edit: {} };
  if (!window.rbxHudLayouts.edit) window.rbxHudLayouts.edit = {};

  function kumpulkanTargetHud(profil) {
    const list = Array.of();
    if (profil === "edit") {
      const boxStudio = document.getElementById("box-generator");
      if (boxStudio) list.push({ id: "box-generator", nama: "Panel 3D Pro Studio" });

      const rbxProps = document.getElementById("rbx-properties-win");
      if (rbxProps) list.push({ id: "rbx-properties-win", nama: "Panel Properties" });

      const outliner = document.getElementById("outliner-panel") || document.getElementById("box-outliner");
      if (outliner) list.push({ id: outliner.id, nama: "Panel Explorer" });

      document.querySelectorAll(".draggable-panel").forEach((p, idx) => {
        if (getComputedStyle(p).display === "none") return;
        if (!p.id) p.id = "edit-panel-auto-" + idx;
        if (!list.some(x => x.id === p.id)) {
          const spanEl = p.querySelector(".panel-header span");
          const judul = (spanEl ? spanEl.textContent : p.id).trim();
          list.push({ id: p.id, nama: judul });
        }
      });
    } else {
      const menuBox = document.querySelector(".hud-clean-box") || document.getElementById("box-main");
      if (menuBox) {
        if (!menuBox.id) menuBox.id = "hud-menu-utama";
        list.push({ id: menuBox.id, nama: "Kotak MENU" });
      }
      if (document.getElementById("chat-toggle")) list.push({ id: "chat-toggle", nama: "Tombol Chat" });
      if (document.getElementById("mob-dpad")) list.push({ id: "mob-dpad", nama: "D-Pad Gerak (HP)" });
      if (document.getElementById("mob-actions")) list.push({ id: "mob-actions", nama: "Tombol Aksi (HP)" });
      if (document.getElementById("speedo")) list.push({ id: "speedo", nama: "Speedometer" });
      if (document.getElementById("hotbar-inventory")) list.push({ id: "hotbar-inventory", nama: "Hotbar Tas" });
    }
    return list;
  }

  window.terapkanSemuaCustomHud = function () {
    const sedangEdit = typeof modeDev !== "undefined" && modeDev;
    const profilAktif = sedangEdit ? "edit" : (window.rbxHudProfile || "pc");
    kumpulkanTargetHud(profilAktif);

    const data = (window.rbxHudLayouts && window.rbxHudLayouts[profilAktif]) || {};
    Object.keys(data).forEach(idEl => {
      const el = document.getElementById(idEl);
      const cfg = data[idEl];
      if (!el || !cfg) return;
      if (cfg.left) {
        el.style.setProperty("right", "auto", "important");
        el.style.setProperty("left", cfg.left, "important");
      }
      if (cfg.top) {
        el.style.setProperty("bottom", "auto", "important");
        el.style.setProperty("top", cfg.top, "important");
      }
      if (cfg.scale) {
        el.style.setProperty("transform-origin", "top left", "important");
        el.style.setProperty("transform", "scale(" + cfg.scale + ")", "important");
      }
      if (cfg.opacity !== undefined) {
        el.style.setProperty("opacity", String(cfg.opacity), "important");
      }
    });
  };
// =========================================================
// PATCH CUSTOM HUD V3 FULL: PC, MOBILE & EDIT MODE (KOTAK 2/3)
// =========================================================
  window.mulaiEditCustomHudFF = function (profil) {
    const targetProfil = profil || ((typeof modeDev !== "undefined" && modeDev) ? "edit" : "pc");
    window.rbxHudProfile = targetProfil;
    if (!window.rbxHudLayouts[targetProfil]) window.rbxHudLayouts[targetProfil] = {};

    if (targetProfil === "edit" && typeof modeDev !== "undefined" && !modeDev) {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "e", code: "KeyE", bubbles: true }));
    }

    const modalSet = document.getElementById("rbx-setting-modal");
    if (modalSet) modalSet.style.display = "none";

    if (targetProfil === "mobile") {
      const dpad = document.getElementById("mob-dpad");
      const act = document.getElementById("mob-actions");
      if (dpad) dpad.style.setProperty("display", "grid", "important");
      if (act) act.style.setProperty("display", "grid", "important");
    }

    const daftarHud = kumpulkanTargetHud(targetProfil);
    let targetEl = null;

    let bar = document.getElementById("ff-hud-editor-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "ff-hud-editor-bar";
      bar.style.cssText = Array.of(
        "position:fixed;top:12px;left:50%;transform:translateX(-50%);",
        "background:rgba(15,23,42,0.96);border:2px solid #facc15;border-radius:12px;",
        "padding:8px 14px;z-index:999999;color:#f8fafc;display:flex;gap:10px;",
        "align-items:center;flex-wrap:wrap;box-shadow:0 12px 35px rgba(0,0,0,0.9);font-size:11px;"
      ).join("");
      document.body.appendChild(bar);
    }

    bar.innerHTML = Array.of(
      "<b style='color:#facc15;'>CUSTOM HUD (" + targetProfil.toUpperCase() + ")</b>",
      "<span id='ff-hud-sel-name' style='color:#38bdf8;font-weight:700;'>Klik Panel/Tombol</span>",
      "<label style='display:flex;align-items:center;gap:4px;margin:0;'>Size (<span id='ff-sz-val'>100%</span>):<input id='ff-hud-scale' type='range' min='0.45' max='1.8' step='0.05' value='1' style='width:85px;margin:0;'></label>",
      "<label style='display:flex;align-items:center;gap:4px;margin:0;'>Opacity:<input id='ff-hud-op' type='range' min='0.25' max='1' step='0.05' value='1' style='width:75px;margin:0;'></label>",
      "<button type='button' id='ff-hud-reset' style='width:auto;margin:0;padding:4px 9px;background:#dc2626;color:#fff;border-radius:6px;'>Reset Default</button>",
      "<button type='button' id='ff-hud-save' style='width:auto;margin:0;padding:4px 12px;background:#16a34a;color:#fff;font-weight:700;border-radius:6px;'>Simpan</button>"
    ).join("");
    bar.style.display = "flex";

    let grip = document.getElementById("ff-hud-resize-grip");
    if (!grip) {
      grip = document.createElement("div");
      grip.id = "ff-hud-resize-grip";
      grip.style.cssText =
        "position:fixed;width:18px;height:18px;background:#38bdf8;border:2px solid #fff;" +
        "border-radius:50%;z-index:999998;cursor:nwse-resize;display:none;touch-action:none;";
      document.body.appendChild(grip);
    }

    const updateGrip = () => {
      if (!targetEl) { grip.style.display = "none"; return; }
      const r = targetEl.getBoundingClientRect();
      grip.style.display = "block";
      grip.style.left = (r.right - 9) + "px";
      grip.style.top = (r.bottom - 9) + "px";
    };

    const setScaleTarget = sc => {
      if (!targetEl) return;
      const val = Math.max(0.45, Math.min(1.8, Number(sc.toFixed(2))));
      targetEl.style.setProperty("transform-origin", "top left", "important");
      targetEl.style.setProperty("transform", "scale(" + val + ")", "important");
      document.getElementById("ff-hud-scale").value = val;
      document.getElementById("ff-sz-val").textContent = Math.round(val * 100) + "%";
      const prof = window.rbxHudLayouts[targetProfil];
      if (!prof[targetEl.id]) prof[targetEl.id] = {};
      prof[targetEl.id].scale = val;
      updateGrip();
    };

    let resizingGrip = false, gripStartX = 0, gripStartScale = 1;
    const mulaiGrip = cx => {
      if (!targetEl) return;
      resizingGrip = true;
      gripStartX = cx;
      const curObj = window.rbxHudLayouts[targetProfil][targetEl.id];
      gripStartScale = (curObj && curObj.scale) || 1;
    };
    grip.onmousedown = e => { e.stopPropagation(); e.preventDefault(); mulaiGrip(e.clientX); };
    grip.ontouchstart = e => { e.stopPropagation(); e.preventDefault(); mulaiGrip(e.touches.item(0).clientX); };
    window.addEventListener("mousemove", e => { if (resizingGrip) setScaleTarget(gripStartScale + (e.clientX - gripStartX) * 0.005); });
    window.addEventListener("touchmove", e => { if (resizingGrip) setScaleTarget(gripStartScale + (e.touches.item(0).clientX - gripStartX) * 0.005); }, { passive: true });
    window.addEventListener("mouseup", () => { resizingGrip = false; });
    window.addEventListener("touchend", () => { resizingGrip = false; });
// =========================================================
// PATCH CUSTOM HUD V3 FULL: PC, MOBILE & EDIT MODE (KOTAK 3/3)
// =========================================================
    daftarHud.forEach(item => {
      const el = document.getElementById(item.id);
      if (!el) return;
      el.style.setProperty("outline", "2px dashed #facc15", "important");
      el.style.cursor = "move";

      let dragging = false, sx = 0, sy = 0, ol = 0, ot = 0;

      el._ffV3Down = e => {
        e.stopImmediatePropagation();
        e.preventDefault();
        daftarHud.forEach(x => {
          const o = document.getElementById(x.id);
          if (o) o.style.setProperty("outline", "2px dashed #facc15", "important");
        });
        targetEl = el;
        el.style.setProperty("outline", "2.5px solid #38bdf8", "important");
        document.getElementById("ff-hud-sel-name").textContent = item.nama;

        const cur = window.rbxHudLayouts[targetProfil][item.id] || {};
        const sc = cur.scale || 1;
        document.getElementById("ff-hud-scale").value = sc;
        document.getElementById("ff-sz-val").textContent = Math.round(sc * 100) + "%";
        document.getElementById("ff-hud-op").value = cur.opacity !== undefined ? cur.opacity : 1;

        const r = el.getBoundingClientRect();
        el.style.setProperty("right", "auto", "important");
        el.style.setProperty("bottom", "auto", "important");
        el.style.setProperty("left", r.left + "px", "important");
        el.style.setProperty("top", r.top + "px", "important");

        const pt = e.touches ? e.touches.item(0) : e;
        dragging = true;
        sx = pt.clientX; sy = pt.clientY; ol = r.left; ot = r.top;
        updateGrip();
      };

      el._ffV3Move = e => {
        if (!dragging) return;
        const pt = e.touches ? e.touches.item(0) : e;
        el.style.setProperty("left", Math.max(0, Math.min(window.innerWidth - 30, ol + (pt.clientX - sx))) + "px", "important");
        el.style.setProperty("top", Math.max(0, Math.min(window.innerHeight - 30, ot + (pt.clientY - sy))) + "px", "important");
        updateGrip();
      };

      el._ffV3Up = () => {
        if (!dragging) return;
        dragging = false;
        const prof = window.rbxHudLayouts[targetProfil];
        if (!prof[item.id]) prof[item.id] = {};
        prof[item.id].left = el.style.left;
        prof[item.id].top = el.style.top;
      };

      el.addEventListener("mousedown", el._ffV3Down, true);
      el.addEventListener("touchstart", el._ffV3Down, { capture: true, passive: false });
      window.addEventListener("mousemove", el._ffV3Move);
      window.addEventListener("touchmove", el._ffV3Move, { passive: true });
      window.addEventListener("mouseup", el._ffV3Up);
      window.addEventListener("touchend", el._ffV3Up);
    });

    document.getElementById("ff-hud-scale").oninput = e => setScaleTarget(parseFloat(e.target.value) || 1);
    document.getElementById("ff-hud-op").oninput = e => {
      if (!targetEl) return;
      const op = parseFloat(e.target.value) || 1;
      targetEl.style.setProperty("opacity", String(op), "important");
      const prof = window.rbxHudLayouts[targetProfil];
      if (!prof[targetEl.id]) prof[targetEl.id] = {};
      prof[targetEl.id].opacity = op;
    };

    document.getElementById("ff-hud-reset").onclick = () => {
      window.rbxHudLayouts[targetProfil] = {};
      localStorage.setItem(SET_HUD_LAYOUT_KEY, JSON.stringify(window.rbxHudLayouts));
      daftarHud.forEach(item => {
        const el = document.getElementById(item.id);
        if (!el) return;
        el.style.removeProperty("left");
        el.style.removeProperty("top");
        el.style.removeProperty("right");
        el.style.removeProperty("bottom");
        el.style.removeProperty("transform");
        el.style.removeProperty("opacity");
      });
      updateGrip();
    };

    document.getElementById("ff-hud-save").onclick = () => {
      localStorage.setItem(SET_HUD_LAYOUT_KEY, JSON.stringify(window.rbxHudLayouts));
      bar.style.display = "none";
      grip.style.display = "none";
      daftarHud.forEach(item => {
        const el = document.getElementById(item.id);
        if (!el) return;
        el.style.removeProperty("outline");
        el.style.cursor = "";
        if (el._ffV3Down) el.removeEventListener("mousedown", el._ffV3Down, true);
        if (el._ffV3Down) el.removeEventListener("touchstart", el._ffV3Down, true);
      });
    };
  };

  let btnEditHud = document.getElementById("btn-quick-edit-hud");
  if (!btnEditHud) {
    btnEditHud = document.createElement("button");
    btnEditHud.id = "btn-quick-edit-hud";
    btnEditHud.type = "button";
    btnEditHud.textContent = "Custom HUD";
    btnEditHud.style.cssText =
      "position:fixed;top:10px;right:12px;width:auto;margin:0;padding:6px 12px;" +
      "background:linear-gradient(135deg,#0284c7,#7c3aed);color:#fff;font-weight:700;" +
      "font-size:11px;border:1px solid #38bdf8;border-radius:8px;z-index:9990;display:none;";
    btnEditHud.onclick = () => window.mulaiEditCustomHudFF("edit");
    document.body.appendChild(btnEditHud);
  }

  window.addEventListener("keydown", e => {
    if (e.code === "KeyE") {
      setTimeout(() => {
        const aktif = typeof modeDev !== "undefined" && modeDev;
        btnEditHud.style.display = aktif ? "block" : "none";
        window.terapkanSemuaCustomHud();
      }, 60);
    }
  });

  setTimeout(() => window.terapkanSemuaCustomHud(), 700);
})();
// =========================================================
// PATCH CUSTOM HUD: SIMPAN TANPA KELUAR + TOMBOL EXIT (X)
// =========================================================
(function upgradeSaveAndExitCustomHud() {
  const SET_HUD_LAYOUT_KEY = "GTA_RBX_CUSTOM_HUD_FF_V1";

  const _asliEditHud = window.mulaiEditCustomHudFF;
  if (typeof _asliEditHud !== "function") return;

  window.mulaiEditCustomHudFF = function (profil) {
    _asliEditHud(profil);

    const bar = document.getElementById("ff-hud-editor-bar");
    const btnSave = document.getElementById("ff-hud-save");
    const grip = document.getElementById("ff-hud-resize-grip");
    if (!bar || !btnSave) return;

    // 1. Ubah fungsi tombol Simpan: Simpan data tanpa menutup Custom HUD!
    btnSave.onclick = () => {
      localStorage.setItem(SET_HUD_LAYOUT_KEY, JSON.stringify(window.rbxHudLayouts));
      const infoEl = document.getElementById("ff-hud-sel-name");
      if (infoEl) {
        const teksLama = infoEl.textContent;
        infoEl.textContent = "Layout Tersimpan!";
        infoEl.style.color = "#4ade80";
        setTimeout(() => {
          if (infoEl.textContent === "Layout Tersimpan!") {
            infoEl.textContent = teksLama;
            infoEl.style.color = "#38bdf8";
          }
        }, 1200);
      }
      if (typeof bunyiSynth === "function") bunyiSynth(680, 0.14, "sine", 0.08);
    };

    // 2. Tambahkan tombol Exit ("X") di ujung kanan bar untuk keluar dari Custom HUD
    if (!document.getElementById("ff-hud-exit")) {
      const btnExit = document.createElement("button");
      btnExit.id = "ff-hud-exit";
      btnExit.type = "button";
      btnExit.textContent = "X";
      btnExit.title = "Keluar dari Custom HUD";
      btnExit.style.cssText =
        "width:auto;margin:0;padding:4px 10px;background:#dc2626;color:#fff;" +
        "font-weight:700;border-radius:6px;cursor:pointer;";

      btnExit.onclick = () => {
        bar.style.display = "none";
        if (grip) grip.style.display = "none";

        // Bersihkan bingkai kuning/biru dan kembalikan fungsi klik normal semua elemen HUD
        document.querySelectorAll("*").forEach(el => {
          if (el._ffV3Down) {
            el.style.removeProperty("outline");
            el.style.cursor = "";
            el.removeEventListener("mousedown", el._ffV3Down, true);
            el.removeEventListener("touchstart", el._ffV3Down, true);
            delete el._ffV3Down;
          }
          if (el._ffV3Move) {
            window.removeEventListener("mousemove", el._ffV3Move);
            window.removeEventListener("touchmove", el._ffV3Move);
            delete el._ffV3Move;
          }
          if (el._ffV3Up) {
            window.removeEventListener("mouseup", el._ffV3Up);
            window.removeEventListener("touchend", el._ffV3Up);
            delete el._ffV3Up;
          }
        });

        // Pastikan layout tersimpan tetap diterapkan
        if (typeof window.terapkanSemuaCustomHud === "function") {
          window.terapkanSemuaCustomHud();
        }
      };

      bar.appendChild(btnExit);
    }
  };
})();
// =========================================================
// PATCH CUSTOM HUD: MOBILE PORTRAIT & LANDSCAPE PREVIEW + AUTO-SWITCH
// =========================================================
(function upgradeMobilePortraitLandscapeHud() {
  const SET_HUD_LAYOUT_KEY = "GTA_RBX_CUSTOM_HUD_FF_V1";
  if (!window.rbxHudLayouts) window.rbxHudLayouts = {};
  if (!window.rbxHudLayouts.mobile_portrait) window.rbxHudLayouts.mobile_portrait = {};
  if (!window.rbxHudLayouts.mobile_landscape) window.rbxHudLayouts.mobile_landscape = {};

  // Deteksi otomatis apakah layar HP sedang Portrait (berdiri) atau Landscape (miring)
  function deteksiProfilMobileOtomatis() {
    const isMobile = window.innerWidth <= 900 || ("ontouchstart" in window);
    if (!isMobile) return "pc";
    return window.innerHeight > window.innerWidth ? "mobile_portrait" : "mobile_landscape";
  }

  // Terapkan frame simulasi ukuran layar Portrait (375x667) atau Landscape (740x360) saat mode Custom HUD
  function terapkanBingkaiPreviewLayar(profil) {
    let frameSim = document.getElementById("ff-device-preview-frame");
    if (!frameSim) {
      frameSim = document.createElement("div");
      frameSim.id = "ff-device-preview-frame";
      frameSim.style.cssText =
        "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);" +
        "border:3px dashed rgba(56,189,248,0.65);border-radius:18px;" +
        "pointer-events:none;z-index:999985;display:none;box-shadow:0 0 0 9999px rgba(2,6,23,0.55);";
      document.body.appendChild(frameSim);
    }

    if (profil === "mobile_portrait") {
      frameSim.style.display = "block";
      frameSim.style.width = Math.min(window.innerWidth - 16, 380) + "px";
      frameSim.style.height = Math.min(window.innerHeight - 24, 680) + "px";
    } else if (profil === "mobile_landscape") {
      frameSim.style.display = "block";
      frameSim.style.width = Math.min(window.innerWidth - 16, 760) + "px";
      frameSim.style.height = Math.min(window.innerHeight - 24, 370) + "px";
    } else {
      frameSim.style.display = "none";
    }
  }

  // 1. Update tampilan tab Custom HUD di jendela Settings agar ada pilihan Portrait & Landscape
  const _asliRenderSetting = window.renderModalSettingUI;
  if (typeof _asliRenderSetting === "function") {
    window.renderModalSettingUI = function () {
      _asliRenderSetting();
      const body = document.getElementById("rbx-setting-body");
      if (!body || !body.innerHTML.includes("CUSTOM HUD LAYOUT")) return;

      body.innerHTML = Array.of(
        "<div style='background:#1e293b;padding:12px;border-radius:10px;border:1px solid #334155;display:grid;gap:10px;'>",
        "<b style='color:#facc15;'>CUSTOM HUD LAYOUT (PC & MOBILE PORTRAIT / LANDSCAPE)</b>",
        "<p style='margin:0;color:#cbd5e1;font-size:11px;'>Pilih mode perangkat & orientasi layar untuk mengatur tata letak tombol secara terpisah:</p>",
        "<div style='display:grid;grid-template-columns:repeat(3,1fr);gap:8px;'>",
        "<button type='button' onclick='mulaiEditCustomHudFF(\"pc\")' style='margin:0;padding:10px 6px;background:linear-gradient(135deg,#0284c7,#2563eb);color:#fff;font-weight:700;border-radius:8px;font-size:11px;'>PC Layout</button>",
        "<button type='button' onclick='mulaiEditCustomHudFF(\"mobile_portrait\")' style='margin:0;padding:10px 6px;background:linear-gradient(135deg,#7c3aed,#db2777);color:#fff;font-weight:700;border-radius:8px;font-size:11px;'>HP Portrait (Berdiri)</button>",
        "<button type='button' onclick='mulaiEditCustomHudFF(\"mobile_landscape\")' style='margin:0;padding:10px 6px;background:linear-gradient(135deg,#059669,#0284c7);color:#fff;font-weight:700;border-radius:8px;font-size:11px;'>HP Landscape (Miring)</button>",
        "</div>",
        "<button type='button' onclick='mulaiEditCustomHudFF(\"edit\")' style='margin:0;padding:8px;background:#334155;color:#38bdf8;font-weight:700;border-radius:8px;border:1px solid #38bdf8;'>Custom HUD Edit Mode (Studio)</button>",
        "</div>"
      ).join("");
    };
  }

  // 2. Override mulaiEditCustomHudFF agar menampilkan kontrol HP & bingkai preview Portrait/Landscape
  const _asliMulaiHudPL = window.mulaiEditCustomHudFF;
  if (typeof _asliMulaiHudPL === "function") {
    window.mulaiEditCustomHudFF = function (profil) {
      const target = profil || deteksiProfilMobileOtomatis();
      window.rbxHudProfile = target;
      if (!window.rbxHudLayouts[target]) window.rbxHudLayouts[target] = {};

      _asliMulaiHudPL(target);

      // Paksa tampilkan kontrol HP saat mengedit Portrait maupun Landscape
      if (target === "mobile_portrait" || target === "mobile_landscape") {
        const dpad = document.getElementById("mob-dpad");
        const act = document.getElementById("mob-actions");
        if (dpad) dpad.style.setProperty("display", "grid", "important");
        if (act) act.style.setProperty("display", "grid", "important");
      }

      terapkanBingkaiPreviewLayar(target);

      // Tambahkan tombol switch cepat Portrait <-> Landscape di dalam bar atas Custom HUD
      const bar = document.getElementById("ff-hud-editor-bar");
      if (bar && (target === "mobile_portrait" || target === "mobile_landscape")) {
        const labelSwitch = target === "mobile_portrait" ? "Switch ke Landscape" : "Switch ke Portrait";
        const nextProfil = target === "mobile_portrait" ? "mobile_landscape" : "mobile_portrait";

        const btnSwitchOri = document.createElement("button");
        btnSwitchOri.type = "button";
        btnSwitchOri.textContent = labelSwitch;
        btnSwitchOri.style.cssText =
          "width:auto;margin:0;padding:4px 9px;background:#7c3aed;color:#fff;font-weight:700;border-radius:6px;";
        btnSwitchOri.onclick = () => {
          localStorage.setItem(SET_HUD_LAYOUT_KEY, JSON.stringify(window.rbxHudLayouts));
          window.mulaiEditCustomHudFF(nextProfil);
        };
        bar.insertBefore(btnSwitchOri, bar.children.item(2) || null);
      }

      // Pastikan tombol Exit (X) juga menutup bingkai simulasi layar
      const btnExit = document.getElementById("ff-hud-exit");
      if (btnExit) {
        const _asliExit = btnExit.onclick;
        btnExit.onclick = () => {
          terapkanBingkaiPreviewLayar("none");
          if (typeof _asliExit === "function") _asliExit();
        };
      }
    };
  }

  // 3. Otomatis ganti layout HUD saat pengguna memutar layar HP (Portrait <-> Landscape)
  const sinkronOrientasiLayar = () => {
    const barAktif = document.getElementById("ff-hud-editor-bar");
    if (barAktif && barAktif.style.display !== "none") return; // Jangan ganggu saat sedang diedit

    const sedangEdit = typeof modeDev !== "undefined" && modeDev;
    if (!sedangEdit) {
      window.rbxHudProfile = deteksiProfilMobileOtomatis();
    }
    if (typeof window.terapkanSemuaCustomHud === "function") {
      window.terapkanSemuaCustomHud();
    }
  };

  window.addEventListener("resize", sinkronOrientasiLayar);
  window.addEventListener("orientationchange", () => setTimeout(sinkronOrientasiLayar, 150));
})();
// =========================================================
// PATCH: ISOLASI PENUH LAYOUT PORTRAIT VS LANDSCAPE (%)
// =========================================================
(function isolatePortraitLandscapeLayouts() {
  const SET_HUD_LAYOUT_KEY = "GTA_RBX_CUSTOM_HUD_FF_V1";
  const SEMUA_ID_HUD = Array.of(
    "hud-menu-utama", "box-main", "chat-toggle",
    "mob-dpad", "mob-actions", "speedo", "hotbar-inventory"
  );

  // Bersihkan seluruh gaya posisi/ukuran sementara sebelum menerapkan profil baru
  function bersihkanGayaHudSementara() {
    SEMUA_ID_HUD.forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.style.removeProperty("left");
      el.style.removeProperty("top");
      el.style.removeProperty("right");
      el.style.removeProperty("bottom");
      el.style.removeProperty("transform");
      el.style.removeProperty("opacity");
    });
  }

  // Override terapkanSemuaCustomHud agar selalu membersihkan profil lama terlebih dahulu
  window.terapkanSemuaCustomHud = function () {
    bersihkanGayaHudSementara();

    const sedangEdit = typeof modeDev !== "undefined" && modeDev;
    const profilAktif = sedangEdit ? "edit" : (window.rbxHudProfile || "pc");
    const data = (window.rbxHudLayouts && window.rbxHudLayouts[profilAktif]) || {};

    Object.keys(data).forEach(idEl => {
      const el = document.getElementById(idEl);
      const cfg = data[idEl];
      if (!el || !cfg) return;

      // Gunakan persentase layar jika tersedia agar konsisten di semua ukuran HP
      if (cfg.leftPct !== undefined) {
        el.style.setProperty("right", "auto", "important");
        el.style.setProperty("left", cfg.leftPct + "%", "important");
      } else if (cfg.left) {
        el.style.setProperty("right", "auto", "important");
        el.style.setProperty("left", cfg.left, "important");
      }

      if (cfg.topPct !== undefined) {
        el.style.setProperty("bottom", "auto", "important");
        el.style.setProperty("top", cfg.topPct + "%", "important");
      } else if (cfg.top) {
        el.style.setProperty("bottom", "auto", "important");
        el.style.setProperty("top", cfg.top, "important");
      }

      if (cfg.scale) {
        el.style.setProperty("transform-origin", "top left", "important");
        el.style.setProperty("transform", "scale(" + cfg.scale + ")", "important");
      }
      if (cfg.opacity !== undefined) {
        el.style.setProperty("opacity", String(cfg.opacity), "important");
      }
    });
  };

  // Saat berpindah di editor (PC <-> Portrait <-> Landscape), langsung muat tata letak profil tersebut
  const _asliMulaiHudIsolate = window.mulaiEditCustomHudFF;
  if (typeof _asliMulaiHudIsolate === "function") {
    window.mulaiEditCustomHudFF = function (profil) {
      window.rbxHudProfile = profil || window.rbxHudProfile || "pc";
      window.terapkanSemuaCustomHud();
      _asliMulaiHudIsolate(window.rbxHudProfile);

      // Konversi koordinat px menjadi persentase (%) layar saat tombol Simpan diklik
      const btnSave = document.getElementById("ff-hud-save");
      if (btnSave) {
        const _asliSave = btnSave.onclick;
        btnSave.onclick = () => {
          const profData = window.rbxHudLayouts[window.rbxHudProfile] || {};
          Object.keys(profData).forEach(idEl => {
            const el = document.getElementById(idEl);
            if (!el) return;
            const r = el.getBoundingClientRect();
            profData[idEl].leftPct = Number(((r.left / window.innerWidth) * 100).toFixed(2));
            profData[idEl].topPct = Number(((r.top / window.innerHeight) * 100).toFixed(2));
          });
          localStorage.setItem(SET_HUD_LAYOUT_KEY, JSON.stringify(window.rbxHudLayouts));
          if (typeof _asliSave === "function") _asliSave();
        };
      }
    };
  }
})();
// =========================================================
// PATCH: AUTO-DETECT PERANGKAT ASLI (PC VS HP) SAAT KELUAR EDITOR
// =========================================================
(function fixAutoDeviceProfileOnExit() {
  function getPerangkatAsliSekarang() {
    // Cek ukuran layar atau mode kontrol HP yang sedang aktif
    const paksaHp = document.body.classList.contains("force-mobile-controls");
    const layarKecil = window.innerWidth <= 850 && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
    if (!paksaHp && !layarKecil) return "pc";
    return window.innerHeight > window.innerWidth ? "mobile_portrait" : "mobile_landscape";
  }

  // Override terapkanSemuaCustomHud agar saat tidak dalam mode editor, selalu memakai profil perangkat asli
  const _asliTerapkan = window.terapkanSemuaCustomHud;
  window.terapkanSemuaCustomHud = function () {
    const barEditor = document.getElementById("ff-hud-editor-bar");
    const sedangEditHud = barEditor && barEditor.style.display !== "none";
    const sedangEditMap = typeof modeDev !== "undefined" && modeDev;

    if (!sedangEditHud && !sedangEditMap) {
      window.rbxHudProfile = getPerangkatAsliSekarang();

      // Pastikan D-Pad & Tombol Aksi HP tersembunyi di PC (kecuali tombol HP UI diaktifkan)
      if (window.rbxHudProfile === "pc") {
        const dpad = document.getElementById("mob-dpad");
        const act = document.getElementById("mob-actions");
        if (dpad) dpad.style.removeProperty("display");
        if (act) act.style.removeProperty("display");
      }
    }

    if (typeof _asliTerapkan === "function") {
      _asliTerapkan();
    }
  };

  // Jalankan segera agar layout PC saat ini langsung kembali normal
  window.terapkanSemuaCustomHud();
})();
