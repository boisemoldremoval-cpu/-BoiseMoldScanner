#include "HysTown.h"
#include "HysCore.h"
#include "HysJson.h"
#include "HysScreen.h"
#include "Animation/AnimSequence.h"
#include "Camera/CameraComponent.h"
#include "Components/AudioComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/SkeletalMeshComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/SpotLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/TextRenderComponent.h"
#include "Components/VolumetricCloudComponent.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Engine/SkeletalMesh.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "ImageUtils.h"
#include "InputCoreTypes.h"
#include "Kismet/GameplayStatics.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Sound/SoundWave.h"

DEFINE_LOG_CATEGORY_STATIC(LogHys, Log, All);

using namespace HysJson;

namespace HysTown
{
	// The brain works in metres with y up. Unreal works in centimetres with z up
	FVector Spot(double X, double Y, double Z) { return FVector(X * 100.0, Z * 100.0, Y * 100.0); }
	FQuat Turn(float Yaw, float Pitch, float Roll) { return FQuat(FVector(0, 0, 1), -Yaw) * FQuat(FVector(1, 0, 0), -Pitch) * FQuat(FVector(0, 1, 0), -Roll); }
	FString Key(const FString& Id) { return Id.Replace(TEXT("-"), TEXT("_")); }
	FString Brain(const TCHAR* File) { return FPaths::ProjectContentDir() / TEXT("Brain") / File; }
	FString SaveFile() { return FPaths::ProjectSavedDir() / TEXT("HangYourShingle.json"); }
	FLinearColor Color(const TCHAR* Hex) { return FLinearColor(FColor::FromHex(Hex)); }
	float Smooth(float A, float B, float X) { const float T = FMath::Clamp((X - A) / (B - A), 0.f, 1.f); return T * T * (3.f - 2.f * T); }
	const TCHAR* Grass[12] = { TEXT("dfe3e2"), TEXT("c9cfc4"), TEXT("93a566"), TEXT("86a552"), TEXT("7f9f4a"), TEXT("7d9a49"), TEXT("8b9a4c"), TEXT("9b9a54"), TEXT("a29a58"), TEXT("a59660"), TEXT("a3966c"), TEXT("dadfde") };
	const TCHAR* Leaves[12] = { TEXT("a39a86"), TEXT("a39a86"), TEXT("b9c48a"), TEXT("d3dd9a"), TEXT("ffffff"), TEXT("ffffff"), TEXT("fbf8e0"), TEXT("f6efc8"), TEXT("ffdc8c"), TEXT("ff9f4a"), TEXT("c98d5a"), TEXT("a39a86") };
}

AHysTown::AHysTown()
{
	PrimaryActorTick.bCanEverTick = true;
	RootComponent = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));

	Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
	Camera->SetupAttachment(RootComponent);
	Camera->PostProcessSettings.bOverride_AutoExposureMinBrightness = true;
	Camera->PostProcessSettings.AutoExposureMinBrightness = -1.f;
	Camera->PostProcessSettings.bOverride_AutoExposureMaxBrightness = true;
	Camera->PostProcessSettings.AutoExposureMaxBrightness = 12.f;
	Camera->PostProcessSettings.bOverride_MotionBlurAmount = true;
	Camera->PostProcessSettings.MotionBlurAmount = 0.2f;

	Sun = CreateDefaultSubobject<UDirectionalLightComponent>(TEXT("Sun"));
	Sun->SetupAttachment(RootComponent);
	Sun->SetMobility(EComponentMobility::Movable);
	Sky = CreateDefaultSubobject<USkyLightComponent>(TEXT("Sky"));
	Sky->SetupAttachment(RootComponent);
	Sky->SetMobility(EComponentMobility::Movable);
	Sky->bRealTimeCapture = true;
	CreateDefaultSubobject<USkyAtmosphereComponent>(TEXT("Air"))->SetupAttachment(RootComponent);
	CreateDefaultSubobject<UVolumetricCloudComponent>(TEXT("Clouds"))->SetupAttachment(RootComponent);
	UExponentialHeightFogComponent* Fog = CreateDefaultSubobject<UExponentialHeightFogComponent>(TEXT("Fog"));
	Fog->SetupAttachment(RootComponent);
	Fog->FogDensity = 0.008f;

	Sign = CreateDefaultSubobject<UTextRenderComponent>(TEXT("Sign"));
	Sign->SetupAttachment(RootComponent);
	Sign->SetHorizontalAlignment(EHTA_Center);
	Sign->SetVerticalAlignment(EVRTA_TextCenter);
}

