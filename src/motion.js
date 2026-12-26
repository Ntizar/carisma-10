// Motor de movimiento: poses procedurales (idle, andar, correr, firma) + muelles secundarios.
// Cada pose es un diccionario de números en unidades "humanas" (grados, metros relativos a H).
const D = Math.PI / 180;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export const FIELDS = ['rootY', 'rootYaw', 'rootPitch', 'rootRoll', 'bob', 'hipsX', 'hipsYaw', 'hipsRoll',
  'lean', 'torsoYaw', 'torsoRoll', 'headPitch', 'headYaw', 'headRoll',
  'lShX', 'lShZ', 'lEl', 'rShX', 'rShZ', 'rEl',
  'lThigh', 'lThighZ', 'lKnee', 'lAnkle', 'rThigh', 'rThighZ', 'rKnee', 'rAnkle', 'wing', 'squash'];

export function zeroPose() { const p = {}; for (const f of FIELDS) p[f] = 0; return p; }

const REST_Z = 17; // grados: brazos ligeramente separados del cuerpo

export function applyPose(R, P) {
  const d = R.dims, H = d.H;
  R.root.position.y = 0;
  R.holder.position.y = P.rootY * H;
  R.holder.rotation.set(P.rootPitch * D, P.rootYaw * D, P.rootRoll * D);
  R.hips.position.y = d.hipY + P.bob * H;
  R.hips.position.x = P.hipsX * H;
  R.hips.rotation.set(0, P.hipsYaw * D, P.hipsRoll * D);
  R.torso.rotation.set(P.lean * D, P.torsoYaw * D, P.torsoRoll * D);
  R.headG.rotation.set(P.headPitch * D, P.headYaw * D, P.headRoll * D);
  R.shL.rotation.set(-P.lShX * D, 0, -(REST_Z + P.lShZ) * D);
  R.shR.rotation.set(-P.rShX * D, 0, (REST_Z + P.rShZ) * D);
  R.elL.rotation.x = -P.lEl * D;
  R.elR.rotation.x = -P.rEl * D;
  R.leL.rotation.set(-P.lThigh * D, 0, -P.lThighZ * D);
  R.leR.rotation.set(-P.rThigh * D, 0, P.rThighZ * D);
  R.knL.rotation.x = P.lKnee * D;
  R.knR.rotation.x = P.rKnee * D;
  R.anL.rotation.x = P.lAnkle * D;
  R.anR.rotation.x = P.rAnkle * D;
  if (R.extra.wingL) { R.extra.wingL.rotation.z = (-12 - P.wing) * D; R.extra.wingR.rotation.z = (12 + P.wing) * D; }
}

function isAir(R, spec) { return spec.motion.float > 0.45 || R.dims.LEGSTYLE === 'ghost' || R.dims.LEGSTYLE === 'hover' || R.dims.LEGSTYLE === 'cloud'; }

