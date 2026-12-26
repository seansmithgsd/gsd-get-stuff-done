import json
from openpyxl import load_workbook
wb=load_workbook('/home/claude/sheet/now.xlsx')
def col(tab,c):
    w=wb[tab];o=[];r=4
    while w.cell(r,c).value:
        v=w.cell(r,c).value; must=v.startswith('MUST'); v=v.split(':',1)[1].strip()
        t,_,m=v.partition(' >> '); o.append((must,t,m)); r+=1
    return o
B='YourBrand'
def box(d,p=(0,0,0),c='#cccccc',m='plastic',r=None): x={'s':'box','d':list(d),'p':list(p),'c':c,'m':m}; return x|({'r':list(r)} if r else {})
def cyl(d,h,p=(0,0,0),c='#cccccc',m='plastic',r=None): x={'s':'cyl','d':[d,h],'p':list(p),'c':c,'m':m}; return x|({'r':list(r)} if r else {})
def ball(d,p=(0,0,0),c='#cccccc',m='plastic'): return {'s':'ball','d':list(d) if isinstance(d,tuple) else [d,d,d],'p':list(p),'c':c,'m':m}
def lab(w,h,p,c='#ffffff',bg=None,r=None,t=B): x={'s':'label','d':[w,h],'p':list(p),'c':c,'t':t}; return x|({'bg':bg} if bg else {})|({'r':list(r)} if r else {})
def ob(id,p,parts,name=None,parent=None,show=True,r=None):
    o={'id':id,'p':list(p),'parts':parts}
    if name:o['name']=name
    if parent:o['parent']=parent
    if not show:o['hide']=True
    if r:o['r']=list(r)
    return o
