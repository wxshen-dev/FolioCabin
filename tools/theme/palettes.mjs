// Paper, text, secondary text, highlight, action, inverse, rule, tint, card.
const palettes = {
  study: [
    'f5f2e9 283e32 526559 58735e 395644 fffdf4 d3d7ca e6eadf fcfaf3',
    '14233b fff2d8 c3cdd9 ebc58f efd4a7 192a3e 3b516a 253c55 1a2e48',
  ],
  loft: [
    '27252b f9eee0 d2c5ba f7b883 f3b07a 332018 575056 43393a 342f35',
    '171921 f4e7d8 c3b6ad f5a06a f5a06a 2c1c18 403c47 36303a 24232b',
  ],
  nordic: [
    'f7f8f5 233f50 506370 456c88 365c73 ffffff cfdcdf e5eef1 ffffff',
    '202e38 f0f8ff c1d6e1 a5d9ed c3e2ee 18313b 425768 334a59 293d4a',
  ],
  forest: [
    'f1e8d9 293d32 5c5e4e 914927 2d4c39 fcf1d9 cabba6 e3d7c5 faf4e8',
    '1b2923 fbeacd cbbb9d e8a979 f5c78b 27352a 495344 334736 26362b',
  ],
  garden: [
    'f5f1e5 38392d 60604a 80513b 576040 fffbec d3ccb3 e7e3cf fbf8f0',
    '23271f f9ecd5 ccc4af e6b294 d1d5a8 222b22 474d3d 343c2b 303528',
  ],
  orbital: [
    'f0f0fa 302d4b 595876 6a4f94 60458a fdfaff d1cee4 e3dff4 faf9ff',
    '19182d f1eaff c4c3e4 bbb0ff bca8fb 211d39 434061 322f53 25243f',
  ],
  ink: [
    'f6efe1 302e28 615448 a4412e 903522 fff8eb d6c2a6 eadfcd fbf5e9',
    '272425 f9ead2 d3c1ad f58f75 ec9b7c 311d19 534640 403331 322b29',
  ],
  ocean: [
    'f7fafc 203748 455968 3e6885 295d87 ffffff dbe3ec e3eef3 ffffff',
    '142938 e0f3fe bdd8e4 8ccfe8 acdcf3 142938 365363 264352 203747',
  ],
};
export const css = Object.entries(palettes)
  .flatMap(([key, pair]) =>
    pair.map((values, i) => {
      const names = ['paper', 'ink', 'sub', 'sage', 'action', 'contrast', 'rule', 'tint', 'card'];
      const colors = values
        .split(' ')
        .map((c, j) => '--' + names[j] + ':#' + c)
        .join(';');
      return (
        'html[data-theme="' +
        key +
        '"]' +
        (i ? ' body.night' : '') +
        '{' +
        colors +
        ';color-scheme:' +
        (i || key === 'loft' ? 'dark' : 'light') +
        '}'
      );
    }),
  )
  .join('\n');
