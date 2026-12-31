import * as THREE from 'three';

const P = new URLSearchParams(location.search);
const SCENE = P.get('s') || 'finance';
const W = +(P.get('w') || 1920), H = +(P.get('h') || 1080), DPR = +(P.get('dpr') || 1);

// ---------- 난수 ----------
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng({ finance: 11, dusk: 29, renewal: 7, avenue: 53 }[SCENE] || 1);
const rr = (a, b) => a + (b - a) * R();
const pick = arr => arr[Math.floor(R() * arr.length)];

// ---------- 장면 설정 ----------
const CFG = {
  finance: { skyTop: '#5f8fd0', skyHor: '#dfe8f0', fog: '#cfdbe6', fogNear: 900, fogFar: 5200, sun: '#fff4e2', sunI: 3.6, sunPos: [-900, 1200, 500], hemiSky: '#bcd4f0', hemiGround: '#5a5f55', hemiI: 0.95, cam: [430, 330, 620], look: [20, 90, -560], fov: 46, night: 0 },
  dusk:    { skyTop: '#6a98d4', skyHor: '#e2e9ee', fog: '#d3dce4', fogNear: 800, fogFar: 4800, sun: '#fff3e0', sunI: 3.4, sunPos: [900, 1100, 300], hemiSky: '#bfd5ee', hemiGround: '#58604f', hemiI: 1.0, cam: [-60, 300, 560], look: [40, 40, -600], fov: 50, night: 0 },
  renewal: { skyTop: '#6c9bd6', skyHor: '#e4ebf0', fog: '#d8e0e6', fogNear: 700, fogFar: 4600, sun: '#fff0dc', sunI: 3.0, sunPos: [1100, 800, 700], hemiSky: '#c6d6ee', hemiGround: '#5e5a4e', hemiI: 1.15, cam: [-420, 230, 420], look: [60, 30, -420], fov: 48, night: 0 },
  avenue:  { skyTop: '#6d95c8', skyHor: '#e6ebf0', fog: '#d9dfe6', fogNear: 500, fogFar: 3600, sun: '#fff2e0', sunI: 2.9, sunPos: [-700, 900, -300], hemiSky: '#c3d3ea', hemiGround: '#55544e', hemiI: 1.25, cam: [30, 95, 620], look: [10, 40, -300], fov: 50, night: 0 },
}[SCENE];

// ---------- 렌더러 ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(DPR);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = CFG.night ? 0.95 : 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(CFG.fog, CFG.fogNear, CFG.fogFar);
const camera = new THREE.PerspectiveCamera(CFG.fov, W / H, 2, 9000);
camera.position.set(...CFG.cam);
camera.lookAt(...CFG.look);

