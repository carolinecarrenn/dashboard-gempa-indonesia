# Dashboard Gempa Bumi Indonesia
> Visualisasi 143.188 kejadian gempa bumi di wilayah Indonesia dan sekitarnya (November 2008 – Juli 2026), bersumber dari katalog gempa BMKG yang dihimpun di Kaggle.

🔗 Demo: https://nama-kelompok.vercel.app  <!-- ganti dengan link Vercel -->

## Isi Dashboard
- Chart 1: Scatter Plot — peta sebaran episenter gempa M ≥ 5 (bujur vs lintang) di atas garis pantai Indonesia; ukuran titik = magnitudo, warna = kelas kedalaman
- Chart 2: Line Chart — jumlah gempa tercatat per tahun (2008–2026); tahun dengan data tidak setahun penuh ditandai garis putus-putus
- Chart 3: Bar Chart — jumlah gempa per kelas kedalaman (dangkal < 70 km, menengah 70–300 km, dalam > 300 km)
- Chart 4: Pie Chart — proporsi gempa berdasarkan kategori magnitudo (< 3, 3–3,9, 4–4,9, 5–5,9, ≥ 6)
- Chart 5: Bar Chart (horizontal) — 10 wilayah dengan jumlah gempa terbanyak
- Chart 6: Bar Chart — distribusi jumlah gempa per bulan
- Kartu KPI: jumlah gempa, magnitudo terbesar (lokasi & tanggal), rata-rata magnitudo, rata-rata kedalaman
- Judul utama dan judul tiap chart berupa temuan yang dihitung otomatis dari data dan ikut berubah sesuai filter
- Fitur interaktif: tooltip saat hover di semua chart, dropdown filter tahun (semua chart, KPI, dan judul ter-update otomatis), toggle dataset dengan klik legend (pie chart dan peta sebaran)
- Animasi: animasi entrance bawaan Chart.js, count-up angka KPI dari 0 ke nilai akhir, dan fade-in bertahap tiap bagian dengan CSS @keyframes

## Sumber Data
- Nama dataset: Earthquakes in Indonesia (katalog gempa BMKG), file `katalog_gempa_v2.tsv`, dihimpun oleh Agapitus Keyka Vigiliant, lisensi CC BY 4.0
- URL sumber: https://www.kaggle.com/datasets/kekavigi/earthquakes-in-indonesia (data asli: https://repogempa.bmkg.go.id/)
- Garis pantai peta: Natural Earth 1:50m Land (public domain), https://www.naturalearthdata.com/ — diolah dengan `scripts/basemap.py` menjadi `data/peta_daratan.js`

File mentah (±30 MB) diringkas dengan `scripts/preprocess.py` (Python + pandas) menjadi `data/gempa_data.js` (±110 KB), yaitu data yang disimpan langsung sebagai objek JavaScript: difilter ke koordinat lintang −11° s/d 6° dan bujur 94° s/d 142°, lalu dihitung ringkasan per tahun.

Catatan: kotak koordinat juga mencakup sebagian negara tetangga, dan kenaikan jumlah gempa antar tahun sebagian dipengaruhi bertambahnya sensor BMKG. Grafik menunjukkan gempa yang *tercatat*, bukan frekuensi gempa sebenarnya.

## Cara Jalankan di Lokal
# Jalur A (static):
Buka index.html langsung di browser (atau pakai Live Server di VS Code)

# Jalur B (server):
Tidak digunakan. Project ini situs statis tanpa `package.json` / `npm`.

## Teknologi
- Chart.js 4.4.1 (visualisasi)
- HTML + CSS + JavaScript
- Python + pandas + shapely (preprocessing data dan garis pantai)
- Vercel (deployment)

## Anggota
- Nama 1 (NIM)
- Nama 2 (NIM) ← hapus jika individu
