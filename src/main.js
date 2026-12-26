// Escena, cámara, UI y bucle. Los personajes vienen de specs.js (qwen4) y se construyen en build.js.
import * as THREE from '../vendor/three.module.js';
import { CHARACTERS } from './specs.js';
import { buildCharacter } from './build.js?v=6';
import { applyPose, zeroPose, blendPose, poseIdle, poseWalk, poseSignature, updateSprings } from './motion.js?v=6';

const Q = new URLSearchParams(location.search);

// Fichas: las de fábrica (src/specs.js) o las de un JSON externo (?specs=fichas.json).
// Así se pueden probar personajes generados por otro modelo sin tocar código.
let SPECS = CHARACTERS;
if (Q.get('specs')) {
  try {
    const r = await fetch(Q.get('specs'), { cache: 'no-store' });
    const j = await r.json();
    const list = Array.isArray(j) ? j : j.characters;
    if (Array.isArray(list) && list.length) {
      SPECS = list;
      // el título y la entradilla se ajustan si las fichas no son las diez de fábrica
      const h1 = document.querySelector('h1'), lead = document.querySelector('h1 + p');
      if (h1 && SPECS.length !== 10) h1.textContent = 'Los ' + SPECS.length;
      if (lead) {
        const modelo = j.modelo || 'otro modelo';
        lead.innerHTML = lead.innerHTML
          .replace('Diez', SPECS.length === 10 ? 'Diez' : String(SPECS.length))
          .replace('qwen4-max', modelo);
      }
    }
  } catch (e) { console.warn('no se pudo cargar', Q.get('specs'), e); }
}
// Modo comparativa: ?cmp=<id> → el MISMO personaje con cada modelo, en fila para verlos juntos.
let CMP = null;
if (Q.get('cmp')) {
  try {
    const j = await (await fetch('fichas/cmp/cmp.json', { cache: 'no-store' })).json();
    const id = Q.get('cmp') === '1' ? j.orden[0] : Q.get('cmp');
    const P = j.porPersonaje[id] || j.porPersonaje[j.orden[0]];
    CMP = { id: P.id || id, orden: j.orden, nombres: j.nombres || {}, actual: P };
    document.body.classList.add('cmpmode');
    SPECS = P.variants.map((v) => ({ ...v, name: v.modelo }));
    const h1 = document.querySelector('h1'), lead = document.querySelector('h1 + p');
    if (h1) h1.textContent = P.name;
    if (lead) lead.textContent = `El mismo personaje («${P.epithet || P.name}») construido por ${SPECS.length} modelos con el mismo menú de parámetros: cada uno eligió cuerpo, paleta y accesorio. Toca un modelo para ver su ficha.`;
  } catch (e) { console.warn('no se pudo cargar la comparativa', e); }
}
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Q.get('shot') ? 1 : Math.min(2, window.devicePixelRatio || 1));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
// sombras proyectadas de verdad (la mancha de contacto sigue estando para el apoyo)
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.05, 200);

// ---------- luces (cel-shading: una clave + hemisférica)
scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a892, 1.05));
const key = new THREE.DirectionalLight(0xfff4e2, 1.35);
key.position.set(-3.2, 6.5, 5.2);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -9; key.shadow.camera.right = 9;
key.shadow.camera.top = 9; key.shadow.camera.bottom = -9;
key.shadow.camera.near = 1; key.shadow.camera.far = 40;
key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
key.shadow.radius = 2.2;
scene.add(key);
scene.add(key.target); key.target.position.set(0, 0.9, 0);
const fill = new THREE.DirectionalLight(0xbfd8ff, 0.4);
fill.position.set(4, 2.4, -3);
scene.add(fill);

