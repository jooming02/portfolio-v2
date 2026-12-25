import { HORIZON } from "../types";
import { FBM, NOISE } from "./noise";

/**
 * The sky, sun, moon, stars, hills and sea, drawn at the screen's own resolution.
 * p is measured in stage heights from the horizon; L is the sun or moon; he is 1 on the first scene.
 */
export const SKY_SHADER = /* glsl */ `
precision highp float;
varying vec2 v;
uniform sampler2D K;
uniform vec2 R,L;
uniform float t,star,vis,he,xp;
uniform vec3 zen,mid,hor,sc,cl;
${NOISE}${FBM}
vec2 hills(float q,float a) {
  float v=smoothstep(.03,.40,abs(q+.136)),z=mix(.72,1.,smoothstep(.6,1.4,a));
  return he*z*vec2(.022+.135*fb(vec2(q*2.7+2.3,3.1))*(.34+.66*v)+.0016*n(vec2(q*260.,2.)),.002+.21*fb(vec2(q*1.9+8.2,5.7))*smoothstep(.13,.52,abs(q+.02))+.003*n(vec2(q*190.,7.)));
}
// the moon: seas, bright highlands and craters lit from the upper left
vec3 luna(vec2 m) {
  float z=sqrt(max(0.,1.-dot(m,m)));
  vec2 u=m/(1.+z*.5)*1.5;
  float sea=smoothstep(.44,.62,fb(u*1.55+vec2(4.3,1.7)))*.9,cr=0.;
  for(int i=0;i<3;i++) {
    float s=i==0?3.6:i==1?7.5:15.;
    vec2 q=u*s+s*1.7,id=floor(q),o=(vec2(h(id+1.3),h(id+2.7))-.5)*.45;
    float a=h(id+5.1),rad=.10+.22*a*a;
    vec2 d=(fract(q)-.5-o)/rad;
    float l=length(d),on=step(.42,h(id+8.6));
    float bowl=smoothstep(1.,.7,l),rim=smoothstep(1.4,1.02,l)*smoothstep(.7,1.,l);
    cr+=on*(rim*.13+bowl*dot(d,vec2(.76,-.65))*.13-bowl*.05);
  }
  vec3 c=mix(vec3(.96,.95,.91),vec3(.52,.55,.62),sea);
  c*=.80+.36*fb(u*8.+9.);
  return (c+cr*(1.-sea*.5))*(.50+.50*pow(z,.5));
}
vec3 g(float e) {
  vec3 c=mix(hor,mid,smoothstep(0.,.34,e));
  return mix(c,zen,smoothstep(.2,.95,e));
}
void main() {
  float A=R.x/R.y;
  vec2 p=vec2((v.x-.5)*A,v.y-${HORIZON.toFixed(2)});
  vec3 c;
  if(p.y>0.) {
    float e=p.y/.6;
    c=g(e);
    vec2 d=p-L;
    float r=length(d);
    vec4 k=texture2D(K,vec2(v.x,p.y/.6));
    float f=k.r;
    float cov=smoothstep(.44,.8,f)*smoothstep(.02,.16,p.y)*.9;
    float lit=k.g*exp(-r*.9);
    vec2 sg=p*95.;
    vec2 id=floor(sg);
    float hs=h(id);
    vec2 o=vec2(h(id+3.),h(id+7.))-.5;
    float s=smoothstep(.1,.0,length(fract(sg)-.5-o*.7))*step(.93,hs)*(.55+.45*sin(t*1.7+hs*90.));
    c+=vec3(1.,.95,.85)*s*star*1.3*(1.-cov);
    c+=vec3(.25,.3,.55)*star*.16*k.b*smoothstep(0.,.4,p.y);
    float rr=mix(.057,.042,star);
    float px=1.1/R.y,disc=smoothstep(rr+px,rr-px,r)*vis;
    if(disc>0.) {
      vec3 mo=vec3(1.);
      if(star>.01)mo=luna(d/rr);
      c=mix(c,mix(mix(vec3(1.,.90,.66),vec3(1.,.985,.92),smoothstep(rr,rr*.45,r)),mo,star),disc);
    }
    c+=sc*(exp(-r*6.5)*.5+exp(-r*2.4)*.2)*vis*(1.-star*.6)*(1.-disc*star*.88);
    c=mix(c,mix(cl,sc*1.02+hor*.12,lit),cov*(1.-star*.45)*(1.-disc*.55));
    if(he>.01) {
      c=mix(c,sc*1.04+vec3(.04,.02,.03),smoothstep(.46,.80,k.a)*smoothstep(.10,.34,p.y)*(.30+.45*exp(-r*1.6))*he*(1.-disc));
      c+=sc*pow(k.g*exp(-r*.9)*1.25,3.)*cov*1.15*he*(1.-disc);
      if(p.y<.27) {
        vec2 hl=hills(p.x/A,A);
        float hz=exp(-p.y*26.);
        vec3 far=mix(mix(hor,zen,.46)*.93+sc*.34*exp(-r*3.4),hor*1.02,hz*.42),near=mix(mix(cl,zen,.55)*.74+sc*.20*exp(-r*3.),hor*.86,hz*.30);
        c=mix(c,far,smoothstep(px,-px,p.y-hl.x));
        c=mix(c,near,smoothstep(px,-px,p.y-hl.y));
      }
    }
    float ridge=.018+.05*fb(vec2(p.x*2.2+4.,1.))*smoothstep(.15,.8,abs(p.x+.08))+.004*n(vec2(p.x*60.,2.));
    c=mix(c,mix(hor,zen,.62)*.8,smoothstep(px,-px,p.y-ridge*.9));
  } else {
    float k=-p.y/${HORIZON.toFixed(2)};
    float z=1./(k*.92+.045);
    float w=n(vec2(p.x*z*2.6,z*5.+t*.55))*.6+n(vec2(p.x*z*6.5+t*.4,z*13.-t*.7))*.4-.5;
    float e=clamp(k*.62+w*.34*(.25+k),0.,1.);
    c=g(e)*mix(.86,.42,k);
    c=mix(c,cl*.7,.2*k);
    float sx=abs(p.x-L.x+w*.14*(.3+k));
    float wd=.045+k*.26;
    float gl=smoothstep(wd,0.,sx);
    float sp=smoothstep(.46,.78,n(vec2(p.x*z*8.+t*.5,z*22.+t*1.3))+.34*(1.-k)-.06);
    float on=vis*smoothstep(-.12,.05,L.y);
    if(he>.01) {
      vec2 hl=hills(p.x/A,A);
      float my=-p.y*.95+w*.035;
      c=mix(c,mix(cl,zen,.5)*.72,.42*smoothstep(.012,-.012,my-max(hl.x*.75,hl.y)));
    }
    c+=sc*gl*(sp*.95+.16)*on*mix(1.,.55,star);
    c+=sc*he*.38*step(.988,h(floor(vec2(p.x*z*26.,z*44.-t*.9))))*smoothstep(.10,.5,k)*exp(-abs(p.x-L.x)*2.2)*(.5+.5*sin(t*5.+p.x*90.));
    c+=sc*.05*exp(-k*9.)*on;
  }
  c*=1.-.42*pow(length((v-.5)*vec2(1.05,.95)),2.4);
  c*=xp;
  c+=(h(v*R+t)-.5)*.02;
  gl_FragColor=vec4(c,1.);
}
`;
