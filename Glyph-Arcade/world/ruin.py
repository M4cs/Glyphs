"""Sunken Meridian. Static, walkable-world photography for the first chapter."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import *
from random import uniform as u,choice,randint as ri
random.seed(952)
args=sys.argv[sys.argv.index('--')+1:]
draft='--draft' in args
s=fresh(3072,432,75,4 if draft else 22,exposure=-.25)
sky('acd8ff',.93)
glow(.38,.27,2.4,1.27,.022)
light((6,18,12),8.8,'ffe1ad',2.3,(0,3,0),True)
light((0,-6,10),1600,'a2efff',9,(1,5,0))
light((2,9,7),700,'83fdff',6,(0,9,0))
# A narrow strip with a 360 degree horizontal field of view.
cam=camera((0,-8,1.52),(0,0,1.52),pano=True)
def patina(c,b,d=.6):return material('Stone',c,d,.09,texture=b,scale=1.7,bump=.054)
stone=patina('ead7ad','b08062')
chalk=patina('f8e6bb','ac9674')
gray=patina('a4957d','65533d')
floor=[patina(a,b,.36) for a,b in [('ac9983','4c534c'),('ccac90','766658'),('bba78b','655546')]]
basalt=patina('354853','171b23',.35)
slate=patina('2b2339','192535')
brass=material('Brushed gold','ffb545',.25,.83,texture='ab5825',scale=3,bump=.008)
copper=material('Ancient bronze','9f5426',.35,.72,texture='3b3025')
green=material('Verdigris','468e83',.33,.65,texture='203849')
bright=material('Ivory gold','fff097',.19,.8)
teal=material('Aether','12ffee',.21,.45,7)
warm=material('Helios','ff9c27',.26,.25,5)
white=material('White hot','fff7c8',.12,.1,16)
leaves=[material('Vines',c,.59) for c in ['318441','499544','235b36','8da731','abb729','458b45']]
red=[material('Autumn',c,.75) for c in ['d33313','fe3a0e','ff8717','b62212','fb5632']]
flags=[material('Silk',col,.52,.05,texture='620711',scale=4,bump=.02) for col in ['c10a28','ff3c14','ad0833']]
soil=material('Bark','49281e',.7,texture='22171d',scale=4)
cliff=material('Mountain','475658',.8,texture='7d7874',scale=.18,bump=.48)
moss=material('Rock moss','71913f',.72,texture='134438',scale=1.4,bump=.1)
tiles=Model();orn=Model();wild=Model();far=Model();garden=Model()
def foliage(x,y,z,scale=1,count=21):
    for k in range(count):
       a=u(0,tau);v=Vector((cos(a),sin(a),0));side=Vector((-v.y,v.x,0))
       origin=Vector((x,y,z))+v*u(.01,.19)*scale
       h=scale*u(.18,.85);spread=u(.3,.85)*scale
       bulge=Vector((0,0,h))
       A=origin;B=origin+v*(spread*.44)+bulge*.65;C=origin+v*spread+bulge*.69
       d=side*h*.105
       leaf=choice(leaves)
       wild.flat(leaf,A,B-d,C,B+Vector((0,0,.06)))
       wild.flat(leaf,A,B+Vector((0,0,.06)),C,B+d)
       if k%8==0:wild.ball(choice(red),C,.044*scale,5,3,False)
def garland(x,y,z,l=2):
    p=Vector((x,y,z))
    for j in range(int(l*12)):
        q=p+Vector((u(-.025,.025),u(-.03,.03),-.088))
        wild.rod(soil,p,q,.009,4);p=q
        side=u(-.12,.12)
        wild.flat(choice(leaves),p+Vector((side,0,-.18)),p+Vector((-.045,.02,-.04)),p,p+Vector((.08,-.01,-.05)))
def tree(x,y,z,size):
    c=Vector((x,y,z))
    t=c+Vector((u(-.48,.48),u(-.58,.58),size*.55))
    wild.rod(soil,c,t,.065*size,9,.032*size)
    for i in range(11):
        a=i*2.4;v=Vector((sin(a),cos(a),0))
        tip=t+v*size*u(.13,.43)+Vector((0,0,u(.13,.46)*size))
        p=t+v*size*.22+Vector((0,0,u(.07,.16)*size))
        wild.rod(soil,t,p,.026*size,7,.016*size);wild.rod(soil,p,tip,.016*size,7,.009*size)
        for k in range(7):
           d=size*u(.06,.139)
           wild.ball(choice(red),tip+Vector((u(-d,d),u(-d,d),u(-d*.45,d*.45))),(d,d*.88,d*u(.26,.62)),6,4,False,R(u(0,6),u(-.5,.5)))
        for k in range(160 if size>6 else 12):
           p=tip+Vector((u(-d*1.53,d*1.53),u(-d*1.57,d*1.56),u(-d*.84,d*.91)))
           e=R(u(0,6),u(-1.55,1.56));v1=e@Vector((u(.04,.127),0,0));v2=e@Vector((0,u(.028,.10),0))
           wild.flat(choice(red),p+v1,p-v2,p-v1,p+v2)
def pavement(x0,y0,w,l):
    tiles.box(basalt,(x0+w/2,y0+l/2,-.46),(w,l,.72))
    for x in range(w):
        for y in range(l):
            pos=(x0+x+.5,y0+y+.5,-.095+u(-.009,0))
            tiles.box(choice(floor),pos,(.988,.985,.19),R(u(-.006,.006)))
            if ri(0,7)==1:
                for a in (-1,1):
                    for b in (-1,1):
                        orn.box(copper,(pos[0]+a*.412,pos[1]+b*.412,.003),(.092,.092,.018),R(.785))
            if ri(0,2)==1:
                for k in range(ri(1,6)):
                    d=u(.012,.095)
                    garden.ball(choice([gray,basalt,moss]),(pos[0]+u(-.44,.44),pos[1]+u(-.46,.46),-.01),(d,d*.81,d*.45),5,3,False)
def path(a,b):
    start=Vector((*a,0));stop=Vector((*b,0));v=(stop-start).normalized()
    heading=math.atan2(v.y,v.x)
    perp=Vector((-v.y,v.x,0));length=(stop-start).length
    for side in [-1,1]:
        mid=(start+stop)*.5+perp*side*1.36
        tiles.box(basalt,mid,(length,.25,.034),R(heading))
        orn.box(brass,mid+Vector((0,0,.024)),(length,.042,.016),R(heading))
        for j in range(int(length*2)):
            p=start+v*(.5*j+.25)+perp*side*1.275
            orn.box(teal if j%5==1 else brass,p+Vector((0,0,.023)),(.22,.025,.012),R(heading))
    for j in range(int(length/3)):
        p=start+v*(3*j+1.5)+Vector((0,0,.014))
        orn.ring(brass,p,Z,.24,.015,24,4)
        orn.box(copper,p,(.27,.27,.027),R(heading+.785))
        orn.box(bright,p+Vector((0,0,.017)),(.134,.134,.023),R(heading+.785))
def balustrade(a,b):
    start=Vector((*a,0));stop=Vector((*b,0))
    length=(stop-start).length
    steps=max(1,round(length/1.8));delta=(stop-start)/steps
    rot=R(math.atan2(delta.y,delta.x))
    for i in range(steps+1):
        p=start+delta*i
        for z,w,h,mat in [(.09,.63,.18,basalt),(.4,.42,.55,stone),(.71,.54,.12,brass),(.82,.62,.14,chalk)]:
            tiles.box(mat,p+Vector((0,0,z)),(w,w,h),rot)
        if i>0:
            tiles.box(gray,p-delta*.5+Vector((0,0,.27)),(delta.length,.32,.54),rot)
            tiles.box(stone,p-delta*.5+Vector((0,0,.59)),(delta.length,.39,.13),rot)
            if ri(0,1)==0:foliage(*(p-delta*.5+Vector((0,0,.61))),.56)
            for k in range(2):
                if ri(0,1)==0:garland(*(p-delta*.5+Vector((u(-.16,.16),u(-.16,.16),.67))),u(.45,1.05))
        if ri(0,2)==0:
            orn.ball(teal,p+Vector((0,0,1.02)),.116,8,5)
            orn.ring(brass,p+Vector((0,0,1.02)),Y,.19,.022,12,6)
def column(x,y,top,r=.6):
    def band(z,h,a,b,col,n=8):
        tiles.rod(col,(x,y,z),(x,y,z+h),r*a,n,r*b)
    for z,h,r1,r2,c in [(0,.25,1.65,1.65,basalt),(.25,.11,1.52,1.46,copper),(.36,.45,1.33,1.33,gray),(.81,.12,1.48,1.43,brass),(.93,.32,1.3,1.1,stone),(1.25,.13,1.17,1.17,green),(1.38,.09,1.14,1.14,brass)]:
        band(z,h,r1,r2,c)
    band(1.47,top-2.35,1,.91,stone,12)
    for i in range(12):
        a=i*pi/6
        v=Vector((cos(a),sin(a),0))
        m=Vector((x,y,0))
        orn.rod(brass if i%3==0 else chalk,m+v*.98*r+Vector((0,0,1.43)),m+v*.89*r+Vector((0,0,top-.82)),.064*r,6)
    for z,h,m1,m2,mat in [(-1,.14,1.13,1.1,brass),(-.86,.09,1.05,1.05,basalt),(-.77,.28,1.11,1.32,stone),(-.49,.12,1.43,1.43,green),(-.37,.2,1.39,1.66,gray),(-.17,.17,1.69,1.69,chalk)]:
        band(top+z,h,m1,m2,mat)
    for a in [0,pi/2,pi,pi*1.5]:
        m=Vector((x,y,0))+Vector((sin(a),-cos(a),0))*r
        orn.box(basalt,m+Vector((0,0,2.23)),(.32,.067,1.53),R(a))
        orn.box(brass,m+Vector((0,0,2.26)),(.22,.081,1.43),R(a))
        orn.box(teal,m+Vector((0,0,2.73)),(.068,.091,.47),R(a))
        orn.box(green,m+Vector((0,0,1.92)),(.12,.095,.58),R(a))
        orn.box(bright,m+Vector((0,0,2.25)),(.205,.103,.205),R(a)@R(y=.785))
    for i in range(4):foliage(x+u(-r,r),y+u(-r,r),top,.5,10)
def banner(x,y,z,l,side=1):
    flag=choice(flags)
    def pt(a,b):
        return (x+side*(.16+a*.99),y+.135*sin(a*7+b*2)+.14*sin(b*6),z-b*l-.41*max(0,6*b-5)*(1-abs(2*a-1)))
    orn.rod(brass,(x,y,z),(x+side*1.4,y,z),.042)
    orn.ball(bright,(x+side*1.4,y,z),.096)
    for i in range(12):
        for j in range(17):
            m=flag
            if j in (1,15) or i in (0,11):m=brass
            if abs(i-5.5)+abs(j-7) in (2.5,3.5) or (i in (5,6) and j in (7,11,12,13)):m=bright
            garden.flat(m,pt(i/12,j/17),pt(i/12,(j+1)/17),pt((i+1)/12,(j+1)/17),pt((i+1)/12,j/17))
def arch(x,y,z,r,angle=0):
    v=Vector((cos(angle),sin(angle),0));normal=Vector((-sin(angle),cos(angle),0))
    center=Vector((x,y,z))
    for i in range(21):
        a=(i+.5)*pi/21
        point=center+v*(cos(a)*r)+Vector((0,0,sin(a)*r))
        rot=R(angle)@R(y=pi/2-a)
        tiles.box(brass if i==10 else choice([stone,chalk,stone]),point,(r*.15,1,.7 if i!=10 else 1.14),rot)
        orn.box(brass if i%2 else copper,point,(r*.11,1.05,.22),rot)
        if i%3==2:garland(*(point+normal*.52),u(.2,1))
    def arc(t):return center+(v*cos(t)+Vector((0,0,sin(t))))*(r-.35)
    for i in range(36):orn.rod(brass,arc(i*pi/36),arc((i+1)*pi/36),.034,7)
    for m in [-1,1]:
        a=Vector((x,y,0))+v*m*r
        column(a.x,a.y,z,.45)
        foliage(a.x+u(-.5,.5),a.y+u(-.5,.5),0,1.32)

# Route deck. Corners join the two sides of a collapsed aqueduct.
for rect in [(-3,-11,6,9),(-8,-2,16,4),(-7,2,4,6),(3,2,4,6),(-8,8,16,4),(-3,12,6,9)]:
    pavement(*rect)
for a,b in [((0,-9),(0,0)),((-5,0),(5,0)),((-5,10),(5,10)),((0,10),(0,19))]:path(a,b)
for side in [-1,1]:
    path((5*side,0),(5*side,10))
    for x,sy,ey in [(2.7,-10,-2.5),(7.58,-1.45,1.6),(6.73,1.6,8.3),(7.58,8.3,11.5),(2.75,12,20),(3.21,2.1,7.9)]:
        balustrade((x*side,sy),(x*side,ey))
    for y in [-1.74,11.74]:balustrade((2.9*side,y),(7.4*side,y))
    for y in [1.79,8.19]:balustrade((.12*side,y),(3.3*side,y))
    for y in (-9,-2.5,12.5,19.15):
        x=side*2.65
        column(x,y,7.35,.64)
        banner(x+side*.18,y-.63,5.9,3.8,-side)
        for k in range(4):foliage(x+u(-.45,.45),y+u(-.66,.66),.01,.98)
    for y in (0,10):
        column(7.69*side,y,9.33,.71)
        banner(7.7*side,y+.18,7,4,side)
        tree(8.7*side,y-2.5,-.3,ri(7,8))
        foliage(7.13*side,y+1,0,1.44)
    arch(side*5,4.8,3.45,1.96)
    for x in (3.12,6.82):
        banner(side*x,4.36,3.28,1.32,-side)
    for y in (-5,15):
        tree(side*4.63,y,-.3,ri(7,9))
        garden.rod(moss,(side*4.63,y,-10),(side*4.63,y,-.22),1.1,8,1.8)
        foliage(side*2.41,y,.45,1.45,45)
        for j in range(5):garland(side*u(2.33,2.88),y+u(-.43,.58),6.5,u(1.4,4))
    for z,h,w,k in [(6.97,.26,.86,basalt),(7.38,.43,1.36,stone),(7.65,.15,1.56,brass),(7.9,.38,1.72,gray)]:
        for yy in (-6,15.8):tiles.box(k,(side*2.65,yy,z),(w,7.95,h))
arch(0,-5.66,3.44,2.47)
arch(0,14.93,3.83,2.47)
# Giant levitating solar instrument.
for y,r,h in [(5,2.6,3.44),(19.54,2.35,2.27),(-10.57,2.35,2.22)]:
    o=Vector((0,y,h))
    for radius,t,m,n in [(1.11,.18,basalt,48),(1.189,.035,green,48),(.98,.11,brass,48),(.90,.025,bright,48),(.79,.036,teal,48),(.74,.023,brass,48),(.54,.014,teal,48)]:
        orn.ring(m,o,Y,radius*r,t,n,10)
    for a in range(36):
        t=a*tau/36;rot=R(y=t)
        pad=o+Vector((sin(t),0,cos(t)))*r*1.09
        tiles.box(brass if a%3 else chalk,pad,(r*.161,.51,r*.138),rot)
        orn.box(bright,pad,(.08,.54,.211),rot)
        if a%3==0:
            orn.box(green,pad,(.255,.56,.255),rot@R(y=.785))
            orn.box(teal,pad,(.114,.59,.114),rot@R(y=.785))
    if y==5:
        for i in range(5):
            a=i*1.19
            orn.ring(bright if i%2 else brass,o,(sin(a),1,cos(a)),1.08+i*.266,.036,48)
        orn.ball(warm,o,1.05,12,8,False)
        orn.ball(white,o,1.018,36,20)
        orn.ring(white,o,Y,1.05,.024)
        for side in [-1,1]:
            light((0,y+side,3.43),220,'ff9c36',.55)
            orn.ring(brass,o,(.6,1,.6*side),2.9,.026)
        orn.rod(white,(0,y,-14),(0,y,22),.044)
        orn.rod(teal,(0,y,-14),(0,y,22),.065)
    else:
        tiles.rod(green,(0,y-.08,h),(0,y+.08,h),r*.84,48)
        tiles.rod(basalt,(0,y-.12,h),(0,y+.12,h),r*.70,32)
        for j in range(24):
            t=j*tau/24
            orn.box(teal,o+Vector((sin(t)*.84,0,cos(t)*.84)),(.1,.39,.83),R(y=t))
        orn.ball(white,o,.33)
        light((0,y-1,h),400,'35ffd5',1)
    for x in (-1,1):
        xx=x*(r+.34)
        tiles.rod(gray,(xx,y,-8),(xx,y,h+1.4),.52,8,.35)
        tiles.rod(brass,(xx,y,h+1.4),(xx,y,h+2),.36,8,.01)
        foliage(xx,y,h+1.4,.67)

# Distant monuments and floating red-leaf islands.
for i in range(60):
    a=(i+u(-.4,.4))*tau/60
    d=u(15,62)
    x=d*cos(a);y=d*sin(a)+5
    if abs(x)<9 and -16<y<26:continue
    size=u(1.55,6.6)
    z=u(-14,8)
    far.rod(cliff,(x+u(-2,2),y+u(-2,2),-38),(x,y,z),size*.72,7,size)
    far.rod(moss,(x,y,z-.35),(x,y,z+.06),size*1.03,7,size*.87)
    for j in range(3):
        xx=x+u(-size,size);yy=y+u(-size,size)
        far.rod(cliff,(xx,yy,-28),(xx,yy,z-1),size*.7,6,size*.31)
    if i%4!=0:
        width=size*.34
        h=u(6,33)
        far.rod(gray,(x,y,z-.3),(x,y,z+h),width,6,width*.62)
        far.rod(brass,(x,y,z+h),(x,y,z+h+3),width*.62,6,.05)
        for j in range(5):
            p=z+h*.21*j
            far.rod(copper,(x,y,p),(x,y,p+.29),width,6)
        for side in [-1,1]:
            far.rod(stone,(x+side*width,y,z),(x+side*width,y,z+h*.82),width*.4,7,width*.22)
            far.rod(teal,(x+side*width,y,z+h*.82),(x+side*width,y,z+h*.92),.051,6)
    if i%2:tree(x+size*.4,y+size*.25,z,u(2.1,5.6))
for i in range(125):
    a=u(0,tau);r=u(50,133);x=r*cos(a);y=r*sin(a)
    far.rod(cliff,(x,y,-50),(x+u(-4,6),y+u(-5,5),u(-3,38)),u(5,30),6,u(.3,4))
# Atmospheric depth.
haze=Model();haze.box(fog(.021,'bfdcfa',.48),(0,0,8),(245,245,110))
haze.done('Mist')
tiles.done('Hand cut masonry',.022);orn.done('Sun gears');far.done('Lost city');wild.done('Canopy');garden.done('Silk and moss')
def world_points():
    return [(0,y/2) for y in range(-16,1)]+[(x/2,y) for y in [0,10] for x in range(-10,11) if x!=0 or y]+[(x,y/2) for x in [-5,5] for y in range(1,20)]+[(0,y/2) for y in range(21,37)]
def shoot(pos,index):
    x,y=pos
    z=1.57+.029*cos((x+y)*pi)
    point(cam,(x,y,z),(x,y+1,z))
    render(OUT/'ruin'/('%03d.jpg'%index))
if draft:
    for index in [0,10,40,68,108]:shoot(world_points()[index],index)
else:
    for index,pos in enumerate(world_points()):
        if '--first' in args and index>0:break
        if '--resume' in args and index==0:continue
        shoot(pos,index)
