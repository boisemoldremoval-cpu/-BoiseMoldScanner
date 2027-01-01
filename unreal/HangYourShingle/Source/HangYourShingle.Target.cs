using UnrealBuildTool;

public class HangYourShingleTarget : TargetRules
{
	public HangYourShingleTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Game;
		DefaultBuildSettings = BuildSettingsVersion.V2;
		ExtraModuleNames.Add("HangYourShingle");
	}
}
