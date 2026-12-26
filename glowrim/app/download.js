const GH = 'https://github.com/vishnevskyoleg/glowrim', P = navigator.userAgentData?.platform || navigator.platform || '';
const F = matchMedia('(hover: none) and (pointer: coarse)').matches ? '' : /mac/i.test(P) && navigator.maxTouchPoints < 2 ? '/releases/latest/download/Glowrim.dmg' : /win/i.test(P) ? '/releases/download/windows-latest/Glowrim-Setup.exe' : '';
const direct = () => { if (F) for (const a of document.querySelectorAll(`a[href="${GH}"]:not([data-share]):not([data-open])`)) a.href = GH + F; };
direct(); new MutationObserver(direct).observe(document.querySelector('#bento'), { childList: true });
