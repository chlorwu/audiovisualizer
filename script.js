const file = document.getElementById("file");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});

let audioCtx;
let analyzer;
let frequencyData;
let timeData;
let particles = [];

class Particle {
    constructor(index) {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = (Math.random() - 0.5) * 2;
        this.baseRadius = 2;
        this.color = `hsl(${Math.random() * 360}, 100%, 60%)`;

        this.dataIndex = index;
    }


    update(freqValue) {
        const speedBoost = 1 + (freqValue / 255) * 4;
        this.x += this.vx * speedBoost;
        this.y += this.vy * speedBoost;

        if (this.x < 0) this.x = canvas.width;
        if (this.x > canvas.width) this.x = 0;
        if (this.y < 0) this.y = canvas.height;
        if (this.y > canvas.height) this.y = 0;
    }

    draw(freqValue) {
        ctx.beginPath();
        const dynamicRadius = this.baseRadius + (freqValue / 255) * 12;
        ctx.arc(this.x, this.y, dynamicRadius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
    }
}

for (let i = 0; i < 150; i++) {
    const assignedBin = Math.floor((i / 150) * 256);
    particles.push(new Particle(assignedBin));
}

file.onchange = () => {
    if (!file.files.length) return;
    audio.src = URL.createObjectURL(file.files[0]);
}

audio.onplay = () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();

        const source = audioCtx.createMediaElementSource(audio);
        analyzer = audioCtx.createAnalyser();
        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);

        analyzer.fftSize = 2048;
        frequencyData = new Uint8Array(analyzer.frequencyBinCount);
        timeData = new Uint8Array(analyzer.frequencyBinCount);

        draw();
    }

    audioCtx.resume();
}

function draw() {
    requestAnimationFrame(draw);

    analyzer.getByteFrequencyData(frequencyData);
    analyzer.getByteTimeDomainData(timeData);

    ctx.fillStyle = "rgba(17, 17, 17, 0.25)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let particle of particles) {
        const freqValue = frequencyData[particle.dataIndex];
        particle.update(freqValue);
        particle.draw(freqValue);
    }

    ctx.lineWidth = 2;
    ctx.strokeStyle = "purple";
    ctx.beginPath();

    const sliceWidth = canvas.width * 1.0 / timeData.length;
    let x= 0;

    for (let i = 0; i < timeData.length; i++) {
        const v = timeData[i] / 128.0;
        const y = v * (canvas.height / 2);

        if (i == 0) {
            ctx.moveTo(x, y);
        }
        else {
            ctx.lineTo(x, y);
        }

        x += sliceWidth;
    }

    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
}