# Gio Planner — Financial Tracker App (Android, Windows Laptop & Web PWA)

Aplikasi keuangan offline-first untuk **HP Android**, **Laptop Windows (`.exe`)**, maupun **Browser / PWA** yang mereplikasi template **Gio Planner (Budget Planner & Goal Tracker)** dengan tampilan rapi, simpel, dan elegan.

## Fitur Utama (Sesuai Template Gio Planner)

1. **Dashboard Bulanan (`Periode Anggaran` & `Sisa Anggaran`)**
   - Pilih Bulan & Tahun, ringkasan KPI atas (**Pemasukan**, **Pengeluaran**, **Tagihan**, **Tabungan**).
   - **Sisa Anggaran** otomatis dalam Rupiah & persentase (`Pemasukan - (Tabungan + Pengeluaran + Tagihan)`).
   - Tabel **Cashflow** (Rencana vs Actual) dengan Total Outflow otomatis.
   - Rencana vs Aktual per kategori (**Pemasukan**, **Tabungan**, **Pengeluaran**) yang dapat diedit langsung.
   - **Peringkat Pengeluaran** & **Peringkat Tagihan** terurut otomatis dari nominal terbesar.
   - Grafik **Perencanaan dan Aktualisasi** serta **Penggunaan Uang**.
2. **Transaksi (`Tabungan`, `Tagihan`, `Pengeluaran`, `Pemasukan`)**
   - Tabel bergaya Gio Planner lengkap dengan persentase ketercapaian, dropdown kategori, serta checkbox **Tagihan** interaktif.
   - Pencarian transaksi, filter kategori, dan tombol cepat **+** untuk pencatatan harian.
3. **BONUS! Goal Tracker**
   - Catat target tabungan (mis. Laptop, Dana Darurat) lengkap dengan foto barang, tabel setoran kumulatif (`Tanggal`, `Jumlah`, `Total`, `Kekurangan`), dan meteran progres vertikal berwarna forest green.
4. **Data Terpisah di Masing-Masing Perangkat (HP & Laptop)**
   - Setiap perangkat (HP maupun Laptop) menyimpan database lokal (`IndexedDB`) dan `ID Perangkat` unik sendiri sehingga catatan antar device tidak bercampur.
   - Tersedia **Export JSON** & **Import JSON** di menu *Pengaturan* untuk backup atau memindahkan data antar perangkat kapan saja.
5. **Update Otomatis via GitHub Releases**
   - Di **Android**: memeriksa rilis `.apk` terbaru di `BizleeRav/Project-Financial-Tracker` dan mengunduh + membuka installer langsung di aplikasi.
   - Di **Laptop Windows**: memeriksa rilis `.exe` terbaru lewat `electron-updater` dan menyediakan tombol **Restart & Pasang**.

---

## Menjalankan & Build Lokal

```bash
npm install
npm test
npm run build
```

- **Build Installer Laptop Windows (`.exe`)**:
  ```powershell
  npm run desktop:build
  ```
- **Build Android APK**:
  ```powershell
  npx cap sync android
  $env:JAVA_HOME = "C:\Users\Devod\.jdks\corretto-17.0.18"
  $env:ANDROID_HOME = "C:\Users\Devod\AppData\Local\Android\Sdk"
  cd android
  .\gradlew.bat assembleRelease
  ```

---

## Cara Rilis Update Otomatis ke Semua HP & Laptop

1. Ubah `APP_VERSION` di `src/constants/defaults.ts` (dan `version` di `package.json`), misal ke `1.0.1`.
2. Commit ke branch `main`, lalu buat dan push tag versi baru:
   ```bash
   git tag v1.0.1
   git push origin main --tags
   ```
3. GitHub Actions (`.github/workflows/release-apk.yml`) akan otomatis membangun **Android APK** + **Windows Installer (`.exe` & `latest.yml`)** dan menerbitkannya dalam satu GitHub Release `v1.0.1`.
4. Untuk Android agar update bisa langsung menimpa aplikasi lama tanpa uninstall, simpan keystore rilis Anda di GitHub Repository Secrets:
   - `KEYSTORE_BASE64` (isi base64 dari `android/app/release.keystore`)
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS`
   - `KEY_PASSWORD`
