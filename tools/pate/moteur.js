// Atelier des personnages : chaque personnage est une sculpture (fonctions de distance). On calcule sa forme une fois, puis on la dessine
// façon bande dessinée : trait à l'encre, aplats, ombres en points de trame.
// Une matière : [couleur, brillance, métal, famille]. Familles : peau, poil, oeil, laine, ou rien.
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
const lin = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2).toFixed(4)).join(","); };
const tete = (scene, mats) => `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform vec2 uRes;uniform vec4 uCam;
${OUTILS}
float gm;
#define U(x,id) {float q_=(x);if(q_<d){d=q_;gm=id;}}
const vec3 COL[${mats.length}]=vec3[](${mats.map((m) => `vec3(${lin(m[0])})`).join(",")});
const float BRI[${mats.length}]=float[](${mats.map((m) => (m[1] ?? 0.15).toFixed(3)).join(",")});
const int FAM[${mats.length}]=int[](${mats.map((m) => ["", "peau", "poil", "oeil", "laine"].indexOf(m[3] || "")).join(",")});
const float MET[${mats.length}]=float[](${mats.map((m) => (m[2] ?? 0).toFixed(3)).join(",")});
${scene}
`;
// quatre petits programmes au lieu d'un gros : bien plus rapide à préparer pour la carte graphique
const DEB = `uniform sampler2D tP;uniform int uN;`;
const MARCHE = `uniform int uN;layout(location=0) out vec4 o;void main(){vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;vec3 ro=uCam.xyz,rd=normalize(vec3(uv*uCam.w,-uCam.z));
  float t=uCam.z-4.2,d=0.;bool ok=false;for(int i=0;i<uN;i++){d=map(ro+rd*t);if(d<.0012){ok=true;break;}t+=d*.82;if(t>uCam.z+3.)break;}
  o=ok||d<.012?vec4(ro+rd*t,floor(gm+.5)):vec4(0,0,0,-1);}`;
const NORM = DEB + `layout(location=0) out vec4 o;void main(){vec4 A=texelFetch(tP,ivec2(gl_FragCoord.xy),0);if(A.w<-.5)discard;vec3 n=vec3(0);for(int i=0;i<uN;i++){vec3 k=.5773*(2.*vec3((((i+3)>>1)&1),((i>>1)&1),(i&1))-1.);n+=k*map(A.xyz+k*.0035);}o=vec4(normalize(n),0);}`;
const OMBRE = DEB + `uniform sampler2D tN;layout(location=0) out vec4 o;void main(){ivec2 x=ivec2(gl_FragCoord.xy);vec4 A=texelFetch(tP,x,0);if(A.w<-.5)discard;vec3 p=A.xyz+texelFetch(tN,x,0).xyz*.02,l=vec3(-.4603,.6528,.6026);
  float r=1.,t=.04;for(int i=0;i<uN;i++){float h=map(p+l*t);r=min(r,7.*h/t);t+=clamp(h,.03,.22);if(r<.01||t>4.5)break;}r=clamp(r,0.,1.);o=vec4(r*r*(3.-2.*r));}`;
const CREUX = DEB + `uniform sampler2D tN;layout(location=0) out vec4 o;void main(){ivec2 x=ivec2(gl_FragCoord.xy);vec4 A=texelFetch(tP,x,0);if(A.w<-.5)discard;vec3 p=A.xyz,n=texelFetch(tN,x,0).xyz;
  float s=0.,k=1.;for(int i=1;i<uN;i++){float h=.05*float(i)*float(i)*.55+.02;s+=(h-map(p+n*h))*k;k*=.72;}o=vec4(clamp(1.-1.5*s,0.,1.));}`;
