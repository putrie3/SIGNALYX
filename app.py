import os
import platform
import subprocess

from flask import Flask, jsonify, request, send_from_directory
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


# =====================================
# WEBSITE ROUTES
# =====================================

@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/style.css")
def css():
    return send_from_directory(BASE_DIR, "style.css")


@app.route("/script.js")
def javascript():
    return send_from_directory(BASE_DIR, "script.js")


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
# RSSI MONITORING
# =====================================

@app.route("/rssi")
def get_rssi():

    try:
        system = platform.system()

        if system == "Windows":

            result = subprocess.check_output(
                ["netsh", "wlan", "show", "interfaces"],
                text=True,
                timeout=5
            )

            for line in result.splitlines():
                if "Signal" in line:
                    signal = int(
                        line.split(":")[1].strip().replace("%", "")
                    )

                    return jsonify({
                        "rssi": signal,
                        "unit": "%",
                        "status": "success"
                    })

        return jsonify({
            "rssi": None,
            "status": "unavailable",
            "message": "RSSI tidak tersedia pada server ini."
        })

    except Exception:
        return jsonify({
            "rssi": None,
            "status": "unavailable"
        })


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

        if not message:
            return jsonify({
                "error": "Pertanyaan tidak boleh kosong."
            }), 400

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=f"""
            Kamu adalah SIGNALYX AI Assistant, teman ngobrol yang ahli jaringan telekomunikasi.

Gaya menjawab:
- Gunakan bahasa Indonesia yang santai dan natural.
- Jawab langsung ke inti, jangan bertele-tele.
- Maksimal 3–5 kalimat untuk pertanyaan sederhana.
- Hindari bahasa kaku seperti buku pelajaran.
- Berikan contoh sederhana jika diperlukan.
- Gunakan emoji sesekali, jangan berlebihan.
- Jangan mengulang pertanyaan pengguna.
- Jika ditanya hal teknis, jelaskan dengan singkat dan mudah dipahami.
- Jika tidak tahu, katakan dengan jujur.

Kamu memahami WiFi, 4G, 5G, RSSI, Throughput, Latency, Jitter, Packet Loss, dan troubleshooting jaringan.

Pertanyaan pengguna:
{message}
"""
        )

        return jsonify({
            "reply": response.text
        })

    except Exception as error:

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
