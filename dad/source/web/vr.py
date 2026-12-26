import sys,json,time,http.server,threading
from playwright.sync_api import sync_playwright
job,ch,out=sys.argv[1],sys.argv[2],sys.argv[3]
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory='dist',**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
DRV='''async([ch])=>{ // drives the emulated right hand
 const picks=ch.split(',').filter(Boolean),R=dev.controllers.right,sl=t=>new Promise(r=>setTimeout(r,t)),D=dad;
 const V=D.cam.position.constructor,Qn=D.cam.quaternion.constructor;
 const goW=(w,off=[0,0,0],q)=>{const p=D.rig.worldToLocal(new V(w.x+off[0],w.y+off[1],w.z+off[2]));R.position.set(p.x,p.y,p.z);const e=q||new Qn();R.quaternion.set(e.x,e.y,e.z,e.w)};
 const cur=()=>{const p=new V(R.position.x,R.position.y,R.position.z);return D.rig.localToWorld(p)};
 const move=async(w,ms=220)=>{const a=cur();for(let i=1;i<=6;i++){goW(a.clone().lerp(w,i/6));await sl(ms/6)}};
 const wp=(id,z)=>{const o=z?D.zones()[id].m:D.objs()[id].proxy;return o.getWorldPosition(new V())};
 let last='',stuck=0,t0=performance.now();
 while(performance.now()-t0<200000){const c=D.core;if(!c)return'no core';if(c.over)return JSON.stringify({trace:c.trace.join(' '),stars:c.stars()});
  const s=c.steps[c.i],a=s.a,k=s.n+a.k;if(k===last){if(++stuck>8)return'STUCK '+k+' '+c.trace.join(' ')}else{last=k;stuck=0}
  if(c.cook&&c.cook.t<c.cook.a.min+2){await sl(150);stuck=0;continue}
  if(a.k==='wait'){await sl(300);stuck=0;continue}
  if(a.k==='choose'){const n=picks.shift();let hit=null;D.renderer; const m=[];D.panelBtns().forEach(b=>{if(b.b.t===n)hit=b.m});const w=hit.getWorldPosition(new V()),q=new Qn(),h=D.cam.getWorldPosition(new V());const o=h.clone().lerp(w,.4);const L=new D.THREE.Matrix4().lookAt(o,w,new V(0,1,0));q.setFromRotationMatrix(L);const rq=D.rig.quaternion.clone().invert().multiply(q);goW(o,[0,0,0],rq);await sl(120);R.updateButtonValue('trigger',1);await sl(80);R.updateButtonValue('trigger',0);await sl(150);continue}
  await move(wp(a.o));await sl(60);R.updateButtonValue('squeeze',1);await sl(90);
  if(a.k==='place'){await sl(200);await move(wp(a.to,1),300);await sl(150)}
  else if(a.k==='pour'){await sl(150);await move(wp(a.to,1),250);const w=cur(),q=new Qn().setFromAxisAngle(new V(0,0,1),1.7);goW(w,[0,0,0],q);await sl(a.sec*1000/2.2+500)}
  else if(a.k==='turn'||a.k==='dial'){const w=cur();let left=a.k==='dial'?-(a.v-(D.objs()[a.o].val||0))*27/1.3:a.deg*a.dir/2.5+ a.dir*8;let ang=0,st=Math.sign(left)*12;while(Math.abs(ang)<Math.abs(left)){ang+=Math.abs(left-ang)<12?left-ang:st;goW(w,[0,0,0],new Qn().setFromAxisAngle(new V(0,0,1),ang*Math.PI/180));await sl(34)}}
  else if(a.k==='pump'){const w=cur();for(let i=0;i<a.n*4&&D.core.steps[D.core.i]===s;i++){for(let j=0;j<3;j++){goW(w,[0,(i%2?1-j/2:j/2)*.16,0]);await sl(34)}}}
  R.updateButtonValue('squeeze',0);await sl(130)}
 return'TIME '+D.core.trace.join(' ')}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
    g=b.new_page(viewport={'width':1100,'height':560}); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)))
    g.add_init_script(open('iwer.js').read()+';window.dev=new IW.XRDevice(IW.metaQuest2||IW.metaQuest3,{stereoEnabled:false});dev.installRuntime({forceInstall:true});dev.position.set(0,1.6,0);')
    g.goto(f'http://127.0.0.1:{srv.server_port}/?job={job}'); g.wait_for_timeout(1200); g.click('#vr'); g.wait_for_timeout(1500); g.evaluate('window.dadSpeed=2.2'); g.screenshot(path=out+'_a.png')
    print(g.evaluate(DRV,[ch])); g.wait_for_timeout(500); g.screenshot(path=out+'_z.png'); print('errors',errs[:4]); b.close()
