// SIGNALYX - Network Monitoring

const startBtn = document.getElementById("startBtn");

const rssiDisplay = document.getElementById("rssi");
const throughputDisplay = document.getElementById("throughput");
const latencyDisplay = document.getElementById("latency");

let monitoring = false;

// Membaca estimasi kecepatan koneksi
function measureThroughput() {
    const connection = navigator.connection;

    if (connection && connection.downlink) {
        throughputDisplay.textContent =
            connection.downlink.toFixed(2);
    } else {
        throughputDisplay.textContent = "N/A";
    }
}

// Mengukur latency server
async function measureLatency() {
    const start = performance.now();

    try {
        await fetch(
            window.location.href + "?test=" + Date.now(),
            {
                method: "HEAD",
                cache: "no-store"
            }
        );

        const end = performance.now();

        latencyDisplay.textContent =
            Math.round(end - start);

    } catch (error) {
        latencyDisplay.textContent = "Error";
    }
}

// RSSI belum bisa dibaca langsung oleh browser
function measureRSSI() {
    rssiDisplay.textContent = "N/A";
}

// Monitoring utama
async function startMonitoring() {

    if (monitoring) return;

    monitoring = true;

    startBtn.textContent = "STOP MONITORING";

    measureRSSI();

    while (monitoring) {

        measureThroughput();

        await measureLatency();

        await new Promise(resolve =>
            setTimeout(resolve, 3000)
        );
    }
}

// Stop monitoring
function stopMonitoring() {

    monitoring = false;

    startBtn.textContent = "START MONITORING";
}

// Tombol monitoring
startBtn.addEventListener("click", () => {

    if (monitoring) {
        stopMonitoring();
    } else {
        startMonitoring();
    }

});

// AI Assistant sementara
const aiInput = document.querySelector(".assistant input");
const aiButton = document.querySelector(".assistant button");

aiButton.addEventListener("click", () => {

    const question = aiInput.value.trim();

    if (!question) {
        alert("Silakan masukkan pertanyaan!");
        return;
    }

    alert(
        "SIGNALYX AI Assistant\n\n" +
        "Pertanyaan kamu: " + question +
        "\n\nAI Assistant sedang dalam tahap pengembangan."
    );

    aiInput.value = "";

});

console.log("SIGNALYX successfully initialized!");
// Membaca RSSI langsung dari Python Flask
async function updateRSSI() {
    try {
        const response = await fetch("http://10.43.194.248:5000/rssi");
        const data = await response.json();

        if (data.rssi !== null) {
            rssiDisplay.textContent = data.rssi + "%";
        } else {
            rssiDisplay.textContent = "N/A";
        }

    } catch (error) {
        console.error("Gagal membaca RSSI:", error);
        rssiDisplay.textContent = "N/A";
    }
}

// Update setiap 2 detik
setInterval(() => {
    if (monitoring) {
        updateRSSI();
    }
}, 2000);
