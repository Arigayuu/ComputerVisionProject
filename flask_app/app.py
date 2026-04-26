"""
BISINDO Sign Language Recognition System
Flask Backend with .keras Model Integration

Sistem Pengenalan Bahasa Isyarat BISINDO Real-Time
Menggunakan MobileNetV2 Transfer Learning

Authors:
- Siti Nurvatika (F55123044)
- Fransisca Aprilia Tarabu (F55123026)
- I Wayan Arigayu Saputra (F55123044)
"""

import os
import cv2
import numpy as np
import base64
from flask import Flask, render_template, Response, jsonify, request
from flask_cors import CORS
import tensorflow as tf
from tensorflow import keras
import threading
import time

app = Flask(__name__)
CORS(app)

# =============================================
# KONFIGURASI MODEL
# =============================================
MODEL_PATH = os.path.join(os.path.dirname(__file__), 'models', 'model_bisindo_final.keras')
INPUT_SIZE = (224, 224)

# Label kelas BISINDO (A-Z)
CLASS_LABELS = [chr(i) for i in range(ord('A'), ord('Z') + 1)]

# Global variables
model = None
camera = None
is_camera_active = False
current_prediction = None
prediction_history = []
lock = threading.Lock()

# Variabel untuk stabilitas prediksi
stable_prediction = None
stable_start_time = None
last_saved_letter = None
STABILITY_THRESHOLD = 3.0  # 3 detik untuk auto-save

# Variabel untuk deteksi tangan
hand_detected = False
MIN_HAND_AREA_RATIO = 0.05  # Minimal 5% area ROI harus terdeteksi sebagai kulit

# =============================================
# LOAD MODEL
# =============================================
def load_model():
    """Load model .keras"""
    global model
    try:
        if os.path.exists(MODEL_PATH):
            print(f"[INFO] Loading model from: {MODEL_PATH}")
            model = keras.models.load_model(MODEL_PATH)
            print("[INFO] Model loaded successfully!")
            print(f"[INFO] Model input shape: {model.input_shape}")
            print(f"[INFO] Model output shape: {model.output_shape}")
            return True
        else:
            print(f"[WARNING] Model file not found: {MODEL_PATH}")
            print("[INFO] Running in demo mode - please add your model file")
            return False
    except Exception as e:
        print(f"[ERROR] Failed to load model: {e}")
        return False

# =============================================
# DETEKSI TANGAN (SKIN COLOR)
# =============================================
def detect_hand_in_roi(roi_frame):
    """
    Deteksi apakah ada tangan dalam ROI menggunakan skin color detection
    
    Returns:
        tuple: (is_hand_detected, hand_area_ratio, processed_roi)
    """
    # Convert ke HSV untuk deteksi warna kulit
    hsv = cv2.cvtColor(roi_frame, cv2.COLOR_BGR2HSV)
    
    # Range warna kulit dalam HSV (mencakup berbagai warna kulit)
    # Lower range
    lower_skin1 = np.array([0, 20, 70], dtype=np.uint8)
    upper_skin1 = np.array([20, 255, 255], dtype=np.uint8)
    
    # Upper range (untuk warna kulit yang lebih merah)
    lower_skin2 = np.array([170, 20, 70], dtype=np.uint8)
    upper_skin2 = np.array([180, 255, 255], dtype=np.uint8)
    
    # Buat mask untuk kedua range
    mask1 = cv2.inRange(hsv, lower_skin1, upper_skin1)
    mask2 = cv2.inRange(hsv, lower_skin2, upper_skin2)
    mask = cv2.bitwise_or(mask1, mask2)
    
    # Morphological operations untuk mengurangi noise
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
    
    # Hitung rasio area kulit terhadap total area ROI
    total_pixels = roi_frame.shape[0] * roi_frame.shape[1]
    skin_pixels = cv2.countNonZero(mask)
    skin_ratio = skin_pixels / total_pixels
    
    # Tentukan apakah tangan terdeteksi
    is_detected = skin_ratio >= MIN_HAND_AREA_RATIO
    
    return is_detected, skin_ratio, mask

# =============================================
# PREPROCESSING
# =============================================
def preprocess_frame(frame, roi_coords=None):
    """
    Preprocess frame untuk prediksi model
    
    Args:
        frame: Frame BGR dari OpenCV
        roi_coords: Tuple (x, y, w, h) untuk Region of Interest
    
    Returns:
        Preprocessed image ready for model prediction
    """
    # Extract ROI jika ada
    if roi_coords:
        x, y, w, h = roi_coords
        roi = frame[y:y+h, x:x+w]
    else:
        roi = frame
    
    # Resize ke input size model (224x224)
    resized = cv2.resize(roi, INPUT_SIZE)
    
    # Convert BGR to RGB
    rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)
    
    # Normalize ke [0, 1] - sesuai dengan preprocessing MobileNetV2
    normalized = rgb.astype(np.float32) / 255.0
    
    # Tambahkan batch dimension
    batch = np.expand_dims(normalized, axis=0)
    
    return batch

