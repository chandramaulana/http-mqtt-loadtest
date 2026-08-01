# PRD — HTTP/MQTT Load Tester (v2)

> **Untuk AI agent yang mengembangkan tool ini.** Baca dokumen ini lebih dulu.
> Versi sekarang (v1) di folder ini sudah jalan: single-device, MQTT/HTTP, config JSON.
> Target v2: **multi-device**, **rate/interval per-device**, dan **dashboard UI**.
> Kembangkan sebagai proyek terpisah (boleh di dalam folder ini atau repo baru) — JANGAN
> mengubah source code aplikasi utama platform atau infrastrukturnya.

---

## 1. Tujuan

Alat untuk menguji beban (load test) platform IoT dengan **mensimulasikan banyak
device** yang mengirim data telemetri secara bersamaan lewat **MQTT** dan/atau **HTTP**,
dengan **kontrol rate per-device**, lalu menampilkan hasilnya di **dashboard UI real-time**.

Dipakai untuk: mengukur throughput ingestion, menemukan titik jenuh (CPU/DB/broker),
memvalidasi zero-loss di beban tinggi, dan reproduksi bug terkait beban.

## 2. Konteks platform (WAJIB akurat — jangan mengarang)

Ini fakta protokol platform yang harus dipatuhi payload/koneksi. Verifikasi ke kode bila ragu.

### 2.1 HTTP ingest
- **Endpoint**: umumnya `POST https://<host>/api/v1/ingest` (lewat reverse proxy/nginx,
  port 443). Port API langsung (mis. 3000) sering **tidak terbuka** dari luar jaringan
  server — jangan asumsikan bisa diakses langsung tanpa proxy, cek dulu ke platform target.
  Path persis (endpoint, alternatif path per-device) bergantung platform — sesuaikan
  dengan dokumentasi API platform yang diuji.
- **Auth**: umumnya header **`X-Access-Key: <device access key>`** (per device) —
  sesuaikan nama header dengan skema auth platform target.
- **Body**: JSON payload apa adanya (mis. `{ "temperature": 25.5, "humidity": 60 }`).
- **Sukses**: HTTP 2xx. Banyak platform membalas **429** bila kuota API harian habis.

### 2.2 MQTT ingest
- **Broker**: umumnya TCP **port 1883** (kadang ada WebSocket di 8083/8084 via proxy) —
  untuk load test pakai TCP langsung (lebih ringan/cepat).
- **Auth koneksi**: `username`/`password` device (skema auth persis tergantung broker/
  platform — bisa plaintext match, JWT, atau lainnya).
- **Topic publish**: format bergantung platform, contoh generik:
  `{namespace}/{tenant}/{app}/{device}/{accessKey}/publish`. Sesuaikan dengan skema
  topic platform target.
- **QoS**: 0 atau 1. **Payload**: JSON.
- Sebagian broker (mis. EMQX) melakukan ACL check terpisah; pastikan topic sesuai device.

### 2.3 Kredensial device (dari mana user ambil)
Umumnya halaman device di dashboard platform menampilkan: **Access Key**, **HTTP Ingest
URL**, **MQTT Broker/Username/Password**, **Topic (Publish)**. User me-reveal & menyalinnya.

> ⚠ Jangan hardcode kredensial. Jangan commit kredensial. Semua dari config/file input user.

## 3. Fitur v1 yang SUDAH ada (baseline — pertahankan)

- Config via `config.json` (mode `mqtt`/`http`, kredensial, rate, durasi, payload, randomize).
- Rate limiter sederhana (`messagesPerSecond`), durasi (`durationSeconds`).
- Randomisasi field payload (min/max/decimals) agar data terlihat "hidup".
- Progress live di terminal + ringkasan akhir (sent/ok/failed/rata-rata msg/s).
- Berhenti dengan Ctrl+C → ringkasan parsial.
- 1 file runner (`loadtest.mjs`), dep hanya `mqtt`.

## 4. Requirement v2 (yang harus dibangun)

### R1 — Multi-device
- User bisa mendefinisikan **banyak device** dalam satu run (array `devices[]` di config).
- Tiap device punya kredensial + protokol sendiri (boleh campur MQTT & HTTP dalam satu run).
- Semua device kirim **paralel** (masing-masing koneksi/worker sendiri).
- Skala target: minimal **ratusan device** simultan tanpa memblokir event loop (pakai koneksi
  MQTT persisten per device, atau pool; HTTP pakai keep-alive/`undici` pool).

### R2 — Rate / interval per-device
- Per device bisa set **salah satu**:
  - `messagesPerSecond` (mis. 5 → 5 pesan/detik), ATAU
  - `intervalSeconds` (mis. 10 → 1 pesan tiap 10 detik).
- Opsi `jitter` (acak ±% pada interval) agar tidak semua device kirim serempak (lebih realistis).
- Opsi global durasi `durationSeconds` atau `totalMessages` (berhenti setelah N pesan).
- Opsi `rampUpSeconds`: naikkan jumlah device aktif bertahap (hindari thundering herd saat start).

### R3 — Payload per-device
- Payload template per device (atau shared) + randomisasi field (lanjutkan pola v1).
- Dukung tipe: number, string, boolean, array (mis. `cell_voltages: [..]`), timestamp.
- Opsional: payload dari file CSV/JSON (replay data nyata).