// ---------------------------------------------------------------- idle
export function poseIdle(R, spec, t, seed = 0) {
  const m = spec.motion, H = R.dims.H, st = m.style;
  const P = zeroPose();
  const w1 = Math.sin(t * 1.1 + seed), w2 = Math.sin(t * 0.37 + seed * 2.1), w3 = Math.sin(t * 0.23 + seed * 0.7);
  P.bob = 0.0035 * w1;
  P.hipsX = 0.008 * w2; P.hipsRoll = 1.6 * w2; P.hipsYaw = 1.2 * w3;
  P.torsoRoll = -1.1 * w2; P.torsoYaw = -1.5 * w3;
  P.lean = 1.5 * w1 + 2;
  P.headYaw = 10 * Math.sin(t * 0.31 + seed) + 5 * Math.sin(t * 0.77 + seed * 3);
  P.headPitch = 1.5 + 2.5 * Math.sin(t * 0.5 + seed * 2);
  P.headRoll = 1.5 * w2;
  P.lShX = 3 * Math.sin(t * 1.1 + seed + 0.5); P.rShX = 3 * Math.sin(t * 1.1 + seed + 1.4);
  P.lShZ = 3 + 2 * w2; P.rShZ = 3 + 2 * w2;
  P.lEl = 14 + 4 * Math.sin(t * 1.1 + seed); P.rEl = 14 + 4 * Math.sin(t * 1.1 + seed + 0.9);
  P.lKnee = 3; P.rKnee = 3; P.lThighZ = 2; P.rThighZ = 2;
  P.wing = 0;

  if (st === 'bouncy' || st === 'hyper') {
    const hop = Math.abs(Math.sin(t * (st === 'hyper' ? 2.6 : 2.0) + seed));
    P.rootY = H * 0.022 * hop * hop;
    P.bob = -H * 0.03 * hop * hop;
    P.lKnee = 12 * hop; P.rKnee = 12 * hop; P.lThigh = 8 * hop; P.rThigh = 8 * hop;
    P.lShZ = 16 + 10 * hop; P.rShZ = 16 + 10 * hop; P.lEl = 30 + 20 * hop; P.rEl = 30 + 20 * hop;
    P.headPitch = 4 * hop; P.lean = 6;
  } else if (st === 'groovy') {
    const b = Math.sin(t * TAU * 1.15), ab = Math.abs(b);
    P.hipsX = 0.03 * b; P.hipsRoll = 9 * b; P.torsoRoll = -6 * b; P.torsoYaw = 5 * b;
    P.bob = -H * 0.022 * ab; P.lKnee = 10 + 10 * ab; P.rKnee = 10 + 10 * ab;
    P.headRoll = 6 * b; P.headPitch = 3 + 4 * ab;
    P.lShZ = 18 + 10 * b; P.rShZ = 18 - 10 * b; P.lEl = 40 + 20 * b; P.rEl = 40 - 20 * b;
  } else if (st === 'robotic') {
    const q = 1.4; const step = Math.floor(t / q) * q;
    P.headYaw = ((Math.floor(step / q) % 3) - 1) * 26;
    P.torsoYaw = -P.headYaw * 0.3;
    P.bob = 0.002 * Math.round(w1 * 2) / 2;
    P.lEl = 78; P.rEl = 78; P.lShZ = 6; P.rShZ = 6;
    P.lShX = 6 * (Math.round(w1 * 2) / 2); P.rShX = -4;
    P.lKnee = 2; P.rKnee = 2; P.lean = 0;
    P.headPitch = 0; P.torsoRoll = 0; P.hipsRoll = 0; P.hipsX = 0;
    if (R.extra.antennaTip) {
      const glow = 0.6 + 0.4 * Math.sin(t * 6);
      R.extra.antennaTip.scale.setScalar(R.dims.headR * 0.16 * (0.85 + 0.25 * glow));
    }
  } else if (st === 'heavy') {
    const br = Math.sin(t * 0.55 + seed);
    P.torsoRoll = 1.6 * Math.sin(t * 0.4 + seed);
    P.lShZ = 9 + 3 * br; P.rShZ = 9 + 3 * br;
    P.lEl = 20; P.rEl = 20; P.lean = 3 + 1.5 * br;
    P.lThighZ = 6; P.rThighZ = 6;
    P.headPitch = 2 + 1.5 * br;
  } else if (st === 'sneaky') {
    P.lean = 18; P.bob = -H * 0.055; P.lKnee = 34; P.rKnee = 34; P.lThigh = 18; P.rThigh = 18;
    P.lAnkle = 8; P.rAnkle = 8;
    P.lShX = 10; P.rShX = 6; P.lEl = 68; P.rEl = 62; P.lShZ = -6; P.rShZ = -6;
    // otear a los lados
    const k = Math.floor(t / 1.3) % 4;
    const look = [0, -38, 0, 34][k];
    P.headYaw = look * 0.9; P.headRoll = look * -0.05;
  } else if (st === 'dainty') {
    P.lAnkle = 22; P.rAnkle = 22; P.bob = H * 0.004;
    P.lShX = 22; P.rShX = 22; P.lShZ = -8; P.rShZ = -8; P.lEl = 78; P.rEl = 78;
    P.headPitch = -4; P.hipsX = 0.01 * w2;
  } else if (st === 'elegant') {
    P.headPitch = -5; P.lean = 1; P.bob = 0.003 * w1;
    P.lShX = 6; P.rShX = 4; P.lShZ = 6; P.rShZ = 18;
    P.lEl = 26; P.rEl = 46; P.rShX = 12;
    P.hipsX = 0.012 * w2;
  } else if (st === 'stoic') {
    P.lean = 0; P.headYaw *= 0.25; P.headPitch = 0;
    P.lShZ = 5; P.rShZ = 5; P.lEl = 10; P.rEl = 10;
    P.hipsX *= 0.4; P.torsoRoll *= 0.5;
    P.lKnee = 1; P.rKnee = 1;
  } else if (st === 'dreamy') {
    P.rootY = H * (0.06 * (m.float || 1) + 0.025 * Math.sin(t * 0.7 + seed));
    P.rootPitch = -22; P.lean = -6; P.lThigh = -14 + 6 * Math.sin(t * 0.9); P.rThigh = -8 + 6 * Math.sin(t * 0.9 + 1);
    P.lKnee = 10 + 6 * Math.sin(t * 0.8); P.rKnee = 14 + 6 * Math.sin(t * 0.8 + 1.2);
    P.lShZ = 46 + 8 * Math.sin(t * 0.6); P.rShZ = 42 + 8 * Math.sin(t * 0.6 + 1.3);
    P.lEl = 22; P.rEl = 26; P.lShX = -6; P.rShX = -4;
    P.headPitch = 6; P.headRoll = 4 * Math.sin(t * 0.4);
    P.rootYaw = 10 * Math.sin(t * 0.22 + seed);
  }
  if (isAir(R, spec) && st !== 'dreamy') {
    P.rootY = H * (0.05 + 0.02 * Math.sin(t * 1.6 + seed));
    P.lThigh = -6 + 6 * Math.sin(t * 1.3 + seed); P.rThigh = -6 + 6 * Math.sin(t * 1.3 + seed + 1.4);
    P.lKnee = 12 + 6 * Math.sin(t * 1.3); P.rKnee = 12 + 6 * Math.sin(t * 1.3 + 1.2);
  }
  return P;
}

