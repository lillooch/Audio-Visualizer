const file = document.getElementById("file"); // file uploader
const audio = document.getElementById("audio"); // you play audio through this
const canvas = document.getElementById("canvas"); // the tag we draw our visualizer to
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas
const songListContainer = document.getElementById("song-list");
const trackTitle = document.getElementById("track-title");
const trackArtist = document.getElementById("track-artist");

const jukeboxTracks = [
    {
        title: "Celebrity Skin",
        artist: "Hole",
        src: "hole.mp3",
        cover: "celebrityskin.png",
    },
    {
        title: "Radio",
        artist: "Beabadoobee",
        src: "bea.mp3",
        cover: "Radio.png",
    },
    {
        title: "I'm So Sick",
        artist: "Flyleaf",
        src: "sosick.mp3",
        cover: "flyleaf.png",
    },
    {
        title: "Pressure",
        artist: "Paramore",
        src: "paramore.mp3",
        cover: "pressure.png",
    }
];

let currentTrackIndex = 0;
let rotationAngle = 0;
let particles = [];
let albumCoverImg = new Image();
albumCoverImg.crossOrigin = "anonymous";
albumCoverImg.src = jukeboxTracks[0].cover;

function renderPlaylist() {
    songListContainer.innerHTML = "";
    jukeboxTracks.forEach((track, index) => {
        const card = document.createElement("div");
        card.className = `song-card ${index === currentTrackIndex ? "active" : ""}`;
        card.innerHTML = `
            <img class="song-cover" src="${track.cover}" alt="${track.title} cover">
            <div class="song-info">
                <div class="song-title">${track.title}</div>
                <div class="song-artist">${track.artist}</div>
            </div>
            <div class="play-icon">${index === currentTrackIndex && !audio.paused ? "❚❚" : "▶"}</div>
        `;
        card.addEventListener("click", () => {
            if (index === currentTrackIndex && !audio.paused) {
                audio.pause();
            } else {
                playTrack(index);
            }
        });

        songListContainer.appendChild(card);
    });
}

function playTrack(index) {
    currentTrackIndex = index;
    const track = jukeboxTracks[index];

    trackTitle.textContent = track.title;
    trackArtist.textContent = track.artist;

    const nextImg = new Image();
    nextImg.crossOrigin = "anonymous";
    nextImg.onload = () => {
        albumCoverImg = nextImg;
    };
    nextImg.src = track.cover;

    audio.src = track.src;
    audio.play().catch((err) => console.log("Play interrupted:", err));
    renderPlaylist();
}

file.onchange = () => { // makes the function run whenever you upload a file
    if (!file.files.length) return; // only run if a file was selected

    const customFile = file.files[0];
    const newTrack = {
        title: customFile.name.replace(/\.[^/.]+$/, ""),
        artist: "Uploaded Track",
        src: URL.createObjectURL (customFile),
        cover: "unknown.png"
    };

    jukeboxTracks.push(newTrack);
    playTrack(jukeboxTracks.length -1);
};

let audioCtx; // lets us interact with the browser's audio
let analyzer; // the audio analyzer!
let data; // frequency data
let animationStarted = false;

function initParticles() {
    const recordRadius = 100;
    const maxRadius = canvas.width / 2 - 10;
    particles = Array.from({ length: 40 }, () => ({
        angle: Math.random() * Math.PI * 2,
        distance: recordRadius + 20 + Math.random() * (maxRadius - recordRadius - 30),
        size: 2 + Math.random() * 3,
        speed: 0.4 + Math.random() * 1.2,
        color: Math.random() > 0.5 ? "#ec4899" : "#8b5cf6"
    }));
}

audio.onplay = () => { // upon playing the song
    if (!audioCtx) { // make sure everything is only initialized once
        const AudioContextClass = window.AudioContext || window.webkitAudioContext; 
        audioCtx = new AudioContextClass(); 

        const source = audioCtx.createMediaElementSource(audio); // audio source
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer); // connect analyzer to the audio 
        analyzer.connect(audioCtx.destination); // send to your speakers

        analyzer.fftSize = 256;
        analyzer.smoothingTimeConstant = 0.75;

        data = new Uint8Array(analyzer.frequencyBinCount); // array of frequencies!
        initParticles();
    }
        if (audioCtx.state === "suspended") {
            audioCtx.resume();
    }

    if (!animationStarted) {
        animationStarted = true;
        draw();
    }
    renderPlaylist();
};

