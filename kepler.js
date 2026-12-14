// All times in the diagram are fractions of an orbital period. Solving
// M = E - e sin(E) makes equal increments of time sweep equal areas.
const Kepler = {
  tau: Math.PI*2,
  eccentricAnomaly(mean,e) {
    const m=Math.atan2(Math.sin(mean),Math.cos(mean));
    let E=m+Math.sign(m)*.85*e;
    for(let i=0;i<10;i++) {
      const correction=(E-e*Math.sin(E)-m)/(1-e*Math.cos(E));
      E-=correction;
      if(Math.abs(correction)<1e-12) break;
    }
    return E;
  },
  point(mean,e,a) {
    const E=this.eccentricAnomaly(mean,e);
    const b=a*Math.sqrt(1-e*e);
    const rate=1/(1-e*Math.cos(E));
    return {x:-a*Math.cos(E),y:b*Math.sin(E),
      vx:Math.sin(E)*rate,vy:b/a*Math.cos(E)*rate};
  },
  period(radius,earth) {
    return earth ? this.tau*Math.sqrt((radius*10000)**3/398600.4355)/3600 : radius**1.5;
  },
  area(e,a,start,end) {
    const E1=this.eccentricAnomaly(start,e);
    let E2=this.eccentricAnomaly(end,e);
    if(E2<E1) E2+=this.tau;
    return .5*a*a*Math.sqrt(1-e*e)*(E2-E1-e*(Math.sin(E2)-Math.sin(E1)));
  }
};

function keplerModels(host) {
  const {renderer,scene,camera,world,globe,clock,radius,mesh,paint}=createEarthScene(host);
  const sphere=new THREE.SphereGeometry(1,64,40);
  function surface(color,solar=false) {
    return new THREE.ShaderMaterial({
      uniforms:{ time:clock, shade:{value:new THREE.Color(color)}, solar:{value:solar} },
      vertexShader:`
        varying vec3 p,n;
        void main(){
          p=position;
          n=normalMatrix*normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 p,n;
        uniform float time;
        uniform bool solar;
        uniform vec3 shade;
        float hash(vec3 q) {
          q=fract(q*.1031);
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float noise(vec3 q) {
          vec3 i=floor(q),f=fract(q);
          f=f*f*(3.-2.*f);
          vec2 value;
          for(int j=0;j<2;j++){
            vec3 r=i+vec3(0,0,j);
            value[j]=mix(mix(hash(r),hash(r+vec3(1,0,0)),f.x),
              mix(hash(r+vec3(0,1,0)),hash(r+vec3(1,1,0)),f.x),f.y);
          }
          return mix(value.x,value.y,f.z);
        }
        void main(){
          vec3 normal=normalize(n);
          vec3 v=normalize(p)*5.;
          if(solar) v+=.22*sin(v.yzx+time*.46);
          float f=noise(v)*.42+noise(v*2.)*.25+noise(v*5.)*.18+noise(v*12.)*.15;
          float rim=pow(1.-max(0.,normal.z),2.);
          vec3 col;
          if(solar) {
            col=mix(vec3(1.,.15,.004),vec3(1.,.97,.56),smoothstep(.24,.82,f));
            col+=vec3(.0,.36,.12)*rim;
          } else {
            float light=max(0.,dot(normal,normalize(vec3(-.73,.46,.56))));
            col=shade*(.15+1.22*light)*(.5+f)+vec3(.24,.53,.85)*rim;
            col+=.31*smoothstep(.58,.78,f)*light;
          }
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`
    });
  }
  const sun=mesh(scene,sphere,surface(0xffaf32,true));
  const colors=['#68edac','#65caff','#ff965e'];
  const objects=colors.map((color,i)=>{
    const planet=mesh(scene,sphere,surface(i===2?'#fb7148':color));
    const sat=createSatellite(scene,mesh,paint,color);
    return {sat,planet};
  });
  function center(x,r,mix) {
    sun.position.x=world.position.x=x;
    sun.scale.setScalar(r*(1-mix));
    world.scale.setScalar(r*mix/radius);
    sun.visible=mix<1;
    world.visible=mix>0;
    sun.rotation.y=clock.value*.09;
    globe.rotation.y=-1.87+clock.value*.13;
    objects.forEach(({sat,planet})=>{sat.visible=planet.visible=false;});
  }
  function orbiter(i,x,y,size,mix) {
    const {planet,sat}=objects[i];
    planet.visible=mix<1;
    sat.visible=mix>0;
    planet.position.set(x,-y,78);
    sat.position.copy(planet.position);
    planet.rotation.y=clock.value*.25;
    planet.scale.setScalar(size*(1-mix));
    sat.scale.setScalar(size/14*mix);
    sat.rotation.set(.28,.26,.38+Math.sin(clock.value*.7)*.18);
  }
  return {colors,center,orbiter,clock,draw:()=>renderer.render(scene,camera)};
}

