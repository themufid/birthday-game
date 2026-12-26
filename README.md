# Afifah's Birthday Adventure

"A Magical Journey to the Most Special Birthday!"

## Mainkan sekarang
- **Paling mudah:** klik dua kali `Afifahs-Birthday-Adventure.html` (satu berkas, tanpa internet, tanpa instalasi).
- **Untuk HP adik:** unggah isi folder `dist/` ke hosting HTTPS mana pun, lalu kirim alamatnya. Setelah dibuka sekali, game bisa dimainkan offline dan dipasang ke layar utama.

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
| Simpan & inventaris | `src/store.ts` |
| Antarmuka | `src/ui/` |
| Bot penguji | `qa/` |

Fon: Lilita One dan Baloo 2 (SIL OFL). Pustaka: three.js, React, Zustand (MIT).