// ---------- suelo con degradado radial + halo
const floorCanvas = document.createElement('canvas');
floorCanvas.width = floorCanvas.height = 512;
{
  const g = floorCanvas.getContext('2d');
  const gr = g.createRadialGradient(256, 256, 20, 256, 256, 256);
  gr.addColorStop(0, '#fffdf7'); gr.addColorStop(0.45, '#f2ead9'); gr.addColorStop(1, '#e3d6c0');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
}
const floorTex = new THREE.CanvasTexture(floorCanvas);
floorTex.colorSpace = THREE.SRGBColorSpace;
const floor = new THREE.Mesh(new THREE.CircleGeometry(26, 64), new THREE.MeshBasicMaterial({ map: floorTex }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
// capa transparente que solo recibe la sombra proyectada (el suelo es MeshBasic)
const shadowCatcher = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.ShadowMaterial({ color: 0x3a2a1c, opacity: 0.28, transparent: true, depthWrite: false })
);
shadowCatcher.rotation.x = -Math.PI / 2;
shadowCatcher.position.y = 0.006;
shadowCatcher.receiveShadow = true;
scene.add(shadowCatcher);

// ---------- construcción de los 10
const cast = SPECS.map((spec, i) => {
  const R = buildCharacter(spec);
  scene.add(R.holder);
  // los personajes proyectan sombra; el parche de la cara y las sombras de contacto no
  for (const g of [R.holder, R.skin]) {
    if (!g) continue;
    g.traverse((o) => {
      if (o.isMesh && !o.userData.noShadow) { o.castShadow = true; o.frustumCulled = false; }
    });
  }
  if (R.skin) scene.add(R.skin);
  // sombra de contacto
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x3a2c20, transparent: true, opacity: 0.16, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.008;
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.5, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(spec.colors.accent), transparent: true, opacity: 0.85, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.004;
  const foot = new THREE.Group(); foot.add(sh); foot.add(halo); scene.add(foot);
  return {
    spec, R, foot, sh, halo,
    pose: zeroPose(), mode: 'idle', t: 0, seed: i * 1.37 + 0.4, prevBob: 0,
    home: new THREE.Vector3(), yawHome: 0, visible: true,
  };
});

// reparto en arco; si hay más de diez (comparativa de modelos) se reparten en filas
const COLS = 10;
let allZ = 0, allPitch = 0.07, allSP = 1.36;
function placeAll() {
  const n = cast.length, rows = Math.ceil(n / COLS), big = n > COLS;
  allSP = big ? 1.1 : 1.36;
  cast.forEach((c, i) => {
    const r = Math.floor(i / COLS), k = i % COLS;
    const rowN = Math.min(COLS, n - r * COLS);
    const stag = big && (r % 2) ? allSP * 0.5 : 0;   // filas impares desplazadas media celda
    const x = (k - (rowN - 1) / 2) * allSP + stag;
    c.home.set(x, 0, big ? -r * 2.7 : -0.012 * x * x + 0.02 * Math.abs(x));
    c.visible = true;
  });
  allZ = big ? -((rows - 1) * 2.7) / 2 : 0;
  allPitch = big ? 0.44 : 0.07;                       // más picado para que no se tapen las filas
}
placeAll();

// ---------- estado de vista
const state = {
  view: 'all',          // 'all' | 'focus'
  focusIdx: -1,
  mode: 'idle',
  auto: true,
};
const camState = { target: new THREE.Vector3(0, 0.95, 0), dist: 15.5, yaw: 0, pitch: 0.075, wantDist: 15.5, wantTarget: new THREE.Vector3(0, 0.95, 0), wantYaw: 0 };
const user = { dragging: false, lastX: 0, lastY: 0, idleSince: 0, pinch: 0 };

function snapCam() {
  camState.dist = camState.wantDist;
  camState.target.copy(camState.wantTarget);
  camState.yaw = camState.wantYaw;
}

function frameAll() {
  const n = cast.length, cols = Math.min(n, COLS), rows = Math.ceil(n / COLS);
  const width = allSP * (cols + (rows > 1 ? 0.5 : 0));
  const depth = 2.7 * (rows - 1) + 1.4;
  const fov = cam.fov * Math.PI / 180;
  const aspect = cam.aspect;
  const dV = (width * 0.5) / (Math.tan(fov / 2) * aspect);
  const dH = Math.max(2.6, depth * 0.85) / Math.tan(fov / 2);
  camState.wantDist = Math.max(dV, dH) * 1.04;
  camState.wantYaw = 0;
  camState.wantTarget.set(0, 0.92, allZ);
}
function frameFocus(i) {
  const c = cast[i];
  const H = c.spec.build.height;
  const mobile = window.innerWidth <= 900;
  if (mobile) {
    // en móvil la ficha ocupa la parte alta: encuadrar al personaje entre la ficha y el mando
    const d = Math.max(H * 4.3, 5.0);
    camState.wantDist = d;
    camState.wantTarget.set(c.home.x, H * 0.5 + 0.062 * d, c.home.z);
  } else {
    camState.wantDist = Math.max(H * 2.05, 3.3);
    camState.wantTarget.set(c.home.x, H * 0.55, c.home.z);
  }
  camState.wantYaw = 0;
  snapCam();
}
frameAll();

// ---------- UI
const chipsEl = document.getElementById('chips');
const modesEl = document.getElementById('modes');
const cardEl = document.getElementById('card');
const titleEl = document.getElementById('titlebar');

const MODES = [['idle', 'Parado'], ['walk', 'Andar'], ['run', 'Correr'], ['signature', 'Su firma']];

function buildUI() {
  if (CMP) {
    const bar = document.getElementById('cmpbar');
    bar.hidden = false;
    CMP.orden.forEach((id) => {
      const a = document.createElement('a');
      a.className = 'chip cmpchar' + (id === CMP.id ? ' on' : '');
      a.href = '?cmp=' + encodeURIComponent(id);
      a.textContent = CMP.nombres[id] || id;
      bar.appendChild(a);
    });
  }
  chipsEl.innerHTML = '';
  cast.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'chip';
    b.dataset.idx = i;
    b.innerHTML = `<i style="background:${c.spec.colors.accent}"></i><span>${c.spec.name}</span>`;
    b.onclick = () => { state.view = 'focus'; state.focusIdx = i; refreshUI(); frameFocus(i); snapCam(); };
    chipsEl.appendChild(b);
  });
  modesEl.innerHTML = '';
  MODES.forEach(([k, label]) => {
    const b = document.createElement('button');
    b.className = 'mode'; b.dataset.mode = k; b.textContent = label;
    b.onclick = () => { state.mode = k; refreshUI(); };
    modesEl.appendChild(b);
  });
  const back = document.createElement('button');
  back.className = 'mode back'; back.id = 'backBtn'; back.innerHTML = '<span class="full">← Los diez</span><span class="sh">←</span>';
  back.onclick = () => { state.view = 'all'; state.focusIdx = -1; refreshUI(); frameAll(); snapCam(); };
  modesEl.appendChild(back);
}

