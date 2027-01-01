#include "HysScreen.h"
#include "HysJson.h"
#include "Rendering/DrawElements.h"
#include "Serialization/JsonWriter.h"
#include "Styling/CoreStyle.h"
#include "Brushes/SlateColorBrush.h"
#include "Brushes/SlateRoundedBoxBrush.h"
#include "Widgets/Images/SImage.h"
#include "Widgets/Input/SButton.h"
#include "Widgets/Input/SEditableTextBox.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Layout/SScrollBox.h"
#include "Widgets/Layout/SWrapBox.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/SNullWidget.h"
#include "Widgets/SOverlay.h"
#include "Widgets/Text/STextBlock.h"

using namespace HysJson;

namespace
{
	FLinearColor Hex(const TCHAR* Code) { return FLinearColor(FColor::FromHex(Code)); }
	const FLinearColor Ink = Hex(TEXT("22302B")), Soft = Hex(TEXT("5D6A64")), Green = Hex(TEXT("1F6B4A")), GreenHot = Hex(TEXT("2A8760")), Red = Hex(TEXT("B23A2E")), Paper = Hex(TEXT("FBF8F1")), Cream = Hex(TEXT("F0EADC")), Gold = Hex(TEXT("FFD84A"));
	FSlateFontInfo Font(bool bBold, int32 Size) { return FCoreStyle::GetDefaultFontStyle(bBold ? "Bold" : "Regular", Size); }
	FString Flat(const TSharedPtr<FJsonObject>& O) { FString S; if (O.IsValid()) { TSharedRef<TJsonWriter<>> W = TJsonWriterFactory<>::Create(&S); FJsonSerializer::Serialize(O.ToSharedRef(), W); } return S; }
	TSharedRef<STextBlock> Words(const FString& T, const FSlateFontInfo& F, const FLinearColor& C) { return SNew(STextBlock).Text(FText::FromString(T)).Font(F).ColorAndOpacity(C).AutoWrapText(true); }
	FButtonStyle MakeStyle(const FSlateBrush& Normal, const FSlateBrush& Hot, const FSlateBrush& Dim)
	{
		FButtonStyle S;
		S.SetNormal(Normal).SetHovered(Hot).SetPressed(Hot).SetDisabled(Dim).SetNormalPadding(FMargin(0)).SetPressedPadding(FMargin(0, 1, 0, 0));
		return S;
	}
}

