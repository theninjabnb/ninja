import * as T from 'three';
import {pol,bladePts,starPts,S,K,mat,cer,lac,metal,glass,G,P,box,ball,tor,lathe,arc,cyl,tube,poly,ext,half,seal,cyc,light,std,spectral,envelope,V,H} from './scenes.js';
const Y=()=>glass('#ffe135',2.6),I=()=>glass('#c4ebff',3.5),L=()=>glass('#eaff7a',3.2),C=()=>glass('#f4fbff',6);
// SETTLE: treemap of five proportional modules sharing one tray and one height
S.settle={w:1920,h:1100,cam:{fov:21,pos:[-5,13,16],at:[0,.1,.1]},f(s){s.add(cyc());std(s);
 const W=10,D=5.6,g=.14;s.add(P(box(W+.8,.36,D+.8,.1,cer()),0,.18,0));
 // areas proportional to 1600,1000,800,450,300 = 4150
 const a=[1600,1000,800,450,300],t=4150;const w1=W*a[0]/t;const R=W-w1;const d2=D*(a[1]+a[2])/(t-a[0]),w2=R*a[1]/(a[1]+a[2]);const d3=D-d2,w4=R*a[3]/(a[3]+a[4]);
 const rect=[[0,0,w1,D],[w1,0,w2,d2],[w1+w2,0,R-w2,d2],[w1,d2,w4,d3],[w1+w4,d2,R-w4,d3]],m=[lac(),cer(),I(),L(),mat(K.ink,.3)];
 rect.forEach(([x,z,w,d],i)=>{const h=1.05,cx=-W/2+x+w/2,cz=-D/2+z+d/2;s.add(P(box(w-g,h,d-g,.09,m[i]),cx,.36+h/2,cz));s.add(P(cyl(.2,.07,.03,metal('#fff0b0',.15)),cx-(w/2-.5),.36+h-.02,cz-(d/2-.5)))})}};
// OPEN: two connected reservoirs
S.open={w:1920,h:1100,cam:{fov:21.5,pos:[0,4.6,19],at:[0,2.15,0]},f(s){s.add(cyc());std(s);spectral(s,0,-3,.6);
 const tank=(x,mk)=>{s.add(P(cyl(2.15,.5,.12,cer()),x,0,0));s.add(P(tube(1.95,.07,3.4,C()),x,.5,0));s.add(P(tube(2.06,.22,.22,lac()),x,3.9,0));mk(x)};
 tank(-2.9,x=>{[[-.9,.5],[.15,.95],[1,.1],[-.35,-.75],[.75,-1]].forEach(([a,b],i)=>s.add(P(ball(.56,i%2?lac():cer()),x+a,1.07,b)));[[-.55,.1],[.55,.6],[.35,-.55]].forEach(([a,b],i)=>s.add(P(ball(.56,i==1?L():lac()),x+a,1.95,b)));s.add(P(ball(.56,cer()),x+.05,2.75,.1))});
 tank(2.9,x=>{[[-.85,.45,.2],[.35,.85,.7],[.95,-.4,.3],[-.35,-.9,1]].forEach(([a,b,r],i)=>s.add(P(box(.92,.92,.92,.12,i%2?cer():I()),x+a,.98,b,0,r)));[[-.35,.2,.5],[.65,.1,.15]].forEach(([a,b,r],i)=>s.add(P(box(.92,.92,.92,.12,i?L():cer()),x+a,1.92,b,0,r)));s.add(P(box(.92,.92,.92,.12,I()),x+.1,2.85,.15,0,.9))});
 for(const y of[1.25,3.15]){s.add(P(cyl(.24,2.1,.02,y<2?metal():Y()),-1.05,y,0,0,0,-H));for(const x of[-.82,.82])s.add(P(cyl(.36,.26,.05,metal('#efe3b0',.2)),x-.13,y,0,0,0,-H))}
 s.add(P(box(.7,.7,.7,.14,lac()),0,1.25,0));s.add(P(tor(.36,.07,metal()),0,1.25,.46))}};
