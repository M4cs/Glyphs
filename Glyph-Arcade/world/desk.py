"""The Recursor cabinet and the room around it. Dolly down the optical axis.
The real monitor aperture is exactly 2 x 1.125 at y = 0. Its perspective
projection gives the next recursive stage in ending-art.mjs."""
from pathlib import Path
import sys,json
sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import *
import marquee
args=sys.argv[sys.argv.index('--')+1:]
draft='--draft' in args
s=fresh(768 if draft else 1536,432 if draft else 864,94,11 if draft else 35,False,-.122)
s.cycles.diffuse_bounces=2;s.cycles.max_bounces=5;s.cycles.sample_clamp_indirect=6
sky('0f1639',.39)
glow(.367,.298,1.02,1.096,.018)
seed=random.Random(178)
pick=seed.choice;u=seed.uniform;rand=seed.randint
def mat(n,c,b=None,r=.55,m=.17,e=0,scale=28):
    return material(n,c,r,m,e,texture=b,bump=.00067 if b else 0,scale=scale)
def neon(c,b):return mat('Light',c,r=.219,m=.37,e=b)
gum=mat('Grips','191521','0b0a0f',.8)
void=mat('Black','080810',r=.315)
navy=mat('Trim','242640','111125',.414)
ebony=mat('Bed','130e22','201526',.39,.22)
silver=mat('Steel','c6d0ef',r=.218,m=.885)
charcoal=mat('Grille','3f485a','101626',.316,.47)
shell=mat('Console','ffebbc','c9b29a',.488)
porcelain=mat('Keys','fff4d4','ded0b5',.34)
gray=mat('Smoke','9691a0','5d5b68',.43)
lamp=mat('Enamel','ed4912',r=.165,m=.59)
mustard=mat('Enamel 2','ffab2e',r=.24,m=.3)
red=mat('Red','f63815',r=.27,m=.29)
teal=mat('Teal','157e94','15384f')
rose=mat('Rose','ad1a54')
walnut=mat('Walnut','8e4b2b','412532',.421,.15,0,8)
wood=mat('Hard maple','c77d42','6e3926',.47,.086,0,7)
stone=mat('Stone wall','1b1633','12111d',.89,.05,0,5)
green=mat('Palm','88ba27','187362',.394)
green2=mat('Jade','129370','126363',.42)
blue=neon('26cfff',4.8)
bulb=neon('ffab40',7)
ember=neon('ff440b',4.4)
pink=neon('fe2190',4.15)
mint=neon('06ff9c',4)
cream=neon('ffe8bc',3)
tube=neon('1c394e',.537)
case=Model();parts=Model();letters=Model();trim=Model();gear=Model();desk=Model();room=Model();boxes=Model();city=Model()
def mark(m,word,loc,q,rot=None,dst=letters):
    label=Model();marquee.insignia(label,word,q,m)
    dst.copy(label,loc,rot)
def cable(m,points,r,model=gear):
    data=[Vector(points[0])]+[Vector(p) for p in points]+[Vector(points[-1])]
    for i in range(1,len(data)-2):
        a,b,c,d=data[i-1:i+3]
        last=b
        for j in range(1,9):
            t=j/8
            here=(b*2+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(d-a+3*(b-c))*t**3)*.5
            model.rod(m,last,here,r,7);last=here
# A 16:9 glass opening, air intake along the top and a deep rear collar.
z=1.222
case.box(gray,(0,1.018,z-.023),(2.294,1.036,1.582))
case.box(shell,(0,.419,z-.091),(2.429,.845,1.803))
case.box(shell,(0,.033,z-.092),(2.511,.291,1.854))
case.box(ebony,(0,-.131,z),(2.266,.086,1.363))
case.box(gum,(0,-.176,z),(2.144,.041,1.252))
case.box(void,(0,-.191,z),(2.062,.029,1.184))
# Front surface y=0 after parent offset. Model the screen inset and keep its
# outline continuous. A cool diffuse source bounces onto keys and desk.
parts.box(tube,(0,-.216,z),(2.0,.027,1.125))
parts.box(void,(0,-.111,.336),(2.113,.03,.029))
for sg in [-1,1]:
    for j in range(23):
        trim.box(charcoal,(sg*(.772+j*.014),-.123,.426),(.008,.029,.126))
        trim.box(gum,(sg*1.192,.461+j*.031,z+.745),(.038,.021,.172))
    for j in range(28):
        trim.box(charcoal,(sg*(.102+j*.035),.283,z+.821),(.016,.589,.038))
    case.box(ebony,(sg*.692,.34,.14),(.538,.661,.232))
    case.box(gum,(sg*.692,.337,.052),(.584,.73,.102))
    case.box(shell,(sg*1.112,.377,.186),(.142,.843,.311))