def zone(id,p,rad=.16,parent=None): z={'id':id,'p':list(p),'rad':rad}; return z|({'parent':parent} if parent else {})
S='#c9ccd1';W='#f4f1ea';WD='#a9743f';DK='#23262b'
# ---------------- KITCHEN
k_obj=[
 ob('room',(0,0,0),[box((5.2,.1,4),(0,-.05,.4),'#b98a5a','wood'),box((5.2,2.8,.1),(0,1.4,-1.3),'#dfe7e4'),box((.1,2.8,4),(-2.55,1.4,.4),'#d3dedb'),box((.1,2.8,4),(2.55,1.4,.4),'#d3dedb')]),
 ob('base',(0,0,0),[box((.75,.88,.6),(-.72,.44,-.92),W),box((.95,.88,.6),(.93,.44,-.92),W),box((.78,.05,.66),(-.72,.905,-.92),'#5b6068','stone'),box((.98,.05,.66),(.93,.905,-.92),'#5b6068','stone'),box((.02,.6,.02),(-.45,.5,-.6),S,'metal'),box((.02,.6,.02),(.55,.5,-.6),S,'metal'),box((2.6,.5,.02),(.1,1.17,-1.24),'#ffffff')]),
 ob('stove',(0,0,0),[box((.68,.9,.62),(0,.45,-.92),'#e9eaec','metal'),box((.56,.42,.02),(0,.42,-.6),DK,'glass'),box((.5,.03,.03),(0,.68,-.57),S,'metal'),box((.68,.02,.62),(0,.91,-.92),DK,'glass'),cyl(.24,.012,(0,.925,-.9),'#3a3d42','metal'),cyl(.16,.012,(-.2,.925,-1.08),'#3a3d42','metal'),cyl(.16,.012,(.2,.925,-1.08),'#3a3d42','metal'),lab(.2,.04,(0,.24,-.598),'#444444')]),
 ob('glow',(0,.932,-.9),[cyl(.2,.006,(0,0,0),'#ff5a1f','neon')],show=False),
 ob('knob',(.2,.8,-.6),[cyl(.075,.05,(0,0,0),DK,'plastic',(90,0,0)),box((.012,.05,.012),(0,.02,.026),'#ffffff')],'Burner knob'),
 ob('fridge',(-1.55,0,-.95),[box((.8,1.85,.04),(0,.925,-.33),'#d8dadd','metal'),box((.04,1.85,.66),(-.38,.925,0),'#d8dadd','metal'),box((.04,1.85,.66),(.38,.925,0),'#d8dadd','metal'),box((.8,.04,.66),(0,1.85,0),'#d8dadd','metal'),box((.8,.08,.66),(0,.04,0),'#d8dadd','metal'),box((.72,.02,.58),(0,.7,0),'#ffffff','glass'),box((.72,.02,.58),(0,1.05,0),'#ffffff','glass'),box((.72,.02,.58),(0,1.4,0),'#ffffff','glass'),box((.1,.26,.1),(-.22,1.19,0),'#ffffff'),lab(.09,.05,(-.22,1.2,.052),'#2563a8'),box((.16,.12,.2),(-.2,.77,0),'#d94f3d'),ball(.09,(.1,.76,0),'#5fa84a'),ball(.09,(.2,.76,.05),'#d8412f')]),
 ob('fridgeDoor',(-1.95,0,-.59),[box((.8,1.77,.05),(.4,.965,0),'#e3e5e8','metal'),box((.025,.5,.04),(.72,1.1,.045),S,'metal'),lab(.24,.06,(.4,1.6,.027),'#30343a')],'Fridge door'),
 ob('egg',(-1.45,1.105,-.72),[ball((.045,.06,.045),(0,0,0),'#f3dcc0')],'Egg'),
 ob('butter',(-1.62,1.445,-.75),[box((.13,.035,.035),(0,0,0),'#f7e08a'),lab(.1,.025,(0,0,.018),'#2563a8')],'Butter'),
 ob('cab',(.95,1.5,-1.08),[box((.8,.6,.02),(0,.3,-.14),W),box((.02,.6,.3),(-.39,.3,0),W),box((.02,.6,.3),(.39,.3,0),W),box((.8,.02,.3),(0,.6,0),W),box((.8,.02,.3),(0,0,0),W)]),
 ob('cabDoor',(1.34,1.5,-.925),[box((.8,.6,.02),(-.4,.3,0),'#ffffff'),box((.02,.12,.02),(-.74,.1,.02),S,'metal')],'Cabinet door'),
 ob('pan',(.95,1.52,-1.02),[cyl(.26,.012,(0,.01,0),'#2b2d31','metal'),cyl(.28,.03,(0,.028,0),'#33363b','metal'),cyl(.25,.032,(0,.031,0),'#1d1f22','metal'),box((.03,.018,.2),(0,.04,.23),DK),lab(.12,.018,(0,.0505,.23),'#ffffff',None,(-90,90,0))],'Pan'),
 ob('oil',(-.92,.93,-1.05),[cyl(.07,.2,(0,.1,0),'#e2b93b','glass'),cyl(.03,.06,(0,.23,0),'#2f7d3a'),lab(.06,.06,(0,.1,.037),'#1f5f2a','#ffffff')],'Cooking oil'),
 ob('fatButter',(0,.975,-.9),[box((.04,.02,.03),(0,0,0),'#f7e08a')],show=False),
 ob('fatPool',(0,.976,-.9),[cyl(.2,.004,(0,0,0),'#f0d25a','glass')],show=False),
 ob('rawWhite',(0,.98,-.9),[cyl(.17,.008,(0,0,0),'#e9eee6','glass')],show=False),
 ob('cookWhite',(0,.981,-.9),[cyl(.17,.01,(0,0,0),'#ffffff'),cyl(.09,.011,(.05,0,.04),'#ffffff')],show=False),
 ob('yolk',(0,.99,-.9),[ball((.055,.035,.055),(0,0,0),'#ffb31a')],show=False),
 ob('flipWhite',(0,.984,-.9),[cyl(.165,.014,(0,0,0),'#fff6df'),ball((.06,.02,.06),(0,.006,0),'#ffe9b0')],show=False),
 ob('shell',(-.62,.955,-.78),[ball((.045,.03,.045),(-.03,0,0),'#f3dcc0'),ball((.045,.03,.045),(.03,0,.01),'#f3dcc0')],'Egg shell',show=False),
 ob('spatula',(-.42,.94,-.75),[box((.02,.012,.22),(0,0,.06),DK),box((.08,.006,.09),(0,0,-.09),'#50545b','metal'),lab(.1,.014,(0,.0065,.06),'#ffffff',None,(-90,90,0))],'Spatula'),
 ob('plate',(.62,.935,-.8),[cyl(.25,.012,(0,.006,0),'#ffffff'),cyl(.17,.014,(0,.007,0),'#eef2f5')],'Plate'),
 ob('plateEgg',(.62,.955,-.8),[cyl(.16,.01,(0,0,0),'#ffffff'),ball((.055,.03,.055),(0,.008,0),'#ffb31a')],show=False),
 ob('plateFlip',(.62,.955,-.8),[cyl(.16,.014,(0,0,0),'#fff6df'),ball((.06,.02,.06),(0,.006,0),'#ffe9b0')],show=False),
 ob('trash',(1.62,0,-.55),[cyl(.3,.55,(0,.275,0),'#4b5058','metal'),cyl(.26,.02,(0,.545,0),'#17181a'),lab(.16,.04,(0,.38,.152),'#ffffff')]),
 ob('sink',(1.15,.93,-.95),[box((.4,.012,.34),(0,.004,0),S,'metal'),box((.34,.014,.28),(0,.006,0),'#8f959d','metal')]),
 ob('faucet',(1.15,.93,-1.16),[cyl(.03,.26,(0,.13,0),S,'metal'),box((.025,.025,.17),(0,.26,.08),S,'metal'),box((.09,.015,.02),(0,.04,.02),S,'metal')],'Faucet'),
 ob('water',(1.15,1.06,-1.0),[cyl(.018,.24,(0,0,0),'#9fd4f5','glass')],show=False),
 ob('smoke',(0,1.15,-.9),[ball(.14,(0,0,0),'#8a8a8a','glass'),ball(.18,(.06,.14,0),'#9a9a9a','glass'),ball(.22,(-.03,.3,0),'#aaaaaa','glass')],show=False),
]
k_zones=[zone('zCounter',(-.62,.96,-.78),.17),zone('zCounter2',(-.8,.96,-.75),.17),zone('zBurner',(0,.97,-.9),.2),zone('zPan',(0,1.02,-.9),.2),zone('zTrash',(1.62,.62,-.55),.24),zone('zPlate',(.62,1.0,-.8),.2)]
def tap(o):return{'k':'tap','o':o}
def place(o,to,back=False):return{'k':'place','o':o,'to':to}|({'back':True} if back else{})
def pour(o,to,sec=2):return{'k':'pour','o':o,'to':to,'sec':sec}
def dial(o,v,tol):return{'k':'dial','o':o,'v':v,'tol':tol,'max':10}
def turn(o,deg,dir=-1):return{'k':'turn','o':o,'deg':deg,'dir':dir}
def pump(o,n=6):return{'k':'pump','o':o,'n':n}
def wait(real,label):return{'k':'wait','real':real,'label':label}
def cook(a,b,early,late,look=None):return{'k':'cook','min':a,'max':b,'early':early,'late':late}
def choose(key,opts):return{'k':'choose','key':key,'opts':[{'id':i,'t':t} for i,t in opts]}
def rot(o,*r):return{'o':o,'r':list(r)}
def mv(o,*p):return{'o':o,'p':list(p)}
def sh(*o):return[{'o':x,'show':True}for x in o]
def hd(*o):return[{'o':x,'show':False}for x in o]
FL={'style':['easy','medium','hard']}
K={ # sheet row : list of (action, fx, say, extra)
1:[(tap('fridgeDoor'),[rot('fridgeDoor',0,-105,0)],"Open the fridge. And don't stand there with it open. We're not cooling the neighborhood.",{})],
2:[(place('egg','zCounter'),[],"Grab one egg and set it on the counter. Gently. It's an egg, not a baseball.",{})],
3:[(choose('fat',[('butter','Butter'),('oil','Oil')]),[],"Butter or oil? There's no wrong answer. It's butter, but there's no wrong answer.",{})],
4:[(place('butter','zCounter2'),[],"Good choice. Grab the butter while you're in there.",{'when':{'fat':['butter']}})],
5:[(tap('fridgeDoor'),[rot('fridgeDoor',0,0,0)],"Now close the fridge. I pay that bill.",{'missFx':[rot('fridgeDoor',0,0,0)|{'d':1.5}]})],
6:[(tap('cabDoor'),[rot('cabDoor',0,110,0)],"Open the cabinet. The pan's in there somewhere.",{})],
7:[(place('pan','zBurner'),[mv('pan',0,.932,-.9),{'o':'cabDoor','r':[0,0,0],'d':.6}],"Set the pan on the burner.",{})],
8:[(tap('pan'),[rot('pan',0,75,0)],"Turn the handle in so nobody bumps it.",{})],
9:[(place('butter','zPan',True),sh('fatButter'),"About a tablespoon of butter. The wrapper has lines on it. Somebody already did the math.",{'when':{'fat':['butter']}}),
   (pour('oil','zPan',2),sh('fatPool'),"About a tablespoon of oil. We're frying an egg, not a turkey.",{'when':{'fat':['oil']}})],
10:[(dial('knob',2.5,.5),sh('glow'),"Medium low. Put the knob around two and a half. Eggs don't like to be rushed, and neither do I.",{'highFx':sh('smoke'),'high':"Too hot. Good news, the smoke alarm works. Bring it back to two and a half.",'low':"A little more. We want about two and a half.",'okFx':hd('smoke')})],
11:[(wait(8,'Butter is melting'),hd('fatButter')+sh('fatPool'),"Now we wait for the butter to melt. Melted, not brown. It's called patience.",{'when':{'fat':['butter']},'missFx':hd('fatButter')+sh('fatPool')}),
    (wait(8,'Oil is warming'),[],"Let the oil warm up. When it shimmers and slides around easy, it's ready.",{'when':{'fat':['oil']}})],
12:[(place('egg','zPan'),hd('egg')+sh('rawWhite','yolk','shell'),"One good tap, then open it low, right over the pan.",{})],
13:[(place('shell','zTrash'),hd('shell'),"Shell goes in the trash. Not back in the carton. I know who does that.",{'missFx':hd('shell')})],
14:[(choose('style',[('sunny','Sunny side up'),('easy','Over easy'),('medium','Over medium'),('hard','Over hard')]),[],"So how are we cooking it?",{})],
15:[(cook(120,180,"Whites are still runny. Runny yolk is a choice. Runny white is a mistake.","Edges got crispy on you. Some people pay extra for that."),[{'o':'rawWhite','show':False,'d':20},{'o':'cookWhite','show':True,'d':20}],"Two to three minutes. Don't touch it. When the clear part turns white, it's set.",{})],
16:[(place('spatula','zPan',True),hd('rawWhite','cookWhite','yolk')+sh('flipWhite'),"Slide the spatula all the way under. Lift, and roll it over low.",{'when':FL})],
17:[(cook(20,30,"Pulled it early. That's softer than you ordered.","Went long. That's firmer than you ordered. Still breakfast."),[],"Over easy is quick. Twenty to thirty seconds.",{'when':{'style':['easy']}}),
    (cook(55,75,"Pulled it early. That's softer than you ordered.","Went long. That's firmer than you ordered. Still breakfast."),[],"Over medium, about one minute on this side.",{'when':{'style':['medium']}}),
    (cook(110,140,"Pulled it early. That's softer than you ordered.","Went long. Still breakfast."),[],"Over hard, about two minutes.",{'when':{'style':['hard']}})],
18:[(place('pan','zPlate',True),hd('rawWhite','cookWhite','yolk','fatPool')+sh('plateEgg'),"Pick up the pan and slide it onto the plate. Slide. Presentation matters.",{'when':{'style':['sunny']}}),
    (place('pan','zPlate',True),hd('flipWhite','fatPool')+sh('plateFlip'),"Pick up the pan and slide it onto the plate. Slide. Presentation matters.",{'when':FL})],
19:[(dial('knob',0,.35),hd('glow'),"Burner off. Before you eat, before you sit, before anything.",{'high':"Still on. All the way down."})],
20:[(tap('faucet'),sh('water')+[{'o':'water','show':False,'d':3}],"Wash your hands. You touched raw egg. Soap, too. I can tell.",{})],
}
# ---------------- GARAGE
R='#a3262a'
wheel=lambda x,z:[cyl(.64,.2,(x,.32,z),'#1b1c1e','plastic',(0,0,90)),cyl(.38,.21,(x,.32,z),S,'metal',(0,0,90)),lab(.2,.04,(x+(.106 if x>0 else -.106),.52,z),'#ffffff',None,(0,90 if x>0 else -90,0))]
g_obj=[
 ob('room',(0,0,0),[box((13,.1,11),(1,-.05,0),'#8d9093','stone'),box((13,3,.1),(1,1.5,-5.4),'#cfd3cf'),box((.1,3,11),(-5.4,1.5,0),'#cfd3cf'),box((.1,3,11),(5.6,1.5,0),'#c5cac5')]),
 ob('car',(0,0,0),[box((1.78,.5,4.3),(0,.62,0),R,'metal'),box((1.78,.12,1.1),(0,.93,1.55),R,'metal'),box((.1,.26,1.26),(-.84,.99,-1.46),R,'metal'),box((.1,.26,1.26),(.84,.99,-1.46),R,'metal'),box((1.58,.26,.08),(0,.99,-2.05),R,'metal'),box((1.58,.26,.06),(0,.99,-.92),R,'metal'),box((1.55,.05,1.75),(0,1.46,.2),R,'metal'),
   box((.06,.55,.06),(-.76,1.18,-.65),R,'metal',(-20,0,0)),box((.06,.55,.06),(.76,1.18,-.65),R,'metal',(-20,0,0)),box((.06,.55,.06),(-.76,1.18,1.05),R,'metal',(18,0,0)),box((.06,.55,.06),(.76,1.18,1.05),R,'metal',(18,0,0)),
   box((1.5,.12,.5),(0,.93,-.7),DK),box((.5,.5,.12),(-.38,1.1,.35),'#3c4048'),box((.5,.5,.12),(.38,1.1,.35),'#3c4048'),box((.3,.1,.03),(-.6,.66,-2.16),'#fff8dc','neon'),box((.3,.1,.03),(.6,.66,-2.16),'#fff8dc','neon'),box((.7,.16,.03),(0,.62,-2.16),DK),lab(.34,.08,(0,.62,-2.18),'#ffffff',None,(0,180,0)),lab(.5,.09,(0,.72,2.155),'#ffffff'),box((.3,.1,.03),(-.65,.72,2.15),'#c81e1e','neon'),box((.3,.1,.03),(.65,.72,2.15),'#c81e1e','neon'),
   box((1.5,.02,1.1),(0,.885,-1.5),'#2c2f34')]+wheel(-.8,-1.35)+wheel(.8,-1.35)+wheel(-.8,1.35)+wheel(.8,1.35)),
 ob('engine',(0,.9,-1.5),[box((.7,.1,.55),(0,.05,0),'#5a6068','metal'),box((.5,.04,.35),(0,.115,0),DK),lab(.3,.06,(0,.137,0),'#ffffff',None,(-90,180,0)),box((.24,.14,.18),(.55,.07,.2),'#1f2226'),lab(.18,.05,(.55,.08,.108),'#ffffff'),cyl(.12,.13,(-.6,.065,.15),'#e8ecef','glass')],parent='car'),
 ob('hood',(0,1.145,-.9),[box((1.6,.04,1.18),(0,0,-.59),R,'metal'),lab(.26,.06,(0,-.022,-.6),'#333333',None,(90,180,0))],'Hood','car'),
 ob('hoodProp',(-.72,1.1,-1.95),[cyl(.018,.95,(.475,0,0),S,'metal',(0,0,90)),ball(.035,(.95,0,0),'#e0b400')],'Hood prop','car'),
 ob('dipstick',(.27,1.03,-1.62),[cyl(.008,.24,(0,-.06,0),S,'metal'),cyl(.05,.012,(0,.06,0),'#ffd400','plastic',(90,0,0))],'Dipstick','car'),
 ob('oilCap',(-.12,1.055,-1.6),[cyl(.085,.035,(0,0,0),'#111214'),box((.07,.02,.015),(0,.022,0),'#ffcc00')],'Oil cap','car'),
 ob('funnelIn',(-.12,1.13,-1.6),[cyl(.03,.1,(0,-.03,0),'#e0672a'),cyl(.15,.05,(0,.04,0),'#e0672a')],None,'car',False),
 ob('spill',(-.02,1.037,-1.72),[cyl(.1,.004,(0,0,0),'#5b3a12','glass')],'Spilled oil','car',False),
 ob('key',(-.66,1.0,-.42),[cyl(.06,.02,(0,0,0),S,'metal',(90,0,0)),box((.02,.05,.02),(0,0,.02),'#ffcc00')],'Ignition key','car'),
 ob('brake',(-.3,.95,-.1),[box((.04,.04,.24),(0,.02,0),'#4c515a'),cyl(.03,.03,(0,.02,-.13),'#d23b2f','plastic',(90,0,0))],'Emergency brake','car'),
 ob('resetBtn',(-.35,1.01,-.44),[box((.1,.05,.02),(0,0,0),'#2f6fd0'),lab(.09,.03,(0,0,.011),'#ffffff',None,None,'OIL RESET')],'Oil reset button','car'),
 ob('trunkLid',(0,1.0,1.15),[box((1.5,.04,.95),(0,0,.48),R,'metal')],'Trunk lid','car'),
 ob('trunkFloor',(0,0,0),[box((1.4,.02,.8),(0,.995,1.68),'#2a2c30')],None,'car'),
 ob('tJack',(-.4,1.05,1.8),[box((.3,.08,.12),(0,0,0),'#d9a51d','metal'),lab(.16,.04,(0,0,.062),'#111111')],'Scissor jack','car'),
 ob('tStands',(.05,1.08,1.75),[box((.22,.14,.18),(0,0,0),'#c23b22','metal'),cyl(.04,.2,(0,.1,0),S,'metal'),lab(.14,.04,(0,0,.092),'#ffffff')],'Jack stands','car'),
 ob('tChocks',(.45,1.05,1.8),[box((.2,.09,.12),(0,0,0),'#f28c1c'),lab(.14,.04,(0,0,.062),'#111111')],'Wheel chocks','car'),
 ob('chock',(-1.35,.06,1.9),[box((.12,.12,.2),(0,0,0),'#f28c1c'),lab(.1,.04,(-.062,0,0),'#111111',None,(0,-90,0))],'Wheel chock',show=False),
 ob('chockB',(.85,.06,1.8),[box((.12,.12,.2),(0,0,0),'#f28c1c')],show=False),
 ob('jackL',(-.85,0,-.7),[box((.14,.03,.3),(0,.015,0),'#d9a51d','metal'),box((.05,.24,.05),(0,.15,0),'#d9a51d','metal',(35,0,0)),box((.05,.24,.05),(0,.15,0),'#d9a51d','metal',(-35,0,0)),box((.02,.02,.3),(-.12,.17,.16),S,'metal'),ball(.05,(-.12,.17,.33),DK)],'Jack handle',show=False),
 ob('jackR',(.85,0,-.7),[box((.14,.03,.3),(0,.015,0),'#d9a51d','metal'),box((.05,.24,.05),(0,.15,0),'#d9a51d','metal',(35,0,0)),box((.05,.24,.05),(0,.15,0),'#d9a51d','metal',(-35,0,0)),box((.02,.02,.3),(.12,.17,.16),S,'metal'),ball(.05,(.12,.17,.33),DK)],'Jack handle',show=False),
]
def stand(id,x,z): return ob(id,(x,0,z),[box((.26,.03,.26),(0,.015,0),'#c23b22','metal'),cyl(.09,.26,(0,.15,0),'#c23b22','metal'),cyl(.04,.12,(0,.33,0),S,'metal'),lab(.08,.03,(0,.16,.047),'#ffffff')],'Jack stand',show=False)
def bi(id,z,parts,name): return ob(id,(4.55,.93,z),parts,name,r=(0,-90,0))
g_obj+=[stand('standL',-1.35,-.35),stand('standR',1.35,-.35),
 ob('bumper',(.93,.72,-1.75),[box((.05,.12,.3),(0,0,0),'#e8e8e8')],'Car body (push it)','car'),
 ob('creeper',(.95,.06,-2.75),[box((.5,.04,.9),(0,.03,0),'#2563a8'),box((.4,.06,.18),(0,.07,.32),DK),lab(.3,.08,(0,.052,-.1),'#ffffff',None,(-90,180,0))],'Creeper (crawl under)'),
 ob('bench',(4.75,0,0),[box((.7,.06,3.4),(0,.88,0),WD,'wood'),box((.08,.86,.08),(-.28,.43,-1.6),WD,'wood'),box((.08,.86,.08),(-.28,.43,1.6),WD,'wood'),box((.6,.5,1.0),(.02,.6,.9),'#b3252c','metal'),box((.05,1.0,3.4),(.4,1.75,0),'#5d6670')]),
 ob('benchSign',(5.1,2.05,0),[lab(1.2,.2,(0,0,0),'#ffffff',None,(0,-90,0))]),
 bi('bPan',-1.35,[cyl(.42,.1,(0,.05,0),'#30343a'),lab(.2,.04,(0,.05,.212),'#ffffff')],'Drain pan'),
 bi('bFwrench',-.95,[cyl(.12,.03,(0,.02,0),S,'metal'),box((.03,.02,.24),(0,.02,.12),'#c23b22')],'Oil filter wrench'),
 bi('bSocket',-.68,[box((.03,.025,.28),(0,.02,0),S,'metal'),cyl(.04,.06,(0,.03,-.13),S,'metal')],'Socket wrench'),
 bi('bGloves',-.42,[box((.12,.04,.2),(0,.02,0),'#2f6fd0'),lab(.1,.03,(0,.041,0),'#ffffff',None,(-90,0,0))],'Gloves'),
 bi('bRag',-.15,[cyl(.12,.26,(0,.13,0),'#ffffff'),lab(.1,.05,(0,.13,.062),'#c0392b')],'Paper towels'),
 bi('bFilter',.12,[cyl(.1,.13,(0,.065,0),'#f28c1c','metal'),lab(.08,.04,(0,.065,.052),'#ffffff')],'New oil filter'),
 bi('bOil',.42,[box((.2,.28,.12),(0,.14,0),'#1c4f9c'),cyl(.05,.05,(.05,.3,0),'#ffcc00'),lab(.16,.08,(0,.13,.062),'#ffffff')],'New motor oil'),
 bi('bWasher',.7,[cyl(.05,.01,(0,.01,0),'#c98a4b','metal'),box((.1,.004,.1),(0,.002,0),'#ffffff')],'Crush washer'),
 bi('bFunnel',.95,[cyl(.16,.05,(0,.12,0),'#e0672a'),cyl(.04,.1,(0,.05,0),'#e0672a')],'Funnel'),
 bi('bManual',1.25,[box((.2,.03,.26),(0,.015,0),'#1f2937'),lab(.18,.05,(0,.031,0),'#ffffff',None,(-90,0,0),"OWNER'S MANUAL")],"Owner's manual"),
 # under-car view, raised so nobody lies on their own floor
 ob('uRoom',(0,0,20),[box((6,.1,6),(0,-.05,0),'#6f7275','stone'),box((2.6,.08,4.2),(0,2.25,0),'#2a2c30','metal'),box((.1,.12,4.2),(-.9,2.15,0),'#1f2124','metal'),box((.1,.12,4.2),(.9,2.15,0),'#1f2124','metal'),box((.9,.32,.8),(0,1.98,-.75),'#5a6068','metal'),box((.7,.12,.6),(0,1.78,-.75),'#474c53','metal'),cyl(.09,.6,(.55,2.1,.5),'#8c6d4f','metal',(90,0,0)),box((6,3,.1),(0,1.5,-3),'#b9beb9'),box((.1,3,6),(-3,1.5,0),'#b9beb9'),box((.1,3,6),(3,1.5,0),'#b9beb9'),cyl(.11,.04,(.3,1.71,-.6),S,'metal')]),
 ob('plug',(-.15,1.66,19.48),[cyl(.05,.05,(0,0,0),S,'metal',(70,0,0)),cyl(.03,.03,(0,-.01,.03),'#caa45a','metal',(70,0,0))],'Drain plug'),
 ob('stream',(-.15,1.38,19.55),[cyl(.025,.5,(0,0,0),'#4a2c0a','glass')],show=False),
 ob('drainPan',(-.75,.95,19.6),[cyl(.46,.1,(0,0,0),'#30343a'),lab(.2,.04,(0,0,.232),'#ffffff')],'Drain pan'),
 ob('panStand',(0,0,19.5),[box((1.5,.03,.6),(0,.86,0),'#565b62','metal'),box((.04,.86,.5),(-.7,.43,0),'#565b62','metal'),box((.04,.86,.5),(.7,.43,0),'#565b62','metal')]),
 ob('uGloves',(.62,.9,19.72),[box((.12,.04,.18),(0,0,0),'#2f6fd0'),lab(.1,.03,(0,.021,0),'#ffffff',None,(-90,0,0))],'Gloves'),
 ob('tray',(-.3,.89,19.74),[cyl(.14,.02,(0,0,0),'#c9ccd1','metal')]),
 ob('uWasher',(-.12,.89,19.75),[cyl(.05,.012,(0,0,0),'#c98a4b','metal')],'New crush washer'),
 ob('filterOld',(.3,1.6,19.4),[cyl(.1,.17,(0,0,0),'#e9e9e9','metal'),lab(.08,.05,(0,0,.052),'#333333')],'Old oil filter'),
 ob('oldRing',(.3,1.68,19.4),[cyl(.095,.012,(0,0,0),'#111111')],'Old rubber ring',show=False),
 ob('rag',(.42,.93,19.74),[box((.14,.05,.12),(0,0,0),'#f3f4f6')],'Shop rag'),
 ob('oilCup',(.24,.92,19.74),[cyl(.08,.07,(0,0,0),'#1c4f9c'),cyl(.07,.01,(0,.034,0),'#d9a53a','glass')],'Clean new oil'),
 ob('filterNew',(.05,.95,19.72),[cyl(.1,.15,(0,0,0),'#f28c1c','metal'),lab(.08,.05,(0,0,.052),'#ffffff')],'New oil filter'),
 ob('exit',(1.1,1.45,19.2),[box((.4,.2,.03),(0,0,0),'#1f7a3a'),lab(.36,.1,(0,0,.017),'#ffffff',None,None,'CRAWL OUT')],'Crawl out'),
 ob('jug',(.55,1.0,-2.62),[box((.2,.28,.12),(0,.14,0),'#1c4f9c'),cyl(.05,.05,(.05,.3,0),'#ffcc00'),lab(.16,.08,(0,.13,-.062),'#ffffff',None,(0,180,0))],'New motor oil',show=False),
 ob('cart',(.62,0,-2.62),[box((.6,.04,.36),(0,.98,0),'#b3252c','metal'),box((.04,.98,.04),(-.27,.49,0),'#777777','metal'),box((.04,.98,.04),(.27,.49,0),'#777777','metal')]),
 ob('hFunnel',(.78,1.04,-2.6),[cyl(.15,.05,(0,.07,0),'#e0672a'),cyl(.03,.1,(0,0,0),'#e0672a')],'Funnel',show=False),
 ob('hRag',(.4,1.03,-2.56),[box((.12,.05,.1),(0,0,0),'#f3f4f6')],'Shop rag'),
 ob('oldOil',(-1.05,.15,3.15),[box((.24,.3,.16),(0,0,0),'#444a52'),lab(.2,.06,(0,0,.082),'#ffffff',None,None,'USED OIL')],'Used oil',show=False),
]
g_zones=[zone('zTire',(-.85,.1,1.8),.3),zone('zStandL',(-.85,.2,-.4),.3),zone('zStandR',(.85,.2,-.4),.3),zone('zEdge',(.45,1.15,-2.05),.22,'car'),zone('zUnderPlug',(-.15,.95,19.5),.26),zone('zTray',(-.3,.93,19.74),.16),zone('zPlug',(-.15,1.66,19.48),.18),zone('zUnderFilter',(.3,.95,19.4),.26),zone('zFilter',(.3,1.6,19.4),.2),zone('zFill',(-.12,1.15,-1.6),.2,'car'),zone('zDip',(.27,1.05,-1.62),.2,'car'),zone('zTrunk',(0,1.15,1.75),.35,'car')]
JU={'o':'car','r':[0,0,-1.6],'p':[0,.07,0]}
JB={'o':'car','r':[2.2,0,0],'p':[0,.09,0]}
G={
1:('driver',tap('key'),[rot('key',0,0,-60)],"Turn the car off. Step one of everything.",{}),
2:('driver',wait(6,'Engine is cooling down'),[],"Let it cool down. Hot oil burns, and I'm not driving you to the hospital.",{}),
3:('driver',tap('brake'),[rot('brake',35,0,0)],"Automatic goes in park. A stick goes in first gear. Emergency brake on for both. Pull it.",{}),
4:('trunk',tap('trunkLid'),[rot('trunkLid',-75,0,0)],"Open the trunk.",{}),
5:('trunk',tap('tJack'),hd('tJack'),"Find the scissor jack. It's under everything else back here.",{}),
6:('trunk',tap('tStands'),hd('tStands'),"Now the jack stands. The jack lifts. The stands hold.",{}),
7:('trunk',tap('tChocks'),hd('tChocks')+sh('chock'),"Grab the chocks. A block of wood works too.",{}),
8:('rear',place('chock','zTire'),[mv('chock',-.85,.06,1.8)]+sh('chockB'),"Chock both back tires so she doesn't roll.",{'needs':7}),
9:('left',pump('jackL',6),[JU],"Crank the jack up. Keep going until there's room for the stand.",{'pre':sh('jackL')}),
10:('left',place('standL','zStandL'),[mv('standL',-.85,0,-.4)]+hd('jackL'),"Slide the stand in next to the jack, then let the car down on it.",{'pre':sh('standL')}),
11:('right',pump('jackR',6),[JB],"Same thing on this side.",{'pre':sh('jackR')}),
12:('right',place('standR','zStandR'),[mv('standR',.85,0,-.4)]+hd('jackR'),"Second stand. Car sits on the stands, not on the jack.",{'pre':sh('standR')}),
13:('right',pump('bumper',5),[],"Shake test. Push on her. If she moves, we start over. Nobody goes under until she passes.",{}),
14:('hood',tap('hood'),[{'o':'hood','r':[62,0,0]}],"Pop the hood. Bonnet, if you're fancy.",{}),
15:('hood',tap('hoodProp'),[rot('hoodProp',0,0,55)],"Set the prop. Make sure it holds. Ask me how I know.",{'missFx':[rot('hood',0,0,0),{'o':'hood','r':[62,0,0],'d':1.4},{'o':'hoodProp','r':[0,0,55],'d':1.4}],'bonk':True}),
16:('hood',tap('dipstick'),hd('dipstick'),"Pull the dipstick and wipe it off.",{'missFx':hd('dipstick')}),
17:('hood',turn('oilCap',360,1),[mv('oilCap',-.12,1.26,-1.7)],"Oil cap. Lefty loosey.",{}),
18:('hood',place('oilCap','zEdge'),[mv('oilCap',.45,1.14,-2.05)],"Set the cap right on the edge. Now you can't close the hood without it.",{'missFx':[mv('oilCap',.45,1.14,-2.05)]}),
19:('bench',tap('bPan'),hd('bPan'),"Tool hunt. Find the drain pan.",{}),
20:('bench',tap('bFwrench'),hd('bFwrench'),"Oil filter wrench. Looks like a lasso.",{}),
21:('bench',tap('bSocket'),hd('bSocket'),"Socket wrench.",{}),
22:('bench',tap('bGloves'),hd('bGloves'),"Gloves. Your mother likes the towels white.",{}),
23:('bench',tap('bRag'),hd('bRag'),"Paper towels or a shop rag. More than you think.",{}),
24:('bench',tap('bFilter'),hd('bFilter'),"New oil filter.",{}),
25:('bench',tap('bOil'),hd('bOil'),"New oil. The right kind is in the owner's manual.",{}),
26:('bench',tap('bWasher'),hd('bWasher'),"New crush washer. Tiny part, big puddle.",{}),
27:('hood',tap('creeper'),[],"Alright, crawl under.",{}),
28:('under',place('drainPan','zUnderPlug'),[mv('drainPan',-.15,.95,19.5)],"Pan under the plug. Leave room the way the plug points. It shoots out.",{}),
29:('under',tap('uGloves'),hd('uGloves'),"Are you wearing your gloves?",{'needs':22}),
30:('under',turn('plug',540,1),sh('stream')+[mv('plug',-.15,1.5,19.62)],"Turn the plug lefty loosey. It gets messy right at the end.",{}),
31:('under',place('plug','zTray'),[mv('plug',-.3,.92,19.74)],"Don't drop the plug in the pan. Put it on the tray.",{'missFx':[mv('plug',-.3,.92,19.74)]}),
32:('under',wait(8,'Oil is draining'),hd('stream'),"Now we wait until it's just a drip.",{'missFx':hd('stream')}),
33:('under',tap('uWasher'),hd('uWasher'),"Look at the crush washer. If it's flat, swap it.",{'needs':26}),
34:('under',place('plug','zPlug'),[mv('plug',-.15,1.66,19.48)],"Plug goes back in. Forget this one and the new oil goes on my driveway.",{}),
35:('under',turn('plug',150,-1),[],"Hand tight, then a quarter turn. If your manual gives a number, use the number.",{}),
36:('under',place('drainPan','zUnderFilter'),[mv('drainPan',.3,.95,19.4)],"Slide the pan under the filter.",{}),
37:('under',turn('filterOld',450,1),hd('filterOld')+sh('oldRing'),"Filter wrench, lefty loosey. Then spin it off. It drips.",{}),
38:('under',tap('oldRing'),hd('oldRing'),"See that black ring? That's the old seal. Get it off of there.",{'missFx':hd('oldRing')}),
39:('under',pump('rag',4),[],"Wipe the whole area clean.",{'needs':23}),
40:('under',tap('oilCup'),[],"Finger in the clean new oil, then around the new filter's ring.",{}),
41:('under',place('filterNew','zFilter'),[mv('filterNew',.3,1.6,19.4)],"Spin the new one on by hand until the ring touches.",{}),
42:('under',turn('filterNew',270,-1),[],"Three quarters of a turn more, by hand. The box it came in has the final word.",{}),
43:('under',pump('rag',4),[],"Wipe it all down again. Clean means you can spot a leak.",{'needs':23}),
44:('under',tap('plug'),[],"Double check that plug. Go on. Touch it.",{}),
45:('under',tap('exit'),[],"Crawl out. Are we double sure?",{}),
46:('left',pump('jackL',5),[JB|{'r':[1.1,0,-.8]}]+hd('standL','jackL')+[{'o':'car','r':[1.1,0,1.2],'p':[0,.05,0],'d':.8}],"Lift this side, pull the stand, let her down.",{'pre':sh('jackL')}),
47:('right',pump('jackR',5),hd('standR')+[{'o':'car','r':[0,0,0],'p':[0,0,0],'d':.8}],"Now this side.",{'pre':sh('jackR')}),
48:('right',tap('jackR'),hd('jackR'),"Put the jack away.",{}),
49:('rear',tap('chock'),hd('chock','chockB'),"Pull the chocks.",{'needs':8}),
50:('bench',tap('bFunnel'),hd('bFunnel')+sh('hFunnel','jug'),"Find a funnel.",{}),
51:('bench',tap('bManual'),[],"How much oil? Today it's 4 quarts, one gallon. Don't know? Owner's manual, or look up the year, make and model.",{}),
52:('hood',place('hFunnel','zFill'),hd('hFunnel')+sh('funnelIn'),"Funnel goes where the cap was.",{'pre':sh('hFunnel','jug')}),
53:('hood',pour('jug','zFill',4),hd('funnelIn')+sh('spill'),"Pour it in slow. Slow is smooth, smooth is no puddle.",{}),
54:('hood',wait(6,'Oil is settling'),[],"Give it a few minutes to get to the bottom.",{}),
55:('hood',tap('dipstick'),[mv('dipstick',.27,1.3,-1.75)],"Check the dipstick. Right in the middle of the marks. Look at that.",{'pre':sh('dipstick')}),
56:('hood',place('dipstick','zDip'),[mv('dipstick',.27,1.03,-1.62)],"Push it back in until it clicks.",{}),
57:('hood',place('oilCap','zFill'),[mv('oilCap',-.12,1.055,-1.6)],"Cap back on, hand tight.",{}),
58:('hood',pump('hRag',4),hd('spill'),"Wipe up what you spilled. You spilled some.",{'missFx':hd('spill')}),
59:('hood',tap('hood'),[rot('hoodProp',0,0,0),{'o':'hood','r':[0,0,0],'d':.4}],"Prop down, hood closed.",{}),
60:('driver',tap('brake'),[],"Park, or neutral for a stick. Emergency brake stays on.",{}),
61:('driver',tap('key'),[rot('key',0,0,0)],"Start her up.",{}),
62:('driver',wait(6,'Looking for drips'),[],"Let it run and look underneath for drips.",{}),
63:('driver',tap('resetBtn'),[],"Reset the oil reminder. Your manual says how.",{}),
64:('trunk',place('oldOil','zTrunk'),[],"Old oil and filter go to a shop that recycles them. Never down the drain.",{'pre':sh('oldOil')}),
}
def build(rows,spec,spot=None):
    out=[]
    for n,(must,t,m) in enumerate(rows,1):
        e=spec[n]; L=[(spot,)+x for x in e] if isinstance(e,list) else [e]
        for sp,a,fx,say,ex in L:
            s={'n':n,'must':must,'t':t,'spot':sp,'a':a,'fx':fx,'say':say}|ex
            if m:s['miss']=m
            out.append(s)
    assert set(spec)==set(range(1,len(rows)+1)),(len(rows),max(spec))
    return out
