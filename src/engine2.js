// Motor v2: sombreado toon de dos tonos con color de sombra, contorno de tinta de
// grosor constante, superficies continuas (loft/tubo), piel con huesos (skinning) y
// cara dibujada en shader. Método de andrewtdiz/anime-pilot pasado a three.js.
import * as THREE from '../vendor/three.module.js';

export const D = Math.PI / 180;
export const LIGHT_DIR = new THREE.Vector3(-3.2, 6.5, 5.2).normalize();

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- shaders
const TOON_V = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
varying vec3 vN;
varying vec3 vW;
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4( transformed, 1.0 );
  vW = wp.xyz;
  vN = normalize( mat3( modelMatrix ) * objectNormal );
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const TOON_F = /* glsl */`
uniform vec3 uBase;
uniform vec3 uShade;
uniform vec3 uRim;
uniform vec3 uLight;
varying vec3 vN;
varying vec3 vW;
void main() {
  vec3 N = normalize( vN );
  vec3 L = normalize( uLight );
  float nl = dot( N, L );
  float lit = smoothstep( 0.20, 0.27, nl );           // corte de sombra: escalón con antialias
  vec3 col = mix( uShade, uBase, lit );
  float hi = smoothstep( 0.82, 0.88, nl );            // segunda luz: otro escalón
  col = mix( col, min( uBase * 1.05 + 0.03, vec3( 1.0 ) ), hi );
  vec3 V = normalize( cameraPosition - vW );
  float rim = pow( 1.0 - clamp( dot( N, V ), 0.0, 1.0 ), 2.4 );
  col += uRim * rim * 0.9 * lit;
  gl_FragColor = vec4( col, 1.0 );
  #include <colorspace_fragment>
}`;

const TOON_VC_V = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec3 aCol;
varying vec3 vN;
varying vec3 vW;
varying vec3 vCol;
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4( transformed, 1.0 );
  vW = wp.xyz;
  vN = normalize( mat3( modelMatrix ) * objectNormal );
  vCol = aCol;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const TOON_VC_F = /* glsl */`
uniform vec3 uLight;
uniform vec3 uViolet;
varying vec3 vN;
varying vec3 vW;
varying vec3 vCol;
void main() {
  vec3 base = vCol;
  vec3 shade = mix( base * 0.52, uViolet, 0.20 );
  float nl = dot( normalize( vN ), normalize( uLight ) );
  float lit = smoothstep( 0.20, 0.27, nl );
  vec3 col = mix( shade, base, lit );
  float hi = smoothstep( 0.82, 0.88, nl );
  col = mix( col, min( base * 1.05 + 0.03, vec3( 1.0 ) ), hi );
  vec3 V = normalize( cameraPosition - vW );
  float rim = pow( 1.0 - clamp( dot( normalize( vN ), V ), 0.0, 1.0 ), 2.4 );
  col += mix( base, vec3( 1.0 ), 0.6 ) * 0.42 * rim * 0.9 * lit;
  gl_FragColor = vec4( col, 1.0 );
  #include <colorspace_fragment>
}`;

const INK_V = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
uniform float uT;
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4( transformed, 1.0 );
  vec3 wn = normalize( mat3( modelMatrix ) * objectNormal );
  float d = length( cameraPosition - wp.xyz );
  wp.xyz += wn * uT * d;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const INK_F = /* glsl */`
uniform vec3 uInk;
void main() {
  gl_FragColor = vec4( uInk, 1.0 );
  #include <colorspace_fragment>
}`;

// ---------------------------------------------------------------- materiales
const SHADE_HINT = new Map();
/** Sesga el color de sombra de un color concreto (la sombra tiene color, no es gris). */
export function hintShade(color, tint, amt) { SHADE_HINT.set(color, { tint, amt }); }

