// SIGNALYX - Network Monitoring

const startBtn = document.getElementById("startBtn");

const rssiDisplay = document.getElementById("rssi");
const throughputDisplay = document.getElementById("throughput");
const latencyDisplay = document.getElementById("latency");

let monitoring = false;


// ================================
// RSSI MONITORING
// ================================

function measureRSSI() {
    rssiDisplay.textContent = "N/A";
}


// ================================
// THROUGHPUT MONITORING
// ================================

function measureThroughput() {
    const connection = navigator.connection;
    let speed = 0;

    if (connection && connection.downlink) {
        speed = connection.downlink;
        throughputDisplay.textContent = speed.toFixed(2);
    } else {
        throughputDisplay.textContent = "N/A";
    }

    // Menggerakkan jarum speedometer
    const needle = document.getElementById("speedNeedle");

    if (needle) {
        const angle = -90 + Math.min(speed / 100, 1) * 180;
        needle.style.transform = `rotate(${angle}deg)`;
    }
}


// ================================
// LATENCY MONITORING
// ================================

async function measureLatency() {
    const start = performance.now();

    try {
        await fetch(
            window.location.origin + "/status?test=" + Date.now(),
            { cache: "no-store" }
        );

        const end = performance.now();

        latencyDisplay.textContent =
            Math.round(end - start);

    } catch (error) {
        latencyDisplay.textContent = "Error";
    }
}


// ================================
// START MONITORING
// ================================

async function startMonitoring() {

    if (monitoring) return;

    monitoring = true;
    startBtn.textContent = "STOP MONITORING";

    while (monitoring) {

        measureRSSI();
        measureThroughput();

        await measureLatency();

        await new Promise(resolve =>
            setTimeout(resolve, 3000)
        );
    }
}


// ================================
// STOP MONITORING
// ================================

function stopMonitoring() {

    monitoring = false;

    startBtn.textContent = "START MONITORING";
}


// ================================
// MONITORING BUTTON
// ================================

startBtn.addEventListener("click", () => {

    if (monitoring) {
        stopMonitoring();
    } else {
        startMonitoring();
    }

});


// ================================
// GEMINI AI ASSISTANT
// ================================

const aiInput = document.querySelector(".assistant input");
const aiButton = document.querySelector(".assistant button");

const aiResponse = document.createElement("div");

aiResponse.style.marginTop = "20px";
aiResponse.style.padding = "15px";
aiResponse.style.borderRadius = "10px";
aiResponse.style.background = "#080d1b";
aiResponse.style.color = "#52e5f2";
aiResponse.style.whiteSpace = "pre-wrap";
aiResponse.style.display = "none";

document.querySelector(".assistant").appendChild(aiResponse);


async function askAI() {

    const question = aiInput.value.trim();

    if (!question) {
        aiResponse.style.display = "block";
        aiResponse.textContent =
            "Silakan masukkan pertanyaan terlebih dahulu.";
        return;
    }

    aiButton.disabled = true;
    aiButton.textContent = "THINKING...";

    aiResponse.style.display = "block";
    aiResponse.textContent =
        "SIGNALYX AI sedang memproses pertanyaanmu...";

    try {

        const response = await fetch("/chat", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: question
            })

        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Gagal menghubungi Gemini AI."
            );
        }

        aiResponse.textContent = data.reply;

        aiInput.value = "";

    } catch (error) {

        aiResponse.textContent =
            "Maaf, AI Assistant mengalami gangguan.\n" +
            error.message;

        console.error("Gemini Error:", error);

    } finally {

        aiButton.disabled = false;
        aiButton.textContent = "ASK AI";

    }
}


aiButton.addEventListener("click", askAI);

aiInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        askAI();
    }

});


console.log("SIGNALYX successfully initialized!");
