# Unreal runs this by itself when the editor opens. The first time, it brings in all the art and makes the map.
import unreal

def _first_time(_delta):
    registry = unreal.AssetRegistryHelpers.get_asset_registry()
    if registry.is_loading_assets():
        return
    unreal.unregister_slate_post_tick_callback(_handle)
    if not unreal.EditorAssetLibrary.does_asset_exist('/Game/Hys/Town'):
        import hys_import
        hys_import.run()

_handle = None
if not unreal.SystemLibrary.is_packaged_for_distribution() and hasattr(unreal, 'register_slate_post_tick_callback'):
    _handle = unreal.register_slate_post_tick_callback(_first_time)
