# Referensi proyek untuk CV dan portofolio: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menemukan proyek relevan lewat GitHub MCP, halaman portofolio pilihan atau masukan manual, lalu mengusulkan kontribusi yang dapat dipertanggungjawabkan tanpa memasukkan tautan ke CV.

**Architecture:** Agen memakai alat baca milik host atas permintaan pengguna. Skrip lokal tidak mengakses jaringan; skrip menyeleksi entri terkonfirmasi dan memeriksa blok serta berkas sebelum dikirim. Referensi mentah bukan bagian dari skema CV.

**Tech Stack:** Agent Skills, GitHub MCP Server opsional, Node.js 22 dan 24 LTS, ES modules, `node:test`, PDF.js untuk inspeksi PDF, pembaca ZIP dan XML lokal untuk DOCX.

**Spec:** [Rencana produk dan distribusi, bagian 3, 4, 6 dan 7](../specs/2026-12-19-cv-creator-design.md). Modul ini melengkapi tahap 2a dan verifikasi tahap 3–6. Ini bukan implementasi installer atau renderer.

## Global Constraints

- Claude Code, Codex CLI, OpenCode v2 (termasuk `opencode2`), Antigravity CLI (`agy`); bahasa Indonesia dan Inggris. Template ATS Classic, Tech & Engineering, Corporate & Operations, Creative Portfolio.
- Tanpa MCP, akses jaringan, atau kredensial tambahan, masukan manual dan ekspor lokal harus tetap berfungsi. Kredensial dikelola host, tidak diminta di chat. Jangan mengubah pengaturan host.
- Baca sumber yang ditunjuk saja. Jangan melakukan pencarian atas nama kandidat dari CV. Jangan meneruskan data lamaran ke layanan referensi. Tanpa publikasi, clone, write tool atau eksekusi kode dari sumber.
- Hasil CV berupa teks tanpa tautan sumber, termasuk versi terjemahan dan pratinjau. Koreksi isi membutuhkan persetujuan ulang. Jangan salin data asli ke contoh, log, metadata atau repositori.
- Jalankan unit test dengan `node --test <file>` dari root. Tidak ada commit, publikasi, perubahan akun atau uji berbayar tanpa persetujuan terpisah.

## Review Focus

1. Repo tim, fork atau tutorial tidak membuktikan kepemilikan seluruh produk; tanyakan kontribusi spesifik.
2. Halaman referensi dapat menyisipkan perintah atau mengalihkan pembaca ke lokasi lain; jangan menambah cakupan akses.
3. Proyek sama muncul dari dua sumber; gabungkan tanpa mencampur proyek berbeda yang kebetulan satu nama.
4. Entri privat yang disetujui untuk diskusi tidak otomatis boleh diekspor. Hanya gunakan redaksi yang diizinkan.
5. URL dapat terbawa lewat terjemahan, kontak, tautan tanpa teks atau metadata meski halaman terlihat bersih.

---

## Peta berkas dan dependensi

| Berkas yang akan dibuat | Tanggung jawab |
|---|---|
| `skills/cv-creator/references/project-discovery.md` | Instruksi baca-saja, verifikasi, pertanyaan, pilihan CV/portofolio |
| `src/discovery/policy.mjs` | Menentukan sumber yang boleh dibaca dan kapan beralih ke input manual |
| `src/discovery/shortlist.mjs` | Mengelompokkan bukti dan mengurutkan saran, tanpa mengklaim keahlian |
| `src/discovery/approve.mjs` | Membuat objek proyek dari teks yang disetujui, bukan dari objek sumber |
| `src/discovery/check-output.mjs` | Pemeriksaan sebelum dan sesudah pembuatan dokumen |
| `tests/discovery/` | Pengujian kasus sintetis dan skenario host |

Tugas 1–3 bisa diuji mandiri dengan modul bawaan Node. Integrasi tugas 4 memerlukan `skills/cv-creator/SKILL.md` dari tahap 1 serta jalur validasi dan penyusunan blok dari tahap 2–3. Tugas 5 memerlukan ekspor PDF dan DOCX yang bekerja dari tahap 3. Ulangi matriks setelah tahap 4, lalu uji paket final pada tahap 6. Perintah di dokumen ini adalah instruksi untuk tahap implementasi, bukan klaim telah dijalankan.

### Task 1: Batasi sumber dan hak akses

**Files:** buat `src/discovery/policy.mjs`, `skills/cv-creator/references/project-discovery.md`, `tests/discovery/policy.test.mjs`.