// ---------------------------------------------------------------- andar / correr
export function poseWalk(R, spec, t, kind = 'walk') {
  const m = spec.motion, H = R.dims.H, st = m.style;
  const P = zeroPose();
  const run = kind === 'run';
  const cad = m.cadence * (run ? 1.6 : 1) * (st === 'heavy' ? 0.85 : st === 'dainty' ? 1.3 : st === 'hyper' ? 1.2 : 1);
  const f = cad / 2;
  const ph = t * f * TAU;
  const stride = m.stride * (run ? 1.3 : 1) * (st === 'dainty' ? 0.6 : st === 'stoic' ? 1.15 : 1);

  if (isAir(R, spec)) return poseFloatWalk(R, spec, t, kind);

  const A = 31 * stride * (run ? 1.3 : 1);
  const K = (run ? 88 : 62) * Math.min(1.35, stride);
  let kBase = 4 + (run ? 10 : 0);
  let arm = m.armSwing * (run ? 1.35 : 1);
  let lean = m.lean + (run ? 10 : 0);
  const tiptoe = m.tiptoe;
  const sway = m.sway;
  let bounce = m.bounce;
  let phq = ph;

  if (st === 'robotic') {
    const q = Math.PI / 4;
    phq = Math.round(ph / q) * q;
  }
  const cp = Math.cos(phq), sp = Math.sin(phq), cp2 = Math.cos(phq + Math.PI), sp2 = Math.sin(phq + Math.PI);
  const kneeOf = (s, c) => kBase + K * Math.pow(Math.max(0, Math.sin(s - 0.25)), 1.3) * (0.55 + 0.45 * (1 - c) * 0.5);
  P.lThigh = A * cp + (st === 'sneaky' ? 14 : 0) + (st === 'heavy' ? 6 : 0);
  P.rThigh = A * cp2 + (st === 'sneaky' ? 14 : 0) + (st === 'heavy' ? 6 : 0);
  P.lKnee = kneeOf(phq, cp); P.rKnee = kneeOf(phq + Math.PI, cp2);
  const ank = (s, c) => 3 + tiptoe * 24 - 12 * c + 16 * Math.pow(Math.max(0, Math.sin(s - 0.55)), 2);
  P.lAnkle = ank(phq, cp); P.rAnkle = ank(phq + Math.PI, cp2);

  // rebote: más bajo en cada apoyo (ph = 0 y π)
  const low = 0.5 - 0.5 * Math.cos(2 * phq);
  P.bob = H * (0.019 * bounce * low - 0.007 * bounce) - H * 0.0016 * kBase;
  P.hipsX = H * 0.013 * sway * Math.sin(phq);
  P.hipsRoll = 2.4 * sway * Math.sin(phq);
  P.hipsYaw = -5.5 * sway * Math.sin(phq);
  P.torsoYaw = 7.5 * sway * Math.sin(phq);
  P.torsoRoll = -1.8 * sway * Math.sin(phq);
  P.lean = lean + 1.4 * Math.sin(2 * phq);
  P.headPitch = -lean * 0.45 + 1.6 * Math.sin(2 * phq);
  P.headYaw = -P.torsoYaw * 0.45;
  P.headRoll = -P.hipsRoll * 0.3;

  P.lShX = arm * 21 * cp2 + 3; P.rShX = arm * 21 * cp + 3;
  P.lEl = 16 + arm * 18 * (0.5 + 0.5 * cp2) + (run ? 40 : 0);
  P.rEl = 16 + arm * 18 * (0.5 + 0.5 * cp) + (run ? 40 : 0);
  P.lShZ = 4; P.rShZ = 4;
  P.wing = 0;

  // ----- matices por carácter
  switch (st) {
    case 'heavy':
      P.bob *= 1.25; P.lShZ = 16; P.rShZ = 16; P.torsoRoll *= 1.7; P.headPitch += 3;
      P.lThigh += 8 * Math.pow(Math.max(0, Math.sin(phq)), 2); P.lKnee += 10 * Math.pow(Math.max(0, Math.sin(phq)), 2);
      P.rThigh += 8 * Math.pow(Math.max(0, Math.sin(phq + Math.PI)), 2); P.rKnee += 10 * Math.pow(Math.max(0, Math.sin(phq + Math.PI)), 2);
      P.lEl = 26; P.rEl = 26;
      break;
    case 'bouncy':
      P.bob *= 1.5; P.lShZ = 14; P.rShZ = 14; P.lEl += 12; P.rEl += 12; P.lean += 2;
      break;
    case 'groovy': {
      const beat = Math.sin(phq * 2);
      P.hipsX = H * 0.022 * sway * Math.sin(phq); P.hipsRoll = 5 * sway * Math.sin(phq) + 3 * beat;
      P.bob = H * (0.02 * bounce * low - 0.007) - H * 0.007 * Math.max(0, beat);
      P.torsoRoll = -3.5 * sway * Math.sin(phq); P.headRoll = 5 * beat;
      P.lEl = 44; P.rEl = 44; P.lShZ = 12; P.rShZ = 12;
      break;
    }
    case 'sneaky':
      P.lean = 20; P.bob = -H * 0.055 + H * 0.006 * bounce * low; kBase = 0;
      P.lKnee += 32; P.rKnee += 32; P.lThigh += 12; P.rThigh += 12;
      P.lEl = 70; P.rEl = 70; P.lShZ = -8; P.rShZ = -8; P.lShX *= 0.45; P.rShX *= 0.45;
      P.lAnkle = Math.max(P.lAnkle, 14); P.rAnkle = Math.max(P.rAnkle, 14);
      P.headYaw += 16 * Math.sin(t * 1.4);
      break;
    case 'robotic':
      P.lean = 1; P.bob = H * (0.004 * low); P.hipsX = 0; P.hipsYaw = 0; P.torsoRoll = 0; P.torsoYaw = 0;
      P.headYaw = 0; P.headRoll = 0;
      P.lEl = 80; P.rEl = 80; P.lShZ = 3; P.rShZ = 3;
      P.lShX = 3 + 6 * Math.round(Math.cos(phq) * 2) / 2; P.rShX = 3 - 6 * Math.round(Math.cos(phq) * 2) / 2;
      P.rootPitch = 2 * Math.round(Math.sin(phq) * 2) / 2;
      if (Math.floor(t / 1.6) % 2 === 0) P.headYaw = 22 * Math.round(Math.sin(t * 0.9));
      break;
    case 'elegant':
      P.headPitch = -6; P.lShZ = 8; P.rShZ = 8; P.lEl = 24; P.rEl = 24; P.bob *= 0.75; P.headRoll = -3;
      break;
    case 'dainty':
      P.headPitch -= 5; P.lShZ = -6; P.rShZ = -6; P.lEl = 62; P.rEl = 62; P.lShX *= 0.6; P.rShX *= 0.6;
      P.lAnkle = 24; P.rAnkle = 24; P.lKnee *= 0.6; P.rKnee *= 0.6; P.bob *= 0.6;
      break;
    case 'hyper':
      P.bob *= 1.4; P.lShZ = 22 + 14 * Math.sin(phq); P.rShZ = 22 - 14 * Math.sin(phq);
      P.lEl = 60; P.rEl = 60; P.headPitch = 3; P.headRoll = 6 * Math.sin(phq);
      break;
    case 'stoic':
      P.lShX *= 0.35; P.rShX *= 0.35; P.lEl = 12; P.rEl = 12; P.bob *= 0.5; P.torsoYaw *= 0.35;
      P.headYaw = 0; P.hipsX *= 0.4;
      break;
    case 'heavy':
      break;
  }
  if (run) {
    P.lean += 4;
    P.lShZ += 6; P.rShZ += 6;
    if (st === 'heavy' || st === 'stoic') P.lShX *= 0.7;
  }
  return P;
}

