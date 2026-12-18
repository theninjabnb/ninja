const MARK=await (await fetch('/f/mark.json')).json();const f=new FontFace('IS','url(/f/is.woff2)',{weight:'400 700',stretch:'75% 100%'});await f.load();document.fonts.add(f);
const img=async n=>{const i=new Image();i.src='/f/final2/'+n+'.png';await i.decode();return i};
const save=async(c,n)=>{const b=await new Promise(r=>c.toBlob(r,'image/png'));await fetch('/save/'+n,{method:'POST',body:b})};
const mk=(w,h,bg)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);x.imageSmoothingQuality='high';return[c,x]};
const type=(x,s,size,X,Y,col,{lh=.95,w=600,st='semi-condensed',ls=-.034}={})=>{x.fillStyle=col;x.font=`${w} ${size}px IS`;x.fontStretch=st;x.letterSpacing=ls*size+'px';x.wordSpacing=.05*size+'px';x.textBaseline='alphabetic';s.split('\n').forEach((l,i)=>x.fillText(l,X,Y+i*size*lh))};
const cover=(x,i,W,H,fx=.5,fy=.5,z=1,dx=0,dy=0)=>{const s=Math.max(W/i.width,H/i.height)*z,w=i.width*s,h=i.height*s;x.drawImage(i,(W-w)*fx+dx,(H-h)*fy+dy,w,h)};
const fade=(x,W,H,c,a,b)=>{const g=x.createLinearGradient(W*a,0,W*b,0);g.addColorStop(0,c);g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,W,H)};
const cur=(x,X,Y,s,dark)=>{x.save();x.translate(X-s*.12,Y-s*.14);x.scale(s*1.28/100,s*1.28/100);x.fillStyle=dark?'#FCC80D':'#10110E';x.fill(new Path2D(MARK.black),'evenodd');x.fillStyle=dark?'#10110E':'#FCC80D';x.fill(new Path2D(MARK.yellow));x.restore()};
const brand=(x,X,Y,s,col,dark)=>{cur(x,X,Y,s,dark);type(x,'Ninja',s*.92,X+s*1.42,Y+s*.82,col,{ls:-.04})};
const I='#121410',C='#f3f1ea',W='#f8f7f0';
{const[c,x]=mk(1200,630,C);const i=await img('hero-sealed');const sc=630/i.height*.93;x.fillStyle='#eeeeea';x.fillRect(0,0,1200,630);x.drawImage(i,1200-i.width*sc+62,10,i.width*sc,i.height*sc);fade(x,1200,630,'#f0efeb',.3,.56);brand(x,64,56,46,I);type(x,'The first block\nshouldn’t decide\nwho wins.',80,62,288,I);type(x,'Hidden-bid token launches on BNB Chain',29,64,566,'#353831',{w:500,st:'normal',ls:-.01});await save(c,'og')}
window.state='done';await fetch('/save/zz-social',{method:'POST',body:'x'});
