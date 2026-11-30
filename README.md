# Mô phỏng Định lí Giới hạn Trung tâm

Web FastAPI mô phỏng Định lí Giới hạn Trung tâm (CLT): video mô phỏng, biểu đồ tương tác và phân tích số liệu theo cỡ mẫu n.

- Sinh viên: Huỳnh Trần Hiểu Trân · Lớp 25CKDL
- GVHD: Phan Trần Đức Minh
- Khoa Toán – Tin, Trường Đại học Sư phạm – Đại học Đà Nẵng
- Thời gian: 17/09/2026

## Cấu trúc

```
clt-video-web/
├── main.py                  # FastAPI: trang chủ, /health, /api/clt
├── requirements.txt
├── render.yaml              # Cấu hình Render
├── templates/index.html     # Giao diện (Jinja2)
└── static/
    ├── css/style.css        # Tông hồng, nền thiên hà, responsive
    ├── js/app.js            # Sao trên bìa, biểu đồ Chart.js
    └── video/clt_simulation.mp4
```

## Chạy cục bộ

```bash
python -m venv .venv
source .venv/bin/activate          # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload
```

Mở http://127.0.0.1:8000. Các đường dẫn hữu ích:

- `/health` kiểm tra dịch vụ
- `/api/clt?n=30` dữ liệu mô phỏng cho cỡ mẫu n (1 đến 100)
- `/docs` tài liệu API tự động

## Mô phỏng

Phân phối gốc là Exponential(1): kỳ vọng 1, độ lệch chuẩn 1, độ lệch 2. Với mỗi n, chương trình lấy 5 000 mẫu cỡ n, tính trung bình, rồi chuẩn hóa Zn = (X̄ₙ − µ)/(σ/√n). Hạt giống cố định nên kết quả tái lập được.

## Triển khai lên Render

1. Đẩy mã lên GitHub (`git push`).
2. Trên Render chọn New > Blueprint hoặc New > Web Service, trỏ tới repo.
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
