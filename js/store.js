// Paměť prohlížeče: nastavení, rozehraná partie (partie4, sit9), archiv (r = podle kterých pravidel se hrálo; 4 = dvě Sila, 5 = Civilní obrana, 6 = hotová bomba leží ve skladu, 7 = Silo ve vlastním sloupci, sabotáž a maketa bez prohry, 8 = chycení se vracejí domů a Vůdce jde odzbrojit, 9 = Skladiště, konstrukce, tichá noc a dva módy; starší už přehrát nejdou). Když úložiště nejde použít, hra běží dál bez něj.
const mem = {}, PRE = 'sv-' + (location.search.match(/[?&]zkouska=(\w+)/)?.[1] || ''); // zkouška ve dvou rámech nesmí sdílet paměť
export const get = (k, d = null) => { try { const v = localStorage.getItem(PRE + k); return v === null ? mem[k] ?? d : JSON.parse(v); } catch { return mem[k] ?? d; } };
export const set = (k, v) => { mem[k] = v; try { localStorage.setItem(PRE + k, JSON.stringify(v)); } catch { /* plno nebo zakázáno */ } };
export const del = (k) => { delete mem[k]; try { localStorage.removeItem(PRE + k); } catch { /* nic */ } };
for (const k of ['partie2', 'sit2', 'partie3', 'sit3', 'sit4', 'sit5', 'sit6', 'sit7', 'sit8']) del(k); // rozehrané partie podle starých pravidel už dohrát nejdou
export const archive = { list: () => get('archiv', []), add(g) { const a = [{ ...g, r: g.r || 5 }, ...archive.list().filter((x) => x.id !== g.id)].slice(0, 60); set('archiv', a); }, remove(id) { set('archiv', archive.list().filter((x) => x.id !== id)); } };
