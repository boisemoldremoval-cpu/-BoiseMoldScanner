#include <stddef.h>
#include <stdlib.h>
#include <string.h>
#include <stdio.h>
#include "Duktape/duktape.h"
#include "HysCore.h"

struct HysCore { duk_context* ctx; float out[HYS_OUT]; char* layout; char* text; };
static char last_error[1024];

const char* hys_error(void) { return last_error; }
static void keep_error(duk_context* ctx) {
	const char* why = NULL;
	if (duk_is_error(ctx, -1)) { duk_get_prop_string(ctx, -1, "stack"); why = duk_safe_to_string(ctx, -1); snprintf(last_error, sizeof last_error, "%s", why); duk_pop(ctx); }
	else { why = duk_safe_to_string(ctx, -1); snprintf(last_error, sizeof last_error, "%s", why); }
}
static char* copy_text(const char* s) { size_t n = s ? strlen(s) : 0; char* r = (char*)malloc(n + 1); if (r) { if (n) memcpy(r, s, n); r[n] = 0; } return r; }

const char* hys_call(HysCore* core, const char* name, const char* a, const char* b) {
	duk_context* ctx; int n = 0;
	if (!core) return "";
	ctx = core->ctx; last_error[0] = 0;
	duk_get_global_string(ctx, "HYS"); duk_push_string(ctx, name);
	if (a) { duk_push_string(ctx, a); n++; }
	if (b) { duk_push_string(ctx, b); n++; }
	if (duk_pcall_prop(ctx, -2 - n, n) != 0) { keep_error(ctx); duk_pop_2(ctx); return ""; }
	free(core->text); core->text = copy_text(duk_is_string(ctx, -1) ? duk_get_string(ctx, -1) : "");
	duk_pop_2(ctx);
	return core->text ? core->text : "";
}

HysCore* hys_start(const char* script, size_t length, const char* saved) {
	HysCore* core = (HysCore*)calloc(1, sizeof(HysCore)); duk_context* ctx; last_error[0] = 0;
	if (!core) return NULL;
	ctx = core->ctx = duk_create_heap_default();
	if (!ctx) { free(core); return NULL; }
	duk_push_string(ctx, "brain.js");
	if (duk_pcompile_lstring_filename(ctx, 0, script, length) != 0 || duk_pcall(ctx, 0) != 0) { keep_error(ctx); hys_stop(core); return NULL; }
	duk_pop(ctx);
	// Hand the brain our own array of floats to write into
	duk_get_global_string(ctx, "HYS"); duk_push_string(ctx, "boot");
	duk_push_external_buffer(ctx); duk_config_buffer(ctx, -1, core->out, sizeof core->out);
	duk_push_buffer_object(ctx, -1, 0, sizeof core->out, DUK_BUFOBJ_FLOAT32ARRAY); duk_remove(ctx, -2);
	duk_push_string(ctx, saved ? saved : "");
	if (duk_pcall_prop(ctx, -4, 2) != 0) { keep_error(ctx); hys_stop(core); return NULL; }
	core->layout = copy_text(duk_safe_to_string(ctx, -1)); duk_pop_2(ctx);
	return core;
}

void hys_stop(HysCore* core) { if (!core) return; if (core->ctx) duk_destroy_heap(core->ctx); free(core->layout); free(core->text); free(core); }
const char* hys_layout(HysCore* core) { return core && core->layout ? core->layout : ""; }

const float* hys_step(HysCore* core, double dt, double x, double y, int run, int hand, double lookx, double looky, int portrait) {
	duk_context* ctx = core->ctx;
	duk_get_global_string(ctx, "HYS"); duk_push_string(ctx, "step");
	duk_push_number(ctx, dt); duk_push_number(ctx, x); duk_push_number(ctx, y); duk_push_boolean(ctx, run); duk_push_boolean(ctx, hand); duk_push_number(ctx, lookx); duk_push_number(ctx, looky); duk_push_boolean(ctx, portrait);
	if (duk_pcall_prop(ctx, -10, 8) != 0) keep_error(ctx);
	duk_pop_2(ctx);
	return core->out;
}
