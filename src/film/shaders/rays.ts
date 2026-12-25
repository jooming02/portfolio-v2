import { NOISE } from "./noise";

/**
 * Light shafts: marches from every pixel towards the sun and counts how much of the way is open.
 * M is a black and white picture of everything that blocks the light. Also draws the lens flare and dust.
 */
export const RAYS_SHADER = /* glsl */ `
precision highp float;
varying vec2 v;
uniform sampler2D M;
uniform vec2 S;
uniform float A,t,k;
uniform vec3 sc;
${NOISE}
void main() {
  vec2 q=(v-S)*vec2(A,1.);
  float r=length(q),an=atan(q.y,q.x);
  vec2 st=(S-v)*.94/30.,u=v+st*h(v*917.+fract(t));
  float il=0.,w=1.;
  for(int i=0;i<30;i++) {
    vec2 e=(u-S)*vec2(A,1.);
    il+=exp(-dot(e,e)*34.)*(1.-texture2D(M,u).r)*w+exp(-length(e)*5.)*.20*(1.-texture2D(M,u).r)*w;
    w*=.985;
    u+=st;
  }
  il/=30.;
  float beams=.62+.75*n(vec2(an*9.+sin(t*.07)*2.,t*.10))*n(vec2(an*23.,t*.16+4.));
  vec3 c=sc*il*beams*2.5*exp(-r*.55);
  // lens: a soft streak and a few ghosts on the line through the middle of the frame
  float open=1.-texture2D(M,S).r;
  c+=sc*open*.20*exp(-abs(q.y)*70.)*exp(-abs(q.x)*2.4);
  vec2 ax=(vec2(.5)-S)*vec2(A,1.);
  for(int i=0;i<4;i++) {
    float f=float(i),z=i==0?.55:i==1?1.25:i==2?1.62:2.1,rd=i==0?.030:i==1?.075:i==2?.022:.13;
    float d=length(q-ax*z);
    vec3 tint=i==0?vec3(1.,.55,.3):i==1?vec3(.95,.45,.5):i==2?vec3(1.,.85,.5):vec3(.55,.5,.95);
    c+=tint*open*(i==3?.055:.085)*(smoothstep(rd,rd*.82,d)*.6+smoothstep(rd*1.02,rd*.94,d)*smoothstep(rd*.80,rd*.95,d)*.7);
  }
  // specks of light in the air
  for(int i=0;i<2;i++) {
    float s=i==0?5.:9.;
    vec2 g=v*vec2(A,1.)*s+vec2(t*(.05+.03*float(i)),-t*(.07+.04*float(i)));
    vec2 id=floor(g),o=vec2(h(id+3.1),h(id+7.7))*.6+.2;
    float rd=.05+.10*h(id+1.7),d=length(fract(g)-o);
    c+=sc*step(.62,h(id+9.3))*smoothstep(rd,rd*.7,d)*(.10+.30*exp(-r*2.6))*(.55+.45*sin(t*.9+h(id)*30.));
  }
  gl_FragColor=vec4(c*k,1.);
}
`;
