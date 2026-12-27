"""CROWNFALL. A miniature island and self-contained building poses.
The orthographic lens is derived from an exact 132 x 60 isometric grid.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import *
args=sys.argv[sys.argv.index('--')+1:]
draft='--draft' in args
dest=OUT/'isle'
dest.mkdir(parents=True,exist_ok=True)
s=fresh(768,432,95,9 if draft else 44,alpha=True,exposure=-.285)
s.cycles.max_bounces=5
s.cycles.diffuse_bounces=2
s.cycles.transparent_max_bounces=14
s.cycles.sample_clamp_indirect=9
sky('b8ddff',.76)
D=2.6
PPU=66*sqrt(2)/D
pitch=math.asin(30/66)
lateral=Vector((1,1,0)).normalized()
eye=Vector((cos(pitch)/sqrt(2),-cos(pitch)/sqrt(2),sin(pitch)))
cam=camera(eye*36,(0,0,0))
def ortho(w,h,foot,centre=(0,0,0),scale=1):
    z=(foot-h/2)/(PPU*cos(pitch)*scale)
    at=Vector(centre)+Vector((0,0,z))
    s.render.resolution_x=w;s.render.resolution_y=h
    point(cam,at+eye*36,at)
    cam.data.type='ORTHO'
    cam.data.ortho_scale=w/(PPU*scale)
def screen(x,y,z):
    return Vector((384+PPU*(x+y)/sqrt(2),247+PPU*((x-y)*sin(pitch)/sqrt(2)-z*cos(pitch))))
light((-13,-8,19),3.47,'ffde92',7,(0,0,0),True)
light((8,7,8.2),2169,'ff7e4d',7.7,(0,0,0))
light((-6,4,12.4),1828,'fffcdc',9.47,(0,0,0))
light((-2,-9,4.1),537,'9dfff8',9.1,(0,0,0))
def mat(n,c,other=None,r=.83,m=.07,em=0):
    return material(n,c,r,m,em,texture=other,scale=7,bump=.011 if other else 0)
ink=mat('Shadow','131833');navy=mat('Iron blue','1a2b4a',r=.4,m=.76)
rim=mat('Steel','4b6786',r=.25,m=.87)
gold=mat('Gold','ffb633',r=.282,m=.73)
bronze=mat('Bronze','c56b31',r=.39,m=.71)
cyan=mat('Pulse','37f9ff',em=3)
white=mat('Glass','f9f9d5',em=2.5)
lantern=mat('Torch','ff9021',em=4.2)
clay=mat('Red tile','c64223','832234')
red=mat('Bright tile','ee4728','c01b18')
coral=mat('Vermillion','f52214')
teal=mat('Slate blue','22689b','113d74')
blue=mat('Denim','1a3480')
cerulean=mat('Cyan tile','1bb7bb','168aaa')
rope=mat('Rope','cb9f63')
wood=mat('Walnut','73442d','382436')
bark=mat('Branch','a85b39','5c3440')
plank=mat('Lumber','e2a968','a16843')
tusk=mat('Stucco','ffedb6','c3a582')
bone=mat('Plaster','fff1cb')
stone=mat('Plinth','67778a','49526c')
pearl=mat('Limestone','ddd6c5','8995a4')
ash=mat('Cobblestone','ae9e88','756b72')
shale=mat('Basalt','3f526b','222543')
rock=[mat('Crag',c,b) for c,b in [('536282','304868'),('335267','323555'),('526278','372f55'),('426771','23254d'),('808aa2','414771')]]
green=[mat('Turf',c,b) for c,b in [('6cb93f','3a9b43'),('9acc40','699e29'),('75b846','4d9522'),('a7c842','73bb2a')]]
field=[mat('Grass',c,b) for c,b in [('b2d330','41943c'),('a9d339','61b535'),('9fd02d','5ba739'),('b4d92d','65a836')]]
cliff=mat('Rocky soil','a45d32','71394e')
moss=mat('Sea grass','28a672','145661')
darkpine=mat('Forest','22704e','16463e')
pine=mat('Firs','1c9a5b','19513d')
sprout=mat('Tip','84d542','379945')
leafs=[[pine,darkpine,sprout],[sprout,pine,field[0]],[red,clay,coral],[mat('Vines','fda716'),red,mat('Persimmon','ffd950')]]
swirl=mat('Water','76ffff','0787d9',r=.17,m=.38,em=.39)
glint=mat('Drops','bbffff',r=.14,m=.35,em=.67)
water=mat('Lagoon','1deacf','00909f',r=.21,m=.52,em=.12)
seed=random.Random(4726)
pick=seed.choice;u=seed.uniform;rand=seed.randint
def spruce(m,x,y,z,h):
    m.rod(wood,(x,y,z),(x,y,z+.58*h),.068*h,6,.036*h)
    for j in range(4):
        a=(.197+.157*j)*h
        m.rod([darkpine,pine,pine,sprout][j],(x,y,z+a),(x,y,z+a+h*.363),(.271-.046*j)*h,7,.012*h)
def tree(m,x,y,z,h,colors=None):
    if not colors:colors=pick(leafs)
    m.rod(bark,(x,y,z),(x+.021,y,z+.798*h),.074*h,6,.032*h)
    for i in range(7):
        a=i*tau/7
        q=Vector((x+cos(a)*h*u(.1,.25),y+sin(a)*h*u(.1,.26),z+h*u(.52,.78)))
        m.rod(bark,(x,y,z+.36*h),q,.035*h,6,.014*h)
        m.ball(colors[i%2],q,(.24*h,.223*h,.252*h),7,4,False,R(a,.12,.13))
        m.ball(colors[2 if i%2 else 0],q+Vector((0,0,.094*h)),(.183*h,.173*h,.182*h),6,4,False,R(a,.12,.34))
    m.ball(colors[2],(x,y,z+h*.828),(.221*h,.24*h,.194*h),7,5,False)
def stonework(m,x,y,z,w,d,h,paint=pearl,row=4):
    m.box(stone,(x,y,z+h/2),(w*.983,d*.971,h))
    b=h/row
    for i in range(row):
        for sg in [-1,1]:
            for k in range(3):
                m.box(paint,(x+w*(k-1)/3,y+sg*d*.487,z+b*(i+.5)),(w*.318,d*.068,b*.916))
                m.box(paint,(x+sg*w*.487,y+d*(k-1)/3,z+b*(i+.5)),(w*.068,d*.318,b*.916))
def flag(m,x,y,z,clr,phase=0,w=.648):
    m.rod(gold,(x,y,z),(x,y,z+w*1.5),w*.025,8)
    m.ball(gold,(x,y,z+w*1.5),w*.066,8,5)
    for j in range(6):
        def at(i,top):
            t=i/6
            return (x-t*w,y+w*.16*sin(phase+5*t),z+w*(1.32-.33*(1-top)+.063*sin(phase+t*3)+t*(.053-.164*top)))
        m.flat(clr,at(j,0),at(j+1,0),at(j+1,1),at(j,1))
def outcrop(m,crown,x,y,z,r,depth):
    # Tumbled blocks with a bright grass cap and exposed root strata.
    rot=R(u(-.3,.3),u(-.11,.11),u(-.116,.116))
    m.box(pick(rock),(x,y,z-depth*.42),(r,r*u(.82,1.216),depth),rot)
    m.box(pick(rock),(x+u(-.18,.18)*r,y,z-depth*.987),(r*.687,r*.657,depth*.721),rot)
    m.box(cliff,(x,y,z+.057),(r*1.078,r*1.058,.447),rot)
    m.box(pick(green),(x,y,z+.367),(r*1.112,r*1.085,.268),rot)
    if crown:
        if rand(0,1):spruce(m,x,y,z+.41,u(.65,2.369))
        else:tree(m,x,y,z+.419,u(.592,1.54))
def fall(m,x,y,z,width,height):
    for j in range(12):
        dx=x+(j-5.5)*width/12
        dy=y+u(-.089,.071)
        h=height*u(.82,1.24);a=width/12
        m.box(water,(dx,dy+.321,z-.023),(a+.042,.881,.161))
        m.box(pick([swirl,glint,swirl,water]),(dx,dy-.108,z-h*.5),(a+.02,.257,h))
        for i in range(3):
            m.rod(glint,(dx,dy-.262,z-u(.18,h*.7)),(dx,dy-.248,z-u(.7*h,.8*h)),u(.004,.017),5)
            m.ball(glint,(dx+u(-.063,.063),dy-.127,z-h+u(-.51,.266)),u(.015,.048),6,4)
def fieldbed():
    ortho(768,432,247)
    bed=Model();grass=Model();rockery=Model();trees=Model();drops=Model()
    # Constant tile coordinates provide a flat plane for independent actors.
    for i in range(-11,11):
        for j in range(-9,9):
            x=(i+.5)*.5;y=(j+.5)*.5
            if abs(x)>5.17 or abs(y)>3.881:
                continue
            depth=u(2.5,4.49)
            bed.box(pick(rock),(x,y,-depth*.5-.396),(.513,.522,depth))
            if abs(x)>=4.7 or abs(y)>=3.45:
                bed.box(pick(rock),(x,y,-depth-.387),(.394,.373,u(.66,1.818)),R(u(-.09,.08),u(-.13,.093),0))
                bed.box(cliff,(x,y,-.53),(.592,.568,u(.488,.801)))
                bed.box(moss,(x,y,-.2),(.617,.57,.21))
                for n in range(rand(1,5)):
                    tx=x*1.052+u(-.224,.224);ty=y*1.048+u(-.163,.163)
                    grass.rod(pick([moss,pine,sprout]),(tx,ty,-.08),(tx+.027,ty+.063,u(-1.17,-.27)),.047,5,.008)
            if rand(0,21)==0:
                bed.box(cyan,(x*1.079,y*1.087,-u(1.,2.7)),(.089,.089,.507),R(z=.44,x=.385))
    bed.box(ash,(0,0,-.216),(10.44,7.82,.245))
    for i in range(4):
        for j in range(3):
            x=(i-1.5)*D;y=(1-j)*D
            bed.box(pick(green),(x,y,-.114),(2.49,2.49,.185))
            bed.box(field[(i+j*2)%4],(x,y,-.059),(2.441,2.441,.117))
            for n in range(12):
                dx=u(-1.098,1.098);dy=u(-1.088,1.088)
                grass.box(pick(green),(x+dx,y+dy,.002),(u(.045,.231),u(.047,.15),.005))
            for n in range(18):
                dx=pick([-1,1])*u(.72,1.148);dy=u(-1.11,1.145)
                m=pick([green[0],field[2],sprout,pine])
                for k in range(3):
                    grass.rod(m,(x+dx,y+dy,.012),(x+dx+u(-.073,.064),y+dy+u(-.048,.042),u(.04,.155)),.021,4,.004)
                if n%5==0:grass.ball(pick([bone,red,gold]),(x+dx,y+dy,.113),.04,6,4,False)
            for k in range(6):
                if i!=3:bed.box(pick([pearl,ash,plank]),(x+1.301,y+(k-2.5)*.432,-.065),(.212,.396,.102))
                if j!=2:bed.box(pick([pearl,ash,plank]),(x+(k-2.5)*.432,y-1.301,-.065),(.396,.212,.102))
    # Island rim, stone stairs, trees, crystals and cloudfalls.
    for sg in [-1,1]:
        for i in range(9):
            x=sg*5.671;y=i*.999-4.
            r=u(.941,1.295)
            z= u(-1.33,-.427) if sg>0 else u(-.971,.112)
            outcrop(rockery,sg<0 or y>1.76,x,y,z,r,u(2.477,4.79))
            if sg<0 and rand(0,2)==1:tree(trees,x-.45,y,z+.411,u(1.44,2.425))
        for i in range(10):
            x=i*1.057-4.78;y=sg*4.355
            if sg<0 and ((-3.83<x<-2.32) or (1.13<x<2.2)):continue
            z=u(-1.146,-.536) if sg<0 else u(-.967,-.207)
            outcrop(rockery,sg>0 or x<-3.865,x,y,z,u(.914,1.116),u(2.477,4.79))
            if sg>0 and rand(0,2)==1:spruce(trees,x,y+.35,z+.397,u(1.38,2.455))
    for n in range(38):
        x=pick([-1,1])*u(5.37,6.544);y=u(-4.222,4.4)
        if x<0 or y>1.32:
            m=pick([cyan,glint,gold,swirl])
            rockery.rod(m,(x,y,-1.34),(x+u(-.391,.52),y,.81),u(.19,.33),5,.03)
    fall(drops,-2.92,-4.691,-.15,1.143,5.36)
    fall(drops,1.52,-4.616,-.25,.753,4.52)
    for sg in [-1,1]:
        for i in range(8):
            x=(i-3.5)*1.357
            if sg<0 and i in [1,5]:continue
            bed.box(wood,(x,sg*3.926,.047),(.106,.106,.403))
            bed.box(gold,(x,sg*3.926,.273),(.131,.131,.071))
            bed.box(wood,(x-.602,sg*3.917,.116),(1.335,.079,.066))
    for n,(x,y) in enumerate([(-5.258,-3.27),(-4.188,4.29),(4.96,4.34)]):
        flag(trees,x,y,.161,coral if n%2 else gold,0,1.613)
    for n in range(62):
        x=pick([-1,1])*u(5.47,8.122);y=u(-6,4);z=u(-6,-1.9)
        r=u(.153,.446);rockery.box(pick(rock),(x,y,z),(r,r,r),R(z=x,x=y))
    for i in range(3):
        for j in range(2):
            x=(i-1)*D;y=(.5-j)*D
            bed.box(ash,(x,y,-.026),(.444,.444,.125),R(z=.785))
            bed.box(gold,(x,y,.039),(.216,.216,.041),R(z=.785))
    bed.done('Foundation',.024)
    grass.done('Flower meadow')
    trees.done('Grove')
    rockery.done('Rim',.026)
    drops.done('Falls')
    render(dest/'base.png')
if '--base' in args:fieldbed()
def rooftop(m,x,y,z,w,d,h,tilemat=red):
    for side in [-1,1]:
        r=math.atan2(h,d*.53)
        length=math.hypot(h,d*.53)
        m.box(wood,(x,y+side*d*.264,z+h*.5),(w,length,.09),R(x=-side*r))
        for layer in range(4):
            v=(layer+.5)/4
            a=(y+side*.54*d*v)
            m.box(tilemat if layer!=2 else clay,(x,a,z+h*(1-v)+.062),(w+.041,length*.303,.083),R(x=-side*r))
        m.flat(tusk,(x+side*w*.46,y-d*.49,z),(x+side*w*.46,y+d*.49,z),(x+side*w*.46,y,z+h))
        for sg in [-1,1]:
            m.rod(wood,(x+sg*w*.5,y,z+h+.051),(x+sg*w*.5,y+side*d*.561,z),.043,6)
    m.rod(clay,(x-w*.526,y,z+h+.119),(x+w*.526,y,z+h+.119),.056,7)
def cabin(m,pos=(0,0,0),scale=1,yaw=0):
    h=Model()
    h.box(pearl,(0,0,.13),(1.818,1.44,.26))
    h.box(tusk,(0,0,.728),(1.627,1.342,1.21))
    for a in [-1,1]:
        for b in [-1,1]:
            h.box(wood,(a*.778,b*.636,.717),(.137,.123,1.27))
        h.box(wood,(a*.498,-.687,.782),(.463,.059,.439))
        h.box(lantern,(a*.498,-.723,.778),(.354,.046,.33))
        h.box(wood,(a*.498,-.761,.782),(.029,.039,.412))
        h.box(wood,(a*.498,-.761,.782),(.441,.039,.038))
        h.box(wood,(.821,a*.29,.736),(.064,.368,.556))
        h.box(lantern,(.863,a*.29,.756),(.028,.245,.428))
        h.box(wood,(.887,a*.29,.763),(.036,.023,.435))
        h.box(wood,(.902,a*.29,.756),(.055,.317,.042))
    h.box(wood,(0,0,1.213),(1.771,1.414,.09))
    h.box(wood,(0,-.683,.462),(.399,.163,.774))
    h.box(bark,(0,-.766,.442),(.311,.087,.71))
    h.ball(gold,(.096,-.819,.441),.031)
    h.box(pearl,(0,-.966,.083),(.624,.359,.163))
    h.box(wood,(0,-.812,.991),(.602,.49,.075),R(x=.173))
    h.box(ash,(-.437,.213,1.906),(.332,.264,.829))
    h.box(wood,(-.437,.213,2.279),(.365,.326,.143))
    rooftop(h,0,0,1.277,2.024,1.693,.75)
    m.copy(h,pos,R(yaw),scale)
def post(m,loc,scale=1,azure=False):
    p=Model();c=cerulean if azure else red
    p.rod(pearl,(0,0,.08),(0,0,1.826),.418,10,.367)
    for z,r,mat in [(.23,.456,stone),(.515,.445,ash),(1.031,.412,ash),(1.671,.425,bark),(1.771,.492,wood),(1.899,.5,gold)]:
        p.rod(mat,(0,0,z-.037),(0,0,z+.037),r,10)
    p.box(ink,(0,-.369,1.334),(.157,.081,.439))
    p.box(lantern,(0,-.413,1.334),(.075,.023,.326))
    p.box(ink,(.369,0,1.334),(.081,.157,.439))
    p.box(lantern,(.413,0,1.334),(.023,.075,.326))
    for k in range(4):p.rod(c,(0,0,1.903+k*.262),(0,0,2.217+k*.262),.559-k*.131,10,.377-k*.123)
    p.ball(gold,(0,0,3.014),.095,10,7)
    m.copy(p,loc,s=scale)
def town(kind):
    ortho(186,186,145)
    old=set(bpy.data.objects)
    seed.seed(229+kind)
    mason=Model();nature=Model();prop=Model()
    if kind!=5:
        mason.box(ash,(0,0,.049),(2.218,2.191,.114))
        for i in range(4):
            for j in range(4):
                mason.box(pick([pearl,tusk,pearl]),((i-1.5)*.54,(j-1.5)*.535,.109),(.529,.524,.044))
        for j in range(9):
            x=u(-.983,.931);y=pick([-.99,1])
            nature.ball(pick([green[1],moss,sprout]),(x,y,.15),(.194,.134,.118),7,4,False)
    moves=[]
    if kind==1:
        cabin(mason,(0,.032,.107),.89)
        tree(nature,-.804,.695,.108,1.773,leafs[3])
        tree(nature,.818,.765,.114,1.01,leafs[0])
        for j in range(4):mason.box(plank,(-.969,-.742+j*.351,.245),(.079,.073,.318))
        mason.box(wood,(-.959,-.22,.329),(.094,1.309,.072))
    if kind==2:
        # A windmill faces the camera so the rotor can turn in 3D.
        mason.rod(tusk,(-.13,.16,.123),(-.13,.16,1.966),.687,10,.457)
        mason.rod(wood,(-.13,.16,1.877),(-.13,.16,2.033),.663,10)
        for z,r,m in [(.231,.658,ash),(.79,.645,wood),(1.741,.584,wood)]:
            mason.rod(m,(-.13,.16,z),(-.13,.16,z+.081),r,10)
        for i in range(4):mason.rod(red,(-.13,.16,2.021+i*.163),(-.13,.16,2.223+i*.163),.713-.162*i,10,.461-.151*i)
        mason.ball(gold,(-.13,.16,2.788),.084)
        for i in range(7):
            a=tau*i/7
            x=-.13+.547*cos(a);y=.16+.547*sin(a)
            mason.box(wood,(x,y,1.389),(.126,.319,.427),R(a))
            mason.box(lantern,(x+.067*cos(a),y+.067*sin(a),1.389),(.021,.141,.307),R(a))
        cabin(mason,(.665,.53,.13),.375)
        tree(nature,-.838,-.694,.128,1.132,leafs[1])
        root=Vector((-.13,.16,1.84))
        v=Vector((1,-1,0)).normalized()
        mason.rod(wood,root,root+v*.919,.092,9)
        for i in range(4):
            angle=i*pi/2
            prop.rod(wood,(0,0,0),(1.133*cos(angle),0,-1.133*sin(angle)),.035,7)
            rot=R(y=angle)
            for j in range(6):
                prop.box(bone if j!=4 else red,rot@Vector((.412+.124*j,0,.122)),(.115,.051,.236),rot)
            prop.box(wood,rot@Vector((.727,0,.239)),(.874,.046,.022),rot)
        prop.ball(gold,(0,-.038,0),.146)
        obj=prop.done('Sails',.006)
        obj.location=root+v*.816
        moves.append(lambda k:setattr(obj,'rotation_euler',R(z=pi/4,y=pi*k/20).to_euler()))
    if kind in [3,4]:
        # Beacon sentry. The higher tier gets a citadel and twin spires.
        boosted=kind==4
        if boosted:
            post(mason,(-.695,.753,.119),1.016,True)
            post(mason,(.753,.758,.109),.782,True)
            post(mason,(-.736,-.654,.111),.746,True)
            flag(nature,-.692,.756,3.014,coral,w=.501)
        else:
            spruce(nature,-.877,.764,.129,1.809)
            spruce(nature,-.605,.78,.102,1.317)
        high=1.674 if boosted else 1.139
        cx=.195 if boosted else .052
        cy=-.192 if boosted else -.041
        stonework(mason,cx,cy,.13,1.312,1.315,high-.169,pearl if boosted else stone,6 if boosted else 4)
        for side in [-1,1]:
            for wall in [-1,1]:
                x=cx+side*.624;y=cy+wall*.624
                mason.box(blue,(x,y,.111+high*.477),(.183,.183,high))
                mason.box(gold,(x,y,high*.47),(.219,.221,.117))
                mason.box(gold,(x,y,high),(.216,.211,.113))
        mason.box(wood,(cx,cy-.692,high*.411),(.488,.091,.859))
        mason.box(ink,(cx,cy-.741,high*.411),(.336,.069,.689))
        mason.box(lantern,(cx+.617,cy-.732,high*.752),(.119,.11,.19))
        mason.box(lantern,(cx-.617,cy-.732,high*.752),(.119,.11,.19))
        mason.box(cyan,(cx+.691,cy,high*.521),(.064,.087,high*.472))
        for z,r,m in [(0,.881,bronze),(.082,.845,gold),(.157,.773,navy),(.231,.738,cyan),(.269,.715,rim)]:
            mason.rod(m,(cx,cy,high+z),(cx,cy,high+z+.084),r,8)
        for i in range(8):
            a=i*pi/4
            x=cx+cos(a)*.59;y=cy+sin(a)*.59
            mason.box(navy,(x,y,high+.425),(.264,.327,.443),R(a))
            mason.box(gold,(x,y,high+.667),(.299,.351,.073),R(a))
            mason.box(cyan,(x,y,high+.752),(.119,.125,.117))
        for sg in [-1,1]:
            prop.rod(gold,(0,0,sg*.061),(0,0,sg*.703),.368,5,.026)
            prop.rod(cyan,(0,0,0),(0,0,sg*.773),.314,5,.042)
        prop.ring(gold,(0,0,0),Y,.572,.037,32,8)
        prop.ring(cyan,(0,0,0),Y,.512,.013,32,6)
        if boosted:prop.ring(gold,(0,0,0),(1,1,.268),.614,.038,32,6)
        obj=prop.done('Jewel')
        def spin(k):
            obj.location=(cx,cy,high+1.023+.066*sin(k*pi/5))
            obj.rotation_euler.z=pi*k/5+.785
        moves.append(spin)
    if kind==5:
        for i in range(43):
            x=u(-.948,.935);y=u(-.921,.914)
            size=u(.127,.467)
            mason.box(pick([wood,stone,ash,rock[1],ink]),(x,y,size*.318),(size*.99,size,size*.774),R(u(0,6),u(-.349,.216),u(-.33,.218)))
        for i in range(16):
            x=u(-.841,.77);y=u(-.82,.694)
            nature.rod(pick([lantern,red]),(x,y,.12),(x+.13,y,.524),.062,5,.005)
    mason.done('Hearth',.011)
    if nature.v:nature.done('Flowers')
    for k in range(1 if kind in [1,5] or draft else 10):
        for move in moves:move(k)
        render(dest/('tile%d-%d.png'%(kind,k)))
    for obj in set(bpy.data.objects)-old:bpy.data.objects.remove(obj,do_unlink=True)
if '--town' in args:
    for i in range(1,6):town(i)
def floats():
    for n in range(3):
        old=set(bpy.data.objects)
        ortho(232,262,106,scale=.65)
        island=Model();nature=Model()
        for i in range(41):
            a=tau*i/41;d=u(.5,3.44)
            x=d*cos(a);y=d*sin(a)
            outcrop(island,i%6==0,x,y,u(-.93,.039),u(.88,1.671),u(2.1,5.2))
        for i in range(14):spruce(nature,u(-2.5,1.9),u(-1.4,2.028),.028,u(.615,2.37))
        if n==0:
            for x,y,d in [(-1.61,-.772,.966),(.456,1.383,1.349),(-1.289,1.421,1.138),(.81,-.779,.615)]:
                post(island,(x,y,.104),d,True)
        if n==1:
            tree(nature,.419,.126,.189,4.07,leafs[3])
            cabin(island,(.92,-.317,.182),.767)
        if n!=1:fall(nature,.179,-2.874,-.477,.935,4.4)
        island.done('Outpost',.022);nature.done('Cliffside pines')
        render(dest/('skerry%d.png'%n))
        for obj in set(bpy.data.objects)-old:bpy.data.objects.remove(obj,do_unlink=True)
    ortho(148,192,153,scale=.65)
    bag=Model()
    for j in range(20):
        a=tau*j/20
        bag.ball([red,bone,coral,gold][j%4],(.66*cos(a),.66*sin(a),2.937),(.78,.306,1.7),19,11,True,R(z=a))
    bag.rod(clay,(0,0,1.198),(0,0,1.745),.41,16,.931)
    bag.ring(gold,(0,0,1.351),Z,.551,.053,27)
    bag.ball(lantern,(0,0,1.142),.256)
    for i in range(4):
        a=i*tau/4+pi/4
        bag.rod(wood,(cos(a)*.621,sin(a)*.621,.327),(cos(a)*.581,sin(a)*.581,1.327),.032,6)
    bag.box(wood,(0,0,.122),(.953,.953,.52))
    bag.box(bronze,(0,0,.351),(1,1,.126))
    bag.done('Firefly')
    render(dest/'balloon.png')
if '--floats' in args:floats()
