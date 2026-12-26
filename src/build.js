// Construye un personaje 3D en código a partir de su ficha (spec de qwen4).
// Método heredado de andrewtdiz/anime-pilot (Clay Engine): tablas medidas, piezas
// procedurales, esqueleto rígido jerárquico, cel-shading con contorno de tinta.
import * as THREE from '../vendor/three.module.js';

import { toon, ink, setInkWidth, loft, tube, skinPart, makeSkeleton, smooth } from './engine2.js?v=5';
import { makeFace } from './face2.js?v=5';

const SPH = new THREE.SphereGeometry(1, 22, 16);
const HEMI = new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 18, 1, false);
const CONE = new THREE.ConeGeometry(1, 1, 18, 1, false);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const TOR = new THREE.TorusGeometry(1, 0.16, 8, 22);
const TORARC = new THREE.TorusGeometry(1, 0.2, 8, 22, Math.PI);

const D = Math.PI / 180;
let INK_T = 0.0036;

/** Hueso (Object3D) con nombre y posición de reposo. */
function bone(parent, p = [0, 0, 0], name) {
  const g = new THREE.Bone();
  if (name) g.name = name;
  g.position.set(p[0], p[1], p[2]);
  parent.add(g);
  return g;
}

/** Pieza: malla + contorno de tinta (hull invertido en el shader). */
function part(parent, geo, color, o = {}) {
  const mesh = new THREE.Mesh(geo, color && color.isMaterial ? color : toon(color));
  if (o.p) mesh.position.set(o.p[0], o.p[1], o.p[2]);
  if (o.r) mesh.rotation.set(o.r[0] * D, o.r[1] * D, o.r[2] * D);
  if (o.s) mesh.scale.set(o.s[0], o.s[1], o.s[2]);
  parent.add(mesh);
  if (o.out !== false) mesh.add(new THREE.Mesh(geo, ink(o.inkColor || (typeof color === 'string' ? color : '#222222'), o.inkT || INK_T)));
  return mesh;
}
function group(parent, p = [0, 0, 0], name) {
  const g = new THREE.Group();
  if (name) g.name = name;
  g.position.set(p[0], p[1], p[2]);
  parent.add(g);
  return g;
}
function flatten(col, f) { return '#' + new THREE.Color(col).multiplyScalar(f).getHexString(); }
function mix(a, b, t) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); }

