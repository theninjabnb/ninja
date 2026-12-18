import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export const H=Math.PI/2;
const mat=(c,r=.35,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:r,...o});
const K={ivory:'#f8f7f0',yellow:'#f9d71c',lime:'#dcff3c',ice:'#9fdcff',mint:'#b5f2cb',lav:'#cfc2ff',ink:'#191b16'};
const cer=(c=K.ivory)=>mat(c,.32,{clearcoat:.5,clearcoatRoughness:.15});
const lac=(c=K.yellow)=>mat(c,.28,{clearcoat:.7,clearcoatRoughness:.08});
const metal=(c='#e9e6dc',r=.2)=>mat(c,r,{metalness:1});
const glass=(c,d=1.6,r=.02,ior=1.45)=>new T.MeshPhysicalMaterial({color:'#fff',roughness:r,transmission:1,ior,thickness:1,attenuationColor:new T.Color(c),attenuationDistance:d});
const G=(...a)=>{const g=new T.Group();a.forEach(o=>g.add(o));return g};
const P=(o,x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.setScalar(s);return o};
const box=(w,h,d,r,m)=>new T.Mesh(new RoundedBoxGeometry(w,h,d,6,Math.min(r,w/2.01,h/2.01,d/2.01)),m);
const ball=(r,m)=>new T.Mesh(new T.SphereGeometry(r,80,56),m);
const tor=(r,t,m,a=Math.PI*2)=>new T.Mesh(new T.TorusGeometry(r,t,24,120,a),m);
const V=(x,y)=>new T.Vector2(x,y);
const lathe=(p,m)=>new T.Mesh(new T.LatheGeometry(p.filter((q,i)=>!i||q.distanceTo(p[i-1])>1e-4),110),m);
const arc=(cx,cy,r,a,b,n=14)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return V(cx+r*Math.cos(t),cy+r*Math.sin(t))});
const cyl=(r,h,e,m)=>lathe([V(1e-4,0),...arc(r-e,e,e,-H,0),...arc(r-e,h-e,e,0,H),V(1e-4,h)],m);
const tube=(r,t,h,m)=>lathe([V(r-t,0),V(r,0),V(r,h),V(r-t,h),V(r-t,0)],m);
// rounded polygon
function poly(pts,r,holes=[]){const s=new T.Shape(),n=pts.length;pts.forEach((p,i)=>{const a=V(...pts[(i+n-1)%n]),b=V(...p),c=V(...pts[(i+1)%n]);const rr=Array.isArray(p[2])?p[2][0]:(p[2]??r);
 const u=a.clone().sub(b),v=c.clone().sub(b);const q=Math.min(rr,u.length()/2,v.length()/2);const s1=b.clone().add(u.setLength(q)),s2=b.clone().add(v.setLength(q));i?s.lineTo(s1.x,s1.y):s.moveTo(s1.x,s1.y);s.quadraticCurveTo(b.x,b.y,s2.x,s2.y)});s.closePath();
 holes.forEach(([x,y,R])=>{const h=new T.Path();h.absarc(x,y,R,0,Math.PI*2,true);s.holes.push(h)});return s}
const pol=(a,r)=>[r*Math.sin(a*Math.PI/180),r*Math.cos(a*Math.PI/180)];
const IN=.44;
const bladePts=k=>[[...pol(90*k,1),.03],[...pol(90*k+58,IN),.07],[...pol(90*k-32,IN),.07]];
const starPts=()=>[0,1,2,3].flatMap(k=>[[...pol(90*k,1),.03],[...pol(90*k+58,IN),.07]]);
const ext=(sh,d,m,b=.035)=>{const g=new T.ExtrudeGeometry(sh,{depth:d-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:5,curveSegments:28});g.translate(0,0,-d/2+b);return new T.Mesh(g,m)};
// S-seam halves; g = half channel width
const halfPts=g=>[[-1,1,.22],[1,1,.22],[1,.42+g,.06],[-.42+g,.42+g,.12],[-.42+g,0+g,.12],[.42-g,g*1,.12],[.42-g,-.42+g,.12],[-1,-.42+g,.06]].map(p=>p);
function half(d,m,g=.05,b){const p=[[-1,1,.22],[1,1,.22],[1,.4+g,.05],[-.4+g,.4+g,.1],[-.4+g,g,.1],[.4-g,g,.1]];
 // region A: top strip, left column, middle-lower tongue
 const a=[[-1,1,.24],[1,1,.24],[1,.4+g,.05],[-.4-g,.4+g,.1],[-.4-g,-g,.1],[.4-g,-g,.1],[.4-g,-.4+g,.1],[-1,-.4+g,.05]];return ext(poly(a,.1),d,m,b)}
export function seal(open,{A,B,core,layers=1,d=1.1,g=.045}={}){const o=G();for(const[sg,m]of[[1,A],[-1,B]]){const h=G();
  if(layers==1)h.add(half(d,m,g));else{h.add(P(half(d*.62,m,g),0,0,0));h.add(P(half(.1,sg>0?mat('#fbd90f',.3):metal(),g),0,0,d*.39));h.add(P(half(.1,metal(),g),0,0,-d*.39));h.add(P(half(.16,m,g),0,0,d*.55));h.add(P(half(.16,m,g),0,0,-d*.55))}
  if(sg<0)h.rotation.z=Math.PI;h.position.set(-sg*open*.5,sg*open*.3,sg*open*.1);o.add(h)}if(core)o.add(core);return o}
