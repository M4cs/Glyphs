"""First-person hero prop and independent articulated sentinels."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from render import *
args=sys.argv[sys.argv.index('--')+1:]
draft='--draft' in args
s=fresh(768,432,100,8 if draft else 36,alpha=True,exposure=-.4)
sky('e1edff',.72)
dark=material('Graphite','151929',.33,.63,texture='151421',scale=93,bump=.0002)
tread=material('Rubber','20202b',.65,.07,texture='0b1020',scale=130,bump=.001)
metal=material('Titanium','556177',.27,.79,texture='272c3c',scale=19,bump=.0005)
steel=material('Alloy','abb8c2',.19,.93)
white=material('Ceramic','eee2ca',.23,.35,texture='b0b8b8',scale=66,bump=.0002)
yellow=material('Hazard','ffac14',.24,.35)
red=material('Racing Red','df240c',.24,.36)
blue=material('Enamel','277596',.23,.75)
brass=material('Gold','ffb249',.26,.88)
power=material('Glow','2bfaff',.19,.5,5.5)
energy=material('Superheated','ff310f',.17,.38,7)
burn=material('Laser','ffe59a',.22,.3,14)

def weapon():
    # Local coordinates along the bore. Buildable rail, heat pipes, sight,
    # trim plates, icons, counter, stabilisers, barrel and gauntlet.
    b=Model();trim=Model();fine=Model();arm=Model()
    def pipe(m,y,length,r,n=16,x=0,z=0,r2=None):
        fine.rod(m,(x,y,z),(x,y+length,z),r,n,r2)
    for z1,l,r,m in [(.112,.991,.057,dark),(.816,.108,.073,steel),(.920,.111,.074,dark),(1.064,.15,.051,metal),(1.198,.16,.067,dark),(1.27,.1,.073,metal)]:
        pipe(m,z1,l,r)
    for y,m in [(1.19,red),(1.21,brass),(1.245,brass),(1.3,power),(1.37,tread)]:
        pipe(m,y,.015,.073)
    for j in range(12):
        a=j*tau/12
        trim.box(dark,(.068*sin(a),1.311,.068*cos(a)),(.017,.106,.016),R(y=a))
    b.box(tread,(0,.625,-.026),(.155,.86,.165))
    b.box(metal,(0,.692,-.03),(.177,.69,.148))
    for u in (-1,1):
        # Handguard profile.
        for i in range(6):
             yy=1-i*.029
             b.box(blue if i%2 else metal,(u*.094,yy,.014),(.044,.022,.109),R(y=-.181*u))
             trim.box(yellow,(u*.10,yy,.053),(.035,.013,.036),R(y=-.181*u))
        b.box(white,(u*.093,.628,-.028),(.054,.349,.138),R(y=.21*u))
        b.box(dark,(u*.101,.632,-.053),(.052,.28,.072),R(y=.21*u))
        # Upper ceramic edge.
        b.box(white,(u*.061,.614,.047),(.082,.465,.081),R(y=.6*u))
        trim.box(red,(u*.068,.484,.047),(.089,.058,.086),R(y=.6*u))
        trim.box(steel,(u*.074,.45,.05),(.082,.01,.078),R(y=.6*u))
        b.box(dark,(u*.052,.399,.018),(.101,.127,.124),R(y=.24*u))
        b.box(white,(u*.068,.348,-.055),(.087,.24,.14),R(y=.36*u))
        b.box(red,(u*.077,.298,-.065),(.091,.031,.144),R(y=.36*u))
        # Vents, six little heat fins and charge ladder.
        for i in range(6):
            yy=.523+i*.041
            trim.box(metal,(u*.112,yy,.013),(.022,.019,.047),R(y=.29*u))
            trim.box(power,(u*.123,yy,.014),(.003,.014,.016),R(y=.15*u))
            trim.box(dark,(u*.082,yy,.081),(.03,.021,.008),R(y=.55*u))
        pipe(steel,.285,.672,.016,10,u*.119,-.061)
        pipe(power,.472,.326,.017,10,u*.119,-.061)
        pipe(metal,.648,.169,.026,10,u*.127,-.052)
        for y in [.473,.492,.503,.516,.615,.762,.788]:
            pipe(brass,y,.009,.024,12,u*.119,-.061)
        for y in [.275,.365,.488,.572,.787,.83]:
            fine.rod(metal,(u*.11,y,.001),(u*.132,y,.001),.012,8)
            fine.rod(steel,(u*.132,y,.001),(u*.133,y,.001),.008,6)
    # Charge coil and rail.
    b.box(tread,(0,.661,.078),(.086,.772,.031))
    for i in range(24):
        y=.338+i*.028
        trim.box(metal,(0,y,.098),(.084,.015,.015))
        if i%4==0:trim.box(steel,(0,y,.106),(.045,.004,.003))
    b.box(metal,(0,.669,.121),(.115,.19,.047))
    trim.box(power,(0,.56,.119),(.064,.023,.012))
    for h in [1, -1]:
        b.box(dark,(h*.058,.67,.158),(.025,.089,.095),R(y=h*.11))
        trim.box(yellow,(h*.06,.645,.185),(.026,.044,.033),R(y=h*.11))
    # Ring sight and rear display.
    fine.ring(dark,(0,.652,.19),Y,.054,.012,32,8)
    fine.ring(steel,(0,.644,.19),Y,.051,.005,32,8)
    fine.ring(power,(0,.64,.19),Y,.044,.0015,32,5)
    fine.ball(energy,(0,.701,.19),.004,10,5)
    b.box(blue,(0,.37,.087),(.166,.165,.084))
    b.box(tread,(0,.34,.127),(.151,.114,.044))
    trim.box(metal,(0,.326,.15),(.136,.102,.012))
    trim.box(dark,(0,.327,.159),(.118,.082,.011))
    for j in range(4):
        trim.box(power,(-.037+j*.023,.337,.165),(.012,.032,.003))
    trim.box(energy,(0,.301,.166),(.072,.004,.004))
    b.box(dark,(0,.298,.024),(.17,.265,.148))
    for i in range(4):
        b.box(white if i%2==0 else metal,(0,.209+.03*i,.098),(.206,.021,.035))
    # Supporting forearm, articulated fingers and the metallic cuff.
    arm.rod(dark,(-.43,.219,-.28),(-.151,.771,-.129),.112,12,.082)
    arm.rod(white,(-.36,.357,-.232),(-.203,.668,-.154),.111,10,.094)
    arm.rod(red,(-.263,.52,-.196),(-.246,.56,-.18),.112,10,.111)
    arm.rod(tread,(-.206,.633,-.174),(-.152,.784,-.129),.107,12,.083)
    arm.rod(metal,(-.219,.603,-.177),(-.207,.65,-.167),.119,10,.11)
    arm.rod(power,(-.208,.65,-.167),(-.206,.658,-.165),.111,10,.11)
    arm.ball(tread,(-.125,.812,-.117),(.104,.137,.069),20,10)
    arm.ball(metal,(-.178,.83,-.095),(.054,.123,.071),16,8)
    for n in range(4):
        yy=.812+n*.052
        arm.rod(tread,(-.148,yy,-.123),(-.087,yy,-.024),.026,8,.022)
        arm.rod(white,(-.142,yy,-.111),(-.121,yy,-.073),.028,8)
    arm.rod(tread,(-.158,.749,-.115),(-.104,.818,.027),.033,9,.023)
    arm.rod(metal,(-.147,.775,-.077),(-.128,.8,-.017),.034,9,.03)
    root=link(bpy.data.objects.new('Pulse rifle',None))
    for obj in [b.done('Housing',.008,3),fine.done('Hardware'),trim.done('Inlay',.0014),arm.done('Hand')]:obj.parent=root
    return root

def gun():
    root=weapon()
    cam=camera((0,0,0),(0,1,0),19.4)
    light((-1.4,1.7,1.2),120,'ffdd89',.53,(0,.75,0))
    light((1.18,.82,1.67),85,'72ffed',.99,(.12,.58,-.13))
    light((.54,-1,.67),44,'8a91ff',1.3,(0,.61,0))
    flash=light((.29,1.44,.01),0,'ff7558',.132)
    for j,(pose,dz,rot) in enumerate([(0,0,0),(8,.029,-3),(4,.014,2),(-16,-.12,35)]):
        root.location=(.257,.04,-.302+dz)
        root.rotation_euler=R(.046,radians(pose),radians(rot)-.014).to_euler()
        flash.data.energy=95 if j==1 else 0
        render(OUT/'cockpit'/f'gun{j}.png')
        if draft:break

if '--gun' in args:gun()
def sentinel():
    # An articulated eclipse guardian. Rotating toroidal radiator, bladed wings,
    # nested lenses, two cannons, servo joints and a suspended lower stinger.
    s.render.resolution_x=540;s.render.resolution_y=392
    root=link(bpy.data.objects.new('Iris',None))
    sk=Model(); casing=Model();detail=Model();halo=Model()
    hot=material('Blood light','ff1707',.3,.2,8.5)
    maroon=material('Dragon','7c0c14',.3,.63,texture='300d1b',scale=32,bump=.006)
    eye=material('Sunlight','ff4d18',.1,.45,4)
    sk.ball(dark,(0,0,0),(.606,.54,.562),40,24)
    sk.ball(maroon,(0,.25,0),(.577,.561,.583),24,16)
    # Framed circular reactor and raised gimbal.
    for y,r,t,m in [(-.226,.517,.093,metal),(-.298,.488,.055,tread),(-.345,.467,.018,yellow),(-.37,.46,.038,maroon),(-.395,.412,.009,hot),(-.386,.32,.07,dark),(-.47,.296,.025,brass),(-.48,.25,.032,hot)]:
        sk.ring(m,(0,y,0),Y,r,t,54,10)
    sk.ball(eye,(0,-.482,0),(.229,.103,.229),24,16)
    sk.ball(burn,(0,-.562,0),(.13,.082,.13),24,16)
    sk.ball(dark,(0,-.638,0),(.042,.024,.108),16,8)
    for j in range(18):
        a=tau*j/18
        pos=(sin(a)*.367,-.435,cos(a)*.367)
        detail.box(brass if j%3==0 else metal,pos,(.039,.1,.084),R(y=a))
        detail.box(hot,(pos[0],-.489,pos[2]),(.012,.014,.053),R(y=a))
    # Crown and tail.
    for sg in [-1,1]:
        casing.box(maroon,(sg*.294,-.369,.314),(.587,.311,.176),R(y=sg*-.478))
        detail.box(steel,(sg*.282,-.534,.31),(.38,.028,.025),R(y=sg*-.478))
        detail.box(hot,(sg*.242,-.55,.26),(.25,.018,.025),R(y=sg*-.478))
        casing.box(brass,(sg*.39,-.164,.429),(.177,.334,.247),R(y=sg*.5))
        sk.rod(maroon,(sg*.436,-.174,.452),(sg*.571,-.051,.883),.092,5,.009)
        casing.box(maroon,(sg*.238,-.261,-.41),(.382,.362,.176),R(y=sg*.42))
        detail.box(energy,(sg*.211,-.446,-.41),(.148,.032,.022),R(y=sg*.42))
        sk.rod(steel,(sg*.163,-.254,-.432),(sg*.032,-.39,-.751),.096,5,.012)
        sk.rod(energy,(sg*.174,-.337,-.45),(sg*.042,-.4,-.742),.017,5,.007)
    sk.rod(metal,(0,.166,-.469),(0,-.032,-.88),.135,6,.058)
    sk.rod(hot,(0,-.032,-.88),(0,-.092,-1.049),.059,6,.002)
    # Orbiting arc with gold ticks.
    halo.ring(dark,(0,.43,0),Y,.838,.039,84,8)
    halo.ring(brass,(0,.414,0),Y,.861,.022,84,8)
    halo.ring(energy,(0,.388,0),Y,.838,.013,84,5)
    for i in range(36):
        a=tau*i/36
        halo.box(brass if i%3 else yellow,(sin(a)*.876,.38,cos(a)*.876),(.052,.086,.071 if i%3 else .169),R(y=a))
        if i%3==0:halo.ball(energy,(sin(a)*.951,.351,cos(a)*.951),.021)
    for m in [sk.done('Gimbal'),casing.done('Shell',.036),detail.done('Tracers',.005)]:m.parent=root
    orbit=halo.done('Orbit',.007);orbit.parent=root
    wings=[]
    for sg in [-1,1]:
        wing=link(bpy.data.objects.new('Wing',None))
        wing.parent=root;wing.location=(sg*.39,-.094,0)
        mech=Model();trim=Model();skin=Model()
        def pt(x,y,z):return(sg*x,y,z)
        # Shoulder, active claw and barrel assembly.
        mech.ball(metal,(0,0,0),.155,20,12)
        mech.rod(steel,pt(.053,0,.059),pt(.46,.11,.284),.099,10)
        mech.rod(dark,pt(.133,0,.103),pt(.39,.108,.25),.139,8)
        mech.rod(energy,pt(.178,.008,.12),pt(.204,.021,.132),.149,8)
        mech.rod(brass,pt(.104,-.095,.051),pt(.45,-.173,.134),.034,8)
        mech.rod(metal,pt(.48,-.227,.175),pt(.48,.224,.175),.184,12)
        mech.ring(yellow,pt(.48,-.23,.175),Y,.138,.024,24,6)
        mech.rod(tread,pt(.48,-.251,.175),pt(.48,-.274,.175),.097,12)
        mech.ring(energy,pt(.48,-.28,.175),Y,.064,.018,24,6)
        mech.rod(steel,pt(.48,.061,.113),pt(.58,.13,-.308),.069,10)
        mech.rod(maroon,pt(.5,.085,.035),pt(.565,.12,-.239),.119,8)
        for y,l,r,m in [(.276,-.475,.147,dark),(-.06,-.224,.174,maroon),(-.26,-.028,.179,yellow),(-.288,-.144,.136,metal),(-.432,-.022,.124,energy),(-.454,-.072,.118,tread),(-.526,-.009,.08,burn)]:
             mech.rod(m,pt(.58,y,-.293),pt(.58,y+l,-.293),r,12)
        for i in range(3):
             trim.box(steel,pt(.726-i*.122,-.2,-.327),(.011,.15,.191))
        # Long swept blades. Each is an asymmetrical hexagonal shield.
        for i,(x,z,a,l) in enumerate([(.493,.35,.55,1.02),(.674,.218,1.1,.939),(.713,.07,1.44,.739),(.67,-.389,2.57,.81)]):
            def blade(m,depth,y,w,frac):
                t=R(y=a*sg);p=Vector(pt(x,y,z))
                pts=[p+t@Vector((sg*X,b*depth,Z*l)) for b in [-.5,.5] for X,Z in [(-w*.58,0),(-w,.3*frac),(-w*.23,.88*frac),(w*.39,frac),(w,.209*frac),(w*.63,-.029)]]
                faces=[tuple(range(6)),tuple(reversed(range(6,12)))]+[(j,j+6,6+(j+1)%6,(j+1)%6) for j in range(6)]
                skin.add(m,pts,faces if sg>0 else [tuple(reversed(f)) for f in faces])
            blade(dark,.224,.147,.157,1)
            blade(maroon if i!=1 else red,.093,.005,.138,.92)
            t=R(y=sg*a);v=Vector(pt(x,-.054,z))
            trim.box(brass,v+t@Vector((-.092*sg,0,l*.286)),(.05,.033,.44*l),t)
            trim.box(energy,v+t@Vector((.062*sg,0,l*.478)),(.028,.025,.572*l),t)
            for j in range(3):trim.box(metal,v+t@Vector((0,-.008,l*(.162+j*.058))),(.113,.024,.022),t)
        for o in [mech.done('Motors'),skin.done('Blade',.021),trim.done('Filaments',.004)]:o.parent=wing
        wings.append(wing)
    cam=camera((0,-5.12,-.338),(0,0,.051),39.4)
    light((-2.2,-2.81,3.62),295,'fbe4b4',2.86,(0,0,0))
    light((2.69,.547,1.169),460,'9ffeff',1.48,(0,0,0))
    light((-1.7,.922,-1.207),182,'ff621f',1.607,(0,0,0))
    flare=light((0,-1,-.115),18,'ff2309',.185)
    for j in range(10):
        a=j*tau/8
        orbit.rotation_euler.y=a*.666667
        root.rotation_euler=R(z=.19*sin(a),x=.069*cos(a),y=.076*cos(a)).to_euler()
        for i,w in enumerate(wings):
            w.rotation_euler.y=(2*i-1)*(.147*sin(a)-.055)
        if j>=8:
            root.rotation_euler=R(.2,-.39,.261).to_euler() if j==8 else R(-.06,.144,-.126).to_euler()
            flare.data.energy=142 if j==8 else 335
        render(OUT/'cockpit'/f'iris{j}.png')
        if draft:break
if '--drone' in args:sentinel()
