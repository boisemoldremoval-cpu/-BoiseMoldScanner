// What a browser would normally provide. Unreal runs this file first.
import 'core-js/actual/set'; import 'core-js/actual/map'; import 'core-js/actual/promise'; import 'core-js/actual/symbol';
import 'core-js/actual/array'; import 'core-js/actual/math'; import 'core-js/actual/object'; import 'core-js/actual/string';
const G = globalThis, jobs = []; G.setTimeout = f => { jobs.push(f); return jobs.length; }; G.clearTimeout = () => {}; G.runJobs = () => { while (jobs.length) jobs.shift()(); };
if (!G.console) G.console = { log() {}, warn() {}, error() {} };
const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ addColorStop() {} }), set: (t, k, v) => (t[k] = v, true) });
G.document = { createElement: () => ({ getContext: () => ctx }) };
Number.prototype.toLocaleString = function () { const [a, b] = String(Math.abs(this)).split('.'); return (this < 0 ? '-' : '') + a.replace(/\B(?=(\d{3})+$)/g, ',') + (b ? '.' + b : ''); };
