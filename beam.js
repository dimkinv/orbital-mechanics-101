async function buildTransporter() {
  const host = document.querySelector('.machine');
  const slide = document.querySelector('#mystery');
  const inside = document.querySelector('#inside');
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
  const turntable = new THREE.Group();
  scene.add(turntable);
  for (const radius of [3.05, 3.2, 3.85, 4.55]) ring(turntable, radius, 0.006, 0, trace);
  blocks(turntable, 144, 3.35, 0, 0.018, 0.01, 0.12, trace);
  blocks(turntable, 12, 3.44, 0, 0.025, 0.012, 0.31, cyan);

  // Each layer travels along its own local axis, even after dragging the model.
  const tracks = [];
  function separate(part, x, y, z, delay = 0) {
    tracks.push({ part, origin: part.position.clone(), offset: new THREE.Vector3(x,y,z), delay });
  }
  function group(parent) {
    const child = new THREE.Group();
    parent.add(child);
    return child;
  }
  const copper = metal(0xe68843);
  const internals = [];
  const rotors = [];
  function assembly(y, scale, direction) {
    const housing = new THREE.Group();
    housing.position.y = y;
    housing.scale.set(scale, direction, scale);
    machine.add(housing);
    const shell = group(housing);
    separate(shell, 0, -1.85, 0);
    disk(shell, 2.62, 0.32, -0.34, dark);
    ring(shell, 2.62, 0.021, -0.41, cyan);
    ring(shell, 2.33, 0.027, -0.17, amber);
    ring(shell, 1.94, 0.024, -0.5, cyan);
    blocks(shell, 32, 1.67, -0.5, 0.1, 0.045, 0.29, steel);
    blocks(shell, 48, 2.08, -0.18, 0.11, 0.07, 0.3, bright);

    const bearing = group(housing);
    separate(bearing, 0, -1.22, 0, 0.08);
    disk(bearing, 2.43, 0.12, -0.13, steel);
    disk(bearing, 1.9, 0.04, -0.19, dark);
    ring(bearing, 1.36, 0.022, -0.21, amber);
    blocks(bearing, 16, 2.15, -0.19, 0.43, 0.04, 0.25, bright);
    ring(bearing, 2.43, 0.018, -0.085, bright);
    blocks(bearing, 24, 2.24, -0.056, 0.5, 0.042, 0.27, steel);
    const winding = group(housing);
    internals.push(winding);
    separate(winding, 0, -0.74, 0, 0.17);
    ring(winding, 1.68, 0.18, 0, dark);
    blocks(winding, 48, 1.68, 0, 0.14, 0.39, 0.52, copper);
    for (const h of [-0.2, 0.2]) ring(winding, 1.68, 0.019, h, amber);
    ring(winding, 1.15, 0.058, 0, cyan);
    blocks(winding, 8, 1.28, 0, 0.21, 0.19, 0.5, bright);
    disk(housing, 2.05, 0.08, -0.04, dark);
    ring(housing, 1.93, 0.021, -0.08, bright);
    ring(housing, 1.03, 0.024, -0.08, cyan);
    for (const radius of [0.92, 1.1, 1.7, 2.03]) ring(housing, radius, 0.014, 0, cyan);
    blocks(housing, 72, 1.92, 0, 0.035, 0.02, 0.13, bright);
    const rotor = group(shell);
    rotors.push(rotor);
    blocks(rotor, 32, 2.59, -0.26, 0.42, 0.21, 0.22, steel);
    blocks(rotor, 8, 2.71, -0.26, 0.32, 0.05, 0.02, amber);
    blocks(bearing, 8, 2.24, -0.025, 0.39, 0.028, 0.07, amber);
    const lens = group(housing);
    rotors.push(lens);
    for (let i = 0; i < 3; i++) {
      ring(lens, 1.47, 0.035, 0.025, cyan, 1.65).rotation.z = i * tau / 3;
    }
  }
  assembly(-2, 1, 1);
  assembly(2.35, 0.78, -1);
  const cap = group(machine);
  separate(cap, 0, 2.36, 0);
  disk(cap, 1.76, 0.07, 2.87, steel);
  disk(cap, 1.43, 0.1, 2.94, dark);
  blocks(cap, 36, 1.59, 2.92, 0.18, 0.05, 0.26, bright);
  ring(cap, 1.36, 0.024, 3, cyan);
  ring(cap, 0.74, 0.015, 3, cyan);
  disk(cap, 0.64, 0.09, 3, steel);
  const guides = new THREE.LineDashedMaterial({
    color: 0x80dfff, dashSize: 0.095, gapSize: 0.085, transparent: true, depthWrite: false
  });
  // Paired rails connect the emitter to the platform behind the subject.
  for (const side of [-1, 1]) {
    for (const y of [-1.83, 2.18]) {
      const path = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(side*1.35, y, -0.6), new THREE.Vector3(side*5, y, -0.6)
      ]);
      machine.add(new THREE.Line(path, guides).computeLineDistances());
    }
    const rail = new THREE.Group();
    rail.position.set(side * 1.55, 0, -1.21);
    rail.rotation.z = side * 0.095;
    machine.add(rail);
    separate(rail, side * 2.26, 0, 0.8);
    const cover = group(rail);
    separate(cover, side * 1.07, 0, 0.42, 0.15);
    function panel(width, height, depth, y, z, material) {
      mesh(cover, new THREE.BoxGeometry(width, height, depth), material, y).position.z = z;
    }
    mesh(rail, new THREE.BoxGeometry(0.33, 4.55, 0.4), dark, 0.16);
    for (const y of [-1.76, 2.07]) {
      mesh(rail, new THREE.BoxGeometry(0.36, 0.36, 0.42), steel, y);
      mesh(rail, new THREE.BoxGeometry(0.37, 0.045, 0.43), amber, y);
    }
    for (let j = -6; j <= 6; j++) {
      mesh(rail, new THREE.BoxGeometry(0.24, 0.056, 0.42), steel, 0.16 + j*0.23);
    }
    const conduit = group(rail);
    internals.push(conduit);
    separate(conduit, side * 0.48, 0, 0.21, 0.12);
    disk(conduit, 0.055, 3.92, 0.16, cyan);
    for (const y of [-1.33, 0.16, 1.65]) {
      disk(conduit, 0.15, 0.47, y, steel);
      for (let i = -2; i <= 2; i++) ring(conduit, 0.16, 0.038, y+i*0.09, copper);
    }
    panel(0.22, 4.4, 0.06, 0.16, 0.21, steel);
    panel(0.037, 4.2, 0.02, 0.16, 0.25, cyan);
    for (const y of [-1.65, 1.94]) {
      panel(0.51, 0.72, 0.55, y, 0, steel);
      panel(0.52, 0.064, 0.56, y, 0, amber);
    }
  }

  // The fictional core is suspended between the two exposed lenses.
  const core = group(machine);
  core.position.y = 0.17;
  const plasma = new THREE.MeshBasicMaterial({ color: 0xe1ffff });
  const crystal = mesh(core, new THREE.OctahedronGeometry(0.44), plasma, 0);
  crystal.scale.y = 1.66;
  const cage = mesh(core, new THREE.IcosahedronGeometry(0.79, 1),
    new THREE.MeshBasicMaterial({ color: 0x64faff, wireframe: true }), 0);
  const gimbals = [1.04, 1.33, 1.61].map((radius, i) => {
    const hoop = group(core);
    ring(hoop, radius, 0.046, 0, i === 1 ? copper : bright);
    ring(hoop, radius - 0.065, 0.014, 0, i === 1 ? amber : cyan);
    blocks(hoop, 12, radius, 0, 0.14, 0.107, 0.12, dark);
    blocks(hoop, 4, radius, 0, 0.18, 0.13, 0.14, i === 1 ? amber : cyan);
    return hoop;
  });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  const glowMap = document.createElement('canvas');
  glowMap.width = glowMap.height = 128;
  const ctx = glowMap.getContext('2d');
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0, '#cfffff');
  gradient.addColorStop(0.27, '#20ddffbf');
  gradient.addColorStop(0.58, '#008cff42');
  gradient.addColorStop(1, '#0055ff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,128,128);
  halo.material.map = new THREE.CanvasTexture(glowMap);
  core.add(halo);
  const streams = group(core);
  for (let i = 0; i < 6; i++) {
    const path = [];
    for (let j = -40; j <= 40; j++) {
      const h = j / 40;
      const a = i*tau/6 + h*4.2;
      const r = 0.14 + 0.59*h*h;
      path.push(new THREE.Vector3(r*Math.cos(a), 2.17*h, r*Math.sin(a)));
    }
    mesh(streams, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 80, 0.011, 5),
      i % 2 ? cyan : plasma, 0);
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
        float lift = 1.0 - smoothstep(seed * 0.55, seed * 0.55 + 0.45, power);
        p.xz *= 1.0 + lift * seed;
        p.y = mix(p.y, mod(p.y + 2.0 + time * (1.0 + seed * 2.0), 4.3) - 2.0, lift);
        intensity = smoothstep(0.0, 0.3, power) * (0.35 + 0.65 * seed) * (0.75 + 0.25 * sin(60.0*p.y - time*4.0));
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
  const figure = new THREE.Points(geometry, hologram);
  machine.add(figure);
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
  let progress = 0;
  function explode(t) {
    const ease = THREE.MathUtils.smootherstep;
    const open = ease(progress, 0, 1);
    machine.scale.setScalar(1 - open*0.33);
    machine.position.y = -open*0.18;
    turntable.position.y = -2.62 - open*0.67;
    guides.opacity = 0.58 * ease(progress, 0.72, 1);
    for (const { part, origin, offset, delay } of tracks) {
      part.position.copy(origin).addScaledVector(offset, ease(progress,delay,1));
    }
    const exposed = ease(progress,0.34,0.77);
    for (const part of internals) {
      part.visible = exposed > 0;
      part.scale.y = exposed;
    }
    core.visible = progress > 0.22;
    core.scale.setScalar(ease(progress,0.22,0.94));
    crystal.rotation.y = t * 1.2;
    cage.rotation.set(t*0.21, -t*0.47, 0);
    streams.rotation.y = -t*1.5;
    halo.scale.setScalar(4.2 + 0.32*Math.sin(t*3.8));
    gimbals.forEach((hoop, i) => {
      hoop.rotation.set(0.84+i*0.22, i*2.1+t*0.29, t*0.15+i*0.2, 'YXZ');
    });
    return open;
  }
  function render(now) {
    const delta = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const hint = Reveal.getCurrentSlide() === inside;
    const active = hint && answer.classList.contains('visible');
    const opening = hint && !active;
    progress = reduced.matches ? Number(opening) :
      THREE.MathUtils.clamp(progress + delta * (opening ? 0.77 : -1.13), 0, 1);
    const power = active && progress === 0 ?
      (reduced.matches ? 1 : Math.min(1, uniforms.power.value + delta*0.65)) : 0;
    uniforms.power.value = power;
    if (!reduced.matches) {
      uniforms.time.value += delta;
      rotors.forEach((rotor, i) => {
        rotor.rotation.y += delta * (i < 2 ? 1 : -1) * (0.18 + power + progress*0.4);
      });
    }
    const t = uniforms.time.value;
    const open = explode(t);
    if (pointerX === undefined && !reduced.matches) orbitTime += delta;
    machine.rotation.y = dragAngle + 0.38 * Math.cos(orbitTime * 0.32);
    scanner.position.y = 0.17 + 2.08 * Math.sin(t * 0.85);
    figure.visible = scanner.visible = power > 0;
    field.opacity = power * (0.055 + 0.27 * (1 - power));
    glow.position.y = open ? core.position.y : scanner.position.y;
    glow.intensity = power * 20 + open * 8;
    renderer.render(scene, camera);
  }
  function sync() {
    const current = Reveal.getCurrentSlide();
    if (current !== slide && current !== inside) {
      renderer.setAnimationLoop(null);
      progress = 0;
      uniforms.power.value = 0;
      return;
    }
    // Move the existing canvas so the rotation and drag angle survive the cut.
    if (!current.contains(host)) current.querySelector('.opening').append(host);
    let description = 'A machine with two circular platforms and two rails.';
    if (current === inside) {
      description = answer.classList.contains('visible') ?
        'The machine reassembles and a person materializes inside.' :
        'An exploded view showing coils and a glowing, spinning core.';
    }
    host.setAttribute('aria-label', description + ' Drag to rotate.');
    renderer.setAnimationLoop(document.hidden ? null : render);
  }
  Reveal.on('ready', sync);
  Reveal.on('slidechanged', sync);
  Reveal.on('fragmentshown', sync);
  Reveal.on('fragmenthidden', sync);
  document.addEventListener('visibilitychange', sync);
  if (Reveal.isReady()) sync();
}

buildTransporter().catch(error => console.warn('Transporter unavailable', error));
