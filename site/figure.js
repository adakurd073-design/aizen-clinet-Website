// Draws a player with cosmetics live with WebGL. shapes.js builds the shapes in the background,
// so turning stays smooth even when an outfit has many pieces.

const VS = `#version 300 es
in vec3 p; in vec2 uv; in vec4 c; uniform mat4 m; out vec2 t; out vec4 k;
void main() { gl_Position = m * vec4(p, 1); t = uv; k = c.bgra; }`;
const FS = `#version 300 es
precision mediump float;
in vec2 t; in vec4 k; uniform sampler2D s; uniform float cut; out vec4 o;
void main() { vec4 x = texture(s, t); if (x.a < cut) discard; x *= k; if (x.a < .002) discard; o = vec4(x.rgb * x.a, x.a); }`;
const GLOW = 2;

// camera: [height it looks at, distance, tilt, zoom]. still: no motion wanted, so draw again only when something changes.
// shown(ids) runs when an outfit appears.
export function start(box, [HIGH, FAR, TILT, LENS], still, shown, failed) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const U = n => gl.getUniformLocation(program, n), uM = U('m'), uCut = U('cut');
  const points = gl.createBuffer(), colors = gl.createBuffer(), order = gl.createBuffer();
  const attr = (name, size, type, norm, stride, at) => { const l = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type, norm, stride, at); };
  gl.bindBuffer(gl.ARRAY_BUFFER, points); attr('p', 3, gl.FLOAT, false, 20, 0); attr('uv', 2, gl.FLOAT, false, 20, 12);
  gl.bindBuffer(gl.ARRAY_BUFFER, colors); attr('c', 4, gl.UNSIGNED_BYTE, true, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);

  const textures = {};
  const load = name => textures[name] ||= new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      textures[name].ready = t; done();
    };
    img.onerror = fail; img.src = `img/tex/${name}.webp`;
  });

  // Far to near, so see-through parts blend in the right order. Each batch is sorted on its own.
  let index = new Uint32Array(0), depths = new Float32Array(0), slot = new Uint16Array(0);
  const STEPS = 2048, counts = new Uint32Array(STEPS);
  const sort = (d, from, quads, eye, f) => {
    let lo = Infinity, hi = -Infinity;
    for (let q = 0; q < quads; q++) {
      let v = 0;
      for (let k = 0, i = (from + q) * 20; k < 4; k++, i += 5) v += (d[i] - eye[0]) * f[0] + (d[i + 1] - eye[1]) * f[1] + (d[i + 2] - eye[2]) * f[2];
      depths[q] = v; if (v < lo) lo = v; if (v > hi) hi = v;
    }
    const scale = (STEPS - 1) / (hi - lo || 1);
    counts.fill(0);
    for (let q = 0; q < quads; q++) { slot[q] = (hi - depths[q]) * scale; counts[slot[q]]++; }
    for (let i = 0, sum = 0; i < STEPS; i++) { const n = counts[i]; counts[i] = sum; sum += n; }
    for (let q = 0; q < quads; q++) {
      const v = (from + q) * 4; let i = (from + counts[slot[q]]++) * 6;
      index[i++] = v; index[i++] = v + 1; index[i++] = v + 2; index[i++] = v; index[i++] = v + 2; index[i] = v + 3;
    }
  };

  let sharp = Math.min(devicePixelRatio || 1, 2), yaw = 0, wanted = '', now = '', shape = null, busy = false;
  const resize = () => {
    const w = Math.round(box.clientWidth * sharp), h = Math.round(box.clientHeight * sharp);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; paint(); }
  };
  // yaw 0 looks at the front of the player
  const camera = () => {
    const cp = Math.cos(TILT), sp = Math.sin(TILT), s = Math.sin(yaw), c = Math.cos(yaw), f = [-s * cp, -sp, c * cp];
    return { f, r: [-c, 0, -s], u: [-s * sp, cp, c * sp], eye: [-f[0] * FAR, HIGH - f[1] * FAR, -f[2] * FAR] };
  };
  const paint = () => {
    if (!shape) return;
    const { f, r, u, eye } = camera(), dot = v => -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]);
    const near = 1, far = 20, y = LENS * 2, x = y * canvas.height / canvas.width, a = (far + near) / (far - near), b = -2 * far * near / (far - near);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(uM, false, [r[0] * x, u[0] * y, f[0] * a, f[0], r[1] * x, u[1] * y, f[1] * a, f[1], r[2] * x, u[2] * y, f[2] * a, f[2], dot(r) * x, dot(u) * y, dot(f) * a + b, dot(f)]);
    for (const p of shape.parts) sort(shape.data, p.from, p.quads, eye, f);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index.subarray(0, shape.quads * 6), gl.STREAM_DRAW);
    for (const p of shape.parts) {
      gl.bindTexture(gl.TEXTURE_2D, textures[p.texture].ready);
      gl.depthMask(p.mode === 0); gl.uniform1f(uCut, p.mode === GLOW ? 0 : .1);
      gl.drawElements(gl.TRIANGLES, p.quads * 6, gl.UNSIGNED_INT, p.from * 24);
    }
  };
  const worker = new Worker('shapes.js', { type: 'module' });
  worker.onerror = failed;
  let time = 0, spare = null;
  const ask = () => { if (busy || !wanted) return; busy = true; worker.postMessage({ ids: wanted, time, eye: camera().eye, spare }, spare ? [spare] : []); spare = null; };
  worker.onmessage = async ({ data: { ids, parts, quads, buffer } }) => {
    try { await Promise.all(parts.map(p => load(p.texture))); } catch (e) { return failed(e); }
    busy = false;
    if (ids !== wanted) { spare = buffer; return ask(); }
    spare = shape?.data.buffer;
    shape = { parts, quads, data: new Float32Array(buffer, 0, quads * 20) };
    if (depths.length < quads) { index = new Uint32Array(quads * 9); depths = new Float32Array(quads * 1.5 | 0); slot = new Uint16Array(quads * 1.5 | 0); }
    gl.bindBuffer(gl.ARRAY_BUFFER, points); gl.bufferData(gl.ARRAY_BUFFER, shape.data, gl.STREAM_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, colors); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(buffer, quads * 80, quads * 16), gl.STREAM_DRAW);
    if (now !== ids) { now = ids; shown(ids); }
    if (still) paint();
  };
  const watch = new ResizeObserver(resize); watch.observe(box); resize();
  return {
    canvas,
    draw(turn, t) { yaw = turn; time = t; ask(); paint(); },
    wear(ids) { wanted = ids; ask(); },
    // Carry on in another box
    move(to) { if (to === box) return; watch.disconnect(); box = to; box.append(canvas); watch.observe(box); resize(); },
    get ids() { return now; },
    stop() { worker.terminate(); watch.disconnect(); canvas.remove(); },
    get sharp() { return sharp; }, set sharp(v) { sharp = v; resize(); },
  };
}
