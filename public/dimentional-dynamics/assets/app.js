'use strict';
const $ = s => document.querySelector(s);
const night = $('#theme');
function setTheme(dark) {
  document.documentElement.classList.toggle('dark',dark);
  night.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');
}
try {setTheme(localStorage.getItem('cosmos-mode')==='dark')} catch {}
night.onclick = () => {
  const dark=!document.documentElement.classList.contains('dark');
  setTheme(dark);
  try {localStorage.setItem('cosmos-mode',dark?'dark':'light')} catch {}
};
const filters = document.querySelectorAll('[data-filter]');
if(filters.length){
  const search=$('.tools input'),sort=$('.tools select'),grid=$('.grid');
  const cards=Array.from(grid.querySelectorAll('.card'));
  function refresh(){
    const cat=$('[data-filter][aria-pressed=true]').dataset.filter;
    const terms=search.value.trim().toLowerCase().split(/\s+/);
    let n=0;
    for(const card of cards){
      const title=card.textContent.toLowerCase();
      card.hidden=(cat!=='All' && card.dataset.cat!==cat) ||
        !terms.every(t=>title.includes(t));
      if(!card.hidden)n++;
    }
    $('#count').textContent=String(n).padStart(2,'0');
    $('#empty').hidden=n!==0;
  }
  filters.forEach(btn=>btn.onclick=()=>{
    filters.forEach(item=>item.setAttribute('aria-pressed',item===btn?'true':'false'));
    refresh();
  });
  search.oninput=refresh;
  sort.onchange=()=>{
    grid.append(...(sort.value==='desc' ? [...cards].reverse() : cards));
  };
  window.addEventListener('pageshow',()=>{sort.onchange();refresh()});
}

const id=Number(document.body.dataset.study);
const control=$('#control');
if(control){
  const svg=$('#plot');
  const data=JSON.parse(svg.dataset.values);
  const ns='http://www.w3.org/2000/svg';
  function node(name,attrs,content){
    const el=document.createElementNS(ns,name);
    for(const [key,v] of Object.entries(attrs))el.setAttribute(key,v);
    if(content!==undefined)el.textContent=content;
    svg.appendChild(el);
    return el;
  }
  function interp(x){
    const j=data.findIndex(pair=>pair[0]>=x);
    if(j===0)return data[0][1];
    if(j<0)return data[data.length-1][1];
    const [a,b]=data[j-1],[c,d]=data[j];
    return b+(d-b)*(x-a)/(c-a);
  }
  function update(){
    const v=Number(control.value);
    let low=0,high=1,xmin=0,xmax=1,ticks=[],marks=[],fx,spot,answer,base;
    let label=v.toFixed(id===6?4:2);
    switch(id){
      case 1:
        high=4;xmax=2;ticks=[0,.5,1,1.5,2];marks=[0,1,2,3,4];
        fx=t=>Math.exp(v*t);spot=2;base=1;
        answer='After 2 time units, separation is '+fx(2).toFixed(2)+'× its initial value.';
        break;
      case 2:
        high=170;xmin=1;xmax=4;ticks=[1,1.5,2,2.5,3,3.5,4];marks=[0,40,80,120,160];
        fx=interp;spot=v;
        answer='Fit penalty ≈ '+fx(v).toFixed(2)+' relative to the best free power.';
        break;
      case 3:
        ticks=[0,.25,.5,.75,1];marks=ticks;fx=x=>1-Math.exp(-v*x);spot=1;
        answer=(fx(1)>.9999995?'>99.9999':(100*fx(1)).toFixed(4))+'% active after one expansion time.';
        break;
      case 4:
        high=6;xmin=-.46;xmax=7.46;ticks=[0,1,2,3,4,5,6,7];marks=[0,2,4,6];fx=x=>data[x][1];
        label=v===0?'None':'z = '+data[v][0];spot=v;base=fx(0);
        answer='χ² improves by '+fx(v).toFixed(2)+(v===0?' with all data.':' without this group.');
        break;
      case 5:
        low=-1;high=.5;xmax=2.5;ticks=[0,.5,1,1.5,2,2.5];marks=[-1,-.5,0,.5];
        fx=x=>-1+1.5/(1+v*(1+x)**3);base=0;spot=0;
        answer='Today q = '+fx(0).toFixed(3)+'. Expansion is '+(v===.5?'coasting.':v>.5?'accelerating.':'decelerating.');
        break;
      case 6:
        high=8;xmax=.05;ticks=[0,.01,.02,.03,.04,.05];marks=[0,2,4,6,8];
        fx=interp;spot=v;base=2.71;
        answer='Fit penalty ≈ '+fx(v).toFixed(2)+' relative to zero response.';
        break;
    }
    $('#value').textContent=label;
    control.setAttribute('aria-valuetext',label);
    $('.answer').textContent=answer;
    svg.replaceChildren();
    const X=x=>39+339*(x-xmin)/(xmax-xmin),Y=y=>185-172*(y-low)/(high-low);
    for(const y of marks){
      node('line',{x1:39,x2:378,y1:Y(y),y2:Y(y),stroke:'var(--rule)'});
      node('text',{x:32,y:Y(y)+5,'text-anchor':'end'},y);
    }
    for(const x of ticks)node('text',{x:X(x),y:208,'text-anchor':'middle'},id===4?(x===0?'All':(Math.round(Number(data[x][0])*100)/100).toFixed(2)):x);
    if(base!=null)node('line',{x1:39,x2:378,y1:Y(base),y2:Y(base),stroke:'var(--muted)','stroke-dasharray':'4 4'});
    if(id!==4){
      const xs=[2,6].includes(id)?data.map(r=>r[0]):Array.from({length:141},(_,k)=>xmin+k*(xmax-xmin)/140);
      node('polyline',{points:xs.map(x=>X(x)+','+Y(fx(x))).join(' '),fill:'none',stroke:'var(--blue)','stroke-width':3.4,'stroke-linejoin':'round'});
    }else{
      ticks.forEach(x=>node('rect',{x:X(x)-12,y:Y(fx(x)),height:Y(0)-Y(fx(x)),width:24,rx:2,fill:x===spot?'var(--accent)':'var(--blue)'}));
    }
    node('circle',{cx:X(spot),cy:Y(fx(spot)),r:6.5,fill:'var(--accent)',stroke:'var(--panel)','stroke-width':2});
  }
  control.oninput=update;
  $('#reset').onclick=()=>{control.value=control.defaultValue;update()};
  update();
}
if($('dialog')){
  const dialog=$('dialog');
  document.querySelectorAll('article img').forEach(img=>{
    img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','Enlarge chart. '+img.alt);
    img.onclick=()=>{const big=$('dialog img');big.src=img.src;big.alt=img.alt;dialog.showModal()};
    img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}};
  });
  dialog.onclick=e=>{if(e.target===dialog || e.target.id==='close')dialog.close()};
}
