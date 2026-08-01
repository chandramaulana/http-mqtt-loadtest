# HTTP/MQTT Load Tester — Dashboard

Dashboard web untuk load test platform IoT apa pun yang menerima data lewat **HTTP**
dan/atau **MQTT**: kelola banyak device, atur rate per-device, jalankan test dan
pantau hasilnya **real-time**, lalu simpan & download laporannya. Lihat
[PRD.md](PRD.md) untuk requirement lengkap dan konteks arsitektur.

## Menjalankan dari private registry (VM Ubuntu)

Image sudah tersedia di private registry, jadi **tidak perlu build di VM sama
sekali** — cukup pull dan jalankan.

### 1. Daftarkan registry sebagai insecure (sekali saja)

Registry berjalan di HTTP biasa, sehingga Docker perlu diberi tahu:

```bash
sudo mkdir -p /etc/docker
sudo tee /etc/docker/daemon.json >/dev/null <<'EOF'
{
  "insecure-registries": ["36.92.47.218:7450"]
}
EOF
sudo systemctl restart docker
```

> Jika `/etc/docker/daemon.json` sudah ada isinya, jangan ditimpa — tambahkan
> saja key `insecure-registries` ke dalam JSON yang ada.

### 2. Login, pull, jalankan

```bash
docker login 36.92.47.218:7450 -u chandra
docker pull 36.92.47.218:7450/http-mqtt-loadtest:1.0.0

docker run -d --name loadtest \
  -p 8787:8787 \
  -v loadtest-data:/data \
  --ulimit nofile=65536:65536 \
  --restart unless-stopped \
  36.92.47.218:7450/http-mqtt-loadtest:1.0.0
```

Buka **http://\<ip-vm\>:8787**.

### 3. Cek berjalan

```bash
docker ps                                  # STATUS harus "healthy"
curl http://127.0.0.1:8787/api/health      # -> {"ok":true}
docker logs -f loadtest
```

Jika port 8787 diblokir firewall VM:

```bash
sudo ufw allow 8787/tcp
```

### Update ke versi baru

```bash
docker pull 36.92.47.218:7450/http-mqtt-loadtest:latest
docker rm -f loadtest
# lalu jalankan ulang perintah `docker run` di atas
```

Data di volume `loadtest-data` tetap aman melewati proses ini.

## Build image sendiri

Kalau ingin build ulang dari source (mis. setelah mengubah kode):

```bash
docker build -t http-mqtt-loadtest .
docker run -d --name loadtest \
  -p 8787:8787 -v loadtest-data:/data \
  --ulimit nofile=65536:65536 --restart unless-stopped \
  http-mqtt-loadtest
```

Push ke private registry:

```bash
docker tag http-mqtt-loadtest 36.92.47.218:7450/http-mqtt-loadtest:1.0.1
docker push 36.92.47.218:7450/http-mqtt-loadtest:1.0.1
```

Atau dengan compose (`docker compose up -d --build`) — lihat
[docker-compose.yml](docker-compose.yml).

### Kenapa build di host gagal

Jika di server muncul:

