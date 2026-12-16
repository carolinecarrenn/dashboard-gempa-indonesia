# Dashboard Gempa Bumi Indonesia

Dashboard visualisasi data interaktif yang menyajikan 143.188 kejadian gempa bumi di wilayah Indonesia dan sekitarnya pada periode 1 November 2008 hingga 14 Juli 2026. Data bersumber dari katalog gempa Badan Meteorologi, Klimatologi, dan Geofisika (BMKG) yang dihimpun melalui Kaggle.

Dashboard ini bertujuan membantu pengguna memahami persebaran episenter, tren tahunan, kedalaman, magnitudo, serta distribusi kejadian gempa berdasarkan wilayah dan bulan.

**Demo:** [Dashboard Gempa Bumi Indonesia](https://dashboard-gempa-indonesia-six.vercel.app/)

## Tampilan Dashboard

![Tampilan Dashboard Gempa Bumi Indonesia](./screenshot-dashboard.png)

## Isi Dashboard

| No. | Jenis visualisasi | Keterangan |
| --- | --- | --- |
| 1 | Scatter Plot | Persebaran episenter gempa M ≥ 5 berdasarkan bujur dan lintang. Ukuran titik menunjukkan magnitudo, sedangkan warna menunjukkan kategori kedalaman. |
| 2 | Line Chart | Tren jumlah gempa tercatat per tahun (2008–2026). Segmen garis yang berkaitan dengan tahun parsial ditampilkan putus-putus. |
| 3 | Bar Chart | Distribusi gempa berdasarkan kategori kedalaman: dangkal, menengah, dan dalam. |
| 4 | Pie Chart | Proporsi gempa berdasarkan kategori magnitudo: < 3; 3–3,9; 4–4,9; 5–5,9; dan ≥ 6. |
| 5 | Horizontal Bar Chart | Sepuluh wilayah dengan jumlah gempa tercatat terbanyak. |
| 6 | Bar Chart | Distribusi jumlah kejadian gempa berdasarkan bulan kalender. |

Dashboard juga menampilkan empat indikator utama (KPI):

- Jumlah kejadian gempa.
- Magnitudo terbesar beserta lokasi dan tanggal kejadian.
- Rata-rata magnitudo.
- Rata-rata kedalaman.

## Fitur Utama

- **Filter tahun:** memperbarui KPI, data peta, dan grafik distribusi. Grafik tren tahunan tetap menampilkan seluruh periode dengan penekanan pada tahun yang dipilih.
- **Judul dinamis:** judul utama dan lima judul grafik diperbarui berdasarkan hasil perhitungan data. Judul peta persebaran bersifat tetap.
- **Tooltip interaktif:** menampilkan informasi tambahan ketika kursor diarahkan ke elemen grafik.
- **Legenda interaktif:** memungkinkan pengguna menampilkan atau menyembunyikan kategori pada scatter plot dan pie chart.
- **Animasi:** menggunakan animasi Chart.js, animasi count-up pada KPI, serta fade-in bertahap dengan CSS.
- **Desain responsif:** menyesuaikan tata letak dashboard dengan ukuran layar perangkat.

## Sumber Data

| Sumber | Keterangan |
| --- | --- |
| [Earthquakes in Indonesia — Kaggle](https://www.kaggle.com/datasets/kekavigi/earthquakes-in-indonesia) | Dataset `katalog_gempa_v2.tsv`, dihimpun oleh Agapitus Keyka Vigiliant. Lisensi CC BY 4.0. |
| [BMKG Repository Gempa](https://repogempa.bmkg.go.id/) | Sumber asli katalog gempa. |
| [Natural Earth](https://www.naturalearthdata.com/) | Data daratan Natural Earth 1:50m Land untuk peta dasar. Public domain. |

## Pengolahan Data

Dataset awal berisi 176.384 kejadian gempa. Data diseleksi berdasarkan batas koordinat lintang −11° hingga 6° dan bujur 94° hingga 142°, sehingga diperoleh 143.188 kejadian untuk dashboard.

Pengolahan dilakukan menggunakan Python dan pandas melalui `scripts/preprocess.py`. Prosesnya meliputi konversi tanggal, pengelompokan magnitudo dan kedalaman, agregasi statistik per tahun, serta pemilihan titik episenter dengan magnitudo minimal 5. File mentah berukuran sekitar 30 MB diringkas menjadi `data/gempa_data.js` berukuran sekitar 112 KB.

Data daratan diolah menggunakan Python dan Shapely melalui `scripts/basemap.py`, lalu disimpan dalam `data/peta_daratan.js`.

Kedua file hasil pengolahan dimuat langsung oleh JavaScript di browser, sehingga dashboard tidak membutuhkan backend maupun database.

### Catatan dan Keterbatasan Data

- Batas koordinat mencakup wilayah Indonesia serta sebagian Filipina, Malaysia, Timor Leste, dan Papua Nugini.
- Data tahun 2008 dan 2026 tidak mencakup satu tahun penuh. Beberapa hari juga tidak memiliki data karena kendala pengambilan data.
- Jumlah kejadian yang tercatat dapat dipengaruhi oleh perkembangan jaringan sensor dan kelengkapan katalog. Grafik tidak secara langsung menunjukkan frekuensi gempa yang sebenarnya.
- Nilai magnitudo berasal dari beberapa skala pengukuran. Data tanpa nilai magnitudo tidak disertakan dalam distribusi magnitudo.
- Perbandingan jumlah gempa bulanan bersifat deskriptif, bukan pengujian statistik terhadap pola musiman.
- Pada implementasi saat ini, pengelompokan kedalaman tepat 300 km berbeda antara preprocessing dan scatter plot.

## Teknologi yang Digunakan

- **HTML:** struktur halaman dashboard.
- **CSS:** desain, tata letak, responsivitas, dan animasi.
- **JavaScript:** pengolahan data agregat dan interaktivitas.
- **Chart.js 4.4.1:** visualisasi data.
- **Python, pandas, dan Shapely:** preprocessing data gempa dan peta dasar.
- **Vercel:** deployment dashboard.

## Struktur Folder

```text
dashboard-gempa/
├── index.html
├── style.css
├── script.js
├── README.md
├── .gitignore
├── screenshot-dashboard.png
├── data/
│   ├── gempa_data.js
│   └── peta_daratan.js
└── scripts/
    ├── preprocess.py
    └── basemap.py
```

## Cara Menjalankan di Lokal

1. Unduh atau ekstrak folder proyek.
2. Buka folder `dashboard-gempa`.
3. Buka file `index.html` langsung di browser atau gunakan ekstensi Live Server di Visual Studio Code.
4. Pastikan koneksi internet tersedia untuk memuat Chart.js melalui CDN.

Dashboard merupakan situs statis. Tidak diperlukan instalasi npm, `package.json`, backend, atau database. Python hanya diperlukan apabila ingin melakukan preprocessing ulang.

### Preprocessing Ulang (Opsional)

Siapkan file mentah `katalog_gempa_v2.tsv` dari Kaggle dan `ne_50m_land.geojson` dari Natural Earth. Kedua file mentah tersebut tidak disertakan dalam folder proyek.

Jalankan perintah berikut dari direktori utama proyek:

```bash
pip install pandas shapely
python scripts/preprocess.py katalog_gempa_v2.tsv
python scripts/basemap.py ne_50m_land.geojson
```

## Pengembang

- **Nama:** Caroline Carren Aurelia R
- **NIM:** 2311102174
- **Kelas:** S1 IF 11 02
  
Proyek ini dibuat untuk mata kuliah Visualisasi Data.
