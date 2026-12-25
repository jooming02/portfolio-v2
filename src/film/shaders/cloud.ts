import { FBM, NOISE } from "./noise";

/**
 * Soft shapes only, so it can be drawn small and enlarged: cloud cover, how each cloud is lit,
 * night haze and high streaky cloud, one in each colour channel.
 */
export const CLOUD_SHADER = /* glsl */ `
precision highp float;
varying vec2 v;
uniform vec2 L;
uniform float t,A;
${NOISE}${FBM}
void main() {
  vec2 p=vec2((v.x-.5)*A,v.y*.6);
  vec2 q=vec2(p.x*1.2/(p.y+.2),1.6/(p.y+.2))+vec2(t*.012,t*.004);
  float f=fb(q*1.15),f2=fb(q*1.15+normalize(L-p+1e-4)*.22);
  gl_FragColor=vec4(f,clamp((f-f2)*2.6+.42,0.,1.),fb(vec2(p.x*2.+p.y*2.6,p.y*3.-p.x)*1.6),fb(vec2(p.x*1.3-t*.008+p.y*.8,p.y*8.+p.x*1.7+4.)));
}
`;