# =============================================
# PREDIKSI
# =============================================
def predict_sign(frame, roi_coords=None):
    """
    Prediksi huruf BISINDO dari frame
    
    Returns:
        dict: {label, confidence, top5, hand_detected}
    """
    global model, current_prediction, hand_detected
    global stable_prediction, stable_start_time, last_saved_letter
    
    # Extract ROI untuk deteksi tangan
    if roi_coords:
        x, y, w, h = roi_coords
        roi_frame = frame[y:y+h, x:x+w]
    else:
        roi_frame = frame
    
    # Deteksi apakah ada tangan
    is_hand, skin_ratio, skin_mask = detect_hand_in_roi(roi_frame)
    hand_detected = is_hand
    
    # Jika tidak ada tangan, return hasil kosong
    if not is_hand:
        with lock:
            stable_prediction = None
            stable_start_time = None
            current_prediction = {
                'label': None,
                'confidence': 0,
                'top5': [],
                'hand_detected': False,
                'skin_ratio': round(skin_ratio * 100, 2),
                'stable_time': 0,
                'auto_saved': False,
                'demo_mode': model is None
            }
        return current_prediction
    
    if model is None:
        # Demo mode - return random prediction
        import random
        label = random.choice(CLASS_LABELS)
        confidence = random.uniform(0.7, 0.99)
        result = {
            'label': label,
            'confidence': round(confidence * 100, 2),
            'top5': [
                {'label': label, 'confidence': round(confidence * 100, 2)},
                {'label': random.choice(CLASS_LABELS), 'confidence': round(random.uniform(0.1, 0.3) * 100, 2)},
                {'label': random.choice(CLASS_LABELS), 'confidence': round(random.uniform(0.05, 0.1) * 100, 2)},
            ],
            'hand_detected': True,
            'skin_ratio': round(skin_ratio * 100, 2),
            'demo_mode': True
        }
    else:
        try:
            # Preprocess frame
            processed = preprocess_frame(frame, roi_coords)
            
            # Prediksi
            predictions = model.predict(processed, verbose=0)[0]
            
            # Get top prediction
            top_idx = np.argmax(predictions)
            top_label = CLASS_LABELS[top_idx]
            top_confidence = float(predictions[top_idx]) * 100
            
            # Get top 5 predictions
            top5_indices = np.argsort(predictions)[-5:][::-1]
            top5 = [
                {
                    'label': CLASS_LABELS[idx],
                    'confidence': round(float(predictions[idx]) * 100, 2)
                }
                for idx in top5_indices
            ]
            
            result = {
                'label': top_label,
                'confidence': round(top_confidence, 2),
                'top5': top5,
                'hand_detected': True,
                'skin_ratio': round(skin_ratio * 100, 2),
                'demo_mode': False
            }
            
        except Exception as e:
            print(f"[ERROR] Prediction failed: {e}")
            return None
    
    # Cek stabilitas prediksi untuk auto-save
    current_time = time.time()
    auto_saved = False
    stable_time = 0
    
    with lock:
        if stable_prediction == result['label']:
            # Prediksi sama dengan sebelumnya
            if stable_start_time is not None:
                stable_time = current_time - stable_start_time
                
                # Auto-save jika sudah 3 detik dan belum disimpan
                if stable_time >= STABILITY_THRESHOLD and last_saved_letter != result['label']:
                    auto_saved = True
                    last_saved_letter = result['label']
                    prediction_history.append({
                        'letter': result['label'],
                        'confidence': result['confidence'],
                        'time': time.strftime('%H:%M:%S'),
                        'auto_saved': True
                    })
        else:
            # Prediksi berubah, reset timer
            stable_prediction = result['label']
            stable_start_time = current_time
            stable_time = 0
    
    result['stable_time'] = round(stable_time, 1)
    result['auto_saved'] = auto_saved
    
    with lock:
        current_prediction = result
    
    return result