// PRIVACY: same form, opaque and transparent
const ico=(r,d,m)=>{const g=new T.IcosahedronGeometry(r,d);return new T.Mesh(g,m)};
S.privacy={w:2200,h:950,cam:{fov:19,pos:[0,4.3,20],at:[0,2.05,0]},f(s){s.add(cyc());std(s);spectral(s,3.4,-2,.6);const fl=m=>{m.flatShading=true;return m};
 s.add(P(ico(2,0,fl(mat('#f9d71c',.35))),-3.3,1.98,0,.3,.35,.2));
 s.add(P(ico(2,0,fl(glass('#d4f0ff',3.5,.01,1.25))),3.3,1.98,0,.3,.35,.2));s.add(P(ico(.95,0,fl(lac())),3.3,1.98,0,.8,.1,.5));s.add(P(tor(1.22,.045,metal()),3.3,1.98,0,1.1,.3,0));s.add(P(tor(1.22,.045,metal('#f5dd86')),3.3,1.98,0,.2,1.0,0))}};
// FAIRNESS: the race as a staircase, then one level
S.fairness={w:2200,h:950,cam:{fov:19,pos:[-3,5.6,20],at:[0,1.75,0]},f(s){s.add(cyc());std(s);
 for(let i=0;i<5;i++){const h=.6+i*.78;s.add(P(box(.95,h,1.5,.05,mat(['#f9d71c','#efcb1c','#e4bd18','#d8ae16','#caa012'][i],.4)),-6+i*1.06,h/2,0));s.add(P(ball(.3,cer()),-6+i*1.06,h+.3,0))}
 for(let i=0;i<5;i++){s.add(P(box(.95,2.1,1.5,.05,cer()),1.75+i*1.06,1.05,0));s.add(P(ball(.3,lac()),1.75+i*1.06,2.52,0))}s.add(P(box(5.5,.12,1.9,.05,metal('#dcdad0',.25)),3.87,2.16,0))}};
// SECURITY: gyroscopic core in an inspectable glass cube
S.security={w:1500,h:1500,cam:{fov:22,pos:[-6,6,15],at:[0,2.35,0]},f(s){s.add(cyc('#c9f3d8'));std(s);s.add(P(box(4.6,.5,4.6,.12,cer()),0,.25,0));
 const t=.09,w=4,h=4;for(const[x,z,r]of[[0,w/2,0],[0,-w/2,0],[w/2,0,H],[-w/2,0,H]])s.add(P(box(w-.2,h,t,.03,C()),x,.5+h/2,z,0,r));
 for(const x of[-1,1])for(const z of[-1,1]){s.add(P(cyl(.11,h+.25,.04,metal()),x*w/2,.45,z*w/2));s.add(P(cyl(.24,.2,.05,lac()),x*w/2,h+.6,z*w/2))}
 const c=G(ball(.62,lac()),P(tor(1.0,.07,metal()),0,0,0,.4,.3,0),P(tor(1.28,.07,metal('#f1d77a',.18)),0,0,0,1.2,.5,0),P(tor(1.55,.07,metal()),0,0,0,.1,1.2,.3));s.add(P(c,0,2.6,0));s.add(P(cyl(.1,1.1,.03,metal()),0,.5,0));s.add(P(cyl(.5,.16,.05,mat(K.ink,.3)),0,.5,0))}};
// CLOSING: nested golden arches over graphite
S.closing={w:2400,h:1150,env:.22,exp:1.25,cam:{fov:25,pos:[-4.5,3,17],at:[-.6,2.6,0]},f(s){s.add(cyc('#20211d',-14,.85));light(s,7,9,-5,6,4,14,'#fff3cf',[3,2,0]);light(s,12,7,2,2,9,12,'#fff',[3,2,0]);light(s,-1,7,12,4,4,13,'#ffffff',[3,2,0]);light(s,9,1,-5,3,1.5,8,'#7fd4ff',[4,1,0]);
 const arch=(R,r,d,m)=>{const sh=new T.Shape();sh.moveTo(-R,0);sh.lineTo(-R,1.4);sh.absarc(0,1.4,R,Math.PI,0,true);sh.lineTo(R,0);sh.lineTo(r,0);sh.lineTo(r,1.4);sh.absarc(0,1.4,r,0,Math.PI,false);sh.lineTo(-r,0);sh.closePath();return ext(sh,d,m,.05)};
 const glow=(c,e)=>{const m=glass(c,3,.12);m.emissive=new T.Color('#f2b600');m.emissiveIntensity=e;return m};const g=G(P(arch(3.5,2.75,.9,glow('#ffdc2e',.2)),0,0,-1.3),P(arch(2.6,1.95,.9,glow('#ffe135',.3)),0,0,-.1),P(arch(1.8,1.2,.9,cer()),0,0,1.1),P(ball(.8,lac()),0,.8,1.9));s.add(P(g,3.6,0,0,0,-.5));
 s.add(P(ball(.45,cer()),-.7,.45,2.2))}};
