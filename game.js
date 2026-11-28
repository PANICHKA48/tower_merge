const I18N = {
    ru: {
        top: 'Топ', shop: 'Магазин', score: 'Очки', next: 'Далее:', best: 'Рекорд',
        gameOver: 'Стакан переполнен!', finalScore: 'Ваш счёт:', revive: 'Убрать половину (Реклама)',
        restart: 'Начать заново', lbTitle: 'Лучшие строители', shopTitle: 'Магазин',
        close: 'Закрыть', uMult: 'Множитель', uStart: 'Старт. ур.', uAuto: 'Авто-доход',
        clearSmall: 'Убрать мелочь', tnt: 'Динамит', tntHint: '🧨 Нажмите на любой предмет для взрыва!',
        lvl: 'Ур.', equipped: 'Выбрано', select: 'Выбрать', freeAd: '📺 Бесплатно', you: 'Вы', loadingLb: 'Загрузка рекордов...'
    },
    en: {
        top: 'Top', shop: 'Shop', score: 'Score', next: 'Next:', best: 'Best',
        gameOver: 'Container Full!', finalScore: 'Your score:', revive: 'Clear Half (Ad)',
        restart: 'Play Again', lbTitle: 'Top Builders', shopTitle: 'Shop',
        close: 'Close', uMult: 'Multiplier', uStart: 'Start Lvl', uAuto: 'Auto-Income',
        clearSmall: 'Clear Small', tnt: 'Dynamite', tntHint: '🧨 Tap any item to blow it up!',
        lvl: 'Lvl', equipped: 'Active', select: 'Select', freeAd: '📺 Free (Ad)', you: 'You', loadingLb: 'Loading leaderboard...'
    },
    tr: {
        top: 'Sıralama', shop: 'Mağaza', score: 'Puan', next: 'Sonraki:', best: 'Rekor',
        gameOver: 'Alan Doldu!', finalScore: 'Puanınız:', revive: 'Yarısını Temizle (Reklam)',
        restart: 'Yeniden Oyna', lbTitle: 'En İyi İnşaatçılar', shopTitle: 'Mağaza',
        close: 'Kapat', uMult: 'Çarpan', uStart: 'Başlangıç', uAuto: 'Oto-Gelir',
        clearSmall: 'Küçükleri Sil', tnt: 'Dinamit', tntHint: '🧨 Patlatmak için bir nesneye dokunun!',
        lvl: 'Sv.', equipped: 'Seçili', select: 'Seç', freeAd: '📺 Ücretsiz', you: 'Siz', loadingLb: 'Yükleniyor...'
    }
};

let currentLang = 'ru';
const LANG_ORDER = ['ru', 'en', 'tr'];
function t(key) { return I18N[currentLang][key] || I18N.ru[key]; }

function applyTranslations() {
    document.getElementById('lang-btn').textContent = currentLang.toUpperCase();
    document.querySelectorAll('[data-t]').forEach(el => {
        el.textContent = t(el.getAttribute('data-t'));
    });
    updateUpgradeUI();
}

function cycleLang() {
    currentLang = LANG_ORDER[(LANG_ORDER.indexOf(currentLang) + 1) % LANG_ORDER.length];
    applyTranslations();
}

