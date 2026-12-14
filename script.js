// Dashboard Gempa Bumi Indonesia — Chart.js
// Data: data/gempa_data.js (objek GEMPA_DATA, hasil scripts/preprocess.py dari katalog BMKG)
//       data/peta_daratan.js (objek DARATAN, garis pantai dari Natural Earth)

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const DEPTH_COLORS = ["#b42318", "#e8a33d", "#1f4e79"]; // dangkal, menengah, dalam
const MAG_COLORS = ["#e7e2d9", "#f2c38b", "#e8853d", "#c4441d", "#7a1408"];
const INK = "#1c1917";
const ACCENT = "#b42318";
const NEUTRAL = "#57534e";

let DATA = null;
const charts = {};

const fmt = (n, d = 0) => n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (a, b) => (b ? (a / b) * 100 : 0);

// ---------- Pengolahan data ----------

// Gabungkan ringkasan beberapa tahun jadi satu
function aggregate(yearKeys) {
  const agg = {
    total: 0, monthly: Array(12).fill(0), depth: [0, 0, 0], mag: Array(5).fill(0),
    regions: {}, magSum: 0, magN: 0, depthSum: 0, max: null,
  };
  yearKeys.forEach((y) => {
    const d = DATA.years[y];
    agg.total += d.total;
    d.monthly.forEach((v, i) => (agg.monthly[i] += v));
    d.depth.forEach((v, i) => (agg.depth[i] += v));
    d.mag.forEach((v, i) => (agg.mag[i] += v));
    Object.entries(d.regions).forEach(([k, v]) => (agg.regions[k] = (agg.regions[k] || 0) + v));
    agg.magSum += d.mag_sum;
    agg.magN += d.mag_n;
    agg.depthSum += d.depth_sum;
    if (d.max_mag !== null && (!agg.max || d.max_mag > agg.max.mag)) {
      agg.max = { mag: d.max_mag, loc: d.max_mag_loc, date: d.max_mag_date };
    }
  });
  return agg;
}

function topRegions(regions, n = 10) {
  return Object.entries(regions).sort((a, b) => b[1] - a[1]).slice(0, n);
}

function selectedYears() {
  const v = document.getElementById("yearFilter").value;
  return v === "all" ? Object.keys(DATA.years) : [v];
}

// Jumlah hari yang tercakup data (untuk rata-rata gempa per hari)
function daysCovered(years) {
  const first = new Date(DATA.meta.first_event);
  const last = new Date(DATA.meta.last_event);
  const start = years.length === 1 ? new Date(Math.max(first, new Date(`${years[0]}-01-01`))) : first;
  const end = years.length === 1 ? new Date(Math.min(last, new Date(`${years[0]}-12-31`))) : last;
  return Math.round((end - start) / 86400000) + 1;
}

// ---------- Animasi count-up ----------

