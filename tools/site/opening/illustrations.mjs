import { readFileSync } from 'node:fs';

// Every illustration uses the same 440 x 320 paper area. Only the selected
// template is mounted, so the gradients and masks are local to one drawing.
const study = readFileSync(new URL('./study.svg', import.meta.url), 'utf8');
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const sun = (x, y, r) => `<g transform="translate(${x} ${y})">
  <circle r="${r * 1.45}" fill="#fff1bc" opacity=".2"/>
  <circle r="${r}" fill="var(--disk)"/>
  <circle class="is-night" cx="${r * 0.36}" cy="-${r * 0.27}" r="${r * 0.86}" fill="#394968"/>
</g>`;
const stars = `<g fill="#fff4cc" class="is-night">
  <use href="#star" x="138" y="75"/><use href="#star" x="236" y="42"/>
  <circle cx="186" cy="53" r="2"/><circle cx="320" cy="91" r="2"/>
  <circle cx="260" cy="87" r="1.7"/><circle cx="104" cy="111" r="1.5"/>
</g>`;
const clouds = `<g class="stratus" fill="#fff4d5" opacity=".58">
  <path d="M79 92q4-7 14-6 9-16 26-5 13-3 19 6 15 0 19 5zM238 63q9-7 16-5 9-12 22-5 11-1 18 6 10 0 13 4z"/>
</g>`;
const sill = (a, b) => `<rect x="52" y="258" width="336" height="20" rx="5" fill="${b}"/>
  <rect x="46" y="248" width="348" height="18" rx="5" fill="${a}"/>
  <path d="M51 250H389" stroke="#ffedc1" stroke-opacity=".58" stroke-width="3"/>
  <path d="M65 259q58-4 94 0m149-1h57M80 271h110" stroke="${b}" stroke-opacity=".45" stroke-width="2"/>`;
const tree = (x, y, size, c) =>
  `<use href="#fir" fill="${c}" transform="translate(${x} ${y}) scale(${size})"/>`;
const grove = (x, y, n, step, c) => repeat(n, (i) => tree(x + i * step, y, 0.65 + ((i * 17) % 7) / 9, c));

function scene(frame, landscape, trim, objects) {
  return `<svg xmlns="http://www.w3.org/2000/svg" class="casement" viewBox="0 0 440 320" fill="none" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <linearGradient id="dawn" x2="0" y2="1">
        <stop stop-color="var(--top)"/><stop offset=".67" stop-color="var(--bottom)"/>
      </linearGradient>
      <linearGradient id="timber" x2=".8" y2="1">
        <stop stop-color="#bd8455"/><stop offset=".55" stop-color="#8d4e2e"/><stop offset="1" stop-color="#512e26"/>
      </linearGradient>
      <radialGradient id="soft"><stop stop-color="#4c2e23" stop-opacity=".32"/><stop offset="1" stop-color="#603a22" stop-opacity="0"/></radialGradient>
      <path id="fir" d="M0-64l-8 19 5-2-11 17 8-2-13 18 11-3-14 17h44L9-18l10 4L7-32l8 2L4-47l5 2Z"/>
      <path id="star" d="M0-7Q1-1 6 0 1 1 0 7-1 1-6 0-1-1 0-7"/>
      ${frame}<clipPath id="pane"><use href="#frame"/></clipPath>
    </defs>
    <ellipse cx="220" cy="288" rx="184" ry="16" fill="url(#soft)"/>
    <g clip-path="url(#pane)">
      <path fill="url(#dawn)" d="M25 14h390v266H25z"/>
      ${landscape}
      <use href="#frame" stroke="#2f1825" stroke-opacity=".13" stroke-width="30"/>
    </g>
    ${trim}${objects}
  </svg>`;
}

