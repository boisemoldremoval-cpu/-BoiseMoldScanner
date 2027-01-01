#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "HysGame.generated.h"

class USkeleton;

// Starts the game: no pawn, just the town, which looks after everything.
UCLASS()
class AHysGame : public AGameModeBase
{
	GENERATED_BODY()
public:
	AHysGame();
	virtual void StartPlay() override;
};

// A helper for the import script (Content/Python/hys_import.py)
UCLASS()
class UHysTools : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()
public:
	// Lets tall and short people share the same recorded movements without being stretched
	UFUNCTION(BlueprintCallable, Category = "Hang Your Shingle")
	static bool ShareMovements(USkeleton* Skeleton);
};
