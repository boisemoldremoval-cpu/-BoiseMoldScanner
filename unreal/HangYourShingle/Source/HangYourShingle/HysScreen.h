#pragma once

#include "CoreMinimal.h"
#include "Widgets/SCompoundWidget.h"
#include "Dom/JsonObject.h"
#include "Styling/SlateBrush.h"
#include "Styling/SlateTypes.h"

class SVerticalBox;
class SBox;
class STextBlock;

DECLARE_DELEGATE_TwoParams(FHysSay, const FString& /*Id*/, const FString& /*Text, for typing*/);
DECLARE_DELEGATE_RetVal_OneParam(const FSlateBrush*, FHysFace, const FString& /*Who*/);

// Everything flat on the screen: money, goal, messages, panels with buttons, and the work needle. It only draws what the brain says.
class SHysScreen : public SCompoundWidget
{
public:
	SLATE_BEGIN_ARGS(SHysScreen) {}
		SLATE_EVENT(FHysSay, OnPress)
		SLATE_EVENT(FHysSay, OnText)
		SLATE_EVENT(FSimpleDelegate, OnBack)
		SLATE_EVENT(FHysFace, OnFace)
	SLATE_END_ARGS()

	void Construct(const FArguments& InArgs);
	void Show(const TSharedPtr<FJsonObject>& View);
	// Needle from 0 to 1, or below 0 when there is no work to time
	void SetNeedle(float InNeedle, float InLow, float InHigh);
	void SetTrip(float Metres);
	void SetStars(int32 Count);
	bool HasPanel() const { return bPanel; }

	virtual int32 OnPaint(const FPaintArgs& Args, const FGeometry& Geo, const FSlateRect& Cull, FSlateWindowElementList& Out, int32 Layer, const FWidgetStyle& Style, bool bEnabled) const override;
	virtual void Tick(const FGeometry& Geo, const double Now, const float Delta) override;

private:
	void FillPanel(const TSharedPtr<FJsonObject>& Panel);
	void FillHud(const TSharedPtr<FJsonObject>& Hud);
	TSharedRef<SWidget> Row(const TSharedPtr<FJsonObject>& R);
	TSharedRef<SWidget> Button(const FString& Label, const FString& Detail, const FString& Id, bool bOff, bool bQuiet, bool bPicked);

	FHysSay Press, Typed;
	FSimpleDelegate Back;
	FHysFace Face;
	TSharedPtr<SBox> PanelBox, HudBox;
	TSharedPtr<STextBlock> HintText, ToastText, TripText, StarText;
	TSharedPtr<SWidget> HintBox, ToastBox;
	FSlateBrush Card, Tile, Learn, Dark, Main, MainHot, Quiet, QuietHot, Picked, Off;
	FButtonStyle MainStyle, QuietStyle, PickedStyle;
	FSlateBrush White;
	FString PanelWas, HudWas, TripName;
	int32 ToastSeen = 0;
	float ToastLeft = 0, Needle = -1, Low = 0, High = 0;
	bool bPanel = false;
};
