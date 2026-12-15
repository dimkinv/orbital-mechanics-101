function buildMissionSlide() {
  const slide=document.querySelector('#orbits');
  const host=slide.querySelector('.mission-view');
  const copy=slide.querySelector('.mission-copy');
  const rows=slide.querySelectorAll('.mission-list button');
  const [height,period]=slide.querySelectorAll('.mission-stats output');
  const play=slide.querySelector('#orbit-play');
  const follow=slide.querySelector('#orbit-follow');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {renderer,scene,camera,world,globe,clock,radius,mesh,paint}=createEarthScene(host);
  const {tau}=Kepler;
  const missions=[
    {
      title:'Low Earth orbit', color:'#85edff', altitude:'400 km', period:'92 min',
      text:'A low orbit makes it easier to send crews and supplies to the International Space Station.',
      tilt:51.6, size:170, orbit:249, lapsPerDay:15.53, yaw:-.75, pitch:.32, start:.38
    },
    {
      title:'Near-polar orbit', color:'#92ffc4', altitude:'824 km', period:'101 min',
      text:'NOAA-20 flies near both poles in LEO. As Earth turns, the satellite scans new regions for weather data.',
      tilt:98.7, size:160, orbit:249, lapsPerDay:14.2, yaw:-.62, pitch:.15, start:.52
    },
    {
      title:'Medium Earth orbit', color:'#94beff', altitude:'20,200 km', period:'≈ 12 h',
      text:'Each GPS satellite covers a wide area. Your phone uses signals from at least four to find your position.',
      tilt:55, size:88, orbit:259, lapsPerDay:2, yaw:-.47, pitch:.29, start:.2
    },
    {
      title:'Geostationary orbit', color:'#ffbf73', altitude:'35,786 km', period:'23 h 56 min',
      text:'In this geosynchronous orbit, the satellite stays over one spot on the equator, so your TV dish can stay fixed.',
      tilt:0, size:90, orbit:298, lapsPerDay:1, yaw:0, pitch:.53, start:-.79
    },
    {
      title:'Highly elliptical orbit', color:'#e5acff', altitude:'1,000–39,400 km', period:'≈ 12 h',
      text:'A Molniya satellite slows near apoapsis, giving Arctic communities hours of radio coverage on each pass.',
      tilt:63.4, size:49, orbit:203, lapsPerDay:2, yaw:.42, pitch:.36, start:2.1, e:.722
    }
  ];

  const view=new THREE.Group();
  scene.add(view);
  const north=new THREE.Vector3(0,1,0);
  const forward=new THREE.Vector3(0,0,1);
  let current, paused=reduced.matches, elapsed=0, yaw, pitch, drag, following=false;

  // Both the path and the spacecraft use the same focus and orbital plane.
  // In the elliptical case, put apoapsis above the northern hemisphere.
  function position(m,mean) {
    if(!m.e) return OrbitLab.direction(mean,m.i).multiplyScalar(m.orbit);
    const p=Kepler.point(mean,m.e,m.orbit);
    return m.up.clone().multiplyScalar(p.x+m.orbit*m.e).setX(p.y);
  }
  function station(group) {
    const iss=new THREE.Group();
    group.add(iss);
    const metal=paint(0xe6f1ff), frame=paint(0xffc070), panel=paint(0x23336d);
    mesh(iss,new THREE.BoxGeometry(90,3,4),metal);
    mesh(iss,new THREE.CylinderGeometry(5,5,37,12),metal);
    for(const side of [-1,1]) {
      mesh(iss,new THREE.BoxGeometry(27,6,7),metal,side*6);
      for(const offset of [21,32,43,54]) {
        const x=side*offset;
        mesh(iss,new THREE.BoxGeometry(9,52,1),frame).position.x=x;
        for(const sign of [-1,1]) for(let j=0;j<5;j++) {
          mesh(iss,new THREE.BoxGeometry(8,4.2,1),panel).position.set(x,sign*(3.8+j*4.8),.7);
        }
      }
    }
    iss.rotation.set(.26,-.28,.34);
    return iss;
  }
  function track(group,m,opacity=1) {
    const path=Array.from({length:360},(_,j)=>position(m,j*tau/360));
    const curve=new THREE.CatmullRomCurve3(path,true);
    mesh(group,new THREE.TubeGeometry(curve,360,opacity===1?1.6:1,6,true),
      new THREE.MeshBasicMaterial({color:m.color,transparent:opacity<1,opacity,depthWrite:opacity===1}));
  }
  // The beam and its footprint point at the sub-satellite point.
  function footprint(m,width) {
    const beam=new THREE.Group();
    m.group.add(beam);
    const base=Math.sqrt(m.size**2-width**2)+1;
    const cone=mesh(beam,new THREE.ConeGeometry(width,m.orbit-base,64,1,true),
      new THREE.MeshBasicMaterial({color:m.color,transparent:true,opacity:.23,depthWrite:false}));
    cone.rotation.x=Math.PI/2;
    cone.position.z=(base+m.orbit)/2;
    mesh(beam,new THREE.TorusGeometry(width,1.7,8,72),
      new THREE.MeshBasicMaterial({color:m.color})).position.z=base;
    mesh(beam,new THREE.SphereGeometry(5,12,8),
      new THREE.MeshBasicMaterial({color:m.color})).position.z=m.size+1;
    m.beam=beam;
  }
  const [leo,polar,gps,geo,molniya]=missions;
  for(const m of missions) {
    m.i=m.tilt*Math.PI/180;
    m.up=OrbitLab.direction(Math.PI/2,m.i).setX(0);
    m.group=new THREE.Group();
    view.add(m.group);
    if(m===gps) continue;
    track(m.group,m);
    m.craft=m===leo?station(m.group):createSatellite(m.group,mesh,paint,m.color);
    m.craft.scale.setScalar(m===leo ? .9 : 1.57);
  }
  footprint(polar,33);
  footprint(geo,42);

  // Simplified baseline GPS constellation, six planes with four slots each.
  gps.slots=[];
  for(let plane=0;plane<6;plane++) {
    const group=new THREE.Group();
    group.rotation.y=plane*tau/6;
    gps.group.add(group);
    track(group,gps,plane===0?1:.35);
    for(let j=0;j<4;j++) {
      const node=plane===0 && j===0 ? createSatellite(group,mesh,paint,gps.color) :
        mesh(group,new THREE.SphereGeometry(5.2,12,10),
          new THREE.MeshBasicMaterial({color:plane===0?0xffcc77:0xd0ebff}));
      gps.slots.push({node,offset:j*tau/4+plane*tau/24});
    }
  }
  function select(step) {
    current=missions[step];
    const m=current;
    missions.forEach((item,i)=>{
      item.group.visible=item===m;
      rows[i].setAttribute('aria-pressed',String(item===m));
    });
    slide.style.setProperty('--orbit-ink',m.color);
    copy.querySelector('h3').textContent=m.title;
    copy.querySelector('p').textContent=m.text;
    height.value=m.altitude;
    period.value=m.period;
    host.setAttribute('aria-label',m.title+' around Earth. Drag to rotate.');
    yaw=m.yaw;
    pitch=m.pitch;
    drag=null;
    elapsed=0;
    following=false;
    follow.hidden=m!==geo;
    follow.setAttribute('aria-pressed','false');
    play.textContent=paused?'Play':'Pause';
    world.scale.setScalar(m.size/radius);
    if(!reduced.matches) {
      copy.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:300});
      host.animate([{opacity:.25,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:420});
    }
  }
  function draw(dt) {
    if(!paused) elapsed+=dt;
    const m=current;
    const advance=tau*elapsed/(m===geo?24:16);
    const spin=advance/m.lapsPerDay;
    const phase=m.start+advance;
    clock.value=elapsed;
    view.rotation.set(pitch,yaw-(following?spin:0),0,'XYZ');
    globe.quaternion.setFromAxisAngle(north,-1.87+spin).premultiply(view.quaternion);
    view.position.set(0,0,0);
    if(m===molniya) view.position.copy(m.up).multiplyScalar(-m.orbit*m.e).applyQuaternion(view.quaternion);
    world.position.copy(view.position);
    if(m===gps) {
      for(const {node,offset} of gps.slots) node.position.copy(position(m,phase+offset));
      gps.slots[0].node.quaternion.copy(view.quaternion).invert();
    } else {
      m.craft.position.copy(position(m,phase));
      m.craft.quaternion.copy(view.quaternion).invert();
      m.craft.rotateZ(m===leo?.36:-.29);
      if(m.beam) m.beam.quaternion.setFromUnitVectors(forward,m.craft.position.clone().normalize());
    }
    renderer.render(scene,camera);
  }
  rows.forEach((row,i)=>row.onclick=()=>Reveal.slide(Reveal.getIndices().h,0,i-1));
  play.onclick=()=>{ paused=!paused; play.textContent=paused?'Play':'Pause'; };
  follow.onclick=()=>{
    following=!following;
    // Recenter on the broadcast area, even if it has rotated out of sight.
    yaw=following?0:-tau*elapsed/24;
    pitch=geo.pitch;
    follow.setAttribute('aria-pressed',String(following));
  };
  host.onpointerdown=event=>{
    host.setPointerCapture(event.pointerId);
    drag={x:event.clientX,y:event.clientY,yaw,pitch};
  };
  host.onpointermove=event=>{
    if(!drag || !host.hasPointerCapture(event.pointerId)) return;
    yaw=drag.yaw+(event.clientX-drag.x)*.008;
    const limit=current===geo ? .84 : 1.55;
    pitch=THREE.MathUtils.clamp(drag.pitch+(event.clientY-drag.y)*.008,-limit,limit);
  };
  host.onlostpointercapture=()=>{drag=null;};
  runElementSlide(slide,select,draw);
}
buildMissionSlide();
