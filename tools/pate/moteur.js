// Atelier de pâte à modeler : chaque personnage est une sculpture (fonctions de distance) éclairée et photographiée dans WebGL.
export const OUTILS = `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float bruit(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float sph(vec3 p,vec3 c,float r){return length(p-c)-r;}
float ell(vec3 p,vec3 c,vec3 r){p-=c;float a=length(p/r),b=length(p/(r*r));return a<.0001?-min(r.x,min(r.y,r.z)):a*(a-1.)/b;}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}
float cone(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(ra,rb,h);}
float boite(vec3 p,vec3 c,vec3 b,float r){vec3 q=abs(p-c)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cyl(vec3 p,vec3 a,vec3 b,float r,float e){vec3 ba=b-a,pa=p-a;float L=length(ba),t=dot(pa,ba)/L;float x=length(pa-ba/L*t)-r+e,y=abs(t-L*.5)-L*.5+e;return min(max(x,y),0.)+length(max(vec2(x,y),0.))-e;}
float torz(vec3 p,vec3 c,float R,float r){p-=c;return length(vec2(length(p.xy)-R,p.z))-r;}
float tory(vec3 p,vec3 c,float R,float r){p-=c;return length(vec2(length(p.xz)-R,p.y))-r;}
`;
export function shader(scene, mats) {
  const lin = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2).toFixed(4)).join(","); };
  return `#version 300 es
precision highp float;precision highp int;
uniform vec2 uRes;uniform vec4 uCam;out vec4 o;
${OUTILS}
float gm;
#define U(x,id) {float q_=(x);if(q_<d){d=q_;gm=id;}}
const vec3 COL[${mats.length}]=vec3[](${mats.map((m) => `vec3(${lin(m[0])})`).join(",")});
${scene}
const float BRI[${mats.length}]=float[](${mats.map((m) => (m[1] ?? 0.15).toFixed(3)).join(",")});
const float MET[${mats.length}]=float[](${mats.map((m) => (m[2] ?? 0).toFixed(3)).join(",")});
vec3 norm(vec3 p,float e){vec3 n=vec3(0);for(int i=0;i<4;i++){vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.);n+=k*map(p+k*e);}return normalize(n);}
float ombre(vec3 p,vec3 l){float r=1.,t=.04;for(int i=0;i<34;i++){float h=map(p+l*t);r=min(r,7.*h/t);t+=clamp(h,.03,.22);if(r<.01||t>4.5)break;}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
float creux(vec3 p,vec3 n){float s=0.,k=1.;for(int i=1;i<6;i++){float h=.05*float(i)*float(i)*.55+.02;s+=(h-map(p+n*h))*k;k*=.72;}return clamp(1.-1.5*s,0.,1.);}
vec3 ciel(vec3 r){float a=smoothstep(-.35,.9,r.y);vec3 c=mix(vec3(.16,.12,.17),vec3(.95,.93,.98),a);c+=vec3(1.6,1.45,1.2)*smoothstep(.80,.97,dot(r,normalize(vec3(-.55,.62,.56))));c+=vec3(.55,.6,.8)*smoothstep(.86,.98,dot(r,normalize(vec3(.85,.25,.45))));return c;}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  vec3 ro=vec3(uCam.x,uCam.y,uCam.z);vec3 rd=normalize(vec3(uv*uCam.w,-uCam.z));
  float t=uCam.z-4.2,d=0.;bool ok=false;
  for(int i=0;i<340;i++){d=map(ro+rd*t);if(d<.0012*1.){ok=true;break;}t+=d*.82;if(t>uCam.z+3.)break;}
  if(!ok&&d<.012)ok=true;
  if(!ok){o=vec4(0);return;}
  vec3 p=ro+rd*t;map(p);int m=int(gm+.5);
  vec3 n=norm(p,.0035);
  float grain=bruit(p*22.)+.5*bruit(p*47.);
  vec3 n2=normalize(n+(vec3(bruit(p*9.),bruit(p*9.+7.),bruit(p*9.+13.))-.5)*.10*(1.-MET[m]*.75)+(vec3(bruit(p*38.),bruit(p*38.+7.),bruit(p*38.+13.))-.5)*.07*(1.-MET[m]*.8));
  vec3 c=COL[m];float bri=BRI[m],met=MET[m];
  peinture(m,p,n,c,bri,met);
  vec3 L=normalize(vec3(-.55,.78,.72)),F=normalize(vec3(.9,.15,.6)),R1=normalize(vec3(.75,.35,-.75)),R2=normalize(vec3(-.9,.2,-.6));
  float sh=ombre(p+n*.02,L),ao=creux(p,n);
  float dif=clamp((dot(n2,L)+.18)/1.18,0.,1.),fil=clamp(dot(n2,F)*.6+.4,0.,1.),haut=.5+.5*n2.y;
  vec3 H=normalize(L-rd);float sp=pow(clamp(dot(n2,H),0.,1.),mix(18.,90.,bri))*bri;
  float fr=pow(1.-clamp(dot(n2,-rd),0.,1.),3.);
  vec3 lum=vec3(1.62,1.50,1.34)*dif*mix(.12,1.,sh)+vec3(.30,.33,.44)*fil*ao+mix(vec3(.24,.17,.20),vec3(.40,.42,.50),haut)*ao;
  vec3 k=c*lum*(1.-met);
  k+=c*c*vec3(.25,.10,.06)*(1.-met)*(1.-sh)*dif; // un peu de lumière qui traverse la pâte
  vec3 rf=reflect(rd,n2);k+=ciel(rf)*mix(vec3(.05+.5*fr)*bri,c*1.25,met)*mix(.35,1.,ao)*mix(.45,1.,sh);
  k+=vec3(1.5,1.4,1.25)*sp*sh;
  k+=(vec3(1.0,.95,.9)*pow(clamp(dot(n2,R1),0.,1.),2.)+vec3(.7,.8,1.)*pow(clamp(dot(n2,R2),0.,1.),2.))*fr*.55*ao;
  k*=mix(.90,1.05,grain/1.5);
  k=k*(1.+k*.10)/(1.+k*.34);
  k=pow(clamp(k,0.,1.),vec3(1./2.2));
  verres(ro,rd,t,k);
  o=vec4(k,1.);
}`;
}
export async function photo(scene, mats, taille = 640, cam = [0, 0, 9, 0.262], sur = 2) {
  const W = taille * sur, cv = document.createElement("canvas"); cv.width = cv.height = W;
  const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  const mk = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s) || "?"; const L = src.split("\n"); throw new Error(log.split("\n").slice(0, 8).map((e) => { const k = /0:(\d+)/.exec(e); return e + (k ? "  >> " + (L[k[1] - 1] || "").slice(0, 200) : ""); }).join("\n")); } return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}")); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, shader(scene, mats))); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error("lien : " + gl.getProgramInfoLog(pr));
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "a"), 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, W, W); gl.uniform2f(gl.getUniformLocation(pr, "uRes"), W, W); gl.uniform4f(gl.getUniformLocation(pr, "uCam"), ...cam);
  gl.enable(gl.SCISSOR_TEST); const px = new Uint8Array(4), T = 160;
  for (let y = 0; y < W; y += T) for (let x = 0; x < W; x += T) { gl.scissor(x, y, T, T); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  let src = cv; // réduction en deux temps, bords bien lisses
  const out = document.createElement("canvas"); out.width = out.height = taille; const c2 = out.getContext("2d"); c2.imageSmoothingQuality = "high"; c2.drawImage(src, 0, 0, taille, taille);
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return out.toDataURL("image/png");
}
