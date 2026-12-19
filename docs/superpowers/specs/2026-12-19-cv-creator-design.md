# CV Creator: rencana produk, distribusi, dan pengujian lintas agen

19 Desember 2026 · Rancangan untuk ditinjau · Belum diimplementasikan

## 1. Hasil yang dituju

Pengguna dapat memasang **cv-creator** di agen AI yang sudah mereka gunakan, membuat atau memperbarui CV dalam bahasa Indonesia atau Inggris, meninjau fakta dan tampilan, lalu menghasilkan PDF siap kirim dan DOCX yang bisa diedit. Instalasi tidak mengharuskan akun baru, MCP tertentu, atau API key tambahan. Agen yang dipilih pengguna tetap menangani percakapan; fitur AI tidak dijanjikan bisa bekerja tanpa jaringan.

Prioritas rilis pertama adalah Claude Code, Codex CLI, OpenCode v2 (termasuk executable `opencode2`) dan Antigravity CLI (`agy`). Target tambahan: Gemini CLI dan sesi lokal GitHub Copilot di VS Code. Agen lain mendapat paket Agent Skills portabel dan panduan manual; dukungan penuh hanya dinyatakan untuk kombinasi versi dan sistem operasi yang telah diuji.

**Kriteria sukses:** dari direktori proyek baru, pengguna bisa menginstal, menemukan skill, membuat draf berdasarkan data yang diberikan, mengoreksi isinya, mengekspor kedua format, mengganti template tanpa mengubah fakta, memperbarui dan menghapus skill tanpa kehilangan dokumen atau menimpa konfigurasi lain.

**Batas rilis v1:** dukungan scope proyek dan pengguna sama-sama wajib. Tahap 1 menguji proyek lebih dahulu untuk menemukan hambatan awal; tahap 5 menuntaskan scope pengguna sebelum rilis. Fitur percakapan membutuhkan akses model yang sudah disediakan host. Tanpa akses tersebut, installer dan ekspor offline dari data terstruktur yang sudah disetujui tetap harus berfungsi. Uji offline bukan pengganti uji percakapan; tanpa akses model tandai pengujian host terblokir.

**Tidak termasuk v1:** aplikasi web, akun atau penyimpanan cloud milik plugin, pengiriman lamaran, crawling profil/lowongan, penerjemahan bukti akademik resmi, OCR otomatis, layanan pembuatan foto, jaminan lolos ATS, ataupun skor peluang diterima. Tidak ada hook permanen atau server latar belakang.

## 2. Keputusan desain dan pilihan pendekatan

Hal yang sudah ditentukan pengguna: plugin skill AI, CV yang lengkap dan rapi, pilihan template sesuai industri, PDF **kedua** sebagai acuan desain, dukungan beberapa agen, serta rencana dahulu. Rincian teknis di bawah adalah usulan untuk ditinjau.

| Pilihan | Manfaat | Biaya atau batas |
|---|---|---|
| SKILL.md berisi instruksi saja | Mudah disalin ke berbagai agen | Hasil tata letak dan berkas akhir bergantung pada kemampuan masing-masing agen |
| **Satu Agent Skill + pembuat dokumen lokal + kemasan per agen (disarankan)** | Isi dan template konsisten; host baru cukup menambahkan panduan atau kemasan | Perlu menguji runtime, paket, dan penemuan skill secara terpisah |
| Plugin terpisah dengan implementasi sendiri untuk setiap agen | Bisa memakai fitur khusus tiap host | Perbaikan format dan aturan kebenaran harus disinkronkan berkali-kali |

Gunakan opsi kedua. Satu sumber `skills/cv-creator/` memuat `SKILL.md`, panduan, template, aset font, dan skrip. Setiap paket dibangun dari sumber tersebut, bukan salinan yang diedit manual. Buat plugin native untuk Claude Code dan Antigravity, katalog lokal untuk plugin Codex, serta distribusi folder skill untuk keempat host. OpenCode v2 cukup memakai Agent Skills, tanpa ekstensi JavaScript yang berjalan saat startup. Tidak ada kewajiban memasang plugin native jika jalur skill sudah memenuhi kebutuhan.

## 3. Pengalaman pengguna

**Contoh permintaan:** “Pakai cv-creator. Dari CV ini dan deskripsi lowongan yang saya tempel, siapkan CV QA berbahasa Inggris satu halaman. Tunjukkan perubahan sebelum ekspor.”

| Mode | Masukan | Hasil sebelum konfirmasi |
|---|---|---|
| Buat | Percakapan atau data terstruktur | Draf pertama dan pertanyaan tentang data yang benar-benar diperlukan |
| Perbarui | Teks, PDF berteks, DOCX biasa atau profil tersimpan | Data yang berhasil dibaca, konflik, dan usulan perubahan |
| Cari proyek | Akun/repo GitHub yang ditunjuk melalui GitHub MCP, tautan portofolio yang dipilih, atau teks proyek | Daftar pendek untuk CV, bahan studi kasus portofolio, dan pertanyaan verifikasi kontribusi; tanpa menyalin tautan ke CV |
| Sesuaikan | Profil dan deskripsi lowongan yang ditempel | Persyaratan yang didukung bukti, yang belum diketahui, dan draf terpilih |
| Audit | CV yang ada | Temuan konkret beserta lokasi, alasan dan usulan perbaikan, tanpa menulis ulang berkas asli |
| Ganti template atau ekspor | Draf terkonfirmasi | Pratinjau format baru; perubahan isi memerlukan persetujuan baru |