void AHysTown::BeginPlay()
{
	Super::BeginPlay();
	if (UWorld* World = GetWorld())
	{
		if (UGameViewportClient* Viewport = World->GetGameViewport())
		{
			SAssignNew(Screen, SHysScreen)
				.OnPress_Lambda([this](const FString& Id, const FString&) { Call("press", &Id); Play(TEXT("tap")); })
				.OnText_Lambda([this](const FString& Id, const FString& Text) { Call("text", &Id, &Text); })
				.OnBack_Lambda([this]() { Call("back"); })
				.OnFace_Lambda([this](const FString& Who) { return Face(Who); });
			Viewport->AddViewportWidgetContent(Screen.ToSharedRef(), 10);
		}
	}

	TArray<uint8> Script;
	FString Layout, Saved;
	if (!FFileHelper::LoadFileToArray(Script, *HysTown::Brain(TEXT("brain.js"))) || !FFileHelper::LoadFileToString(Layout, *HysTown::Brain(TEXT("layout.json")))) { Fail(TEXT("Content/Brain is missing from this project.")); return; }
	Plan = Read(Layout);
	if (!LoadObject<UStaticMesh>(nullptr, TEXT("/Game/Hys/Mesh/SM_streets.SM_streets"))) { Fail(TEXT("The art hasn't been imported yet. In the editor, run hys_import.py from Tools > Execute Python Script.")); return; }
	if (FPaths::FileExists(HysTown::SaveFile())) { FFileHelper::LoadFileToString(Saved, *HysTown::SaveFile()); }
	Core = hys_start(reinterpret_cast<const char*>(Script.GetData()), Script.Num(), TCHAR_TO_UTF8(*Saved));
	if (!Core) { Fail(UTF8_TO_TCHAR(hys_error())); return; }
	BuildTown();
	BuildActors(Read(UTF8_TO_TCHAR(hys_layout(Core))));
}

void AHysTown::EndPlay(const EEndPlayReason::Type Why)
{
	if (Core) { Save(); hys_stop(Core); Core = nullptr; }
	if (UWorld* World = GetWorld())
	{
		if (UGameViewportClient* Viewport = World->GetGameViewport()) { if (Screen.IsValid()) { Viewport->RemoveViewportWidgetContent(Screen.ToSharedRef()); } }
	}
	Screen.Reset();
	Super::EndPlay(Why);
}

void AHysTown::Fail(const FString& Why)
{
	UE_LOG(LogHys, Error, TEXT("%s"), *Why);
	if (GEngine) { GEngine->AddOnScreenDebugMessage(1, 60.f, FColor::Orange, Why); }
}

FString AHysTown::Call(const char* Name, const FString* A, const FString* B)
{
	if (!Core) { return FString(); }
	const FTCHARToUTF8 TextA(A ? **A : TEXT("")), TextB(B ? **B : TEXT(""));
	FString Answer = UTF8_TO_TCHAR(hys_call(Core, Name, A ? TextA.Get() : nullptr, B ? TextB.Get() : nullptr));
	if (*hys_error()) { Fail(UTF8_TO_TCHAR(hys_error())); }
	return Answer;
}

// ---------- building ----------
UMaterialInterface* AHysTown::Material(const FString& Name)
{
	if (const TObjectPtr<UMaterialInterface>* Have = Materials.Find(Name)) { return *Have; }
	UMaterialInterface* M = LoadObject<UMaterialInterface>(nullptr, *FString::Printf(TEXT("/Game/Hys/Mat/%s.%s"), *Name, *Name));
	// These change with the season or the hour, so they get a copy that can be altered while playing
	if (M && (Name == TEXT("M_grass") || Name == TEXT("M_leaf") || Name == TEXT("M_roof") || Name == TEXT("M_glass"))) { M = UMaterialInstanceDynamic::Create(M, this); }
	Materials.Add(Name, M);
	return M;
}

UMaterialInstanceDynamic* AHysTown::Tint(const FString& Name, const FLinearColor& Color)
{
	UMaterialInterface* Parent = Material(Name);
	if (!Parent) { return nullptr; }
	UMaterialInstanceDynamic* M = UMaterialInstanceDynamic::Create(Parent, this);
	M->SetVectorParameterValue(TEXT("Color"), Color);
	return M;
}

