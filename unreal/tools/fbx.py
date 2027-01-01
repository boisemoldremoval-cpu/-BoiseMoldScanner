# Step 4. Blender turns the meshes, people and movements into FBX files Unreal can import. Usage: <blender python> fbx.py <work folder> [meshes|people|moves] [part] [parts]
import bpy, json, glob, os, sys, shutil, numpy as np
W, what = sys.argv[1], sys.argv[2]; part, parts = (int(x) for x in (sys.argv[3:5] or (0, 1)))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../HangYourShingle/Art'); os.makedirs(OUT, exist_ok=True)
def clean(): bpy.ops.wm.read_factory_settings(use_empty=True); u = bpy.context.scene.unit_settings; u.system = 'METRIC'; u.scale_length = .01; bpy.context.scene.render.fps = 30
def save(name, **k): bpy.ops.export_scene.fbx(filepath=f'{OUT}/{name}.fbx', axis_forward='-Z', axis_up='Y', global_scale=1, apply_unit_scale=True, add_leaf_bones=False, mesh_smooth_type='OFF', path_mode='STRIP', embed_textures=False, **k)
if what == 'meshes':
    for f in sorted(glob.glob(W + '/*.mesh.json'))[part::parts]:
        name = os.path.basename(f)[:-10]; clean(); V = []; NO = []; UV = []; CO = []; FA = []; MI = []; mats = []; base = 0
        for q in json.load(open(f)):
            p = np.array(q['p'], np.float64).reshape(-1, 3); k = len(p); idx = np.array(q['i'] if q['i'] else range(k)).reshape(-1, 3); nr = np.array(q['n']).reshape(-1, 3)
            # three.js is y-up facing +z; Blender is z-up. (x, y, z) -> (x, -z, y), and metres to centimetres
            V.append(np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1) * 100); NO.append(np.stack([nr[:, 0], -nr[:, 2], nr[:, 1]], 1)); UV.append(np.array(q['u']).reshape(-1, 2) if q['u'] else np.zeros((k, 2))); CO.append(np.array(q['c']).reshape(-1, 3) if q['c'] else np.ones((k, 3)))
            a, b, c = (p[idx[:, i]] for i in range(3)); idx = idx[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-9]
            if q['mat'] not in mats: mats.append(q['mat'])
            FA.append(idx + base); MI.append(np.full(len(idx), mats.index(q['mat']))); base += k
        V, NO, UV, CO, FA, MI = (np.concatenate(x) for x in (V, NO, UV, CO, FA, MI)); me = bpy.data.meshes.new('SM_' + name); me.from_pydata(V.tolist(), [], FA.tolist())
        for m in mats: me.materials.append(bpy.data.materials.new('M_' + m))
        me.polygons.foreach_set('material_index', MI.astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(FA), bool)); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li)
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', UV[li].ravel()); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); ca.data.foreach_set('color', np.concatenate([CO[li], np.ones((len(li), 1))], 1).ravel())
        me.normals_split_custom_set(NO[li].tolist()); me.update(); o = bpy.data.objects.new('SM_' + name, me); bpy.context.scene.collection.objects.link(o)
        save('SM_' + name, object_types={'MESH'}, colors_type='LINEAR', bake_anim=False); print(name, len(FA), 'triangles', mats)
elif what == 'people':
    for q in json.load(open(W + '/people.json'))[part::parts]:
        clean(); bpy.context.scene.unit_settings.scale_length = 1; bpy.ops.import_scene.gltf(filepath=f'{W}/p_{q["key"]}.glb', bone_heuristic='BLENDER'); bpy.context.scene.unit_settings.scale_length = .01; arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); ms = [o for o in bpy.data.objects if o.type == 'MESH' and o.vertex_groups]
        for o in list(bpy.data.objects):
            if o != arm and o not in ms: bpy.data.objects.remove(o)
        arm.name = 'Armature'; [setattr(o, 'name', 'SK_' + q['key']) for o in ms]; save('SK_' + q['key'], object_types={'ARMATURE', 'MESH'}, bake_anim=False, use_armature_deform_only=False); print(q['key'], len(arm.data.bones), 'bones', arm.data.bones[0].name, [round(x) for x in ms[0].dimensions])
else:
    clean(); bpy.context.scene.unit_settings.scale_length = 1; bpy.ops.import_scene.gltf(filepath=f'{W}/moves.glb', bone_heuristic='BLENDER'); bpy.context.scene.unit_settings.scale_length = .01; arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o != arm]; arm.name = 'Armature'; ad = arm.animation_data; [ad.nla_tracks.remove(t) for t in list(ad.nla_tracks)]
    for a in list(bpy.data.actions):
        ad.action = a
        if hasattr(ad, 'action_slot') and a.slots: ad.action_slot = a.slots[0]
        s = bpy.context.scene; s.frame_start = 0; s.frame_end = max(1, round(a.frame_range[1])); n = a.name.split('_Armature')[0]; save(n, object_types={'ARMATURE'}, bake_anim=True, bake_anim_use_all_actions=False, bake_anim_use_nla_strips=False, bake_anim_force_startend_keying=True, bake_anim_simplify_factor=0); print(n, s.frame_end, 'frames')
