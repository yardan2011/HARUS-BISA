const STORAGE_AVATAR_KEY = "GTA_SANDBOX_AVATAR_R6_V1";
const NPC_PLOT_PREFIX = "GTA_SANDBOX_NPCS_PLOT_";

let configAvatarPemain = {
  preset: "r6",
  kulit: "#facc15",
  baju: "#0284c7",
  celana: "#1e293b",
  topi: "none",
  kacamata: "none",
  punggung: "none"
};

let daftarNpcPlot = [];
let npcSedangDieditId = null;
let npcChatAktifId = null;
let npcChatBarisIdx = 0;
let npcBalasanAktif = "";
let _lastNpcPlotId = null;
let _lastNpcFrameMs = performance.now();
let _lastPlayerPos = new THREE.Vector3();

const NPC_PRESET_SCRIPT = {
  ikuti: [
    "if (jarak > 2.6 && jarak < 35) {",
    "  const dx = player.position.x - npc.mesh.position.x;",
    "  const dz = player.position.z - npc.mesh.position.z;",
    "  npc.mesh.rotation.y = Math.atan2(-dx, -dz);",
    "  npc.mesh.position.x += (dx / jarak) * 4.2 * dt;",
    "  npc.mesh.position.z += (dz / jarak) * 4.2 * dt;",
    "}"
  ].join("\n"),
  hantu: [
    "const melayang = Math.sin(waktu * 4.5) * 0.45;",
    "if (jarak < 40 && jarak > 1.8) {",
    "  const dx = player.position.x - npc.mesh.position.x;",
    "  const dz = player.position.z - npc.mesh.position.z;",
    "  npc.mesh.rotation.y = Math.atan2(-dx, -dz);",
    "  npc.mesh.position.x += (dx / jarak) * 5.2 * dt;",
    "  npc.mesh.position.z += (dz / jarak) * 5.2 * dt;",
    "}",
    "npc.mesh.position.y = player.position.y + 0.9 + melayang;",
    "if (jarak < 3.2) say('Jangan menoleh ke belakang...');"
  ].join("\n"),
  jaga_jarak: [
    "if (jarak < 5) {",
    "  const dx = npc.mesh.position.x - player.position.x;",
    "  const dz = npc.mesh.position.z - player.position.z;",
    "  npc.mesh.rotation.y = Math.atan2(-dx, -dz);",
    "  npc.mesh.position.x += (dx / Math.max(0.1, jarak)) * 3.8 * dt;",
    "  npc.mesh.position.z += (dz / Math.max(0.1, jarak)) * 3.8 * dt;",
    "}"
  ].join("\n")
};

function terapkanPresetKeCfg(namaPreset, cfgAsal) {
  const dasar = { ...cfgAsal, preset: namaPreset };
  if (namaPreset === "granny") {
    dasar.kulit = "#d6d3d1";
    dasar.baju = "#78716c";
    dasar.celana = "#44403c";
  } else if (namaPreset === "slender") {
    dasar.kulit = "#f8fafc";
    dasar.baju = "#090d16";
    dasar.celana = "#090d16";
  } else if (namaPreset === "jason") {
    dasar.kulit = "#cbd5e1";
    dasar.baju = "#1e3a2f";
    dasar.celana = "#1e293b";
  } else if (namaPreset === "ghost") {
    dasar.kulit = "#e0f2fe";
    dasar.baju = "#bae6fd";
    dasar.celana = "#7dd3fc";
  }
  return dasar;
}

function bangunRigR6(cfgInput) {
  const preset = (cfgInput && cfgInput.preset) || "r6";
  const cfg = terapkanPresetKeCfg(preset, cfgInput || {});
  const rig = new THREE.Group();
  const isGhost = preset === "ghost";

  const buatMat = (hex, rough) => new THREE.MeshStandardMaterial({
    color: hex,
    roughness: rough,
    transparent: isGhost,
    opacity: isGhost ? 0.58 : 1,
    emissive: isGhost ? 0x38bdf8 : 0x000000,
    emissiveIntensity: isGhost ? 0.45 : 0
  });

  const matKulit = buatMat(cfg.kulit || "#facc15", 0.5);
  const matBaju = buatMat(cfg.baju || "#0284c7", 0.6);
  const matCelana = buatMat(cfg.celana || "#1e293b", 0.7);

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.9, 0.48),
    matBaju
  );
  torso.position.y = 0.05;
  torso.castShadow = !isGhost;
  rig.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.76, 0);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.52, 0.56),
    matKulit
  );
  head.castShadow = !isGhost;
  headGroup.add(head);

  if (preset !== "slender") {
    const mataGeo = new THREE.BoxGeometry(0.08, 0.1, 0.04);
    const mataMat = new THREE.MeshBasicMaterial({
      color: preset === "granny" ? 0xffffff : 0x090d16
    });
    const mataL = new THREE.Mesh(mataGeo, mataMat);
    mataL.position.set(-0.13, 0.04, -0.28);
    const mataR = new THREE.Mesh(mataGeo, mataMat);
    mataR.position.set(0.13, 0.04, -0.28);
    headGroup.add(mataL, mataR);
  }
  rig.add(headGroup);

  const armL = new THREE.Group();
  armL.position.set(-0.68, 0.45, 0);
  const meshArmL = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.88, 0.42),
    preset === "slender" ? matBaju : matKulit
  );
  meshArmL.position.y = -0.38;
  armL.add(meshArmL);
  rig.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.68, 0.45, 0);
  const meshArmR = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.88, 0.42),
    preset === "slender" ? matBaju : matKulit
  );
  meshArmR.position.y = -0.38;
  armR.add(meshArmR);
  rig.add(armR);

  const legL = new THREE.Group();
  legL.position.set(-0.24, -0.4, 0);
  const meshLegL = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.6, 0.44),
    matCelana
  );
  meshLegL.position.y = -0.3;
  legL.add(meshLegL);
  rig.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.24, -0.4, 0);
  const meshLegR = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.6, 0.44),
    matCelana
  );
  meshLegR.position.y = -0.3;
  legR.add(meshLegR);
  rig.add(legR);

  pasangDetailPresetKarakter(preset, headGroup, torso, meshArmR, rig);
  pasangCosmeticsKeRig(headGroup, torso, cfg);

  rig.userData.limbs = { headGroup, torso, armL, armR, legL, legR };
  return rig;
}
function pasangDetailPresetKarakter(preset, headGroup, torso, armR, rig) {
  if (preset === "slender") {
    rig.scale.set(0.84, 1.48, 0.84);
    const dasi = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.56, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xdc2626 })
    );
    dasi.position.set(0, 0.05, -0.26);
    torso.add(dasi);
  } else if (preset === "granny") {
    rig.scale.set(0.95, 0.92, 0.95);
    const sanggul = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x9ca3af })
    );
    sanggul.position.set(0, 0.24, 0.28);
    headGroup.add(sanggul);
    const tongkat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.04, 1.45, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f })
    );
    tongkat.position.set(0, -0.55, -0.32);
    tongkat.rotation.x = 0.25;
    armR.add(tongkat);
  } else if (preset === "jason") {
    rig.scale.set(1.12, 1.12, 1.12);
    const topeng = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.52, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    topeng.position.set(0, 0.02, -0.29);
    const tanda = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.14, 0.09),
      new THREE.MeshBasicMaterial({ color: 0xdc2626 })
    );
    tanda.position.set(0, 0.14, -0.3);
    headGroup.add(topeng, tanda);
    const bilah = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.05, 0.18),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.85,
        roughness: 0.2
      })
    );
    bilah.position.set(0, -0.45, -0.45);
    bilah.rotation.x = Math.PI / 2;
    armR.add(bilah);
  } else if (preset === "ghost") {
    const jubah = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 1.25, 12),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.42
      })
    );
    jubah.position.set(0, -0.35, 0);
    torso.add(jubah);
  }
}

function pasangCosmeticsKeRig(headGroup, torso, cfg) {
  if (cfg.topi === "cap") {
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.18, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xef4444 })
    );
    cap.position.set(0, 0.3, 0);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.06, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xdc2626 })
    );
    visor.position.set(0, 0.24, -0.38);
    headGroup.add(cap, visor);
  } else if (cfg.topi === "crown") {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.24, 0.22, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0x854d0e,
        metalness: 0.8
      })
    );
    crown.position.set(0, 0.35, 0);
    headGroup.add(crown);
  } else if (cfg.topi === "halo") {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.04, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.46, 0);
    headGroup.add(halo);
  } else if (cfg.topi === "wizard") {
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: 0x6d28d9 })
    );
    brim.position.set(0, 0.27, 0);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 0.65, 16),
      new THREE.MeshStandardMaterial({ color: 0x7c3aed })
    );
    cone.position.set(0, 0.6, 0);
    headGroup.add(brim, cone);
  }

  if (cfg.kacamata === "shades") {
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.14, 0.12),
      new THREE.MeshStandardMaterial({
        color: 0x090d16,
        metalness: 0.9,
        roughness: 0.1
      })
    );
    glass.position.set(0, 0.04, -0.27);
    headGroup.add(glass);
  } else if (cfg.kacamata === "cyber") {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.15, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0x00ffcc,
        emissive: 0x00aa88
      })
    );
    visor.position.set(0, 0.04, -0.27);
    headGroup.add(visor);
  }

  if (cfg.punggung === "wings") {
    const matWing = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.4
    });
    const wL = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.55, 0.08),
      matWing
    );
    wL.position.set(-0.55, 0.15, 0.32);
    wL.rotation.y = 0.35;
    const wR = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.55, 0.08),
      matWing
    );
    wR.position.set(0.55, 0.15, 0.32);
    wR.rotation.y = -0.35;
    torso.add(wL, wR);
  } else if (cfg.punggung === "jetpack_cos") {
    const tabL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.7, 12),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 })
    );
    tabL.position.set(-0.2, 0.05, 0.34);
    const tabR = tabL.clone();
    tabR.position.x = 0.2;
    torso.add(tabL, tabR);
  } else if (cfg.punggung === "sword_back") {
    const bilah = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.35, 0.06),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xbe123c
      })
    );
    bilah.position.set(0, 0.1, 0.3);
    bilah.rotation.z = 0.55;
    torso.add(bilah);
  }
}

function terapkanAvatarKePlayer() {
  if (typeof player === "undefined") return;
  player.material.transparent = true;
  player.material.opacity = 0;
  player.castShadow = false;
  if (player.userData.rigR6) player.remove(player.userData.rigR6);
  const rigBaru = bangunRigR6(configAvatarPemain);
  player.add(rigBaru);
  player.userData.rigR6 = rigBaru;
  _lastPlayerPos.copy(player.position);
}