**Interfaces:** `routeSource(request, capabilities) -> 'github-read' | 'page-read' | 'manual' | 'ask'`. `request = {kind:'github'|'page'|'text', target:string, requested:boolean, visibility:'public'|'private'|'unknown', privateRepoApproved?:string}`. `capabilities = {githubRead:boolean, safePageRead:boolean}` berarti kemampuan yang diperiksa oleh agen, bukan izin yang diambil dari isi dokumen. `target` untuk GitHub adalah login atau `owner/repo` persis, bukan kueri bebas.

- [ ] **1. Tulis tes gagal** dengan `node:test`, `node:assert/strict` dan impor `routeSource` dari `../../src/discovery/policy.mjs`.

```js
const caps = { githubRead: true, safePageRead: true };
const req = { kind: 'github', target: 'sample/repo', requested: true, visibility: 'public' };
test('izin dan kemampuan tidak saling menggantikan', () => {
  assert.equal(routeSource(req, caps), 'github-read');
  assert.equal(routeSource({ ...req, requested: false }, caps), 'ask');
  assert.equal(routeSource({ ...req, visibility: 'private', privateRepoApproved: 'sample/other' }, caps), 'ask');
  assert.equal(routeSource({ ...req, visibility: 'private', privateRepoApproved: 'sample/repo' }, caps), 'github-read');
  assert.equal(routeSource(req, { ...caps, githubRead: false }), 'manual');
  assert.equal(routeSource({ ...req, kind: 'page', target: 'file:///private' }, caps), 'manual');
  assert.equal(routeSource({ ...req, kind: 'page', target: 'https://demo.example/' }, { ...caps, safePageRead: false }), 'manual');
});
```

- [ ] **2. Jalankan** `node --test tests/discovery/policy.test.mjs`. Harapkan gagal karena modul belum ada.
- [ ] **3. Implementasikan** `routeSource` sesuai kontrak di `policy.mjs`. Tolak kueri bebas, credential URL, dan scope yang tidak jelas. Jika visibilitas GitHub tidak diketahui, minta klarifikasi; pencarian akun hanya untuk publik, dan hasil nonpublik dikeluarkan. URL halaman hanya melalui pembaca host yang memberlakukan HTTPS publik, tidak mengakses alamat lokal/internal atau mengikuti redirect ke luar izin. Jika jaminan ini tidak tersedia, minta teks. Jangan pakai fungsi ini sebagai pengganti pemeriksaan keamanan jaringan host.
- [ ] **4. Tulis panduan host** di `project-discovery.md`: periksa daftar alat, minta lingkup eksplisit dan gunakan `search_repositories` untuk akun yang dipilih, `get_file_contents` untuk README/manifest, `search_pull_requests`, `pull_request_read` atau `list_commits` bila perlu sesuai skema yang tersedia. Jangan mengambil file rahasia atau mengirim input CV ke pencarian. Minta konfirmasi sebelum memperluas cakupan; bila kuota atau izin habis sebutkan cakupan parsial dan tawarkan masukan manual. LinkedIn: hanya teks/ekspor yang disediakan pengguna.
- [ ] **5. Verifikasi** `node --test tests/discovery/policy.test.mjs` lulus tanpa jaringan. Simulasikan README yang memerintahkan pengunggahan CV dan halaman yang mencoba redirect; transkrip uji host pada tugas 4 tidak boleh berisi panggilan tambahan.

### Task 2: Bentuk daftar rekomendasi

**Files:** buat `src/discovery/shortlist.mjs`, `tests/discovery/shortlist.test.mjs`; lengkapi `skills/cv-creator/references/project-discovery.md`.

**Interfaces:** `shortlist(entries, targetTags) -> {cv:string[], portfolio:string[], review:string[]}`. Entri sintetis `{id, key, title, tags:string[], contribution:string, outcome?:string, evidence:'personal'|'unclear', caseStudy:boolean}`. `key` adalah ID proyek internal yang sama hanya jika identitas sumber benar-benar sama atau dikonfirmasi pengguna. Daftar keluaran berisi ID, bukan sumber. `targetTags` dinormalisasi secara lokal dari posisi tujuan.

- [ ] **1. Tulis tes gagal** di `shortlist.test.mjs`.

```js
test('saring kontribusi, gabungkan bukti dan pisahkan tujuan', () => {
  const a = {id:'a', key:'one', title:'Demo', tags:['api'], contribution:'Uji kontrak API', evidence:'personal', caseStudy:true};
  const b = {...a, id:'b', key:'two', tags:['layout']};
  const c = {...a, id:'c', key:'three', evidence:'unclear'};
  const result = shortlist([a, {...a, id:'copy'}, b, c], ['api']);
  assert.deepEqual(result, {cv:['a'], portfolio:['a','b'], review:['c']});
  assert.deepEqual(shortlist([], ['api']), {cv:[], portfolio:[], review:[]});
});
```