### R4 — Dashboard UI (real-time)
- UI web sederhana (boleh React/Vite, atau HTML+JS satu file) yang menampilkan **live**:
  - Total: sent / ok / failed / rate agregat (msg/s), sejak start.
  - **Per-device**: status koneksi, msg terkirim, error terakhir, rate.
  - Grafik msg/s dari waktu ke waktu (line chart), dan distribusi error (mis. per status code).
  - Latensi (untuk HTTP: p50/p95/p99 respons; untuk MQTT: waktu publish→puback bila QoS1).
- Kontrol dari UI: **Start / Stop / Pause**, ubah rate saat berjalan (opsional), pilih config.
- Arsitektur disarankan: **runner sebagai proses** yang mengekspos metrik via WebSocket/SSE →
  UI subscribe. Atau UI + runner satu proses Node yang serve halaman + stream metrik.

### R5 — Konfigurasi
- Tetap **JSON-first** (user bisa edit file tanpa sentuh kode) — ini prinsip penting v1.
- Skema config v2 (draft — final-kan saat implementasi):
  ```jsonc
  {
    "global": { "durationSeconds": 60, "rampUpSeconds": 5 },
    "devices": [
      {
        "id": "dev-1",
        "protocol": "mqtt",
        "mqtt": { "brokerUrl": "mqtt://host:1883", "username": "...", "password": "...",
                  "topic": "namespace/tenant/app/device/accessKey/publish", "qos": 1 },
        "rate": { "messagesPerSecond": 5, "jitterPct": 10 },
        "payload": { "temperature": 25.5 },
        "randomize": { "temperature": { "min": 20, "max": 35, "decimals": 1 } }
      },
      {
        "id": "dev-2",
        "protocol": "http",
        "http": { "ingestUrl": "https://host/api/v1/ingest", "accessKey": "..." },
        "rate": { "intervalSeconds": 10 },
        "payload": { "humidity": 60 }
      }
    ]
  }
  ```
- Sediakan **generator config**: dari 1 template + jumlah N, hasilkan N device (untuk uji skala
  besar tanpa nulis manual). Mis. `npm run gen -- --template dev.json --count 500`.

### R6 — Hasil & laporan
- Ringkasan akhir + **ekspor** (JSON/CSV): total, per-device, timeline msg/s, error breakdown,
  latensi p50/p95/p99, durasi.
- Exit code non-zero bila error rate melewati ambang (untuk dipakai di CI, opsional).

## 5. Non-goals (JANGAN dikerjakan)
- Bukan alat serangan/DoS. Hanya untuk **device/tenant milik sendiri** di lingkungan uji.
- Jangan mengubah source code aplikasi utama, skema DB, atau config produksi platform.
- Tidak perlu auth/login user platform — cukup kredensial device.
- Tidak perlu menyimpan data hasil ke DB platform.

## 6. Batasan & catatan penting
- **Kuota API harian tenant** (`max_api_calls`) bisa menolak pesan (HTTP 429 / MQTT di-block).
  Untuk uji besar, naikkan kuota tenant dulu. Tampilkan jelas bila kena limit.
- **Koneksi MQTT**: pakai satu koneksi persisten per device; jangan connect/disconnect tiap pesan.
- **Backpressure**: jangan biarkan buffer publish/HTTP menumpuk tak terbatas → OOM. Batasi in-flight.
- **Zero-loss check**: idealnya sisipkan `seq`/`marker` unik per pesan agar bisa dicocokkan dengan
  jumlah row di `device_data` (verifikasi tak ada yang hilang saat beban tinggi).
- Timezone/timestamp server ditangani platform; klien tak perlu mengatur.

## 7. Tech stack yang disarankan
- Node ≥20, ESM. MQTT: paket `mqtt`. HTTP: `undici` (pool) atau `fetch` native.
- UI: Vite + React + Recharts (grafik) ATAU satu file HTML + Chart.js (bila mau super ringan).
- Metrik stream: WebSocket (`ws`) atau SSE.
- Tetap **zero-config-friendly**: `npm install` → `npm start` → buka `http://localhost:PORT`.

## 8. Acceptance criteria (Definition of Done v2)
1. Bisa menjalankan **≥100 device** paralel (campuran MQTT+HTTP) dari satu config JSON.
2. Tiap device menghormati **rate/interval sendiri** (+ jitter) — terbukti dari timeline.
3. **Dashboard UI** menampilkan metrik agregat + per-device secara real-time, dengan Start/Stop.
4. **Config-first**: mengubah jumlah device / rate / payload cukup dari file JSON (atau generator).
5. Ringkasan akhir + **ekspor JSON/CSV** tersedia.
6. Tidak menyentuh source code atau infra platform; kredensial tidak di-hardcode/di-commit.
7. README menjelaskan cara ambil kredensial device + cara pakai.

## 9. Referensi cepat
- Format topic MQTT, endpoint HTTP ingest, dan skema auth persis bergantung platform
  target — verifikasi ke kode/dokumentasi API platform yang sedang diuji bila ragu,
  jangan mengasumsikan format dari proyek lain.
