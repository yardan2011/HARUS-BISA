const ANIM_PLOT_KEY = "GTA_SANDBOX_ANIMS_PLOT_";
const ANIM_FPS = 30;
const ANIM_SENDI = Array.of(
  "root", "headGroup", "torso", "armL", "armR", "legL", "legR"
);
const ANIM_EASING = Array.of(
  "CubicV2", "Linear", "Constant", "Elastic", "Bounce"
);
const ANIM_ARAH = Array.of("InOut", "In", "Out");

let daftarAnim = Array.of();
let animIdAktif = null;
let animFrame = 0;
let animPlay = false;
let animSendi = "armR";
let animMode = "rotate";
let animKfPilih = null;
let animDragMode = null;
let animDragStar = null;
let animTrackEl = null;
let animHeadEl = null;
let animClipboardKf = null;
let _lastAnimPid = null;
let _lastAnimMs = performance.now();

function vec0() {
  return Array.of(0, 0, 0);
}

function vec1() {
  return Array.of(1, 1, 1);
}

function keyAnimPlot(pid) {
  const id = pid ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : "");
  return ANIM_PLOT_KEY + (id || "default");
}

function animDefault(nama) {
  const acak = Math.floor(Math.random() * 999);
  return {
    id: "anim_" + Date.now() + "_" + acak,
    nama: nama || "Emote Lambaian",
    targetTipe: "player",
    targetNama: "player",
    durasi: 60,
    fps: ANIM_FPS,
    loop: true,
    euler: "YXZ",
    events: Array.of(),
    propKeyframes: Array.of(),
    keyframes: Array.of(
      {
        frame: 0,
        sendi: "armR",
        pos: vec0(),
        rot: vec0(),
        scl: vec1(),
        easing: "CubicV2",
        arah: "InOut"
      },
      {
        frame: 20,
        sendi: "armR",
        pos: vec0(),
        rot: Array.of(2.5, 0, 0.35),
        scl: vec1(),
        easing: "CubicV2",
        arah: "InOut"
      },
      {
        frame: 40,
        sendi: "armR",
        pos: vec0(),
        rot: Array.of(2.5, 0, -0.25),
        scl: vec1(),
        easing: "CubicV2",
        arah: "InOut"
      },
      {
        frame: 60,
        sendi: "armR",
        pos: vec0(),
        rot: vec0(),
        scl: vec1(),
        easing: "CubicV2",
        arah: "InOut"
      }
    )
  };
}

function getAnim() {
  return daftarAnim.find(a => a.id === animIdAktif) ||
    daftarAnim.at(0) ||
    null;
}

function saveAnim() {
  localStorage.setItem(keyAnimPlot(), JSON.stringify(daftarAnim));
}

function loadAnim(pid) {
  _lastAnimPid = pid ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  try {
    const raw = localStorage.getItem(keyAnimPlot(_lastAnimPid));
    daftarAnim = raw ? JSON.parse(raw) : Array.of();
  } catch (e) {
    daftarAnim = Array.of();
  }
  if (!daftarAnim.length) {
    daftarAnim.push(animDefault("Emote Lambaian"));
  }
  animIdAktif = daftarAnim.at(0).id;
  animKfPilih = null;
}

Object.defineProperty(window, "animasiSedangDiputar", {
  configurable: true,
  get() {
    const a = getAnim();
    return (animPlay || !!animDragMode) && a
      ? Array.of({ anim: a })
      : Array.of();
  }
});

function hitungEase(t, gaya, arah) {
  const x = Math.max(0, Math.min(1, t));
  if (gaya === "Constant") return x < 1 ? 0 : 1;
  if (gaya === "Linear") return x;
  const f = u => {
    if (gaya === "Bounce") {
      if (u < 1 / 2.75) return 7.5625 * u * u;
      if (u < 2 / 2.75) {
        return 7.5625 * (u -= 1.5 / 2.75) * u + 0.75;
      }
      if (u < 2.5 / 2.75) {
        return 7.5625 * (u -= 2.25 / 2.75) * u + 0.9375;
      }
      return 7.5625 * (u -= 2.625 / 2.75) * u + 0.984375;
    }
    if (gaya === "Elastic") {
      if (u === 0 || u === 1) return u;
      return Math.pow(2, -10 * u) *
        Math.sin((u * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
    }
    return u < 0.5
      ? 4 * u * u * u
      : 1 - Math.pow(-2 * u + 2, 3) / 2;
  };
  if (arah === "In") return 1 - f(1 - x);
  if (arah === "InOut") {
    return x < 0.5
      ? (1 - f(1 - 2 * x)) * 0.5
      : (1 + f(2 * x - 1)) * 0.5;
  }
  return f(x);
}

function daftarTargetAnim(tipe) {
  if (tipe === "player") {
    return Array.of({ value: "player", label: "Player (Avatar R6)" });
  }
  if (tipe === "npc" && typeof daftarNpcPlot !== "undefined") {
    return daftarNpcPlot.map(n => ({
      value: n.id,
      label: n.nama + " (" + ((n.cfg && n.cfg.preset) || "r6") + ")"
    }));
  }
  if (tipe === "folder" && typeof semuaObjekKota !== "undefined") {
    const dasar = typeof daftarFolderOutliner !== "undefined"
      ? daftarFolderOutliner
      : Array.of("Folder Utama");
    const gabung = dasar.concat(
      semuaObjekKota.map(o => o.userData.folder || "Folder Utama")
    );
    const unik = Array.from(new Set(gabung));
    return unik.map(f => ({ value: f, label: "Folder: " + f }));
  }
  if (tipe === "object" && typeof semuaObjekKota !== "undefined") {
    return semuaObjekKota.map((m, i) => {
      const nm = m.userData.namaCustom || m.userData.jenis;
      return { value: nm, label: nm + " (#" + (i + 1) + ")" };
    });
  }
  return Array.of();
}

function cariDaftarNodeTarget(anim, sendi) {
  if (!anim) return Array.of();
  if (anim.targetTipe === "folder" && typeof semuaObjekKota !== "undefined") {
    return semuaObjekKota.filter(
      o => (o.userData.folder || "Folder Utama") === anim.targetNama
    );
  }
  let root = null;
  if (anim.targetTipe === "player" && typeof player !== "undefined") {
    root = player.userData.rigR6 || player;
  } else if (
    anim.targetTipe === "npc" &&
    typeof daftarNpcPlot !== "undefined"
  ) {
    const npc = daftarNpcPlot.find(
      n => n.id === anim.targetNama || n.nama === anim.targetNama
    );
    if (npc && npc.mesh) root = npc.mesh;
  } else if (
    anim.targetTipe === "object" &&
    typeof semuaObjekKota !== "undefined"
  ) {
    root = semuaObjekKota.find(
      m => (m.userData.namaCustom || m.userData.jenis) === anim.targetNama
    ) || null;
  }
  if (!root) return Array.of();
  if (sendi === "root") return Array.of(root);
  const limbs = root.userData && root.userData.limbs;
  if (limbs && Object.prototype.hasOwnProperty.call(limbs, sendi)) {
    const desc = Object.getOwnPropertyDescriptor(limbs, sendi);
    return Array.of((desc && desc.value) || root);
  }
  return Array.of(root);
}

function cariNodeSendi(anim, sendi) {
  return cariDaftarNodeTarget(anim, sendi).at(0) || null;
}

function isRigKarakter(anim) {
  return !!anim && (anim.targetTipe === "player" || anim.targetTipe === "npc");
}

function sampelPose(anim, sendi, frame) {
  const list = anim.keyframes
    .filter(k => k.sendi === sendi)
    .sort((a, b) => a.frame - b.frame);
  if (!list.length) {
    return { pos: vec0(), rot: vec0(), scl: vec1() };
  }
  if (frame <= list.at(0).frame) {
    const f0 = list.at(0);
    return {
      pos: (f0.pos || vec0()).slice(),
      rot: (f0.rot || vec0()).slice(),
      scl: (f0.scl || vec1()).slice()
    };
  }
  const last = list.at(-1);
  if (frame >= last.frame) {
    return {
      pos: (last.pos || vec0()).slice(),
      rot: (last.rot || vec0()).slice(),
      scl: (last.scl || vec1()).slice()
    };
  }
  for (let i = 0; i < list.length - 1; i++) {
    const a = list.at(i);
    const b = list.at(i + 1);
    if (frame >= a.frame && frame <= b.frame) {
      const span = Math.max(0.001, b.frame - a.frame);
      const u = hitungEase(
        (frame - a.frame) / span,
        a.easing || "CubicV2",
        a.arah || "InOut"
      );
      const pA = a.pos || vec0();
      const pB = b.pos || vec0();
      const rA = a.rot || vec0();
      const rB = b.rot || vec0();
      const sA = a.scl || vec1();
      const sB = b.scl || vec1();
      return {
        pos: Array.of(
          pA.at(0) + (pB.at(0) - pA.at(0)) * u,
          pA.at(1) + (pB.at(1) - pA.at(1)) * u,
          pA.at(2) + (pB.at(2) - pA.at(2)) * u
        ),
        rot: Array.of(
          rA.at(0) + (rB.at(0) - rA.at(0)) * u,
          rA.at(1) + (rB.at(1) - rA.at(1)) * u,
          rA.at(2) + (rB.at(2) - rA.at(2)) * u
        ),
        scl: Array.of(
          sA.at(0) + (sB.at(0) - sA.at(0)) * u,
          sA.at(1) + (sB.at(1) - sA.at(1)) * u,
          sA.at(2) + (sB.at(2) - sA.at(2)) * u
        )
      };
    }
  }
  return { pos: vec0(), rot: vec0(), scl: vec1() };
}
function terapkanPoseAnim(anim, frame) {
  if (!anim) return;
  const sendiList = isRigKarakter(anim) ? ANIM_SENDI : Array.of("root");
  sendiList.forEach(s => {
    const nodes = cariDaftarNodeTarget(anim, s);
    if (!nodes.length) return;
    const p = sampelPose(anim, s, frame);
    nodes.forEach(node => {
      if (!node.userData._basePos) {
        node.userData._basePos = Array.of(
          node.position.x,
          node.position.y,
          node.position.z
        );
      }
      if (!node.userData._baseScl) {
        node.userData._baseScl = Array.of(
          node.scale.x,
          node.scale.y,
          node.scale.z
        );
      }
      node.matrixAutoUpdate = true;
      const b = node.userData._basePos;
      const bs = node.userData._baseScl;
      node.position.set(
        b.at(0) + p.pos.at(0),
        b.at(1) + p.pos.at(1),
        b.at(2) + p.pos.at(2)
      );
      node.rotation.order = anim.euler || "YXZ";
      node.rotation.set(p.rot.at(0), p.rot.at(1), p.rot.at(2));
      node.scale.set(
        bs.at(0) * p.scl.at(0),
        bs.at(1) * p.scl.at(1),
        bs.at(2) * p.scl.at(2)
      );
    });
  });
  const modalAnim = document.getElementById("anim-studio-modal");
  if (
    modalAnim &&
    getComputedStyle(modalAnim).display !== "none" &&
    typeof updateGimbalAnim3D === "function"
  ) {
    updateGimbalAnim3D();
  } else if (typeof gimbalGroupAnim !== "undefined") {
    gimbalGroupAnim.visible = false;
  }
}

function simpanPoseKeFrame(anim, sendi, field, arr) {
  const f = Math.max(0, Math.min(anim.durasi, Math.round(animFrame)));
  let kf = anim.keyframes.find(
    k => k.sendi === sendi && k.frame === f
  );
  if (!kf) {
    const cur = sampelPose(anim, sendi, f);
    kf = {
      frame: f,
      sendi,
      pos: cur.pos.slice(),
      rot: cur.rot.slice(),
      scl: cur.scl.slice(),
      easing: (animKfPilih && animKfPilih.easing) || "CubicV2",
      arah: (animKfPilih && animKfPilih.arah) || "InOut"
    };
    anim.keyframes.push(kf);
  }
  if (field === "pos") kf.pos = arr.slice();
  if (field === "rot") kf.rot = arr.slice();
  if (field === "scl") kf.scl = arr.slice();
  animKfPilih = kf;
  saveAnim();
  terapkanPoseAnim(anim, f);
}

window.playAnim = function (nama, ulang = true) {
  const anim = daftarAnim.find(a => a.nama === nama);
  if (!anim) return false;
  animIdAktif = anim.id;
  if (ulang) animFrame = 0;
  animPlay = true;
  return true;
};

window.stopAnim = function () {
  animPlay = false;
  if (typeof gimbalGroupAnim !== "undefined") {
    gimbalGroupAnim.visible = false;
  }
};

window.salinEmoteKePlayer = function (idAnim) {
  const src = daftarAnim.find(a => a.id === idAnim) || getAnim();
  if (!src) return;
  const baru = JSON.parse(JSON.stringify(src));
  baru.id = "anim_" + Date.now() + "_" + Math.floor(Math.random() * 999);
  baru.nama = src.nama + " (Player)";
  baru.targetTipe = "player";
  baru.targetNama = "player";
  daftarAnim.push(baru);
  animIdAktif = baru.id;
  saveAnim();
  renderAnimUI();
};

const gimbalGroupAnim = new THREE.Group();
gimbalGroupAnim.visible = false;
if (typeof scene !== "undefined") scene.add(gimbalGroupAnim);

const gimbalHandlesAnim = Array.of();
const gimbalRay = new THREE.Raycaster();
const gimbalMouse = new THREE.Vector2();
let gimbalDragAxis = null;
let gimbalDragStartX = 0;
let gimbalDragStartY = 0;
let gimbalStartVec = vec0();

(function bangunGimbal3DAnim() {
  const sumbuSpek = Array.of(
    {
      axis: 0,
      warna: 0xef4444,
      rot: Array.of(0, 0, -Math.PI / 2),
      pos: Array.of(1.15, 0, 0)
    },
    {
      axis: 1,
      warna: 0x22c55e,
      rot: vec0(),
      pos: Array.of(0, 1.15, 0)
    },
    {
      axis: 2,
      warna: 0x3b82f6,
      rot: Array.of(Math.PI / 2, 0, 0),
      pos: Array.of(0, 0, 1.15)
    }
  );
  sumbuSpek.forEach(s => {
    const mat = new THREE.MeshBasicMaterial({
      color: s.warna,
      depthTest: false,
      transparent: true,
      opacity: 0.92
    });
    const batang = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1.15, 10),
      mat
    );
    batang.position.set(
      s.pos.at(0) * 0.5,
      s.pos.at(1) * 0.5,
      s.pos.at(2) * 0.5
    );
    batang.rotation.set(s.rot.at(0), s.rot.at(1), s.rot.at(2));
    batang.renderOrder = 1200;
    batang.userData = { animAxis: s.axis };

    const ujung = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 14),
      mat
    );
    ujung.position.set(s.pos.at(0), s.pos.at(1), s.pos.at(2));
    ujung.renderOrder = 1201;
    ujung.userData = { animAxis: s.axis };

    const cincin = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.025, 8, 36),
      new THREE.MeshBasicMaterial({
        color: s.warna,
        depthTest: false,
        transparent: true,
        opacity: 0.55
      })
    );
    if (s.axis === 0) cincin.rotation.y = Math.PI / 2;
    if (s.axis === 1) cincin.rotation.x = Math.PI / 2;
    cincin.renderOrder = 1199;
    cincin.userData = { animAxis: s.axis };

    gimbalGroupAnim.add(batang, ujung, cincin);
    gimbalHandlesAnim.push(batang, ujung, cincin);
  });
})();