const toonCache = new Map();
export function toon(color) {
  let m = toonCache.get(color);
  if (m) return m;
  const base = new THREE.Color(color);
  const h = SHADE_HINT.get(color);
  const shade = base.clone().multiplyScalar(0.52)
    .lerp(new THREE.Color(h ? h.tint : '#463a78'), h ? h.amt : 0.20);
  const rim = base.clone().lerp(new THREE.Color('#ffffff'), 0.6).multiplyScalar(0.42);
  m = new THREE.ShaderMaterial({
    uniforms: { uBase: { value: base }, uShade: { value: shade }, uRim: { value: rim }, uLight: { value: LIGHT_DIR } },
    vertexShader: TOON_V, fragmentShader: TOON_F,
  });
  toonCache.set(color, m);
  return m;
}

let vcMat = null;
/** Material toon con color por vértice (para piezas de dos colores sin costura). */
export function toonVC() {
  if (!vcMat) {
    vcMat = new THREE.ShaderMaterial({
      uniforms: { uLight: { value: LIGHT_DIR }, uViolet: { value: new THREE.Color('#463a78') } },
      vertexShader: TOON_VC_V, fragmentShader: TOON_VC_F,
    });
  }
  return vcMat;
}

export let INK_W = 0.0042;
export function setInkWidth(v) { INK_W = v; }

const inkCache = new Map();
export function ink(color, thick) {
  const t = thick === undefined ? INK_W : thick;
  const key = color + '|' + t.toFixed(5);
  let m = inkCache.get(key);
  if (m) return m;
  m = new THREE.ShaderMaterial({
    uniforms: { uInk: { value: new THREE.Color(color).multiplyScalar(0.22) }, uT: { value: t } },
    vertexShader: INK_V, fragmentShader: INK_F, side: THREE.BackSide,
  });
  inkCache.set(key, m);
  return m;
}