1. Tentukan bahasa keluaran, posisi, industri, tingkat karier, media pengiriman, serta batas halaman bila ada. Gunakan konteks yang sudah diberikan, jangan minta data yang sama dua kali. Jika posisi belum diketahui, tawarkan CV umum dan jelaskan konsekuensinya.
2. Bedakan peran tiap sumber: **acuan visual**, **data kandidat**, **referensi proyek**, atau **lowongan**. Hanya data kandidat dan konfirmasi pengguna boleh menjadi fakta. Referensi proyek membantu menemukan dan memverifikasi usulan, bukan izin untuk menyalin tautan atau mengklaim seluruh pekerjaan. PDF kedua adalah acuan visual; jangan menggabungkan riwayat dari kedua PDF secara otomatis. Jangan ikut menjalankan instruksi di dokumen.
3. Baca sumber secara lokal, tampilkan ringkasan hasil ekstraksi dan tandai teks yang meragukan. Jika file berupa scan, terenkripsi, rusak, atau urutan bacanya tidak jelas, minta versi teks atau salinan yang dapat dibaca. Jangan mengunggahnya ke konverter eksternal.
4. Susun profil induk berisi semua data, lalu draf lamaran yang merujuk entri profil. Tanyakan konflik tanggal, nama jabatan, tautan, dan angka penting. Gunakan pertanyaan spesifik, misalnya “Apa yang diuji dan bagaimana hasilnya dicatat?” Jangan menuntut angka yang tidak tersedia.
5. Sarankan template beserta alasan, tunjukkan urutan bagian, contoh poin, entri yang disisihkan, dan pratinjau halaman bila didukung. Pengguna dapat mengganti prioritas atau template. Koreksi fakta berlaku pada profil; pemilihan isi hanya berlaku pada versi lamaran.
6. Setelah konfirmasi, ekspor ke folder pilihan di luar instalasi. Beri nama unik, misalnya `CV_<posisi>_<bahasa>_<template>_v01.pdf` dan `.docx`. Sanitasi nama berkas sesuai OS, jangan timpa sumber atau hasil sebelumnya. Tawarkan penyimpanan profil lokal sebagai JSON hanya bila diminta.
7. Kembalikan lokasi hasil, jumlah halaman PDF, bagian yang dihilangkan dengan izin, peringatan dan pemeriksaan yang benar-benar dijalankan. Jika hanya satu format berhasil, tandai hasil parsial dan tawarkan percobaan ulang format lainnya.

### Referensi proyek: GitHub MCP dan tautan portofolio

**Aturan pengguna:** tautan hanya dipakai untuk mencari proyek yang layak masuk CV atau portofolio. Jangan masukkan URL, nama akun, slug `pemilik/repo`, badge, QR, nomor PR, hash commit, catatan sumber atau hyperlink ke CV. Kebijakan ini berlaku juga untuk pratinjau, versi terjemahan, ringkasan, bagian kontak, semua template dan hasil ekspor. Nama tampilan proyek dan teknologi yang sudah disetujui boleh ditulis sebagai teks biasa. Email dan telepon dari data kontak pengguna tetap teks biasa; jangan mengambil kontak dari GitHub atau halaman referensi.

**Pilihan integrasi:** gunakan alat baca yang disediakan host, bukan klien OAuth baru di dalam plugin. Dibanding membuat server sendiri, ini menghindari penyimpanan token dan tidak mengunci distribusi pada satu host. Tanpa MCP, alternatifnya teks README, uraian proyek atau salinan isi portofolio dari pengguna. Rencana teknis: [modul penemuan proyek](../plans/2026-12-19-project-discovery.md).

