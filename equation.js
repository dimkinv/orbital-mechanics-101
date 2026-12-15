// Classroom model: tonnes, seconds, kN and km/s. Stage 1 uses the sea-level
// rating throughout its burn. Engine performance is independent of local g.
function merlinFlight(payload,fuel,gravity) {
  const g0=9.80665;
  const stages=[
    {dry:25,fuel:fuel*410/515,force:7607,isp:282},
    {dry:4,fuel:fuel*105/515,force:981,isp:348}
  ];
  const mass=payload+fuel+stages[0].dry+stages[1].dry;
  const weight=mass*g0*gravity;
  const ratio=stages[0].force/weight;
  // Surface-to-apsis transfer followed by circularization, plus a simple
  // ascent loss allowance. This is a budget, not a trajectory solver.
  const r=OrbitLab.radius, high=r+400, mu=OrbitLab.mu*gravity;
  const a=(r+high)/2;
  const speed=d=>Math.sqrt(mu*(2/d-1/a));
  const target=speed(r)+Math.sqrt(mu/high)-speed(high)+1.35*Math.sqrt(gravity);
  let wet=mass,available=0,duration=0;
  for(const stage of stages) {
    const ve=stage.isp*g0/1000;
    const capacity=ve*Math.log(wet/(wet-stage.fuel));
    const needed=Math.max(0,target-available);
    const used=needed>=capacity ? stage.fuel : -wet*Math.expm1(-needed/ve);
    const flow=stage.force/(ve*1000);
    Object.assign(stage,{wet,ve,flow,used,start:duration,initialDv:available});
    stage.seconds=used/flow;
    duration+=stage.seconds;
    available+=capacity;
    wet-=stage.dry+stage.fuel;
  }
  const outcome=!fuel?'empty':ratio<=1?'heavy':available<target?'short':'orbit';
  function sample(seconds) {
    const t=Math.min(duration,Math.max(0,seconds));
    const upper=t>=stages[1].start && stages[1].used>0;
    const stage=stages[upper?1:0];
    const burned=Math.min(stage.used,stage.flow*(t-stage.start));
    const remaining=Math.max(0,fuel-(upper?stages[0].used:0)-burned);
    const dv=stage.initialDv+stage.ve*Math.log(stage.wet/(stage.wet-burned));
    return {upper,remaining,dv,mass:stage.wet-burned};
  }
  return {mass,weight,ratio,fuel,gravity,available,target,duration,outcome,stages,sample};
}

