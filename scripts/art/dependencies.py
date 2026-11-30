"""Dependencies as a structure: the Workbench model of pytest, built in three dimensions.

    Blender -b --factory-startup -P dependencies.py -- ARCS_HTML OUT_DIR [--shot wide|tall|detail]
            [--percent 100] [--samples 384]

The input is the same file the Workbench page draws flat (src/partials/arcs.html): 206 files and the
852 imports between them. Nothing is added for effect. What the picture encodes:

    position along the base   the file's place in the model (grouped by package)
    height of a pin           how many imports start or end at that file
    arc                       one import, from file to file; taller when the two sit further apart
    acid green                the import crosses a package boundary
    titanium                  the import stays inside its package
    lean                      green arcs lean forward, titanium arcs back, further when longer

Tested with Blender 4.1.1, Cycles. The scene is original geometry; no downloaded asset or texture.
"""
import argparse
import math
import re
import sys

import bpy
from mathutils import Vector

ap = argparse.ArgumentParser()
ap.add_argument("arcs")
ap.add_argument("out")
ap.add_argument("--shot", default="wide")
ap.add_argument("--percent", type=int, default=100)
ap.add_argument("--samples", type=int, default=384)
args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])

# ---- the data -------------------------------------------------------------------------------------
svg = open(args.arcs, encoding="utf-8").read()
paths = dict(re.findall(r'<path class="([ix t])" d="([^"]*)"', svg))
BASE = 372.0
SEG = re.compile(r"M([\d.]+) 372C[\d.]+ (-?[\d.]+) [\d.]+ -?[\d.]+ ([\d.]+) 372")
edges = [(kind, float(a), float(c), float(b)) for kind in ("i", "x") for a, c, b in SEG.findall(paths[kind])]
files = [float(v) for v in re.findall(r"M([\d.]+) 372v6", paths["t"])]
assert len(files) == 206 and len(edges) == 852, (len(files), len(edges))
degree = {f: 0 for f in files}
for _, a, _, b in edges:
    degree[a] += 1
    degree[b] += 1
longest = max(abs(b - a) for _, a, _, b in edges)
HUB = max(files, key=lambda f: degree[f])
print("files", len(files), "edges", len(edges), "cross", sum(k == "x" for k, *_ in edges), "hub degree", degree[HUB])

S = 20.0 / 1184.0


def X(px):
    return (px - 600.0) * S


# ---- scene ----------------------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, base, metallic=0.0, rough=0.5, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*base, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = rough
    if emit:
        p.inputs["Emission Color"].default_value = (*emit, 1)
        p.inputs["Emission Strength"].default_value = strength
    return m


def noisy_rough(m, low, high, scale, bump=0.0):
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 9
    noise.inputs["Roughness"].default_value = 0.62
    ramp = nt.nodes.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value = 0.42
    ramp.inputs["From Max"].default_value = 0.62
    ramp.inputs["To Min"].default_value = low
    ramp.inputs["To Max"].default_value = high
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Value"])
    nt.links.new(ramp.outputs["Result"], p.inputs["Roughness"])
    if bump:
        fine = nt.nodes.new("ShaderNodeTexNoise")
        fine.inputs["Scale"].default_value = scale * 22
        fine.inputs["Detail"].default_value = 3
        b = nt.nodes.new("ShaderNodeBump")
        b.inputs["Strength"].default_value = bump
        b.inputs["Distance"].default_value = 0.02
        nt.links.new(tc.outputs["Object"], fine.inputs["Vector"])
        nt.links.new(fine.outputs["Fac"], b.inputs["Height"])
        nt.links.new(b.outputs["Normal"], p.inputs["Normal"])