function simpanConfigAvatar() {
  localStorage.setItem(
    STORAGE_AVATAR_KEY,
    JSON.stringify(configAvatarPemain)
  );
  terapkanAvatarKePlayer();
}
function pasangKontrolJendelaPro(panel, headerEl, bodyEl, btnMin, btnMax) {
  let drag = false, sx = 0, sy = 0, ol = 0, ot = 0;
  let tersimpanUkuran = null;

  headerEl.style.cursor = "grab";
  headerEl.addEventListener("mousedown", e => {
    if (e.target.tagName === "BUTTON") return;
    drag = true;
    const r = panel.getBoundingClientRect();
    panel.style.transform = "none";
    panel.style.right = "auto";
    panel.style.bottom = "auto";
    panel.style.left = r.left + "px";
    panel.style.top = r.top + "px";
    sx = e.clientX;
    sy = e.clientY;
    ol = r.left;
    ot = r.top;
  });

  window.addEventListener("mousemove", e => {
    if (!drag) return;
    const nx = Math.max(0, Math.min(window.innerWidth - 90, ol + e.clientX - sx));
    const ny = Math.max(0, Math.min(window.innerHeight - 40, ot + e.clientY - sy));
    panel.style.left = nx + "px";
    panel.style.top = ny + "px";
  });

  window.addEventListener("mouseup", () => {
    drag = false;
  });

  btnMin.onclick = () => {
    const mini = bodyEl.style.display === "none";
    bodyEl.style.display = mini ? "block" : "none";
    panel.style.height = mini ? "auto" : "42px";
    panel.style.resize = mini ? "both" : "none";
  };

  btnMax.onclick = () => {
    if (!tersimpanUkuran) {
      tersimpanUkuran = {
        w: panel.style.width,
        h: panel.style.height,
        l: panel.style.left,
        t: panel.style.top
      };
      bodyEl.style.display = "block";
      panel.style.left = "2vw";
      panel.style.top = "2vh";
      panel.style.width = "96vw";
      panel.style.height = "92vh";
    } else {
      panel.style.width = tersimpanUkuran.w;
      panel.style.height = tersimpanUkuran.h;
      panel.style.left = tersimpanUkuran.l;
      panel.style.top = tersimpanUkuran.t;
      tersimpanUkuran = null;
    }
  };
}

function buatUIAvatarDanNpc() {
  const hudBody = document.querySelector("#hud .panel-body");
  if (hudBody && !document.getElementById("btn-buka-avatar")) {
    const btnAv = document.createElement("button");
    btnAv.id = "btn-buka-avatar";
    btnAv.textContent = "Avatar & Cosmetics";
    btnAv.style.cssText = [
      "background:linear-gradient(135deg,#ec4899,#be185d);",
      "color:#fff;border:none;"
    ].join("");
    btnAv.onclick = toggleModalAvatar;
    hudBody.appendChild(btnAv);
  }

  const editBox = document.getElementById("box-generator");
  if (editBox && !document.getElementById("btn-buka-npc-maker")) {
    const body = editBox.querySelector(".panel-body") || editBox;
    const btnNpc = document.createElement("button");
    btnNpc.id = "btn-buka-npc-maker";
    btnNpc.textContent = "NPC Studio Pro (N)";
    btnNpc.style.cssText = [
      "background:linear-gradient(135deg,#14b8a6,#0f766e);",
      "color:#fff;border:none;margin-top:6px;"
    ].join("");
    btnNpc.onclick = toggleModalNpc;
    body.appendChild(btnNpc);
  }

  if (!document.getElementById("avatar-modal")) buatPanelAvatarPro();
  if (!document.getElementById("npc-modal")) buatPanelNpcPro();
}
function buatPanelAvatarPro() {
  const panel = document.createElement("div");
  panel.id = "avatar-modal";
  panel.style.cssText = [
    "position:fixed;top:60px;left:24px;width:420px;min-width:260px;",
    "min-height:140px;max-width:96vw;max-height:92vh;resize:both;",
    "overflow:auto;background:#0f172a;border:1px solid #ec4899;",
    "border-radius:14px;box-shadow:0 18px 45px rgba(0,0,0,0.8);",
    "display:none;z-index:5700;color:#f1f5f9;"
  ].join("");

  const html = [];
  html.push(
    "<div id='av-head' style='display:flex;justify-content:space-between;",
    "align-items:center;padding:8px 12px;background:#1e293b;'>",
    "<b style='color:#f472b6;font-size:0.9em;'>AVATAR & KARAKTER R6</b>",
    "<div style='display:flex;gap:4px;'>",
    "<button id='av-min' style='width:auto;margin:0;padding:2px 7px;'>_</button>",
    "<button id='av-max' style='width:auto;margin:0;padding:2px 7px;'>[]</button>",
    "<button class='btn-merah' onclick='toggleModalAvatar()'",
    " style='width:auto;margin:0;padding:2px 8px;'>X</button>",
    "</div></div>",
    "<div id='av-body' style='padding:12px;'>",
    "<label style='font-size:0.76em;color:#38bdf8;'>Preset Karakter:</label>",
    "<select id='av-preset' onchange='updateAvatarDariUI()'>",
    "<option value='r6'>R6 Standar</option>",
    "<option value='granny'>Granny</option>",
    "<option value='slender'>Slender</option>",
    "<option value='jason'>Jason</option>",
    "<option value='ghost'>Hantu Melayang</option></select>",
    "<div style='display:grid;grid-template-columns:repeat(3,1fr);",
    "gap:6px;margin:8px 0;'>",
    "<div><label style='font-size:0.72em;'>Kulit:</label>",
    "<input type='color' id='av-kulit' onchange='updateAvatarDariUI()'></div>",
    "<div><label style='font-size:0.72em;'>Baju:</label>",
    "<input type='color' id='av-baju' onchange='updateAvatarDariUI()'></div>",
    "<div><label style='font-size:0.72em;'>Celana:</label>",
    "<input type='color' id='av-celana' onchange='updateAvatarDariUI()'></div>",
    "</div>",
    "<label style='font-size:0.75em;'>Topi:</label>",
    "<select id='av-topi' onchange='updateAvatarDariUI()'>",
    "<option value='none'>None</option><option value='cap'>Cap</option>",
    "<option value='crown'>Crown</option><option value='halo'>Halo</option>",
    "<option value='wizard'>Wizard</option></select>",
    "<label style='font-size:0.75em;'>Kacamata:</label>",
    "<select id='av-kacamata' onchange='updateAvatarDariUI()'>",
    "<option value='none'>None</option><option value='shades'>Shades</option>",
    "<option value='cyber'>Cyber</option></select>",
    "<label style='font-size:0.75em;'>Punggung:</label>",
    "<select id='av-punggung' onchange='updateAvatarDariUI()'>",
    "<option value='none'>None</option><option value='wings'>Wings</option>",
    "<option value='jetpack_cos'>Jetpack</option>",
    "<option value='sword_back'>Sword</option></select></div>"
  );
  panel.innerHTML = html.join("");
  document.body.appendChild(panel);
  pasangKontrolJendelaPro(
    panel,
    document.getElementById("av-head"),
    document.getElementById("av-body"),
    document.getElementById("av-min"),
    document.getElementById("av-max")
  );
}

function buatPanelNpcPro() {
  const panel = document.createElement("div");
  panel.id = "npc-modal";
  panel.style.cssText = [
    "position:fixed;top:52px;right:20px;width:500px;min-width:290px;",
    "min-height:180px;max-width:96vw;max-height:92vh;resize:both;",
    "overflow:auto;background:#0f172a;border:1px solid #14b8a6;",
    "border-radius:14px;box-shadow:0 18px 45px rgba(0,0,0,0.85);",
    "display:none;z-index:5700;color:#f1f5f9;"
  ].join("");

  const html = [];
  html.push(
    "<div id='npc-head' style='display:flex;justify-content:space-between;",
    "align-items:center;padding:8px 12px;background:#1e293b;'>",
    "<b style='color:#2dd4bf;font-size:0.9em;'>NPC STUDIO PRO (PER-PLOT)</b>",
    "<div style='display:flex;gap:4px;'>",
    "<button id='npc-min' style='width:auto;margin:0;padding:2px 7px;'>_</button>",
    "<button id='npc-max' style='width:auto;margin:0;padding:2px 7px;'>[]</button>",
    "<button class='btn-merah' onclick='toggleModalNpc()'",
    " style='width:auto;margin:0;padding:2px 8px;'>X</button>",
    "</div></div>",
    "<div id='npc-body' style='padding:12px;font-size:0.8em;'>",
    "<div style='display:grid;grid-template-columns:1fr 1fr;gap:6px;'>",
    "<div><label>Nama NPC:</label>",
    "<input type='text' id='npc-nama' placeholder='Granny / Slender'></div>",
    "<div><label>Preset Karakter:</label>",
    "<select id='npc-preset'>",
    "<option value='r6'>R6 Standar</option>",
    "<option value='granny'>Granny</option>",
    "<option value='slender'>Slender</option>",
    "<option value='jason'>Jason</option>",
    "<option value='ghost'>Hantu Melayang</option></select></div></div>",
    "<label style='display:block;margin-top:5px;'>Mode Perilaku:</label>",
    "<select id='npc-perilaku'>",
    "<option value='diam'>Diam di Tempat</option>",
    "<option value='patroli'>Patroli Acak</option>",
    "<option value='follow'>Ikuti Pemain</option>",
    "<option value='ghost'>Hantu Mengejar (Melayang)</option>",
    "<option value='script'>Jalankan Script Custom</option></select>",
    "<label style='display:block;margin-top:5px;'>",
    "Dialog (&gt; Opsi | Balasan):</label>",
    "<textarea id='npc-dialog' rows='3'",
    " placeholder='Halo!\n> Ikut aku | Siap jalan!'",
    " style='width:100%;background:#090d16;color:#f8fafc;",
    "border:1px solid #14b8a6;border-radius:6px;padding:6px;'></textarea>",
    "<div style='display:flex;gap:4px;margin-top:5px;flex-wrap:wrap;'>",
    "<button type='button' onclick=\"isiPresetScriptNpc('ikuti')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>Script Ikuti</button>",
    "<button type='button' onclick=\"isiPresetScriptNpc('hantu')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>Script Hantu</button>",
    "<button type='button' onclick=\"isiPresetScriptNpc('jaga_jarak')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>Jaga Jarak</button>",
    "</div>",
    "<textarea id='npc-script' rows='4'",
    " placeholder='// Script JS NPC (npc, player, jarak, dt, waktu, say)'",
    " style='width:100%;margin-top:4px;background:#090d16;color:#4ade80;",
    "border:1px solid #38bdf8;border-radius:6px;padding:6px;",
    "font-family:monospace;font-size:0.84em;'></textarea>",
    "<div style='display:grid;grid-template-columns:repeat(3,1fr);",
    "gap:5px;margin-top:6px;'>",
    "<div><label>Kulit:</label>",
    "<input type='color' id='npc-kulit' value='#facc15'></div>",
    "<div><label>Baju:</label>",
    "<input type='color' id='npc-baju' value='#ef4444'></div>",
    "<div><label>Celana:</label>",
    "<input type='color' id='npc-celana' value='#1e293b'></div></div>",
    "<div style='display:grid;grid-template-columns:repeat(3,1fr);",
    "gap:5px;margin-top:6px;'>",
    "<select id='npc-topi'><option value='none'>Topi: None</option>",
    "<option value='cap'>Cap</option><option value='crown'>Crown</option>",
    "<option value='halo'>Halo</option>",
    "<option value='wizard'>Wizard</option></select>",
    "<select id='npc-kacamata'><option value='none'>Mata: Polos</option>",
    "<option value='shades'>Shades</option>",
    "<option value='cyber'>Cyber</option></select>",
    "<select id='npc-punggung'><option value='none'>Punggung: None</option>",
    "<option value='wings'>Wings</option>",
    "<option value='jetpack_cos'>Jetpack</option>",
    "<option value='sword_back'>Sword</option></select></div>",
    "<div style='display:flex;gap:6px;margin-top:8px;'>",
    "<button id='btn-simpan-npc' class='btn-hijau'",
    " onclick='simpanAtauSpawnNpc()'>Spawn NPC Baru</button>",
    "<button id='btn-batal-edit-npc' onclick='resetFormNpc()'",
    " style='display:none;width:auto;'>Batal Edit</button></div>",
    "<div style='margin-top:10px;font-weight:bold;color:#38bdf8;'>",
    "Daftar NPC di Plot Ini:</div>",
    "<div id='npc-list-container' style='display:flex;",
    "flex-direction:column;gap:5px;margin-top:5px;'></div></div>"
  );
  panel.innerHTML = html.join("");
  document.body.appendChild(panel);
  pasangKontrolJendelaPro(
    panel,
    document.getElementById("npc-head"),
    document.getElementById("npc-body"),
    document.getElementById("npc-min"),
    document.getElementById("npc-max")
  );
}
function toggleModalAvatar() {
  const modal = document.getElementById("avatar-modal");
  if (!modal) return;
  const buka = modal.style.display === "none";
  if (buka) {
    document.getElementById("av-preset").value =
      configAvatarPemain.preset || "r6";
    document.getElementById("av-kulit").value = configAvatarPemain.kulit;
    document.getElementById("av-baju").value = configAvatarPemain.baju;
    document.getElementById("av-celana").value = configAvatarPemain.celana;
    document.getElementById("av-topi").value = configAvatarPemain.topi;
    document.getElementById("av-kacamata").value = configAvatarPemain.kacamata;
    document.getElementById("av-punggung").value = configAvatarPemain.punggung;
  }
  modal.style.display = buka ? "block" : "none";
}