const THEMES = [
    { id: 'classic', name: { ru: 'Классическая стройка', en: 'Classic Construction', tr: 'Klasik İnşaat' }, price: 0, adOnly: false, bg: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', glass: 'rgba(15, 23, 42, 0.9)', border: '#475569' },
    { id: 'neon', name: { ru: 'Ночной Неон', en: 'Night Neon', tr: 'Gece Neon' }, price: 500, adOnly: false, bg: 'linear-gradient(135deg, #1e1b4b 0%, #090d16 100%)', glass: 'rgba(17, 12, 46, 0.92)', border: '#a855f7' },
    { id: 'blueprint', name: { ru: 'Синий Чертёж', en: 'Architect Blueprint', tr: 'Mavi Plan' }, price: 1500, adOnly: false, bg: 'linear-gradient(135deg, #1d4ed8 0%, #172554 100%)', glass: 'rgba(23, 37, 84, 0.9)', border: '#60a5fa' },
    { id: 'gold', name: { ru: 'Золотой VIP', en: 'Golden VIP', tr: 'Altın VIP' }, price: 0, adOnly: true, bg: 'linear-gradient(135deg, #451a03 0%, #1c1917 100%)', glass: 'rgba(28, 25, 23, 0.92)', border: '#fbbf24' }
];

let state = {
    coins: 0, bestScore: 0, upgMult: 1, upgStart: 1, upgAuto: 0,
    unlockedThemes: ['classic'], activeTheme: 'classic'
};

try {
    const saved = JSON.parse(localStorage.getItem('panichka_merge_save'));
    if (saved) state = { ...state, ...saved };
} catch (e) {}

let ysdk = null, yandexPlayer = null, yandexLb = null;

function saveProgress() {
    try { localStorage.setItem('panichka_merge_save', JSON.stringify(state)); } catch (e) {}
    if (yandexPlayer) { try { yandexPlayer.setData(state, true); } catch (e) {} }
}

function applyTheme(themeId) {
    const th = THEMES.find(x => x.id === themeId) || THEMES.at(0);
    state.activeTheme = th.id;
    document.documentElement.style.setProperty('--bg-grad', th.bg);
    document.documentElement.style.setProperty('--glass-bg', th.glass);
    document.documentElement.style.setProperty('--glass-border', th.border);
    saveProgress();
}
applyTheme(state.activeTheme);

function initYandexSDK() {
    if (typeof YaGames === 'undefined') { hideSplash(); return; }
    YaGames.init().then(_ysdk => {
        ysdk = _ysdk;
        const sdkLang = ysdk.environment.i18n.lang;
        if (LANG_ORDER.includes(sdkLang)) { currentLang = sdkLang; applyTranslations(); }
        ysdk.on('game_api_pause', () => { isPaused = true; });
        ysdk.on('game_api_resume', () => { isPaused = false; });

        ysdk.getPlayer({ scopes: false }).then(_player => {
            yandexPlayer = _player;
            return yandexPlayer.getData();
        }).then(cloud => {
            if (cloud && Object.keys(cloud).length > 0) {
                state.coins = Math.max(state.coins, cloud.coins || 0);
                state.bestScore = Math.max(state.bestScore, cloud.bestScore || 0);
                state.upgMult = Math.max(state.upgMult, cloud.upgMult || 1);
                state.upgStart = Math.max(state.upgStart, cloud.upgStart || 1);
                state.upgAuto = Math.max(state.upgAuto, cloud.upgAuto || 0);
                if (Array.isArray(cloud.unlockedThemes)) {
                    state.unlockedThemes = Array.from(new Set([...state.unlockedThemes, ...cloud.unlockedThemes]));
                }
                if (cloud.activeTheme) applyTheme(cloud.activeTheme);
                updateUpgradeUI();
            }
        }).catch(() => {});

        if (ysdk.leaderboards) {
            yandexLb = ysdk.leaderboards;
            if (state.bestScore > 0) submitScoreToLb(state.bestScore);
        }

        hideSplash();
        if (ysdk.features && ysdk.features.LoadingAPI) ysdk.features.LoadingAPI.ready();
        if (ysdk.features && ysdk.features.GameplayAPI) ysdk.features.GameplayAPI.start();
    }).catch(() => hideSplash());
}

function hideSplash() {
    const sp = document.getElementById('splash');
    if (!sp) return;
    sp.style.opacity = '0';
    setTimeout(() => { sp.style.display = 'none'; }, 400);
}

let lastScoreLbTime = 0;
function submitScoreToLb(newBest) {
    if (!yandexLb || Date.now() - lastScoreLbTime < 1500) return;
    lastScoreLbTime = Date.now();
    try { yandexLb.setLeaderboardScore('bestscore', Math.floor(newBest)).catch(() => {}); } catch (e) {}
}

function showInterstitial(cb) {
    if (!ysdk) { if (cb) cb(); return; }
    isPaused = true;
    ysdk.adv.showFullscreenAdv({
        callbacks: {
            onClose: () => { isPaused = false; if (cb) cb(); },
            onError: () => { isPaused = false; if (cb) cb(); }
        }
    });
}

function showRewarded(onReward) {
    if (!ysdk) {
        floatingTexts.push({ x: width / 2, y: height / 2, text: '⏳ Реклама недоступна', alpha: 1.4 });
        return;
    }
    isPaused = true;
    let rewarded = false;
    ysdk.adv.showRewardedVideo({
        callbacks: {
            onRewarded: () => { rewarded = true; },
            onClose: () => { isPaused = false; if (rewarded) onReward(); },
            onError: () => { isPaused = false; }
        }
    });
}

let soundEnabled = true, audioCtx = null;
let bgmTimer = null, bgmStep = 0;
const BGM_CHORDS = [
    [220.0, 261.6, 329.6], // Am
    [174.6, 220.0, 261.6], // F
    [130.8, 196.0, 246.9], // Cmaj7
    [146.8, 220.0, 261.6]  // Dm7
];

function startBgMusic() {
    if (bgmTimer || !soundEnabled) return;
    bgmTimer = setInterval(() => {
        if (!soundEnabled || isPaused || isGameOver) return;
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') return;
            const filter = audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(520, audioCtx.currentTime);
            filter.connect(audioCtx.destination);

            const chord = BGM_CHORDS[bgmStep++ % BGM_CHORDS.length];
            chord.forEach((freq, i) => {
                const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
                osc.type = i === 0 ? 'triangle' : 'sine';
                osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
                gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
                gain.gain.linearRampToValueAtTime(0.004, audioCtx.currentTime + 0.4);
                gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 2.1);
                osc.connect(gain); gain.connect(filter);
                osc.start(); osc.stop(audioCtx.currentTime + 2.15);
            });
        } catch (e) {}
    }, 2200);
}


function toggleSound() {
    soundEnabled = !soundEnabled;
    document.getElementById('sound-btn').textContent = soundEnabled ? '🔊' : '🔇';
    if (soundEnabled) startBgMusic();
}

