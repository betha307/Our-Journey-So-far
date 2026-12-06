/* ==========================================================================
   THE BEAUTIFUL ACCIDENT — 3D memory core (chapter-aware)
   Three.js is pinned in index.html (0.187.0, jsDelivr CDN). If the CDN or
   WebGL is unavailable, the CSS hologram fallback and the entire 2D archive
   remain fully usable. No audio autoplays: the scene reacts only after the
   visitor presses the original voice note's Play button.

   On the hub (#/) the twelve milestone nodes are real, clickable 3D objects:
   hover shows a holographic label, click routes to that chapter.
   ========================================================================== */

import * as THREE from 'three';

const canvas = document.querySelector('#archive-scene');
const fallbackNote = document.querySelector('#fallback-note');
const nodeTip = document.querySelector('#nodeTip');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(max-width: 700px)').matches;
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const motionScale = reducedMotion ? 0.16 : 1;

const CHAPTERS = [
  { route: '#/origin',      num: '01', title: 'ORIGIN' },
  { route: '#/signal',      num: '02', title: 'SIGNAL' },
  { route: '#/voice',       num: '03', title: 'VOICE' },
  { route: '#/mystery',     num: '04', title: 'MYSTERY' },
  { route: '#/plan',        num: '05', title: 'PLAN' },
  { route: '#/meeting',     num: '06', title: 'MEETING' },
  { route: '#/hands',       num: '07', title: 'HANDS' },
  { route: '#/frames',      num: '08', title: 'FRAMES' },
  { route: '#/motion',      num: '09', title: 'MOVING' },
  { route: '#/archive',     num: '10', title: 'ARCHIVE' },
  { route: '#/disciplines', num: '11', title: 'FOUNDATION' },
  { route: '#/letter',      num: '12', title: 'LETTER' }
];

/* Per-chapter compositions of the core. Values are lerped every frame so
   chapter changes feel cinematic rather than abrupt. */
const STATES = {
  '#/':           { x: 0.0,  y: 0.10, z: 9.3,  spin: 1.0,  structure: 1.0,  rings: 1.0,  nodes: 1.0,  labels: 1.0, grid: 0.16, redact: 0, warm: 1.0, beam: 1.0 },
  '#/origin':     { x: 1.5,  y: 0.00, z: 9.5,  spin: 0.8,  structure: 1.45, rings: 0.6,  nodes: 0.6,  labels: 0,   grid: 0.14, redact: 0, warm: 1.0, beam: 0.9 },
  '#/signal':     { x: -1.5, y: 0.10, z: 8.7,  spin: 0.7,  structure: 0.45, rings: 1.55, nodes: 0.7,  labels: 0,   grid: 0.08, redact: 0, warm: 1.1, beam: 0.7 },
  '#/voice':      { x: 1.5,  y: 0.00, z: 8.8,  spin: 0.9,  structure: 0.5,  rings: 1.7,  nodes: 0.45, labels: 0,   grid: 0.08, redact: 0, warm: 1.2, beam: 0.7 },
  '#/mystery':    { x: -1.5, y: 0.00, z: 9.1,  spin: 0.5,  structure: 0.35, rings: 0.8,  nodes: 0.4,  labels: 0,   grid: 0.07, redact: 1, warm: 0.7, beam: 0.6 },
  '#/plan':       { x: 1.5,  y: 0.10, z: 9.3,  spin: 0.7,  structure: 0.7,  rings: 1.0,  nodes: 1.6,  labels: 0,   grid: 0.12, redact: 0, warm: 1.1, beam: 0.8 },
  '#/meeting':    { x: 0.0,  y: -0.25, z: 10.5, spin: 0.8, structure: 1.0,  rings: 0.9,  nodes: 1.2,  labels: 0,   grid: 0.42, redact: 0, warm: 1.35, beam: 1.7 },
  '#/hands':      { x: 0.0,  y: 0.05, z: 10.9, spin: 0.45, structure: 0.5,  rings: 1.9,  nodes: 0.5,  labels: 0,   grid: 0.06, redact: 0, warm: 1.45, beam: 0.6 },
  '#/frames':     { x: 0.0,  y: 0.20, z: 11.5, spin: 1.1,  structure: 0.4,  rings: 0.7,  nodes: 1.5,  labels: 0,   grid: 0.06, redact: 0, warm: 1.0, beam: 0.5 },
  '#/motion':     { x: 0.0,  y: 0.10, z: 11.1, spin: 1.35, structure: 0.5,  rings: 1.25, nodes: 0.7,  labels: 0,   grid: 0.06, redact: 0, warm: 1.0, beam: 0.6 },
  '#/archive':    { x: 0.0,  y: 0.30, z: 12.6, spin: 1.0,  structure: 1.25, rings: 1.0,  nodes: 1.7,  labels: 0,   grid: 0.10, redact: 0, warm: 1.0, beam: 0.6 },
  '#/disciplines': { x: 0.0, y: -0.05, z: 9.7, spin: 0.55, structure: 2.1,  rings: 0.5,  nodes: 0.6,  labels: 0,   grid: 0.34, redact: 0, warm: 1.0, beam: 1.2 },
  '#/letter':     { x: 0.0,  y: 0.00, z: 8.5,  spin: 0.4,  structure: 0.7,  rings: 1.15, nodes: 0.85, labels: 0,   grid: 0.10, redact: 0, warm: 1.8, beam: 0.9 }
};

