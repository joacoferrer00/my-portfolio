"""Reading stone: procedural plano-convex glass dome -> GLB, baked light ratio (shadow + caustic), Cycles look-dev still.

node .design/tools/blender.mjs -b --factory-startup --python-exit-code 1 -P blender/dome.py -- <out_dir> <steps> [size] [samples] [page.png]
steps: comma list of glb, bake, still
  glb    dome mesh (unit base radius, +Z up, flat side on z=0) exported as raw GLB
  bake   top-down orthographic Cycles render of a white page under the dome. The dome is hidden from the camera
         and still bends the key light, so the image is pure light on the page: contact shadow, the dark ring
         where rays were bent away and the caustic where they landed. Saved as a ratio against the unshadowed page.
  still  Cycles beauty render through the web camera, with a page texture. Look-dev reference for the shader.

All dimensions are in dome radii. The web scene uses the same numbers (src/lib/optics.ts).
"""
import bpy, bmesh, sys, os, math, json, time
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
OUT = os.path.abspath(argv[0])
STEPS = set(argv[1].split(","))
SIZE = int(argv[2]) if len(argv) > 2 else 512
SAMPLES = int(argv[3]) if len(argv) > 3 else 32
PAGE = os.path.abspath(argv[4]) if len(argv) > 4 else None
os.makedirs(OUT, exist_ok=True)

# ---- shared optics constants (keep in sync with src/lib/optics.ts) ----
IOR = 1.56
Z0 = 0.09          # height of the straight wall
HC = 0.52          # height of the spherical cap above the wall
CHAMFER = 0.022    # bottom bevel
FILLET = 0.085     # rounding between cap and wall
KEY_DIR = Vector((-0.42, 0.38, 0.82)).normalized()   # towards the key light (screen: up-left, towards the viewer)
KEY_DIST = 7.0
KEY_ANGLE = 16.0   # apparent size of the key, degrees: sets the penumbra
BAKE_HALF = 1.8    # the bake covers [-1.8, 1.8] radii around the dome centre
RHO = (1 + HC * HC) / (2 * HC)
ZC = Z0 + HC - RHO

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def profile():
    """(r, z) polyline from the apex down to the base edge, corners rounded."""
    pts = []
    a_end = math.asin(1 / RHO)
    n_cap = 56
    for i in range(n_cap + 1):
        # denser towards the rim, where curvature of the image is highest
        t = (i / n_cap) ** 0.8
        a = a_end * t
        pts.append((RHO * math.sin(a), ZC + RHO * math.cos(a)))
    corner_top = pts[-1]                    # (1, Z0)
    corner_bot = (1.0, CHAMFER)
    base = (1.0 - CHAMFER, 0.0)

    def fillet(p_prev, p, p_next, radius, n):
        a = Vector(p_prev) - Vector(p)
        b = Vector(p_next) - Vector(p)
        la, lb = a.length, b.length
        a.normalize(); b.normalize()
        ang = a.angle(b)
        d = min(radius / math.tan(ang / 2), la * 0.9, lb * 0.9)
        p0 = Vector(p) + a * d
        p1 = Vector(p) + b * d
        out = []
        for i in range(n + 1):   # quadratic bezier is close enough to an arc at these angles
            t = i / n
            q = p0 * (1 - t) ** 2 + Vector(p) * 2 * t * (1 - t) + p1 * t * t
            out.append((q.x, q.y))
        return out

    head = pts[:-6]
    out = list(head)
    out += fillet(head[-1], corner_top, corner_bot, FILLET, 10)
    out += fillet(corner_top, corner_bot, base, CHAMFER * 0.9, 5)
    out.append(base)
    return out


def build_dome(segments=144, closed=False):
    prof = profile()
    bm = bmesh.new()
    rings = []
    apex = bm.verts.new((0, 0, prof[0][1]))
    for (r, z) in prof[1:]:
        ring = [bm.verts.new((r * math.cos(2 * math.pi * s / segments), r * math.sin(2 * math.pi * s / segments), z)) for s in range(segments)]
        rings.append(ring)
    for s in range(segments):
        bm.faces.new((apex, rings[0][s], rings[0][(s + 1) % segments]))
    for a, b in zip(rings, rings[1:]):
        for s in range(segments):
            t = (s + 1) % segments
            bm.faces.new((a[s], b[s], b[t], a[t]))
    if closed:   # Cycles needs a closed solid; the web mesh has no underside (it is never seen)
        bm.faces.new(list(reversed(rings[-1])))
    bm.normal_update()
    me = bpy.data.meshes.new("dome")
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = len(p.vertices) < 10
    ob = bpy.data.objects.new("dome", me)
    sc.collection.objects.link(ob)
    return ob


def glass():
    m = bpy.data.materials.new("glass")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    g = nt.nodes.new("ShaderNodeBsdfGlass")
    g.inputs["IOR"].default_value = IOR
    g.inputs["Roughness"].default_value = 0.0
    g.inputs["Color"].default_value = (1, 1, 1, 1)
    nt.links.new(g.outputs[0], out.inputs[0])
    return m


def page_material(image=None, half=4.0):
    m = bpy.data.materials.new("page")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.9
    b.inputs["Specular IOR Level"].default_value = 0.0
    if image:
        tex = m.node_tree.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(image)
        tex.extension = "CLIP"
        m.node_tree.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    else:
        b.inputs["Base Color"].default_value = (0.8, 0.8, 0.8, 1)
    return m


def add_plane(half_x, half_y, mat):
    bpy.ops.mesh.primitive_plane_add(size=2)
    p = bpy.context.object
    p.scale = (half_x, half_y, 1)
    p.data.materials.append(mat)
    return p


