import sys,json,time
from playwright.sync_api import sync_playwright
job,choices,out=sys.argv[1],sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2] else [],sys.argv[3] if len(sys.argv)>3 else 'o'
skipall='skip' in sys.argv
import http.server,threading,functools
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory='dist'); h.log_message=lambda *a:None
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory='dist',**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
    g=b.new_page(viewport={'width':960,'height':600}); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'favicon' not in m.text and '404' not in m.text else None)
    g.goto(f'http://127.0.0.1:{srv.server_port}/?job={job}'); g.wait_for_timeout(1500); g.evaluate('window.dadSpeed=2.2')
    J='''()=>{const c=dad.core;if(c.over)return{over:1,trace:c.trace.join(' '),stars:c.stars()};const s=c.steps[c.i];return{n:s.n,must:s.must,k:s.a.k,a:s.a,t:s.t,held:!!dad.held,cook:c.cook&&{t:c.cook.t,min:c.cook.a.min}}}'''
    at=lambda i,z=False:g.evaluate('([i,z])=>dad.at(i,z)',[i,z])
    shots={}; last=None; stuck=0; t0=time.time()
    while time.time()-t0<240:
        s=g.evaluate(J)
        if s.get('over'): print(json.dumps(s)); break
        key=(s['n'],s['k'])
        if key!=last: last=key; stuck=0; g.wait_for_timeout(450); g.screenshot(path=f'{out}_{s["n"]:02d}.png')
        else: stuck+=1
        if stuck>12: print('STUCK',s,at(s['a'].get('o','')) if 'o' in s['a'] else ''); break
        if s['cook'] and s['cook']['t']<s['cook']['min']+3: g.wait_for_timeout(300); stuck=0; continue
        k,a=s['k'],s['a']
        if skipall and not s['must']: g.click('#btns button.gold'); g.wait_for_timeout(200); continue
        if k=='wait': g.wait_for_timeout(500); stuck=0; continue
        if k=='choose':
            pick=choices.pop(0); g.click(f'#btns button:has-text("{pick}")'); g.wait_for_timeout(200); continue
        x,y,_=at(a['o']) ; 
        for _ in range(12):
            if 40<x<920 and 60<y<580: break
            g.wait_for_timeout(150); x,y,_=at(a['o'])
        g.wait_for_timeout(250); x,y,_=at(a['o'])
        if not(0<x<960 and 0<y<600): print('OFFSCREEN',s['n'],a['o'],x,y)
        g.mouse.move(x,y); g.wait_for_timeout(60)
        if k=='tap': g.mouse.click(x,y)
        elif k in('place','pour'):
            g.mouse.click(x,y); g.wait_for_timeout(700); zx,zy,_=at(a['to'],True)
            if not(0<zx<960 and 0<zy<600): print('ZONE OFF',s['n'],zx,zy)
            g.mouse.move(zx,zy); g.wait_for_timeout(250); g.mouse.down()
            if k=='pour': g.wait_for_timeout(int(a['sec']*1000/2.2)+900)
            g.mouse.up()
        elif k=='pump':
            for _ in range(a['n']): g.mouse.click(x,y); g.wait_for_timeout(50)
        elif k=='turn': g.mouse.down(); g.wait_for_timeout(int(a['deg']/240*1000/2.2)+700); g.mouse.up()
        elif k=='dial':
            v=g.evaluate('i=>dad.objs()[i].val||0',a['o']); d=(a['v']-v)*27/340*480; g.mouse.down(); 
            for q in range(1,6): g.mouse.move(x+d*q/5,y)
            g.mouse.up()
        g.wait_for_timeout(150)
    g.wait_for_timeout(600); g.screenshot(path=f'{out}_end.png'); print('errors',errs[:5]); b.close()
