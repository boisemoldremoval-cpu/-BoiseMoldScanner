// Runs the game's brain (Content/Brain/brain.js). Plain C with no Unreal types, so it can be tested without the engine (see tools/test_core.c).
#pragma once
#ifdef __cplusplus
extern "C" {
#endif
typedef struct HysCore HysCore;
#define HYS_OUT 2048
// Loads the script and starts the game. Both texts are UTF-8. Returns null if it failed; hys_error says why.
HysCore* hys_start(const char* script, size_t length, const char* saved);
void hys_stop(HysCore* core);
const char* hys_error(void);
// Text the brain returned when it started: who and what to draw
const char* hys_layout(HysCore* core);
// Moves the world on by dt seconds. Returns the numbers that say where everything is
const float* hys_step(HysCore* core, double dt, double x, double y, int run, int hand, double lookx, double looky, int portrait);
// Calls HYS.<name>(a, b); pass null for arguments it doesn't take. The text returned stays good until the next call
const char* hys_call(HysCore* core, const char* name, const char* a, const char* b);
#ifdef __cplusplus
}
#endif
