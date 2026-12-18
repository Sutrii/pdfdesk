# PDFDesk — Private & Zero-Retention PDF Workspace

Sistem pemrosesan PDF (Merge, Split, Compress) yang dirancang untuk menjaga kerahasiaan dokumen pribadi maupun profesional:
- **Mode Browser Local (Default):** Diproses 100% di browser (`pdf-lib` + Web Crypto API) tanpa mengunggah file ke server.
- **Mode Isolated Server:** Backend FastAPI + QPDF + Ghostscript yang berjalan di RAM (`tmpfs`), `read_only` container, tanpa penyimpanan permanen (*zero-retention*).
- **Kontrol Keamanan & Integritas:** *Metadata Sanitizer*, verifikasi **SHA-256** (input & output), dan enkripsi **AES-256**.

---

## Menjalankan Secara Lokal (Development)

### 1. Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
Buka `http://localhost:3000`. Mode **Browser Local** langsung bisa digunakan tanpa backend.

### 2. Backend (FastAPI - Opsional untuk Kompresi DPI & Enkripsi AES-256)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

---

## Menjalankan dengan Docker Compose (Lokal & VPS)

Untuk menjalankan seluruh sistem lengkap dengan **QPDF**, **Ghostscript**, dan penyimpanan RAM **`tmpfs`**:

```bash
docker compose up -d --build
```
- Frontend: `http://localhost:3000`
- Backend Health: `http://localhost:8000/api/v1/health`

### Catatan Deploy di VPS (HTTPS dengan Caddy)
1. Clone repository ini di VPS.
2. Sesuaikan `ALLOWED_ORIGINS` di `docker-compose.yml` dan `NEXT_PUBLIC_API_URL` dengan domain Anda (misal `https://pdf.domainanda.com`).
3. Gunakan **Caddy** sebagai *reverse proxy* untuk mendapatkan sertifikat SSL/HTTPS otomatis:
```caddyfile
pdf.domainanda.com {
    handle /api/* {
        reverse_proxy 127.0.0.1:8000
    }
    handle {
        reverse_proxy 127.0.0.1:3000
    }
}
```