// andar "flotante": deslizarse sin ciclo de piernas
function poseFloatWalk(R, spec, t, kind) {
  const m = spec.motion, H = R.dims.H, st = m.style;
  const P = zeroPose();
  const cad = m.cadence * (kind === 'run' ? 1.5 : 1);
  const ph = t * (cad / 2) * TAU;
  const fl = Math.max(m.float, 0.5);
  P.rootY = H * (0.045 + 0.03 * fl + 0.022 * fl * Math.sin(ph));
  P.rootPitch = -8 * fl - (st === 'dreamy' ? 16 : 0);
  P.rootRoll = 4 * fl * Math.sin(ph * 0.5);
  P.lean = m.lean * 0.4;
  P.headPitch = 4; P.headYaw = 6 * Math.sin(ph * 0.25); P.headRoll = 3 * Math.sin(ph * 0.5);
  P.lShZ = 26 + 10 * Math.sin(ph * 0.5); P.rShZ = 26 - 10 * Math.sin(ph * 0.5);
  P.lEl = 20 + 6 * Math.sin(ph * 0.5); P.rEl = 20 - 6 * Math.sin(ph * 0.5);
  P.lShX = -6 + 6 * Math.sin(ph); P.rShX = -6 - 6 * Math.sin(ph);
  P.lThigh = -10 + 7 * Math.sin(ph); P.rThigh = -10 + 7 * Math.sin(ph + 1.1);
  P.lKnee = 16 + 8 * Math.sin(ph + 0.4); P.rKnee = 16 + 8 * Math.sin(ph + 1.4);
  P.lAnkle = 18; P.rAnkle = 18;
  P.hipsRoll = 3 * Math.sin(ph * 0.5);
  if (st === 'hyper') {
    P.rootY = H * (0.02 + 0.075 * Math.abs(Math.sin(t * 2.6)));
    P.rootPitch = 10 * Math.sin(t * 2.6); P.lean = 12;
    P.lShZ = 30; P.rShZ = 30; P.lEl = 40; P.rEl = 40;
  }
  if (st === 'dreamy') {
    P.rootYaw = 14 * Math.sin(t * 0.4);
  }
  return P;
}