void AHysTown::Paint(UStaticMeshComponent* Part, UMaterialInterface* Body)
{
	const TArray<FName> Slots = Part->GetMaterialSlotNames();
	for (int32 I = 0; I < Slots.Num(); ++I)
	{
		const FString Name = Slots[I].ToString();
		if (UMaterialInterface* M = Body && (Name == TEXT("M_paint") || Name == TEXT("M_beam")) ? Body : Material(Name)) { Part->SetMaterial(I, M); }
	}
}

UStaticMeshComponent* AHysTown::AddMesh(const FString& Path, USceneComponent* Parent, const FVector& At, float Yaw, bool bMovable)
{
	UStaticMesh* Mesh = LoadObject<UStaticMesh>(nullptr, *FString::Printf(TEXT("/Game/Hys/Mesh/%s.%s"), *Path, *Path));
	UStaticMeshComponent* Part = NewObject<UStaticMeshComponent>(this);
	Part->SetMobility(EComponentMobility::Movable);
	Part->SetCollisionEnabled(ECollisionEnabled::NoCollision); // the brain keeps people out of walls
	Part->SetupAttachment(Parent ? Parent : RootComponent.Get());
	Part->SetRelativeLocationAndRotation(At, FRotator(0.f, Yaw, 0.f));
	if (Mesh) { Part->SetStaticMesh(Mesh); Paint(Part); } else { UE_LOG(LogHys, Warning, TEXT("Missing mesh %s"), *Path); }
	Part->RegisterComponent();
	return Part;
}

void AHysTown::BuildTown()
{
	for (const TCHAR* Name : { TEXT("SM_ground"), TEXT("SM_streets"), TEXT("SM_skyline") }) { AddMesh(Name, nullptr); }
	for (const TSharedPtr<FJsonValue>& V : List(Plan, TEXT("blocks")))
	{
		const TSharedPtr<FJsonObject> B = V->AsObject();
		AddMesh(TEXT("SM_block_") + Str(B, TEXT("id")), nullptr, HysTown::Spot(Num(B, TEXT("cx")), 0, Num(B, TEXT("cz"))), Num(B, TEXT("turn")) > 0 ? 180.f : 0.f);
	}
	const TArray<TSharedPtr<FJsonValue>> Hq = List(Plan, TEXT("hq"));
	const FVector Home = Hq.Num() > 1 ? HysTown::Spot(Hq[0]->AsNumber(), 0, Hq[1]->AsNumber()) : FVector::ZeroVector;
	for (int32 I = 0; I < 4; ++I) { Shops.Add(AddMesh(FString::Printf(TEXT("SM_hq_%d"), I), nullptr, Home)); Shops[I]->SetVisibility(false); }
	// Your company's name, on the board by the front walk
	const FVector Board = Home + FVector(300, 568, 0);
	AddMesh(TEXT("SM_signboard"), nullptr, Board);
	Sign->SetRelativeLocationAndRotation(Board + FVector(20, 9, 253), FRotator(0.f, 90.f, 0.f));
	Sign->SetTextRenderColor(FColor(255, 216, 74));

	for (const TSharedPtr<FJsonValue>& V : List(Plan, TEXT("props")))
	{
		const TSharedPtr<FJsonObject> P = V->AsObject();
		if (Str(P, TEXT("t")) == TEXT("lamp")) { LampSpots.Add(HysTown::Spot(Num(P, TEXT("x")), 4.4, Num(P, TEXT("z")))); }
	}
	// A dozen real lights hop to whichever street lamps are closest to you
	for (int32 I = 0; I < 12; ++I)
	{
		UPointLightComponent* L = NewObject<UPointLightComponent>(this);
		L->SetMobility(EComponentMobility::Movable);
		L->SetupAttachment(RootComponent);
		L->IntensityUnits = ELightUnits::Candelas;
		L->AttenuationRadius = 1500.f;
		L->CastShadows = false;
		L->LightColor = FColor(255, 196, 120);
		L->RegisterComponent();
		L->SetVisibility(false);
		Lamps.Add(L);
	}
	for (const TCHAR* Name : { TEXT("good"), TEXT("bad"), TEXT("win"), TEXT("coin"), TEXT("ring"), TEXT("door"), TEXT("crash"), TEXT("tap"), TEXT("engine"), TEXT("siren") })
	{
		if (USoundWave* Wave = LoadObject<USoundWave>(nullptr, *FString::Printf(TEXT("/Game/Hys/Sound/S_%s.S_%s"), Name, Name)))
		{
			const FString Id(Name);
			Sounds.Add(Id, Wave);
			if (Id == TEXT("engine") || Id == TEXT("siren"))
			{
				Wave->bLooping = true;
				UAudioComponent* Loop = UGameplayStatics::CreateSound2D(this, Wave, 1.f, 1.f, 0.f, nullptr, false, false);
				if (Id == TEXT("engine")) { Engine = Loop; } else { Siren = Loop; }
			}
		}
	}
}

