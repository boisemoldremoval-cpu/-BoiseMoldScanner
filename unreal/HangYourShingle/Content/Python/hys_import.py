# Brings the files in the Art folder into Unreal: pictures, materials, meshes, people, movements and sounds, and then makes the map.
# It runs by itself the first time. To run it again: Tools > Execute Python Script, and pick this file. Anything already imported is replaced.
import glob
import os
import re
import unreal

ROOT = '/Game/Hys'
ART = os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), 'Art')
tools = unreal.AssetToolsHelpers.get_asset_tools()
lib = unreal.EditorAssetLibrary
mel = unreal.MaterialEditingLibrary
MP = unreal.MaterialProperty
problems = []


def put(thing, name, value):
    # Unreal renames a setting now and then. One odd name shouldn't stop the whole import
    try:
        thing.set_editor_property(name, value)
    except Exception as e:
        unreal.log_warning('Hang Your Shingle: skipped {0} ({1})'.format(name, e))


def files(pattern):
    return [(os.path.splitext(os.path.basename(f))[0], f) for f in sorted(glob.glob(os.path.join(ART, pattern)))]


def bring(name, path, folder, options=None):
    task = unreal.AssetImportTask()
    put(task, 'filename', path)
    put(task, 'destination_path', ROOT + '/' + folder)
    put(task, 'destination_name', name)
    put(task, 'automated', True)
    put(task, 'replace_existing', True)
    put(task, 'save', False)
    if options:
        put(task, 'options', options)
    tools.import_asset_tasks([task])
    asset = unreal.load_asset('{0}/{1}/{2}'.format(ROOT, folder, name)) if lib.does_asset_exist('{0}/{1}/{2}'.format(ROOT, folder, name)) else None
    if not asset:
        problems.append(name)
    return asset


# ---------- pictures ----------
def picture(name, path):
    t = bring(name, path, 'Tex')
    if t and name.endswith('_N'):
        put(t, 'srgb', False)
        put(t, 'compression_settings', unreal.TextureCompressionSettings.TC_NORMALMAP)
    return t


# ---------- materials ----------
# name: roughness, metalness. Each has a picture (and a depth map if there is one) times the colours painted on the mesh.
SURFACES = {
    'siding': (.75, 0), 'brick': (.9, 0), 'brick2': (.9, 0), 'roof': (.9, 0), 'stucco': (.9, 0), 'asphalt': (.95, 0), 'walk': (.9, 0), 'bark': (.9, 0), 'grass': (1, 0),
    'trim': (.55, 0), 'glass': (.06, .35), 'cglass': (.06, .35), 'sign': (.6, 0), 'paint': (.28, .25), 'leaf': (.85, 0), 'ever': (.85, 0),
}
ROUGH_GROUND = ('grass', 'asphalt', 'walk', 'roof', 'brick', 'brick2', 'stucco', 'siding')


def fresh_material(name):
    path = '{0}/Mat/{1}'.format(ROOT, name)
    if lib.does_asset_exist(path):
        m = unreal.load_asset(path)
        mel.delete_all_material_expressions(m)
        return m
    return tools.create_asset(name, ROOT + '/Mat', unreal.Material, unreal.MaterialFactoryNew())


def node(m, kind, x, y, **values):
    n = mel.create_material_expression(m, kind, x, y)
    for k, v in values.items():
        put(n, k, v)
    return n


def times(m, a, a_out, b, b_out, x, y):
    n = node(m, unreal.MaterialExpressionMultiply, x, y)
    mel.connect_material_expressions(a, a_out, n, 'A')
    mel.connect_material_expressions(b, b_out, n, 'B')
    return n


def number(m, prop, value, y):
    mel.connect_material_property(node(m, unreal.MaterialExpressionConstant, -300, y, r=float(value)), '', prop)


def sample(m, texture, y, normal=False):
    n = node(m, unreal.MaterialExpressionTextureSample, -1000, y, texture=texture)
    if normal:
        put(n, 'sampler_type', unreal.MaterialSamplerType.SAMPLERTYPE_NORMAL)
    return n