// LAUNCHES empty state: plinths waiting for work
S.plinths={w:2200,h:900,cam:{fov:19,pos:[2,5,21],at:[0,1.45,0]},f(s){s.add(cyc('#eeeafd'));std(s);[[-5.4,1.2,0],[-2.8,2.2,-1.2],[-.1,1.5,.4],[2.6,2.7,-1],[5.3,1.0,.3]].forEach(([x,h,z])=>{s.add(P(box(1.9,h,1.9,.05,cer('#fbfaff')),x,h/2,z,0,.25));s.add(P(tor(.6,.025,mat('#b5a6e6',.4)),x,h+.02,z,H))})}};
// CREATE: a configurable instrument
S.configure={w:1200,h:1500,cam:{fov:21,pos:[-5,8,19],at:[0,2.6,0]},f(s){s.add(cyc('#e4f5ff'));std(s);const ms=[cer(),lac(),I(),cer(),L(),metal('#e6e3d8',.3)];let y=.0;[[2.3,.55],[2.1,.8],[1.9,.6],[1.7,.9],[1.5,.55],[1.25,.8]].forEach(([r,h],i)=>{const b=ext(poly([[-r,r],[r,r],[r,-r],[-r,-r]],.45),h,ms[i],.05);s.add(P(b,0,y+h/2,0,-H,0,i*.16));y+=h+.12})}};
// objects, transparent background
const ob=f=>({w:700,h:700,alpha:1,cam:{fov:20,pos:[-4.5,4,12],at:[0,0,0]},f(s){std(s);s.add(P(ball(.01,glass('#fff')),0,-40,0));f(s)}});
S['obj-seal']=ob(s=>s.add(P(seal(0,{A:mat('#f9d71c',.25),B:mat('#f8f7f0',.3),layers:3,d:1.3}),0,0,0,0,.1,0,1.45)));
S['obj-envelope']=ob(s=>s.add(P(envelope(0),0,0,0,0,-.05,0,1.15)));
S['obj-prism']=ob(s=>{[cer(),lac(),mat('#8fd6fa',.2,{clearcoat:1}),mat('#dcff3c',.25,{clearcoat:1})].forEach((m,i)=>s.add(P(ext(poly([[-1.4,1.4],[1.4,1.4],[1.4,-1.4],[-1.4,-1.4]],.4),.36,m,.05),0,-1.15+i*.75,0,-H,0,.2+i*.18)))});
S['obj-module']=ob(s=>{[[-.75,1.9,lac()],[.0,1.2,cer()],[.75,2.5,mat(K.ink,.3,{clearcoat:.6})]].forEach(([x,h,m])=>s.add(P(box(.66,h,1.7,.08,m),x,-1.3+h/2,0)));s.add(P(box(2.6,.22,2.1,.08,cer()),0,-1.42,0))});
S['obj-sphere']=ob(s=>{const g=G();for(let i=0;i<7;i++){const a=-1.2+i*.4,r=Math.cos(a)*1.65;g.add(P(cyl(r,.2,.07,i%2?cer():mat(['#b9a6ff','#f9d71c'][i%4/2|0]||'#f9d71c',.28,{clearcoat:.8})),0,Math.sin(a)*1.65-.1,0))}g.rotation.z=.35;s.add(g)});
S['obj-exchange']=ob(s=>{s.add(P(tor(1.0,.26,lac()),-.62,.1,0,0,.5,0));s.add(P(tor(1.0,.26,mat('#7ee0a8',.22,{clearcoat:.8})),.72,-.1,0,0,-.75,.2))});

