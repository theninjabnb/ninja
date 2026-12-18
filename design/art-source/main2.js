import * as T from 'three';import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { DenoiseMaterial, WebGLPathTracer, GradientEquirectTexture } from 'three-gpu-pathtracer';
import {S} from './scenes.js';import './scenes2.js';
const q=new URLSearchParams(location.search),k=+q.get('k')||.35,N=+q.get('n')||60,names=(q.get('s')||Object.keys(S).join()).split(',');
const sleep=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)});
for(const n of names){const d=S[n];try{const r=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(Math.round(d.w*k),Math.round(d.h*k));r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=d.exp||1.2;r.setClearColor(0,0);document.body.replaceChildren(r.domElement);
 const s=new T.Scene(),e=new GradientEquirectTexture();e.topColor.set('#fff');e.bottomColor.set('#e6e2d6');e.update();s.environment=e;s.environmentIntensity=d.env??.62;s.background=d.alpha?null:e;d.f(s);
 const c=new T.PerspectiveCamera(d.cam.fov,d.w/d.h,.1,300);c.position.set(...d.cam.pos);c.lookAt(...d.cam.at);c.updateMatrixWorld();s.updateMatrixWorld(true);
 const p=new WebGLPathTracer(r);p.bounces=9;p.transmissiveBounces=8;p.filterGlossyFactor=.6;p.renderScale=1;p.tiles.set(+q.get('t')||6,+q.get('t')||6);p.minSamples=1;p.fadeDuration=0;p.rasterizeScene=false;p.renderDelay=0;p.dynamicLowRes=false;p.setScene(s,c);
 while(p.samples<N){p.renderSample();window.state=n+' '+p.samples.toFixed(1);r.getContext().finish();await sleep()}
 const dm=new DenoiseMaterial({map:p.target.texture,sigma:2.5,threshold:.05,kSigma:1.2,blending:T.NoBlending});r.setRenderTarget(null);r.autoClear=true;r.clear();new FullScreenQuad(dm).render(r);
 const b=await new Promise(z=>r.domElement.toBlob(z,'image/png'));await fetch('/save/'+n,{method:'POST',body:b});r.dispose();r.forceContextLoss()}catch(e){console.error(n,e)}}
window.state='done';await fetch('/save/zz-done',{method:'POST',body:'x'});
