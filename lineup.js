// Dates are milestone years. Heights in metres, masses and LEO capacities in
// metric tonnes. See LINEUP.md for configurations and references.
const fleet = [
  ['Sputnik-PS',1957,'USSR',29.17,267.3,2,'Sputnik 1 became the first artificial satellite. It weighed just 83.6 kg.'],
  ['Vostok-K',1961,'USSR',30.84,281.38,4.73,'Yuri Gagarin became the first human to orbit Earth.'],
  ['Saturn V',1968,'USA',111,2800,118,'Apollo 8 carried the first people to orbit the Moon.'],
  ['Space Shuttle',1981,'USA',56.1,2040,24.4,'Columbia flew to orbit and landed on a runway. It flew again that year.'],
  ['Long March 2F',2003,'China',58.34,498,8.1,'Shenzhou 5 carried Yang Liwei, China’s first astronaut, into orbit.'],
  ['Falcon 9',2020,'USA',70,549,22.8,'Crew Dragon took two NASA astronauts to the space station on Demo-2.'],
  ['SLS Block 1',2022,'USA',98.27,2604,95,'Artemis I sent an uncrewed Orion spacecraft around the Moon.'],
  ['Starship',2023,'USA',124.4,5533,100,'Starship and Super Heavy flew together for the first time.']
].map(([name,year,country,height,mass,payload,story]) =>
  ({name,year,country,height,mass,payload,story}));