// NINJA: four-blade star locked around a core
const INK=()=>mat('#191b16',.22,{clearcoat:1,clearcoatRoughness:.06});
function star(o,{A=INK(),B=glass('#ffe135',2.6),cap=lac(),hub=INK(),d=.5,core=true}={}){const g=G(),e=o+.16;
 for(let k=0;k<4;k++){const m=k%2?B:A,[dx,dy]=pol(90*k+13,1);const b=G(ext(poly(bladePts(k),.05),d,m,.04),P(ext(poly(bladePts(k),.05),.05,metal('#efe9d8',.2),.015),0,0,-d/2-.09));b.position.set(dx*e*.34,dy*e*.34,(k%2?-1:1)*o*.05);g.add(b)}
 const sq=(r,dd,m)=>ext(poly([0,1,2,3].map(k=>pol(90*k+13,r)),.05),dd,m,.03);
 if(core&&o){g.add(ball(.25,metal('#ffe9a0',.08)));g.add(P(tor(.34,.022,metal()),0,0,0,.5,.4,0));g.add(P(sq(.4,.1,hub),0,0,-.42))}
 if(!o)g.add(P(sq(.36,d*.8,hub),0,0,.02));
 const c=ext(poly([0,1,2,3].map(k=>pol(90*k,.2)),.03),.12,cap,.03);g.add(o?P(c,-.5,-.5,.75,.4,.5,.3):P(c,0,0,d*.4+.1));return g}
// The logo in depth: one pinwheel star with a diamond cut through its centre.
function star2(o,{face=INK(),body=lac(),gem=lac(),d=.8,core=true}={}){const g=G();
 const dia=r=>[0,1,2,3].map(k=>pol(90*k,r));
 const cut=()=>{const sh=poly(starPts(),.05),h=new T.Path(),p=dia(.22);h.moveTo(...p[0]);for(const q of[p[3],p[2],p[1]])h.lineTo(...q);h.closePath();sh.holes.push(h);return sh};
 const stack=(mk,z=0)=>G(P(ext(mk(),.14,face,.025),0,0,z+d/2-.07),P(ext(mk(),d-.2,body,.03),0,0,z-.065),P(ext(mk(),.05,metal('#efe9d8',.2),.015),0,0,z-d/2-.02));
 if(!o){g.add(stack(cut));if(gem)g.add(ext(poly(dia(.15),.03),d*.7,gem,.03))}
 else{for(let k=0;k<4;k++){const[dx,dy]=pol(90*k+13,1),b=stack(()=>poly(bladePts(k),.05));b.position.set(dx*.3,dy*.3,(k%2?-1:1)*.05);g.add(b)}
  if(core){g.add(ball(.25,metal('#ffe9a0',.08)));g.add(P(tor(.34,.022,metal()),0,0,0,.5,.4,0))}
  if(gem)g.add(P(ext(poly(dia(.15),.03),d*.7,gem,.03),-.62,.62,.3,.4,.5,.3))}
 return g}
const ninja=o=>s=>{s.add(cyc());std(s);spectral(s,2.6);s.add(P(star2(o),o?2.75:2.7,o?2.8:2.85,0,.05,.12,0,o?2.1:2.55))};
S['hero-sealed'].f=ninja(0);S['hero-open'].f=ninja(1);
S.closing.f=s=>{s.add(cyc('#20211d',-14,.85));light(s,7,9,-5,6,4,14,'#fff3cf',[3,2,0]);light(s,12,7,2,2,9,12,'#fff',[3,2,0]);light(s,-1,7,12,4,4,13,'#ffffff',[3,2,0]);light(s,9,1,-5,3,1.5,8,'#7fd4ff',[4,1,0]);
 const glow=(c,e)=>{const m=glass(c,3,.12);m.emissive=new T.Color('#f2b600');m.emissiveIntensity=e;return m};
 s.add(P(star2(0,{face:cer(),body:glow('#ffdc2e',.3),gem:lac(),d:.7}),3.9,2.95,-.4,0,-.1,.1,2.8));s.add(P(ball(.8,lac()),.4,.8,2.3));s.add(P(ball(.45,cer()),-1.5,.45,2.9))};
