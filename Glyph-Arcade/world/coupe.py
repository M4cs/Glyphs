"""Mako 07. A wide-body concept car for the first, middle and passing lanes."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import *
args=sys.argv[sys.argv.index('--')+1:]
draft='--draft' in args
s=fresh(592,356,96,10 if draft else 32,True,-.233)
sky('323851',.73)
def lacquer(name,tint,m=.68,rough=.24):
    mat=material(name,tint,rough,m)
    p=mat.node_tree.nodes.get('Principled BSDF')
    p.inputs['Coat Weight'].default_value=.55
    p.inputs['Coat Roughness'].default_value=.148
    return mat
citrus=lacquer('Citrine','ffb509',.34,.286)
frost=lacquer('Frost','37e9ff',.53,.22)
paprika=lacquer('Hot sauce','fa1c45',.49,.22)
silver=lacquer('Pearl','dfeaf6',.38,.243)
dark=material('Rubber','0a0b13',.68)
carbon=material('Carbon','111329',.38,.52,texture='080b11',scale=237,bump=.0003)
black=lacquer('Glass','0a0b19',.47,.221)
gunmetal=lacquer('Satin','303750',.68,.329)
aluminium=material('Alloy','bbcaff',.258,.854)
brass=material('Wheel trim','f8932b',.278,.85)
red=material('Scarlet','ff0a02',.23,.42,5)
hot=material('Brake','ff1630',.11,.47,10)
blue=material('Ice','00eeff',.18,.53,4)
fire=material('Plume','ff7a12',.138,.37,7)
white=material('Xenon','ccfaff',.133,.26,8)
tint=citrus
shell=Model();body=Model();fine=Model();wheels=Model();trim=Model();panels=Model()
# Cross-sections along Y. The lower sill tucks in at the door and the
# greenhouse wraps into two separate flared rear shoulders.
stations=[
 # y, half width, deck h, outer h, glass top, glass half width
 (-2.16,.84,.708,.672,.709,.494),(-2.08,1.009,.835,.796,.834,.565),
 (-1.844,1.043,.874,.892,.903,.602),(-1.519,1.061,.886,.937,.966,.625),
 (-1.198,1.042,.871,.915,1.083,.623),(-.951,1.011,.84,.843,1.176,.62),
 (-.623,.979,.811,.765,1.244,.606),(-.38,.969,.802,.743,1.27,.574),
 (-.116,.953,.789,.727,1.283,.541),(.115,.955,.772,.72,1.269,.549),
 (.373,.979,.751,.726,1.189,.584),(.692,.997,.719,.724,1.032,.663),
 (1.013,1.021,.706,.793,.858,.71),(1.283,1.031,.717,.824,.72,.633),
 (1.562,1.029,.666,.811,.677,.608),(1.854,1.017,.598,.742,.612,.596),
 (2.09,.945,.548,.65,.553,.573),(2.256,.772,.444,.494,.449,.514)]
def strip(m,a,b,c,d,flip=False,smooth=True):
    vs=[a,b,c,d]
    if flip:vs.reverse()
    shell.add(m,vs,[(0,1,2),(0,2,3)],smooth)
for sg in [-1,1]:
    profile=[]
    for i,(y,w,z,flare,top,glass) in enumerate(stations):
        cut=0
        for cy in [-1.59,1.359]:
            if abs(y-cy)<.56:cut=max(cut,.39+sqrt(max(0,.466**2-(y-cy)**2)))
        row=[(0,y,top),(.42*sg,y,top-.006),(glass*sg,y,top-.036),
             ((w*.81)*sg,y,z),((w*.919)*sg,y,flare),(w*sg,y,flare-.109),
             (w*.996*sg,y,max(cut,.398)),(.957*w*sg,y,max(.201,cut)),(.77*w*sg,y,max(cut,.134)),(0,y,.149)]
        profile.append(row)
        if i:
            left=profile[-2]
            for j in range(len(row)-1):
                m=tint
                if j<=1 and (3<=i<=6 or 10<=i<=13):m=black
                if j==2 and 6<=i<=12:m=black
                if j>=7:m=carbon
                if j==6 and 6<=i<=11:m=gunmetal
                if cut and j>=6:m=dark
                strip(m,left[j],left[j+1],row[j+1],row[j],sg<0)
            if 3<=i<=13:
                for j in [2,3]:
                    fine.rod(tint if j==2 else carbon,left[j],row[j],.023 if j==2 else .014,7)
            if 5<=i<=11:
                fine.rod(carbon,left[5],row[5],.009,6)
        if i in [6,9,12]:fine.rod(tint,row[2],row[3],.027,7)
    # low door air channel and angled mirror
    body.box(carbon,(sg*.974,-.01,.182),(.14,1.971,.153),R(z=sg*-.008))
    fine.box(tint,(sg*1.018,-.021,.201),(.075,1.95,.042))
    body.box(tint,(sg*.953,-.653,.469),(.091,.292,.397),R(x=-.417))
    fine.box(carbon,(sg*1.017,-.654,.502),(.045,.184,.307),R(x=-.417))
    fine.rod(carbon,(sg*.808,.473,.759),(sg*.986,.515,.91),.035,8)
    body.ball(tint,(sg*1.029,.533,.928),(.112,.087,.064),24,9)
    fine.ball(black,(sg*1.034,.453,.928),(.089,.021,.047),16,8)
    # Wheel wells, carbon sweep and upper fender louvers
    for ax in [-1.59,1.359]:
        loc=(sg*1.033,ax,.389)
        for i in range(22):
            a=i*pi/22
            b=(i+1)*pi/22
            def at(t,r):return (sg*1.109,ax+cos(t)*r,.389+sin(t)*r)
            shell.flat(carbon,at(a,.422),at(b,.422),at(b,.489),at(a,.489))
            fine.rod(tint,at(a,.486),at(b,.486),.017,6)
        for j in range(3):
            body.box(carbon,(sg*.869,ax+.01+j*.083,(.92 if ax<0 else .809)-j*.007),(.164,.046,.025),R(y=sg*.11))
        # Hollow-centre forged wheels
        def axle(xa,xb,r,m,n=42):
            wheels.rod(m,(sg*xa,ax,.388),(sg*xb,ax,.388),r,n)
        axle(.692,1.091,.388,dark,48)
        for dx in [.789,.996,1.062]:
            wheels.ring(dark,(sg*dx,ax,.388),X,.349,.041,48,10)
        axle(1.092,1.098,.286,gunmetal)
        axle(1.099,1.103,.205,carbon)
        axle(1.106,1.113,.059,brass,12)
        wheels.ring(aluminium,(sg*1.106,ax,.388),X,.269,.013,48,8)
        wheels.ring(carbon,(sg*1.097,ax,.388),X,.307,.029,48,8)
        for j in range(11):
            a=tau*j/11
            wheels.rod(gunmetal,(sg*1.121,ax,.388),(sg*1.109,ax+sin(a)*.275,.388+cos(a)*.275),.023,6,.01)
    # Vertical cooling shutters
    body.box(tint,(sg*.937,-1.999,.49),(.214,.339,.464),R(z=sg*.09,y=-.076*sg))
    trim.box(carbon,(sg*.931,-2.174,.475),(.142,.052,.216),R(y=-sg*.19))
    for j in range(3):fine.box(gunmetal,(sg*.928,-2.208,.413+.059*j),(.113,.046,.019),R(x=.366))
    body.box(carbon,(sg*.995,-1.963,.226),(.201,.471,.101))
    # Front fascia and projector headlamps
    body.box(tint,(sg*.514,2.142,.397),(.961,.216,.312),R(z=-sg*.227))
    fine.box(white,(sg*.712,2.169,.55),(.398,.045,.047),R(z=-sg*.239))
    fine.box(tint,(sg*.724,2.108,.605),(.329,.144,.043),R(z=-sg*.194))
# Rear subframe.
body.box(tint,(0,-2.039,.538),(1.94,.194,.444))
body.box(carbon,(0,-2.121,.49),(1.647,.16,.396))
body.box(tint,(0,-2.138,.809),(1.93,.117,.095),R(x=.089))
trim.box(gunmetal,(0,-2.215,.582),(1.786,.074,.048))
body.box(carbon,(0,-2.165,.713),(1.962,.143,.194))
body.box(black,(0,-2.237,.698),(1.848,.039,.125))
trim.box(red,(0,-2.264,.721),(1.711,.028,.023))
trim.box(hot,(0,-2.269,.717),(.702,.014,.008))
for sg in [-1,1]:
    # 3D prismatic rear lights
    for i in range(3):
        x=sg*(.508+i*.147)
        trim.box(red,(x,-2.257,.686),(.085,.051,.103),R(y=sg*.363))
        trim.box(hot,(x,-2.284,.697),(.041,.025,.092),R(y=sg*.363))
    trim.box(red,(sg*.935,-2.204,.716),(.178,.042,.041),R(z=.613*sg))
    body.box(tint,(sg*.908,-2.112,.604),(.184,.243,.117),R(y=-.35*sg))
    # Twin stacked titanium turbine tips.
    for j in range(2):
        x=sg*(.497+j*.194)
        def tube(ya,yb,r,m):
             fine.rod(m,(x,ya,.394),(x,yb,.394),r,18)
        tube(-2.167,-2.27,.094,aluminium)
        tube(-2.271,-2.277,.083,carbon)
        tube(-2.278,-2.281,.062,dark)
        fine.ring(aluminium,(x,-2.273,.394),Y,.089,.011,24,7)
        fine.ring(fire,(x,-2.279,.394),Y,.051,.009,24,6)
    # rear undercut
    body.box(tint,(sg*.577,-2.145,.556),(.521,.202,.06),R(y=-.068*sg))
    body.box(black,(sg*.739,-2.162,.218),(.598,.255,.165),R(y=-sg*.082))
    trim.box(red,(sg*.875,-2.296,.267),(.21,.019,.021))
# Deep diffuser with vertical strakes and a central rain light.
body.box(carbon,(0,-1.958,.241),(1.923,.694,.124),R(x=-.066))
trim.box(gunmetal,(0,-2.304,.189),(1.908,.037,.046))
trim.box(blue,(0,-2.297,.182),(1.728,.019,.015))
for j in range(10):
    x=(j-4.5)*.165
    trim.box(carbon,(x,-2.155,.199),(.029,.44,.187),R(x=-.21,y=x*.355))
for x in [-.067,0,.067]:trim.box(hot,(x,-2.324,.238),(.029,.018,.048))
# Plate, embossed lettering, vents, central shield.
trim.box(gunmetal,(0,-2.22,.459),(.577,.057,.198))
trim.box(black,(0,-2.257,.459),(.541,.023,.162))
glyphs=['0f10101311110f','1010101010101f','11110a04040404','1e11111e101010','1111111f111111']
for j,g in enumerate(glyphs):
    for y,bits in enumerate(bytes.fromhex(g)):
        for x in range(5):
            if bits&(16>>x):fine.box(white,((j*6+x-14)*.014,-2.269,.459+(3-y)*.014),(.013,.003,.013))
fine.box(tint,(0,-2.281,.673),(.071,.016,.071),R(y=.785))
for sg in [-1,1]:
    for j in range(4):
        fine.box(aluminium,(sg*(.313+j*.021),-2.214,.443),(.01,.052,.153),R(y=sg*.182))
    # Wing mainplanes with end plates, swan necks and a carbon return.
    body.box(carbon,(sg*.596,-1.94,.989),(.067,.138,.402),R(x=.442))
    trim.box(aluminium,(sg*.59,-2.015,1.026),(.021,.047,.311),R(x=.467))
    body.box(tint,(sg*1.076,-1.976,1.141),(.04,.456,.156),R(x=-.118))
    fine.box(blue,(sg*1.081,-2.205,1.145),(.035,.018,.073))
body.box(carbon,(0,-1.947,1.148),(2.16,.311,.048),R(x=-.138))
trim.box(tint,(0,-2.102,1.173),(2.174,.031,.039))
trim.box(carbon,(0,-2.136,1.193),(2.131,.073,.02),R(x=-.249))
for j in range(5):body.box(carbon,(0,-1.743+j*.11,.929+j*.048),(1.137,.095,.032),R(x=.184))
# Cockpit, roof stripe, and roof-mounted aerial.
body.box(carbon,(0,-.234,1.26),(.439,.622,.058),R(x=.015))
for sg in [-1,1]:
    trim.box(tint,(sg*.117,-.224,1.292),(.041,.615,.01))
fine.rod(black,(.07,-.399,1.274),(.07,-.503,1.451),.017,8,.003)
root=link(bpy.data.objects.new('MAKO',None))
shapes=[shell.done('Bodywork'),wheels.done('Wheels'),body.done('Body',.016,3),fine.done('Hardware'),trim.done('Trim',.003)]
for item in shapes:
    item.parent=root
    if item.name!='Wheels':item.location.z=.085
def paint(finish):
    for item in shapes:
        for index,v in enumerate(item.data.materials):
            if v in [citrus,frost,paprika,silver]:item.data.materials[index]=finish

cam=camera((0,-6.63,1.554),(0,-1.89,.758),38)
# Flags for reflections in the roof and lacquer.
light((0,-5.27,4.475),391,'fbd295',4.325,(0,-1.471,.66))
light((-3.22,.61,2.828),649,'5effff',2.42,(-.79,0,.69))
light((3.433,.173,2.474),629,'ff368d',2.071,(.79,0,.69))
light((.421,3.12,1.983),235,'5acbff',2.169,(0,-1,.79))
light((0,-2.29,-.141),53,'ff0733',1.571,(0,-2.061,.53))
for j in range(6):
    for sg in [-1,1]:
        panel=Model()
        panel.box(blue if j%3==0 else white if j%2 else hot if sg>0 else blue,(sg*(1.9+.311*j),j*.795-1.5,1.616+.163*j),(.096,1.417,.098))
        obj=panel.done('Reflector')
        obj.visible_camera=False
# Rotate around the rear patch so the brake lights stay in the right place.
for j in ([-4,0,6] if draft else range(-6,7)):
    yaw=radians(-j*5.45)
    root.rotation_euler.z=yaw
    root.location=Vector((0,-2.06,0))-R(yaw)@Vector((0,-2.06,0))
    render(OUT/'cars'/('mako%d.png'%(j+6)))
if not draft:
    for k,col in enumerate([paprika,frost,silver]):
        paint(col)
        for j in [-1,0,1]:
            yaw=radians(-j*14.53)
            root.rotation_euler.z=yaw
            root.location=Vector((0,-2.06,0))-R(yaw)@Vector((0,-2.06,0))
            render(OUT/'cars'/('rival%d.png'%(k*3+j+1)))
