function createLaunchVehicle({world,clock,radius,mesh,cylinder,paint}, historical=false) {
  const ivory = paint(0xf3f6fc);
  const red = paint(0xe63220);
  const graphite = paint(0x152135);
  const silver = paint(0x8295ae);
  const glass = paint(0x046599, 90);
  const amber = new THREE.MeshBasicMaterial({ color: 0xffba52 });
  const pad = new THREE.Group();
  world.add(pad);
  const shipScale = 1 / 3;
  pad.scale.setScalar(shipScale);
  pad.position.y = radius;
  cylinder(pad, graphite, 32, 42, 10, -1);
  cylinder(pad, silver, 45, 42, 3, 5);
  cylinder(pad, graphite, 45, 45, 4, 8);
  for (let i = -3; i <= 3; i++) {
    mesh(pad, new THREE.BoxGeometry(4,1.6,2), amber, 8).position.set(i*12,8,Math.sqrt(45**2-(i*12)**2));
  }

  const ship = new THREE.Group();
  world.add(ship);
  ship.scale.setScalar(shipScale);
  if (!historical) buildClassicRocket();
  function buildClassicRocket() {
    // Smooth lathed ceramic fuselage with a separate vermilion nose cap.
    function hull(material, profile) {
      const curve = new THREE.SplineCurve(profile.map(([r,y]) => new THREE.Vector2(r,y)));
      mesh(ship, new THREE.LatheGeometry(curve.getPoints(48), 80), material);
    }
    hull(ivory, [[14,17],[19,30],[22,55],[22,95],[21,112],[18,128],[15,137]]);
    hull(red, [[15,137],[11,148],[6,158],[2,164],[0,165]]);
    cylinder(ship, graphite, 15.6, 16.1, 1.8, 136);
    cylinder(ship, red, 22.6, 22, 8, 48);
    cylinder(ship, graphite, 21.1, 20.8, 2, 40);
    cylinder(ship, silver, 17, 15, 5, 19);
    cylinder(ship, graphite, 12, 15, 15, 9);
    for (let i=0; i<4; i++) cylinder(ship, silver, 16-i*.7, 16-i*.7, 1.5, 2+i*4);

    const port = new THREE.Group();
    ship.add(port);
    port.position.set(0,100,21);
    for (const [r,z,mat] of [[13,0,graphite],[11.6,1.8,silver],[9.5,3,graphite]]) {
      const rim = cylinder(port,mat,r,r,3,0);
      rim.rotation.x = Math.PI/2;
      rim.position.z = z;
    }
    const windowPane = mesh(port,new THREE.SphereGeometry(8.3,40,24),glass);
    windowPane.scale.z = .48;
    windowPane.position.z = 4;
    const reflection = mesh(port,new THREE.TorusGeometry(6,.75,8,30,1.15),new THREE.MeshBasicMaterial({color:0x99faff}));
    reflection.rotation.z = 1.69;
    reflection.position.z = 7;

    const fin = new THREE.Shape();
    fin.moveTo(15,19);
    fin.lineTo(21,65);
    fin.bezierCurveTo(38,52,42,26,41,2);
    fin.lineTo(36,2);
    fin.quadraticCurveTo(30,19,15,19);
    const finGeometry = new THREE.ExtrudeGeometry(fin,{depth:5,bevelThickness:2,bevelSize:1.5,bevelSegments:4});
    finGeometry.translate(0,0,-2.5);
    for (const angle of [0,Math.PI,Math.PI/2]) mesh(ship,finGeometry,red).rotation.y = angle;
    ship.rotation.y = -0.14;
  }

  const thrust = { value: 0 };
  const plume = mesh(ship,new THREE.PlaneGeometry(96,164),new THREE.ShaderMaterial({
    uniforms: { time: clock, thrust },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `
      varying vec2 st;
      void main() {
        st = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform float thrust, time;
      void main() {
        float y = 1.-st.y;
        float x = abs(st.x-.5 + .018*y*sin(24.*y-46.*time));
        float pulse = .95+.05*sin(68.*y-63.*time);
        float w = (.15-.142*y)*pulse;
        float flame = (1.-smoothstep(.24*w,1.2*w,x))*(1.-smoothstep(.46,1.,y));
        float halo = exp(-x*9.)*(1.-y);
        vec3 color = mix(vec3(1.,.20,.025),vec3(1.,.96,.72),flame*1.5-y);
        gl_FragColor = vec4(max(color,vec3(1.,.22,.04)),thrust*(flame+halo*.7));
      }`
  }));
  const flash = new THREE.PointLight(0xff8435,0,145);
  ship.add(flash);
  flash.position.set(0,-9,18);
  function exhaust(length) {
    plume.visible = thrust.value > 0;
    plume.scale.y = length/164;
    plume.position.y = 1-length/2;
    flash.intensity = thrust.value*5500*shipScale**2;
  }
  return {ship,pad,shipScale,thrust,exhaust};
}

