// Reuse the opening atlas and particle pool. One transparent surface, below live type.
const strength = {'09':.28,'10':.52,'11':.34,'12':.31,'15':.24,'16':.29,'18':.76,'19':.86,'20':.64,'22':1};
const clamp = n => Math.max(0,Math.min(1,n));
export function outdoor(story,final,texture,pool) {
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.style.pointerEvents='none';
  canvas.dataset.snow='outdoor';
  const g=canvas.getContext('2d');
  const shots=story.s.filter(s=>strength[s.id]);
  let w,h,host,time=0,pending=0,last=-1,quiet=1,boxes=[];
  function hide() { canvas.hidden=true; pending=0; last=-1; }
  function layout(width,height) {
    w=width; h=height; hide();
    const el=final.s[0].el, origin=el.getBoundingClientRect();
    boxes=[...el.querySelectorAll('#t22,#b22,.who,.note')].map(node=>{
      const r=node.getBoundingClientRect();
      return [r.left-origin.left,r.top-origin.top,r.right-origin.left,r.bottom-origin.top];
    }).filter(b=>b[2]>b[0]);
  }
  function tick(dt) {
    const f=scrollY+h>final.top ? final : story;
    if (f.pos<0 || scrollY>=f.top+f.len+h || scrollY+h<=f.top ||
        (f===story && !shots.some(s=>s.vis && s.projection))) {
      if (!canvas.hidden) hide();
      return;
    }
    if (host!==f) {
      host=f;
      if (f===story) f.stage.append(canvas);
      else f.cv.after(canvas);
      hide();
    }
    pending+=Math.max(0,dt);
    const moved=last!==f.pos;
    if (!moved && pending<(w<700?.032:.015)) return;
    const step=Math.min(.065,pending); pending=0; time+=step;
    // The footage already has distant snow. Ease out extra flecks while scrubbing.
    quiet+=((moved && last>=0 ? 0 : 1)-quiet)*(1-Math.exp(-step*7));
    last=f.pos;
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    canvas.hidden=false;
    g.clearRect(0,0,w,h);
    const camera=f.cam(f.pos), scale=Math.min(1.25,Math.max(.68,h/1080));
    const wind=.36+.19*Math.sin(time*.85)+.1*Math.sin(time*1.9);
    const count=Math.min(800,Math.ceil(pool.length*.43));
    for (let i=0;i<count;i++) {
      const p=pool[i], wave=Math.sin(time*p.spin+p.phase);
      p.oy=((p.oy??p.y)+step*p.speed*.72*scale*(1+.1*wave)/(h+60))%1;
      p.ox=((p.ox??p.x)-step*p.speed*.72*scale*(wind+p.drift+.18*wave)/(w+60)+1)%1;
    }
    for (const s of f===final ? final.s : shots) {
      if (!s.vis || !s.projection) continue;
      const {x:left,y:top,w:width,h:height}=s.projection;
      const y0=s.T-camera, end=s.id==='22', windowShot=s.id==='19';
      const limit=Math.min(y0+s.H,top+height);
      const wall=left+.25*width, sill=top+.84*height;
      const fade=clamp(Math.min(h-y0,limit)/(h*.23))*(1-.7*s.dim);
      const gain=strength[s.id]*fade*(end?1:.18+.82*quiet);
      g.save(); g.beginPath(); g.rect(0,y0,w,limit-y0); g.clip();
      if (windowShot) {
        g.beginPath(); g.rect(0,y0,Math.max(0,wall),s.H);
        g.rect(0,sill,w,Math.max(0,limit-sill)); g.clip();
      }
      for (let i=0;i<count;i++) {
        const p=pool[i], x=p.ox*(w+60)-30, y=p.oy*(h+60)-30;
        if (y<y0-18 || y>limit+18) continue;
        let a=gain*p.opacity*(.84+.16*Math.cos(time*p.spin+p.phase));
        if (windowShot) a*=clamp(Math.max(wall-x,y-sill)/18);
        if (end) {
          // Keep the eyes, nose and melting droplet clear in the moving close-up.
          const r=Math.hypot(((x-left)/width-.715)/.23,((y-top)/height-.48)/.34);
          a*=p.near ? .17+.83*clamp((r-.65)*1.9) : clamp((r-1)*2.6);
          for (const [l,t,right,b] of boxes) a*=clamp((Math.max(l-x,x-right,t-y,y-b)-6)/32);
          a*=clamp((limit-y)/48);
        }
        if (a<.012) continue;
        const size=scale*p.size*(end?(p.depth>.88?2.1:1.24):windowShot?1.15:.95);
        const angle=.45*Math.sin(time*p.spin+p.phase), sn=Math.sin(angle)*size, cs=Math.cos(angle)*size;
        g.globalAlpha=a;
        g.setTransform(cs,sn,-sn,cs,x,y);
        g.drawImage(texture,p.tx,p.ty,24,24,-12,-12,24,24);
      }
      g.restore();
    }
  }
  return {hide,layout,tick};
}
