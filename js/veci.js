// Věci kolem stolu, nakreslené: telefon, vlajka, obálka, guma, spínač, budík, reproduktor… Nic na pultu není jen tlačítko.
import { ICONS } from './icons.js?v=7';
const svg = (w, h, body, cls = '') => `<svg class="vec ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
const ik = (n, x, y, s, c = '#1c2421') => `<g transform="translate(${x} ${y}) scale(${s / 100})" fill="${c}" fill-rule="evenodd">${ICONS[n].map((d) => `<path d="${d}"/>`).join('')}</g>`;
const screw = (x, y, a = 30) => `<g transform="translate(${x} ${y}) rotate(${a})"><circle r="3.4" fill="#8f9a93"/><circle r="3.4" fill="none" stroke="#2b3530" stroke-width=".8"/><path d="M-2.4 0H2.4" stroke="#2b3530" stroke-width="1.2"/></g>`;

// Horká linka: červený telefon s číselníkem; sluchátko je zvlášť, aby šlo v krizi nadskakovat
const holes = Array.from({ length: 10 }, (_, i) => { const a = (-60 + i * 30) * Math.PI / 180; return `<circle cx="${(66 + 14.500 * Math.cos(a)).toFixed(1)}" cy="${(66 + 11.500 * Math.sin(a)).toFixed(1)}" r="2.7" fill="#5b130b"/>`; }).join('');
export const telefon = () => svg(132, 108, `
  <ellipse cx="66" cy="101" rx="58" ry="6" fill="#0006"/>
  <path d="M26 96C18 96 15 92 17 86C22 70 30 58 38 44L94 44C102 58 110 70 115 86C117 92 114 96 106 96Z" fill="#b3261a"/><path d="M38 44L94 44C97 49 100 54 103 59C80 52 52 52 29 59C32 54 35 49 38 44Z" fill="#d8402f"/><path d="M17 87C40 92 92 92 115 87C117 92 114 96 106 96H26C18 96 15 92 17 87Z" fill="#7c170e"/>
  <ellipse cx="66" cy="66" rx="22" ry="18" fill="#efe8d3"/><ellipse cx="66" cy="66" rx="22" ry="18" fill="none" stroke="#7c170e" stroke-width="2"/>${holes}<ellipse cx="66" cy="66" rx="7" ry="5.700" fill="#c8321f"/><path d="M84 74L90 79" stroke="#c9cfc8" stroke-width="2.500" stroke-linecap="round"/>
  <path d="M40 44V34H48V44ZM84 44V34H92V44Z" fill="#7c170e"/>
  <g class="sluchatko"><path d="M12 31C10 19 16 13 25 14C31 15 34 19 39 21C54 26 78 26 93 21C98 19 101 15 107 14C116 13 122 19 120 31C119 38 113 40 107 38C101 36 97 33 92 32C78 36 54 36 40 32C35 33 31 36 25 38C19 40 13 38 12 31Z" fill="#c8321f"/><path d="M16 22C22 15 28 17 38 23C54 29 78 29 94 23C104 17 110 15 116 22C108 19 102 22 94 26C78 32 54 32 38 26C30 22 24 19 16 22Z" fill="#ea6a55"/></g>
  <path d="M17 92C8 92 6 98 12 101S20 106 14 107" fill="none" stroke="#5b130b" stroke-width="3" stroke-linecap="round"/>`, 'telefon');
// Bílá vlajka ve stojánku
export const vlajka = () => svg(104, 108, `
  <ellipse cx="34" cy="101" rx="24" ry="5" fill="#0006"/><path d="M30 8L35 7L39 92L33 92Z" fill="#8a5a30"/><path d="M33.500 8L35 7L39 92L36.500 92Z" fill="#c08a52"/><circle cx="32.300" cy="6.500" r="4" fill="#c4a05c"/>
  <path d="M34 12C46 6 56 18 68 14S90 8 99 14C96 24 99 34 97 48C86 42 78 50 66 52S46 46 36 54Z" fill="#f4f0e2"/><path d="M50 12.500C48 24 51 36 48 49L56 50C59 36 55 26 57 14.500ZM78 11.500C76 24 80 34 77 48L84 45.500C86 34 82 24 84 10.500Z" fill="#cfc9b4"/>
  <path d="M20 92H52L56 101H16Z" fill="#6b5a2f"/><path d="M20 92H52L53 95H19Z" fill="#c4a05c"/>`, 'vlajka');
// Zapečetěná obálka od štábu
export const obalka = () => svg(150, 96, `
  <path d="M6 12L142 7L146 86L9 91Z" fill="#0005" transform="translate(2 4)"/><path d="M6 12L142 7L146 86L9 91Z" fill="#c9a66b"/><path d="M6 12L142 7L77 54Z" fill="#b8935a"/><path d="M6 12L77 54L142 7" fill="none" stroke="#8b6a39" stroke-width="1.400"/><path d="M9 91L62 45M146 86L91 43" stroke="#a78450" stroke-width="1.200"/>
  <circle cx="77" cy="51" r="13" fill="#8f2013"/><path d="M77 38C84 37 91 44 90 52C89 60 82 65 75 64C68 63 63 56 65 48C66 42 71 38 77 38Z" fill="#b02a1c"/><path d="M77 43L79 48.500H85L80.200 52L82 57.500L77 54.200L72 57.500L73.800 52L69 48.500H75Z" fill="#7c170e"/>
  <g transform="rotate(-9 34 24)" fill="none" stroke="#8f2013"><rect x="12" y="68" width="52" height="15" rx="2" stroke-width="1.700"/></g><text x="39" y="79" transform="rotate(-9 34 24)" text-anchor="middle" font-family="Big Shoulders Stencil,Impact,sans-serif" font-weight="800" font-size="11.500" fill="#8f2013" letter-spacing="1">ŠTÁB</text>`, 'obalka');
// Mazací guma v papírovém obalu
export const guma = () => svg(118, 62, `
  <path d="M8 22L86 8L108 20L112 40L34 56L10 42Z" fill="#0005" transform="translate(2 5)"/><path d="M8 22L30 34L34 54L10 41Z" fill="#c76f6a"/><path d="M8 22L30 18L52 30L30 34Z" fill="#eea7a0"/><path d="M30 34L52 30L56 50L34 54Z" fill="#dd8a84"/>
  <path d="M30 18L86 8L108 20L52 30Z" fill="#f4efdf"/><path d="M52 30L108 20L112 39L56 50Z" fill="#2b5f8f"/><path d="M52 33.500L108.600 23.400L109.300 26.800L52.600 37Z" fill="#f4efdf"/><text transform="translate(63 46.500) rotate(-10.500)" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="12.500" fill="#f4efdf" letter-spacing=".8">GUMA</text>
  <path d="M4 50C7 48 9 51 12 50M16 56L20 57M2 57L5 58" stroke="#b96a64" stroke-width="2" stroke-linecap="round" fill="none"/>`, 'guma');
// Hřibový spínač na výstražném plechu
export const spinac = () => svg(176, 100, `
  <defs><pattern id="pruhy" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="#e9b62b"/><rect width="8" height="16" fill="#1c2421"/></pattern></defs>
  <rect x="3" y="7" width="170" height="90" rx="7" fill="#0006"/><rect x="2" y="3" width="172" height="90" rx="7" fill="url(#pruhy)"/><rect x="10" y="11" width="156" height="74" rx="4" fill="#cfd4cc"/><rect x="10" y="11" width="156" height="37" rx="4" fill="#dfe3db"/>${screw(17, 18)}${screw(159, 18, 80)}${screw(17, 78, 120)}${screw(159, 78, 10)}
  <ellipse cx="88" cy="58" rx="36" ry="20" fill="#59645e"/><ellipse cx="88" cy="55" rx="36" ry="20" fill="#8f9a93"/><ellipse cx="88" cy="52" rx="24" ry="13" fill="#3b4540"/><g class="hrib"><path d="M58 38C58 54 118 54 118 38V34H58Z" fill="#8f2013"/><ellipse cx="88" cy="34" rx="30" ry="16" fill="#c8321f"/><ellipse cx="80" cy="29" rx="15" ry="6" fill="#ec7460"/></g>`, 'spinac');
// Reproduktor po drátě s vypínačem
export const reproduktor = () => svg(76, 60, `
  <rect x="3" y="5" width="70" height="53" rx="7" fill="#0006"/><rect x="2" y="2" width="70" height="53" rx="7" fill="#4b2f1c"/><rect x="2" y="2" width="70" height="20" rx="7" fill="#6d4629"/><rect x="7" y="8" width="43" height="41" rx="4" fill="#201811"/><g stroke="#a7895a" stroke-width="3.200" stroke-linecap="round"><path d="M12 14H45M12 21.500H45M12 29H45M12 36.500H45M12 44H45"/></g>
  <rect x="55" y="25" width="12" height="22" rx="3" fill="#1c1510"/><path class="packa" d="M58 27H64V37H58Z" fill="#efe8d3"/><circle class="kontrolka" cx="61" cy="15" r="4.200" fill="#5b2a20"/>`, 'reproduktor');
// Smaltovaná směrovka k východu
export const smerovka = () => svg(100, 48, `
  <path d="M2 25L24 5H95V45H24Z" fill="#0006" transform="translate(1 3)"/><path d="M2 24L24 4H95V44H24Z" fill="#f1ead5"/><path d="M6.500 24L26 6.700H92.300V41.300H26Z" fill="#1f5c43"/><path d="M58 24H22M33 13.500L21.500 24L33 34.500" fill="none" stroke="#f1ead5" stroke-width="5"/>
  <g transform="translate(66 11)" fill="#f1ead5"><circle cx="9.500" cy="3" r="3.200"/><path d="M4 9L12 6.500L15 12L20 13.500L19.200 16.300L13 14.600L11.600 12.400L10 17L14.500 20.500L13.500 27H10.400L11.200 21.900L6.500 18.500L3 25L0 23.500L4.600 14.500L5.800 11.400L3.800 12.200L2.800 16L0 15.200L1.300 10Z"/></g>${screw(30, 9, 20)}${screw(30, 39, 70)}`, 'smerovka');
// Budík: zvonky, kladívko, nožičky; ciferník dovnitř vkládá pult
export const budik = (dial) => svg(200, 236, `
  <path d="M46 196L30 226L44 230L64 206ZM154 196L170 226L156 230L136 206Z" fill="#59645e"/><path d="M96 14H104V34H96Z" fill="#8f9a93"/>
  <g class="zvonky"><path d="M28 62C22 40 38 22 62 24L74 36L40 72Z" fill="#c4a05c"/><path d="M30 56C28 40 42 27 60 27C46 32 38 42 36 58Z" fill="#ecd59a"/><path d="M172 62C178 40 162 22 138 24L126 36L160 72Z" fill="#a8853f"/><path d="M144 27C156 30 164 40 166 52C160 42 152 35 142 31Z" fill="#e0c37e"/></g><g class="kladivko"><path d="M97 40L103 40L101.500 16L98.500 16Z" fill="#3b4540"/><rect x="90" y="8" width="20" height="10" rx="4" fill="#59645e"/></g>
  <g transform="translate(0 32)">${dial}</g>`, 'budik');
// Zboží na polici trezoru
export const ruda = (on) => svg(44, 40, on ? '<path d="M3 20H41L38 38H6Z" fill="#6b4a2a"/><path d="M5 20L9 10L18 5L28 8L36 6L40 20Z" fill="#8d7a22"/><path d="M9 10L18 5L20 14L13 18ZM28 8L36 6L38 15L30 17Z" fill="#d9c74e"/><path d="M18 5L28 8L30 17L20 14Z" fill="#b9a536"/><path d="M3 20H41L40.300 24H3.700ZM5 30H39" stroke="#8c6238" stroke-width="2" fill="none"/>' : '<path d="M3 20H41L38 38H6Z" fill="none" stroke="#7f8c85" stroke-width="1.600" stroke-dasharray="4 3"/>');
export const barel = (on) => svg(34, 44, on ? `<rect x="3" y="5" width="28" height="37" rx="4" fill="#caa21f"/><rect x="3" y="5" width="8" height="37" rx="4" fill="#f0cb4c"/><rect x="24" y="5" width="7" height="37" rx="3" fill="#a07d12"/><path d="M3 14H31M3 33H31" stroke="#7d6010" stroke-width="2"/><ellipse cx="17" cy="6" rx="14" ry="3.600" fill="#e7bd3a"/><ellipse cx="17" cy="6" rx="9" ry="2" fill="#a07d12"/>${ik('obohaceni', 9.500, 16, 15)}` : '<rect x="3" y="5" width="28" height="37" rx="4" fill="none" stroke="#7f8c85" stroke-width="1.600" stroke-dasharray="4 3"/>');
export const slozka = (on) => svg(36, 44, on ? `<path d="M3 8H14L17 4H33V41H3Z" fill="#b99a5f"/><path d="M6 6H30V38H6Z" fill="#f4efdf"/><path d="M3 11H33V41H3Z" fill="#d7bb80"/>${ik('vyzkum', 9, 15, 18, '#14365a')}<path d="M8 37H28" stroke="#8b6a39" stroke-width="1.600"/>` : '<path d="M3 8H14L17 4H33V41H3Z" fill="none" stroke="#7f8c85" stroke-width="1.600" stroke-dasharray="4 3"/>');
// Do sila: bomba, nebo maketa z prken
export const bomba = () => svg(92, 44, '<path d="M20 22C20 10 40 5 58 8C72 10 84 16 88 22C84 28 72 34 58 36C40 39 20 34 20 22Z" fill="#59645e"/><path d="M22 17C30 9 46 8 58 10C70 12 80 16 86 21C74 16 40 12 22 17Z" fill="#a9b3ac"/><path d="M20 22L4 8H16L30 13ZM20 22L4 36H16L30 31Z" fill="#3b4540"/><path d="M4 19H22V25H4Z" fill="#2b3530"/><path d="M60 8.300L66 9.500V34.500L60 35.700Z" fill="#c8321f"/>' + ik('obohaceni', 36, 13, 18, '#e9b62b'));
export const maketa = () => svg(92, 44, '<path d="M20 22C20 10 40 5 58 8C72 10 84 16 88 22C84 28 72 34 58 36C40 39 20 34 20 22Z" fill="#b98a55"/><path d="M21 17H84M20 24H87M24 31H76" stroke="#7d5630" stroke-width="1.500"/><path d="M20 22L4 8H16L30 13ZM20 22L4 36H16L30 31Z" fill="#94693a"/><path d="M4 19H22V25H4Z" fill="#7d5630"/><path d="M34 12L52 33M52 12L34 33" stroke="#f1ead5" stroke-width="3" stroke-linecap="round"/><g fill="#4b2f1c"><circle cx="28" cy="13.500" r="1.300"/><circle cx="66" cy="13" r="1.300"/><circle cx="66" cy="31" r="1.300"/><circle cx="28" cy="30.500" r="1.300"/></g>');
export const raketa = () => svg(92, 44, '<path d="M14 15H64C76 15 84 19 88 22C84 25 76 29 64 29H14Z" fill="#dfe3db"/><path d="M14 15H64C70 15 76 16 80 18H14Z" fill="#fff"/><path d="M64 15C76 15 84 19 88 22C84 25 76 29 64 29Z" fill="#c8321f"/><path d="M14 15L4 5H18L28 15ZM14 29L4 39H18L28 29Z" fill="#c8321f"/><path d="M2 18L14 17V27L2 26L6 22Z" fill="#e9b62b"/>');
// Drátěný zásobník na papíry: sem se odkládá, co se dočte později
export const zasobnik = () => svg(150, 62, '<path d="M22 6H128L142 26H8Z" fill="#f1e8cb"/><path d="M30 9H120M27 14H124M23 19H128" stroke="#24302a55" stroke-width="1.300"/><path d="M4 24H146L140 56H10Z" fill="#4b2c15"/><path d="M4 24H146L145 30H5Z" fill="#8c5a30"/><path d="M10 56L8.500 48H141.500L140 56Z" fill="#2a1a0e"/>');
export const VECI = { telefon, vlajka, obalka, guma, spinac, bomba, maketa, raketa };
// Klíč do panelu
export const klic = () => svg(74, 92, '<circle cx="37" cy="46" r="34" fill="#20302a"/><circle cx="37" cy="46" r="30" fill="#8f9a93"/><circle cx="37" cy="46" r="30" fill="none" stroke="#e0e5de" stroke-width="1.500"/><g class="otoc"><path d="M37 20C47 20 51 27 51 33C51 39 47 43 43 44V72H31V44C27 43 23 39 23 33C23 27 27 20 37 20Z" fill="#d9b95e"/><path d="M37 25C43 25 46 29 46 33S43 40 37 40S28 37 28 33S31 25 37 25Z" fill="#8f9a93"/><path d="M34 44V72H31V44Z" fill="#f2dfa0"/></g>', 'klic-v');
// Magnetofon pro záznam partie
const reel = (x) => `<g class="civka" style="transform-origin:${x}px 34px"><circle cx="${x}" cy="34" r="25" fill="#3a2a20"/><circle cx="${x}" cy="34" r="25" fill="none" stroke="#dfe3db" stroke-width="2"/><circle cx="${x}" cy="34" r="9" fill="#dfe3db"/>${[0, 120, 240].map((a) => `<path d="M${x} 34L${(x + 25 * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(34 + 25 * Math.sin(a * Math.PI / 180)).toFixed(1)}" stroke="#dfe3db" stroke-width="7"/>`).join('')}<circle cx="${x}" cy="34" r="4" fill="#20302a"/></g>`;
export const magnetofon = () => svg(200, 76, `<path d="M36 60C70 78 130 78 164 60" fill="none" stroke="#3a2a20" stroke-width="2"/><rect x="82" y="56" width="36" height="14" rx="3" fill="#59645e"/>${reel(36)}${reel(164)}`, 'civky');