void AHysTown::BuildActors(const TSharedPtr<FJsonObject>& Layout)
{
	Head = (int32)Num(Layout, TEXT("head"));
	Stride = (int32)Num(Layout, TEXT("stride"));
	BeamCount = (int32)Num(Layout, TEXT("beams"));
	ArrowCount = (int32)Num(Layout, TEXT("arrows"));
	for (const TSharedPtr<FJsonValue>& V : List(Layout, TEXT("anims")))
	{
		const FString Name = TEXT("A_") + HysTown::Key(V->AsString());
		Anims.Add(LoadObject<UAnimSequence>(nullptr, *FString::Printf(TEXT("/Game/Hys/Move/%s.%s"), *Name, *Name)));
	}
	for (const TSharedPtr<FJsonValue>& V : List(Layout, TEXT("actors")))
	{
		const TSharedPtr<FJsonObject> O = V->AsObject();
		FHysActor& A = Actors.AddDefaulted_GetRef();
		A.bCar = Str(O, TEXT("t")) == TEXT("car");
		USceneComponent* Base = NewObject<USceneComponent>(this);
		Base->SetMobility(EComponentMobility::Movable);
		Base->SetupAttachment(RootComponent);
		Base->RegisterComponent();
		A.Root = Base;
		Dress(A, Str(O, TEXT("id")), Str(O, TEXT("color")));
		if (A.Id == TEXT("police"))
		{
			for (int32 I = 0; I < 2; ++I)
			{
				UPointLightComponent* L = NewObject<UPointLightComponent>(this);
				L->SetMobility(EComponentMobility::Movable);
				L->SetupAttachment(Base);
				L->SetRelativeLocation(FVector(I ? 32.f : -32.f, -30.f, 185.f));
				L->IntensityUnits = ELightUnits::Candelas;
				L->AttenuationRadius = 1400.f;
				L->CastShadows = false;
				L->LightColor = I ? FColor(26, 75, 255) : FColor(255, 32, 24);
				L->RegisterComponent();
				Flashers.Add(L);
			}
		}
	}
	if (Actors.Num() < 2) { Fail(TEXT("The brain didn't say who to draw.")); return; }
	for (int32 I = 0; I < 2; ++I)
	{
		USpotLightComponent* L = NewObject<USpotLightComponent>(this);
		L->SetMobility(EComponentMobility::Movable);
		L->SetupAttachment(Actors.Last().Root); // the last one is always your own car
		L->SetRelativeLocationAndRotation(FVector(I ? 65.f : -65.f, 285.f, 75.f), FRotator(-6.f, 90.f, 0.f));
		L->IntensityUnits = ELightUnits::Candelas;
		L->AttenuationRadius = 3500.f;
		L->InnerConeAngle = 12.f;
		L->OuterConeAngle = 32.f;
		L->LightColor = FColor(255, 233, 189);
		L->CastShadows = I == 0;
		L->RegisterComponent();
		L->SetVisibility(false);
		Headlights.Add(L);
	}
	for (int32 I = 0; I < BeamCount; ++I)
	{
		UStaticMeshComponent* B = AddMesh(TEXT("SM_beam"), nullptr);
		UMaterialInstanceDynamic* M = Tint(TEXT("M_beam"), FLinearColor::White);
		if (M) { Paint(B, M); }
		B->SetCastShadow(false);
		B->SetVisibility(false);
		Beams.Add(B);
		BeamPaint.Add(M);
	}
	UMaterialInstanceDynamic* Yellow = Tint(TEXT("M_beam"), HysTown::Color(TEXT("ffd84a")));
	for (int32 I = 0; I < ArrowCount; ++I)
	{
		UStaticMeshComponent* A = AddMesh(TEXT("SM_arrow"), nullptr);
		if (Yellow) { Paint(A, Yellow); }
		A->SetCastShadow(false);
		A->SetVisibility(false);
		Arrows.Add(A);
	}
	for (const TSharedPtr<FJsonValue>& V : List(Layout, TEXT("loose")))
	{
		const TSharedPtr<FJsonObject> O = V->AsObject();
		LooseStart.Add(Bins.Num());
		for (const TSharedPtr<FJsonValue>& W : List(O, TEXT("at")))
		{
			const TArray<TSharedPtr<FJsonValue>>& P = W->AsArray();
			UStaticMeshComponent* B = AddMesh(TEXT("SM_") + Str(O, TEXT("kind")), nullptr);
			if (P.Num() > 4) { B->SetRelativeLocationAndRotation(HysTown::Spot(P[0]->AsNumber(), P[1]->AsNumber(), P[2]->AsNumber()), HysTown::Turn(P[4]->AsNumber(), P[3]->AsNumber(), 0.f)); }
			Bins.Add(B);
		}
	}
}

