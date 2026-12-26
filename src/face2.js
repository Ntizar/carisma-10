// Cara dibujada en shader: ojos, cejas, boca y rubor como curvas, no como textura ni
// como piezas de malla. Es el truco que hace que la cara anime salga limpia en
// cualquier zoom y que parpadee sin tocar la geometría.
import * as THREE from '../vendor/three.module.js';

const FACE_V = /* glsl */`
attribute vec2 face;
varying vec2 vF;
varying vec3 vN;
varying vec3 vW;
void main() {
  vF = face;
  vec4 wp = modelMatrix * vec4( position, 1.0 );
  vW = wp.xyz;
  vN = normalize( mat3( modelMatrix ) * normal );
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const FACE_F = /* glsl */`
precision highp float;
uniform vec3 uSkin, uShade, uInk, uIris, uIrisLo, uBrow, uMouth, uBlush, uLight;
uniform float uMouthS;
uniform float uBlink, uStyle, uBlushAmt, uAA;
varying vec2 vF;
varying vec3 vN;
varying vec3 vW;

float fill( float d, float aa ) { return smoothstep( aa, -aa, d ); }

void main() {
  float fx = vF.x, fy = vF.y;
  // el fondo de la cara se sombrea igual que la piel del cráneo: así no hay costura
  float nl = dot( normalize( vN ), normalize( uLight ) );
  float litSkin = smoothstep( 0.20, 0.27, nl );
  vec3 col = mix( uShade, uSkin, litSkin );
  bool blinkOn = uBlink > 0.72;

  if ( uStyle > 0.5 && uStyle < 1.5 ) {
    // ---- ojos cerrados de alegría: dos arcos
    vec2 qh = vec2( abs( fx ) - 0.360, fy - 0.020 );
    float arc = abs( length( qh / vec2( 1.0, 1.15 ) ) - 0.150 ) - 0.028;
    float m = fill( arc, uAA * 0.9 ) * smoothstep( -0.02, 0.04, qh.y );
    col = mix( col, uInk, m );
    // boca abierta
    float dm = length( vec2( fx / 0.115, ( fy + 0.345 ) / 0.090 ) ) - 1.0;
    col = mix( col, uMouth, fill( dm, uAA * 0.7 ) );
    float tongue = length( vec2( fx / 0.070, ( fy + 0.380 ) / 0.045 ) ) - 1.0;
    col = mix( col, vec3( 0.86, 0.42, 0.46 ), fill( tongue, uAA * 0.7 ) * fill( dm, uAA * 0.7 ) );
  } else {
    bool cyc = uStyle > 3.5;
    vec2 q = cyc
      ? vec2( fx, fy - 0.020 ) / vec2( 0.330, 0.390 )
      : vec2( abs( fx ) - 0.360, fy - 0.025 ) / vec2( 0.190, 0.235 );
    float qy = q.y;
    q.y = q.y / max( 0.10, 1.0 - 0.94 * uBlink );

    float lidTop = uStyle > 1.5 && uStyle < 2.5 ? 0.12 : ( uStyle > 2.5 && uStyle < 3.5 ? 0.40 : 1.35 );
    float openM = smoothstep( lidTop + 0.05, lidTop - 0.05, q.y );
    float dE = length( q );
    float white = fill( dE - 1.0, uAA ) * openM;
    col = mix( col, vec3( 0.985, 0.972, 0.952 ), white );

    // iris: más oscuro arriba, halo claro abajo
    vec2 qi = q - vec2( 0.0, -0.055 );
    float dI = length( qi / vec2( 0.600, 0.700 ) );
    vec3 icol = mix( uIris, uIrisLo, smoothstep( -0.55, 0.55, qi.y ) );
    icol = mix( icol, min( uIris * 1.5 + 0.10, vec3( 1.0 ) ), smoothstep( 0.62, 1.0, dI ) * 0.55 );
    col = mix( col, icol, fill( dI - 1.0, uAA ) * white );
    // pupila
    float dP = length( qi / vec2( 0.300, 0.380 ) );
    col = mix( col, vec3( 0.055, 0.045, 0.085 ), fill( dP - 1.0, uAA ) * white );
    // brillos fijos
    float h1 = fill( length( ( qi - vec2( -0.36, 0.50 ) ) / vec2( 0.245, 0.265 ) ) - 1.0, uAA );
    float h2 = fill( length( ( qi - vec2( 0.33, -0.44 ) ) / vec2( 0.140, 0.160 ) ) - 1.0, uAA );
    col = mix( col, vec3( 1.0 ), h1 * white );
    col = mix( col, vec3( 1.0 ), h2 * white * 0.85 );
    // pestaña
    float lash = fill( abs( dE - 1.07 ) - 0.115, uAA ) * smoothstep( -0.28, 0.04, q.y );
    col = mix( col, uInk, lash * 0.95 );
    // rabillo exterior
    float wing = fill( length( ( vec2( q.x - 0.92, q.y - 0.42 ) ) / vec2( 0.30, 0.13 ) ) - 1.0, uAA );
    col = mix( col, uInk, wing * 0.9 );
    // párpado: línea de cierre
    float lidLine = fill( abs( q.y - lidTop ) - 0.055, uAA ) * smoothstep( 1.20, 0.80, dE );
    col = mix( col, uInk, lidLine * ( blinkOn ? 1.0 : 0.55 ) * 0.9 );
    if ( blinkOn ) {
      float closed = fill( abs( qy - 0.0 ) - 0.06, uAA ) * smoothstep( 1.25, 0.9, dE );
      col = mix( col, uInk, closed * 0.9 );
    }

    // boca: 0 sonrisa, 1 recta, 2 sonrisa ancha con dientes, 3 'o', 4 ondulada
    if ( !cyc ) {
      float mm = 0.0;
      if ( uMouthS < 0.5 ) {
        float dm = abs( length( vec2( fx, ( fy + 0.300 ) * 1.25 ) ) - 0.115 ) - 0.024;
        mm = fill( dm, uAA * 0.7 ) * smoothstep( -0.295, -0.330, fy );
      } else if ( uMouthS < 1.5 ) {
        mm = fill( abs( fy + 0.300 ) - 0.020, uAA * 0.7 ) * smoothstep( 0.20, 0.15, abs( fx ) );
      } else if ( uMouthS < 2.5 ) {
        float arco = length( vec2( fx, ( fy + 0.190 ) * 1.05 ) ) - 0.200;
        mm = fill( max( abs( arco ) - 0.030, fy + 0.250 ), uAA * 0.7 );
        col = mix( col, vec3( 0.98, 0.96, 0.92 ), fill( max( abs( arco ) - 0.020, fy + 0.238 ), uAA * 0.7 ) * 0.0 );
      } else if ( uMouthS < 3.5 ) {
        mm = fill( length( vec2( fx, fy + 0.330 ) * vec2( 1.0, 0.85 ) ) - 0.058, uAA * 0.7 );
      } else {
        float dm = abs( fy + 0.300 + 0.028 * sin( fx * 34.0 ) ) - 0.016;
        mm = fill( dm, uAA * 0.7 ) * smoothstep( 0.19, 0.14, abs( fx ) );
      }
      col = mix( col, uMouth, mm );
    }
  }

  // cejas
  if ( uStyle < 3.5 ) {
    vec2 qb = vec2( abs( fx ) - 0.375, fy - 0.400 ) / vec2( 0.200, 0.036 );
    col = mix( col, uBrow, fill( length( qb ) - 1.0, uAA ) * 0.92 );
  }

  // rubor
  if ( uBlushAmt > 0.02 ) {
    float bl = 1.0 - smoothstep( 0.0, 0.185, length( vec2( abs( fx ) - 0.620, ( fy + 0.170 ) * 1.15 ) ) );
    col = mix( col, uBlush, bl * uBlushAmt );
  }

  gl_FragColor = vec4( col, 1.0 );
  #include <colorspace_fragment>
}`;

/**
 * Parche de cara pegado al cráneo, con la cara dibujada en el shader.
 * tab: perfil de la cabeza [[yUnit, rxUnit, rzUnit, czUnit], ...]
 */
export function makeFace(o) {
  const { headR, tab, style } = o;
  const A = 0.74, B0 = -0.64, B1 = 0.56, NA = 16, NB = 14;
  const prof = (yu) => {
    let i = 0;
    while (i < tab.length - 2 && tab[i + 1][0] < yu) i++;
    const a = tab[i], b = tab[i + 1];
    const t = Math.min(1, Math.max(0, (yu - a[0]) / ((b[0] - a[0]) || 1)));
    return {
      rx: a[1] + (b[1] - a[1]) * t,
      rz: a[2] + (b[2] - a[2]) * t,
      cz: (a[3] || 0) + ((b[3] || 0) - (a[3] || 0)) * t,
    };
  };
  const pos = [], face = [], idx = [];
  for (let i = 0; i <= NB; i++) {
    const b = B0 + (B1 - B0) * (i / NB);
    const yu = Math.sin(b);
    const p = prof(yu);
    for (let j = 0; j <= NA; j++) {
      const a = -A + 2 * A * (j / NA);
      pos.push(p.rx * headR * Math.sin(a) * 1.012, yu * headR * 1.002, (p.cz + p.rz * Math.cos(a)) * headR * 1.012);
      face.push(a, b);
    }
  }
  for (let i = 0; i < NB; i++) {
    for (let j = 0; j < NA; j++) {
      const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('face', new THREE.Float32BufferAttribute(face, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uSkin: { value: new THREE.Color(o.skin) },
      uShade: { value: new THREE.Color(o.shade || o.skin).multiplyScalar(0.52).lerp(new THREE.Color('#463a78'), 0.20) },
      uLight: { value: new THREE.Vector3(-3.2, 6.5, 5.2).normalize() },
      uInk: { value: new THREE.Color(o.ink) },
      uIris: { value: new THREE.Color(o.iris) },
      uIrisLo: { value: new THREE.Color(o.irisLo) },
      uBrow: { value: new THREE.Color(o.brow) },
      uMouth: { value: new THREE.Color(o.mouth) },
      uBlush: { value: new THREE.Color(o.blush) },
      uBlushAmt: { value: o.blushAmt || 0 },
      uStyle: { value: style },
      uMouthS: { value: o.mouthStyle || 0 },
      uBlink: { value: 0 },
      uAA: { value: 0.028 },
    },
    vertexShader: FACE_V,
    fragmentShader: FACE_F,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, mat };
}