S['obj-star']=ob(s=>s.add(P(star2(0,{face:mat('#191b16',.3),body:mat('#f9d71c',.25,{clearcoat:.8}),gem:mat('#f9d71c',.25,{clearcoat:.8})}),0,0,0,0,.2,.08,1.6)));

// MENU: one image per link, on a transparent background so it sits on the menu's black.
const far=(c,k)=>({...c,pos:c.pos.map((v,i)=>c.at[i]+(v-c.at[i])*k)});
const mob=(f,cam,k=1.2)=>({w:1500,h:1200,alpha:1,cam:far(cam||{fov:20,pos:[-3.2,2.6,13.5],at:[0,0,0]},k),f(s){std(s);light(s,7,3,-6,4,4,9,'#ffd84a',[0,0,0]);light(s,-8,-2,4,3,3,3,'#9fdcff',[0,0,0]);s.add(P(ball(.01,glass('#fff')),0,-40,0));f(s)}});
const YS=o=>({face:lac(),body:mat('#f4f1e6',.3,{clearcoat:.5}),gem:mat('#191b16',.25,{clearcoat:1}),...o});
const DS=o=>({face:mat('#f4f1e6',.3,{clearcoat:.5}),body:mat('#3a3d35',.35),gem:lac(),...o});
// Explore: launches on show, one in the light
S['menu-explore']=mob(s=>{[[-2.75,.8,DS()],[0,1.05,YS()],[2.75,.8,DS()]].forEach(([x,k,o],i)=>{const h=i==1?.75:.45;s.add(P(cyl(1.02*k,h,.07,mat('#f4f1e6',.32,{clearcoat:.4})),x,-1.75,i==1?.3:-.5));s.add(P(tor(.8*k,.03,metal('#f6e29a',.2)),x,-1.75+h+.02,i==1?.3:-.5,H));s.add(P(star2(0,o),x,-1.75+h+1.12*k,i==1?.3:-.5,0,i==1?.15:-.2+i*.25,0,k*1.05))})});
// Create: a launch being put together
S['menu-create']=mob(s=>{s.add(P(star2(1,YS({gem:null})),0,.1,0,0,.25,.08,1.75));s.add(P(tor(2.55,.022,metal('#f6e29a',.2)),0,.1,-.5,0,.25,0));s.add(P(tor(1.55,.016,metal()),0,.1,-.3,0,.25,0))});
// How it works: the star in its four phases
S['menu-how']=mob(s=>{const xs=[-3.15,-1.05,1.05,3.15];s.add(P(box(8.4,.16,1.5,.07,mat('#f4f1e6',.32,{clearcoat:.4})),0,-1.25,0));
 [YS({gem:lac()}),YS({gem:null}),YS({gem:null,core:false}),YS({gem:null})].forEach((o,i)=>{s.add(P(cyl(.5,.12,.04,mat('#3a3d35',.35)),xs[i],-1.17,0));s.add(P(star2(i>1?1:0,o),xs[i],.05,0,0,.2,0,i>1?.78:.92))})},{fov:20,pos:[-2.2,2.2,14.5],at:[0,-.15,0]});
// Security: the star in a case you can see into
S['menu-security']=mob(s=>{const w=3.4,h=3.5,y=-1.7;s.add(P(box(w+.6,.4,w+.6,.1,mat('#f4f1e6',.32,{clearcoat:.4})),0,y,0));for(const[x,z,r]of[[0,w/2,0],[0,-w/2,0],[w/2,0,H],[-w/2,0,H]])s.add(P(box(w-.16,h,.07,.02,glass('#f4fbff',6)),x,y+.2+h/2,z,0,r));
 for(const x of[-1,1])for(const z of[-1,1]){s.add(P(cyl(.09,h+.15,.03,metal()),x*w/2,y+.2,z*w/2));s.add(P(cyl(.2,.16,.05,lac()),x*w/2,y+h+.33,z*w/2))}
 s.add(P(star2(0,YS()),0,.15,0,0,.35,.1,1.25));s.add(P(cyl(.07,.7,.02,metal()),0,y+.2,0))},{fov:21,pos:[-5.2,4.2,12.5],at:[0,-.05,0]});