void SHysScreen::Construct(const FArguments& InArgs)
{
	Press = InArgs._OnPress; Typed = InArgs._OnText; Back = InArgs._OnBack; Face = InArgs._OnFace;
	Card = FSlateRoundedBoxBrush(Paper, 16.f);
	Tile = FSlateRoundedBoxBrush(Cream, 10.f);
	Learn = FSlateRoundedBoxBrush(Hex(TEXT("DCEBDD")), 10.f);
	Dark = FSlateRoundedBoxBrush(FLinearColor(0.01f, 0.02f, 0.018f, 0.78f), 12.f);
	Main = FSlateRoundedBoxBrush(Green, 10.f);
	MainHot = FSlateRoundedBoxBrush(GreenHot, 10.f);
	Quiet = FSlateRoundedBoxBrush(Hex(TEXT("E4DCC9")), 10.f);
	QuietHot = FSlateRoundedBoxBrush(Hex(TEXT("D6CBB2")), 10.f);
	Picked = FSlateRoundedBoxBrush(Ink, 10.f);
	Off = FSlateRoundedBoxBrush(Hex(TEXT("DDD8CC")), 10.f);
	White = FSlateColorBrush(FLinearColor::White);
	MainStyle = MakeStyle(Main, MainHot, Off);
	QuietStyle = MakeStyle(Quiet, QuietHot, Off);
	PickedStyle = MakeStyle(Picked, Picked, Off);

	ChildSlot
	[
		SNew(SOverlay)
		+ SOverlay::Slot().HAlign(HAlign_Left).VAlign(VAlign_Top).Padding(24)
		[
			SAssignNew(HudBox, SBox).WidthOverride(400.f)
		]
		+ SOverlay::Slot().HAlign(HAlign_Right).VAlign(VAlign_Top).Padding(24)
		[
			SNew(SVerticalBox)
			+ SVerticalBox::Slot().AutoHeight().HAlign(HAlign_Right)
			[
				SAssignNew(StarText, STextBlock).Font(Font(true, 26)).ColorAndOpacity(Gold).ShadowOffset(FVector2D(1, 1)).ShadowColorAndOpacity(FLinearColor::Black)
			]
			+ SVerticalBox::Slot().AutoHeight().HAlign(HAlign_Right)
			[
				SAssignNew(TripText, STextBlock).Font(Font(true, 16)).ColorAndOpacity(Gold).ShadowOffset(FVector2D(1, 1)).ShadowColorAndOpacity(FLinearColor::Black)
			]
		]
		+ SOverlay::Slot().HAlign(HAlign_Center).VAlign(VAlign_Top).Padding(0, 28)
		[
			SAssignNew(ToastBox, SBorder).BorderImage(&Dark).Padding(FMargin(20, 12))
			[
				SNew(SBox).MaxDesiredWidth(620.f)
				[
					SAssignNew(ToastText, STextBlock).Font(Font(true, 15)).ColorAndOpacity(FLinearColor::White).AutoWrapText(true)
				]
			]
		]
		+ SOverlay::Slot().HAlign(HAlign_Center).VAlign(VAlign_Bottom).Padding(0, 90)
		[
			SAssignNew(HintBox, SBorder).BorderImage(&Dark).Padding(FMargin(22, 12))
			[
				SAssignNew(HintText, STextBlock).Font(Font(true, 18)).ColorAndOpacity(FLinearColor::White)
			]
		]
		+ SOverlay::Slot().HAlign(HAlign_Right).VAlign(VAlign_Center).Padding(40, 30)
		[
			SAssignNew(PanelBox, SBox).WidthOverride(560.f).MaxDesiredHeight(860.f)
		]
	];
	ToastBox->SetVisibility(EVisibility::Collapsed);
	HintBox->SetVisibility(EVisibility::Collapsed);
	PanelBox->SetVisibility(EVisibility::Collapsed);
	HudBox->SetVisibility(EVisibility::Collapsed);
	SetVisibility(EVisibility::SelfHitTestInvisible);
}

void SHysScreen::Show(const TSharedPtr<FJsonObject>& View)
{
	const TSharedPtr<FJsonObject> Panel = Obj(View, TEXT("panel")), Hud = Obj(View, TEXT("hud"));
	const FString PanelNow = Flat(Panel), HudNow = Flat(Hud);
	if (PanelNow != PanelWas) { PanelWas = PanelNow; FillPanel(Panel); }
	if (HudNow != HudWas) { HudWas = HudNow; FillHud(Hud); }
	TripName = Str(Hud, TEXT("trip"));
	const FString Hint = Str(View, TEXT("hint"));
	HintText->SetText(FText::FromString(TEXT("E   ") + Hint));
	HintBox->SetVisibility(Hint.IsEmpty() ? EVisibility::Collapsed : EVisibility::HitTestInvisible);
	const int32 N = (int32)Num(View, TEXT("toastN"));
	if (N != ToastSeen)
	{
		ToastSeen = N; ToastLeft = 4.5f;
		ToastText->SetText(FText::FromString(Str(View, TEXT("toast"))));
		ToastBox->SetVisibility(EVisibility::HitTestInvisible);
	}
}

void SHysScreen::SetNeedle(float InNeedle, float InLow, float InHigh) { Needle = InNeedle; Low = InLow; High = InHigh; }
void SHysScreen::SetTrip(float Metres) { TripText->SetText(TripName.IsEmpty() || Metres <= 0 ? FText::GetEmpty() : FText::FromString(FString::Printf(TEXT("%s   %d m"), *TripName, FMath::RoundToInt(Metres)))); }
void SHysScreen::SetStars(int32 Count) { StarText->SetText(FText::FromString(Count > 0 ? FString::Printf(TEXT("Police  %s"), *FString::ChrN(FMath::Min(Count, 5), TEXT('*'))) : FString())); }

