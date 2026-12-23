/* Úvodní animace: kápne inkoust, z kaňky ožije Kujon, spadnou mu brýle a aplikace se otevře průletem skrz ně.
   Obyčejný skript hned na začátku stránky, aby byl vidět dřív než cokoli jiného. Přehrát znovu: kujonIntro(true). */
(() => {
  // Vzhled musí platit dřív, než se cokoli vykreslí.
  window.kujonLook = v => {
    try { if (v) localStorage.setItem('kujon.vzhled', v); else v = localStorage.getItem('kujon.vzhled'); } catch { }
    if (v === 'light' || v === 'dark') document.documentElement.dataset.theme = v; else if (!window.claude || v === 'auto') delete document.documentElement.dataset.theme;
    const d = v === 'dark' || v !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches, m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = d ? '#24104F' : '#F7A9BC';
  };
  kujonLook();
  // Jazyk taky. Bez výběru rozhodne prohlížeč: čeština a slovenština dostanou češtinu, ostatní angličtinu.
  window.kujonLang = v => {
    try { if (v) localStorage.setItem('kujon.jazyk', v); else v = localStorage.getItem('kujon.jazyk'); } catch { }
    if (v !== 'cs' && v !== 'en') v = (navigator.languages || [navigator.language || 'en']).some(l => /^(cs|sk)\b/i.test(l)) ? 'cs' : 'en';
    return document.documentElement.lang = v;
  };
  kujonLang();
  const BODY = 'M98 22c17-6 27 8 43 10 19 3 34-5 45 9 10 13-1 26 5 41 6 16 22 23 18 41-4 19-24 17-34 31-8 12-3 29-19 35-15 6-25-9-41-9-17 0-27 14-43 7-15-7-10-24-20-36C41 138 21 137 17 118c-4-18 13-26 19-42 5-14-3-29 8-39 13-12 36-4 54-15z';
  const SPOTS = [[220, 47, 9], [235, 70, 5], [-1, 170, 9], [8, 42, 6], [-10, 62, 3.5]], FLY = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283 + (i % 3) * .13, d = 135 + i * 53 % 85; return [Math.cos(a) * d, Math.sin(a) * d * .85, 3 + i * 7 % 6]; });
  const HOLD = 3050, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.kujonIntro = force => {
    try { if (!force && sessionStorage.getItem('kujon.intro')) return; sessionStorage.setItem('kujon.intro', '1'); } catch { }
    document.getElementById('splash')?.remove();
    const el = document.createElement('div'); el.id = 'splash'; el.setAttribute('aria-hidden', 'true');
    const eye = x => `<g class="i-eye"><circle cx="${x}" cy="100" r="11" fill="var(--pup)"/><circle cx="${x + 4}" cy="96" r="3.5" fill="var(--lens)"/></g>`;
    el.innerHTML = `<div class="i-stage"><svg viewBox="-22 0 264 226">
<g fill="var(--blot)"><path class="i-drop" d="M113 84c10 17 17 25 17 36a17 17 0 0 1-34 0c0-11 7-19 17-36z"/>${FLY.map(([x, y, r]) => `<circle class="i-fly" cx="113" cy="112" r="${r}" style="--x:${x.toFixed(0)}px;--y:${y.toFixed(0)}px"/>`).join('')}${SPOTS.map(([x, y, r], i) => `<circle class="i-spot" cx="${x}" cy="${y}" r="${r}" style="--x:${113 - x}px;--y:${112 - y}px;--d:${i * .025}s"/>`).join('')}</g>
<ellipse class="i-ring" cx="113" cy="112" rx="96" ry="84" fill="none" stroke="var(--blot)" stroke-width="5"/>
<g class="i-nod"><path class="i-body" d="${BODY}" fill="var(--blot)"/><path class="i-shine" d="M52 66c3-13 12-20 25-22" fill="none" stroke="var(--lens)" stroke-width="6" stroke-linecap="round" pathLength="1"/>
<path class="i-mouth" d="M98 143q15 17 30 0" fill="none" stroke="var(--lens)" stroke-width="6" stroke-linecap="round" pathLength="1"/>
<g class="i-glass"><g stroke="var(--hi)" stroke-width="8"><circle cx="80" cy="100" r="29" fill="var(--lens)"/><circle cx="146" cy="100" r="29" fill="var(--lens)"/><path d="M109 95q4-6 8 0" fill="none"/></g>${eye(80)}${eye(146)}<g fill="var(--blot)"><rect class="i-lid" x="54" y="74" width="52" height="52" rx="26"/><rect class="i-lid" x="120" y="74" width="52" height="52" rx="26"/></g><path class="i-glint" d="M64 112l24-28M130 112l24-28" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g></g></svg>
<div class="i-word"><svg viewBox="0 0 260 30" preserveAspectRatio="none"><path d="M8 19C58 8 92 12 128 15s78 3 124-5" fill="none" stroke="var(--hi)" stroke-width="15" stroke-linecap="round" pathLength="1"/></svg>${[...'kujon'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</div><p>${kujonLang() === 'en' ? 'Exam? You’ve got this.' : 'Zkouška? Dáš to.'}</p></div>`;
    document.body.append(el);
    const fit = () => el.style.setProperty('--k', Math.min(innerWidth / 400, innerHeight / 600, 1.45)); fit(); addEventListener('resize', fit);
    let t = 0, gone = false; const kill = () => { removeEventListener('resize', fit); el.remove(); };
    const out = () => {
      if (gone) return; gone = true; clearTimeout(t); el.onclick = null;
      // Střed pravého skla a jeho poloměr na obrazovce: odtud se otevře díra i přiblížení.
      const c = el.querySelectorAll('.i-glass circle')[1].getBoundingClientRect(), st = el.querySelector('.i-stage').getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height / 2, r = c.width / 2 * .87, k = +getComputedStyle(el).getPropertyValue('--k') || 1;
      if (still || !(r > 4) || !window.CSS?.registerProperty) { el.classList.add('fade'); return setTimeout(kill, 350); }
      const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40;
      for (const [n, v] of Object.entries({ '--cx': x + 'px', '--cy': y + 'px', '--r0': r + 'px', '--r1': far + 'px', '--s': k * far / r, '--ox': (x - st.left) / k + 'px', '--oy': (y - st.top) / k + 'px' })) el.style.setProperty(n, v);
      el.classList.add('out'); setTimeout(kill, 900);
    };
    const end = (n = 0) => document.querySelector('#top')?.childElementCount || n > 40 ? out() : setTimeout(end, 100, n + 1);
    let on = false; const go = () => { if (on) return; on = true; el.classList.add(still ? 'still' : 'go'); t = setTimeout(end, still ? 900 : HOLD); };
    el.onclick = () => end();
    // Začne, až když je opravdu vidět: písmo načtené a první snímek na obrazovce.
    (document.fonts?.load ? document.fonts.load('1em "Kujon Display"') : Promise.resolve()).then(() => requestAnimationFrame(() => requestAnimationFrame(go)), go); setTimeout(go, 900);
  };
  window.kujonIntro();
})();
