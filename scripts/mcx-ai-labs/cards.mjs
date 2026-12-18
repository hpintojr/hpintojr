// Shared Lab 07 poster design. Keep the full accessible titles in labs.json.
const glyphs = {
  slide: 'M-35 -26H35V20H-35Z M0 20V34 M-18 34H18 M-21 6L-6 -9L4 1L15 -10L25 0',
  play: 'M-20 -30L29 0L-20 30Z',
  stack: 'M-33 -16L0 -33L33 -16L0 1Z M-33 0L0 17L33 0 M-33 16L0 33L33 16',
  chart: 'M-30 29V8 M-10 29V-10 M10 29V-28 M30 29V-2',
  trend: 'M-32 24L-8 -2L6 12L32 -23 M10 -23H32V-1',
  table: 'M-32 -29H32V29H-32Z M-32 -10H32 M-32 10H32 M-7 -10V29',
  search: 'M13 13L33 33 M-7 -32A25 25 0 1 0 -6.99 -32Z',
  chat: 'M-32 -25H32V16H0L-19 32V16H-32Z M-16 -5H16',
  person: 'M-27 29C-27 1 27 1 27 29 M0 -33A14 14 0 1 0 .01 -33Z',
  sound: 'M-32 -5V5 M-16 -18V18 M0 -33V33 M16 -22V22 M32 -7V7',
  mic: 'M-13 -20A13 13 0 0 1 13 -20V0A13 13 0 0 1 -13 0Z M-26 0A26 26 0 0 0 26 0 M0 26V35',
  shield: 'M0 -34L30 -23V-3Q30 20 0 34Q-30 20 -30 -3V-23Z M-13 -3L-3 8L14 -10',
  lock: 'M-26 -4H26V30H-26Z M-16 -4V-17A16 16 0 0 1 16 -17V-4 M0 9V16',
  check: 'M-28 0L-7 21L29 -20',
  lines: 'M-27 -22H27 M-27 0H27 M-27 22H8',
  code: 'M-20 -18L-36 0L-20 18 M20 -18L36 0L20 18 M8 -29L-8 29',
  book: 'M0 -20Q-13 -33 -34 -26V24Q-13 18 0 30Q13 18 34 24V-26Q13 -33 0 -20V30',
  agent: 'M-31 -19H31V25H-31Z M0 -19V-33 M-12 -2V5 M12 -2V5',
  target: 'M0 -33A33 33 0 1 0 .01 -33Z M0 -15A15 15 0 1 0 .01 -15Z',
  film: 'M-34 -26H34V26H-34Z M-17 -26V26 M17 -26V26 M-34 0H-17 M17 0H34',
  clock: 'M0 -32A32 32 0 1 0 .01 -32Z M0 -18V2L16 12',
  cube: 'M0 -34L30 -17V17L0 34L-30 17V-17Z M-30 -17L0 0L30 -17 M0 0V34',
};

// Headline lines, gold subtitle, and the three connected symbols.
const captions = {
  '01': ['Storytelling', '& Slide Decks', 'Presenting with AI', 'slide', 'stack', 'play'],
  '02': ['Data & Financial', 'Analysis', 'Dashboards with AI', 'table', 'chart', 'trend'],
  '03': ['Synthetic', 'Research', 'CX Discovery', 'search', 'person', 'chat'],
  '04': ['AI-Powered', 'Marketing', 'Campaigns, Voice & Video', 'mic', 'sound', 'play'],
  '05': ['AI Governance', '& Safety', 'Quality and Oversight', 'shield', 'lock', 'check'],
  '06': ['Answer Engine', 'Optimization', 'AI Search Visibility', 'search', 'lines', 'trend'],
  '08': ['Turn Data Into', 'Decisions', 'Google Scripts', 'table', 'code', 'chart'],
  '09': ['Training', 'AI Agents', 'From Expertise to Action', 'book', 'agent', 'check'],
  '10': ['AI Agents', 'for Sales', 'Go-to-Market', 'target', 'chat', 'trend'],
  '11': ['Turn Your Vision', 'Into Video', 'Video Creation with AI', 'film', 'sound', 'play'],
  '12': ['Build a Working', 'Prototype', 'In 90 Minutes', 'clock', 'code', 'cube'],
};

function icon(symbol, x, y, color = '#142634') {
  if (!glyphs[symbol]) throw Error('Unknown poster symbol '+symbol);
  return `<path transform="translate(${x} ${y})" d="${glyphs[symbol]}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
}

export function renderPoster({number, title}, escape) {
  const [first, second, subtitle, ...symbols] = captions[number];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960" viewBox="0 0 960 960" role="img" aria-label="Lab ${number} · ${escape(title)} · HamiltonPinto.com">
<defs>
<linearGradient id="bg" x2="1" y2="1"><stop stop-color="#05070b"/><stop offset=".55" stop-color="#101726"/><stop offset="1" stop-color="#391420"/></linearGradient>
<linearGradient id="gold"><stop stop-color="#ffdf50"/><stop offset="1" stop-color="#ff9100"/></linearGradient>
<pattern id="dots" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="2" fill="#eef1f6" opacity=".2"/></pattern>
</defs>
<rect width="960" height="960" fill="url(#bg)"/>
<rect x="470" width="490" height="410" fill="url(#dots)"/>
<g font-family="Arial, sans-serif" font-weight="bold">
<text x="66" y="96" fill="#ffcd00" font-size="34" letter-spacing="5">AI LAB</text>
<text x="46" y="356" font-size="312" letter-spacing="-20" fill="url(#gold)">${number}</text>
<g fill="none" stroke="#f5c400" stroke-width="7"><path d="M551 265H685Q720 265 720 230V160Q720 120 761 120H823M720 220V320Q720 361 761 361H823"/></g>
<rect x="491" y="205" width="120" height="120" rx="26" fill="#448dc8"/>
${icon(symbols[0],551,265,"#fff")}
<rect x="772" y="62" width="116" height="116" rx="24" fill="#f5c400"/>
${icon(symbols[1],830,120)}
<rect x="772" y="303" width="116" height="116" rx="58" fill="#85dbbd"/>
${icon(symbols[2],830,361)}
<text x="65" y="506" font-size="78" fill="#fff" letter-spacing="-3">${escape(first)}</text>
<text x="62" y="609" font-size="88" fill="#fff" letter-spacing="-4">${escape(second)}</text>
<text x="66" y="699" font-size="50" fill="#ffcd00">${escape(subtitle)}</text>
<path d="M66 767H894" stroke="#ffffff" opacity=".32" stroke-width="2"/>
<text x="66" y="855" font-size="45" fill="#eef1f6">HamiltonPinto.com</text>
</g>
<path fill="#429fdb" d="M0 915H165V960H0Z"/><path fill="#f5c400" d="M165 915H335V960H165Z"/><path fill="#c3dfc2" d="M335 915H510V960H335Z"/><path fill="#35458c" d="M510 915H790V960H510Z"/><path fill="#ff7900" d="M790 915H960V960H790Z"/>
</svg>\n`;
}