function updateAvatarDariUI() {
  configAvatarPemain.preset = document.getElementById("av-preset").value;
  configAvatarPemain.kulit = document.getElementById("av-kulit").value;
  configAvatarPemain.baju = document.getElementById("av-baju").value;
  configAvatarPemain.celana = document.getElementById("av-celana").value;
  configAvatarPemain.topi = document.getElementById("av-topi").value;
  configAvatarPemain.kacamata = document.getElementById("av-kacamata").value;
  configAvatarPemain.punggung = document.getElementById("av-punggung").value;
  simpanConfigAvatar();
}

function isiPresetScriptNpc(kunci) {
  const el = document.getElementById("npc-script");
  if (el) el.value = NPC_PRESET_SCRIPT[kunci] || "";
  const sel = document.getElementById("npc-perilaku");
  if (sel) sel.value = "script";
}

function kompilasiScriptNpc(kode) {
  if (!kode || !kode.trim()) return null;
  return new Function(
    "npc", "rig", "player", "jarak", "dt", "waktu", "say",
    kode
  );
}

function getStorageKeyNpcPlot(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  return pid ? (NPC_PLOT_PREFIX + pid) : null;
}

function bersihkanMeshNpcDiScene() {
  daftarNpcPlot.forEach(n => {
    if (n.mesh && typeof scene !== "undefined") scene.remove(n.mesh);
  });
  daftarNpcPlot = [];
}

function simpanDataNpcPlot() {
  const key = getStorageKeyNpcPlot();
  if (!key) return;
  const serial = daftarNpcPlot.map(n => ({
    id: n.id,
    nama: n.nama,
    perilaku: n.perilaku,
    dialog: n.dialog,
    script: n.script || "",
    x: n.mesh.position.x,
    y: n.mesh.position.y,
    z: n.mesh.position.z,
    ry: n.mesh.rotation.y,
    cfg: n.cfg
  }));
  localStorage.setItem(key, JSON.stringify(serial));
  renderDaftarNpcUI();
}

function muatDataNpcUntukPlot(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  _lastNpcPlotId = pid;
  npcChatAktifId = null;
  npcBalasanAktif = "";
  bersihkanMeshNpcDiScene();
  if (!pid) {
    renderDaftarNpcUI();
    return;
  }
  try {
    const raw = localStorage.getItem(getStorageKeyNpcPlot(pid));
    if (raw) JSON.parse(raw).forEach(d => buatObjekNpcDiScene(d));
  } catch (e) {}
  renderDaftarNpcUI();
}

function buatObjekNpcDiScene(data) {
  const rig = bangunRigR6(data.cfg || {});
  rig.position.set(data.x || 0, data.y || 1.2, data.z || 0);
  rig.rotation.y = data.ry || 0;
  scene.add(rig);

  let fn = null;
  try { fn = kompilasiScriptNpc(data.script || ""); } catch (e) {}

  daftarNpcPlot.push({
    id: data.id,
    nama: data.nama,
    perilaku: data.perilaku || "diam",
    dialog: data.dialog || "",
    script: data.script || "",
    compiledFn: fn,
    pesanPaksa: "",
    cfg: data.cfg || { preset: "r6" },
    mesh: rig,
    arah: data.ry || 0,
    timer: 60
  });
}

function toggleModalNpc() {
  if (typeof plotAktifId === "undefined" || !plotAktifId) {
    return alert("Pilih Plot terlebih dahulu!");
  }
  const modal = document.getElementById("npc-modal");
  if (!modal) return;
  const buka = modal.style.display === "none";
  if (buka) renderDaftarNpcUI();
  modal.style.display = buka ? "block" : "none";
}

function mulaiEditNpc(id) {
  const n = daftarNpcPlot.find(x => x.id === id);
  if (!n) return;
  npcSedangDieditId = id;
  document.getElementById("npc-nama").value = n.nama;
  document.getElementById("npc-preset").value =
    (n.cfg && n.cfg.preset) || "r6";
  document.getElementById("npc-perilaku").value = n.perilaku || "diam";
  document.getElementById("npc-dialog").value = n.dialog || "";
  document.getElementById("npc-script").value = n.script || "";
  document.getElementById("npc-kulit").value =
    (n.cfg && n.cfg.kulit) || "#facc15";
  document.getElementById("npc-baju").value =
    (n.cfg && n.cfg.baju) || "#ef4444";
  document.getElementById("npc-celana").value =
    (n.cfg && n.cfg.celana) || "#1e293b";
  document.getElementById("npc-topi").value =
    (n.cfg && n.cfg.topi) || "none";
  document.getElementById("npc-kacamata").value =
    (n.cfg && n.cfg.kacamata) || "none";
  document.getElementById("npc-punggung").value =
    (n.cfg && n.cfg.punggung) || "none";
  document.getElementById("btn-simpan-npc").textContent =
    "Simpan Perubahan NPC";
  document.getElementById("btn-batal-edit-npc").style.display = "block";
}

function resetFormNpc() {
  npcSedangDieditId = null;
  document.getElementById("npc-nama").value = "";
  document.getElementById("npc-dialog").value = "";
  document.getElementById("npc-script").value = "";
  document.getElementById("btn-simpan-npc").textContent = "Spawn NPC Baru";
  document.getElementById("btn-batal-edit-npc").style.display = "none";
}

function simpanAtauSpawnNpc() {
  if (typeof plotAktifId === "undefined" || !plotAktifId) {
    return alert("Pilih Plot dulu!");
  }
  const nama = document.getElementById("npc-nama").value.trim() ||
    ("NPC #" + (daftarNpcPlot.length + 1));
  const perilaku = document.getElementById("npc-perilaku").value;
  const dialog = document.getElementById("npc-dialog").value.trim();
  const script = document.getElementById("npc-script").value.trim();
  const cfg = {
    preset: document.getElementById("npc-preset").value,
    kulit: document.getElementById("npc-kulit").value,
    baju: document.getElementById("npc-baju").value,
    celana: document.getElementById("npc-celana").value,
    topi: document.getElementById("npc-topi").value,
    kacamata: document.getElementById("npc-kacamata").value,
    punggung: document.getElementById("npc-punggung").value
  };

  let fn = null;
  try {
    fn = kompilasiScriptNpc(script);
  } catch (err) {
    return alert("Script NPC Error: " + err.message);
  }

  if (npcSedangDieditId) {
    const target = daftarNpcPlot.find(x => x.id === npcSedangDieditId);
    if (target) {
      const posLama = target.mesh.position.clone();
      const rotLama = target.mesh.rotation.y;
      scene.remove(target.mesh);
      const rigBaru = bangunRigR6(cfg);
      rigBaru.position.copy(posLama);
      rigBaru.rotation.y = rotLama;
      scene.add(rigBaru);
      target.nama = nama;
      target.perilaku = perilaku;
      target.dialog = dialog;
      target.script = script;
      target.compiledFn = fn;
      target.cfg = cfg;
      target.mesh = rigBaru;
    }
    resetFormNpc();
  } else {
    buatObjekNpcDiScene({
      id: "npc_" + Date.now(),
      nama,
      perilaku,
      dialog,
      script,
      cfg,
      x: player.position.x + 2.2,
      y: player.position.y,
      z: player.position.z,
      ry: player.rotation.y
    });
  }
  simpanDataNpcPlot();
}

function hapusNpcById(id) {
  const idx = daftarNpcPlot.findIndex(n => n.id === id);
  if (idx > -1) {
    scene.remove(daftarNpcPlot[idx].mesh);
    daftarNpcPlot.splice(idx, 1);
    if (npcSedangDieditId === id) resetFormNpc();
    simpanDataNpcPlot();
  }
}

function renderDaftarNpcUI() {
  const list = document.getElementById("npc-list-container");
  if (!list) return;
  if (daftarNpcPlot.length === 0) {
    list.innerHTML = "<div style='color:#94a3b8;'>Belum ada NPC.</div>";
    return;
  }
  list.innerHTML = daftarNpcPlot.map(n => {
    const pr = (n.cfg && n.cfg.preset) || "r6";
    return [
      "<div style='display:flex;justify-content:space-between;",
      "align-items:center;background:#1e293b;padding:6px 8px;",
      "border-radius:8px;gap:6px;'>",
      `<span><b>${n.nama}</b> [${pr} | ${n.perilaku}]</span>`,
      "<div style='display:flex;gap:4px;'>",
      `<button onclick="mulaiEditNpc('${n.id}')"`,
      " style='width:auto;margin:0;padding:2px 7px;'>Edit</button>",
      `<button class='btn-merah' onclick="hapusNpcById('${n.id}')"`,
      " style='width:auto;margin:0;padding:2px 7px;'>X</button>",
      "</div></div>"
    ].join("");
  }).join("");
}
function animasikanRigR6(rig, gerak, udara, pegangTool, waktu) {
  if (!rig || !rig.userData.limbs) return;
  const { armL, armR, legL, legR } = rig.userData.limbs;

  if (udara) {
    armL.rotation.x = 2.6;
    armR.rotation.x = 2.6;
    legL.rotation.x = 0.4;
    legR.rotation.x = -0.3;
  } else if (gerak) {
    const ayun = Math.sin(waktu * 12) * 0.75;
    legL.rotation.x = ayun;
    legR.rotation.x = -ayun;
    armL.rotation.x = -ayun;
    armR.rotation.x = pegangTool ? 1.35 : ayun;
  } else {
    legL.rotation.x = 0;
    legR.rotation.x = 0;
    armL.rotation.x = Math.sin(waktu * 2) * 0.05;
    armR.rotation.x = pegangTool ? 1.35 : -Math.sin(waktu * 2) * 0.05;
  }
}