void SHysScreen::Tick(const FGeometry& Geo, const double Now, const float Delta)
{
	SCompoundWidget::Tick(Geo, Now, Delta);
	if (ToastLeft > 0 && (ToastLeft -= Delta) <= 0) { ToastBox->SetVisibility(EVisibility::Collapsed); }
}

int32 SHysScreen::OnPaint(const FPaintArgs& Args, const FGeometry& Geo, const FSlateRect& Cull, FSlateWindowElementList& Out, int32 Layer, const FWidgetStyle& Style, bool bEnabled) const
{
	Layer = SCompoundWidget::OnPaint(Args, Geo, Cull, Out, Layer, Style, bEnabled);
	if (Needle >= 0)
	{
		// The work meter: a bar, its green zone and the swinging needle
		const FVector2D Size = Geo.GetLocalSize();
		const float W = 520.f, H = 30.f, X = (float)(Size.X - W) / 2.f, Y = (float)Size.Y - 220.f;
		auto Bar = [&](float Left, float Top, float Wide, float Tall, const FLinearColor& C) { FSlateDrawElement::MakeBox(Out, ++Layer, Geo.ToPaintGeometry(FVector2D(Wide, Tall), FSlateLayoutTransform(FVector2D(Left, Top))), &White, ESlateDrawEffect::None, C); };
		Bar(X - 6, Y - 6, W + 12, H + 12, FLinearColor(0.01f, 0.02f, 0.018f, 0.85f));
		Bar(X, Y, W, H, FLinearColor(0.35f, 0.08f, 0.05f));
		Bar(X + W * Low, Y, W * (High - Low), H, FLinearColor(0.08f, 0.55f, 0.2f));
		Bar(X + W * Needle - 3, Y - 10, 6, H + 20, FLinearColor::White);
	}
	return Layer;
}

TSharedRef<SWidget> SHysScreen::Button(const FString& Label, const FString& Detail, const FString& Id, bool bOff, bool bQuiet, bool bPicked)
{
	const FLinearColor C = bOff ? Soft : bQuiet && !bPicked ? Ink : FLinearColor::White;
	TSharedRef<SVerticalBox> Inside = SNew(SVerticalBox) + SVerticalBox::Slot().AutoHeight()[ Words(Label, Font(true, 13), C) ];
	if (!Detail.IsEmpty()) { Inside->AddSlot().AutoHeight().Padding(0, 2, 0, 0)[ Words(Detail, Font(false, 10), C) ]; }
	return SNew(SButton).ButtonStyle(bPicked ? &PickedStyle : bQuiet ? &QuietStyle : &MainStyle).ContentPadding(FMargin(14, 9)).IsEnabled(!bOff && !Id.IsEmpty()).IsFocusable(false)
		.OnClicked_Lambda([this, Id]() { Press.ExecuteIfBound(Id, FString()); return FReply::Handled(); })
		[ Inside ];
}