function buildLaunch(slide, gravityTurn = false) {
  const historical = slide.id === 'sputnik';
  const host = slide.querySelector('.flight');
  const cue = slide.querySelector('.fragment');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const earth = createEarthScene(host);
  const { renderer, scene, camera, world, globe, clock, radius, mesh, paint } = earth;
  const {ship,pad,shipScale,thrust,exhaust} = createLaunchVehicle(earth,historical);
  const mist = document.createElement('canvas');
  mist.width = mist.height = 96;
  const brush = mist.getContext('2d');
  const fade = brush.createRadialGradient(43,39,0,48,48,48);
  fade.addColorStop(0,'#f2f6ff');
  fade.addColorStop(.5,'#b0c0d6ae');
  fade.addColorStop(1,'#8395b500');
  brush.fillStyle = fade;
  brush.fillRect(0,0,96,96);
  const smoke = new THREE.InstancedMesh(new THREE.PlaneGeometry(3,3),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(mist),transparent:true,depthWrite:false}), 64);
  pad.add(smoke);
  smoke.scale.setScalar(1.45);
  smoke.frustumCulled = false;
  const puff = new THREE.Object3D();
  const clouds = Array.from({length:smoke.count}, (_,i) => {
    smoke.setColorAt(i,new THREE.Color().setScalar(.42 + .45*Math.random()));
    return { side: i%2 ? 1 : -1, start: i*.018, speed: 66+Math.random()*90,
      size: 7+Math.random()*13, rise: Math.random()*42, z: 18+Math.random()*58 };
  });
  function vent(t) {
    smoke.visible = t > 0 && t < 3;
    if (!smoke.visible) return;
    smoke.material.opacity = .65*(1-THREE.MathUtils.smoothstep(t,.96,2.65));
    clouds.forEach(({side,start,speed,size,rise,z},i) => {
      const age = Math.max(0,t-start);
      const x = speed*(1-Math.exp(-1.8*age));
      puff.position.set(side*x, 4+rise*age*.58-x*x/440, z);
      puff.scale.setScalar(size*(1-Math.exp(-age*5)));
      puff.updateMatrix();
      smoke.setMatrixAt(i,puff.matrix);
    });
    smoke.instanceMatrix.needsUpdate = true;
  }

  const startRadius = radius + 10*shipScale;
  const smooth = THREE.MathUtils.smoothstep;
  // The first slide deliberately holds the rocket motionless after engine cutoff.
  function straightUp(t) {
    const progress = THREE.MathUtils.smootherstep(t,.46,4.3);
    const zoom = .88-.21*progress;
    const altitude = 300*progress/zoom;
    world.scale.setScalar(zoom);
    world.position.y = -149-32*progress;
    ship.position.y = startRadius + altitude;
    thrust.value = smooth(t,0,.3)*(1-smooth(t,3.46,4.03));
    return altitude;
  }

  const turn = gravityTurn ? createGravityTurn(world,ship,startRadius) : null;
  const mission = historical ? createSputnik({slide,world,ship,globe,mesh,paint,turn}) : null;
  const button = slide.querySelector('.launch-button');
  let elapsed = 0;
  let last = 0;
  let launched = false;
  function render(now) {
    const dt = last ? (now-last)/1000 : 0;
    last = now;
    if (!reduced.matches) clock.value += dt;
    if (launched) elapsed = reduced.matches ? (mission?.previewTime ?? turn?.previewTime ?? 4.3) : elapsed+dt;
    const t = mission ? Math.min(elapsed,turn.cutoff) : elapsed;
    const altitude = turn ? turn.update(t,thrust) : straightUp(t);
    if (mission) mission.update(elapsed);
    else globe.rotation.y = -1.87 + .17*Math.sin(clock.value*.085);
    exhaust(Math.min(altitude/shipScale+5, (138+9*Math.sin(t*52))*thrust.value));
    vent(t);
    renderer.render(scene,camera);
  }

  function sync() {
    const active = Reveal.getCurrentSlide() === slide;
    const next = active && cue.classList.contains('visible');
    if (next !== launched) {
      elapsed = 0;
      launched = next;
      const description = turn ?
        'The rocket climbs, gradually turns sideways, then coasts in a circle around Earth.' :
        'The rocket launches straight up. Its engine cuts out and it hangs motionless above Earth.';
      host.setAttribute('aria-label', mission ?
        (launched ? 'Sputnik 1 separates from the rocket and orbits Earth.' : 'A rocket at Baikonur in the USSR.') :
        (launched ? description : 'A rocket standing on a small Earth.'));
    }
    if (button) button.querySelector('span').textContent = !launched ? 'Launch' : reduced.matches ? 'Reset' : 'Replay';
    last = 0;
    renderer.setAnimationLoop(null);
    if (active && !document.hidden) {
      if (reduced.matches) render(performance.now());
      else renderer.setAnimationLoop(render);
    }
  }
  if (turn) {
    slide.addEventListener('click',event => {
      if (Reveal.isOverview() || Reveal.getCurrentSlide() !== slide) return;
      if (!launched) Reveal.nextFragment();
      else if (button.contains(event.target)) {
        if (reduced.matches) Reveal.prevFragment();
        else elapsed = 0;
      }
    });
  }
  for (const event of ['ready','slidechanged','fragmentshown','fragmenthidden']) Reveal.on(event,sync);
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  if (Reveal.isReady()) sync();
}