const loft = scene(
  '<rect id="frame" x="83" y="35" width="274" height="219" rx="3"/>',
  `${sun(273, 104, 31)}${stars}
    <g class="stratus" stroke="#ffb496" stroke-width="4" opacity=".6">
      <path d="M70 70h60m4 0h22m75 23h89m9 0h35M112 111h84"/>
    </g>
    <path d="M70 132h37v15h22v-31h36v42h65v-37h23v27h34v-45h13v12h15v15h45v124H70z" fill="#945371"/>
    ${[109, 72, 126, 53, 93, 67, 120, 89, 100]
      .map(
        (h, i) => `<g transform="translate(${79 + i * 32} ${226 - h})">
      <rect width="33" height="155" fill="${i % 2 ? '#393850' : '#52435e'}"/>
      ${repeat(12, (j) => `<rect class="${(i + j) % 7 === 0 ? 'glint' : ''}" x="${5 + (j % 3) * 9}" y="${7 + Math.floor(j / 3) * 11}" width="4" height="6" fill="${(i + j) % 3 ? '#ffcc87' : '#907282'}"/>`)}
    </g>`,
      )
      .join('')}
    <path d="M152 107v-8h6V86h2V68h2v18h3v13h6v8m104 2v-9h18v9" fill="#403649"/>`,
  `<use href="#frame" stroke="#352f3a" stroke-width="15"/><use href="#frame" stroke="#93695c" stroke-width="2"/>
    <path d="M151 35v208m69-208v208m69-208v208M83 82h274M83 184h274" stroke="#312e39" stroke-width="6"/>
    ${sill('#a36240', '#542f2d')}`,
  `<rect x="102" y="171" width="236" height="113" rx="9" fill="#4a2925"/>
    <rect x="102" y="164" width="236" height="108" rx="9" fill="#c17e50" stroke="#61332b" stroke-width="4"/>
    <rect x="110" y="172" width="220" height="92" rx="6" fill="#61403a"/>
    <g transform="translate(195 217) scale(1 .57)">
      <circle r="78" fill="#26232e" stroke="#edbe87" stroke-width="3"/>
      <g class="vinyl">
        ${repeat(6, (i) => `<circle r="${34 + i * 7}" stroke="#534955" stroke-width="2"/>`)}
        <path d="M-17-71a74 74 0 0 1 43 3L10-25l-18-2zm34 142a74 74 0 0 1-43-3l16-43 18 2z" fill="#f6d4ba" opacity=".23"/>
        <circle r="29" fill="#e36942"/><path d="M-19-9q18-21 38 0z" fill="#ffd892"/>
        <circle r="5" fill="#f0d4ae"/>
      </g>
    </g>
    <circle cx="304" cy="190" r="12" fill="#272733" stroke="#e3b875" stroke-width="3"/>
    <path d="M304 190l-17 38-39 9" stroke="#29222d" stroke-width="10"/>
    <path d="M304 188l-17 38-39 9" stroke="#e2c6a1" stroke-width="6"/>
    <rect x="234" y="229" width="25" height="13" rx="3" fill="#e9ae5d" transform="rotate(-12 246 235)"/>
    <circle cx="311" cy="249" r="6" fill="#ffdc8e"/>
    <path class="note" d="M80 202v-28l22-5v20m-22-10 22-5" stroke="#d7854d" stroke-width="5"/>
    <g class="note" fill="#d7854d"><ellipse cx="75" cy="202" rx="8" ry="5"/><ellipse cx="97" cy="190" rx="8" ry="5"/></g>`,
);

