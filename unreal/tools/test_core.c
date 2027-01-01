// Tests the bridge without Unreal: gcc -O2 tools/test_core.c HangYourShingle/Source/HangYourShingle/HysCore.c HangYourShingle/Source/HangYourShingle/HysDuktape.c -lm
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../HangYourShingle/Source/HangYourShingle/HysCore.h"
static char* slurp(const char* p, size_t* n) { FILE* f = fopen(p, "rb"); char* b; if (!f) exit(2); fseek(f, 0, 2); *n = (size_t)ftell(f); rewind(f); b = (char*)malloc(*n + 1); if (fread(b, 1, *n, f) != *n) exit(2); b[*n] = 0; fclose(f); return b; }
int main(void) { size_t n; char* js = slurp("HangYourShingle/Content/Brain/brain.js", &n), *save; HysCore* c = hys_start(js, n, ""); const float* o; int i;
	if (!c) { puts(hys_error()); return 1; } printf("layout %.160s\n", hys_layout(c));
	for (i = 0; i < 60; i++) o = hys_step(c, 1 / 60., 0, 0, 0, 0, 0, 0, 0); printf("title: live %g hour %g err '%s'\n", o[9], o[0], hys_error());
	hys_call(c, "press", "b1", 0); hys_call(c, "text", "f0", "Caf\xc3\xa9 & Sons"); { const char* v = hys_call(c, "view", 0, 0), *p = strstr(v, "Open for business"), *id = p ? strstr(p, "\"id\":\"") : 0; char b[8] = {0}; if (!id) { printf("no button: %s\n", v); return 1; } memcpy(b, id + 6, strcspn(id + 6, "\"")); hys_call(c, "press", b, 0); }
	hys_call(c, "press", "b0", 0); hys_call(c, "press", "b0", 0); for (i = 0; i < 90; i++) o = hys_step(c, 1 / 60., 0, 1, 1, 0, 0, 0, 0); printf("walking: live %g at %.1f,%.1f err '%s'\n", o[9], o[17], o[18], hys_error());
	save = strdup(hys_call(c, "save", 0, 0)); printf("save %d bytes, name kept: %s\n", (int)strlen(save), strstr(save, "Caf\xc3\xa9 & Sons") ? "yes" : "NO"); hys_call(c, "nonsense", 0, 0); printf("bad call reported: %.60s\n", hys_error()); hys_stop(c);
	c = hys_start(js, n, save); printf("resume offered: %s\n", strstr(hys_call(c, "view", 0, 0), "Keep playing Caf") ? "yes" : "NO"); hys_stop(c); c = hys_start(js, n, "{broken"); printf("broken save survives: %s\n", c ? "yes" : "NO"); hys_stop(c); free(save); free(js); return 0; }
