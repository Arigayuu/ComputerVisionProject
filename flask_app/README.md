# BISINDO Sign Language Recognition System

Sistem Pengenalan Bahasa Isyarat Indonesia (BISINDO) Real-Time menggunakan Deep Learning.

## Deskripsi

Aplikasi web berbasis Flask yang mampu mengenali huruf bahasa isyarat BISINDO (A-Z) secara real-time menggunakan webcam. Model deep learning menggunakan arsitektur MobileNetV2 dengan transfer learning.

## Fitur

- Deteksi huruf BISINDO A-Z secara real-time
- Region of Interest (ROI) untuk fokus pada area tangan
- Tampilan confidence score
- Top 5 prediksi dengan progress bar
- Pembentuk kata dari huruf yang terdeteksi
- Riwayat deteksi

## Persyaratan Sistem

- Python 3.8 atau lebih baru
- Webcam
- 4GB RAM minimum (8GB disarankan)

## Instalasi

1. **Clone atau download project ini**

2. **Install dependencies:**
   ```bash
   cd flask_app
   pip install -r requirements.txt
   ```

3. **Tambahkan model .keras:**
   - Salin file `model_bisindo_final.keras` ke folder `models/`
   - Struktur folder:
     ```
     flask_app/
     ├── models/
     │   └── model_bisindo_final.keras  <-- taruh di sini
     ├── templates/
     ├── static/
     ├── app.py
     └── requirements.txt
     ```

4. **Jalankan aplikasi:**
   ```bash
   python app.py
   ```

5. **Buka browser:**
   - Akses `http://localhost:5000`

## Cara Penggunaan

1. Klik tombol "Mulai Kamera" untuk mengaktifkan webcam
2. Posisikan tangan Anda di dalam area deteksi (kotak hijau)
3. Tunjukkan isyarat huruf BISINDO
4. Sistem akan mendeteksi dan menampilkan hasil prediksi
5. Tekan "Tambah" untuk menyimpan huruf ke pembentuk kata

## Tips untuk Hasil Terbaik

- Gunakan pencahayaan yang cukup dan merata
- Pastikan latar belakang kontras dengan tangan
- Tahan posisi tangan selama 1-2 detik
- Posisikan tangan di tengah area deteksi
- Hindari gerakan tangan yang terlalu cepat

## Spesifikasi Model

| Parameter | Nilai |
|-----------|-------|
| Arsitektur | MobileNetV2 (Transfer Learning) |
| Input Size | 224 x 224 piksel |
| Output | 26 kelas (A-Z) |
| Optimizer | SGD |
| Akurasi Training | 99.83% |

## Troubleshooting

### Model tidak terdeteksi
- Pastikan file `model_bisindo_final.keras` ada di folder `models/`
- Periksa nama file sudah benar

### Kamera tidak bisa diakses
- Pastikan tidak ada aplikasi lain yang menggunakan kamera
- Berikan izin akses kamera pada browser
- Coba restart aplikasi

### Prediksi lambat
- Tutup aplikasi lain yang berat
- Pastikan TensorFlow terinstall dengan benar
- Gunakan GPU jika tersedia

## Struktur Project

```
flask_app/
├── app.py              # Main Flask application
├── requirements.txt    # Python dependencies
├── README.md          # Documentation
├── models/            # Folder untuk model .keras
├── templates/         # HTML templates
│   └── index.html
└── static/            # Static files (CSS, JS)
    └── css/
        └── style.css
```

## Tim Pengembang

- Siti Nurvatika (F55123044)
- Fransisca Aprilia Tarabu (F55123026)  
- I Wayan Arigayu Saputra (F55123044)

## Lisensi

Project ini dibuat untuk tugas akhir mata kuliah Computer Vision.
