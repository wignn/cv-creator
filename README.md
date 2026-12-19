# CV Creator

Agent Skill untuk membuat, mengaudit, dan menyesuaikan CV yang rapi dalam bahasa Indonesia atau Inggris. Pilih **ATS Classic**, **Tech & Engineering**, **Corporate & Operations**, atau **Creative Portfolio**. Ekspor PDF dengan teks yang bisa disalin dan DOCX yang bisa diedit. ATS Classic mengikuti struktur referensi satu kolom; pilih Legal untuk proporsi contoh atau A4 untuk lamaran umum. Tidak ada janji lolos ATS.

## Build paket lokal

Butuh Node.js **22.13+ (seri 22)** atau **24.x**. Hanya tahap menyiapkan dependensi pengembangan yang memakai npm registry. Paket portabel menyertakan dependensi dan font yang dipakai; pembacaan dokumen dan ekspor berjalan lokal.

```sh
npm ci --ignore-scripts
npm test
npm run build
```

`dist/` memuat `cv-creator-0.1.0.zip`, checksum, folder `portable/`, dan paket `claude/`, `codex/`, `agy/`. Untuk rebuild tanpa menimpa paket lama, jalankan `node packaging/build.mjs <folder-baru>`. Ekstrak ZIP di folder kosong. Jangan gunakan versi yang belum diperiksa dari sumber tak dipercaya.

## Instalasi portabel

Dari folder `dist/portable/` atau arsip yang diekstrak:

```sh
node install.mjs doctor --target all --scope project --root "PATH_PROYEK"
node install.mjs install --target all --scope project --root "PATH_PROYEK"
node install.mjs install --target all --scope project --root "PATH_PROYEK" --apply
```

Tanpa `--apply`, installer hanya menampilkan tujuan. Untuk scope pengguna gunakan `--scope user` tanpa `--root`. Pilihan target: `claude`, `codex`, `opencode`, `opencode2`, `agy`, `gemini`, `copilot`, `shared`, `all`. `all` membuat dua salinan: `.claude/skills/cv-creator` dan `.agents/skills/cv-creator`. Folder `.agents/skills` juga terlihat oleh host lain yang mendukungnya. Tidak perlu administrator, symlink, MCP, atau modifikasi konfigurasi host. Alternatif manual: salin seluruh folder skill, termasuk dependensinya, ke salah satu jalur di bawah.

| Host | Folder proyek / di bawah home untuk `--scope user` | Cara pakai di sesi baru |
|---|---|---|
| Claude Code | `.claude/skills/cv-creator` | `/cv-creator` |
| Codex | `.agents/skills/cv-creator` | `/skills` atau `$cv-creator` |
| OpenCode / OpenCode 2 | `.agents/skills/cv-creator` | Minta agen memuat skill `cv-creator` |
| Antigravity CLI (`agy`) | `.agents/skills/cv-creator` | Pilih skill dari menu atau minta agen memuatnya |
| Gemini CLI / Copilot lokal | `.agents/skills/cv-creator` | Jalur tambahan, uji penemuan pada versi yang dipakai |

Untuk **update** atau **uninstall**, ganti kata `install` dengan tindakan yang sesuai dan gunakan root/scope yang sama. Jika folder bersama masih dipakai target lain, uninstall satu target tidak menghapus isinya. `doctor` melihat inventaris dan beberapa sumber yang dapat menimpa skill, bukan membuktikan aktivasi. Jika muncul `LOCAL_EDIT`, cadangkan perubahan dahulu. Jika muncul `RECOVERY_REQUIRED`, jangan hapus `pending.json`, stage, atau backup; lihat jurnal di `.cv-creator/installer/` untuk tujuan dan salinan sebelum memulihkan. Untuk CV dan profil simpan di luar folder instalasi.

### Paket native (opsional)

- Claude Code: `claude plugin validate --strict ./dist/claude`, lalu `claude --plugin-dir ./dist/claude`. Untuk instalasi persisten, tambahkan `dist/claude` sebagai marketplace lokal dan pilih `cv-creator@cv-creator-local`.
- Codex: `codex plugin marketplace add ./dist/codex`, lalu pilih `cv-creator` dari marketplace `cv-creator-local` memakai petunjuk `codex plugin add --help` CLI Anda.
- Antigravity: `agy plugin validate --strict ./dist/agy`, lalu `agy plugin install ./dist/agy`.
- Jangan pasang skill langsung dan paket native yang sama bersamaan. Jika satu host atau versi tidak menemukan paket native, gunakan jalur portabel. Dukungan aktif bergantung pada versi host, izin tool dan konfigurasi model.

## Penggunaan

> Pakai cv-creator untuk membuat CV Backend Developer dalam bahasa Inggris. Dari riwayat yang saya tempel, pilih pengalaman relevan. Gunakan GitHub MCP hanya untuk referensi proyek publik yang saya tunjuk. Jangan masukkan tautan ke CV. Tunjukkan draf sebelum ekspor.

GitHub MCP **opsional**. Gunakan konektor read-only milik host. Jika tidak tersedia, berikan README atau uraian proyek. Tautan yang diberikan hanya untuk referensi. Konfirmasi kontribusi pribadi, angka dan redaksi sebelum dipakai. Proyek privat tidak dibaca tanpa izin spesifik dan tidak dipakai tanpa izin pengungkapan. Tidak ada clone, perubahan repo, atau eksekusi kode referensi. Skrip lokal tidak mengirim CV ke jaringan; host AI tetap dapat memproses teks sesuai pengaturannya.

Untuk mengekspor tanpa agen dari proyek ini (setelah `npm ci`) atau dari direktori `portable`:

```sh
node skills/cv-creator/scripts/cv.mjs preview examples/backend-id.json
node skills/cv-creator/scripts/cv.mjs export examples/backend-id.json "PATH_FOLDER_OUTPUT" cv-backend-v01
node skills/cv-creator/scripts/cv.mjs check "PATH_FOLDER_OUTPUT/cv-backend-v01.pdf"
```

Folder output harus sudah ada. Untuk format masukan, lihat [panduan ekspor](skills/cv-creator/references/export.md). Ekspor menolak draf tanpa persetujuan, tautan terdeteksi, dan nama berkas yang sudah dipakai. PDF menggunakan font tertanam Noto Sans; untuk hasil DOCX yang paling mirip, gunakan Noto Sans. Aplikasi Word lain dapat memakai font pengganti dan menghasilkan paginasi berbeda.

## Verifikasi

`npm test` menguji aturan pemilihan dan privasi, 16 pasangan PDF/DOCX (empat template, dua bahasa, dua panjang), inspeksi tautan tersembunyi, dan installer di folder sementara. Ini bukan pengujian ATS maupun bukti percakapan berhasil di semua host. Lihat [matriks pengujian](docs/verification.md) di repositori untuk status uji aktual.
