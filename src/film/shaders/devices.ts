import { HORIZON } from "../types";
import { NOISE } from "./noise";

export const SCREEN_VERTEX = /* glsl */ `
varying vec2 v;
varying vec3 n, e;
void main() {
  v = uv;
  vec4 q = modelViewMatrix * vec4(position, 1.);
  n = normalMatrix * normal;
  e = -q.xyz;
  gl_Position = projectionMatrix * q;
}
`;

/** A lit screen with rounded corners and a faint reflection. m wipes from picture a to b. */
export const SCREEN_SHADER = /* glsl */ `
uniform sampler2D a, b;
uniform float m, on, r;
uniform vec2 sz;
varying vec2 v;
varying vec3 n, e;
void main() {
  vec2 q = abs(v - .5) * sz - (sz * .5 - r);
  if (length(max(q, 0.)) > r) discard;
  float k = smoothstep(0., 1., clamp(m * 1.6 - v.x * .6, 0., 1.));
  vec3 c = mix(texture2D(a, v).rgb, texture2D(b, v).rgb, k) * on * .94;
  float f = pow(1. - abs(dot(normalize(n), normalize(e))), 3.);
  c += vec3(.30, .38, .6) * (f * .10 + .03 * smoothstep(.0, .5, v.x * .7 + v.y - .95));
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}
`;

/** Shows the mirrored devices below the horizon, bent and blurred by the waves. */
export const REFLECTION_SHADER = /* glsl */ `
uniform sampler2D m;
uniform float t, k, A;
varying vec2 v;
${NOISE}
void main() {
  float d = ${HORIZON.toFixed(1)} - v.y;
  if (d <= 0.) discard;
  float z = 1. / (d * 2.3 + .045), x = (v.x - .5) * A;
  float w = n(vec2(x * z * 2.6, z * 5. + t * .55)) * .6 + n(vec2(x * z * 6.5 + t * .4, z * 13. - t * .7)) * .4 - .5;
  vec4 c = vec4(0.);
  float s = 0.;
  for (int i = -3; i < 4; i++) {
    float g = 1. - abs(float(i)) * .2;
    c += texture2D(m, v + vec2(w * (.010 + d * .055), w * .045 + float(i) * (.0022 + d * .010))) * g;
    s += g;
  }
  c /= s;
  float f = smoothstep(0., .02, d) * mix(.62, .24, clamp(d * 2.6, 0., 1.)) * (.72 + .6 * w) * k;
  gl_FragColor = c * f;
  #include <colorspace_fragment>
}
`;