function playTone(freq, type = 'sine', dur = 0.12) {
    if (!soundEnabled || isPaused) return;
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.35, audioCtx.currentTime + dur);
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(); osc.stop(audioCtx.currentTime + dur);
    } catch (e) {}
}

const LEVELS = [
    { radius: 18, c1: '#cbd5e1', c2: '#475569', rim: '#f8fafc', score: 2 },
    { radius: 24, c1: '#f87171', c2: '#991b1b', rim: '#fecaca', score: 4 },
    { radius: 31, c1: '#fb923c', c2: '#9a3412', rim: '#fed7aa', score: 8 },
    { radius: 39, c1: '#facc15', c2: '#854d0e', rim: '#fef08a', score: 16 },
    { radius: 47, c1: '#4ade80', c2: '#166534', rim: '#bbf7d0', score: 32 },
    { radius: 56, c1: '#38bdf8', c2: '#075985', rim: '#bae6fd', score: 64 },
    { radius: 66, c1: '#818cf8', c2: '#3730a3', rim: '#c7d2fe', score: 128 },
    { radius: 77, c1: '#c084fc', c2: '#6b21a8', rim: '#e9d5ff', score: 256 },
    { radius: 89, c1: '#f472b6', c2: '#9d174d', rim: '#fbcfe8', score: 512 }
];

const LEVEL_SPRITES = [];
for (let sIdx = 0; sIdx < LEVELS.length; sIdx++) {
    const img = new Image();
    img.loaded = false;
    img.onload = () => { img.loaded = true; drawEvoStrip(); };
    img.src = `img/lvl1${sIdx}.png?v=1`;
    LEVEL_SPRITES.push(img);
}

function drawItemGraphic(c, x, y, idx, r) {
    const L = LEVELS[idx];
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.08, x, y, r);
    g.addColorStop(0, L.rim);
    g.addColorStop(0.35, L.c1);
    g.addColorStop(0.85, L.c2);
    g.addColorStop(1, '#090d16');
    c.fillStyle = g;
    c.fill();
    c.lineWidth = Math.max(2, r * 0.06);
    c.strokeStyle = L.rim;
    c.stroke();

    c.beginPath();
    c.ellipse(x - r * 0.25, y - r * 0.42, r * 0.36, r * 0.18, -0.45, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255, 255, 255, 0.32)';
    c.fill();

    const spr = LEVEL_SPRITES[idx];
    if (spr && spr.loaded && spr.naturalWidth > 0) {
        const size = r * 1.56;
        c.shadowColor = 'rgba(0, 0, 0, 0.45)';
        c.shadowBlur = 6;
        c.shadowOffsetY = 3;
        c.drawImage(spr, x - size / 2, y - size / 2, size, size);
        c.restore();
        return;
    }

    c.translate(x, y);
    const s = r / 26;
    c.scale(s, s);
    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 4;
    c.shadowOffsetY = 2;

    if (idx === 0) {
        c.fillStyle = '#94a3b8'; c.fillRect(-4, -3, 8, 15);
        c.fillStyle = '#475569';
        c.fillRect(-4, 1, 8, 2); c.fillRect(-4, 5, 8, 2); c.fillRect(-4, 9, 8, 2);
        c.fillStyle = '#f1f5f9';
        c.beginPath(); c.roundRect(-9, -11, 18, 8, 2); c.fill();
        c.fillStyle = '#cbd5e1'; c.fillRect(-3, -11, 6, 8);
    } else if (idx === 1) {
        c.fillStyle = '#ef4444';
        c.beginPath(); c.roundRect(-13, -7, 26, 15, 3); c.fill();
        c.fillStyle = '#b91c1c'; c.fillRect(-13, 3, 26, 5);
        c.fillStyle = '#fca5a5';
        c.beginPath(); c.roundRect(-9, -11, 6, 4, 1); c.roundRect(3, -11, 6, 4, 1); c.fill();
    } else if (idx === 2) {
        c.fillStyle = '#facc15';
        c.beginPath(); c.arc(0, 3, 12, Math.PI, 0); c.fill();
        c.fillStyle = '#fef08a';
        c.beginPath(); c.roundRect(-3, -10, 6, 12, 2); c.fill();
        c.fillStyle = '#eab308';
        c.beginPath(); c.roundRect(-15, 2, 30, 5, 2.5); c.fill();
    } else if (idx === 3) {
        c.fillStyle = '#0ea5e9';
        c.beginPath(); c.roundRect(-11, -8, 17, 10, 3); c.fill();
        c.fillStyle = '#1e293b'; c.fillRect(-7, 2, 6, 10);
        c.fillStyle = '#facc15'; c.fillRect(-8, 10, 8, 4);
        c.fillStyle = '#e2e8f0'; c.fillRect(6, -5, 9, 3);
        c.fillStyle = '#64748b'; c.fillRect(6, -6, 3, 5);
    } else if (idx === 4) {
        c.fillStyle = '#facc15';
        c.beginPath(); c.roundRect(-10, -4, 16, 10, 2); c.fill();
        c.fillStyle = '#38bdf8'; c.fillRect(-4, -11, 8, 7);
        c.strokeStyle = '#eab308'; c.lineWidth = 2; c.strokeRect(-4, -11, 8, 7);
        c.fillStyle = '#94a3b8'; c.fillRect(8, -2, 4, 9);
        c.fillStyle = '#1e293b';
        c.beginPath(); c.arc(-6, 8, 5.5, 0, Math.PI * 2); c.arc(6, 9, 4, 0, Math.PI * 2); c.fill();
    } else if (idx === 5) {
        c.fillStyle = '#f97316';
        c.beginPath(); c.moveTo(-14, -8); c.lineTo(3, -8); c.lineTo(1, 5); c.lineTo(-12, 5); c.closePath(); c.fill();
        c.fillStyle = '#f8fafc'; c.beginPath(); c.roundRect(3, -4, 10, 9, 2); c.fill();
        c.fillStyle = '#38bdf8'; c.fillRect(6, -2, 5, 4);
        c.fillStyle = '#0f172a';
        c.beginPath(); c.arc(-7, 8, 4.5, 0, Math.PI * 2); c.arc(8, 8, 4.5, 0, Math.PI * 2); c.fill();
    } else if (idx === 6) {
        c.fillStyle = '#facc15';
        c.fillRect(-4, -13, 5, 27); c.fillRect(-13, -11, 27, 4);
        c.fillStyle = '#ef4444'; c.fillRect(-14, -12, 5, 6);
        c.strokeStyle = '#e2e8f0'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(10, -7); c.lineTo(10, 3); c.stroke();
        c.fillStyle = '#38bdf8'; c.fillRect(7, 3, 6, 5);
    } else if (idx === 7) {
        c.fillStyle = '#fef08a';
        c.beginPath(); c.roundRect(-11, -1, 22, 14, 2); c.fill();
        c.fillStyle = '#ef4444';
        c.beginPath(); c.moveTo(-14, 0); c.lineTo(0, -13); c.lineTo(14, 0); c.closePath(); c.fill();
        c.fillStyle = '#78350f'; c.fillRect(-2.5, 4, 5, 9);
        c.fillStyle = '#38bdf8'; c.fillRect(-8, 3, 4, 4); c.fillRect(4, 3, 4, 4);
    } else {
        c.fillStyle = '#bae6fd';
        c.beginPath(); c.roundRect(-10, -12, 20, 26, 2); c.fill();
        c.fillStyle = '#0284c7'; c.fillRect(0, -12, 10, 26);
        c.fillStyle = '#fbbf24'; c.fillRect(-1.5, -18, 3, 6);
        c.fillStyle = '#fef08a';
        for (let wy = -9; wy <= 9; wy += 4.5) {
            c.fillRect(-7, wy, 4, 2.5); c.fillRect(3, wy, 4, 2.5);
        }
    }
    c.restore();
}

