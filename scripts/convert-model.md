# Panduan Konversi Model Keras ke TensorFlow.js

## Langkah 1: Install TensorFlow.js Converter

```bash
pip install tensorflowjs
```

## Langkah 2: Konversi Model

Jalankan perintah berikut untuk mengkonversi model `.keras` ke format TensorFlow.js:

```bash
tensorflowjs_converter \
    --input_format=keras \
    --output_format=tfjs_layers_model \
    model_bisindo_final.keras \
    ./tfjs_model
```

## Langkah 3: Salin File ke Project

Setelah konversi, Anda akan mendapatkan folder `tfjs_model` dengan file:
- `model.json` - Arsitektur model
- `group1-shard1of1.bin` (atau beberapa file .bin) - Weight model

Salin semua file ke folder `/public/model/` di project ini:

```bash
mkdir -p public/model
cp tfjs_model/* public/model/
```

## Langkah 4: Verifikasi

Struktur folder seharusnya:
```
public/
└── model/
    ├── model.json
    └── group1-shard1of1.bin
```

## Langkah 5: Jalankan Website

```bash
pnpm dev
```

Buka browser dan akses `http://localhost:3000`

---

## Troubleshooting

### Error: Model tidak bisa dimuat
- Pastikan semua file model (`.json` dan `.bin`) ada di `/public/model/`
- Periksa nama file di `model.json` sesuai dengan file `.bin` yang ada

### Error: Input shape tidak cocok
- Model mengharapkan input dengan ukuran 224x224x3
- Website sudah otomatis melakukan resize dan normalisasi

### Error: CORS pada local development
- Pastikan menjalankan melalui `pnpm dev`, bukan membuka file HTML langsung

---

## Catatan Teknis

- Model menggunakan MobileNetV2 dengan Transfer Learning
- Input: Gambar RGB 224x224 piksel
- Output: 26 kelas (A-Z)
- Normalisasi: Pixel values / 255.0 (range 0-1)
- Optimizer terbaik: SGD dengan akurasi 99.83%