// 하늘
function makeSky() {
  const g = new THREE.SphereGeometry(8000, 48, 24);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(CFG.skyTop) }, hor: { value: new THREE.Color(CFG.skyHor) }, sunDir: { value: new THREE.Vector3(...CFG.sunPos).normalize() }, sunCol: { value: new THREE.Color(CFG.sun) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
    fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol;
      void main(){ float h = max(vP.y, 0.0); vec3 c = mix(hor, top, pow(h, 0.55));
        float s = max(dot(normalize(vP), sunDir), 0.0); c += sunCol * (pow(s, 8.0)*0.25 + pow(s, 200.0)*0.8);
        if (vP.y < 0.0) c = hor; gl_FragColor = vec4(c, 1.0); }`,
  });
  return new THREE.Mesh(g, m);
}
const sky = makeSky();
scene.add(sky);

// 환경 반사(하늘)
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene(); envScene.add(makeSky());
const groundEnv = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000), new THREE.MeshBasicMaterial({ color: CFG.night ? '#2a2430' : '#6b6e70' }));
groundEnv.rotation.x = -Math.PI / 2; groundEnv.position.y = -50; envScene.add(groundEnv);
scene.environment = pmrem.fromScene(envScene, 0.02).texture;

// 빛
const hemi = new THREE.HemisphereLight(CFG.hemiSky, CFG.hemiGround, CFG.hemiI); scene.add(hemi);
const sun = new THREE.DirectionalLight(CFG.sun, CFG.sunI);
sun.position.set(...CFG.sunPos); sun.target.position.set(0, 0, -300);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
const sc = sun.shadow.camera; sc.left = -1700; sc.right = 1700; sc.top = 1700; sc.bottom = -1700; sc.near = 10; sc.far = 5000;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 1.5;
scene.add(sun, sun.target);

// ---------- 텍스처 ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// 한 칸 = 가로 4m x 세로 3.6m 창. 텍스처 하나 = 8칸 x 8층
const FLOOR = 3.6, BAY = 4, TX = 8, TY = 8;
function facade({ base, glass, frame, lit = 0, glassVar = 0.15, bandH = 0.25, pattern = 'grid', litCol = ['#ffd9a0', '#ffe8c4', '#fff2dd', '#ffcf8a'] }, emissive = false) {
  return canvasTex(512, 512, (g, w, h) => {
    const cw = w / TX, ch = h / TY;
    g.fillStyle = emissive ? '#000' : base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < TY; y++) for (let x = 0; x < TX; x++) {
      const wx = x * cw, wy = y * ch;
      let gx = wx + cw * 0.08, gy = wy + ch * bandH, gw = cw * 0.84, gh = ch * (0.92 - bandH);
      if (pattern === 'curtain') { gx = wx + 1.5; gy = wy + ch * 0.08; gw = cw - 3; gh = ch * 0.84; }
      if (pattern === 'apt') { gx = wx + cw * 0.06; gy = wy + ch * 0.32; gw = cw * 0.88; gh = ch * 0.5; }
      const on = R() < lit * (CFG.night ? 0.55 : 1);
      if (emissive) {
        if (on) { g.fillStyle = pick(litCol); g.globalAlpha = 0.55 + R() * 0.45; g.fillRect(gx, gy, gw, gh); g.globalAlpha = 1; }
        continue;
      }
      const c = new THREE.Color(glass); c.offsetHSL(0, 0, (R() - 0.5) * glassVar);
      const grad = g.createLinearGradient(gx, gy, gx + gw, gy + gh);
      grad.addColorStop(0, '#' + c.clone().offsetHSL(0, 0, 0.06).getHexString()); grad.addColorStop(1, '#' + c.getHexString());
      g.fillStyle = grad; g.fillRect(gx, gy, gw, gh);
      if (pattern === 'apt') { g.fillStyle = frame; g.fillRect(wx, wy + ch * 0.82, cw, ch * 0.1); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(wx, wy + ch * 0.9, cw, ch * 0.04); }
      g.strokeStyle = frame; g.lineWidth = pattern === 'curtain' ? 1.2 : 2; g.strokeRect(gx, gy, gw, gh);
      if (pattern !== 'apt') { g.beginPath(); g.moveTo(gx + gw / 2, gy); g.lineTo(gx + gw / 2, gy + gh); g.stroke(); }
    }
    if (pattern === 'curtain') { g.fillStyle = frame; for (let y = 0; y < TY; y++) g.fillRect(0, y * ch, w, 2.2); }
  });
}
function roughTex(glassRough, wallRough, pattern) {
  return canvasTex(512, 512, (g, w, h) => {
    const cw = w / TX, ch = h / TY;
    g.fillStyle = `rgb(${wallRough},${wallRough},${wallRough})`; g.fillRect(0, 0, w, h);
    g.fillStyle = `rgb(${glassRough},${glassRough},${glassRough})`;
    for (let y = 0; y < TY; y++) for (let x = 0; x < TX; x++) {
      if (pattern === 'curtain') g.fillRect(x * cw + 1.5, y * ch + ch * 0.08, cw - 3, ch * 0.84);
      else if (pattern === 'apt') g.fillRect(x * cw + cw * 0.06, y * ch + ch * 0.32, cw * 0.88, ch * 0.5);
      else g.fillRect(x * cw + cw * 0.08, y * ch + ch * 0.25, cw * 0.84, ch * 0.67);
    }
  }, false);
}

const STYLES = {
  glassBlue:  { base: '#9aa7b4', glass: '#3e5a78', frame: '#c9d0d6', pattern: 'curtain', glassVar: 0.12, lit: 0.45, metal: 0.55 },
  glassTeal:  { base: '#8fa0a4', glass: '#43666f', frame: '#b7c2c4', pattern: 'curtain', glassVar: 0.14, lit: 0.4, metal: 0.55 },
  glassDark:  { base: '#6b737c', glass: '#26313f', frame: '#8a939c', pattern: 'curtain', glassVar: 0.1, lit: 0.5, metal: 0.6 },
  glassSilver:{ base: '#b8bfc6', glass: '#6f8396', frame: '#dfe3e6', pattern: 'curtain', glassVar: 0.16, lit: 0.4, metal: 0.5 },
  office:     { base: '#d6d0c4', glass: '#3a4654', frame: '#cfc8ba', pattern: 'grid', glassVar: 0.12, lit: 0.55, metal: 0.15 },
  officeGray: { base: '#a9adb1', glass: '#2f3a46', frame: '#b8bcc0', pattern: 'grid', glassVar: 0.1, lit: 0.5, metal: 0.15 },
  brick:      { base: '#9b6a55', glass: '#2e3640', frame: '#c9b9a8', pattern: 'grid', glassVar: 0.1, lit: 0.5, metal: 0.05, bandH: 0.3 },
  apt:        { base: '#eeece6', glass: '#55687c', frame: '#f4f2ec', pattern: 'apt', glassVar: 0.12, lit: 0.6, metal: 0.05 },
  aptCream:   { base: '#ece3d2', glass: '#5a6b7a', frame: '#f2ebdd', pattern: 'apt', glassVar: 0.12, lit: 0.6, metal: 0.05 },
};
const matCache = {};
function facadeMat(name) {
  if (matCache[name]) return matCache[name];
  const s = STYLES[name];
  const m = new THREE.MeshStandardMaterial({
    map: facade(s), roughnessMap: roughTex(s.pattern === 'curtain' ? 40 : 60, 230, s.pattern),
    roughness: 1, metalness: s.metal, envMapIntensity: CFG.night ? 0.6 : 1.0,
  });
  if (CFG.night) { m.emissiveMap = facade(s, true); m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = 0.9; }
  return (matCache[name] = m);
}
const roofMat = new THREE.MeshStandardMaterial({ color: '#8d8f8e', roughness: 0.95 });
const roofDark = new THREE.MeshStandardMaterial({ color: '#5d6266', roughness: 0.9 });

// 건물(UV를 실제 크기에 맞춰 창 간격이 일정하게)
const boxCache = new Map();
function building(x, z, w, d, h, style, roof = roofMat) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.attributes.uv;
  const ox = Math.floor(R() * TX) / TX, oy = 0;
  for (let f = 0; f < 6; f++) {
    const faceW = (f < 2) ? d : (f < 4 ? w : w);
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      if (f === 2 || f === 3) { uv.setXY(k, uv.getX(k) * 0.1, uv.getY(k) * 0.1); continue; }
      uv.setXY(k, uv.getX(k) * faceW / (BAY * TX) + ox, uv.getY(k) * h / (FLOOR * TY) + oy);
    }
  }
  const fm = facadeMat(style);
  const mesh = new THREE.Mesh(geo, [fm, fm, roof, roof, fm, fm]);
  mesh.position.set(x, h / 2, z);
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
  // 옥상 설비
  if (h > 25 && R() < 0.85) {
    const n = 1 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const bw = rr(w * 0.15, w * 0.4), bd = rr(d * 0.15, d * 0.4), bh = rr(2, 6);
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), roofDark);
      b.position.set(x + rr(-w / 2 + bw / 2, w / 2 - bw / 2), h + bh / 2, z + rr(-d / 2 + bd / 2, d / 2 - bd / 2));
      b.castShadow = true; scene.add(b);
    }
  }
  // 저층부 (상가)
  if (h > 40 && R() < 0.5) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(w + 8, 10, d + 8), new THREE.MeshStandardMaterial({ color: '#c9c6bf', roughness: 0.8 }));
    pod.position.set(x, 5, z); pod.castShadow = pod.receiveShadow = true; scene.add(pod);
  }
  return mesh;
}
// 계단식 고층 타워
function tower(x, z, w, d, h, style) {
  building(x, z, w, d, h * 0.62, style);
  const m2 = building(x, z, w * 0.82, d * 0.82, h * 0.86, style);
  const m3 = building(x, z, w * 0.62, d * 0.62, h, style);
  if (R() < 0.6) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.4, h * 0.12, 8), new THREE.MeshStandardMaterial({ color: '#b9bec4', metalness: 0.6, roughness: 0.4 }));
    sp.position.set(x, h + h * 0.06, z); scene.add(sp);
  }
}

// 지면
const groundMat = new THREE.MeshStandardMaterial({ color: '#62656a', roughness: 0.95 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), groundMat);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

const walkMat = new THREE.MeshStandardMaterial({ color: '#b3afa6', roughness: 0.9 });
const grassMat = new THREE.MeshStandardMaterial({ color: '#5d7a45', roughness: 1 });
const dirtMat = new THREE.MeshStandardMaterial({ color: '#9c8466', roughness: 1 });
const waterMat = new THREE.MeshStandardMaterial({ color: '#3c5a6c', roughness: 0.12, metalness: 0.2, envMapIntensity: 1.2 });
function plate(x, z, w, d, mat, y = 0.4) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, y, d), mat);
  m.position.set(x, y / 2, z); m.receiveShadow = true; scene.add(m); return m;
}

// 나무 / 자동차 (인스턴스)
const trees = [], cars = [], lights = [];
function addTree(x, z, s = 1) { trees.push([x, z, s * rr(0.8, 1.3)]); }
function flushInstances() {
  const leafCols = ['#3f5f32', '#4d6e38', '#58763f', '#3a5530', '#62803f'];
  const tg = new THREE.IcosahedronGeometry(4.2, 1);
  const tm = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true });
  const im = new THREE.InstancedMesh(tg, tm, trees.length);
  const trunkG = new THREE.CylinderGeometry(0.4, 0.5, 4, 5);
  const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: '#4a3a2c' }), trees.length);
  const o = new THREE.Object3D();
  trees.forEach(([x, z, s], i) => {
    o.position.set(x, 4 + 3.5 * s, z); o.scale.set(s, s * rr(1, 1.35), s); o.rotation.y = R() * 6; o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    im.setColorAt(i, new THREE.Color(pick(leafCols)).offsetHSL(0, 0, (R() - 0.5) * 0.06));
    o.position.set(x, 2, z); o.scale.set(1, 1, 1); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
  });
  im.castShadow = true; im.receiveShadow = true; scene.add(im, trunks);
  const carCols = ['#f2f2f2', '#e9e9e9', '#1c1d20', '#2b2e33', '#8d939a', '#b6bbc0', '#6f1e22', '#22385e', '#f4f4f0'];
  const cg = new THREE.BoxGeometry(4.4, 1.5, 1.9);
  const cm = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.4 });
  const ci = new THREE.InstancedMesh(cg, cm, cars.length);
  cars.forEach(([x, z, rot], i) => { o.position.set(x, 0.95, z); o.rotation.set(0, rot, 0); o.scale.set(1, 1, 1); o.updateMatrix(); ci.setMatrixAt(i, o.matrix); ci.setColorAt(i, new THREE.Color(pick(carCols))); });
  ci.castShadow = true; scene.add(ci);
  if (CFG.night && cars.length) {
    const lg = new THREE.SphereGeometry(0.55, 6, 4);
    const lm = new THREE.MeshBasicMaterial({ color: '#ffe0b0', fog: true });
    const rm = new THREE.MeshBasicMaterial({ color: '#ff4a3a' });
    const li = new THREE.InstancedMesh(lg, lm, cars.length), ri = new THREE.InstancedMesh(lg, rm, cars.length);
    cars.forEach(([x, z, rot], i) => {
      const dx = Math.cos(rot) * 2.3, dz = -Math.sin(rot) * 2.3;
      o.position.set(x + dx, 1, z + dz); o.rotation.set(0, 0, 0); o.updateMatrix(); li.setMatrixAt(i, o.matrix);
      o.position.set(x - dx, 1, z - dz); o.updateMatrix(); ri.setMatrixAt(i, o.matrix);
    });
    scene.add(li, ri);
  }
}

// 도로 차선
const lineMat = new THREE.MeshBasicMaterial({ color: '#d9d9d2' });
function roadLines(x1, z1, x2, z2) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.35), lineMat);
  m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(-(z2 - z1), x2 - x1);
  m.position.set((x1 + x2) / 2, 0.06, (z1 + z2) / 2); scene.add(m);
}

// 먼 산
function mountains(z, amp, col, xoff = 0, haze = 0.45) {
  const g = new THREE.PlaneGeometry(16000, 1800, 400, 60);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + xoff, y = pos.getY(i);
    const t = (y + 900) / 1800;
    let n = Math.sin(x / 1100) * 0.45 + Math.sin(x / 430 + 1.3) * 0.25 + Math.sin(x / 170 + 4) * 0.12 + Math.sin(x / 61 + y / 90) * 0.05 + Math.sin(y / 120 + x / 300) * 0.08;
    pos.setZ(i, Math.max(0, Math.pow(Math.sin(Math.PI * t), 1.3) * amp * (0.5 + n)));
  }
  g.computeVertexNormals();
  // 조명 대신 직접 음영 + 대기 원근(안개색 섞기)
  const nrm = g.attributes.normal, cols = [];
  const L = new THREE.Vector3(...CFG.sunPos).normalize();
  const base = new THREE.Color(col), fogC = new THREE.Color(CFG.fog), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.set(nrm.getX(i), nrm.getZ(i), -nrm.getY(i));
    const lit = 0.55 + 0.6 * Math.max(0, v.dot(L));
    const hgt = pos.getZ(i) / amp;
    const c = base.clone().multiplyScalar(lit).lerp(fogC, Math.min(1, haze + (1 - hgt) * 0.25));
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, -2, z);
  m.receiveShadow = true; scene.add(m);
}

// ---------- 도시 격자 ----------
function grid({ x0, x1, z0, z1, block = [130, 190], road = 22, onBlock }) {
  const xs = [x0]; while (xs[xs.length - 1] < x1) xs.push(xs[xs.length - 1] + rr(...block) + road);
  const zs = [z0]; while (zs[zs.length - 1] < z1) zs.push(zs[zs.length - 1] + rr(...block) + road);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const bx0 = xs[i] + road / 2, bx1 = xs[i + 1] - road / 2, bz0 = zs[j] + road / 2, bz1 = zs[j + 1] - road / 2;
    onBlock({ x0: bx0, x1: bx1, z0: bz0, z1: bz1, cx: (bx0 + bx1) / 2, cz: (bz0 + bz1) / 2, w: bx1 - bx0, d: bz1 - bz0, i, j });
  }
  // 차선과 자동차
  xs.forEach(x => { roadLines(x, z0, x, z1); for (let z = z0; z < z1; z += rr(14, 60)) cars.push([x + (R() < 0.5 ? -5 : 5), z, Math.PI / 2]); });
  zs.forEach(z => { roadLines(x0, z, x1, z); for (let x = x0; x < x1; x += rr(14, 60)) cars.push([x, z + (R() < 0.5 ? -5 : 5), 0]); });
}
function lots(b, n, fn) {
  // 블록을 가로 n칸 x 세로 2칸으로 나눔
  const rows = b.d > 120 ? 2 : 1, cols = n;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lw = b.w / cols, ld = b.d / rows;
    fn(b.x0 + lw * (c + 0.5), b.z0 + ld * (r + 0.5), lw - 8, ld - 8);
  }
}
function streetTrees(b, gap = 14) {
  for (let x = b.x0 + 4; x < b.x1; x += gap) { addTree(x, b.z0 + 2.5, 0.75); addTree(x, b.z1 - 2.5, 0.75); }
  for (let z = b.z0 + 4; z < b.z1; z += gap) { addTree(b.x0 + 2.5, z, 0.75); addTree(b.x1 - 2.5, z, 0.75); }
}
function park(b) {
  plate(b.cx, b.cz, b.w, b.d, grassMat, 0.5);
  const n = Math.floor(b.w * b.d / 260);
  for (let i = 0; i < n; i++) addTree(rr(b.x0 + 4, b.x1 - 4), rr(b.z0 + 4, b.z1 - 4), rr(0.9, 1.6));
  // 산책로
  const p = plate(b.cx, b.cz, b.w * 0.9, 4, walkMat, 0.6); p.rotation.y = rr(-0.4, 0.4);
}

// ---------- 장면별 ----------
if (SCENE === 'dusk') {
  // 중앙공원 + 수로를 따라 고층 빌딩, 멀리 아파트 (낮)
  mountains(-4300, 380, '#4d6075', 600, 0.5);
  mountains(-3400, 240, '#3c5338', 100, 0.3);
  const PW = 230; // 공원 폭 (x: -115 ~ 115)
  plate(0, -1300, PW, 4200, grassMat, 0.4);
  // 굽이치는 수로
  for (let z = 600; z > -3400; z -= 20) {
    const x = Math.sin(z / 260) * 35;
    const w = plate(x, z, 34, 22, waterMat, 0.2); w.position.y = 0.5;
    const pth = plate(x + 30, z, 5, 22, walkMat, 0.6); const pth2 = plate(x - 30, z, 5, 22, walkMat, 0.6);
  }
  for (let i = 0; i < 2600; i++) {
    const z = rr(-3400, 600), x = rr(-PW / 2 + 4, PW / 2 - 4);
    if (Math.abs(x - Math.sin(z / 260) * 35) < 34) continue;
    addTree(x, z, rr(0.9, 1.7));
  }
  for (const bz of [-200, -900, -1700]) { const br = plate(Math.sin(bz / 260) * 35, bz, 60, 12, new THREE.MeshStandardMaterial({ color: '#a39f96' }), 1.2); br.position.y = 1.8; }
  // 넓은 도로
  for (const sx of [-1, 1]) { for (let z = -3400; z < 600; z += rr(14, 40)) cars.push([sx * (PW / 2 + 16) + rr(-8, 8), z, Math.PI / 2]); }
  grid({
    x0: -2400, x1: 2400, z0: -3200, z1: 650, block: [120, 170], road: 20, onBlock(b) {
      const E = PW / 2 + 34;
      if (b.x1 > -E && b.x0 < E) {
        // 공원과 겹치는 블록은 바깥쪽만 남김
        if (b.cx < 0) { b.x1 = -E; } else { b.x0 = E; }
        b.w = b.x1 - b.x0; b.cx = (b.x0 + b.x1) / 2;
        if (b.w < 40) return;
      }
      plate(b.cx, b.cz, b.w, b.d, walkMat, 0.3);
      streetTrees(b, 12);
      const ax = Math.abs(b.cx);
      if (ax < 420) {
        lots(b, b.w > 150 ? 2 : 1, (x, z, lw, ld) => {
          const h = rr(110, 250) * (b.cz < -1600 ? 0.8 : 1);
          const w = Math.min(lw, rr(40, 60)), d = Math.min(ld, rr(36, 56));
          if (R() < 0.5) tower(x, z, w, d, h, pick(['glassBlue', 'glassTeal', 'glassSilver', 'glassDark']));
          else building(x, z, w, d, h, pick(['glassBlue', 'glassSilver', 'officeGray']));
          addTree(x + w / 2 + 6, z, 1.2); addTree(x - w / 2 - 6, z, 1.2);
        });
      } else if (R() < 0.12) { park(b); }
      else {
        // 아파트 단지
        plate(b.cx, b.cz, b.w - 6, b.d - 6, grassMat, 0.35);
        const n = Math.max(2, Math.round(b.w / 45));
        for (let i = 0; i < n; i++) {
          const x = b.x0 + b.w * (i + 0.5) / n;
          building(x, b.cz + rr(-10, 10), Math.min(28, b.w / n - 8), 14, rr(55, 105), pick(['apt', 'aptCream', 'apt']));
        }
        for (let i = 0; i < 10; i++) addTree(rr(b.x0 + 5, b.x1 - 5), rr(b.z0 + 5, b.z1 - 5), rr(0.9, 1.3));
      }
    },
  });
}

if (SCENE === 'finance') {
  mountains(-4300, 380, CFG.night ? '#3b3a58' : '#4d6075', SCENE === 'dusk' ? 900 : 0, 0.5);
  mountains(-3500, 240, CFG.night ? '#2c2e45' : '#3c5338', 300, 0.3);
  const canalZ = -260;
  // 하천 + 수변 공원
  plate(0, canalZ, 6000, 70, waterMat, 0.2).position.y = 0.05;
  plate(0, canalZ - 50, 6000, 30, grassMat, 0.5); plate(0, canalZ + 50, 6000, 30, grassMat, 0.5);
  for (let x = -3000; x < 3000; x += 9) { addTree(x + rr(-3, 3), canalZ - 50 + rr(-10, 10), 1.1); addTree(x + rr(-3, 3), canalZ + 50 + rr(-10, 10), 1.1); }
  // 다리
  for (const bx of [-520, 60, 640]) { const br = plate(bx, canalZ, 26, 140, new THREE.MeshStandardMaterial({ color: '#9b9890' }), 1.2); br.position.y = 1.6; }
  const coreX = SCENE === 'finance' ? 120 : -60, coreZ = -520;
  const glassStyles = SCENE === 'finance' ? ['glassBlue', 'glassTeal', 'glassSilver', 'glassDark'] : ['glassBlue', 'glassDark', 'glassTeal', 'glassSilver'];
  grid({
    x0: -2600, x1: 2600, z0: -2800, z1: 700, onBlock(b) {
      if (Math.abs(b.cz - canalZ) < 110) return; // 하천 구간
      plate(b.cx, b.cz, b.w, b.d, walkMat, 0.3);
      const dist = Math.hypot(b.cx - coreX, (b.cz - coreZ) * 1.2);
      if (R() < 0.12 && dist > 450) { park(b); return; }
      streetTrees(b);
      if (dist < 700) {
        // 업무지구 고층
        const n = b.w > 160 ? 2 : 1;
        lots(b, n, (x, z, lw, ld) => {
          const h = rr(120, 260) * (1 - dist / 1100) + rr(40, 70);
          const w = Math.min(lw, rr(40, 62)), d = Math.min(ld, rr(36, 58));
          if (R() < 0.55) tower(x, z, w, d, h, pick(glassStyles)); else building(x, z, w, d, h, pick(glassStyles));
        });
      } else {
        const n = Math.max(2, Math.round(b.w / 55));
        lots(b, n, (x, z, lw, ld) => {
          const h = dist < 1400 ? rr(30, 95) : rr(14, 55);
          const style = pick(['office', 'officeGray', 'apt', 'aptCream', 'glassSilver', 'brick', 'office']);
          building(x + rr(-3, 3), z + rr(-3, 3), lw * rr(0.7, 0.95), ld * rr(0.7, 0.95), h, style);
        });
      }
    },
  });
}

if (SCENE === 'renewal') {
  mountains(-3600, 420, '#4b5f6e', 200, 0.45);
  mountains(-2900, 260, '#3d5434', 700, 0.28);
  // 오른쪽: 아파트 단지 (판상형)
  for (let row = 0; row < 20; row++) for (let col = 0; col < 14; col++) {
    const x = 280 + col * 120 + (row % 2) * 30, z = -2500 + row * 150;
    if (x > 1900 || (z > -700 && x < 420)) continue;
    const h = rr(55, 90);
    plate(x, z + 30, 110, 140, walkMat, 0.3);
    building(x, z, 84, 16, h, pick(['apt', 'apt', 'aptCream']));
    addTree(x - 40, z + 40); addTree(x, z + 45); addTree(x + 40, z + 40); addTree(x + rr(-30, 30), z + 60);
  }
  plate(1100, -1200, 1800, 2900, new THREE.MeshStandardMaterial({ color: '#7d8270', roughness: 1 }), 0.1).position.y = 0.03;
  // 공사 현장 (가운데)
  const sx = 40, sz = -360;
  plate(sx, sz, 360, 240, dirtMat, 0.35);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#b7b2a9', roughness: 0.9 });
  const steel = new THREE.MeshStandardMaterial({ color: '#d9a53a', roughness: 0.6, metalness: 0.3 });
  for (const [fx, fz, floors, done] of [[-40, -380, 22, 12], [90, -360, 16, 16], [20, -280, 9, 4]]) {
    const fw = 60, fd = 18;
    for (let f = 0; f <= floors; f++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(fw + 2, 0.6, fd + 2), frameMat);
      s.position.set(fx, f * FLOOR, fz); s.castShadow = s.receiveShadow = true; scene.add(s);
    }
    for (let cx = -fw / 2; cx <= fw / 2; cx += 6) for (const cz of [-fd / 2, fd / 2]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.8, floors * FLOOR, 0.8), frameMat);
      c.position.set(fx + cx, floors * FLOOR / 2, fz + cz); c.castShadow = true; scene.add(c);
    }
    if (done) { const b = building(fx, fz, fw, fd, done * FLOOR, 'apt'); }
    // 안전망 (상부)
    const net = new THREE.Mesh(new THREE.BoxGeometry(fw + 3, FLOOR * 3, fd + 3), new THREE.MeshStandardMaterial({ color: '#3f6b5a', transparent: true, opacity: 0.55, roughness: 1 }));
    net.position.set(fx, (floors - 1.5) * FLOOR, fz); scene.add(net);
  }
  function crane(x, z, h, jib, rot) {
    const g = new THREE.Group();
    const mast = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), steel); mast.position.y = h / 2; mast.castShadow = true; g.add(mast);
    const j = new THREE.Mesh(new THREE.BoxGeometry(jib, 1.6, 1.6), steel); j.position.set(jib / 2 - 14, h, 0); j.castShadow = true; g.add(j);
    const cw = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 3), new THREE.MeshStandardMaterial({ color: '#555' })); cw.position.set(-14, h - 1, 0); g.add(cw);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.4, 10, 4), steel); top.position.set(0, h + 5, 0); g.add(top);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(3, 2.5, 2.5), new THREE.MeshStandardMaterial({ color: '#e6e3dc' })); cab.position.set(2.5, h - 2, 0); g.add(cab);
    const cable = new THREE.Mesh(new THREE.BoxGeometry(0.15, 30, 0.15), new THREE.MeshStandardMaterial({ color: '#222' })); cable.position.set(jib * 0.6, h - 15, 0); g.add(cable);
    g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
  }
  crane(-80, -330, 105, 70, 0.6); crane(140, -400, 85, 60, 2.4);
  // 왼쪽·앞쪽: 저층 주택가 (골목 격자에 촘촘히)
  const roofCols = ['#6b4a3d', '#7b5b47', '#545b66', '#8a6a52', '#4d5560', '#9a7b5f', '#3f6f78', '#a4705c'];
  plate(-1000, -900, 2800, 3200, new THREE.MeshStandardMaterial({ color: '#8f8c86', roughness: 1 }), 0.15);
  for (let bz = -2400; bz < 650; bz += 62) {
    for (let bx = -2400; bx < 260; bx += 70) {
      if (bx > -230 && bz > -540 && bz < -180) continue;
      // 한 블록 = 2줄 x 3~4채
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
        if (R() < 0.08) { addTree(bx + c * 15 + 8, bz + r * 24 + 10, 0.8); continue; }
        const w = rr(10, 14), d = rr(14, 20), h = rr(5, 13);
        const x = bx + c * 15 + 8, z = bz + r * 25 + 11;
        const st = pick(['brick', 'brick', 'office', 'aptCream', 'officeGray']);
        building(x, z, w, d, h, st, new THREE.MeshStandardMaterial({ color: pick(roofCols), roughness: 0.9 }));
        if (R() < 0.3) { const rf = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 3.5, 4), new THREE.MeshStandardMaterial({ color: pick(roofCols), roughness: 0.85 })); rf.rotation.y = Math.PI / 4; rf.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); rf.position.set(x, h + 1.75, z); rf.castShadow = true; scene.add(rf); }
      }
      if (R() < 0.12) addTree(bx + 64, bz + 30, 1);
    }
  }
  for (let z = -1500; z < 650; z += 62 * 4) { roadLines(-1700, z - 6, 1300, z - 6); for (let x = -1700; x < 1300; x += rr(25, 80)) cars.push([x, z - 6 + rr(-2, 2), 0]); }
}

if (SCENE === 'avenue') {
  mountains(-3500, 330, '#4a5e72', 400, 0.45);
  // 중앙 대로 (z축 방향)
  const roadW = 46;
  plate(0, -1200, 6, 3600, grassMat, 0.6); // 중앙분리 화단
  for (let z = 400; z > -3000; z -= 10) { addTree(rr(-1.5, 1.5), z, 0.6); }
  roadLines(-11, 600, -11, -3000); roadLines(11, 600, 11, -3000);
  for (let z = 600; z > -3000; z -= rr(6, 16)) cars.push([pick([-17, -7, 7, 17]) + rr(-0.5, 0.5), z, Math.PI / 2]);
  grid({
    x0: -1500, x1: 1500, z0: -3000, z1: 600, block: [110, 160], road: 20, onBlock(b0) {
      const parts = (b0.x0 < 30 && b0.x1 > -30) ? [[b0.x0, -30], [30, b0.x1]] : [[b0.x0, b0.x1]];
      for (const [px0, px1] of parts) { if (px1 - px0 < 30) continue; avenueBlock({ ...b0, x0: px0, x1: px1, cx: (px0 + px1) / 2, w: px1 - px0 }); }
    },
  });
  function avenueBlock(b) {
      {
      plate(b.cx, b.cz, b.w, b.d, walkMat, 0.3);
      streetTrees(b, 11);
      if (R() < 0.06) { park(b); return; }
      const near = Math.abs(b.cx) < 300;
      const n = Math.max(2, Math.round(b.w / (near ? 40 : 50)));
      lots(b, n, (x, z, lw, ld) => {
        const far = -z / 3000;
        const h = near ? rr(25, 75) + (far > 0.4 ? rr(30, 120) : 0) : rr(12, 50);
        const style = pick(near ? ['office', 'officeGray', 'glassSilver', 'brick', 'glassTeal', 'office', 'glassBlue'] : ['office', 'brick', 'apt', 'officeGray', 'aptCream']);
        building(x, z, lw * rr(0.75, 0.96), ld * rr(0.75, 0.96), h, style);
      });
      }
  }
}

flushInstances();
renderer.render(scene, camera);
window.__done = true;