void AHysTown::Dress(FHysActor& A, const FString& Id, const FString& Color)
{
	if (A.Id == Id && A.Color == Color) { return; }
	A.Id = Id;
	A.Color = Color;
	A.Anim = -1;
	const FString File = HysTown::Key(Id);
	if (!A.bCar)
	{
		if (!A.Person)
		{
			A.Person = NewObject<USkeletalMeshComponent>(this);
			A.Person->SetMobility(EComponentMobility::Movable);
			A.Person->SetCollisionEnabled(ECollisionEnabled::NoCollision);
			A.Person->SetupAttachment(A.Root);
			A.Person->RegisterComponent();
		}
		USkeletalMesh* Body = LoadObject<USkeletalMesh>(nullptr, *FString::Printf(TEXT("/Game/Hys/People/SK_%s.SK_%s"), *File, *File));
		if (!Body) { UE_LOG(LogHys, Warning, TEXT("Missing person %s"), *Id); return; }
		A.Person->SetSkeletalMesh(Body);
		const TArray<FName> Slots = A.Person->GetMaterialSlotNames();
		for (int32 I = 0; I < Slots.Num(); ++I) { if (UMaterialInterface* M = Material(Slots[I].ToString())) { A.Person->SetMaterial(I, M); } }
		return;
	}
	for (UStaticMeshComponent* Old : A.Parts) { if (Old) { Old->DestroyComponent(); } }
	A.Parts.Reset();
	UStaticMeshComponent* Body = AddMesh(TEXT("SM_car_") + File, A.Root);
	if (UMaterialInstanceDynamic* M = Tint(TEXT("M_paint"), HysTown::Color(*Color))) { Paint(Body, M); }
	A.Parts.Add(Body);
	for (const TSharedPtr<FJsonValue>& V : List(Obj(Obj(Plan, TEXT("cars")), *Id), TEXT("w")))
	{
		const TArray<TSharedPtr<FJsonValue>>& W = V->AsArray();
		if (W.Num() > 2) { A.Parts.Add(AddMesh(FString::Printf(TEXT("SM_car_%s_wheel"), *File), A.Root, HysTown::Spot(W[0]->AsNumber(), W[1]->AsNumber(), W[2]->AsNumber()))); }
	}
}

const FSlateBrush* AHysTown::Face(const FString& Who)
{
	if (const TSharedPtr<FSlateBrush>* Have = Brushes.Find(Who)) { return Have->Get(); }
	UTexture2D* Picture = FImageUtils::ImportFileAsTexture2D(HysTown::Brain(*FString::Printf(TEXT("Faces/F_%s.png"), *HysTown::Key(Who))));
	TSharedPtr<FSlateBrush> Brush;
	if (Picture)
	{
		Faces.Add(Who, Picture);
		Brush = MakeShared<FSlateBrush>();
		Brush->SetResourceObject(Picture);
		Brush->ImageSize = FVector2D(76.f, 76.f);
	}
	Brushes.Add(Who, Brush);
	return Brush.Get();
}

// ---------- every frame ----------
void AHysTown::SetPanelInput(bool bOpen)
{
	APlayerController* Player = GetWorld()->GetFirstPlayerController();
	if (!Player) { return; }
	bPanelOpen = bOpen;
	Player->bShowMouseCursor = bOpen;
	if (bOpen) { FInputModeGameAndUI Mode; Mode.SetHideCursorDuringCapture(false); Player->SetInputMode(Mode); }
	else { Player->SetInputMode(FInputModeGameOnly()); }
}