function drawEvoStrip() {
    const ec = document.getElementById('evoCanvas');
    if (!ec) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = ec.parentElement.clientWidth || 380;
    ec.width = cssW * dpr;
    ec.height = 28 * dpr;
    ec.style.width = cssW + 'px';
    ec.style.height = '28px';
    const ectx = ec.getContext('2d');
    ectx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ectx.imageSmoothingEnabled = true;
    ectx.imageSmoothingQuality = 'high';
    ectx.clearRect(0, 0, cssW, 28);
    const step = cssW / LEVELS.length;
    for (let i = 0; i < LEVELS.length; i++) {
        const cx = step * i + step / 2;
        drawItemGraphic(ectx, cx, 14, i, 10);
        if (i < LEVELS.length - 1) {
            ectx.fillStyle = '#64748b';
            ectx.font = 'bold 10px Arial';
            ectx.fillText('›', cx + step / 2 - 2, 17);
        }
    }
}

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextCanvas');
const nextCtx = nextCanvas.getContext('2d');
const container = document.getElementById('canvas-container');

let width = 360, height = 500;
function resizeCanvas() {
    if (container.clientWidth > 0 && container.clientHeight > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = container.clientWidth;
        height = container.clientHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
    }
    drawEvoStrip();
}
window.addEventListener('resize', resizeCanvas);


const bgSparks = Array.from({ length: 18 }, () => ({
    x: Math.random() * 400, y: Math.random() * 600,
    r: 1 + Math.random() * 2, spd: 0.25 + Math.random() * 0.45,
    alpha: 0.12 + Math.random() * 0.25
}));
let balls = [], particles = [], waves = [], floatingTexts = [];
let score = 0, comboCount = 0, comboTimer = 0, shakeTime = 0, flashAlpha = 0, hitStopFrames = 0;
let isGameOver = false, isPaused = false, canDrop = true, dynamiteMode = false;
const DANGER_Y = 104;

function pickRandomSpawn() {
    const minL = Math.min(3, state.upgStart - 1);
    const maxL = Math.min(4, Math.max(2, state.upgStart + 1));
    return minL + Math.floor(Math.random() * (maxL - minL + 1));
}

let currentLevel = pickRandomSpawn();
let nextLevel = pickRandomSpawn();
let pointerX = width / 2;

