/** Hash and smooth value noise. */
export const NOISE = /* glsl */ `
float h(vec2 p) {
  p=fract(p*vec2(123.34,456.21));
  p+=dot(p,p+45.32);
  return fract(p.x*p.y);
}
float n(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);
}
`;

/** Five layers of noise, for clouds, hills and the moon. Needs NOISE before it. */
export const FBM = /* glsl */ `
float fb(vec2 p) {
  float a=.5,s=0.;
  for(int i=0;i<5;i++) {
    s+=a*n(p);
    p=mat2(1.6,1.2,-1.2,1.6)*p;
    a*=.5;
  }
  return s;
}
`;
