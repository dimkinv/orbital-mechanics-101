// Kilometres and seconds. The displayed orbits neglect drag and precession.
const OrbitLab = {
  radius: 6371,
  mu: 398600.4355,
  day: 86164.09,
  ellipse(low, high) {
    const a=this.radius+(low+high)/2;
    const e=(high-low)/(2*a);
    const period=Kepler.tau*Math.sqrt(a**3/this.mu);
    const speed=r=>Math.sqrt(this.mu*(2/r-1/a));
    return {a,e,period,speed};
  },
  // +Y is north. A positive rotation about X tilts the prograde XZ plane.
  direction(u,i) {
    return new THREE.Vector3(Math.cos(u), Math.sin(i)*Math.sin(u), -Math.cos(i)*Math.sin(u));
  }
};

function runElementSlide(slide,change,draw) {
  let frame=0, last=0, prev=-1;
  function animate(now) {
    frame=requestAnimationFrame(animate);
    if(last && now-last<30) return;
    const dt=last ? Math.min(.2,(now-last)/1000) : 0;
    last=now;
    draw(dt);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last=0;
    if(Reveal.getCurrentSlide()!==slide) {prev=-1;return;}
    if(document.hidden) return;
    const step=slide.querySelectorAll('.fragment.visible').length;
    if(step!==prev) change(step,prev);
    prev=step;
    frame=requestAnimationFrame(animate);
  }
  for(const name of ['ready','slidechanged','fragmentshown','fragmenthidden']) Reveal.on(name,sync);
  document.addEventListener('visibilitychange',sync);
  if(Reveal.isReady()) sync();
}

