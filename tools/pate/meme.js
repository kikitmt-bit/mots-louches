export const CAM = [0, -0.05, 9, 2.42], CAM_ARME = [0, -0.40, 9, 2.74];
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
const vec3 GO=vec3(.06,-1.50,1.32);const float GA=.21;
const float TILT=${v ? "-.13" : etat === "dort" ? ".16" : "0."};
vec3 tete(vec3 p){vec3 q=p-vec3(${v ? "-.02,.13,.04" : etat === "dort" ? ".05,.10,.06" : "0.,.17,0."});q.xy=rot(TILT)*q.xy;return q;}
vec3 fusil(vec3 p){p-=GO;float c=cos(GA),n=sin(GA);return vec3(c*p.x+n*p.y,-n*p.x+c*p.y,p.z);} // x le long du canon, y vers le haut, z vers nous
float ext(float d2,float z,float h,float r){vec2 w=vec2(d2+r,abs(z)-h+r);return min(max(w.x,w.y),0.)+length(max(w,vec2(0.)))-r;}
float c2(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
float poignet(vec3 p,vec3 a,vec3 b){vec3 n=normalize(b-a),u=normalize(cross(n,vec3(0,0,1))),v=cross(n,u);return cyl(p,a,b,.285,.085)+.016*cos(atan(dot(p-a,u),dot(p-a,v))*18.);}
float doigt(vec3 h,vec3 A,vec3 B,vec3 C,vec3 D,float r){return smin(smin(cap(h,A,B,r),cone(h,B,C,r,r*.96),.03),cone(h,C,D,r*.96,r*.86),.03);}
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
  } else d=min(d,length(q-vec3(0,.3,0))-1.95);
  // ---- buste
  float co=ell(p,vec3(0,-2.75,-.15),vec3(1.62,1.42,.86));co=smin(co,ell(vec3(abs(p.x),p.yz),vec3(1.02,-2.05,-.1),vec3(.62,.55,.56)),.25);
  float mc=fract(p.x*10.5+.5)-.5,maille=.0085*cos(6.2832*(p.y*9.5+abs(mc)*1.2))-.008*cos(6.2832*mc);
  ${v ? `
  float ma=smin(cone(p,vec3(-1.22,-1.90,0.),vec3(-2.00,-2.35,.42),.44,.36),cone(p,vec3(-2.00,-2.35,.42),vec3(-1.22,-1.83,.86),.36,.23),.12);
  float mb=smin(cone(p,vec3(1.22,-1.95,0.),vec3(1.95,-2.75,.40),.44,.37),cone(p,vec3(1.95,-2.75,.40),vec3(1.02,-1.95,.92),.37,.23),.12);
  co=smin(co,min(ma,mb),.12);` : ""}
  U((co+maille)*.8,${id("gilet")})
  float cl=ell(p,vec3(0,-1.36,.02),vec3(.80,.24,.74));cl=smax(cl,-ell(p,vec3(0,-1.10,.05),vec3(.58,.36,.56)),.04);cl+=.012*sin(atan(p.x,p.z)*30.);U(cl*.7,${id("col")})
  {float a=atan(p.x,p.z-.05);float k=6.2832/24.,i=floor(a/k);for(int j=0;j<2;j++){float w=(i+float(j))*k;vec3 b=vec3(sin(w)*.70,-1.37-.24*cos(w),.06+cos(w)*.78);U(length(p-b)-.088,${id("perle")})}}
  ${v ? "" : `{float y=p.y+2.05;float i=clamp(floor(y/-.33+.5),0.,1.);U(ell(p,vec3(0,-2.05-.33*i,.70+.05*i),vec3(.085,.085,.05)),${id("bouton")})}`}
  ${v ? `
  // ---- le tromblon, de profil
  vec3 g=fusil(p);
  if(length(g*vec3(1.,1.35,1.2))<2.75){
    float t=g.x,ev=smoothstep(.70,1.86,t),R=.180-.030*clamp((t+.45)/1.2,0.,1.)+.40*pow(ev,1.7);
    vec2 w=vec2(g.y-.05,g.z);float rr=length(w),oc=max(max(abs(w.x),abs(w.y)),(abs(w.x)+abs(w.y))*.7071);
    float ca=max(mix(oc,rr,smoothstep(.10,.16,t))-R,max(t-1.88,-t-.48));ca=smax(ca,-max(rr-R+.07,1.3-t),.02);U(ca*.62,${id("acier")})
    U(length(vec2(rr-.565,t-1.87))-.062,${id("laiton")})
    U(max(abs(rr-R)-.030,abs(t-.13)-.035)*.7,${id("laiton")}) U(max(abs(rr-R)-.026,abs(t-1.10)-.030)*.6,${id("laiton")}) U(max(abs(rr-R)-.022,abs(t-1.20)-.014)*.6,${id("laiton")})
    // bois : crosse, poignée, fût
    vec2 k=g.xy;
    float cr=c2(k,vec2(-.30,-.10),vec2(-1.02,-.19),.170,.135);cr=smin(cr,c2(k,vec2(-1.08,-.22),vec2(-1.95,-.42),.13,.325),.10);
    float ep=.165+.03*smoothstep(-1.1,-1.9,t);
    float bo=max(ext(cr,g.z,ep,.12),-t-1.80);
    float fu=ext(c2(k,vec2(-.40,-.12),vec2(.92,-.10),.165,.145),g.z,.195,.13);
    bo=smin(bo,fu,.06);bo=smax(bo,-(rr-R-.004),.012);U(bo*.9,${id("bois")})
    U(max(ext(cr-.025,g.z,ep+.025,.13),max(t+1.77,-t-1.86))*.9,${id("laiton")})   // plaque de couche
    U(smax(max(ext(c2(k,vec2(-.40,-.12),vec2(.92,-.10),.183,.163),g.z,.212,.14),.90-t),-(rr-R-.004),.012)*.9,${id("laiton")}) // embout du fût
    U(cap(g,vec3(.9,-.235,0.),vec3(1.30,-.235,0.),.034),${id("bois")}) U(sph(g,vec3(1.31,-.235,0.),.050),${id("laiton")})
    // pontet et détente
    {vec2 e=k-vec2(-.46,-.335);float a=length(e/vec2(.235,.150));float an=(a-1.)*.150;U(ext(max(abs(an)-.024,e.y-.05),g.z,.055,.02)*.7,${id("laiton")})
     U(ext(c2(k,vec2(-.44,-.24),vec2(-.47,-.40),.034,.022),g.z,.03,.02),${id("acier")})}
    // platine à silex
    U(ext(min(c2(k,vec2(-.52,-.03),vec2(.06,.0),.075,.105),c2(k,vec2(-.62,-.05),vec2(-.50,-.03),.03,.07)),g.z-.20,.035,.025),${id("acier")})
    U(sph(g,vec3(-.10,-.02,.23),.030),${id("laiton")}) U(sph(g,vec3(.08,.0,.23),.026),${id("laiton")})
    {float z=g.z-.29;
     float ch=smin(c2(k,vec2(-.30,.0),vec2(-.43,.24),.095,.070),c2(k,vec2(-.43,.24),vec2(-.33,.42),.070,.075),.06);ch=smin(ch,c2(k,vec2(-.43,.30),vec2(-.56,.40),.045,.030),.05);
     U(ext(ch,z,.060,.035),${id("acier")}) U(sph(g,vec3(-.30,.0,.35),.050),${id("laiton")})
     vec2 m=k-vec2(-.24,.46);m=rot(-.10)*m;
     U(ext(max(abs(m.x)-.150,abs(m.y+.055)-.038),z,.095,.03),${id("acier")}) U(ext(max(abs(m.x+.02)-.130,abs(m.y-.095)-.034),z,.090,.03),${id("acier")})
     U(ext(max(abs(m.x-.06)-.150,abs(m.y-.020)-.048),z,.075,.015),${id("silex")})
     U(ext(c2(m,vec2(-.03,.09),vec2(-.03,.17),.034,.030),z,.034,.02),${id("laiton")}) U(sph(vec3(m,z),vec3(-.03,.205,0.),.055),${id("laiton")})
     float ba=smin(c2(k,vec2(.07,.13),vec2(.13,.30),.050,.045),c2(k,vec2(.13,.30),vec2(.15,.42),.045,.040),.05);U(ext(ba,z,.095,.03),${id("acier")})
     U(ext(max(abs(k.x-.07)-.13,abs(k.y-.085)-.040),z,.080,.03),${id("laiton")})}
    // ---- main sur la poignée : elle passe par-dessus, l'index descend vers la détente
    {float m=ell(g,vec3(-.93,.02,-.17),vec3(.31,.150,.24));m=smin(m,cone(g,vec3(-.98,.02,-.22),vec3(-1.20,.0,-.52),.15,.17),.10);
     vec3 T=vec3(0);
     for(int i=0;i<3;i++){float x=-.86-.155*float(i),y=-.155-.03*float(i),l=i==2?.05:0.;vec3 D=vec3(x+.03,y-.085+l,.262);
       m=smin(m,doigt(g,vec3(x,y+.20,-.08),vec3(x,y+.215,.11),vec3(x+.015,y+.09,.255),D,.080),.018);
       U(ell(g,D+vec3(.004,-.018,.070),vec3(.046,.060,.026)),${id("rouge")})}
     vec3 D=vec3(-.50,-.330,.215);m=smin(m,doigt(g,vec3(-.72,.06,-.05),vec3(-.70,.085,.11),vec3(-.63,-.10,.265),D,.080),.018);
     U(ell(g,D+vec3(.012,-.012,.066),vec3(.044,.058,.026)),${id("rouge")})
     U(m*.92,${id("peau")})}
    // ---- main sous le fût : les doigts remontent devant
    {float m=ell(g,vec3(.52,-.32,-.12),vec3(.34,.13,.25));m=smin(m,cone(g,vec3(.62,-.40,-.20),vec3(.90,-.55,-.44),.15,.17),.10);
     for(int i=0;i<4;i++){float x=.27+.160*float(i),l=i==0?-.03:(i==3?-.06:.03);vec3 D=vec3(x+.05,.075+l,.255);
       m=smin(m,doigt(g,vec3(x,-.33,-.05),vec3(x,-.335,.17),vec3(x+.02,-.13,.275),D,.080),.018);
       U(ell(g,D+vec3(.0,.022,.068),vec3(.046,.060,.026)),${id("rouge")})}
     m=smin(m,cone(g,vec3(.86,-.26,-.22),vec3(.92,.02,-.235),.095,.075),.05);
     U(m*.92,${id("peau")})}
    U(min(poignet(p,vec3(-1.36,-1.92,.78),vec3(-1.13,-1.77,.91)),poignet(p,vec3(1.13,-2.05,.86),vec3(.90,-1.85,.99)))*.75,${id("gilet")})
  } else d=min(d,(length(g*vec3(1.,1.35,1.2))-2.15)*.7);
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
  ${v ? `if(m==${M.bois}){vec3 g=fusil(p);float w=sin(g.y*34.+g.x*3.+5.*bruit(vec3(g.x*2.2,g.y*5.,g.z*4.)));c=mix(c,c*.60,.50*smoothstep(.2,.95,w));}` : ""}
}
void verres(vec3 ro,vec3 rd,float t,inout vec3 k){
  for(int i=0;i<2;i++){float sg=i==0?-1.:1.;
    vec3 a=tete(ro),b=tete(ro+rd)-a;float u=(1.10-a.z)/b.z;if(u>t)continue;vec3 h=a+b*u-vec3(sg*.385,.12,1.10);float r=length(h.xy);if(r>.30)continue;
    k=mix(k,vec3(.86,.93,1.),.07);float br=smoothstep(.03,.0,abs(h.x+h.y*.75+.13)-.055)+.7*smoothstep(.02,.0,abs(h.x+h.y*.75-.02)-.018);k=mix(k,vec3(1.),.30*br*smoothstep(.30,.24,r));}
}`, MATS];
}
