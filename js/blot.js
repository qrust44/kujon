// Kaňka v brýlích: logo i maskot. mood: 'cte' (kouká dolů), 'rad' (zavřené šťastné oči), 'kouka'
export const BODY = 'M98 22c17-6 27 8 43 10 19 3 34-5 45 9 10 13-1 26 5 41 6 16 22 23 18 41-4 19-24 17-34 31-8 12-3 29-19 35-15 6-25-9-41-9-17 0-27 14-43 7-15-7-10-24-20-36C41 138 21 137 17 118c-4-18 13-26 19-42 5-14-3-29 8-39 13-12 36-4 54-15z';
export function blot(mood = 'kouka', splat = true) {
  const eye = x => mood === 'rad'
    ? `<path d="M${x - 14} 106q14-17 28 0" fill="none" stroke="var(--pup)" stroke-width="7" stroke-linecap="round"/>`
    : `<circle cx="${x + (mood === 'cte' ? 0 : 5)}" cy="${mood === 'cte' ? 111 : 100}" r="11" fill="var(--pup)"/><circle cx="${x + (mood === 'cte' ? 4 : 9)}" cy="${mood === 'cte' ? 107 : 96}" r="3.5" fill="var(--lens)"/><rect class="lid" x="${x - 26}" y="74" width="52" height="52" rx="26" fill="var(--blot)"/>`;
  return `<svg class="blot" viewBox="${splat ? '-22 0 264 226' : '10 14 206 188'}" aria-hidden="true">
${splat ? '<g fill="var(--blot)"><path d="M212 40c8-5 17 1 16 9s-10 12-16 7-7-12 0-16z"/><circle cx="235" cy="70" r="5"/><path d="M-8 162c6-6 17-3 17 6s-10 12-16 7-6-9-1-13z"/><circle cx="8" cy="42" r="6"/><circle cx="-10" cy="62" r="3.5"/></g>' : ''}
<path d="${BODY}" fill="var(--blot)"/>
<path d="M52 66c3-13 12-20 25-22" fill="none" stroke="var(--lens)" stroke-width="6" stroke-linecap="round" opacity=".85"/>
<g stroke="var(--hi)" stroke-width="8"><circle cx="80" cy="100" r="29" fill="var(--lens)"/><circle cx="146" cy="100" r="29" fill="var(--lens)"/><path d="M109 95q4-6 8 0" fill="none"/></g>
${eye(80)}${eye(146)}
<path d="${mood === 'rad' ? 'M98 143q15 17 30 0' : 'M103 146q10 7 21 0'}" fill="none" stroke="var(--lens)" stroke-width="6" stroke-linecap="round"/>
${splat && mood === 'cte' ? '<path d="M113 188Q75 166 24 176v44q50-9 89 6 39-15 89-6v-44q-51-10-89 12z" fill="var(--paper)" stroke="var(--ink)" stroke-width="5" stroke-linejoin="round"/><path d="M113 188v38M42 189q30-3 54 7M42 202q30-3 54 7M184 189q-30-3-54 7M184 202q-30-3-54 7" fill="none" stroke="var(--ink)" stroke-width="3.5" stroke-linecap="round"/>' : ''}
</svg>`;
}