function renderNextPreview() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    nextCanvas.width = 38 * dpr;
    nextCanvas.height = 38 * dpr;
    nextCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    nextCtx.imageSmoothingEnabled = true;
    nextCtx.imageSmoothingQuality = 'high';
    nextCtx.clearRect(0, 0, 38, 38);
    drawItemGraphic(nextCtx, 19, 19, nextLevel, 15);
}

function getUpgradeCost(type) {
    if (type === 'mult') return Math.floor(50 * Math.pow(1.75, state.upgMult - 1));
    if (type === 'start') return [0, 1200, 4500, 15000][state.upgStart] || 15000;
    if (type === 'auto') return Math.floor(80 * Math.pow(1.85, state.upgAuto));
    return 100;
}

function updateUpgradeUI() {
    document.getElementById('coins-display').textContent = Math.floor(state.coins);
    document.getElementById('best-score').textContent = state.bestScore;
    const perSec = state.upgAuto * (state.upgAuto + 1);
    document.getElementById('income-badge').textContent = '+' + perSec + '/с';

    const cMult = getUpgradeCost('mult');
    document.getElementById('lvl-mult').textContent = `${t('lvl')} ${state.upgMult} (x${state.upgMult})`;
    document.getElementById('cost-mult').textContent = `$ ${cMult}`;
    document.getElementById('upg-mult').disabled = state.coins < cMult;

    const cStart = getUpgradeCost('start');
    const maxS = state.upgStart >= 4;
    const reqAccLvl = state.upgStart * 5;
    const curAccLvl = (typeof extraState !== 'undefined' && extraState.accountLvl) ? extraState.accountLvl : 1;
    document.getElementById('lvl-start').textContent = maxS ? 'MAX' : `${t('lvl')} ${state.upgStart}`;
    if (maxS) {
        document.getElementById('cost-start').textContent = '—';
        document.getElementById('upg-start').disabled = true;
    } else if (curAccLvl < reqAccLvl) {
        document.getElementById('cost-start').textContent = `🔒 С Ур. ${reqAccLvl}`;
        document.getElementById('upg-start').disabled = true;
    } else {
        document.getElementById('cost-start').textContent = `$ ${cStart}`;
        document.getElementById('upg-start').disabled = state.coins < cStart;
    }


    const cAuto = getUpgradeCost('auto');
    document.getElementById('lvl-auto').textContent = `${t('lvl')} ${state.upgAuto}`;
    document.getElementById('cost-auto').textContent = `$ ${cAuto}`;
    document.getElementById('upg-auto').disabled = state.coins < cAuto;
}

function buyUpgrade(type) {
    const cost = getUpgradeCost(type);
    if (type === 'start' && state.upgStart < 4) {
        const reqAccLvl = state.upgStart * 5;
        const curAccLvl = (typeof extraState !== 'undefined' && extraState.accountLvl) ? extraState.accountLvl : 1;
        if (curAccLvl < reqAccLvl) {
            floatingTexts.push({ x: width / 2, y: height / 2, text: `🔒 Нужен Ур. ${reqAccLvl} строителя!`, alpha: 1.4 });
            return;
        }
    }
    if (state.coins < cost || (type === 'start' && state.upgStart >= 4)) return;
    state.coins -= cost;
    if (type === 'mult') state.upgMult++;
    if (type === 'start') state.upgStart++;
    if (type === 'auto') state.upgAuto++;
    playTone(620, 'sine', 0.14);
    updateUpgradeUI();
    saveProgress();
}

setInterval(() => {
    const active = typeof lastActiveClickTime === 'undefined' || (Date.now() - lastActiveClickTime <= 25000);
    if (!isPaused && !isGameOver && state.upgAuto > 0 && active) {
        state.coins += state.upgAuto * (state.upgAuto + 1);
        updateUpgradeUI();
    } else if (!active && state.upgAuto > 0) {
        updateUpgradeUI();
    }
}, 1000);

function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
}

function handlePointerMove(clientX) {
    if (isGameOver || isPaused || dynamiteMode) return;
    const pos = getCanvasCoords(clientX, 0);
    const r = LEVELS[currentLevel].radius;
    pointerX = Math.max(r + 4, Math.min(width - r - 4, pos.x));
}

function handlePointerDown(clientX, clientY) {
    if (isGameOver || isPaused) return;
    const pos = getCanvasCoords(clientX, clientY);

    if (dynamiteMode) {
        for (let i = balls.length - 1; i >= 0; i--) {
            const b = balls[i];
            if (Math.hypot(pos.x - b.x, pos.y - b.y) <= b.radius + 8) {
                spawnExplosion(b.x, b.y, '#ef4444');
                balls.splice(i, 1);
                dynamiteMode = false;
                document.getElementById('dynamite-banner').style.display = 'none';
                shakeTime = 12;
                playTone(140, 'sawtooth', 0.25);
                return;
            }
        }
        return;
    }

    handlePointerMove(clientX);
    if (!canDrop || balls.some(b => b.vy > 1.2 && b.y - b.radius < DANGER_Y + 25)) return;

    canDrop = false;
    const spawnR = LEVELS[currentLevel].radius;
    balls.push({
        x: pointerX, y: spawnR + 6, vx: 0, vy: 2,
        level: currentLevel, radius: spawnR,
        scale: 1, dangerFrames: 0
    });
    playTone(230, 'triangle', 0.08);
    startBgMusic();
    currentLevel = nextLevel;
    nextLevel = pickRandomSpawn();
    renderNextPreview();
    setTimeout(() => { canDrop = true; }, 680);
}

