const icons={
 up:'M6 18 18 6M7 6h11v11',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
 file:'M14 2H5v20h14V7l-5-5Z M14 2v6h5 M9 12h6m-6 4h4',
 pause:'M8 5v14m8-14v14',play:'M6 4v16l14-8Z',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
 left:'m14 6-6 6 6 6',right:'m10 6 6 6-6 6',
 copy:'M8 8h12v13H8ZM4 16V3h12',
 move:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3',
 tri:'m12 2 10 17H2ZM12 2l2 12 8 5m-20 0 12-5',
 reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
 orbit:'M21 12a9 9 0 1 1-9-9m9 9c0 5-18 5-18 0m9-9c-5 0-5 18 0 18s5-18 0-18M22 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 again:'M20 7v6h-6M4 17v-6h6M4 11a8 8 0 0 1 15-3l1 5M4 11v3a8 8 0 0 0 14 3',
 plane:'M12 2 9 11l-7 4v2l8-2v4l-2 2h8l-2-2v-4l8 2v-2l-7-4Z',
}
export const glyph=id=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="${id==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${id==='pause'?4:1.9}" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[id]}"/></svg>`
