// Postava v hero: scroll i kurzor (prst) smažou její stopu. Kreslí se jen při pohybu, bez WebGL zůstane fotka.
(function () {
  var hero = document.getElementById('hero'), foto = document.getElementById('hero-foto');
  var pl = hero.querySelector('canvas');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var gl, prog, uP, uR, tFoto, tCisto, tMaska, m, mc, zdroj = '', bezi = false, zivot = 0, cisto = new Image(), posl = null;

  var VS = 'attribute vec2 a;varying vec2 u;void main(){u=a*.5+.5;u.y=1.-u.y;gl_Position=vec4(a,0.,1.);}';
  var FS = 'precision highp float;varying vec2 u;uniform sampler2D f,c,m;uniform float p,r;' +
    'float h(float n){return fract(sin(n*91.345)*47453.21);}' +
    'void main(){' +
    'float a=h(floor(u.y*r)),b=h(floor(u.y*r*.27)+7.),d=h(floor(u.y*r*.07)+19.);' +
    'float n=a*.3+b*.4+d*.3;' +
    'float k=clamp(p*1.5-n*.5,0.,1.);' +
    'float w=texture2D(m,u).r;' +
    'k=max(k,clamp(w*1.7-n*.7,0.,1.));' +
    'vec3 s=vec3(0.);float o=k*(.12+.4*n);' +
    'for(int i=0;i<12;i++){float t=float(i)/11.;s+=texture2D(f,vec2(clamp(u.x+o*(t-.25),0.,1.),u.y)).rgb;}' +
    's/=12.;' +
    'gl_FragColor=vec4(mix(s,texture2D(c,u).rgb,smoothstep(.25,.95,k)),1.);}';

  function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
  function tex(i) {
    var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
      .forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    return t;
  }
  function nahraj(i, t, o) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, o); }

  function init() {
    gl = pl.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a');
    var a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['f', 'c', 'm'].forEach(function (n, i) { gl.uniform1i(gl.getUniformLocation(prog, n), i); });
    uP = gl.getUniformLocation(prog, 'p'); uR = gl.getUniformLocation(prog, 'r');
    tFoto = tex(0); tCisto = tex(1); tMaska = tex(2);
    m = document.createElement('canvas'); mc = m.getContext('2d');
    pl.addEventListener('webglcontextlost', function (e) { e.preventDefault(); gl = null; pl.classList.remove('bezi'); });
    priprav();
    addEventListener('resize', priprav);
    addEventListener('scroll', probud, { passive: true });
    hero.addEventListener('pointermove', kresli, { passive: true });
    hero.addEventListener('pointerleave', function () { posl = null; });
  }
  function priprav() {
    if (!gl) return;
    var d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(pl.clientWidth * d), v = Math.round(pl.clientHeight * d);
    var z = Math.min(1, 1920 / w); w = Math.round(w * z); v = Math.round(v * z);
    if (pl.width !== w || pl.height !== v) { pl.width = w; pl.height = v; gl.viewport(0, 0, w, v); m.width = 160; m.height = Math.round(160 * v / w); mc.fillStyle = '#000'; mc.fillRect(0, 0, m.width, m.height); }
    gl.uniform1f(uR, Math.max(120, pl.clientHeight / 3));
    if (zdroj !== foto.currentSrc) {
      zdroj = foto.currentSrc;
      var siroka = pl.clientWidth > pl.clientHeight;
      cisto = new Image();
      cisto.onload = function () { if (!gl) return; nahraj(0, tFoto, foto); nahraj(1, tCisto, cisto); snimek(); pl.classList.add('bezi'); };
      cisto.src = pl.getAttribute(siroka ? 'data-d' : 'data-m');
    } else probud();
  }
  function kresli(e) {
    var r = pl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * m.width, y = (e.clientY - r.top) / r.height * m.height;
    if (e.target.closest('a')) { posl = null; return; }
    var R = m.width * (r.width > r.height ? .055 : .13);
    var kroku = posl ? Math.min(12, Math.ceil(Math.hypot(x - posl[0], y - posl[1]) / (R * .4))) : 1;
    for (var i = 1; i <= kroku; i++) {
      var X = posl ? posl[0] + (x - posl[0]) * i / kroku : x, Y = posl ? posl[1] + (y - posl[1]) * i / kroku : y;
      var g = mc.createRadialGradient(X, Y, 0, X, Y, R);
      g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      mc.fillStyle = g; mc.fillRect(X - R, Y - R, 2 * R, 2 * R);
    }
    posl = [x, y]; zivot = 150; probud();
  }
  function probud() { if (!bezi && gl) { bezi = true; requestAnimationFrame(krok); } }
  function krok() {
    bezi = false;
    if (zivot > 0) { mc.fillStyle = 'rgba(0,0,0,.035)'; mc.fillRect(0, 0, m.width, m.height); if (--zivot === 0) { mc.fillStyle = '#000'; mc.fillRect(0, 0, m.width, m.height); } }
    snimek();
    if (zivot > 0) probud();
  }
  function snimek() {
    if (!gl) return;
    var v = hero.offsetHeight, p = Math.max(0, Math.min(1, (scrollY - v * .04) / (v * .58)));
    hero.style.setProperty('--p', p.toFixed(3));
    if (scrollY > v) return;
    nahraj(2, tMaska, m);
    gl.uniform1f(uP, p);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  if (document.readyState === 'complete') init(); else addEventListener('load', init);
})();
