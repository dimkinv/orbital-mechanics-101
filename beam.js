async function buildTransporter() {
  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
  const host = document.querySelector('.machine');
  const slide = document.querySelector('#mystery');
  const answer = document.querySelector('#answer');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio * 1.5));
  renderer.setSize(800, 620, false);
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 800 / 620, 0.1, 60);
  camera.position.set(0, 4.5, 13.6);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xbbefff, 0x304169, 1.3));
  function light(color, strength, x, y, z) {
    const source = new THREE.DirectionalLight(color, strength);
    source.position.set(x, y, z);
    scene.add(source);
  }
  light(0xe4f6ff, 2.5, -4, 6, 3);
  light(0x308dff, 3, 4, 2, -4);
  light(0xff9540, 1.5, 5, -1, 1);

  const tau = 2 * Math.PI;
  const machine = new THREE.Group();
  scene.add(machine);
  const metal = color => new THREE.MeshPhongMaterial({ color, specular: 0x759dbd, shininess: 32 });
  const dark = metal(0x101e33);
  const steel = metal(0x39516a);
  const bright = metal(0x7796aa);
  const cyan = new THREE.MeshBasicMaterial({ color: 0x68faff });
  const amber = new THREE.MeshBasicMaterial({ color: 0xffab43 });
  const trace = new THREE.MeshBasicMaterial({ color: 0x215684, transparent: true, opacity: 0.55 });
  function mesh(parent, geometry, material, y) {
    const part = new THREE.Mesh(geometry, material);
    part.position.y = y;
    parent.add(part);
    return part;
  }
  function ring(parent, radius, tube, y, material, arc = tau) {
    const part = mesh(parent, new THREE.TorusGeometry(radius, tube, 6, 128, arc), material, y);
    part.rotation.x = -Math.PI / 2;
    return part;
  }
  function disk(parent, radius, height, y, material) {
    return mesh(parent, new THREE.CylinderGeometry(radius, radius, height, 96), material, y);
  }
  function blocks(parent, count, radius, y, width, height, depth, material) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const pieces = new THREE.InstancedMesh(geometry, material, count);
    const pivot = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = tau * i / count;
      pivot.position.set(radius * Math.sin(angle), y, radius * Math.cos(angle));
      pivot.rotation.y = angle;
      pivot.updateMatrix();
      pieces.setMatrixAt(i, pivot.matrix);
    }
    parent.add(pieces);
  }

  // A stationary scale around the turntable makes the rotation visible.
  for (const radius of [3.05, 3.2, 3.85, 4.55]) ring(scene, radius, 0.006, -2.62, trace);
  blocks(scene, 144, 3.35, -2.62, 0.018, 0.01, 0.12, trace);
  blocks(scene, 12, 3.44, -2.62, 0.025, 0.012, 0.31, cyan);

  const rotors = [];
  function assembly(y, scale, direction) {
    const housing = new THREE.Group();
    housing.position.y = y;
    housing.scale.set(scale, direction, scale);
    machine.add(housing);
    disk(housing, 2.62, 0.32, -0.34, dark);
    disk(housing, 2.43, 0.12, -0.13, steel);
    disk(housing, 2.05, 0.08, -0.04, dark);
    ring(housing, 2.62, 0.021, -0.41, cyan);
    ring(housing, 2.43, 0.018, -0.085, bright);
    for (const radius of [0.92, 1.1, 1.7, 2.03]) ring(housing, radius, 0.014, 0, cyan);
    blocks(housing, 72, 1.92, 0, 0.035, 0.02, 0.13, bright);
    blocks(housing, 24, 2.24, -0.056, 0.5, 0.042, 0.27, steel);
    const rotor = new THREE.Group();
    housing.add(rotor);
    rotors.push(rotor);
    blocks(rotor, 32, 2.59, -0.26, 0.42, 0.21, 0.22, steel);
    blocks(rotor, 8, 2.71, -0.26, 0.32, 0.05, 0.02, amber);
    blocks(rotor, 8, 2.24, -0.025, 0.39, 0.028, 0.07, amber);
    for (let i = 0; i < 3; i++) {
      ring(rotor, 1.47, 0.035, 0.025, cyan, 1.65).rotation.z = i * tau / 3;
    }
  }
  assembly(-2, 1, 1);
  assembly(2.35, 0.78, -1);
  disk(machine, 1.76, 0.07, 2.87, steel);
  disk(machine, 1.43, 0.1, 2.94, dark);
  blocks(machine, 36, 1.59, 2.92, 0.18, 0.05, 0.26, bright);
  ring(machine, 1.36, 0.024, 3, cyan);
  ring(machine, 0.74, 0.015, 3, cyan);
  disk(machine, 0.64, 0.09, 3, steel);
  // Paired rails connect the emitter to the platform behind the subject.
  for (const side of [-1, 1]) {
    const rail = new THREE.Group();
    rail.position.set(side * 1.55, 0, -1.21);
    rail.rotation.z = side * 0.095;
    machine.add(rail);
    function panel(width, height, depth, y, z, material) {
      mesh(rail, new THREE.BoxGeometry(width, height, depth), material, y).position.z = z;
    }
    panel(0.33, 4.55, 0.4, 0.16, 0, dark);
    panel(0.22, 4.4, 0.06, 0.16, 0.21, steel);
    panel(0.037, 4.2, 0.02, 0.16, 0.25, cyan);
    for (const y of [-1.65, 1.94]) {
      panel(0.51, 0.72, 0.55, y, 0, steel);
      panel(0.52, 0.064, 0.56, y, 0, amber);
    }
  }

  // Sample the figure in local coordinates so each point can return to its
  // original position when the presenter steps backward.
  const points = [];
  function bodyPart(x, y, width, height, depth, tilt = 0, z = 0) {
    const count = Math.ceil(5700 * width * height);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * tau;
      const v = Math.random() * 2 - 1;
      const r = Math.sqrt(1 - v * v);
      points.push(x + width * r * Math.cos(angle) + tilt * v, y + height * v, z + depth * r * Math.sin(angle));
    }
  }
  bodyPart(0, 1.48, 0.235, 0.31, 0.25);
  bodyPart(0, 1.14, 0.14, 0.23, 0.14);
  bodyPart(0, 0.77, 0.47, 0.42, 0.245);
  bodyPart(0, 0.34, 0.34, 0.54, 0.2);
  bodyPart(0, -0.025, 0.37, 0.28, 0.235);
  for (const side of [-1, 1]) {
    bodyPart(side * 0.49, 0.72, 0.144, 0.43, 0.155, -side * 0.08);
    bodyPart(side * 0.64, 0.13, 0.104, 0.36, 0.11, -side * 0.075);
    bodyPart(side * 0.73, -0.29, 0.078, 0.17, 0.088);
    bodyPart(side * 0.22, -0.54, 0.174, 0.59, 0.17, -side * 0.05);
    bodyPart(side * 0.305, -1.4, 0.125, 0.53, 0.14, -side * 0.035);
    bodyPart(side * 0.34, -1.89, 0.134, 0.093, 0.25, 0, 0.09);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const uniforms = { time: { value: 0 }, power: { value: 0 } };
  const hologram = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time, power;
      varying float intensity;
      void main() {
        float seed = fract(sin(dot(position, vec3(7.3, 41.2, 9.6))) * 4375.8);
        vec3 p = position;
        float lift = smoothstep(seed * 0.55, seed * 0.55 + 0.45, power);
        p.xz *= 1.0 + lift * seed;
        p.y = mix(p.y, mod(p.y + 2.0 + time * (1.0 + seed * 2.0), 4.3) - 2.0, lift);
        intensity = (0.35 + 0.65 * seed) * (0.75 + 0.25 * sin(60.0*p.y - time*4.0));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = 2.1 + 1.8 * seed;
      }`,
    fragmentShader: `
      varying float intensity;
      void main() {
        float glow = 1.0 - smoothstep(0.0, 0.5, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(0.18, 0.83, 1.0, glow * intensity);
      }`
  });
  machine.add(new THREE.Points(geometry, hologram));
  const scanner = ring(machine, 1.08, 0.014, 0, cyan);
  const field = new THREE.MeshBasicMaterial({
    color: 0x23cfff, transparent: true, opacity: 0.05,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  mesh(machine, new THREE.CylinderGeometry(1.08, 1.08, 4.32, 80, 1, true), field, 0.17);
  const glow = new THREE.PointLight(0x36deff, 9, 6);
  glow.position.y = -1;
  machine.add(glow);

  let dragAngle = 0;
  let pointerX;
  let orbitTime = 0;
  host.addEventListener('pointerdown', event => {
    host.setPointerCapture(event.pointerId);
    pointerX = event.clientX;
  });
  host.addEventListener('pointermove', event => {
    if (!host.hasPointerCapture(event.pointerId)) return;
    dragAngle += (event.clientX - pointerX) * 0.009;
    pointerX = event.clientX;
  });
  host.addEventListener('lostpointercapture', () => { pointerX = undefined; });

  let lastFrame = 0;
  function render(now) {
    const delta = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const active = answer.classList.contains('visible');
    const target = active ? 1 : 0;
    const previous = uniforms.power.value;
    const power = reduced.matches ? target :
      THREE.MathUtils.clamp(target, previous - delta, previous + delta * 0.65);
    uniforms.power.value = power;
    if (!reduced.matches) {
      uniforms.time.value += delta;
      rotors[0].rotation.y += delta * (0.18 + power);
      rotors[1].rotation.y -= delta * (0.28 + power);
    }
    const t = uniforms.time.value;
    if (pointerX === undefined && !reduced.matches) orbitTime += delta;
    machine.rotation.y = dragAngle + 0.38 * Math.cos(orbitTime * 0.32);
    scanner.position.y = 0.17 + 2.08 * Math.sin(t * 0.85);
    field.opacity = 0.033 + power * 0.095;
    glow.position.y = scanner.position.y;
    glow.intensity = 7 + power * 13;
    renderer.render(scene, camera);
  }
  function sync() {
    const visible = Reveal.getCurrentSlide() === slide && !document.hidden;
    renderer.setAnimationLoop(visible ? render : null);
  }
  Reveal.on('ready', sync);
  Reveal.on('slidechanged', sync);
  document.addEventListener('visibilitychange', sync);
  if (Reveal.isReady()) sync();
}

buildTransporter().catch(error => console.warn('Transporter unavailable', error));