function buildApsides() {
  const slide=document.querySelector('#apsides');
  const host=slide.querySelector('.element-view');
  const plane=document.createElement('canvas');
  plane.width=1400;plane.height=1240;
  host.append(plane);
  const ctx=plane.getContext('2d');
  ctx.scale(2,2);
  const {renderer,scene,camera,world,globe,clock,radius,mesh,paint}=createEarthScene(host);
  const sat=createSatellite(scene,mesh,paint,0x8feaff);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const out=slide.querySelectorAll('dd');
  const labels=slide.querySelectorAll('.apsis-label');
  const grips=slide.querySelectorAll('.grip');
  const next=slide.querySelector('#apsis-next');
  const play=slide.querySelector('#apsis-play');
  const vectors=slide.querySelector('#apsis-vector');
  const hint=slide.querySelector('.element-hint');
  const colors=['#ffba72','#74efff'];
  const initial=[4000,35786];
  const tau=Kepler.tau;
  const earthX=318, y=315;
  let ends=initial.slice(), saved=ends.slice(), step=0, drag=null;
  let phase=4.5, paused=reduced.matches, arrows=false, seeking=null, morph=0, time=0;
  let scale=1/127;

  function change(to,prev) {
    if(prev===3 && to===4) saved=ends.slice();
    if(prev===4 && to<4) ends=saved.slice();
    step=to;
    seeking=null;
    drag=null;
    morph=0;
    if(step===0) { ends=initial.slice(); phase=4.5; }
    if(step===4) ends=saved.slice();
    paused=reduced.matches;
    arrows=step>0 && step<4;
    if(step===1 || step===2) {
      const goal=(step-1)*Math.PI;
      const arc=(goal-phase%tau+tau)%tau;
      seeking={start:phase,arc,progress:0};
    }
    next.textContent=['Find periapsis','Find apoapsis','Edit orbit','Circularize','Edit again'][step];
    vectors.setAttribute('aria-pressed',String(arrows));
  }
  function reset() {
    if(step===0) change(0,0);
    else Reveal.slide(Reveal.getIndices().h,0,-1);
  }
  next.onclick=()=>step===4?Reveal.prevFragment():Reveal.nextFragment();
  slide.querySelector('#apsis-reset').onclick=reset;
  play.onclick=()=>{paused=!paused;};
  vectors.onclick=()=>{
    arrows=!arrows;
    vectors.setAttribute('aria-pressed',String(arrows));
  };
  function edit(i,value) {
    ends[i]=THREE.MathUtils.clamp(Math.round(value),i?ends[0]:200,i?35786:ends[1]);
  }
  grips.forEach((grip,i)=>{
    grip.onpointerdown=event=>{
      event.preventDefault();
      grip.setPointerCapture(event.pointerId);
      drag={x:event.clientX,start:ends[i],scale:scale*host.getBoundingClientRect().width/700};
    };
    grip.onpointermove=event=>{
      if(!drag || !grip.hasPointerCapture(event.pointerId)) return;
      edit(i,drag.start+(i?1:-1)*(event.clientX-drag.x)/drag.scale);
    };
    grip.onlostpointercapture=()=>{drag=null;};
    grip.onkeydown=event=>{
      const inc={ArrowUp:1,ArrowDown:-1,ArrowLeft:i?-1:1,ArrowRight:i?1:-1}[event.key];
      if(!inc) return;
      event.preventDefault(); event.stopPropagation();
      edit(i,ends[i]+inc*(event.shiftKey?1000:100));
    };
  });
  const km=value=>Math.round(value).toLocaleString('en-US')+' km';
  function line(x1,y1,x2,y2,color,w=1.6) {
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
  function arrow(x,y,angle,speed,color) {
    const len=16+speed*9;
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    line(0,0,len,0,color,3);
    line(len-9,-6,len,0,color,3);
    line(len-9,6,len,0,color,3);
    ctx.restore();
  }
  function draw(dt) {
    if(step===4) {
      morph=reduced.matches?1:Math.min(1,morph+dt/1.65);
      const d=(saved[1]-saved[0])*.5*THREE.MathUtils.smootherstep(morph,0,1);
      ends=[saved[0]+d,saved[1]-d];
    }
    const {a,e,period,speed}=OrbitLab.ellipse(...ends);
    const circle=e===0;
    if(seeking && (!paused || reduced.matches)) {
      seeking.progress=reduced.matches?1:Math.min(1,seeking.progress+dt/1.6);
      phase=seeking.start+seeking.arc*THREE.MathUtils.smoothstep(seeking.progress,0,1);
      if(seeking.progress===1) {seeking=null;paused=true;}
    } else if(!paused) phase+=tau*dt*1500/period;
    if(!paused) time+=dt*1500;
    clock.value=time/1500;
    globe.rotation.set(0,-1.87+time*tau/OrbitLab.day,0);
    const target=1/Math.max(127,a/208);
    if(!drag) scale+=(target-scale)*(reduced.matches?1:1-Math.exp(-8*dt));
    scale=Math.min(scale,(earthX-23)/(OrbitLab.radius+ends[0]));
    const A=a*scale, B=A*Math.sqrt(1-e*e);
    const cx=earthX+A*e;
    const p=Kepler.point(phase,e,A);
    const x=cx+p.x,sy=y+p.y;
    const r=Math.hypot(x-earthX,sy-y)/scale;
    const v=speed(r);
    const direction=Math.atan2(p.vy,p.vx);
    world.position.set(earthX-350,310-y,0);
    world.scale.setScalar(OrbitLab.radius*scale/radius);
    sat.position.set(x-350,310-sy,90);
    sat.rotation.set(.16,.22,-direction+Math.PI/2,'ZYX');
    sat.scale.setScalar(.83);
    ctx.clearRect(0,0,700,620);
    ctx.beginPath();ctx.ellipse(cx,y,A,B,0,0,tau);
    ctx.strokeStyle='#8ddffe';ctx.lineWidth=2;ctx.stroke();
    ctx.setLineDash([5,6]);
    line(earthX,y,x,sy,'#ddf6ffab');
    ctx.setLineDash([]);
    for(let i=0;i<2;i++) {
      const at=cx+(i?A:-A), grip=grips[i],label=labels[i];
      const shown=step>i && !circle;
      label.hidden=!shown;
      grip.hidden=step!==3;
      if(!grip.hidden) {
        grip.style.left=at+'px';grip.style.top=y+'px';
        grip.setAttribute('aria-valuenow',Math.round(ends[i]));
        grip.setAttribute('aria-valuetext',km(ends[i]));
        grip.setAttribute('aria-valuemin',i?ends[0]:200);
        grip.setAttribute('aria-valuemax',i?35786:ends[1]);
      }
      if(!shown) continue;
      const speedAt=speed(OrbitLab.radius+ends[i]);
      const anchor=i ? THREE.MathUtils.clamp(at,470,585) : THREE.MathUtils.clamp(at,115,185);
      label.style.left=anchor+'px';
      label.style.top='23px';
      label.querySelector('output').textContent=km(ends[i])+' · '+speedAt.toFixed(2)+' km/s';
      ctx.setLineDash([3,5]);
      line(anchor,119,at,y,colors[i]+'ab');
      line(earthX,y,at,y,colors[i]+'aa');
      ctx.setLineDash([]);
      ctx.beginPath();ctx.arc(at,y,12,0,tau);
      ctx.strokeStyle=colors[i];ctx.lineWidth=2;ctx.stroke();
      if(arrows) arrow(at,y,i?-Math.PI/2:Math.PI/2,speedAt,colors[i]);
    }
    if(arrows && (step===0 || step>2 || !paused || circle)) arrow(x,sy,direction,v,'#e3ff8a');
    const mins=Math.round(period/60);
    const values=[km(r-OrbitLab.radius),v.toFixed(2)+' km/s',Math.floor(mins/60)+' h '+mins%60+' min',e.toFixed(3)];
    out.forEach((el,i)=>{if(el.textContent!==values[i]) el.textContent=values[i];});
    const help=circle?'Every point is equally close. Speed is constant.':
      ['Where does the satellite move fastest?','Closest to Earth','Compare the two speeds','Drag either colored handle to reshape the orbit','Watch the eccentricity approach zero'][step];
    if(hint.textContent!==help) hint.textContent=help;
    const state=paused?'Play':'Pause';
    if(play.textContent!==state) play.textContent=state;
    renderer.render(scene,camera);
  }
  runElementSlide(slide,change,draw);
}

function buildInclination() {
  const slide=document.querySelector('#inclination');
  const host=slide.querySelector('.element-view');
  const {renderer,scene,camera,world,globe,clock,radius,mesh,paint}=createEarthScene(host);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const input=slide.querySelector('#tilt');
  const presets=slide.querySelectorAll('[data-tilt]');
  const play=slide.querySelector('#tilt-play');
  const track=slide.querySelector('#track');
  const speed=slide.querySelector('#tilt-speed');
  const tag=slide.querySelector('.angle-tag');
  const hint=slide.querySelector('.element-hint');
  const key=slide.querySelector('.plane-key span:last-child');
  const tau=Kepler.tau;
  const period=OrbitLab.ellipse(550,550).period;
  const rotationPerLap=tau*period/OrbitLab.day;
  const planetRadius=132, orbitRadius=235;
  world.scale.setScalar(planetRadius/radius);
  const view=new THREE.Group();
  scene.add(view);
  const axis=new THREE.Vector3(0,1,0);
  const sat=createSatellite(view,mesh,paint,0xffb053);
  sat.scale.setScalar(.94);
  const shadow=mesh(globe,new THREE.SphereGeometry(4.2,16,12),
    new THREE.MeshBasicMaterial({color:0x9dff9d}));
  function disk(color,r) {
    const plane=new THREE.Group();
    view.add(plane);
    mesh(plane,new THREE.CircleGeometry(r,128),new THREE.MeshBasicMaterial({
      color,transparent:true,opacity:.135,side:THREE.DoubleSide,depthWrite:false
    }));
    mesh(plane,new THREE.TorusGeometry(r,1.35,8,160),new THREE.MeshBasicMaterial({color}));
    return plane;
  }
  const equatorRadius=216;
  const equator=disk(0x55c6ff,equatorRadius);
  equator.rotation.x=-Math.PI/2;
  const orbit=disk(0xff9e47,orbitRadius);
  const spoke=new THREE.Line(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0,0,planetRadius),new THREE.Vector3(0,0,orbitRadius)
  ]),new THREE.LineDashedMaterial({color:0xe9ffc0,dashSize:4,gapSize:4}));
  spoke.computeLineDistances();
  view.add(spoke);
  const arc=mesh(view,new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({color:0xffe4a0}));
  arc.rotation.y=-Math.PI/2;
  arc.scale.y=-1;
  const tick=mesh(orbit,new THREE.CylinderGeometry(1.35,1.35,orbitRadius-equatorRadius,8),
    arc.material,-(orbitRadius+equatorRadius)/2);

  // Each sample is stored in rotating Earth coordinates. Two vertices across
  // each sample make a continuous, depth-tested ribbon just above the surface.
  const samplesPerLap=300, count=6*samplesPerLap;
  const points=new THREE.BufferAttribute(new Float32Array(6*(count+1)),3);
  points.setUsage(THREE.DynamicDrawUsage);
  const indices=[];
  for(let i=0;i<count*2;i+=2) indices.push(i,i+1,i+2,i+1,i+2,i+3);
  const ribbon=new THREE.BufferGeometry();
  ribbon.setAttribute('position',points);
  ribbon.setIndex(indices);
  const edges=Float32Array.from({length:2*(count+1)},(_,i)=>i%2 ? 1 : -1);
  ribbon.setAttribute('edge',new THREE.BufferAttribute(edges,1));
  const trail=mesh(globe,ribbon,new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    vertexShader:`
      attribute float edge;
      varying float across;
      void main(){
        across=edge;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float across;
      void main(){
        vec3 ink=mix(vec3(.54,1.,.64),vec3(.02,.24,.21),smoothstep(.5,.9,abs(across)));
        gl_FragColor=vec4(ink,1.);
      }`
  }));
  trail.frustumCulled=false;
  let angle=51.6, laps=0, trackStart=0, tracking=false, multiplier=1;
  let paused=reduced.matches, yaw=-1.05, pitch=.34, pointer=null, entry=0;
  const phase0=1.35;
  const spin=q=>-1.87+rotationPerLap*q;
  const direction=q=>OrbitLab.direction(phase0+tau*q,angle*Math.PI/180);
  function surfacePoint(q) {
    return direction(q).applyAxisAngle(axis,-spin(q));
  }
  function groundTrack() {
    const n=Math.min(count,Math.ceil((laps-trackStart)*samplesPerLap));
    let previous=surfacePoint(laps-(n+1)/samplesPerLap);
    const normal=new THREE.Vector3();
    for(let j=0;j<=n;j++) {
      const q=laps-(n-j)/samplesPerLap;
      const p=surfacePoint(q);
      normal.crossVectors(previous,p).normalize().multiplyScalar(2.85);
      previous.copy(p);
      p.multiplyScalar(radius+1.3);
      points.setXYZ(j*2,p.x+normal.x,p.y+normal.y,p.z+normal.z);
      points.setXYZ(j*2+1,p.x-normal.x,p.y-normal.y,p.z-normal.z);
    }
    ribbon.setDrawRange(0,n*6);
    points.needsUpdate=true;
  }
  function setAngle(value) {
    angle=Number(value);
    input.value=angle;
    trackStart=laps;
    slide.querySelector('label output').value=angle+'°';
    tag.value=angle+'°';
    for(const b of presets) b.setAttribute('aria-pressed',String(Number(b.dataset.tilt)===angle));
    orbit.rotation.x=(angle-90)*Math.PI/180;
    arc.visible=tick.visible=angle>0;
    arc.geometry.dispose();
    arc.geometry=new THREE.TorusGeometry(equatorRadius,1.35,6,96,angle*Math.PI/180);
    const extent=Number(Math.min(angle,180-angle).toFixed(1));
    hint.textContent='Drag to rotate · '+(extent===0?'Equator only':'Latitude range '+extent+'° S – '+extent+'° N');
  }
  function setTrack(step,prev) {
    if(prev<0) entry=0;
    tracking=step>0;
    trackStart=laps;
    trail.visible=spoke.visible=shadow.visible=tracking;
    track.textContent=tracking?'Hide ground track':'Show ground track';
    track.setAttribute('aria-pressed',String(tracking));
    key.hidden=!tracking;
    play.textContent=paused?'Play':'Pause';
  }
  function draw(dt) {
    if(!paused) laps+=dt*multiplier/12;
    entry=reduced.matches?1:Math.min(1,entry+dt/1.2);
    const blend=THREE.MathUtils.smootherstep(entry,0,1);
    view.rotation.set(pitch+(Math.PI/2-pitch)*(1-blend),yaw*blend,0,'XYZ');
    globe.quaternion.setFromAxisAngle(axis,spin(laps)).premultiply(view.quaternion);
    clock.value=laps*12;
    const dir=direction(laps);
    sat.position.copy(dir).multiplyScalar(orbitRadius);
    sat.quaternion.copy(view.quaternion).invert();
    sat.rotateZ(.35);
    if(tracking) {
      shadow.position.copy(surfacePoint(laps)).multiplyScalar(radius+1);
      spoke.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir);
      if(paused && trackStart===laps) trackStart=laps-2;
      groundTrack();
    }
    const half=angle*Math.PI/360;
    const pos=new THREE.Vector3(0,-264*Math.sin(half),264*Math.cos(half)).applyQuaternion(view.quaternion);
    tag.hidden=angle<.1 || pos.z<0 && Math.hypot(pos.x,pos.y)<planetRadius;
    tag.style.left=(350+pos.x)+'px';
    tag.style.top=(310-pos.y)+'px';
    renderer.render(scene,camera);
  }
  host.onpointerdown=event=>{
    host.setPointerCapture(event.pointerId);
    entry=1;
    pointer={x:event.clientX,y:event.clientY,yaw,pitch};
  };
  host.onpointermove=event=>{
    if(!pointer || !host.hasPointerCapture(event.pointerId)) return;
    yaw=pointer.yaw+(event.clientX-pointer.x)*.008;
    pitch=THREE.MathUtils.clamp(pointer.pitch+(event.clientY-pointer.y)*.008,-1.54,1.54);
  };
  host.onlostpointercapture=()=>{pointer=null;};
  input.oninput=()=>setAngle(input.value);
  input.onkeydown=event=>event.stopPropagation();
  for(const b of presets) b.onclick=()=>setAngle(b.dataset.tilt);
  track.onclick=()=>tracking?Reveal.prevFragment():Reveal.nextFragment();
  play.onclick=()=>{paused=!paused;play.textContent=paused?'Play':'Pause';};
  speed.onclick=()=>{
    multiplier=multiplier===1?4:multiplier===4?10:1;
    speed.textContent=multiplier+'× speed';
  };
  slide.querySelector('#tilt-reset').onclick=()=>{pitch=.34;yaw=-1.05;};
  setAngle(input.value);
  runElementSlide(slide,setTrack,draw);
}

buildApsides();
buildInclination();
