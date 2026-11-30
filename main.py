from functools import lru_cache
from pathlib import Path

import numpy as np
from fastapi import FastAPI, Query, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(
    title="Mô phỏng Định lí Giới hạn Trung tâm",
    description="Mô phỏng CLT bằng phân phối Exp(1) với FastAPI.",
    version="1.0.0",
)
app.mount("/static", StaticFiles(directory=BASE_DIR / "static"), name="static")
templates = Jinja2Templates(directory=BASE_DIR / "templates")

# Phân phối gốc: Exponential(1) có kỳ vọng 1, độ lệch chuẩn 1, độ lệch (skewness) 2.
MU = 1.0
SIGMA = 1.0
POPULATION_SKEW = 2.0
SEED = 2026
REPS = 5000
N_GRID = [1, 2, 3, 5, 10, 20, 30, 50, 100]


@lru_cache(maxsize=None)
def simulate_means(n: int) -> np.ndarray:
    """Lấy REPS mẫu cỡ n từ phân phối gốc, trả về REPS trung bình mẫu."""
    rng = np.random.default_rng(SEED + n)
    samples = rng.exponential(scale=SIGMA, size=(REPS, n))
    return samples.mean(axis=1)


def sample_skewness(x: np.ndarray) -> float:
    z = (x - x.mean()) / x.std()
    return float(np.mean(z**3))


@lru_cache(maxsize=None)
def grid_stats() -> tuple:
    rows = []
    for n in N_GRID:
        means = simulate_means(n)
        rows.append(
            {
                "n": n,
                "mean_sim": round(float(means.mean()), 4),
                "sd_sim": round(float(means.std(ddof=1)), 4),
                "sd_theory": round(float(SIGMA / np.sqrt(n)), 4),
                "skew_sim": round(sample_skewness(means), 4),
                "skew_theory": round(float(POPULATION_SKEW / np.sqrt(n)), 4),
            }
        )
    return tuple(rows)


def standardized_histogram(n: int, bins: int = 40) -> dict:
    means = simulate_means(n)
    z = (means - MU) / (SIGMA / np.sqrt(n))
    edges = np.linspace(-4, 4, bins + 1)
    density, _ = np.histogram(z, bins=edges, density=True)
    centers = (edges[:-1] + edges[1:]) / 2
    normal_pdf = np.exp(-(centers**2) / 2) / np.sqrt(2 * np.pi)
    return {
        "centers": [round(float(c), 3) for c in centers],
        "density": [round(float(d), 5) for d in density],
        "normal_pdf": [round(float(p), 5) for p in normal_pdf],
        "coverage_95_sim": round(float(np.mean(np.abs(z) <= 1.96) * 100), 2),
    }


@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse(request=request, name="index.html", context={})


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/api/clt")
async def api_clt(n: int = Query(30, ge=1, le=100)):
    """Dữ liệu mô phỏng cho cỡ mẫu n, kèm bảng số liệu theo lưới n."""
    means = simulate_means(n)
    return {
        "n": n,
        "reps": REPS,
        "mu": MU,
        "sigma": SIGMA,
        "mean_of_means": round(float(means.mean()), 4),
        "sd_sim": round(float(means.std(ddof=1)), 4),
        "sd_theory": round(float(SIGMA / np.sqrt(n)), 4),
        "skew_sim": round(sample_skewness(means), 4),
        "skew_theory": round(float(POPULATION_SKEW / np.sqrt(n)), 4),
        "histogram": standardized_histogram(n),
        "grid": list(grid_stats()),
    }
