async function createBeam() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(168, 328, false);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  document.querySelector('.cutaway').append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-42, 42, 82, -82, 1, 200);
  camera.position.z = 100;

  const count = 1800;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * 29;
    positions.setXYZ(i, radius * Math.cos(angle), Math.random() * 164 - 82, radius * Math.sin(angle));
    speeds[i] = 30 + Math.random() * 90;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  const material = new THREE.PointsMaterial({
    color: 0x9afaff,
    size: 2.6,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const beam = new THREE.Points(geometry, material);
  scene.add(beam);

  const slide = document.querySelector('#mystery');
  const answer = document.querySelector('#answer');
  let previousTime = 0;
  let startTime = 0;
  function animate(time) {
    const elapsed = (time - startTime) / 1000;
    const delta = Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    material.opacity = Math.min(1, elapsed * 3) * (0.35 + 0.6 * Math.exp(-elapsed));
    beam.rotation.y += delta * 0.55;
    for (let i = 0; i < count; i++) {
      const y = positions.getY(i) + speeds[i] * delta;
      positions.setY(i, y > 82 ? y - 164 : y);
    }
    positions.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function syncBeam() {
    const active = Reveal.getCurrentSlide() === slide && answer.classList.contains('visible');
    renderer.domElement.hidden = !active;
    startTime = previousTime = performance.now();
    renderer.setAnimationLoop(active ? animate : null);
  }
  for (const event of ['ready', 'fragmentshown', 'fragmenthidden', 'slidechanged']) {
    Reveal.on(event, syncBeam);
  }
  if (Reveal.isReady()) syncBeam();
}

createBeam().catch(error => console.warn('Beam animation unavailable', error));