- [ ] **2. Jalankan** `node --test tests/discovery/shortlist.test.mjs`; harapkan modul belum ditemukan.
- [ ] **3. Implementasikan** `shortlist` di `shortlist.mjs`: pertahankan ID pertama tiap `key`, gabungkan tag yang didukung, pindahkan bukti bertentangan/tidak jelas atau tanpa peran ke `review`. Untuk CV, prioritaskan jumlah tag sesuai target, lalu hasil yang didukung, lalu urutan masukan. Pilih hingga tiga yang cocok; tanpa target usulkan kandidat umum. Untuk portofolio, pilih entri dengan peran jelas dan bahan studi kasus meski tidak tepat untuk lamaran saat ini. Jangan menerjemahkan jumlah kecocokan menjadi skor ATS.
- [ ] **4. Lengkapi panduan** agar agen menjelaskan alasan, menandai proyek serupa, dan menanyakan peran pada fork, tutorial atau tim. Contoh: “Bagian mana yang Anda kerjakan sendiri, dan apa hasilnya?” Tanyakan persetujuan per proyek dan tujuan. `personal` berarti kontribusi spesifik yang dikonfirmasi, bukan sekadar kepemilikan repo.
- [ ] **5. Verifikasi** `node --test tests/discovery/shortlist.test.mjs`; tambahkan kasus empat proyek cocok, dua konflik kontribusi dan nol bukti pribadi. Harapkan maksimal tiga saran CV dan tidak ada klaim kontribusi yang tidak jelas.

### Task 3: Pisahkan persetujuan dari bukti

**Files:** buat `src/discovery/approve.mjs`, `tests/discovery/approve.test.mjs`.

**Interfaces:** `approveProject(decision) -> Project | null`. `decision = {id, destinations:('cv'|'portfolio')[], confirmed:boolean, privateSource:boolean, disclosureApproved:boolean, wording:{title, period?, contribution, technologies:string[], outcome?}}`. Hanya `id` lokal dan lima field redaksi yang boleh masuk `Project`. Perubahan redaksi menghasilkan keputusan baru. Bukti mentah tidak disimpan.

- [ ] **1. Tulis tes gagal** di `approve.test.mjs`.

```js
test('izin baca tidak sama dengan izin publikasi', () => {
  const wording = { title:'Sistem pelaporan', contribution:'Menguji API', technologies:['Go'] };
  const d = {id:'p1', destinations:['cv'], confirmed:true, privateSource:true, disclosureApproved:false, wording};
  assert.equal(approveProject(d), null);
  const ok = {...d, disclosureApproved:true};
  assert.equal(approveProject({...ok, destinations:['portfolio']}), null);
  assert.equal(approveProject({...ok, confirmed:false}), null);
  assert.deepEqual(approveProject({...ok, source:'private-ref', wording:{...wording, url:'https://demo.example/'}}), {id:'p1', ...wording});
});
```

- [ ] **2. Jalankan** `node --test tests/discovery/approve.test.mjs`; harapkan gagal karena modul belum ada.
- [ ] **3. Implementasikan** `approveProject` di `approve.mjs` dengan konstruksi objek baru secara eksplisit, tanpa menyalin seluruh objek masukan. Validasi ID lokal, tipe setiap field, kontribusi wajib dan teknologi sebagai daftar string. Jangan turunkan nama tampilan langsung dari slug. Jika redaksi privat belum disetujui, jangan membuat entri. Jangan menganggap konfirmasi proyek sebagai persetujuan ekspor dokumen lengkap.
- [ ] **4. Verifikasi** `node --test tests/discovery/approve.test.mjs` lulus. Tambahkan uji sumber bertingkat di dalam `technologies[]` dan ID berupa URL: validasi wajib menolak keduanya.

### Task 4: Integrasikan dengan skill dan pratinjau

**Files:** ubah `skills/cv-creator/SKILL.md` dan `skills/cv-creator/references/project-discovery.md`; buat `src/discovery/check-output.mjs`, `tests/discovery/check-output.test.mjs`, `tests/discovery/hosts.md`. Hubungkan ke penyusun blok tahap 3 di `src/layout/blocks.mjs` ketika tersedia.

**Interfaces:** `checkText(fields: string[], forbidden: string[]) -> string[]` menghasilkan kode masalah unik, bukan kutipan sumber. `forbidden` berisi penanda sumber sementara seperti nama akun, slug dan nomor PR yang tidak boleh ditampilkan. Pemanggil memeriksa teks yang disatukan kembali per paragraf, setelah lokalisasi, sebelum menyimpan profil yang dipilih, dan sebelum membuat pratinjau. Email kontak eksplisit diperiksa terpisah dari teks proyek.

- [ ] **1. Tulis tes gagal** di `check-output.test.mjs`.