def lights(key_w, world):
    # A sun with a wide disc: the irradiance on the page is uniform (the ratio needs that) and the penumbra is soft.
    l = bpy.data.lights.new("key", "SUN")
    l.energy = key_w
    l.angle = math.radians(KEY_ANGLE)
    l.cycles.is_caustics_light = True
    o = bpy.data.objects.new("key", l)
    o.location = KEY_DIR * KEY_DIST
    o.rotation_euler = KEY_DIR.to_track_quat("Z", "Y").to_euler()
    sc.collection.objects.link(o)
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (1, 1, 1, 1)
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = world
    sc.world = w


def cycles(samples, w, h):
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = False
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 12
    sc.cycles.transmission_bounces = 10
    sc.cycles.glossy_bounces = 6
    sc.cycles.caustics_refractive = True
    sc.cycles.caustics_reflective = True
    sc.cycles.blur_glossy = 0.0
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 100
    sc.render.threads_mode = "FIXED"
    sc.render.threads = 6


facts = {"blender": bpy.app.version_string, "ior": IOR, "z0": Z0, "hc": HC, "rho": RHO, "zc": ZC,
         "height": Z0 + HC, "key_dir": list(KEY_DIR), "bake_half": BAKE_HALF}

dome = build_dome(closed=bool(STEPS & {"bake", "still"}))
if STEPS & {"bake", "still"}:
    dome.location.z = 0.004   # a hair of air under the flat side, as when glass rests on paper
dome.data.materials.append(glass())
facts["verts"] = len(dome.data.vertices)
facts["tris"] = sum(len(p.vertices) - 2 for p in dome.data.polygons)

if "glb" in STEPS:
    bpy.ops.object.select_all(action="DESELECT")
    dome.select_set(True)
    bpy.context.view_layer.objects.active = dome
    # +Z up in Blender. The web scene looks down -Z at the page, so export without the Y-up conversion.
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "dome.raw.glb"), use_selection=True, export_yup=False,
                              export_apply=True, export_materials="NONE", export_normals=True, export_texcoords=False)
    with open(os.path.join(OUT, "profile.json"), "w") as f:
        json.dump([[round(r, 5), round(z, 5)] for r, z in profile()], f)

if "bake" in STEPS:
    t0 = time.time()
    page = add_plane(6, 6, page_material())
    page.cycles.is_caustics_receiver = True
    dome.cycles.is_caustics_caster = True
    dome.visible_camera = False
    lights(key_w=2.6, world=0.6)
    cam = bpy.data.cameras.new("ortho")
    cam.type = "ORTHO"
    cam.ortho_scale = BAKE_HALF * 2
    co = bpy.data.objects.new("ortho", cam)
    co.location = (0, 0, 20)
    sc.collection.objects.link(co)
    sc.camera = co
    cycles(SAMPLES, SIZE, SIZE)
    sc.view_settings.view_transform = "Raw"
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_depth = "32"
    exr = os.path.join(OUT, "bake.exr")
    sc.render.filepath = exr
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(exr)
    px = np.array(img.pixels[:], dtype=np.float32).reshape(SIZE, SIZE, 4)[:, :, 0]   # bottom row first
    ref = float(np.median(np.concatenate([px[:8, :8].ravel(), px[-8:, -8:].ravel(), px[:8, -8:].ravel(), px[-8:, :8].ravel()])))
    ratio = px / ref
    facts["bake"] = {"ref": ref, "min": float(ratio.min()), "max": float(ratio.max()), "p99": float(np.percentile(ratio, 99)),
                     "p999": float(np.percentile(ratio, 99.9)), "seconds": round(time.time() - t0, 1), "size": SIZE, "samples": SAMPLES}
    # R: ratio up to 1 (shadow). G: light above 1, sqrt encoded over a range of 4 (caustic). B: ratio / 4 for inspection.
    out = np.zeros((SIZE, SIZE, 4), dtype=np.float32)
    out[:, :, 0] = np.clip(ratio, 0, 1)
    out[:, :, 1] = np.sqrt(np.clip((ratio - 1) / 4, 0, 1))
    out[:, :, 2] = np.clip(ratio / 4, 0, 1)
    out[:, :, 3] = 1
    res = bpy.data.images.new("ratio", SIZE, SIZE, alpha=False, float_buffer=False, is_data=True)
    res.pixels = out.ravel().tolist()
    res.filepath_raw = os.path.join(OUT, "light-ratio.png")
    res.file_format = "PNG"
    res.save()
    bpy.data.objects.remove(page)
    bpy.data.objects.remove(co)

if "still" in STEPS:
    t0 = time.time()
    for o in [o for o in sc.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(o)
    dome.visible_camera = True
    dome.cycles.is_caustics_caster = True
    w, h = (SIZE, int(SIZE * 0.75))
    half_x = 2.6
    page = add_plane(half_x, half_x * h / w, page_material(PAGE))
    page.cycles.is_caustics_receiver = True
    lights(key_w=2.6, world=0.6)
    cam = bpy.data.cameras.new("web")
    dist = 6.0                                   # camera height in radii, as in the web scene
    cam.sensor_fit = "HORIZONTAL"
    cam.angle = 2 * math.atan(half_x / dist)
    co = bpy.data.objects.new("web", cam)
    co.location = (0, 0, dist)
    sc.collection.objects.link(co)
    sc.camera = co
    cycles(SAMPLES, w, h)
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = os.path.join(OUT, "still-cycles.png")
    bpy.ops.render.render(write_still=True)
    facts["still"] = {"seconds": round(time.time() - t0, 1), "w": w, "h": h, "samples": SAMPLES}

with open(os.path.join(OUT, "facts-" + "-".join(sorted(STEPS)) + ".json"), "w") as f:
    json.dump(facts, f, indent=2)
print("FACTS", json.dumps(facts))
