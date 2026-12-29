// ==========================================
// SIGNALYX - NETWORK PERFORMANCE MONITOR
// ==========================================

const startBtn = document.getElementById("startBtn");
const monitorStatus = document.getElementById("monitorStatus");

const throughputDisplay = document.getElementById("throughput");
const latencyDisplay = document.getElementById("latency");
const packetLossDisplay = document.getElementById("packetLoss");
const jitterDisplay = document.getElementById("jitter");

const locationStatus = document.getElementById("locationStatus");

let monitoring = false;
let monitoringTimer = null;

let latencyHistory = [];

let latestMetrics = {
    throughput: null,
    latency: null,
    packetLoss: null,
    jitter: null
};


// ==========================================
// SPEEDOMETER
// ==========================================

function updateGauge(needleId, arcId, value, maxValue) {

    const needle = document.getElementById(needleId);
    const arc = document.getElementById(arcId);

    if (!needle || !arc || value === null || !Number.isFinite(value)) {
        return;
    }

    const percentage = Math.max(0, Math.min(value / maxValue, 1));

    const angle = -90 + percentage * 180;

    needle.style.transform = `rotate(${angle}deg)`;

    const circumference = 362;

    arc.style.strokeDasharray = circumference;
    arc.style.strokeDashoffset =
        circumference * (1 - percentage);
}


// ==========================================
// THROUGHPUT MEASUREMENT
// ==========================================

async function measureThroughput() {

    const startTime = performance.now();

    try {

        const response = await fetch(
            "/speed-test?test=" + Date.now(),
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("Throughput test failed");
        }

        const data = await response.arrayBuffer();

        const endTime = performance.now();

        const duration = (endTime - startTime) / 1000;

        if (duration <= 0 || data.byteLength === 0) {
            throw new Error("Invalid measurement");
        }

        const speed =
            (data.byteLength * 8) / duration / 1000000;

        throughputDisplay.textContent = speed.toFixed(2);

        latestMetrics.throughput = Number(speed.toFixed(2));

        updateGauge(
            "throughputNeedle",
            "throughputArc",
            speed,
            250
        );

    } catch (error) {

        throughputDisplay.textContent = "N/A";
        latestMetrics.throughput = null;

        console.error("Throughput Error:", error);
    }
}


// ==========================================
// LATENCY MEASUREMENT
// ==========================================

async function measureLatency() {

    const startTime = performance.now();

    try {

        const response = await fetch(
            "/ping?test=" + Date.now(),
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("Latency test failed");
        }

        await response.json();

        const endTime = performance.now();

        const latency = endTime - startTime;

        latencyHistory.push(latency);

        if (latencyHistory.length > 10) {
            latencyHistory.shift();
        }

        latencyDisplay.textContent =
            Math.round(latency);

        latestMetrics.latency = Number(latency.toFixed(2));

        updateGauge(
            "latencyNeedle",
            "latencyArc",
            latency,
            250
        );

        calculateJitter();

    } catch (error) {

        latencyDisplay.textContent = "N/A";
        latestMetrics.latency = null;

        console.error("Latency Error:", error);
    }
}


// ==========================================
// JITTER CALCULATION
// ==========================================

function calculateJitter() {

    if (latencyHistory.length < 2) {
        return;
    }

    let totalDifference = 0;

    for (let i = 1; i < latencyHistory.length; i++) {

        totalDifference += Math.abs(
            latencyHistory[i] - latencyHistory[i - 1]
        );

    }

    const jitter =
        totalDifference / (latencyHistory.length - 1);

    jitterDisplay.textContent = jitter.toFixed(2);

    latestMetrics.jitter = Number(jitter.toFixed(2));
}


// ==========================================
// PACKET LOSS MEASUREMENT
// ==========================================

