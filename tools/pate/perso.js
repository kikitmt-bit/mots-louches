// Les personnages : chaque recette (tête, coiffure, moustache…) devient une sculpture. Voir moteur.js.
const CREAM = "#F6ECD8", WHITE = "#EAE6E0", TEAL = "#1F9C93", MUSTARD = "#E0A526", NAVY = "#27336B", BLACK = "#2B2336", OLIVE = "#8A9A3E", RED = "#E5342B", ORANGE = "#F0792B", GREEN = "#2FA35F", ROSE = "#F07CA8", YELLOW = "#FFD02E", TURQ = "#1FB5C4", BLUE = "#2F62DB", OR = "#F2B233";
const PEAU = ["#F2BD9C", "#E3A47C", "#BD7F52", "#8E5836", "#6E4331"];
const CHEV = { noir: "#2B2230", brun: "#6E3D22", roux: "#D0601F", blond: "#EDB93F", gris: "#A8A2AC", blanc: "#E6E2EA" };
const YEUX = ["#3E7F8F", "#6B4323", "#4E7F3E", "#5B3A1E"];
const f = (x) => (+x).toFixed(4), v3 = (...a) => `vec3(${a.map(f).join(",")})`, v2 = (...a) => `vec2(${a.map(f).join(",")})`;
const TETES = {
  oval: [[0.87, 1.04, 0.86], [0.34, -0.46, 0.26], [0.44, 0.44, 0.44], [-0.82, 0.30, 0.24]],
  rond: [[0.97, 0.98, 0.90], [0.46, -0.36, 0.30], [0.46, 0.44, 0.44], [-0.72, 0.30, 0.20]],
  long: [[0.79, 1.12, 0.84], [0.28, -0.56, 0.28], [0.42, 0.46, 0.42], [-0.98, 0.27, 0.26]],
  carre: [[0.90, 1.02, 0.86], [0.50, -0.56, 0.22], [0.37, 0.37, 0.41], [-0.86, 0.42, 0.24]],
  poire: [[0.90, 1.02, 0.88], [0.44, -0.44, 0.30], [0.46, 0.44, 0.46], [-0.80, 0.32, 0.24]],
};
const OUV = { ronds: [0.74, 0.74], grands: [0.98, 0.98], louche: [0.72, 0.72], miclos: [0.02, 0.02], mechant: [0.24, 0.24], clin: [-1.05, 0.80] };
const DEDANS = `
float c2(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
float e2(vec2 p,vec2 r){float a=length(p/r),b=length(p/(r*r));return a<.001?-min(r.x,r.y):a*(a-1.)/b;}
float b2(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float arc2(vec2 v,float w,float k,float r){v.y-=k*v.x*v.x;return length(vec2(max(abs(v.x)-w,0.),v.y/(1.+abs(k)*.6)))-r;}
float star(vec2 p,float r,float rf){const vec2 k1=vec2(.809017,-.587785),k2=vec2(-.809017,-.587785);p.x=abs(p.x);p-=2.*max(dot(k1,p),0.)*k1;p-=2.*max(dot(k2,p),0.)*k2;p.x=abs(p.x);p.y-=r;vec2 ba=rf*vec2(-k1.y,k1.x)-vec2(0,1);float h=clamp(dot(p,ba)/dot(ba,ba),0.,r);return length(p-ba*h)*sign(p.y*ba.x-p.x*ba.y);}
float paup(vec3 e,float R){float x=e.x/(R*1.25);return smax(abs(length(e)-R-.016)-.024,R*.62*(1.-x*x)-abs(e.y),.03)+(e.z<-.3*R?1.:0.);}
float relief(float a,float b,float th,float r){vec2 w=vec2(a+r,b-th+r);return length(max(w,0.))+min(max(w.x,w.y),0.)-r;}
`;
export function perso(r, n = 0) {
  const mats = [], mat = (c, b = 0.15, m = 0, fam = "") => { const k = mats.findIndex((x) => x[0] === c && x[1] === b && x[2] === m && x[3] === fam); return k >= 0 ? k : mats.push([c, b, m, fam]) - 1; };
  const ex = r.extras || [], hat = r.hat, gl = r.glasses, skin = PEAU[r.skin], hc = CHEV[r.hairColor], bc = CHEV[r.browColor || r.hairColor];
  const P = mat(skin, 0.22, 0, "peau"), H = mat(hc, 0.3, 0, "poil"), B = mat(bc, 0.2, 0, "poil"), T = mat("#5A1A18", 0.3);
  const [R, jp, jr, ch] = TETES[r.head]; let s = "", hair = "", haut = "", paint = "", corps = "";
  const U = (e, m) => `U(${e},${m}.)\n`;
  // Chacun a un détail qui cloche (voir « bizarre » dans les recettes). Souvent un œil là où il ne devrait pas y en avoir.
  const bz = r.bizarre || "", rgb = (h) => `pow(${v3(...[1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255))},vec3(2.2))`; let nOeil = 0;
  const iris = (I, ic, pu = "a") => `vec3 ic=${ic};c=mix(c,mix(ic*.6,ic*1.5,smoothstep(.2,I,a)),smoothstep(I+.02,I-.02,a));c=mix(c,ic*.12,smoothstep(I+.03,I,a)*smoothstep(I-.08,I-.03,a));c=mix(c,vec3(.003),smoothstep(I*.62,I*.56,${pu}));`;
  const reflet = "vec3 k=normalize(w+vec3(-.17,.20,0.));c=mix(c,vec3(1.6),smoothstep(.13,.10,acos(clamp(dot(e,k),-1.,1.))));";
  const oeil = (esp, [x, y, z], rayon, coul, I = 0.55, vers = [0, 0]) => { // un œil de plus, posé n'importe où ; esp : le repère (q tête, s tête en miroir, p corps)
    const m = mat("#FFFFFF", 0.9 + ++nOeil / 1000, 0, "oeil"); paint += `if(m==${m}){vec3 e=normalize(${esp}-${v3(x, y, z)}),w=normalize(${v3(...vers, 1)});float a=acos(clamp(dot(e,w),-1.,1.)),I=${f(I)};${iris("I", rgb(coul))}${reflet}}\n`; return U(`sph(${esp},${v3(x, y, z)},${f(rayon)})`, m); };
  const paupiere = (esp, [x, y, z], rayon) => U(`{X}`.replace("{X}", `paup(${esp}-${v3(x, y, z)},${f(rayon)})`), P);
  const cou = bz === "cou" ? 0.62 : 0;
  const yaw = [0.10, -0.12, 0.06, -0.08, 0.13][n % 5], inc = [-0.04, 0.05, 0, 0.06, -0.06, 0.03][n % 6];
  // ---------- tête
  s += `float f=ell(q,${v3(0, 0.08, 0)},${v3(...R)});f=smin(f,ell(s,${v3(...jp)},${v3(...jr)}),.24);f=smin(f,ell(q,${v3(0, ch[0], 0.42)},${v3(ch[1], ch[2], 0.28)}),.16);f=smin(f,ell(s,vec3(.48,-.14,.58),vec3(.26,.20,.24)),.16);\n`;
  const oe = r.eyes, vrais = bz === "fixe" ? OUV.grands : OUV[oe], gros = oe === "grands" ? 0.285 : 0.245, ez = r.head === "long" ? 0.68 : 0.72;
  if (vrais) s += `f=smax(f,-ell(s,vec3(.36,.13,${f(ez + 0.30)}),vec3(.30,.26,.30)),.16);\n`;
  s += "float f0=f+(q.z<0.?9.:0.);\n"; // surface du visage sans le nez, pour y poser moustache, sourcils, bouche
  const NEZ = {
    triangle: "cone(q,vec3(0,.20,.86),vec3(0,-.15,1.20),.085,.135)", crochet: "smin(cone(q,vec3(0,.24,.86),vec3(0,-.08,1.24),.10,.15),sph(q,vec3(0,-.20,1.20),.135),.09)",
    boule: "smin(cone(q,vec3(0,.18,.88),vec3(0,-.06,1.04),.08,.12),sph(q,vec3(0,-.11,1.13),.215),.07)", petit: "smin(cone(q,vec3(0,.12,.86),vec3(0,-.08,1.0),.06,.09),sph(q,vec3(0,-.12,1.03),.11),.05)", retrousse: "cone(q,vec3(0,.16,.86),vec3(0,-.07,1.13),.07,.12)",
  };
  const ny = { boule: 0.17, petit: 0.09 }[r.nose] || 0.12;
  if (bz === "sansnez") s += "float nz=9.;\n";
  else s += `float nz=${NEZ[r.nose]};nz=smin(nz,ell(s,vec3(${f(ny)},-.18,1.0),vec3(.085,.08,.12)),.06);f=smin(f,nz,.07);f=smax(f,-ell(s,vec3(${f(ny * 0.6)},-.27,1.10),vec3(.036,.04,.06)),.03);\n`;
  s += `f=smin(f,ell(s,vec3(${f(R[0] + 0.02)},-.02,-.05),vec3(.13,.23,.14)),.05);f=smax(f,-ell(s,vec3(${f(R[0] + 0.10)},.0,.05),vec3(.055,.13,.09)),.05);\n`;
  // ---------- bouche
  const mo = r.mouth, y0 = r.mous ? -0.60 : mo === "rouge" ? -0.50 : -0.49, bouche = {};
  s += `vec2 b=vec2(q.x,q.y-(${f(y0)}));float bd=9.;\n`;
  if (bz === "rictus") s += "bd=smax(e2(b-vec2(0,.05),vec2(.52,.27)),b.y-.02-.62*b.x*b.x,.03);\n";
  else if (["dents", "langue"].includes(mo)) s += "bd=smax(e2(b,vec2(.30,.235)),b.y-.035-.10*b.x*b.x,.03);\n";
  if (mo === "o") s += bz === "bouche" ? "bd=e2(b+vec2(0,.02),vec2(.165,.170));\n" : "bd=e2(b+vec2(0,.03),vec2(.115,.145));\n";
  if (mo === "grimace") s += `bd=b2(b-vec2(0,-.6*b.x*b.x),vec2(${bz === "quenottes" ? ".25,.155),.08" : ".24,.085),.06"});\n`;
  if (bouche && ["dents", "langue", "o", "grimace"].includes(mo)) {
    s += "f=smax(f,-smax(bd,.35-q.z,.03),.035);\n"; const D = mat("#4A0E14", 0.4);
    haut += U("max(f0+.13,bd-.04)", D);
    if (bz === "bouche") haut += oeil("q", [0, y0 - 0.02, 0.66], 0.185, "#3E7F8F", 0.62);
    if (mo !== "o") haut += U(mo === "grimace" || bz === "rictus" ? "max(f0+.045,bd-.02)" : "max(max(f0+.05,bd-.02),-b.y-.055)", mat("#FFFDF4", 0.7, 0, "oeil"));
    if (mo === "dents" && bz !== "rictus") haut += U("max(f0+.06,e2(b+vec2(0,.20),vec2(.16,.10)))", mat("#E8627A", 0.5));
    if (mo === "langue") haut += U("relief(c2(b,vec2(.03,-.12),vec2(.05,-.30),.115,.10),f0+.02,.07,.05)+.010*exp(-900.*(b.x-.04)*(b.x-.04))", mat("#EE6C86", 0.6));
    if (mo === "o") s += "f=smin(f,relief(abs(bd-.035)-.02,f0,.03,.02),.05);\n";
  }
  if (mo === "sourire") haut += U("relief(min(arc2(b,.24,1.25,.020),min(length(b-vec2(.25,.085))-.034,length(b-vec2(-.25,.085))-.034)),f0,.012,.01)", T);
  if (mo === "zip") {
    const Z = mat("#C9CBD6", 0.7, 0.5); haut += U("relief(arc2(b,.34,-.35,.050),f0,.035,.015)", Z) + U("relief(b2(b-vec2(.33,-.045),vec2(.050,.070),.02),f0,.085,.02)", Z) + U("relief(max(b2(b-vec2(.345,-.185),vec2(.040,.085),.03),.022-length(b-vec2(.345,-.225))),f0,.075,.02)", Z);
    paint += `if(m==${Z}&&q.z>.4){vec2 b=vec2(q.x,q.y-(${f(y0)}));float y=b.y+.35*b.x*b.x;if(b.x<.275){c=mix(c,vec3(.02,.018,.04),smoothstep(.16,.10,abs(fract(b.x*15.+(y>0.?.5:0.))-.5))*step(abs(y),.036));c=mix(c,vec3(.02,.018,.04),step(abs(y),.006));}}\n`;
  }
  if (mo === "narquois") haut += U("relief(arc2(rot(-.24)*(b-vec2(.05,.0)),.23,1.1,.023),f0,.012,.01)", T);
  if (mo === "pince") haut += U("relief(arc2(b,.16,-1.3,.024),f0,.012,.01)", mat("#A8433A", 0.3));
  if (mo === "rouge") {
    haut += U("relief(smin(c2(vec2(abs(b.x),b.y),vec2(.055,.035),vec2(.235,.015),.055,.012),c2(vec2(abs(b.x),b.y),vec2(.0,-.075),vec2(.20,-.01),.070,.014),.02),f0,.055,.045)", mat(RED, 0.75));
    haut += U("relief(arc2(b+vec2(0,.012),.19,.55,.008),f0,.062,.01)", T);
  }
  // ---------- yeux
  if (vrais) {
    const pt = bz === "noirs" ? "#0B0910" : r.skin >= 3 ? "#F4EEE6" : "#FFFFFF", taille = bz === "loupe" ? [0.335, 0.125] : [gros, gros], recul = bz === "loupe" ? [ez - 0.06, ez + 0.10] : [ez, ez], W = mat(pt, 0.9, 0, "oeil");
    s += "float bl=9.,pa=9.;\n";
    for (const [k, c] of [[0, -1], [1, 1]]) {
      const o = vrais[k];
      s += `{vec3 e=q-vec3(${c}.*.36,.13,${f(recul[k])});float l=length(e),R=${f(taille[k])};bl=min(bl,l-R);float co=abs(l-(R+.018))-.026;vec3 N=normalize(vec3(${c}.*${oe === "mechant" ? "-.32" : ".10"},1.,.10));
        pa=min(pa,min(smax(co,${f(o)}*R*.95-dot(e,N),.03),smax(co,dot(e,vec3(0,1,-.1))-(${o < -0.5 ? "-.56" : "-.88"}*R),.03)));}\n`;
      if (o < -0.5) haut += U(`relief(arc2(q.xy-vec2(${c}.*.36,.0),.17,1.0,.018),f0,.24,.01)+(q.z<.6?1.:0.)`, T).replace(/relief\(.*?\)\+\(/, (m) => `max(relief(arc2(q.xy-vec2(${c}.*.36,.02),.17,1.1,.018),f0,.30,.01),length(q-vec3(${c}.*.36,.13,${f(ez)}))-${f(gros + 0.062)})+(`);
    }
    haut += U("bl", W) + U("pa", P);
    const gx = r.look ? r.look * 0.11 : 0, ir = bz === "serrure" ? "#E0A83A" : bz === "fixe" ? "#7FB8C4" : YEUX[(n * 3 + r.skin) % 4];
    const pu = { fente: "length((e-w).xy*vec2(3.4,.72))", serrure: "min(2.0*length((e-w).xy-vec2(0,.11)),max(.31+3.*(abs((e-w).x)-.055+.16*(e-w).y),abs((e-w).y+.06)*1.45))", etoile: "a*(1.25+.55*cos(5.*atan((e-w).x,(e-w).y)+3.1416))" }[bz] || "a";
    const I = bz === "fixe" ? 0.24 : bz === "double" ? 0.23 : bz === "horloge" ? 0.60 : bz === "serrure" ? 0.52 : oe === "grands" ? 0.36 : 0.43;
    paint += `if(m==${W}&&q.z>.4&&abs(q.y-.13)<.4){float g=sign(q.x);vec3 e=normalize(q-vec3(g*.36,.13,${recul[0] === recul[1] ? f(ez) : `g<0.?${f(recul[0])}:${f(recul[1])}`}));vec3 w=normalize(vec3(${oe === "louche" ? "-g*.42,-.04" : f(gx) + ",-.03"},1.));float a=acos(clamp(dot(e,w),-1.,1.)),I=${f(I)};
      ${bz === "noirs" ? "a=9.;" : ""}${bz === "double" ? "a=min(acos(clamp(dot(e,normalize(w+vec3(.25,0,0))),-1.,1.)),acos(clamp(dot(e,normalize(w-vec3(.25,0,0))),-1.,1.)));" : ""}
      ${bz === "horloge" ? "vec2 v=(e-w).xy;float an=atan(v.x,v.y)/6.2832;c=mix(c,vec3(.93,.80,.50),smoothstep(I+.02,I-.02,a));c=mix(c,vec3(.02),smoothstep(I+.04,I+.02,a)*smoothstep(I-.05,I-.03,a));c=mix(c,vec3(.02),step(abs(fract(an*12.+.5)-.5),.13)*step(a,I-.08)*step(I-.18,a));vec2 h1=g<0.?vec2(-.55,.83):vec2(.95,-.3),h2=g<0.?vec2(.7,.71):vec2(-.2,.98);c=mix(c,vec3(.02),1.-smoothstep(.028,.040,min(length(v-h1*clamp(dot(v,h1),0.,.22)),length(v-h2*clamp(dot(v,h2),0.,.36)))));" : iris("I", rgb(ir), pu)}${reflet}}\n`;
    if (r.cils) haut += U(`min(cap(s,vec3(.53,.25,.93),vec3(.70,.36,.90),.018),min(cap(s,vec3(.57,.18,.90),vec3(.75,.24,.86),.018),cap(s,vec3(.46,.30,.95),vec3(.60,.46,.93),.018)))`, mat("#1C1420", 0.3));
  } else if (bz === "boutons") { // des boutons cousus à la place des yeux
    const Bt = mat("#2B2336", 0.12); haut += U("relief(length(vec2(s.x-.34,q.y-.12))-.175,f0+(q.z<.5?1.:0.),.085,.03)+.016*smoothstep(.128,.112,length(vec2(s.x-.34,q.y-.12)))", Bt);
    paint += `if(m==${Bt}){vec2 v=vec2(s.x-.34,q.y-.12),h=abs(v)-.043;c=mix(c,vec3(.62,.03,.03),1.-smoothstep(.012,.018,min(length(v-vec2(1,1)*clamp(dot(v,vec2(.5)),-.043,.043)),length(v-vec2(1,-1)*clamp(dot(v,vec2(.5,-.5)),-.043,.043)))));c=mix(c,vec3(.0),1.-smoothstep(.013,.020,length(h)));}\n`;
  } else if (oe === "points") haut += U("ell(s,vec3(.34,.12,.86),vec3(.095,.12,.07))", mat("#15101C", 0.95));
  else if (oe === "joie") haut += U("relief(arc2(vec2(s.x-.36,q.y-.19),.17,-3.0,.030),f0,.03,.02)", mat("#1C1420", 0.4));
  if (bz === "front") haut += oeil("q", [0, 0.66, 0.655], 0.175, "#6B4323", 0.50) + paupiere("q", [0, 0.66, 0.655], 0.175);
  if (bz === "larmes") haut += U("relief(smin(c2(vec2(s.x,q.y),vec2(.40,.04),vec2(.47,-.34),.026,.036),length(vec2(s.x-.475,q.y+.37))-.062,.05),f0,.035,.03)", mat("#7CCBF5", 1.0));
  if (bz === "mouche") { const v = "vec2(q.x+.40,q.y+.33)", N = mat("#1B1730", 0.6); haut += U(`relief(min(c2(${v},vec2(0,-.045),vec2(0,.03),.036,.034),length(${v}-vec2(0,.085))-.030),f0,.07,.03)`, N) + U(`relief(e2(rot(.42)*(vec2(abs(q.x+.40),q.y+.33)-vec2(.052,-.055)),vec2(.032,.085)),f0,.085,.01)`, mat("#DDE6F5", 0.8)); paint += `if(m==${P}&&q.z>.3){vec2 v=${v};v.x=abs(v.x);float d=min(min(length(v-vec2(.76,.65)*clamp(dot(v,vec2(.76,.65)),0.,.105)),length(v-vec2(1.,0.)*clamp(v.x,0.,.105))),length(v-vec2(.7,-.71)*clamp(dot(v,vec2(.7,-.71)),0.,.12)));c=mix(c,vec3(.010,.008,.028),1.-smoothstep(.007,.013,d));}\n`; }
  if (bz === "fissure") { // une fêlure de porcelaine sur la joue
    const seg = (l) => l.slice(1).map((b, k) => { const a = l[k], w = [b[0] - a[0], b[1] - a[1]], n2 = w[0] * w[0] + w[1] * w[1]; return `{vec2 u=q.xy-${v2(...a)},w=${v2(...w)};d=min(d,length(u-w*clamp(dot(u,w)/${f(n2)},0.,1.))-${f(0.017 - 0.0018 * k)});}`; }).join("");
    paint += `if(m==${P}&&q.z>.0){float d=9.;${seg([[-0.80, -0.02], [-0.62, -0.12], [-0.66, -0.25], [-0.48, -0.34], [-0.52, -0.47], [-0.34, -0.55], [-0.38, -0.70], [-0.22, -0.82]])}${seg([[-0.48, -0.34], [-0.33, -0.31], [-0.25, -0.37]])}${seg([[-0.52, -0.47], [-0.66, -0.56]])}c=mix(c,vec3(.010,.008,.028),1.-smoothstep(0.,.006,d));}\n`;
  }
  // ---------- sourcils : [y dedans, y dehors, épaisseur]
  const br = { epais: [0.50, 0.50, 0.085], fronce: [0.40, 0.60, 0.062], haut: [0.60, 0.58, 0.045], droit: [0.52, 0.52, 0.05], triste: [0.60, 0.44, 0.05] }[r.brows];
  if (br && !(gl && gl.style === "aviateur" && false)) haut += U(`relief(c2(vec2(s.x,q.y-${br[0] > 0.55 ? ".0" : "0."}+.30*(s.x-.36)*(s.x-.36)),${v2(0.15, br[0])},${v2(0.58, br[1])},${f(br[2])},${f(br[2] * 0.6)}),f0,.085,.045)+.003*sin(q.x*70.+q.y*30.)`, B);
  // ---------- moustache
  if (r.mous) {
    const seg = { guidon: [[0.03, -0.32, 0.34, -0.41, 0.10, 0.11], [0.34, -0.41, 0.63, -0.27, 0.105, 0.05], [0.63, -0.27, 0.62, -0.10, 0.05, 0.028]], pointes: [[0.02, -0.33, 0.30, -0.37, 0.075, 0.065], [0.30, -0.37, 0.72, -0.20, 0.062, 0.014]], gauloise: [[0.03, -0.32, 0.30, -0.40, 0.12, 0.13], [0.30, -0.40, 0.45, -0.76, 0.13, 0.065]], fine: [[0.035, -0.345, 0.29, -0.42, 0.036, 0.022]], balai: [[0, -0.34, 0.34, -0.42, 0.14, 0.15]], brosse: [[0, -0.34, 0.34, -0.39, 0.115, 0.10]], cheval: [[0.03, -0.32, 0.30, -0.38, 0.10, 0.105], [0.30, -0.38, 0.38, -0.92, 0.105, 0.085]] }[r.mous.style];
    const M = mat(CHEV[r.mous.color], 0.3, 0, "poil"), fin = r.mous.style === "fine";
    haut += `{float mu=9.;${seg.map((g) => `mu=smin(mu,c2(vec2(s.x,q.y),${v2(g[0], g[1])},${v2(g[2], g[3])},${f(g[4] * (fin ? 1.1 : 1.22))},${f(g[5] * (fin ? 1.1 : 1.22))}),.05);`).join("")}mu=relief(mu,f0,${fin ? ".05" : ".155"},${fin ? ".03" : ".09"})+${fin ? "0." : ".011*sin(s.x*58.-q.y*34.)"};U(mu*.8,${M}.)}\n`;
  }
  // ---------- cheveux
  const st = r.hair, mech = "+.012*sin(atan(q.x,q.z+.25)*42.)", [a, h2, c] = R, bas = `ell(q,vec3(0,.12,-.10),${v3(a + 0.10, h2 + 0.09, c + 0.10)})`, devant = (y, w = 0.84) => `ell(q,vec3(0,${f(y - 1.08)},.95),${v3(w, 1.08, 0.92)})`;
  const set = (e) => { hair += `float h=${e};\n`; };
  if (st === "brosse" || st === "mulet" || st === "banane") {
    set(`smax(${bas},-${devant(0.62)},.05)`);
    if (st === "brosse") hair += "h=smin(h,boite(q,vec3(0,1.0,-.02),vec3(.60,.17,.58),.14),.16);h+=.020*(bruit(q*vec3(24.,7.,24.))-.5);\n";
    if (st === "banane") hair += "{h=smin(h,ell(q,vec3(.02,.96,.40),vec3(.74,.36,.60)),.16);vec3 w=q-vec3(.20,1.10,.62);w.xy=rot(-.22)*w.xy;h=smin(h,ell(w,vec3(0),vec3(.58,.27,.34)),.20);h+=.016*sin(q.x*38.+q.y*8.);}\n";
    if (st === "mulet") hair += "h=smin(h,cone(s,vec3(.86,.30,-.15),vec3(.90,-1.25,-.20),.20,.24),.10);h+=.012*sin(atan(q.x,q.z+.25)*42.);\n";
  }
  if (st === "chauve" || st === "couronne") {
    set(`smax(smax(${bas},-${devant(1.0, 1.0 * a + 0.02)},.05),q.y-${st === "chauve" ? ".34" : ".46"},.10)`);
    hair += `h=smin(h,ell(s,${v3(a + 0.03, 0.22, -0.02)},vec3(${st === "chauve" ? ".14,.30,.30" : ".22,.36,.32"})),.10);h+=.014*sin(q.y*40.+q.z*22.);\n`;
    if (st === "couronne" && !hat) hair += `h=min(h,min(cone(q,vec3(-.05,1.08,.12),vec3(-.22,1.42,.18),.035,.012),min(cone(q,vec3(.03,1.10,.12),vec3(.02,1.48,.20),.035,.012),cone(q,vec3(.10,1.08,.12),vec3(.28,1.38,.18),.035,.012))));\n`;
  }
  if (st === "chignon") { set(`smax(smax(${bas},-ell(q,vec3(0,-.36,.95),vec3(.82,1.10,.92)),.06),-cap(q,vec3(0,.72,1.1),vec3(0,1.4,.2),.004),.07)${mech}`); hair += "{vec3 w=q-vec3(0,1.38,-.10);float th=atan(w.x,w.z);h=min(h,(length(w)-.36+.020*sin(th*3.+w.y*18.))*.8);h=min(h,tory(q,vec3(0,1.09,-.10),.27,.08));}\n"; }
  if (st === "raie") { set(`smax(${bas},-ell(q,vec3(.14,-.42,.95),vec3(.80,1.06,.92)),.05)`); hair += "{vec3 w=q-vec3(-.22,.92,.34);w.xy=rot(.30)*w.xy;h=smin(h,ell(w,vec3(0),vec3(.76,.26,.60)),.14);h=smax(h,-cap(q,vec3(.46,.98,.75),vec3(.40,1.25,-.5),.012),.07);h+=.013*sin(q.y*26.-q.x*30.+q.z*8.);}\n"; }
  if (st === "bob") { set("smax(ell(q,vec3(0,-.02,-.12),vec3(1.14,1.28,1.02)),-ell(q,vec3(0,-.58,.98),vec3(.78,1.05,.92)),.06)"); hair += "h=smax(h,-.66-q.y-.10*cos(q.x*3.),.10);h+=.013*sin(atan(q.x,q.z+.25)*42.);\n"; }
  if (st === "queue") { set(`smax(${bas},-${devant(0.60)},.05)${mech}`); hair += `h=min(h,smin(cone(q,vec3(.80,.72,-.50),vec3(1.22,.62,-.30),.16,.24),cone(q,vec3(1.22,.62,-.30),vec3(1.26,-.62,-.10),.24,.07),.14)+.014*sin(q.x*46.+q.y*4.));\n`; haut += U("tory((q-vec3(.92,.72,-.44)).yxz,vec3(0),.17,.06)", mat(RED, 0.4)); }
  if (st === "longs") { set(`smax(ell(q,vec3(0,.10,-.12),vec3(1.05,1.18,1.0)),-ell(q,vec3(0,-.40,.96),vec3(.74,1.10,.92)),.06)`); hair += "h=smax(h,-cap(q,vec3(0,.72,1.1),vec3(0,1.4,.1),.004),.07);h=smin(h,cone(s,vec3(.84,.45,-.02),vec3(.95,-1.55,.10),.28,.24),.14);h+=.013*sin(atan(q.x,q.z+.3)*46.);\n"; }
  if (st === "afro") set(`smax(ell(q,vec3(0,.40,-.22),vec3(1.40,1.34,1.10)),-ell(q,vec3(0,-.40,.92),vec3(.86,1.10,.98)),.10)+.10*(bruit(q*8.)-.5)+.05*(bruit(q*17.)-.5)`);
  if (st === "boucles") {
    set(`smax(ell(q,vec3(0,.12,-.08),${v3(a + 0.15, h2 + 0.12, c + 0.12)}),-ell(q,vec3(0,-.50,1.0),vec3(.80,1.10,.92)),.08)`);
    hair += "{vec3 w=q-vec3(0,.12,-.08);float el=asin(clamp(w.y/length(w),-1.,1.))*4.6,ro=floor(el),nb=max(4.,floor(19.*cos((ro+.5)/4.6))),az=atan(w.x,w.z)/6.2832*nb+.5*mod(ro,2.);vec2 l=vec2(fract(az),fract(el))-.5;float rr=length(l);h-=.20*sqrt(max(0.,1.-rr*rr*3.2))-.05;h+=.012*sin(rr*34.+atan(l.y,l.x));h=smax(h,-.30-q.y,.10);h=smax(h,-ell(q,vec3(0,-.42,.90),vec3(.90,1.04,.86)),.06);h*=.62;}\n";
  }
  if (hat && !["fleur", "lunettestete", "bandeau", "casque", "visiere"].includes(hat.style)) hair += `h=smax(h,q.y-.62,.05);\n`;
  if (bz === "boucles") for (const [x, y, z, cl] of [[-0.55, 0.78, 0.71, "#4E7F3E"], [0.38, 0.99, 0.66, "#4E7F3E"], [0.98, 0.15, 0.48, "#4E7F3E"]]) haut += oeil("q", [x, y, z], 0.165, cl, 0.55);
  s += U("f", P) + hair + U("h*.8", H) + haut;
  // ---------- chapeaux
  if (hat) {
    const C = mat(hat.color || WHITE, 0.12), C2 = mat(hat.color2 || CREAM, 0.15), incl = (x, z) => `{vec3 w=q;w.xy=rot(${f(x)})*w.xy;w.yz=rot(${f(z)})*w.yz;`;
    s += {
      beret: () => incl(-0.12, 0.05) + `float t=smin(ell(w,vec3(-.12,.98,-.08),vec3(1.16,.27,1.08)),ell(w,vec3(0,.72,-.05),vec3(1.0,.17,.97)),.10);U(t,${C}.) U(cap(w,vec3(-.12,1.20,-.08),vec3(-.06,1.42,-.08),.045),${C}.)}\n`,
      toque: () => incl(0.05, 0.02) + `float t=cyl(w,vec3(0,.56,-.02),vec3(0,.96,-.02),.93,.05)+.012*sin(atan(w.x,w.z)*30.);float g=ell(w,vec3(0,1.22,-.02),vec3(.95,.32,.90));for(int i=0;i<7;i++){float a=float(i)*.8976+.2;g=smin(g,ell(w,vec3(sin(a)*.66,1.22+.04*sin(a*3.),cos(a)*.62),vec3(.44,.33,.42)),.07);}U(min(t,g),${C}.)}\n`,
      bob: () => incl(0.06, 0.06) + `float t=smin(cone(w,vec3(0,.78,-.04),vec3(0,.98,-.04),.90,.74),ell(w,vec3(0,.98,-.04),vec3(.80,.42,.80)),.08);t=smax(t,.60-w.y,.03);float rr=length(w.xz-vec2(0,.02));float br=smax(abs(w.y-.64+.20*max(rr-.85,0.)*1.6)-.045,rr-1.36,.06);t=min(t,br*.8);U(t,${C}.) U(max(abs(w.y-.80)-.085,rr-.955),${C2}.)}\n`,
      visiere: () => `{float rr=length(q.xz-vec2(0,-.04));float t=max(abs(q.y-.60)-.11,abs(rr-1.0)-.05);U(t*.8,${C}.) float vi=smax(abs(q.y-.56+.16*q.x*q.x+.18*(q.z-.9))-.035,length((q.xz-vec2(0,.86))/vec2(.86,.82))-1.,.05);vi=max(vi,.6-q.z);U(vi*.6,${C2}.)}\n`,
      paille: () => incl(-0.07, 0.05) + `float rr=length(w.xz-vec2(0,.0));float t=smin(ell(w,vec3(0,.86,-.04),vec3(.86,.58,.84)),cyl(w,vec3(0,.60,-.04),vec3(0,1.12,-.04),.80,.16),.10);t=smax(t,.58-w.y,.03);t=min(t,smax(abs(w.y-.62-.10*(rr-.8)*(rr-.8)*2.)-.035,rr-1.52,.05)*.8);t+=.008*sin(rr*70.)*step(.85,rr)+.008*sin(w.y*70.)*step(rr,.9);U(t*.8,${C}.) U(max(abs(w.y-.78)-.10,rr-.895),${C2}.)}\n`,
      casquette: () => incl(0.05, 0.05) + `float t=smax(ell(w,vec3(0,.42,-.06),vec3(1.05,.98,1.03)),.52-w.y,.04);t=smax(t,-(abs(w.x)-.006),.03)+0.;U(t*.8,${C}.) float vi=smax(abs(w.y-.56+.14*w.x*w.x+.10*(w.z-.9))-.045,length((w.xz-vec2(0,.92))/vec2(.80,.80))-1.,.05);U(vi*.6,${C2}.) U(sph(w,vec3(0,1.40,-.06),.075),${C}.) U(relief(length(w.xy-vec2(0,.92))-.20,t,.03,.02),${mat(CREAM, 0.2)}.)}\n`,
      bonnet: () => incl(-0.05, 0.03) + `float t=smax(ell(w,vec3(0,.36,-.06),vec3(1.05,1.06,1.03)),.45-w.y,.04)+.016*sin(atan(w.x,w.z)*30.);U(t*.8,${C}.) float rr=length(w.xz-vec2(0,-.05));float bo=length(max(abs(vec2(rr-1.0,w.y-.55))-vec2(.03,.12),0.))-.075+.014*sin(atan(w.x,w.z+.05)*46.);U(bo*.8,${C2}.) U((length(w-vec3(0,1.52,-.06))-.24+.09*(bruit(w*13.)-.5))*.7,${C2}.)}\n`,
      bandeau: () => `{float t=max(abs(q.y-.60-.10*q.x)-.125,h-.095);t=min(t,ell(q,vec3(1.02,.64,.10),vec3(.10,.13,.13)));t=min(t,cone(q,vec3(1.04,.60,.08),vec3(1.38,.30,.02),.06,.11));t=min(t,cone(q,vec3(1.04,.60,.08),vec3(1.24,.10,.02),.06,.10));U(t*.8,${C}.)}\n`,
      fleur: () => `{vec3 w=q-vec3(-.80,.66,.52);w.xz=rot(.75)*w.xz;float t=9.;for(int i=0;i<5;i++){float a=float(i)*1.2566+.3;t=smin(t,ell(w,vec3(cos(a)*.17,sin(a)*.17,0.),vec3(.14,.14,.07)),.02);}U(t,${C}.) ${bz === "fleur" ? "" : `U(sph(w,vec3(0,0,.05),.09),${C2}.)`}}\n` + (bz === "fleur" ? oeil("q", [-0.80, 0.66, 0.56], 0.125, "#C9942A", 0.62) : ""),
      casque: () => `{float t=max(torz(q,vec3(0,.10,-.05),1.16,.075),-q.y);U(t,${C}.) vec3 w=vec3(abs(q.x),q.yz);U(cyl(w,vec3(.93,.0,-.02),vec3(1.16,.0,-.02),.32,.09),${C2}.) U(cyl(w,vec3(1.12,.0,-.02),vec3(1.21,.0,-.02),.20,.03),${C}.)}\n`,
      lunettestete: () => { const VL = mat("#15101C", 0.95); if (bz === "dessus") paint += `if(m==${VL}){vec3 w=q-vec3(0,.90,.70);w.yz=rot(.75)*w.yz;vec2 v=vec2(abs(w.x)-.36,w.y);vec2 u=vec2(v.x,abs(v.y)+.10);float am=length(u)-.215,ri=length(v);c=mix(c,vec3(.95),smoothstep(.006,-.006,am));if(am<0.){c=mix(c,vec3(.05,.22,.10),smoothstep(.088,.080,ri));c=mix(c,vec3(.003),smoothstep(.045,.039,ri));c=mix(c,vec3(1.4),smoothstep(.022,.016,length(v-vec2(-.03,.035))));}}\n`; return `{vec3 w=q-vec3(0,.90,.70);w.yz=rot(.75)*w.yz;vec2 g=vec2(abs(w.x)-.36,w.y);float k=b2(g+vec2(0,.03*g.x),vec2(.29,.21),.12);U(relief(k,abs(w.z)-.02,.02,.02),${VL}.) U(length(vec2(k,w.z))-.04,${mat("#5A2A1A", 0.7)}.) U(cap(w,vec3(-.09,.06,.0),vec3(.09,.06,.0),.035),${mat("#5A2A1A", 0.7)}.)}\n`; },
    }[hat.style]();
    if (hat.style === "toque" || hat.style === "bob") paint += "";
  }
  // ---------- lunettes
  let forme = "9.", zl = 1.12;
  if (gl) {
    const G = mat(gl.color, gl.color === OR ? 0.7 : 0.75, gl.color === OR ? 0.6 : 0), sty = gl.style, ep = { epaisses: 0.055, loupe: 0.052, etoiles: 0.045, papillon: 0.045 }[sty] || 0.034;
    forme = { rondes: "length(v)-.30", carrees: "b2(v,vec2(.30,.24),.08)", epaisses: "b2(v,vec2(.32,.26),.12)", papillon: "e2(vec2(v.x-.02,v.y-.55*max(v.x,0.)*max(v.x+.12,0.)*1.6),vec2(.33,.235))", loupe: "length(v)-.345", demilune: "smax(length(v+vec2(0.,.14))-.27,v.y+.10,.04)", aviateur: "smin(length(v-vec2(-.02,.03))-.27,length(v+vec2(-.04,.09))-.20,.14)", monocle: "length(v)-.29", etoiles: "(star(v,.40,.52)-.02)" }[sty];
    if (sty === "demilune") zl = 1.10;
    const un = sty === "monocle" ? "q.x" : "s.x";
    s += `{vec2 v=vec2(${un}-.375,q.y-.12);float zz=q.z-${f(zl)}+.10*(${un}-.38);float k=${forme};U(length(vec2(k,zz))-${f(ep)},${G}.)\n`;
    if (sty === "aviateur") { const V = mat("#1A1424", 1.0); s += `U(max(k,abs(zz)-.012),${V}.)\n`; if (bz === "lueur") paint += `if(m==${V}){float d=length(vec2(s.x-.35,q.y-.10));c=mix(c,vec3(1.5),smoothstep(.040,.032,d));bri=mix(bri,0.,step(d,.05));}\n`; }
    if (sty !== "monocle") s += `U(cap(vec3(q.x,q.y+.4*q.x*q.x,q.z),vec3(-.09,${sty === "demilune" ? "-.03" : ".17"},${f(zl + 0.02)}),vec3(.09,${sty === "demilune" ? "-.03" : ".17"},${f(zl + 0.02)}),${f(ep * 0.9)}),${G}.) U(cap(s,vec3(.68,.15,${f(zl - 0.05)}),vec3(${f(a + 0.03)},.12,.0),${f(ep * 0.8)}),${G}.)}\n`;
    else s += `for(int i=0;i<13;i++){float t=float(i)/12.;U(sph(q,mix(vec3(.64,.0,1.06),vec3(.80,-1.35,.80),t)+vec3(.10*sin(t*3.1416),0,.05),.026),${G}.)}}\n`;
  }
  // ---------- petits détails du visage
  if (bz === "bijoux") s += U(`cap(s,${v3(a + 0.06, -0.24, 0.02)},${v3(a + 0.07, -0.40, 0.04)},.022)`, mat(OR, 0.7, 0.6)) + oeil("s", [a + 0.09, -0.52, 0.06], 0.145, "#3E7F8F", 0.55);
  else if (ex.includes("oreilles")) s += U(`min(sph(s,${v3(a + 0.05, -0.30, 0.0)},.075),torz(s,${v3(a + 0.06, -0.46, 0.02)},.10,.028))`, mat(OR, 0.7, 0.6));
  if (ex.includes("creme")) s += U("max(nz-.022,max(abs(q.y+.02)-.055,-q.z))", mat(WHITE, 0.5));
  if (ex.includes("goutte")) s += U("smin(sph(q,vec3(.84,.30,.52),.085),cone(q,vec3(.84,.34,.52),vec3(.80,.52,.50),.055,.008),.04)", mat("#7CCBF5", 1.0));
  // ---------- buste
  const { color: bcol, style: bs, accent: ac = CREAM } = r.body, laine = bs === "cardigan" || bs === "roule", K = mat(bcol, bs === "costume" ? 0.12 : 0.1, 0, laine ? "laine" : ""), A = mat(ac, 0.12);
  corps += `float co=ell(p,vec3(0,-2.62,-.15),vec3(1.60,1.42,.86));co=smin(co,ell(vec3(abs(p.x),p.yz),vec3(1.0,-1.95,-.1),vec3(.62,.55,.56)),.25);\n`;
  corps += "float col=co;\n";
  if (laine) corps += "{float mc=fract(p.x*9.+.5)-.5;co+=.0085*cos(6.2832*(p.y*8.+abs(mc)*1.2))-.008*cos(6.2832*mc);}\n";
  corps += U("co*.85", K);
  if (["tshirt", "marin", "pois", "hawaii"].includes(bs) && bs !== "hawaii") corps += U("tory(vec3(p.x,p.y+.10*p.z,p.z),vec3(0,-1.27,.02),.52,.055)", bs === "tshirt" ? K : A);
  if (bs === "roule") corps += U("min(cyl(p,vec3(0,-1.42,.0),vec3(0,-1.02,.03),.55,.10),cyl(p,vec3(0,-1.28,.0),vec3(0,-1.0,.03),.60,.09))+.012*sin(atan(p.x,p.z)*34.)", K);
  if (["col", "hawaii", "costume", "cardigan"].includes(bs)) { const Q = bs === "col" || bs === "hawaii" ? (bs === "hawaii" ? K : A) : mat(WHITE, 0.15); corps += `{vec2 w=vec2(abs(p.x),p.y);float t=max(max(dot(w-vec2(.03,-1.25),vec2(-.87,-.49)),dot(w-vec2(.55,-1.16),vec2(.875,-.484))),w.y+1.10);t=relief(t,smin(co,cone(p,vec3(0,-.5,-.10),vec3(0,-1.6,-.12),.46,.54),.10)+(p.z<0.?9.:0.),.085,.03);t=min(t,cyl(p,vec3(0,-1.42,-.08),vec3(0,-1.12,-.06),.535,.03)+(p.z>.32?.3:0.));U(t*.8,${Q}.)}\n`; }
  if (["costume", "cardigan", "col"].includes(bs)) {
    const Q = bs === "col" ? K : mat(WHITE, 0.15);
    if (bs !== "col") paint += `if(m==${K}&&p.z>.0&&p.y<-1.2){float w=${bs === "costume" ? ".46" : ".40"}*smoothstep(-2.75,-1.25,p.y);if(abs(p.x)<w)c=vec3(.88,.86,.82);${bs === "costume" ? `else if(abs(p.x)<w+.24*smoothstep(-2.7,-1.6,p.y)&&p.y<-1.3)c*=.62;` : ""}}\n`;
    if (bs === "costume" && !ex.includes("noeud")) corps += U("max(co-.045,b2(vec2(p.x,p.y+1.95),vec2(.085+.10*smoothstep(-1.3,-2.3,p.y),.62),.03))-.01", mat(ac, 0.3)) + U("ell(p,vec3(0,-1.36,.64),vec3(.10,.09,.09))", mat(ac, 0.3));
    if (bs !== "costume") corps += `{float i=clamp(floor((-1.62-p.y)/.30+.5),0.,2.);float yy=-1.62-.30*i;U(max(length(p.xy-vec2(${bs === "col" ? "0." : ".0"},yy))-.055,col-.045),${mat(bs === "col" ? WHITE : OR, 0.6)}.)}\n`;
  }
  if (bs === "marin") paint += `if(m==${K}){float w=sin(p.y*15.5+.8*p.x*p.x);c=mix(c,COL[${A}],smoothstep(-.12,.12,w));}\n`;
  if (bs === "pois") paint += `if(m==${K}){vec2 g=p.xy*3.1;g.x+=.5*mod(floor(g.y),2.);vec2 l=fract(g)-.5;c=mix(c,COL[${A}],smoothstep(.27,.24,length(l)));}\n`;
  if (bs === "hawaii") paint += `if(m==${K}){vec2 g=p.xy*2.0+vec2(.3,.1);float ro=floor(g.y);g.x+=.5*mod(ro,2.);vec2 id=floor(g),l=fract(g)-.5;float a=atan(l.y,l.x)+hash(vec3(id,1.))*6.,rr=length(l);float pe=.27+.13*cos(a*5.);c=mix(c,COL[${A}],smoothstep(pe+.02,pe-.02,rr));c=mix(c,vec3(.95,.75,.45),smoothstep(.10,.07,rr));}\n`;
  if (ex.includes("noeud")) { const Nn = mat(r.accent2 || RED, 0.3); corps += `{vec3 w=vec3(abs(p.x),p.yz);float t=smax(cone(w,vec3(.06,-1.33,.68),vec3(.30,-1.33,.62),.05,.17),abs(w.z-.68)-.10,.05);t=min(t,ell(p,vec3(0,-1.33,.72),vec3(.09,.10,.08)));U(t,${Nn}.)}\n`; if (bz === "papillon") paint += `if(m==${Nn}){vec2 v=vec2(abs(p.x)-.255,p.y+1.33);float d=length(v*vec2(1.,.9));c=mix(c,vec3(.98,.95,.86),smoothstep(.108,.100,d));c=mix(c,vec3(.01,.10,.28),smoothstep(.074,.066,d));c=mix(c,vec3(.003),smoothstep(.043,.036,d));c=mix(c,vec3(1.4),smoothstep(.018,.012,length(v-vec2(-.022,.028))));if(abs(p.x)<.075)c*=.12;}\n` + ""; }
  if (bz === "doigts") [-0.40, -0.265, -0.13, 0.0].forEach((x, i) => { // quelqu'un d'autre sort du col
    const y = -0.93 + [-0.02, 0.015, 0.01, -0.02][i], z = Math.sqrt(0.39 - x * x), l = [0.15, 0.20, 0.19, 0.13][i], bout = [x * 1.04, y - l, z + 0.135];
    corps += U(`smin(cone(p,${v3(x * 0.9, y - 0.02, z - 0.16)},${v3(x, y + 0.03, z + 0.045)},.062,.064),cone(p,${v3(x, y + 0.03, z + 0.045)},${v3(...bout)},.064,.052),.03)`, P) + U(`ell(p,${v3(bout[0], bout[1] + 0.005, bout[2] + 0.045)},vec3(.034,.046,.020))`, mat("#E9C3A6", 0.15));
  });
  if (ex.includes("chaine")) corps += `{float a=atan(p.x,p.z-.05),k=6.2832/34.,i=floor(a/k);for(int j=0;j<2;j++){float w=(i+float(j))*k;vec3 b=vec3(sin(w)*.66,-1.42-.26*cos(w),.04+cos(w)*.76);U(length(p-b)-.058,${mat(OR, 0.7, 0.6)}.)}}\n`;
  if (ex.includes("appareil")) { const N1 = mat("#2B2336", 0.6), N2 = mat("#C9CBD6", 0.7, 0.5); corps += U("cap(vec3(abs(p.x),p.yz),vec3(.24,-1.62,.86),vec3(.55,-1.16,.34),.035)", mat("#7A4A2C", 0.3)) + U("min(boite(p,vec3(0,-1.80,.98),vec3(.36,.22,.12),.05),boite(p,vec3(0,-1.58,.98),vec3(.13,.07,.09),.03))", N1) + U("cyl(p,vec3(0,-1.81,1.05),vec3(0,-1.81,1.24),.165,.03)", N2) + oeil("p", [0, -1.81, 1.17], 0.142, "#2B6EC9", 0.60) + U("cyl(p,vec3(.24,-1.60,.98),vec3(.24,-1.54,.98),.045,.01)", mat(RED, 0.6)); }
  // ---------- peinture de la peau
  const lum = r.skin >= 3 ? 0.30 : 0.42;
  paint += `if(m==${P}&&length(q)<1.6){c=mix(c,c*vec3(1.25,.55,.50),${f(ex.includes("joues") ? 0.95 : lum)}*smoothstep(.33,.06,length((s-vec3(.55,-.20,.84))*vec3(1.,1.2,.6))));${bz === "sansnez" ? "" : "c=mix(c,c*vec3(1.2,.62,.56),.45*smoothstep(.26,.05,length(q-vec3(0,-.12,1.20))));"}\n`;
  if (r.noseColor) paint += "c=mix(c,vec3(.80,.16,.12),.72*smoothstep(.30,.16,length(q-vec3(0,-.10,1.12))));\n";
  if (ex.includes("coupdesoleil")) paint += "c=mix(c,vec3(.86,.17,.11),.62*smoothstep(.30,.18,length((s-vec3(.50,-.16,.86))*vec3(.9,1.4,.5))));c=mix(c,vec3(.86,.17,.11),.5*smoothstep(.75,.95,q.y));\n";
  if (ex.includes("rousseur")) paint += "{vec2 g=vec2(s.x,q.y)*15.;vec2 id=floor(g),l=fract(g)-.5;float h1=hash(vec3(id,3.));l-=vec2(h1-.5,hash(vec3(id,9.))-.5)*.5;if(h1>.30&&q.z>.4)c=mix(c,c*vec3(.66,.42,.30),.85*smoothstep(.24,.14,length(l))*smoothstep(.30,.18,length((s-vec3(.42,-.14,.90))*vec3(.8,1.5,.4))));}\n";
  paint += "}\n";
  if (mo === "grimace" || bz === "rictus") paint += `if(m==${mat("#FFFDF4", 0.7, 0, "oeil")}&&q.z>.4){float g=${bz === "rictus" ? `min(abs(fract(q.x*11.)-.5),abs(q.y-(${f(y0)})+.085-.62*q.x*q.x)*11.)` : bz === "quenottes" ? `min(abs(fract(q.x*15.)-.5),abs(fract((q.y-(${f(y0)})+.6*q.x*q.x)*15.)-.5))` : `min(abs(fract(q.x*8.5)-.5),abs(q.y-(${f(y0)})+.6*q.x*q.x)*8.)`};c=mix(vec3(.10,.03,.04),c,smoothstep(.02,.07,g));}\n`;
  const scene = `${DEDANS}
vec3 tete(vec3 p){vec3 q=p-vec3(0,${f((r.head === "long" ? -0.04 : -0.10) + cou)},0);q.xy=rot(${f(inc)})*q.xy;q.xz=rot(${f(yaw)})*q.xz;return q;}
float map(vec3 p){float d=1e5;gm=0.;vec3 q=tete(p),s=vec3(abs(q.x),q.yz);
if(length(q-vec3(0,.2,0))<2.15){
${s}} else d=min(d,length(q-vec3(0,.2,0))-1.85);
float cou=cone(p,vec3(0,${f(cou - 0.5)},-.10),vec3(0,-1.6,-.12),${cou ? ".30,.36" : ".44,.50"});U(cou,${P}.)
${corps}return d;}
void peinture(int m,vec3 p,vec3 n,inout vec3 c,inout float bri,inout float met){vec3 q=tete(p),s=vec3(abs(q.x),q.yz);
${paint}}
void verres(vec3 ro,vec3 rd,float t,inout vec3 k){${gl ? `for(int i=0;i<2;i++){float sg=i==0?-1.:1.;${gl.style === "monocle" ? "if(i==0)continue;" : ""}vec3 a=tete(ro),b=tete(ro+rd)-a;float u=(${f(zl)}-a.z)/b.z;if(u>t+.05)continue;vec3 h=a+b*u;vec2 v=vec2(sg*h.x-.375,h.y-.12);float e=${forme};if(e>-.01)continue;k=mix(k,vec3(.86,.93,1.),${gl.style === "aviateur" ? ".0" : ".08"});float w=v.x*sg+v.y*.75;float br=smoothstep(.03,.0,abs(w+.11)-.05)+.7*smoothstep(.02,.0,abs(w-.03)-.018);k=mix(k,vec3(1.),.30*br*smoothstep(-.01,-.06,e));}` : ""}}`;
  return [scene, mats, cou ? [0, 0.02, 9, 2.36] : [0, -0.23, 9, 2.05]];
}
const J = (color, style, accent) => ({ color, style, accent });
export const CAST = {
  rouge: [
    { name: "Gérard", bizarre: "noirs", skin: 1, head: "oval", hair: "brosse", hairColor: "noir", brows: "epais", eyes: "ronds", nose: "triangle", mous: { style: "guidon", color: "noir" }, mouth: "sourire", body: J(CREAM, "marin", NAVY) },
    { name: "Josette", bizarre: "bijoux", skin: 0, head: "poire", hair: "chignon", hairColor: "roux", brows: "haut", eyes: "ronds", look: -1.5, cils: 1, nose: "retrousse", mous: { style: "pointes", color: "roux" }, mouth: "rouge", body: J(TEAL, "pois", CREAM), extras: ["oreilles", "joues"] },
    { name: "Mamadou", bizarre: "front", skin: 3, head: "rond", hair: "chauve", hairColor: "gris", brows: "droit", browColor: "gris", eyes: "joie", nose: "boule", mous: { style: "gauloise", color: "gris" }, mouth: "dents", body: J(MUSTARD, "costume", NAVY) },
    { name: "Kevin", bizarre: "fente", skin: 1, head: "long", hair: "banane", hairColor: "brun", brows: "fronce", eyes: "miclos", nose: "crochet", mous: { style: "fine", color: "brun" }, mouth: "narquois", body: J(BLACK, "tshirt"), extras: ["chaine"] },
    { name: "Raymond", bizarre: "boutons", skin: 0, head: "carre", hair: "couronne", hairColor: "blanc", brows: "epais", browColor: "gris", eyes: "points", nose: "boule", noseColor: 1, mous: { style: "balai", color: "blanc" }, mouth: "o", body: J(OLIVE, "cardigan", CREAM), hat: { style: "beret", color: BLACK } },
    { name: "Sophie", bizarre: "double", skin: 4, head: "oval", hair: "afro", hairColor: "noir", brows: "haut", eyes: "grands", cils: 1, nose: "petit", mous: { style: "brosse", color: "noir" }, mouth: "narquois", body: J(MUSTARD, "roule"), extras: ["oreilles"] },
    { name: "Lucas", bizarre: "papillon", skin: 0, head: "long", hair: "raie", hairColor: "blond", brows: "droit", eyes: "ronds", look: 3, nose: "triangle", mous: { style: "pointes", color: "blond" }, mouth: "sourire", body: J(TEAL, "col", CREAM), extras: ["noeud", "rousseur"], accent2: MUSTARD },
    { name: "Bruno", bizarre: "quenottes", skin: 2, head: "carre", hair: "mulet", hairColor: "brun", brows: "fronce", eyes: "louche", nose: "crochet", mous: { style: "cheval", color: "brun" }, mouth: "grimace", body: J(NAVY, "tshirt"), hat: { style: "bandeau", color: CREAM } },
    { name: "Chef Paolo", bizarre: "larmes", skin: 2, head: "rond", hair: "brosse", hairColor: "noir", brows: "haut", eyes: "joie", nose: "boule", mous: { style: "guidon", color: "noir" }, mouth: "dents", body: J(WHITE, "col", CREAM), hat: { style: "toque", color: WHITE }, extras: ["joues"] },
  ],
  bleu: [
    { name: "Josiane", bizarre: "fixe", skin: 3, head: "oval", hair: "bob", hairColor: "blond", brows: "haut", eyes: "ronds", cils: 1, nose: "petit", mouth: "rouge", glasses: { style: "papillon", color: RED }, body: J(RED, "pois", CREAM), extras: ["oreilles"] },
    { name: "Professeur Martin", bizarre: "cou", skin: 0, head: "long", hair: "couronne", hairColor: "gris", brows: "epais", eyes: "points", nose: "crochet", mouth: "pince", glasses: { style: "demilune", color: OR }, body: J(MUSTARD, "costume", RED), extras: ["noeud"], accent2: RED },
    { name: "Théo", bizarre: "bouche", skin: 1, head: "rond", hair: "raie", hairColor: "brun", brows: "droit", eyes: "ronds", look: -2, nose: "petit", mouth: "o", glasses: { style: "carrees", color: BLACK }, body: J(ORANGE, "tshirt"), hat: { style: "casque", color: BLACK, color2: RED } },
    { name: "Aïcha", bizarre: "serrure", skin: 3, head: "poire", hair: "queue", hairColor: "noir", brows: "droit", eyes: "ronds", cils: 1, nose: "petit", mouth: "sourire", glasses: { style: "rondes", color: OR }, body: J(CREAM, "roule"), extras: ["oreilles"] },
    { name: "Jean-Pierre", bizarre: "loupe", skin: 0, head: "oval", hair: "chauve", hairColor: "roux", brows: "haut", browColor: "roux", eyes: "grands", nose: "boule", noseColor: 1, mouth: "dents", glasses: { style: "loupe", color: BLACK }, body: J(GREEN, "cardigan", CREAM), extras: ["rousseur"] },
    { name: "Johnny", bizarre: "lueur", skin: 2, head: "carre", hair: "banane", hairColor: "noir", brows: "fronce", eyes: "", nose: "triangle", mouth: "narquois", glasses: { style: "aviateur", color: OR }, body: J(RED, "col", CREAM), extras: ["chaine"] },
    { name: "Baron Hubert", bizarre: "fissure", skin: 0, head: "long", hair: "raie", hairColor: "blanc", brows: "haut", browColor: "gris", eyes: "ronds", nose: "crochet", mouth: "pince", glasses: { style: "monocle", color: OR }, body: J(CREAM, "costume", NAVY), extras: ["noeud"], accent2: NAVY },
    { name: "Clara", bizarre: "boucles", skin: 1, head: "oval", hair: "boucles", hairColor: "roux", brows: "haut", eyes: "ronds", cils: 1, nose: "retrousse", mouth: "langue", glasses: { style: "etoiles", color: ROSE }, body: J(MUSTARD, "pois", ROSE), extras: ["rousseur"] },
    { name: "Ousmane", bizarre: "horloge", skin: 4, head: "rond", hair: "afro", hairColor: "gris", brows: "droit", browColor: "gris", eyes: "ronds", nose: "boule", mouth: "sourire", glasses: { style: "epaisses", color: BLACK }, body: J(ORANGE, "roule") },
  ],
  touriste: [
    { name: "Kevin en vacances", bizarre: "rictus", skin: 0, head: "rond", hair: "brosse", hairColor: "blond", brows: "haut", eyes: "joie", nose: "boule", noseColor: 1, mouth: "dents", body: J(GREEN, "hawaii", YELLOW), hat: { style: "bob", color: CREAM, color2: RED }, extras: ["coupdesoleil", "appareil"] },
    { name: "Monique", bizarre: "mouche", skin: 1, head: "poire", hair: "boucles", hairColor: "blanc", brows: "haut", browColor: "gris", eyes: "ronds", cils: 1, nose: "petit", mouth: "o", body: J(ROSE, "tshirt"), hat: { style: "visiere", color: TURQ, color2: TURQ }, extras: ["creme", "joues"] },
    { name: "Dieter", bizarre: "sansnez", skin: 0, head: "carre", hair: "brosse", hairColor: "blond", brows: "droit", eyes: "", nose: "triangle", mouth: "sourire", glasses: { style: "aviateur", color: BLACK }, body: J(TURQ, "hawaii", ORANGE), hat: { style: "paille", color: "#E6BE62", color2: RED }, extras: ["coupdesoleil"] },
    { name: "Brenda", bizarre: "dessus", skin: 2, head: "oval", hair: "longs", hairColor: "blond", brows: "haut", eyes: "ronds", look: -2, cils: 1, nose: "petit", mouth: "rouge", body: J(ORANGE, "tshirt"), hat: { style: "lunettestete" }, extras: ["appareil"] },
    { name: "Gaston", bizarre: "zip", skin: 0, head: "long", hair: "couronne", hairColor: "gris", brows: "triste", browColor: "gris", eyes: "miclos", nose: "crochet", mouth: "zip", body: J(YELLOW, "tshirt"), hat: { style: "casquette", color: GREEN, color2: GREEN }, extras: ["goutte", "coupdesoleil"] },
    { name: "Yuki", bizarre: "fleur", skin: 1, head: "rond", hair: "bob", hairColor: "noir", brows: "haut", eyes: "clin", cils: 1, nose: "petit", mouth: "langue", body: J(TURQ, "pois", CREAM), hat: { style: "fleur", color: ROSE, color2: YELLOW }, extras: ["joues", "appareil"] },
    { name: "Roger", bizarre: "doigts", skin: 3, head: "rond", hair: "chauve", hairColor: "noir", brows: "epais", eyes: "louche", nose: "boule", mouth: "dents", body: J(RED, "roule"), hat: { style: "bonnet", color: BLUE, color2: CREAM }, extras: ["joues"] },
  ],
};