function buildEquationSlide() {
  const slide=document.querySelector('#rocket-equation');
  const inputs=[...slide.querySelectorAll('input')];
  const labels=slide.querySelectorAll('label output');
  const metrics=slide.querySelectorAll('.flight-metrics output');
  const run=slide.querySelector('#run-flight');
  const pause=slide.querySelector('#pause-flight');
  const report=slide.querySelector('.flight-report');
  const tank=slide.querySelector('.tank-gauge');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const host=slide.querySelector('.flight-experiment');
  const earth=createEarthScene(host);
  const {scene,renderer,world,globe,mesh,cylinder,paint,camera,clock}=earth;
  renderer.setSize(600,390,false);
  Object.assign(camera,{left:-300,right:300,top:195,bottom:-195});
  camera.updateProjectionMatrix();
  const surface=103,orbit=174,scale=.76;
  world.scale.setScalar(surface/earth.radius);
  const pad=new THREE.Group();
  scene.add(pad);
  pad.position.y=surface;
  const white=paint(0xeaf1ff),black=paint(0x18253b),steel=paint(0x879cb2);
  cylinder(pad,black,11,15,5,1);
  cylinder(pad,steel,13,13,2,4);

  // A two-piece launch vehicle, with the upper stage as the moving origin.
  const rocket=new THREE.Group();
  const booster=new THREE.Group();
  scene.add(rocket,booster);
  rocket.scale.setScalar(scale);
  cylinder(booster,white,5.7,5.7,36,-18);
  cylinder(booster,black,5.9,5.9,7,-3.5);
  cylinder(booster,black,5.9,5.9,3,-35);
  for(const x of [-4,0,4]) cylinder(booster,steel,1.2,1.8,3,-38).position.x=x;
  for(const side of [-1,1]) {
    const leg=mesh(booster,new THREE.BoxGeometry(1.7,12,2),black);
    leg.position.set(side*5.5,-29,2);
    leg.rotation.z=side*.13;
  }
  cylinder(rocket,steel,2,4,5,-1);
  cylinder(rocket,white,5.7,5.7,13,7);
  cylinder(rocket,black,6,5.7,2,14);
  const fairing=new THREE.SplineCurve([[6,15],[7,17],[7,25],[5,30],[0,34]]
    .map(pt=>new THREE.Vector2(...pt)));
  mesh(rocket,new THREE.LatheGeometry(fairing.getPoints(24),48),white);
  cylinder(rocket,paint(0x298bc5),7.1,7.1,3,20);
  const jet=new THREE.Group();
  scene.add(jet);
  for(const [width,length,color,opacity] of [[6,32,0xff8a32,.78],[3.7,24,0xffed9c,1]]) {
    cylinder(jet,new THREE.MeshBasicMaterial({color,transparent:true,opacity}),width,0,length,-length/2);
  }
  jet.add(new THREE.PointLight(0xff954e,800,60));
  const pathPoint=(angle,r)=>new THREE.Vector3(r*Math.sin(angle),r*Math.cos(angle),0);
  const circle=new THREE.BufferGeometry().setFromPoints(
    Array.from({length:257},(_,i)=>pathPoint(Kepler.tau*i/256,orbit)));
  const goal=new THREE.Line(circle,new THREE.LineDashedMaterial({
    color:0x8eeaff,dashSize:7,gapSize:6,transparent:true,opacity:.65
  }));
  goal.computeLineDistances();
  scene.add(goal);
  const trailGeometry=new THREE.BufferGeometry();
  const trailPoints=new THREE.BufferAttribute(new Float32Array(360*3),3);
  trailGeometry.setAttribute('position',trailPoints);
  const trail=new THREE.Line(trailGeometry,new THREE.LineBasicMaterial({color:0xffbd71}));
  trail.frustumCulled=false;
  scene.add(trail);
  const coast=mesh(scene,new THREE.TorusGeometry(orbit,1.4,6,240),
    new THREE.MeshBasicMaterial({color:0x82efff}));
  const smooth=THREE.MathUtils.smoothstep;
  const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
  let sim,running=false,paused=false,elapsed=0,step=0,ready=true;
  function message(state,title,detail) {
    slide.dataset.flight=state;
    if(report.firstElementChild.textContent!==title) report.firstElementChild.textContent=title;
    if(report.lastElementChild.textContent!==detail) report.lastElementChild.textContent=detail;
  }
  function update() {
    sim=merlinFlight(...inputs.map(el=>el.valueAsNumber));
    inputs.forEach((el,i)=>{
      const value=i===2?sim.gravity.toFixed(2)+' g':el.value+' t';
      labels[i].value=value;
      el.setAttribute('aria-valuetext',value);
    });
    const ratio=Math.abs(sim.ratio-1)<.005?sim.ratio.toFixed(4):sim.ratio.toFixed(2);
    const values=[fmt(sim.mass)+' t',sim.fuel?ratio:'0.00',sim.available.toFixed(2)+' km/s',sim.target.toFixed(2)+' km/s'];
    metrics.forEach((el,i)=>{el.value=values[i];});
    metrics[1].style.color=sim.ratio<=1||!sim.fuel?'#ffba72':'';
    ready=true;
    paused=false;
    running=false;
    elapsed=0;
    run.textContent='Run simulation';
    pause.hidden=tank.hidden=true;
    message('ready','Can you reach a 400 km orbit?',
      'Hardware 29 t + payload '+inputs[0].value+' t + propellant '+inputs[1].value+' t');
  }
  function start() {
    running=true;
    paused=false;
    ready=false;
    elapsed=reduced.matches?20:0;
    run.textContent='Run again';
    pause.textContent='Pause';
    pause.hidden=reduced.matches || sim.outcome==='empty' || sim.outcome==='heavy';
  }
  function change(index) {
    step=index;
    update();
    if(step) start();
  }
  function reconfigure() {
    if(step) Reveal.prevFragment();
    update();
  }
  run.onclick=()=>step?start():Reveal.nextFragment();
  pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Resume':'Pause';};
  slide.querySelector('#equation-reset').onclick=()=>{
    for(const el of inputs) el.value=el.defaultValue;
    reconfigure();
  };
  for(const el of inputs) {
    el.oninput=reconfigure;
    el.onkeydown=event=>event.stopPropagation();
  }

  // Compress the burn time and exaggerate altitude. Position on the ascent
  // curve follows accumulated Δv. A shortfall branches into a falling arc.
  function draw(dt) {
    if(paused || (!ready && !running)) return;
    ready=false;
    if(running) elapsed+=dt;
    const blocked=sim.outcome==='heavy' || sim.outcome==='empty';
    const flying=running && !blocked;
    const burnLength=4+Math.min(4,sim.duration/115);
    const t=flying?Math.max(0,elapsed-.42):0;
    const f=Math.min(1,t/burnLength);
    const state=sim.sample(f*sim.duration);
    const u=Math.min(1,state.dv/sim.target);
    const after=Math.max(0,t-burnLength);
    const success=flying && f===1 && sim.outcome==='orbit';
    const falling=flying && f===1 && !success;
    const descent=1.5+2.4*u;
    const drop=falling?Math.min(1,after/descent):0;
    const separation=state.upper?t-burnLength*sim.stages[1].start/sim.duration:0;
    const turn=1.62;
    const angle=turn*u*u+(success ? .5*after : .42*u*drop*descent)*Math.sqrt(sim.gravity);
    // Track the upper stage continuously through separation. Keep the
    // displayed booster length between its origin and the pad at t=0.
    const rise=p=>orbit-(orbit-surface-5-40*scale)*(1-p)**2;
    const r=THREE.MathUtils.lerp(rise(u),surface,drop*drop);
    const pitch=smooth(u,0,.85)*Math.PI/2+drop*1.25;
    const heading=angle+pitch;
    rocket.position.copy(pathPoint(angle,r));
    rocket.rotation.z=-heading;
    rocket.visible=drop<1;
    booster.visible=rocket.visible && (!state.upper || separation<1.25);
    booster.position.copy(rocket.position);
    booster.rotation.z=rocket.rotation.z;
    booster.scale.setScalar(scale);
    if(state.upper) {
      const drift=smooth(separation,0,1.25);
      booster.position.addScaledVector(pathPoint(heading,1),-drift*56);
      booster.position.y-=28*drift;
      booster.rotation.z-=drift*.64;
      booster.scale.setScalar(scale*(1-drift));
    }
    clock.value=elapsed;
    globe.rotation.y=-1.87+.028*t*Math.sqrt(sim.gravity);
    pad.visible=t<2.5;
    jet.visible=running && sim.fuel>0 && (blocked?elapsed<1.15:f<1);
    if(jet.visible) {
      jet.position.copy(rocket.position).sub(pathPoint(heading,scale*(state.upper?3:39)));
      jet.rotation.z=-heading;
      jet.scale.setScalar((state.upper ? .68 : 1)*(.94+.09*Math.sin(58*elapsed)));
    }
    coast.visible=success;
    goal.visible=!success;
    const count=Math.ceil(u*240);
    for(let i=0;i<=count;i++) {
      const p=Math.min(u,i/240);
      const pos=pathPoint(turn*p*p,rise(p)-40*scale*(1-smooth(p,0,.35)));
      trailPoints.setXYZ(i,pos.x,pos.y,-2);
    }
    const fallCount=Math.ceil(drop*100);
    for(let i=1;i<=fallCount;i++) {
      const portion=i/fallCount;
      const pos=pathPoint(THREE.MathUtils.lerp(turn*u*u,angle,portion),
        THREE.MathUtils.lerp(rise(u),surface,(drop*portion)**2));
      trailPoints.setXYZ(count+i,pos.x,pos.y,-2);
    }
    trailGeometry.setDrawRange(0,count+fallCount+1);
    trailPoints.needsUpdate=true;
    tank.hidden=!flying;
    if(flying) {
      tank.querySelector('output').value=fmt(state.remaining)+' t';
      tank.querySelector('i').style.transform='scaleX('+state.remaining/sim.fuel+')';
    }
    if(running) {
      if(blocked) {
        if(sim.outcome==='empty') message('empty','No propellant','Load fuel and oxidizer before ignition.');
        else message('heavy','No liftoff','7,607 kN of thrust cannot lift '+fmt(sim.weight)+' kN of weight.');
        if(elapsed>=1.15 || !sim.fuel) running=false;
      } else if(falling) {
        message('short','Out of propellant','The rocket fell '+(sim.target-sim.available).toFixed(2)+' km/s short of orbital Δv.');
        if(drop===1) {running=false;pause.hidden=true;}
      } else if(success) {
        message('orbit','400 km orbit reached','Engine cutoff with '+fmt(state.remaining)+' t of propellant left.');
        if(reduced.matches) running=false;
      } else {
        message('burn',state.upper?'Second stage · Merlin Vacuum':'First stage · 9 Merlin 1Ds',
          'Mass now '+fmt(state.mass)+' t  ·  Δv delivered '+state.dv.toFixed(2)+' km/s');
      }
    }
    renderer.render(scene,camera);
  }
  runElementSlide(slide,change,draw);
}
buildEquationSlide();