const nordic = scene(
  '<rect id="frame" x="98" y="30" width="244" height="219" rx="6"/>',
  `${sun(257, 93, 24)}${stars}${clouds}
    <path d="M90 171l49-57 23 15 35-28 55 57 72-36 27 11v89H90z" fill="#96aaa0"/>
    <path d="M168 125l29-24 32 33-22-10-8 7-9-12z" fill="#fffbeb"/>
    <path d="M94 154h258v103H94z" fill="#6ca3af"/>
    <path d="M97 154h244m-113 6h46m-58 8h58m-41 7h25" stroke="#fff7c2" stroke-width="3"/>
    <g class="sail"><path d="M253 203h49l-8 8h-34Z" fill="#a65b40"/>
    <path d="M277 163v38h-20zm4 8 17 30h-17z" fill="#fff5d7"/></g>
    <g class="tide" stroke="#c4e1d9" stroke-width="3"><path d="M230 216h36m9 0h35m-95 11h56m39 3h30m-58 6h23"/></g>`,
  `<use href="#frame" stroke="#d4a879" stroke-width="14"/><use href="#frame" stroke="#ffe9b3" stroke-width="4"/>
    <path d="M214 34v214M101 71h238" stroke="#f8e5bd" stroke-width="9"/>
    <g class="curtain"><path fill="#fbf3df" d="M312 25h40v216q-16 6-41-1 16-87 1-215Z"/>
    <path d="M328 29q12 153-2 208" stroke="#e9d2af" stroke-width="5"/></g>${sill('#e8c698', '#b38362')}`,
  `<path d="M74 287l50-181h10l48 181m-53-179v169" stroke="#a3744e" stroke-width="11"/>
    <rect x="63" y="120" width="137" height="115" rx="3" fill="#c59767"/>
    <rect x="63" y="116" width="137" height="112" rx="3" fill="#fff9e9"/>
    <path d="M114 116h32" stroke="#d29d5f" stroke-width="9"/>
    <path d="M133 201q-5-39-39-48 2 30 39 48m6-16q6-42 39-42-4 25-39 42" fill="#78926f"/>
    <path d="M132 197q35-16 48-8-20 26-48 8" fill="#b1bc79"/>
    <path d="M131 201q9-30-5-56" stroke="#476d61" stroke-width="3"/>
    <path class="petals" d="M126 164q-38-9-24-28 6-5 15 2-3-18 12-13 6 1 8 13 16-12 17 2 1 15-28 24" fill="#e58967"/>
    <path d="M109 187h43q8 32-11 32h-21q-14 0-11-32" fill="#42658c"/>
    <path d="M113 200q15 12 35 0" stroke="#bad4d9" stroke-width="4"/>
    <path d="M56 233h150" stroke="#d7a466" stroke-width="9"/>
    <ellipse cx="301" cy="270" rx="61" ry="11" fill="#c89868"/>
    <ellipse cx="301" cy="265" rx="61" ry="11" fill="#f9e7c6"/>
    ${['#d17558', '#d5a345', '#60947f', '#607fa1'].map((c, i) => `<ellipse cx="${265 + i * 24}" cy="264" rx="8" ry="4" fill="${c}"/>`).join('')}
    <g class="brush"><path d="M284 249l64-66" stroke="#a06e46" stroke-width="7"/>
      <path d="M283 250l12-13" stroke="#ddcaa3" stroke-width="8"/><path d="M267 264q10-1 19-11l-7-6q-8 5-12 17" fill="#cf7459"/></g>`,
);

const forest = scene(
  '<rect id="frame" x="72" y="61" width="282" height="186" rx="3"/>',
  `${sun(145, 112, 27)}${stars}
  <path d="M62 191l130-98 54 43 77-70 41 80v120H62" fill="#7d9991"/>
  <path d="M126 141l66-48 41 34-46-14-23 22 4-13z" fill="#f8f6df"/>
  ${grove(63, 203, 12, 26, '#44675c')}${grove(90, 240, 8, 38, '#284c40')}
  <path d="M67 216q91-19 176 2t120-9v47H67" fill="#dddcc0"/>
  <g class="flurry" fill="#fffdf0">${repeat(24, (i) => `<circle cx="${80 + ((i * 71) % 270)}" cy="${18 + ((i * 47) % 215)}" r="${1.5 + (i % 3) * 0.54}"/>`)}</g>`,
  `<use href="#frame" stroke="url(#timber)" stroke-width="19"/>
    <path d="M78 67h268v173H78z" stroke="#e2ae73" stroke-width="3"/>${sill('#996039', '#563426')}`,
  `<path d="M274 26v102" stroke="#333135" stroke-width="34"/>
    <path d="M264 26v89" stroke="#635351" stroke-width="5"/>
    <path d="M251 24h46m-46 69h46" stroke="#28252a" stroke-width="9"/>
    <path d="M204 255v26m124-26v26" stroke="#352932" stroke-width="15"/>
    <rect x="181" y="115" width="168" height="145" rx="11" fill="#413837" stroke="#28242b" stroke-width="5"/>
    <rect x="174" y="110" width="182" height="15" rx="5" fill="#302c2d"/>
    <path d="M180 114h168" stroke="#987556" stroke-width="3"/>
    <rect x="200" y="140" width="123" height="94" rx="18" fill="#341b1e" stroke="#a07a56" stroke-width="5"/>
    <circle cx="335" cy="184" r="6" fill="#f0b461"/>
    <g class="flame"><path d="M236 219q-25-14-12-52 4 17 17 20-7-20 23-41-3 32 18 39 13-6 13-20 20 45-11 55Z" fill="#ef6632"/>
    <path d="M245 220q-16-16 7-34l4 12q10-10 9-25 24 29 11 46" fill="#ffd05a"/></g>
    <path d="M219 223l74-9m-63-4 62 15" stroke="#744432" stroke-width="9"/>
    <path d="M233 245h60" stroke="#211e25" stroke-width="7"/>
    <g fill="#ae6842" stroke="#5c3326" stroke-width="5">${[
      [83, 255],
      [132, 255],
      [107, 215],
    ]
      .map(
        ([x, y]) =>
          `<circle cx="${x}" cy="${y}" r="24"/><circle cx="${x}" cy="${y}" r="15" fill="#f0bb79" stroke-width="3"/><circle cx="${x}" cy="${y}" r="7" fill="none" stroke-width="2"/>`,
      )
      .join('')}</g>
    <path d="M203 93q-32-1-23-20h23" stroke="#d18c4b" stroke-width="7"/>
    <path d="M193 69h45v29q0 11-10 11h-25q-10 0-10-11Z" fill="#e0a95b"/>
    <path d="M192 68h48" stroke="#4e3530" stroke-width="5"/>
    <path class="vapor" d="M210 59q10-8 0-15t0-15" stroke="var(--steam)" stroke-width="4"/>`,
);