canvas.addEventListener('mousemove', e => handlePointerMove(e.clientX));
canvas.addEventListener('mousedown', e => handlePointerDown(e.clientX, e.clientY));

let touchAiming = false;
canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    const touch = e.touches[0];
    if (dynamiteMode) {
        handlePointerDown(touch.clientX, touch.clientY);
        return;
    }
    touchAiming = true;
    handlePointerMove(touch.clientX);
}, { passive: false });

canvas.addEventListener('touchcancel', () => { touchAiming = false; });

canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    if (!touchAiming || dynamiteMode) return;
    handlePointerMove(e.touches[0].clientX);
}, { passive: false });

canvas.addEventListener('touchend', e => {
    e.preventDefault();
    if (!touchAiming || dynamiteMode) return;
    touchAiming = false;
    const touch = e.changedTouches[0];
    handlePointerDown(touch.clientX, touch.clientY);
}, { passive: false });

function spawnExplosion(x, y, color) {
    waves.push({ x, y, r: 10, alpha: 1, color });
    for (let i = 0; i < 16; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 4.5;
        particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1, color });
    }
}

function updatePhysics() {
    if (isGameOver || isPaused) return;
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - 0.045);
    if (hitStopFrames > 0) { hitStopFrames--; return; }
    if (comboTimer > 0 && --comboTimer === 0) comboCount = 0;
    if (shakeTime > 0) shakeTime--;

    for (let step = 0; step < 4; step++) {
        for (let b of balls) {
            if (b.scale < 1) b.scale = Math.min(1, b.scale + 0.04);
            b.vy += 0.45 / 4;
            b.x += b.vx / 4;
            b.y += b.vy / 4;

            if (b.x - b.radius < 0) { b.x = b.radius; b.vx = -b.vx * 0.25; }
            else if (b.x + b.radius > width) { b.x = width - b.radius; b.vx = -b.vx * 0.25; }
            if (b.y + b.radius > height) {
                if (b.vy > 2.2) b.squash = Math.min(0.28, b.vy * 0.025);
                b.y = height - b.radius;
                b.vy = -b.vy * 0.25;
                b.vx *= 0.985;
            }
        }

        for (let i = 0; i < balls.length; i++) {
            for (let j = i + 1; j < balls.length; j++) {
                let b1 = balls[i], b2 = balls[j];
                let dx = b2.x - b1.x, dy = b2.y - b1.y;
                let dist = Math.hypot(dx, dy);
                let minDist = b1.radius + b2.radius;

                if (dist < minDist) {
                    if (b1.level === b2.level) {
                        const mx = (b1.x + b2.x) / 2, my = (b1.y + b2.y) / 2;
                        balls.splice(j, 1);
                        balls.splice(i, 1);

                        comboCount++;
                        comboTimer = 95;
                        const mult = Math.max(1, comboCount);

                        if (b1.level === LEVELS.length - 1) {
                            const megaPts = 2000 * mult;
                            const megaCoins = Math.floor(1000 * state.upgMult);
                            score += megaPts;
                            state.coins += megaCoins;
                            document.getElementById('score').textContent = score;
                            if (score > state.bestScore) {
                                state.bestScore = score;
                                submitScoreToLb(state.bestScore);
                            }
                            updateUpgradeUI();
                            saveProgress();
                            spawnExplosion(mx, my, '#fbbf24');
                            floatingTexts.push({ x: mx, y: my, text: `💥 МЕГА-ВЗРЫВ! +${megaPts} (+$${megaCoins})`, alpha: 1.6 });
                            shakeTime = 16;
                            flashAlpha = 0.7; hitStopFrames = 15;
                            playTone(920, 'sine', 0.3);
                            return;
                        }

                        const newLvl = b1.level + 1;
                        const data = LEVELS[newLvl];
                        balls.push({
                            x: mx, y: my, vx: 0, vy: -1.5,
                            level: newLvl, radius: data.radius,
                            scale: 0.45, dangerFrames: 0
                        });

                        const pts = data.score * mult;
                        const earned = Math.max(1, Math.floor((newLvl + 1) * state.upgMult * (1 + (mult - 1) * 0.25)));

                        score += pts;
                        state.coins += earned;
                        document.getElementById('score').textContent = score;

                        if (score > state.bestScore) {
                            state.bestScore = score;
                            submitScoreToLb(state.bestScore);
                        }
                        updateUpgradeUI();
                        saveProgress();

                        spawnExplosion(mx, my, data.rim);
                        floatingTexts.push({
                            x: mx, y: my,
                            text: comboCount > 1 ? `+${pts} (x${comboCount}!)` : `+${pts}`,
                            alpha: 1
                        });
                        shakeTime = Math.min(10, 3 + newLvl);
                        if (newLvl >= 4) { flashAlpha = 0.35; hitStopFrames = 8 + newLvl; }
                        playTone(280 + newLvl * 70, 'sine', 0.16);
                        return;
                    }
                    let nx = dx / (dist || 1), ny = dy / (dist || 1);
                    let overlap = minDist - dist;
                    b1.x -= nx * overlap * 0.5; b1.y -= ny * overlap * 0.5;
                    b2.x += nx * overlap * 0.5; b2.y += ny * overlap * 0.5;

                    let vel = (b2.vx - b1.vx) * nx + (b2.vy - b1.vy) * ny;
                    if (vel < 0) {
                        let imp = -1.25 * vel * 0.5;
                        b1.vx -= imp * nx; b1.vy -= imp * ny;
                        b2.vx += imp * nx; b2.vy += imp * ny;
                    }
                }


            }
        }
    }

    for (let b of balls) {
        if (b.y > DANGER_Y && b.y - b.radius < DANGER_Y && Math.abs(b.vy) < 1.5) {
            if (++b.dangerFrames > 95) { triggerGameOver(); break; }
        } else {
            b.dangerFrames = Math.max(0, b.dangerFrames - 2);
        }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx; p.y += p.vy; p.life -= 0.04;
        if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = waves.length - 1; i >= 0; i--) {
        let w = waves[i];
        w.r += 3.5; w.alpha -= 0.05;
        if (w.alpha <= 0) waves.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        let ft = floatingTexts[i];
        ft.y -= 1.1; ft.alpha -= 0.025;
        if (ft.alpha <= 0) floatingTexts.splice(i, 1);
    }
}
function draw() {
    ctx.save();
    if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * shakeTime, (Math.random() - 0.5) * shakeTime);
    ctx.clearRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let gx = 32; gx < width; gx += 32) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, height); ctx.stroke();
    }
    for (let gy = 32; gy < height; gy += 32) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(width, gy); ctx.stroke();
    }
    for (let sp of bgSparks) {
        sp.y -= sp.spd;
        if (sp.y < -5) { sp.y = height + 5; sp.x = Math.random() * width; }
        ctx.fillStyle = `rgba(250, 204, 21, ${sp.alpha})`;
        ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2); ctx.fill();
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, DANGER_Y); ctx.lineTo(width, DANGER_Y); ctx.stroke();
    ctx.restore();

    if (canDrop && !isGameOver && !dynamiteMode) {
    const aimR = LEVELS[currentLevel].radius;
    const aimY = aimR + 6;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(pointerX, aimY); ctx.lineTo(pointerX, height); ctx.stroke();
    ctx.restore();
    let dropY = height - aimR;
    for (let b of balls) {
        if (Math.abs(b.x - pointerX) < b.radius + aimR) {
            const dy = Math.sqrt(Math.max(0, Math.pow(b.radius + aimR, 2) - Math.pow(b.x - pointerX, 2)));
            dropY = Math.min(dropY, b.y - dy);
        }
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(pointerX, Math.max(aimY + 10, dropY), aimR, 0, Math.PI * 2);
    ctx.strokeStyle = LEVELS[currentLevel].rim + '55';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.restore();

    drawItemGraphic(ctx, pointerX, aimY, currentLevel, aimR);
}

    for (let b of balls) {
        if (b.vy > 3.2) {
            const grad = ctx.createLinearGradient(b.x, b.y - b.radius * 2.2, b.x, b.y);
            grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
            grad.addColorStop(1, LEVELS[b.level].rim + '44');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(b.x - b.radius * 0.75, b.y);
            ctx.lineTo(b.x + b.radius * 0.75, b.y);
            ctx.lineTo(b.x, b.y - b.radius * 2.4);
            ctx.closePath();
            ctx.fill();
        }
    }

    for (let b of balls) {
        b.squash = (b.squash || 0) * 0.82;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(1 + b.squash, 1 - b.squash * 0.85);
        drawItemGraphic(ctx, 0, 0, b.level, b.radius * b.scale);
        ctx.restore();
        if (dynamiteMode) {
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.radius + 3, 0, Math.PI * 2);
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2.5;
            ctx.stroke();
        }
    }
    for (let w of waves) {
        ctx.save(); ctx.globalAlpha = w.alpha;
        ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.strokeStyle = w.color; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    }
    for (let p of particles) {
        ctx.save(); ctx.globalAlpha = p.life; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    for (let ft of floatingTexts) {
        ctx.save(); ctx.globalAlpha = ft.alpha;
        ctx.font = '900 17px Arial'; ctx.textAlign = 'center';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(9, 13, 22, 0.85)';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = '#fbbf24';
        ctx.fillText(ft.text, ft.x, ft.y); ctx.restore();
    }

    if (flashAlpha > 0) {
        ctx.fillStyle = `rgba(255, 250, 220, ${flashAlpha})`;
        ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
}

function closeModals() {
    document.getElementById('lb-modal').style.display = 'none';
    document.getElementById('shop-modal').style.display = 'none';
}

function openLeaderboard() {
    closeModals();
    const modal = document.getElementById('lb-modal');
    const list = document.getElementById('lb-list');
    modal.style.display = 'flex';
    list.innerHTML = `<div style="color:#94a3b8;padding:20px;">${t('loadingLb')}</div>`;

    if (yandexLb) {
        yandexLb.getLeaderboardEntries('bestscore', { quantityTop: 10, includeUser: true, quantityAround: 2 })
            .then(res => {
                if (!res.entries || !res.entries.length) { renderFallbackLb(list); return; }
                list.innerHTML = res.entries.map(e => {
                    const isMe = res.userRank && e.rank === res.userRank;
                    const name = e.player.publicName || (isMe ? t('you') : 'Player');
                    return `<div class="lb-row ${isMe ? 'me' : ''}">
                        <span><strong>#${e.rank}</strong> ${name}</span>
                        <strong style="color:#fbbf24">${e.score}</strong>
                    </div>`;
                }).join('');
            }).catch(() => renderFallbackLb(list));
    } else renderFallbackLb(list);
}

function renderFallbackLb(list) {
    list.innerHTML = `<div class="lb-row me"><span><strong>#1</strong> ${t('you')}</span><strong style="color:#fbbf24">${state.bestScore}</strong></div>`;
}

function openShop() {
    closeModals();
    document.getElementById('shop-modal').style.display = 'flex';
    renderShop();
}

function renderShop() {
    const list = document.getElementById('shop-list');
    list.innerHTML = THEMES.map(th => {
        const unlocked = state.unlockedThemes.includes(th.id);
        const isActive = state.activeTheme === th.id;
        const title = th.name[currentLang] || th.name.ru;
        let btn = '';
        if (isActive) btn = `<button class="mini-btn equipped">${t('equipped')}</button>`;
        else if (unlocked) btn = `<button class="mini-btn" onclick="selectTheme('${th.id}')">${t('select')}</button>`;
        else if (th.adOnly) btn = `<button class="mini-btn ad-theme" onclick="unlockThemeAd('${th.id}')">${t('freeAd')}</button>`;
        else btn = `<button class="mini-btn" onclick="buyTheme('${th.id}')">$ ${th.price}</button>`;

        return `<div class="card-item ${isActive ? 'active-theme' : ''}">
            <div>
                <div style="font-weight:700;font-size:14px;">${title}</div>
                <div style="width:45px;height:10px;border-radius:5px;margin-top:4px;background:${th.bg};border:1px solid ${th.border};"></div>
            </div>
            ${btn}
        </div>`;
    }).join('');
}

function selectTheme(id) { applyTheme(id); renderShop(); playTone(500, 'sine', 0.1); }
function buyTheme(id) {
    const th = THEMES.find(x => x.id === id);
    if (!th || state.coins < th.price) return;
    state.coins -= th.price; state.unlockedThemes.push(id);
    applyTheme(id); updateUpgradeUI(); renderShop(); playTone(650, 'sine', 0.15);
}
function unlockThemeAd(id) {
    showRewarded(() => {
        if (!state.unlockedThemes.includes(id)) state.unlockedThemes.push(id);
        applyTheme(id); renderShop(); playTone(650, 'sine', 0.15);
    });
}
function clearSmallItemsAd() {
    if (isGameOver) return;
    showRewarded(() => { balls = balls.filter(b => b.level > 1); shakeTime = 8; playTone(540, 'sine', 0.2); });
}
function activateDynamiteAd() {
    if (isGameOver || !balls.length) return;
    showRewarded(() => { dynamiteMode = true; document.getElementById('dynamite-banner').style.display = 'block'; });
}
function reviveWithAd() {
    showRewarded(() => {
        balls.sort((a, b) => a.y - b.y);
        balls.splice(0, Math.ceil(balls.length / 2));
        balls.forEach(b => b.dangerFrames = 0);
        isGameOver = false;
        document.getElementById('game-over-modal').style.display = 'none';
        if (ysdk && ysdk.features && ysdk.features.GameplayAPI) ysdk.features.GameplayAPI.start();
        playTone(600, 'sine', 0.25);
    });
}
function triggerGameOver() {
    isGameOver = true;
    document.getElementById('final-score').textContent = score;
    document.getElementById('game-over-modal').style.display = 'flex';
    if (ysdk && ysdk.features && ysdk.features.GameplayAPI) ysdk.features.GameplayAPI.stop();
    playTone(140, 'sawtooth', 0.3);
    saveProgress();
}
function restartGame(withAd = false) {
    const reset = () => {
        balls = []; particles = []; waves = []; floatingTexts = [];
        score = 0; comboCount = 0; dynamiteMode = false;
        document.getElementById('score').textContent = '0';
        document.getElementById('game-over-modal').style.display = 'none';
        document.getElementById('dynamite-banner').style.display = 'none';
        isGameOver = false; canDrop = true;
        currentLevel = pickRandomSpawn(); nextLevel = pickRandomSpawn();
        renderNextPreview();
        if (ysdk && ysdk.features && ysdk.features.GameplayAPI) ysdk.features.GameplayAPI.start();
    };
    if (withAd) showInterstitial(reset); else reset();
}

function loop() { updatePhysics(); draw(); requestAnimationFrame(loop); }

window.addEventListener('load', () => {
    resizeCanvas();
    applyTranslations();
    renderNextPreview();
    initYandexSDK();
    loop();
});