platinum = material("platinum", (0.78, 0.82, 0.80), metallic=1.0, rough=0.17, emit=(0.80, 0.86, 0.85), strength=0.16)
venom = material("venom", (0.38, 0.66, 0.002), metallic=0.85, rough=0.2, emit=(0.50, 0.84, 0.0), strength=0.36)
titanium = material("titanium", (0.23, 0.25, 0.25), metallic=1.0, rough=0.36)
noisy_rough(titanium, 0.22, 0.46, 3.0)
slab = material("slab", (0.016, 0.018, 0.017), metallic=0.0, rough=0.35)
noisy_rough(slab, 0.18, 0.5, 1.6, bump=0.12)
floor_m = material("floor", (0.007, 0.008, 0.008), rough=0.3)
noisy_rough(floor_m, 0.035, 0.5, 0.23, bump=0.10)
concrete = material("concrete", (0.055, 0.060, 0.058), rough=0.78)
noisy_rough(concrete, 0.6, 0.9, 0.8, bump=0.5)


def curves(name, kind, radius, mat):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    for k, a, ctrl, b in edges:
        if k != kind:
            continue
        lo, hi = sorted((a, b))
        mid, r = (X(lo) + X(hi)) / 2, (X(hi) - X(lo)) / 2
        height = (BASE - ctrl) * 0.75 * S * 1.12
        grow = math.sqrt((hi - lo) / longest)
        lean = math.radians(5 + 34 * grow) if kind == "x" else -math.radians(4 + 30 * grow)
        n = 20 + int(76 * grow)
        sp = cu.splines.new("POLY")
        sp.points.add(n)
        for i in range(n + 1):
            t = i / n
            h = height * max(0.0, math.sin(math.pi * t)) ** 0.86
            sp.points[i].co = (mid - r * math.cos(math.pi * t), h * math.sin(lean), 0.24 + h * math.cos(lean), 1)
    ob = bpy.data.objects.new(name, cu)
    ob.data.materials.append(mat)
    scene.collection.objects.link(ob)


curves("within", "i", 0.0074, platinum)
curves("across", "x", 0.0060, venom)


def box(name, size, at, mat, bevel=0.012):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    ob = bpy.context.object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    ob.data.materials.append(mat)
    if bevel:
        md = ob.modifiers.new("b", "BEVEL")
        md.width = bevel
        md.segments = 3
    return ob


# the base: a plinth under each of the three large groups; the three files between the two biggest
# (the most connected one among them) stand in the gap
for lo, hi in ((8.0, 94.6), (100.4, 545.1), (568.2, 1192.0)):
    lo = min(f for f in files if f >= lo - 0.1)
    hi = max(f for f in files if f <= hi + 0.1)
    box("plinth", (X(hi) - X(lo) + 0.12, 0.62, 0.20), ((X(lo) + X(hi)) / 2, 0, 0.10), slab, 0.02)
top = max(degree.values())
for f in files:
    h = 0.05 + 0.72 * math.sqrt(degree[f] / top)
    box("pin", (0.058, 0.075, h), (X(f), -0.40, 0.20 + h / 2 - 0.06), titanium, 0.008)
    box("foot", (0.05, 0.05, 0.06), (X(f), 0, 0.22), titanium, 0.006)

bpy.ops.mesh.primitive_plane_add(size=140, location=(0, 0, 0))
bpy.context.object.data.materials.append(floor_m)

# architecture: tall concrete fins far behind, and two ahead of the near end to frame the view
for i in range(-16, 17):
    box("fin", (0.55, 1.5, 17), (i * 2.35, 10.5 + 0.0 * i, 8.5), concrete, 0.04)
box("wall", (90, 0.5, 20), (0, 12.2, 10), concrete, 0)


def area(name, at, aim, size, power, colour=(1, 1, 1), shape="RECTANGLE", spread=math.pi):
    light = bpy.data.lights.new(name, "AREA")
    light.shape = shape
    light.size, light.size_y = size
    light.energy = power
    light.color = colour
    light.spread = spread
    ob = bpy.data.objects.new(name, light)
    ob.location = at
    ob.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(ob)
    return ob