TSharedRef<SWidget> SHysScreen::Row(const TSharedPtr<FJsonObject>& R)
{
	const FString K = Str(R, TEXT("k")), T = Str(R, TEXT("t")), D = Str(R, TEXT("d")), Id = Str(R, TEXT("id"));
	if (K == TEXT("btn")) { return Button(T, D, Id, Flag(R, TEXT("off")), Flag(R, TEXT("alt")), false); }
	if (K == TEXT("sub")) { return SNew(SBox).Padding(FMargin(0, 8, 0, 0))[ Words(T, Font(true, 14), Ink) ]; }
	if (K == TEXT("tip")) { return SNew(SBorder).BorderImage(&Tile).Padding(FMargin(14, 10))[ Words(T, Font(false, 12), Ink) ]; }
	if (K == TEXT("learn"))
	{
		return SNew(SBorder).BorderImage(&Learn).Padding(FMargin(14, 11))
		[
			SNew(SVerticalBox)
			+ SVerticalBox::Slot().AutoHeight()[ Words(T, Font(true, 13), Green) ]
			+ SVerticalBox::Slot().AutoHeight().Padding(0, 4, 0, 0)[ Words(D, Font(false, 11), Ink) ]
		];
	}
	if (K == TEXT("sum"))
	{
		const double C = Num(R, TEXT("c"));
		return SNew(SHorizontalBox)
			+ SHorizontalBox::Slot().FillWidth(1)[ Words(T, Font(false, 12), Ink) ]
			+ SHorizontalBox::Slot().AutoWidth().Padding(12, 0, 0, 0)[ SNew(SBox).MaxDesiredWidth(250.f)[ Words(Str(R, TEXT("r")), Font(true, 12), C > 0 ? Green : C < 0 ? Red : Ink) ] ];
	}
	if (K == TEXT("item"))
	{
		TSharedRef<SHorizontalBox> Line = SNew(SHorizontalBox)
			+ SHorizontalBox::Slot().FillWidth(1).VAlign(VAlign_Center)
			[
				SNew(SVerticalBox)
				+ SVerticalBox::Slot().AutoHeight()[ Words(T, Font(true, 13), Ink) ]
				+ SVerticalBox::Slot().AutoHeight().Padding(0, 2, 0, 0)[ Words(D, Font(false, 11), Soft) ]
			];
		const FString B = Str(R, TEXT("b"));
		if (!B.IsEmpty()) { Line->AddSlot().AutoWidth().VAlign(VAlign_Center).Padding(12, 0, 0, 0)[ SNew(SBox).MaxDesiredWidth(150.f)[ Button(B, FString(), Id, Flag(R, TEXT("off")), false, false) ] ]; }
		return SNew(SBorder).BorderImage(&Tile).Padding(FMargin(14, 10))[ Line ];
	}
	if (K == TEXT("seg"))
	{
		TSharedRef<SHorizontalBox> Line = SNew(SHorizontalBox);
		for (const TSharedPtr<FJsonValue>& V : List(R, TEXT("o")))
		{
			const TSharedPtr<FJsonObject> O = V->AsObject();
			Line->AddSlot().FillWidth(1).Padding(0, 0, 6, 0)[ Button(Str(O, TEXT("t")), FString(), Str(O, TEXT("id")), Flag(O, TEXT("off")), true, Flag(O, TEXT("on"))) ];
		}
		return Line;
	}
	if (K == TEXT("input"))
	{
		return SNew(SVerticalBox)
			+ SVerticalBox::Slot().AutoHeight()[ Words(T, Font(true, 14), Ink) ]
			+ SVerticalBox::Slot().AutoHeight().Padding(0, 4, 0, 0)
			[
				SNew(SEditableTextBox).Text(FText::FromString(Str(R, TEXT("v")))).Font(Font(false, 14))
				.OnTextChanged_Lambda([this, Id](const FText& Now) { Typed.ExecuteIfBound(Id, Now.ToString().Left(28)); })
			];
	}
	return Words(T, Font(false, 13), Ink);
}