function swatch(c) {
  const { colors } = c.spec;
  return ['skin', 'hair', 'top', 'bottom', 'accent', 'eye'].map(k => `<span title="${k}" style="background:${colors[k]}"></span>`).join('');
}

function renderCard() {
  if (state.view !== 'focus') { cardEl.classList.remove('on'); cardEl.innerHTML = ''; return; }
  const c = cast[state.focusIdx], s = c.spec, m = s.motion;
  const stats = [
    ['velocidad', m.speed, 1.7], ['ritmo de pasos', m.cadence, 1.7], ['zancada', m.stride, 1.6],
    ['rebote', m.bounce, 1.5], ['cimbreo', m.sway, 1.6], ['brazos', m.armSwing, 1.6],
    ['inclinación', (m.lean + 6) / 20, 1], ['puntillas', m.tiptoe, 1], ['levita', m.float, 1],
  ];
  cardEl.innerHTML = `
    <div class="cardTop">
      <div class="swatches">${swatch(c)}</div>
      <div class="eyebrow">${s.age} · ${s.world}</div>
      <h2>${s.name}</h2>
      <div class="epithet">${s.epithet}</div>
      <blockquote>“${s.catchphrase}”</blockquote>
      <p class="bio">${s.bio}</p>
      <p class="pers"><b>Carácter:</b> ${s.personality} · <b>Movimiento:</b> ${m.style}</p>
    </div>
    <div class="motionBox">
      <h3>Cómo se mueve</h3>
      <p>${s.motionNote}</p>
      <div class="stats">${stats.map(([k, v, max]) => `<div class="stat"><label>${k}</label><div class="bar"><i style="width:${Math.max(4, Math.min(100, (v / max) * 100))}%;background:${s.colors.accent}"></i></div></div>`).join('')}</div>
    </div>`;
  cardEl.classList.add('on');
}

