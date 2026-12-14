
// The camera looks straight across the launch plane. The capsule and satellite
// are enlarged so the separation is legible from the back of a classroom.
function createSputnik({slide,world,ship,globe,mesh,paint,turn}) {
  const link = slide.querySelector('.satellite-link path');
  const target = slide.querySelector('.satellite-link circle');
  const smooth = THREE.MathUtils.smoothstep;
  const silver = paint(0xd8e3ef,80);
  const titanium = paint(0x566575);
  const ivory = paint(0xf1eadc);
  const scarlet = paint(0xcf2b25);
  const body = new THREE.Group();
  ship.add(body);

  function band(top,bottom,height,y,material) {
    return mesh(body,new THREE.CylinderGeometry(top,bottom,height,40),material,y);
  }
  band(13,17,120,67,titanium);
  band(13,14,44,105,ivory);
  band(14,14,6,112,scarlet);
  band(11,14,9,5,titanium);
  for (const side of [-1,1]) {
    const pod = band(3,12,82,48,silver);
    pod.position.x = side*20;
    pod.rotation.z = side*.115;
    band(12,12,6,9,scarlet).position.x = side*24;
    band(8,10,6,3,titanium).position.x = side*24;
  }
  const shell = new THREE.Group();
  body.add(shell);
  const profile = [[18,126],[18,148],[15,160],[8,172],[0,180]].map(([r,h])=>new THREE.Vector2(r,h));
  mesh(shell,new THREE.LatheGeometry(profile,40),ivory);
  mesh(shell,new THREE.CylinderGeometry(18.3,18.3,6,32),scarlet,132);

  // Orient the launch site (45.9 N, 63.3 E) at the top of the globe.
  const radians = THREE.MathUtils.degToRad;
  globe.rotation.set(radians(45.9-90),radians(-90-63.3),0,'XYZ');

  const satellite = new THREE.Group();
  world.add(satellite);
  const chrome = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 n;
      void main() {
        n = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 n;
      void main() {
        vec3 v = normalize(n);
        float h = dot(v,normalize(vec3(.35,1.,.16)));
        vec3 tint = mix(vec3(.12,.22,.33),vec3(.91,.97,1.),smoothstep(-.06,.48,h));
        tint += vec3(.45,.52,.6)*smoothstep(.2,1.,-h);
        tint += vec3(.42,.68,.95)*pow(1.-v.z,2.);
        tint += pow(max(0.,dot(v,normalize(vec3(-.46,.6,.7)))),32.);
        gl_FragColor = vec4(tint,1.);
      }`
  });
  mesh(satellite,new THREE.SphereGeometry(16,48,32),chrome);
  const seam = mesh(satellite,new THREE.TorusGeometry(16,.6,8,64),titanium);
  seam.rotation.x = 1.19;
  const rods = [-.79,-.32,.28,.72].map((tilt,i) => {
    const mount = new THREE.Group();
    satellite.add(mount);
    mount.position.set(tilt*14,-10,i%2 ? 8 : -8);
    const length = i%2 ? 54 : 63;
    mesh(mount,new THREE.CylinderGeometry(1.15,.62,length,10),silver,-length/2);
    mesh(mount,new THREE.CylinderGeometry(2.2,1.7,8,12),titanium,-3);
    return {mount,tilt};
  });

  // The overlay and the orthographic canvas share the deck's slide coordinates.
  function track(x,y) {
    const sx = 750+x, sy = 300-y;
    const dx = sx-452, dy = sy-378;
    const f = 23/Math.hypot(dx,dy);
    link.setAttribute('d','M414 378 H452 L'+(sx-dx*f)+' '+(sy-dy*f));
    target.setAttribute('cx',sx);
    target.setAttribute('cy',sy);
  }

  const ring = mesh(world,new THREE.TorusGeometry(1,.0026,6,256),
    new THREE.MeshBasicMaterial({color:0x92edff,transparent:true,depthWrite:false}));
  ring.position.z = -28;
  const exit = new THREE.Vector3();
  const forward = new THREE.Vector3();
  function update(t) {
    const age = t-turn.cutoff;
    const separated = age >= 0;
    slide.classList.toggle('departed',t>.18);
    slide.classList.toggle('deployed',age>.85);
    globe.rotation.y = radians(-90-63.3) + .17*Math.sin(Math.max(age,0)*.095);
    satellite.visible = ring.visible = separated;
    body.visible = age < 2.4;
    body.scale.setScalar(1-smooth(age,1.2,2.4));
    body.position.set(0,0,0);
    shell.position.set(0,0,0);
    shell.rotation.z = 0;
    shell.scale.setScalar(1);
    if (age < 0) return;

    // Uncover the payload, then let it drift clear of the carrier.
    const open = smooth(age,0,.85);
    shell.position.set(-145*open,85*open,0);
    shell.rotation.z = -.45*open;
    shell.scale.setScalar(1-smooth(age,.52,1.15));
    forward.set(0,1,0).applyQuaternion(ship.quaternion);
    exit.copy(ship.position).addScaledVector(forward,49);
    const a = exit.length();
    const b = a*.93;
    const theta = Math.atan2(exit.x,exit.y);
    const phase = age*.36;
    const expand = smooth(age,.1,1.15);
    // Start at the payload's exit point, on the ring's local +Y axis.
    ring.scale.set(b,a,1);
    ring.rotation.z = -theta;
    ring.material.opacity = expand*.34;
    ring.updateMatrix();
    satellite.position.set(Math.sin(phase),Math.cos(phase),0).applyMatrix4(ring.matrix);
    satellite.position.z = 35;
    satellite.rotation.z = -theta-phase-Math.PI/2;
    satellite.scale.setScalar(.28+.72*expand);
    for (const {mount,tilt} of rods) {
      mount.rotation.z = tilt*expand;
      mount.scale.y = expand;
    }
    body.position.y = age*132;
    body.position.x = age*age*51;
    turn.drawClimb(1,1-smooth(age,0,1.4));
    track(satellite.position.x,satellite.position.y);
  }
  return {update,previewTime:turn.cutoff+7.5};
}