void AHysTown::Tick(float Delta)
{
	Super::Tick(Delta);
	APlayerController* Player = GetWorld()->GetFirstPlayerController();
	if (!Player || !Core || Actors.Num() < 2) { return; }
	if (bFirst) { bFirst = false; SetPanelInput(true); }
	if (Player->GetViewTarget() != this) { Player->SetViewTarget(this); }

	auto Down = [Player](const FKey& A, const FKey& B) { return Player->IsInputKeyDown(A) || Player->IsInputKeyDown(B); };
	auto Hit = [Player](const FKey& A, const FKey& B) { return Player->WasInputKeyJustPressed(A) || Player->WasInputKeyJustPressed(B); };
	float X = (Down(EKeys::D, EKeys::Right) ? 1.f : 0.f) - (Down(EKeys::A, EKeys::Left) ? 1.f : 0.f) + Player->GetInputAnalogKeyState(EKeys::Gamepad_LeftX);
	float Y = (Down(EKeys::W, EKeys::Up) ? 1.f : 0.f) - (Down(EKeys::S, EKeys::Down) ? 1.f : 0.f) + Player->GetInputAnalogKeyState(EKeys::Gamepad_LeftY);
	const bool bKeys = FMath::Abs(X) >= 1.f || FMath::Abs(Y) >= 1.f, bRun = Down(EKeys::LeftShift, EKeys::Gamepad_LeftThumbstick);
	X = FMath::Clamp(X, -1.f, 1.f);
	Y = FMath::Clamp(Y, -1.f, 1.f);
	if (bKeys && !bRun && Actors.Last(1).Root->IsVisible()) { X *= 0.6f; Y *= 0.6f; } // the keyboard walks; Shift runs
	float LookX = 0.f, LookY = 0.f;
	if (!bPanelOpen)
	{
		Player->GetInputMouseDelta(LookX, LookY);
		LookX = LookX * 6.f + Player->GetInputAnalogKeyState(EKeys::Gamepad_RightX) * 480.f * Delta;
		LookY = -LookY * 6.f - Player->GetInputAnalogKeyState(EKeys::Gamepad_RightY) * 320.f * Delta;
	}
	if (Hit(EKeys::E, EKeys::Gamepad_FaceButton_Bottom) || (!bPanelOpen && Player->WasInputKeyJustPressed(EKeys::LeftMouseButton))) { Call("act"); }
	if (Hit(EKeys::Tab, EKeys::Gamepad_Special_Right)) { Call("menu"); }
	if (Hit(EKeys::BackSpace, EKeys::Gamepad_FaceButton_Right)) { Call("back"); }

	FVector2D Size(16.f, 9.f);
	if (UGameViewportClient* Viewport = GetWorld()->GetGameViewport()) { Viewport->GetViewportSize(Size); }
	const float* Out = hys_step(Core, Delta, X, Y, bRun, Down(EKeys::SpaceBar, EKeys::Gamepad_RightShoulder), LookX, LookY, Size.X < Size.Y);
	if (*hys_error() && LastError != UTF8_TO_TCHAR(hys_error())) { LastError = UTF8_TO_TCHAR(hys_error()); Fail(LastError); }
	if ((int32)Out[16] != SeenRev) { SeenRev = (int32)Out[16]; ReadView(); }

	const FVector Eye = HysTown::Spot(Out[2], Out[3], Out[4]), Target = HysTown::Spot(Out[5], Out[6], Out[7]);
	Camera->SetWorldLocationAndRotation(Eye, (Target - Eye).Rotation());
	const float Aspect = Size.Y > 0 ? (float)(Size.X / Size.Y) : 1.78f;
	Camera->SetFieldOfView(FMath::RadiansToDegrees(2.f * FMath::Atan(FMath::Tan(FMath::DegreesToRadians(Out[8]) * 0.5f) * Aspect)));
	Place(Out, Delta);
	Light(Out[0], FMath::Clamp((int32)Out[1], 0, 11), Delta);
	if (Screen.IsValid()) { Screen->SetNeedle(Out[10], Out[11], Out[12]); Screen->SetTrip(Out[23]); Screen->SetStars((int32)Out[15]); }

	if (Engine) { const bool bOn = Out[13] > 0.01f; if (bOn != Engine->IsPlaying()) { if (bOn) { Engine->Play(); } else { Engine->Stop(); } } Engine->SetPitchMultiplier(0.7f + Out[13] * 1.5f); Engine->SetVolumeMultiplier(0.18f + Out[13] * 0.3f); }
	if (Siren) { const bool bOn = Out[14] > 0.01f; if (bOn != Siren->IsPlaying()) { if (bOn) { Siren->Play(); } else { Siren->Stop(); } } Siren->SetVolumeMultiplier(Out[14] * 0.4f); }
	SinceSave += Delta;
	if (SinceSave > 10.f) { SinceSave = 0.f; Save(); }
}

