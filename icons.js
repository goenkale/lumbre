/* Pictogramas vectoriales originales. */
'use strict';
const pictogram = (() => {
  const carved = {
    logo: '<path fill="#f3a342" d="M33 1c1 16-14 17-11 34l-8-10C-2 47 20 57 29 56c-11-8 3-14 5-23 8 12 13 14 2 23 19-1 25-20 13-38l-4 12C45 17 39 7 33 1Z"/><path fill="#ffcd69" d="m6 55 3-5 48 16-3 5zM58 50l-17 6 8 3 12-4zM7 66l16-6 8 3-21 8z"/>',
    f: '<path fill="#fff1d2" stroke="#57301e" stroke-width="1.5" d="m15 19-8 8c-6-3-7 6-2 6 0 6 9 5 7-1l9-8Z"/><path fill="#c14e30" stroke="#662b1f" stroke-width="1.2" d="M12 19C13 13 20 3 28 3c7 0 12 7 10 14-1 6-8 10-14 11-2 1-3 3-6 2-5-1-10-7-6-11Z"/><path fill="#e4774a" d="M14 19q8-15 17-14l5 8-5 6-14 4Z"/><path fill="#ffb57d" d="M12 18q3 7 11 10l-3 2q-7-2-9-9ZM25 5q-5 1-8 7l4 4 5-2Z"/><ellipse cx="30" cy="12" rx="8" ry="9" fill="#ffcc91" transform="rotate(-34 30 12)"/><ellipse cx="30" cy="12" rx="6.3" ry="7.5" fill="#be4c31" transform="rotate(-34 30 12)"/><ellipse cx="30" cy="12" rx="2.8" ry="3.3" fill="#ffebba"/>',
    w:'<g stroke="#58301f" stroke-width="1.35" stroke-linejoin="round"><path fill="#ac6037" d="M3 23 24 6l12 9L11 34Z"/><path fill="#a96138" d="M13 28 32 14q7 0 7 8L20 37Z"/><path fill="#df9556" d="M8 16 26 2q7-1 8 8L16 25Z"/><g fill="#f6c580" transform="rotate(-25 20 20)"><ellipse cx="3" cy="23" rx="5.3" ry="6.4"/><ellipse cx="11" cy="31" rx="5.4" ry="6.8"/><ellipse cx="12" cy="16.5" rx="5.3" ry="6.6"/></g></g><path fill="none" stroke="#884428" stroke-width="1.7" d="m20 13 8-6M6 27l2 3m7 1 3 3M10 19l3 3"/><path fill="none" stroke="#ffbf71" stroke-width="1.6" d="m19 18 10-8m-8 19 13-10"/>',
    s:'<path fill="#607d88" stroke="#243842" stroke-width="1.6" d="M6 30 9 15 23 2l9 5 5 18-7 10-17 2Z"/><path fill="#bacfd4" d="m7 29 3-14L23 3l-5 16Z"/><path fill="#e0e6dc" d="m18 19 7-15 6 4Z"/><path fill="#90aab4" d="M11 28 31 9l-4 14-12 11Z"/><path fill="#445f70" d="m33 13-6 11-14 12 17-2 6-9Z"/><path fill="#91a2a3" d="m29 28 6-8-3 9-8 4Z"/>',
    h:'<path fill="#c74b3c" stroke="#622e28" stroke-width="1.4" d="M20 36C16 32 1 21 2 12 3 4 13 0 20 9 27-1 38 5 38 13q0 8-18 23Z"/><path fill="#ee7660" d="M4 13C6 3 15 4 20 11c5-7 12-8 16 0l-3 6-14 10L7 20Z"/><path fill="#ffae7a" d="M6 14q1-8 9-6l-5 3Z"/><path fill="#ac3c30" d="m20 34 1-5 14-13-5 9Z"/>',
    shield:'<path d="M20 3 35 9q1 19-15 28Q4 28 5 9Z" fill="#72939a" stroke="#193939" stroke-width="1.5"/><path d="M20 6 32 11q0 15-12 23Q8 26 8 11Z" fill="#b9d8d1"/><path d="m20 9 9 4q-1 11-9 17Z" fill="#436271"/>'
  };
  const lines = {
    tracks:'<g fill="currentColor" stroke="none"><path d="M5 2c-2 .2-3 3-2 6l1 3 5-1C10 6 9 2 5 2Zm-.5 11c0 5 5.5 4 5-.9Z"/><path d="M18 7c2 0 3.8 3 3 6l-1 3-5-.8C13.5 11 14.5 7 18 7Zm1.5 11c0 5-5.8 5-5.2-.8Z"/></g>',
    clear:'<path d="M6 5h14M4 10h10M2 15h8m5-2 6 6m-6 0 6-6"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    book:'<path d="M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15"/>',
    close:'<path d="m5 5 14 14M19 5 5 19"/>',
    sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
    mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
    sun:'<circle cx="12" cy="12" r="4.3" fill="currentColor"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    moon:'<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z" fill="currentColor" stroke="none"/><path d="M17 3v6m-3-3h6"/>',
    rain:'<path d="M5 14Q-1 9 6 7c1-7 12-6 12 0q8 2 2 7M7 17l-2 4m8-4-2 4m8-4-2 4"/>',
    wind:'<path d="M2 8h12a3 3 0 1 0-3-3M1 12h18a3 3 0 0 0 0-6M4 16h10a3 3 0 1 1-3 3"/>',
    snow:'<path d="M12 1v22M2 6l20 12M2 18 22 6M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4m15 9-4 1 1 4M3 14l4 1-1 4m15-9-4-1 1-4"/>',
    fog:'<path d="M5 5h14M1 10h13m4 0h4M3 15h4m4 0h11M5 20h15"/>',
    mountain:'<path d="M1 20 10 4l9 16ZM14 10l2-4 7 14h-4M6 11l2 1 2-2 2 2 2-1"/>',
    fire:'<path fill="currentColor" stroke="none" d="M12 1C13 6 6 7 8 14l-3-4c-4 9 3 13 6 13-3-4 1-5 2-10 0 3 6 6 1 10 5 0 9-7 5-15l-2 4C17 6 14 3 12 1Z"/>',
    compass:'<circle cx="12" cy="12" r="9"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M16.5 7.5l-3 6-6 3 3-6z"/><path d="m16 8-5 3 2 2z" fill="currentColor"/>',
    clan:'<circle cx="12" cy="7" r="3.5"/><path d="M5.5 20v-1a6.5 6.5 0 0 1 13 0v1Zm-1-5Q1 15 1 19m18.5-4q3.5 0 3.5 4M5 6q-5 3 0 6m14-6q5 3 0 6"/>',
    claw:'<path fill="currentColor" stroke="none" d="M1 20Q5 7 13 2l-4 8 1 1zm6 2Q12 7 19 3l-4 8 1 1zm7 0q4-12 10-16l-3 7 1 1Z"/>',
    check:'<path stroke-width="2.6" d="m4 12 5 5L20 6"/>',
    plus:'<path d="M12 4v16M4 12h16"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>',
    back:'<path d="m15 5-7 7 7 7"/>',
    arrow:'<path d="M2 12h19M14 5l7 7-7 7"/>',
    undo:'<path d="M3 4v7h7m-7 0a9 9 0 1 1 2 7"/>',
    info:'<path stroke-width="2.5" d="M12 11v7m0-12v.25"/>',
    tent:'<path d="m10 2 12 18H2L14 2M8 20l4-7 4 7"/>',
    diary:'<path d="M5 3h15v18H5zM3 7h3m-3 5h3m-3 5h3m4-9h6m-6 4h6"/>',
    die:'<rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3.2" d="M8 8h.1m3.9 4h.1m3.9 4h.1"/>',
    paw:'<g fill="currentColor" stroke="none"><ellipse cx="4" cy="10" rx="2.5" ry="3.3"/><ellipse cx="9" cy="6" rx="2.3" ry="3.3"/><ellipse cx="15" cy="6" rx="2.3" ry="3.3"/><ellipse cx="20" cy="10" rx="2.5" ry="3.3"/><path d="M5 18q7-15 14 0c2 6-4 3-7 3s-9 3-7-3Z"/></g>'
  };
  return (key,cls='') => {
    const attrs=carved[key]?'viewBox="0 0 '+(key==='logo'?'64 72':'40 40')+'"':
      'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
    return `<svg aria-hidden="true" class="icon i-${key} ${cls}" ${attrs}>${carved[key]||lines[key]||''}</svg>`;
  };
})();
