#pragma once

#include "CoreMinimal.h"
#include "Dom/JsonObject.h"
#include "Dom/JsonValue.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

// Short ways to read the brain's answers without crashing when something is missing
namespace HysJson
{
	inline FString Str(const TSharedPtr<FJsonObject>& O, const TCHAR* Key) { FString S; if (O.IsValid()) { O->TryGetStringField(Key, S); } return S; }
	inline bool Flag(const TSharedPtr<FJsonObject>& O, const TCHAR* Key) { bool B = false; if (O.IsValid()) { O->TryGetBoolField(Key, B); } return B; }
	inline double Num(const TSharedPtr<FJsonObject>& O, const TCHAR* Key) { double N = 0; if (O.IsValid()) { O->TryGetNumberField(Key, N); } return N; }
	inline TSharedPtr<FJsonObject> Obj(const TSharedPtr<FJsonObject>& O, const TCHAR* Key) { const TSharedPtr<FJsonObject>* R = nullptr; return O.IsValid() && O->TryGetObjectField(Key, R) && R ? *R : TSharedPtr<FJsonObject>(); }
	inline TArray<TSharedPtr<FJsonValue>> List(const TSharedPtr<FJsonObject>& O, const TCHAR* Key) { const TArray<TSharedPtr<FJsonValue>>* R = nullptr; return O.IsValid() && O->TryGetArrayField(Key, R) && R ? *R : TArray<TSharedPtr<FJsonValue>>(); }
	inline TSharedPtr<FJsonObject> Read(const FString& Text) { TSharedPtr<FJsonObject> O; const TSharedRef<TJsonReader<>> Reader = TJsonReaderFactory<>::Create(Text); if (!FJsonSerializer::Deserialize(Reader, O)) { O.Reset(); } return O; }
}
