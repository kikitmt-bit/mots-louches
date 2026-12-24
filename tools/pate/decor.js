// Le décor du tir, dans le même style que les personnages : un nuage de fumée et l'étoile du « BOUM ! ».
const rien = "void peinture(int m,vec3 p,vec3 n,inout vec3 c,inout float bri,inout float met){}\nvoid verres(vec3 ro,vec3 rd,float t,inout vec3 k){}";
export const DECOR = {
  fumee: () => [`float map(vec3 p){float d=sph(p,vec3(0,0,0),.95);
    d=smin(d,sph(p,vec3(-.85,-.25,.1),.68),.05);d=smin(d,sph(p,vec3(.85,-.20,.1),.72),.05);d=smin(d,sph(p,vec3(-.45,.72,.1),.66),.05);d=smin(d,sph(p,vec3(.52,.66,.2),.62),.05);d=smin(d,sph(p,vec3(.25,-.72,.2),.64),.05);d=smin(d,sph(p,vec3(-.35,-.70,.3),.55),.05);d=smin(d,sph(p,vec3(.05,.1,.75),.55),.3);
    gm=0.;return (d+.05*(bruit(p*3.+4.)-.5))*.8;}\n${rien}`, [["#E9E2D6", 0.08]], [0, 0, 9, 1.75]],
  boum: () => [`float et(vec2 p,float k){float a=atan(p.y,p.x)/6.2832*13.,i=floor(a),x=abs(fract(a)-.5)*2.;float r=k*mix(1.28+.34*hash(vec3(i,2.,5.)),.98,pow(1.-x*0.-abs(1.-x)*0.-x,1.0)*1.);r=k*mix(.92,1.32+.40*hash(vec3(i,2.,5.)),1.-x);return (length(p*vec2(1.,1.28))-r)*.52;}
    float dalle(float a,float z,float th,float r){vec2 w=vec2(a+r,abs(z)-th+r);return length(max(w,0.))+min(max(w.x,w.y),0.)-r;}
    float map(vec3 p){float d=1e5;gm=0.;U(dalle(et(p.xy,1.22),p.z+.25,.14,.07),1.) U(dalle(et(p.xy,1.0),p.z-.05,.18,.10),0.) return d*.8;}\n${rien}`, [["#FFC72C", 0.35], ["#E5342B", 0.35]], [0, 0, 9, 2.22]],
};