let uiVisible = Q.get('ui') !== '0';
function refreshUI() {
  [...chipsEl.children].forEach((b, i) => b.classList.toggle('on', state.view === 'focus' && i === state.focusIdx));
  [...modesEl.querySelectorAll('.mode')].forEach(b => {
    if (b.dataset.mode) b.classList.toggle('on', b.dataset.mode === state.mode);
    if (b.id === 'backBtn') b.hidden = state.view !== 'focus';
  });
  renderCard();
  document.body.classList.toggle('focus', state.view === 'focus');
  if (uiVisible) document.body.style.setProperty('--accent', state.view === 'focus' ? cast[state.focusIdx].spec.colors.accent : '#1d1a17');
  window.__state = state;
}

// ---------- cámara: órbita propia (arrastre + rueda + pinza)
const el = renderer.domElement;
el.addEventListener('pointerdown', e => { user.dragging = true; user.lastX = e.clientX; user.lastY = e.clientY; el.setPointerCapture(e.pointerId); user.idleSince = state.time; });
el.addEventListener('pointermove', e => {
  if (!user.dragging) return;
  const dx = e.clientX - user.lastX, dy = e.clientY - user.lastY;
  user.lastX = e.clientX; user.lastY = e.clientY;
  camState.wantYaw -= dx * 0.006;
  camState.pitch = Math.min(0.45, Math.max(-0.15, camState.pitch - dy * 0.004));
  user.idleSince = state.time;
});
el.addEventListener('pointerup', () => { user.dragging = false; });
el.addEventListener('wheel', e => { e.preventDefault(); camState.wantDist = Math.min(30, Math.max(1.6, camState.wantDist * Math.exp(e.deltaY * 0.0012))); user.idleSince = state.time; }, { passive: false });

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  cam.aspect = window.innerWidth / window.innerHeight; cam.updateProjectionMatrix();
  if (state.view === 'all') frameAll(); else frameFocus(state.focusIdx);
});

// ---------- bucle
state.time = 0;
let last = performance.now();
const FIXED_T = Q.get('t') !== null ? parseFloat(Q.get('t')) : null;