function tampilkanChatNpc(npcDekat) {
  let box = document.getElementById("npc-dialog-bubble");
  const devOn = typeof modeDev !== "undefined" && modeDev;
  if (!npcDekat || devOn) {
    if (box) box.style.display = "none";
    npcChatAktifId = null;
    npcBalasanAktif = "";
    return;
  }

  const sumber = npcDekat.pesanPaksa || npcDekat.dialog || "";
  const semuaBaris = sumber
    .split("\n")
    .map(s => s.trim())
    .filter(Boolean);
  const barisNpc = semuaBaris.filter(s => !s.startsWith(">"));
  const pilihanUser = semuaBaris
    .filter(s => s.startsWith(">"))
    .map(s => {
      const potong = s.slice(1).split("|");
      return {
        label: (potong[0] || "Jawab").trim(),
        jawab: (potong[1] || "...").trim()
      };
    });

  if (barisNpc.length === 0 && pilihanUser.length === 0) {
    if (box) box.style.display = "none";
    return;
  }

  if (npcChatAktifId !== npcDekat.id) {
    npcChatAktifId = npcDekat.id;
    npcChatBarisIdx = 0;
    npcBalasanAktif = "";
  }

  if (!box) {
    box = document.createElement("div");
    box.id = "npc-dialog-bubble";
    box.style.cssText = [
      "position:fixed;bottom:76px;left:50%;",
      "transform:translateX(-50%);width:420px;max-width:92vw;",
      "background:#0f172a;border:1px solid #2dd4bf;",
      "color:#f1f5f9;padding:10px 14px;border-radius:12px;",
      "font-size:0.86em;z-index:920;",
      "box-shadow:0 10px 28px rgba(0,0,0,0.7);"
    ].join("");
    document.body.appendChild(box);
  }

  const teksTampil = npcBalasanAktif ||
    barisNpc[npcChatBarisIdx % Math.max(1, barisNpc.length)] ||
    "";
  const tanda = npcDekat.id + "|" + npcChatBarisIdx + "|" +
    teksTampil + "|" + pilihanUser.length;
  box.style.display = "block";
  if (box.dataset.renderKey === tanda) return;
  box.dataset.renderKey = tanda;
  box.innerHTML = "";

  const judul = document.createElement("div");
  judul.style.cssText =
    "color:#2dd4bf;font-weight:bold;margin-bottom:4px;";
  judul.textContent = npcDekat.nama;

  const isi = document.createElement("div");
  isi.textContent = teksTampil;
  box.append(judul, isi);

  const barisBtn = document.createElement("div");
  barisBtn.style.cssText =
    "display:flex;gap:5px;flex-wrap:wrap;margin-top:7px;";

  if (!npcBalasanAktif && barisNpc.length > 1) {
    const btnNext = document.createElement("button");
    btnNext.textContent = "Lanjut";
    btnNext.style.cssText =
      "width:auto;margin:0;padding:3px 9px;background:#0f766e;";
    btnNext.onclick = () => {
      npcChatBarisIdx = (npcChatBarisIdx + 1) % barisNpc.length;
    };
    barisBtn.appendChild(btnNext);
  }

  pilihanUser.forEach(opt => {
    const btn = document.createElement("button");
    btn.textContent = opt.label;
    btn.style.cssText =
      "width:auto;margin:0;padding:3px 9px;background:#1e293b;";
    btn.onclick = () => {
      npcBalasanAktif = opt.jawab;
    };
    barisBtn.appendChild(btn);
  });

  if (npcBalasanAktif) {
    const btnUlang = document.createElement("button");
    btnUlang.textContent = "Ulang";
    btnUlang.style.cssText =
      "width:auto;margin:0;padding:3px 9px;background:#334155;";
    btnUlang.onclick = () => {
      npcBalasanAktif = "";
      npcChatBarisIdx = 0;
    };
    barisBtn.appendChild(btnUlang);
  }

  if (barisBtn.children.length > 0) box.appendChild(barisBtn);
}

function loopAvatarDanNpc() {
  requestAnimationFrame(loopAvatarDanNpc);
  if (document.hidden) return;

  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.001, (now - _lastNpcFrameMs) / 1000));
  _lastNpcFrameMs = now;
  const waktu = now * 0.001;

  const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
  if (pid !== _lastNpcPlotId) muatDataNpcUntukPlot(pid);

  if (typeof player !== "undefined" && player.userData.rigR6) {
    const gerak = Math.hypot(
      player.position.x - _lastPlayerPos.x,
      player.position.z - _lastPlayerPos.z
    ) > 0.01;
    _lastPlayerPos.copy(player.position);
    const udara = typeof diTanah !== "undefined" ? !diTanah : false;
    const pegang = typeof toolDipakaiAktif !== "undefined" &&
      !!toolDipakaiAktif;
    animasikanRigR6(player.userData.rigR6, gerak, udara, pegang, waktu);
  }

  let npcChatKandidat = null;
  const devOn = typeof modeDev !== "undefined" && modeDev;

  daftarNpcPlot.forEach(n => {
    const awalX = n.mesh.position.x;
    const awalZ = n.mesh.position.z;
    const jarak = typeof player !== "undefined"
      ? player.position.distanceTo(n.mesh.position)
      : 999;
    n.pesanPaksa = "";

    if (!devOn) {
      if (n.perilaku === "patroli") {
        n.timer--;
        if (n.timer <= 0) {
          n.arah = Math.random() * Math.PI * 2;
          n.timer = 80 + Math.floor(Math.random() * 100);
        }
        n.mesh.rotation.y = n.arah;
        n.mesh.position.x -= Math.sin(n.arah) * 2.6 * dt;
        n.mesh.position.z -= Math.cos(n.arah) * 2.6 * dt;
        if (typeof cariTinggiLantai === "function") {
          n.mesh.position.y = cariTinggiLantai(
            n.mesh.position.x,
            n.mesh.position.y,
            n.mesh.position.z,
            2
          );
        }
      } else if (n.perilaku === "follow" && jarak > 2.4 && jarak < 35) {
        const dx = player.position.x - n.mesh.position.x;
        const dz = player.position.z - n.mesh.position.z;
        n.mesh.rotation.y = Math.atan2(-dx, -dz);
        n.mesh.position.x += (dx / jarak) * 4.2 * dt;
        n.mesh.position.z += (dz / jarak) * 4.2 * dt;
      } else if (n.perilaku === "ghost" && jarak < 40) {
        const dx = player.position.x - n.mesh.position.x;
        const dz = player.position.z - n.mesh.position.z;
        n.mesh.rotation.y = Math.atan2(-dx, -dz);
        if (jarak > 1.8) {
          n.mesh.position.x += (dx / jarak) * 5.0 * dt;
          n.mesh.position.z += (dz / jarak) * 5.0 * dt;
        }
        n.mesh.position.y = player.position.y + 0.8 +
          Math.sin(waktu * 4.5) * 0.45;
      } else if (n.perilaku === "script" && n.compiledFn) {
        try {
          n.compiledFn(
            n,
            n.mesh,
            player,
            jarak,
            dt,
            waktu,
            teks => { n.pesanPaksa = String(teks || ""); }
          );
        } catch (err) {}
      }
    }

    const bergerak = Math.hypot(
      n.mesh.position.x - awalX,
      n.mesh.position.z - awalZ
    ) > 0.004;
    animasikanRigR6(n.mesh, bergerak, false, false, waktu);

    const punyaChat = !!(n.pesanPaksa || n.dialog);
    if (punyaChat && jarak < 4.6 && !npcChatKandidat) {
      npcChatKandidat = n;
    }
  });

  tampilkanChatNpc(npcChatKandidat);
}

window.addEventListener("keydown", e => {
  const tag = document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.code === "KeyN") toggleModalNpc();
});

function initAvatarDanNpc() {
  try {
    const raw = localStorage.getItem(STORAGE_AVATAR_KEY);
    if (raw) Object.assign(configAvatarPemain, JSON.parse(raw));
  } catch (e) {}

  terapkanAvatarKePlayer();
  buatUIAvatarDanNpc();
  muatDataNpcUntukPlot();
  loopAvatarDanNpc();
}

