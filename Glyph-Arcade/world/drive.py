"""AFTERBURN. Wet industrial night circuit and skyline.
The road, gantries, luminous city and cable bridge are built as 3D meshes.
Camera station and lane are independent quantities in the compiled game.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import *
args=sys.argv[sys.argv.index('--')+1:]
draft='--draft' in args
S=fresh(768,432,94,4 if draft else 13,exposure=-.43)
S.cycles.diffuse_bounces=1
S.cycles.volume_bounces=0
S.cycles.max_bounces=3;S.cycles.glossy_bounces=2
S.cycles.sample_clamp_indirect=8
from math import atan2
seed=random.Random(123456)
u=seed.uniform;pick=seed.choice;rand=seed.randint
# Low saturated blue twilight, brighter along the waterline.
bg=S.world.node_tree
tex=bg.nodes.new('ShaderNodeTexCoord')
split=bg.nodes.new('ShaderNodeSeparateXYZ')
ramp=bg.nodes.new('ShaderNodeValToRGB')
mapping=bg.nodes.new('ShaderNodeMath')
mapping.operation='MULTIPLY_ADD';mapping.inputs[1].default_value=-1.5;mapping.inputs[2].default_value=.53
bg.links.new(tex.outputs['Normal'],split.inputs[0])
bg.links.new(split.outputs[2],mapping.inputs[0])
bg.links.new(mapping.outputs[0],ramp.inputs[0])
for i,(position,c) in enumerate([(0,'040827'),(.32,'1c265c'),(.495,'412578'),(.56,'864c9d'),(.68,'242150'),(1,'060926')]):
    pt=ramp.color_ramp.elements[i] if i<2 else ramp.color_ramp.elements.new(position)
    pt.position=position;pt.color=color(c)
bg.links.new(ramp.outputs[0],bg.nodes.get('Background').inputs[0])
bg.nodes['Background'].inputs[1].default_value=1.22
glow(.329,.31,.85,1.19,.044)
def neon(name,c,v=4):return material(name,c,.26,.28,v)
night=material('Void','080b1b',.39,.3)
rubber=material('Elastomer','090d18',.31,.06)
iron=material('Iron','1c2947',.25,.64,texture='0d1625',scale=4,bump=.005)
alu=material('Silver','7d829a',.24,.8)
pearl=material('Bone','c0ddfb',.28,.52)
coral=material('Red','be0e35',.26,.56)
asphalt=material('Tarmac','343d51',.226,.39,texture='090c16',scale=1.07,bump=.0038)
# Alternating patches of water and rough tarmac, at real-world scale.
nt=asphalt.node_tree
bsdf=nt.nodes.get('Principled BSDF')
bsdf.inputs['Coat Weight'].default_value=.61
tex=nt.nodes.new('ShaderNodeTexCoord')
noise=nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value=1.73
noise.inputs['Detail'].default_value=7
vec=nt.nodes.new('ShaderNodeVectorMath');vec.operation='MULTIPLY';vec.inputs[1].default_value=(.65,1.46,1.)
nt.links.new(tex.outputs['Object'],vec.inputs[0]);nt.links.new(vec.outputs[0],noise.inputs['Vector'])
ramp=nt.nodes.new('ShaderNodeValToRGB')
for i,(p,v) in enumerate([(.372,.029),(.59,.33)]):
    ramp.color_ramp.elements[i].position=p
    ramp.color_ramp.elements[i].color=(v,v,v,1)
nt.links.new(noise.outputs[0],ramp.inputs[0]);nt.links.new(ramp.outputs[0],bsdf.inputs['Coat Roughness'])
white=neon('Xenon','c1f6ff',6)
hot=neon('Pink','ff0a69',5.6)
mint=neon('Cyan','0bfaff',5.4)
sun=neon('Yellow','ffd84c',5)
blue=neon('Blue','216aff',5.2)
red=neon('Rear','ff2e13',5)
lilac=neon('Lilac','be27ff',4.7)
paint=neon('Paint','c2dde4',.6)
amber=neon('Amber','ffa230',1.82)
skyglass=[material('Glass'+str(i),c,.22,.61,.08) for i,c in enumerate(['10234b','10101c','0c223b','061730','0e0a22'])]
windows=[]
for c in ['46c2f2','466cbd','d98d7c','6bb5f6','a8d7ff','ffa9d0','b988ff']:
    windows.append([neon('Soft',c,v) for v in [.43,1.11,2.38]])
neons=[blue,blue,white,mint,hot,hot,lilac,sun,red]
road=Model();edge=Model();lights=Model();build=Model();glass=Model();detail=Model();ads=Model();far=Model();bridge=Model()
# Winding street climbs through a tunnel and arcs out over the bay.
last=336
stride=1.85
finish=last*stride
def offset(t):
    return 29*sin(t*.022+.3)+12*sin(t*.044+3.2)+7*sin(t*.009)
def zcoord(t):
    return 5.3*sin(t*.018-.9)+3.7*sin(t*.036-2.05)+.77*sin(t*.059)
def facing(t):
    return -math.atan((offset(t+.04)-offset(t-.04))/.08)
def incline(t):
    return math.atan((zcoord(t+.1)-zcoord(t-.1))/.2*cos(facing(t)))
def bend(t):return (facing(t+4)-facing(t-4))/8
def roll(t):return max(-.143,min(.143,4.6*bend(t)))
def mat(t,bank=True):return R(facing(t),incline(t),roll(t) if bank else 0)
def centre(t):return Vector((offset(t),t,zcoord(t)))
def pt(t,x=0,h=0,y=0):return centre(t)+mat(t)@Vector((x,y,h))
def tile(batch,m,t,x,h,w,l,d,y=0,extra=None):
    rot=mat(t)
    batch.box(m,pt(t,x,h,y),(w,l,d),rot@extra if extra else rot)
def strip(batch,m,a,b,x1,x2,z1,z2):
    batch.flat(m,pt(a,x1,z1),pt(a,x2,z2),pt(b,x2,z2),pt(b,x1,z1))
def arch(a,side=1):return (-2.5<a<39) or 188<a<296 or (437<a<518 and side>0)
def luminous(t):
    return (mint,hot) if t<125 else (hot,lilac) if t<182 else (red,blue) if t<300 else (mint,mint) if t<424 else (sun,hot) if t<539 else (blue,hot)
for i in range(-23,362):
    t=i*2;a=t;b=t+2
    # Split the road surface into four strips to minimise twisting at turns.
    for j in range(4):
        strip(road,asphalt,a,b,-6.68+3.34*j,-3.34+3.34*j,0,0)
    for j,sg in enumerate([-1,1]):
        tint=luminous(t)[j]
        if i%4==0:strip(road,paint,a,b,sg*1.946,sg*2.071,.022,.022)
        strip(road,amber,a,b,sg*5.73,sg*5.86,.018,.018)
        strip(road,rubber,a,b,sg*6.15,sg*6.46,.018,.026)
        strip(edge,iron,a,b,sg*6.18,sg*6.48,.044,.314)
        strip(edge,night,a,b,sg*6.48,sg*6.57,.31,1.1)
        strip(edge,alu,a,b,sg*6.57,sg*6.62,1.1,1.22)
        strip(edge,iron,a,b,sg*6.6,sg*7.1,1.22,1.216)
        strip(edge,tint,a,b,sg*6.43,sg*6.47,.32,.382)
        strip(edge,tint,a,b,sg*6.48,sg*6.49,1.02,1.071)
        strip(edge,tint,a,b,sg*6.02,sg*6.076,.04,.04)
        if i%4==0:tile(edge,white,t,sg*5.41,.044,.08,1.2,.021)
        tile(edge,alu if i%2 else iron,t,sg*6.13,.079,.136,1.73,.075)
        if i%2==0:
            tile(edge,iron,t,sg*6.49,.724,.292,.135,1.136)
            tile(edge,white if i%6==0 else tint,t,sg*6.339,.722,.035,.096,.211)
            tile(edge,night,t,sg*6.477,.62,.159,.81,.21)
        if i%4==1:
            for k in range(4):
                tile(edge,tint,t,sg*6.385,.744,.05,.159,.425,(k-1.5)*.331,R(x=-.39))
        # Rain-soaked seams on the expressway, crash barriers and railings.
        if i%6==1:
            for n in range(2):strip(edge,rubber,a+n*.22,a+.056+n*.22,sg*.14,sg*6,.017,.017)
        if i%3==0:
            tile(edge,iron,t,sg*6.883,1.713,.142,.145,1.37)
            tile(edge,tint,t,sg*6.813,2.158,.161,.189,.18)
        for z0 in [1.421,1.954,2.194]:
            edge.rod(alu,pt(t,sg*6.862,z0),pt(b,sg*6.862,z0),.035,6)
        if arch(t,sg):
            strip(edge,iron,t,b,sg*7.13,sg*7.3,.01,8.48)
            strip(edge,iron,t,b,sg*7.38,-sg*.11,8.09,8.09)
            for z in [1.52,4.71,7.86]:
                strip(edge,tint,t,b,sg*7.018,sg*7.031,z,z+.068)
            for x0 in [1.582,4.43,5.52]:
                strip(edge,tint if x0!=4.43 else white,t,b,sg*x0,sg*(x0+.076),7.925,7.925)
            if i%4==0:
                tile(edge,night,t,sg*6.91,4.86,.633,.667,6.274)
                tile(edge,alu,t,sg*5.868,6.983,.69,.65,2.99,0,R(y=sg*-.826))
                tile(edge,tint,t,sg*5.769,6.972,.346,.841,2.625,0,R(y=sg*-.826))
                tile(edge,iron,t,sg*3.14,7.778,6.521,.781,.437)
                tile(edge,white,t,sg*2.949,7.533,6.025,.184,.064)
                tile(edge,tint,t,sg*6.55,4.213,.097,.69,3.741)
                tile(edge,tint,t,sg*6.35,1.59,.074,.187,1.427)
            elif i%4==2:
                tile(edge,tint,t,sg*7.021,3.037,.094,3.027,1.337)
                tile(edge,night,t,sg*6.939,3.037,.094,2.795,1.213)
                for p in [-.8,0,.8]:
                    for sign in (-1,1):
                        tile(edge,white,t,sg*6.839,3.037+sign*.229,.071,.127,.74,p,R(x=sign*.904))
        elif i%9==0:
            e=pt(t,sg*6.692,1.09);b1=pt(t,sg*7.011,6.818);c=pt(t,sg*4.194,7.34)
            edge.rod(iron,e,b1,.151,9,.097)
            edge.rod(alu,b1,c,.093,8,.053)
            edge.rod(tint,pt(t,sg*6.863,6.683),pt(t,sg*4.369,7.181),.059,7)
            tile(lights,iron,t,sg*4.221,7.243,1.341,.418,.159)
            tile(lights,white,t,sg*4.221,7.153,1.244,.356,.057)
            tile(lights,tint,t,sg*6.736,3.29,.12,.124,2.735)
            if i%18==0:light(pt(t,sg*4.20,6.995),335,'38c6ff' if sg<0 else 'ff4f92',1.34,pt(t,sg*3.9,.1))
    if i%8==0:
        tile(edge,night,t,0,-1.7,15.,1.,1.687)
        tile(edge,iron,t,0,-18.6,3.11,2.4,34.11)
    if 182<t<295 and i%6==0:light(pt(t,0,7.26),344,'876dff' if i%12 else 'ff654f',2.51,pt(t,0,0))

# Luminous road signs and wayfinding. An original bitmap alphabet on gantries.
font={
 'A':'0e11111f111111','B':'1e11111e11111e','C':'0f10101010100f','D':'1e11111111111e','E':'1f10101e10101f',
 'F':'1f10101e101010','G':'0f10101311110f','H':'1111111f111111','I':'0e04040404040e','J':'0702020212120c',
 'K':'11121418141211','L':'1010101010101f','M':'111b1515111111','N':'11191915131311','O':'0e11111111110e',
 'P':'1e11111e101010','Q':'0e11111115120d','R':'1e11111e141211','S':'0f10100e01011e','T':'1f040404040404',
 'U':'1111111111110e','V':'11111111110a04','W':'11111115151b11','X':'11110a040a1111','Y':'11110a04040404',
 'Z':'1f01020408101f','0':'0e11131519110e','1':'040c040404040e','2':'0e11010204081f','3':'1e01010e01011e',
 '5':'1f101e0101011e','7':'1f010204040404','9':'0e11110f01010e','/':'01010204081010',' ':'00000000000000'
}
def insignia(batch,word,step,m):
    for i,ch in enumerate(word):
        for j,val in enumerate(bytes.fromhex(font[ch])):
            for k in range(5):
                if val&(16>>k):
                    batch.box(m,((6*i+k-3*len(word)+1)*step,-.012,(3-j)*step),(.96*step,.027,.956*step))
def slogan(word,w,back,ink,trim):
    panel=Model();q=w/(6*len(word)+4);h=10.6*q
    panel.box(iron,(0,.26,0),(w+.26,.37,h+.26))
    panel.box(back,(0,.087,0),(w,.149,h))
    panel.box(trim,(0,-.016,-h*.513),(w,.091,.084))
    panel.box(trim,(0,-.016,h*.513),(w,.091,.084))
    insignia(panel,word,q,ink)
    return panel,h
def gate(t,message,m):
    panel,h=slogan(message,10.283,night,white,m)
    for sg in [-1,1]:
        tile(ads,iron,t,sg*6.67,4.462,.494,.75,7.776)
        tile(ads,m,t,sg*6.42,4.462,.147,.792,7.844)
        tile(ads,alu,t,sg*5.727,6.149,.331,.559,2.41,0,R(y=-.81*sg))
        tile(ads,m,t,sg*5.635,6.149,.178,.669,2.321,0,R(y=-.81*sg))
        for j in range(5):
            tile(ads,m,t,sg*(6.16-.164*j),6.99,.091,.192,.958,-.44,R(y=sg*.21))
    tile(ads,iron,t,0,7.147,13.953,.753,1.52)
    tile(ads,white,t,0,6.218,10.741,.33,.069)
    ads.copy(panel,pt(t,0,7.17,-.63),mat(t))
    for i in range(10):
        tile(ads,paint if i%2 else night,t,(i-4.5)*1.1,.041,1.099,.443,.013)
        tile(ads,night if i%2 else paint,t,(i-4.5)*1.1,.041,1.099,.443,.013,.443)
for t,msg,m in [(26,'AFTERBURN',hot),(106,'METRO / 01',mint),(179,'REDLINE',red),(276,'GO / GO',blue),(391,'ORBIT',mint),(532,'SECTOR 3',lilac),(finish+9,'FINISH',sun),(finish+38,'VICTORY',hot)]:gate(t,msg,m)
# Pods of alternating illuminated uprights and ad panels.
for t in range(6,697,18):
    for sg in [-1,1]:
        if arch(t,sg) or 301<t<423:continue
        neon1=pick(neons)
        if t%36==6:
            ads.box(iron,pt(t,sg*9.515,-.485),(1.37,1.29,9.882),mat(t))
            panel,h=slogan(pick(['FUSE','ECHO','ZERO','BOOST','STORM','TURBO','AXIS','GO / 2','NEON','ARC','NOVA','RELAY']),u(4.7,8.7),night,neon1,neon1)
            ads.copy(panel,pt(t,sg*10.25,u(3.15,5.23)),mat(t)@R(z=sg*-1.01))
        elif abs(bend(t))>.007:
            # luminous chevrons
            tile(ads,iron,t,sg*7.871,3.086,.214,6.24,1.854)
            way=1 if sg*bend(t)<0 else -1
            for j in range(3):
                for h in [-1,1]:
                    tile(ads,sun,t,sg*7.684,3.086+h*.363,.124,.302,1.16,(j-1)*1.866,R(x=h*.819*way))
# Cable-stayed bridge across the luminous bay.
for t in [325,364,403]:
    for sg in [-1,1]:
        p=pt(t,sg*7.72,-2.5);q=pt(t,sg*4.1,31.52)
        bridge.rod(iron,p,q,1.139,7,.487)
        bridge.rod(mint,pt(t,sg*6.734,.44,-.7),pt(t,sg*3.665,31.246,-.38),.075,6,.065)
        bridge.rod(blue,pt(t,sg*8.55,-.34),pt(t,sg*4.391,31.246),.123,6,.075)
        bridge.ball(red,pt(t,sg*4.13,31.99),.26,12,6)
        for n in range(1,10):
            for side in [-1,1]:
                lo=pt(t+side*n*2.23,sg*7.11,.68)
                hi=pt(t,sg*(6.62-2.46*n/10),10.8+n*2.14)
                bridge.rod(mint if n%3==0 else pearl,lo,hi,.063,6)
    for j in range(3):tile(bridge,iron if j%2==0 else mint,t,0,21.654+j*.732,11.522,.954,.416)
    tile(bridge,iron,t,0,14.076,12.995,1.556,.687)
    tile(bridge,white,t,0,13.734,12.997,.513,.077)
# Full height city. Each building has a random window grid with variations
# per office floor, service decks, painted corner spines, HVAC and antennas.
def tower(x,y,z,w,d,h,close=False,main=False):
    base=pick(skyglass);rim=pick(neons)
    build.box(base,(x,y,z+h/2),(w,d,h))
    if close:
        for sg in [-1,1]:
            build.box(iron,(x+sg*w*.482,y-d*.507,z+h*.5),(.419,.381,h+.415))
            build.box(alu,(x+sg*w*.46,y-d*.514,z+h*.5),(.061,.426,h))
            if rand(0,1):
                build.box(rim,(x+sg*w*.483,y-d*.52,z+h*.5),(.108,.487,h))
    if main or rand(0,3)==0:
        build.box(rim,(x,y,z+h-.942),(w+.319,d+.243,.34))
        for i in range(1,5):
            build.box(rim if i==3 else iron,(x,y,z+h-i*1.428),(w+.09,d+.102,.135))
    tinted=pick(windows)
    floor=u(2.49,3.84);storeys=int(h/floor)
    nlines=rand(3,9)
    for j in range(storeys):
        zi=z+floor*(j+.49)
        if zi<-7 or rand(0,13)==0:continue
        if rand(0,10)==0:
            build.box(pick([iron,rim,iron]),(x,y,zi),(w+.204,d+.263,.176 if rand(0,4) else .478))
            continue
        bright=rand(0,2)
        m=tinted[bright]
        for side in [0,-1 if x>offset(y) else 1]:
            width=(w if side==0 else d)
            cols=max(2,int(width/(2.069 if close else 3.29)))
            pitch=width/cols
            for i in range(cols):
                if rand(0,5)>=4 or j%nlines==0:continue
                v=(i-(cols-1)*.5)*pitch
                a=pick([.44,.6,.6,.76,.84])*pitch
                b=(.36 if close else .52)*floor
                mm=m if rand(0,5) else pick(pick(windows))
                if side==0:
                    yy=y-d/2-.047
                    glass.flat(mm,(x+v-a/2,yy,zi-b/2),(x+v+a/2,yy,zi-b/2),(x+v+a/2,yy,zi+b/2),(x+v-a/2,yy,zi+b/2))
                else:
                    xx=x+side*(w/2+.034)
                    glass.flat(mm,(xx,y+v-a/2,zi-b/2),(xx,y+v+a/2,zi-b/2),(xx,y+v+a/2,zi+b/2),(xx,y+v-a/2,zi+b/2))
    for _ in range(rand(1,4)):
        xx=x+u(-.31,.31)*w;yy=y+u(-.28,.28)*d;hp=u(3,10)
        detail.box(iron,(xx,yy,z+h),(w*.235,d*.303,hp*.81))
        detail.rod(alu,(xx,yy,z+h),(xx,yy,z+h+hp),.092,6,.047)
        detail.ball(red,(xx,yy,z+h+hp),.237,6,4,False)
    if close and rand(0,2):
        yaw=-math.pi/2 if x>offset(y) else math.pi/2
        sg=1 if x>offset(y) else -1
        r=R(yaw)
        word=pick(['TURBO','ARC 1','LASER','BURN','03','META','ZEN','FIRE','CIRCUIT','RUSH','RACING','SKY','TEST','DELTA'])
        p=Vector((x-sg*(w/2+.571),y,min(zcoord(y)+14,z+h-2)))
        if rand(0,1):
            for j,ch in enumerate(word):
                plate,total=slogan(ch,3.69,night,rim,rim)
                ads.copy(plate,p+Vector((0,0,4.46*j)),r)
        else:
            plate,total=slogan(word,d*.978,night,rim,white)
            ads.copy(plate,p,r)
for sg in [-1,1]:
    y=-40
    while y<734:
        width=u(8,22);depth=u(10,18)
        if y<283 or y>435:
            # Ensure all four corners remain outside the racing line.
            x=max(sg*offset(y+k) for k in [-depth/2,0,depth/2])
            x+=width*.5+u(12.42,20.64)
            tower(x*sg,y,-32,width,depth,u(57,101),True)
        y+=depth+u(2,7)
    for band in [66,97,141,193]:
        y=-18
        while y<852:
            w=u(13,31);d=u(12,25)
            tower(sg*(band+u(-8,8)),y,-36,w,d,u(46,109) + (band-66)*.41,band==66,rand(0,5)==1)
            y+=d+u(3,19)
# Distant silhouettes, cranes, glowing signs.
for i in range(76):
    x=u(-190,190);y=u(753,1006)
    tower(x,y,-36,u(12,28),u(11,26),u(68,183))
water=material('Sea','112644',.135,.52,texture='0a1d34',scale=3.62,bump=.037)
far.box(water,(0,360,-27),(1007,1736,1.03))
mist=Model();mist.box(fog(.0072,'4855a5',.1),(0,373,55),(559,1037,213))
mist.done('Aerial perspective')
road.done('Quayside blacktop')
edge.done('Crash barriers')
bridge.done('Caldera bridge')
build.done('Towers')
glass.done('Windows')
detail.done('Spire gardens')
far.done('Sea')
ads.done('Signage')
lights.done('Lamps')
cam=camera((0,0,0),(0,1,0),19.58)
def station(j):
    t=j*stride
    eye=pt(t,0,1.84)
    # Local tangent through the windscreen. Fractional lead into turns.
    aim=pt(t+10.4,0,.77)
    point(cam,eye,aim,-roll(t)*.55)
    return t
if '--sharp' not in args:
    S.render.use_motion_blur=True
    S.render.motion_blur_shutter=.178
    for j in range(-1,last+2):
        station(j)
        cam.keyframe_insert('location',frame=j)
        cam.keyframe_insert('rotation_euler',frame=j)
def shoot(j):
    if '--sharp' in args:station(j)
    else:S.frame_set(j)
    render(OUT/('drive-draft' if draft else 'drive')/('%03d.jpg'%j))
if draft:
    for n in ([int(v) for v in args if v.isnumeric()] or [0,29,99,122,169,192,239,306,333]):shoot(n)
else:
    import json
    seq=[]
    for j in range(last+1):
        t=station(j)
        seq.append({'x':round(offset(t),3),'y':round(t,3),'z':round(zcoord(t),3),'yaw':round(facing(t),4),'bend':round(bend(t),5),'bank':round(roll(t),4)})
    (OUT/'course.json').write_text(json.dumps(seq))
    for j in range(last+1):
        if '--resume' in args and (OUT/'drive'/('%03d.jpg'%j)).exists():continue
        shoot(j)
        if '--first' in args:break