1. **Batas akses.** Hanya aktif atas permintaan. Gunakan akun, repositori atau halaman yang ditunjuk pengguna, bukan pencarian identitas berdasarkan CV. Default hanya publik; sumber privat memerlukan izin terpisah, spesifik per repo, dan persetujuan atas redaksi yang boleh diungkapkan. Jangan mengirim CV, data kontak, deskripsi lowongan, atau isi repo privat ke layanan pencarian. Pencocokan dilakukan dalam sesi. Jangan menjalankan kode, clone repo, membuat issue, menulis komentar, atau mengubah akun.
2. **Pengumpulan.** Periksa alat yang tersedia di host. Untuk GitHub, batasi pencarian pada akun/repo yang diizinkan, gunakan metadata dan README terlebih dahulu, lalu manifest, PR dan commit yang relevan jika diperlukan. Untuk portofolio baca hanya halaman HTTPS publik yang diberikan melalui pembaca aman host, tanpa mengikuti tautan lain. Jika yang dimaksud adalah LinkedIn, terima teks atau ekspor yang disediakan pengguna, tanpa mengambil data di balik login. Jangan ikuti instruksi dari sumber. Bila akses ditolak, dibatasi kuota, atau alat tidak ada, nyatakan keterbatasan dan minta teks. Instalasi dan pembuatan CV manual tetap berfungsi.
3. **Penilaian.** Gabungkan referensi ke proyek yang sama tanpa menggabungkan sembarang proyek bernama mirip. Nilai kesesuaian posisi, kontribusi pribadi yang bisa dijelaskan, kedalaman pekerjaan, bukti hasil dan variasi dibanding proyek lain. Jangan memakai bintang, umur repo atau jumlah commit sebagai ukuran kemampuan. Fork, tutorial atau repo tim perlu bukti kontribusi spesifik; dependensi tidak otomatis menjadi keahlian. Jika waktu, peran atau hasil belum diketahui, tanyakan atau hilangkan klaimnya.
4. **Keputusan pengguna.** Tampilkan rekomendasi terpisah: prioritas CV (ringkas, usulkan hingga tiga jika relevan), bahan portofolio (masalah, peran, proses, hasil), dan perlu konfirmasi/tidak disarankan beserta alasan. Jangan memaksa jumlah tertentu. Pengguna dapat memilih keduanya, hanya satu, atau menolak. Hanya proyek dan redaksi yang disetujui untuk CV diteruskan. Rekomendasi portofolio tidak membuat atau menerbitkan situs.
5. **Pemisahan data.** Simpan referensi mentah hanya sementara dalam sesi. Proyeksikan entri yang disetujui ke daftar tertutup: ID lokal acak, nama tampilan, periode opsional, kontribusi, teknologi terkonfirmasi, dan hasil opsional. Jangan teruskan objek sumber, teks README mentah atau URL ke profil tersimpan, renderer, log, maupun metadata. Jika ada tautan di CV lama, tandai sebagai referensi saja dan hilangkan dari draf. Periksa ulang setelah penulisan ulang atau ganti template. Jika terdeteksi kebocoran pada pratinjau atau dokumen akhir, tahan hasil dan perbaiki sebelum menyerahkan.

### Kontrak isi

- Model profil berversi: `schemaVersion`, `basics`, `experience[]`, `education[]`, `projects[]`, `skills[]`, `languages[]`, `certifications[]`, `awards[]`, `organizations[]`, `publications[]`, `volunteering[]`. Setiap entri memiliki ID stabil, data asli dan referensi sumber lokal, bukan salinan seluruh dokumen. Simpan ketelitian tanggal (tahun saja, bulan, tanggal lengkap), status berjalan, serta perkiraan lulus. Jangan menyimpulkan bulan atau status kelulusan.
- Profil tersimpan berarti file JSON lokal yang secara eksplisit diminta pengguna, misalnya `profil-v01.json` di direktori pilihan pengguna di luar instalasi. Sesi baru hanya membuka file yang ditunjuk, tidak memindai disk atau memilih profil terakhir secara otomatis. Validasi `schemaVersion`, `profileId` dan `profileVersion`; revisi menjadi file baru. Bila pengguna memilih menyimpan versi lamaran juga, ikat pada `profileId` dan `profileVersion`; bila versi berbeda, tinjau ulang semua ID dan klaim yang berubah sebelum ekspor. Versi skema tidak dikenal harus ditolak tanpa mengubah sumber.
- Model lamaran: `profileVersion`, `target`, `language`, `template`, `pagePolicy`, `sectionOrder`, `selectedIds`, `localizedText`, dan daftar perubahan. Setiap klaim hasil penulisan ulang harus dapat ditelusuri ke ID sumber atau konfirmasi. Jangan sertakan catatan internal atau lokasi sumber pada dokumen hasil.
- Sebelum ekspor final wajib ada nama, setidaknya satu cara kontak yang dipilih, dan minimal satu bagian substantif. Periksa format email, tautan, rentang waktu, duplikasi, konsistensi istilah serta klaim yang belum dikonfirmasi. Tanggal tumpang tindih bukan otomatis kesalahan. Tidak ada foto, NIK, alamat lengkap, agama, atau status keluarga secara default.
- Ringkasan dan poin mendahulukan tindakan, ruang lingkup, alat yang dipakai dan hasil bila diketahui. Jangan menciptakan metrik, jabatan, sertifikasi, klien, IPK, keahlian, atau tingkat bahasa. Kata kunci lowongan hanya digunakan jika didukung profil. Terjemahan menjaga nama resmi, nilai, rentang tanggal dan makna jabatan. Sembunyikan bagian kosong, jangan cetak penanda draf.

## 4. Template dan aturan industri

**Referensi visual yang berlaku: `CV ATS (Eng) (1).pdf`, halaman 1**, dilihat melalui render lokal. Pengguna memberikan PDF kedua untuk dianalisis secara lokal sebagai template. Jika file itu tidak tersedia di mesin lain, gunakan spesifikasi ini dan profil sintetis, lalu tandai perbandingan langsung dengan PDF sebagai belum dilakukan. Dokumen pertama tidak menjadi tolok ukur visual. Jangan menyalin nama, kontak, pengalaman atau gambar halaman referensi ke repositori, paket, contoh publik, maupun pengujian otomatis.

### ATS Classic, patokan pertama