function step(dt) {
  state.time += dt;
  for (let i = 0; i < cast.length; i++) {
    const c = cast[i];
    const isFocus = state.view === 'focus' && state.focusIdx === i;
    const show = state.view === 'all' || isFocus;
    c.R.holder.visible = show; c.foot.visible = show;
    if (c.R.skin) c.R.skin.visible = show;
    if (!show) continue;
    c.t += dt;
    const mode = state.mode;
    let tgt;
    if (mode === 'idle') tgt = poseIdle(c.R, c.spec, c.t + c.seed * 3, c.seed);
    else if (mode === 'walk') tgt = poseWalk(c.R, c.spec, c.t, 'walk');
    else if (mode === 'run') tgt = poseWalk(c.R, c.spec, c.t, 'run');
    else tgt = poseSignature(c.R, c.spec, c.t);
    const k = 1 - Math.exp(-dt * 14);
    blendPose(c.pose, tgt, k);
    applyPose(c.R, c.pose);

    // posición: en fila o en el centro
    const H = c.spec.build.height;
    c.R.holder.position.copy(c.home);
    c.foot.position.set(c.R.holder.position.x, 0, c.R.holder.position.z);

    // sombra y halo siguen al personaje (se encogen si salta)
    const lift = c.pose.rootY * H;
    const sc = Math.max(0.35, 1 - lift * 0.55);
    c.sh.scale.setScalar(H * 0.3 * sc);
    c.halo.scale.setScalar(1.15 + 0.12 * Math.sin(state.time * 2 + c.seed));
    c.sh.material.opacity = 0.16 * sc;
    c.halo.material.opacity = (state.view === 'focus' ? 0.95 : 0.55) * sc;

    // muelles (pelo, capa, colas...)
    const bobVel = (c.pose.bob - c.prevBob) / Math.max(dt, 1e-4);
    c.prevBob = c.pose.bob;
    const drive = { x: -bobVel * 26 + 0.35 * Math.sin(c.t * 0.9 + c.seed), z: 0.3 * Math.sin(c.t * 0.65 + c.seed * 2) + c.pose.hipsX * 8 };
    updateSprings(c.R, dt, drive);

    // extras vivos
    if (c.R.extra.halo) c.R.extra.halo.position.y = c.R.dims.headR * (1.95 + 0.08 * Math.sin(state.time * 2.4 + c.seed));
    if (c.R.extra.orbs) c.R.extra.orbs.forEach((o, k2) => {
      const a = state.time * 1.3 + k2 * 2.1 + c.seed;
      o.rotation.y = a; o.position.y = c.R.dims.torsoLen * 0.5 + 0.04 * Math.sin(a * 2);
    });
    if (c.R.extra.wingL) c.R.extra.wingL.rotation.z = (-12 - c.pose.wing - 6 * Math.sin(state.time * 2.2 + c.seed)) * Math.PI / 180;
    if (c.R.extra.wingR) c.R.extra.wingR.rotation.z = (12 + c.pose.wing + 6 * Math.sin(state.time * 2.2 + c.seed)) * Math.PI / 180;

    // parpadeo y suavizado de la cara (los ojos se dibujan en shader)
    if (c.R.extra.faceMat) {
      const cyc = (state.time + c.seed * 0.7) % 3.9;
      const bl = cyc < 0.14 ? Math.sin(Math.PI * (cyc / 0.14)) : 0;
      c.R.extra.faceMat.uniforms.uBlink.value = Math.min(1, bl * 1.05);
      const dCam = cam.position.distanceTo(c.R.holder.position);
      const ppr = (window.innerHeight / (2 * Math.tan(17 * Math.PI / 180))) * (c.R.dims.headR / Math.max(0.4, dCam));
      c.R.extra.faceMat.uniforms.uAA.value = Math.min(0.22, Math.max(0.012, 1.1 / Math.max(4, 0.21 * ppr)));
    }
    if (c.R.extra.eyeL.length && !['visor', 'happy'].includes(c.spec.face.eyes)) {
      const cyc = (state.time + c.seed) % 3.7;
      const bl = cyc < 0.13 ? 0.08 : 1;
      const close = cyc < 0.09 ? cyc / 0.09 : cyc < 0.13 ? 1 - (cyc - 0.09) / 0.04 : 1;
      const sy = bl === 1 ? Math.max(0.08, close) : 0.08;
      for (const g of c.R.extra.eyeL.concat(c.R.extra.eyeR)) g.scale.y = sy;
    }
  }

  // cámara suave
  if (state.view === 'all') { camState.wantTarget.set(0, 0.92, allZ); }
  const dtLerp = 1 - Math.exp(-dt * 4.5);
  camState.target.lerp(camState.wantTarget, dtLerp);
  camState.dist += (camState.wantDist - camState.dist) * dtLerp;
  if (!user.dragging && state.time - user.idleSince > 2.5) {
    const drift = state.view === 'focus' ? 0.16 : 0.02;
    camState.yaw += (camState.wantYaw + Math.sin(state.time * 0.22) * 0.28 * (state.view === 'focus' ? 1 : 0) - camState.yaw) * dt * 0.0 + drift * dt * (state.view === 'focus' ? 1 : 0.2);
    camState.wantYaw += 0;
  }
  camState.pitch += ((state.view === 'all' ? allPitch : 0.07) - camState.pitch) * dt * 0.6 * (user.dragging ? 0 : 1);
  const yaw = camState.yaw;
  const pitch = camState.pitch;
  const d = camState.dist;
  cam.position.set(
    camState.target.x + Math.sin(yaw) * Math.cos(pitch) * d,
    camState.target.y + Math.sin(pitch) * d,
    camState.target.z + Math.cos(yaw) * Math.cos(pitch) * d
  );
  cam.lookAt(camState.target);

  renderer.render(scene, cam);
}

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (FIXED_T === null) step(dt);
  requestAnimationFrame(loop);
}

