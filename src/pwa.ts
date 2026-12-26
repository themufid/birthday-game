// PWA — ajakan memasang game sebagai aplikasi
import { create } from 'zustand';
import { toast } from './store';
import { audio } from './engine/audio';
interface BIP extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
/** native: jendela pasang bawaan peramban; ios: lewat menu Bagikan; inapp: peramban di dalam aplikasi lain; manual: lewat menu peramban */
export type InstallKind = 'none' | 'native' | 'ios' | 'inapp' | 'manual';
const KEY = 'aba-pasang-1', DAY = 864e5, W = window as any, ua = navigator.userAgent;
const ls = { get() { try { return localStorage.getItem(KEY); } catch { return null; } }, set(v: string) { try { localStorage.setItem(KEY, v); } catch { /**/ } } };
const framed = (() => { try { return self !== top; } catch { return true; } })();
export const isApp = () => ['fullscreen', 'standalone', 'minimal-ui'].some((m) => matchMedia(`(display-mode: ${m})`).matches && (m !== 'fullscreen' || !document.fullscreenElement)) || (navigator as any).standalone === true;
const web = import.meta.env.MODE !== 'single' && !framed && isSecureContext && location.protocol.startsWith('http');
const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua), inapp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|TikTok|musical_ly|; wv\)/i.test(ua);
const detect = (): InstallKind => (!web || isApp() ? 'none' : W.__bip ? 'native' : inapp && (ios || android) ? 'inapp' : ios ? 'ios' : android ? 'manual' : 'none');
export const usePwa = create<{ kind: InstallKind; open: boolean; busy: boolean }>(() => ({ kind: detect(), open: false, busy: false }));
const refresh = () => usePwa.setState({ kind: detect() });
/** tampil otomatis: tidak mengganggu lagi selama sehari setelah "Nanti saja" */
export const wantAuto = () => { const k = usePwa.getState().kind, v = ls.get(); if (k === 'none' || k === 'manual') return false; if (v === 'ok') return k === 'native'; return !v || Date.now() - +v > DAY; };
export const showInstall = () => usePwa.setState({ open: true });
export const later = () => { ls.set(String(Date.now())); usePwa.setState({ open: false }); };
export async function install() {
  const e = W.__bip as BIP | null; if (!e || usePwa.getState().busy) return; usePwa.setState({ busy: true });
  try { await e.prompt(); const c = await e.userChoice; if (c.outcome === 'accepted') { usePwa.setState({ open: false }); toast('Sedang memasang aplikasi...', 'ok'); } else later(); } catch { later(); }
  W.__bip = null; usePwa.setState({ busy: false }); refresh();
}
export function initPwa() {
  addEventListener('aba-bip', refresh); addEventListener('appinstalled', () => { ls.set('ok'); W.__bip = null; usePwa.setState({ kind: 'none', open: false, busy: false }); audio.sfx('menang'); toast('Terpasang! Buka dari ikon di layar utama', 'ok'); });
  if (web && 'serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => 0);
}