# =============================================
# VIDEO STREAMING
# =============================================
def generate_frames():
    """Generator untuk video streaming dengan overlay"""
    global camera, is_camera_active, current_prediction, hand_detected
    global stable_prediction, stable_start_time
    
    # ROI configuration (center of frame)
    roi_x, roi_y = 160, 80
    roi_w, roi_h = 320, 320
    
    while is_camera_active:
        success, frame = camera.read()
        if not success:
            break
        
        # Mirror frame untuk tampilan selfie
        frame = cv2.flip(frame, 1)
        
        # Prediksi menggunakan ROI
        result = predict_sign(frame, (roi_x, roi_y, roi_w, roi_h))
        
        # Warna ROI berdasarkan deteksi tangan
        if result and result.get('hand_detected'):
            # Hijau jika tangan terdeteksi
            roi_color = (0, 255, 0)
            status_text = "Tangan Terdeteksi"
        else:
            # Merah jika tidak ada tangan
            roi_color = (0, 0, 255)
            status_text = "Posisikan Tangan di Sini"
        
        # Draw ROI rectangle
        cv2.rectangle(frame, (roi_x, roi_y), (roi_x + roi_w, roi_y + roi_h), 
                     roi_color, 3)
        
        # Draw corner accents
        corner_len = 30
        # Top-left
        cv2.line(frame, (roi_x, roi_y), (roi_x + corner_len, roi_y), roi_color, 5)
        cv2.line(frame, (roi_x, roi_y), (roi_x, roi_y + corner_len), roi_color, 5)
        # Top-right
        cv2.line(frame, (roi_x + roi_w, roi_y), (roi_x + roi_w - corner_len, roi_y), roi_color, 5)
        cv2.line(frame, (roi_x + roi_w, roi_y), (roi_x + roi_w, roi_y + corner_len), roi_color, 5)
        # Bottom-left
        cv2.line(frame, (roi_x, roi_y + roi_h), (roi_x + corner_len, roi_y + roi_h), roi_color, 5)
        cv2.line(frame, (roi_x, roi_y + roi_h), (roi_x, roi_y + roi_h - corner_len), roi_color, 5)
        # Bottom-right
        cv2.line(frame, (roi_x + roi_w, roi_y + roi_h), (roi_x + roi_w - corner_len, roi_y + roi_h), roi_color, 5)
        cv2.line(frame, (roi_x + roi_w, roi_y + roi_h), (roi_x + roi_w, roi_y + roi_h - corner_len), roi_color, 5)
        
        # Label untuk ROI
        cv2.putText(frame, status_text, (roi_x, roi_y - 15),
                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, roi_color, 2)
        
        if result and result.get('hand_detected') and result.get('label'):
            # Tampilkan hasil prediksi
            label_text = f"{result['label']} ({result['confidence']:.1f}%)"
            cv2.putText(frame, label_text, (roi_x, roi_y + roi_h + 35),
                       cv2.FONT_HERSHEY_SIMPLEX, 1.2, (0, 255, 0), 3)
            
            # Tampilkan progress bar stabilitas
            if result.get('stable_time', 0) > 0:
                progress = min(result['stable_time'] / STABILITY_THRESHOLD, 1.0)
                bar_width = int(roi_w * progress)
                cv2.rectangle(frame, (roi_x, roi_y + roi_h + 50), 
                            (roi_x + bar_width, roi_y + roi_h + 60), (0, 255, 255), -1)
                cv2.rectangle(frame, (roi_x, roi_y + roi_h + 50), 
                            (roi_x + roi_w, roi_y + roi_h + 60), (100, 100, 100), 2)
                
                time_text = f"Auto-save: {result['stable_time']:.1f}s / {STABILITY_THRESHOLD}s"
                cv2.putText(frame, time_text, (roi_x, roi_y + roi_h + 80),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)
            
            # Tampilkan notifikasi auto-save
            if result.get('auto_saved'):
                cv2.putText(frame, "TERSIMPAN!", (roi_x + roi_w//2 - 70, roi_y + roi_h//2),
                           cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 255), 3)
        
        # Status mode
        mode_text = "DEMO MODE" if result and result.get('demo_mode') else "LIVE"
        cv2.putText(frame, mode_text, (10, 30),
                   cv2.FONT_HERSHEY_SIMPLEX, 0.7, 
                   (0, 165, 255) if result and result.get('demo_mode') else (0, 255, 0), 2)
        
        # Skin ratio indicator
        if result:
            skin_text = f"Skin: {result.get('skin_ratio', 0):.1f}%"
            cv2.putText(frame, skin_text, (10, 60),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.5, (200, 200, 200), 1)
        
        # Encode frame untuk streaming
        ret, buffer = cv2.imencode('.jpg', frame)
        frame_bytes = buffer.tobytes()
        
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
        
        # Control frame rate
        time.sleep(0.033)  # ~30 FPS

