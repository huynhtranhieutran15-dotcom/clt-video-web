(function () {
  "use strict";

  const PINK = "#ec4899";
  const PINK_FILL = "rgba(244, 114, 182, 0.55)";
  const PURPLE = "#a855f7";
  const GRID = "rgba(190, 24, 93, 0.10)";
  const N_CHOICES = [1, 2, 5, 10, 30, 100];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ===== Nền thiên hà =====
  function initStars(canvas) {
    const ctx = canvas.getContext("2d");
    let stars = [];
    let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round((w * h) / 2600);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.4 + 0.2,
        s: Math.random() * 0.12 + 0.02,
        t: Math.random() * Math.PI * 2,
        pink: Math.random() < 0.18,
      }));
    }

    function draw(time) {
      ctx.clearRect(0, 0, w, h);
      for (const st of stars) {
        const twinkle = reduceMotion ? 0.8 : 0.5 + 0.5 * Math.sin(time / 900 + st.t);
        ctx.globalAlpha = 0.35 + 0.65 * twinkle;
        ctx.fillStyle = st.pink ? "#fbcfe8" : "#ffffff";
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
        if (!reduceMotion) {
          st.y += st.s;
          if (st.y > h) st.y = 0;
        }
      }
      ctx.globalAlpha = 1;
      if (!reduceMotion) requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", () => { resize(); });
    requestAnimationFrame(draw);
  }

  // ===== Biểu đồ =====
  Chart.defaults.font.family = "system-ui, 'Segoe UI', sans-serif";
  Chart.defaults.color = "#5b3a4f";

  const histChart = new Chart(document.getElementById("histChart"), {
    data: {
      labels: [],
      datasets: [
        {
          type: "bar",
          label: "Mật độ mô phỏng của Zₙ",
          data: [],
          backgroundColor: PINK_FILL,
          borderColor: PINK,
          borderWidth: 1,
          barPercentage: 1,
          categoryPercentage: 1,
        },
        {
          type: "line",
          label: "Đường chuẩn N(0, 1)",
          data: [],
          borderColor: PURPLE,
          borderWidth: 2.5,
          pointRadius: 0,
          tension: 0.35,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: reduceMotion ? 0 : 500 },
      plugins: { legend: { position: "bottom" } },
      scales: {
        x: {
          title: { display: true, text: "Zₙ (đã chuẩn hóa)" },
          ticks: { maxTicksLimit: 9 },
          grid: { color: GRID },
        },
        y: {
          title: { display: true, text: "Mật độ" },
          beginAtZero: true,
          grid: { color: GRID },
        },
      },
    },
  });

  function lineChart(id, yTitle) {
    return new Chart(document.getElementById(id), {
      type: "line",
      data: { labels: [], datasets: [] },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: reduceMotion ? 0 : 500 },
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { position: "bottom" } },
        scales: {
          x: { title: { display: true, text: "Cỡ mẫu n" }, grid: { color: GRID } },
          y: { title: { display: true, text: yTitle }, beginAtZero: true, grid: { color: GRID } },
        },
      },
    });
  }

  const sdChart = lineChart("sdChart", "Độ lệch chuẩn của X̄ₙ");
  const skewChart = lineChart("skewChart", "Độ lệch (skewness)");

  // ===== Hiển thị số liệu =====
  const $ = (id) => document.getElementById(id);
  const fmt = (x, d = 3) => Number(x).toFixed(d).replace(".", ",");

  function renderStats(d) {
    $("s-n").textContent = d.n;
    $("s-mean").textContent = fmt(d.mean_of_means, 3);
    $("s-sd").textContent = fmt(d.sd_sim, 3);
    $("s-sd-t").textContent = fmt(d.sd_theory, 3);
    $("s-skew").textContent = fmt(d.skew_sim, 3);
    $("s-skew-t").textContent = fmt(d.skew_theory, 3);
    $("s-cov").textContent = fmt(d.histogram.coverage_95_sim, 1) + "%";
  }

  function renderHist(d) {
    histChart.data.labels = d.histogram.centers.map((c) => fmt(c, 1));
    histChart.data.datasets[0].data = d.histogram.density;
    histChart.data.datasets[1].data = d.histogram.normal_pdf;
    histChart.update();
  }

  function renderGrid(grid) {
    const ns = grid.map((r) => r.n);

    sdChart.data.labels = ns;
    sdChart.data.datasets = [
      {
        label: "SD mô phỏng",
        data: grid.map((r) => r.sd_sim),
        borderColor: PINK,
        backgroundColor: PINK,
        pointRadius: 4,
        tension: 0.3,
      },
      {
        label: "SD lí thuyết σ/√n",
        data: grid.map((r) => r.sd_theory),
        borderColor: PURPLE,
        borderDash: [6, 4],
        pointRadius: 0,
        tension: 0.3,
      },
    ];
    sdChart.update();

    skewChart.data.labels = ns;
    skewChart.data.datasets = [
      {
        label: "Độ lệch mô phỏng",
        data: grid.map((r) => r.skew_sim),
        borderColor: PINK,
        backgroundColor: PINK,
        pointRadius: 4,
        tension: 0.3,
      },
      {
        label: "Độ lệch lí thuyết 2/√n",
        data: grid.map((r) => r.skew_theory),
        borderColor: PURPLE,
        borderDash: [6, 4],
        pointRadius: 0,
        tension: 0.3,
      },
    ];
    skewChart.update();

    $("grid-body").innerHTML = grid
      .map(
        (r) => `<tr>
          <td>${r.n}</td>
          <td>${fmt(r.sd_sim, 4)}</td>
          <td>${fmt(r.sd_theory, 4)}</td>
          <td>${fmt(r.skew_sim, 4)}</td>
          <td>${fmt(r.skew_theory, 4)}</td>
        </tr>`
      )
      .join("");
  }

  // ===== Tải dữ liệu =====
  const cache = {};
  let gridLoaded = false;
  let currentN = 30;

  async function fetchN(n) {
    if (!cache[n]) {
      const res = await fetch(`/api/clt?n=${n}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      cache[n] = await res.json();
    }
    return cache[n];
  }

  async function select(n) {
    currentN = n;
    document.querySelectorAll("#picker button").forEach((b) => {
      const active = Number(b.dataset.n) === n;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    try {
      const d = await fetchN(n);
      renderStats(d);
      renderHist(d);
      if (!gridLoaded) {
        renderGrid(d.grid);
        gridLoaded = true;
      }
    } catch (err) {
      console.error("Không tải được dữ liệu:", err);
      $("stats").insertAdjacentHTML("afterend", '<p class="note">Không tải được dữ liệu mô phỏng. Vui lòng tải lại trang.</p>');
    }
  }

  // Nút chọn n
  const picker = $("picker");
  N_CHOICES.forEach((n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.n = n;
    b.textContent = "n = " + n;
    b.addEventListener("click", () => select(n));
    picker.appendChild(b);
  });

  // Khởi động
  initStars(document.getElementById("stars"));
  select(currentN);
})();
