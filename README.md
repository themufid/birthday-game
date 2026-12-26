# Afifah's Birthday Adventure

"A Magical Journey to the Most Special Birthday!"

## Mainkan sekarang
- **Paling mudah:** klik dua kali `Afifahs-Birthday-Adventure.html` (satu berkas, tanpa internet, tanpa instalasi).
- **Untuk HP adik:** unggah isi folder `dist/` ke hosting HTTPS mana pun, lalu kirim alamatnya. Setelah dibuka sekali, game bisa dimainkan offline dan dipasang ke layar utama.

## Instal sebagai aplikasi
Butuh alamat HTTPS (hosting). Berkas HTML yang dibuka langsung tidak bisa diinstal.
- **Android (Chrome, Edge, Samsung Internet):** kartu "Ingin menginstal aplikasi ini?" muncul di menu utama. Tekan **Instal**.
- **iPhone:** Apple tidak mengizinkan tombol instal otomatis, jadi kartunya menampilkan langkah Bagikan > Tambah ke Layar Utama.
- **Dibuka dari Instagram dan sejenisnya:** kartu mengarahkan ke Chrome atau Safari.
- Setelah "Nanti saja", kartu muncul lagi besoknya. Tombolnya selalu ada di Settings.

Hosting: jalankan `npm run build` dan sajikan folder `dist`. Jangan menyajikan folder paling atas, karena `index.html` di sana hanya untuk pengembangan.

## Ruang Kakak (halaman rahasia)
Buka alamat game dengan akhiran `#kakak`, atau tahan logo di layar Credits selama 3 detik.
Isi pesan, umur, foto kenangan, kuis keluarga, hadiah, dan musik. Agar setelan ikut sampai ke HP adik:
1. **Salin tautan untuk adik**: membawa teks dan kuis (tanpa foto dan musik), atau
2. **Unduh kakak.json**: letakkan sejajar `index.html` di hosting. Membawa semuanya, termasuk foto. Siapa pun yang tahu alamat game bisa membuka berkas ini.

## Kontrol
HP: joystick, Lompat, Lempar, Ambil. Komputer: WASD/panah, Space, F, E, Esc. Geser layar untuk memutar kamera.

## Pengembangan
`npm install`, lalu `npm run dev`, `npm run build` (folder `dist/`), atau `npm run build:satu` (satu berkas).

| Sistem | Berkas |
| --- | --- |
| Karakter & rig wajah | `src/engine/character.ts` |
| Animasi | `src/engine/animation.ts` |
| Dunia & properti | `src/engine/props.ts`, `geo.ts` |
| Gameplay & fisika | `src/engine/level.ts` |
| Isi 8 level, ending | `src/engine/levels.ts`, `ending.ts` |
| Menu & mini game 3D | `src/engine/scenes.ts` |
| Audio | `src/engine/audio.ts` |
| Instal aplikasi (PWA) | `src/pwa.ts`, `src/ui/Install.tsx` |
| Simpan & inventaris | `src/store.ts` |
| Antarmuka | `src/ui/` |
| Bot penguji | `qa/` |

Fon: Lilita One dan Baloo 2 (SIL OFL). Pustaka: three.js, React, Zustand (MIT).
