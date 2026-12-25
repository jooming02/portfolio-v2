/**
 * Relights the photo: a depth map gives it parallax and lets the sun catch its edges.
 */
export const PORTRAIT_SHADER = /* glsl */ `
precision highp float;
varying vec2 v;
uniform sampler2D I,D;
uniform vec2 m,s;
uniform vec3 am,sc;
uniform float lamp,on;
void main() {
  vec2 u=v;
  float d=texture2D(D,u).r;
  u+=m*(d-.62)*.03;
  vec4 c=texture2D(I,u);
  if(c.a<.01) {
    gl_FragColor=vec4(0);
    return;
  }
  d=texture2D(D,u).r;
  float e=.012;
  vec2 gr=vec2(texture2D(D,u+vec2(e,0.)).r-texture2D(D,u-vec2(e,0.)).r,texture2D(D,u+vec2(0.,e)).r-texture2D(D,u-vec2(0.,e)).r);
  vec2 dir=normalize(s+1e-4);
  float side=clamp(-dot(gr,dir)*3.5,0.,1.);
  float rim=0.;
  for(int i=1;i<5;i++)rim+=1.-texture2D(I,u+dir*float(i)*.0045).a;
  rim=pow(rim*.25,1.3);
  vec3 b=c.rgb/c.a;
  b=pow(b,vec3(1.06));
  vec3 o=b*am;
  o+=b*sc*side*.55*on+sc*rim*(.35+b*.9)*on;
  o+=b*vec3(1.,.6,.28)*lamp*.35*smoothstep(1.,.1,u.y);
  o*=mix(.62,1.,smoothstep(-.02,.34,u.y));
  gl_FragColor=vec4(o*c.a,c.a);
}
`;