const showFallback = (message) => {
  document.body.classList.add('no-webgl');
  if (fallbackNote) {
    fallbackNote.hidden = false;
    if (message) fallbackNote.querySelector('b').textContent = message;
  }
};

try {
  if (!canvas) throw new Error('Scene canvas missing');

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !isMobile,
    powerPreference: isMobile ? 'low-power' : 'high-performance',
    preserveDrawingBuffer: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.7));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x080e18, 0.032);

  const camera = new THREE.PerspectiveCamera(43, window.innerWidth / window.innerHeight, 0.1, 90);
  camera.position.set(0, 0.22, 9.3);

  /* ------------------------------------------------------------------ lights */
  scene.add(new THREE.AmbientLight(0x9bb9d2, 1.1));
  const warmLight = new THREE.PointLight(0xd9b77a, 3.2, 18, 2);
  warmLight.position.set(3.4, 2.2, 3.6);
  scene.add(warmLight);
  const coolLight = new THREE.PointLight(0x4c91bf, 2.4, 20, 2);
  coolLight.position.set(-3.6, -1.9, 2.4);
  scene.add(coolLight);
  const rimLight = new THREE.PointLight(0xf0dfbd, 1.5, 12, 2);
  rimLight.position.set(0.5, 3.2, -3);
  scene.add(rimLight);

  const world = new THREE.Group();
  scene.add(world);
  const coreGroup = new THREE.Group();
  coreGroup.position.y = 0.1;
  world.add(coreGroup);

  /* --------------------------------------------------------- soft sprite maps */
  const makeDotTexture = () => {
    const size = 96;
    const mapCanvas = document.createElement('canvas');
    mapCanvas.width = size;
    mapCanvas.height = size;
    const context = mapCanvas.getContext('2d');
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.28, 'rgba(255,255,255,.85)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(mapCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  const dotTexture = makeDotTexture();

  const makeGlowSprite = (color, scale, opacity) => {
    const material = new THREE.SpriteMaterial({
      map: dotTexture,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(scale, scale, 1);
    return sprite;
  };

  /* ------------------------------------------------------------ holographic core */
  const uniforms = {
    uTime: { value: 0 },
    uAudio: { value: 0 },
    uRedact: { value: 0 },
    uGold: { value: new THREE.Color(0xd9b77a) },
    uBlue: { value: new THREE.Color(0x5d93b8) }
  };

  const coreMaterial = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vView = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAudio;
      uniform float uRedact;
      uniform vec3 uGold;
      uniform vec3 uBlue;
      varying vec3 vNormal;
      varying vec3 vView;

      void main() {
        float fresnel = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.65);
        float scan = smoothstep(0.32, 0.82, sin((vView.y * 38.0) + (uTime * 1.35)) * 0.5 + 0.5);
        float latitude = smoothstep(0.18, 0.9, sin((vNormal.y * 20.0) - (uTime * 0.55)) * 0.5 + 0.5);
        vec3 color = mix(uBlue * 0.46, uGold, fresnel * 1.2);
        color += uGold * fresnel * (0.36 + uAudio * 1.1);
        color += uBlue * latitude * 0.045;
        color += vec3(0.04, 0.09, 0.13) * scan * 0.16;
        float alpha = 0.075 + fresnel * 0.42 + scan * 0.035 + uAudio * 0.13;

        /* mystery chapter: sliding redaction bands */
        float band = fract(vNormal.y * 3.4 + uTime * 0.07);
        float redactMask = smoothstep(0.42, 0.5, abs(band - 0.5) * 2.0);
        color = mix(color, vec3(0.015, 0.03, 0.05), uRedact * (1.0 - redactMask) * 0.9);
        alpha *= mix(1.0, redactMask * 0.75 + 0.18, uRedact);

        gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.72));
      }
    `
  });

  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 1), coreMaterial);
  coreGroup.add(core);

  const coreWire = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.88, 1)),
    new THREE.LineBasicMaterial({ color: 0xf0dfbd, transparent: true, opacity: 0.44 })
  );
  coreGroup.add(coreWire);

  const coreWireOuter = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.OctahedronGeometry(1.12, 0)),
    new THREE.LineBasicMaterial({ color: 0xd9b77a, transparent: true, opacity: 0.17 })
  );
  coreGroup.add(coreWireOuter);

  const coreGlow = makeGlowSprite(0xd9b77a, 2.15, 0.12);
  coreGroup.add(coreGlow);

  const innerGlow = makeGlowSprite(0x8cc6e8, 1.05, 0.24);
  coreGroup.add(innerGlow);

  /* ------------------------------------------------------- structural scaffold */
  const structure = new THREE.Group();
  coreGroup.add(structure);

  const structureMats = []; /* base opacity remembered for chapter emphasis */
  const rememberMat = (material) => {
    structureMats.push({ material, base: material.opacity });
    return material;
  };

  const goldLine = rememberMat(new THREE.LineBasicMaterial({ color: 0xd9b77a, transparent: true, opacity: 0.34 }));
  const blueLine = rememberMat(new THREE.LineBasicMaterial({ color: 0x7faac6, transparent: true, opacity: 0.28 }));
  const brightLine = rememberMat(new THREE.LineBasicMaterial({ color: 0xf0dfbd, transparent: true, opacity: 0.48 }));

  const addBoxFrame = (width, height, depth, y, material, rotation = 0) => {
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(width, height, depth));
    const lines = new THREE.LineSegments(edges, material);
    lines.position.y = y;
    lines.rotation.y = rotation;
    structure.add(lines);
    return lines;
  };

  addBoxFrame(2.8, 0.04, 2.8, -1.42, goldLine);
  addBoxFrame(2.5, 0.04, 2.5, -0.58, blueLine);
  addBoxFrame(2.1, 0.04, 2.1, 0.44, blueLine, 0.2);
  addBoxFrame(1.6, 0.04, 1.6, 1.28, goldLine, 0.4);

  const pillarMaterial = rememberMat(new THREE.MeshBasicMaterial({ color: 0x86abc5, transparent: true, opacity: 0.32 }));
  const pillarGeometry = new THREE.CylinderGeometry(0.012, 0.016, 2.85, 6);
  const corners = [[-1.3, -1.3], [-1.3, 1.3], [1.3, -1.3], [1.3, 1.3]];
  corners.forEach(([x, z]) => {
    const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
    pillar.position.set(x, -0.02, z);
    structure.add(pillar);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 8, 8),
      rememberMat(new THREE.MeshBasicMaterial({ color: 0xd9b77a }))
    );
    cap.position.set(x, 1.42, z);
    structure.add(cap);
  });

  /* Diagonal bracing — the structural-engineering wink. */
  const bracePoints = [
    new THREE.Vector3(-1.3, -1.42, -1.3), new THREE.Vector3(1.3, -0.58, -1.3),
    new THREE.Vector3(1.3, -1.42, 1.3), new THREE.Vector3(-1.3, -0.58, 1.3),
    new THREE.Vector3(-1.3, -1.42, 1.3), new THREE.Vector3(1.3, -0.58, 1.3),
    new THREE.Vector3(1.3, -1.42, -1.3), new THREE.Vector3(-1.3, 0.44, -1.3),
    new THREE.Vector3(-1.3, 0.44, 1.3), new THREE.Vector3(1.3, 1.28, 1.3),
    new THREE.Vector3(1.3, 0.44, -1.3), new THREE.Vector3(-1.3, 1.28, -1.3)
  ];
  const braces = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(bracePoints),
    brightLine
  );
  structure.add(braces);

  /* A small top ring, like a pavilion crown. */
  const crownMaterial = rememberMat(new THREE.MeshBasicMaterial({ color: 0xd9b77a, transparent: true, opacity: 0.32 }));
  const crown = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.005, 5, 120), crownMaterial);
  crown.position.y = 1.42;
  crown.rotation.x = Math.PI / 2;
  structure.add(crown);

  /* ------------------------------------------------------------ signal rings */
  const ringGroup = new THREE.Group();
  coreGroup.add(ringGroup);
  const rings = [];
  const ringConfigs = [
    { radius: 1.65, tube: 0.007, color: 0xd9b77a, opacity: 0.62, rotation: [0.4, 0.2, 0.15] },
    { radius: 2.02, tube: 0.005, color: 0x7faac6, opacity: 0.48, rotation: [1.1, 0.5, -0.2] },
    { radius: 2.38, tube: 0.004, color: 0xf0dfbd, opacity: 0.2, rotation: [0.2, 1.2, 0.5] }
  ];
  ringConfigs.forEach((config) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(config.radius, config.tube, 6, 170),
      new THREE.MeshBasicMaterial({ color: config.color, transparent: true, opacity: config.opacity })
    );
    ring.rotation.set(...config.rotation);
    ringGroup.add(ring);
    rings.push(ring);
  });

  /* Faint dashed orbit guides. */
  const dashedMaterial = new THREE.LineDashedMaterial({
    color: 0x6f9fbe,
    transparent: true,
    opacity: 0.19,
    dashSize: 0.06,
    gapSize: 0.12
  });
  [2.2, 2.75].forEach((radius, index) => {
    const points = [];
    const segments = 180;
    for (let step = 0; step <= segments; step += 1) {
      const angle = (step / segments) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.LineLoop(geometry, dashedMaterial.clone());
    line.computeLineDistances();
    line.rotation.set(index === 0 ? 0.42 : 1.15, index * 0.8, index * 0.35);
    ringGroup.add(line);
  });

  /* ------------------------------------------------- milestone chapter nodes */
  const nodeGroup = new THREE.Group();
  coreGroup.add(nodeGroup);
  const nodeMaterialBase = { color: 0xf0dfbd };
  const nodeGeometry = new THREE.SphereGeometry(0.05, 10, 10);
  const hitMeshes = [];
  const chapterNodes = [];
  const nodePositions = [];

  const makeLabelTexture = (num, title) => {
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 512;
    labelCanvas.height = 140;
    const context = labelCanvas.getContext('2d');
    context.clearRect(0, 0, 512, 140);
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    /* glass pill behind the text */
    context.fillStyle = 'rgba(8, 14, 24, .72)';
    context.strokeStyle = 'rgba(217, 183, 122, .55)';
    context.lineWidth = 2;
    const x = 30, y = 24, w = 452, h = 92, r = 22;
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
    context.fill();
    context.stroke();

    context.shadowColor = 'rgba(217, 183, 122, .9)';
    context.shadowBlur = 14;
    context.fillStyle = '#f0dfbd';
    context.font = '600 44px "SFMono-Regular", Consolas, monospace';
    context.fillText(`${num} · ${title}`, 256, 72, 420);
    const texture = new THREE.CanvasTexture(labelCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };

  CHAPTERS.forEach((chapter, index) => {
    const angle = (index / CHAPTERS.length) * Math.PI * 2 - Math.PI / 2;
    const radius = 2.72;
    const position = new THREE.Vector3(
      Math.cos(angle) * radius,
      Math.sin(angle * 2) * 0.5 + (index % 2 === 0 ? 0.42 : -0.34),
      Math.sin(angle) * radius
    );

    const node = new THREE.Group();
    node.position.copy(position);

    const material = new THREE.MeshBasicMaterial({ ...nodeMaterialBase, transparent: true, opacity: 1 });
    const dot = new THREE.Mesh(nodeGeometry, material);
    node.add(dot);

    const glow = makeGlowSprite(index % 3 === 0 ? 0xd9b77a : 0x8cc6e8, 0.3, 0.55);
    node.add(glow);

    const label = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeLabelTexture(chapter.num, chapter.title),
      transparent: true,
      opacity: 0.95,
      depthWrite: false
    }));
    label.scale.set(1.5, 0.41, 1);
    label.position.set(0, -0.34, 0);
    node.add(label);

    /* generous invisible hit area for comfortable clicking */
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 8, 8),
      new THREE.MeshBasicMaterial()
    );
    hit.material.visible = false;
    hit.position.copy(position);
    hit.userData.route = chapter.route;
    hit.userData.title = `${chapter.num} · ${chapter.title}`;
    nodeGroup.add(hit);
    hitMeshes.push(hit);

    nodeGroup.add(node);
    chapterNodes.push({ node, dot, glow, label, material, phase: index * 0.62, baseGlow: glow.material.opacity });
    nodePositions.push(position);
  });

  /* constellation loop connecting the milestones */
  const constellationPairs = [];
  for (let index = 0; index < nodePositions.length; index += 1) {
    constellationPairs.push(nodePositions[index], nodePositions[(index + 1) % nodePositions.length]);
    constellationPairs.push(nodePositions[index], nodePositions[(index + 4) % nodePositions.length]);
  }
  const constellationMaterial = new THREE.LineBasicMaterial({ color: 0xd9b77a, transparent: true, opacity: 0.16 });
  const constellation = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(constellationPairs),
    constellationMaterial
  );
  nodeGroup.add(constellation);

  /* ----------------------------------------------------------- code glyphs */
  const makeGlyphTexture = (text) => {
    const glyphCanvas = document.createElement('canvas');
    glyphCanvas.width = 256;
    glyphCanvas.height = 128;
    const context = glyphCanvas.getContext('2d');
    context.clearRect(0, 0, 256, 128);
    context.font = '600 52px "SFMono-Regular", Consolas, monospace';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.shadowColor = 'rgba(217,183,122,.9)';
    context.shadowBlur = 16;
    context.fillStyle = 'rgba(240,223,189,.82)';
    context.fillText(text, 128, 66);
    const texture = new THREE.CanvasTexture(glyphCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };

  const glyphGroup = new THREE.Group();
  coreGroup.add(glyphGroup);
  const glyphs = [];
  const glyphWords = ['</>', '{ }', '01', '10', 'LOAD', 'FORCE', 'SIGNAL', 'MEMORY', 'BASE', 'NODE'];
  glyphWords.forEach((word, index) => {
    const texture = makeGlyphTexture(word);
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      opacity: index % 2 === 0 ? 0.24 : 0.15,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sprite = new THREE.Sprite(material);
    const angle = (index / glyphWords.length) * Math.PI * 2 + 0.35;
    const radius = 3.4 + (index % 3) * 0.42;
    sprite.position.set(
      Math.cos(angle) * radius,
      -1.15 + (index % 5) * 0.58,
      Math.sin(angle) * radius
    );
    sprite.scale.set(0.72, 0.36, 1);
    glyphGroup.add(sprite);
    glyphs.push({ sprite, material, phase: index * 0.54, baseY: sprite.position.y });
  });

  /* ---------------------------------------------------------- particle dust */
  const particleCount = isMobile ? 360 : 820;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const colorGold = new THREE.Color(0xd9b77a);
  const colorBlue = new THREE.Color(0x6f9fbe);
  for (let index = 0; index < particleCount; index += 1) {
    const radius = 3.2 + Math.random() * 7.2;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[index * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.8;
    positions[index * 3 + 2] = radius * Math.cos(phi);
    const mix = Math.random();
    const color = colorGold.clone().lerp(colorBlue, mix * 0.9);
    colors[index * 3] = color.r;
    colors[index * 3 + 1] = color.g;
    colors[index * 3 + 2] = color.b;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const particleMaterial = new THREE.PointsMaterial({
    size: isMobile ? 0.046 : 0.036,
    map: dotTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
    alphaTest: 0.01
  });
  const particles = new THREE.Points(particleGeometry, particleMaterial);
  world.add(particles);

  /* ------------------------------------------------------- ground and beam */
  const grid = new THREE.GridHelper(24, 48, 0x395a75, 0x243c55);
  grid.position.y = -2.72;
  grid.material.transparent = true;
  grid.material.opacity = 0.16;
  scene.add(grid);

  const floorRing = new THREE.Mesh(
    new THREE.RingGeometry(3.4, 3.44, 96),
    new THREE.MeshBasicMaterial({ color: 0xd9b77a, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = -2.68;
  scene.add(floorRing);

  const beamMaterial = new THREE.MeshBasicMaterial({
    color: 0x6f9fbe,
    transparent: true,
    opacity: 0.035,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 2.3, 3.2, 40, 1, true), beamMaterial);
  beam.position.y = -1.3;
  scene.add(beam);

  /* ------------------------------------------------------------------ state */
  const timer = new THREE.Timer();
  timer.connect(document);

  const routeState = { ...STATES['#/'] };
  let routeTarget = STATES['#/'];
  let currentRoute = document.body.dataset.route || '#/';
  if (STATES[currentRoute]) routeTarget = STATES[currentRoute];
  Object.assign(routeState, routeTarget);

  let pointerX = 0;
  let pointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;
  let scrollProgress = 0;
  let smoothScroll = 0;
  let audioLevel = 0;
  let smoothAudio = 0;
  let tracePulse = 0;
  let opened = false;
  let rafId = 0;
  let visible = !document.hidden;

  /* ------------------------------------------------------- node interaction */
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let hoveredHit = null;
  let pointerClientX = 0;
  let pointerClientY = 0;

  const nodesInteractive = () => canHover && currentRoute === '#/' && routeState.labels > 0.4;

  const updateHover = () => {
    if (!nodesInteractive()) {
      if (hoveredHit) {
        hoveredHit = null;
        if (nodeTip) nodeTip.hidden = true;
        canvas.style.pointerEvents = '';
      }
      return;
    }
    pointerNdc.set((pointerClientX / window.innerWidth) * 2 - 1, -(pointerClientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    const next = hits.length ? hits[0].object : null;
    if (next !== hoveredHit) {
      hoveredHit = next;
      if (nodeTip) {
        nodeTip.hidden = !next;
        if (next) nodeTip.textContent = `OPEN · ${next.userData.title}`;
      }
      document.body.style.cursor = next ? 'pointer' : '';
    }
    if (hoveredHit && nodeTip) {
      nodeTip.style.left = `${pointerClientX}px`;
      nodeTip.style.top = `${pointerClientY}px`;
    }
  };

  window.addEventListener('pointermove', (event) => {
    pointerX = (event.clientX / window.innerWidth - 0.5) * 2;
    pointerY = (event.clientY / window.innerHeight - 0.5) * 2;
    pointerClientX = event.clientX;
    pointerClientY = event.clientY;
    if (currentRoute === '#/') updateHover();
  }, { passive: true });

  window.addEventListener('click', (event) => {
    if (!hoveredHit || currentRoute !== '#/') return;
    const target = event.target;
    if (target instanceof Element && target.closest('a, button, input, dialog, .deck-card, .topbar, .mobile-menu, .chapter-rail')) return;
    window.location.hash = hoveredHit.userData.route;
  }, { passive: true });

  window.addEventListener('blur', () => {
    pointerX = 0;
    pointerY = 0;
    hoveredHit = null;
    if (nodeTip) nodeTip.hidden = true;
    document.body.style.cursor = '';
  });

  /* ------------------------------------------------------------- scene API */
  window.archiveScene = {
    setProgress(value) {
      scrollProgress = Math.max(0, Math.min(1, Number(value) || 0));
    },
    setAudioLevel(value) {
      audioLevel = Math.max(0, Math.min(1, Number(value) || 0));
    },
    setChapter(route) {
      currentRoute = STATES[route] ? route : '#/';
      routeTarget = STATES[currentRoute];
      if (nodeTip) nodeTip.hidden = true;
      hoveredHit = null;
      document.body.style.cursor = '';
    },
    pulse(value) {
      tracePulse = Math.max(0, Math.min(1, Number(value) || 0));
    },
    open() { opened = true; }
  };

  /* ------------------------------------------------------------------- loop */
  const lerp = (a, b, t) => a + (b - a) * t;
  const sideScale = () => (window.innerWidth < 900 ? 0.25 : 1);

  const animate = () => {
    if (!visible) { rafId = 0; return; }
    rafId = requestAnimationFrame(animate);

    timer.update();
    const time = timer.getElapsed();
    const motion = reducedMotion ? 0.14 : 1;

    smoothPointerX += (pointerX - smoothPointerX) * 0.036;
    smoothPointerY += (pointerY - smoothPointerY) * 0.036;
    smoothScroll += (scrollProgress - smoothScroll) * 0.045;
    smoothAudio += (audioLevel - smoothAudio) * 0.09;

    /* chapter composition — a slow cinematic lerp, never a hard cut */
    const ease = reducedMotion ? 0.2 : 0.055;
    for (const key of Object.keys(routeTarget)) {
      routeState[key] = lerp(routeState[key], routeState[key] === undefined ? routeTarget[key] : routeTarget[key], ease);
    }
    tracePulse *= 0.975;

    /* The whole world answers the scroll gently, never obstructively. */
    world.position.x = routeState.x * sideScale();
    world.position.y = routeState.y;
    world.rotation.y += (smoothPointerX * 0.24 + smoothScroll * 1.05 - world.rotation.y) * 0.035;
    world.rotation.x += (smoothPointerY * 0.075 + smoothScroll * 0.15 - world.rotation.x) * 0.035;
    world.rotation.z = Math.sin(time * 0.09) * 0.025 * motion;

    /* Camera parallax and chapter-dependent depth. */
    const targetCameraX = smoothPointerX * 0.46;
    const targetCameraY = 0.22 + smoothScroll * 0.5 + smoothPointerY * 0.16 + routeState.y * 0.4;
    const targetCameraZ = routeState.z - smoothScroll * 1.05;
    camera.position.x += (targetCameraX - camera.position.x) * 0.035;
    camera.position.y += (targetCameraY - camera.position.y) * 0.035;
    camera.position.z += (targetCameraZ - camera.position.z) * 0.035;
    camera.lookAt(world.position.x * 0.7, 0.08 + smoothScroll * 0.24, 0);

    const spin = routeState.spin * motion;
    coreGroup.rotation.y += 0.0022 * spin;
    coreGroup.rotation.x = Math.sin(time * 0.27) * 0.08 * spin;
    coreGroup.rotation.z = Math.sin(time * 0.19) * 0.035 * spin;

    coreWire.rotation.y -= 0.0011 * spin;
    coreWireOuter.rotation.x += 0.0008 * spin;
    coreWireOuter.rotation.y -= 0.0006 * spin;

    rings[0].rotation.z += 0.0017 * spin;
    rings[1].rotation.x -= 0.0012 * spin;
    rings[2].rotation.y += 0.0009 * spin;
    ringGroup.rotation.y += 0.0005 * spin;
    ringGroup.rotation.x = Math.sin(time * 0.14) * 0.06 * spin;
    ringGroup.scale.setScalar(Math.max(0.001, routeState.rings));

    nodeGroup.rotation.y -= 0.0013 * spin;
    nodeGroup.rotation.x = Math.sin(time * 0.21) * 0.035 * spin;
    glyphGroup.rotation.y += 0.0006 * spin;

    particles.rotation.y = time * 0.0055 * motion + smoothScroll * 0.2;
    particles.rotation.x = Math.sin(time * 0.07) * 0.025 * motion;
    grid.rotation.y = time * 0.006 * motion;
    grid.material.opacity = routeState.grid;
    floorRing.rotation.z = time * 0.05 * motion;
    floorRing.material.opacity = 0.10 + routeState.grid * 0.6;
    beamMaterial.opacity = 0.035 * routeState.beam;

    /* structure emphasis (and the load-path pulse) */
    const structureBoost = 1 + tracePulse * 0.9;
    structureMats.forEach(({ material, base }) => {
      material.opacity = Math.min(1, base * routeState.structure * structureBoost);
    });
    structure.scale.setScalar(1 + tracePulse * 0.035);

    /* milestone nodes + hub labels */
    const nodesMul = routeState.nodes;
    chapterNodes.forEach(({ node, glow, label, material, phase, baseGlow }) => {
      const shimmer = 0.78 + Math.sin(time * 1.2 + phase) * 0.2;
      material.opacity = Math.min(1, shimmer * nodesMul + smoothAudio * 0.35);
      glow.material.opacity = Math.min(1, (baseGlow * 0.7 + Math.sin(time * 1.1 + phase) * 0.14 + smoothAudio * 0.4) * nodesMul);
      label.material.opacity = 0.95 * routeState.labels;
      label.visible = routeState.labels > 0.03;
      const hoverBoost = hoveredHit && node.children.includes(hoveredHit) ? 1.35 : 1;
      node.scale.setScalar((0.9 + shimmer * 0.18 + smoothAudio * 0.3) * hoverBoost);
    });
    constellationMaterial.opacity = 0.16 * nodesMul;
    constellation.visible = nodesMul > 0.05;
    hitMeshes.forEach((hit) => { hit.visible = routeState.labels > 0.4; });

    /* pulse with the voice note (only ever after the visitor presses play) */
    const pulse = 1 + smoothAudio * 0.17 + Math.sin(time * 1.15) * 0.009 * motion + (opened ? 0.012 : 0);
    core.scale.setScalar(pulse);
    coreWire.scale.setScalar(1 + smoothAudio * 0.09);
    coreWireOuter.scale.setScalar(1 + smoothAudio * 0.14);
    coreGlow.scale.setScalar(2.15 + smoothAudio * 1.1 + Math.sin(time * 1.4) * 0.04);
    innerGlow.scale.setScalar(1.05 + smoothAudio * 0.55);
    coreGlow.material.opacity = 0.10 + smoothAudio * 0.13;
    innerGlow.material.opacity = 0.2 + smoothAudio * 0.18;

    uniforms.uTime.value = time;
    uniforms.uAudio.value = smoothAudio;
    uniforms.uRedact.value = routeState.redact;
    warmLight.intensity = (3.0 + smoothAudio * 4.4) * routeState.warm;
    coolLight.intensity = 2.2 + smoothAudio * 1.3;

    glyphs.forEach(({ sprite, material, phase, baseY }) => {
      sprite.position.y = baseY + Math.sin(time * 0.35 + phase) * 0.07 * motion;
      material.opacity = (0.22 + Math.sin(time * 0.55 + phase) * 0.08) * (reducedMotion ? 0.7 : 1);
    });

    particleMaterial.size = (isMobile ? 0.046 : 0.036) + smoothAudio * 0.012;
    particleMaterial.opacity = 0.58 + smoothAudio * 0.16;

    if (currentRoute === '#/') updateHover();

    renderer.render(scene, camera);
  };

  const resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 700 ? 1.25 : 1.7));
    renderer.setSize(width, height, false);
  };

  window.addEventListener('resize', resize, { passive: true });
  resize();

  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden;
    if (visible && !rafId) animate();
  });

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    visible = false;
    cancelAnimationFrame(rafId);
    showFallback('3D context lost.');
  });

  animate();
} catch (error) {
  console.warn('3D scene unavailable; the archive continues without WebGL.', error);
  showFallback('3D layer offline.');
}
