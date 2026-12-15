function createSpaceScene(host,width=700,height=620) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio * 1.5));
  renderer.setSize(width, height, false);
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-width/2, width/2, height/2, -height/2, 1, 1500);
  camera.position.z = 800;
  const world = new THREE.Group();
  scene.add(world);

  function mesh(parent, geometry, material, y = 0) {
    const obj = new THREE.Mesh(geometry, material);
    obj.position.y = y;
    parent.add(obj);
    return obj;
  }
  function cylinder(parent, material, top, bottom, height, y) {
    return mesh(parent, new THREE.CylinderGeometry(top, bottom, height, 64), material, y);
  }

  scene.add(new THREE.HemisphereLight(0xe7f4ff,0x88afff,1.65));
  function light(color, intensity, x, y, z) {
    const sun = new THREE.DirectionalLight(color,intensity);
    sun.position.set(x,y,z);
    scene.add(sun);
  }
  light(0xfff1df, 2.15, -6, 6, 4);
  light(0x60caff, 3.6, 4, 1, -3);
  const paint = (color, gloss = 45) => new THREE.MeshPhongMaterial({
    color, shininess: gloss, specular: 0x7991a5
  });
  return {renderer,scene,camera,world,mesh,cylinder,paint,clock:{value:0}};
}

function createEarthScene(host) {
  const space=createSpaceScene(host);
  const {mesh,world,clock}=space;
  // A coastline mask keeps the geography independent of the lighting and clouds.
  const mask = document.createElement('canvas');
  mask.width = 1800;
  mask.height = 900;
  const ctx = mask.getContext('2d');
  ctx.scale(0.5, 0.5);
  ctx.fillStyle = 'white';
  ctx.fill(earthLand, 'evenodd');
  const radius = 153;
  const globe = mesh(world, new THREE.SphereGeometry(radius, 128, 96),
    new THREE.ShaderMaterial({
      uniforms: { coast: { value: new THREE.CanvasTexture(mask) }, time: clock },
      vertexShader: `
        varying vec2 st;
        varying vec3 n;
        void main() {
          st = uv;
          n = normalMatrix * normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying vec2 st;
        varying vec3 n;
        uniform sampler2D coast;
        uniform float time;
        float hash(vec2 p) {
          vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
          q += dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                     mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
        }
        float fbm(vec2 p) {
          float v = 0., amp = .5;
          for(int i=0;i<6;i++) {
            v += noise(p)*amp;
            amp *= .52;
            p = mat2(1.68,1.2,-1.2,1.68)*p;
          }
          return v;
        }
        void main() {
          vec3 normal = normalize(n);
          vec3 light = normalize(vec3(-.84,.74,.56));
          float sun = dot(normal,light);
          vec2 uv = st*vec2(2.,1.);
          float land = texture2D(coast,st).a;
          float shelf = texture2D(coast,st,3.).a;
          float terrain = fbm(uv*35.);
          float dry = smoothstep(.43,.69,terrain+.27*cos((st.y-.64)*23.));
          vec3 soil = mix(vec3(.085,.51,.33),vec3(.83,.68,.39),dry);
          soil *= .7+.54*terrain;
          soil = mix(soil,vec3(.9,.96,1.),smoothstep(.36,.445,abs(st.y-.5)+.1*(terrain-.5)));
          vec3 ocean = mix(vec3(.015,.17,.48),vec3(.02,.52,.8),terrain*.56+.85*shelf);
          float glint = pow(max(dot(normal,normalize(light+vec3(0,0,1))),0.),26.);
          vec3 color = mix(ocean+glint*vec3(.28,.39,.37),soil,land);

          vec2 p = (uv+vec2(time*.0015,0.))*vec2(21.,32.);
          float swirl = fbm(p*.32);
          float vapor = fbm(p + 3.5*vec2(swirl,swirl*swirl));
          float clouds = smoothstep(.51,.77,vapor)*.92;
          color = mix(color,vec3(.94,.98,1.),clouds);
          color *= .11+.95*smoothstep(-.38,.82,sun);
          color += vec3(.0,.03,.10);
          float rim = pow(1.-max(normal.z,0.),3.);
          color += vec3(.24,.62,1.)*rim*(.32+.88*smoothstep(-.5,.64,sun));
          gl_FragColor = vec4(color,1.);
        }`
    }));
  globe.rotation.set(0.17,-1.87,-0.16,'ZXY');

  // Screen-facing atmospheric glow behind the globe.
  mesh(world, new THREE.PlaneGeometry(420,420), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 p;
      void main() {
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      void main() {
        float d = max(0.,length(p)-153.);
        float glow = .65*exp(-d*.31)+.28*exp(-d*.056);
        gl_FragColor = vec4(.12,.58,1.,glow*(1.-smoothstep(36.,57.,d)));
      }`
  })).position.z = -160;

  return {...space,globe,radius};
}
function createSatellite(scene,mesh,paint,color) {
  const sat=new THREE.Group();
  scene.add(sat);
  const steel=paint(0xc3d5ef), cells=paint(0x1647a4);
  const edge=new THREE.MeshBasicMaterial({color});
  function box(x,w,h,d,m,z=0) {
    mesh(sat,new THREE.BoxGeometry(w,h,d),m).position.set(x,0,z);
  }
  box(0,10,13,9,steel);
  box(0,7,4,1,edge,5);
  for(const s of [-1,1]){
    box(s*12,15,1.6,1,steel);
    box(s*15,14,10,1,edge,1);
    box(s*15,13,9,1,cells,2);
    for(const dx of [-3,0,3]) box(s*15+dx,.45,9,1,steel,3);
  }
  mesh(sat,new THREE.SphereGeometry(4,20,12),steel,7);
  return sat;
}