async function measurePacketLoss() {

    const totalTests = 5;

    let failedTests = 0;

    for (let i = 0; i < totalTests; i++) {

        if (!monitoring) return;

        try {

            const response = await fetch(
                "/ping?packet-test=" + Date.now() + "-" + i,
                { cache: "no-store" }
            );

            if (!response.ok) {
                failedTests++;
            }

            else {
                await response.json();
            }

        } catch (error) {

            failedTests++;

        }

    }

    const packetLoss =
        (failedTests / totalTests) * 100;

    packetLossDisplay.textContent =
        packetLoss.toFixed(1);

    latestMetrics.packetLoss =
        Number(packetLoss.toFixed(1));

    updateGauge(
        "packetLossNeedle",
        "packetLossArc",
        packetLoss,
        100
    );
}


// ==========================================
// LOCATION
// ==========================================

function detectLocation() {

    if (!navigator.geolocation) {

        locationStatus.textContent =
            "Location: Not supported by browser";

        return;
    }

    locationStatus.textContent =
        "Location: Detecting...";

    navigator.geolocation.getCurrentPosition(

        (position) => {

            const latitude =
                position.coords.latitude.toFixed(4);

            const longitude =
                position.coords.longitude.toFixed(4);

            locationStatus.textContent =
                `Location: ${latitude}, ${longitude}`;

        },

        () => {

            locationStatus.textContent =
                "Location: Permission denied or unavailable";

        },

        {
            enableHighAccuracy: true,
            timeout: 10000
        }

    );
}


// ==========================================
// MONITORING LOOP
// ==========================================

async function monitoringLoop() {

    if (!monitoring) return;

    monitorStatus.textContent =
        "Monitoring network performance...";

    await measureLatency();

    if (!monitoring) return;

    await measureThroughput();

    if (!monitoring) return;

    await measurePacketLoss();

    if (!monitoring) return;

    monitorStatus.textContent =
        "Monitoring active - Results updated.";

    if (monitoring) {

        monitoringTimer = setTimeout(
            monitoringLoop,
            3000
        );

    }
}


// ==========================================
// START MONITORING
// ==========================================

function startMonitoring() {

    if (monitoring) return;

    monitoring = true;

    startBtn.textContent = "STOP MONITORING";

    detectLocation();

    monitorStatus.textContent =
        "Starting network measurement...";

    monitoringLoop();
}


// ==========================================
// STOP MONITORING
// ==========================================

function stopMonitoring() {

    monitoring = false;

    clearTimeout(monitoringTimer);

    startBtn.textContent = "START MONITORING";

    monitorStatus.textContent =
        "Monitoring stopped.";
}


// ==========================================
// START / STOP BUTTON
// ==========================================

startBtn.addEventListener("click", () => {

    if (monitoring) {

        stopMonitoring();

    } else {

        startMonitoring();

    }

});


// ==========================================
// AI NETWORK ASSISTANT
// ==========================================

const aiInput = document.getElementById("aiInput");
const aiButton = document.getElementById("aiButton");
const aiResponse = document.getElementById("aiResponse");


async function askAI() {

    const question = aiInput.value.trim();

    if (!question) {

        aiResponse.textContent =
            "Silakan masukkan pertanyaan terlebih dahulu.";

        return;
    }

    aiButton.disabled = true;

    aiButton.textContent = "THINKING...";

    aiResponse.style.display = "block";

    aiResponse.textContent =
        "SIGNALYX AI sedang menganalisis jaringanmu...";

    try {

        const response = await fetch("/chat", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                message: question,

                metrics: latestMetrics

            })

        });

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error || "Gagal menghubungi AI Assistant."
            );

        }

        aiResponse.textContent = data.reply;

        aiInput.value = "";

    } catch (error) {

        aiResponse.textContent =
            "Maaf, AI Assistant sedang mengalami gangguan.\n" +
            error.message;

        console.error("AI Error:", error);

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


// ==========================================
// INITIALIZATION
// ==========================================

console.log("SIGNALYX Network Monitor initialized.");