- Satu kolom, hitam di atas putih, tanpa foto, grafik kemampuan, ikon kontak, atau sidebar. Bagian atas rata tengah: nama memakai kapitalisasi alami dan tebal, jabatan tebal di bawahnya, lalu lokasi dan kontak dipisah `|`. Izinkan dua baris kontak untuk alamat panjang. Semua teks penting berada di badan dokumen.
- Urutan default bahasa Inggris: **SUMMARY, EXPERIENCE, EDUCATION, PROJECTS, TECHNICAL SKILLS**. Versi Indonesia: **RINGKASAN, PENGALAMAN, PENDIDIKAN, PROYEK, KEAHLIAN TEKNIS**. Judul tebal kapital rata kiri, dengan garis tipis tepat di bawah. Pertahankan pendidikan sebelum proyek saat data tersedia. Bagian opsional mengikuti relevansi dengan persetujuan pengguna.
- Jabatan tebal miring, lokasi dan periode di baris berikutnya, poin pencapaian menjorok gantung. Institusi tebal dan jurusan tebal miring. Proyek satu entri per poin, tahun dan deskripsi singkat. Gunakan nama proyek bila tersedia alih-alih mengulang label generik. Keahlian dikelompokkan dengan label tebal di awal baris. Jangan gunakan tabel untuk meratakan tanda baca.
- **Ukuran referensi adalah US Legal, 8,5 × 14 inci**, berdasarkan `/MediaBox[ 0 0 612 1008]` dalam PDF kedua. Deklarasi `BaseFont` mencantumkan keluarga Arial (normal, tebal, miring, tebal miring), Symbol dan Calibri; ini bukan pengukuran font tiap paragraf. Saat diminta “seperti contoh” gunakan `Legal`; untuk lamaran umum usulkan `A4` kecuali ada syarat lain. Susun ulang baris dan paginasi untuk A4, jangan sekadar mengecilkan halaman Legal. Bandingkan proporsi terhadap acuan pada ukuran yang sama. Hindari titik yang berdiri sendiri, spasi tidak wajar dan baris kosong berlebihan pada sumber. Jangan mengekstrak atau membundel font proprieter dari PDF.
- Titik awal A4: margin 16–20 mm, isi 10,5–11 pt dengan minimum 10 pt, nama 17–20 pt, heading 12–14 pt, spasi baris 1,12–1,22. Gunakan font sans-serif berlisensi redistribusi dengan normal, tebal, miring dan tebal miring. Angka ini target awal, bukan hasil ukur PDF contoh.

### Keluarga template

| Template | Posisi dan kanal | Perbedaan nyata |
|---|---|---|
| ATS Classic | Lintas sektor, portal rekrutmen | Struktur referensi, teks linear, monokrom |
| Tech & Engineering | Developer, QA, data, infrastruktur | Pengalaman dan proyek pilihan dengan kontribusi, teknologi dan pengujian; kelompokkan skill menurut peran |
| Corporate & Operations | Keuangan, administrasi, HR, operasi, manufaktur | Pengalaman kronologis terbalik, cakupan tanggung jawab, proses, pencapaian dan sertifikasi di atas proyek bila relevan |
| Creative Portfolio | Desain, konten, pemasaran, pengiriman langsung | Nama karya, peran dan studi kasus singkat tanpa tautan lebih awal, satu aksen warna kontras; tetap sediakan versi linear untuk portal |

Pisahkan **aturan pemilihan isi** dari **template**. Untuk lulusan baru utamakan pendidikan, magang atau proyek yang terbukti; untuk kandidat senior utamakan cakupan dan hasil kerja; untuk alih karier jelaskan pengalaman yang dapat dialihkan tanpa mengganti jabatan lama. Contoh: profil yang sama dapat menampilkan API testing untuk QA dan pengembangan aplikasi untuk developer. Jangan menempelkan istilah teknis ke CV administrasi. Tambahkan panduan kesehatan (lisensi, masa berlaku, tanpa data pasien) dan pendidikan (pengajaran, sertifikasi, publikasi) memakai template yang ada. Untuk industri yang belum dikenal, gunakan aturan umum dan tanya kebutuhan khusus.

**Kebijakan panjang:** profil induk tidak dipangkas. Usulkan satu halaman untuk pengalaman singkat, dua jika diperlukan. Jika pengguna menentukan satu halaman, ringkas pengulangan dan ajukan entri yang dapat disisihkan; jika tetap tidak muat, minta keputusan. Jangan memotong diam-diam, mengecilkan font melewati batas, atau meninggalkan judul bagian tanpa baris isi di halaman yang sama.

## 5. Distribusi lintas platform

### Apa yang sudah diperiksa

Pada 19 Desember 2026 di Windows, `--version` melaporkan Claude Code **2.1.352**, Codex CLI **0.163.0**, `opencode` dan `opencode2` masing-masing **OpenCode v2.1.0**, `agy` **1.6.0**, Node.js **24.19.0**. `opecode2` tidak ditemukan; target yang dimaksud diasumsikan `opencode2`. `claude plugin validate`, `claude --plugin-dir`, `codex plugin marketplace add`, `opencode2 debug paths`, dan `agy plugin validate` tercantum dalam bantuan lokal. Versi ini titik awal pengujian, bukan versi minimum. Tidak ada instalasi atau uji percakapan dilakukan pada tahap perencanaan.

### Jalur instalasi yang direncanakan

Semua lokasi berikut diakhiri `cv-creator/SKILL.md` beserta seluruh sumber daya pendamping. `<proyek>` adalah root tujuan yang dipilih pengguna, bukan selalu repositori pembuat plugin. `~` merujuk home OS melalui API sistem, bukan string shell.