parts.box(ebony,(0,-.143,.434),(1.339,.051,.169))
parts.box(gray,(.399,-.179,.438),(.415,.058,.129))
for j in range(5):trim.box(porcelain,(.236+j*.072,-.225,.437),(.064,.059,.085))
gear.rod(charcoal,(.725,-.123,.43),(.725,-.211,.43),.088,32)
gear.rod(red,(.725,-.209,.43),(.725,-.229,.43),.062,32)
gear.ball(mint,(.664,-.195,.53),.022)
gear.ball(blue,(.597,-.222,.431),.013)
mark(cream,'RECURSOR',(-.146,-.179,.435),.0125)
# Four coloured diagonal inlays.
for j,m in enumerate([red,mustard,teal,blue]):
    trim.box(m,(-.599+.046*j,-.181,.435),(.025,.016,.099),R(y=.227))
for m in [case.done('Screen shell',.056,5),parts.done('Display',.013,3),gear.done('Lamps'),letters.done('Phosphor'),trim.done('Vents',.002)]:
    m.location.y=.2295
gear=Model();letters=Model();trim=Model()
desk.box(walnut,(0,-.132,-.131),(9.5,4.594,.238))
for i in range(8):
    desk.box(wood if i%2 else walnut,(0,-2.118+i*.543,-.04),(9.656,.538,.077))
desk.box(ebony,(0,-1.384,.017),(4.54,1.94,.033))
# Mechanical keyboard with sculpted keycaps, orange return and four arrow keys.
base=Model()
base.box(shell,(0,-1.242,.108),(2.348,.796,.156))
base.box(gum,(0,-1.262,.178),(2.244,.719,.075))
for j in range(5):
    y=-1.567+j*.143
    start=-1.069
    row=[1.43,1.15,1.21,5.79,1.1,1,1,1,1] if j==0 else [1.86]+[1]*11+[1.701] if j==1 else [1.585]+[1]*11+[2.042] if j==2 else [1.43]+[1]*12+[1.173] if j==3 else [1]*13+[1.573]
    for k,size in enumerate(row):
        w=.1457*size
        x=start+w*.5
        accent=j==2 and k==len(row)-1 or j==4 and k==0
        top=red if accent else mustard if j==0 and k>=6 else gray if size>1.09 and size<4 else porcelain
        zz=.241+.008*j
        base.box(top,(x,y,zz),(w-.009,.13,.109),R(x=-.04))
        if j>0 and k>0 and size<1.1:
            c=['','ZXCVBNM12305','ASDFGHJKLJX','QWERTYUIOP17','1235012370127'][j][k-1]
            mark(navy,c,(x,y-.011,zz+.044),.006,R(x=-pi/2))
        start+=w
base.done('Keyboard',.017,3)
gear.ball(porcelain,(1.494,-1.338,.113),(.216,.337,.131),32,12,True,R(z=-.147))
gear.rod(gray,(1.5,-1.295,.242),(1.498,-1.159,.228),.026,12)
cable(gum,[(1.51,-1.07,.102),(1.509,-.821,.045),(1.284,-.515,.047),(1.429,.074,.034),(1.14,.608,.061)],.021)
cable(ebony,[(-.864,-.949,.097),(-1.379,-.781,.068),(-1.243,-.072,.034),(-.803,.858,.066)],.022)
# The desktop has a pair of squat drivers and tall ribbed enclosures.
for sg in [-1,1]:
    x=sg*1.563;y=.473
    desk.box(ebony,(x,y,.526),(.525,.682,1.049))
    desk.box(navy,(x,y-.339,.532),(.475,.053,.999))
    for r,h in [(.189,.329),(.122,.791)]:
        gear.rod(gum,(x,y-.366,h),(x,y-.382,h),r*1.064,32)
        gear.ring(silver,(x,y-.385,h),Y,r,.012,32,8)
        gear.rod(charcoal,(x,y-.386,h),(x,y-.373,h),r*.884,32,r*.496)
        gear.ball(ebony,(x,y-.406,h),(r*.48,.04,r*.48),24,10)
        gear.ring(mustard,(x,y-.408,h),Y,r*.531,.012,32,6)
    gear.ball(blue if sg>0 else ember,(x,.09,.103),.016)
    for k in range(4):
        gear.ball(silver,(x+(.191 if k%2 else -.191),.111,.1+(.844 if k>1 else .001)),.013)
