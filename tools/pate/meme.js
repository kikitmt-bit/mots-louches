export const CAM = [0, -0.05, 9, 2.42];
// Mémé Tromblon. etat : "vise" | "dort" | "oeil" | "gronde"
const M = { peau: 0, cheveux: 1, oeil: 2, monture: 3, gilet: 4, col: 5, perle: 6, acier: 7, laiton: 8, bois: 9, noir: 10, sourcil: 11, rouge: 12, jaune: 13, bouton: 14, rose: 15, bleu: 16, silex: 17 };
export const MATS = [["#EDB694", 0.22], ["#D9D4E2", 0.3], ["#FFFFFF", 0.9], ["#3A2350", 0.7], ["#1F9C93", 0.1], ["#FFF6E6", 0.12], ["#FFF9EE", 0.9], ["#5F6880", 0.6, 0.72], ["#F2B233", 0.7, 0.72], ["#B8652A", 0.55], ["#0E0A12", 0.3], ["#B9B4C4", 0.15], ["#E5342B", 0.6], ["#FFC72C", 0.6], ["#FFC72C", 0.6], ["#F28CB1", 0.5], ["#7CC6F2", 0.5], ["#D9CDB4", 0.35]];
export function meme(etat = "vise") {
  const v = etat === "vise", id = (n) => M[n] + ".";
  // ouverture des paupières (gauche et droite de l'image), inclinaison, regard
  const E = { vise: [0.62, -1.05], dort: [-1.05, -1.05], oeil: [-1.05, 0.18], gronde: [0.22, 0.22] }[etat];
  const sourc = { vise: [0.46, 0.70, 0.34, 0.50], dort: [0.60, 0.56, 0.60, 0.56], oeil: [0.52, 0.52, 0.60, 0.72], gronde: [0.36, 0.60, 0.36, 0.60] }[etat];
  const f = (x) => x.toFixed(4);
  return [`
const vec3 GB=vec3(-.60,-.70,.80),GM=vec3(.34,-1.13,2.85);
const float TILT=${v ? "-.13" : etat === "dort" ? ".16" : "0."};
vec3 tete(vec3 p){vec3 q=p-vec3(${v ? "-.02,.34,0." : etat === "dort" ? ".05,.10,.06" : "0.,.17,0."});q.xy=rot(TILT)*q.xy;return q;}
vec3 fusil(vec3 p){vec3 a=normalize(GM-GB),r=normalize(cross(vec3(0,1,0),a)),u=cross(a,r);p-=GB;return vec3(dot(p,r),dot(p,u),dot(p,a));}
float oeilp(vec3 q,float s,float ouv,out float blanc){ // paupières (peau) et globe
  vec3 e=q-vec3(s*.37,.13,.74);float R=.235;blanc=length(e)-R;
  float coque=abs(length(e)-(R+.018))-.026;
  vec3 N=normalize(vec3(s*${etat === "gronde" ? "-.30" : v ? "-.12" : ".10"},1.,.10));
  float hautp=smax(coque,ouv*R*.95-dot(e,N),.03),basp=smax(coque,dot(e,normalize(vec3(0.,1.,-.1)))-(ouv<-.5?-1.02*R*.55:-R*.62),.03);
  return min(hautp,basp);}
float map(vec3 p){
  float d=1e5;gm=0.;
  vec3 q=tete(p),s=vec3(abs(q.x),q.yz);
  // ---- tête
  if(length(q-vec3(0,.3,0))<2.6){
    float f=ell(q,vec3(0,.08,0),vec3(.93,1.04,.90));
    f=smin(f,ell(s,vec3(.44,-.46,.30),vec3(.45,.42,.46)),.24);
    f=smin(f,ell(q,vec3(0,-.80,.42),vec3(.33,.25,.32)),.16);
    f=smin(f,ell(s,vec3(.52,-.16,.60),vec3(.27,.22,.24)),.16);
    f=smax(f,-ell(s,vec3(.37,.13,1.04),vec3(.30,.26,.30)),.16);
    float n=cone(q,vec3(0,.22,.86),vec3(0,-.14,1.20),.095,.165);n=smin(n,sph(q,vec3(0,-.20,1.22),.175),.10);n=smin(n,ell(s,vec3(.15,-.22,1.08),vec3(.11,.10,.13)),.07);
    f=smin(f,n,.09);
    f=smax(f,-ell(s,vec3(.085,-.335,1.17),vec3(.045,.05,.07)),.03); // narines
    f=smax(f,-cap(s,vec3(.27,-.20,1.04),vec3(.47,-.58,.92),.026),.085); f=smax(f,-cap(s,vec3(.33,-.66,.92),vec3(.30,-.84,.80),.012),.06); // plis du sourire
    f=smax(f,-cap(q+vec3(0,.05*q.x*q.x,0),vec3(-.34,.66,.86),vec3(.34,.66,.86),.012),.05);f=smax(f,-cap(q+vec3(0,.05*q.x*q.x,0),vec3(-.26,.79,.78),vec3(.26,.79,.78),.012),.05); // front
    f=smin(f,ell(s,vec3(.94,-.02,-.05),vec3(.13,.25,.15)),.05);f=smax(f,-ell(s,vec3(1.03,-.0,.06),vec3(.06,.14,.10)),.05);
    f=smax(f,-cap(s,vec3(.70,.10,.78),vec3(.84,.17,.60),.008),.045);f=smax(f,-cap(s,vec3(.70,.02,.78),vec3(.85,.00,.60),.008),.045); // pattes d'oie
    f=smax(f,-cap(s,vec3(.20,-.05,1.02),vec3(.54,-.14,.93),.014),.06); f=smax(f,-cap(s,vec3(.66,-.30,.84),vec3(.74,-.52,.68),.010),.06); // cernes, joues
    // bouche
    ${etat === "dort" ? "f=smax(f,-ell(q,vec3(.02,-.56,1.0),vec3(.13,.15,.24)),.05);" : "f=smin(f,ell(q,vec3(0,-.50,.90),vec3(.20,.055,.10)),.05);f=smin(f,ell(q,vec3(0,-.60,.89),vec3(.17,.06,.10)),.05);f=smax(f,-cap(q,vec3(-.21,-.585,1.0),vec3(0.,-.55,1.02),.010),.03);f=smax(f,-cap(q,vec3(.21,-.585,1.0),vec3(0.,-.55,1.02),.010),.03);"}
    f=smin(f,cap(q,vec3(0,-.6,-.1),vec3(0,-1.7,-.15),.44)+.010*sin(q.y*34.+cos(q.x*5.)),.12);
    U(f,${id("peau")})
    float b1,b2;float p1=oeilp(q,-1.,${f(E[0])},b1),p2=oeilp(q,1.,${f(E[1])},b2);
    U(min(b1,b2),${id("oeil")}) U(min(p1,p2),${id("peau")})
    ${[[-1, E[0]], [1, E[1]]].filter(([, o]) => o < -0.5).map(([c]) => `{vec3 e=q-vec3(${c}.*.37,.0,1.0);float w=cap(vec3(e.x,e.y-.55*e.x*e.x+.03,e.z+1.1*e.x*e.x),vec3(-.19,0,0),vec3(.19,0,0),.017);U(w,${id("noir")})}`).join("")}
    // sourcils
    float so=min(cone(q,vec3(-.13,${f(sourc[0])},1.01),vec3(-.62,${f(sourc[1])},.80),.092,.040),cone(q,vec3(.13,${f(sourc[2])},1.01),vec3(.62,${f(sourc[3])},.80),.092,.040));
    so+=.006*sin(q.x*62.-q.y*30.*sign(q.x))+.012*(bruit(q*vec3(26.,9.,9.))-.5);U(so*.8,${id("sourcil")})
    // cheveux
    float a=atan(q.x,q.z+.25),h=ell(q,vec3(0,.20,-.12),vec3(1.03,1.06,1.0));
    h=smin(h,ell(s,vec3(.82,.42,.10),vec3(.24,.40,.36)),.15);
    h=smax(h,-ell(q,vec3(0,-.36,.95),vec3(.80,1.13,.92)),.06);
    h=smax(h,-cap(q,vec3(0,.75,1.1),vec3(0,1.4,.2),.004),.07);
    h+=.013*sin(a*44.+q.y*5.*sign(q.x))+.006*sin(a*97.);
    U(h*.8,${id("cheveux")})
    vec3 c=q-vec3(0,1.40,-.12);float th=atan(c.x,c.z),bu=length(c*vec3(1.,1.08,1.))-.46;bu+=.022*sin(th*3.+c.y*17.)+.007*sin(th*9.+c.y*50.);
    float tr=length(vec2(length(c.xz)-.37,c.y+.36))-.115;tr+=.022*sin(th*13.+atan(c.y+.36,length(c.xz)-.37)*1.);U(min(bu,tr)*.75,${id("cheveux")})
    ${etat === "vise" || etat === "gronde" || etat === "oeil" || etat === "dort" ? `
    U(cap(q,vec3(-.86,1.10,.18),vec3(.70,1.86,-.32),.032),${id("rouge")}) U(sph(q,vec3(.74,1.88,-.33),.092),${id("rouge")})
    U(cap(q,vec3(.86,1.10,.18),vec3(-.70,1.86,-.32),.032),${id("jaune")}) U(sph(q,vec3(-.74,1.88,-.33),.092),${id("jaune")})` : ""}
    ${v ? "" : `{vec3 r=vec3(abs(q.x),q.y,q.z);vec3 k0=vec3(.36,.98,.52),k1=vec3(.76,.72,.42);float r1=min(cyl(r,k0-vec3(.17,-.05,.0),k0+vec3(.17,-.08,0),.115,.03),cyl(r,k1-vec3(.09,-.13,0),k1+vec3(.09,-.17,0),.115,.03));r1+=.010*sin(r.x*60.);U(r1*.8,q.x*(q.y-.86)>0.?${id("rose")}:${id("bleu")})}`}
    // lunettes
    float lu=min(torz(vec3(s.x,s.y,s.z+.10*(s.x-.38)),vec3(.385,.12,1.10),.315,.036),cap(vec3(q.x,q.y+.5*q.x*q.x,q.z),vec3(-.075,.20,1.13),vec3(.075,.20,1.13),.032));
    lu=min(lu,cap(s,vec3(.70,.17,1.05),vec3(.99,.14,.02),.030));U(lu,${id("monture")})
    // boucles d'oreilles
    U(sph(s,vec3(.97,-.32,.0),.085),${id("perle")})
    U(sph(q,vec3(.50,-.50,.83),.032),${id("noir")})
  } else d=min(d,length(q-vec3(0,.3,0))-2.3);
  // ---- buste
  float co=ell(p,vec3(0,-2.75,-.15),vec3(1.62,1.42,.86));co=smin(co,ell(vec3(abs(p.x),p.yz),vec3(1.02,-2.05,-.1),vec3(.62,.55,.56)),.25);
  float mc=fract(p.x*10.5+.5)-.5,maille=.0085*cos(6.2832*(p.y*9.5+abs(mc)*1.2))-.008*cos(6.2832*mc);
  ${v ? `
  float ma=smin(cone(p,vec3(-1.20,-1.85,0.),vec3(-1.62,-1.92,.95),.44,.34),cone(p,vec3(-1.62,-1.92,.95),vec3(-.86,-1.16,.72),.34,.25),.10);
  float mb=smin(cone(p,vec3(1.20,-1.90,0.),vec3(1.55,-2.10,1.05),.44,.34),cone(p,vec3(1.55,-2.10,1.05),vec3(.06,-1.42,1.42),.33,.25),.10);
  co=smin(co,min(ma,mb),.12);` : ""}
  U((co+maille)*.8,${id("gilet")})
  float cl=ell(p,vec3(0,-1.36,.02),vec3(.80,.24,.74));cl=smax(cl,-ell(p,vec3(0,-1.10,.05),vec3(.58,.36,.56)),.04);cl+=.012*sin(atan(p.x,p.z)*30.);U(cl*.7,${id("col")})
  {float a=atan(p.x,p.z-.05);float k=6.2832/24.,i=floor(a/k);for(int j=0;j<2;j++){float w=(i+float(j))*k;vec3 b=vec3(sin(w)*.70,-1.37-.24*cos(w),.06+cos(w)*.78);U(length(p-b)-.088,${id("perle")})}}
  ${v ? "" : `{float y=p.y+2.05;float i=clamp(floor(y/-.33+.5),0.,1.);U(ell(p,vec3(0,-2.05-.33*i,.70+.05*i),vec3(.085,.085,.05)),${id("bouton")})}`}
  ${v ? `
  // ---- le tromblon
  vec3 g=fusil(p);float L=length(GM-GB),t=g.z,rr=length(g.xy);
  if(length(p-(GB+GM)*.5)<2.1){
    float ev=smoothstep(L-1.05,L,t);float R=.165-.02*clamp(t/L,0.,1.)+.40*ev*ev;
    float ca=max(rr-R,max(t-L,-t-.12))*.62;
    float ri=.10+.40*pow(smoothstep(L-.98,L+.02,t),1.7);ca=smax(ca,-max(rr-ri,-(t-.4))*.7,.02);
    U(ca,${id("acier")})
    U(length(vec2(rr-.545,(t-L)*.8))-.058,${id("acier")}) U(length(vec2(rr-.60,t-L+.02))-.022,${id("laiton")})
    U(max(abs(rr-(R+.012))-.018,abs(t-(L-.70))-.035)*.7,${id("laiton")})
    U(max(abs(rr-(R+.012))-.02,abs(t-.62)-.045)*.7,${id("laiton")})
    U(cyl(g,vec3(0,0,-.16),vec3(0,0,.03),.185,.03),${id("laiton")})
    // bois : fût, poignée, crosse
    float fu=ell(vec3(g.x,g.y,t),vec3(0,-.10,.55),vec3(.285,.23,1.14));fu=smin(fu,cone(g,vec3(0,-.10,-.05),vec3(0,-.30,-.62),.17,.15),.12);fu=smin(fu,ell(g,vec3(0,-.52,-1.05),vec3(.17,.36,.42)),.18);
    fu=smax(fu,-(rr-(ri+.03)),.01);fu=max(fu,t-(L-.46));U(fu,${id("bois")})
    {vec3 g0=g;g=vec3(g.x+.02,g.y-.02,g.z)/1.32;float dg=d;d=1e5;float gg=gm;
    // platine à silex : plaque, chien avec sa pierre, batterie
    U(boite(g,vec3(-.195,-.02,.10),vec3(.035,.085,.34),.03),${id("acier")})
    U(cone(g,vec3(-.22,.0,-.10),vec3(-.17,.27,-.16),.075,.060),${id("acier")})
    U(min(boite(g,vec3(-.15,.30,-.05),vec3(.080,.028,.12),.02),boite(g,vec3(-.15,.425,-.07),vec3(.080,.026,.10),.02)),${id("acier")})
    U(boite(g,vec3(-.15,.362,.0),vec3(.058,.036,.135),.012),${id("silex")})
    U(min(cap(g,vec3(-.15,.43,-.08),vec3(-.15,.49,-.08),.026),torz(g,vec3(-.15,.545,-.08),.042,.018)),${id("laiton")})
    U(sph(g,vec3(-.235,.02,-.10),.05),${id("laiton")})
    float ba=boite(vec3(g.x,g.y,g.z-.25*(g.y-.2)),vec3(-.13,.21,.27),vec3(.085,.11,.026),.02);U(ba,${id("laiton")}) U(cap(g,vec3(-.17,.09,.10),vec3(-.13,.10,.34),.045),${id("acier")})
        d*=1.32;if(dg<d){d=dg;gm=gg;}g=g0;}
  } else d=min(d,length(p-(GB+GM)*.5)-1.8);
  // ---- les mains
  {vec3 h=g;float t0=.80;float pa=ell(h,vec3(.12,-.36,t0),vec3(.29,.19,.31));
   for(int i=0;i<4;i++){float z=t0+.26-.165*float(i);vec3 A=vec3(.17,-.38,z),B=vec3(-.25,-.29,z+.01),C=vec3(-.215,.05,z-.01);pa=smin(pa,cap(h,A,B,.090),.05);pa=smin(pa,cone(h,B,C,.090,.076),.03);U(ell(h,C+vec3(-.052,.022,0.),vec3(.036,.062,.050)),${id("rouge")})}
   pa=smin(pa,cone(h,vec3(.27,-.30,t0-.02),vec3(.235,.13,t0+.10),.12,.085),.08);
   U(pa,${id("peau")})}
  {vec3 h=g;float pa=ell(h,vec3(-.17,-.32,-.36),vec3(.16,.21,.22));
   for(int i=0;i<3;i++){float y=-.20-.125*float(i);float z=-.22-.05*float(i);vec3 A=vec3(-.20,y,z-.12),B=vec3(-.22,y,z+.12),C=vec3(.06,y-.02,z+.17);pa=smin(pa,cap(h,A,B,.075),.05);pa=smin(pa,cap(h,B,C,.070),.03);}
   pa=smin(pa,cone(h,vec3(-.16,-.14,-.38),vec3(.10,.10,-.30),.085,.07),.06);
   U(pa,${id("peau")})}
  ` : ""}
  return d;}
void peinture(int m,vec3 p,vec3 n,inout vec3 c,inout float bri,inout float met){
  vec3 q=tete(p),s=vec3(abs(q.x),q.yz);
  if(m==${M.peau}&&p.z>-.5&&length(q)<1.7){
    c=mix(c,vec3(.86,.26,.20),.55*smoothstep(.34,.05,length((s-vec3(.56,-.20,.86))*vec3(1.,1.2,.6))));
    c=mix(c,vec3(.84,.30,.22),.38*smoothstep(.24,.04,length(q-vec3(0,-.20,1.34))));
    vec2 b=vec2(abs(q.x),q.y+.555);float l=length(b/vec2(.215-.0*b.x,.085+.02*cos(b.x*16.)))-1.;
    ${etat === "dort" ? "l=length((q.xy-vec2(.02,-.56))/vec2(.19,.20))-1.;" : ""}
    if(q.z>.6){c=mix(c,vec3(.62,.03,.05),smoothstep(.10,-.05,l));bri=mix(bri,.7,smoothstep(.1,-.05,l));}
    ${etat === "dort" ? "if(q.z>.5&&length((q.xy-vec2(.02,-.56))/vec2(.115,.135))<1.)c=vec3(.10,.01,.02);" : ""}
    c=mix(c,vec3(.55,.30,.40),.30*smoothstep(.30,.16,length((s-vec3(.37,.20,.95))*vec3(1.,1.4,.5)))); // paupières fardées
  }
  if(m==${M.oeil}){float sg=sign(q.x);vec3 e=normalize(q-vec3(sg*.37,.13,.74));vec3 g=normalize(vec3(${v ? ".02,-.05,1." : etat === "oeil" ? "-.25,-.12,1." : "0.,-.06,1."}));float a=acos(clamp(dot(e,g),-1.,1.));
    float ir=${v ? ".40" : ".44"};c=mix(c,mix(vec3(.05,.30,.36),vec3(.10,.52,.55),smoothstep(.15,.40,a)),smoothstep(ir+.02,ir-.02,a));c=mix(c,vec3(.01,.02,.03),smoothstep(ir+.03,ir,a)*smoothstep(ir-.07,ir-.03,a));c=mix(c,vec3(.003),smoothstep(${v ? ".19,.17" : ".25,.23"},a));
    vec3 k=normalize(g+vec3(-.17,.20,0.));c=mix(c,vec3(1.6),smoothstep(.12,.09,acos(clamp(dot(e,k),-1.,1.))));}
  if(m==${M.gilet}){c=mix(c,c*.55,.5*smoothstep(.02,.0,abs(p.x)-.012)*step(.3,p.z)*step(p.y,-1.5));}
  ${v ? `if(m==${M.acier}){vec3 g=fusil(p);float L=length(GM-GB),rr=length(g.xy);float ri=.10+.40*pow(smoothstep(L-.98,L+.02,g.z),1.7);if(rr<ri+.018&&g.z>.35&&g.z<L-.004){float k=smoothstep(L-.90,L,g.z);met=.5;c=mix(vec3(.0),vec3(.20,.21,.28),smoothstep(.12,1.,k));bri=.3;}}
  if(m==${M.bois}){vec3 g=fusil(p);float w=sin(g.z*7.+2.5*bruit(vec3(g.xy*9.,g.z*2.))*3.);c=mix(c,c*.62,.55*smoothstep(.1,.9,w));}` : ""}
}
void verres(vec3 ro,vec3 rd,float t,inout vec3 k){
  for(int i=0;i<2;i++){float sg=i==0?-1.:1.;
    vec3 a=tete(ro),b=tete(ro+rd)-a;float u=(1.10-a.z)/b.z;if(u>t)continue;vec3 h=a+b*u-vec3(sg*.385,.12,1.10);float r=length(h.xy);if(r>.30)continue;
    k=mix(k,vec3(.86,.93,1.),.07);float br=smoothstep(.03,.0,abs(h.x+h.y*.75+.13)-.055)+.7*smoothstep(.02,.0,abs(h.x+h.y*.75-.02)-.018);k=mix(k,vec3(1.),.30*br*smoothstep(.30,.24,r));}
}`, MATS];
}