void AHysTown::Save()
{
	const FString Text = Call("save");
	FFileHelper::SaveStringToFile(Text, *HysTown::SaveFile(), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);
}

void AHysTown::Play(const FString& Name)
{
	if (const TObjectPtr<USoundBase>* Sound = Sounds.Find(Name)) { UGameplayStatics::PlaySound2D(this, *Sound, 0.7f); }
}

void AHysTown::ReadView()
{
	const TSharedPtr<FJsonObject> View = Read(Call("view"));
	if (!View.IsValid()) { return; }
	if (Screen.IsValid())
	{
		Screen->Show(View);
		if (Screen->HasPanel() != bPanelOpen) { SetPanelInput(Screen->HasPanel()); }
	}
	for (const TSharedPtr<FJsonValue>& V : List(View, TEXT("sounds"))) { Play(V->AsString()); }
	Dress(Actors.Last(1), Str(View, TEXT("hero")), FString());
	Dress(Actors.Last(), Str(View, TEXT("car")), Str(View, TEXT("color")));
	const FString Company = Str(View, TEXT("company"));
	Sign->SetText(FText::FromString(Company));
	Sign->SetWorldSize(FMath::Min(60.f, 480.f / FMath::Max(1, Company.Len())));
	const int32 Shop = FMath::Clamp((int32)Num(View, TEXT("level")), 0, 3);
	if (Shop != SeenShop) { SeenShop = Shop; for (int32 I = 0; I < Shops.Num(); ++I) { Shops[I]->SetVisibility(I == Shop); } }
}

void AHysTown::Place(const float* Out, float Delta)
{
	int32 N = Head;
	for (FHysActor& A : Actors)
	{
		const float* P = Out + N;
		N += Stride;
		const bool bShow = P[0] > 0.5f;
		if (A.Root->IsVisible() != bShow) { A.Root->SetVisibility(bShow, true); }
		if (!bShow) { continue; }
		A.Root->SetRelativeLocationAndRotation(HysTown::Spot(P[1], P[2], P[3]), HysTown::Turn(P[4], P[5], P[6]));
		if (A.bCar)
		{
			for (int32 I = 1; I < A.Parts.Num(); ++I) { A.Parts[I]->SetRelativeRotation(HysTown::Turn(I > 2 ? P[7] : 0.f, P[8], 0.f)); }
		}
		else if (A.Person)
		{
			const int32 Want = (int32)P[7];
			if (Want != A.Anim && Anims.IsValidIndex(Want) && Anims[Want]) { A.Anim = Want; A.Person->PlayAnimation(Anims[Want], true); }
			A.Person->SetPlayRate(P[8]);
		}
	}
	for (int32 I = 0; I < Beams.Num(); ++I, N += 6)
	{
		const float* P = Out + N;
		const bool bShow = P[0] > 0.5f;
		if (Beams[I]->IsVisible() != bShow) { Beams[I]->SetVisibility(bShow); }
		if (!bShow) { continue; }
		Beams[I]->SetRelativeLocation(HysTown::Spot(P[1], 0.15, P[2]));
		Beams[I]->SetRelativeScale3D(FVector(P[3], P[3], P[4]));
		const uint32 C = (uint32)P[5];
		if (BeamPaint[I]) { BeamPaint[I]->SetVectorParameterValue(TEXT("Color"), FLinearColor(FColor((uint8)(C >> 16), (uint8)(C >> 8), (uint8)C))); }
	}
	for (int32 I = 0; I < Arrows.Num(); ++I, N += 4)
	{
		const float* P = Out + N;
		const bool bShow = P[0] > 0.5f;
		if (Arrows[I]->IsVisible() != bShow) { Arrows[I]->SetVisibility(bShow); }
		if (bShow) { Arrows[I]->SetRelativeLocationAndRotation(HysTown::Spot(P[1], 0.08, P[2]), HysTown::Turn(P[3], 0.f, 0.f)); }
	}
	// Bins and mailboxes you knocked over
	const FString Moved = Call("loose");
	if (Moved.IsEmpty()) { return; }
	TArray<TSharedPtr<FJsonValue>> Things;
	const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Moved);
	if (!FJsonSerializer::Deserialize(Reader, Things)) { return; }
	for (const TSharedPtr<FJsonValue>& V : Things)
	{
		const TArray<TSharedPtr<FJsonValue>>& P = V->AsArray();
		if (P.Num() < 7 || !LooseStart.IsValidIndex((int32)P[0]->AsNumber())) { continue; }
		const int32 I = LooseStart[(int32)P[0]->AsNumber()] + (int32)P[1]->AsNumber();
		if (Bins.IsValidIndex(I)) { Bins[I]->SetRelativeLocationAndRotation(HysTown::Spot(P[2]->AsNumber(), P[3]->AsNumber(), P[4]->AsNumber()), HysTown::Turn(P[6]->AsNumber(), P[5]->AsNumber(), 0.f)); }
	}
}