// Verify: two results that have to balance
S['menu-verify']=mob(s=>{const m=()=>metal('#ece8da',.22);s.add(P(cyl(1.25,.3,.08,mat('#f4f1e6',.32,{clearcoat:.4})),0,-2.05,0));s.add(P(cyl(.11,3.5,.03,m()),0,-1.8,0));s.add(P(ball(.2,lac()),0,1.78,0));s.add(P(box(5.8,.13,.24,.05,m()),0,1.55,0));
 for(const x of[-2.7,2.7]){s.add(P(cyl(.028,1.55,.01,m()),x-.55,-.05,0,0,0,.12));s.add(P(cyl(.028,1.55,.01,m()),x+.55,-.05,0,0,0,-.12));s.add(P(cyl(1.05,.11,.04,mat('#f4f1e6',.32,{clearcoat:.4})),x,-.2,0));s.add(P(star2(0,YS({d:.6})),x,.62,0,0,.25,0,.68))}},{fov:20,pos:[-2.4,1.6,14],at:[0,-.1,0]});
// Portfolio: the commitments you hold
S['menu-portfolio']=mob(s=>{s.add(P(box(7.4,.5,2.7,.12,mat('#f4f1e6',.32,{clearcoat:.4})),0,-1.8,0));[[-2.25,.32,0,-.3],[0,0,1,.25],[2.25,-.32,2,-.3]].forEach(([x,r,k,z])=>s.add(P(envelope(k),x,.0,z,-.1,r,0,1.0)))},{fov:20,pos:[-3.4,3,13.5],at:[0,-.25,0]});
// Developers: the working parts, in brackets
S['menu-developers']=mob(s=>{const ch=[[.55,1.5],[.02,1.5],[-1.05,0],[.02,-1.5],[.55,-1.5],[-.52,0]];const br=()=>ext(poly(ch,.08),.6,mat('#f4f1e6',.3,{clearcoat:.5}),.04);
 s.add(P(br(),-2.9,0,0,0,.25,0));const r=br();r.scale.x=-1;s.add(P(r,2.9,0,0,0,.25,0));r.scale.x=-1;s.add(P(star2(0,YS()),0,0,0,0,.25,.0,1.35))});

{const D={fov:20,pos:[-3.2,2.6,13.5],at:[0,0,0]};const K={'menu-explore':1.32,'menu-create':1.16,'menu-how':1.47,'menu-security':1.12,'menu-verify':1.32,'menu-portfolio':1.27,'menu-developers':1.45};
 const base={'menu-how':{fov:20,pos:[-2.2,2.2,14.5],at:[0,-.15,0]},'menu-security':{fov:21,pos:[-5.2,4.2,12.5],at:[0,-.05,0]},'menu-verify':{fov:20,pos:[-2.4,1.6,14],at:[0,-.1,0]},'menu-portfolio':{fov:20,pos:[-3.4,3,13.5],at:[0,-.25,0]}};
 for(const n in K)S[n].cam=far(base[n]||D,K[n])}

// Docs: papers with the star as their seal
S['menu-docs']=mob(s=>{const paper=()=>mat('#f4f1e6',.4,{clearcoat:.3});[[-.55,.18,-.5,'#e6e2d2'],[.5,-.14,-.25,'#efecdf']].forEach(([x,r,z,c])=>s.add(P(box(3.5,4.6,.1,.06,mat(c,.45)),x,0,z,0,0,r)));
 const g=G(box(3.5,4.6,.12,.06,paper()));g.add(P(box(2.0,.3,.05,.03,lac()),-.45,1.62,.08));[1.0,.62,.24,-.14,-.52].forEach((y,i)=>g.add(P(box(i==4?1.5:2.7,.11,.04,.02,mat('#3a3d35',.5)),i==4?-.7:-.1,y,.075)));
 g.add(P(star2(0,YS({d:.34})),.82,-1.42,.3,0,0,.2,.62));s.add(P(g,0,0,.1,0,.3,-.03))},{fov:20,pos:[-3.2,2.2,13.5],at:[0,0,0]},1.28);