const maple = `<path id="maple" d="M0 6l-13 1 5-5-9-7 10 1-2-9 7 7 4-15 4 14 8-6-3 10 9-2-9 8 3 5z"/>`;
const garden = scene(
  '<rect id="frame" x="71" y="49" width="298" height="199"/>' + maple,
  `${sun(257, 102, 25)}${clouds}${stars}
    <path d="M68 148q62-67 150-23t157-9v90H68" fill="#90a16d"/>
    <path d="M68 171q67-71 125-24t182-2v76H68" fill="#536c4f"/>
    <path fill="#85a397" d="M77 177h278v70H77z"/>
    <path d="M114 182q21-50 54 0m-12 4q13-32 44-2m79-3q35-54 62 2" fill="#53584c"/>
    <path d="M192 155q49-36 102 0m-102 10q49-37 102 0m-85-2v-21m66 21v-21" stroke="#ad482e" stroke-width="5"/>
    <g transform="translate(235 213)"><g class="ripples" stroke="#fff2c8" stroke-width="2">
      <ellipse rx="46" ry="9"/><ellipse rx="28" ry="5"/></g></g>
    <path d="M346 41q-6 61-119 41m69-10-36 44" stroke="#714634" stroke-width="6"/>
    ${repeat(17, (i) => `<use href="#maple" transform="translate(${205 + ((i * 47) % 137)} ${53 + ((i * 29) % 54)}) rotate(${i * 43}) scale(${0.54 + (i % 5) * 0.15})" fill="${['#d05c32', '#a03923', '#e29436'][i % 3]}"/>`)}
    <g transform="translate(260 85)"><use href="#maple" class="drift" fill="#cc5027"/></g>
    <g transform="translate(225 61)"><use href="#maple" class="drift second" fill="#e09337"/></g>`,
  `<use href="#frame" stroke="#8e4b29" stroke-width="14"/>
    ${[67, 311]
      .map(
        (x) => `<g transform="translate(${x} 46)">
      <rect width="64" height="202" fill="#fae7c5" stroke="#915735" stroke-width="8"/>
      <path d="M32 4v194M3 36h58M3 76h58M3 116h58M3 156h58" stroke="#bf8150" stroke-width="4"/>
    </g>`,
      )
      .join('')}
    <path d="M59 40h322v12H59z" fill="#673827"/>${sill('#b97843', '#743925')}`,
  `<ellipse cx="145" cy="269" rx="87" ry="13" fill="#62352d"/>
    <path d="M109 224q-45-37-44 1 1 20 36 23m77-19 41-24q-11 38-35 46" fill="#4d4940" stroke="#393c36" stroke-width="6"/>
    <path d="M108 201q-10-62 30-63 41 1 37 67" stroke="#514230" stroke-width="9"/>
    <ellipse cx="140" cy="232" rx="55" ry="38" fill="#353f3b"/>
    <path d="M98 215q42 14 84 0M90 228q50 15 100 0M91 242q50 15 98 0" stroke="#666e58" stroke-width="3"/>
    <ellipse cx="140" cy="202" rx="37" ry="9" fill="#83826a"/>
    <circle cx="140" cy="192" r="7" fill="#c2864e"/>
    <path d="M240 241h63q0 38-18 39h-27q-18-1-18-39" fill="#b5bb89"/>
    <ellipse cx="271" cy="240" rx="32" ry="8" fill="#6e7c42" stroke="#eee0b3" stroke-width="4"/>
    <g stroke="var(--steam)" stroke-width="4"><path class="vapor" d="M263 225q7-10 0-18t2-15"/><path class="vapor second" d="M279 225q7-10 0-18t2-15"/></g>`,
);

