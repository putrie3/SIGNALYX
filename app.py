import os
import time

from flask import Flask, jsonify, request, send_from_directory, Response
from flask_cors import CORS
from dotenv import load_dotenv
from google import genai

# =====================================
# SIGNALYX - NETWORK MONITORING SYSTEM
# =====================================

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(__name__, static_folder=None)
CORS(app)

# =====================================
# GEMINI AI CONFIGURATION
# =====================================

api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None

# Data untuk pengujian throughput: 5 MiB
SPEED_TEST_DATA = bytes(range(256)) * 20480


# =====================================
# WEBSITE ROUTES
# =====================================

@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/style.css")
def css():
    response = send_from_directory(BASE_DIR, "style.css")
    response.headers["Cache-Control"] = "no-cache"
    return response


@app.route("/script.js")
def javascript():
    response = send_from_directory(BASE_DIR, "script.js")
    response.headers["Cache-Control"] = "no-cache"
    return response


# =====================================
# SERVER STATUS
# =====================================

@app.route("/status")
def status():
    return jsonify({
        "application": "SIGNALYX",
        "status": "online",
        "ai": "connected" if client else "not configured"
    })


# =====================================
# LATENCY TEST
# =====================================

@app.route("/ping")
def ping():
    return jsonify({
        "status": "success",
        "timestamp": time.time()
    }), 200, {
        "Cache-Control": "no-store, no-cache, must-revalidate"
    }


# =====================================
# THROUGHPUT TEST
# =====================================

@app.route("/speed-test")
def speed_test():
    return Response(
        SPEED_TEST_DATA,
        status=200,
        mimetype="application/octet-stream",
        headers={
            "Content-Length": str(len(SPEED_TEST_DATA)),
            "Cache-Control": "no-store, no-cache, must-revalidate",
            "Pragma": "no-cache"
        }
    )


# =====================================
# GEMINI AI ASSISTANT
# =====================================

@app.route("/chat", methods=["POST"])
def chat():

    if not client:
        return jsonify({
            "error": "Gemini API Key belum dikonfigurasi."
        }), 503

    try:
        data = request.get_json(silent=True) or {}

        message = data.get("message", "").strip()
        metrics = data.get("metrics", {})

        if not message:
            return jsonify({
                "error": "Pertanyaan tidak boleh kosong."
            }), 400

        prompt = f"""
Kamu adalah SIGNALYX AI Assistant, teman ngobrol yang memahami
jaringan telekomunikasi dan performa internet.

GAYA MENJAWAB:
- Gunakan bahasa Indonesia yang santai dan natural.
- Jawab langsung ke inti.
- Jangan bertele-tele.
- Maksimal 3–5 kalimat untuk pertanyaan sederhana.
- Jelaskan istilah teknis dengan bahasa mudah.
- Gunakan emoji sesekali, jangan berlebihan.
- Jangan mengarang hasil pengukuran.

DATA MONITORING SIGNALYX TERBARU:
{metrics}

PENTING:
- Gunakan data monitoring di atas jika relevan dengan pertanyaan.
- Jika data belum tersedia, katakan bahwa pengukuran belum dilakukan.
- Throughput menunjukkan kecepatan transfer data ke server SIGNALYX.
- Latency menunjukkan waktu respons HTTP ke server SIGNALYX.
- Jitter menunjukkan variasi waktu respons tersebut.
- Packet Loss pada sistem ini merupakan estimasi kegagalan
  permintaan HTTP, bukan pengukuran kehilangan paket IP secara langsung.
- Jangan mengklaim mengukur RSSI perangkat pengguna.

PERTANYAAN PENGGUNA:
{message}
"""

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        return jsonify({
            "reply": response.text or "Maaf, aku belum bisa memberikan jawaban."
        })

    except Exception:
        app.logger.exception("Gemini API error")

        return jsonify({
            "error": "AI Assistant sedang mengalami gangguan."
        }), 500


# =====================================
# APPLICATION START
# =====================================

if __name__ == "__main__":

    port = int(os.environ.get("PORT", 5000))

    app.run(
        host="0.0.0.0",
        port=port,
        debug=False
    )
