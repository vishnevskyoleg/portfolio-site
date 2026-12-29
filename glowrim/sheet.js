
// клавиши: языковой набор, размер и сцена читаются из адреса, рамки грузятся по пробелу
const q=new URLSearchParams(location.search),L=(q.get('l')||'kk,fr,it,pl,pt-br,zh-hans,zh-hant').split(','),W=+q.get('w')||1440,H=+q.get('h')||900,N=+q.get('n')||3;
const P={1:'01:0.000',2:'06:0.900',3:'07:0.900',4:'22:1.000',5:'08:0.950',6:'04:0.900',7:'11:0.900',8:'12:0.900',9:'17:0.900',0:'bento',a:'09:0.900',b:'10:0.900',c:'18:0.900',d:'20:0.900',e:'14:0.900',f:'15:0.900',h:'16:0.900',i:'13:0.900',j:'05:0.900',k:'02:0.900',l:'03:0.900',m:'19:0.900'};
addEventListener('keydown',e=>{const h=P[e.key];if(!h)return;const k=(innerWidth-4*(N-1)-16)/N/W;g.innerHTML='';for(const l of L){const c=document.createElement('div');c.className='c';c.style.cssText=`width:${W*k}px;height:${H*k}px`;c.innerHTML=`<b>${l}</b><iframe width="${W}" height="${H}" style="transform:scale(${k})" src="./${l=='en'?'':l+'/'}?s=${h}${h=='bento'?'':'#'+h}"></iframe>`;g.append(c);
if(h=='bento'){const f=c.querySelector('iframe');f.onload=()=>setTimeout(()=>{const d=f.contentDocument,b=d.querySelector('#bento');f.contentWindow.scrollTo(0,b.getBoundingClientRect().top+f.contentWindow.scrollY+(+q.get('y')||0))},2500)}}});