function updateGimbalAnim3D() {
  const modal = document.getElementById("anim-studio-modal");
  const terbuka = !!modal && getComputedStyle(modal).display !== "none";
  const anim = getAnim();
  if (!terbuka || !anim) {
    gimbalGroupAnim.visible = false;
    return;
  }
  const sendiAktif = isRigKarakter(anim) ? animSendi : "root";
  const node = cariNodeSendi(anim, sendiAktif);
  if (!node) {
    gimbalGroupAnim.visible = false;
    return;
  }
  const wp = new THREE.Vector3();
  node.getWorldPosition(wp);
  gimbalGroupAnim.position.copy(wp);
  gimbalGroupAnim.visible = true;
}

window.addEventListener("pointerdown", e => {
  const modal = document.getElementById("anim-studio-modal");
  if (!modal || getComputedStyle(modal).display === "none") return;
  if (e.target.tagName !== "CANVAS" || e.button !== 0) return;
  if (typeof camera === "undefined") return;

  gimbalMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  gimbalMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  gimbalRay.setFromCamera(gimbalMouse, camera);
  const kena = gimbalRay.intersectObjects(gimbalHandlesAnim, false);
  if (!kena.length) return;

  e.stopImmediatePropagation();
  e.preventDefault();
  const anim = getAnim();
  if (!anim) return;
  if (typeof window.animRekamUndo === "function") window.animRekamUndo();
  const sendiAktif = isRigKarakter(anim) ? animSendi : "root";
  const field = animMode === "translate"
    ? "pos"
    : (animMode === "scale" ? "scl" : "rot");
  const cur = sampelPose(anim, sendiAktif, animFrame);
  gimbalDragAxis = kena.at(0).object.userData.animAxis;
  gimbalDragStartX = e.clientX;
  gimbalDragStartY = e.clientY;
  const dasar = field === "pos"
    ? cur.pos
    : (field === "scl" ? cur.scl : cur.rot);
  gimbalStartVec = dasar.slice();
}, true);

window.addEventListener("pointermove", e => {
  if (gimbalDragAxis === null) return;
  const anim = getAnim();
  if (!anim) return;
  const sendiAktif = isRigKarakter(anim) ? animSendi : "root";
  const field = animMode === "translate"
    ? "pos"
    : (animMode === "scale" ? "scl" : "rot");
  const deltaPx = (e.clientX - gimbalDragStartX) - (e.clientY - gimbalDragStartY);
  const faktor = field === "rot" ? 0.015 : (field === "scl" ? 0.008 : 0.02);
  const next = gimbalStartVec.slice();
  const val = next.at(gimbalDragAxis) + deltaPx * faktor;
  next.splice(gimbalDragAxis, 1, field === "scl" ? Math.max(0.1, val) : val);
  simpanPoseKeFrame(anim, sendiAktif, field, next);
  renderAnimUI();
});

window.addEventListener("pointerup", () => {
  gimbalDragAxis = null;
});
function toggleModalAnimator() {
  const el = document.getElementById("anim-studio-modal");
  if (!el) return;
  const buka = getComputedStyle(el).display === "none";
  el.style.display = buka ? "block" : "none";
  if (buka) {
    renderAnimUI();
    updateGimbalAnim3D();
  } else {
    gimbalGroupAnim.visible = false;
  }
}
window.toggleModalAnimator = toggleModalAnimator;
window.bukaAnimationEditor = toggleModalAnimator;

function pasangTombolAnim() {
  const box = document.getElementById("box-generator");
  let btn = document.getElementById("btn-buka-animator");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "btn-buka-animator";
    btn.textContent = "Animation Editor Pro";
    btn.onclick = toggleModalAnimator;
  }
  if (box) {
    const body = box.querySelector(".panel-body") || box;
    btn.style.cssText = Array.of(
      "background:linear-gradient(135deg,#0284c7,#6366f1);",
      "color:#fff;border:none;margin-top:6px;"
    ).join("");
    if (body.lastElementChild !== btn) {
      body.appendChild(btn);
    }
    return;
  }
  if (!btn.parentNode) {
    btn.style.cssText = Array.of(
      "position:fixed;left:14px;bottom:14px;width:auto;margin:0;",
      "padding:8px 12px;border-radius:10px;z-index:9998;",
      "background:#0284c7;color:#fff;border:1px solid #38bdf8;"
    ).join("");
    document.body.appendChild(btn);
  }
}

