// Hand-drawn SVG silhouettes for the lantern-keeper and the tower's foes.
// All art is generated in code: no image files, no network.

export function keeperSvg(size = 210) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="Wren, the lantern-keeper">
    <ellipse cx="100" cy="188" rx="58" ry="9" fill="rgba(0,0,0,.45)"/>
    <path d="M100 22 C70 40 62 78 58 120 L46 186 L154 186 L142 118 C138 76 130 40 100 22Z" fill="#274b63"/>
    <path d="M100 22 C78 38 70 76 66 120 L58 186 L100 186Z" fill="#1b3549"/>
    <path d="M100 30 C84 44 80 62 82 78 C90 90 110 90 118 78 C120 62 116 44 100 30Z" fill="#0d1b28"/>
    <circle cx="91" cy="66" r="3.4" fill="#ffd98a"/><circle cx="109" cy="66" r="3.4" fill="#ffd98a"/>
    <path d="M58 118 Q30 132 26 156" stroke="#274b63" stroke-width="15" fill="none" stroke-linecap="round"/>
    <path d="M142 116 Q168 104 172 82" stroke="#274b63" stroke-width="15" fill="none" stroke-linecap="round"/>
    <g>
      <line x1="172" y1="82" x2="172" y2="96" stroke="#c9a45c" stroke-width="3"/>
      <rect x="157" y="96" width="30" height="40" rx="5" fill="#3a2c12" stroke="#f2b84b" stroke-width="2.5"/>
      <circle cx="172" cy="116" r="10" fill="#ffcf7a"/>
      <circle cx="172" cy="116" r="17" fill="rgba(255,170,60,.28)"/>
      <path d="M172 104 q6 8 0 15 q-6-7 0-15Z" fill="#ff8a3d"/>
    </g>
    <path d="M70 186 L78 140 L92 186 M108 186 L122 140 L132 186" stroke="#122636" stroke-width="6" fill="none"/>
    <rect x="82" y="98" width="36" height="9" rx="4" fill="#c9a45c"/>
  </svg>`;
}

const BODIES = {
  moth: (c) => `
    <ellipse cx="52" cy="78" rx="46" ry="62" fill="${c}" opacity=".55" transform="rotate(-28 52 78)"/>
    <ellipse cx="148" cy="78" rx="46" ry="62" fill="${c}" opacity=".55" transform="rotate(28 148 78)"/>
    <ellipse cx="100" cy="112" rx="30" ry="56" fill="#2c2450"/>
    <circle cx="100" cy="56" r="24" fill="#3a3168"/>
    <path d="M86 38 Q66 8 48 14 M114 38 Q134 8 152 14" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="90" cy="54" r="6" fill="#ffe9bb"/><circle cx="110" cy="54" r="6" fill="#ffe9bb"/>
    <path d="M78 150 l-16 26 M122 150 l16 26" stroke="#2c2450" stroke-width="7" stroke-linecap="round"/>`,
  hound: (c) => `
    <path d="M30 128 Q26 84 74 74 L128 70 Q168 72 176 104 L182 128 L164 128 L158 104 L140 128 L118 128 L112 106 L66 108 L58 128Z" fill="#4a2c1c"/>
    <path d="M140 74 L186 52 L196 74 L168 96Z" fill="#5d3822"/>
    <path d="M150 58 l8-24 14 18Z" fill="#3a2114"/>
    <circle cx="172" cy="70" r="5" fill="#ffcf7a"/>
    <path d="M184 78 l14 4 -12 8Z" fill="#e8dcbd"/>
    <path d="M34 96 Q6 84 10 56" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <rect x="96" y="66" width="34" height="14" rx="6" fill="${c}"/>`,
  wraith: (c) => `
    <path d="M100 18 C64 34 54 74 58 116 L48 182 L72 160 L88 184 L104 158 L122 184 L136 158 L152 180 L142 114 C146 72 136 34 100 18Z" fill="${c}" opacity=".82"/>
    <path d="M100 30 C76 44 70 72 74 104 L100 150 L126 104 C130 72 124 44 100 30Z" fill="#0e3a44" opacity=".75"/>
    <circle cx="86" cy="72" r="6" fill="#dffcf6"/><circle cx="114" cy="72" r="6" fill="#dffcf6"/>
    <ellipse cx="100" cy="98" rx="9" ry="14" fill="#06222b"/>
    <path d="M60 118 Q28 128 20 152 M140 118 Q172 128 180 152" stroke="${c}" stroke-width="11" fill="none" stroke-linecap="round" opacity=".8"/>`,
  acolyte: (c) => `
    <path d="M100 44 C74 58 66 96 62 138 L54 188 L146 188 L138 136 C134 94 126 58 100 44Z" fill="#5e4416"/>
    <path d="M100 44 C84 56 78 84 80 106 C90 116 110 116 120 106 C122 84 116 56 100 44Z" fill="#241a08"/>
    <circle cx="91" cy="82" r="3.4" fill="#ffcf7a"/><circle cx="109" cy="82" r="3.4" fill="#ffcf7a"/>
    <rect x="92" y="6" width="16" height="34" rx="4" fill="#f3e9d2"/>
    <path d="M100 0 q7 9 0 17 q-7-8 0-17Z" fill="#ff8a3d"/>
    <path d="M64 124 Q36 138 34 164 M136 124 Q164 110 168 84" stroke="#5e4416" stroke-width="14" fill="none" stroke-linecap="round"/>
    <line x1="168" y1="84" x2="182" y2="30" stroke="#c9a45c" stroke-width="5" stroke-linecap="round"/>
    <path d="M182 14 l7 20 -14 0Z" fill="${c}"/>`,
  gargoyle: (c) => `
    <path d="M44 70 Q8 40 14 8 Q52 22 66 58Z M156 70 Q192 40 186 8 Q148 22 134 58Z" fill="#33506e"/>
    <path d="M100 52 C70 60 58 96 60 134 L52 188 L148 188 L140 132 C142 94 130 60 100 52Z" fill="#476b8f"/>
    <circle cx="100" cy="46" r="30" fill="#557fa6"/>
    <path d="M76 30 l-10-24 24 12Z M124 30 l10-24 -24 12Z" fill="#33506e"/>
    <circle cx="88" cy="44" r="5" fill="#9fe8ff"/><circle cx="112" cy="44" r="5" fill="#9fe8ff"/>
    <path d="M84 64 q16 10 32 0 l-5 12 -6-8 -5 8 -5-8 -6 8Z" fill="#e8f4ff"/>
    <path d="M62 128 Q30 146 34 176 M138 128 Q170 146 166 176" stroke="#476b8f" stroke-width="17" fill="none" stroke-linecap="round"/>
    <path d="M78 108 h44 M82 132 h36" stroke="${c}" stroke-width="4" opacity=".7"/>`,
  bellkeeper: (c) => `
    <path d="M100 58 C72 72 64 112 60 150 L52 190 L148 190 L140 148 C136 110 128 72 100 58Z" fill="#3d3423"/>
    <path d="M72 58 L84 14 L116 14 L128 58 L140 76 L60 76Z" fill="url(#bellgrad)"/>
    <defs><linearGradient id="bellgrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffe1a0"/><stop offset="1" stop-color="#a8742a"/></linearGradient></defs>
    <ellipse cx="100" cy="78" rx="42" ry="8" fill="#6e4d16"/>
    <circle cx="86" cy="50" r="5" fill="#1a1206"/><circle cx="114" cy="50" r="5" fill="#1a1206"/>
    <path d="M62 128 Q28 118 22 88 M138 128 Q172 140 178 168" stroke="#3d3423" stroke-width="16" fill="none" stroke-linecap="round"/>
    <line x1="22" y1="88" x2="22" y2="40" stroke="#c9a45c" stroke-width="4"/>
    <circle cx="22" cy="34" r="9" fill="${c}"/>`,
  duchess: (c) => `
    <path d="M100 62 C78 84 58 130 40 190 L160 190 C142 128 122 84 100 62Z" fill="#4a2358"/>
    <path d="M100 62 C86 88 74 132 64 190 L136 190 C126 130 114 88 100 62Z" fill="#612f74"/>
    <circle cx="100" cy="44" r="24" fill="#e8d8f2"/>
    <path d="M76 40 Q100 8 124 40 L118 22 Q100 34 82 22Z" fill="#2c1638"/>
    <circle cx="91" cy="44" r="3.4" fill="#2c1638"/><circle cx="109" cy="44" r="3.4" fill="#2c1638"/>
    <path d="M92 58 q8 5 16 0" stroke="#a03a5e" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <path d="M78 96 Q44 104 30 128 M122 96 Q156 88 170 62" stroke="#e8d8f2" stroke-width="11" fill="none" stroke-linecap="round"/>
    <line x1="170" y1="62" x2="190" y2="30" stroke="#dfe8ff" stroke-width="5" stroke-linecap="round"/>
    <circle cx="100" cy="86" r="7" fill="${c}"/>`,
  leviathan: (c) => `
    <path d="M100 190 C40 190 18 140 30 96 C40 58 70 44 100 44 C130 44 160 58 170 96 C182 140 160 190 100 190Z" fill="#0e4a56"/>
    <path d="M100 44 C84 22 62 14 44 24 C62 30 70 44 72 58Z M100 44 C116 22 138 14 156 24 C138 30 130 44 128 58Z" fill="${c}" opacity=".8"/>
    <path d="M52 128 Q100 108 148 128 Q138 168 100 170 Q62 168 52 128Z" fill="#06222b"/>
    <path d="M60 126 l8 18 8-16 8 18 8-16 8 18 8-16 8 18 8-16 8 14" stroke="#e8f4ff" stroke-width="5" fill="none" stroke-linejoin="round"/>
    <circle cx="70" cy="82" r="9" fill="#ffe9bb"/><circle cx="130" cy="82" r="9" fill="#ffe9bb"/>
    <circle cx="70" cy="82" r="4" fill="#06222b"/><circle cx="130" cy="82" r="4" fill="#06222b"/>
    <path d="M30 130 Q2 150 8 182 M170 130 Q198 150 192 182" stroke="#0e4a56" stroke-width="18" fill="none" stroke-linecap="round"/>
    <path d="M84 40 q16-18 32 0" stroke="${c}" stroke-width="6" fill="none"/>`,
};

export function foeSvg(shape, hue, size = 200) {
  const body = (BODIES[shape] || BODIES.moth)(hue);
  return `<svg width="${size}" height="${size}" viewBox="0 0 200 200" role="img" aria-label="${shape}">
    <ellipse cx="100" cy="190" rx="62" ry="9" fill="rgba(0,0,0,.45)"/>${body}</svg>`;
}
