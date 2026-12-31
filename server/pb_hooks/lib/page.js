// The look of the pages the server makes itself (invitation, password,
// requests): the red header with the logo and the colours of the app. The
// setup page has the same in setup/. Loaded with require().

const LOGO =
  `<svg class="logo" aria-hidden="true" viewBox="57 16 1140 1140"><defs><linearGradient id="sv-a" gradientUnits="userSpaceOnUse" x1="330" y1="500" x2="200" y2="670"><stop offset="0" stop-color="#FCE9B0"/><stop offset=".45" stop-color="#FAC92F"/><stop offset="1" stop-color="#F6B50A"/></linearGradient><linearGradient id="sv-b" gradientUnits="userSpaceOnUse" x1="610" y1="290" x2="520" y2="800"><stop offset="0" stop-color="#FDE7A0"/><stop offset=".3" stop-color="#FBCB2C"/><stop offset="1" stop-color="#F9C314"/></linearGradient><linearGradient id="sv-c" gradientUnits="userSpaceOnUse" x1="910" y1="510" x2="860" y2="800"><stop offset="0" stop-color="#FDEAB0"/><stop offset=".4" stop-color="#FACA35"/><stop offset="1" stop-color="#F8BE14"/></linearGradient><linearGradient id="sv-r" gradientUnits="userSpaceOnUse" x1="700" y1="240" x2="860" y2="850"><stop offset="0" stop-color="#B9152A"/><stop offset="1" stop-color="#CC1226"/></linearGradient></defs><path fill="#D98C06" d="M243 661L289 659L449 936Z"/><path fill="#B51226" d="M354 484L474 610L488 760L449 936Z"/><path fill="url(#sv-a)" d="M73 659C150 650 178 622 214 592L354 484L289 661Z"/><path fill="#F2AB0A" d="M354 484L449 936L288 661Z"/><path fill="url(#sv-r)" d="M706 236L818 595L880 852L655 632Z"/><path fill="url(#sv-b)" d="M706 236L516 382Q499 396 497 418L474 610L449 936L522 712Z"/><path fill="#F3AD0C" d="M706 236L642 762Q640 776 628 785L449 936L522 712Z"/><path fill="#B51226" d="M925 660L1021 664L880 852Z"/><path fill="#EFA90D" d="M941 488L1068 613C1096 641 1130 648 1181 658L929 661Z"/><path fill="url(#sv-c)" d="M941 488L818 595L880 852L866 700Z"/><path fill="#F0A60A" d="M941 488L932 646L880 852L866 700Z"/></svg>`;

const STYLE =
  `:root{color-scheme:light dark;--bg:#faf7ef;--card:#fffdf9;--text:#241d14;--muted:#665e54;--line:#8a8074;--accent:#b62435;--on-accent:#fff;--error:#b3261e}` +
  `@media(prefers-color-scheme:dark){:root{--bg:#191817;--card:#272422;--text:#f5efe6;--muted:#bdb3a8;--line:#8e8379;--accent:#ff8894;--on-accent:#241d14;--error:#ffa59b}}` +
  `*{box-sizing:border-box}` +
  `body{margin:0;background:var(--bg);color:var(--text);font:1rem/1.5 system-ui,sans-serif}` +
  `.top{background:#b62435;color:#fff}` +
  `.top p{display:flex;align-items:center;gap:.6rem;max-width:34rem;margin:0 auto;padding:.5rem 1rem;` +
  `font-size:1.2rem;font-weight:800;font-style:italic}` +
  `.logo{width:2.4rem;height:2.4rem;flex:none;box-sizing:border-box;padding:.12rem;border-radius:22%;background:#F3E8D6}` +
  `main{max-width:34rem;margin:0 auto;padding:1rem 1rem 3rem}` +
  `h1{font-size:1.5rem;line-height:1.25}` +
  `a{color:var(--accent)}` +
  `button,.button{display:inline-block;min-height:3rem;padding:.7rem 1.25rem;background:var(--accent);` +
  `color:var(--on-accent);border:1px solid var(--accent);border-radius:.5rem;font:inherit;font-weight:700;` +
  `text-decoration:none;cursor:pointer}` +
  `.start{background:#e8b83d;border-color:#e8b83d;color:#241d14}` +
  `.secondary,button.decline{background:transparent;color:var(--accent)}` +
  `label{display:block;margin:0 0 1rem}` +
  `input,textarea{display:block;width:100%;min-height:3rem;font:inherit;color:inherit;padding:.5rem .75rem;` +
  `background:var(--card);border:1px solid var(--line);border-radius:.5rem}` +
  `:focus-visible{outline:3px solid var(--accent);outline-offset:2px}` +
  `dt{color:var(--muted)}dd{margin:0 0 .75rem;white-space:pre-wrap}` +
  `.terms{max-height:60vh;overflow:auto;margin:0 0 1rem;padding:0 1rem;background:var(--card);border:1px solid var(--line);border-radius:.5rem;overflow-wrap:anywhere}` +
  `.terms h2{font-size:1.1rem}` +
  `.check{display:flex;gap:.75rem;align-items:flex-start}.check input{flex:none;width:1.5rem;min-height:1.5rem;height:1.5rem;margin:0;accent-color:var(--accent)}` +
  `.error{color:var(--error)}.hint{color:var(--muted)}`;

/// A whole page; `title` and `body` are HTML already, `lang` may be "".
function frame(lang, title, body) {
  return (
    `<!doctype html><html${lang ? ` lang="${lang}"` : ""}><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width, initial-scale=1">` +
    `<meta name="robots" content="noindex"><meta name="theme-color" content="#b62435">` +
    `<title>${title}</title><style>${STYLE}</style></head>` +
    `<body><div class="top"><p>${LOGO}Songvelope</p></div><main>${body}</main></body></html>`
  );
}

module.exports = { frame };