// ---------- arranque
buildUI();
refreshUI();

// parámetros de URL para capturas deterministas: ?char=id&mode=walk&t=1.4&ui=0&yaw=0.4
if (Q.get('char')) {
  const idx = cast.findIndex(c => c.spec.id === Q.get('char'));
  if (idx >= 0) { state.view = 'focus'; state.focusIdx = idx; frameFocus(idx); }
}
if (Q.get('mode')) state.mode = Q.get('mode');
if (Q.get('yaw')) { camState.yaw = parseFloat(Q.get('yaw')); camState.wantYaw = camState.yaw; }
if (Q.get('pitch')) camState.pitch = parseFloat(Q.get('pitch'));
if (Q.get('dist')) { camState.dist = parseFloat(Q.get('dist')); camState.wantDist = camState.dist; }
if (!uiVisible) document.body.classList.add('noui');
refreshUI();

if (Q.get('dist') || Q.get('yaw')) { if (Q.get('dist')) camState.dist = parseFloat(Q.get('dist')); }
snapCam();
if (FIXED_T !== null) {
  const n = Math.max(1, Math.round(FIXED_T * 60));
  for (let i = 0; i < n; i++) step(1 / 60);     // calentar la pose hasta t
  renderer.render(scene, cam);
  window.__ready = true;
} else {
  requestAnimationFrame(loop);
}

window.__app = {
  cast, state,
  go(i) { state.view = i < 0 ? 'all' : 'focus'; state.focusIdx = i; if (i < 0) frameAll(); else frameFocus(i); refreshUI(); },
  setMode(m) { state.mode = m; refreshUI(); },
  time(v) { cast.forEach(c => c.t = v); state.time = v; },
  render(n = 1) { for (let i = 0; i < n; i++) step(1 / 60); renderer.render(scene, cam); },
  shot() { renderer.render(scene, cam); return renderer.domElement.toDataURL('image/jpeg', 0.9); },
  poseAt(i, mode, t) {
    const c = cast[i];
    const p = mode === 'idle' ? poseIdle(c.R, c.spec, t, c.seed) : mode === 'walk' ? poseWalk(c.R, c.spec, t, 'walk') : mode === 'run' ? poseWalk(c.R, c.spec, t, 'run') : poseSignature(c.R, c.spec, t);
    return Object.fromEntries(['lThigh', 'rThigh', 'lKnee', 'rKnee', 'lShX', 'rShX', 'bob', 'rootY', 'rootYaw', 'lShZ', 'rShZ', 'lEl', 'lean'].map(k => [k, +p[k].toFixed(2)]));
  },
};