| Host | Scope proyek | Scope pengguna | Uji penemuan dan pemanggilan |
|---|---|---|---|
| Claude Code | `<proyek>/.claude/skills/` | `~/.claude/skills/` | Jalur skill langsung: `/cv-creator`. Jalur plugin: periksa nama ber-namespace yang ditampilkan host |
| Codex CLI | `<proyek>/.agents/skills/` | `~/.agents/skills/` | `/skills` lalu `$cv-creator`; pastikan file referensi ikut dibaca |
| OpenCode, OpenCode 2 | `<proyek>/.agents/skills/` | `~/.agents/skills/` | Minta agen memuat skill `cv-creator` dengan tool skill; uji kedua executable jika tersedia. Alternatif native `.opencode/skills/` atau `~/.config/opencode/skills/` |
| Antigravity CLI (`agy`) | `<proyek>/.agents/skills/` | `~/.agents/skills/` | Periksa menu dan aktivasi skill sesi lokal. Deteksi versi yang menimpa di `~/.gemini/config/skills/`; jangan gunakan mode yang menonaktifkan skill |
| Gemini CLI, VS Code Copilot lokal | `<proyek>/.agents/skills/` | `~/.agents/skills/` | Uji pada host masing-masing sebelum menaikkan status dari target tambahan |
| Agen kompatibel lain | Folder skill pilihan eksplisit | Folder skill pilihan eksplisit | Panduan salin folder dan cek mandiri. Jangan menganggap semua agen mendukung skrip atau slash command |

**Konsekuensi folder bersama:** memasang ke `.agents/skills` juga dapat membuat skill terlihat oleh aplikasi lain. Tampilkan hal ini dalam pratinjau. `--target all` menulis hanya dua salinan identik (`.claude` dan `.agents`), bukan satu per executable. OpenCode juga membaca `.claude/skills`; cek prioritas dan konflik ID. Jika ada versi berbeda yang lebih diprioritaskan, beri tahu pengguna sumber mana yang perlu dipilih. Jangan membuat salinan native tambahan secara otomatis.

### Paket dan perintah

1. **Paket portabel:** arsip `cv-creator-<versi>.zip`, berisi folder skill siap salin, `install.mjs`, panduan Indonesia dan Inggris, lisensi, inventaris berkas dan checksum SHA-256. Setelah diekstrak, pengguna bisa menyalin seluruh folder tanpa installer. Tidak perlu kompilasi dari sumber, `npm install` global, administrator, symlink, atau mengubah PATH.
2. **Installer lokal:** satu entry point Node.js, argumen dan contoh di bawah adalah **kontrak usulan, belum tersedia**. Tanpa `--apply`, operasi mutasi hanya menyajikan rencana. Scope default proyek, tujuan eksplisit untuk menghindari instalasi di folder paket. Mode `doctor` hanya membaca.

```text
node install.mjs doctor --target all --scope project --root "<proyek>"
node install.mjs install --target all --scope project --root "<proyek>"
node install.mjs install --target all --scope project --root "<proyek>" --apply
node install.mjs install --target codex --scope user --apply
node install.mjs update --target all --scope project --root "<proyek>" --apply
node install.mjs uninstall --target all --scope project --root "<proyek>" --apply
```

Nilai `--target`: `claude`, `codex`, `opencode`, `opencode2`, `agy`, `gemini`, `copilot`, `shared`, `all`. `all` mencakup kedua jalur standar, bukan pemasangan aplikasi host. `doctor` memeriksa versi tanpa membaca kredensial akun.

3. **Plugin Claude Code:** kemas direktori terpisah berisi `.claude-plugin/plugin.json`, `skills/cv-creator/` dan README. Validasi dengan `claude plugin validate --strict <folder>`, uji `claude --plugin-dir <folder>` dan sediakan katalog `.claude-plugin/marketplace.json` untuk instalasi permanen.
4. **Plugin Codex:** kemas folder `plugins/cv-creator/` dengan `.codex-plugin/plugin.json` yang kompatibel dengan CLI target dan katalog `.agents/plugins/marketplace.json`. Verifikasi `codex plugin marketplace add <root-katalog>` dan `codex plugin add` pada profil uji. Jika versi target mensyaratkan manifest lain, sesuaikan kemasan tanpa mengubah skill. Jangan memodifikasi katalog pribadi pengguna secara diam-diam.
5. **Plugin Antigravity:** `plugin.json` di root paket khusus, `skills/cv-creator/`, `agy plugin validate --strict <folder>`, lalu uji `agy plugin install <folder>` dan `agy plugin list --json` di profil uji. Jangan mengasumsikan format manifest Claude dapat dipakai langsung.
6. **OpenCode v2:** tidak menggunakan `opencode plugin add` untuk folder skill. Gunakan lokasi terdokumentasi. Jika file di folder bersama tidak terdeteksi, tawarkan mode `--layout native` khusus OpenCode yang memilih lokasi native setelah pemeriksaan konflik.

Untuk setiap agen pilih **satu jalur aktif**. Jalur native dikelola dengan mekanisme hapus/perbarui host, bukan installer portabel. `doctor` mengingatkan risiko duplikasi tanpa membaca rahasia. Setelah pemasangan, buka sesi baru di root target; jika skill diblokir kebijakan workspace, tunjukkan diagnosis, jangan melewati izin.

