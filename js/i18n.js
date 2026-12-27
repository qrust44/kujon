// Jazyk aplikace. Čeština je v kódu, angličtina v en.js pod českým zněním. Co chybí, zůstane česky a najde to tools/test.mjs.
import EN from './en.js';
const HEAD = 'Kujon tě naučí na zkoušku z tvých vlastních poznámek. Bez účtu a zdarma. Bez tvého svolení se nic nikam neposílá.';
let lang = globalThis.kujonLang?.() || 'cs'; const subs = [];
export const getLang = () => lang;
export const chosen = () => { try { return !!localStorage.getItem('kujon.jazyk'); } catch { return false; } };
export const tr = (k, ...a) => { const s = lang === 'en' ? EN[k] ?? k : k; return a.length ? s.replace(/\{(\d)\}/g, (_, i) => a[i]) : s; };
// Seznam nebo tabulka textů, která se při změně jazyka sama přepíše.
export const live = f => { const o = f(); subs.push(() => Object.assign(o, f())); return o; };
const meta = () => { if (globalThis.document) { document.documentElement.lang = lang; document.querySelector('meta[name="description"]')?.setAttribute('content', tr(HEAD)); } };
export function setLang(v) { lang = v; globalThis.kujonLang?.(v); subs.forEach(f => f()); meta(); }
meta();
