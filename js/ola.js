// La ola del hero, viva: la foto se dibuja en WebGL dentro de la forma del logo.
// El agua corre (dos fases que se funden), el borde respira y el surfista queda firme.
// Si no hay WebGL, o la persona pidió menos movimiento, queda la versión quieta en SVG.
const CAJA = [140, 212, 452, 476];          // zona del logo que se ve
const FOTO = [-144, 205, 833, 555];         // dónde cae la foto, en unidades del logo

const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D foto,forma;uniform float t,fuerza;uniform vec4 caja,marco;
vec2 corriente(vec2 f){            // hacia dónde va el agua en cada punto de la foto
  float cara=smoothstep(.62,.30,f.y)*smoothstep(.62,.40,f.x);
  return vec2(1.,mix(.10,-.42,cara));
}
void main(){
  vec2 p=caja.xy+v*caja.zw;
  float cresta=smoothstep(620.,250.,p.y);
  vec2 borde=vec2(sin(p.y*.021-t*1.5)*4.8+sin(p.y*.047+t*2.1)*1.5, sin(p.x*.019-t*1.8)*7.6+sin(p.x*.043-t*2.6)*2.2)*mix(.35,1.,cresta)*fuerza;
  vec2 q=(p+borde-caja.xy)/caja.zw;
  float a=texture2D(forma,q).a;
  if(a<.004){gl_FragColor=vec4(0.);return;}
  vec2 f=(p-marco.xy)/marco.zw;
  f+=vec2(sin(t*.7)*.004,sin(t*1.25)*.0065)*fuerza;
  vec2 e=(f-vec2(.505,.452))/vec2(.105,.165);
  float agua=smoothstep(.75,1.5,length(e))*fuerza;
  f+=vec2(sin(f.y*46.-t*2.3),sin(f.x*38.+t*1.9))*.0016*agua;
  vec2 d=corriente(f)*.078*agua;
  float f1=fract(t*.26),f2=fract(t*.26+.5),m=abs(f1*2.-1.);
  vec3 c=mix(texture2D(foto,f-d*(f1-.5)).rgb,texture2D(foto,f-d*(f2-.5)).rgb,m);
  gl_FragColor=vec4(c*a,a);
}`;

export function olaViva(caja, { quieta = false, cuando = Promise.resolve() } = {}) {
  const lienzo = caja.querySelector('canvas');
  const gl = !quieta && lienzo.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return Promise.resolve(null);
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(pr, n);
  const textura = (unidad, fuente) => {
    gl.activeTexture(gl.TEXTURE0 + unidad); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, x]) => gl.texParameteri(gl.TEXTURE_2D, k, x));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);
  };
  gl.uniform4f(u('caja'), ...CAJA); gl.uniform4f(u('marco'), ...FOTO); gl.uniform1i(u('foto'), 0); gl.uniform1i(u('forma'), 1);
  const uT = u('t'), uF = u('fuerza');
  const forma = document.createElement('canvas'); const K = 2.4; forma.width = CAJA[2] * K; forma.height = CAJA[3] * K;
  const cx = forma.getContext('2d'); cx.scale(K, K); cx.translate(-CAJA[0], -CAJA[1]); cx.fill(new Path2D(document.getElementById('ola-forma').getAttribute('d')));
  textura(1, forma);
  const img = new Image(); img.src = innerWidth * Math.min(devicePixelRatio, 2) > 900 ? 'img/ola-l.webp' : 'img/ola-s.webp';
  return Promise.all([img.decode(), cuando]).then(() => {
    textura(0, img);
    let cuadro = 0, visible = true, t0 = performance.now(), desde = 0;
    const medir = () => { const r = Math.min(devicePixelRatio || 1, 1.75); const w = Math.round(caja.clientWidth * r), h = Math.round(caja.clientHeight * r); if (w && (w !== lienzo.width || h !== lienzo.height)) { lienzo.width = w; lienzo.height = h; gl.viewport(0, 0, w, h); } };
    const pintar = ahora => {
      const t = (ahora - t0) / 1000; desde ||= t;
      gl.uniform1f(uT, t); gl.uniform1f(uF, Math.min(1, (t - desde) / 1.4)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      cuadro = visible && !document.hidden ? requestAnimationFrame(pintar) : 0;
    };
    const seguir = () => { if (!cuadro && visible && !document.hidden) cuadro = requestAnimationFrame(pintar); };
    medir(); new ResizeObserver(medir).observe(caja);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); }).observe(caja);
    document.addEventListener('visibilitychange', seguir);
    lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); caja.classList.remove('viva'); visible = false; });
    pintar(performance.now()); caja.classList.add('viva');
    return true;
  });
}
