let currentTrack = { url: "", title: "", artist: "", art: "" };
const audio = document.getElementById('main-audio');
const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');
let audioCtx, analyzer, source;

function initVisualizer() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyzer = audioCtx.createAnalyser();
    source = audioCtx.createMediaElementSource(audio);
    source.connect(analyzer);
    analyzer.connect(audioCtx.destination);
    analyzer.fftSize = 256;
    draw();
}

function draw() {
    requestAnimationFrame(draw);
    const bufferLength = analyzer.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyzer.getByteFrequencyData(dataArray);
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const barWidth = (canvas.width / bufferLength) * 2.5;
    let x = 0;
    for (let i = 0; i < bufferLength; i++) {
        let barHeight = dataArray[i] * 1.5;
        ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent');
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        x += barWidth + 1;
    }
}

function showTab(name) {
    document.querySelectorAll('.tab-content').forEach(t => t.style.display = 'none');
    document.getElementById(`${name}-tab`).style.display = 'block';
}

async function fetchTracks(query = null) {
    const url = query ? `https://audiomack-api.vercel.app/v1/search?q=${query}` : 'https://audiomack-api.vercel.app/v1/music/trending';
    const res = await fetch(url);
    const data = await res.json();
    const container = document.getElementById('music-grid');
    container.innerHTML = '';
    data.forEach(t => {
        const card = document.createElement('div');
        card.className = 'track-card';
        card.innerHTML = `<img src="${t.image_url}"><h4>${t.title}</h4><p>${t.artist}</p><button onclick="playTrack('${t.streaming_url}','${t.title}','${t.artist}','${t.image_url}')">Play</button>`;
        container.appendChild(card);
    });
}

function playTrack(url, title, artist, art) {
    initVisualizer();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    currentTrack = { url, title, artist, art };
    audio.src = url;
    audio.play();
    document.getElementById('mini-art').src = art;
    document.getElementById('mini-title').innerText = title;
    document.getElementById('mini-artist').innerText = artist;
}

audio.ontimeupdate = () => document.getElementById('seek-bar').value = (audio.currentTime / audio.duration) * 100 || 0;
document.getElementById('seek-bar').oninput = (e) => audio.currentTime = (e.target.value / 100) * audio.duration;
document.getElementById('volume-slider').oninput = (e) => audio.volume = e.target.value;

window.onkeydown = (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Space') { e.preventDefault(); audio.paused ? audio.play() : audio.pause(); }
    if (e.key === 'm') audio.muted = !audio.muted;
};

document.getElementById('accent-picker').oninput = (e) => document.documentElement.style.setProperty('--accent', e.target.value);
document.getElementById('blur-slider').oninput = (e) => document.documentElement.style.setProperty('--blur', `${e.target.value}px`);
document.getElementById('search-input').onkeypress = (e) => { if(e.key === 'Enter') fetchTracks(e.target.value); };

fetchTracks();