area("key", (2.0, -1.2, 11.0), (1.0, 0.1, 0.5), (14.0, 2.6), 520, (0.95, 0.97, 1.0), spread=math.radians(115))
area("graze", (-2.0, 8.9, 13.5), (-2.0, 10.4, 0.0), (30.0, 0.35), 520, (0.82, 0.90, 0.92)).visible_glossy = False  # lights the fins; no streak on the floor
area("rim", (-19.0, 2.6, 3.4), (-6.0, 0.0, 1.6), (1.0, 6.0), 150, (0.78, 0.86, 1.0))
area("low", (13.0, 3.2, 0.5), (4.0, 0.0, 1.0), (2.5, 0.25), 55, (0.75, 0.95, 0.25))
area("face", (8.5, -7.0, 4.6), (1.0, 0.0, 1.0), (6.0, 1.1), 150, (0.90, 0.95, 1.0))
area("pins", (10.0, -3.2, 0.75), (2.0, -0.3, 0.35), (4.0, 0.12), 26, (0.92, 0.96, 1.0), spread=math.radians(70))

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.0012, 0.0014, 0.0014, 1)

# haze, so the light has a body
haze = box("haze", (140, 90, 32), (0, 0, 15.9), bpy.data.materials.new("haze"), 0)
hm = haze.data.materials[0]
hm.use_nodes = True
nt = hm.node_tree
nt.nodes.remove(nt.nodes["Principled BSDF"])
vol = nt.nodes.new("ShaderNodeVolumePrincipled")
vol.inputs["Density"].default_value = 0.0095
vol.inputs["Anisotropy"].default_value = 0.35
nt.links.new(vol.outputs["Volume"], nt.nodes["Material Output"].inputs["Volume"])

# ---- camera ---------------------------------------------------------------------------------------
cam = bpy.data.cameras.new("cam")
ob = bpy.data.objects.new("cam", cam)
scene.collection.objects.link(ob)
scene.camera = ob
SHOTS = {
    #          position              target              lens  shift x, y      size          f-stop
    "wide":   ((13.9, -9.3, 1.30),   (1.5, 0.2, 2.15),   33,  (0.012, 0.012), (2400, 1500), 1.4),
    "tall":   ((15.6, -6.6, 1.15),   (2.6, 0.2, 2.35),   33,  (0.0, -0.09),    (1600, 2000), 1.4),
    "detail": ((X(HUB) + 2.5, -3.0, 0.72), (X(HUB) - 0.15, 0.0, 0.88), 60, (0.0, 0.03), (2200, 1500), 0.28),
}
pos, target, lens, shift, size, fstop = SHOTS[args.shot]
ob.location = pos
ob.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
cam.lens = lens
cam.shift_x, cam.shift_y = shift
cam.sensor_fit = "AUTO"
cam.dof.use_dof = True
cam.dof.focus_distance = (Vector(target) - Vector(pos)).length
cam.dof.aperture_fstop = fstop

# ---- render ---------------------------------------------------------------------------------------
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for device_type in ("METAL", "OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = device_type
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == device_type
        scene.cycles.device = "GPU"
        break
    except TypeError:
        continue
c = scene.cycles
c.samples = args.samples
c.use_adaptive_sampling = True
c.adaptive_threshold = 0.012
c.use_denoising = True
c.denoiser = "OPENIMAGEDENOISE"
c.volume_bounces = 1
c.max_bounces = 7
c.sample_clamp_indirect = 8.0
c.seed = 7
scene.render.resolution_x, scene.render.resolution_y = size
scene.render.resolution_percentage = args.percent
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"

scene.use_nodes = True
tree = scene.node_tree
tree.nodes.clear()
layers = tree.nodes.new("CompositorNodeRLayers")
glare = tree.nodes.new("CompositorNodeGlare")
glare.glare_type = "FOG_GLOW"
glare.threshold = 0.78
glare.size = 8
glare.mix = -0.55
glare.quality = "HIGH"
comp = tree.nodes.new("CompositorNodeComposite")
tree.links.new(layers.outputs["Image"], glare.inputs["Image"])
tree.links.new(glare.outputs["Image"], comp.inputs["Image"])

scene.render.image_settings.file_format = "PNG"
scene.render.filepath = f"{args.out}/dependencies-{args.shot}.png"
bpy.ops.render.render(write_still=True)
print("wrote", scene.render.filepath)
