// Dashboard Gempa Bumi Indonesia — Chart.js
// Data: data/gempa_data.js (objek GEMPA_DATA, hasil scripts/preprocess.py dari katalog BMKG)

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const DEPTH_COLORS = ["#ef4444", "#f59e0b", "#2563eb"]; // dangkal, menengah, dalam
const MAG_COLORS = ["#cbd5e1", "#93c5fd", "#fbbf24", "#f97316", "#b91c1c"];
const ACCENT = "#c2410c";

let DATA = null;
const charts = {};

const fmt = (n) => n.toLocaleString("id-ID");
const fmt1 = (n) => n.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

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

function updateKPIs(agg, years) {
  document.getElementById("kpiTotal").textContent = fmt(agg.total);
  document.getElementById("kpiTotalSub").textContent =
    years.length === 1 ? `tahun ${years[0]}` : `${DATA.meta.first_event} s/d ${DATA.meta.last_event}`;
  document.getElementById("kpiMax").textContent = agg.max ? `M ${fmt1(agg.max.mag)}` : "–";
  document.getElementById("kpiMaxSub").textContent = agg.max ? `${agg.max.loc} · ${agg.max.date}` : "";
  document.getElementById("kpiAvgMag").textContent = agg.magN ? fmt1(agg.magSum / agg.magN) : "–";
  document.getElementById("kpiAvgDepth").textContent = agg.total ? `${fmt(Math.round(agg.depthSum / agg.total))} km` : "–";
  document.getElementById("kpiShallow").textContent =
    agg.total ? `${fmt1((agg.depth[0] / agg.total) * 100)}% gempa dangkal (<70 km)` : "";
}

function buildCharts() {
  Chart.defaults.font.family = '"Segoe UI", system-ui, sans-serif';
  Chart.defaults.color = "#57534e";
  Chart.defaults.locale = "id-ID";

  const yearKeys = Object.keys(DATA.years);
  const partial = DATA.meta.partial_years.map(String);

  // 1. LINE — jumlah gempa per tahun
  charts.line = new Chart(document.getElementById("lineChart"), {
    type: "line",
    data: {
      labels: yearKeys,
      datasets: [{
        label: "Jumlah gempa",
        data: yearKeys.map((y) => DATA.years[y].total),
        borderColor: ACCENT,
        backgroundColor: "rgba(194,65,12,0.12)",
        fill: true,
        tension: 0.25,
        pointRadius: 4,
        pointBackgroundColor: yearKeys.map(() => ACCENT),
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
      scales: { y: { beginAtZero: true, title: { display: true, text: "Jumlah kejadian" } } },
    },
  });

  // 2. BAR — kelas kedalaman
  charts.depth = new Chart(document.getElementById("depthChart"), {
    type: "bar",
    data: {
      labels: DATA.meta.depth_labels,
      datasets: [{ label: "Jumlah gempa", data: [], backgroundColor: DEPTH_COLORS, borderRadius: 6 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${fmt(c.parsed.y)} gempa` } } },
      scales: { y: { beginAtZero: true } },
    },
  });

  // 3. PIE — kategori magnitudo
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
        legend: { position: "right" },
        tooltip: {
          callbacks: {
            label: (c) => {
              const total = c.dataset.data.reduce((a, b) => a + b, 0);
              return `${c.label}: ${fmt(c.parsed)} (${fmt1((c.parsed / total) * 100)}%)`;
            },
          },
        },
      },
    },
  });

  // 4. BAR horizontal — 10 wilayah terbanyak
  charts.region = new Chart(document.getElementById("regionChart"), {
    type: "bar",
    data: { labels: [], datasets: [{ label: "Jumlah gempa", data: [], backgroundColor: "#78716c", borderRadius: 4 }] },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${fmt(c.parsed.x)} gempa` } } },
      scales: { x: { beginAtZero: true }, y: { ticks: { autoSkip: false, font: { size: 11 } } } },
    },
  });

  // 5. BAR — distribusi per bulan
  charts.month = new Chart(document.getElementById("monthChart"), {
    type: "bar",
    data: { labels: MONTHS, datasets: [{ label: "Jumlah gempa", data: [], backgroundColor: "#f59e0b", borderRadius: 4 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${fmt(c.parsed.y)} gempa` } } },
      scales: { y: { beginAtZero: true } },
    },
  });

  // 6. SCATTER — peta sebaran M >= 5
  const [latMin, latMax, lonMin, lonMax] = DATA.meta.bbox;
  charts.map = new Chart(document.getElementById("mapChart"), {
    type: "scatter",
    data: {
      datasets: DATA.meta.depth_labels.map((label, i) => ({
        label, data: [], backgroundColor: DEPTH_COLORS[i] + "99", borderColor: DEPTH_COLORS[i], borderWidth: 0.5,
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        tooltip: {
          callbacks: {
            label: (c) => {
              const p = c.raw;
              return `M ${fmt1(p.mag)} · kedalaman ${p.depth} km · ${p.year} · (${p.y}°, ${p.x}°)`;
            },
          },
        },
      },
      scales: {
        x: { min: lonMin, max: lonMax, title: { display: true, text: "Bujur (°BT)" } },
        y: { min: latMin, max: latMax, title: { display: true, text: "Lintang (°)" } },
      },
    },
  });
}

function depthClass(d) {
  return d < 70 ? 0 : d <= 300 ? 1 : 2;
}

function updateAll() {
  const years = selectedYears();
  const agg = aggregate(years);
  updateKPIs(agg, years);

  // Sorot tahun terpilih di line chart
  const keys = Object.keys(DATA.years);
  charts.line.data.datasets[0].pointRadius = keys.map((y) => (years.length === 1 && y === years[0] ? 8 : 4));
  charts.line.data.datasets[0].pointBackgroundColor = keys.map((y) =>
    years.length === 1 && y !== years[0] ? "rgba(194,65,12,0.35)" : ACCENT);
  charts.line.update();

  charts.depth.data.datasets[0].data = agg.depth;
  charts.depth.update();

  charts.pie.data.datasets[0].data = agg.mag;
  charts.pie.update();

  const top = topRegions(agg.regions);
  charts.region.data.labels = top.map(([k]) => k);
  charts.region.data.datasets[0].data = top.map(([, v]) => v);
  charts.region.update();

  charts.month.data.datasets[0].data = agg.monthly;
  charts.month.update();
  document.getElementById("monthDesc").textContent =
    years.length === 1 ? `Jumlah kejadian per bulan pada tahun ${years[0]}` : "Total kejadian per bulan kalender, semua tahun digabung";

  const yearSet = new Set(years.map(Number));
  const buckets = [[], [], []];
  DATA.points.forEach(([lon, lat, mag, depth, year]) => {
    if (!yearSet.has(year)) return;
    buckets[depthClass(depth)].push({ x: lon, y: lat, mag, depth, year, r: Math.max(2, (mag - 4.5) * 3) });
  });
  charts.map.data.datasets.forEach((ds, i) => {
    ds.data = buckets[i];
    ds.pointRadius = buckets[i].map((p) => p.r);
  });
  charts.map.update();
}

function init() {
  if (typeof GEMPA_DATA === "undefined") {
    document.querySelector(".container").innerHTML =
      '<p style="color:#b91c1c">Gagal memuat data. Pastikan file data/gempa_data.js ada.</p>';
    return;
  }
  DATA = GEMPA_DATA;

  document.getElementById("subtitle").textContent =
    `Katalog gempa BMKG · ${DATA.meta.first_event} s/d ${DATA.meta.last_event} · ${fmt(DATA.meta.rows_used)} kejadian di wilayah Indonesia & sekitarnya`;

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