const DESSIN = `
uniform sampler2D tA,tB,tE;uniform float uTrait;out vec4 o;
const vec3 ENCRE=vec3(.106,.090,.188),L=vec3(-.4603,.6528,.6026);
bool dehors(ivec2 y){return y.x<0||y.y<0||y.x>=int(uRes.x)||y.y>=int(uRes.y);}
float trait(ivec2 x,float R,vec4 A,bool ok){float e=0.;for(int i=0;i<24;i++){float a=float(i)*.2618,r=R*(i%2==0?1.:.55);ivec2 y=x+ivec2(r*vec2(cos(a),sin(a)));if(dehors(y))continue;vec4 k=texelFetch(tA,y,0);bool t=k.w>-.5;
  if(t!=ok)return 1.;if(ok&&t&&((int(k.w+.5)!=int(A.w+.5)&&k.z>A.z-.01)||k.z-A.z>.13))e=1.;}return e;}
float pli(ivec2 x,float R,vec4 A,vec3 n){float e=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;ivec2 y=x+ivec2(R*vec2(cos(a),sin(a)));if(dehors(y))continue;vec4 k=texelFetch(tA,y,0);if(int(k.w+.5)==int(A.w+.5))e=max(e,1.-dot(n,normalize(texelFetch(tB,y,0).xyz)));}return e;}
void main(){ivec2 px=ivec2(gl_FragCoord.xy);vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;vec3 ro=uCam.xyz,rd=normalize(vec3(uv*uCam.w,-uCam.z));float ep=uRes.y/1240.;
  vec4 A=texelFetch(tA,px,0),E=texelFetch(tE,px,0);bool ok=A.w>-.5;
  if(!ok){float e=trait(px,6.5*ep*uTrait,A,false);o=vec4(ENCRE*e,e);return;}
  vec3 p=A.xyz,n=normalize(texelFetch(tB,px,0).xyz);int m=int(A.w+.5),f=FAM[m];float sh=E.x,ao=E.y,t=dot(p-ro,rd);
  vec3 c=COL[m];float bri=BRI[m],met=MET[m];peinture(m,p,n,c,bri,met);
  float dif=clamp(dot(n,L),0.,1.),fil=clamp(dot(n,normalize(vec3(.9,.15,.6)))*.6+.4,0.,1.),nh=clamp(dot(n,normalize(L-rd)),0.,1.),e=trait(px,4.*ep*uTrait,A,true);
  vec3 k;
  if(f==3){k=pow(clamp(c*1.1,0.,1.),vec3(1./2.2))*mix(.72,1.,smoothstep(.10,.14,dif*sh+.05));}
  else{float l=dif*sh*.9+.12*fil+(f==1?.10:0.),trame=length(fract(mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/(11.*ep))-.5);
    vec3 cl=pow(clamp(c*1.25,0.,1.),vec3(1./2.2)),so=cl*(f==1?vec3(.86,.64,.66):vec3(.62,.52,.72));
    k=mix(so,cl,smoothstep(-.03,.03,trame-(.60-.72*smoothstep(.16,.52,l))));
    k=mix(k,so*vec3(.72,.66,.80),1.-smoothstep(.20,.24,ao));
    k=mix(k,vec3(1.,.985,.94),smoothstep(0.,.012,nh-(f==2||f==4||bri<.2?1.1:f==1?.985:.955))*sh);
    float pl=pli(px,2.2*ep*uTrait,A,n);e=max(e,f==4?smoothstep(.30,.62,pl)*.55:smoothstep(.16,.30,pl)*(f==2?.75:.9));
    k*=.97+.05*bruit(vec3(gl_FragCoord.xy/ep*.35,1.));}
  verres(ro,rd,t,k);o=vec4(mix(k,ENCRE,e),1.);
}`;
function gls(W) { const cv = document.createElement("canvas"); cv.width = cv.height = W; const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }); if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("pas de flottants"); return [cv, gl]; }
function lance(gl, src) { const pr = gl.createProgram(); pr.hs = [[gl.VERTEX_SHADER, "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}"], [gl.FRAGMENT_SHADER, src]].map(([t, x]) => { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(pr, h); h.src = x; return h; }); gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr); return pr; }
async function pret(gl, pr) {
  const e = gl.getExtension("KHR_parallel_shader_compile"); if (e) while (!gl.getProgramParameter(pr, e.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 60));
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { const h = pr.hs[1], L = h.src.split("\n"); throw new Error((gl.getShaderInfoLog(h) || gl.getProgramInfoLog(pr) || "?").split("\n").slice(0, 8).map((x) => { const k = /0:(\d+)/.exec(x); return x + (k ? "  >> " + (L[k[1] - 1] || "").slice(0, 220) : ""); }).join("\n")); }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return pr;
}
function dessine(gl, pr, W, cam) { gl.viewport(0, 0, W, W); gl.uniform2f(gl.getUniformLocation(pr, "uRes"), W, W); gl.uniform4f(gl.getUniformLocation(pr, "uCam"), ...cam); gl.enable(gl.SCISSOR_TEST); const T = 200; for (let y = 0; y < W; y += T) for (let x = 0; x < W; x += T) { gl.scissor(x, y, T, T); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); } }
export async function photo(scene, mats, taille, cam, trait = 1, sur = 2) {
  const W = taille * sur, [cv, gl] = gls(W), base = tete(scene, mats), P = [MARCHE, NORM, OMBRE, CREUX, DESSIN].map((x) => lance(gl, base + x));
  const tx = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, W); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return x; };
  const [A, B, E] = [tx(), tx(), tx()], T = true, F = false;
  const passe = async (pr, sortie, entrees, n, masque) => {
    await pret(gl, pr); gl.bindFramebuffer(gl.FRAMEBUFFER, sortie ? gl.createFramebuffer() : null); if (sortie) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sortie, 0);
    entrees.forEach(([u, x], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(gl.getUniformLocation(pr, u), i); }); gl.uniform1i(gl.getUniformLocation(pr, "uN"), n); gl.uniform1f(gl.getUniformLocation(pr, "uTrait"), trait);
    gl.colorMask(...masque); dessine(gl, pr, W, cam); gl.colorMask(T, T, T, T); const e = gl.getError(); if (e) throw new Error("gl " + e);
  };
  await passe(P[0], A, [], 340, [T, T, T, T]); await passe(P[1], B, [["tP", A]], 4, [T, T, T, T]);
  await passe(P[2], E, [["tP", A], ["tN", B]], 40, [T, F, F, F]); await passe(P[3], E, [["tP", A], ["tN", B]], 6, [F, T, F, F]);
  await passe(P[4], null, [["tA", A], ["tB", B], ["tE", E]], 0, [T, T, T, T]);
  const out = document.createElement("canvas"); out.width = out.height = taille; const c = out.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(cv, 0, 0, taille, taille);
  gl.getExtension("WEBGL_lose_context")?.loseContext(); return out.toDataURL("image/png");
}