// Illustrative path, with a vertical start and a tangent handoff to the orbit.
function createGravityTurn(world,ship,startRadius) {
  const orbitRadius = 245;
  const join = 1.35;
  const ascent = new THREE.CatmullRomCurve3(Array.from({length:161},(_,i) => {
    const u = i/160;
    const angle = join * u**2.2;
    const r = orbitRadius - (orbitRadius-startRadius)*(1-u)**2;
    return new THREE.Vector3(r*Math.sin(angle),r*Math.cos(angle),0);
  }));
  const circle = new THREE.CatmullRomCurve3(Array.from({length:256},(_,i) => {
    const angle = join + 2*Math.PI*i/256;
    return new THREE.Vector3(orbitRadius*Math.sin(angle),orbitRadius*Math.cos(angle),0);
  }),true);
  function trail(curve,segments,color) {
    const geometry = new THREE.TubeGeometry(curve,segments,1.4,6,curve.closed);
    const line = new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color,transparent:true}));
    line.position.z = curve.closed ? -16 : -20;
    world.add(line);
    const indices = geometry.index.count / segments;
    return (fraction,opacity=1) => {
      geometry.setDrawRange(0,Math.floor(segments*fraction)*indices);
      line.material.opacity = opacity;
    };
  }
  const drawClimb = trail(ascent,300,0xffbe70);
  const drawOrbit = trail(circle,720,0x63faff);
  const ignition = .46;
  const climbTime = 6;
  // Match the speed at the end of the accelerating climb to the coasting speed.
  const period = circle.getLength() / (2*ascent.getLength()/climbTime);
  const cutoff = ignition + climbTime;
  const tangent = new THREE.Vector3();
  ship.rotation.order = 'ZYX';
  function update(t,thrust) {
    const climb = THREE.MathUtils.clamp((t-ignition)/climbTime,0,1)**2;
    const laps = Math.max(0,(t-cutoff)/period);
    const path = laps > 0 ? circle : ascent;
    const phase = laps > 0 ? laps % 1 : climb;
    path.getPointAt(phase,ship.position);
    path.getTangentAt(phase,tangent);
    ship.rotation.z = -Math.atan2(tangent.x,tangent.y);
    drawClimb(climb);
    drawOrbit(Math.min(1,laps));
    thrust.value = THREE.MathUtils.smoothstep(t,0,.3)*(1-THREE.MathUtils.smoothstep(t,cutoff-.5,cutoff));
    return ship.position.length()-startRadius;
  }
  return {update, cutoff, drawClimb, previewTime: cutoff + 1.16*period};
}

try {
  buildLaunch(document.querySelector('#launch'));
  buildLaunch(document.querySelector('#gravity-turn'),true);
  buildLaunch(document.querySelector('#sputnik'),true);
} catch (error) {
  console.warn('Launch unavailable', error);
}