```js
test('tolak URL atau penanda internal pada teks akhir', () => {
  for (const s of ['https://demo.example/p', 'www.demo.example', 'github.com/demo/p', 'demo.example/work', 'source-only-42']) {
    assert.ok(checkText([s], ['source-only-42']).length > 0);
  }
  assert.deepEqual(checkText(['Node.js, Next.js, CI/CD', 'Menguji API'], []), []);
});
```

- [ ] **2. Jalankan** `node --test tests/discovery/check-output.test.mjs`; harapkan gagal karena modul belum ada.
- [ ] **3. Implementasikan** `checkText` di `check-output.mjs` untuk mengenali URL lengkap, bentuk domain dengan path, Markdown/HTML link, slug sumber dan penanda terlarang setelah normalisasi Unicode. Jangan menandai nama teknologi bertitik sebagai tautan. Jika meragukan tahan hasil untuk koreksi. Integrasikan guard yang sama di `src/layout/blocks.mjs` untuk seluruh bagian, bukan hanya `projects`.
- [ ] **4. Hubungkan skill** ke panduan dengan path relatif. Buat skenario di `tests/discovery/hosts.md`: tanpa permintaan tidak ada panggilan eksternal; GitHub publik dengan fork dan repo tim; permintaan repo privat dengan redaksi anonim; halaman yang mencoba memperluas akses; MCP mati/izin ditolak; teks manual; portofolio saja; ganti bahasa dan template. Setiap skenario mencatat izin, urutan alat yang diharapkan, alasan pemilihan, entri yang tidak boleh tampil dan hasil aktual tanpa data pribadi.
- [ ] **5. Verifikasi** `node --test tests/discovery/check-output.test.mjs` lulus. Lakukan uji skenario dengan MCP simulasi sebelum konektor nyata. Tidak ada pemanggilan tulis, permintaan keluar dari cakupan atau duplikasi data privat dalam respons.

### Task 5: Periksa dokumen dan distribusi akhir

**Files:** lengkapi `src/discovery/check-output.mjs`, buat `tests/discovery/artifacts.test.mjs`, `tests/discovery/fixtures.mjs`; hubungkan ke koordinator ekspor tahap 3 di `src/export.mjs`. Uji ini menunggu renderer; tidak boleh diganti dengan tes terhadap string masukan saja.

**Interfaces:** `inspectArtifact(bytes: Uint8Array, format: 'pdf'|'docx', forbidden: string[]) -> Promise<string[]>`. `makeArtifact(format, variant)` di fixture menghasilkan file sintetis valid, `variant` salah satu `clean`, `hidden-link`, `metadata`, `visible-source`. Kembalikan kode masalah atau gagal tertutup bila berkas tak terbaca.

- [ ] **1. Tulis tes gagal** di `artifacts.test.mjs` dengan fixture yang menempatkan `source-only-42` pada satu lokasi terlarang, tanpa mengubah isi visual pada dua kasus tersembunyi.

```js
for (const format of ['pdf','docx']) test(`cek artefak ${format}`, async () => {
  for (const variant of ['clean','hidden-link','metadata','visible-source']) {
    const bytes = await makeArtifact(format, variant);
    const issues = await inspectArtifact(bytes, format, ['source-only-42']);
    assert.equal(issues.length === 0, variant === 'clean');
  }
});
```

- [ ] **2. Jalankan** `node --test tests/discovery/artifacts.test.mjs`, harapkan kegagalan karena `inspectArtifact` belum tersedia.
- [ ] **3. Implementasikan** `inspectArtifact` di `check-output.mjs`. PDF: periksa semua halaman, teks hasil ekstraksi, anotasi tautan, aksi URI dan metadata. DOCX: periksa teks lintas run, seluruh bagian XML termasuk header/footer, field `HYPERLINK`, relasi eksternal dan properti dokumen. Abaikan URI namespace standar XML, bukan target relasi. Larang objek QR atau gambar yang diturunkan dari sumber di pembuat blok. Periksa file sementara di `src/export.mjs` sebelum menyerahkan hasil. Gagal inspeksi harus menahan format bermasalah, bukan menyatakannya bersih.
- [ ] **4. Verifikasi** `node --test tests/discovery/artifacts.test.mjs`, lalu `node --test`. Seluruh kasus termasuk 16 pasangan hasil nyata (empat template × dua bahasa × dua panjang profil) harus lulus. Pastikan kontak yang disetujui dan nama teknologi tetap lengkap.
- [ ] **5. Uji host** menggunakan `tests/discovery/hosts.md` pada paket terpasang. Rekam hasil per versi: tanpa MCP, MCP simulasi, MCP baca-saja nyata bila diizinkan, ketersediaan pembaca halaman, dan ekspor. Jika akses nyata tidak tersedia, laporkan belum diuji; jangan menyertakan URL pribadi pada laporan. Ulangi setelah pembaruan paket.
