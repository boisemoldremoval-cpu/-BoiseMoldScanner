// Duktape 2.7.0, the small MIT-licensed script engine that runs the brain (see Duktape/LICENSE.txt). Its own warnings are hushed here.
#if defined(_MSC_VER) && !defined(__clang__)
#pragma warning(push, 0)
#pragma warning(disable: 4668 4456 4457 4459 4701 4702 4703 4706 4996)
#elif defined(__clang__)
#pragma clang diagnostic ignored "-Weverything"
#endif
#include "Duktape/duktape.inl"
#if defined(_MSC_VER) && !defined(__clang__)
#pragma warning(pop)
#endif