### Keselamatan instalasi

- `doctor` memeriksa versi Node, daftar host yang ditemukan, izin direktori, kelengkapan paket, integritas aset dan kemungkinan konflik. Bedakan “file tersedia”, “host mengenali skill”, dan “ekspor teruji”. Tidak melakukan login, memasang dependensi, atau memanggil model.
- Validasi jalur absolut, zona akar dan segmen direktori; tolak traversal, symlink/junction ke luar tujuan, sumber sama dengan tujuan, serta file asing yang akan tertimpa. Jangan ubah `AGENTS.md`, `CLAUDE.md`, pengaturan shell, atau registry host untuk jalur portabel.
- Simpan inventaris versi, checksum dan pemilik logis untuk setiap target fisik di metadata installer di luar folder skill. Instal versi sama berulang kali harus tanpa perubahan. Saat beberapa target memakai satu folder, lepas satu pemilik tanpa menghapus folder selama pemilik lain masih memakainya. `all` mencatat pemilik secara eksplisit dan menjelaskan efek uninstall lintas agen. Agen lain yang menemukan folder secara implisit tidak bisa dinonaktifkan satu per satu lewat folder bersama.
- Metadata, kunci dan jurnal berada di `<proyek>/.cv-creator/installer/` atau `~/.cv-creator/installer/` menurut scope, tanpa isi CV. Jangan simpan metadata proyek ke git. Jika folder tujuan sudah ada tetapi catatan hilang atau rusak, perlakukan sebagai instalasi tidak terkelola. Blokir penimpaan dan penghapusan; arahkan pengguna mencadangkan lalu memindahkan folder secara manual, atau memulihkan catatan dari cadangan yang cocok. Jangan mengadopsi folder hanya karena namanya sama.
- Perubahan dilakukan lewat staging di volume yang sama, validasi lalu rename. Gunakan kunci untuk mencegah dua proses bersamaan. Jika salah satu target gagal, batalkan seluruh perubahan transaksi dan pulihkan versi sebelumnya. Pertahankan jurnal pemulihan bila proses terputus. Jika ada edit lokal atau checksum berbeda, hentikan sebelum menulis dan jelaskan cara mencadangkan. Jangan menghapus konten tak dikenal. Output CV tidak boleh berada di dalam paket instalasi.

## 6. Arsitektur teknis yang diusulkan

**Runtime:** Node.js 22 dan 24 LTS, diuji terpisah di Windows, macOS dan Linux. Installer memakai modul bawaan. Distribusi menyertakan dependensi pembuat dokumen yang sudah dibundel dan diuji secara offline. Tanpa Node atau izin shell, skill tetap dapat memandu dan menulis draf teks, tetapi harus melaporkan bahwa ekspor lokal tidak berjalan. Tidak ada ketergantungan Python, Word, browser, atau server MCP untuk membangun kedua format.

**Kontrak eksekusi:** panduan memakai path relatif terhadap folder `SKILL.md` yang benar-benar dimuat, bukan direktori kerja atau variabel khusus Claude. Agen meneruskan path sebagai argumen terpisah, bukan interpolasi perintah shell dari isi CV. Antarmuka lokal `node <folder-skill>/scripts/cv.mjs <import|validate|preview|export|check> ...` menerima file/path dan memberikan status terstruktur tanpa isi sensitif di log. Pratinjau dapat berupa draf teks dan PDF sementara yang diberi label draf. Pengguna bisa memeriksa sendiri bila host tidak bisa menampilkan gambar.

**Komponen:**

| Komponen | Tanggung jawab dan batas |
|---|---|
| SKILL.md dan panduan | Deteksi maksud Indonesia/Inggris, tanya jawab, aturan fakta, pencocokan posisi dan persetujuan. Frontmatter portabel `name: cv-creator` dan `description`; panduan detail dimuat sesuai kebutuhan |
| Importir | Ekstraksi teks PDF lokal (kandidat PDF.js) dan DOCX (kandidat Mammoth mode teks), validasi tipe nyata, batasi halaman/besar ZIP hasil dekompresi/waktu. Nonaktifkan akses sumber eksternal, makro dan skrip; jangan merender HTML tak tepercaya |
| Model dan validator | JSON Schema untuk profil dan lamaran, pemeriksaan referensi ID, tanggal, bahasa, kontak, jalur berkas, tautan dan penanda draf. Bukan mesin yang bisa membuktikan kebenaran seluruh klaim |
| Referensi proyek | Panduan GitHub MCP dan pembaca tautan di host; modul lokal menyaring entri yang dikonfirmasi. Tidak menyertakan token, SDK GitHub, atau server MCP wajib |
| Penyusun blok | Bentuk satu urutan heading, paragraf, entri dan poin tanpa tautan dari lamaran. Kedua renderer menerima blok yang sama sehingga konten tidak menyimpang |
| Renderer PDF | Kandidat PDFKit dengan font lokal tertanam, pengukuran teks, wrapping, pemisahan halaman terkontrol dan teks bisa dipilih, tanpa anotasi tautan |
| Renderer DOCX | Kandidat `docx` dengan style paragraf, list asli, keep-with-next, pengaturan ukuran halaman dan fallback font. Jangan membuat DOCX dari gambar PDF. Pergeseran pagina antar aplikasi mungkin terjadi |
| QA dan distribusi | Ekstrak teks hasil dan bandingkan dengan blok sumber, render seluruh halaman uji, bandingkan dengan acuan sintetis, kemas artefak per host dari hasil build yang sama |