# Desk light: heavy foot, hinge arms, rolled shade and warm emitter.
gear.rod(ebony,(-2.32,-.196,.015),(-2.32,-.196,.128),.398,33,.326)
gear.rod(lamp,(-2.32,-.196,.086),(-2.32,-.196,.174),.338,33,.203)
pins=[(-2.32,-.196,.137),(-2.619,-.151,1.177),(-1.987,-.179,1.991)]
for a,b in zip(pins,pins[1:]):
    for j in [-1,1]:
        gear.rod(silver,Vector(a)+Vector((j*.052,0,0)),Vector(b)+Vector((j*.052,0,0)),.024,10)
    gear.rod(ebony,Vector(b)+Vector((0,-.078,0)),Vector(b)+Vector((0,.078,0)),.107,15)
    gear.ball(lamp,Vector(b)+Vector((0,-.083,0)),.066)
axis=Vector((.337,-.344,-.872)).normalized()
p=Vector(pins[-1]);q=p+axis*.501
gear.rod(lamp,p,q,.143,36,.45)
gear.ring(mustard,q,axis,.448,.016,42,8)
gear.rod(bulb,q,q+axis*.019,.41,36,.394)
gear.ball(cream,q+axis*.047,.149,20,10)
light(q+axis*.161,110,'ff8838',.398)
light((-2.036,-1.083,1.57),69,'ff7d22',1.062,(-2,-.12,.114))
# A ceramic coffee cup, pencils and a fern in a fluted planter.
for a in range(16):
    t=tau*a/16
    gear.rod(teal,(2.246+.256*cos(t),.061+.256*sin(t),.008),(2.246+.334*cos(t),.061+.334*sin(t),.633),.069,8,.079)
gear.rod(green2,(2.246,.061,.016),(2.246,.061,.631),.247,20,.317)
def frond(b,a,h,w,lift,j):
    center=Vector(b);forward=Vector((sin(a),cos(a),0));side=Vector((cos(a),-sin(a),0))
    prev=None
    for k in range(10):
        f=k/9
        p=center+forward*h*f*f+Vector((0,0,lift*(1.4*f-.742*f*f)))
        p.z+=.227*sin(pi*f)
        width=sin(pi*f)*w*(.661+.548*f)
        vs=[p+side*width,p+Vector((0,0,.03)),p-side*width]
        if prev:
            gear.flat(green2 if j%3 else green,prev[0],prev[1],vs[1],vs[0])
            gear.flat(green if j%2 else green2,prev[1],prev[2],vs[2],vs[1])
            gear.rod(green,prev[1],vs[1],.007,6)
        prev=vs
for j in range(27):frond((2.24,.08,.543),u(0,tau),u(.21,.965),u(.071,.171),u(.229,1.672),j)
mug=Vector((1.974,-.755,.04))
gear.rod(lamp,mug,mug+Vector((0,0,.431)),.197,32,.238)
gear.ring(porcelain,mug+Vector((0,0,.429)),Z,.227,.014,32)
gear.rod(ebony,mug+Vector((0,0,.426)),mug+Vector((0,0,.429)),.216,32)
gear.ring(lamp,mug+Vector((.248,0,.211)),Y,.133,.035,24,10)
mark(porcelain,'XP',(1.974,-.979,.247),.015)
for k in range(3):
    p=Vector((-1.511-.069*k,-.539-.117*k,.063+.048*k))
    r=R(z=.311-.172*k)
    trim.box([teal,rose,navy][k],p,(.56,.5,.04),r)
    trim.box(gray,p+r@Vector((0,.159,.027)),(.303,.147,.021),r)
    trim.box(porcelain,p+r@Vector((0,-.084,.025)),(.432,.24,.013),r)
    trim.box(red,p+r@Vector((0,-.153,.034)),(.435,.044,.01),r)

# Behind the desk: deep violet apartment blocks and flyovers beyond the glass.
room.box(stone,(0,12.08,1.78),(37,.306,29))
for i in range(28):
    x=u(-13,13);y=u(4.681,10.742);d=u(.74,1.958);h=u(3.1,10.7)
    city.box(pick([navy,stone,void]),(x,y,h*.5-4.733),(d,d,h))
    tone=pick([blue,pink,ember,cream])
    for k in range(int(h/.295)):
        for j in range(6):
            if rand(0,6)>2:continue
            city.box(tone if rand(0,6) else cream,(x+(j-2.5)*d/6,y-d*.52,k*.295-4.733),(d*.097,.04,.093))
    if i%5==0:city.box(tone,(x-d*.487,y-d*.526,h*.5-4.733),(.039,.053,h))
    city.ball(ember,(x,y,h-4.631),.049,8,5)
for x in [-4.176,-2.618,-.637,1.361,3.551]:
    room.box(ebony,(x,2.546,1.879),(.113,.193,5.292))