const orbital = scene(
  '<rect id="frame" x="50" y="46" width="340" height="202" rx="99"/><linearGradient id="giant" x2=".5" y2="1"><stop stop-color="#ffddbd"/><stop offset=".4" stop-color="#f69fb3"/><stop offset="1" stop-color="#7753ad"/></linearGradient>',
  `<path d="M44 164q70-88 212-75t167-44v34Q250 104 44 221Z" fill="#ae6ce5" opacity=".24"/>
    <g fill="#fef4cd">${repeat(38, (i) => `<circle cx="${65 + ((i * 73) % 304)}" cy="${42 + ((i * 67) % 193)}" r="${0.6 + (i % 4) * 0.35}"/>`)}
    <g class="glint"><use href="#star" x="102" y="120"/><use href="#star" x="285" y="169"/><use href="#star" x="233" y="75"/></g></g>
    <g transform="translate(194 142) rotate(-23)"><g class="planet">
      <ellipse rx="104" ry="18" stroke="#dcacee" stroke-width="8"/>
      <circle r="58" fill="url(#giant)"/>
      <path d="M-52-24q49 17 104 0M-50 28q54 14 100 0" stroke="#faecd7" opacity=".45" stroke-width="6"/>
      <path d="M-104 0a104 18 0 0 0 208 0" stroke="#ffcfca" stroke-width="8"/>
      <path d="M-113 0a113 25 0 0 0 226 0" stroke="#ef9bcd" stroke-width="2"/>
    </g></g>
    <g class="satellite"><circle cx="306" cy="102" r="14" fill="#84dcf1"/><path d="M296 107a11 11 0 0 0 17 3" stroke="#4c94ca" stroke-width="4"/></g>
    <path class="comet" d="M293 72l32-19" stroke="#ffdfed" stroke-width="3"/>`,
  `<use href="#frame" stroke="#766179" stroke-width="29"/>
    <use href="#frame" stroke="#d7c3ca" stroke-width="23"/>
    <use href="#frame" stroke="#fff3e0" stroke-width="3"/>
    <path d="M168 45h104M92 223l31 19m198 0 31-19" stroke="#644e68" stroke-width="12"/>
    <path d="M173 45h94M94 223l27 17m201 0 27-17" stroke="#ffd09a" stroke-width="6"/>`,
  `<g transform="translate(292 211)"><g class="bot">
      <ellipse cx="9" cy="48" rx="39" ry="32" fill="#dbcee0" stroke="#756380" stroke-width="4"/>
      <path d="M-28 46q-17 5-22-18m92 26q30 1 27-21" stroke="#867299" stroke-width="11"/>
      <path d="M-32 6l-4-33 29 17h21l26-18-2 39" fill="#e5d6e9" stroke="#705e82" stroke-width="5"/>
      <rect x="-44" y="-13" width="92" height="59" rx="28" fill="#fff2e6" stroke="#93839e" stroke-width="4"/>
      <rect x="-36" y="-4" width="74" height="40" rx="20" fill="#34334c"/>
      <g class="blip" stroke="#91e8f2" stroke-width="6"><path d="M-15 11v9m29-9v9"/></g>
      <path d="M-5 21q5 6 10 0" stroke="#91e8f2" stroke-width="3"/>
      <circle cx="6" cy="58" r="7" fill="#ffac66"/>
    </g></g>`,
);