function setupKepler() {
  const slides=[...document.querySelectorAll('section.kepler')];
  const lessons=slides.map(s=>s.querySelector('.lesson'));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const stage=document.createElement('div');
  stage.className='planetarium';
  stage.innerHTML='<canvas width="1400" height="1240" data-prevent-swipe></canvas>'+
    '<div class="mode" role="group" aria-label="Central body"><button>Solar System</button><button>Earth Orbit</button></div>'+
    '<div class="k-caption"></div>';
  const canvas=stage.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  ctx.translate(350,310);
  const models=keplerModels(stage);
  const caption=stage.querySelector('.k-caption');
  const mode=[...stage.querySelectorAll('button')];
  const ecc=document.querySelector('#ecc');
  const presets=[...document.querySelectorAll('.presets button')];
  const pause=document.querySelector('#k-pause');
  const speed=document.querySelector('#k-speed');
  const vector=document.querySelector('#k-vectors');
  const rows=models.colors.map(color=>{
    const row=document.querySelector('.race-data tbody').insertRow();
    row.style.setProperty('--planet',color);
    return [row.insertCell(),row.insertCell(),row.insertCell()];
  });
  const {tau}=Kepler, cyan='#75efff',orange='#ffb96d';
  const clamp=THREE.MathUtils.clamp;
  let index=-1, step=0, frame=0, last=0, since=0;
  let earth=false, mix=0, mean=.65, eccentricity=0, currentE=0, areaE=.6;
  let explored=false;
  let paused=false, vectors=false, multiplier=1, sweep=0;
  let sizes=[1,2,4], raceTime=0, drag=null;
  const action=()=>lessons[index].querySelector('.k-action');
  function message(text) {
    if(caption.textContent!==text) caption.textContent=text;
  }
  function circle(x,y,r,fill,stroke,width=1.6) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    if(fill) {ctx.fillStyle=fill;ctx.fill();}
    if(stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
  }
  function line(x,y,X,Y,color,width=1.4) {
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function label(text,x,y,color) {
    ctx.font='600 18px "Space Grotesk",sans-serif';
    ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,x,y);
  }
  function center(x,r) {
    models.center(x,r,mix);
    const glow=ctx.createRadialGradient(x,0,0,x,0,r*2.65);
    const warmth=mix<.5?'255,143,33':'54,162,255';
    glow.addColorStop(0,'rgba('+warmth+',.85)');
    glow.addColorStop(.42,'rgba('+warmth+',.38)');
    glow.addColorStop(1,'rgba('+warmth+',0)');
    circle(x,0,r*2.65,glow);
  }
  function ellipse(a,e,color) {
    ctx.beginPath();ctx.ellipse(0,0,a,a*Math.sqrt(1-e*e),0,0,tau);
    ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke();
  }
  function history() {
    const a=212,e=.22;
    center(-a*e,36);
    const p=Kepler.point(mean,e,a);
    models.orbiter(2,p.x,p.y,18,mix);
    if(step) {
      const count=step>1 || reduced.matches ? 24 : Math.floor(since*18);
      for(let i=0;i<Math.min(count,24);i++) {
        const q=Kepler.point(i*tau/24,e,a);
        circle(q.x,q.y,4,'#ffd78e');
      }
    }
    if(step>=2) {
      ctx.setLineDash([7,6]);
      ctx.beginPath();
      ctx.arc(-a*e,0,a,0,tau*(reduced.matches?1:Math.min(1,since)));
      ctx.strokeStyle=cyan;ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);
    }
    message(step===2?'Where does the circle miss?':step?'Illustrative positions · shape exaggerated':earth?'A modern satellite analogy':'Mars and the Sun');
  }
  function wedge(a,e,m,f,color) {
    const start=m-tau*.05;
    ctx.beginPath();
    ctx.moveTo(-a*e,0);
    for(let i=0;i<=120;i++) {
      const p=Kepler.point(start+tau*.1*f*i/120,e,a);
      ctx.lineTo(p.x,p.y);
    }
    ctx.closePath();ctx.fillStyle=color+'50';ctx.fill();
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
  }
  function shape() {
    const e=currentE;
    const a=225+Math.min(1,e*2)*40;
    const focus=-a*e;
    const size=Math.min(34,a*(1-e)*.51);
    const marker=Math.min(15,a*(1-e)*.32);
    ellipse(a,e,'#8cdaff');
    if(index===1) {
      ctx.setLineDash([4,6]);line(-a,0,a,0,'#97c6de80');ctx.setLineDash([]);
      if(e>.095) {
        circle(-focus,0,5,orange);
        label('Empty focus',clamp(-focus,65,165),34,orange);
        label('Focus',clamp(focus,-173,-52),size+25,'#ffe2ad');
      } else if(e>0) {
        circle(-focus,0,5,orange);
        label('Foci close together',0,size+30,orange);
      } else label('Shared focus',0,size+30,orange);
      message(earth?'Earth and satellite':'Sun and planet');
    } else {
      if(step>=1) wedge(a,e,0,step===1?Math.min(1,sweep):1,cyan);
      if(step>=2) wedge(a,e,Math.PI,step===2?Math.min(1,sweep):1,orange);
      message('Equal intervals · 10% of one orbit each');
    }
    const p=Kepler.point(mean,e,a);
    if(index===2) {
      line(focus,0,p.x,p.y,'#e5f3ffc0');
      if(vectors) {
        const angle=Math.atan2(p.vy,p.vx);
        const len=marker+Math.min(94,54*Math.hypot(p.vx,p.vy));
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
        line(0,0,len,0,'#e8ff7b',3);
        line(len-9,-6,len,0,'#e8ff7b',3);
        line(len-9,6,len,0,'#e8ff7b',3);
        ctx.restore();
      }
    }
    center(focus,size);
    models.orbiter(2,p.x,p.y,marker,mix);
  }
  const pixelUnit=52;
  function race(dt) {
    const finish=sizes[2]**1.5;
    if(step && drag===null) raceTime=Math.min(finish,raceTime+dt*.62);
    if(step===2 || (reduced.matches && step)) raceTime=finish;
    center(0,Math.min(31,pixelUnit*sizes[0]*.5));
    sizes.forEach((r,i)=>{
      const period=Kepler.period(r,earth);
      const laps=raceTime/r**1.5;
      const angle=laps*tau;
      const a=r*pixelUnit;
      const color=models.colors[i];
      circle(0,0,a,null,color+'66',drag===i?4:1.6);
      ctx.beginPath();ctx.arc(0,0,a,-Math.PI/2,-Math.PI/2+Math.min(tau,angle));
      ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.stroke();
      const x=a*Math.sin(angle),y=-a*Math.cos(angle);
      circle(x,y,17,color+'22',color,1.4);
      models.orbiter(i,x,y,earth?9:12,mix);
      const values=[earth?Math.round(r*10000).toLocaleString('en-US')+' km':r+' AU',
        Number(period.toFixed(2))+(earth?' h':' yr'),String(Math.floor(laps+1e-9))];
      rows[i].forEach((cell,j)=>{if(cell.textContent!==values[j]) cell.textContent=values[j];});
    });
    message(raceTime===finish?'One outer lap · '+(finish/sizes[0]**1.5).toFixed(2).replace(/\.00$/,'')+' inner laps':'Drag a ring to change its radius');
  }
  function animate(now) {
    if(last && now-last<30) {
      frame=requestAnimationFrame(animate);
      return;
    }
    const dt=last?Math.min(.25,(now-last)/1000):0;
    last=now;
    since+=dt;
    if(!reduced.matches) models.clock.value+=dt;
    const blend=reduced.matches?1:1-Math.exp(-dt*7);
    mix+=(Number(earth)-mix)*blend;
    if(Math.abs(mix-Number(earth))<.002) mix=Number(earth);
    const desired=index===2?areaE:eccentricity;
    currentE+=(desired-currentE)*blend;
    if(Math.abs(currentE-desired)<.0001) currentE=desired;
    if(index===2 && (step===1 || step===2)) {
      if(!paused) sweep+=dt*multiplier/2.3;
      if(reduced.matches) sweep=1;
      mean=(step-1)*Math.PI+tau*.1*(sweep-.5);
    } else if(!reduced.matches && (index!==2 || !paused)) {
      mean+=dt*tau*(index===2?multiplier/23:1/14);
    }
    ctx.clearRect(-350,-310,700,620);
    if(index===0) history();
    else if(index===3) race(dt);
    else shape();
    models.draw();
    frame=requestAnimationFrame(animate);
  }
  function updateText() {
    mode.forEach((button,i)=>button.setAttribute('aria-pressed',String(Boolean(i)===earth)));
    const central=earth?'Earth':'the Sun';
    document.querySelector('.k-question').textContent=step===2 && index===0?
      'What if the orbit is an ellipse?':earth?'Can a circle explain this satellite’s path?':'Could a perfect circle explain the path of Mars?';
    lessons[1].querySelector('.law-copy').textContent=earth?
      'A satellite follows an ellipse with Earth at one focus.':
      'A planet follows an ellipse with the Sun at one focus.';
    presets[1].textContent=earth?'Nearly circular':'Earth';
    const e=areaE;
    const base=earth?80000:1;
    const duration=Kepler.period(earth?8:1,earth)*.1;
    for(const [i,c] of ['.near','.far'].entries()){
      const m=i*Math.PI;
      const area=Kepler.area(e,base,m-.05*tau,m+.05*tau);
      lessons[2].querySelector(c+' span').textContent=index===2 && step===3?
        (earth?(area/1e6).toFixed(1)+' million km²':area.toFixed(4)+' AU²'):
        duration.toFixed(2)+(earth?' hours':' years');
    }
    lessons[2].querySelector('.law-copy').title='Equal times sweep equal areas around '+central+'.';
    pause.textContent=paused?'Resume':'Pause';
    if(index>=0) action().textContent=[
      ['Plot observations','Try a circle','Explore ellipses'],
      ['Reveal law','Next law'],
      ['Sweep near','Sweep far','Compare areas','Next law'],
      ['Start race','Reveal law','Race again']
    ][index][step];
  }
  function sync() {
    cancelAnimationFrame(frame);
    const previous=index;
    index=slides.indexOf(Reveal.getCurrentSlide());
    if(index<0 || document.hidden) return;
    const changed=previous!==index;
    if(changed || !lessons[index].contains(stage)) {
      lessons[index].append(stage);
      drag=null;
      if(index===2) areaE=eccentricity>=.15?eccentricity:.6;
      if(index===1 && previous!==2) currentE=eccentricity;
      if(index===0) currentE=.22;
      if(!reduced.matches) stage.animate([{opacity:.45},{opacity:1}],{duration:450});
    }
    const next=slides[index].querySelectorAll('.fragment.visible').length;
    // A presenter using only arrow keys should still demonstrate the stretch.
    if(index===1 && !explored) chooseE(next ? .6 : 0);
    if(changed || next!==step) {
      since=0;
      if(index===2) {sweep=0;paused=false;}
      if(index===3) raceTime=0;
    }
    step=next;
    updateText();
    last=0;
    frame=requestAnimationFrame(animate);
  }
  function go(fragment) {
    Reveal.slide(Reveal.getIndices().h,0,fragment);
  }
  mode.forEach((button,i)=>button.onclick=()=>{earth=Boolean(i);updateText();});
  function chooseE(value) {
    eccentricity=Number(value);
    ecc.value=eccentricity;
    document.querySelector('.ecc-label output').value=eccentricity.toFixed(3);
    presets.forEach((b,i)=>b.setAttribute('aria-pressed',String(eccentricity===[0,.017,.75][i])));
  }
  chooseE(0);
  ecc.oninput=()=>{explored=true;chooseE(ecc.value);};
  ecc.onkeydown=event=>event.stopPropagation();
  presets.forEach((b,i)=>b.onclick=()=>{explored=true;chooseE([0,.017,.75][i]);});
  pause.onclick=()=>{paused=!paused;updateText();};
  speed.onclick=()=>{
    multiplier=multiplier===1?2:multiplier===2 ? .5 : 1;
    speed.textContent=multiplier+'×';
  };
  vector.onclick=()=>{vectors=!vectors;vector.setAttribute('aria-pressed',String(vectors));};
  lessons.forEach((lesson,i)=>lesson.querySelector('.k-action').onclick=()=>{
    if(i===3 && step===2) go(0);
    else Reveal.next();
  });
  document.querySelector('#race-reset').onclick=()=>{sizes=[1,2,4];raceTime=0;go(-1);};
  function pointerRadius(event) {
    const rect=canvas.getBoundingClientRect();
    return Math.hypot(event.clientX-rect.left-rect.width/2,event.clientY-rect.top-rect.height/2)*700/rect.width/pixelUnit;
  }
  canvas.onpointerdown=event=>{
    if(index!==3) return;
    const r=pointerRadius(event);
    const distances=sizes.map(s=>Math.abs(r-s));
    const closest=Math.min(...distances);
    if(closest>.43) return;
    drag=distances.indexOf(closest);
    canvas.setPointerCapture(event.pointerId);
    raceTime=0;
    if(step) go(-1);
  };
  canvas.onpointermove=event=>{
    if(drag===null || !canvas.hasPointerCapture(event.pointerId)) return;
    const low=drag===0 ? .8 : sizes[drag-1]+.7;
    const high=drag===2?4.4:sizes[drag+1]-.7;
    sizes[drag]=Math.round(clamp(pointerRadius(event),low,high)*10)/10;
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  for(const event of ['ready','slidechanged','fragmentshown','fragmenthidden']) Reveal.on(event,sync);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  if(Reveal.isReady()) sync();
}
try {
  setupKepler();
} catch(error) {
  console.warn('Kepler demonstration unavailable',error);
}
