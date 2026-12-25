import { NOISE } from "./noise";

/**
 * The sky behind an opened career stop: three curtains of light over the sea, or a sunrise.
 * sd slides the view sideways along the coast. side is where the words are, from -1 (left) to 1
 * (right); low is 1 when they are below instead, on phones.
 */
export const AURORA_SHADER = /* glsl */ `
precision highp float;
varying vec2 v;
uniform vec2 R,m;
uniform float t,sd,aur,dawn,side,low,HZ;
uniform vec3 c1,c2,c3,zen,hor;
${NOISE}
vec3 sky(vec2 p,float A) {
  float y=max(p.y,0.);
  vec3 c=mix(hor,zen,smoothstep(0.,.5,y));
  for(int j=0;j<3;j++) {
    float i=float(j),x=p.x*(1.05+.3*i)+sd*5.3+i*4.7;
    x+=.05*sin(y*7.+t*.3+i*2.)+(n(vec2(x*1.6,t*.07+i*3.))-.5)*.5;
    float b=.10+.13*i+.30*(n(vec2(x*.85,t*.045+i*7.))-.5)+.10*(n(vec2(x*2.9+9.,t*.08))-.5),k=y-b;
    float ray=.30+.95*n(vec2(x*8.,t*.22+i*9.))*(.55+.75*n(vec2(x*31.,t*.35+i)));
    float I=smoothstep(-.02,.035,k)*exp(-max(k,0.)*(4.4-i*.7))*ray;
    vec3 q=mix(c1,c2,smoothstep(.0,.16,k));
    q=mix(q,c3,smoothstep(.14,.46,k));
    c+=q*I*(1.02-.2*i)*aur;
  }
  c+=c1*.20*exp(-y*8.)*aur;
  vec2 s=p-vec2(A*.24,.015-.16*(1.-dawn));
  float r=length(s*vec2(.8,1.));
  c+=dawn*(vec3(1.,.72,.42)*exp(-r*4.2)*1.05+vec3(1.,.93,.75)*smoothstep(.062,.058,length(s)));
  return c;
}
void main() {
  float A=R.x/R.y;
  vec2 p=vec2((v.x-.5)*A+m.x*.035,v.y-HZ);
  vec3 c;
  if(p.y>0.) {
    c=sky(p-vec2(0.,m.y*.02),A);
    float g=.010+.040*n(vec2(p.x*2.2+sd*9.,1.))*n(vec2(p.x*7.+2.+sd*28.64,3.));
    c=mix(c,mix(hor,zen,.75)*.42,smoothstep(1.5/R.y,-1.5/R.y,p.y-g));
  } else {
    float k=-p.y/HZ,z=1./(k*.92+.05);
    float w=n(vec2(p.x*z*2.4,z*5.+t*.5))*.6+n(vec2(p.x*z*6.,z*13.-t*.65))*.4-.5;
    c=sky(vec2(p.x+w*.10*(.3+k),-p.y*1.5+.03+w*.22*(.2+k)),A)*mix(.92,.34,k)*(.82+.6*w);
  }
  float dim=mix(smoothstep(.62,.40,v.x),smoothstep(.40,.60,v.x),side*.5+.5);
  dim=mix(dim,smoothstep(.72,.52,v.y),low);
  c*=mix(1.,mix(.36,.40,low),dim);
  c=1.-exp(-c*1.25);
  c*=1.-.35*pow(length((v-.5)*vec2(1.05,.95)),2.2);
  c+=(h(v*R+fract(t))-.5)*.022;
  gl_FragColor=vec4(c,1.);
}
`;