const ink = scene(
  '<circle id="frame" cx="220" cy="149" r="123"/>' + maple,
  `${sun(252, 86, 24)}${stars}
    <path d="M91 123l37-10 14 4 17-13 23 6 15-19 26 12 21 19 22-8 21-28 24-15 31 11v105H91" fill="#86796a" opacity=".42"/>
    <path d="M112 167l52-32 13 4 18-9 19 6 41-20 28 7 25-23 34 8v108H93" fill="#6e655b" opacity=".55"/>
    <path class="mist" d="M66 140q48-29 162-1t177-17v47q-84-24-177-7t-162-1Z" fill="#fbedce" opacity=".65"/>
    <path d="M90 169q74-34 139 1t129-26v60H90" fill="#918169"/>
    <path d="M96 186h248v94H96z" fill="var(--bottom)"/>
    <path d="M121 62q40 2 58 27l11 30q34 19 50 3m-57-16q-25 7-41-13m30-15q20-10 45 0" stroke="#493d30" stroke-width="5"/>
    ${repeat(21, (i) => `<path d="M0 0l-16-8 9 2-6-10 10 9 2-12 3 12 8-10-2 9 10-4-8 8Z" fill="#414637" transform="translate(${134 + ((i * 17) % 104)} ${76 + Math.floor(i / 7) * 28 + ((i * 31) % 11)}) scale(${0.58 + (i % 4) * 0.15})"/>`)}
    <path d="M239 201l23-17 21-2 12-13 34 11 8 21Z" fill="#645748"/>
    <path d="M268 180v-26h39v24m-27-24v25m16-25v25" stroke="#94472f" stroke-width="4"/>
    <path d="M251 148q26 7 36-15 14 20 38 15-11 10-37 9t-37-9" fill="#3f3b32"/>
    <path d="M270 162h34m-43 11h51" stroke="#bf633b" stroke-width="3"/>
    <g transform="translate(184 211)"><g class="boat">
      <path d="M-36-6q31 10 72 0l-12 11h-45Z" fill="#433c34"/>
      <path d="M-13-4q10-23 23 0Z" fill="#ad8957" stroke="#574535" stroke-width="2"/>
      <path d="M-23-3l-2-11m-13 22 24-27" stroke="#413c33" stroke-width="2"/>
      <path d="M-32-12l7-7 8 6Z" fill="#4c402e"/>
    </g></g>
    <g class="tide" stroke="#836f51" stroke-width="1.8" opacity=".6"><path d="M125 224h47m10 0h33m13-14h72m-38 6h17m-96 16h74m-54 7h31"/></g>`,
  `<use href="#frame" stroke="#41251d" stroke-width="18"/>
    <use href="#frame" stroke="url(#timber)" stroke-width="12"/>
    <use href="#frame" stroke="#e4b464" stroke-width="2"/>
    <rect x="73" y="265" width="295" height="15" rx="4" fill="#50291f"/>
    <path d="M78 268h282m-269 14h20m215 0h21" stroke="#b68447" stroke-width="3"/>`,
  `<g stroke="#59332a" stroke-width="3">
      <path d="M308 193l9-38-17-36m14 44 28-24 10-24m-28 40 35-3 24 9m-67 4-28-11m19-20-31-8"/>
    </g>
    ${[
      [298, 119],
      [281, 127],
      [341, 140],
      [351, 116],
      [359, 151],
      [383, 162],
      [288, 154],
      [317, 164],
      [344, 159],
      [307, 134],
    ]
      .map(
        ([x, y]) =>
          `<g transform="translate(${x} ${y})">${repeat(5, (i) => `<circle r="4" fill="#b04027" transform="rotate(${i * 72}) translate(0 5)"/>`)}<circle r="2.4" fill="#f6c471"/></g>`,
      )
      .join('')}
    <path d="M298 184h22q-9 21 8 28 21 12 0 53h-38q-22-40 2-54 16-8 6-27" fill="#96b8a9" stroke="#4e776c" stroke-width="3"/>
    <path d="M294 220q-9 7-4 23" stroke="#d9e1c2" stroke-width="5"/>
    <path d="M294 185h30m-38 28q21 6 45 0" stroke="#d4ab66" stroke-width="4"/>
    <g transform="translate(113 214) rotate(-9)">
      <path d="M-6-40v96" stroke="#4d2c22" stroke-width="9"/>
      <path d="M-6-35v64" stroke="#c4873c" stroke-width="5"/>
      <path d="M-13 37q-4 15 7 24 11-10 7-24Z" fill="#3e3831"/>
    </g>
    <rect x="97" y="252" width="68" height="16" rx="6" fill="#302e2c"/><ellipse cx="131" cy="252" rx="26" ry="5" fill="#51483f"/>
    <path class="petal" d="M362 171q-13 1-7 11 9 0 7-11" fill="#c44531"/>`,
);

export const illustrations = { study, loft, nordic, forest, garden, orbital, ink };
