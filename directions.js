function buildDirections() {
  const slide=document.querySelector('#directions');
  const host=slide.querySelector('.direction-scene');
  const next=slide.querySelector('#direction-next');
  const play=slide.querySelector('#direction-play');
  const summary=slide.querySelector('.direction-summary');
  const question=summary.textContent;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const earth=createEarthScene(host);
  const {renderer,scene,camera,world,globe,radius,mesh,paint,clock}=earth;
  renderer.setSize(1100,620,false);
  camera.left=-550;
  camera.right=550;
  camera.updateProjectionMatrix();
  const twin=world.clone();
  scene.add(twin);
  const {tau}=Kepler;
  const {smoothstep,lerp}=THREE.MathUtils;
  const orbit=258, climb=4.3, rate=tau/11, spin=rate/15.53;
  const eastSpeed=Math.round(tau*6378137/OrbitLab.day);
  const white=0xffffff;
  let step=0, time=0, paused=false, tilt=0;

  function arc(parent,r,from,to,color,width,opacity=1) {
    const path=new THREE.EllipseCurve(0,0,r,r,from,to);
    const pts=path.getPoints(128).map(p=>new THREE.Vector3(p.x,p.y,0));
    const geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),180,width,6);
    return mesh(parent,geometry,new THREE.MeshBasicMaterial({color,opacity,transparent:opacity<1}));
  }
  function pointer(parent,r,angle,sign,color,size) {
    const head=mesh(parent,new THREE.ConeGeometry(size*.41,size,16),
      new THREE.MeshBasicMaterial({color}));
    head.position.set(r*Math.sin(angle),r*Math.cos(angle),0);
    head.rotation.z=-angle-sign*Math.PI/2;
  }
  // The two ascents begin with the same eastward motion. Interpolate to
  // opposite tangential velocities of equal magnitude at circular insertion.
  function flight(t,sign) {
    const f=Math.min(1,t/climb);
    const angle=spin*climb*f+(sign*rate-spin)*climb*f*f/2+sign*rate*Math.max(0,t-climb);
    const r=lerp(radius+3.3,orbit,1-(1-f)**3);
    return new THREE.Vector3(r*Math.sin(angle),r*Math.cos(angle),0);
  }
  function side(root,planet,sign,color,selector) {
    const panel=slide.querySelector(selector);
    const caption=panel.querySelector('p');
    const value=panel.querySelector('strong');
    const heading=caption.textContent;
    const padSpeed=value.textContent;
    root.position.set(-sign*287,-17,0);
    root.scale.setScalar(.66);
    const frame=new THREE.Group();
    root.add(frame);
    const equator=new THREE.Group();
    frame.add(equator);
    equator.rotation.x=Math.PI/2;
    const {ship,pad,thrust,exhaust}=createLaunchVehicle({...earth,world:equator});
    const surface=radius+2;
    const arrows=new THREE.Group();
    equator.add(arrows);
    for(const a of [-.86,.86]) {
      arc(arrows,surface,Math.PI/2-a-.26,Math.PI/2-a+.26,white,2.6);
      pointer(arrows,surface,a+.28,1,white,20);
    }
    const plane=new THREE.Group();
    frame.add(plane);
    const path=new THREE.Group();
    plane.add(path);
    path.rotation.x=Math.PI/2;
    arc(path,orbit,0,tau,color,1.9,.63);
    for(const a of [-.82,Math.PI-.82]) pointer(path,orbit,a*sign,sign,color,27);
    const tail=arc(path,orbit,0,1,color,3);
    const sat=createSatellite(root,mesh,paint,color);
    const points=Array.from({length:101},(_,j)=>flight(j*climb/100,sign));
    const curve=new THREE.CatmullRomCurve3(points);
    const lengths=curve.getLengths(160);
    const trail=mesh(equator,new THREE.TubeGeometry(curve,160,1.9,6),
      new THREE.MeshBasicMaterial({color,transparent:true}));
    const tangent=new THREE.Vector3();
    const globeSpin=new THREE.Quaternion();
    const axis=new THREE.Vector3(0,1,0);

    function label() {
      caption.textContent=step===2 ? (sign>0?'Equatorial orbit':'Landsat 8') : heading;
      value.textContent=step===0 ? padSpeed : step===1 ?
        eastSpeed+(sign>0?' m/s head start':' m/s to overcome') :
        (sign>0?'0° inclination':'98.2° inclination');
    }
    function draw() {
      const t=Math.max(0,time-.32);
      const example=smoothstep(tilt,0,1);
      frame.rotation.set(lerp(-1.06,-.45,example),.82*example,0);
      arrows.rotation.z=-spin*t;
      planet.quaternion.copy(frame.quaternion).multiply(
        globeSpin.setFromAxisAngle(axis,-1.67+spin*t));
      // +X points east at the pad. Tilt the westbound plane 81.8° from
      // its original 180° inclination for the near-polar Landsat example.
      if(sign<0) plane.rotation.z=example*THREE.MathUtils.degToRad(180-98.2);
      pad.visible=t<climb;
      pad.position.set(radius*Math.sin(spin*t),radius*Math.cos(spin*t),0);
      pad.rotation.z=-spin*t;
      const release=smoothstep(t,climb-.15,climb+.46);
      ship.visible=release<1;
      if(ship.visible) {
        ship.position.copy(flight(t,sign));
        tangent.copy(flight(t+.001,sign)).sub(ship.position);
        ship.rotation.order='ZYX';
        ship.rotation.z=-Math.atan2(tangent.x,tangent.y)*smoothstep(t,0,.6);
        ship.scale.setScalar((1-release)/3);
        thrust.value=smoothstep(time,0,.32)*(1-smoothstep(t,climb-.6,climb));
        exhaust(Math.min((ship.position.length()-radius)*3,(128+9*Math.sin(t*52))*thrust.value));
      }
      trail.visible=t>0 && t<climb+1;
      if(trail.visible) {
        // TubeGeometry is sampled by distance, so use the matching arc length.
        const fraction=lengths[Math.min(160,Math.floor(t/climb*160))]/lengths[160];
        trail.geometry.setDrawRange(0,36*Math.floor(160*fraction));
        trail.material.opacity=.9*(1-smoothstep(t,climb,climb+1));
      }
      sat.visible=tail.visible=release>0;
      if(sat.visible) {
        const point=flight(t,sign);
        const phase=Math.atan2(point.x,point.y);
        tail.rotation.z=Math.PI/2-phase-(sign<0?1:0);
        sat.position.copy(point).applyQuaternion(path.quaternion)
          .applyQuaternion(plane.quaternion).applyQuaternion(frame.quaternion);
        sat.scale.setScalar(1.5*release);
        sat.rotation.z=sign*.3;
      }
    }
    return {draw,label};
  }
  const pair=[side(world,globe,1,0x85edff,'.east'),side(twin,twin.children[0],-1,0xffb672,'.west')];
  function select(index,previous) {
    step=index;
    paused=reduced.matches;
    if(!step || (step===1 && previous===0)) time=0;
    if(step && (paused || previous<0 || (step===2 && time<climb+1))) {
      // Keep the satellites clear of the globe in both still views.
      time=climb+(step===2 ? 6.3 : 1.8);
    }
    tilt=step===2 && (paused || previous<0) ? 1 : 0;
    next.textContent=['Launch both','Why retrograde?','Reset'][step];
    play.hidden=step===0;
    play.textContent=paused?'Play':'Pause';
    summary.textContent=[question,
      'Going west takes more fuel. The extra velocity change here is about '+2*eastSpeed+' m/s.',
      'Landsat 8’s near-polar orbit keeps lighting similar between passes.'][step];
    pair.forEach(s=>s.label());
  }
  next.onclick=()=>step===2 ? Reveal.slide(Reveal.getIndices().h,0,-1) : Reveal.nextFragment();
  play.onclick=()=>{paused=!paused;play.textContent=paused?'Play':'Pause';};
  runElementSlide(slide,select,dt=>{
    if(step && !paused) time+=dt;
    if(step===2 && !paused) tilt=Math.min(1,tilt+dt/1.15);
    clock.value=time;
    pair.forEach(s=>s.draw());
    renderer.render(scene,camera);
  });
}
buildDirections();