function buatPanelAnim() {
  if (document.getElementById("anim-studio-modal")) return;
  const panel = document.createElement("div");
  panel.id = "anim-studio-modal";
  panel.style.cssText = Array.of(
    "position:fixed;bottom:16px;left:16px;width:540px;",
    "max-width:96vw;max-height:84vh;overflow-y:auto;resize:both;",
    "background:#0f172a;color:#f8fafc;",
    "border:2px solid #38bdf8;border-radius:12px;",
    "z-index:9999;display:none;pointer-events:auto;",
    "font-size:12px;box-shadow:0 16px 42px rgba(0,0,0,0.85);"
  ).join("");
  panel.addEventListener("pointerdown", e => e.stopPropagation());

  const head = document.createElement("div");
  head.style.cssText = Array.of(
    "display:flex;justify-content:space-between;align-items:center;",
    "padding:8px 10px;background:#1e293b;cursor:grab;",
    "border-radius:10px 10px 0 0;user-select:none;"
  ).join("");
  head.innerHTML =
    "<b style='color:#38bdf8;'>MOON ANIMATOR PRO X (ROBLOX STUDIO SUITE)</b>";

  const btnX = document.createElement("button");
  btnX.textContent = "X";
  btnX.style.cssText =
    "width:auto;margin:0;padding:2px 8px;background:#dc2626;color:#fff;";
  btnX.onclick = toggleModalAnimator;
  head.appendChild(btnX);

  const body = document.createElement("div");
  body.id = "anim-body";
  body.style.cssText = "padding:10px;display:grid;gap:7px;";

  panel.append(head, body);
  document.body.appendChild(panel);

  let dragPanel = false;
  let sx = 0, sy = 0, ol = 0, ot = 0;

  head.addEventListener("pointerdown", e => {
    if (e.target === btnX) return;
    dragPanel = true;
    const r = panel.getBoundingClientRect();
    panel.style.bottom = "auto";
    panel.style.transform = "none";
    panel.style.left = r.left + "px";
    panel.style.top = r.top + "px";
    sx = e.clientX;
    sy = e.clientY;
    ol = r.left;
    ot = r.top;
  });

  window.addEventListener("pointermove", e => {
    if (dragPanel) {
      panel.style.left =
        Math.max(0, Math.min(window.innerWidth - 100, ol + e.clientX - sx)) + "px";
      panel.style.top =
        Math.max(0, Math.min(window.innerHeight - 40, ot + e.clientY - sy)) + "px";
      return;
    }
    if (!animDragMode || !animTrackEl) return;
    const anim = getAnim();
    if (!anim) return;
    const r = animTrackEl.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const f = Math.round(u * anim.durasi);
    const pct = (f / Math.max(1, anim.durasi)) * 100 + "%";
    const info = document.getElementById("anim-frame-info");

    if (animDragMode === "star" && animKfPilih && animDragStar) {
      animKfPilih.frame = f;
      animDragStar.style.left = pct;
      animFrame = f;
      if (animHeadEl) animHeadEl.style.left = pct;
      if (info) {
        info.textContent = "Frame " + f + " / " + anim.durasi +
          " (" + (f / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";
      }
      terapkanPoseAnim(anim, f);
    } else if (animDragMode === "scrub" && animHeadEl) {
      animFrame = f;
      animHeadEl.style.left = pct;
      if (info) {
        info.textContent = "Frame " + f + " / " + anim.durasi +
          " (" + (f / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";
      }
      terapkanPoseAnim(anim, f);
    }
  });

  window.addEventListener("pointerup", () => {
    if (animDragMode === "star") {
      saveAnim();
      renderAnimUI();
    }
    dragPanel = false;
    animDragMode = null;
    animDragStar = null;
  });
}

function buatBintangKeyframe(kf, durasi) {
  const star = document.createElement("div");
  const pct = (kf.frame / Math.max(1, durasi)) * 100;
  const dipilih = kf === animKfPilih;
  const warna = dipilih ? "#facc15" : "#38bdf8";
  star.title =
    "Frame " + kf.frame + " (" + kf.easing + " " + (kf.arah || "InOut") +
    ") - drag geser, 2x klik hapus";
  star.style.cssText = Array.of(
    "position:absolute;top:11px;width:20px;height:20px;",
    "margin-left:-10px;cursor:grab;user-select:none;",
    "display:flex;align-items:center;justify-content:center;",
    "left:" + pct + "%"
  ).join("");
  star.innerHTML = Array.of(
    "<svg width='17' height='17' viewBox='0 0 24 24'",
    " fill='" + warna + "' stroke='#0f172a' stroke-width='1.6'>",
    "<polygon points='12 2 15.1 8.3 22 9.3 17 14.1 ",
    "18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2'/>",
    "</svg>"
  ).join("");
  return star;
}

function toggleModalAnimator() {
  const el = document.getElementById("anim-studio-modal");
  if (!el) return;
  const buka = getComputedStyle(el).display === "none";
  el.style.display = buka ? "block" : "none";
  if (buka) {
    renderAnimUI();
    updateGimbalAnim3D();
  } else {
    gimbalGroupAnim.visible = false;
  }
}
window.toggleModalAnimator = toggleModalAnimator;
window.bukaAnimationEditor = toggleModalAnimator;

function pasangTombolAnim() {
  const box = document.getElementById("box-generator");
  let btn = document.getElementById("btn-buka-animator");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "btn-buka-animator";
    btn.textContent = "Animation Editor Pro";
    btn.onclick = toggleModalAnimator;
  }
  if (box) {
    const body = box.querySelector(".panel-body") || box;
    btn.style.cssText = Array.of(
      "background:linear-gradient(135deg,#0284c7,#6366f1);",
      "color:#fff;border:none;margin-top:6px;"
    ).join("");
    if (body.lastElementChild !== btn) {
      body.appendChild(btn);
    }
    return;
  }
  if (!btn.parentNode) {
    btn.style.cssText = Array.of(
      "position:fixed;left:14px;bottom:14px;width:auto;margin:0;",
      "padding:8px 12px;border-radius:10px;z-index:9998;",
      "background:#0284c7;color:#fff;border:1px solid #38bdf8;"
    ).join("");
    document.body.appendChild(btn);
  }
}

function buatPanelAnim() {
  if (document.getElementById("anim-studio-modal")) return;
  const panel = document.createElement("div");
  panel.id = "anim-studio-modal";
  panel.style.cssText = Array.of(
    "position:fixed;bottom:16px;left:16px;width:540px;",
    "max-width:96vw;max-height:84vh;overflow-y:auto;resize:both;",
    "background:#0f172a;color:#f8fafc;",
    "border:2px solid #38bdf8;border-radius:12px;",
    "z-index:9999;display:none;pointer-events:auto;",
    "font-size:12px;box-shadow:0 16px 42px rgba(0,0,0,0.85);"
  ).join("");
  panel.addEventListener("pointerdown", e => e.stopPropagation());

  const head = document.createElement("div");
  head.style.cssText = Array.of(
    "display:flex;justify-content:space-between;align-items:center;",
    "padding:8px 10px;background:#1e293b;cursor:grab;",
    "border-radius:10px 10px 0 0;user-select:none;"
  ).join("");
  head.innerHTML =
    "<b style='color:#38bdf8;'>MOON ANIMATOR PRO X (ROBLOX STUDIO SUITE)</b>";

  const btnX = document.createElement("button");
  btnX.textContent = "X";
  btnX.style.cssText =
    "width:auto;margin:0;padding:2px 8px;background:#dc2626;color:#fff;";
  btnX.onclick = toggleModalAnimator;
  head.appendChild(btnX);

  const body = document.createElement("div");
  body.id = "anim-body";
  body.style.cssText = "padding:10px;display:grid;gap:7px;";

  panel.append(head, body);
  document.body.appendChild(panel);
  let dragPanel = false;
  let sx = 0, sy = 0, ol = 0, ot = 0;

  head.addEventListener("pointerdown", e => {
    if (e.target === btnX) return;
    dragPanel = true;
    const r = panel.getBoundingClientRect();
    panel.style.bottom = "auto";
    panel.style.transform = "none";
    panel.style.left = r.left + "px";
    panel.style.top = r.top + "px";
    sx = e.clientX;
    sy = e.clientY;
    ol = r.left;
    ot = r.top;
  });

  window.addEventListener("pointermove", e => {
    if (dragPanel) {
      panel.style.left =
        Math.max(0, Math.min(window.innerWidth - 100, ol + e.clientX - sx)) + "px";
      panel.style.top =
        Math.max(0, Math.min(window.innerHeight - 40, ot + e.clientY - sy)) + "px";
      return;
    }
    if (!animDragMode || !animTrackEl) return;
    const anim = getAnim();
    if (!anim) return;
    const r = animTrackEl.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const f = Math.round(u * anim.durasi);
    const pct = (f / Math.max(1, anim.durasi)) * 100 + "%";
    const info = document.getElementById("anim-frame-info");

    if (animDragMode === "star" && animKfPilih && animDragStar) {
      animKfPilih.frame = f;
      animDragStar.style.left = pct;
      animFrame = f;
      if (animHeadEl) animHeadEl.style.left = pct;
      if (info) {
        info.textContent = "Frame " + f + " / " + anim.durasi +
          " (" + (f / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";
      }
      terapkanPoseAnim(anim, f);
    } else if (animDragMode === "scrub" && animHeadEl) {
      animFrame = f;
      animHeadEl.style.left = pct;
      if (info) {
        info.textContent = "Frame " + f + " / " + anim.durasi +
          " (" + (f / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";
      }
      terapkanPoseAnim(anim, f);
    }
  });

  window.addEventListener("pointerup", () => {
    if (animDragMode === "star") {
      saveAnim();
      renderAnimUI();
    }
    dragPanel = false;
    animDragMode = null;
    animDragStar = null;
  });
}

function buatBintangKeyframe(kf, durasi) {
  const star = document.createElement("div");
  const pct = (kf.frame / Math.max(1, durasi)) * 100;
  const dipilih = kf === animKfPilih;
  const warna = dipilih ? "#facc15" : "#38bdf8";
  star.title =
    "Frame " + kf.frame + " (" + kf.easing + " " + (kf.arah || "InOut") +
    ") - drag geser, 2x klik hapus";
  star.style.cssText = Array.of(
    "position:absolute;top:11px;width:20px;height:20px;",
    "margin-left:-10px;cursor:grab;user-select:none;",
    "display:flex;align-items:center;justify-content:center;",
    "left:" + pct + "%"
  ).join("");
  star.innerHTML = Array.of(
    "<svg width='17' height='17' viewBox='0 0 24 24'",
    " fill='" + warna + "' stroke='#0f172a' stroke-width='1.6'>",
    "<polygon points='12 2 15.1 8.3 22 9.3 17 14.1 ",
    "18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2'/>",
    "</svg>"
  ).join("");
  return star;
}
function renderAnimUI() {
  const body = document.getElementById("anim-body");
  const anim = getAnim();
  if (!body || !anim) return;
  body.innerHTML = "";

  const rigMode = isRigKarakter(anim);
  const sendiAktif = rigMode ? animSendi : "root";
  const kfDiFrame = anim.keyframes.find(
    k => k.sendi === sendiAktif && k.frame === Math.round(animFrame)
  );
  if (kfDiFrame) animKfPilih = kfDiFrame;

  const rowTop = document.createElement("div");
  rowTop.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;";

  const selAnim = document.createElement("select");
  selAnim.style.cssText = "width:auto;margin:0;flex:1;";
  daftarAnim.forEach(a => {
    const o = document.createElement("option");
    o.value = a.id;
    o.textContent = a.nama + " (" + a.targetTipe + ")";
    selAnim.appendChild(o);
  });
  selAnim.value = anim.id;
  selAnim.onchange = () => {
    animIdAktif = selAnim.value;
    animFrame = 0;
    animKfPilih = null;
    renderAnimUI();
  };

  const btnNew = document.createElement("button");
  btnNew.textContent = "+ Baru";
  btnNew.style.cssText = "width:auto;margin:0;padding:4px 8px;";
  btnNew.onclick = () => {
    const nm = prompt("Nama animasi:", "Emote " + (daftarAnim.length + 1));
    if (!nm) return;
    const baru = animDefault(nm);
    daftarAnim.push(baru);
    animIdAktif = baru.id;
    saveAnim();
    renderAnimUI();
  };

  const btnEmote = document.createElement("button");
  btnEmote.textContent = "-> Player";
  btnEmote.style.cssText =
    "width:auto;margin:0;padding:4px 8px;background:#7e22ce;";
  btnEmote.onclick = () => window.salinEmoteKePlayer(anim.id);

  const btnPlay = document.createElement("button");
  btnPlay.textContent = animPlay ? "Pause" : "Play";
  btnPlay.style.cssText =
    "width:auto;margin:0;padding:4px 10px;background:#16a34a;";
  btnPlay.onclick = () => {
    animPlay = !animPlay;
    btnPlay.textContent = animPlay ? "Pause" : "Play";
  };

  rowTop.append(selAnim, btnNew, btnEmote, btnPlay);
  body.appendChild(rowTop);

  const rowTarget = document.createElement("div");
  rowTarget.style.cssText =
    "display:grid;grid-template-columns:110px 1fr 74px 58px auto;gap:4px;" +
    "align-items:center;";

  const selTipe = document.createElement("select");
  selTipe.style.margin = "0";
  Array.of(
    Array.of("player", "Player"),
    Array.of("npc", "NPC"),
    Array.of("object", "Objek 3D"),
    Array.of("folder", "Grup Folder")
  ).forEach(pair => {
    const o = document.createElement("option");
    o.value = pair.at(0);
    o.textContent = pair.at(1);
    selTipe.appendChild(o);
  });
  selTipe.value = anim.targetTipe || "player";

  const selNama = document.createElement("select");
  selNama.style.margin = "0";
  const opsiTarget = daftarTargetAnim(selTipe.value);
  opsiTarget.forEach(item => {
    const o = document.createElement("option");
    o.value = item.value;
    o.textContent = item.label;
    selNama.appendChild(o);
  });
  if (opsiTarget.some(x => x.value === anim.targetNama)) {
    selNama.value = anim.targetNama;
  } else if (opsiTarget.length) {
    anim.targetNama = opsiTarget.at(0).value;
    selNama.value = anim.targetNama;
  }

  selTipe.onchange = () => {
    anim.targetTipe = selTipe.value;
    const listBaru = daftarTargetAnim(anim.targetTipe);
    anim.targetNama = listBaru.length ? listBaru.at(0).value : "";
    saveAnim();
    renderAnimUI();
  };
  selNama.onchange = () => {
    anim.targetNama = selNama.value;
    saveAnim();
    terapkanPoseAnim(anim, animFrame);
  };

  const inpDur = document.createElement("input");
  inpDur.type = "number";
  inpDur.min = "10";
  inpDur.max = "36000";
  inpDur.value = String(anim.durasi || 60);
  inpDur.style.margin = "0";
  inpDur.onchange = () => {
    anim.durasi = Math.max(10, parseInt(inpDur.value, 10) || 60);
    if (animFrame > anim.durasi) animFrame = anim.durasi;
    saveAnim();
    renderAnimUI();
  };

  const inpFps = document.createElement("input");
  inpFps.type = "number";
  inpFps.min = "5";
  inpFps.max = "120";
  inpFps.value = String(anim.fps || ANIM_FPS);
  inpFps.style.margin = "0";
  inpFps.onchange = () => {
    anim.fps = Math.max(5, Math.min(120, parseInt(inpFps.value, 10) || 30));
    saveAnim();
    renderAnimUI();
  };

  const btnLoop = document.createElement("button");
  btnLoop.textContent = anim.loop ? "Loop: ON" : "Loop: OFF";
  btnLoop.style.cssText =
    "width:auto;margin:0;padding:4px 7px;background:" +
    (anim.loop ? "#0284c7" : "#334155") + ";";
  btnLoop.onclick = () => {
    anim.loop = !anim.loop;
    saveAnim();
    renderAnimUI();
  };

  rowTarget.append(selTipe, selNama, inpDur, inpFps, btnLoop);
  body.appendChild(rowTarget);
  renderAnimControlsBagian(body, anim, rigMode, sendiAktif);
}
function renderAnimControlsBagian(body, anim, rigMode, sendiAktif) {
  const rowPart = document.createElement("div");
  rowPart.style.cssText =
    "display:grid;grid-template-columns:1fr 1fr 1fr 80px;gap:4px;";

  const selSendi = document.createElement("select");
  selSendi.style.margin = "0";
  (rigMode ? ANIM_SENDI : Array.of("root")).forEach(s => {
    const o = document.createElement("option");
    o.value = s;
    o.textContent = s;
    selSendi.appendChild(o);
  });
  selSendi.value = sendiAktif;
  selSendi.onchange = () => {
    animSendi = selSendi.value;
    animKfPilih = null;
    renderAnimUI();
    updateGimbalAnim3D();
  };

  const selMode = document.createElement("select");
  selMode.style.margin = "0";
  Array.of(
    Array.of("rotate", "Rotate (Gimbal)"),
    Array.of("translate", "Move (Gimbal)"),
    Array.of("scale", "Size (Gimbal)")
  ).forEach(pair => {
    const o = document.createElement("option");
    o.value = pair.at(0);
    o.textContent = pair.at(1);
    selMode.appendChild(o);
  });
  selMode.value = animMode;
  selMode.onchange = () => {
    animMode = selMode.value;
    renderAnimUI();
  };

  const selEase = document.createElement("select");
  selEase.style.margin = "0";
  ANIM_EASING.forEach(e => {
    const o = document.createElement("option");
    o.value = e;
    o.textContent = e;
    selEase.appendChild(o);
  });
  selEase.value = (animKfPilih && animKfPilih.easing) || "CubicV2";
  selEase.onchange = () => {
    if (animKfPilih) {
      animKfPilih.easing = selEase.value;
      saveAnim();
    }
  };

  const selArah = document.createElement("select");
  selArah.style.margin = "0";
  ANIM_ARAH.forEach(d => {
    const o = document.createElement("option");
    o.value = d;
    o.textContent = d;
    selArah.appendChild(o);
  });
  selArah.value = (animKfPilih && animKfPilih.arah) || "InOut";
  selArah.onchange = () => {
    if (animKfPilih) {
      animKfPilih.arah = selArah.value;
      saveAnim();
    }
  };

  rowPart.append(selSendi, selMode, selEase, selArah);
  body.appendChild(rowPart);

  const field = animMode === "translate"
    ? "pos"
    : (animMode === "scale" ? "scl" : "rot");
  const sampled = sampelPose(anim, sendiAktif, animFrame);
  const sumber = field === "pos"
    ? sampled.pos
    : (field === "scl" ? sampled.scl : sampled.rot);
  const cur = sumber.slice();
  const minV = field === "scl" ? 0.1 : (field === "pos" ? -10 : -3.14);
  const maxV = field === "scl" ? 4 : (field === "pos" ? 10 : 3.14);

  Array.of("X", "Y", "Z").forEach((axis, i) => {
    const wrap = document.createElement("label");
    wrap.style.cssText =
      "display:grid;grid-template-columns:22px 1fr 48px;gap:6px;" +
      "align-items:center;";
    const sp = document.createElement("span");
    sp.textContent = axis;
    const rng = document.createElement("input");
    rng.type = "range";
    rng.min = String(minV);
    rng.max = String(maxV);
    rng.step = "0.02";
    rng.value = String(cur.at(i));
    rng.style.margin = "0";
    const num = document.createElement("span");
    num.textContent = cur.at(i).toFixed(2);
    rng.oninput = () => {
      cur.splice(i, 1, parseFloat(rng.value));
      num.textContent = cur.at(i).toFixed(2);
      simpanPoseKeFrame(anim, sendiAktif, field, cur);
    };
    wrap.append(sp, rng, num);
    body.appendChild(wrap);
  });

  const rowKf = document.createElement("div");
  rowKf.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;";
  const tombolAksi = Array.of(
    Array.of("+ Keyframe", () => {
      if (typeof window.animRekamUndo === "function") window.animRekamUndo();
      simpanPoseKeFrame(anim, sendiAktif, field, cur);
      renderAnimUI();
    }),
    Array.of("Copy KF", () => {
      if (animKfPilih) {
        animClipboardKf = JSON.parse(JSON.stringify(animKfPilih));
      }
    }),
    Array.of("Paste KF", () => {
      if (!animClipboardKf) return;
      if (typeof window.animRekamUndo === "function") window.animRekamUndo();
      const f = Math.round(animFrame);
      anim.keyframes = anim.keyframes.filter(
        k => !(k.sendi === sendiAktif && k.frame === f)
      );
      const baru = JSON.parse(JSON.stringify(animClipboardKf));
      baru.frame = f;
      baru.sendi = sendiAktif;
      anim.keyframes.push(baru);
      animKfPilih = baru;
      saveAnim();
      terapkanPoseAnim(anim, f);
      renderAnimUI();
    }),
    Array.of("Mirror L<->R", () => {
      const pasangan = new Map(
        Array.of(
          Array.of("armL", "armR"),
          Array.of("armR", "armL"),
          Array.of("legL", "legR"),
          Array.of("legR", "legL")
        )
      );
      const lawan = pasangan.get(sendiAktif);
      if (!lawan) return;
      if (typeof window.animRekamUndo === "function") window.animRekamUndo();
      const p = sampelPose(anim, sendiAktif, animFrame);
      simpanPoseKeFrame(
        anim,
        lawan,
        "rot",
        Array.of(p.rot.at(0), -p.rot.at(1), -p.rot.at(2))
      );
      animSendi = lawan;
      renderAnimUI();
    }),
    Array.of("Reset Part", () => {
      if (typeof window.animRekamUndo === "function") window.animRekamUndo();
      simpanPoseKeFrame(
        anim,
        sendiAktif,
        field,
        field === "scl" ? vec1() : vec0()
      );
      renderAnimUI();
    })
  );
  tombolAksi.forEach(pair => {
    const b = document.createElement("button");
    b.textContent = pair.at(0);
    b.style.cssText = "width:auto;margin:0;padding:3px 7px;";
    b.onclick = pair.at(1);
    rowKf.appendChild(b);
  });
  body.appendChild(rowKf);
  renderAnimTimelineBagian(body, anim, sendiAktif);
}

function renderAnimTimelineBagian(body, anim, sendiAktif) {
  const track = document.createElement("div");
  animTrackEl = track;
  body.appendChild(track);
}

loadAnim();
buatPanelAnim();
pasangTombolAnim();

(function loopAnim() {
  requestAnimationFrame(loopAnim);
  const now = performance.now();
  const dt = Math.min(0.05, (now - _lastAnimMs) / 1000);
  _lastAnimMs = now;
  pasangTombolAnim();
  const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
  if (pid !== _lastAnimPid) {
    loadAnim(pid);
    renderAnimUI();
  }
  const anim = getAnim();
  if (!anim) return;
  if (animPlay) {
    const spd = typeof window.animSpeed === "number" ? window.animSpeed : 1.0;
    animFrame += dt * (anim.fps || ANIM_FPS) * spd;
    if (animFrame > anim.durasi) {
      animFrame = anim.loop ? 0 : anim.durasi;
      if (!anim.loop) animPlay = false;
    }
    if (animHeadEl) {
      animHeadEl.style.left =
        (animFrame / Math.max(1, anim.durasi)) * 100 + "%";
    }
    const info = document.getElementById("anim-frame-info");
    if (info) {
      info.textContent =
        "Frame " + Math.round(animFrame) + " / " + anim.durasi +
        " (" + (animFrame / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";
    }
    terapkanPoseAnim(anim, animFrame);
  }
  updateGimbalAnim3D();
})();
(function initMoonAnimatorUltimateSuite() {
  const SEMUA_PART_R6 = Array.of("headGroup", "torso", "armL", "armR", "legL", "legR");
  const LABEL_PART = {
    root: "Root (Utuh)",
    headGroup: "Head",
    torso: "Torso",
    armL: "Left Arm",
    armR: "Right Arm",
    legL: "Left Leg",
    legR: "Right Leg"
  };

  window.animSendiList = Array.of(animSendi);
  window.animMultiMode = false;
  window.animSpeed = 1.0;
  window.animSpaceMode = "local";
  window.animOnionOn = false;
  window.animIkOn = false;
  window.animZoom = 1.0;
  window.animBulkClip = Array.of();
  window.animGroupDragKfs = Array.of();

  const _animUndoStack = Array.of();
  const _animRedoStack = Array.of();
  const _onionGroup = new THREE.Group();
  if (typeof scene !== "undefined") scene.add(_onionGroup);

  const raySendi = new THREE.Raycaster();
  const mouseSendi = new THREE.Vector2();
  const highlightAsliMap = new WeakMap();

  function isFullBodySelected(anim) {
    if (!isRigKarakter(anim)) return false;
    return SEMUA_PART_R6.every(p => window.animSendiList.includes(p));
  }

  window.animRekamUndo = function () {
    const a = getAnim();
    if (!a) return;
    _animUndoStack.push(JSON.stringify(a.keyframes));
    if (_animUndoStack.length > 40) _animUndoStack.shift();
    _animRedoStack.length = 0;
  };

  window.animUndo = function () {
    const a = getAnim();
    if (!a || !_animUndoStack.length) return;
    _animRedoStack.push(JSON.stringify(a.keyframes));
    a.keyframes = JSON.parse(_animUndoStack.pop());
    saveAnim();
    terapkanPoseAnim(a, animFrame);
    renderAnimUI();
  };

  window.animRedo = function () {
    const a = getAnim();
    if (!a || !_animRedoStack.length) return;
    _animUndoStack.push(JSON.stringify(a.keyframes));
    a.keyframes = JSON.parse(_animRedoStack.pop());
    saveAnim();
    terapkanPoseAnim(a, animFrame);
    renderAnimUI();
  };

  function terapkanLayoutRobloxDock() {
    const modal = document.getElementById("anim-studio-modal");
    if (!modal || modal.dataset.rbxDocked === "1") return;
    modal.dataset.rbxDocked = "1";
    modal.style.cssText = Array.of(
      "position:fixed;bottom:8px;left:50%;transform:translateX(-50%);",
      "width:96vw;max-width:1180px;max-height:48vh;overflow-y:auto;resize:both;",
      "background:rgba(15,23,42,0.95);backdrop-filter:blur(10px);",
      "color:#f8fafc;border:2px solid #38bdf8;border-radius:12px;",
      "z-index:9999;display:none;pointer-events:auto;",
      "font-size:11px;box-shadow:0 -10px 35px rgba(0,0,0,0.85);"
    ).join("");
  }
  terapkanLayoutRobloxDock();

  if (typeof animasikanRigR6 === "function" && !animasikanRigR6._lockAnimEdit) {
    const _asliAnimR6 = animasikanRigR6;
    animasikanRigR6 = function (rig, gerak, udara, pegangTool, waktu) {
      const modal = document.getElementById("anim-studio-modal");
      if (modal && getComputedStyle(modal).display !== "none") return;
      _asliAnimR6(rig, gerak, udara, pegangTool, waktu);
    };
    animasikanRigR6._lockAnimEdit = true;
  }
  function bersihkanHighlightSendi(anim) {
    if (!anim || !isRigKarakter(anim)) return;
    ANIM_SENDI.forEach(s => {
      const node = cariNodeSendi(anim, s);
      if (!node) return;
      node.traverse(child => {
        if (child.isMesh && child.material && child.material.emissive) {
          const lama = highlightAsliMap.get(child);
          child.material.emissive.setHex(lama !== undefined ? lama : 0x000000);
        }
      });
    });
  }

  function terapkanHighlightSendi(anim) {
    bersihkanHighlightSendi(anim);
    if (!anim || !isRigKarakter(anim)) return;
    const modal = document.getElementById("anim-studio-modal");
    if (!modal || getComputedStyle(modal).display === "none") return;

    window.animSendiList.forEach(s => {
      const node = cariNodeSendi(anim, s);
      if (!node) return;
      node.traverse(child => {
        if (child.isMesh && child.material && child.material.emissive) {
          if (!highlightAsliMap.has(child)) {
            highlightAsliMap.set(child, child.material.emissive.getHex());
          }
          child.material.emissive.setHex(0x0284c7);
        }
      });
    });
  }

  function prosesPilihSendiDariLayar(clientX, clientY, pakaiMulti) {
    const modal = document.getElementById("anim-studio-modal");
    if (!modal || getComputedStyle(modal).display === "none") return false;
    const anim = getAnim();
    if (!anim || !isRigKarakter(anim) || typeof camera === "undefined") return false;

    const rootNode = cariNodeSendi(anim, "root");
    if (rootNode) rootNode.updateMatrixWorld(true);

    mouseSendi.x = (clientX / window.innerWidth) * 2 - 1;
    mouseSendi.y = -(clientY / window.innerHeight) * 2 + 1;
    raySendi.setFromCamera(mouseSendi, camera);

    const kandidat = Array.of();
    const petaMeshKeSendi = new Map();
    SEMUA_PART_R6.forEach(s => {
      const node = cariNodeSendi(anim, s);
      if (!node) return;
      node.traverse(child => {
        if (child.isMesh) {
          kandidat.push(child);
          petaMeshKeSendi.set(child, s);
        }
      });
    });

    const kenaTubuh = raySendi.intersectObjects(kandidat, false);
    if (!kenaTubuh.length) return false;

    if (typeof gimbalHandlesAnim !== "undefined" && gimbalGroupAnim.visible) {
      const kenaGimbal = raySendi.intersectObjects(gimbalHandlesAnim, false);
      if (kenaGimbal.length > 0 && kenaGimbal.at(0).distance < kenaTubuh.at(0).distance - 0.15) {
        return false;
      }
    }

    const sendiKena = petaMeshKeSendi.get(kenaTubuh.at(0).object);
    if (!sendiKena) return false;

    if (pakaiMulti) {
      if (window.animSendiList.includes(sendiKena)) {
        if (window.animSendiList.length > 1) {
          window.animSendiList = window.animSendiList.filter(x => x !== sendiKena);
        }
      } else {
        window.animSendiList.push(sendiKena);
      }
    } else {
      window.animSendiList = Array.of(sendiKena);
    }

    animSendi = isFullBodySelected(anim)
      ? "root"
      : window.animSendiList.at(window.animSendiList.length - 1);
    animKfPilih = null;
    terapkanHighlightSendi(anim);
    if (typeof renderAnimUI === "function") renderAnimUI();
    if (typeof updateGimbalAnim3D === "function") updateGimbalAnim3D();
    return true;
  }

  Array.of("pointerdown", "mousedown").forEach(evName => {
    window.addEventListener(evName, e => {
      if (e.target.tagName !== "CANVAS" || e.button !== 0) return;
      const berhasil = prosesPilihSendiDariLayar(
        e.clientX,
        e.clientY,
        e.shiftKey || window.animMultiMode
      );
      if (berhasil) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    }, true);
  });

  updateGimbalAnim3D = function () {
    const modal = document.getElementById("anim-studio-modal");
    const terbuka = !!modal && getComputedStyle(modal).display !== "none";
    const anim = getAnim();
    if (!terbuka || !anim) {
      gimbalGroupAnim.visible = false;
      return;
    }

    let targetNode = null;
    if (isRigKarakter(anim) && isFullBodySelected(anim)) {
      targetNode = cariNodeSendi(anim, "root");
      if (targetNode) {
        const wp = new THREE.Vector3();
        targetNode.getWorldPosition(wp);
        gimbalGroupAnim.position.copy(wp);
      }
    } else if (isRigKarakter(anim) && window.animSendiList.length > 1) {
      const pusat = new THREE.Vector3();
      const wp = new THREE.Vector3();
      let hitung = 0;
      window.animSendiList.forEach(s => {
        const nd = cariNodeSendi(anim, s);
        if (nd) {
          nd.getWorldPosition(wp);
          pusat.add(wp);
          hitung++;
          targetNode = nd;
        }
      });
      if (hitung > 0) gimbalGroupAnim.position.copy(pusat.divideScalar(hitung));
    } else {
      const sendiAktif = isRigKarakter(anim) ? animSendi : "root";
      targetNode = cariNodeSendi(anim, sendiAktif);
      if (targetNode) {
        const wp = new THREE.Vector3();
        targetNode.getWorldPosition(wp);
        gimbalGroupAnim.position.copy(wp);
      }
    }

    if (!targetNode) {
      gimbalGroupAnim.visible = false;
      return;
    }

    if (window.animSpaceMode === "local") {
      const wq = new THREE.Quaternion();
      targetNode.getWorldQuaternion(wq);
      gimbalGroupAnim.quaternion.copy(wq);
    } else {
      gimbalGroupAnim.quaternion.identity();
    }
    gimbalGroupAnim.visible = true;
  };
  function updateOnionSkinning(anim, frame) {
    while (_onionGroup.children.length > 0) {
      _onionGroup.remove(_onionGroup.children.at(0));
    }
    const modal = document.getElementById("anim-studio-modal");
    const terbuka = !!modal && getComputedStyle(modal).display !== "none";
    if (!window.animOnionOn || !terbuka || !anim || !isRigKarakter(anim)) return;

    const daftarFrame = Array.from(new Set(anim.keyframes.map(k => k.frame))).sort((a, b) => a - b);
    const prevF = daftarFrame.filter(f => f < frame).pop();
    const nextF = daftarFrame.find(f => f > frame);

    const buatGhost = (fTarget, warnaHex) => {
      if (fTarget === undefined) return;
      const rootAsli = cariNodeSendi(anim, "root");
      if (!rootAsli) return;
      const matGhost = new THREE.MeshBasicMaterial({
        color: warnaHex,
        transparent: true,
        opacity: 0.25,
        depthWrite: false
      });
      const cloneRoot = new THREE.Group();
      rootAsli.updateMatrixWorld(true);
      cloneRoot.position.copy(rootAsli.getWorldPosition(new THREE.Vector3()));
      cloneRoot.quaternion.copy(rootAsli.getWorldQuaternion(new THREE.Quaternion()));
      cloneRoot.scale.copy(rootAsli.scale);

      SEMUA_PART_R6.forEach(s => {
        const nd = cariNodeSendi(anim, s);
        if (!nd) return;
        const p = sampelPose(anim, s, fTarget);
        const b = nd.userData._basePos || Array.of(nd.position.x, nd.position.y, nd.position.z);
        const gNode = new THREE.Group();
        gNode.position.set(b.at(0) + p.pos.at(0), b.at(1) + p.pos.at(1), b.at(2) + p.pos.at(2));
        gNode.rotation.order = anim.euler || "YXZ";
        gNode.rotation.set(p.rot.at(0), p.rot.at(1), p.rot.at(2));
        nd.children.forEach(ch => {
          if (ch.isMesh && ch.geometry) {
            const gm = new THREE.Mesh(ch.geometry, matGhost);
            gm.position.copy(ch.position);
            gm.rotation.copy(ch.rotation);
            gm.scale.copy(ch.scale);
            gNode.add(gm);
          }
        });
        cloneRoot.add(gNode);
      });
      _onionGroup.add(cloneRoot);
    };

    buatGhost(prevF, 0xef4444);
    buatGhost(nextF, 0x22c55e);
  }

  let _lastTriggeredEventFrame = -1;

  function terapkanPropertiTambahanDanEvent(anim, frame) {
    if (!anim) return;
    const propKfs = (anim.propKeyframes || Array.of()).sort((a, b) => a.frame - b.frame);
    if (propKfs.length > 0) {
      let aktifProp = propKfs.at(0);
      for (let i = 0; i < propKfs.length; i++) {
        if (propKfs.at(i).frame <= frame) aktifProp = propKfs.at(i);
      }
      const nodes = cariDaftarNodeTarget(anim, "root");
      nodes.forEach(nd => {
        nd.traverse(ch => {
          if (ch.isMesh && ch.material) {
            if (aktifProp.color) ch.material.color.set(aktifProp.color);
            if (aktifProp.opacity !== undefined) {
              ch.material.transparent = aktifProp.opacity < 1;
              ch.material.opacity = aktifProp.opacity;
            }
          }
          if ((ch.isPointLight || ch.isSpotLight) && aktifProp.lightInt !== undefined) {
            ch.intensity = aktifProp.lightInt;
          }
        });
      });
    }

    const fInt = Math.round(frame);
    if (animPlay && fInt !== _lastTriggeredEventFrame) {
      _lastTriggeredEventFrame = fInt;
      const evs = (anim.events || Array.of()).filter(ev => ev.frame === fInt);
      evs.forEach(ev => {
        if (ev.sound && typeof bunyiSynth === "function") {
          bunyiSynth(Number(ev.sound) || 520, 0.14, "triangle", 0.08);
        }
        if (ev.code && ev.code.trim()) {
          try {
            new Function("anim", "frame", "player", "scene", "bunyiSynth", ev.code)(
              anim,
              fInt,
              typeof player !== "undefined" ? player : null,
              typeof scene !== "undefined" ? scene : null,
              typeof bunyiSynth === "function" ? bunyiSynth : () => {}
            );
          } catch (err) {}
        }
      });
    }
    if (!animPlay) _lastTriggeredEventFrame = -1;
  }

  const _asliTerapkanPose = terapkanPoseAnim;
  terapkanPoseAnim = function (anim, frame) {
    _asliTerapkanPose(anim, frame);
    updateOnionSkinning(anim, frame);
    terapkanPropertiTambahanDanEvent(anim, frame);
  };
  const _asliSimpanPose = simpanPoseKeFrame;
  simpanPoseKeFrame = function (anim, sendi, field, arr) {
    if (!isRigKarakter(anim)) {
      _asliSimpanPose(anim, sendi, field, arr);
      return;
    }

    const f = Math.max(0, Math.min(anim.durasi, Math.round(animFrame)));

    if (window.animIkOn && field === "pos" && Array.of("armL", "armR", "legL", "legR").includes(sendi)) {
      const dx = arr.at(0);
      const dy = arr.at(1);
      const dz = arr.at(2);
      const pitchIk = Math.atan2(-dz, Math.max(0.2, 1.0 - dy));
      const rollIk = Math.atan2(dx, Math.max(0.2, 1.0 - dy));
      _asliSimpanPose(anim, sendi, "rot", Array.of(pitchIk, 0, rollIk));
      return;
    }

    if (isFullBodySelected(anim)) {
      _asliSimpanPose(anim, "root", field, arr);
      window.animSendiList.forEach(s => {
        const posePart = sampelPose(anim, s, f);
        const valPart = field === "pos" ? posePart.pos : (field === "scl" ? posePart.scl : posePart.rot);
        _asliSimpanPose(anim, s, field, valPart);
      });
      return;
    }

    const daftarTarget = window.animSendiList.length > 1
      ? window.animSendiList.filter(s => s !== "root")
      : Array.of(sendi);

    if (daftarTarget.length <= 1) {
      _asliSimpanPose(anim, daftarTarget.at(0) || sendi, field, arr);
      return;
    }

    const sendiRef = daftarTarget.includes(sendi) ? sendi : daftarTarget.at(daftarTarget.length - 1);
    const sebelum = sampelPose(anim, sendiRef, f);
    const valSebelum = field === "pos" ? sebelum.pos : (field === "scl" ? sebelum.scl : sebelum.rot);

    const snapshot = daftarTarget.map(s => {
      const nd = cariNodeSendi(anim, s);
      const pose = sampelPose(anim, s, f);
      if (nd && !nd.userData._basePos) {
        nd.userData._basePos = Array.of(nd.position.x, nd.position.y, nd.position.z);
      }
      const base = nd ? nd.userData._basePos : Array.of(0, 0, 0);
      const curPos = new THREE.Vector3(
        base.at(0) + pose.pos.at(0),
        base.at(1) + pose.pos.at(1),
        base.at(2) + pose.pos.at(2)
      );
      return { s, pose, base, curPos };
    });

    const pivot = new THREE.Vector3();
    snapshot.forEach(item => pivot.add(item.curPos));
    pivot.divideScalar(snapshot.length);

    if (field === "pos") {
      const dx = arr.at(0) - valSebelum.at(0);
      const dy = arr.at(1) - valSebelum.at(1);
      const dz = arr.at(2) - valSebelum.at(2);
      snapshot.forEach(item => {
        _asliSimpanPose(anim, item.s, "pos", Array.of(
          item.pose.pos.at(0) + dx,
          item.pose.pos.at(1) + dy,
          item.pose.pos.at(2) + dz
        ));
      });
    } else if (field === "rot") {
      const dEuler = new THREE.Euler(
        arr.at(0) - valSebelum.at(0),
        arr.at(1) - valSebelum.at(1),
        arr.at(2) - valSebelum.at(2),
        anim.euler || "YXZ"
      );
      const dQuat = new THREE.Quaternion().setFromEuler(dEuler);
      snapshot.forEach(item => {
        const relPos = item.curPos.clone().sub(pivot).applyQuaternion(dQuat).add(pivot);
        const qLama = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(item.pose.rot.at(0), item.pose.rot.at(1), item.pose.rot.at(2), anim.euler || "YXZ")
        );
        const eBaru = new THREE.Euler().setFromQuaternion(dQuat.clone().multiply(qLama), anim.euler || "YXZ");
        _asliSimpanPose(anim, item.s, "pos", Array.of(
          relPos.x - item.base.at(0),
          relPos.y - item.base.at(1),
          relPos.z - item.base.at(2)
        ));
        _asliSimpanPose(anim, item.s, "rot", Array.of(eBaru.x, eBaru.y, eBaru.z));
      });
    } else if (field === "scl") {
      const rx = arr.at(0) / Math.max(0.01, valSebelum.at(0));
      const ry = arr.at(1) / Math.max(0.01, valSebelum.at(1));
      const rz = arr.at(2) / Math.max(0.01, valSebelum.at(2));
      const rasioVec = new THREE.Vector3(rx, ry, rz);
      snapshot.forEach(item => {
        const relPos = item.curPos.clone().sub(pivot).multiply(rasioVec).add(pivot);
        _asliSimpanPose(anim, item.s, "pos", Array.of(
          relPos.x - item.base.at(0),
          relPos.y - item.base.at(1),
          relPos.z - item.base.at(2)
        ));
        _asliSimpanPose(anim, item.s, "scl", Array.of(
          item.pose.scl.at(0) * rx,
          item.pose.scl.at(1) * ry,
          item.pose.scl.at(2) * rz
        ));
      });
    }
  };
  window.bukaGraphEditorAnim = function () {
    const anim = getAnim();
    if (!anim) return;
    let pop = document.getElementById("anim-graph-modal");
    if (!pop) {
      pop = document.createElement("div");
      pop.id = "anim-graph-modal";
      pop.style.cssText = Array.of(
        "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);",
        "width:320px;background:#0f172a;border:2px solid #38bdf8;",
        "border-radius:12px;padding:12px;z-index:10050;color:#f8fafc;",
        "box-shadow:0 16px 40px rgba(0,0,0,0.85);display:grid;gap:8px;"
      ).join("");
      document.body.appendChild(pop);
    }

    const gaya = (animKfPilih && animKfPilih.easing) || "CubicV2";
    const arah = (animKfPilih && animKfPilih.arah) || "InOut";
    pop.innerHTML = Array.of(
      "<div style='display:flex;justify-content:space-between;align-items:center;'>",
      "<b style='color:#38bdf8;'>GRAPH CURVE EDITOR</b>",
      "<button id='ag-close' class='btn-merah' style='width:auto;margin:0;padding:2px 8px;'>X</button></div>",
      "<canvas id='ag-canvas' width='290' height='150' style='background:#090d16;border:1px solid #334155;border-radius:8px;'></canvas>",
      "<div style='display:grid;grid-template-columns:1fr 1fr;gap:6px;'>",
      "<select id='ag-gaya'></select><select id='ag-arah'></select></div>"
    ).join("");
    pop.style.display = "grid";

    const selG = document.getElementById("ag-gaya");
    const selA = document.getElementById("ag-arah");
    ANIM_EASING.forEach(e => {
      const o = document.createElement("option");
      o.value = e;
      o.textContent = e;
      selG.appendChild(o);
    });
    ANIM_ARAH.forEach(d => {
      const o = document.createElement("option");
      o.value = d;
      o.textContent = d;
      selA.appendChild(o);
    });
    selG.value = gaya;
    selA.value = arah;

    const gambarKurva = () => {
      const cv = document.getElementById("ag-canvas");
      if (!cv) return;
      const ctx = cv.getContext("2d");
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.strokeStyle = "#1e293b";
      ctx.beginPath();
      ctx.moveTo(0, 75);
      ctx.lineTo(290, 75);
      ctx.stroke();

      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const t = i / 100;
        const yVal = hitungEase(t, selG.value, selA.value);
        const px = 15 + t * 260;
        const py = 130 - yVal * 110;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    selG.onchange = () => {
      if (animKfPilih) {
        window.animRekamUndo();
        animKfPilih.easing = selG.value;
        saveAnim();
      }
      gambarKurva();
    };
    selA.onchange = () => {
      if (animKfPilih) {
        window.animRekamUndo();
        animKfPilih.arah = selA.value;
        saveAnim();
      }
      gambarKurva();
    };
    document.getElementById("ag-close").onclick = () => {
      pop.style.display = "none";
      renderAnimUI();
    };
    gambarKurva();
  };

  renderAnimTimelineBagian = function (body, anim) {
    const infoBar = document.createElement("div");
    infoBar.style.cssText =
      "display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#94a3b8;gap:6px;flex-wrap:wrap;";

    const infoFrame = document.createElement("span");
    infoFrame.id = "anim-frame-info";
    infoFrame.textContent =
      "Frame " + Math.round(animFrame) + " / " + anim.durasi +
      " (" + (animFrame / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";

    const zoomWrap = document.createElement("div");
    zoomWrap.style.cssText = "display:flex;align-items:center;gap:4px;";
    const btnZOut = document.createElement("button");
    btnZOut.textContent = "Zoom -";
    btnZOut.style.cssText = "width:auto;margin:0;padding:1px 6px;font-size:10px;";
    btnZOut.onclick = () => {
      window.animZoom = Math.max(1.0, Number((window.animZoom - 0.5).toFixed(2)));
      renderAnimUI();
    };

    const btnZFit = document.createElement("button");
    btnZFit.textContent = "Fit 100% (Pas)";
    btnZFit.style.cssText = "width:auto;margin:0;padding:1px 6px;font-size:10px;background:#0284c7;";
    btnZFit.onclick = () => {
      window.animZoom = 1.0;
      renderAnimUI();
    };

    const btnZIn = document.createElement("button");
    btnZIn.textContent = "Zoom +";
    btnZIn.style.cssText = "width:auto;margin:0;padding:1px 6px;font-size:10px;";
    btnZIn.onclick = () => {
      window.animZoom = Math.min(6.0, Number((window.animZoom + 0.5).toFixed(2)));
      renderAnimUI();
    };

    zoomWrap.append(btnZOut, btnZFit, btnZIn);
    infoBar.append(infoFrame, zoomWrap);
    body.appendChild(infoBar);
    const daftarJalur = isRigKarakter(anim) ? ANIM_SENDI : Array.of("root");
    const dopeWrap = document.createElement("div");
    dopeWrap.style.cssText = Array.of(
      "display:grid;grid-template-columns:96px 1fr;",
      "border:1px solid #38bdf8;border-radius:8px;overflow:hidden;background:#090d16;"
    ).join("");

    const colLabel = document.createElement("div");
    colLabel.style.cssText = "background:#1e293b;border-right:1px solid #334155;";

    const headSpacer = document.createElement("div");
    headSpacer.style.cssText =
      "height:20px;font-size:9px;color:#94a3b8;padding:3px 6px;border-bottom:1px solid #334155;";
    headSpacer.textContent = "TRACKS";
    colLabel.appendChild(headSpacer);

    const sumLbl = document.createElement("div");
    sumLbl.textContent = "★ Summary (All)";
    sumLbl.style.cssText =
      "height:22px;line-height:22px;padding:0 6px;font-size:10px;font-weight:bold;" +
      "background:#0f172a;color:#facc15;border-bottom:1px solid #334155;";
    colLabel.appendChild(sumLbl);

    daftarJalur.forEach(s => {
      const aktif = window.animSendiList.includes(s) || (s === "root" && isFullBodySelected(anim));
      const rowLbl = document.createElement("div");
      rowLbl.textContent = LABEL_PART[s] || s;
      rowLbl.style.cssText = Array.of(
        "height:21px;line-height:21px;padding:0 6px;font-size:10px;cursor:pointer;",
        "border-bottom:1px solid rgba(51,65,85,0.45);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;",
        "background:" + (aktif ? "#0284c7" : "transparent") + ";",
        "color:" + (aktif ? "#fff" : "#cbd5e1") + ";"
      ).join("");
      rowLbl.onclick = ev => {
        if (s === "root") {
          window.animSendiList = SEMUA_PART_R6.slice();
          animSendi = "root";
        } else if (ev.shiftKey || window.animMultiMode) {
          if (window.animSendiList.includes(s) && window.animSendiList.length > 1) {
            window.animSendiList = window.animSendiList.filter(x => x !== s);
          } else if (!window.animSendiList.includes(s)) {
            window.animSendiList.push(s);
          }
          animSendi = isFullBodySelected(anim) ? "root" : s;
        } else {
          window.animSendiList = Array.of(s);
          animSendi = s;
        }
        renderAnimUI();
        updateGimbalAnim3D();
      };
      colLabel.appendChild(rowLbl);
    });

    const scrollViewport = document.createElement("div");
    scrollViewport.style.cssText =
      "overflow-x:auto;overflow-y:hidden;position:relative;scrollbar-width:thin;scrollbar-color:#38bdf8 #0f172a;";

    const lebarDasarPct = Math.max(100, Math.round(100 * window.animZoom));
    const track = document.createElement("div");
    track.style.cssText =
      "position:relative;cursor:ew-resize;user-select:none;width:" + lebarDasarPct + "%;min-width:100%;";
    animTrackEl = track;

    const ruler = document.createElement("div");
    ruler.style.cssText =
      "position:relative;height:20px;background:#0f172a;border-bottom:1px solid #334155;";
    const jumlahTick = Math.max(5, Math.round(6 * (lebarDasarPct / 100)));
    const stepTick = Math.max(1, Math.round(anim.durasi / jumlahTick));
    for (let f = 0; f <= anim.durasi; f += stepTick) {
      const tick = document.createElement("span");
      const detik = (f / (anim.fps || ANIM_FPS)).toFixed(1) + "s";
      tick.textContent = f + " (" + detik + ")";
      tick.style.cssText =
        "position:absolute;top:3px;font-size:9px;color:#94a3b8;pointer-events:none;left:" +
        (f / Math.max(1, anim.durasi)) * 95 + "%;";
      ruler.appendChild(tick);
    }
    track.appendChild(ruler);

    const head = document.createElement("div");
    head.style.cssText = Array.of(
      "position:absolute;top:0;bottom:0;width:2px;background:#facc15;",
      "pointer-events:none;z-index:8;left:" + (animFrame / Math.max(1, anim.durasi)) * 100 + "%"
    ).join("");
    animHeadEl = head;
    track.appendChild(head);

    track.onpointerdown = e => {
      animDragMode = "scrub";
      const r = track.getBoundingClientRect();
      const u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      animFrame = Math.round(u * anim.durasi);
      head.style.left = (animFrame / Math.max(1, anim.durasi)) * 100 + "%";
      infoFrame.textContent =
        "Frame " + animFrame + " / " + anim.durasi +
        " (" + (animFrame / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";
      terapkanPoseAnim(anim, animFrame);
    };
    const summaryLane = document.createElement("div");
    summaryLane.style.cssText =
      "position:relative;height:22px;background:rgba(250,204,21,0.08);border-bottom:1px solid #334155;";
    const frameUnik = Array.from(new Set(anim.keyframes.map(k => k.frame)));
    frameUnik.forEach(fNum => {
      const kfsDiFrame = anim.keyframes.filter(k => k.frame === fNum);
      if (!kfsDiFrame.length) return;
      const starSum = buatBintangKeyframe(kfsDiFrame.at(0), anim.durasi);
      starSum.style.top = "1px";
      starSum.title = "Summary Frame " + fNum + " (" + kfsDiFrame.length + " part) - Geser seluruh pose";
      starSum.onpointerdown = ev => {
        ev.stopPropagation();
        window.animRekamUndo();
        animKfPilih = kfsDiFrame.at(0);
        window.animGroupDragKfs = kfsDiFrame;
        animDragMode = "star";
        animDragStar = starSum;
      };
      starSum.ondblclick = ev => {
        ev.stopPropagation();
        window.animRekamUndo();
        anim.keyframes = anim.keyframes.filter(x => x.frame !== fNum);
        saveAnim();
        renderAnimUI();
      };
      summaryLane.appendChild(starSum);
    });
    track.appendChild(summaryLane);

    daftarJalur.forEach(s => {
      const lane = document.createElement("div");
      const aktif = window.animSendiList.includes(s) || (s === "root" && isFullBodySelected(anim));
      lane.style.cssText = Array.of(
        "position:relative;height:21px;border-bottom:1px solid rgba(51,65,85,0.45);",
        "background:" + (aktif ? "rgba(2,132,199,0.12)" : "transparent") + ";"
      ).join("");

      anim.keyframes
        .filter(k => k.sendi === s)
        .forEach(kf => {
          const star = buatBintangKeyframe(kf, anim.durasi);
          star.style.top = "0px";
          star.onpointerdown = ev => {
            ev.stopPropagation();
            window.animRekamUndo();
            animKfPilih = kf;
            if (window.animSendiList.length > 1) {
              const targetS = isFullBodySelected(anim)
                ? window.animSendiList.concat(Array.of("root"))
                : window.animSendiList;
              window.animGroupDragKfs = anim.keyframes.filter(
                x => x.frame === kf.frame && targetS.includes(x.sendi)
              );
            } else {
              window.animGroupDragKfs = Array.of(kf);
            }
            animDragMode = "star";
            animDragStar = star;
          };
          star.ondblclick = ev => {
            ev.stopPropagation();
            window.animRekamUndo();
            if (window.animSendiList.length > 1) {
              const targetHapus = isFullBodySelected(anim)
                ? window.animSendiList.concat(Array.of("root"))
                : window.animSendiList;
              anim.keyframes = anim.keyframes.filter(
                x => !(x.frame === kf.frame && targetHapus.includes(x.sendi))
              );
            } else {
              anim.keyframes = anim.keyframes.filter(x => x !== kf);
            }
            saveAnim();
            renderAnimUI();
          };
          lane.appendChild(star);
        });
      track.appendChild(lane);
    });

    scrollViewport.appendChild(track);
    dopeWrap.append(colLabel, scrollViewport);
    body.appendChild(dopeWrap);
  };
  window.addEventListener("pointermove", e => {
    if (animDragMode !== "star" || !animTrackEl || !animKfPilih) return;
    const anim = getAnim();
    if (!anim) return;
    const r = animTrackEl.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const fBaru = Math.round(u * anim.durasi);
    if (window.animGroupDragKfs.length > 0) {
      window.animGroupDragKfs.forEach(item => {
        item.frame = fBaru;
      });
    }
  });

  window.addEventListener("pointerup", () => {
    window.animGroupDragKfs = Array.of();
  });

  const _asliRenderUI = renderAnimUI;
  renderAnimUI = function () {
    terapkanLayoutRobloxDock();
    _asliRenderUI();
    const body = document.getElementById("anim-body");
    const anim = getAnim();
    if (!body || !anim) return;

    if (!window.animSendiList.includes(animSendi) && animSendi !== "root") {
      window.animSendiList = Array.of(animSendi);
    }

    const barManajemen = document.createElement("div");
    barManajemen.style.cssText =
      "display:flex;gap:4px;flex-wrap:wrap;align-items:center;background:#0f172a;padding:4px 6px;border-radius:6px;border:1px solid #334155;";

    const mkBtn = (label, bg, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.style.cssText = "width:auto;margin:0;padding:2px 7px;font-size:10px;background:" + bg + ";color:#fff;";
      b.onclick = fn;
      return b;
    };

    const btnRename = mkBtn("Rename", "#334155", () => {
      const baru = prompt("Nama baru animasi:", anim.nama);
      if (baru && baru.trim()) {
        anim.nama = baru.trim();
        saveAnim();
        renderAnimUI();
      }
    });

    const btnDel = mkBtn("Hapus", "#dc2626", () => {
      if (daftarAnim.length <= 1) return alert("Minimal sisakan 1 animasi!");
      if (!confirm("Hapus animasi \"" + anim.nama + "\"?")) return;
      daftarAnim = daftarAnim.filter(a => a.id !== anim.id);
      animIdAktif = daftarAnim.at(0).id;
      saveAnim();
      renderAnimUI();
    });

    const btnExp = mkBtn("Export", "#0f766e", () => {
      prompt("Salin kode JSON Animasi ini:", JSON.stringify(anim));
    });

    const btnImp = mkBtn("Import", "#0f766e", () => {
      const raw = prompt("Tempel kode JSON Animasi:");
      if (!raw) return;
      try {
        const obj = JSON.parse(raw);
        if (!obj || !Array.isArray(obj.keyframes)) throw new Error("Format tidak valid");
        obj.id = "anim_" + Date.now() + "_" + Math.floor(Math.random() * 999);
        daftarAnim.push(obj);
        animIdAktif = obj.id;
        saveAnim();
        renderAnimUI();
      } catch (e) {
        alert("Gagal Import: " + e.message);
      }
    });

    const selSpeed = document.createElement("select");
    selSpeed.style.cssText = "width:auto;margin:0;padding:2px 5px;font-size:10px;";
    Array.of(0.25, 0.5, 1, 1.5, 2).forEach(sp => {
      const o = document.createElement("option");
      o.value = String(sp);
      o.textContent = sp + "x Speed";
      selSpeed.appendChild(o);
    });
    selSpeed.value = String(window.animSpeed);
    selSpeed.onchange = () => {
      window.animSpeed = parseFloat(selSpeed.value) || 1;
    };

    const btnUndo = mkBtn("↩ Undo", "#334155", window.animUndo);
    const btnRedo = mkBtn("↪ Redo", "#334155", window.animRedo);

    barManajemen.append(btnRename, btnDel, btnExp, btnImp, selSpeed, btnUndo, btnRedo);

    const full = isFullBodySelected(anim);
    const barTools = document.createElement("div");
    barTools.style.cssText =
      "background:#1e293b;border:1px solid #38bdf8;border-radius:6px;" +
      "padding:4px 8px;font-size:10.5px;color:#38bdf8;display:flex;" +
      "justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap;";

    const info = document.createElement("span");
    info.innerHTML = full
      ? "Terpilih: <b>SEMUA TUBUH (Utuh)</b>"
      : "Part (" + window.animSendiList.length + "): <b>" + window.animSendiList.join(", ") + "</b>";

    const grpBtn = document.createElement("div");
    grpBtn.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;";
    const btnAll = mkBtn("Semua Tubuh", "#0284c7", () => {
      window.animSendiList = SEMUA_PART_R6.slice();
      animSendi = "root";
      renderAnimUI();
      updateGimbalAnim3D();
    });

    const btnMulti = mkBtn(
      window.animMultiMode ? "Multi: ON" : "Multi: OFF",
      window.animMultiMode ? "#16a34a" : "#334155",
      () => {
        window.animMultiMode = !window.animMultiMode;
        renderAnimUI();
      }
    );

    const btnSpace = mkBtn(
      "Gizmo: " + window.animSpaceMode.toUpperCase(),
      "#4f46e5",
      () => {
        window.animSpaceMode = window.animSpaceMode === "local" ? "world" : "local";
        updateGimbalAnim3D();
        renderAnimUI();
      }
    );

    const btnOnion = mkBtn(
      window.animOnionOn ? "Onion: ON" : "Onion: OFF",
      window.animOnionOn ? "#d97706" : "#334155",
      () => {
        window.animOnionOn = !window.animOnionOn;
        updateOnionSkinning(anim, animFrame);
        renderAnimUI();
      }
    );

    const btnIk = mkBtn(
      window.animIkOn ? "IK: ON" : "IK: OFF",
      window.animIkOn ? "#0d9488" : "#334155",
      () => {
        window.animIkOn = !window.animIkOn;
        renderAnimUI();
      }
    );

    const btnGraph = mkBtn("📈 Graph", "#0284c7", window.bukaGraphEditorAnim);

    const btnBulkCopy = mkBtn("Bulk Copy", "#475569", () => {
      const f = Math.round(animFrame);
      window.animBulkClip = JSON.parse(
        JSON.stringify(anim.keyframes.filter(k => k.frame === f))
      );
      alert("Menyalin " + window.animBulkClip.length + " keyframe di Frame " + f);
    });

    const btnBulkPaste = mkBtn("Bulk Paste", "#475569", () => {
      if (!window.animBulkClip.length) return;
      window.animRekamUndo();
      const f = Math.round(animFrame);
      const sendiClip = new Set(window.animBulkClip.map(k => k.sendi));
      anim.keyframes = anim.keyframes.filter(k => !(k.frame === f && sendiClip.has(k.sendi)));
      window.animBulkClip.forEach(k => {
        const baru = JSON.parse(JSON.stringify(k));
        baru.frame = f;
        anim.keyframes.push(baru);
      });
      saveAnim();
      terapkanPoseAnim(anim, f);
      renderAnimUI();
    });

    const btnEvent = mkBtn("+ Event", "#7e22ce", () => {
      const f = Math.round(animFrame);
      if (!Array.isArray(anim.events)) anim.events = Array.of();
      const snd = prompt("Frekuensi Suara Hz (kosongkan jika tanpa suara):", "520");
      if (snd === null) return;
      const cd = prompt("Script JS opsional di Frame " + f + ":", "");
      if (cd === null) return;
      anim.events = anim.events.filter(e => e.frame !== f);
      anim.events.push({ frame: f, sound: snd.trim(), code: cd.trim() });
      saveAnim();
      alert("Event dipasang pada Frame " + f);
    });

    const btnProp = mkBtn("+ Prop FX", "#be185d", () => {
      const f = Math.round(animFrame);
      if (!Array.isArray(anim.propKeyframes)) anim.propKeyframes = Array.of();
      const col = prompt("Warna Hex objek/karakter (misal #ff0055, kosongkan jika tetap):", "");
      if (col === null) return;
      const op = prompt("Transparansi/Opacity (0.1 sampai 1.0):", "1");
      if (op === null) return;
      const lgt = prompt("Intensitas Lampu (0 sampai 5):", "2");
      if (lgt === null) return;
      anim.propKeyframes = anim.propKeyframes.filter(p => p.frame !== f);
      anim.propKeyframes.push({
        frame: f,
        color: col.trim() || undefined,
        opacity: Math.max(0.05, Math.min(1, parseFloat(op) || 1)),
        lightInt: Math.max(0, parseFloat(lgt) || 0)
      });
      saveAnim();
      terapkanPoseAnim(anim, f);
    });

    grpBtn.append(
      btnAll, btnMulti, btnSpace, btnOnion, btnIk,
      btnGraph, btnBulkCopy, btnBulkPaste, btnEvent, btnProp
    );
    barTools.append(info, grpBtn);

    body.insertBefore(barManajemen, body.children.item(1) || null);
    body.insertBefore(barTools, body.children.item(3) || null);
    terapkanHighlightSendi(anim);
  };

  window.addEventListener("keydown", e => {
    const modal = document.getElementById("anim-studio-modal");
    if (!modal || getComputedStyle(modal).display === "none") return;
    if (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA") return;
    if (e.ctrlKey && e.code === "KeyZ") {
      e.stopImmediatePropagation();
      e.preventDefault();
      window.animUndo();
    } else if (e.ctrlKey && e.code === "KeyY") {
      e.stopImmediatePropagation();
      e.preventDefault();
      window.animRedo();
    }
  }, true);

  const _asliToggle = toggleModalAnimator;
  toggleModalAnimator = function () {
    terapkanLayoutRobloxDock();
    _asliToggle();
    const modal = document.getElementById("anim-studio-modal");
    const anim = getAnim();
    if (modal && getComputedStyle(modal).display === "none") {
      bersihkanHighlightSendi(anim);
      while (_onionGroup.children.length > 0) _onionGroup.remove(_onionGroup.children.at(0));
    } else {
      terapkanHighlightSendi(anim);
      updateOnionSkinning(anim, animFrame);
    }
  };
  window.toggleModalAnimator = toggleModalAnimator;
  window.bukaAnimationEditor = toggleModalAnimator;
})();
// =========================================================
// PATCH: TOMBOL "+ BARU" LANGSUNG KOSONG TANPA TEMPLATE LAMBAIAN
// =========================================================
(function fixAnimasiBaruKosong() {
  if (typeof animDefault === "function" && !animDefault._kosongHooked) {
    const _asliDefault = animDefault;
    animDefault = function (nama) {
      const hasil = _asliDefault(nama);
      // Kosongkan keyframe jika dipanggil dari tombol "+ Baru" (bukan saat inisialisasi awal)
      if (Array.isArray(daftarAnim) && daftarAnim.length > 0) {
        hasil.keyframes = Array.of();
      }
      return hasil;
    };
    animDefault._kosongHooked = true;
  }
})();
// =========================================================
// PATCH MOON ANIMATOR: ATTACH BENDA KE TANGAN & SNAP KE ALAS
// =========================================================
(function initAnimatorObjectConstraints() {
  // Daftar ikatan aktif saat animasi berjalan: { objName, targetTipe, sendi, offsetPos, offsetRot, active }
  window.animAttachments = Array.of();

  function cariObjekByNama(nama) {
    if (typeof semuaObjekKota === "undefined") return null;
    return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === nama) || null;
  }

  // 1. Fungsi Ikat (Attach/Weld) Benda 3D ke Sendi Karakter (armR, armL, headGroup, torso)
  window.attachObjekKeSendiAnim = function () {
    const anim = typeof getAnim === "function" ? getAnim() : null;
    if (!anim) return;
    if (typeof semuaObjekKota === "undefined" || semuaObjekKota.length === 0) {
      return alert("Belum ada objek 3D di plot!");
    }

    const daftarNama = semuaObjekKota.map(m => m.userData.namaCustom || m.userData.jenis);
    const namaObj = prompt(
      "Ketik nama objek yang ingin diangkat/ditempel:\n(" + Array.from(new Set(daftarNama)).join(", ") + ")",
      daftarNama.at(daftarNama.length - 1)
    );
    if (!namaObj) return;

    const meshObj = cariObjekByNama(namaObj.trim());
    if (!meshObj) return alert("Objek tidak ditemukan!");

    const sendiTarget = prompt(
      "Tempel ke bagian tubuh mana?\n(armR = Tangan Kanan, armL = Tangan Kiri, headGroup = Kepala, torso = Badan)",
      "armR"
    ) || "armR";

    const nodeSendi = typeof cariNodeSendi === "function" ? cariNodeSendi(anim, sendiTarget.trim()) : null;
    if (!nodeSendi) return alert("Sendi tidak ditemukan!");

    // Hitung offset posisi relatif agar benda langsung menempel pas di ujung tangan/sendi
    nodeSendi.updateMatrixWorld(true);
    const offsetPos = new THREE.Vector3(0, -0.8, -0.4); // Pas di genggaman depan tangan

    // Simpan ke dalam data animasi agar tersimpan permanen!
    if (!Array.isArray(anim.attachments)) anim.attachments = Array.of();
    anim.attachments = anim.attachments.filter(a => a.objName !== namaObj.trim());
    anim.attachments.push({
      objName: namaObj.trim(),
      sendi: sendiTarget.trim(),
      startFrame: Math.round(typeof animFrame !== "undefined" ? animFrame : 0),
      endFrame: anim.durasi || 60,
      offset: Array.of(offsetPos.x, offsetPos.y, offsetPos.z)
    });

    if (typeof saveAnim === "function") saveAnim();
    if (typeof terapkanPoseAnim === "function") terapkanPoseAnim(anim, animFrame);
    alert("Berhasil! \"" + namaObj.trim() + "\" menempel ke " + sendiTarget.trim() + " dari Frame " + Math.round(animFrame) + " sampai selesai.");
  };

  // 2. Fungsi Snap Karakter Presisi ke Atas Kursi / Alas (Untuk Animasi Duduk / Berdiri di Alas)
  window.snapKarakterKeAlasAnim = function () {
    const anim = typeof getAnim === "function" ? getAnim() : null;
    if (!anim || typeof semuaObjekKota === "undefined" || semuaObjekKota.length === 0) return;

    const daftarNama = semuaObjekKota.map(m => m.userData.namaCustom || m.userData.jenis);
    const namaAlas = prompt(
      "Ketik nama objek alas/kursi tempat duduk:\n(" + Array.from(new Set(daftarNama)).join(", ") + ")",
      daftarNama.at(daftarNama.length - 1)
    );
    if (!namaAlas) return;

    const alasMesh = cariObjekByNama(namaAlas.trim());
    const rootNode = typeof cariNodeSendi === "function" ? cariNodeSendi(anim, "root") : null;
    if (!alasMesh || !rootNode) return alert("Alas atau karakter tidak ditemukan!");

    // Hitung titik permukaan atas alas
    const boxAlas = new THREE.Box3().setFromObject(alasMesh);
    const topY = boxAlas.max.y;

    if (!rootNode.userData._basePos) {
      rootNode.userData._basePos = Array.of(rootNode.position.x, rootNode.position.y, rootNode.position.z);
    }
    const base = rootNode.userData._basePos;

    // Pindahkan posisi root karakter tepat ke tengah atas alas
    const relPos = Array.of(
      alasMesh.position.x - base.at(0),
      topY - base.at(1),
      alasMesh.position.z - base.at(2)
    );

    if (typeof simpanPoseKeFrame === "function") {
      simpanPoseKeFrame(anim, "root", "pos", relPos);
      // Otomatis tekuk kedua kaki 90 derajat (pose duduk) jika user mau!
      if (confirm("Sekalian tekuk kaki menjadi pose duduk?")) {
        simpanPoseKeFrame(anim, "legL", "rot", Array.of(1.55, 0, 0));
        simpanPoseKeFrame(anim, "legR", "rot", Array.of(1.55, 0, 0));
      }
    }
    if (typeof renderAnimUI === "function") renderAnimUI();
  };

  // 3. Sinkronkan posisi benda yang di-Attach setiap kali animasi berjalan / di-scrub
  if (typeof terapkanPoseAnim === "function" && !terapkanPoseAnim._attachHooked) {
    const _asliPoseAttach = terapkanPoseAnim;
    terapkanPoseAnim = function (anim, frame) {
      _asliPoseAttach(anim, frame);
      if (!anim || !Array.isArray(anim.attachments)) return;

      anim.attachments.forEach(att => {
        const meshObj = cariObjekByNama(att.objName);
        const nodeSendi = typeof cariNodeSendi === "function" ? cariNodeSendi(anim, att.sendi) : null;
        if (!meshObj || !nodeSendi) return;

        // Hanya menempel jika frame berada di antara startFrame dan endFrame
        if (frame >= att.startFrame && frame <= att.endFrame) {
          nodeSendi.updateMatrixWorld(true);
          const off = new THREE.Vector3(att.offset.at(0), att.offset.at(1), att.offset.at(2));
          off.applyMatrix4(nodeSendi.matrixWorld);
          meshObj.position.copy(off);
          meshObj.quaternion.copy(nodeSendi.getWorldQuaternion(new THREE.Quaternion()));
          meshObj.userData.anchored = true;
          meshObj.userData.velY = 0;
        }
      });
    };
    terapkanPoseAnim._attachHooked = true;
  }

  // 4. Suntikkan tombol "Attach Benda" & "Snap Duduk" ke bar tools Moon Animator Pro X
  if (typeof renderAnimUI === "function" && !renderAnimUI._attachBtnHooked) {
    const _asliRenderAttach = renderAnimUI;
    renderAnimUI = function () {
      _asliRenderAttach();
      const body = document.getElementById("anim-body");
      if (!body || document.getElementById("btn-anim-attach-obj")) return;

      const bar = document.createElement("div");
      bar.style.cssText = "display:flex;gap:5px;flex-wrap:wrap;";

      const bAttach = document.createElement("button");
      bAttach.id = "btn-anim-attach-obj";
      bAttach.type = "button";
      bAttach.textContent = "Attach Benda ke Tangan";
      bAttach.style.cssText = "width:auto;margin:0;padding:3px 8px;font-size:10px;background:#0d9488;color:#fff;";
      bAttach.onclick = window.attachObjekKeSendiAnim;

      const bSnap = document.createElement("button");
      bSnap.type = "button";
      bSnap.textContent = "Snap Duduk di Alas";
      bSnap.style.cssText = "width:auto;margin:0;padding:3px 8px;font-size:10px;background:#4f46e5;color:#fff;";
      bSnap.onclick = window.snapKarakterKeAlasAnim;

      bar.append(bAttach, bSnap);
      body.appendChild(bar);
    };
    renderAnimUI._attachBtnHooked = true;
  }
})();
// =========================================================
// MOON ANIMATOR CINEMATIC SUITE: FITUR 2, 3, 4, 5, 6 (1/3)
// =========================================================
(function initAnimatorCinematicSuite() {
  function cariNodeByTipeDanNama(tipe, nama) {
    if (tipe === "player" && typeof player !== "undefined") return player;
    if (tipe === "npc" && typeof daftarNpc !== "undefined") {
      const npc = daftarNpc.find(n => n.nama === nama);
      return npc ? npc.mesh : null;
    }
    if (typeof semuaObjekKota !== "undefined") {
      return semuaObjekKota.find(m => (m.userData.namaCustom || m.userData.jenis) === nama) || null;
    }
    return null;
  }

  // 2. MULTI-ACTOR SCENE: Jalankan animasi aktor lain secara sinkron bersamaan
  window.tambahMultiActorAnim = function () {
    const anim = typeof getAnim === "function" ? getAnim() : null;
    if (!anim) return;
    const daftarLain = typeof daftarAnim !== "undefined" ? daftarAnim.filter(a => a.id !== anim.id) : Array.of();
    if (daftarLain.length === 0) {
      return alert("Buat minimal 1 klip animasi lain dulu (untuk NPC/Objek) agar bisa digabung ke scene ini!");
    }
    const pilihan = daftarLain.map((a, i) => (i + 1) + ". " + a.nama + " (" + a.targetTipe + ")").join("\n");
    const idx = parseInt(prompt("Pilih nomor klip aktor pendamping untuk diputar bersamaan:\n" + pilihan, "1"), 10) - 1;
    const targetClip = daftarLain[idx];
    if (!targetClip) return;

    if (!Array.isArray(anim.coActors)) anim.coActors = Array.of();
    if (!anim.coActors.includes(targetClip.id)) anim.coActors.push(targetClip.id);
    if (typeof saveAnim === "function") saveAnim();
    alert("Aktor \"" + targetClip.nama + "\" ditambahkan ke Scene ini!");
  };

  // 3. LOOK-AT HEAD TRACKING: Kepala karakter otomatis menoleh ke target tertentu
  window.aturLookAtAnim = function () {
    const anim = typeof getAnim === "function" ? getAnim() : null;
    if (!anim) return;
    const targetName = prompt("Ketik nama Objek / NPC yang harus ditatap kepala karakter (kosongkan untuk matikan):", anim.lookAtTarget || "");
    if (targetName === null) return;
    anim.lookAtTarget = targetName.trim();
    if (typeof saveAnim === "function") saveAnim();
    if (typeof terapkanPoseAnim === "function") terapkanPoseAnim(anim, animFrame);
  };

  // 4. AUTO-WALK PATH: Karakter berjalan mulus dari posisi saat ini ke titik tujuan tanpa meluncur
  window.buatAutoWalkPathAnim = function () {
    const anim = typeof getAnim === "function" ? getAnim() : null;
    if (!anim) return;
    const jarakMaju = parseFloat(prompt("Berapa meter/studs karakter berjalan maju di scene ini?", "8"));
    if (isNaN(jarakMaju) || jarakMaju === 0) return;

    const fStart = Math.round(typeof animFrame !== "undefined" ? animFrame : 0);
    const fEnd = anim.durasi || 60;
    const rootNode = typeof cariNodeSendi === "function" ? cariNodeSendi(anim, "root") : null;
    const yaw = rootNode ? rootNode.rotation.y : 0;

    anim.autoWalk = {
      startFrame: fStart,
      endFrame: fEnd,
      dx: -Math.sin(yaw) * jarakMaju,
      dz: -Math.cos(yaw) * jarakMaju
    };
    if (typeof saveAnim === "function") saveAnim();
    alert("Auto-Walk dipasang dari Frame " + fStart + " sampai " + fEnd + "!");
  };
// =========================================================
// MOON ANIMATOR CINEMATIC SUITE: FITUR 2, 3, 4, 5, 6 (2/3)
// =========================================================
  // 5A. FACIAL EXPRESSION: Ubah ekspresi wajah pada frame aktif
  window.tambahFaceKeyAnim = function () {
    const anim = typeof getAnim === "function" ? getAnim() : null;
    if (!anim) return;
    const f = Math.round(typeof animFrame !== "undefined" ? animFrame : 0);
    const ekspresi = prompt("Pilih Ekspresi Wajah pada Frame " + f + ":\n(Smile, Angry, Surprised, Sad, Blink)", "Angry");
    if (!ekspresi) return;

    if (!Array.isArray(anim.faceKeys)) anim.faceKeys = Array.of();
    anim.faceKeys = anim.faceKeys.filter(x => x.frame !== f);
    anim.faceKeys.push({ frame: f, mood: ekspresi.trim() });
    if (typeof saveAnim === "function") saveAnim();
    if (typeof terapkanPoseAnim === "function") terapkanPoseAnim(anim, f);
  };

  // 5B. SUBTITLE / DIALOG TRACK: Teks percakapan sinematik dengan efek ketikan
  window.tambahSubtitleAnim = function () {
    const anim = typeof getAnim === "function" ? getAnim() : null;
    if (!anim) return;
    const f = Math.round(typeof animFrame !== "undefined" ? animFrame : 0);
    const pembicara = prompt("Nama Pembicara:", "Hero");
    if (pembicara === null) return;
    const teks = prompt("Teks Dialog pada Frame " + f + ":", "Kita harus segera berangkat!");
    if (!teks) return;
    const durasiFrame = Math.max(15, parseInt(prompt("Tampil selama berapa frame?", "60"), 10) || 60);

    if (!Array.isArray(anim.subtitles)) anim.subtitles = Array.of();
    anim.subtitles = anim.subtitles.filter(s => s.frame !== f);
    anim.subtitles.push({ frame: f, endFrame: f + durasiFrame, speaker: pembicara.trim(), text: teks.trim() });
    if (typeof saveAnim === "function") saveAnim();
    alert("Dialog dipasang pada Frame " + f + "!");
  };

  // 6. SCREEN FX & PARTICLE: Camera Shake, Fade Hitam, dan Ledakan Partikel
  window.tambahScreenFxAnim = function () {
    const anim = typeof getAnim === "function" ? getAnim() : null;
    if (!anim) return;
    const f = Math.round(typeof animFrame !== "undefined" ? animFrame : 0);
    const jenis = prompt("Pilih Efek Layar/Partikel pada Frame " + f + ":\n1 = Camera Shake (Getar)\n2 = Fade Black (Layar Gelap)\n3 = Particle Spark (Percikan Cahaya)", "1");
    if (!jenis) return;

    if (!Array.isArray(anim.screenFx)) anim.screenFx = Array.of();
    anim.screenFx = anim.screenFx.filter(fx => fx.frame !== f);
    anim.screenFx.push({ frame: f, type: jenis.trim() });
    if (typeof saveAnim === "function") saveAnim();
    alert("Efek FX dipasang pada Frame " + f + "!");
  };

  // Helper UI Overlay untuk Subtitle & Fade Screen
  function pastikanOverlaySinematik() {
    let subBox = document.getElementById("cinematic-subtitle-box");
    if (!subBox) {
      subBox = document.createElement("div");
      subBox.id = "cinematic-subtitle-box";
      subBox.style.cssText = Array.of(
        "position:fixed;bottom:14%;left:50%;transform:translateX(-50%);",
        "width:560px;max-width:90vw;background:rgba(2,6,23,0.88);",
        "border:1.5px solid #38bdf8;border-radius:10px;padding:10px 16px;",
        "color:#f8fafc;z-index:99990;display:none;pointer-events:none;",
        "box-shadow:0 10px 30px rgba(0,0,0,0.85);text-align:center;"
      ).join("");
      document.body.appendChild(subBox);
    }

    let fadeBox = document.getElementById("cinematic-fade-overlay");
    if (!fadeBox) {
      fadeBox = document.createElement("div");
      fadeBox.id = "cinematic-fade-overlay";
      fadeBox.style.cssText =
        "position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:99980;transition:opacity 0.35s;";
      document.body.appendChild(fadeBox);
    }
    return { subBox, fadeBox };
  }
// =========================================================
// MOON ANIMATOR CINEMATIC SUITE: FITUR 2, 3, 4, 5, 6 (3/3)
// =========================================================
  let _lastFxFrame = -1;
  let _shakePower = 0;

  // Loop ringan khusus efek getaran kamera (Camera Shake)
  (function loopCameraShakeFX() {
    requestAnimationFrame(loopCameraShakeFX);
    if (_shakePower > 0.01 && typeof camera !== "undefined") {
      camera.position.x += (Math.random() - 0.5) * _shakePower;
      camera.position.y += (Math.random() - 0.5) * _shakePower;
      _shakePower *= 0.88;
    }
  })();

  // Hook ke terapkanPoseAnim agar seluruh fitur 2, 3, 4, 5, 6 berjalan mulus tiap frame
  if (typeof terapkanPoseAnim === "function" && !terapkanPoseAnim._cinematicHooked) {
    const _asliPoseCinematic = terapkanPoseAnim;
    terapkanPoseAnim = function (anim, frame) {
      _asliPoseCinematic(anim, frame);
      if (!anim) return;

      // A. Jalankan Multi-Actor Co-Animations secara sinkron
      if (Array.isArray(anim.coActors) && typeof daftarAnim !== "undefined") {
        anim.coActors.forEach(coId => {
          const coAnim = daftarAnim.find(a => a.id === coId);
          if (coAnim && coAnim.id !== anim.id) {
            const fCo = coAnim.loop ? (frame % Math.max(1, coAnim.durasi)) : Math.min(coAnim.durasi, frame);
            _asliPoseCinematic(coAnim, fCo);
          }
        });
      }

      // B. Auto-Walk Path (Gerakkan root maju + ayunkan kaki otomatis anti-sliding)
      if (anim.autoWalk && frame >= anim.autoWalk.startFrame && frame <= anim.autoWalk.endFrame) {
        const rootNode = typeof cariNodeSendi === "function" ? cariNodeSendi(anim, "root") : null;
        if (rootNode) {
          if (!rootNode.userData._basePos) {
            rootNode.userData._basePos = Array.of(rootNode.position.x, rootNode.position.y, rootNode.position.z);
          }
          const span = Math.max(1, anim.autoWalk.endFrame - anim.autoWalk.startFrame);
          const u = (frame - anim.autoWalk.startFrame) / span;
          rootNode.position.x = rootNode.userData._basePos.at(0) + anim.autoWalk.dx * u;
          rootNode.position.z = rootNode.userData._basePos.at(2) + anim.autoWalk.dz * u;

          // Ayunan kaki & tangan sinkron dengan jarak langkah
          const fase = u * Math.hypot(anim.autoWalk.dx, anim.autoWalk.dz) * 2.4;
          const legL = cariNodeSendi(anim, "legL");
          const legR = cariNodeSendi(anim, "legR");
          const armL = cariNodeSendi(anim, "armL");
          const armR = cariNodeSendi(anim, "armR");
          if (legL) legL.rotation.x = Math.sin(fase) * 0.7;
          if (legR) legR.rotation.x = -Math.sin(fase) * 0.7;
          if (armL) armL.rotation.x = -Math.sin(fase) * 0.55;
          if (armR) armR.rotation.x = Math.sin(fase) * 0.55;
        }
      }

      // C. Look-At Target (Kepala menoleh otomatis menatap target)
      if (anim.lookAtTarget) {
        const headNode = typeof cariNodeSendi === "function" ? cariNodeSendi(anim, "headGroup") : null;
        const targetObj = cariNodeByTipeDanNama("object", anim.lookAtTarget) || cariNodeByTipeDanNama("npc", anim.lookAtTarget);
        if (headNode && targetObj) {
          headNode.lookAt(targetObj.position.x, targetObj.position.y + 1.2, targetObj.position.z);
        }
      }

      // D. Facial Expression (Ubah bentuk/skala mata & mulut sesuai mood)
      if (Array.isArray(anim.faceKeys) && anim.faceKeys.length > 0) {
        let aktifFace = null;
        anim.faceKeys.sort((a, b) => a.frame - b.frame).forEach(fk => {
          if (fk.frame <= frame) aktifFace = fk;
        });
        const headNode = typeof cariNodeSendi === "function" ? cariNodeSendi(anim, "headGroup") : null;
        if (aktifFace && headNode) {
          headNode.traverse(ch => {
            if (ch.isMesh && ch.scale.y < 0.25) {
              if (aktifFace.mood === "Blink") ch.scale.y = 0.02;
              else if (aktifFace.mood === "Surprised") ch.scale.y = 0.18;
              else ch.scale.y = 0.1;
            }
          });
        }
      }

      // E. Subtitle / Dialog Box
      const { subBox, fadeBox } = pastikanOverlaySinematik();
      if (Array.isArray(anim.subtitles) && anim.subtitles.length > 0) {
        const subAktif = anim.subtitles.find(s => frame >= s.frame && frame <= s.endFrame);
        if (subAktif) {
          subBox.style.display = "block";
          const charCount = Math.min(subAktif.text.length, Math.floor((frame - subAktif.frame + 1) * 1.5));
          subBox.innerHTML =
            "<div style='color:#38bdf8;font-weight:700;font-size:11px;margin-bottom:2px;'>" + subAktif.speaker + "</div>" +
            "<div style='font-size:13px;'>" + subAktif.text.slice(0, charCount) + "</div>";
        } else {
          subBox.style.display = "none";
        }
      } else {
        subBox.style.display = "none";
      }

      // F. Screen FX & Particle Spawner
      const fInt = Math.round(frame);
      if (animPlay && fInt !== _lastFxFrame && Array.isArray(anim.screenFx)) {
        _lastFxFrame = fInt;
        const fx = anim.screenFx.find(x => x.frame === fInt);
        if (fx) {
          if (fx.type === "1") _shakePower = 0.45;
          else if (fx.type === "2") {
            fadeBox.style.opacity = fadeBox.style.opacity === "1" ? "0" : "1";
          } else if (fx.type === "3" && typeof scene !== "undefined") {
            const rootNode = cariNodeSendi(anim, "root");
            const pos = rootNode ? rootNode.position : new THREE.Vector3();
            for (let i = 0; i < 10; i++) {
              const p = new THREE.Mesh(
                new THREE.BoxGeometry(0.25, 0.25, 0.25),
                new THREE.MeshBasicMaterial({ color: 0xfacc15 })
              );
              p.position.set(pos.x + (Math.random() - 0.5) * 2, pos.y + 1.5 + Math.random(), pos.z + (Math.random() - 0.5) * 2);
              scene.add(p);
              setTimeout(() => scene.remove(p), 500);
            }
          }
        }
      }
      if (!animPlay) {
        _lastFxFrame = -1;
        fadeBox.style.opacity = "0";
      }
    };
    terapkanPoseAnim._cinematicHooked = true;
  }

  // Suntikkan 5 Tombol Fitur Baru ke dalam Panel Moon Animator Pro X
  if (typeof renderAnimUI === "function" && !renderAnimUI._cinematicUiHooked) {
    const _asliRenderCinematic = renderAnimUI;
    renderAnimUI = function () {
      _asliRenderCinematic();
      const body = document.getElementById("anim-body");
      if (!body || document.getElementById("bar-cinematic-tools")) return;

      const bar = document.createElement("div");
      bar.id = "bar-cinematic-tools";
      bar.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;background:#0f172a;padding:5px;border-radius:7px;border:1px solid #334155;";

      const tombol = Array.of(
        Array.of("+ Multi-Actor", "#0284c7", window.tambahMultiActorAnim),
        Array.of("Look-At Target", "#0d9488", window.aturLookAtAnim),
        Array.of("Auto-Walk Path", "#16a34a", window.buatAutoWalkPathAnim),
        Array.of("+ Face Mood", "#d97706", window.tambahFaceKeyAnim),
        Array.of("+ Dialog/Sub", "#7c3aed", window.tambahSubtitleAnim),
        Array.of("+ Screen FX", "#dc2626", window.tambahScreenFxAnim)
      );

      tombol.forEach(pair => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = pair.at(0);
        b.style.cssText = "width:auto;margin:0;padding:3px 7px;font-size:10px;background:" + pair.at(1) + ";color:#fff;";
        b.onclick = pair.at(2);
        bar.appendChild(b);
      });

      body.appendChild(bar);
    };
    renderAnimUI._cinematicUiHooked = true;
  }
})();
// =========================================================
// DIALOGUE EDITOR PRO: STANDALONE BUTTON, EXPORT/IMPORT & UI SYNC (1/2)
// =========================================================
(function upgradeDialogueEditorProSuite() {
  // 1. Buat Tombol Mandiri "Dialogue Editor" saat Edit Mode (E) aktif
  let btnStandalone = document.getElementById("btn-standalone-dialogue-editor");
  if (!btnStandalone) {
    btnStandalone = document.createElement("button");
    btnStandalone.id = "btn-standalone-dialogue-editor";
    btnStandalone.type = "button";
    btnStandalone.innerHTML =
      "<svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' style='vertical-align:-2px;margin-right:5px;'>" +
      "<path d='M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'/></svg>Dialogue Editor";
    btnStandalone.style.cssText = Array.of(
      "position:fixed;top:10px;right:112px;width:auto;margin:0;padding:6px 12px;",
      "background:linear-gradient(135deg,#0284c7,#0d9488);color:#fff;font-weight:700;",
      "font-size:11px;border:1px solid #38bdf8;border-radius:8px;z-index:9990;display:none;",
      "box-shadow:0 4px 14px rgba(0,0,0,0.5);cursor:pointer;"
    ).join("");
    btnStandalone.onclick = () => {
      if (typeof window.bukaDialogueNodeEditor === "function") window.bukaDialogueNodeEditor();
    };
    document.body.appendChild(btnStandalone);
  }

  window.addEventListener("keydown", e => {
    if (e.code === "KeyE") {
      setTimeout(() => {
        const aktif = typeof modeDev !== "undefined" && modeDev;
        btnStandalone.style.display = aktif ? "inline-flex" : "none";
      }, 65);
    }
  });

  // 2. Pastikan Kotak Dialog Pemain (#player-node-dialogue-ui) selalu ada agar bisa diedit di UI Editor & Custom HUD
  function siapkanContainerDialogPlayer() {
    let ui = document.getElementById("player-node-dialogue-ui");
    if (!ui) {
      ui = document.createElement("div");
      ui.id = "player-node-dialogue-ui";
      ui.className = "draggable-panel";
      ui.style.cssText = Array.of(
        "position:fixed;bottom:14%;left:50%;transform:translateX(-50%);",
        "width:580px;max-width:92vw;background:rgba(15,23,42,0.94);backdrop-filter:blur(12px);",
        "border:2px solid #38bdf8;border-radius:14px;padding:14px 18px;",
        "color:#f8fafc;z-index:99995;box-shadow:0 16px 45px rgba(0,0,0,0.88);",
        "display:none;flex-direction:column;gap:10px;"
      ).join("");
      document.body.appendChild(ui);
    }
    return ui;
  }
  siapkanContainerDialogPlayer();

  // Daftarkan ke Custom HUD FF agar posisi & ukurannya bisa diatur bebas di Custom HUD
  if (typeof window.mulaiEditCustomHudFF === "function" && !window.mulaiEditCustomHudFF._dlgHooked) {
    const _asliHudDlg = window.mulaiEditCustomHudFF;
    window.mulaiEditCustomHudFF = function (profil) {
      const ui = siapkanContainerDialogPlayer();
      const sedangEditHud = true;
      if (sedangEditHud && ui.style.display === "none") {
        ui.style.display = "flex";
        ui.innerHTML =
          "<b style='color:#38bdf8;font-size:12px;'>PREVIEW KOTAK DIALOG</b>" +
          "<div style='font-size:12px;color:#cbd5e1;'>Geser & atur ukuran kotak dialog ini sesuai keinginan.</div>";
        ui.dataset.tempPreview = "1";
      }
      _asliHudDlg(profil);

      const btnExit = document.getElementById("ff-hud-exit");
      if (btnExit) {
        const _prevExit = btnExit.onclick;
        btnExit.onclick = () => {
          if (ui.dataset.tempPreview === "1") {
            ui.style.display = "none";
            delete ui.dataset.tempPreview;
          }
          if (typeof _prevExit === "function") _prevExit();
        };
      }
    };
    window.mulaiEditCustomHudFF._dlgHooked = true;
  }

  // 3. Fungsi Export & Import JSON Dialogue Graph
  window.dlgExportJson = function () {
    const graph = window.daftarDialogGraph.find(g => g.id === window.dialogGraphAktifId);
    if (!graph) return;
    const jsonStr = JSON.stringify(graph);
    prompt("Salin (Ctrl+C) kode JSON Dialogue ini:", jsonStr);
  };

  window.dlgImportJson = function () {
    const raw = prompt("Tempel (Ctrl+V) kode JSON Dialogue di sini:");
    if (!raw || !raw.trim()) return;
    try {
      const parsed = JSON.parse(raw.trim());
      if (!parsed || !Array.isArray(parsed.nodes)) throw new Error("Format tidak valid");
      parsed.id = "dlg_" + Date.now();
      parsed.nama = (parsed.nama || "Imported Dialog") + " (Import)";
      window.daftarDialogGraph.push(parsed);
      window.dialogGraphAktifId = parsed.id;
      if (typeof window.simpanDialogGraphs === "function") window.simpanDialogGraphs();
      if (typeof window.renderDialogueNodeCanvas === "function") window.renderDialogueNodeCanvas();
      alert("Dialogue berhasil di-Import!");
    } catch (err) {
      alert("Gagal Import JSON: Format tidak sesuai.");
    }
  };
})();