export function buildCharacter(spec) {
  const b = spec.build, C = spec.colors, face = spec.face, m = spec.motion;
  const H = b.height;
  INK_T = 0.0036; setInkWidth(0.0036);
  const R = {}; // referencias de la rig

  const root = new THREE.Group();
  root.name = spec.id;

  // ---------- medidas (en metros, antes de normalizar a H)
  const chibi = Math.min(1, Math.max(0, (b.head - 1.05) / 0.6));
  const legScale = Math.min(1.6, Math.max(0.72, b.legLen || 1));
  const legLen = H * (0.50 - 0.17 * chibi) * legScale;
  const thighLen = legLen * 0.47, shinLen = legLen * 0.45, ankleH = legLen * 0.08;
  const torsoLen = H * (0.29 + 0.035 * chibi);
  const headR = 0.073 * H * b.head;
  const neckLen = 0.035 * H;
  const hipY = legLen;
  const shoulderX = 0.112 * H * b.shoulders;
  const hipHW = 0.098 * H * b.hips, waistHW = 0.078 * H * b.waist, chestHW = 0.102 * H * b.chest;
  const upperLen = 0.165 * H * (0.82 + 0.18 * (1 - chibi)), foreLen = 0.155 * H * (0.82 + 0.18 * (1 - chibi));
  const handR = 0.038 * H;
  const armR = 0.036 * H * b.arms, elbR = 0.031 * H * b.arms, wriR = 0.027 * H * b.arms;
  const thighR = 0.052 * H * b.legs, kneeR = 0.040 * H * b.legs, shinR = 0.036 * H * b.legs, ankR = 0.028 * H * b.legs;
  const hipX = hipHW * 0.62;
  const footW = 0.062 * H, footL = 0.135 * H;
  const SKIN = C.skin, TOP = C.top, BOT = C.bottom, ACC = C.accent, SHOE = C.shoe, HAIR = C.hair;
  const LEGSTYLE = b.legStyle;
  const SKIRT = ['skirt', 'dress', 'tutu', 'robe'].includes(LEGSTYLE);
  const SINPIERNAS = ['ghost', 'cloud', 'tail', 'wheel'];

  // ---------- huesos (grupos)
  const hips = bone(root, [0, hipY, 0], 'hips');
  const torso = bone(hips, [0, 0, 0], 'torso');
  const headG = bone(torso, [0, torsoLen + neckLen * 0.6, 0], 'head');
  const headCore = bone(headG, [0, headR * 0.86, 0], 'headCore');
  const ASYM = Math.min(1, Math.max(0, b.asym || 0));
  const shL = bone(torso, [-shoulderX, torsoLen * 0.9 * (1 - 0.2 * ASYM), 0], 'shL');
  const shR = bone(torso, [shoulderX, torsoLen * 0.9 * (1 + 0.14 * ASYM), 0], 'shR');
  const elL = bone(shL, [0, -upperLen, 0], 'elL'), elR = bone(shR, [0, -upperLen, 0], 'elR');
  const haL = bone(elL, [0, -foreLen, 0], 'haL'), haR = bone(elR, [0, -foreLen, 0], 'haR');
  const leL = bone(hips, [-hipX, 0, 0], 'leL'), leR = bone(hips, [hipX, 0, 0], 'leR');
  const knL = bone(leL, [0, -thighLen, 0], 'knL'), knR = bone(leR, [0, -thighLen, 0], 'knR');
  const anL = bone(knL, [0, -shinLen, 0], 'anL'), anR = bone(knR, [0, -shinLen, 0], 'anR');

  Object.assign(R, { root, hips, torso, headG, headCore, shL, shR, elL, elR, haL, haR, leL, leR, knL, knR, anL, anR });

  // esqueleto y piel: las mallas con piel viven fuera de holder (identidad) para que la
  // piel siga a los huesos sin que holder aplique la transformación dos veces.
  root.updateMatrixWorld(true);
  const BONES = [hips, torso, headG, shL, shR, elL, elR, haL, haR, leL, leR, knL, knR, anL, anR];
  const BI = { hips: 0, torso: 1, head: 2, shL: 3, shR: 4, elL: 5, elR: 6, haL: 7, haR: 8, leL: 9, leR: 10, knL: 11, knR: 12, anL: 13, anR: 14 };
  const SK = makeSkeleton(BONES);
  const skinGroup = new THREE.Group();
  skinGroup.name = spec.id + '-piel';
  const ctx = { sk: SK, root: 0 };
  R.skin = skinGroup;
  R.dims = { H, hipY, torsoLen, headR, legLen, thighLen, shinLen, ankleH, shoulderX, upperLen, foreLen, handR, hipHW, waistHW, chestHW, footL, SKIRT, LEGSTYLE, chibi };
  R.chains = []; // muelles secundarios: {g, axis, rest, k, c, gain, state}
  R.extra = {};

  // ---------- torso: superficie continua (loft) con piel
  const tprof = [
    [-0.52, hipHW * 0.30], [-0.42, hipHW * 0.62], [-0.30, hipHW * 0.86], [-0.16, hipHW * 0.97],
    [0.00, hipHW], [0.10, (hipHW + waistHW) * 0.52], [0.30, waistHW],
    [0.52, (waistHW + chestHW) * 0.5], [0.74, chestHW], [0.90, shoulderX * 1.02],
    [0.985, shoulderX * 0.62], [1.03, shoulderX * 0.34],
  ];
  const bellyShape = (sv) => Math.exp(-Math.pow((sv - 0.24) / 0.2, 2));
  const tRings = tprof.map(([sv, r]) => {
    const bs = b.belly > 0.05 ? b.belly * bellyShape(sv) : 0;
    return { y: hipY + sv * torsoLen, rx: r, rz: r * (0.74 + 0.3 * bs), cz: 0.055 * H * bs };
  });
  skinPart(skinGroup, loft(tRings, 22), TOP, (x, y) => {
    const t = smooth(0.02 * torsoLen, 0.34 * torsoLen, y - hipY);
    return [[BI.hips, 1 - t], [BI.torso, t]];
  }, ctx);
  // cuello
  const neckRings = [
    { y: hipY + torsoLen * 0.97, rx: shoulderX * 0.36, rz: shoulderX * 0.30 },
    { y: hipY + torsoLen + neckLen * 0.5, rx: 0.036 * H, rz: 0.033 * H },
    { y: hipY + torsoLen + neckLen * 1.1, rx: 0.034 * H, rz: 0.032 * H },
    { y: hipY + torsoLen + neckLen * 1.6, rx: 0.036 * H, rz: 0.034 * H },
  ];
  skinPart(skinGroup, loft(neckRings, 16), SKIN, (x, y) => {
    const t = smooth(0, neckLen * 1.1, y - (hipY + torsoLen));
    return [[BI.torso, 1 - 0.8 * t], [BI.head, 0.8 * t]];
  }, ctx, { out: false });
  // cinturón
  if (LEGSTYLE === 'pants' || LEGSTYLE === 'robe') {
    part(torso, TOR, ACC, { p: [0, torsoLen * 0.09, 0], s: [hipHW * 1.0, hipHW * 0.76, 0.34], r: [90, 0, 0], out: false });
  }

  // ---------- piernas
  if (!SINPIERNAS.includes(LEGSTYLE)) {
    const legCol = SKIRT ? SKIN : BOT;
    const totalLeg = thighLen + shinLen;
    for (const [side, le, kn, an, iLe, iKn, iAn] of [
      [-1, leL, knL, anL, BI.leL, BI.knL, BI.anL],
      [1, leR, knR, anR, BI.leR, BI.knR, BI.anR],
    ]) {
      const x = side * hipX;
      const rAt = (u) => {
        if (u <= thighLen) {
          const t = u / thighLen;
          return thighR * (1 - t) + kneeR * t + 0.005 * H * Math.sin(Math.PI * t) * (1 - 0.5 * t);
        }
        const t = (u - thighLen) / shinLen;
        return kneeR * 1.02 * (1 - t) + ankR * (SKIRT ? 1.35 : 1.0) * t + 0.007 * H * Math.sin(Math.PI * t) * (1 - 0.8 * t);
      };
      const rings = [];
      for (let i = 0; i <= 6; i++) {
        const u = thighLen * (i / 6);
        const r = rAt(u);
        rings.push({ y: hipY - u, rx: r, rz: r * 0.96, cx: x });
      }
      for (let i = 1; i <= 5; i++) {
        const u = thighLen + shinLen * (i / 5);
        const r = rAt(u);
        rings.push({ y: hipY - u, rx: r, rz: r * 0.96, cx: x });
      }
      const wLeg = (px, py) => {
        const u = hipY - py;
        const ah = 1 - smooth(0, 0.26 * thighLen, u);
        const ak = smooth(thighLen - 0.17 * thighLen, thighLen + 0.17 * thighLen, u);
        const aa = smooth(totalLeg - 0.10 * shinLen, totalLeg + 0.03 * shinLen, u);
        return [[BI.hips, ah], [iLe, (1 - ah) * (1 - ak)], [iKn, (1 - ah) * ak * (1 - aa)], [iAn, (1 - ah) * ak * aa]];
      };
      skinPart(skinGroup, loft(rings, 16), legCol, wLeg, ctx);
      part(an, ROUNDBOX(footW, ankleH, footL), SHOE, { p: [0, -ankleH * 0.45, footL * 0.16] });
    }
  } else if (LEGSTYLE === 'ghost') {
    // fantasma: cola de niebla en vez de piernas
    const wisp = part(hips, TAPER(hipHW * 0.95, hipHW * 0.25, hipY * 0.9), TOP, { p: [0, -hipY * 0.45, 0] });
    part(hips, SPH, TOP, { p: [0, -hipY * 0.9, 0], s: [hipHW * 0.3, hipHW * 0.5, hipHW * 0.3] });
    R.extra.wisp = wisp;
  } else if (LEGSTYLE === 'cloud') {
    // nube de genio: 5 bolas achatadas bajo la cadera
    const nb = group(hips, [0, 0, 0], 'nube');
    // nube continua: base ancha en el suelo y tres pisos que llegan hasta la cadera
    const pisos = [[0.92, 1.25, [[0, 0.9, 0.72], [-0.86, -0.1, 0.74], [0.86, -0.06, 0.7]]],
      [0.62, 1.0, [[0, -0.2, 0.62], [0.7, 0.1, 0.6], [-0.68, 0.06, 0.56]]],
      [0.32, 0.86, [[0, 0.3, 0.5], [-0.6, -0.2, 0.44], [0.58, -0.16, 0.46]]],
      [0.08, 0.8, [[0, 0, 0.5], [0.4, 0.3, 0.32], [-0.4, 0.26, 0.34]]]];
    for (const [yy, sc, bolas] of pisos) {
      for (const [bx, bz, k] of bolas) {
        part(nb, SPH, TOP, { p: [bx * hipHW, -hipY * yy, bz * hipHW * 0.5], s: [hipHW * sc * k, hipHW * 0.62 * sc * k, hipHW * sc * k] });
      }
    }
    R.extra.nube = nb;
  } else if (LEGSTYLE === 'tail') {
    // cola de serpiente que se enrosca por detrás
    const L = hipY;
    const pts = [[0, 0, 0], [0, -L * 0.36, -L * 0.04], [0, -L * 0.74, -L * 0.28], [0, -L * 0.95, -L * 0.6], [0, -L * 0.92, -L * 0.98], [0, -L * 0.8, -L * 1.22]];
    const rr = [0.96, 0.86, 0.7, 0.52, 0.32, 0.1].map((k) => [hipHW * k, hipHW * k * 0.94]);
    part(hips, tube(pts, rr, 14), BOT);
    R.extra.tail = true;
  } else if (LEGSTYLE === 'wheel') {
    // monociclo: rueda con buje y radios, el cuerpo encima
    const wr = Math.min(hipY * 0.95, 0.21 * H);
    const wg = group(hips, [0, -(hipY - wr), 0], 'rueda');
    part(wg, TOR, '#22222a', { s: [wr, wr, wr * 0.34], r: [0, 0, 90] });
    part(wg, CYL, '#c9ccd4', { s: [wr * 0.26, wr * 0.34, wr * 0.26], r: [0, 0, 90], out: false });
    for (let i = 0; i < 6; i++) {
      part(wg, BOX, '#9aa0aa', { s: [wr * 0.05, wr * 0.9, wr * 0.05], r: [0, 0, 30 + i * 60], out: false });
    }
    part(hips, CYL, '#3a3a44', { p: [0, -wr * 0.05, 0], s: [hipHW * 0.34, 0.12 * H, hipHW * 0.34] });
    R.extra.wheel = wg;
  }

  // ---------- faldas / vestidos
  if (SKIRT) {
    const cfg = {
      skirt: { hem: hipY * 0.58, wide: 1.7, col: BOT },
      dress: { hem: hipY * 0.86, wide: 1.95, col: TOP },
      tutu: { hem: hipY * 0.34, wide: 3.1, col: TOP },
      robe: { hem: hipY * 0.96, wide: 1.3, col: TOP },
    }[LEGSTYLE];
    const sRings = [];
    const r0 = waistHW * 1.06, r1 = hipHW * cfg.wide;
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      const r = r0 + (r1 - r0) * Math.pow(t, 0.8);
      sRings.push({ y: 0.01 * H - cfg.hem * t, rx: r, rz: r * (0.84 + 0.10 * t), w: 0.115 * Math.pow(t, 1.35) });
    }
    const skirt = part(hips, loft(sRings, 44, { pleats: 11 }), cfg.col, { out: false });
    // vuelo acampanado (elipsoide achatado) para más volumen
    if (LEGSTYLE === 'tutu') {
      part(hips, SPH, cfg.col, { p: [0, -cfg.hem * 0.55, 0], s: [hipHW * cfg.wide * 1.02, cfg.hem * 0.55, hipHW * cfg.wide * 0.86] });
    }
    part(hips, TOR, ACC, { p: [0, 0.005 * H, 0], s: [waistHW * 1.08, waistHW * 1.08, waistHW * 1.08], r: [90, 0, 0], out: false });
    R.extra.skirt = skirt;
    R.extra.skirtCfg = cfg;
  }

  // ---------- brazos: tubos continuos con piel (hombro -> codo -> muñeca)
  for (const [sh, el, ha, side, iSh, iEl, iHa] of [
    [shL, elL, haL, -1, BI.shL, BI.elL, BI.haL],
    [shR, elR, haR, 1, BI.shR, BI.elR, BI.haR],
  ]) {
    const shY = hipY + torsoLen * 0.9;
    const totalA = upperLen + foreLen;
    const x = side * shoulderX;
    const aS = side > 0 ? 1 + 0.34 * ASYM : 1 - 0.14 * ASYM; // asimetría: un brazo más gordo
    const rAt = (u) => {
      if (u <= upperLen) {
        const t = u / upperLen;
        return aS * (armR * (1 - t * 0.9) + elbR * t * 0.9 + 0.005 * H * Math.sin(Math.PI * t) * (1 - 0.6 * t));
      }
      const t = (u - upperLen) / foreLen;
      return aS * (elbR * 1.02 * (1 - t) + wriR * t + 0.005 * H * Math.sin(Math.PI * t) * (1 - 0.9 * t));
    };
    const wArm = (px, py) => {
      const u = shY - py;
      const at = 1 - smooth(0, 0.26 * upperLen, u);
      const ae = smooth(upperLen - 0.17 * upperLen, upperLen + 0.17 * upperLen, u);
      const aw = smooth(totalA - 0.07 * foreLen, totalA + 0.05 * foreLen, u);
      return [[BI.torso, at], [iSh, (1 - at) * (1 - ae)], [iEl, (1 - at) * ae * (1 - aw)], [iHa, (1 - at) * ae * aw]];
    };
    const foreCol = (LEGSTYLE === 'skirt' || LEGSTYLE === 'tutu') ? SKIN : TOP;
    const armRings = [];
    for (let i = 0; i <= 12; i++) {
      const u = totalA * (i / 12), r = rAt(u);
      armRings.push({ y: shY - u, rx: r, rz: r, cx: x });
    }
    const armGeo = loft(armRings, 16);
    const elbowY = shY - upperLen;
    const cTop = new THREE.Color(TOP), cFore = new THREE.Color(foreCol);
    const vc = [];
    for (const ring of armRings) {
      const cc = ring.y > elbowY - 1e-4 ? cTop : cFore;
      for (let j = 0; j < 16; j++) vc.push(cc.r, cc.g, cc.b);
    }
    vc.push(cTop.r, cTop.g, cTop.b, cFore.r, cFore.g, cFore.b);
    skinPart(skinGroup, armGeo, TOP, wArm, ctx, { vc });
    // mano
    part(ha, SPH, SKIN, { p: [0, -handR * 0.55, 0], s: [handR * 0.82 * (side > 0 ? 1 + 0.2 * ASYM : 1), handR * 1.05, handR * 0.66 * (side > 0 ? 1 + 0.2 * ASYM : 1)] });
    part(ha, SPH, SKIN, { p: [side * -0.02 * H, -handR * 0.45, handR * 0.42], s: [handR * 0.3, handR * 0.45, handR * 0.3], out: false });
  }
  if (ASYM > 0.3) {
    // hombrera solo en el lado alto: la asimetría tiene que leerse de lejos
    part(shR, SPH, ACC, { p: [shoulderX * 0.3, upperLen * 0.1, 0], s: [shoulderX * 0.72, upperLen * 0.34, shoulderX * 0.72] });
    part(shR, TOR, flatten(ACC, 0.6), { p: [shoulderX * 0.62, upperLen * 0.06, 0], s: [upperLen * 0.1, upperLen * 0.1, upperLen * 0.1], r: [0, 0, 90], out: false });
  }

  // ---------- cabeza: loft con mandíbula estrecha y cráneo lleno
  const HS = b.headShape || 'round';
  const HEAD_TAB = [
    [-0.99, 0.10, 0.13, 0.10], [-0.88, 0.34, 0.39, 0.06], [-0.70, 0.61, 0.65, 0.03],
    [-0.46, 0.81, 0.83, 0.01], [-0.20, 0.93, 0.91, 0.0], [0.02, 0.975, 0.945, -0.02],
    [0.30, 0.99, 0.96, -0.03], [0.58, 0.945, 0.925, -0.03], [0.82, 0.79, 0.79, -0.02],
    [0.96, 0.50, 0.50, -0.01], [1.02, 0.13, 0.13, 0],
  ];
  const ol = Math.max(0, -1), ar = Math.max(0, 1);
  const TAB = HS === 'long' ? HEAD_TAB.map(([y, rx, rz, cz]) => [y * 1.3, rx * 0.76, rz * 0.8, cz])
    : HS === 'wide' ? HEAD_TAB.map(([y, rx, rz, cz]) => [y * 0.88, rx * 1.16, rz * 1.06, cz])
    : HS === 'pear' ? HEAD_TAB.map(([y, rx, rz, cz]) => [y * 0.94, rx * (1 + 0.62 * Math.max(0, -y)), rz * (1 + 0.5 * Math.max(0, -y)), cz])
    : HS === 'egg' ? HEAD_TAB.map(([y, rx, rz, cz]) => [y * 1.12, rx * (1 - 0.4 * Math.max(0, y)), rz * (1 - 0.36 * Math.max(0, y)), cz])
    : HEAD_TAB;
  const headCenterY = hipY + torsoLen + neckLen * 0.6 + headR * 0.86;
  const hRings = TAB.map(([yu, rx, rz, cz]) => ({
    y: headCenterY + yu * headR, rx: rx * headR, rz: rz * headR, cz: cz * headR,
  }));
  skinPart(skinGroup, loft(hRings, HS === 'box' ? 28 : 24, HS === 'box' ? { square: 3.6 } : {}), SKIN, () => [[BI.head, 1]], ctx);
  if (spec.headgear !== 'paperBag' && !(m.style === 'robotic' && false)) {
    part(headCore, SPH, SKIN, { p: [-headR * 0.96, -headR * 0.05, -headR * 0.05], s: [headR * 0.16, headR * 0.22, headR * 0.14], out: false });
    part(headCore, SPH, SKIN, { p: [headR * 0.96, -headR * 0.05, -headR * 0.05], s: [headR * 0.16, headR * 0.22, headR * 0.14], out: false });
  }

  // ---------- cara dibujada en shader (ojos, cejas, boca y rubor)
  const eyesG = group(headCore, [0, 0, 0], 'eyes');
  R.extra.eyeL = []; R.extra.eyeR = [];
  const eyeStyle = face.eyes;
  const eyeY = headR * 0.02, eyeX = headR * 0.36;
  if (eyeStyle === 'visor') {
    part(headCore, ROUNDBOX(headR * 1.42, headR * 0.3, headR * 0.34), '#14181f', { p: [0, headR * 0.06, headR * 0.78], out: false });
    part(headCore, ROUNDBOX(headR * 1.25, headR * 0.07, headR * 0.06), ACC, { p: [0, headR * 0.06, headR * 0.95], out: false });
  } else {
    const styleCode = ({ big: 0, happy: 1, sleepy: 2, sharp: 3, cyclops: 4 })[eyeStyle] ?? 0;
    const f = makeFace({
      headR, tab: TAB, style: styleCode,
      skin: SKIN, shade: SKIN, ink: flatten(HAIR, 0.45), iris: C.eye, irisLo: flatten(C.eye, 0.55),
      brow: flatten(HAIR, 0.72), mouth: '#8c3f42',
      mouthStyle: ({ smile: 0, flat: 1, grin: 2, o: 3, wavy: 4 })[face.mouth] ?? 0,
      blush: '#ff8b9a', blushAmt: face.blush > 0.05 ? Math.min(0.85, face.blush * 0.85) : 0,
    });
    f.mesh.userData.noShadow = true;
    headCore.add(f.mesh);
    R.extra.faceMat = f.mat;
  }
  // gafas
  if (face.glasses !== 'none') {
    if (face.glasses === 'shades') {
      part(headCore, ROUNDBOX(headR * 1.5, headR * 0.36, headR * 0.1), '#15171c', { p: [0, eyeY + headR * 0.02, headR * 0.93], out: false });
      part(headCore, BOX, '#15171c', { p: [-headR * 0.9, eyeY + headR * 0.04, headR * 0.4], s: [headR * 0.08, headR * 0.05, headR * 0.9], out: false });
      part(headCore, BOX, '#15171c', { p: [headR * 0.9, eyeY + headR * 0.04, headR * 0.4], s: [headR * 0.08, headR * 0.05, headR * 0.9], out: false });
      part(headCore, BOX, '#ffffff', { p: [-headR * 0.3, eyeY + headR * 0.14, headR * 0.99], s: [headR * 0.24, headR * 0.04, headR * 0.02], r: [0, 0, -25], out: false });
    } else {
      for (const side of [-1, 1]) {
        part(headCore, TOR, '#2b2b33', { p: [side * eyeX, eyeY, headR * 0.93], s: [headR * 0.23, headR * 0.23, headR * 0.2], out: false });
      }
      part(headCore, BOX, '#2b2b33', { p: [0, eyeY, headR * 0.97], s: [headR * 0.22, headR * 0.04, headR * 0.04], out: false });
    }
  }
  // bigote / barba
  if (face.facial === 'mustache') {
    for (const side of [-1, 1]) part(headCore, SPH, HAIR, { p: [side * headR * 0.18, -headR * 0.3, headR * 0.88], s: [headR * 0.2, headR * 0.09, headR * 0.08], r: [0, 0, side * 18], out: false });
  } else if (face.facial === 'goatee') {
    part(headCore, CONE, HAIR, { p: [0, -headR * 0.62, headR * 0.7], s: [headR * 0.2, headR * 0.36, headR * 0.2], r: [190, 0, 0], out: false });
  } else if (face.facial === 'full') {
    part(headCore, SPH, HAIR, { p: [0, -headR * 0.5, headR * 0.16], s: [headR * 0.86, headR * 0.6, headR * 0.78], out: false });
    part(headCore, SPH, '#ffffff', { p: [0, -headR * 0.33, headR * 0.86], s: [headR * 0.2, headR * 0.08, headR * 0.08], out: false });
  }

  // ---------- pelo
  const hairG = group(headCore, [0, 0, 0], 'hair');
  const hs = spec.hair.style, hlen = spec.hair.length ?? 0.5;
  const R0 = headR;
  const cap = () => part(hairG, HEMI, HAIR, { s: [R0 * 1.06, R0 * 1.1, R0 * 1.06], r: [-14, 0, 0] });
  const chain = (g, axis, k = 55, c = 6, gain = 1.6) => R.chains.push({ g, axis, state: 0, vel: 0, k, c, gain, rest: g.rotation[axis] });
  const hangStrand = (parent, x, y, z, len, rTop, rBot, tiltX, tiltZ, col = HAIR, segs = 2) => {
    // cadena de segmentos con muelle: cada segmento cuelga del anterior
    let host = parent, prevLen = 0;
    const first = group(parent, [x, y, z]);
    first.rotation.set(tiltX * D, 0, tiltZ * D);
    chain(first, 'x', 60, 5.5, 1.4); chain(first, 'z', 60, 5.5, 1.4);
    let cur = first;
    for (let i = 0; i < segs; i++) {
      const L = len / segs, rt = rTop + (rBot - rTop) * (i / segs), rb = rTop + (rBot - rTop) * ((i + 1) / segs);
      part(cur, TAPER(rt, rb, L), col, { p: [0, -L / 2, 0] });
      if (i < segs - 1) { const nxt = group(cur, [0, -L, 0]); chain(nxt, 'x', 70, 4.5, 1.1); cur = nxt; }
    }
    return first;
  };

  if (hs === 'cap' || hs === 'bob' || hs === 'long' || hs === 'twintails' || hs === 'ponytail' || hs === 'bun' || hs === 'curly' || hs === 'hood') cap();
  if (hs === 'spiky') {
    cap();
    const spikes = [[0, 0.75, 0, 14, 0, 0.95], [0.5, 0.55, 0.35, 30, 0, -0.8], [-0.5, 0.55, 0.35, 30, 0, 0.8], [0.55, 0.5, -0.4, -25, 0, -0.8], [-0.55, 0.5, -0.4, -25, 0, 0.8], [0, 0.5, 0.62, 55, 0, 0], [0.35, 0.3, -0.7, -50, 0, -0.4], [-0.35, 0.3, -0.7, -50, 0, 0.4]];
    for (const [x, y, z, rx, ry, rz] of spikes) part(hairG, CONE, HAIR, { p: [x * R0, y * R0 + R0 * 0.35, z * R0], s: [R0 * 0.34, R0 * 0.95, R0 * 0.34], r: [rx, ry, rz] });
  }
  if (hs === 'mohawk') {
    for (let i = 0; i < 6; i++) {
      const z = (-0.55 + i * 0.22) * R0;
      const hgt = R0 * (0.7 + 0.35 * Math.cos((i - 2.5) * 0.5));
      part(hairG, CONE, HAIR, { p: [0, R0 * (0.92 - Math.abs(i - 2.5) * 0.05), z], s: [R0 * 0.3, hgt, R0 * 0.34], r: [-12 + i * 6, 0, 0] });
    }
  }
  if (hs === 'afro') {
    part(hairG, SPH, HAIR, { p: [0, R0 * 0.3, -R0 * 0.5], s: [R0 * 1.42, R0 * 1.38, R0 * 1.3] });
    part(hairG, SPH, HAIR, { p: [0, -R0 * 0.5, -R0 * 0.5], s: [R0 * 1.15, R0 * 0.72, R0 * 1.0] });
  }
  if (hs === 'curly') {
    const pts = [[0, 1.0, 0.0], [0.6, 0.78, 0.08], [-0.6, 0.78, 0.08], [0.8, 0.5, -0.3], [-0.8, 0.5, -0.3], [0, 0.9, -0.5], [0.88, 0.3, 0.1], [-0.88, 0.3, 0.1], [0, 0.32, -0.85]];
    for (const [x, y, z] of pts) part(hairG, SPH, HAIR, { p: [x * R0 * 0.95, y * R0 * 0.95, z * R0 * 0.95], s: [R0 * 0.46, R0 * 0.42, R0 * 0.46] });
  }
  if (hs === 'bob') {
    for (const side of [-1, 1]) part(hairG, SPH, HAIR, { p: [side * R0 * 0.72, -R0 * 0.18, R0 * 0.06], s: [R0 * 0.52, R0 * 0.78, R0 * 0.62] });
    part(hairG, SPH, HAIR, { p: [0, -R0 * 0.2, -R0 * 0.5], s: [R0 * 0.86, R0 * 0.86, R0 * 0.62] });
    part(hairG, SPH, HAIR, { p: [0, R0 * 0.7, R0 * 0.48], s: [R0 * 0.84, R0 * 0.28, R0 * 0.34] });
  }
  if (hs === 'long') {
    part(hairG, SPH, HAIR, { p: [0, -R0 * 0.35, -R0 * 0.42], s: [R0 * 1.0, R0 * 1.5, R0 * 0.72] });
    hangStrand(hairG, 0, -R0 * 0.5, -R0 * 0.72, R0 * (1.2 + 2.2 * hlen), R0 * 0.72, R0 * 0.4, 8, 0);
    for (const side of [-1, 1]) part(hairG, SPH, HAIR, { p: [side * R0 * 0.78, -R0 * 0.1, -R0 * 0.08], s: [R0 * 0.36, R0 * 0.8, R0 * 0.6] });
  }
  if (hs === 'twintails') {
    const tl = R0 * (1.6 + 2.4 * hlen);
    for (const side of [-1, 1]) {
      part(hairG, SPH, HAIR, { p: [side * R0 * 0.92, R0 * 0.5, -R0 * 0.1], s: [R0 * 0.34, R0 * 0.34, R0 * 0.34] });
      hangStrand(hairG, side * R0 * 1.02, R0 * 0.42, -R0 * 0.16, tl, R0 * 0.3, R0 * 0.12, 12, side * 26, HAIR, 3);
    }
  }
  if (hs === 'ponytail') {
    part(hairG, SPH, HAIR, { p: [0, R0 * 0.55, -R0 * 0.72], s: [R0 * 0.36, R0 * 0.36, R0 * 0.36] });
    const g = group(hairG, [0, R0 * 0.45, -R0 * 0.86]);
    g.rotation.x = -38 * D;
    chain(g, 'x', 55, 5.5, 1.5); chain(g, 'z', 55, 5.5, 1.2);
    part(g, TAPER(R0 * 0.3, R0 * 0.1, R0 * (1.6 + 1.6 * hlen)), HAIR, { p: [0, -R0 * (0.8 + 0.8 * hlen), 0], r: [180, 0, 0] });
  }
  if (hs === 'bun') {
    part(hairG, SPH, HAIR, { p: [0, R0 * 0.92, -R0 * 0.28], s: [R0 * 0.52, R0 * 0.48, R0 * 0.52] });
    part(hairG, SPH, HAIR, { p: [0, -R0 * 0.1, -R0 * 0.52], s: [R0 * 0.86, R0 * 0.9, R0 * 0.62] });
  }
  if (hs === 'hood') {
    part(hairG, SPH, TOP, { p: [0, R0 * 0.2, -R0 * 0.15], s: [R0 * 1.2, R0 * 1.22, R0 * 1.2] });
    part(hairG, TOR, TOP, { p: [0, -R0 * 0.72, -R0 * 0.05], s: [R0 * 0.72, R0 * 0.72, R0 * 0.6], r: [90, 0, 0], out: false });
  }
  // flequillo: mechones de verdad (tubos afilados que caen sobre la frente)
  if (hs !== 'bald' && hs !== 'hood' && hs !== 'afro' && hs !== 'curly' && hs !== 'mohawk') {
    const nb = 5;
    for (let i = 0; i < nb; i++) {
      const t = i / (nb - 1);
      const x = -0.60 + 1.20 * t;
      const yTip = R0 * (0.44 + 0.16 * Math.abs(Math.sin(i * 1.9 + 0.7)));
      const sx = x * R0 * (1.02 + 0.10 * Math.sin(i * 1.3));
      const pg = tube([
        [x * R0 * 0.80, R0 * 0.98, R0 * 0.18],
        [sx, R0 * 0.76, R0 * 0.56],
        [sx * 1.06, yTip, R0 * 0.82],
      ], [[R0 * 0.155, R0 * 0.085], [R0 * 0.135, R0 * 0.075], [R0 * 0.012, R0 * 0.012]], 8);
      part(hairG, pg, HAIR);
    }
    // raíz: junta los mechones con la calota
    part(hairG, SPH, HAIR, { p: [0, R0 * 0.88, R0 * 0.26], s: [R0 * 0.80, R0 * 0.24, R0 * 0.34], r: [18, 0, 0] });
  }

  // ---------- tocados
  const hg = spec.headgear;
  if (hg === 'paperBag' && hairG.children.length) hairG.scale.setScalar(1.32);
  const RA = R0 * 1.04;
  switch (hg) {
    case 'cap': {
      part(headG, HEMI, ACC, { p: [0, RA * 0.72, 0], s: [RA * 1.06, RA * 0.86, RA * 1.06], r: [-10, 0, 0] });
      part(headG, ROUNDBOX(RA * 1.25, RA * 0.1, RA * 0.8), ACC, { p: [0, RA * 0.76, RA * 0.82], r: [10, 0, 0] });
      part(headG, SPH, flatten(ACC, 0.85), { p: [0, RA * 1.62, 0], s: [RA * 0.11, RA * 0.11, RA * 0.11], out: false });
      break;
    }
    case 'topHat': {
      part(headG, CYL, flatten(HAIR, 0.9), { p: [0, RA * 2.25, 0], s: [RA * 0.74, RA * 1.3, RA * 0.74] });
      part(headG, CYL, flatten(HAIR, 0.9), { p: [0, RA * 1.62, 0], s: [RA * 1.3, RA * 0.06, RA * 1.3] });
      part(headG, CYL, ACC, { p: [0, RA * 1.78, 0], s: [RA * 0.77, RA * 0.16, RA * 0.77], out: false });
      break;
    }
    case 'witchHat': {
      part(headG, CYL, ACC, { p: [0, RA * 1.28, 0], s: [RA * 1.7, RA * 0.07, RA * 1.7] });
      part(headG, CONE, ACC, { p: [0, RA * 2.2, -RA * 0.1], s: [RA * 1.02, RA * 1.95, RA * 1.02], r: [-9, 0, 0] });
      part(headG, TOR, flatten(ACC, 0.6), { p: [0, RA * 1.42, 0], s: [RA * 0.98, RA * 0.98, RA * 0.7], r: [90, 0, 0], out: false });
      break;
    }
    case 'chefHat': {
      part(headG, CYL, '#ffffff', { p: [0, RA * 1.62, 0], s: [RA * 0.8, RA * 0.66, RA * 0.8] });
      for (const [x, z] of [[0, 0], [0.55, 0.2], [-0.55, 0.2], [0.3, -0.5], [-0.3, -0.5]]) part(headG, SPH, '#ffffff', { p: [x * RA, RA * 2.05, z * RA], s: [RA * 0.56, RA * 0.42, RA * 0.56] });
      part(headG, CYL, ACC, { p: [0, RA * 1.32, 0], s: [RA * 0.83, RA * 0.1, RA * 0.83], out: false });
      break;
    }
    case 'crown': {
      part(headG, CYL, '#ffcf33', { p: [0, RA * 1.26, 0], s: [RA * 0.78, RA * 0.32, RA * 0.78], out: true });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        part(headG, CONE, '#ffcf33', { p: [Math.sin(a) * RA * 0.7, RA * 1.6, Math.cos(a) * RA * 0.7], s: [RA * 0.18, RA * 0.4, RA * 0.18] });
      }
      part(headG, SPH, '#ff4d7a', { p: [0, RA * 1.26, RA * 0.78], s: [RA * 0.1, RA * 0.1, RA * 0.08], out: false });
      break;
    }
    case 'helmet': {
      // casco abierto: cúpula + visera corta + auriculares, la cara queda a la vista
      part(headG, HEMI, ACC, { p: [0, RA * 0.72, -RA * 0.06], s: [RA * 1.16, RA * 1.12, RA * 1.16], r: [-8, 0, 0] });
      part(headG, ROUNDBOX(RA * 1.3, RA * 0.2, RA * 0.42), ACC, { p: [0, RA * 1.14, RA * 0.7], r: [-8, 0, 0] });
      part(headG, ROUNDBOX(RA * 1.0, RA * 0.06, RA * 0.06), '#7ef9ff', { p: [0, RA * 1.16, RA * 0.95], out: false });
      part(headG, SPH, '#e8eef4', { p: [-RA * 1.1, RA * 0.98, 0], s: [RA * 0.28, RA * 0.34, RA * 0.32] });
      part(headG, SPH, '#e8eef4', { p: [RA * 1.1, RA * 0.98, 0], s: [RA * 0.28, RA * 0.34, RA * 0.32] });
      part(headG, CYL, ACC, { p: [0, RA * 1.86, -RA * 0.15], s: [RA * 0.09, RA * 0.5, RA * 0.09] });
      part(headG, SPH, '#ff6b6b', { p: [0, RA * 2.12, -RA * 0.15], s: [RA * 0.12, RA * 0.12, RA * 0.12] });
      break;
    }
    case 'halo': {
      const h = part(headG, TOR, '#ffe066', { p: [0, RA * 2.0, 0], s: [RA * 0.62, RA * 0.62, RA * 0.5], r: [90, 0, 0] });
      R.extra.halo = h;
      break;
    }
    case 'headband': {
      part(headG, TOR, ACC, { p: [0, RA * 1.0, 0], s: [RA * 0.99, RA * 0.99, RA * 0.42], r: [90 + 8, 0, 0], out: false });
      for (const side of [-1, 1]) hangStrand(headG, side * RA * 0.22, RA * 0.96, -RA * 0.86, RA * 1.9, RA * 0.13, RA * 0.09, -24, side * 12, ACC, 2);
      break;
    }
    case 'headphones': {
      part(headG, TORARC, ACC, { p: [0, RA * 1.0, 0], s: [RA * 1.16, RA * 1.16, RA * 0.5], out: true });
      for (const side of [-1, 1]) part(headG, CYL, flatten(ACC, 0.72), { p: [side * RA * 1.12, RA * 0.95, 0], s: [RA * 0.36, RA * 0.22, RA * 0.36], r: [0, 0, 90] });
      break;
    }
    case 'horns': {
      for (const side of [-1, 1]) part(headG, CONE, ACC, { p: [side * RA * 0.72, RA * 1.12, 0], s: [RA * 0.24, RA * 0.85, RA * 0.24], r: [0, 0, side * -34] });
      break;
    }
    case 'antenna': {
      part(headG, CYL, '#8e99a3', { p: [RA * 0.3, RA * 1.45, 0], s: [RA * 0.05, RA * 0.95, RA * 0.05] });
      const tip = part(headG, SPH, ACC, { p: [RA * 0.3, RA * 1.95, 0], s: [RA * 0.16, RA * 0.16, RA * 0.16] });
      R.extra.antennaTip = tip;
      break;
    }
    case 'beanie': {
      part(headG, HEMI, ACC, { p: [0, RA * 0.78, 0], s: [RA * 1.07, RA * 0.95, RA * 1.07] });
      part(headG, TOR, flatten(ACC, 0.8), { p: [0, RA * 0.86, 0], s: [RA * 1.04, RA * 1.0, RA * 0.42], r: [90, 0, 0], out: false });
      part(headG, SPH, '#ffffff', { p: [0, RA * 1.82, 0], s: [RA * 0.2, RA * 0.2, RA * 0.2] });
      break;
    }
    case 'beret': {
      part(headG, SPH, ACC, { p: [RA * 0.12, RA * 1.55, 0], s: [RA * 1.14, RA * 0.38, RA * 1.14], r: [0, 0, -12] });
      part(headG, SPH, flatten(ACC, 0.7), { p: [RA * 0.2, RA * 1.88, 0], s: [RA * 0.1, RA * 0.12, RA * 0.1], out: false });
      break;
    }
    case 'paperBag': {
      const bag = part(headCore, ROUNDBOX(RA * 2.0, RA * 2.3, RA * 1.9), '#c9a56e', { p: [0, RA * 0.1, 0] });
      // ojos dibujados en la bolsa + gafas redondas
      for (const side of [-1, 1]) {
        part(headCore, SPH, '#191310', { p: [side * RA * 0.42, RA * 0.1, RA * 0.98], s: [RA * 0.21, RA * 0.18, RA * 0.05], out: false });
        part(headCore, TOR, '#2b2b33', { p: [side * RA * 0.42, RA * 0.1, RA * 1.0], s: [RA * 0.24, RA * 0.24, RA * 0.16], out: false });
      }
      part(headCore, BOX, '#2b2b33', { p: [0, RA * 0.1, RA * 1.02], s: [RA * 0.24, RA * 0.04, RA * 0.04], out: false });
      part(headCore, ROUNDBOX(RA * 0.5, RA * 0.06, RA * 0.06), '#7b6240', { p: [0, -RA * 0.55, RA * 1.0], out: false });
      break;
    }
    case 'megaphone': {
      // megáfono tumbado sobre la cabeza, apuntando al frente-arriba
      const mg = group(headG, [0, RA * 1.62, RA * 0.02]);
      mg.rotation.set(-46 * D, 0, 0);
      part(mg, TAPER(RA * 0.66, RA * 0.16, RA * 1.12), ACC, { p: [0, 0, RA * 0.48], r: [90, 0, 0] });
      part(mg, CYL, '#2b2b33', { p: [0, 0, RA * 1.02], s: [RA * 0.64, RA * 0.04, RA * 0.64], r: [90, 0, 0], out: false });
      part(mg, SPH, flatten(ACC, 0.8), { p: [0, -RA * 0.22, -RA * 0.06], s: [RA * 0.26, RA * 0.26, RA * 0.3] });
      break;
    }
    case 'lampshade': {
      part(headG, TAPER(RA * 0.44, RA * 1.08, RA * 1.32, 24), ACC, { p: [0, RA * 1.5, 0] });
      part(headG, SPH, '#fff3c4', { p: [0, RA * 1.16, 0], s: [RA * 0.3, RA * 0.3, RA * 0.3], out: false });
      part(headG, TOR, flatten(ACC, 0.72), { p: [0, RA * 0.95, 0], s: [RA * 1.1, RA * 1.1, RA * 0.3], r: [90, 0, 0], out: false });
      break;
    }
    case 'bucket': {
      part(headG, TAPER(RA * 1.04, RA * 1.18, RA * 0.95, 20), ACC, { p: [0, RA * 1.33, 0] });
      part(headG, TOR, flatten(ACC, 0.7), { p: [0, RA * 1.92, 0], s: [RA * 0.88, RA * 0.88, RA * 0.3], r: [90, 0, 0], out: false });
      part(headG, TORARC, '#cfd6dd', { p: [0, RA * 1.88, 0], s: [RA * 0.96, RA * 0.96, RA * 0.4], r: [0, 0, 90], out: false });
      break;
    }
    case 'teapot': {
      part(headG, SPH, ACC, { p: [0, RA * 1.62, 0], s: [RA * 0.7, RA * 0.6, RA * 0.7] });
      part(headG, TOR, flatten(ACC, 0.7), { p: [0, RA * 1.88, 0], s: [RA * 0.42, RA * 0.42, RA * 0.34], r: [90, 0, 0], out: false });
      part(headG, SPH, flatten(ACC, 0.8), { p: [0, RA * 2.0, 0], s: [RA * 0.14, RA * 0.14, RA * 0.14], out: false });
      part(headG, TAPER(RA * 0.12, RA * 0.2, RA * 0.46), ACC, { p: [RA * 0.86, RA * 1.6, 0], r: [0, 0, -64] });
      part(headG, TOR, ACC, { p: [-RA * 0.78, RA * 1.66, 0], s: [RA * 0.34, RA * 0.34, RA * 0.46], out: false });
      part(headG, SPH, flatten(ACC, 0.55), { p: [0, RA * 1.62, RA * 0.58], s: [RA * 0.15, RA * 0.15, RA * 0.06], out: false });
      break;
    }
  }

  // ---------- extras
  const extras = spec.extras || [];
  for (const ex of extras) {
    switch (ex) {
      case 'kite': {
        const k = group(haR, [0, -handR * 0.5, 0]);
        chain(k, 'x', 26, 5, 1.4);
        const dia = new THREE.OctahedronGeometry(1, 0);
        part(k, dia, ACC, { p: [0.15 * H, 0.5 * H, -0.02 * H], s: [0.15 * H, 0.23 * H, 0.032 * H], r: [0, 0, 14] });
        part(k, tube([[0, 0, 0], [0.07 * H, 0.2 * H, 0], [0.15 * H, 0.38 * H, -0.02 * H]],
          [[0.005 * H, 0.005 * H], [0.004 * H, 0.004 * H], [0.004 * H, 0.004 * H]], 6), '#efe7d6', { out: false });
        R.extra.kite = k;
        break;
      }
      case 'flag': {
        const fl = group(haR, [0, -handR * 0.5, 0]);
        fl.rotation.set(0, 0, -7 * D);
        part(fl, CYL, '#8a5a2b', { p: [0, 0.34 * H, 0], s: [0.013 * H, 0.9 * H, 0.013 * H] });
        const cloth = group(fl, [0.008 * H, 0.7 * H, 0]);
        chain(cloth, 'x', 52, 5, 2.6);
        part(cloth, ROUNDBOX(0.32 * H, 0.22 * H, 0.01 * H), ACC, { p: [0.16 * H, -0.11 * H, 0] });
        R.extra.flag = cloth;
        break;
      }
      case 'sign': {
        const sg = group(haL, [0, -handR * 0.5, 0]);
        sg.rotation.set(0, 0, 5 * D);
        part(sg, CYL, '#8a5a2b', { p: [0, 0.14 * H, 0], s: [0.013 * H, 0.66 * H, 0.013 * H] });
        part(sg, ROUNDBOX(0.34 * H, 0.24 * H, 0.022 * H), ACC, { p: [0, 0.5 * H, RA * 0.02] });
        part(sg, ROUNDBOX(0.27 * H, 0.17 * H, 0.03 * H), '#f6efdd', { p: [0, 0.5 * H, RA * 0.03], out: false });
        R.extra.sign = sg;
        break;
      }
      case 'cape': {
        const cape = group(torso, [0, torsoLen * 0.92, -chestHW * 0.66]);
        chain(cape, 'x', 46, 5, 2.2);
        part(cape, TAPER(CAPEW(chestHW, 1.25), CAPEW(chestHW, 2.2), torsoLen * 1.75), ACC, { p: [0, -torsoLen * 0.875, 0], s: [1, 1, 0.5] });
        part(torso, SPH, ACC, { p: [0, torsoLen * 0.88, -chestHW * 0.3], s: [shoulderX * 1.05, torsoLen * 0.17, chestHW * 0.6] });
        R.extra.cape = cape;
        break;
      }
      case 'scarf': {
        part(torso, TOR, ACC, { p: [0, torsoLen * 0.99, 0], s: [0.05 * H, 0.05 * H, 0.05 * H], r: [90, 0, 0], out: false });
        const tail = group(torso, [0.02 * H, torsoLen * 0.96, chestHW * 0.7]);
        chain(tail, 'x', 50, 5, 1.8);
        part(tail, ROUNDBOX(0.06 * H, 0.26 * H, 0.022 * H), ACC, { p: [0, -0.13 * H, 0] });
        R.extra.scarf = tail;
        break;
      }
      case 'wings': {
        for (const side of [-1, 1]) {
          const w = group(torso, [side * shoulderX * 0.72, torsoLen * 0.78, -chestHW * 0.5]);
          w.rotation.set(0, side * 32 * D, side * 14 * D);
          part(w, SPH, ACC, { p: [side * shoulderX * 0.85, torsoLen * 0.45, 0], s: [shoulderX * 0.42, torsoLen * 0.62, shoulderX * 0.7], r: [0, 0, side * -26] });
          part(w, SPH, flatten(ACC, 0.84), { p: [side * shoulderX * 1.12, torsoLen * 0.78, -shoulderX * 0.08], s: [shoulderX * 0.34, torsoLen * 0.56, shoulderX * 0.56], r: [0, 0, side * -44] });
          part(w, SPH, ACC, { p: [side * shoulderX * 0.7, -torsoLen * 0.22, 0], s: [shoulderX * 0.34, torsoLen * 0.46, shoulderX * 0.48], r: [0, 0, side * -8] });
          if (side < 0) R.extra.wingL = w; else R.extra.wingR = w;
        }
        break;
      }
      case 'tail': {
        const t = group(hips, [0, hipHW * 0.2, -hipHW * 0.8]);
        t.rotation.x = 42 * D;
        chain(t, 'x', 40, 5, 1.8); chain(t, 'z', 40, 5, 1.2);
        let cur = t;
        for (let i = 0; i < 3; i++) {
          const r = 0.05 * H * (1 - i * 0.24);
          part(cur, SPH, ACC, { p: [0, -0.02 * H - i * 0.0, -0.06 * H], s: [r, r, r * 1.25] });
          const nxt = group(cur, [0, 0, -0.11 * H]); chain(nxt, 'x', 45, 5, 1.2); cur = nxt;
        }
        R.extra.tail = t;
        break;
      }
      case 'backpack': {
        part(torso, ROUNDBOX(0.17 * H, 0.22 * H, 0.09 * H), ACC, { p: [0, torsoLen * 0.55, -chestHW * 0.86 - 0.03 * H] });
        part(torso, ROUNDBOX(0.12 * H, 0.05 * H, 0.1 * H), flatten(ACC, 0.75), { p: [0, torsoLen * 0.7, -chestHW * 0.86 - 0.035 * H], out: false });
        break;
      }
      case 'sword': {
        if (LEGSTYLE === 'tutu' || LEGSTYLE === 'skirt' || LEGSTYLE === 'dress') {
          // espada/alfiler en la mano, apuntando al suelo
          const s = group(haR, [0, -handR * 0.6, 0]);
          s.rotation.set(6 * D, 0, -6 * D);
          part(s, TAPER(0.012 * H, 0.02 * H, 0.46 * H), '#2c3e50', { p: [0, -0.28 * H, 0] });
          part(s, ROUNDBOX(0.1 * H, 0.022 * H, 0.026 * H), ACC, { p: [0, -0.04 * H, 0] });
          part(s, TAPER(0.02 * H, 0.022 * H, 0.1 * H), '#1c2530', { p: [0, 0.03 * H, 0] });
        } else {
          const s = group(hips, [-hipHW * 1.45, -hipHW * 0.05, -hipHW * 0.55]);
          s.rotation.set(80 * D, 0, -24 * D);
          part(s, ROUNDBOX(0.03 * H, 0.62 * H, 0.03 * H), '#2c3e50', { p: [0, -0.3 * H, 0] });
          part(s, ROUNDBOX(0.055 * H, 0.03 * H, 0.1 * H), ACC, { p: [0, 0.01 * H, 0] });
          part(s, TAPER(0.024 * H, 0.028 * H, 0.2 * H), '#1c2530', { p: [0, 0.12 * H, 0] });
        }
        break;
      }
      case 'broom': {
        const b = group(haR, [0, -handR * 0.8, 0]);
        b.rotation.set(6 * D, 0, 10 * D);
        part(b, TAPER(0.011 * H, 0.014 * H, 0.7 * H), '#8a5a2b', { p: [0, 0.02 * H, 0.04 * H], r: [-6, 0, 0] });
        part(b, CONE, '#d9a34a', { p: [0, -0.42 * H, 0.1 * H], s: [0.06 * H, 0.22 * H, 0.06 * H], r: [186, 0, 0] });
        R.extra.broom = b;
        break;
      }
      case 'umbrella': {
        const u = group(haR, [0, -handR * 0.6, 0]);
        u.rotation.set(-9 * D, 0, -6 * D);
        part(u, TAPER(0.008 * H, 0.010 * H, 1.0 * H), '#3a3a44', { p: [0, 0.42 * H, 0] });
        part(u, CONE, ACC, { p: [0, 0.9 * H, 0], s: [0.36 * H, 0.22 * H, 0.36 * H] });
        part(u, SPH, flatten(ACC, 0.75), { p: [0, 0.8 * H, 0], s: [0.36 * H, 0.08 * H, 0.36 * H], out: false });
        part(u, SPH, '#3a3a44', { p: [0, 1.03 * H, 0], s: [0.025 * H, 0.05 * H, 0.025 * H], out: false });
        R.extra.umbrella = u;
        break;
      }
      case 'balloon': {
        const bg = group(haL, [0, -handR * 0.6, 0]);
        part(bg, TAPER(0.004 * H, 0.004 * H, 0.8 * H), '#e8e8ee', { p: [0, 0.4 * H, 0], out: false });
        const ch = group(bg, [0, 0.8 * H, 0]);
        chain(ch, 'x', 34, 4, 2.4); chain(ch, 'z', 34, 4, 2.4);
        part(ch, SPH, ACC, { p: [0, 0.16 * H, 0], s: [0.14 * H, 0.17 * H, 0.14 * H] });
        part(ch, SPH, '#ffffff', { p: [-0.04 * H, 0.22 * H, 0.1 * H], s: [0.03 * H, 0.05 * H, 0.02 * H], out: false });
        R.extra.balloon = ch;
        break;
      }
      case 'guitar': {
        const g = group(torso, [0.02 * H, torsoLen * 0.3, chestHW * 0.92]);
        g.rotation.set(0, 0, 66 * D);
        part(g, SPH, ACC, { p: [0, 0, 0], s: [0.105 * H, 0.125 * H, 0.03 * H] });
        part(g, SPH, flatten(ACC, 0.9), { p: [0, 0.15 * H, 0], s: [0.075 * H, 0.09 * H, 0.028 * H] });
        part(g, ROUNDBOX(0.024 * H, 0.24 * H, 0.02 * H), '#3b2a1c', { p: [0, 0.3 * H, 0] });
        part(g, ROUNDBOX(0.05 * H, 0.04 * H, 0.024 * H), '#3b2a1c', { p: [0, 0.43 * H, 0] });
        part(g, TOR, '#2a1c12', { p: [0, 0.02 * H, 0.026 * H], s: [0.033 * H, 0.033 * H, 0.025 * H], out: false });
        break;
      }
      case 'lantern': {
        const l = group(haL, [0, -handR * 0.8, 0]);
        chain(l, 'x', 40, 4.5, 2.2); chain(l, 'z', 40, 4.5, 1.6);
        part(l, TAPER(0.005 * H, 0.005 * H, 0.08 * H), '#3a3a44', { p: [0, -0.04 * H, 0], out: false });
        part(l, ROUNDBOX(0.07 * H, 0.09 * H, 0.07 * H), '#ffe08a', { p: [0, -0.12 * H, 0] });
        part(l, ROUNDBOX(0.085 * H, 0.02 * H, 0.085 * H), '#3a3a44', { p: [0, -0.17 * H, 0], out: false });
        R.extra.lantern = l;
        break;
      }
      case 'medal': {
        part(torso, CYL, '#ffcf33', { p: [shoulderX * 0.35, torsoLen * 0.62, chestHW * 0.78], s: [0.045 * H, 0.012 * H, 0.045 * H], r: [90, 0, 0] });
        part(torso, ROUNDBOX(0.03 * H, 0.14 * H, 0.012 * H), '#d63031', { p: [shoulderX * 0.35, torsoLen * 0.78, chestHW * 0.82], out: false });
        break;
      }
      case 'toolbox': {
        const tb = group(haR, [0, -handR - 0.05 * H, 0]);
        part(tb, ROUNDBOX(0.2 * H, 0.12 * H, 0.1 * H), '#d64541', { p: [0, -0.06 * H, 0] });
        part(tb, ROUNDBOX(0.2 * H, 0.025 * H, 0.105 * H), '#b03531', { p: [0, 0.0 * H, 0], out: false });
        part(tb, TORARC, '#2f3640', { p: [0, 0.02 * H, 0], s: [0.05 * H, 0.05 * H, 0.05 * H], out: false });
        R.extra.toolbox = tb;
        break;
      }
      case 'floatOrbs': {
        R.extra.orbs = [];
        for (let i = 0; i < 3; i++) {
          const o = group(torso, [0, torsoLen * 0.5, 0]);
          part(o, SPH, ACC, { p: [0.42 * H, torsoLen * 0.42, 0.06 * H], s: [0.042 * H, 0.042 * H, 0.042 * H] });
          part(o, TOR, '#ffffff', { p: [0.42 * H, torsoLen * 0.42, 0.06 * H], s: [0.07 * H, 0.07 * H, 0.07 * H], r: [90, 0, 0], out: false });
          R.extra.orbs.push(o);
        }
        break;
      }
    }
  }

  // ---------- hombros caídos / postura base
  shL.rotation.z = 0.16; shR.rotation.z = -0.16;

  // ---------- normalizar a la altura pedida
  root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(root);
  bb.union(new THREE.Box3().setFromObject(skinGroup));
  const hReal = bb.max.y - bb.min.y;
  const k = H / hReal;
  const holder = new THREE.Group();  // no escalamos root para no romper springs; escalamos un padre
  holder.add(root);
  root.position.y = -bb.min.y;  // pies en y=0
  holder.scale.setScalar(k);
  R.holder = holder;
  R.bbox = new THREE.Box3().setFromObject(holder);
  R.bbox.union(new THREE.Box3().setFromObject(skinGroup));
  R.height = H;
  return R;
}

function TAPER(rt, rb, h, seg = 14) { return new THREE.CylinderGeometry(Math.max(rt, 0.001), Math.max(rb, 0.001), h, seg); }
function ROUNDBOX(w, h, d) { const g = new THREE.BoxGeometry(w, h, d, 1, 1, 1); return g; }
function CAPEW(a, f) { return a * f; }
