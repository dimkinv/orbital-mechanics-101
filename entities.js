function buildEntities() {
  const slide = document.querySelector('#entities');
  const host = slide.querySelector('.element-view');
  const play = slide.querySelector('.minor');
  const total = slide.querySelector('output');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const layers = [...slide.querySelectorAll('[data-layer]')];
  // ESA Space Environment Statistics, 17 Nov 2026. The catalogue includes active payloads.
  const active = 15700;
  const populations = {
    active:  { count:active,       size:1.85, color:[.30,.92,1.0], opacity:.88 },
    tracked: { count:47600-active, size:1.45, color:[1.0,.48,.12], opacity:.86 },
    small:   { count:1500000,     size:.86,  color:[.66,.38,1.0], opacity:.18 }
  };
  const view = new THREE.Group();
  const north = new THREE.Vector3(0,1,0);
  const time = {value:0};
  let space, frame, last, drag;
  let paused = reduced.matches, pitch = .37, yaw = 0;

  // One static 8-byte record per point. Generate illustrative circular orbits
  // once per layer, then advance every object on the GPU using a shared clock.
  function makeCloud(key) {
    const {count,size,color,opacity} = populations[key];
    const data = new Uint16Array(count*4);
    let seed = count;
    function random() {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    }
    for (let i=0; i<data.length; i+=4) {
      const group = random();
      let altitude, tilt;
      if (key==='active' && group<.68) {
        // Closely spaced constellation shells.
        altitude = 480 + 120*random();
        tilt = (random()<.72 ? 53 : 43) + random()-.5;
      } else if (group < (key==='active' ? .94 : .90)) {
        altitude = 300 + 1300*(random()+random())/2;
        tilt = random()<.45 ? 96+5*random() : 25+90*random();
      } else if (group < (key==='active' ? .96 : .985)) {
        altitude = 1600 + 25000*random()**2;
        tilt = 110*random();
      } else {
        altitude = 35786 + (key==='active' ? 0 : 1500*(random()-.5));
        tilt = random()*(key==='active' ? 2 : 16);
      }
      data[i] = altitude;
      data[i+1] = tilt/180*65535;
      data[i+2] = random()*65536;
      data[i+3] = random()*65536;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('orbit',new THREE.BufferAttribute(data,4,true));
    geometry.setDrawRange(0,count);
    const material = new THREE.ShaderMaterial({
      transparent:true, depthWrite:false,
      uniforms:{
        time, size:{value:size*space.renderer.getPixelRatio()},
        tint:{value:new THREE.Vector4(...color,opacity)}
      },
      vertexShader:`
        attribute vec4 orbit;
        uniform float time, size;
        void main() {
          float h = orbit.x * 65535.;
          float inc = orbit.y * 3.141593;
          float node = orbit.z * 6.283185;
          float ratio = 42164. / (6371. + h);
          float u = orbit.w * 6.283185 + time * ratio * sqrt(ratio);
          vec3 p = vec3(cos(u), sin(inc)*sin(u), -cos(inc)*sin(u));
          p.xz = mat2(cos(node),-sin(node),sin(node),cos(node)) * p.xz;
          // Compress altitude for visibility. Orbital rate uses physical radius.
          float r = 124. + 27. * log(1. + h/75.);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p*r,1.);
          gl_PointSize = size;
        }`,
      fragmentShader:`
        uniform vec4 tint;
        void main() {
          float d = distance(gl_PointCoord,vec2(.5));
          gl_FragColor = vec4(tint.rgb,tint.a * (1. - smoothstep(.2,.55,d)));
        }`
    });
    const points = new THREE.Points(geometry,material);
    // Lay the translucent haze down first to keep both catalogue colours legible.
    points.renderOrder = {small:1,tracked:2,active:3}[key];
    points.frustumCulled = false;
    view.add(points);
    return points;
  }

  function draw(now) {
    const {renderer,scene,camera,globe,clock} = space;
    if (!paused && last) clock.value += Math.min((now-last)/1000,.25);
    last = now;
    time.value = clock.value*.023;
    view.rotation.set(pitch,yaw,-.23,'ZXY');
    globe.quaternion.setFromAxisAngle(north,-1.87+time.value).premultiply(view.quaternion);
    renderer.render(scene,camera);
    if (!paused) frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (document.hidden || Reveal.getCurrentSlide()!==slide || Reveal.isOverview()) return;
    if (!space) {
      space = createEarthScene(host);
      space.world.scale.setScalar(124/space.radius);
      space.scene.add(view);
    }
    for (const button of layers) {
      const key = button.dataset.layer;
      const layer = populations[key];
      const visible = button.getAttribute('aria-pressed')==='true';
      button.querySelector('strong').textContent = visible ? layer.count.toLocaleString('en-US') : '???';
      if (visible && !layer.cloud) layer.cloud = makeCloud(key);
      if (layer.cloud) layer.cloud.visible = visible;
    }
    play.textContent = paused ? 'Play' : 'Pause';
    last = 0;
    draw(performance.now());
    const points = space.renderer.info.render.points;
    total.textContent = points ? points.toLocaleString('en-US')+' points' : '';
  }
  for (const button of layers) {
    button.onclick = () => {
      button.setAttribute('aria-pressed',button.getAttribute('aria-pressed')!=='true');
      sync();
    };
  }
  play.onclick = () => { paused = !paused; sync(); };
  host.onpointerdown = event => {
    host.setPointerCapture(event.pointerId);
    drag = {x:event.clientX,y:event.clientY,pitch,yaw};
  };
  host.onpointermove = event => {
    if (!drag || !host.hasPointerCapture(event.pointerId)) return;
    yaw = drag.yaw+(event.clientX-drag.x)*.008;
    pitch = THREE.MathUtils.clamp(drag.pitch+(event.clientY-drag.y)*.008,-1.57,1.57);
    if (paused) sync();
  };
  host.onlostpointercapture = () => { drag = null; };
  host.onwheel = event => {
    if (!space || Reveal.isOverview()) return;
    event.preventDefault();
    const camera = space.camera;
    camera.zoom = THREE.MathUtils.clamp(camera.zoom*Math.exp(-event.deltaY*.001),1,2);
    camera.updateProjectionMatrix();
    if (paused) sync();
  };
  reduced.addEventListener('change',() => { paused = reduced.matches; sync(); });
  document.addEventListener('visibilitychange',sync);
  Reveal.on('slidechanged',event => {
    if (event.currentSlide===slide) {
      for (const button of layers) button.setAttribute('aria-pressed','false');
    }
    sync();
  });
  for (const name of ['ready','overviewshown','overviewhidden']) Reveal.on(name,sync);
  if (Reveal.isReady()) sync();
}
buildEntities();