initAvatarDanNpc();
// =========================================================
// ROBLOX AVATAR STUDIO PRO V3 - ANTI-BLINK & CLICKABLE (1/3)
// =========================================================
(function initRobloxAvatarStudioV3() {
  const AVA_UGC_KEY = "GTA_RBX_UGC_CATALOG_V1";

  function getAkunSuffix() {
    if (typeof akunAktif !== "undefined" && akunAktif && akunAktif.id) return "_" + akunAktif.id;
    try {
      const s = localStorage.getItem("GTA_SOCIAL_SESI_ID_V1");
      if (s) return "_" + s;
    } catch (e) {}
    return "_guest";
  }

  window.rbxAvatarCfg = {
    rigType: "R15",
    bundle: "Default",
    colors: { head: "#f1c27d", torso: "#2563eb", armL: "#f1c27d", armR: "#f1c27d", legL: "#1e293b", legR: "#1e293b" },
    scale: { height: 1.0, width: 1.0, head: 1.0, bodyType: 0.5 },
    headShape: "Classic",
    face: "Smile",
    makeup: "None",
    clothing: { classicShirt: "None", layeredTop: "None", layeredBottom: "None" },
    accessories: { hat: "None", faceAcc: "None", neck: "None", shoulder: "None", back: "None", waist: "None", front: "None" },
    animations: { idle: "Default", walk: "Default", jump: "Default", emote: "Emote Lambaian" }
  };

  window.muatAvatarSesuaiAkun = function () {
    const sfx = getAkunSuffix();
    try {
      const raw = localStorage.getItem("GTA_RBX_AVATAR_PRO_CFG_V1" + sfx);
      if (raw) {
        const parsed = JSON.parse(raw);
        Object.assign(window.rbxAvatarCfg, parsed);
      }
    } catch (e) {}
    if (typeof window.terapkanRbxAvatarKePlayer === "function") window.terapkanRbxAvatarKePlayer();
  };

  window.simpanRbxAvatarCfg = function () {
    localStorage.setItem("GTA_RBX_AVATAR_PRO_CFG_V1" + getAkunSuffix(), JSON.stringify(window.rbxAvatarCfg));
  };

  const KATALOG_BAWAAN = Array.of(
    { id: "hat_cap", nama: "Roblox Cap", kategori: "hat", harga: 0, warna: "#ef4444", bentuk: "cap" },
    { id: "hat_crown", nama: "Golden Crown", kategori: "hat", harga: 500, warna: "#facc15", bentuk: "crown" },
    { id: "hat_headphones", nama: "Pro Headphones", kategori: "hat", harga: 150, warna: "#38bdf8", bentuk: "headphones" },
    { id: "face_shades", nama: "Cool Shades", kategori: "faceAcc", harga: 0, warna: "#0f172a", bentuk: "glasses" },
    { id: "neck_scarf", nama: "Winter Scarf", kategori: "neck", harga: 0, warna: "#dc2626", bentuk: "scarf" },
    { id: "shd_pauldron", nama: "Cyber Pauldron", kategori: "shoulder", harga: 250, warna: "#6366f1", bentuk: "pauldron" },
    { id: "back_wings", nama: "Angel Wings", kategori: "back", harga: 800, warna: "#f8fafc", bentuk: "wings" },
    { id: "back_jetpack", nama: "Mini Jetpack", kategori: "back", harga: 400, warna: "#fb923c", bentuk: "jetpack" },
    { id: "waist_katana", nama: "Waist Katana", kategori: "waist", harga: 300, warna: "#94a3b8", bentuk: "katana" },
    { id: "front_shield", nama: "Chest Core", kategori: "front", harga: 0, warna: "#22d3ee", bentuk: "core" }
  );

  window.getRbxCatalogItems = function () {
    let ugc = Array.of();
    try { ugc = JSON.parse(localStorage.getItem(AVA_UGC_KEY) || "[]"); } catch (e) {}
    return KATALOG_BAWAAN.concat(ugc);
  };

  window.getOwnedAvatarItems = function () {
    try {
      const raw = localStorage.getItem("GTA_RBX_AVATAR_OWNED_V1" + getAkunSuffix());
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return Array.of("hat_cap", "face_shades", "neck_scarf", "front_shield");
  };

  window.unlockAvatarAccessory = function (itemId, namaHadiah) {
    const owned = window.getOwnedAvatarItems();
    if (!owned.includes(itemId)) {
      owned.push(itemId);
      localStorage.setItem("GTA_RBX_AVATAR_OWNED_V1" + getAkunSuffix(), JSON.stringify(owned));
      const st = document.getElementById("status");
      if (st) st.innerText = "Hadiah Avatar: " + (namaHadiah || itemId) + "!";
    }
  };

  // Pasang tombol Avatar rapi di sebelah "Profil / Akun" & hilangkan dari MENU (hanya sekali, anti-blink)
  setInterval(() => {
    const gridMenu = document.getElementById("hud-compact-grid");
    if (gridMenu) {
      gridMenu.querySelectorAll(".hud-ico-btn").forEach(btn => {
        const lbl = (btn.textContent || "").trim().toLowerCase();
        if ((lbl === "avatar" || lbl === "profile") && btn.style.display !== "none") {
          btn.style.display = "none";
        }
      });
    }

    if (!document.getElementById("btn-avatar-sebelah-profil")) {
      const semuaBtn = document.querySelectorAll("button");
      for (const b of semuaBtn) {
        if (b.textContent && b.textContent.trim() === "Profil / Akun" && b.parentElement) {
          const wrap = document.createElement("div");
          wrap.id = "btn-avatar-sebelah-profil";
          wrap.style.cssText = "display:inline-flex;align-items:center;gap:6px;margin-right:6px;";
          const btnAva = document.createElement("button");
          btnAva.type = "button";
          btnAva.textContent = "Avatar";
          btnAva.style.cssText =
            "width:auto;margin:0;padding:6px 12px;border-radius:8px;" +
            "background:linear-gradient(135deg,#0284c7,#7c3aed);color:#fff;" +
            "font-weight:700;font-size:11.5px;border:1px solid #38bdf8;cursor:pointer;";
          btnAva.onclick = e => {
            e.stopPropagation();
            e.preventDefault();
            window.bukaModalAvatar();
          };
          wrap.appendChild(btnAva);
          b.parentElement.insertBefore(wrap, b);
          break;
        }
      }
    }
  }, 600);

  window.muatAvatarSesuaiAkun();
// =========================================================
// ROBLOX AVATAR STUDIO PRO V3 - ANTI-BLINK & CLICKABLE (2/3)
// =========================================================
  function buatMeshAksesori(item) {
    const grp = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: item.warna || "#38bdf8", roughness: 0.4, metalness: 0.2 });

    if (Array.isArray(item.parts) && item.parts.length > 0) {
      item.parts.forEach(pt => {
        let geo = new THREE.BoxGeometry(1, 1, 1);
        if (pt.jenis === "part_cylinder") geo = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
        else if (pt.jenis === "part_sphere") geo = new THREE.SphereGeometry(0.55, 16, 12);
        const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: pt.warna || "#38bdf8" }));
        m.position.set(pt.dx || 0, pt.dy || 0, pt.dz || 0);
        m.rotation.set(pt.rx || 0, pt.ry || 0, pt.rz || 0);
        m.scale.set(pt.sx || 0.5, pt.sy || 0.5, pt.sz || 0.5);
        grp.add(m);
      });
      return grp;
    }

    if (item.bentuk === "cap") {
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.32, 0.76), mat);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.42), mat);
      visor.position.set(0, -0.1, -0.45);
      grp.add(dome, visor);
    } else if (item.bentuk === "crown") {
      grp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.28, 8), mat));
    } else if (item.bentuk === "headphones") {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.1, 0.15), mat);
      band.position.y = 0.35;
      const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14), mat);
      earL.rotation.z = Math.PI / 2;
      earL.position.set(-0.44, 0, 0);
      const earR = earL.clone();
      earR.position.x = 0.44;
      grp.add(band, earL, earR);
    } else if (item.bentuk === "glasses") {
      grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.2, 0.12), mat));
    } else if (item.bentuk === "scarf") {
      const torus = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.12, 8, 20), mat);
      torus.rotation.x = Math.PI / 2;
      grp.add(torus);
    } else if (item.bentuk === "wings") {
      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.1, 0.08), mat);
      wL.position.set(-0.6, 0.1, 0.15);
      wL.rotation.y = 0.35;
      const wR = wL.clone();
      wR.position.x = 0.6;
      wR.rotation.y = -0.35;
      grp.add(wL, wR);
    } else {
      grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.55), mat));
    }
    return grp;
  }

  window.terapkanRbxAvatarKePlayer = function () {
    if (typeof player === "undefined" || !player) return;
    const cfg = window.rbxAvatarCfg;
    const rig = player.userData.rigR6 || player;
    const limbs = rig.userData && rig.userData.limbs;
    if (!limbs) return;

    const w = cfg.scale.width || 1.0;
    const h = cfg.scale.height || 1.0;
    const hs = cfg.scale.head || 1.0;
    rig.scale.set(w, h, w);
    if (limbs.headGroup) limbs.headGroup.scale.set(hs / w, hs / h, hs / w);

    const setWarna = (nd, hex) => {
      if (!nd || !hex) return;
      nd.traverse(ch => {
        if (ch.isMesh && ch.material && !ch.userData._isAcc) ch.material.color.set(hex);
      });
    };

    const warnaBaju = cfg.clothing.layeredTop !== "None"
      ? (cfg.clothing.layeredTop === "Hoodie" ? "#0284c7" : (cfg.clothing.layeredTop === "Jacket" ? "#1e293b" : "#f59e0b"))
      : cfg.colors.torso;
    const warnaCelana = cfg.clothing.layeredBottom !== "None"
      ? (cfg.clothing.layeredBottom === "CargoPants" ? "#3f6212" : "#334155")
      : cfg.colors.legL;

    setWarna(limbs.headGroup, cfg.colors.head);
    setWarna(limbs.torso, warnaBaju);
    setWarna(limbs.armL, cfg.clothing.layeredTop !== "None" ? warnaBaju : cfg.colors.armL);
    setWarna(limbs.armR, cfg.clothing.layeredTop !== "None" ? warnaBaju : cfg.colors.armR);
    setWarna(limbs.legL, warnaCelana);
    setWarna(limbs.legR, cfg.clothing.layeredBottom !== "None" ? warnaCelana : cfg.colors.legR);

    if (limbs.torso) {
      const lb = cfg.clothing.layeredTop !== "None" ? 1.12 : (cfg.rigType === "R15" ? 1.04 : 1.0);
      limbs.torso.scale.set(lb, 1, lb);
    }

    const katalog = window.getRbxCatalogItems();
    const slotTarget = {
      hat: { node: limbs.headGroup, pos: Array.of(0, 0.42, 0) },
      faceAcc: { node: limbs.headGroup, pos: Array.of(0, 0.05, -0.36) },
      neck: { node: limbs.torso, pos: Array.of(0, 0.52, 0) },
      shoulder: { node: limbs.armL, pos: Array.of(-0.15, 0.42, 0) },
      back: { node: limbs.torso, pos: Array.of(0, 0.1, 0.28) },
      waist: { node: limbs.torso, pos: Array.of(-0.35, -0.45, 0) },
      front: { node: limbs.torso, pos: Array.of(0, 0.1, -0.28) }
    };

    Object.values(slotTarget).forEach(st => {
      if (!st.node) return;
      st.node.children.filter(c => c.userData && c.userData._isAccSlot).forEach(c => st.node.remove(c));
    });

    Object.keys(cfg.accessories).forEach(slotKey => {
      const id = cfg.accessories[slotKey];
      if (!id || id === "None") return;
      const item = katalog.find(x => x.id === id);
      const tgt = slotTarget[slotKey];
      if (!item || !tgt || !tgt.node) return;
      const meshAcc = buatMeshAksesori(item);
      meshAcc.userData._isAccSlot = true;
      meshAcc.traverse(ch => { ch.userData._isAcc = true; });
      meshAcc.position.set(tgt.pos.at(0), tgt.pos.at(1), tgt.pos.at(2));
      tgt.node.add(meshAcc);
    });
  };

  // Preview 3D/2D Mannequin (Hanya dibuat 1x agar tidak kedip!)
  let _avaRenderer = null, _avaScene = null, _avaCam3D = null, _avaCam2D = null, _avaMannequin = null;
  let _avaMode = "3D", _avaRotY = 0.35, _avaRotX = 0.06, _avaSpin = false, _avaLoopOn = false;

  window.updateMannequin3D = function () {
    if (!_avaScene) return;
    if (_avaMannequin) _avaScene.remove(_avaMannequin);

    const cfg = window.rbxAvatarCfg;
    const root = new THREE.Group();
    const mkMat = hex => new THREE.MeshStandardMaterial({ color: hex || "#f1c27d", roughness: 0.45 });
    const w = cfg.scale.width || 1.0, h = cfg.scale.height || 1.0, hs = cfg.scale.head || 1.0;

    const lb = cfg.clothing.layeredTop !== "None" ? 1.12 : (cfg.rigType === "R15" ? 1.04 : 1.0);
    const warnaBaju = cfg.clothing.layeredTop !== "None"
      ? (cfg.clothing.layeredTop === "Hoodie" ? "#0284c7" : (cfg.clothing.layeredTop === "Jacket" ? "#1e293b" : "#f59e0b"))
      : cfg.colors.torso;
    const warnaCelana = cfg.clothing.layeredBottom !== "None"
      ? (cfg.clothing.layeredBottom === "CargoPants" ? "#3f6212" : "#334155")
      : cfg.colors.legL;

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.0 * lb, 1.1, 0.52 * lb), mkMat(warnaBaju));
    torso.position.set(0, 0.15, 0);

    const headGeo = cfg.headShape === "Round" ? new THREE.SphereGeometry(0.42, 18, 16) : new THREE.BoxGeometry(0.72, 0.72, 0.72);
    const head = new THREE.Mesh(headGeo, mkMat(cfg.colors.head));
    head.position.set(0, 1.08, 0);
    head.scale.set(hs / w, hs / h, hs / w);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.05), eyeMat);
    eyeL.position.set(-0.15, 0.06, 0.36);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.15;
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.05), eyeMat);
    mouth.position.set(0, -0.14, 0.36);
    head.add(eyeL, eyeR, mouth);

    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.05, 0.44), mkMat(cfg.clothing.layeredTop !== "None" ? warnaBaju : cfg.colors.armL));
    armL.position.set(-0.76, 0.15, 0);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.05, 0.44), mkMat(cfg.clothing.layeredTop !== "None" ? warnaBaju : cfg.colors.armR));
    armR.position.set(0.76, 0.15, 0);

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.05, 0.46), mkMat(warnaCelana));
    legL.position.set(-0.26, -0.95, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.05, 0.46), mkMat(cfg.clothing.layeredBottom !== "None" ? warnaCelana : cfg.colors.legR));
    legR.position.set(0.26, -0.95, 0);

    root.add(torso, head, armL, armR, legL, legR);

    const katalog = window.getRbxCatalogItems();
    const slotMap = {
      hat: { parent: head, pos: Array.of(0, 0.42, 0) },
      faceAcc: { parent: head, pos: Array.of(0, 0.05, 0.38) },
      neck: { parent: torso, pos: Array.of(0, 0.55, 0) },
      shoulder: { parent: armL, pos: Array.of(-0.15, 0.45, 0) },
      back: { parent: torso, pos: Array.of(0, 0.1, -0.3) },
      waist: { parent: torso, pos: Array.of(-0.4, -0.45, 0) },
      front: { parent: torso, pos: Array.of(0, 0.1, 0.3) }
    };

    Object.keys(cfg.accessories).forEach(sk => {
      const id = cfg.accessories[sk];
      if (!id || id === "None") return;
      const item = katalog.find(x => x.id === id);
      const tgt = slotMap[sk];
      if (!item || !tgt) return;
      const mAcc = buatMeshAksesori(item);
      mAcc.rotation.y = Math.PI;
      mAcc.position.set(tgt.pos.at(0), tgt.pos.at(1), tgt.pos.at(2));
      tgt.parent.add(mAcc);
    });

    root.scale.set(w, h, w);
    _avaMannequin = root;
    _avaScene.add(_avaMannequin);
  };