data={'brand':B,'timeScale':6,'maker':"This is how Dad does it. The maker's instructions win every time.",'jobs':[
 {'id':'fry_egg','title':'Fry an egg','sky':'#cfe3ea','spots':{'stove':{'p':[0,0,.6],'look':[0,1.12,-.95],'panel':[-.3,2.0,-1.1]}},'start':'stove','objects':k_obj,'zones':k_zones,'steps':build(col('Kitchen',2),K,'stove')},
 {'id':'change_oil','title':'Change the oil','sky':'#b9c4cb','start':'driver','spots':{
  'driver':{'p':[-1.75,0,.1],'look':[-.5,1.0,-.35],'panel':[-.2,2.05,-.6]},
  'trunk':{'p':[0,0,3.35],'look':[0,1.0,1.7],'panel':[1.35,1.75,1.9]},
  'rear':{'p':[-2.35,0,1.9],'look':[-.8,.35,1.7],'panel':[-.6,1.9,1.3]},
  'left':{'p':[-2.2,0,-.6],'look':[-.85,.4,-.6],'panel':[-.3,1.95,-.6]},
  'right':{'p':[2.2,0,-.8],'look':[.85,.45,-.9],'panel':[.3,1.95,-.6]},
  'hood':{'p':[0,0,-3.05],'look':[0,1.05,-1.6],'panel':[-1.35,1.75,-1.9]},
  'bench':{'p':[3.35,0,-.1],'look':[4.7,1.05,-.05],'panel':[5.0,1.65,0]},
  'under':{'p':[0,0,20.35],'look':[0,1.35,19.4],'panel':[-1.05,1.55,19.0]}},
  'objects':g_obj,'zones':g_zones,'steps':build(col('Garage',3),G)}]}
for j in data['jobs']:
    ids={o['id'] for o in j['objects']}; zs={z['id'] for z in j['zones']}
    for s in j['steps']:
        a=s['a']
        if 'o' in a: assert a['o'] in ids,(s['n'],a)
        if 'to' in a: assert a['to'] in zs,(s['n'],a)
        for k in('fx','missFx','pre','highFx','okFx'):
            for f in s.get(k,[]): assert f['o'] in ids,(s['n'],f)
        assert s['spot'] in j['spots']
    for o in j['objects']:
        if 'parent' in o: assert o['parent'] in ids
json.dump(data,open('jobs.json','w'),separators=(',',':'))
print([(j['id'],len(j['steps']),len(j['objects']),sum(len(o['parts'])for o in j['objects'])) for j in data['jobs']], len(open('jobs.json').read()))