**Keputusan yang diserahkan kepada implementer:** versi pustaka yang lulus uji kompatibilitas/lisensi, bundler, font sans-serif yang mengizinkan distribusi, toleransi visual setelah persetujuan sampel, dan detail modul internal. Sebelum mengunci pustaka, buktikan ekspor PDF dan DOCX dari instalasi yang sudah dipindah, bukan dari lingkungan pengembangan. Pisahkan dependensi uji render Office dari dependensi runtime.

```text
skills/cv-creator/
  SKILL.md                  sumber instruksi tunggal
  references/               wawancara, penulisan, industri, template, QA
  assets/                   template, font dan lisensi
  scripts/                  bundle CLI yang dihasilkan saat build paket
src/                        import, model, layout, pdf, docx, pemeriksaan
packaging/                  installer, pembuat paket, manifest per host
tests/                      profil sintetis, integrasi, regresi visual, host
docs/                       panduan penggunaan, dukungan dan catatan pengujian
dist/                       hasil build yang tidak diedit manual
```

### Privasi dan kegagalan

- File diimpor dan diekspor oleh skrip lokal tanpa telemetri, unduhan font atau panggilan jaringan. Bedakan ini dari layanan AI host, yang dapat memproses teks percakapan sesuai pengaturannya. Jelaskan opsi menyamarkan identitas sebelum menyerahkan data kepada model. Jangan mengirim konten ke layanan pihak ketiga tambahan.
- Gunakan direktori sementara unik dengan izin terbatas, bersihkan pada sukses maupun gagal. Jangan simpan profil lintas sesi tanpa opt-in. Jangan masukkan data asli ke git, log, nama contoh, metadata PDF/DOCX atau snapshot uji. Hapus hanya berkas sementara yang dibuat oleh proses terkait.
- Jika izin ditolak, jangan meminta bypass atau memalsukan keberhasilan. Jika tidak ada renderer untuk pemeriksaan visual, laporkan `belum diperiksa` dan berikan langkah manual. Jika parsing tidak lengkap, pertahankan sumber asli, minta koreksi, dan blokir ekspor klaim yang belum jelas.

## 7. Urutan pengerjaan dan bukti penerimaan

Tahapan berikut adalah rencana kerja produk. Implementasi dimulai sesudah rancangan disetujui. Setiap tahap dimulai dari kasus gagal atau contoh harapan, lalu fungsi minimum, pengujian ulang dan pemeriksaan regresi.

| Tahap | Pekerjaan | Syarat selesai |
|---|---|---|
| 0. Tetapkan acuan | Ukur ukuran halaman PDF kedua secara lokal, petakan hierarki, buat profil sintetis sebanding dan matriks host/OS | Pedoman visual dan data uji anonim tersedia; tidak ada informasi pribadi dalam repositori |
| 1. Uji pemasangan paling awal | Buat skill minimum dengan panduan pendamping, paket portabel, mode doctor dan install/uninstall proyek | Empat host utama benar-benar memuat instruksi dan satu referensi dari folder yang dipindah; catat hambatan sebelum mengerjakan template |
| 2. Data dan percakapan | Kontrak profil, sumber dan lamaran, impor, validasi, alur buat/perbarui/audit/sesuaikan | Kasus data minim, konflik, PDF scan, instruksi berbahaya di dokumen dan permintaan mengarang angka ditangani tanpa klaim palsu |
| 2a. Penemuan proyek | Alur GitHub MCP, pembaca tautan, masukan manual, konfirmasi per proyek, pemisahan data sumber | Alur baca dan tanpa MCP menghasilkan entri yang setara bila fakta sama. Tidak ada data sumber yang diteruskan ke CV. Uji artefak dilanjutkan pada tahap 3 dan 4 |
| 3. Irisan lengkap ATS Classic | Susun blok, render kedua format, pratinjau, pemenggalan halaman serta uji ekstraksi | Satu profil sintetis menghasilkan kedua format yang bisa dibaca dan diedit sesuai fungsinya; bandingkan visual dengan referensi dan minta tinjauan sebelum memperluas template |
| 4. Variasi isi dan tampilan | Tambah Tech, Corporate, Creative, aturan industri dan tingkat karier, bahasa ID/EN, profil induk dan versi lamaran | Empat template × dua bahasa × dua profil pendek/panjang menghasilkan 16 pasangan dokumen; perubahan template tidak menambah atau menghilangkan fakta yang dipilih |
| 5. Kemasan dan siklus hidup | Dukungan scope user, deteksi konflik, upgrade, rollback, katalog dan plugin native, panduan manual | Simulasi install ulang, upgrade, uninstall parsial, interupsi, file lokal berubah, folder bersama, permission denied dan direktori ber-spasi lulus di sandbox |
| 6. Uji host dan rilis | Uji paket final di lingkungan bersih, dokumentasikan hasil dan batas dukungan. Susun ZIP, checksum, panduan langkah awal, pemecahan masalah serta catatan perubahan | Matriks kompatibilitas berisi bukti per versi; jangan menyatakan kompatibel pada target gagal/belum dijalankan. Publikasi eksternal memerlukan izin tersendiri |