void AHysTown::Light(float Hour, int32 Month, float Delta)
{
	Clock += Delta;
	// Sun up about 6, down about 8 in the evening. After that the same light plays the moon
	const float Day = (Hour - 6.f) / 14.f, High = Day > 0.f && Day < 1.f ? FMath::Sin(Day * PI) : 0.f;
	const float NightNow = 1.f - HysTown::Smooth(0.f, 0.22f, High);
	if (High > 0.01f)
	{
		Sun->SetWorldRotation(FRotator(-4.f - High * 52.f, 180.f - Day * 180.f + 25.f, 0.f));
		Sun->SetIntensity(10.f * HysTown::Smooth(0.f, 0.3f, High));
		Sun->SetLightColor(FMath::Lerp(FLinearColor(1.f, 0.62f, 0.35f), FLinearColor(1.f, 0.96f, 0.9f), HysTown::Smooth(0.05f, 0.5f, High)));
	}
	else
	{
		Sun->SetWorldRotation(FRotator(-42.f, 40.f, 0.f));
		Sun->SetIntensity(0.25f);
		Sun->SetLightColor(FLinearColor(0.45f, 0.6f, 1.f));
	}
	if (FMath::Abs(NightNow - Night) > 0.01f)
	{
		Night = NightNow;
		if (UMaterialInstanceDynamic* Glass = Cast<UMaterialInstanceDynamic>(Material(TEXT("M_glass")))) { Glass->SetScalarParameterValue(TEXT("Glow"), Night * 1.2f); }
	}
	const bool bDark = Night > 0.35f;
	for (UPointLightComponent* L : Lamps) { if (L->IsVisible() != bDark) { L->SetVisibility(bDark); } if (bDark) { L->SetIntensity(Night * 28.f); } }
	LampTimer -= Delta;
	if (bDark && LampTimer <= 0.f)
	{
		LampTimer = 0.4f;
		const FVector Here = Camera->GetComponentLocation();
		LampSpots.Sort([&Here](const FVector& A, const FVector& B) { return FVector::DistSquared(A, Here) < FVector::DistSquared(B, Here); });
		for (int32 I = 0; I < Lamps.Num() && I < LampSpots.Num(); ++I) { Lamps[I]->SetWorldLocation(LampSpots[I]); }
	}
	const bool bDriving = Actors.Num() > 1 && !Actors.Last(1).Root->IsVisible();
	for (USpotLightComponent* L : Headlights) { L->SetVisibility(bDark && bDriving); L->SetIntensity(900.f); }
	for (int32 I = 0; I < Flashers.Num(); ++I) { Flashers[I]->SetIntensity((FMath::Fmod(Clock * 3.f, 1.f) < 0.5f) == (I % 2 == 0) ? 60.f : 0.f); }
	if (Month != SeenMonth)
	{
		SeenMonth = Month;
		const bool bSnow = Month < 2 || Month == 11;
		if (UMaterialInstanceDynamic* M = Cast<UMaterialInstanceDynamic>(Material(TEXT("M_grass")))) { M->SetVectorParameterValue(TEXT("Color"), HysTown::Color(HysTown::Grass[Month]) * (bSnow ? (Month == 1 ? 1.35f : 1.9f) : 1.f)); }
		if (UMaterialInstanceDynamic* M = Cast<UMaterialInstanceDynamic>(Material(TEXT("M_leaf")))) { M->SetVectorParameterValue(TEXT("Color"), HysTown::Color(HysTown::Leaves[Month])); }
		if (UMaterialInstanceDynamic* M = Cast<UMaterialInstanceDynamic>(Material(TEXT("M_roof")))) { M->SetVectorParameterValue(TEXT("Color"), FLinearColor::White * (bSnow ? (Month == 1 ? 1.6f : 2.6f) : 1.f)); }
	}
}