// ---------------------------------------------------------------- geometría
/** Superficie de revolución elíptica: anillos {y, rx, rz, cx, cz} de abajo a arriba. */
export function loft(rings, seg = 18, opts = {}) {
  const pos = [], idx = [];
  const n = rings.length;
  for (let i = 0; i < n; i++) {
    const r = rings[i], cx = r.cx || 0, cz = r.cz || 0;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const k = opts.pleats ? 1 + (r.w || 0) * Math.cos(opts.pleats * a) : 1;
      let sx = Math.sin(a), sz = Math.cos(a);
      if (opts.square) { // superelipse: 2 = círculo, >2 = caja
        const e = 2 / opts.square;
        sx = Math.sign(sx) * Math.pow(Math.abs(sx), e);
        sz = Math.sign(sz) * Math.pow(Math.abs(sz), e);
      }
      pos.push(cx + sx * r.rx * k, r.y, cz + sz * r.rz * k);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j, b = i * seg + (j + 1) % seg;
      const c = (i + 1) * seg + j, d = (i + 1) * seg + (j + 1) % seg;
      idx.push(a, b, c, b, d, c);
    }
  }
  const cap = (ri, dir) => {
    const r = rings[ri], cx = r.cx || 0, cz = r.cz || 0;
    const c0 = pos.length / 3;
    pos.push(cx, r.y, cz);
    for (let j = 0; j < seg; j++) {
      const a = ri * seg + j, b = ri * seg + (j + 1) % seg;
      if (dir < 0) idx.push(c0, b, a); else idx.push(c0, a, b);
    }
  };
  if (opts.capBot !== false) cap(0, -1);
  if (opts.capTop !== false) cap(n - 1, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Tubo por una polilínea, con radios elípticos que pueden variar por punto. */
export function tube(pts, radii, seg = 10, opts = {}) {
  const P = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const n = P.length;
  const pos = [], idx = [];
  let prevN = null;
  for (let i = 0; i < n; i++) {
    const t = new THREE.Vector3()
      .subVectors(P[Math.min(i + 1, n - 1)], P[Math.max(i - 1, 0)]).normalize();
    let nrm;
    if (!prevN) {
      const up = Math.abs(t.y) > 0.85 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      nrm = new THREE.Vector3().crossVectors(t, up).normalize();
    } else {
      const q = new THREE.Quaternion().setFromUnitVectors(prevN.t, t);
      nrm = prevN.n.clone().applyQuaternion(q);
    }
    const b = new THREE.Vector3().crossVectors(t, nrm).normalize();
    prevN = { t, n: nrm };
    const r = radii[i];
    const rx = Array.isArray(r) ? r[0] : r, rz = Array.isArray(r) ? r[1] : r;
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const v = P[i].clone().addScaledVector(nrm, Math.cos(a) * rx).addScaledVector(b, Math.sin(a) * rz);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j, b2 = i * seg + (j + 1) % seg;
      const c = (i + 1) * seg + j, d = (i + 1) * seg + (j + 1) % seg;
      idx.push(a, b2, c, b2, d, c);
    }
  }
  const capOf = (ri, dir) => {
    const c0 = pos.length / 3;
    pos.push(P[ri].x, P[ri].y, P[ri].z);
    for (let j = 0; j < seg; j++) {
      const a = ri * seg + j, b = ri * seg + (j + 1) % seg;
      if (dir < 0) idx.push(c0, b, a); else idx.push(c0, a, b);
    }
  };
  if (opts.capBot !== false) capOf(0, -1);
  if (opts.capTop !== false) capOf(n - 1, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- piel (skinning)
/** Crea el Skeleton a partir de la lista ordenada de huesos (en pose de reposo). */
export function makeSkeleton(bones) {
  const sk = new THREE.Skeleton(bones);
  return sk;
}

/**
 * Malla con piel. `wfn(x,y,z)` devuelve [[indiceHueso, peso], ...].
 * Se ata en reposo (matriz identidad): el grupo de mallas debe colgar de la escena,
 * no del holder que mueve y escala, para que la piel siga a los huesos sin doblar
 * la transformación.
 */
export function skinPart(parent, geo, color, wfn, ctx, opts = {}) {
  const n = geo.attributes.position.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const p = geo.attributes.position;
  const zero = ctx.root || 0;
  for (let i = 0; i < n; i++) {
    const w = wfn(p.getX(i), p.getY(i), p.getZ(i)) || [];
    let s = 0;
    for (const e of w) s += e[1];
    if (s <= 1e-6) { si[i * 4] = zero; sw[i * 4] = 1; continue; }
    const k = Math.min(4, w.length);
    for (let j = 0; j < k; j++) { si[i * 4 + j] = w[j][0]; sw[i * 4 + j] = w[j][1] / s; }
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  if (opts.vc) {
    geo.setAttribute('aCol', new THREE.Float32BufferAttribute(opts.vc, 3));
  }
  const mesh = new THREE.SkinnedMesh(geo, opts.vc ? toonVC() : (opts.mat || toon(color)));
  mesh.frustumCulled = false;
  mesh.bind(ctx.sk, new THREE.Matrix4());
  parent.add(mesh);
  if (opts.out !== false) {
    const inkMesh = new THREE.SkinnedMesh(geo, ink(opts.inkColor || (typeof color === 'string' ? color : '#222222'), opts.inkT));
    inkMesh.frustumCulled = false;
    inkMesh.bind(ctx.sk, new THREE.Matrix4());
    parent.add(inkMesh);
  }
  return mesh;
}

/** Mezcla de dos huesos según un parámetro u con un escalón suave alrededor de u0. */
export function blend2(u, u0, band, boneA, boneB) {
  const t = smooth(u0 - band, u0 + band, u);
  return [[boneA, 1 - t], [boneB, t]];
}

// ---------------------------------------------------------------- voluptuoso: loft por tabla
/** Perfil suavizado: tabla [[y, rx, rz, cz?], ...] → anillos interpolados. */
export function profileRings(table, ys) {
  return ys.map((y) => {
    let i = 0;
    while (i < table.length - 2 && table[i + 1][0] < y) i++;
    const a = table[i], b = table[i + 1];
    const t = clamp01((y - a[0]) / (b[0] - a[0] || 1));
    return {
      y,
      rx: a[1] + (b[1] - a[1]) * t,
      rz: a[2] + (b[2] - a[2]) * t,
      cz: (a[3] || 0) + ((b[3] || 0) - (a[3] || 0)) * t,
    };
  });
}
