function buildPalmahim() {
  const slide=document.querySelector('#palmahim');
  const host=slide.querySelector('.element-view');
  const launch=slide.querySelector('#palmahim-launch');
  const play=slide.querySelector('#palmahim-play');
  const reset=slide.querySelector('#palmahim-reset');
  const answer=slide.querySelector('.palmahim-answer');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const earth=createEarthScene(host);
  const {scene,camera,renderer,world,globe,radius,mesh,paint,clock}=earth;
  const {smoothstep,lerp,degToRad}=THREE.MathUtils;
  const size=222;
  world.scale.setScalar(size/radius);
  // Keep the eastern Mediterranean in the same place through every phase.
  globe.rotation.set(degToRad(13),degToRad(-112),0,'XYZ');
  const map=new THREE.TextureLoader().load(blueMarbleSeptember,()=>{dirty=true;});
  globe.material.uniforms.coast.value.dispose();
  globe.material.dispose();
  globe.material=new THREE.ShaderMaterial({
    uniforms:{ earthMap:{value:map} },
    vertexShader:`
      varying vec2 st;
      varying vec3 n;
      void main(){
        st=uv;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec3 n;
      uniform sampler2D earthMap;
      void main(){
        vec3 normal=normalize(n);
        vec3 base=texture2D(earthMap,st).rgb;
        float water=smoothstep(.02,.12,base.b-base.r);
        vec3 color=mix(base,vec3(.035,.25,.55)+base*.38,water);
        float light=dot(normal,normalize(vec3(-.57,.82,.86)));
        color*=.19+.92*smoothstep(-.32,.72,light);
        float rim=pow(1.-max(normal.z,0.),3.);
        color+=vec3(.21,.61,1.)*rim+vec3(.0,.025,.07);
        gl_FragColor=vec4(color,1.);
      }`
  });

  // The marker and the flight share one point on the globe's coastline.
  const lat=degToRad(32), lon=degToRad(34.7);
  const site=new THREE.Vector3(Math.cos(lat)*Math.cos(lon),Math.sin(lat),
    -Math.cos(lat)*Math.sin(lon)).applyQuaternion(globe.quaternion);
  const x=350+size*site.x, y=310-size*site.y;
  for(const pin of host.querySelectorAll('circle')) {
    pin.setAttribute('cx',x);
    pin.setAttribute('cy',y);
  }
  host.querySelector('path').setAttribute('d','M'+x+' '+y+' L450 296 H474');

  // A schematic westbound arc. Use one orbital plane for the line, release
  // point and satellite so the projected ellipse always matches the flight.
  const west=new THREE.Vector3(-1,-.055,0).projectOnPlane(site).normalize();
  const orbit=310;
  function point(angle,r=orbit) {
    return site.clone().multiplyScalar(r*Math.cos(angle)).addScaledVector(west,r*Math.sin(angle));
  }
  const {ship,pad,thrust,exhaust}=createLaunchVehicle({...earth,world:scene});
  pad.visible=false;
  const satellite=createSatellite(scene,mesh,paint,0xffb570);
  const color=0xffb570;
  const ring=new THREE.Group();
  scene.add(ring);
  const curve=new THREE.CatmullRomCurve3(Array.from({length:192},(_,i)=>point(i*Kepler.tau/192)),true);
  const line=mesh(ring,new THREE.TubeGeometry(curve,256,1.8,8,true),
    new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false}));
  const back=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(384)),
    new THREE.LineDashedMaterial({color,dashSize:6,gapSize:6,transparent:true,
      depthFunc:THREE.GreaterDepth,depthWrite:false}));
  back.computeLineDistances();
  ring.add(back);
  const farDot=mesh(ring,new THREE.SphereGeometry(5,16,8),
    new THREE.MeshBasicMaterial({color,depthFunc:THREE.GreaterDepth,transparent:true,opacity:.72,depthWrite:false}));
  const climbTime=5, release=1.17, speed=2*release/climbTime;
  function climb(u) {
    const angle=release*u*u;
    return point(angle,lerp(size+3,orbit,smoothstep(u,0,1)));
  }
  const climbCurve=new THREE.CatmullRomCurve3(Array.from({length:161},(_,i)=>climb(i/160)));
  const lengths=climbCurve.getLengths(160);
  const trail=mesh(scene,new THREE.TubeGeometry(climbCurve,160,2.1,8),
    new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false}));
  const description=host.getAttribute('aria-label');
  let dirty=true, flying=false, paused=false, elapsed=0;
  function start(step) {
    flying=step>0;
    paused=flying && reduced.matches;
    elapsed=paused ? climbTime+1.6 : 0;
    dirty=true;
    slide.classList.toggle('launched',flying);
    launch.textContent=flying?'Replay':'Launch';
    play.hidden=reset.hidden=!flying;
    play.textContent=paused?'Play':'Pause';
    host.setAttribute('aria-label',flying?
      'The rocket heads west over the Mediterranean and releases a satellite into retrograde orbit.':description);
  }
  function draw(dt) {
    if(!dirty && (!flying || paused)) return;
    dirty=false;
    if(flying && !paused) elapsed+=dt;
    clock.value=elapsed;
    const t=Math.max(0,elapsed-.35);
    const age=t-climbTime;
    const u=Math.min(1,t/climbTime);
    const deployed=age>=0;
    const clear=smoothstep(age,0,1.15);
    const angle=release+speed*age;
    const nose=point(angle);
    const body=climb(u);
    const tangent=climb(u+.001).sub(body).normalize();
    // Show the rocket side-on at the pad. Bring its nose onto the orbit
    // before release, then let the carrier fall behind the satellite.
    const turn=smoothstep(u,0,.38);
    const direction=new THREE.Vector3(0,1,0).lerp(tangent,turn).normalize();
    ship.visible=age<1.65;
    ship.position.copy(body).addScaledVector(direction,-55*smoothstep(u,.3,1));
    if(deployed) {
      ship.position.addScaledVector(direction,age*58);
      ship.position.addScaledVector(body,-.065*age*age);
    }
    ship.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
    ship.scale.setScalar((1-smoothstep(age,.72,1.65))/3);
    thrust.value=smoothstep(elapsed,0,.35)*(1-smoothstep(u,.85,1));
    exhaust(thrust.value*(104+8*Math.sin(t*53)));
    trail.visible=t>0 && age<1.5;
    trail.geometry.setDrawRange(0,48*Math.floor(160*lengths[Math.floor(160*u)]/lengths[160]));
    trail.material.opacity=.93*(1-smoothstep(age,0,1.5));
    satellite.visible=ring.visible=deployed;
    if(deployed) {
      satellite.position.copy(nose);
      satellite.rotation.set(.18,-.14,.3+.18*Math.sin(angle));
      satellite.scale.setScalar(.36+1.18*clear);
      farDot.position.copy(nose);
      line.material.opacity=clear*.95;
      back.material.opacity=clear*.65;
    }
    answer.hidden=age<.8;
    renderer.render(scene,camera);
  }
  launch.onclick=()=>flying ? start(1) : Reveal.nextFragment();
  reset.onclick=()=>Reveal.prevFragment();
  play.onclick=()=>{paused=!paused;play.textContent=paused?'Play':'Pause';};
  runElementSlide(slide,start,draw);
}
buildPalmahim();