// =========================================================
// ROBLOX AVATAR STUDIO PRO V3 - ANTI-BLINK & CLICKABLE (3A)
// =========================================================
  let _tabV3 = "body";

  function bangunKerangkaModalSekali() {
    if (document.getElementById("rbx-ava-overlay")) return;

    const st = document.createElement("style");
    st.textContent = Array.of(
      "#rbx-ava-overlay { position:fixed;inset:0;background:rgba(2,6,23,0.78);backdrop-filter:blur(6px);z-index:999999;display:none;align-items:center;justify-content:center;pointer-events:auto; }",
      "#rbx-ava-box { width:840px;max-width:96vw;height:530px;max-height:88vh;background:#0f172a;border:1.5px solid #38bdf8;border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.92);color:#f8fafc;font-size:11.5px;pointer-events:auto; }",
      ".ava3-head { display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#111827;border-bottom:1px solid #1e293b; }",
      ".ava3-body { display:grid;grid-template-columns:265px 1fr;flex:1;overflow:hidden; }",
      "@media (max-width:680px) { .ava3-body { grid-template-columns:1fr;grid-template-rows:205px 1fr; } }",
      ".ava3-left { position:relative;background:radial-gradient(circle at 50% 45%,#1e293b 0%,#090d16 100%);border-right:1px solid #1e293b;overflow:hidden; }",
      "#ava3-canvas { width:100%;height:100%;display:block;cursor:grab;touch-action:none; }",
      ".ava3-bar-prev { position:absolute;bottom:8px;left:8px;right:8px;display:flex;justify-content:center;gap:5px;z-index:5; }",
      ".ava3-pbtn { background:rgba(15,23,42,0.88);border:1px solid #334155;color:#e2e8f0;padding:4px 10px;font-size:10px;border-radius:6px;width:auto;margin:0;cursor:pointer; }",
      ".ava3-pbtn.on { background:#0284c7;border-color:#38bdf8;color:#fff; }",
      ".ava3-right { display:flex;flex-direction:column;overflow:hidden; }",
      ".ava3-tabs { display:flex;gap:4px;padding:8px 10px;background:#111827;border-bottom:1px solid #1e293b;overflow-x:auto; }",
      ".ava3-tbtn { padding:6px 10px;margin:0;width:auto;border-radius:7px;background:#1e293b;color:#94a3b8;border:1px solid transparent;font-size:11px;font-weight:600;white-space:nowrap;cursor:pointer; }",
      ".ava3-tbtn.on { background:#0284c7;color:#fff;border-color:#38bdf8; }",
      "#ava3-content { flex:1;overflow-y:auto;padding:12px;display:grid;gap:10px;align-content:start; }",
      ".ava3-card { background:#162032;border:1px solid #26354d;border-radius:10px;padding:10px;display:grid;gap:8px; }",
      ".ava3-ctitle { font-size:10.5px;font-weight:700;color:#38bdf8;text-transform:uppercase;letter-spacing:0.5px; }",
      ".ava3-g2 { display:grid;grid-template-columns:repeat(2,1fr);gap:8px; }",
      ".ava3-g3 { display:grid;grid-template-columns:repeat(3,1fr);gap:8px; }",
      ".ava3-item { background:#1e293b;border:1px solid #334155;border-radius:8px;padding:8px;display:flex;flex-direction:column;justify-content:space-between;gap:5px; }"
    ).join("\n");
    document.head.appendChild(st);

    const ov = document.createElement("div");
    ov.id = "rbx-ava-overlay";
    ov.addEventListener("pointerdown", e => e.stopPropagation());
    ov.addEventListener("mousedown", e => e.stopPropagation());
    ov.addEventListener("click", e => e.stopPropagation());

    ov.innerHTML = Array.of(
      "<div id='rbx-ava-box'>",
      "<div class='ava3-head'><b style='color:#38bdf8;font-size:13px;'>AVATAR STUDIO & UGC CATALOG</b>",
      "<button type='button' id='ava3-close' style='width:auto;margin:0;padding:3px 10px;background:#dc2626;color:#fff;border-radius:6px;cursor:pointer;'>X</button></div>",
      "<div class='ava3-body'>",
      "<div class='ava3-left'><canvas id='ava3-canvas'></canvas>",
      "<div class='ava3-bar-prev'>",
      "<button type='button' id='ava3-m3d' class='ava3-pbtn on'>3D View</button>",
      "<button type='button' id='ava3-m2d' class='ava3-pbtn'>2D View</button>",
      "<button type='button' id='ava3-spin' class='ava3-pbtn'>Spin</button>",
      "</div></div>",
      "<div class='ava3-right'><div class='ava3-tabs' id='ava3-tabs'></div><div id='ava3-content'></div></div>",
      "</div></div>"
    ).join("");
    document.body.appendChild(ov);

    document.getElementById("ava3-close").onclick = () => { ov.style.display = "none"; };
    document.getElementById("ava3-m3d").onclick = () => {
      _avaMode = "3D";
      document.getElementById("ava3-m3d").classList.add("on");
      document.getElementById("ava3-m2d").classList.remove("on");
    };
    document.getElementById("ava3-m2d").onclick = () => {
      _avaMode = "2D";
      _avaRotY = 0; _avaRotX = 0;
      document.getElementById("ava3-m2d").classList.add("on");
      document.getElementById("ava3-m3d").classList.remove("on");
    };
    document.getElementById("ava3-spin").onclick = e => {
      _avaSpin = !_avaSpin;
      e.target.classList.toggle("on", _avaSpin);
    };

    const cv = document.getElementById("ava3-canvas");
    const w = 265, h = 440;
    _avaRenderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    _avaRenderer.setSize(w, h);
    _avaRenderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));

    _avaScene = new THREE.Scene();
    _avaScene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const dir = new THREE.DirectionalLight(0xffffff, 0.95);
    dir.position.set(3, 5, 4);
    _avaScene.add(dir);

    const grid = new THREE.GridHelper(4, 8, 0x38bdf8, 0x1e293b);
    grid.position.y = -1.5;
    _avaScene.add(grid);

    _avaCam3D = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
    _avaCam3D.position.set(0, 0.15, 4.8);
    const asp = w / h, fr = 2.25;
    _avaCam2D = new THREE.OrthographicCamera(-fr * asp, fr * asp, fr, -fr, 0.1, 50);
    _avaCam2D.position.set(0, 0.1, 5);

    let drag = false, lx = 0, ly = 0;
    cv.onpointerdown = e => { drag = true; lx = e.clientX; ly = e.clientY; };
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      _avaRotY += (e.clientX - lx) * 0.015;
      if (_avaMode === "3D") _avaRotX = Math.max(-0.5, Math.min(0.5, _avaRotX + (e.clientY - ly) * 0.01));
      lx = e.clientX; ly = e.clientY;
    });
    window.addEventListener("pointerup", () => { drag = false; });

    if (!_avaLoopOn) {
      _avaLoopOn = true;
      (function loopAvaPreview() {
        requestAnimationFrame(loopAvaPreview);
        const box = document.getElementById("rbx-ava-overlay");
        if (!box || box.style.display === "none" || !_avaRenderer) return;
        if (_avaSpin && !drag) _avaRotY += 0.015;
        if (_avaMannequin) {
          _avaMannequin.rotation.y = _avaRotY;
          _avaMannequin.rotation.x = _avaMode === "2D" ? 0 : _avaRotX;
        }
        _avaRenderer.render(_avaScene, _avaMode === "2D" ? _avaCam2D : _avaCam3D);
      })();
    }
  }