```
Error: Cannot find module @rollup/rollup-linux-x64-gnu
[cause]: /lib/x86_64-linux-gnu/libc.so.6: version `GLIBC_2.32' not found
```

Ini **bukan** bug npm seperti yang disarankan pesan errornya — `npm i` ulang tidak
menolong. Binary native Rollup butuh **glibc ≥ 2.32**, sedangkan Ubuntu 20.04
hanya punya 2.31. Build di dalam Docker menyelesaikan ini karena image
`node:22-bookworm-slim` sudah membawa glibc yang sesuai.

### Data & volume

Device dan report disimpan di volume `/data`, jadi **aman saat container
di-replace atau image di-rebuild**:

```
/data/devices.json    kredensial device
/data/reports/*.json  hasil setiap run
```

Untuk memakai folder host (lebih mudah di-backup), ganti volume-nya:

```bash
mkdir -p ~/loadtest-data && sudo chown -R 1000:1000 ~/loadtest-data
docker run -d --name loadtest -p 8787:8787 \
  -v ~/loadtest-data:/data http-mqtt-loadtest
```

> Container berjalan sebagai user non-root `node` (uid 1000), jadi folder host
> perlu dimiliki uid tersebut agar bisa ditulis.

### Operasi umum

```bash
docker logs -f loadtest         # lihat log
docker restart loadtest         # restart
docker exec -it loadtest sh     # masuk ke container
docker rm -f loadtest           # hapus container (data di volume tetap aman)
```

Ubah port host, mis. ke 9000: `-p 9000:8787`.

Untuk beban sangat besar, tambahkan env var tuning (lihat
[Tuning throughput](#tuning-throughput)):

```bash
docker run -d --name loadtest -p 8787:8787 -v loadtest-data:/data \
  -e LT_HTTP_CONNECTIONS=1024 -e LT_HTTP_PIPELINING=8 \
  --ulimit nofile=65536:65536 http-mqtt-loadtest
```

## Instalasi manual (development di mesin lokal)

Butuh **Node.js ≥ 20**. Backend & frontend punya `package.json` sendiri:

```bash
npm install                 # dependency backend (Express, ws, mqtt, undici, zod)
npm install --prefix web    # dependency frontend (React, Vite, Recharts)
```

## Menjalankan

```bash
npm run dev
```

Ini menjalankan backend (`server/index.mjs`, default port **8787**) dan Vite dev
server (port **5173**) bersamaan. Buka **http://localhost:5173**.

Port backend bisa diubah dengan env var `PORT`, mis. `PORT=9000 npm run dev`.

Untuk mode produksi (satu proses, backend serve hasil build frontend):

```bash
npm run start
```

## Tampilan dashboard

Layout full-width dengan **sidebar** navigasi di kiri dan **navbar** di atas:

- **Navbar kiri**: tombol collapse sidebar, badge **versi aplikasi** (dari `version`
  di `package.json` root) dan **waktu build** — keduanya di-inject saat build oleh
  Vite, jadi build yang sedang berjalan selalu bisa diidentifikasi.
- **Navbar kanan**: **jam & tanggal** live (WIB, tick per detik) plus indikator run
  aktif.
- **Sidebar**: navigasi berkelompok (Monitoring / Pengujian / Hasil / Sistem),
  indikator titik berdenyut di *Live Monitor* saat ada run berjalan, dan status
  koneksi WebSocket di bagian bawah. Status collapse tersimpan di `localStorage`.

Tema terang, satu sistem warna untuk seluruh chart, tabel, dan badge.

## Alur pemakaian

### 0. Halaman **Overview** — ringkasan

Halaman pembuka: total device (beserta komposisi MQTT/HTTP), status run saat ini,
throughput live, akumulasi pesan terkirim dan error rate seluruh run, daftar 5 run
terakhir, serta ringkasan run terakhir. Saat tidak ada run aktif, halaman ini
menampilkan panduan *mulai cepat*; saat ada run berjalan, ia menampilkan chart
throughput live plus tautan ke Live Monitor.

### 1. Halaman **Devices** — kelola device

- **Tambah device**: isi label, pilih protokol (MQTT/HTTP), lalu kredensial.
  Daftar device bisa dicari (label / endpoint / tag) dan difilter per protokol.
  Sumber kredensial dan bentuk persisnya (URL ingest, topic publish, auth) tergantung
  platform target Anda — biasanya tersedia di halaman detail device pada dashboard
  platform tersebut:
  - **MQTT**: broker host+port, username/password koneksi, dan topic publish.
  - **HTTP**: URL ingest endpoint dan access key / API key.
  
  Jika koneksi timeout, cek apakah endpoint/port yang Anda pakai benar-benar terbuka
  dari jaringan Anda — banyak platform mengekspos API lewat reverse proxy (mis. path
  `/api/...` di port 443) dan menutup akses langsung ke port aplikasi asli.
- **Generate banyak**: duplikasi satu template kredensial sebanyak N device
  (mode *replicate*, cocok untuk stress-test satu endpoint HTTP dengan volume
  besar). Untuk simulasi device yang benar-benar berbeda (realistis), gunakan CLI:
  ```bash
  npm run gen -- --credentials devices-export.json
  # devices-export.json = array kredensial device asli (satu objek per device,
  # bentuk sama seperti field mqtt/http di atas)
  ```
  atau mode replicate dari CLI:
  ```bash
  npm run gen -- --template dev-template.json --count 500
  ```
- Semua device tersimpan di **`devices.json`** (root folder ini) — file lokal,
  **tidak pernah dikirim ke mana pun selain platform saat test berjalan**, dan
  sudah masuk `.gitignore`. Jangan commit file ini.

### 2. Halaman **Configure Run** — atur skenario test

- Pilih device mana saja yang ikut dalam run (checkbox).
- Per device: atur **rate** (pesan/detik ATAU interval detik) + **jitter %**
  (variasi acak agar device tidak kirim serempak — lebih realistis), dan
  **payload** + **randomize** (field yang nilainya diacak tiap kirim, format
  `{min, max, decimals}`).
- Atur **durasi**, **ramp-up** (device dinyalakan bertahap, hindari lonjakan
  beban di awal), dan **max in-flight per device** (batas pesan yang boleh
  "menggantung" bersamaan — mencegah memory menumpuk jika target lambat merespons).
- **Load config** / **Save config**: skenario run bisa disimpan/dimuat sebagai
  file JSON — tetap config-first, tidak wajib lewat UI.
- **Start Run** langsung membawa ke tab Live Monitor.

### 3. Halaman **Live Monitor** — pantau real-time

- Update tiap ±1 detik lewat WebSocket: total terkirim/sukses/gagal/skipped,
  throughput (msg/s), latensi (p50/p95/p99 — untuk HTTP waktu respons, untuk
  MQTT QoS1 waktu publish→puback), error breakdown, dan tabel per-device
  (status koneksi, error terakhir).
- **Pause/Resume**: device berhenti kirim tapi koneksi (MQTT) tetap terbuka.
- **Stop**: hentikan run kapan saja — laporan tetap dibuat dari data sampai
  saat itu (parsial).

### 4. Halaman **Reports** — riwayat & trend

- Semua run tersimpan otomatis sebagai file JSON di folder **`reports/`**
  (gitignored) — tanpa database.
- Klik satu run untuk lihat detail: chart throughput & latensi, error
  breakdown, tabel per-device, dan tombol **Download JSON** / **Download CSV**
  (dua varian: ringkasan per-device, atau timeline).
- Centang ≥2 run lalu **Bandingkan** untuk overlay tren msg/s antar-run
  (mis. sebelum/sesudah optimasi server).

### 5. Halaman **Settings** — build & koneksi

Informasi build (versi, waktu build, umur build, mode dev/prod), status koneksi
backend (`/api/health`, dengan latensi dan tombol cek ulang) serta WebSocket,
ringkasan tentang aplikasi, dan tips pengujian.

## Tuning throughput

Runner memakai **penjadwalan absolut**: pengiriman di-dispatch tanpa menunggu
respons selesai, sehingga rate yang dikonfigurasi tidak ikut melambat mengikuti
latensi target. Yang membatasi konkurensi adalah **max in-flight per device** —
saat batas tercapai, slot dilewati dan tercatat sebagai `skipped` (bukan menumpuk
tanpa batas).

Beberapa env var untuk beban besar:

| Env var | Default | Fungsi |
| --- | --- | --- |
| `PORT` | `8787` | Port HTTP server. |
| `LT_DATA_DIR` | root project | Lokasi `devices.json` + `reports/`. Di Docker di-set ke `/data`. |
| `LT_HTTP_CONNECTIONS` | `512` | Jumlah koneksi pool per origin HTTP. |
| `LT_HTTP_PIPELINING` | `4` | Request outstanding per koneksi. Set `1` bila target bermasalah dengan pipelining. |

Contoh:

```bash
LT_HTTP_CONNECTIONS=1024 LT_HTTP_PIPELINING=8 npm run start
```

Kalau `skipped` tinggi, naikkan **max in-flight**; kalau `failed` tinggi dengan
error koneksi, target sudah jenuh — itu justru hasil uji yang dicari.

## Catatan penting

- **Endpoint HTTP ingest**: jika koneksi ke host+port tertentu selalu timeout,
  kemungkinan port aplikasi langsung tidak terbuka dari jaringan Anda — cek apakah
  platform target menyediakan jalur lain lewat reverse proxy (mis. `https://<host>/api/...`
  di port 443) sebelum menyimpulkan device/kredensial salah.
- Banyak platform IoT membatasi **kuota API harian per tenant** — bisa menyebabkan
  HTTP 429 di tengah uji beban besar; naikkan kuota di sisi platform bila perlu.
- **Satu run aktif dalam satu waktu** — mulai run baru saat masih berjalan
  akan ditolak (409); stop dulu run yang aktif.
- Menguji ratusan device sekaligus bisa membutuhkan batas file descriptor
  OS yang lebih tinggi (`ulimit -n` di Linux); di Windows umumnya tidak masalah.
- Alat ini **hanya untuk device/tenant milik sendiri** di lingkungan uji —
  bukan alat serangan/DoS.

## Struktur (untuk yang ingin mengembangkan lebih lanjut)

```
server/     backend Express + ws (runner in-process, tidak ada child process)
web/        dashboard Vite + React + Recharts
  src/nav.js            sumber tunggal daftar navigasi (sidebar + judul navbar)
  src/lib/buildInfo.js  versi & waktu build (di-inject vite.config.js)
  src/lib/format.js     helper format angka/durasi/tanggal
  src/styles/theme.css  design token + layout shell
  src/components/       Sidebar, Navbar, Clock, Icons, chart & tabel
  src/pages/            Overview, Devices, ConfigureRun, LiveMonitor, Reports, Settings
scripts/    CLI generator device
devices.json, reports/   data lokal — jangan commit
```

Versi yang tampil di navbar diambil dari field `version` pada `package.json` root,
dan waktu build di-set saat proses build/dev-server start — lihat `web/vite.config.js`.

Lihat [PRD.md](PRD.md) untuk detail requirement dan konteks arsitektur.
