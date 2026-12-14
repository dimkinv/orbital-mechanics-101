function buildSky() {
  const canvas = document.querySelector('#sky');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true });
  // The shader palette already uses display RGB values.
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const scene = new THREE.Scene();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // Bake the clouds, planets and rings only when the viewport changes.
  const backdrop = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const plane = new THREE.PlaneGeometry(2, 2);
  const landscape = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    uniforms: { size: { value: new THREE.Vector2() } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform vec2 size;
      float hash(vec2 p) {
        vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float clouds(vec2 p) {
        float v = 0., a = .52;
        for(int i=0; i<7; i++) {
          v += a*noise(p);
          p = mat2(1.69,1.24,-1.24,1.69)*p + 19.;
          a *= .5;
        }
        return v;
      }
      vec3 planet(vec3 sky, vec2 p, bool giant) {
        float r = length(p);
        vec3 n = vec3(p,sqrt(max(0.,1.-r*r)));
        vec3 sun = giant ? normalize(vec3(-.83,.64,.16)) : normalize(vec3(.55,.92,-.36));
        float light = max(0.,dot(n,sun));
        vec3 air = giant ? vec3(.45,.32,.23) : vec3(.19,.52,.88);
        sky += air * light * (.21*exp(-abs(r-1.)*26.) + .055*exp(-abs(r-1.)*5.));
        if(r >= 1.) return sky;
        vec3 surface;
        if(giant) {
          float lat = asin(p.y) + .018*clouds(p*12.);
          float bands = noise(vec2(lat*18.,2.))*.6 + noise(vec2(lat*91.,3.))*.3
                      + noise(vec2(lat*220.,5.))*.1;
          surface = mix(vec3(.19,.105,.09),vec3(.66,.53,.4),bands);
          // Cast the inner ring's shadow onto the lower hemisphere.
          float ring = length(vec2(p.x+.83*p.y/.64,n.z+3.8*p.y));
          if(p.y<0.) surface *= 1.-.55*smoothstep(1.22,1.3,ring)*(1.-smoothstep(2.,2.12,ring));
        } else {
          vec2 uv = vec2(atan(n.x,n.z),asin(n.y));
          float vapor = clouds(uv*vec2(10.,17.)+clouds(uv*6.)*2.);
          surface = mix(vec3(.026,.09,.18),vec3(.39,.54,.68),smoothstep(.36,.8,vapor));
        }
        vec3 body = vec3(.012,.022,.049) + surface * (.035+.79*light);
        body += air * pow(1.-n.z,3.) * (.08+light);
        return mix(body,sky,smoothstep(1.-1.5/min(size.x,size.y)/.13,1.,r));
      }
      void main() {
        vec2 uv = gl_FragCoord.xy/size;
        vec2 unit = size/min(size.x,size.y);
        vec2 p = uv*unit;
        float dust = clouds(p*3.3);
        float lane = uv.y-.23-.56*uv.x + .34*(dust-.5);
        float wisps = clouds(p*8.+dust*2.);
        float haze = exp(-lane*lane*24.) * pow(wisps,3.) + .13*dust*dust;
        vec3 sky = vec3(.012,.025,.061) + vec3(.012,.034,.061)*dust;
        sky += mix(vec3(.04,.17,.29),vec3(.21,.09,.29),smoothstep(.32,.76,dust))*haze*1.4;
        sky += (hash(gl_FragCoord.xy)-.5)/255.;
        sky = planet(sky,(p-vec2(.11,-.42))/.56,false);

        vec2 q = (p-vec2(unit.x-.24,unit.y-.235))/.122;
        q = mat2(.934,-.358,.358,.934)*q;
        sky = planet(sky,q,true);
        float radius = length(q*vec2(1.,4.4));
        if(radius>1.16 && radius<2.19 && (q.y<0. || length(q)>1.)) {
          float bands = .45+.32*noise(vec2(radius*155.,1.))+.23*noise(vec2(radius*42.,2.));
          float density = smoothstep(1.16,1.5,radius)*(1.-smoothstep(2.08,2.19,radius));
          density *= .16+.84*smoothstep(.012,.036,abs(radius-1.83));
          if(radius>1.83) density *= .64;
          vec3 ringPoint = vec3(q,-4.28*q.y);
          vec3 lightDir = normalize(vec3(-.83,.64,.16));
          float shadow = smoothstep(.9,1.06,length(ringPoint-lightDir*min(0.,dot(ringPoint,lightDir))));
          sky = mix(sky,vec3(.49,.415,.354)*bands*(.15+.85*shadow),density*.83);
        }
        gl_FragColor = vec4(sky,1.);
      }`
  }));
  scene.background = backdrop.texture;

  // A fixed seed keeps individual stars in place through resizes and slide changes.
  let seed = 73;
  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }
  const positions = [];
  for (let i = 0; i < 6000; i++) positions.push(random(), random(), random());
  const dots = new THREE.BufferGeometry();
  dots.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const time = { value: 0 };
  const stars = new THREE.Points(dots, new THREE.ShaderMaterial({
    uniforms: { time, scale: { value: 1 }, aspect: { value: new THREE.Vector2() } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time, scale;
      uniform vec2 aspect;
      varying float power, tint;
      void main() {
        vec2 uv = position.xy;
        float s = position.z;
        float bright = pow(s,12.);
        float pulse = sin(time*(.45+s)+uv.x*350.);
        power = (.12+.29*s+.32*bright)*(.86+.14*pulse);
        power *= .55+.45*smoothstep(.12,.55,length(uv-.5));
        vec2 p = uv*aspect;
        vec2 q = p-aspect+vec2(.24,.235);
        if(length(q)<.122 || length(p-vec2(.11,-.42))<.56) power = 0.;
        tint = fract(uv.y*143.);
        gl_Position = vec4(uv*2.-1.,0.,1.);
        gl_PointSize = scale*(2.+2.*s+10.*bright);
      }`,
    fragmentShader: `
      varying float power, tint;
      void main() {
        vec2 p = gl_PointCoord-.5;
        float r = length(p);
        float alpha = exp(-r*r*66.)+.13*exp(-r*r*13.);
        vec3 color = mix(vec3(.52,.74,1.),vec3(1.,.85,.68),tint*tint);
        gl_FragColor = vec4(color,alpha*power);
      }`
  }));
  stars.frustumCulled = false;
  scene.add(stars);

  const comet = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { opacity: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float opacity;
      void main() {
        vec2 p = (vUv-vec2(.09,.5))*vec2(8.,1.);
        float d = length(p);
        float head = exp(-d*14.)+.32*exp(-d*5.);
        float tail = exp(-abs(p.y)*32./(1.+d))*exp(-d*.62)*smoothstep(-.05,.1,p.x);
        gl_FragColor = vec4(.57,.81,1.,opacity*(head+.68*tail));
      }`
  }));
  scene.add(comet);

  let width, height, unit, frame, last = 0;
  function draw() {
    const t = time.value;
    const phase = (t + 2) % 16 / 5;
    comet.visible = phase < 1;
    if (comet.visible) {
      const upper = Math.floor((t+2)/16) % 2 === 0;
      const angle = upper ? .34 : .48;
      const distance = (.5-phase)*.9*unit;
      comet.position.set((upper ? -.22 : .28)*width+distance*Math.cos(angle),
        (upper ? .39 : -.29)*height+distance*Math.sin(angle),0);
      comet.rotation.z = angle;
      comet.scale.set(.14*unit,.0175*unit,1);
      comet.material.uniforms.opacity.value = .68*Math.sin(Math.PI*phase);
    }
    renderer.render(scene, camera);
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    unit = Math.min(width,height);
    if (!unit) return;
    const ratio = Math.min(devicePixelRatio, 2, 2560/Math.max(width,height));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width,height,false);
    Object.assign(camera,{ left:-width/2, right:width/2, top:height/2, bottom:-height/2 });
    camera.updateProjectionMatrix();
    backdrop.setSize(canvas.width,canvas.height);
    landscape.material.uniforms.size.value.set(canvas.width,canvas.height);
    renderer.setRenderTarget(backdrop);
    renderer.render(landscape,camera);
    renderer.setRenderTarget(null);
    dots.setDrawRange(0,Math.min(6000,Math.ceil(width*height/430)));
    stars.material.uniforms.scale.value = ratio*Math.max(1,unit/850);
    stars.material.uniforms.aspect.value.set(width/unit,height/unit);
    draw();
  }
  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now-last < 32) return;
    time.value += Math.min(.1,(now-last)/1000);
    last = now;
    draw();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!reduced.matches && !document.hidden) frame = requestAnimationFrame(animate);
  }
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  resize();
  sync();
}

try {
  buildSky();
} catch (error) {
  console.warn('Sky unavailable',error);
}
