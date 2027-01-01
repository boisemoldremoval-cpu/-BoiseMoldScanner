#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Styling/SlateBrush.h"
#include "Dom/JsonObject.h"
#include "HysTown.generated.h"

class SHysScreen;
class UAnimSequence;
class UAudioComponent;
class UCameraComponent;
class UDirectionalLightComponent;
class UMaterialInstanceDynamic;
class UMaterialInterface;
class USkeletalMeshComponent;
class USkyLightComponent;
class USoundBase;
class USpotLightComponent;
class UPointLightComponent;
class UStaticMesh;
class UStaticMeshComponent;
class UTextRenderComponent;
class UTexture2D;
struct HysCore;

// One person or car the brain moves around
USTRUCT()
struct FHysActor
{
	GENERATED_BODY()
	bool bCar = false;
	FString Id;
	FString Color;
	int32 Anim = -1;
	UPROPERTY() TObjectPtr<USceneComponent> Root = nullptr;
	UPROPERTY() TObjectPtr<USkeletalMeshComponent> Person = nullptr;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Parts; // the body, then four wheels
};

// The whole game on one actor. It asks the brain where everything is and puts Unreal's people, cars, lights and camera there.
UCLASS()
class AHysTown : public AActor
{
	GENERATED_BODY()
public:
	AHysTown();
	virtual void BeginPlay() override;
	virtual void EndPlay(const EEndPlayReason::Type Why) override;
	virtual void Tick(float Delta) override;

private:
	FString Call(const char* Name, const FString* A = nullptr, const FString* B = nullptr);
	void BuildTown();
	void BuildActors(const TSharedPtr<FJsonObject>& Layout);
	void Dress(FHysActor& A, const FString& Id, const FString& Color);
	void ReadView();
	void Place(const float* Out, float Delta);
	void Light(float Hour, int32 Month, float Delta);
	void Play(const FString& Name);
	void Save();
	void Fail(const FString& Why);
	void SetPanelInput(bool bOpen);
	UStaticMeshComponent* AddMesh(const FString& Path, USceneComponent* Parent, const FVector& At = FVector::ZeroVector, float Yaw = 0.f, bool bMovable = false);
	void Paint(UStaticMeshComponent* Part, UMaterialInterface* Body = nullptr);
	UMaterialInterface* Material(const FString& Name);
	UMaterialInstanceDynamic* Tint(const FString& Name, const FLinearColor& Color);
	const FSlateBrush* Face(const FString& Who);

	UPROPERTY() TObjectPtr<UCameraComponent> Camera;
	UPROPERTY() TObjectPtr<UDirectionalLightComponent> Sun;
	UPROPERTY() TObjectPtr<USkyLightComponent> Sky;
	UPROPERTY() TArray<FHysActor> Actors;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Shops; // the four sizes of your own shop
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Beams;
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> BeamPaint;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Arrows;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Bins;
	UPROPERTY() TArray<TObjectPtr<UPointLightComponent>> Lamps;
	UPROPERTY() TArray<TObjectPtr<USpotLightComponent>> Headlights;
	UPROPERTY() TArray<TObjectPtr<UPointLightComponent>> Flashers;
	UPROPERTY() TArray<TObjectPtr<UAnimSequence>> Anims;
	UPROPERTY() TMap<FString, TObjectPtr<UMaterialInterface>> Materials;
	UPROPERTY() TMap<FString, TObjectPtr<UTexture2D>> Faces;
	UPROPERTY() TMap<FString, TObjectPtr<USoundBase>> Sounds;
	UPROPERTY() TObjectPtr<UAudioComponent> Engine;
	UPROPERTY() TObjectPtr<UAudioComponent> Siren;
	UPROPERTY() TObjectPtr<UTextRenderComponent> Sign;

	HysCore* Core = nullptr;
	TSharedPtr<SHysScreen> Screen;
	TSharedPtr<FJsonObject> Plan; // layout.json: where every block, lamp and wheel goes
	TMap<FString, TSharedPtr<FSlateBrush>> Brushes;
	TArray<FVector> LampSpots;
	TArray<int32> LooseStart; // where the bins end and the mailboxes begin
	FString LastError;
	int32 Head = 24, Stride = 10, BeamCount = 22, ArrowCount = 26, SeenRev = -1, SeenMonth = -1, SeenShop = -1;
	float Clock = 0, SinceSave = 0, LampTimer = 0, Night = -1;
	bool bPanelOpen = false, bFirst = true;
};
