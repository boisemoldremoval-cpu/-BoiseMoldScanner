#include "HysGame.h"
#include "HysTown.h"
#include "Animation/Skeleton.h"
#include "Engine/World.h"

AHysGame::AHysGame()
{
	DefaultPawnClass = nullptr;
}

void AHysGame::StartPlay()
{
	Super::StartPlay();
	GetWorld()->SpawnActor<AHysTown>();
}

bool UHysTools::ShareMovements(USkeleton* Skeleton)
{
#if WITH_EDITOR
	if (!Skeleton) { return false; }
	const int32 Root = Skeleton->GetReferenceSkeleton().FindBoneIndex(TEXT("Bip01"));
	const int32 Pelvis = Skeleton->GetReferenceSkeleton().FindBoneIndex(TEXT("Bip01_Pelvis"));
	if (Root == INDEX_NONE || Pelvis == INDEX_NONE) { return false; }
	Skeleton->Modify();
	Skeleton->SetBoneTranslationRetargetingMode(Root, EBoneTranslationRetargetingMode::Skeleton, true);
	Skeleton->SetBoneTranslationRetargetingMode(Pelvis, EBoneTranslationRetargetingMode::Animation, false);
	Skeleton->MarkPackageDirty();
	return true;
#else
	return false;
#endif
}
