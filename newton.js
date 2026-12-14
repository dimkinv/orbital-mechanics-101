// Newton's idealized thought experiment, in diagram coordinates.
function buildNewton() {
  const slide = document.querySelector('#newton');
  const host = slide.querySelector('.flight');
  const button = slide.querySelector('button');
  const status = slide.querySelector('.orbit-status');
  const { renderer, scene, camera, world, globe, clock, radius, mesh, paint } = createEarthScene(host);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const earthRadius = 170;
  world.scale.setScalar(earthRadius / radius);

  const diagram = new THREE.Group();
  scene.add(diagram);
  world.position.y = diagram.position.y = -12;
  diagram.position.z = 180;

  // Faceted grassy summit, overlapping the limb of the globe.
  const rock = new THREE.MeshStandardMaterial({ color: 0x516168, flatShading: true });
  const grass = new THREE.MeshStandardMaterial({ color: 0x72ae52, flatShading: true });
  const hill = new THREE.Group();
  diagram.add(hill);
  hill.position.z = -178;
  const slope = mesh(hill,new THREE.CylinderGeometry(34,87,90,12),rock,153);
  slope.scale.z = .45;
  const summit = mesh(hill,new THREE.CylinderGeometry(28,42,12,12),grass,200);
  summit.scale.z = .6;
  const pine = new THREE.MeshStandardMaterial({color:0x19835c,flatShading:true});
  for (const [x,y,h] of [[-42,178,21],[-49,168,15],[41,180,16],[49,166,22]]) {
    mesh(hill,new THREE.ConeGeometry(h*.31,h,7),pine,y+h/2).position.x = x;
  }

  // A storybook silhouette, facing right across the top of the diagram.
  const cannon = new THREE.Group();
  diagram.add(cannon);
  cannon.scale.setScalar(.6);
  cannon.position.set(-3,206 + 39*cannon.scale.y,26);
  const iron = paint(0x293958);
  const trim = paint(0xffb949);
  const dark = paint(0x10182b);
  const wood = paint(0x924325);
  function horizontal(x, length, left, right, material) {
    const obj = mesh(cannon,new THREE.CylinderGeometry(right,left,length,48),material);
    obj.rotation.z = -Math.PI/2;
    obj.position.x = x;
  }
  mesh(cannon,new THREE.SphereGeometry(21,40,24),iron).position.x = -26;
  horizontal(11,74,21,13,iron);
  horizontal(-24,5,22,22,trim);
  horizontal(19,4,17.5,17.5,trim);
  horizontal(46,13,17,17,iron);
  horizontal(52,5,18,18,trim);
  horizontal(55,2,13,13,dark);
  const wheel = new THREE.Group();
  cannon.add(wheel);
  wheel.position.set(-14,-16,24);
  for (const [r,z,material] of [[24,0,dark],[21,2,wood],[16,4,dark],[7,8,trim],[3,10,iron]]) {
    const circle = mesh(wheel,new THREE.CylinderGeometry(r,r,4,40),material);
    circle.rotation.x = Math.PI/2;
    circle.position.z = z;
  }
  for (let i=0; i<4; i++) {
    const spoke = mesh(wheel,new THREE.BoxGeometry(33,3.6,2),wood);
    spoke.position.z = 7;
    spoke.rotation.z = i*Math.PI/4;
  }

  // Fixed illustrative arcs. The first three end at the surface, the last closes.
  const startX = cannon.position.x + 56*cannon.scale.x;
  const startAngle = Math.atan2(startX,cannon.position.y);
  const orbitRadius = Math.hypot(startX,cannon.position.y);
  const arcs = [0.54,1.1,2.04,Math.PI*2].map((end,i) => {
    const orbit = i === 3;
    const points = [];
    const steps = orbit ? 360 : 120;
    for (let j=0; j<=steps; j++) {
      const angle = end*j/steps;
      const fraction = orbit ? 0 : (1-Math.cos(angle))/(1-Math.cos(end));
      const r = orbitRadius / (1 + (orbitRadius/earthRadius-1)*fraction);
      points.push(new THREE.Vector3(r*Math.sin(startAngle+angle),r*Math.cos(startAngle+angle),0));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const line = mesh(diagram,new THREE.TubeGeometry(curve,steps,orbit ? 1.65 : 1.25,6,orbit),
      new THREE.MeshBasicMaterial({ color: orbit ? 0x63faff : 0xffc07a, transparent:true }));
    const marker = mesh(diagram,new THREE.SphereGeometry(4,16,10),
      new THREE.MeshBasicMaterial({color:0xffbf72}));
    marker.position.copy(points[steps]);
    return {line,marker,curve,steps,seconds:[1.55,2,2.65,7.1][i]};
  });
  const ball = mesh(diagram,new THREE.SphereGeometry(9,36,24),paint(0xffaa27));
  mesh(ball,new THREE.SphereGeometry(10,36,24),
    new THREE.MeshBasicMaterial({color:0xffedb2,side:THREE.BackSide}));
  const halo = mesh(ball,new THREE.SphereGeometry(15,32,20),
    new THREE.MeshBasicMaterial({color:0xff9e25,opacity:.22,transparent:true,depthWrite:false}));

  let count = 0;
  let elapsed = 0;
  let last = 0;
  function draw(now) {
    const dt = last ? (now-last)/1000 : 0;
    last = now;
    if (!reduced.matches) clock.value += dt;
    globe.rotation.y = -1.87 + .17*Math.sin(clock.value*.085);
    const current = arcs[count-1];
    if (current) elapsed += dt;
    ball.visible = false;
    arcs.forEach(({line,marker,curve,steps,seconds},i) => {
      const active = i === count-1;
      const completed = i < count-1;
      const orbit = i === 3;
      const progress = reduced.matches ? 1 : Math.min(1,elapsed/seconds);
      line.visible = completed || active;
      line.material.opacity = completed ? .46 : .98;
      line.geometry.setDrawRange(0, Math.floor(steps*(completed ? 1 : progress))*36);
      marker.visible = !orbit && (completed || (active && progress === 1));
      if (active && (orbit || progress < 1)) {
        ball.visible = true;
        const phase = orbit ? (reduced.matches ? .32 : elapsed/seconds % 1) : progress;
        curve.getPointAt(phase,ball.position);
        ball.position.z = 78;
        halo.scale.setScalar(1+.08*Math.sin(clock.value*6));
      }
    });
    renderer.render(scene,camera);
  }

  function sync() {
    if (Reveal.getCurrentSlide() !== slide || document.hidden) {
      renderer.setAnimationLoop(null);
      return;
    }
    const next = slide.querySelectorAll('.fragment.visible').length;
    if (next !== count) {
      count = next;
      elapsed = 0;
    }
    const final = count === arcs.length;
    button.querySelector('span').textContent = final ? 'Reset' : 'Launch';
    button.querySelector('path').setAttribute('d',final ?
      'M4 4v7h7L8 8a6 6 0 1 1-1.5 6H3.4A9 9 0 1 0 6 6Z' : 'M6 3 21 12 6 21Z');
    status.textContent = final ? 'In orbit' : '';
    button.setAttribute('aria-label',final ? 'Reset experiment' : 'Launch '+(count+1)+' of 4');
    last = 0;
    renderer.setAnimationLoop(null);
    if (reduced.matches) draw(performance.now());
    else renderer.setAnimationLoop(draw);
  }
  button.addEventListener('click',() => {
    if (count === arcs.length) Reveal.slide(Reveal.getIndices().h,0,-1);
    else Reveal.nextFragment();
  });
  for (const event of ['ready','slidechanged','fragmentshown','fragmenthidden']) Reveal.on(event,sync);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  if (Reveal.isReady()) sync();
}

try {
  buildNewton();
} catch (error) {
  console.warn('Newton scene unavailable',error);
}
