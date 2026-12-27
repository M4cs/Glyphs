"""Offline 3D asset factory. Run with Blender --background --factory-startup.
Geometry, lighting, materials, optics and camera poses are defined here.
The output stills become independent scenery and foreground glyphs."""
import bpy,math,random,os,sys
from pathlib import Path
from math import pi,tau,sin,cos,sqrt,radians
from mathutils import Vector,Matrix,Euler
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'out'
def color(s):
    if not isinstance(s,str):return s
    rgb=bytes.fromhex(s.strip('#'))
    return [((x/255+.055)/1.055)**2.4 if x>10 else x/255/12.92 for x in rgb[:3]]+[1.0]
def fresh(w,h,quality=84,samples=6,alpha=False,exposure=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    prefs=bpy.context.preferences.addons['cycles'].preferences
    try:
        prefs.compute_device_type='OPTIX'
        prefs.get_devices()
        for d in prefs.devices:d.use=d.type=='OPTIX'
        scene.cycles.device='GPU' if any(d.use for d in prefs.devices) else 'CPU'
    except Exception:
        scene.cycles.device='CPU'
    scene.cycles.samples=samples
    scene.cycles.use_denoising=True
    scene.cycles.denoiser='OPENIMAGEDENOISE'
    scene.cycles.use_adaptive_sampling=True
    scene.cycles.max_bounces=4;scene.cycles.diffuse_bounces=1
    scene.cycles.glossy_bounces=2;scene.cycles.transparent_max_bounces=8
    scene.cycles.sample_clamp_indirect=6
    scene.render.use_persistent_data=True
    scene.render.resolution_x=w;scene.render.resolution_y=h;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG' if alpha else 'JPEG'
    scene.render.image_settings.color_mode='RGBA' if alpha else 'RGB'
    scene.render.image_settings.color_depth='8'
    if not alpha:scene.render.image_settings.quality=quality
    scene.render.film_transparent=alpha
    scene.render.use_compositing=True
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=exposure
    scene.world=bpy.data.worlds.new('Sky')
    scene.world.use_nodes=True
    return scene
def sky(c,strength):
    bg=bpy.context.scene.world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value=color(c)
    bg.inputs[1].default_value=strength
def glow(radius=.5,strength=.25,threshold=1.2,saturation=1.1,streak=0):
    scene=bpy.context.scene
    tree=bpy.data.node_groups.new('Optics','CompositorNodeTree')
    scene.compositing_node_group=tree
    tree.interface.new_socket(name="Image",in_out='OUTPUT',socket_type='NodeSocketColor')
    def effect(kind):return tree.nodes.new(kind)
    final=effect('NodeGroupOutput')
    src=effect('CompositorNodeRLayers')
    last=src.outputs['Image']
    for kind,power in [('FOG_GLOW',strength),('STREAKS',streak)]:
        if power==0:continue
        fx=effect('CompositorNodeGlare')
        if 'Type' in fx.inputs:
            fx.inputs['Type'].default_value={'FOG_GLOW':'Fog Glow','STREAKS':'Streaks'}[kind]
            fx.inputs['Quality'].default_value='High'
        else:fx.glare_type=kind;fx.quality='HIGH'
        for k,v in [('Threshold',threshold),('Strength',power),('Size',radius),('Streaks',4),('Fade',.88)]:
            if k in fx.inputs:fx.inputs[k].default_value=v
        tree.links.new(last,fx.inputs['Image']);last=fx.outputs['Image']
    hue=effect('CompositorNodeHueSat')
    hue.inputs['Saturation'].default_value=saturation
    tree.links.new(last,hue.inputs['Image'])
    tree.links.new(hue.outputs['Image'],final.inputs['Image'])
def link(obj):
    bpy.context.scene.collection.objects.link(obj);return obj
def camera(eye,aim,focal=30,pano=False,fov=50.625):
    data=bpy.data.cameras.new('Lens')
    cam=link(bpy.data.objects.new('Camera',data))
    bpy.context.scene.camera=cam
    point(cam,eye,aim)
    data.lens=focal;data.clip_start=.024;data.clip_end=650
    if pano:
        data.type='PANO';data.panorama_type='EQUIRECTANGULAR'
        data.latitude_min=radians(-fov/2);data.latitude_max=radians(fov/2)
    return cam
def point(cam,eye,aim,roll=0):
    cam.location=eye
    q=(Vector(aim)-Vector(eye)).to_track_quat('-Z','Y')
    cam.rotation_euler=(q.to_matrix()@Matrix.Rotation(roll,3,'Z')).to_euler()
def light(loc,energy,tint='ffffff',size=1,aim=None,sun=False):
    data=bpy.data.lights.new('Lamp','SUN' if sun else 'AREA' if aim else 'POINT')
    data.color=color(tint)[:3];data.energy=energy
    if sun:data.angle=radians(size)
    elif aim:data.shape='DISK';data.size=size
    else:data.shadow_soft_size=size
    obj=link(bpy.data.objects.new(data.name,data))
    if aim:point(obj,loc,aim)
    else:obj.location=loc
    return obj
def material(name,col,rough=.65,metal=0,glow=0,texture=None,scale=2,bump=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nt=m.node_tree
    p=nt.nodes.get('Principled BSDF')
    seti=lambda k,v:setattr(p.inputs[k],'default_value',v)
    seti('Base Color',color(col));seti('Roughness',rough);seti('Metallic',metal)
    if glow:seti('Emission Color',color(col));seti('Emission Strength',glow)
    if texture or bump:
        def node(kind):return nt.nodes.new('ShaderNode'+kind)
        coords=node('TexCoord')
        noise=node('TexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=5;noise.inputs['Roughness'].default_value=.68
        nt.links.new(coords.outputs['Object'],noise.inputs['Vector'])
        if texture:
            ramp=node('ValToRGB')
            for i,(where,tint) in enumerate([(.29,texture),(.66,col)]):
                ramp.color_ramp.elements[i].position=where
                ramp.color_ramp.elements[i].color=color(tint)
            nt.links.new(noise.outputs['Fac'],ramp.inputs[0])
            nt.links.new(ramp.outputs[0],p.inputs['Base Color'])
        if bump:
            b=node('Bump')
            b.inputs['Strength'].default_value=.48
            b.inputs['Distance'].default_value=bump
            nt.links.new(noise.outputs['Fac'],b.inputs['Height'])
            nt.links.new(b.outputs['Normal'],p.inputs['Normal'])
    return m
def fog(density=.01,c='b5def0',phase=.1):
    m=bpy.data.materials.new('Mist')
    m.use_nodes=True
    nt=m.node_tree
    nt.nodes.remove(nt.nodes.get('Principled BSDF'))
    node=nt.nodes.new('ShaderNodeVolumeScatter')
    node.inputs['Color'].default_value=color(c)
    node.inputs['Density'].default_value=density
    node.inputs['Anisotropy'].default_value=phase
    nt.links.new(node.outputs[0],nt.nodes.get('Material Output').inputs['Volume'])
    return m
Z=(0,0,1);X=(1,0,0);Y=(0,1,0)
def R(z=0,x=0,y=0):
    return Euler((x,y,z),'XYZ').to_matrix()
UNIT=[Vector((x,y,z)) for z in (-.5,.5) for y in (-.5,.5) for x in (-.5,.5)]
CUBE=[(0,2,3,1),(4,5,7,6),(1,3,7,5),(2,6,7,3),(0,4,6,2),(0,1,5,4)]
class Model:
    """Batched procedural mesh with local transforms and material groups."""
    def __init__(self):
        self.v=[];self.f=[];self.palette={};self.indices=[];self.smooth=[]
    def add(self,m,verts,faces,smooth=False):
        first=len(self.v);self.v.extend(verts)
        if m not in self.palette:self.palette[m]=len(self.palette)
        index=self.palette[m]
        for f in faces:
            self.f.append(tuple(first+i for i in f))
            self.indices.append(index);self.smooth.append(smooth)
    def flat(self,m,*pts):
        self.add(m,pts,[range(len(pts))])
    def box(self,m,loc,size,rot=None):
        x,y,z=loc;w,l,h=size
        if rot is None:vs=[(x+i*w,y+j*l,z+k*h) for i,j,k in UNIT]
        else:
            p=Vector(loc)
            vs=[p+rot@Vector((i*w,j*l,k*h)) for i,j,k in UNIT]
        self.add(m,vs,CUBE)
    def rod(self,m,a,b,r=.05,n=8,r2=None,smooth=False):
        low=Vector(a);hi=Vector(b);ax=hi-low
        if ax.length<1e-5:return
        u=ax.orthogonal().normalized();v=ax.cross(u).normalized()
        if r2 is None:r2=r
        radials=[u*cos(j*tau/n)+v*sin(j*tau/n) for j in range(n)]
        vs=[low+rho*r for rho in radials]+[hi+rho*r2 for rho in radials]
        fs=[(j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n)]
        self.add(m,vs,fs+[tuple(reversed(range(n))),tuple(range(n,2*n))],smooth)
    def ring(self,m,c,axis,r,t,n=48,sections=6,start=0,span=tau):
        center=Vector(c);normal=Vector(axis).normalized()
        u=normal.orthogonal().normalized();v=normal.cross(u).normalized()
        pts=[];faces=[]
        for j in range(n+1):
            a=start+span*j/n
            rdir=u*cos(a)+v*sin(a)
            for k in range(sections):
                b=k*tau/sections
                pts.append(center+rdir*(r+t*cos(b))+normal*t*sin(b))
                if j<n:
                    q=j*sections+k;d=j*sections+(k+1)%sections
                    faces.append((q,q+sections,d+sections,d))
        self.add(m,pts,faces,True)
    def ball(self,m,c,r,n=16,h=9,smooth=True,rot=None):
        center=Vector(c)
        if isinstance(r,(float,int)):r=(r,r,r)
        pts=[];faces=[]
        for j in range(h+1):
            v=-pi/2+j*pi/h
            for k in range(n):
                a=tau*k/n
                p=Vector((r[0]*cos(v)*cos(a),r[1]*cos(v)*sin(a),r[2]*sin(v)))
                pts.append(center+(rot@p if rot else p))
                if j<h:
                    q=j*n+k;d=j*n+(k+1)%n
                    faces.append((q,d,d+n,q+n))
        self.add(m,pts,faces,smooth)
    def copy(self,other,at=(0,0,0),rot=None,s=1):
        v=Vector(at);base=len(self.v)
        if rot is None:rot=R()
        self.v.extend(v+rot@(Vector(z)*s) for z in other.v)
        colors=[self.palette.setdefault(k,len(self.palette)) for k in other.palette]
        self.indices.extend(colors[i] for i in other.indices)
        self.smooth.extend(other.smooth)
        self.f.extend(tuple(base+x for x in f) for f in other.f)
    def done(self,name,bevel=0,segments=2):
        data=bpy.data.meshes.new(name)
        data.from_pydata(self.v,[],self.f)
        for material in self.palette:data.materials.append(material)
        data.polygons.foreach_set('material_index',self.indices)
        data.polygons.foreach_set('use_smooth',self.smooth)
        data.update()
        obj=link(bpy.data.objects.new(name,data))
        if bevel>0:
            modifier=obj.modifiers.new('Edge highlight','BEVEL')
            modifier.width=bevel;modifier.segments=segments
            modifier.limit_method='ANGLE';modifier.angle_limit=.5
            modifier.harden_normals=True
            modifier.use_clamp_overlap=False
        return obj
def render(file):
    s=bpy.context.scene
    s.render.filepath=str(file)
    bpy.ops.render.render(write_still=True)
    print('Wrote',Path(file).name,flush=True)