// =========================================================
// ROBLOX AVATAR STUDIO PRO V3 - ANTI-BLINK & CLICKABLE (3B)
// =========================================================
  window.bukaModalAvatar = function () {
    bangunKerangkaModalSekali();
    window.muatAvatarSesuaiAkun();
    const ov = document.getElementById("rbx-ava-overlay");
    ov.style.display = "flex";
    window.updateMannequin3D();
    window.renderTabAvatarV3();
  };

  window.renderTabAvatarV3 = function () {
    const tabWrap = document.getElementById("ava3-tabs");
    const box = document.getElementById("ava3-content");
    if (!tabWrap || !box) return;
    const cfg = window.rbxAvatarCfg;

    const tabs = Array.of(
      Array.of("body", "Body & Rig"),
      Array.of("head", "Head & Face"),
      Array.of("cloth", "Clothing"),
      Array.of("acc", "Accessories"),
      Array.of("anim", "Animations"),
      Array.of("outfit", "Outfits"),
      Array.of("catalog", "Catalog & UGC")
    );

    tabWrap.innerHTML = tabs.map(t =>
      "<button type='button' class='ava3-tbtn " + (_tabV3 === t.at(0) ? "on" : "") + "' " +
      "onclick='rbxPilihTabV3(\"" + t.at(0) + "\")'>" + t.at(1) + "</button>"
    ).join("");

    if (_tabV3 === "body") {
      box.innerHTML = Array.of(
        "<div class='ava3-card'><div class='ava3-ctitle'>Kerangka & Bundle</div><div class='ava3-g2'>",
        "<label>Tipe Rig:<select onchange='rbxUbahAvaV3(\"rigType\",this.value)'>" +
          "<option value='R15' " + (cfg.rigType === "R15" ? "selected" : "") + ">R15 (15 Joint Luwes)</option>" +
          "<option value='R6' " + (cfg.rigType === "R6" ? "selected" : "") + ">R6 (6 Joint Klasik)</option></select></label>",
        "<label>Bundle:<select onchange='rbxUbahAvaV3(\"bundle\",this.value)'>" +
          Array.of("Default", "Blocky", "Athletic", "Hero", "Chibi").map(b => "<option value='" + b + "' " + (cfg.bundle === b ? "selected" : "") + ">" + b + "</option>").join("") +
        "</select></label></div></div>",

        "<div class='ava3-card'><div class='ava3-ctitle'>Skala Tubuh</div><div class='ava3-g2'>",
        "<label>Height (<span id='lbl-sc-h'>" + cfg.scale.height + "</span>x):<input type='range' min='0.75' max='1.35' step='0.05' value='" + cfg.scale.height + "' oninput='rbxUbahSkalaV3(\"height\",this.value)'></label>",
        "<label>Width (<span id='lbl-sc-w'>" + cfg.scale.width + "</span>x):<input type='range' min='0.7' max='1.4' step='0.05' value='" + cfg.scale.width + "' oninput='rbxUbahSkalaV3(\"width\",this.value)'></label>",
        "<label>Head (<span id='lbl-sc-hd'>" + cfg.scale.head + "</span>x):<input type='range' min='0.75' max='1.45' step='0.05' value='" + cfg.scale.head + "' oninput='rbxUbahSkalaV3(\"head\",this.value)'></label>",
        "<label>BodyType (<span id='lbl-sc-bt'>" + cfg.scale.bodyType + "</span>):<input type='range' min='0' max='1' step='0.1' value='" + cfg.scale.bodyType + "' oninput='rbxUbahSkalaV3(\"bodyType\",this.value)'></label>",
        "</div></div>",

        "<div class='ava3-card'><div class='ava3-ctitle'>Warna Kulit (Per Bagian)</div><div class='ava3-g3'>",
        "<label>Head:<input type='color' value='" + cfg.colors.head + "' oninput='rbxUbahWarnaV3(\"head\",this.value)'></label>",
        "<label>Torso:<input type='color' value='" + cfg.colors.torso + "' oninput='rbxUbahWarnaV3(\"torso\",this.value)'></label>",
        "<label>Left Arm:<input type='color' value='" + cfg.colors.armL + "' oninput='rbxUbahWarnaV3(\"armL\",this.value)'></label>",
        "<label>Right Arm:<input type='color' value='" + cfg.colors.armR + "' oninput='rbxUbahWarnaV3(\"armR\",this.value)'></label>",
        "<label>Left Leg:<input type='color' value='" + cfg.colors.legL + "' oninput='rbxUbahWarnaV3(\"legL\",this.value)'></label>",
        "<label>Right Leg:<input type='color' value='" + cfg.colors.legR + "' oninput='rbxUbahWarnaV3(\"legR\",this.value)'></label>",
        "</div></div>"
      ).join("");
      return;
    }

    if (_tabV3 === "head") {
      box.innerHTML = Array.of(
        "<div class='ava3-card'><div class='ava3-ctitle'>Kepala, Ekspresi & Riasan</div><div class='ava3-g3'>",
        "<label>Head Shape:<select onchange='rbxUbahAvaV3(\"headShape\",this.value)'>" +
          Array.of("Classic", "Round", "Trim").map(s => "<option value='" + s + "' " + (cfg.headShape === s ? "selected" : "") + ">" + s + "</option>").join("") + "</select></label>",
        "<label>Face / Dynamic:<select onchange='rbxUbahAvaV3(\"face\",this.value)'>" +
          Array.of("Smile", "Cool", "Angry", "Surprised", "Dynamic").map(f => "<option value='" + f + "' " + (cfg.face === f ? "selected" : "") + ">" + f + "</option>").join("") + "</select></label>",
        "<label>Makeup:<select onchange='rbxUbahAvaV3(\"makeup\",this.value)'>" +
          Array.of("None", "Blush", "Freckles", "CyberLine").map(mk => "<option value='" + mk + "' " + (cfg.makeup === mk ? "selected" : "") + ">" + mk + "</option>").join("") + "</select></label>",
        "</div></div>"
      ).join("");
      return;
    }

    if (_tabV3 === "cloth") {
      box.innerHTML = Array.of(
        "<div class='ava3-card'><div class='ava3-ctitle'>Classic & Layered Clothing (3D)</div><div class='ava3-g3'>",
        "<label>Classic Shirt:<select onchange='rbxUbahBajuV3(\"classicShirt\",this.value)'>" +
          Array.of("None", "CasualTee", "Suit", "Striped").map(x => "<option value='" + x + "' " + (cfg.clothing.classicShirt === x ? "selected" : "") + ">" + x + "</option>").join("") + "</select></label>",
        "<label>Layered Top (3D):<select onchange='rbxUbahBajuV3(\"layeredTop\",this.value)'>" +
          Array.of("None", "Hoodie", "Jacket", "Armor").map(x => "<option value='" + x + "' " + (cfg.clothing.layeredTop === x ? "selected" : "") + ">" + x + "</option>").join("") + "</select></label>",
        "<label>Layered Pants (3D):<select onchange='rbxUbahBajuV3(\"layeredBottom\",this.value)'>" +
          Array.of("None", "CargoPants", "Shorts").map(x => "<option value='" + x + "' " + (cfg.clothing.layeredBottom === x ? "selected" : "") + ">" + x + "</option>").join("") + "</select></label>",
        "</div></div>"
      ).join("");
      return;
    }

    window.renderTabAvatarV3Bawah(box, cfg);
  };
