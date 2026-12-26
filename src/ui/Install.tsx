import { useEffect, useState } from 'react';
import { TITLE, useG } from '../store';
import { audio } from '../engine/audio';
import { install, later, showInstall, usePwa, wantAuto } from '../pwa';
const Share = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2b86f0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 15V3M8 6.500L12 2.500l4 4M7 10H5v11h14V10h-2" /></svg>;
const Plus = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4a1f55" strokeWidth="2.2" strokeLinecap="round" aria-hidden><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M12 8v8M8 12h8" /></svg>;
export function Install() {
  const { kind, open, busy } = usePwa(), scr = useG((s) => s.screen); const [msg, sM] = useState('');
  useEffect(() => { if (scr !== 'menu') return; const t = setTimeout(() => { if (useG.getState().screen === 'menu' && wantAuto()) { audio.sfx('wah'); showInstall(); } }, 1400); return () => clearTimeout(t); }, [scr, kind]);
  if (!open || kind === 'none' || (scr !== 'menu' && scr !== 'settings')) return null;
  const copy = async () => { try { await navigator.clipboard.writeText(location.href.split('#')[0]); sM('Tautan disalin.'); } catch { sM(location.href.split('#')[0]); } };
  return <div className="inst" role="dialog" aria-label="Pasang aplikasi"><div className="ih"><img src="./icon-192.png" alt="" width="68" height="68" /><div><b>{TITLE}</b><span>{kind === 'native' ? 'Ingin menginstal aplikasi ini?' : 'Pasang di layar utama HP-mu'}</span></div></div>
    {kind === 'native' && <p>Muncul di layar utama seperti aplikasi lain, tampil layar penuh, dan bisa dimainkan tanpa internet.</p>}
    {kind === 'ios' && <ol><li>Ketuk tombol Bagikan <Share /></li><li>Pilih <b>Tambah ke Layar Utama</b> <Plus /></li><li>Ketuk <b>Tambah</b></li></ol>}
    {kind === 'inapp' && <ol><li>Ketuk menu titik tiga atau ikon kompas di peramban ini</li><li>Pilih <b>Buka di {/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'Safari' : 'Chrome'}</b></li><li>Pemasangan akan ditawarkan di sana</li></ol>}
    {kind === 'manual' && <ol><li>Ketuk menu titik tiga di peramban</li><li>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b></li></ol>}
    {msg && <p className="im" role="status">{msg}</p>}
    <div className="row"><button className="btn sm ghost" onClick={() => { audio.sfx('klik'); later(); }}>{kind === 'native' ? 'Nanti saja' : 'Tutup'}</button>{kind === 'native' && <button className="btn sm grn" disabled={busy} onClick={() => { audio.sfx('klik'); void install(); }}>Instal</button>}{kind === 'inapp' && <button className="btn sm blue" onClick={copy}>Salin tautan</button>}</div></div>;
}
export const InstallRow = () => { const k = usePwa((s) => s.kind); return k === 'none' ? null : <div className="opt"><span>Aplikasi di HP</span><button className="btn sm grn" onClick={() => { audio.sfx('klik'); showInstall(); }}>Instal aplikasi</button></div>; };