void SHysScreen::FillPanel(const TSharedPtr<FJsonObject>& Panel)
{
	bPanel = Panel.IsValid();
	PanelBox->SetVisibility(bPanel ? EVisibility::SelfHitTestInvisible : EVisibility::Collapsed);
	if (!bPanel) { PanelBox->SetContent(SNullWidget::NullWidget); return; }

	const FString Sub = Str(Panel, TEXT("sub")), Who = Str(Panel, TEXT("who"));
	TSharedRef<SVerticalBox> Titles = SNew(SVerticalBox) + SVerticalBox::Slot().AutoHeight()[ Words(Str(Panel, TEXT("title")), Font(true, 21), Ink) ];
	if (!Sub.IsEmpty()) { Titles->AddSlot().AutoHeight().Padding(0, 3, 0, 0)[ Words(Sub, Font(false, 12), Soft) ]; }
	TSharedRef<SHorizontalBox> Head = SNew(SHorizontalBox);
	const FSlateBrush* Pic = !Who.IsEmpty() && Face.IsBound() ? Face.Execute(Who) : nullptr;
	if (Pic) { Head->AddSlot().AutoWidth().Padding(0, 0, 14, 0)[ SNew(SBox).WidthOverride(76.f).HeightOverride(76.f)[ SNew(SImage).Image(Pic) ] ]; }
	Head->AddSlot().FillWidth(1).VAlign(VAlign_Center)[ Titles ];
	if (Flag(Panel, TEXT("x")))
	{
		Head->AddSlot().AutoWidth().VAlign(VAlign_Top)
		[
			SNew(SButton).ButtonStyle(&QuietStyle).ContentPadding(FMargin(12, 6)).IsFocusable(false)
			.OnClicked_Lambda([this]() { Back.ExecuteIfBound(); return FReply::Handled(); })
			[ SNew(STextBlock).Text(FText::FromString(TEXT("Close"))).Font(Font(true, 11)).ColorAndOpacity(Ink) ]
		];
	}

	TSharedRef<SScrollBox> Rows = SNew(SScrollBox);
	for (const TSharedPtr<FJsonValue>& V : List(Panel, TEXT("rows"))) { Rows->AddSlot().Padding(0, 0, 8, 9)[ Row(V->AsObject()) ]; }
	PanelBox->SetContent(
		SNew(SBorder).BorderImage(&Card).Padding(FMargin(24, 22, 16, 16))
		[
			SNew(SVerticalBox)
			+ SVerticalBox::Slot().AutoHeight().Padding(0, 0, 8, 14)[ Head ]
			+ SVerticalBox::Slot().FillHeight(1)[ Rows ]
		]);
}

void SHysScreen::FillHud(const TSharedPtr<FJsonObject>& Hud)
{
	HudBox->SetVisibility(Hud.IsValid() ? EVisibility::HitTestInvisible : EVisibility::Collapsed);
	if (!Hud.IsValid()) { return; }
	const FString Cash = Str(Hud, TEXT("cash")), Goal = Str(Hud, TEXT("goal"));
	const FLinearColor Pale(0.8f, 0.84f, 0.82f);
	auto Small = [&Pale](const FString& T) { return Words(T, Font(false, 12), Pale); };
	TSharedRef<SVerticalBox> Box = SNew(SVerticalBox)
		+ SVerticalBox::Slot().AutoHeight()[ Words(Cash, Font(true, 26), Cash.StartsWith(TEXT("$")) ? FLinearColor::White : Hex(TEXT("FF9C8A"))) ]
		+ SVerticalBox::Slot().AutoHeight()[ Small(Str(Hud, TEXT("when"))) ]
		+ SVerticalBox::Slot().AutoHeight()[ Small(FString::Printf(TEXT("%s.  Energy %d%%.  Rating %s.  Calls %d"), *Str(Hud, TEXT("days")), FMath::RoundToInt(Num(Hud, TEXT("energy")) * 100), *Str(Hud, TEXT("rep")), (int32)Num(Hud, TEXT("calls")))) ];
	if (!Goal.IsEmpty())
	{
		Box->AddSlot().AutoHeight().Padding(0, 12, 0, 0)[ Words(Goal, Font(true, 14), Gold) ];
		Box->AddSlot().AutoHeight().Padding(0, 2, 0, 0)[ Small(Str(Hud, TEXT("goalText"))) ];
	}
	Box->AddSlot().AutoHeight().Padding(0, 10, 0, 0)[ Words(TEXT("WASD move   Shift run   E do it   Tab phone"), Font(false, 10), FLinearColor(0.55f, 0.6f, 0.58f)) ];
	HudBox->SetContent(SNew(SBorder).BorderImage(&Dark).Padding(FMargin(18, 14))[ Box ]);
}