audio.onpause = () => {
    renderPlaylist();
};

function draw() { // define a function called 'draw'
    analyzer.getByteFrequencyData(data);

const cx = canvas.width / 2;
const cy = canvas.height / 2;
const recordRadius = 100;

ctx.fillStyle = "rgba(12, 9, 26, 0.25)";
ctx.fillRect(0, 0, canvas.width, canvas.height);

let bassSum = 0;
for (let i = 0; i < 15; i++) bassSum += data[i];
const bassIntensity = bassSum / 15 / 255;

if (!audio.paused) {
    rotationAngle += 0.015 + bassIntensity * 0.02;
}

for (const p of particles) {
    p.distance += p.speed * (1 + bassIntensity * 2.2)
    if (p.distance > cx - 10) {
        p.distance = recordRadius + 16;
        p.angle = Math.random() * Math.PI * 2;
    }

    const px = cx + Math.cos(p.angle) * p.distance;
    const py = cy + Math.sin(p.angle) * p.distance;

    ctx.beginPath();
    ctx.arc(px, py, p.size * (1 + bassIntensity * 1.1), 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
}

if (bassIntensity > 0.18) {
        ctx.beginPath();
        ctx.arc(cx, cy, recordRadius + bassIntensity * 45, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(236, 72, 153, ${0.45 * (1 - bassIntensity)})`;
        ctx.lineWidth = 2 + bassIntensity * 4;
        ctx.stroke();
    }

    // 3. Radial frequency bars + tip dots
    const activeBins = Math.floor(data.length * 0.6);
    const barCount = activeBins * 2;
    const innerR = recordRadius + 12;
    const maxBarLen = 68;

    for (let i = 0; i < barCount; i++) {
        const binIndex = i < activeBins ? i : barCount - 1 - i;
        const angle = (i / barCount) * Math.PI * 2 + rotationAngle * 0.25;
        const amplitude = data[binIndex] / 255;
        const barLen = amplitude * maxBarLen;

        const xStart = cx + Math.cos(angle) * innerR;     
        const yStart = cy + Math.sin(angle) * innerR;
        const xEnd = cx + Math.cos(angle) * (innerR + barLen);
        const yEnd = cy + Math.sin(angle) * (innerR + barLen);

        const hue = (i / barCount) * 280 + 200;
        ctx.strokeStyle = `hsla(${hue}, 90%, 65%, ${0.65 + amplitude * 0.35})`;
        ctx.lineWidth = Math.max(2, (2 * Math.PI * innerR) / barCount - 1);
        ctx.lineCap = "round";

        ctx.beginPath();
        ctx.moveTo(xStart, yStart);
        ctx.lineTo(xEnd, yEnd);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(xEnd, yEnd, 2 + amplitude * 2, 0, Math.PI * 2);
        ctx.fillStyle = `hsl(${hue}, 100%, 75%)`;
        ctx.fill();
    }

    // 4. Spinning vinyl record + center cover
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotationAngle);

    ctx.beginPath();
    ctx.arc(0, 0, recordRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#0c0a12";
    ctx.fill();
    ctx.strokeStyle = "#261f3d";
    ctx.lineWidth = 3;
    ctx.stroke();

    for (let r = 44; r < recordRadius - 5; r += 6) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    const centerRadius = 36;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, centerRadius, 0, Math.PI * 2);
    ctx.clip();

    if (albumCoverImg.complete && albumCoverImg.naturalWidth > 0) {
        ctx.drawImage(albumCoverImg, -centerRadius, -centerRadius, centerRadius * 2, centerRadius * 2);
    } else {
        ctx.fillStyle = "#8b5cf6";
        ctx.fillRect(-centerRadius, -centerRadius, centerRadius * 2, centerRadius * 2);
    }
    ctx.restore();

    ctx.restore();

    // Spindle hole
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#15102a";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
 
     requestAnimationFrame(draw);
 }

renderPlaylist();
trackTitle.textContent = jukeboxTracks[0].title;
trackArtist.textContent = jukeboxTracks[0].artist;
audio.src = jukeboxTracks[0].src;