// =========================================================
// ROBLOX AVATAR STUDIO PRO V3 - ANTI-BLINK & CLICKABLE (3C)
// =========================================================
  window.renderTabAvatarV3Bawah = function (box, cfg) {
    const katalog = window.getRbxCatalogItems();
    const owned = window.getOwnedAvatarItems();

    if (_tabV3 === "acc") {
      const slots = Array.of(
        Array.of("hat", "Head / Hat"), Array.of("faceAcc", "Face"), Array.of("neck", "Neck"),
        Array.of("shoulder", "Shoulder"), Array.of("back", "Back"), Array.of("waist", "Waist"), Array.of("front", "Front")
      );
      box.innerHTML = "<div class='ava3-card'><div class='ava3-ctitle'>Pasang Aksesori</div><div class='ava3-g2'>" +
        slots.map(sl => {
          const itemsSlot = katalog.filter(k => k.kategori === sl.at(0) && owned.includes(k.id));
          return "<label>" + sl.at(1) + ":<select onchange='rbxUbahAccV3(\"" + sl.at(0) + "\",this.value)'>" +
            "<option value='None'>None</option>" +
            itemsSlot.map(it => "<option value='" + it.id + "' " + (cfg.accessories[sl.at(0)] === it.id ? "selected" : "") + ">" + it.nama + "</option>").join("") +
            "</select></label>";
        }).join("") + "</div></div>";
      return;
    }

    if (_tabV3 === "anim") {
      const listAnim = typeof daftarAnim !== "undefined" ? daftarAnim.map(a => a.nama) : Array.of("Default");
      box.innerHTML = Array.of(
        "<div class='ava3-card'><div class='ava3-ctitle'>Animations & Emotes</div><div class='ava3-g3'>",
        "<label>Idle:<select onchange='rbxUbahAnimV3(\"idle\",this.value)'><option value='Default'>Default</option>" + listAnim.map(n => "<option value='" + n + "' " + (cfg.animations.idle === n ? "selected" : "") + ">" + n + "</option>").join("") + "</select></label>",
        "<label>Walk:<select onchange='rbxUbahAnimV3(\"walk\",this.value)'><option value='Default'>Default</option>" + listAnim.map(n => "<option value='" + n + "' " + (cfg.animations.walk === n ? "selected" : "") + ">" + n + "</option>").join("") + "</select></label>",
        "<label>Jump:<select onchange='rbxUbahAnimV3(\"jump\",this.value)'><option value='Default'>Default</option>" + listAnim.map(n => "<option value='" + n + "' " + (cfg.animations.jump === n ? "selected" : "") + ">" + n + "</option>").join("") + "</select></label>",
        "</div><button type='button' onclick='if(typeof playAnim===\"function\")playAnim(rbxAvatarCfg.animations.emote,true)' style='background:#0284c7;color:#fff;'>Test Emote</button></div>"
      ).join("");
      return;
    }

    if (_tabV3 === "outfit") {
      let outfits = Array.of();
      try { outfits = JSON.parse(localStorage.getItem("GTA_RBX_AVATAR_OUTFITS_V1" + getAkunSuffix()) || "[]"); } catch (e) {}
      box.innerHTML = Array.of(
        "<div class='ava3-card'><div class='ava3-ctitle'>Outfits / Simpan Kostum</div>",
        "<button type='button' onclick='rbxSimpanOutfitV3()' style='background:#16a34a;color:#fff;'>+ Simpan Kostum Saat Ini</button>",
        "<div class='ava3-g3'>",
        outfits.map((o, idx) =>
          "<div class='ava3-item'><b>" + o.nama + "</b>" +
          "<button type='button' onclick='rbxPakaiOutfitV3(" + idx + ")' style='margin:0;padding:4px;background:#0284c7;'>Pakai</button></div>"
        ).join(""),
        "</div></div>"
      ).join("");
      return;
    }

    if (_tabV3 === "catalog") {
      box.innerHTML = Array.of(
        "<div class='ava3-card' style='border-color:#38bdf8;'><div style='display:flex;justify-content:space-between;align-items:center;gap:8px;'>",
        "<div><b style='color:#38bdf8;'>UGC Creator</b><div style='font-size:10px;color:#94a3b8;'>Seleksi objek 3D di Edit Mode lalu Upload ke Catalog</div></div>",
        "<button type='button' onclick='rbxUploadUGCV3()' style='width:auto;margin:0;background:#7e22ce;color:#fff;padding:6px 10px;'>+ Upload Objek 3D</button>",
        "</div></div>",
        "<div class='ava3-g3'>",
        katalog.map(it => {
          const punya = owned.includes(it.id);
          return "<div class='ava3-item'>" +
            "<div style='height:30px;border-radius:6px;background:" + (it.warna || "#0284c7") + ";display:flex;align-items:center;justify-content:center;font-weight:bold;color:#fff;font-size:10px;'>" + it.kategori.toUpperCase() + "</div>" +
            "<b style='font-size:11px;'>" + it.nama + "</b>" +
            "<span style='font-size:10px;color:#94a3b8;'>" + (it.harga === 0 ? "FREE" : "$" + it.harga) + "</span>" +
            "<div style='display:grid;grid-template-columns:1fr 1fr;gap:4px;'>" +
            "<button type='button' onclick='rbxTryOnV3(\"" + it.id + "\")' style='margin:0;padding:3px;background:#475569;font-size:10px;'>Try-On</button>" +
            "<button type='button' onclick='rbxBeliV3(\"" + it.id + "\")' style='margin:0;padding:3px;background:" + (punya ? "#16a34a" : "#0284c7") + ";font-size:10px;'>" + (punya ? "Pakai" : "Beli") + "</button>" +
            "</div></div>";
        }).join(""),
        "</div>"
      ).join("");
    }
  };

  window.rbxPilihTabV3 = t => { _tabV3 = t; window.renderTabAvatarV3(); };
  window.rbxUbahAvaV3 = (k, v) => { window.rbxAvatarCfg[k] = v; window.simpanRbxAvatarCfg(); window.terapkanRbxAvatarKePlayer(); window.updateMannequin3D(); };
  window.rbxUbahSkalaV3 = (k, v) => {
    window.rbxAvatarCfg.scale[k] = parseFloat(v) || 1;
    const mapLbl = { height: "lbl-sc-h", width: "lbl-sc-w", head: "lbl-sc-hd", bodyType: "lbl-sc-bt" };
    const el = document.getElementById(mapLbl[k]);
    if (el) el.textContent = window.rbxAvatarCfg.scale[k];
    window.simpanRbxAvatarCfg();
    window.terapkanRbxAvatarKePlayer();
    window.updateMannequin3D();
  };
  window.rbxUbahWarnaV3 = (p, hex) => { window.rbxAvatarCfg.colors[p] = hex; window.simpanRbxAvatarCfg(); window.terapkanRbxAvatarKePlayer(); window.updateMannequin3D(); };
  window.rbxUbahBajuV3 = (k, v) => { window.rbxAvatarCfg.clothing[k] = v; window.simpanRbxAvatarCfg(); window.terapkanRbxAvatarKePlayer(); window.updateMannequin3D(); };
  window.rbxUbahAccV3 = (s, id) => { window.rbxAvatarCfg.accessories[s] = id; window.simpanRbxAvatarCfg(); window.terapkanRbxAvatarKePlayer(); window.updateMannequin3D(); };
  window.rbxUbahAnimV3 = (k, v) => { window.rbxAvatarCfg.animations[k] = v; window.simpanRbxAvatarCfg(); };

  window.rbxTryOnV3 = id => {
    const it = window.getRbxCatalogItems().find(x => x.id === id);
    if (!it) return;
    window.rbxAvatarCfg.accessories[it.kategori] = it.id;
    window.terapkanRbxAvatarKePlayer();
    window.updateMannequin3D();
  };

  window.rbxBeliV3 = id => {
    const it = window.getRbxCatalogItems().find(x => x.id === id);
    if (!it) return;
    const owned = window.getOwnedAvatarItems();
    if (!owned.includes(id)) {
      if (typeof uangPemain !== "undefined" && uangPemain < it.harga) return alert("Uang tidak cukup!");
      if (typeof uangPemain !== "undefined") uangPemain -= it.harga;
      window.unlockAvatarAccessory(id, it.nama);
    }
    window.rbxUbahAccV3(it.kategori, id);
    window.renderTabAvatarV3();
  };

  window.rbxSimpanOutfitV3 = () => {
    const nm = prompt("Nama Kostum:");
    if (!nm || !nm.trim()) return;
    const key = "GTA_RBX_AVATAR_OUTFITS_V1" + getAkunSuffix();
    let list = Array.of();
    try { list = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) {}
    list.push({ nama: nm.trim(), cfg: JSON.parse(JSON.stringify(window.rbxAvatarCfg)) });
    localStorage.setItem(key, JSON.stringify(list));
    window.renderTabAvatarV3();
  };

  window.rbxPakaiOutfitV3 = idx => {
    const key = "GTA_RBX_AVATAR_OUTFITS_V1" + getAkunSuffix();
    let list = Array.of();
    try { list = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) {}
    if (!list[idx]) return;
    window.rbxAvatarCfg = JSON.parse(JSON.stringify(list[idx].cfg));
    window.simpanRbxAvatarCfg();
    window.terapkanRbxAvatarKePlayer();
    window.updateMannequin3D();
    window.renderTabAvatarV3();
  };

  window.rbxUploadUGCV3 = () => {
    if (typeof objekTerpilihList === "undefined" || objekTerpilihList.length === 0) {
      return alert("Masuk ke Edit Mode (E) dan seleksi objek 3D yang ingin dijadikan aksesori!");
    }
    const nama = prompt("Nama Aksesori UGC:");
    if (!nama || !nama.trim()) return;
    const slot = prompt("Slot (hat / faceAcc / neck / shoulder / back / waist / front):", "hat");
    if (!slot) return;
    const harga = Math.max(0, parseInt(prompt("Harga (0 = Free):", "0"), 10) || 0);
    const pusat = objekTerpilihList.at(0).position.clone();
    const parts = objekTerpilihList.map(m => ({
      jenis: m.userData.jenis || "part_block",
      warna: "#" + m.material.color.getHexString(),
      dx: Number((m.position.x - pusat.x).toFixed(3)),
      dy: Number((m.position.y - pusat.y).toFixed(3)),
      dz: Number((m.position.z - pusat.z).toFixed(3)),
      rx: m.rotation.x, ry: m.rotation.y, rz: m.rotation.z,
      sx: Number((m.scale.x * 0.45).toFixed(3)),
      sy: Number((m.scale.y * 0.45).toFixed(3)),
      sz: Number((m.scale.z * 0.45).toFixed(3))
    }));
    const newId = "ugc_" + Date.now();
    let ugc = Array.of();
    try { ugc = JSON.parse(localStorage.getItem(AVA_UGC_KEY) || "[]"); } catch (e) {}
    ugc.push({ id: newId, nama: nama.trim(), kategori: slot.trim(), harga, parts });
    localStorage.setItem(AVA_UGC_KEY, JSON.stringify(ugc));
    window.unlockAvatarAccessory(newId, nama.trim());
    window.renderTabAvatarV3();
  };
})();
// =========================================================
// PATCH ANTI-BLINK V4: HENTIKAN KEDIPAN PADA TOMBOL & PREVIEW 3D
// =========================================================
(function fixAntiBlinkAvatarV4() {
  // 1. Bersihkan semua interval lama yang memicu render ulang DOM berulang-ulang
  const maxId = window.setInterval(() => {}, 99999);
  for (let i = 1; i <= maxId; i++) {
    window.clearInterval(i);
  }

  // 2. Pasang kembali sinkronisasi ringan HANYA untuk angka HP/Uang/Objek (tanpa menyentuh tombol/modal)
  window.setInterval(() => {
    const elHp = document.getElementById("hud-val-hp");
    const elUang = document.getElementById("hud-val-uang");
    const elObj = document.getElementById("hud-val-obj");
    if (elHp && typeof hpPemain !== "undefined") elHp.textContent = Math.round(hpPemain);
    if (elUang && typeof uangPemain !== "undefined") elUang.textContent = Math.round(uangPemain);
    if (elObj && typeof semuaObjekKota !== "undefined") elObj.textContent = semuaObjekKota.length;
  }, 500);

  // 3. Gunakan MutationObserver (hanya jalan jika elemen baru benar-benar muncul, 0% kedip)
  const sinkronTombolAvatarSekali = () => {
    const gridMenu = document.getElementById("hud-compact-grid");
    if (gridMenu) {
      gridMenu.querySelectorAll(".hud-ico-btn").forEach(btn => {
        const lbl = (btn.textContent || "").trim().toLowerCase();
        if ((lbl === "avatar" || lbl === "profile") && btn.style.display !== "none") {
          btn.style.display = "none";
        }
      });
    }

    if (!document.getElementById("btn-avatar-sebelah-profil")) {
      const semuaBtn = document.querySelectorAll("button");
      for (const b of semuaBtn) {
        if (b.textContent && b.textContent.trim() === "Profil / Akun" && b.parentElement) {
          const wrap = document.createElement("div");
          wrap.id = "btn-avatar-sebelah-profil";
          wrap.style.cssText = "display:inline-flex;align-items:center;gap:6px;margin-right:6px;";
          const btnAva = document.createElement("button");
          btnAva.type = "button";
          btnAva.textContent = "Avatar";
          btnAva.style.cssText =
            "width:auto;margin:0;padding:6px 12px;border-radius:8px;" +
            "background:linear-gradient(135deg,#0284c7,#7c3aed);color:#fff;" +
            "font-weight:700;font-size:11.5px;border:1px solid #38bdf8;cursor:pointer;";
          btnAva.onclick = e => {
            e.stopPropagation();
            e.preventDefault();
            if (typeof window.bukaModalAvatar === "function") window.bukaModalAvatar();
          };
          wrap.appendChild(btnAva);
          b.parentElement.insertBefore(wrap, b);
          break;
        }
      }
    }
  };

  sinkronTombolAvatarSekali();
  const observer = new MutationObserver(() => {
    if (!document.getElementById("btn-avatar-sebelah-profil")) {
      sinkronTombolAvatarSekali();
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // 4. Kunci ukuran & rasio canvas preview 3D agar tidak berkedip saat render frame
  const _asliBukaAva = window.bukaModalAvatar;
  if (typeof _asliBukaAva === "function") {
    window.bukaModalAvatar = function () {
      _asliBukaAva();
      const cv = document.getElementById("ava3-canvas");
      if (cv) {
        cv.style.width = "265px";
        cv.style.height = "440px";
      }
    };
  }
})();
