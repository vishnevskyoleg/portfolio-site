import { outdoor } from './outdoor.js?v=winter4';
// Alpha silhouettes sampled from the sky in clip 03 at 24 fps.
// Simulate in CSS pixels. The camera only moves the lighting and cut line.
export function snowfall(film, final, reduced) {
  const [city, house] = film.s;
  const texture = new Image();
  texture.src = new URL('../public/img/flakes3.png', import.meta.url);
  const layers = ['far','near'].map(name => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    canvas.dataset.snow = name;
    canvas.style.pointerEvents = 'none';
    if (name === 'far') film.cv.after(canvas);
    else film.stage.append(canvas);
    return canvas.getContext('2d');
  });
  const particles = [];
  const later = outdoor(film, final, texture, particles);
  const random = Math.random;
  function flake() {
    const depth = random(), near = depth > .56;
    const tile = Math.min(63, Math.floor(depth*48 + random()*16));
    return {
      x: random(), y: random(), depth, near, tx: (tile%8)*24, ty: (tile>>3)*24,
      speed: (62 + depth*177) * (.72 + random()*.56),
      phase: random()*6.283, spin: .7+random()*1.3,
      size: (.48 + depth*.62) * (.72 + random()*.57),
      opacity: (.26+random()*.44) * (near ? .94 : .88),
      drift: random()*.75-.375
    };
  }
  let w, h, boxes, lastCamera, time=0, pending=0, shown=false;
  function visible(on) {
    shown=on;
    for (const g of layers) g.canvas.hidden=!on;
  }
  function reset() {
    pending=0;
    lastCamera=null;
    visible(false);
    later.hide();
  }
  reduced.addEventListener('change',reset);
  document.addEventListener('visibilitychange',reset);
  function layout(width,height) {
    w=width; h=height;
    for (const g of layers) { g.canvas.width=w; g.canvas.height=h; }
    const count=Math.min(2300,Math.max(270,Math.round(w*h/910)));
    while (particles.length<count) particles.push(flake());
    particles.length=count;
    const origin=city.el.getBoundingClientRect();
    boxes=[...city.el.querySelectorAll('.sub,#b01,.note')].map(el=>{
      const b=el.getBoundingClientRect();
      return [b.left-origin.left,b.top-origin.top,b.right-origin.left,b.bottom-origin.top];
    });
    reset();
    later.layout(w,h);
  }
  function tick(dt) {
    if (document.hidden || reduced.matches || !texture.naturalWidth) return;
    const camera=film.cam(film.pos), bottom=house.T+house.H-camera;
    if (bottom<=0 || scrollY>film.top+film.len) {
      if (shown) reset();
      later.tick(dt);
      return;
    }
    if (!shown) later.hide();
    pending+=Math.max(0,dt);
    if (shown && camera===lastCamera && pending<(w<700?.032:.015)) return;
    if (!shown) visible(true);
    lastCamera=camera;
    const step=Math.min(.065,pending);
    pending=0; time+=step;
    const seam=house.T-camera, scale=Math.min(1.34,Math.max(.7,h/1080));
    const wind=.72+.21*Math.sin(time*1.48)+.16*Math.sin(time*.63);
    for (const g of layers) {
      g.clearRect(0,0,w,h);
      g.save(); g.beginPath(); g.rect(0,0,w,bottom); g.clip();
    }
    for (const p of particles) {
      const turn=p.phase+time*p.spin;
      const flutter=Math.sin(turn);
      const down=step*p.speed*scale*(1+.11*flutter);
      const gust=wind+.16*Math.sin(time*2.1+p.y*5)+.16*flutter+p.drift;
      p.y=(p.y+down/(h+48))%1;
      p.x=(p.x-down*gust/(w+48)+1)%1;
      const x=p.x*(w+48)-24, y=p.y*(h+48)-24;
      if (y>bottom+18) continue;
      let alpha=p.opacity*(.82+.18*Math.cos(turn*1.9));
      if (y<seam) {
        for (const [left,top,right,base] of boxes) {
          const d=Math.max(left-x,x-right,top-camera-y,y-base+camera);
          alpha*=Math.max(0,Math.min(1,(d-9)/42));
        }
        alpha*=1-city.dim;
      } else {
        const light=house.light;
        const glow=light ? Math.max(0,1-Math.hypot(x-light.x,y-light.y)/light.radius) : 0;
        alpha*=(1-house.dim)*(p.near ? .76-.47*glow : .64+.54*glow);
      }
      if (alpha<.01) continue;
      const g=layers[p.near?1:0];
      const size=scale*p.size*(1+.09*flutter);
      const angle=.47*flutter+.22*gust, s=Math.sin(angle)*size, c=Math.cos(angle)*size;
      g.globalAlpha=alpha;
      g.setTransform(c,s,-s,c,x,y);
      g.drawImage(texture,p.tx,p.ty,24,24,-12,-12,24,24);
    }
    for (const g of layers) g.restore();
  }
  return {layout,tick};
}
