// SAVE SYSTEM & INVENTORY SYSTEM (zustand + LocalStorage)
import { create } from 'zustand';
import { audio } from './engine/audio';
export const TITLE = "Afifah's Birthday Adventure";
export const TAGLINE = 'A Magical Journey to the Most Special Birthday!';
export const PREP = [['lilin', 'Lilin', 12], ['kado', 'Kado', 10], ['balon', 'Balon', 15], ['undangan', 'Undangan', 8], ['hias', 'Dekorasi', 10], ['bahan', 'Bahan kue', 8], ['tamu', 'Tamu', 14]] as const;
export const LEVELS = [
  { n: 'The Magical Beginning', w: 'Kerajaan Kue Ulang Tahun', d: 'Temukan 5 lilin pertama dan peta petualangan', badge: 'Penyelamat Lilin', c: '#ff8fb8' },
  { n: 'Enchanted Forest', w: 'Hutan Cupcake Ajaib', d: 'Cari kado tersembunyi dan bebaskan maskot pesta', badge: 'Sahabat Hutan', c: '#6fcf7c' },
  { n: 'Candy Kingdom', w: 'Kerajaan Permen & Sungai Cokelat', d: 'Kumpulkan bahan dan susun kue spesial', badge: 'Koki Kue', c: '#ff7a5c' },
  { n: 'The Mystery Castle', w: 'Kastil Lilin Ajaib', d: 'Pecahkan kode kado dan pintu rahasia', badge: 'Detektif Pesta', c: '#9a7bea' },
  { n: 'Cloud Adventure', w: 'Surga Balon', d: 'Selamatkan 10 balon di jembatan pelangi', badge: 'Penjaga Balon', c: '#4cb9f0' },
  { n: 'The Lost Gift Village', w: 'Desa Kotak Kado', d: 'Antar 8 undangan dan bantu warga desa', badge: 'Pengantar Undangan', c: '#ffb52e' },
  { n: 'The Final Boss', w: 'Menara Raja PR', d: 'Hadapi Raja PR dan rebut kembali semua hadiah', badge: 'Penakluk PR', c: '#5a66c9' },
  { n: "Afifah's Secret Birthday", w: 'Istana Perayaan Agung', d: 'Hias ruang pesta, lalu rayakan!', badge: 'Bintang Ulang Tahun', c: '#ff6fa5' },
];
export const ACH: Record<string, [string, string]> = {
  mulai: ['Langkah Pertama', 'Selesaikan level 1'], lilin: ['Kolektor Lilin', 'Kumpulkan 12 lilin'], kado: ['Pemburu Kado', 'Temukan 10 kado'], balon: ['Penyelamat Balon', 'Selamatkan 15 balon'], undangan: ['Tukang Pos Teladan', 'Antar 8 undangan'], koki: ['Koki Cilik', 'Susun kue spesial'], lompat: ['Injak Permen', 'Kalahkan 5 monster permen'], boss: ['PR Selesai!', 'Taklukkan Raja PR'], bintang: ['Langit Berbintang', 'Kumpulkan 24 bintang emas'], koin: ['Celengan Pesta', 'Kumpulkan total 300 koin'], mini: ['Jagoan Mini Game', 'Menang di 8 mini game'], sulit: ['Tantangan Sulit', 'Menang mini game tingkat Sulit'], gaya: ['Fashionista Pesta', 'Pakai kostum baru'], tamat: ['Selamat Ulang Tahun!', 'Tamatkan petualangan'], sempurna: ['Tanpa Luka', 'Selesaikan level tanpa kehilangan hati'],
};
export interface Save { unlocked: number; done: Record<number, { stars: number; score: number }>; coins: number; earned: number; gems: number; items: Record<string, 1>; opened: string[]; ach: string[]; costumes: string[]; costume: string; acc: string | null; dress: string | null; hijab: string | null; extraHeart: number; best: Record<string, number>; won: string[]; kills: number; finished: boolean; cake: { t: string[]; top: string }; run: { lv: number; cp: number[]; got: string[]; hearts: number; score: number } | null; set: { music: number; sfx: number; mute: boolean; q: 'auto' | 'hemat' | 'tinggi'; kiri: boolean } }
export const fresh = (): Save => ({ unlocked: 1, done: {}, coins: 0, earned: 0, gems: 0, items: {}, opened: [], ach: [], costumes: ['kebaya'], costume: 'kebaya', acc: null, dress: null, hijab: null, extraHeart: 0, best: {}, won: [], kills: 0, finished: false, cake: { t: ['#ffd9e6', '#8a5236', '#fff3d6'], top: '#ff6fa5' }, run: null, set: { music: .6, sfx: .8, mute: false, q: 'auto', kiri: false } });
export interface Quiz { q: string; a: string[]; ok: number }
export interface Cfg { nama: string; panggilan: string; umur: string; tanggal: string; dari: string; pesan: string; hadiah: string; kuis: Quiz[]; foto: { src: string; teks: string }[]; musik: string }
export const DEFCFG: Cfg = { nama: 'Afifah Khoirunnisa', panggilan: 'Afifah', umur: '', tanggal: '', dari: 'Kakakmu', pesan: 'Afifah, game ini Kakak buat khusus untukmu. Setiap lilin, balon, dan kado yang kamu temukan di sini adalah doa kecil dari Kakak. Terima kasih sudah menjadi adik yang hebat. Jangan pernah berhenti bermimpi, dan ingat: sejauh apa pun petualanganmu nanti, Kakak selalu ada di pihakmu.', hadiah: 'Satu Kupon Permintaan: boleh minta satu hal apa saja ke Kakak hari ini!', kuis: [], foto: [], musik: '' };
const LS = { get(k: string) { try { return localStorage.getItem(k); } catch { return null; } }, set(k: string, v: string) { try { localStorage.setItem(k, v); return true; } catch { return false; } } };
const KEY = 'aba-save-1', CK = 'aba-kakak-1';
const load = (): Save => { try { const r = LS.get(KEY); const s = r ? JSON.parse(r) : {}; const d = fresh(); return { ...d, ...s, set: { ...d.set, ...(s.set || {}) } }; } catch { return fresh(); } };
const b64 = { en: (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), de: (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))) };
export const clean = (x: any): Cfg => { const c = { ...DEFCFG }; if (x && typeof x === 'object') { for (const k of ['nama', 'panggilan', 'umur', 'tanggal', 'dari', 'pesan', 'hadiah', 'musik'] as const) if (typeof x[k] === 'string') c[k] = x[k]; if (Array.isArray(x.kuis)) c.kuis = x.kuis.filter((q: any) => q && typeof q.q === 'string' && Array.isArray(q.a) && q.a.length === 4).map((q: any) => ({ q: q.q, a: q.a.map(String), ok: Math.min(3, Math.max(0, +q.ok || 0)) })); if (Array.isArray(x.foto)) c.foto = x.foto.filter((f: any) => f && /^data:image\//.test(f.src)).map((f: any) => ({ src: f.src, teks: String(f.teks || '') })); if (c.musik && !/^data:audio\//.test(c.musik)) c.musik = ''; } if (!c.nama.trim()) c.nama = DEFCFG.nama; if (!c.panggilan.trim()) c.panggilan = DEFCFG.panggilan; return c; };
export const cfgLink = (c: Cfg) => location.href.split('#')[0] + '#k=' + b64.en(JSON.stringify({ ...c, foto: [], musik: '' }));
export async function loadCfg() { // prioritas: tautan dari kakak > setelan di perangkat ini > berkas kakak.json > bawaan
  const m = /^#k=(.+)/.exec(location.hash); if (m) try { const c = clean(JSON.parse(b64.de(m[1]))); LS.set(CK, JSON.stringify(c)); history.replaceState(null, '', location.pathname + location.search); return useG.setState({ cfg: c }); } catch { /* tautan rusak */ }
  const l = LS.get(CK); if (l) try { return useG.setState({ cfg: clean(JSON.parse(l)) }); } catch { /**/ }
  if (location.protocol.startsWith('http') && !(window as any).__noKakak) try { const r = await fetch('./kakak.json'); if (r.ok && /json/.test(r.headers.get('content-type') || '')) useG.setState({ cfg: clean(await r.json()) }); } catch { /**/ }
}
export const saveCfg = (c: Cfg) => { useG.setState({ cfg: c }); return LS.set(CK, JSON.stringify(c)); };
export const clearCfg = () => { try { localStorage.removeItem(CK); } catch { /**/ } useG.setState({ cfg: DEFCFG }); };

export interface Line { who: string; t: string; ex?: string; clip?: string; pitch?: number }
export type Screen = 'splash' | 'menu' | 'levels' | 'play' | 'mini' | 'gallery' | 'settings' | 'credits' | 'kakak' | 'ending';
interface GState {
  screen: Screen; save: Save; cfg: Cfg; fade: boolean; loading: number;
  hud: { hearts: number; max: number; tasks: { id: string; label: string; n: number; of: number }[]; near: string; energy: number; boss: number; score: number; carry: string; shield: number; act: string } ;
  dialog: { lines: Line[]; i: number } | null; modal: { type: string; done: (ok: boolean, data?: any) => void; data?: any } | null; pause: boolean; result: { win: boolean; stars: number; coins: number; score: number; lv: number } | null; toast: { id: number; t: string; k: string }[]; cine: boolean; end: { step: string; val?: number } | null; mini: string | null; miniHud: { score: number; time: number; info: string } | null;
}
export const hud0 = () => ({ hearts: 5, max: 5, tasks: [], near: '', energy: -1, boss: -1, score: 0, carry: '', shield: 0, act: '' });
export const useG = create<GState>(() => ({ screen: 'splash', save: load(), cfg: DEFCFG, fade: false, loading: 0, hud: hud0(), dialog: null, modal: null, pause: false, result: null, toast: [], cine: false, end: null, mini: null, miniHud: null }));
export const g = useG.getState; export const set = useG.setState;
export const hud = (p: Partial<GState['hud']>) => set((s) => ({ hud: { ...s.hud, ...p } }));
let tid = 0; export function toast(t: string, k = 'info') { const id = ++tid; set((s) => ({ toast: [...s.toast.slice(-2), { id, t, k }] })); setTimeout(() => set((s) => ({ toast: s.toast.filter((x) => x.id !== id) })), 3000); }
let ft = 0; const flush = () => { ft = 0; LS.set(KEY, JSON.stringify(g().save)); };
export function upd(f: (s: Save) => void) { const s = structuredClone(g().save); f(s); set({ save: s }); check(); if (!ft) ft = window.setTimeout(flush, 250); }
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); }); }
export const count = (k: string, s = g().save) => Object.keys(s.items).filter((i) => i.split(':')[1].startsWith(k + '-')).length;
export const stars = (s = g().save) => count('bintang', s);
export const prepPct = (s = g().save) => Math.round(PREP.reduce((a, [k, , n]) => a + Math.min(1, count(k, s) / n), 0) / PREP.length * 100);
export function ach(id: string) { const s = g().save; if (s.ach.includes(id)) return; set({ save: { ...s, ach: [...s.ach, id], coins: s.coins + 15, earned: s.earned + 15 } }); if (!ft) ft = window.setTimeout(flush, 250); toast(`Pencapaian: ${ACH[id][0]} (+15 koin)`, 'ach'); audio.sfx('tugas'); }
function check() { const s = g().save; for (const [k, , n] of PREP) if (ACH[k] && count(k) >= n) ach(k); if (stars() >= 24) ach('bintang'); if (s.earned >= 300) ach('koin'); if (s.kills >= 5) ach('lompat'); if (s.won.length >= 8) ach('mini'); }
export const addCoins = (n: number) => upd((s) => { s.coins += n; s.earned += n; });
export function resetSave() { const s = fresh(); s.set = g().save.set; set({ save: s }); flush(); }
export function say(lines: Line[]) { return new Promise<void>((r) => { if (!lines.length) return r(); set({ dialog: { lines, i: 0 } }); const un = useG.subscribe((s) => { if (!s.dialog) { un(); r(); } }); }); }
export function ask(type: string, data?: any) { return new Promise<{ ok: boolean; data?: any }>((r) => set({ modal: { type, data, done: (ok, d) => { set({ modal: null }); r({ ok, data: d }); } } })); }