def surface(kind, tex):
    m = fresh_material('M_' + kind)
    rough, metal = SURFACES[kind]
    vertex = node(m, unreal.MaterialExpressionVertexColor, -1000, 250)
    tint = node(m, unreal.MaterialExpressionVectorParameter, -1000, 450, parameter_name='Color', default_value=unreal.LinearColor(1, 1, 1, 1))
    colour = times(m, vertex, '', tint, '', -750, 300)
    pic = tex.get('T_leaf' if kind in ('leaf', 'ever') else 'T_' + kind)
    if pic:
        s = sample(m, pic, 0)
        colour = times(m, s, 'RGB', colour, '', -550, 150)
        if kind in ('leaf', 'ever'):
            put(m, 'blend_mode', unreal.BlendMode.BLEND_MASKED)
            put(m, 'two_sided', True)
            put(m, 'opacity_mask_clip_value', .42)
            put(m, 'shading_model', unreal.MaterialShadingModel.MSM_TWO_SIDED_FOLIAGE)
            mel.connect_material_property(s, 'A', MP.MP_OPACITY_MASK)
            glow = times(m, colour, '', node(m, unreal.MaterialExpressionConstant, -550, 420, r=.35), '', -350, 420)
            mel.connect_material_property(glow, '', MP.MP_SUBSURFACE_COLOR)
    if kind in ROUGH_GROUND:
        # Uneven patches a few metres wide, so big walls and lawns don't look like wallpaper
        try:
            noise = node(m, unreal.MaterialExpressionNoise, -1000, 650, scale=.0035, levels=3, output_min=.82, output_max=1.12)
            colour = times(m, colour, '', noise, '', -380, 200)
        except Exception as e:
            unreal.log_warning('Hang Your Shingle: no noise on {0} ({1})'.format(kind, e))
    mel.connect_material_property(colour, '', MP.MP_BASE_COLOR)
    deep = tex.get('T_' + kind + '_N')
    if deep:
        mel.connect_material_property(sample(m, deep, 850, True), 'RGB', MP.MP_NORMAL)
    number(m, MP.MP_ROUGHNESS, rough, 600)
    number(m, MP.MP_METALLIC, metal, 700)
    if kind == 'glass':
        # Windows light up at night
        glow = node(m, unreal.MaterialExpressionScalarParameter, -700, 900, parameter_name='Glow', default_value=0.0)
        warm = node(m, unreal.MaterialExpressionConstant3Vector, -700, 1000, constant=unreal.LinearColor(1, .55, .15, 1))
        mel.connect_material_property(times(m, glow, '', warm, '', -450, 950), '', MP.MP_EMISSIVE_COLOR)
    finish(m)


def beam():
    m = fresh_material('M_beam')
    put(m, 'blend_mode', unreal.BlendMode.BLEND_TRANSLUCENT)
    put(m, 'shading_model', unreal.MaterialShadingModel.MSM_UNLIT)
    put(m, 'two_sided', True)
    tint = node(m, unreal.MaterialExpressionVectorParameter, -700, 0, parameter_name='Color', default_value=unreal.LinearColor(1, 1, 1, 1))
    vertex = node(m, unreal.MaterialExpressionVertexColor, -700, 250)
    mel.connect_material_property(times(m, tint, '', node(m, unreal.MaterialExpressionConstant, -700, 150, r=3.0), '', -400, 0), '', MP.MP_EMISSIVE_COLOR)
    mel.connect_material_property(times(m, vertex, 'R', node(m, unreal.MaterialExpressionConstant, -700, 400, r=.6), '', -400, 250), '', MP.MP_OPACITY)
    finish(m)


def clothes(name, texture):
    m = fresh_material(name)
    put(m, 'blend_mode', unreal.BlendMode.BLEND_MASKED)
    put(m, 'two_sided', True)
    put(m, 'used_with_skeletal_mesh', True)
    s = sample(m, texture, 0)
    mel.connect_material_property(s, 'RGB', MP.MP_BASE_COLOR)
    mel.connect_material_property(s, 'A', MP.MP_OPACITY_MASK)
    number(m, MP.MP_ROUGHNESS, .75, 300)
    number(m, MP.MP_SPECULAR, .3, 400)
    finish(m)


def finish(m):
    mel.recompile_material(m)