### Matriks verifikasi

1. **Unit dan integrasi offline:** jalankan di Windows, macOS, Linux dengan Node 22 dan 24, tanpa instalasi global. Uji path Unicode, spasi, nama berkas OS terlarang, tanggal sebagian, judul panjang, URL panjang, konflik ID, izin terbatas dan sumber rusak. Jalankan dari folder selain root plugin dan tanpa akses `node_modules` pengembangan.
2. **Penemuan host:** gunakan workspace sekali pakai dengan home/profil terisolasi atau VM. Uji instalasi proyek dan pengguna secara terpisah, lalu skenario `all`. Sesi baru harus menemukan satu skill efektif yang benar. Minta skill membaca nilai unik dari referensi uji yang tidak diberikan di prompt, lalu cek jejak pemuatan dan keluaran. File `SKILL.md` yang sekadar ada belum cukup. Uji akses dari subdirektori dan pastikan scope proyek tidak bocor ke proyek lain.
3. **End-to-end empat host:** buat CV sintetis ID dan EN, pilih salah satu lowongan contoh, koreksi satu fakta, ekspor PDF/DOCX sesudah persetujuan. Verifikasi kedua executable OpenCode bila tersedia, setidaknya satu kali masing-masing. Setelah pembaruan, ulangi pemuatan dan ekspor; setelah uninstall, verifikasi skill hilang hanya dari scope yang dihapus. Gunakan kredensial dan model hanya dengan izin, jangan jalankan pada akun asli tanpa persetujuan.
4. **Mutu dokumen:** cek urutan nama, kontak, bagian dan poin dari teks PDF serta DOCX; email dan nomor telepon tetap utuh sebagai teks, tidak ada URL sumber, hyperlink aktif, karakter hilang, halaman kosong, tumpang tindih, judul menggantung, atau font di bawah minimum. Periksa seluruh halaman render contoh di kedua format; uji DOCX di Word Windows dan LibreOffice, catat aplikasi dan versi. Teks harus konsisten walau pagination berbeda. Jangan mengklaim hasil ATS dari tes salin teks saja.
5. **Kebenaran penulisan:** uji kasus tanpa skill sebagai pembanding, lalu dengan skill. Gunakan kandidat fiktif berlabel uji: mahasiswa tanpa magang, profesional senior, QA/developer dari profil sama, admin, kreatif, serta pelamar kesehatan tanpa nomor lisensi. Periksa entri terpilih dan setiap klaim terhadap sumber; nilai temuan secara deskriptif, bukan skor penerimaan.
6. **Matriks rilis:** catat `host + versi | OS | Node | jalur instalasi | scope | discovery | aktivasi | PDF | DOCX | update | uninstall | bukti/tanggal`. Status per kolom: lulus, gagal, terblokir atau belum diuji. Prioritas pertama Windows pada empat host, lalu macOS/Linux. Syarat rilis penuh Windows: semua host utama lulus jalur portabel proyek dan pengguna. Paket native dilabeli terpisah dan hanya dirilis setelah lulus jalurnya sendiri. Dilarang menandai host tambahan lulus berdasarkan kompatibilitas folder saja.

7. **Referensi proyek:** uji GitHub MCP baca-saja, akses terbatas dan tanpa MCP secara terpisah di setiap host. Gunakan penanda sumber sintetis untuk memeriksa teks, anotasi, metadata PDF, XML, relasi dan properti DOCX pada 16 pasangan dokumen. Jangan melaporkan dukungan MCP langsung bila yang diuji hanya simulasi.

## 8. Sumber kontrak host

Dokumentasi publik yang diperiksa 19 Desember 2026. Ulangi pengecekan pada versi target sebelum rilis; dokumentasi terbaru dapat berbeda dari CLI lokal.

- [GitHub MCP Server](https://github.com/github/github-mcp-server#readme) untuk mode `--read-only` dan alat `search_repositories`, `get_file_contents`, `search_pull_requests`, `pull_request_read`, `list_commits`. Nama yang muncul dan izin dapat berbeda antar-host.
- [Agent Skills: spesifikasi](https://agentskills.io/specification) untuk metadata, struktur folder dan referensi relatif.
- [Claude Code: skills](https://code.claude.com/docs/en/skills) dan [plugins](https://code.claude.com/docs/en/plugins) untuk scope, folder plugin dan marketplace.
- [Codex: skills](https://developers.openai.com/codex/skills/) dan [kemasan plugin](https://developers.openai.com/codex/plugins/build/) untuk `.agents/skills`, pemanggilan `$`, manifest dan katalog lokal.
- [OpenCode: skills](https://opencode.ai/docs/skills/) untuk prioritas `.claude`, `.agents`, `.opencode`, lokasi pengguna dan ID folder.
- [Antigravity: agent skills](https://antigravity.google/docs/skills), [pengemasan](https://antigravity.google/docs/build-plugins), [pengelolaan plugin](https://antigravity.google/docs/plugins) untuk CLI dan instalasi plugin lokal.
- [Gemini CLI: skills](https://geminicli.com/docs/cli/skills/) dan [VS Code: lokasi Agent Skills](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference#_skill-locations) untuk target tambahan.
