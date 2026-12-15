function buildEngineSlide() {
  const slide=document.querySelector('#engines');
  const host=slide.querySelector('.engine-scene');
  const next=slide.querySelector('#engine-next');
  const reset=slide.querySelector('#engine-reset');
  const question=slide.querySelector('.engine-question');
  const rows=slide.querySelectorAll('.engine-readout');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const engines=[
    {force:2090000,isp:453,ink:0xff9044},
    {force:.092,isp:3100,ink:0x42cfff}
  ];
  // Impulse per kilogram in N·s/kg. Each example assumes steady vacuum thrust.
  const impulse=engines.map(e=>9.80665*e.isp);
  const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:3});
  slide.querySelector('.engine-result strong').textContent=(impulse[1]/impulse[0]).toFixed(1)+'×';
  const readings=[
    ['Thrust',engines.map(e=>format(e.force)+' N')],
    ['Specific impulse',engines.map(e=>format(e.isp)+' s')],
    ['Total impulse',impulse.map(n=>format(Math.round(n/10)*10)+' N·s')],
    ['Ideal burn time',[(1000*impulse[0]/engines[0].force).toFixed(1)+' ms',
      (impulse[1]/engines[1].force/3600).toFixed(1)+' h']]
  ];
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio*1.5));
  renderer.setSize(660,600,false);
  host.append(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-330,330,300,-300,1,1200);
  camera.position.z=700;
  scene.add(new THREE.HemisphereLight(0xd4edff,0x6089c1,1.3));
  function light(color,strength,x,y,z) {
    const key=new THREE.DirectionalLight(color,strength);
    key.position.set(x,y,z);
    scene.add(key);
  }
  light(0xffeed4,2.4,-4,6,3);
  light(0x84bcff,3,4,1,-2);
  const time={value:0},power={value:0};
  const metal=color=>new THREE.MeshPhongMaterial({color,specular:0xaebfcf,shininess:32,side:THREE.DoubleSide});
  const bright=metal(0xc4d2e2),steel=metal(0x677d92),dark=metal(0x233442);
  const copper=metal(0xd27e3d),gold=metal(0xe6a83e);
  function part(parent,geometry,material,x=0,y=0,z=0) {
    const item=new THREE.Mesh(geometry,material);
    item.position.set(x,y,z);
    parent.add(item);
    return item;
  }
  const band=(parent,r,h,y,m)=>part(parent,new THREE.CylinderGeometry(r,r,h,64),m,0,y);
  function hoop(parent,r,t,y,m) {
    const item=part(parent,new THREE.TorusGeometry(r,t,8,72),m,0,y);
    item.rotation.x=Math.PI/2;
  }
  function pipe(parent,points,r,m) {
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    part(parent,new THREE.TubeGeometry(path,36,r,8),m);
  }
  function array(parent,count,build) {
    for(let i=0;i<count;i++) {
      const g=new THREE.Group();
      g.rotation.y=i*2*Math.PI/count;
      parent.add(g);
      build(g,i);
    }
  }
  // Stylized exterior models. Both exhaust faces sit on the local y=0 plane.
  function chemical(g) {
    const bell=new THREE.SplineCurve([[14,86],[16,72],[27,55],[40,34],[52,0]]
      .map(p=>new THREE.Vector2(...p)));
    part(g,new THREE.LatheGeometry(bell.getPoints(48),96),steel);
    for(let i=0;i<=17;i++) {
      const p=bell.getPointAt(i/17);
      hoop(g,p.x,.9,p.y,dark);
    }
    for(const f of [0,.4,.74,1]) {
      const p=bell.getPointAt(f);
      hoop(g,p.x,2.1,p.y,bright);
    }
    array(g,16,lane=>pipe(lane,[[0,82,16],[0,55,28],[0,34,41],[0,4,53]],.75,bright));
    band(g,20,31,99,dark);
    band(g,31,21,125,steel);
    band(g,19,22,146,bright);
    band(g,36,6,158,steel);
    for(const y of [90,98,106,114]) hoop(g,20,2,y,copper);
    array(g,5,(lane,i)=>{
      band(lane,13,31,114,steel).position.z=38;
      band(lane,14,5,125,bright).position.z=38;
      part(lane,new THREE.SphereGeometry(13,18,12),dark,0,99,38);
      pipe(lane,[[0,144,19],[0,148,40],[0,134,45],[0,127,39]],4,bright);
      pipe(lane,[[0,101,44],[6,77,44],[9,66,34],[9,55,26]],3,i%2?copper:bright);
    });
    array(g,12,lane=>band(lane,2.5,8,158,dark).position.z=32);
  }
  function ion(g) {
    band(g,62,54,39,gold);
    band(g,72,12,8,dark);
    band(g,54,22,77,steel);
    band(g,33,15,94,dark);
    for(const [r,y] of [[72,0],[72,13],[64,20],[64,61],[55,78],[35,100]]) hoop(g,r,2.5,y,bright);
    array(g,16,(lane,i)=>{
      part(lane,new THREE.BoxGeometry(3,47,4),i%2?steel:bright,0,39,63);
      band(lane,2.5,6,0,bright).position.z=68;
      if(i%4===0) {
        part(lane,new THREE.BoxGeometry(18,13,9),steel,0,35,68);
        pipe(lane,[[0,33,73],[6,56,76],[8,80,60],[8,90,30]],2.5,dark);
      }
    });
    const grid=part(g,new THREE.CircleGeometry(65,80),new THREE.ShaderMaterial({
      uniforms:{power},
      vertexShader:`
        varying vec2 st;
        void main(){
          st=uv-.5;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 st;
        uniform float power;
        void main(){
          vec2 p=st*29.;
          p.x+=mod(floor(p.y),2.)*.5;
          float hole=1.-smoothstep(.2,.45,length(fract(p)-.5));
          vec3 blue=vec3(.07,.68,1.)*(.58+1.8*power);
          gl_FragColor=vec4(mix(vec3(.05,.15,.24),blue,hole)+power*.3,1.);
        }`
    }));
    grid.rotation.x=Math.PI/2;
    grid.position.y=-1;
  }
  function exhaust(engine,x,y,ionMode) {
    const glow=new THREE.PointLight(engine.ink,0,310);
    glow.position.set(x,y-24,40);
    scene.add(glow);
    const jet=part(scene,new THREE.PlaneGeometry(240,180),new THREE.ShaderMaterial({
      uniforms:{time,power,ion:{value:ionMode?1:0}},
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      vertexShader:`
        varying vec2 st;
        void main(){
          st=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 st;
        uniform float time,power,ion;
        void main(){
          float x=st.x*2.-1.;
          float d=1.-st.y;
          float u=(d-.23)/.77;
          float wave=sin(44.*u-17.*time+3.*sin(x*13.));
          float w=mix(.4-.28*u+.018*wave,.49+.11*u,ion);
          float rim=smoothstep(-.035,.06,u+.085-.65*x*x);
          float a=abs(x)/max(w,.01);
          float core=exp(-a*a*2.4);
          float strands=.77+.23*sin(x*151.+wave*.8);
          float fade=1.-smoothstep(.05,.95,u);
          vec3 hot=mix(vec3(1.,.24,.03),vec3(1.,.91,.55),core*fade);
          vec3 cold=mix(vec3(.08,.32,1.),vec3(.12,.93,1.),core);
          float beam=mix(1.5*core+.15*wave*core,core*strands,ion);
          float halo=.27*exp(-x*x*4.-u*u*6.);
          gl_FragColor=vec4(mix(hot,cold,ion),power*rim*(fade*beam+halo));
        }`
    }),x,y-48,92);
    return {glow,jet};
  }
  const models=engines.map((engine,i)=>{
    const body=new THREE.Group();
    scene.add(body);
    body.position.set(i?165:-165,i?43:11,0);
    body.rotation.x=i?-.77:-.33;
    (i?ion:chemical)(body);
    return {body,...exhaust(engine,body.position.x,body.position.y,i===1)};
  });
  let step=0,dirty=true;
  function select(index) {
    step=index;
    dirty=true;
    slide.dataset.step=step;
    next.textContent=['Fire both engines','Compare Isp','Try 1 kg each','Start over'][step];
    reset.hidden=step===0 || step===3;
    slide.querySelector('.engine-definitions').hidden=step===3;
    slide.querySelector('.engine-result').hidden=step!==3;
    question.hidden=step>1;
    question.textContent=step===0?'Which engine pushes harder?':'Which gets more impulse per kilogram?';
    rows.forEach((row,i)=>{
      row.hidden=step<=i;
      const [label,values]=readings[i+(step===3?2:0)];
      row.querySelector('span').textContent=label;
      row.querySelectorAll('output').forEach((out,j)=>{
        out.value=values[j];
        out.style.setProperty('--fraction',impulse[j]/impulse[1]);
      });
    });
  }
  reset.onclick=()=>Reveal.slide(Reveal.getIndices().h,0,-1);
  next.onclick=()=>step===3?reset.click():Reveal.nextFragment();
  runElementSlide(slide,select,dt=>{
    if(reduced.matches && !dirty) return;
    dirty=false;
    if(!reduced.matches) time.value+=dt;
    const target=step===1 || step===2 ? 1 : 0;
    power.value=THREE.MathUtils.damp(power.value,target,6,dt);
    if(reduced.matches || Math.abs(power.value-target)<.001) power.value=target;
    for(const {body,glow,jet} of models) {
      body.rotation.y=.23+.26*Math.sin(time.value*.52);
      glow.intensity=power.value*5500;
      jet.visible=power.value>0;
    }
    renderer.render(scene,camera);
  });
}
buildEngineSlide();
