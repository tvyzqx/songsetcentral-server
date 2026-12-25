// The look of the pages the server makes itself (invitation, password,
// requests): the red header with the logo and the colours of the app. The
// setup page has the same in setup/. Loaded with require().

const LOGO =
  `<svg class="logo" aria-hidden="true" viewBox="195 174 860 860"><path fill="#FCF7EC" d="M458 257C464 205 515 167 575 177L955 258C1005 269 1037 320 1029 378L926 880C917 918 885 950 845 955L926 460C934 400 895 343 838 332Z"/><path fill="#F0B93B" d="M425 283L825 360C870 369 902 410 894 462L810 970C803 1010 770 1036 730 1032L290 989C245 983 213 945 220 897L329 351C338 308 380 277 425 283Z"/><path fill="#2A1D12" d="M504 514C505 505 511 499 520 497L773 428C786 425 796 434 794 446L760 752C752 808 712 847 661 847C615 847 583 815 583 775C583 728 625 689 677 689C695 689 710 693 723 701L739 537L536 591L506 803C497 862 452 902 400 902C355 902 325 872 325 830C325 780 368 740 418 740C437 740 454 745 468 754Z"/></svg>`;

const STYLE =
  `:root{color-scheme:light dark;--bg:#faf7ef;--card:#fffdf9;--text:#241d14;--muted:#665e54;--line:#8a8074;--accent:#b62435;--on-accent:#fff;--error:#b3261e}` +
  `@media(prefers-color-scheme:dark){:root{--bg:#191817;--card:#272422;--text:#f5efe6;--muted:#bdb3a8;--line:#8e8379;--accent:#ff8894;--on-accent:#241d14;--error:#ffa59b}}` +
  `*{box-sizing:border-box}` +
  `body{margin:0;background:var(--bg);color:var(--text);font:1rem/1.5 system-ui,sans-serif}` +
  `.top{background:#b62435;color:#fff}` +
  `.top p{display:flex;align-items:center;gap:.6rem;max-width:34rem;margin:0 auto;padding:.5rem 1rem;` +
  `font-size:1.2rem;font-weight:800;font-style:italic}` +
  `.logo{width:2.4rem;height:2.4rem;flex:none}` +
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
  `.error{color:var(--error)}.hint{color:var(--muted)}`;

/// A whole page; `title` and `body` are HTML already, `lang` may be "".
function frame(lang, title, body) {
  return (
    `<!doctype html><html${lang ? ` lang="${lang}"` : ""}><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width, initial-scale=1">` +
    `<meta name="robots" content="noindex"><meta name="theme-color" content="#b62435">` +
    `<title>${title}</title><style>${STYLE}</style></head>` +
    `<body><div class="top"><p>${LOGO}SONGSET CENTRAL</p></div><main>${body}</main></body></html>`
  );
}

module.exports = { frame };