// Illustrative exterior models. Each completed silhouette is normalized to
// its published height so the entire lineup shares a single vertical scale.
function makeVehicle(index) {
  const model = new THREE.Group();
  const finish = (color, gloss=24) => new THREE.MeshPhongMaterial({
    color, shininess: gloss, specular: 0x637284
  });
  const white=finish(0xfafafa), steel=finish(0x93a6b6,72), black=finish(0x121c2a);
  const orange=finish(0xca5925), blue=finish(0x1667b9), red=finish(0xe1372b);
  function part(shape,mat,x,y,z=0) {
    const m = new THREE.Mesh(shape,mat);
    m.position.set(x,y,z);
    model.add(m);
    return m;
  }
  function section(y,h,r,mat,top=r,x=0,z=0) {
    return part(new THREE.CylinderGeometry(top,r,h,40),mat,x,y+h/2,z);
  }
  function box(x,y,z,w,h,d,mat) {
    return part(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  }
  function panel(points,mat,z=0) {
    const face = new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    part(new THREE.ExtrudeGeometry(face,{depth:.35,bevelEnabled:false}),mat,0,0,z);
  }
  function bands(levels,r,mat,h=.38,x=0) {
    for(const y of levels) section(y,h,r,mat,r,x);
  }
  function caps(y,r,h,mat,x=0,z=0) {
    section(y,h*.50,r,mat,r*.8,x,z);
    section(y+h*.50,h*.33,r*.8,mat,r*.4,x,z);
    section(y+h*.83,h*.17,r*.4,mat,.025,x,z);
  }
  function mark(label,y,r,color) {
    const canvas=document.createElement('canvas');
    canvas.width=128;
    canvas.height=512;
    const ctx=canvas.getContext('2d');
    ctx.font='bold 85px sans-serif';
    ctx.textAlign='center';
    ctx.fillStyle=color;
    [...label].forEach((letter,i)=>ctx.fillText(letter,64,90+i*82));
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    part(new THREE.PlaneGeometry(r*.83,r*3.32),
      new THREE.MeshBasicMaterial({map,transparent:true}),0,y,r+.09);
  }
  const sides=[-1,1];
  if(index<2) {
    const grey=finish(index===0 ? 0x667788 : 0x566453);
    section(0,20,1.65,grey,1.44);
    section(20,4,1.44,grey,1.7);
    section(24,index ? 6:3,1.7,index ? grey:white);
    caps(index ? 30:27,1.7,3,index ? steel:white);
    bands([23.8,26],1.75,index ? white:red,.48);
    bands([20.2,21.2],1.53,steel,.14);
    section(0,19,3.4,grey,1.42,0,-1);
    for(const s of sides) {
      section(0,7,1.5,steel,1.35,s*3);
      const side=section(7,13,1.35,grey,.18,s*2.38);
      side.rotation.z=s*.1;
      bands([.5,6.6],1.51,index ? black:red,.46,s*3);
      panel([[s*4,3],[s*5.2,.4],[s*4,.4]],grey);
    }
    section(0,7,1.38,grey,1.2,0,2);
    section(7,13,1.2,grey,.1,0,2);
    bands([0,1.2],1.72,black,.48);
  } else if(index===2) {
    section(0,4,5.3,black,4.9);
    section(4,58,5,white);
    section(62,6,5,white,3.3);
    section(68,18,3.3,white);
    section(86,9,3.3,white,2);
    section(95,4,2,steel);
    section(99,4,2,white,.6);
    section(103,7,.46,white,.28);
    section(110,1,.28,red,.01);
    bands([4,22,42,59],5.04,black,1.3);
    bands([6,8,26,28,40,45,47,54,57],5.05,steel,.32);
    bands([68,84],3.36,black,1.35);
    for(const s of sides) {
      panel([[s*4,17],[s*9,2],[s*4,2]],steel);
      box(s*3.45,13,3.99,1.78,17,1.5,black);
      box(s*3.45,51,3.99,1.78,15,1.5,black);
    }
    mark('USA',32,5,'#cc2220');
    mark('USA',75,3.3,'#cc2220');
  } else if(index===3) {
    section(5,42,4.4,orange);
    caps(47,4.4,9,orange);
    for(const s of sides) {
      section(0,40,1.9,white,1.9,s*6.6);
      caps(40,1.9,6,white,s*6.6);
      bands([1,3,8,17,30,39],1.95,black,.45,s*6.6);
      panel([[0,34],[s*4,21],[s*12,9],[s*12,5],[0,6]],black,5);
      panel([[0,33],[s*3,21],[s*11.5,9],[s*11.5,6],[0,7]],white,5.5);
      box(s*8,10,6,1.7,1.4,.4,s>0?blue:red);
    }
    section(4,28,3.35,white,2.6,0,7);
    caps(32,2.6,6,white,0,7);
    box(0,32,9.7,4,1.5,1,black);
    box(0,6,10,1.1,11,1,steel);
    section(1,3,3.1,black,2.7,0,7);
  } else if(index===4) {
    section(0,44,1.75,white);
    section(44,4,2,white,1.86);
    caps(48,1.86,4,white);
    section(52,6,.38,steel,.1);
    bands([3,30,42],1.8,blue,.9);
    bands([35,45],2,red,1.4);
    for(const s of sides) {
      section(0,19,1.28,white,1.28,s*3.15);
      caps(19,1.28,4,white,s*3.15);
      bands([1,17],1.33,blue,1,s*3.15);
      box(s*3.15,10,1.3,.5,12,.2,red);
    }
    mark('CNSA',26,1.75,'#0e397c');
  } else if(index===5) {
    section(0,63,1.86,white);
    bands([0,3],1.94,black,1);
    section(42,7,1.9,black);
    section(62,2,2.04,black);
    section(64,4,2.04,white,1.18);
    caps(68,1.18,2,white);
    for(const s of sides) {
      box(s*1.31,6,1.27,.46,11,.48,black).rotation.z=-s*.09;
      box(s*1.99,41,.1,.54,2.8,.85,steel);
    }
    mark('SPACEX',30,1.86,'#104784');
  } else if(index===6) {
    section(0,63,4.2,orange);
    bands([0,4,30,32,55,61],4.25,finish(0x984422),.65);
    section(63,9,4.2,white,2.7);
    section(72,7,2.7,white);
    section(79,3,2.7,black);
    section(82,5,2.7,white,.7);
    section(87,11,.59,white,.19);
    for(const s of sides) {
      section(0,49,1.96,white,1.96,s*6.3);
      caps(49,1.96,6,white,s*6.3);
      bands([1,4,11,19,27,35,43,48],2,steel,.45,s*6.3);
      bands([6,39],2.02,black,.88,s*6.3);
    }
    mark('USA',45,4.2,'#fff');
  } else {
    section(0,71,4.55,steel);
    bands(Array.from({length:35},(_,i)=>i*2),4.61,finish(0x5f7489),.16);
    bands([0,68],4.66,black,2.6);
    section(71,35,4.55,steel);
    caps(106,4.55,18,steel);
    box(-2.8,88,3.62,2.4,34,.75,black);
    for(const s of sides) {
      panel([[s*4,72],[s*9,73],[s*8,83],[s*4,88]],s<0?black:steel);
      panel([[s*3,103],[s*6.7,104],[s*4,113],[s*3,114]],steel);
      box(s*5.1,66,0,1.6,5,3,black);
    }
  }
  const bounds=new THREE.Box3().setFromObject(model);
  const scale=fleet[index].height/(bounds.max.y-bounds.min.y);
  model.position.y=-bounds.min.y*scale;
  model.scale.setScalar(scale);
  const root=new THREE.Group();
  root.add(model);
  return root;
}

function buildLineup() {
  const slide=document.querySelector('#lineup');
  const canvas=slide.querySelector('canvas');
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setSize(2200,1200,false);
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(0,1100,600,0,1,2000);
  camera.position.z=1000;
  scene.add(new THREE.HemisphereLight(0xf3f8ff,0x8299b8,1.7));
  for(const [color,power,x,y,z] of [[0xfff8ed,2.25,-4,3,4],[0x80caff,3,3,2,-2]]) {
    const light=new THREE.DirectionalLight(color,power);
    light.position.set(x,y,z);
    scene.add(light);
  }
  const grid=slide.querySelector('.fleet-grid');
  const labels=slide.querySelector('.fleet-labels');
  const panel=slide.querySelector('.fleet-detail');
  const footer=slide.querySelector('footer div');
  const next=slide.querySelector('footer button');
  const modes=slide.querySelectorAll('.fleet-mode button');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ticks=Array.from({length:6},()=>{
    const tick=document.createElement('span');
    grid.append(tick);
    return tick;
  });
  const human=new THREE.Group();
  const suit=new THREE.MeshBasicMaterial({color:0xffc36b});
  function limb(geometry,x,y) {
    const part=new THREE.Mesh(geometry,suit);
    part.position.set(x,y,0);
    human.add(part);
    return part;
  }
  limb(new THREE.SphereGeometry(.15),0,1.65);
  limb(new THREE.CapsuleGeometry(.2,.36),0,1.14);
  for(const side of [-1,1]) {
    limb(new THREE.CapsuleGeometry(.084,.74),side*.11,.45);
    limb(new THREE.CapsuleGeometry(.069,.5),side*.267,1.1).rotation.z=side*.14;
  }
  scene.add(human);
  const tons=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})+' t';
  const capacity=i=>i===7 ? '100+ t' : i===0 ? '≈2 t' : i===4 ? '8.1+ t' : tons(fleet[i].payload);
  const height=i=>Number(fleet[i].height.toFixed(1))+' m';
  const rockets=fleet.map((vehicle,i)=>{
    const model=makeVehicle(i);
    scene.add(model);
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('aria-expanded','false');
    button.innerHTML='<span class="measurement">'+height(i)+'</span><span class="year">'+vehicle.year+
      '</span><strong>'+vehicle.name+'</strong><span class="capacity"><b></b>'+capacity(i)+(i===7?'*':'')+'</span>';
    button.querySelector('b').style.height=vehicle.payload+'px';
    button.onclick=()=>select(selected===i ? -1:i);
    labels.append(button);
    return {model,button};
  });
  let selected=-1,step=-1,frame=0;
  function select(i) {
    selected=i;
    if(step>=4 && step<8) footer.textContent=fleet[i<0 ? step : i].story;
    rockets.forEach(({button},j)=>button.setAttribute('aria-expanded',String(i===j)));
    panel.hidden=i<0;
    if(i<0) return;
    const v=fleet[i];
    panel.classList.toggle('on-left',i>=4);
    panel.querySelector('small').textContent=v.year+'   /   '+v.country;
    panel.querySelector('h3').textContent=v.name;
    panel.querySelector('p').textContent=v.story;
    panel.querySelector('dl').innerHTML=[['Height',height(i)],['Launch mass',tons(v.mass)],
      [i===7?'LEO target':'LEO capacity',capacity(i)]].map(([label,value])=>
        '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('');
  }
  panel.querySelector('button').onclick=()=>select(-1);
  function jump(fragment) {
    Reveal.slide(Reveal.getIndices(slide).h,0,fragment);
  }
  modes[0].onclick=()=>jump(6);
  modes[1].onclick=()=>jump(7);
  next.onclick=()=>step===8 ? jump(-1) : Reveal.nextFragment();

  let scale=9,base=427;
  function sync() {
    cancelAnimationFrame(frame);
    if (Reveal.getCurrentSlide()!==slide || document.hidden) {
      step=-1;
      return;
    }
    const old=step;
    step=slide.querySelectorAll('.fragment.visible').length;
    const payload=step===8;
    const count=Math.min(8,step+1);
    const targetBase=payload?265:427;
    const targetScale=(targetBase-123)/(count<3?34:count<8?115:125);
    const startScale=old<0 ? targetScale : scale;
    const startBase=old<0 ? targetBase : base;
    const interval=count<3?10:25;
    const initial=step===0 && old<0;
    slide.classList.toggle('payload',payload);
    modes.forEach((mode,i)=>mode.setAttribute('aria-pressed',String(i===Number(payload))));
    next.textContent=payload?'Restart ↺':count===8?'Compare payloads →':'Next rocket →';
    footer.textContent=payload?'Capacity to low Earth orbit in tonnes. *Starship is a design target.':
      count<=4?'Select a rocket for details. The person beside Sputnik is 1.8 m tall.':fleet[count-1].story;
    select(count<=4 ? count-1:-1);
    rockets.forEach(({button},i)=>button.hidden=i>=count);
    ticks.forEach((tick,i)=>tick.textContent=i*interval+' m');
    const start=performance.now();
    function draw(now) {
      const p=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/1050));
      const ease=THREE.MathUtils.smootherstep(p,0,1);
      scale=THREE.MathUtils.lerp(startScale,targetScale,ease);
      base=THREE.MathUtils.lerp(startBase,targetBase,ease);
      ticks.forEach((tick,i)=>{
        const y=base-i*interval*scale;
        tick.hidden=y<91 || (payload && i%2===1);
        tick.style.top=y+'px';
      });
      rockets.forEach(({model,button},i)=>{
        model.visible=i<count;
        if (!model.visible) return;
        const arriving=i>old && (old>=0 || !payload);
        const pullback=old<2 && step>=2 && i>=2;
        const enter=arriving ? THREE.MathUtils.smootherstep(p,pullback ? .43 : 0,1):1;
        const x=137+i*124;
        const height=fleet[i].height*scale;
        const transition=initial ? 1-ease:0;
        model.position.set(x+(750-x)*transition,600-base+280*transition-(initial?0:38*(1-enter)),0);
        model.scale.setScalar(THREE.MathUtils.lerp(scale,2,transition)*enter);
        model.rotation.y=(1-enter)*.85;
        button.style.left=x+'px';
        button.style.top=base+'px';
        button.style.opacity=enter;
        button.style.setProperty('--height',height*enter+'px');
      });
      human.scale.setScalar(scale);
      human.position.set(137-6.8*scale,600-base,10);
      human.visible=!initial || ease>.85;
      renderer.render(scene,camera);
      if(p<1) frame=requestAnimationFrame(draw);
    }
    draw(start);
  }
  for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden']) Reveal.on(event,sync);
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  if (Reveal.isReady()) sync();
}
try {
  buildLineup();
} catch(error) {
  console.warn('Rocket comparison unavailable',error);
}
