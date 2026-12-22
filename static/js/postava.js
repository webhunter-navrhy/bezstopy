// Postava ze světla: ostrá fotka + dosvit po řádcích. Kreslí se jen při pohybu (scroll, prst, příchod), v klidu stojí.
window.Postava = function (platno, o) {
  var gl = platno.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = [
    'precision highp float;uniform sampler2D F,T;uniform vec2 R;uniform vec4 B;uniform float p,t,D,G;uniform vec3 K;',
    'float h(float n){return fract(sin(n*12.9898)*43758.547);}',
    'vec3 barva(float l){vec3 a=vec3(.008,.055,.12),b=vec3(.20,.33,.10),c=vec3(.725,.89,.29),d=vec3(.97,1.,.88);',
    ' return l<.34?mix(a,b,l/.34):l<.72?mix(b,c,(l-.34)/.38):mix(c,d,(l-.72)/.28);}',
    'float lum(vec2 q){return q.x<0.||q.x>1.?0.:texture2D(F,vec2(q.x*.5,q.y)).r;}',
    'float mas(vec2 q){return q.x<0.||q.x>1.?0.:texture2D(F,vec2(.5+q.x*.5,q.y)).r;}',
    'void main(){',
    ' vec2 c=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);vec2 f=(c-B.xy)/B.zw;',
    ' if(f.y<0.||f.y>1.||f.x>1.25){gl_FragColor=vec4(0.);return;}',
    ' float r1=h(floor(f.y*G)),r2=h(floor(f.y*G*.23)+31.),r3=h(floor(f.y*41.)+77.),r4=h(floor(f.y*13.)+5.);',
    ' float n=r1*.18+r2*.32+r3*.5;',
    ' float bl=K.z*exp(-pow((c.y-K.y)/(B.w*.085),2.))*smoothstep(-.9,.5,1.-abs(f.x-K.x));',
    ' float k=clamp(p*1.7-n*.7,0.,1.);k=clamp(max(k,bl*(.35+.65*n)),0.,1.);',
    // tělo: vpředu ostré, vzadu se trhá do pruhů
    ' float zad=smoothstep(.72,.05,f.x);float L=(.012+.11*r3*r3)*zad+k*(.25+.5*n);',
    ' float l=0.,m=0.,w=0.;for(int i=0;i<18;i++){float s=float(i)/17.;float g=1.-.75*s;vec2 q=vec2(f.x+s*L+k*.12*n,f.y);l+=lum(q)*g;m+=mas(q)*g;w+=g;}l/=w;m/=w;',
    ' float vlak=.86+.28*(r1-.5)*(.35+zad);',
    ' float telo=l*vlak*(1.-smoothstep(.35,1.,k));float kryt=m*(1.-smoothstep(.2,.85,k));',
    // dosvit za postavou
    ' float fx=f.x<.3?.3-(.3-f.x)*D:f.x;float dl=.45+.9*r4*r3+.5*r2;',
    ' float x=1.-(1.-fx)/dl+.02*t*(r2-.5)+k*.35;',
    ' float st=texture2D(T,vec2(clamp((x+2.2)/3.2,0.,1.),f.y)).r*step(f.x,.995);',
    ' float nit=pow(r1,2.2)*.75+pow(r2,3.)*.6+.12;st*=nit*(.6+.55*r4);',
    ' st*=smoothstep(-2.2,-.2,x)*(1.-smoothstep(.45,1.,k))*(1.+k*.9);',
    ' float z=0.;for(int i=0;i<14;i++)z=max(z,mas(vec2(f.x+float(i)*.05,f.y)));st*=max(smoothstep(.2,.7,z),1.-smoothstep(.30,.42,f.x));',
    ' st*=mix(1.,.0,smoothstep(.0,.55,m)*(1.-k));',
    ' vec3 C=barva(clamp(telo*1.08,0.,1.))*kryt+barva(clamp(.30+st*.8,0.,1.))*st*1.25;',
    ' float A=clamp(max(kryt,st*.9),0.,1.);gl_FragColor=vec4(min(C,vec3(1.)),A);}'].join('\n');
  function sh(ty, s) { var x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; }
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  function U(n) { return gl.getUniformLocation(pr, n); }
  var u = {}; 'F T R B p t D G K'.split(' ').forEach(function (n) { u[n] = U(n); });
  var ob = [new Image(), new Image()], hotovo = 0, S = { p: 0, t: 0, kx: 0, ky: 0, ks: 0 }, dpr = 1, ceka = false, api;
  function tex(i) {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, ob[i]);
  }
  function velikost() {
    dpr = Math.min(devicePixelRatio || 1, o.dpr || 2); var W = Math.round(platno.clientWidth * dpr), H = Math.round(platno.clientHeight * dpr);
    if (platno.width !== W || platno.height !== H) { platno.width = W; platno.height = H; }
    gl.viewport(0, 0, W, H);
  }
  function kresli() {
    ceka = false; if (hotovo < 2) return;
    var W = platno.clientWidth, H = platno.clientHeight, b = o.misto(W, H), w = b.h * 820 / 1400;
    gl.uniform1i(u.F, 0); gl.uniform1i(u.T, 1); gl.uniform2f(u.R, platno.width, platno.height);
    gl.uniform4f(u.B, b.x * dpr, b.y * dpr, w * dpr, b.h * dpr); gl.uniform1f(u.p, S.p); gl.uniform1f(u.t, S.t);
    gl.uniform1f(u.D, b.d || .8); gl.uniform1f(u.G, Math.min(620, b.h * dpr / 1.6)); gl.uniform3f(u.K, (S.kx - b.x) / w, S.ky * dpr, S.ks);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function kresliBrzy() { if (!ceka) { ceka = true; requestAnimationFrame(kresli); } }
  ob.forEach(function (i, n) { i.onload = function () { tex(n); if (++hotovo === 2) { velikost(); kresli(); o.hotovo && o.hotovo(api); } }; i.src = n ? o.stopa : o.foto; });
  addEventListener('resize', function () { velikost(); kresliBrzy(); });
  return api = { S: S, kresli: kresliBrzy, ted: kresli };
};