function countUp(el, target, decimals = 0, duration = 1200) {
  const start = Number(el.dataset.current || 0);
  const t0 = performance.now();
  el.dataset.current = target;
  function frame(now) {
    const p = Math.min((now - t0) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
    el.textContent = fmt(start + (target - start) * eased, decimals);
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ---------- Teks dinamis (judul berupa temuan) ----------

function updateTexts(agg, years) {
  const single = years.length === 1;
  const perDay = agg.total / daysCovered(years);
  const partial = DATA.meta.partial_years.map(String);

  document.getElementById("headline").textContent = single
    ? `Sepanjang ${years[0]}, BMKG mencatat rata-rata ${fmt(perDay)} gempa setiap hari`
    : `Indonesia mencatat rata-rata ${fmt(perDay)} gempa setiap hari`;
  document.getElementById("heroPeriod").textContent = single
    ? `${years[0]}${partial.includes(years[0]) ? " (data parsial)" : ""}`
    : `${DATA.meta.first_event.slice(0, 4)}–${DATA.meta.last_event.slice(0, 4)}`;

  // KPI
  countUp(document.getElementById("kpiTotal"), agg.total, 0);
  countUp(document.getElementById("kpiMax"), agg.max ? agg.max.mag : 0, 1);
  countUp(document.getElementById("kpiAvgMag"), agg.magN ? agg.magSum / agg.magN : 0, 1);
  countUp(document.getElementById("kpiAvgDepth"), agg.total ? agg.depthSum / agg.total : 0, 0);
  document.getElementById("kpiTotalSub").textContent = single
    ? `tahun ${years[0]}`
    : `${DATA.meta.first_event} s/d ${DATA.meta.last_event}`;
  document.getElementById("kpiMaxSub").textContent = agg.max ? `${agg.max.loc} · ${agg.max.date}` : "";
  document.getElementById("kpiShallow").textContent = `${fmt(pct(agg.depth[0], agg.total), 1)}% gempa dangkal (< 70 km)`;

  // Judul chart
  const yearKeys = Object.keys(DATA.years).filter((y) => !partial.includes(y));
  const firstFull = yearKeys[0];
  const peak = yearKeys.reduce((a, b) => (DATA.years[b].total > DATA.years[a].total ? b : a));
  const ratio = DATA.years[peak].total / DATA.years[firstFull].total;
  document.getElementById("lineTitle").textContent = single
    ? `${years[0]}: ${fmt(agg.total)} gempa tercatat${partial.includes(years[0]) ? " (data tidak setahun penuh)" : ""}`
    : `Gempa yang tercatat naik ${fmt(ratio, 1)} kali lipat, dari ${fmt(DATA.years[firstFull].total)} (${firstFull}) menjadi ${fmt(DATA.years[peak].total)} (${peak})`;

  document.getElementById("depthTitle").textContent =
    `${fmt(pct(agg.depth[0], agg.total))}% gempa terjadi di kedalaman dangkal`;

  const magKnown = agg.mag.reduce((a, b) => a + b, 0);
  document.getElementById("pieTitle").textContent =
    `${fmt(pct(agg.mag[0] + agg.mag[1], magKnown))}% gempa bermagnitudo di bawah 4`;

  const top = topRegions(agg.regions, 1)[0];
  document.getElementById("regionTitle").textContent = top ? `${top[0]} paling sering mencatat gempa` : "–";

  const max = Math.max(...agg.monthly);
  const min = Math.min(...agg.monthly.filter((v) => v > 0));
  const busiest = MONTHS[agg.monthly.indexOf(max)];
  document.getElementById("monthTitle").textContent = max / min < 1.4
    ? "Tidak ada musim gempa: jumlahnya relatif merata tiap bulan"
    : `Gempa paling banyak tercatat pada bulan ${busiest}`;
  document.getElementById("monthDesc").textContent = single
    ? `Jumlah gempa per bulan pada tahun ${years[0]}.`
    : "Jumlah gempa per bulan kalender, semua tahun digabung.";
}

// ---------- Plugin peta dasar: gambar daratan di belakang titik gempa ----------

const basemapPlugin = {
  id: "basemap",
  beforeDatasetsDraw(chart) {
    if (typeof DARATAN === "undefined") return;
    const { ctx, chartArea, scales } = chart;
    ctx.save();
    ctx.beginPath();
    ctx.rect(chartArea.left, chartArea.top, chartArea.width, chartArea.height);
    ctx.clip();
    ctx.fillStyle = "#ece6db";
    ctx.strokeStyle = "#c9bfae";
    ctx.lineWidth = 0.8;
    DARATAN.forEach((ring) => {
      ctx.beginPath();
      ring.forEach(([lon, lat], i) => {
        const x = scales.x.getPixelForValue(lon);
        const y = scales.y.getPixelForValue(lat);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  },
};

// ---------- Membuat chart ----------

function buildCharts() {
  Chart.defaults.font.family = '"Segoe UI", system-ui, sans-serif';
  Chart.defaults.color = NEUTRAL;
  Chart.defaults.locale = "id-ID";
  Chart.defaults.plugins.tooltip.backgroundColor = INK;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.scale.grid.color = "#eeeae3";

  const yearKeys = Object.keys(DATA.years);
  const partial = DATA.meta.partial_years.map(String);

  // 1. SCATTER — peta sebaran M >= 5
  const [latMin, latMax, lonMin, lonMax] = DATA.meta.bbox;
  charts.map = new Chart(document.getElementById("mapChart"), {
    type: "scatter",
    data: {
      datasets: DATA.meta.depth_labels.map((label, i) => ({
        label, data: [], backgroundColor: DEPTH_COLORS[i] + "a6", borderColor: "#ffffff", borderWidth: 0.6,
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: window.innerWidth < 800 ? 1.4 : 2.5,
      plugins: {
        legend: { position: "top", align: "start", labels: { usePointStyle: true, pointStyle: "circle" } },
        tooltip: {
          callbacks: {
            label: (c) => {
              const p = c.raw;
              return `M ${fmt(p.mag, 1)} · kedalaman ${fmt(p.depth)} km · ${p.year}`;
            },
          },
        },
      },
      scales: {
        x: { min: lonMin, max: lonMax, grid: { display: false }, title: { display: true, text: "Bujur (°BT)" } },
        y: { min: latMin, max: latMax, grid: { display: false }, title: { display: true, text: "Lintang (°)" } },
      },
    },
    plugins: [basemapPlugin],
  });

  // 2. LINE — jumlah gempa per tahun
  charts.line = new Chart(document.getElementById("lineChart"), {
    type: "line",
    data: {
      labels: yearKeys,
      datasets: [{
        label: "Gempa tercatat",
        data: yearKeys.map((y) => DATA.years[y].total),
        borderColor: ACCENT,
        backgroundColor: "rgba(180,35,24,0.08)",
        borderWidth: 2.5,
        fill: true,
        tension: 0.25,
        pointRadius: 4,
        pointBackgroundColor: ACCENT,
        segment: {
          borderDash: (ctx) =>
            partial.includes(yearKeys[ctx.p0DataIndex]) || partial.includes(yearKeys[ctx.p1DataIndex]) ? [6, 4] : undefined,
        },
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (c) => `${fmt(c.parsed.y)} gempa`,
            afterLabel: (c) => (partial.includes(c.label) ? "(data tidak setahun penuh)" : ""),
          },
        },
      },
      scales: { y: { beginAtZero: true, title: { display: true, text: "Jumlah kejadian" } }, x: { grid: { display: false } } },
    },
  });

  // 3. BAR — kelas kedalaman
  charts.depth = new Chart(document.getElementById("depthChart"), {
    type: "bar",
    data: {
      labels: DATA.meta.depth_labels,
      datasets: [{ label: "Jumlah gempa", data: [], backgroundColor: DEPTH_COLORS, borderRadius: 4, barPercentage: 0.7 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${fmt(c.parsed.y)} gempa` } } },
      scales: { y: { beginAtZero: true }, x: { grid: { display: false } } },
    },
  });

  // 4. PIE — kategori magnitudo
  charts.pie = new Chart(document.getElementById("pieChart"), {
    type: "pie",
    data: {
      labels: DATA.meta.mag_labels.map((l) => `M ${l}`),
      datasets: [{ data: [], backgroundColor: MAG_COLORS, borderColor: "#fff", borderWidth: 2 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "right", labels: { usePointStyle: true, pointStyle: "circle" } },
        tooltip: {
          callbacks: {
            label: (c) => {
              const total = c.dataset.data.reduce((a, b) => a + b, 0);
              return `${c.label}: ${fmt(c.parsed)} (${fmt(pct(c.parsed, total), 1)}%)`;
            },
          },
        },
      },
    },
  });

  // 5. BAR horizontal — 10 wilayah terbanyak (batang teratas disorot)
  charts.region = new Chart(document.getElementById("regionChart"), {
    type: "bar",
    data: { labels: [], datasets: [{ label: "Jumlah gempa", data: [], backgroundColor: [], borderRadius: 3 }] },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${fmt(c.parsed.x)} gempa` } } },
      scales: { x: { beginAtZero: true }, y: { grid: { display: false }, ticks: { autoSkip: false, font: { size: 11 } } } },
    },
  });

  // 6. BAR — distribusi per bulan (bulan tersibuk disorot)
  charts.month = new Chart(document.getElementById("monthChart"), {
    type: "bar",
    data: { labels: MONTHS_SHORT, datasets: [{ label: "Jumlah gempa", data: [], backgroundColor: [], borderRadius: 3 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { title: (c) => MONTHS[c[0].dataIndex], label: (c) => `${fmt(c.parsed.y)} gempa` } },
      },
      scales: { y: { beginAtZero: true }, x: { grid: { display: false } } },
    },
  });
}

function depthClass(d) {
  return d < 70 ? 0 : d <= 300 ? 1 : 2;
}

// ---------- Update semua saat filter berubah ----------

function updateAll() {
  const years = selectedYears();
  const agg = aggregate(years);
  updateTexts(agg, years);

  // Peta
  const yearSet = new Set(years.map(Number));
  const buckets = [[], [], []];
  DATA.points.forEach(([lon, lat, mag, depth, year]) => {
    if (yearSet.has(year)) buckets[depthClass(depth)].push({ x: lon, y: lat, mag, depth, year });
  });
  const k = Math.min(1, charts.map.width / 900); // titik lebih kecil di layar sempit
  charts.map.data.datasets.forEach((ds, i) => {
    ds.data = buckets[i];
    ds.pointRadius = buckets[i].map((p) => Math.max(1.5, (p.mag - 4.6) * 3.2 * k));
    ds.pointHoverRadius = buckets[i].map((p) => Math.max(4, (p.mag - 4.6) * 3.2 * k + 2));
  });
  charts.map.update();

  // Line: sorot tahun terpilih
  const keys = Object.keys(DATA.years);
  const single = years.length === 1;
  charts.line.data.datasets[0].pointRadius = keys.map((y) => (single && y === years[0] ? 8 : 4));
  charts.line.data.datasets[0].pointBackgroundColor = keys.map((y) => (single && y !== years[0] ? "#e3b3ae" : ACCENT));
  charts.line.update();

  charts.depth.data.datasets[0].data = agg.depth;
  charts.depth.update();

  charts.pie.data.datasets[0].data = agg.mag;
  charts.pie.update();

  const top = topRegions(agg.regions);
  charts.region.data.labels = top.map(([k]) => k);
  charts.region.data.datasets[0].data = top.map(([, v]) => v);
  charts.region.data.datasets[0].backgroundColor = top.map((_, i) => (i === 0 ? ACCENT : "#a8a29e"));
  charts.region.update();

  // Bulan tersibuk disorot hanya jika memang menonjol (sama dengan logika judul)
  const maxMonth = Math.max(...agg.monthly);
  const minMonth = Math.min(...agg.monthly.filter((v) => v > 0));
  const standsOut = maxMonth / minMonth >= 1.4;
  charts.month.data.datasets[0].data = agg.monthly;
  charts.month.data.datasets[0].backgroundColor = agg.monthly.map((v) => (standsOut && v === maxMonth ? ACCENT : "#a8a29e"));
  charts.month.update();
}

// ---------- Mulai ----------

function init() {
  if (typeof GEMPA_DATA === "undefined") {
    document.querySelector(".container").innerHTML =
      '<p style="color:#b91c1c">Gagal memuat data. Pastikan file data/gempa_data.js ada.</p>';
    return;
  }
  DATA = GEMPA_DATA;

  // Urutan muncul untuk animasi fade-in bertahap
  document.querySelectorAll(".reveal").forEach((el, i) => el.style.setProperty("--i", i));

  const select = document.getElementById("yearFilter");
  const partial = DATA.meta.partial_years.map(String);
  Object.keys(DATA.years).forEach((y) => {
    const opt = document.createElement("option");
    opt.value = y;
    opt.textContent = partial.includes(y) ? `${y} (parsial)` : y;
    select.appendChild(opt);
  });

  buildCharts();
  updateAll();
  select.addEventListener("change", updateAll);
}

init();
