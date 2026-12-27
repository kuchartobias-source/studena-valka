// Paměť prohlížeče: nastavení, rozehraná partie (partie2, sit2), archiv (r = podle kterých pravidel se hrálo; spisy bez r jsou z prvních a přehrát se nedají). Když úložiště nejde použít, hra běží dál bez něj.
const mem = {}, PRE = 'sv-' + (location.search.match(/[?&]zkouska=(\w+)/)?.[1] || ''); // zkouška ve dvou rámech nesmí sdílet paměť
export const get = (k, d = null) => { try { const v = localStorage.getItem(PRE + k); return v === null ? mem[k] ?? d : JSON.parse(v); } catch { return mem[k] ?? d; } };
export const set = (k, v) => { mem[k] = v; try { localStorage.setItem(PRE + k, JSON.stringify(v)); } catch { /* plno nebo zakázáno */ } };
export const del = (k) => { delete mem[k]; try { localStorage.removeItem(PRE + k); } catch { /* nic */ } };
export const archive = { list: () => get('archiv', []), add(g) { const a = [{ ...g, r: 2 }, ...archive.list().filter((x) => x.id !== g.id)].slice(0, 60); set('archiv', a); }, remove(id) { set('archiv', archive.list().filter((x) => x.id !== id)); } };
