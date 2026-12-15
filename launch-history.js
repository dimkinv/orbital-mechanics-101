function buildLaunchHistory() {
  // Worldwide totals from https://planet4589.org/space/stats/launches.html
  // Calendar year, orbital attempts (tab1a), reached orbit (tab1b).
  const launches=[
    [1996, 77, 73],
    [1997, 89, 86],
    [1998, 82, 77],
    [1999, 78, 73],
    [2000, 85, 83],
    [2001, 59, 59],
    [2002, 65, 62],
    [2003, 63, 62],
    [2004, 54, 53],
    [2005, 56, 52],
    [2006, 66, 63],
    [2007, 68, 65],
    [2008, 69, 67],
    [2009, 78, 75],
    [2010, 74, 70],
    [2011, 84, 80],
    [2012, 78, 75],
    [2013, 81, 78],
    [2014, 92, 90],
    [2015, 87, 84],
    [2016, 85, 83],
    [2017, 90, 86],
    [2018, 114, 112],
    [2019, 102, 97],
    [2020, 114, 105],
    [2021, 146, 136],
    [2022, 186, 180],
    [2023, 223, 212],
    [2024, 262, 257],
    [2025, 329, 321]
  ];
  const slide=document.querySelector('#launch-history');
  const graph=slide.querySelector('.history-graph');
  const title=slide.querySelector('.history-detail strong');
  const count=slide.querySelector('.history-detail div span');
  const reached=slide.querySelector('.history-reached');
  const missed=slide.querySelector('.history-missed');
  const last=launches.length-1;
  const max=350;
  const height=count=>100*count/max+'%';
  function add(parent,kind,text='') {
    const el=document.createElement('span');
    el.className=kind;
    el.textContent=text;
    parent.append(el);
    return el;
  }
  for(let n=0;n<=max;n+=50) {
    const tick=add(graph,'history-tick',n);
    tick.style.bottom=height(n);
  }
  const bars=launches.map(([year,attempts,orbital],i)=>{
    const column=add(graph,'history-column');
    column.style.setProperty('--delay',i*35+'ms');
    const bar=add(column,'history-bar');
    bar.style.height=height(attempts);
    add(bar,'in-orbit').style.height=100*orbital/attempts+'%';
    const total=add(column,'history-total',attempts);
    total.style.bottom=height(attempts);
    if(i===0 || year%5===0) add(column,'history-year',year);
    if(i===0 || year===2005 || year===2020 || i===last) column.classList.add('milestone');
    return column;
  });
  let active;
  function select(index) {
    index=Math.max(0,Math.min(last,index));
    if(index===active) return;
    bars[active]?.classList.remove('selected');
    active=index;
    bars[index].classList.add('selected');
    const [year,attempts,orbital]=launches[index];
    title.textContent=year;
    count.textContent=attempts+' attempts';
    reached.textContent=orbital+' reached orbit';
    missed.textContent=(attempts-orbital)+' fell short';
    graph.setAttribute('aria-valuenow',year);
    graph.setAttribute('aria-valuetext',[year,count.textContent,reached.textContent,missed.textContent].join(', '));
  }
  function point(event) {
    if(Reveal.isOverview()) return;
    const rect=graph.getBoundingClientRect();
    select(Math.floor((event.clientX-rect.left)/rect.width*bars.length));
  }
  graph.onpointerdown=event=>{
    if(Reveal.isOverview()) return;
    event.preventDefault();
    graph.setPointerCapture(event.pointerId);
    point(event);
  };
  graph.onpointermove=point;
  graph.onkeydown=event=>{
    const index={ArrowLeft:active-1,ArrowRight:active+1,ArrowUp:active+1,ArrowDown:active-1,Home:0,End:last}[event.key];
    if(index===undefined) return;
    event.preventDefault();
    event.stopPropagation();
    select(index);
  };
  Reveal.on('slidechanged',event=>{
    if(event.currentSlide===slide) select(last);
  });
  select(last);
}
buildLaunchHistory();