room.box(silver,(0,2.472,1.871),(13.028,.089,.058))
room.box(stone,(-4.929,1.769,1.222),(2.529,.421,7.22))
room.box(stone,(4.929,1.769,1.222),(2.529,.421,7.22))
room.box(stone,(0,2.211,3.657),(14.71,.23,.63))
for j in range(9):
    room.box(navy,(0,2.249,3.58-.112*j),(12.131,.271,.034),R(x=.185))
for j in [-1,1]:
    room.rod(gray,(j*2.732,2.216,3.62),(j*2.732,2.216,2.691),.006,6)
# Books, magnetic tapes and lights at the sides of the composition.
for j in [-1,1]:
    x=j*3.305
    for k in range(4):
        y=1.221;z0=k*.814+.07
        boxes.box(walnut,(x,y,z0),(1.37,.672,.074))
        for dx in [-.624,.624]:boxes.box(navy,(x+dx,y,z0+.417),(.065,.691,.832))
        for i in range(10):
            m=pick([rose,teal,void,gray,red,mustard,gum,lamp,navy])
            xx=x+(i-4.5)*.109
            h=u(.423,.719)
            boxes.box(m,(xx,y,z0+h/2+.035),(.101,.573,h))
            boxes.box(porcelain,(xx,y-.289,z0+h*.799),(.076,.025,.113))
            boxes.box(mustard if rand(0,4) else red,(xx,y-.284,z0+.13),(.096,.029,.04))
    room.rod(blue if j>0 else pink,(x-j*.729,.927,.155),(x-j*.729,.927,2.942),.019,8)
for i in range(28):
    x=-3.884+i*.284
    y=1.533
    p=(x,y,2.815+.176*sin(x*1.911))
    if i:room.rod(gum,last,p,.013,6)
    room.ball(pick([bulb,blue,pink,cream]),(x,y,p[2]-.048),u(.037,.073),12,7)
    last=p
# Two coloured objects left by the player on the monitor: a miniature
# space rocket and a faceted crystal. All the geometry is original.
p=Vector((.812,.416,2.065))
gear.rod(lamp,p,p+Vector((0,0,.243)),.044,12,.094)
gear.rod(shell,p+Vector((0,0,.243)),p+Vector((0,0,.408)),.096,12,.067)
gear.rod(lamp,p+Vector((0,0,.408)),p+Vector((0,0,.579)),.067,12,.001)
for a in [0,2.094,4.189]:
    gear.rod(red,p+Vector((.137*cos(a),.137*sin(a),-.021)),p+Vector((.055*cos(a),.055*sin(a),.234)),.041,7)
gear.ball(blue,p+Vector((0,-.083,.308)),.035)
p=Vector((-.769,.416,2.069))
gear.rod(navy,p,p+Vector((0,0,.088)),.123,8)
gear.rod(pink,p+Vector((0,0,.079)),p+Vector((0,0,.211)),.021,6,.124)
gear.rod(pink,p+Vector((0,0,.21)),p+Vector((0,0,.352)),.124,6,.009)
# Warm and cool practical lighting.
light((-.211,-.391,1.314),58,'66daff',1.471,(0,-2.014,.115))
light((1.212,-1.761,2.428),53,'5c94ff',2.07,(0,.411,.792))
light((-1.147,-2.312,2.515),44,'ffb458',2.27,(0,.353,.79))
light((1.864,1.473,2.24),229,'5365ff',1.62,(1.42,.038,.473))
light((2.789,.421,1.27),34,'32faff',.543)
light((-2.36,1.15,2.26),127,'ff2a76',1.72,(-1.321,.364,.761))
light((-.643,1.171,2.934),57,'ff557a',1.96,(-.137,.164,1.493))
gear.done('Little things')
desk.done('Maple',.024,4)
letters.done('Etching')
trim.done('Cartridges',.006,3)
room.done('Window')
boxes.done('Shelves',.008)
city.done('Tower blocks')
cam=camera((0,-6,z),(0,0,z),43)
cam.data.dof.use_dof=True
cam.data.dof.aperture_fstop=1.261
positions=[]
def scene(index):
    k=index/24
    dolly=k*k*(3-2*k)
    w=round(768/(1+1.909*dolly))
    d=43/36*2*768/w
    point(cam,(0,-d,z),(0,0,z))
    cam.data.dof.focus_distance=d
    positions.append(w)
    if not draft or index in [6,14,24]:
        render(OUT/'desk'/('%03d.jpg'%index))
for i in range(25):scene(i)
(OUT/'desk'/'aperture.json').write_text(json.dumps(positions))
