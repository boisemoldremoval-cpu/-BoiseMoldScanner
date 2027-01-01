using UnrealBuildTool;

public class HangYourShingleEditorTarget : TargetRules
{
	public HangYourShingleEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.V2;
		ExtraModuleNames.Add("HangYourShingle");
	}
}