// ---------------------------------------------------------------- firmas
export function poseSignature(R, spec, t) {
  const m = spec.motion, H = R.dims.H, sig = m.signature;
  const P = zeroPose();
  const base = poseIdle(R, spec, t * 0.4, 3);
  Object.assign(P, base);
  switch (sig) {
    case 'wave': {
      const T = 2.8, u = (t % T) / T;
      const e = smooth(0, 0.15, u) * (1 - smooth(0.85, 1, u));
      const w = Math.sin(t * 13);
      P.rShX = 12 * e; P.rShZ = 100 * e + 12 * e * w; P.rEl = 30 + 26 * e + 14 * e * w;
      P.lShX = 4; P.lShZ = 16 * e; P.lEl = 58 * e + 14;
      P.headRoll = 7 * e; P.headPitch = -2 * e; P.hipsX = 0.012 * e * Math.sin(t * 2.4);
      P.torsoRoll = -3 * e; P.rootYaw = -6 * e;
      P.squash = 1 + 0.02 * e * w;
      break;
    }
    case 'flex': {
      const T = 2.2, u = (t % T) / T, b = Math.abs(Math.sin(t * 6.5));
      const e = smooth(0, 0.18, u) * (1 - smooth(0.85, 1, u));
      P.lShX = 46 * e; P.rShX = 46 * e; P.lShZ = 74 * e; P.rShZ = 74 * e;
      P.lEl = 118 * e; P.rEl = 118 * e;
      P.lean = -7 * e; P.headPitch = -8 * e; P.bob = -H * 0.016 * b * e;
      P.lKnee = 10 * b * e; P.rKnee = 10 * b * e; P.lThighZ = 8 * e; P.rThighZ = 8 * e;
      break;
    }
    case 'spin': {
      const T = 2.4, u = (t % T) / T;
      const turn = smooth(0.08, 0.78, u) * 360 * (spec.id === 'bloop-pomelo' ? 2 : 1);
      P.rootYaw = turn;
      const e = smooth(0, 0.12, u) * (1 - smooth(0.86, 1, u));
      P.lShZ = 62 * e; P.rShZ = 62 * e; P.lEl = 8; P.rEl = 8; P.lShX = 0; P.rShX = 0;
      P.rootY = H * 0.04 * e * Math.abs(Math.sin(u * Math.PI * (spec.id === 'bloop-pomelo' ? 4 : 1)));
      P.lAnkle = 20 * e; P.rAnkle = 20 * e; P.lKnee = 12 * e; P.rKnee = 12 * e;
      P.headRoll = 6 * Math.sin(u * TAU * 2) * e;
      P.wing = 30 * e * Math.sin(u * TAU * 2);
      break;
    }
    case 'jump': {
      const T = 1.9, u = (t % T) / T;
      if (u < 0.24) { const c = smooth(0, 0.24, u);
        P.bob = -H * 0.13 * c; P.lKnee = 62 * c; P.rKnee = 62 * c; P.lThigh = 34 * c; P.rThigh = 34 * c;
        P.lAnkle = 22 * c; P.rAnkle = 22 * c; P.lean = 16 * c; P.lShX = -34 * c; P.rShX = -34 * c; P.lEl = 30 * c; P.rEl = 30 * c;
      } else if (u < 0.76) { const a = (u - 0.24) / 0.52, s = Math.sin(a * Math.PI);
        P.rootY = H * 0.5 * s; P.lThigh = 36 * s; P.rThigh = 36 * s; P.lKnee = 74 * s; P.rKnee = 74 * s;
        P.lAnkle = 28 * s; P.rAnkle = 28 * s; P.lShZ = 108 * s; P.rShZ = 108 * s; P.lShX = 14 * s; P.rShX = 14 * s;
        P.lEl = 16; P.rEl = 16; P.lean = -4 * s; P.headPitch = -8 * s; P.rootPitch = -6 * s;
      } else { const c = 1 - smooth(0.76, 1, u);
        P.bob = -H * 0.1 * c; P.lKnee = 52 * c; P.rKnee = 52 * c; P.lThigh = 28 * c; P.rThigh = 28 * c;
        P.lean = 12 * c; P.lShX = -18 * c; P.rShX = -18 * c; P.lEl = 40 * c; P.rEl = 40 * c;
      }
      break;
    }
    case 'bow': {
      const T = 2.8, u = (t % T) / T;
      const e = smooth(0.08, 0.34, u) * (1 - smooth(0.62, 0.92, u));
      P.lean = P.lean * (1 - e) + 46 * e; P.headPitch = P.headPitch * (1 - e) + 16 * e;
      P.rShX = 40 * e; P.rEl = 96 * e; P.rShZ = -12 * e;
      P.lShX = -16 * e; P.lEl = 12 * e * 0 + P.lEl * (1 - e);
      P.lKnee = 6 * e; P.rKnee = 6 * e; P.bob = -H * 0.012 * e;
      break;
    }
    case 'groove': {
      const b = Math.sin(t * TAU * 2.0), ab = Math.abs(b);
      P.hipsX = H * 0.035 * b * 2; P.hipsRoll = 12 * b; P.torsoRoll = -9 * b; P.torsoYaw = 10 * b;
      P.bob = -H * 0.03 * ab; P.lKnee = 14 + 12 * ab; P.rKnee = 14 + 12 * ab;
      P.lean = 6 + 4 * ab; P.headPitch = 4 + 6 * ab; P.headRoll = 8 * b;
      P.lShZ = 70 + 45 * Math.sin(t * TAU * 2); P.rShZ = 70 - 45 * Math.sin(t * TAU * 2);
      P.lEl = 60 + 30 * Math.cos(t * TAU * 2); P.rEl = 60 - 30 * Math.cos(t * TAU * 2);
      P.lShX = 10; P.rShX = 10;
      P.rootYaw = 16 * Math.sin(t * TAU * 1.0);
      P.lAnkle = 12 + 12 * ab; P.rAnkle = 12 + 12 * ab;
      break;
    }
    case 'float': {
      const T = 4.4, u = (t % T) / T;
      const e = Math.pow(Math.sin(Math.PI * clamp(u, 0, 1)), 0.7);
      P.rootY = H * 0.62 * e; P.rootYaw = 70 * smooth(0.05, 0.95, u);
      P.rootPitch = -14 * e; P.lean = -6 * e;
      P.lThigh = -16 * e; P.rThigh = -8 * e; P.lKnee = 18 * e; P.rKnee = 24 * e;
      P.lShZ = 52 * e; P.rShZ = 48 * e; P.lEl = 18; P.rEl = 22; P.lShX = -8 * e; P.rShX = -6 * e;
      P.headPitch = 8 * e; P.headRoll = 5 * Math.sin(t * 1.2) * e;
      P.wing = 26 * Math.sin(t * 3.2) * e;
      break;
    }
    case 'stomp': {
      const T = 1.5, u = (t % T) / T;
      const left = u < 0.5, v = left ? u / 0.5 : (u - 0.5) / 0.5;
      const lift = Math.sin(Math.PI * clamp(v / 0.62, 0, 1));
      const hit = v > 0.62 ? Math.sin(Math.PI * clamp((v - 0.62) / 0.38, 0, 1)) : 0;
      if (left) { P.lThigh = 62 * lift; P.lKnee = 86 * lift; P.lAnkle = -10 * lift; } else { P.rThigh = 62 * lift; P.rKnee = 86 * lift; P.rAnkle = -10 * lift; }
      P.bob = -H * 0.035 * hit; P.lean = 8; P.headPitch = 10;
      P.lShZ = 26; P.rShZ = 26; P.lShX = left ? -26 * lift : 22 * lift; P.rShX = left ? 22 * lift : -26 * lift;
      P.lEl = 34; P.rEl = 34; P.torsoRoll = (left ? 1 : -1) * 8 * lift;
      P.headRoll = (left ? 1 : -1) * 5 * hit;
      P.lThighZ = 10; P.rThighZ = 10;
      break;
    }
  }
  return P;
}

// ---------------------------------------------------------------- blend + springs
export function blendPose(cur, tgt, k) {
  for (const f of FIELDS) cur[f] += (tgt[f] - cur[f]) * k;
  return cur;
}

export function updateSprings(R, dt, drive) {
  for (const c of R.chains) {
    const d = (c.axis === 'x' ? drive.x : drive.z) * c.gain;
    const a = -c.k * c.state - c.c * c.vel + d;
    c.vel += a * dt; c.state += c.vel * dt;
    c.state = clamp(c.state, -0.95, 0.95);
    c.g.rotation[c.axis] = c.rest + c.state;
  }
}