# ---------- meshes, people and movements ----------
def mesh_options():
    o = unreal.FbxImportUI()
    put(o, 'automated_import_should_detect_type', False)
    put(o, 'mesh_type_to_import', unreal.FBXImportType.FBXIT_STATIC_MESH)
    put(o, 'import_mesh', True)
    put(o, 'import_as_skeletal', False)
    put(o, 'import_animations', False)
    put(o, 'import_materials', False)
    put(o, 'import_textures', False)
    d = o.static_mesh_import_data
    put(d, 'combine_meshes', True)
    put(d, 'auto_generate_collision', False)
    put(d, 'generate_lightmap_u_vs', False)
    put(d, 'remove_degenerates', False)
    put(d, 'normal_import_method', unreal.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS)
    put(d, 'vertex_color_import_option', unreal.VertexColorImportOption.REPLACE)
    return o


def people_options(skeleton):
    o = unreal.FbxImportUI()
    put(o, 'automated_import_should_detect_type', False)
    put(o, 'mesh_type_to_import', unreal.FBXImportType.FBXIT_SKELETAL_MESH)
    put(o, 'import_mesh', True)
    put(o, 'import_as_skeletal', True)
    put(o, 'import_animations', False)
    put(o, 'import_materials', False)
    put(o, 'import_textures', False)
    put(o, 'create_physics_asset', False)
    if skeleton:
        put(o, 'skeleton', skeleton)
    put(o.skeletal_mesh_import_data, 'normal_import_method', unreal.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS)
    put(o.skeletal_mesh_import_data, 'import_morph_targets', False)
    return o


def move_options(skeleton):
    o = unreal.FbxImportUI()
    put(o, 'automated_import_should_detect_type', False)
    put(o, 'mesh_type_to_import', unreal.FBXImportType.FBXIT_ANIMATION)
    put(o, 'import_mesh', False)
    put(o, 'import_as_skeletal', True)
    put(o, 'import_animations', True)
    put(o, 'import_materials', False)
    put(o, 'import_textures', False)
    put(o, 'skeleton', skeleton)
    return o


def make_map():
    path = ROOT + '/Town'
    if not lib.does_asset_exist(path):
        if not unreal.EditorLevelLibrary.new_level(path):
            problems.append('Town map')
            return
        unreal.EditorLevelLibrary.spawn_actor_from_class(unreal.PlayerStart, unreal.Vector(0, 0, 200))
        unreal.EditorLevelLibrary.save_current_level()


def tell(words):
    unreal.log('Hang Your Shingle: ' + words)
    try:
        unreal.EditorDialog.show_message('Hang Your Shingle', words, unreal.AppMsgType.OK)
    except Exception:
        pass


def run():
    del problems[:]
    meshes, people, moves, pictures, sounds = files('SM_*.fbx'), files('SK_*.fbx'), files('A_*.fbx'), files('T_*.png'), files('S_*.wav')
    total = len(meshes) + len(people) * 2 + len(moves) + len(pictures) + len(sounds) + len(SURFACES) + 2
    tex = {}
    with unreal.ScopedSlowTask(total, 'Hang Your Shingle: bringing in the town') as job:
        job.make_dialog(False)

        def step(words):
            job.enter_progress_frame(1, words)

        for name, path in pictures:
            step('Pictures: ' + name)
            tex[name] = picture(name, path)
        for kind in SURFACES:
            step('Materials: ' + kind)
            surface(kind, tex)
        step('Materials: markers')
        beam()
        for name, _ in people:
            step('Clothes: ' + name)
            for t in sorted(k for k in tex if re.match('T_' + name[3:] + r'_\d+$', k)):
                if tex[t]:
                    clothes('P_' + t[2:], tex[t])
        for name, path in meshes:
            step('Buildings and cars: ' + name)
            bring(name, path, 'Mesh', mesh_options())
        skeleton = None
        for name, path in people:
            step('People: ' + name)
            body = bring(name, path, 'People', people_options(skeleton))
            if body and not skeleton:
                skeleton = body.get_editor_property('skeleton')
                if not unreal.HysTools.share_movements(skeleton):
                    problems.append('shared movements')
        for name, path in moves:
            step('Movements: ' + name)
            if skeleton:
                bring(name, path, 'Move', move_options(skeleton))
        for name, path in sounds:
            step('Sounds: ' + name)
            bring(name, path, 'Sound')
        step('Saving')
        lib.save_directory(ROOT, False, True)
        make_map()
    if problems:
        unreal.log_error('Hang Your Shingle: these did not come in: ' + ', '.join(problems))
        tell('Almost everything came in, but these did not:\n\n' + ', '.join(problems[:20]))
    else:
        tell('The town is ready. Press Play (Alt+P) to start.')


if __name__ == '__main__':
    run()
