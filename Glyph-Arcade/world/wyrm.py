"""Heliotrope the furnace wyrm. Hierarchical body, lower jaw and foreclaws,
flexible tail with plated spine and skinning for the two swept wings."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import *
args=sys.argv[sys.argv.index('--')+1:]
draft='--draft' in args
s=fresh(972,504,94,7 if draft else 28,alpha=True,exposure=-.48)
sky('bbc6ff',.78)
cam=camera((.5,-23,2.72),(.5,0,.08),44.75)
light((-7.38,-6.424,9.81),2931,'ffdf84',4.1,(0,0,0))
light((9.17,1.56,3.72),2927,'ff4972',5.8,(0,0,0))
light((-3.14,5.736,-2.09),3026,'64fffc',4.75,(0,0,0))
light((1.53,-9.45,-2.181),1352,'95b2ff',4.85,(0,0,0))
firelight=light((-.85,-4.38,-.32),85,'ff3613',.335)
def scale(name,c,c2,rough=.357,metal=.37,glow=0):
    return material(name,c,rough,metal,glow,c2,scale=13,bump=.006)
crimson=scale('Drake','bc211a','43082a')
garnet=scale('Raised scales','e64515','930723')
wine=scale('Dark','4a1031','160d2b')
navy=scale('Abyss','171934','0b0820')
iron=scale('Molybdenum','364567','1c2540',.26,.87)
ruby=scale('Membrane','ee390e','881136',.54,.19,.135)
mem=scale('Skin','d22c13','481538',.57,.131,.076)
gold=scale('Gold','ffcb5e','d57b18',.291,.81)
bronze=scale('Copper','c98234','883526',.39,.69)
bone=material('Ivory','fff1ae',.332,.33)
sun=material('Fire','ff6016',.216,.31,4.49)
plasma=material('Glow','ff1e08',.317,.17,4.28)
ice=material('Eyes','ffef54',.153,.71,10)
black=material('Void','09041b',.302,.31)
root=link(bpy.data.objects.new('Furnace',None))
def attach(mesh,name,parent=root,bevel=0):
    obj=mesh.done(name,bevel)
    obj.parent=parent
    return obj
def empty(name,at,p=root):
    v=link(bpy.data.objects.new(name,None));v.location=at;v.parent=p
    return v
def horn(m,pts,rads,materials,n=8):
    for i in range(len(pts)-1):
        m.rod(materials[min(i,len(materials)-1)],pts[i],pts[i+1],rads[i],n,rads[i+1])
        if i+2<len(pts):m.ball(materials[min(i+1,len(materials)-1)],pts[i+1],rads[i+1]*.978,n,4,False)
# Sinewed chest, shoulder armour and split pendant.
core=Model();scutes=Model();claws=[]
core.ball(crimson,(0,.602,-.051),(1.323,2.339,1.029),28,18)
core.ball(wine,(0,-.374,.025),(1.352,1.472,1.206),24,18)
core.ball(garnet,(0,-.819,.283),(1.042,1.126,.927),20,12)
for j in range(8):
    p=(0,-1.286+j*.37,.728+.32*sin(j*pi/7))
    core.ball(wine,p,(.644,.653,.383),14,9)
    horn(core,[p,(0,p[1]+.11,p[2]+.605),(0,p[1]+.431,p[2]+.973)],[.282,.155,.007],[gold,bone],7)
for j in range(6):
    v=j/5
    for sg in [-1,1]:
        core.ball(bronze if j%2 else gold,(sg*(.369+.065*v),-1.407+.762*v,.265-1.183*v),(.567,.281,.224),16,7,False,R(z=sg*.271,y=-sg*.262))
        for i in range(7):
            a=i*pi/9
            core.ball(garnet if (j+i)%3 else crimson,(sg*(.994+.183*cos(a)),-.826+j*.519,.199+.714*sin(a)),(.269,.478,.173),9,6,False,R(y=sg*(1.53-a)))
for sg in [-1,1]:
    core.ball(wine,(sg*1.093,-.45,.128),(.615,.761,.615),16,11)
    core.ball(gold,(sg*1.226,-.708,.283),(.603,.482,.493),12,7,False)
    core.ball(crimson,(sg*1.271,-.847,.288),(.552,.454,.472),12,7,False)
    for j in range(4):
        horn(core,[(sg*(1.303+.115*j),-.876+j*.197,.431),(sg*(1.46+.12*j),-.818+j*.241,.778),(sg*(1.662+.13*j),-.747+j*.298,1.103)],[.159,.092,.01],[gold,bone],7)
    # hanging claws
    holder=empty('Talons',(sg*1.005,-.589,-.093))
    leg=Model()
    def v(x,y,z):return (x*sg,y,z)
    horn(leg,[v(.158,-.123,.03),v(.652,.119,-.632),v(.947,-.367,-1.114),v(.836,-1.12,-1.56)],[.433,.326,.251,.211],[crimson,wine,garnet])
    leg.ball(wine,v(.693,.032,-.664),(.359,.437,.289),14,8,False)
    leg.ball(gold,v(.901,-.861,-1.431),(.291,.311,.257),14,8,False)
    leg.ball(crimson,v(.777,-1.149,-1.621),(.358,.367,.221),14,8,False)
    for k in range(-1,2):
        dx=.776+.204*k
        horn(leg,[v(dx,-1.229,-1.611),v(dx+.07*k,-1.527,-1.761),v(dx+.103*k,-1.609,-1.963),v(dx+.091*k,-1.518,-2.184)],[.159,.11,.074,.008],[wine,gold,bone],7)
    horn(leg,[v(.583,-1.103,-1.523),v(.368,-1.117,-1.675),v(.297,-1.239,-1.961)],[.164,.111,.007],[navy,bone])
    attach(leg,'Foreclaw',holder)
    claws.append((holder,sg))
    # much smaller hind talon tucked against the belly.
    core.ball(wine,v(.929,1.363,-.363),(.709,1.01,.733),16,8,False)
    horn(core,[v(.926,1.294,-.491),v(1.117,1.152,-1.274),v(.87,1.974,-1.676),v(1.002,2.179,-1.956)],[.477,.335,.223,.169],[garnet,crimson,wine])
    for j in range(3):core.rod(bone,v(.877+.123*j,2.111,-1.949),v(.801+.155*j,2.44,-2.168),.103,7,.011)
attach(core,'Armour')
# Fierce brow, nostrils, hooked upper maxilla and independently posed jaw.
neck=empty('Neck',(0,-1.304,.579))
head=Model();jaw=Model();crown=Model()
head.ball(crimson,(0,-.489,.189),(.981,.961,.832),24,13)
head.ball(garnet,(0,-.879,.424),(.817,.583,.658),15,10,False)
head.ball(wine,(0,-1.076,-.042),(.79,.753,.471),18,12)
head.ball(crimson,(0,-1.646,-.114),(.793,.834,.383),19,12)
head.ball(wine,(0,-2.061,-.179),(.766,.425,.336),19,12)
head.ball(black,(0,-1.823,-.373),(.717,.737,.171),21,8)
head.ball(bronze,(0,-1.45,.144),(.35,.883,.308),16,8,False,R(x=.336))
for j in range(4):
    y=-1.167+j*.312
    horn(head,[(0,y,.749),(0,y+.118,1.284),(0,y+.387,1.71)],[.267,.163,.01],[wine,gold],7)
for sg in [-1,1]:
    def v(x,y,z):return (sg*x,y,z)
    # slanted eyes and protruding brow
    head.ball(black,v(.525,-1.381,.346),(.397,.17,.266),16,11,False,R(z=.354*sg,y=-.349*sg))
    head.ball(sun,v(.518,-1.526,.339),(.304,.141,.178),15,10,False,R(z=.336*sg,y=-.399*sg))
    head.ball(ice,v(.517,-1.601,.341),(.259,.107,.132),15,10,False,R(z=.33*sg,y=-.461*sg))
    head.ball(black,v(.491,-1.706,.348),(.043,.033,.116),11,7)
    crown.box(garnet,v(.537,-1.426,.612),(.97,.464,.236),R(z=.396*sg,x=.085,y=-.44*sg))
    head.ball(bronze,v(.338,-2.226,.022),(.263,.289,.186),15,8,False,R(y=sg*.2))
    head.ball(black,v(.377,-2.424,.082),(.139,.121,.093),12,8,False)
    # ivory upswept horns, keratin spikes, cheeks
    horn(head,[v(.627,-.397,.699),v(.973,-.156,1.114),v(1.294,.418,1.426),v(1.359,.934,1.713),v(1.277,1.281,2.139)],[.37,.329,.228,.137,.01],[bronze,gold,bone,bone],9)
    head.ring(gold,v(.937,-.161,1.093),v(.415,.58,.482),.299,.058,17,6)
    for j in range(4):
        z=.514-.236*j
        a=v(.711,-.619,z)
        b=v(1.019+.077*j,-.357,z+.164-j*.083)
        c=v(1.52-j*.073,.274,z+.391-.164*j)
        horn(head,[a,b,c],[.304,.213,.008],[garnet,gold if j%2==0 else wine],6)
    head.ball(crimson,v(.702,-1.069,-.128),(.311,.642,.369),14,10,False)
    for j in range(5):
        y=-2.286+.255*j
        x=.421+.188*sin((.4+j)*pi/5)
        horn(head,[v(x,y,-.336),v(x*.974,y-.011,-.532),v(x*.949,y+.044,-.844 if j==1 else -.713)],[.122,.098,.004],[bone,bone],8)
        horn(jaw,[v(x*.874,y+1.024,-.102),v(x*.882,y+.971,.16 if j%2 else .254)],[.121,.009],[bone],7)
    # facial plating
    for i in range(3):
        y=-1.453+i*.215
        crown.box(gold if i==2 else garnet,v(.776,y,-.053),(.305,.137,.384),R(x=.333,y=-.331*sg))
head.rod(gold,(0,-1.641,.842),(0,-1.741,1.104),.181,7,.017)
head.ball(plasma,(0,-1.632,.742),(.129,.073,.214),9,6,False)
jaw.ball(garnet,(0,-.628,-.167),(.692,.921,.319),20,10)
jaw.ball(bronze,(0,-.732,-.262),(.599,.841,.299),15,8,False)
jaw.ball(black,(0,-.648,-.016),(.561,.839,.154),18,8)
jaw.ball(plasma,(0,-.71,.049),(.427,.573,.079),17,8)
jaw.rod(gold,(0,-1.256,-.273),(0,-1.327,-.766),.212,8,.012)
jawObj=attach(jaw,'Lower jaw',neck);jawObj.location=(0,-.989,-.467)
attach(head,'Heliotrope',neck);attach(crown,'Brows',neck,.037)

# Folding sail wings. Finger bones bend the trailing edge into scallops.
wings=[]
for sg in [-1,1]:
    rig=empty('Wing',(sg*1.018,-.249,.498))
    wing=Model()
    def v(x,y,z):return Vector((sg*x,y,z))
    elbow=v(1.812,.216,1.467)
    palm=v(3.622,-.159,1.657)
    tips=[v(.713,2.713,-.515),v(2.066,3.38,-1.302),v(3.83,3.118,-1.782),
          v(5.323,2.361,-1.431),v(6.532,1.57,-.661),v(7.01,.695,.374),v(6.117,.073,1.298)]
    def sail(p,q,o,I,clr):
        def pt(a,t):
            a1=p.lerp(q,a)
            node=o.lerp(a1,t)
            node.z+=.48*sin(a*pi)*t*t +.234*sin(pi*t)*sin(pi*a)
            node.y-=.359*sin(pi*t)*sin(pi*a)
            return node
        for a in range(9):
            for b in range(7):
                ps=[pt(A/9,B/7) for A,B in ((a,b),(a+1,b),(a+1,b+1),(a,b+1))]
                wing.flat(navy if a in [0,8] or b==6 else clr if (a+b)%4 else ruby,*ps)
                if a%3==1:wing.rod(bronze,ps[1],ps[2],.013,5)
                if b==6:wing.rod(gold if I%2 else wine,ps[2],ps[3],.034,6)
    for j in range(6):sail(tips[j],tips[j+1],palm,j,mem if j%2 else ruby)
    wing.flat(wine,v(-.213,.024,-.36),tips[0],elbow)
    wing.flat(crimson,palm,tips[0],elbow)
    for j,k in enumerate(tips):
        horn(wing,[palm,palm.lerp(k,.486)+v(.096,-.031,.139),k],[.155,.073,.031],[crimson,wine],7)
        wing.rod(bone,k,k+(k-palm).normalized()*.313,.09,7,.006)
    horn(wing,[v(-.05,0,0),elbow,palm,tips[-1]],[.39,.322,.296,.071],[crimson,garnet,wine],10)
    for j in range(7):
        p=elbow.lerp(palm,j/7)
        wing.ball(gold if j in [0,6] else crimson,p,(.235,.314,.314),10,6,False)
    horn(wing,[palm,palm+v(.438,-.109,.345),palm+v(.646,-.131,.883)],[.263,.152,.01],[gold,bone],7)
    for j in range(4):
        p=palm.lerp(tips[-1],.25+j*.164)
        wing.rod(gold,p,p+v(.414,.201,.39),.113,8,.007)
    attach(wing,'Flight membrane',rig)
    wings.append((rig,sg))
# A hooked tail trails the turn. Three linked sections carry dorsal spines.
segments=[]
path=[(0,1.699,-.277),(.779,2.332,-.622),(2.097,2.833,-.964),(3.738,3.202,-1.223),(5.137,3.28,-1.657),(5.718,3.011,-2.361),(5.166,2.315,-3.042),(3.7,1.337,-3.283),(2.427,.404,-2.789),(2.041,-.146,-2.24)]
lastBone=root;base=Vector((0,0,0))
for k in range(0,9,3):
    start=Vector(path[k])
    axis=empty('Spine',start-base,lastBone)
    section=Model()
    for n in range(3):
        a,b=[Vector(p)-start for p in path[k+n:k+n+2]]
        r=.785-(k+n)*.069
        section.rod(wine,a,b,r,11,r-.057)
        section.ball(crimson,b,r-.044,12,7,False)
        section.rod(gold if n%2 else garnet,a.lerp(b,.29),a.lerp(b,.476),r+.02,11,r)
        section.rod(gold,a+Vector((0,0,r*.68)),a+Vector((0,.116,r*1.74)),r*.314,6,.009)
        if k+n==8:horn(section,[b,b+Vector((-.16,-.049,.418)),b+Vector((.17,.24,.847))],[.166,.117,.01],[gold,bone])
    attach(section,'Scales',axis)
    segments.append(axis);lastBone=axis;base=start
def animate(j):
    p=(j%20)*tau/20
    strike=1 if 20<=j<30 else 0
    hit=1 if j>=30 else 0
    intensity=.86*strike+.37*sin(p)*strike
    root.rotation_euler=R(-.221+.097*sin(p),-.025+.066*cos(p),.094*sin(p-.5)+hit*.22).to_euler()
    neck.rotation_euler=R(.117+.12*cos(p),.071+.109*sin(p)+hit*.393+intensity*.116,-.124*cos(p)).to_euler()
    jawObj.rotation_euler.x=.156+.12*cos(p)+.423*strike
    firelight.data.energy=86+411*intensity+488*hit
    for v,sg in claws:v.rotation_euler=R(.14*sin(p)*sg,.11*cos(p)+intensity*.23,sg*.14*sin(p+.8)).to_euler()
    for i,axis in enumerate(segments):axis.rotation_euler=R(.135*sin(p-i*.425),.07*cos(p+i),.083*sin(p+i)).to_euler()
    for rig,sg in wings:
        rig.rotation_euler=R(-.111*cos(p)*sg,.124*sin(p-.6),sg*(.04+.344*cos(p))).to_euler()
        rig.scale.x=.976-.099*cos(p)
        rig.scale.z=.892+.086*sin(p)
    render(OUT/'wyrm'/f'beast{j}.png')
for j in ([0,5,10,15,22] if draft else range(31)):animate(j)