# =============================================
# ROUTES
# =============================================
@app.route('/')
def index():
    """Halaman utama"""
    return render_template('index.html')

@app.route('/video_feed')
def video_feed():
    """Video streaming endpoint"""
    return Response(generate_frames(),
                   mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/start_camera', methods=['POST'])
def start_camera():
    """Mulai kamera"""
    global camera, is_camera_active, stable_prediction, stable_start_time, last_saved_letter
    
    try:
        # Reset state
        stable_prediction = None
        stable_start_time = None
        last_saved_letter = None
        
        if camera is None:
            camera = cv2.VideoCapture(0)
            camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
            camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        
        is_camera_active = True
        return jsonify({'status': 'success', 'message': 'Camera started'})
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)})

@app.route('/stop_camera', methods=['POST'])
def stop_camera():
    """Stop kamera"""
    global camera, is_camera_active
    
    is_camera_active = False
    if camera:
        camera.release()
        camera = None
    
    return jsonify({'status': 'success', 'message': 'Camera stopped'})

@app.route('/predict', methods=['POST'])
def predict_endpoint():
    """Endpoint untuk prediksi dari image base64"""
    global current_prediction
    
    try:
        data = request.json
        if 'image' not in data:
            return jsonify({'error': 'No image provided'}), 400
        
        # Decode base64 image
        image_data = data['image'].split(',')[1] if ',' in data['image'] else data['image']
        image_bytes = base64.b64decode(image_data)
        nparr = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        # ROI dari request atau default
        roi_coords = data.get('roi', None)
        if roi_coords:
            roi_coords = tuple(roi_coords)
        
        # Prediksi
        result = predict_sign(frame, roi_coords)
        
        if result:
            return jsonify(result)
        else:
            return jsonify({'error': 'Prediction failed'}), 500
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/current_prediction')
def get_current_prediction():
    """Get current prediction"""
    global current_prediction
    
    with lock:
        if current_prediction:
            return jsonify(current_prediction)
        return jsonify({
            'label': None, 
            'confidence': 0, 
            'hand_detected': False,
            'stable_time': 0
        })

@app.route('/model_status')
def model_status():
    """Cek status model"""
    return jsonify({
        'loaded': model is not None,
        'model_path': MODEL_PATH,
        'input_size': INPUT_SIZE,
        'num_classes': len(CLASS_LABELS),
        'classes': CLASS_LABELS
    })

@app.route('/add_to_history', methods=['POST'])
def add_to_history():
    """Tambah prediksi ke history"""
    global prediction_history, last_saved_letter
    
    data = request.json
    if 'letter' in data:
        prediction_history.append({
            'letter': data['letter'],
            'confidence': data.get('confidence', 0),
            'time': time.strftime('%H:%M:%S'),
            'auto_saved': False
        })
        last_saved_letter = data['letter']
        return jsonify({'status': 'success', 'history': prediction_history})
    return jsonify({'status': 'error'}), 400

@app.route('/clear_history', methods=['POST'])
def clear_history():
    """Hapus history"""
    global prediction_history, last_saved_letter, stable_prediction, stable_start_time
    prediction_history = []
    last_saved_letter = None
    stable_prediction = None
    stable_start_time = None
    return jsonify({'status': 'success'})

@app.route('/get_history')
def get_history():
    """Get prediction history"""
    # Return kata yang terbentuk
    word = ''.join([h['letter'] for h in prediction_history])
    return jsonify({
        'history': prediction_history,
        'word': word
    })

@app.route('/reset_stable', methods=['POST'])
def reset_stable():
    """Reset stabilitas untuk huruf baru"""
    global stable_prediction, stable_start_time, last_saved_letter
    stable_prediction = None
    stable_start_time = None
    last_saved_letter = None
    return jsonify({'status': 'success'})

# =============================================
# MAIN
# =============================================
if __name__ == '__main__':
    print("=" * 50)
    print("BISINDO Sign Language Recognition System")
    print("=" * 50)
    
    # Load model
    model_loaded = load_model()
    
    if not model_loaded:
        print("\n" + "=" * 50)
        print("PETUNJUK:")
        print("1. Salin file 'model_bisindo_final.keras' ke folder 'models/'")
        print("2. Restart aplikasi ini")
        print("=" * 50 + "\n")
    
    print("\n[INFO] Starting Flask server...")
    print("[INFO] Open http://localhost:5000 in your browser")
    
    app.run(host='0.0.0.0', port=5000, debug=True, threaded=True)
