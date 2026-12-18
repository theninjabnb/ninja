import http from 'http';import fs from 'fs';
http.createServer((q,r)=>{if(q.method=='POST'&&/^\/save\/[\w-]+$/.test(q.url)){const b=[];q.on('data',d=>b.push(d)).on('end',()=>{fs.writeFileSync('out/'+q.url.slice(6)+'.png',Buffer.concat(b));r.end('ok')})}
else if(q.url.split("?")[0]=='/b.js'){r.setHeader('content-type','text/javascript');r.end(fs.readFileSync('b.js'))}else{r.setHeader('content-type','text/html');r.end('<!doctype html><body><script type=module src=/b.js></script>')}}).listen(4329,'127.0.0.1')