function cyc(c='#fbfbf8',back=-10,r=.8){const R=6,pts=[V(60,0),V(back+R,0)];for(let i=0;i<=24;i++){const a=-H-H*i/24;pts.push(V(back+R+R*Math.cos(a),R+R*Math.sin(a)))}pts.push(V(back,70));const pos=[],idx=[];pts.forEach((p,i)=>{pos.push(-90,p.y,p.x,90,p.y,p.x);if(i)idx.push(2*i-2,2*i-1,2*i,2*i-1,2*i+1,2*i)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return new T.Mesh(g,mat(c,r,{side:T.DoubleSide}))}
function light(s,x,y,z,w,h,i,c='#fff',t=[0,1.5,0]){const l=new T.RectAreaLight(c,i,w,h);l.position.set(x,y,z);l.lookAt(...t);s.add(l)}
const std=(s,k=1)=>{light(s,-9,12,8,6,6,11*k,'#ffffff');light(s,11,6,6,2.5,9,3*k,'#eef7ff')};
const spectral=(s,x=3,z=-3,k=1)=>{light(s,x+4,1.2,z,1,2.4,9*k,'#59d0ff',[x,0.2,0]);light(s,x+4.4,2.6,z+1.6,.8,1.6,8*k,'#b89bff',[x,0,1]);light(s,x-4,.9,z-.6,.8,1.6,7*k,'#d8ff3a',[x,0,0])};
const S={};
const chamber=o=>(s)=>{s.add(cyc());std(s);spectral(s,2.6);
 const inner=G(ball(.4,metal('#ffe9a0',.08)),P(tor(.56,.035,metal()),0,0,0,.5,.4,0));
 const c=seal(o,{A:glass('#ffe135',2.6),B:cer(),layers:3,d:1.5,core:inner});s.add(P(c,o?2.5:2.75,o?2.85:2.7,0,.12,-.5,.08,o?1.72:1.95))};
const hc={fov:24,pos:[-.4,3.5,17],at:[.35,2.45,0]};
S['hero-sealed']={w:2400,h:1400,cam:hc,f:chamber(0)};
S['hero-open']={w:2400,h:1400,cam:hc,f:chamber(1)};
// envelope: equal exterior, folded flap, engraved
function envelope(k,m=lac()){const g=G(box(2,2.9,.5,.09,m));const fl=ext(poly([[-.92,1.36],[.92,1.36],[0,.05]],.1),.12,m,.03);g.add(P(fl,0,0,.29));g.add(P(ext(poly(starPts(),.05),.1,mat('#191b16',.25,{clearcoat:1,clearcoatRoughness:.08}),.02),0,.42,.36,0,0,.3,.34));g.add(P(ext(poly([0,1,2,3].map(k=>pol(90*k,.2)),.03),.14,metal('#f6e29a',.18),.02),0,.42,.37,0,0,.3,.34));
 const ink=mat('#c79d00',.5);if(k%3==0)for(let i=0;i<4;i++)g.add(P(tor(.28+.17*i,.013,ink,Math.PI),0,-1.28,.252));if(k%3==1)for(let i=0;i<7;i++)g.add(P(box(1.5-.16*i,.026,.03,.01,ink),0,-1.25+i*.15,.25));if(k%3==2)for(let i=0;i<5;i++)for(let j=0;j<4;j++)g.add(P(cyl(.035,.02,.005,ink),-.6+i*.3,-1.2+j*.24,.245,H));return g}
S['commit']={w:1920,h:1100,cam:{fov:20.5,pos:[1,5.2,19],at:[0,1.95,0]},f(s){s.add(cyc());std(s);
 [[-4.7,-1.6,.5],[-2.55,.4,.5],[-.1,-1.7,.5],[2.0,.7,.5],[4.35,-1.2,.5]].forEach(([x,z,r],i)=>{s.add(P(box(2.4,.25+(i%2)*.5,1.5,.05,cer()),x,(.25+(i%2)*.5)/2,z,0,r));s.add(P(envelope(i),x,1.72+(i%2)*.5,z,0,r))})}};
S['reveal']={w:1920,h:1100,cam:{fov:23,pos:[-7.5,5,17],at:[0,2.35,0]},f(s){s.add(cyc());std(s);spectral(s,1,-3,.8);
 const sq=(r,h,m,d)=>ext(poly([[-r,r],[r,r],[r,-r],[-r,-r]],.36,h?[[0,0,h]]:[]),d,m,.03);
 const L=[[2.0,1.45,cer(),.2,-3.9],[1.9,1.1,glass('#c4ebff',3.2),.34,-2.5],[1.75,.8,glass('#eaff7a',2.6),.2,-1.25],[1.3,.95,metal(),.1,-.35],[1.75,.8,glass('#c4ebff',3.2),.2,1.2],[1.9,1.2,glass('#e0d6ff',3),.14,2.5],[2.0,1.5,cer(),.2,3.8]];
 const g=G();L.forEach(([r,h,m,d,x],i)=>g.add(P(sq(r,h,m,d),0,0,x,0,0,(i-3)*.09)));g.add(ball(.62,lac()));s.add(P(g,0,2.65,0,0,H*.44,0,.94))}};
export {pol,bladePts,starPts,S,K,mat,cer,lac,metal,glass,G,P,box,ball,tor,lathe,arc,cyl,tube,poly,ext,half,cyc,light,std,spectral,envelope,V};
