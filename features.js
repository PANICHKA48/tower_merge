
var extraState = {
    mergesTotal: 0,
    maxLvlReached: 0,
    maxComboReached: 1,
    claimedQuests: [],
    lastDailyDate: ''
};

try {
    var savedEx = JSON.parse(localStorage.getItem('panichka_merge_extra'));
    if (savedEx) extraState = { ...extraState, ...savedEx };
} catch (e) {}

function saveExtra() {
    try { localStorage.setItem('panichka_merge_extra', JSON.stringify(extraState)); } catch (e) {}
}

var QUESTS_DATA = [
    { id: 'm10',    type: 'merges', target: 10,    reward: 100,   title: { ru: 'Сделай 10 слияний',          en: 'Make 10 merges',          tr: '10 birleştirme yap' } },
    { id: 'l4',     type: 'level',  target: 4,     reward: 250,   title: { ru: 'Собери Бульдозер (Ур. 5)',   en: 'Build Bulldozer (Lvl 5)', tr: 'Buldozer Yap (Sv. 5)' } },
    { id: 'c3',     type: 'combo',  target: 3,     reward: 300,   title: { ru: 'Сделай комбо x3',            en: 'Reach x3 combo',          tr: 'x3 kombo yap' } },
    { id: 'm50',    type: 'merges', target: 50,    reward: 400,   title: { ru: 'Сделай 50 слияний',          en: 'Make 50 merges',          tr: '50 birleştirme yap' } },
    { id: 'acc5',   type: 'acclvl', target: 5,     reward: 650,   title: { ru: 'Достигни 5-го Уровня',      en: 'Reach Account Level 5',   tr: '5. Seviyeye Ulaş' } },
    { id: 'l6',     type: 'level',  target: 6,     reward: 850,   title: { ru: 'Собери Башенный кран (Ур. 7)', en: 'Build Tower Crane (Lvl 7)', tr: 'Kule Vinci Yap (Sv. 7)' } },
    { id: 'm200',   type: 'merges', target: 200,   reward: 1500,  title: { ru: 'Сделай 200 слияний',         en: 'Make 200 merges',         tr: '200 birleştirme yap' } },
    { id: 'sc5000', type: 'score',  target: 5000,  reward: 2200,  title: { ru: 'Набери 5 000 очков за игру', en: 'Score 5,000 points',      tr: '5.000 puana ulaş' } },
    { id: 'l8',     type: 'level',  target: 8,     reward: 3000,  title: { ru: 'Построй Небоскрёб (Ур. 9)',  en: 'Build Skyscraper (Lvl 9)',tr: 'Gökdelen İnşa Et (Sv. 9)' } },
    { id: 'acc10',  type: 'acclvl', target: 10,    reward: 4000,  title: { ru: 'Достигни 10-го Уровня',     en: 'Reach Account Level 10',  tr: '10. Seviyeye Ulaş' } },
    { id: 'm1000',  type: 'merges', target: 1000,  reward: 5000,  title: { ru: 'Сделай 1 000 слияний',       en: 'Make 1,000 merges',       tr: '1.000 birleştirme yap' } },
    { id: 'm500',   type: 'merges', target: 500,   reward: 6500,  title: { ru: 'Мастер стройки: 500 слияний', en: 'Master: 500 merges',    tr: 'Usta: 500 birleştirme' } }
];

function getQuestProgress(q) {
    if (q.type === 'merges') return extraState.mergesTotal || 0;
    if (q.type === 'level')  return extraState.maxLvlReached || 0;
    if (q.type === 'combo')  return extraState.maxComboReached || 1;
    if (q.type === 'acclvl') return extraState.accountLvl || 1;
    if (q.type === 'coins')  return Math.floor(state.coins || 0);
    if (q.type === 'score')  return Math.max(score || 0, state.bestScore || 0);
    return 0;
}

function updateBadges() {
    var dailyState = typeof getMergeDailyState === 'function' ? getMergeDailyState() : { claimedToday: extraState.lastDailyDate === new Date().toDateString() };
    var dailyBtn = document.getElementById('daily-btn');
    if (dailyBtn) dailyBtn.classList.toggle('has-reward', !dailyState.claimedToday);

    var hasReadyQuest = QUESTS_DATA.some(q => !extraState.claimedQuests.includes(q.id) && getQuestProgress(q) >= q.target);
    var questBtn = document.getElementById('quest-btn');
    if (questBtn) questBtn.classList.toggle('has-reward', hasReadyQuest);

    var boostLbl = document.getElementById('boost-label');
    if (boostLbl) {
        boostLbl.textContent = currentLang === 'en' ? 'Top Ball' : (currentLang === 'tr' ? 'Üst Top' : 'Топ-шар');
    }
}

// Расширяем закрытие модальных окон
var origCloseModals = closeModals;
closeModals = function() {
    origCloseModals();
    var qm = document.getElementById('quest-modal');
    var dm = document.getElementById('daily-modal');
    if (qm) qm.style.display = 'none';
    if (dm) dm.style.display = 'none';
};

function openQuests() {
    closeModals();
    document.getElementById('q-modal-title').textContent = currentLang === 'en' ? 'Quests' : (currentLang === 'tr' ? 'Görevler' : 'Задания');
    document.getElementById('quest-modal').style.display = 'flex';
    renderQuests();
}

function renderQuests() {
    var list = document.getElementById('quest-list');
    list.innerHTML = QUESTS_DATA.map(q => {
        var claimed = extraState.claimedQuests.includes(q.id);
        var prog = Math.min(q.target, getQuestProgress(q));
        var done = prog >= q.target;
        var title = q.title[currentLang] || q.title.ru;

        var actionHtml = '';
        if (claimed) {
            actionHtml = `<span style="color:#4ade80;font-weight:800;font-size:12px;">✔</span>`;
        } else if (done) {
            actionHtml = `<div style="display:flex;flex-direction:column;gap:4px;">
                <button class="mini-btn equipped" onclick="claimQuest('${q.id}', 1)">+$${q.reward}</button>
                <button class="mini-btn ad-theme" onclick="claimQuest('${q.id}', 2)">📺 x2 ($${q.reward * 2})</button>
            </div>`;
        } else {
            actionHtml = `<span style="color:#94a3b8;font-size:12px;font-weight:700;">${prog}/${q.target}</span>`;
        }

        return `<div class="card-item ${done && !claimed ? 'active-theme' : ''}">
            <div>
                <div style="font-weight:700;font-size:13px;">${title}</div>
                <div style="font-size:11px;color:#fbbf24;margin-top:2px;">+$${q.reward}</div>
            </div>
            ${actionHtml}
        </div>`;
    }).join('');
}
function claimQuest(id, mult) {
    var q = QUESTS_DATA.find(x => x.id === id);
    if (!q || extraState.claimedQuests.includes(id)) return;
    var give = () => {
        extraState.claimedQuests.push(id);
        state.coins += q.reward * mult;
        saveExtra();
        saveProgress();
        updateUpgradeUI();
        updateBadges();
        renderQuests();
        playTone(680, 'sine', 0.18);
    };
    if (mult > 1) showRewarded(give);
    else give();
}

const MERGE_DAILY_CALENDAR = [
    { day: 1, coins: 250,   exp: 0, label: { ru: '$250',    en: '$250',    tr: '$250' } },
    { day: 2, coins: 500,   exp: 0, label: { ru: '$500',    en: '$500',    tr: '$500' } },
    { day: 3, coins: 1000,  exp: 0, label: { ru: '$1 000',  en: '$1,000',  tr: '$1.000' } },
    { day: 4, coins: 2000,  exp: 0, label: { ru: '$2 000',  en: '$2,000',  tr: '$2.000' } },
    { day: 5, coins: 3500,  exp: 0, label: { ru: '$3 500',  en: '$3,500',  tr: '$3.500' } },
    { day: 6, coins: 6000,  exp: 0, label: { ru: '$6 000',  en: '$6,000',  tr: '$6.000' } },
    { day: 7, coins: 12000, exp: 0, label: { ru: '$12 000', en: '$12,000', tr: '$12.000' } }
];

function getMergeDailyState() {
    const today = new Date();
    const todayStr = today.toDateString();
    const yesterday = new Date(today.getTime() - 86400000).toDateString();
    let dayIdx = parseInt(extraState.dailyDayIdx || '0', 10);
    const claimedToday = extraState.lastDailyDate === todayStr;

    if (!claimedToday && extraState.lastDailyDate && extraState.lastDailyDate !== yesterday) {
        dayIdx = 0;
    }
    if (dayIdx < 0 || dayIdx >= 7) dayIdx = 0;
    return { dayIdx, claimedToday, todayStr };
}

function openDaily() {
    closeModals();
    const { dayIdx, claimedToday } = getMergeDailyState();
    const curItem = MERGE_DAILY_CALENDAR[dayIdx];
    const dayWord = currentLang === 'en' ? 'Day' : (currentLang === 'tr' ? 'Gün' : 'День');

    document.getElementById('d-modal-title').textContent = currentLang === 'en' ? 'Daily Calendar' : (currentLang === 'tr' ? 'Günlük Takvim' : 'Календарь наград');

    const cardsHtml = MERGE_DAILY_CALENDAR.map((item, idx) => {
        const isPast = idx < dayIdx;
        const isToday = idx === dayIdx && !claimedToday;
        const border = isToday ? '2px solid #fbbf24' : (isPast ? '1px solid #4ade80' : '1px solid rgba(255,255,255,0.14)');
        const bg = isToday ? 'rgba(251,191,36,0.18)' : (isPast ? 'rgba(74,222,128,0.12)' : 'rgba(255,255,255,0.05)');
        const icon = isPast ? '✅' : (isToday ? '🎁' : '🔒');
        const span = item.day === 7 ? 'grid-column: span 3;' : '';

        return `<div style="${span}background:${bg};border:${border};border-radius:10px;padding:7px 4px;text-align:center;">
            <div style="font-size:10px;font-weight:800;color:${isToday ? '#fbbf24' : '#94a3b8'};">${dayWord} ${item.day} ${icon}</div>
            <div style="font-size:11px;font-weight:900;color:#fff;margin-top:3px;">${item.label[currentLang] || item.label.ru}</div>
        </div>`;
    }).join('');

    document.getElementById('d-modal-desc').innerHTML = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;width:100%;">${cardsHtml}</div>`;
    const actions = document.getElementById('d-modal-actions');

    if (claimedToday) {
        const waitTxt = currentLang === 'en' ? 'Come back tomorrow!' : (currentLang === 'tr' ? 'Yarın tekrar gel!' : 'Заходи завтра за следующей наградой!');
        actions.innerHTML = `<div style="color:#4ade80;font-weight:800;font-size:13px;">✅ ${waitTxt}</div>`;
    } else {
        const rewStr = curItem.label[currentLang] || curItem.label.ru;
        const claimTxt = currentLang === 'en' ? 'Claim' : (currentLang === 'tr' ? 'Al' : 'Забрать');
        actions.innerHTML = `
            <button class="action-btn btn-ad modal-btn" style="background:#16a34a;" onclick="claimDaily(1)">🎁 ${claimTxt}: ${rewStr}</button>
            <button class="action-btn btn-ad modal-btn" onclick="claimDaily(2)">📺 ${claimTxt} x2 (Реклама)</button>
        `;
    }
    document.getElementById('daily-modal').style.display = 'flex';
}

function claimDaily(mult) {
    const { dayIdx, claimedToday, todayStr } = getMergeDailyState();
    if (claimedToday) return;
    const item = MERGE_DAILY_CALENDAR[dayIdx];
    const give = () => {
        extraState.lastDailyDate = todayStr;
        extraState.dailyDayIdx = (dayIdx + 1) % 7;
        state.coins += item.coins * mult;
        saveExtra();
        saveProgress();
        updateUpgradeUI();
        updateBadges();
        openDaily();
        playTone(720, 'sine', 0.22);
    };
    if (mult > 1) showRewarded(give);
    else give();
}


// Буст «Топовый шар» за просмотр рекламы
function boostTopBallAd() {
    if (isGameOver) return;
    showRewarded(() => {
        dynamiteMode = false;
        canDrop = true;
        const banner = document.getElementById('dynamite-banner');
        if (banner) banner.style.display = 'none';
        currentLevel = 6; // Сразу Башенный кран (Ур. 7)!
        var r = LEVELS[currentLevel].radius;
        pointerX = Math.max(r + 4, Math.min(width - r - 4, pointerX));
        floatingTexts.push({ x: width / 2, y: 120, text: '🚀 БАШЕННЫЙ КРАН ГОТОВ!', alpha: 1.4 });
        playTone(750, 'sine', 0.22);
    });
}


// Отслеживание прогресса для квестов и живые фоновые частицы для тем магазина
var ambientDots = Array.from({ length: 22 }, () => ({
    x: Math.random() * 400,
    y: Math.random() * 600,
    r: 1.5 + Math.random() * 2.5,
    vy: 0.3 + Math.random() * 0.7
}));

var origDraw = draw;
draw = function() {
    origDraw();
    // Рисуем живые частицы поверх фона для тем Неон, Чертёж и Золотой VIP
    if (state.activeTheme !== 'classic') {
        ctx.save();
        var col = state.activeTheme === 'neon' ? '#c084fc' : (state.activeTheme === 'gold' ? '#fbbf24' : '#60a5fa');
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.28;
        for (var d of ambientDots) {
            d.y -= d.vy;
            if (d.y < 0) { d.y = height; d.x = Math.random() * width; }
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
};

// Автоматически обновляем счётчики квестов каждую секунду и при слияниях
var origSpawnExplosion = spawnExplosion;
spawnExplosion = function(x, y, color) {
    origSpawnExplosion(x, y, color);
    extraState.mergesTotal++;
    if (comboCount > extraState.maxComboReached) extraState.maxComboReached = comboCount;
    for (var b of balls) {
        if (b.level > extraState.maxLvlReached) extraState.maxLvlReached = b.level;
    }
    saveExtra();
    updateBadges();
};

var origCycleLang = cycleLang;
cycleLang = function() {
    origCycleLang();
    updateBadges();
};

window.addEventListener('load', () => {
    setTimeout(updateBadges, 200);
});

// =========================================================================
// === МОДУЛЬ СМЕНЫ НИКНЕЙМА И ПРОФИЛЯ ИГРОКА ДЛЯ ТАБЛИЦЫ ЛИДЕРОВ (ТОПА) ===
// =========================================================================

// Загружаем сохранённый никнейм из памяти браузера (если игрок уже вводил его раньше)
extraState.playerName = extraState.playerName || '';

// Функция очистки имени от лишних пробелов и опасных символов (защита для модерации)
function sanitizeNick(raw) {
    return String(raw || '')
        .replace(/[<>&"'`]/g, '') // Убираем спецсимволы HTML
        .trim()                    // Убираем пробелы по краям
        .slice(0, 16);             // Ограничиваем длину до 16 символов, чтобы не ломать вёрстку
}

// Создаём кнопку 👤 в верхней панели и модальное окно ввода имени при загрузке страницы
window.addEventListener('load', () => {
    // 1. Находим правый блок кнопок в верхней шапке (рядом с кнопкой звука и языка RU)
    var topRightGroup = document.getElementById('lang-btn')?.parentElement;
    if (topRightGroup && !document.getElementById('profile-btn')) {
        var profileBtn = document.createElement('button');
        profileBtn.id = 'profile-btn';
        profileBtn.className = 'icon-btn';
        profileBtn.innerHTML = '👤';
        profileBtn.title = 'Изменить имя';
        profileBtn.onclick = openProfileModal; // При клике открываем окно смены имени
        topRightGroup.prepend(profileBtn);     // Ставим иконку первой в правом блоке
    }

    // 2. Создаём модальное окно смены имени внутри игрового контейнера
    var container = document.getElementById('canvas-container');
    if (container && !document.getElementById('name-modal')) {
        var modal = document.createElement('div');
        modal.id = 'name-modal';
        modal.className = 'modal';
        modal.innerHTML = `
            <h2 id="n-modal-title">👤 Ваше имя в топе</h2>
            <p id="n-modal-hint" style="color:#94a3b8;font-size:12px;">Введите никнейм (до 16 символов):</p>
            <input id="nick-input" type="text" maxlength="16" placeholder="Строитель..."
                style="width:85%;padding:11px 14px;border-radius:10px;border:2px solid #38bdf8;
                       background:#0f172a;color:#fff;font-size:15px;font-weight:700;text-align:center;
                       user-select:text;-webkit-user-select:text;outline:none;">
            <button id="n-save-btn" class="action-btn btn-ad modal-btn" style="background:#16a34a;" onclick="savePlayerNick()">
                ✔ Сохранить имя
            </button>
            <button id="n-auth-btn" class="action-btn btn-boost modal-btn" style="display:none;" onclick="authYandexProfile()">
                🔑 Войти в Яндекс ID
            </button>
            <button id="n-close-btn" class="action-btn btn-restart modal-btn-sm" onclick="closeModals()">
                Закрыть
            </button>
        `;
        container.appendChild(modal);

        // Останавливаем всплытие кликов по полю ввода, чтобы игра не пыталась кинуть шар при нажатии
        var inp = document.getElementById('nick-input');
        inp.addEventListener('mousedown', e => e.stopPropagation());
        inp.addEventListener('touchstart', e => e.stopPropagation());
    }
});

// Расширяем закрытие всех модальных окон, чтобы закрывалось и окно имени
var prevCloseModals = closeModals;
closeModals = function() {
    prevCloseModals();
    var nm = document.getElementById('name-modal');
    if (nm) nm.style.display = 'none';
};

// Открытие окна редактирования никнейма (с поддержкой 3 языков: RU / EN / TR)
function openProfileModal() {
    closeModals();
    var modal = document.getElementById('name-modal');
    if (!modal) return;

    var titles = { ru: '👤 Ваше имя в топе', en: '👤 Your Leaderboard Name', tr: '👤 Sıralama Adınız' };
    var hints  = { ru: 'Введите никнейм (до 16 символов):', en: 'Enter nickname (max 16 chars):', tr: 'Takma ad girin (maks. 16):' };
    var saves  = { ru: '✔ Сохранить имя', en: '✔ Save Name', tr: '✔ Adı Kaydet' };
    var closes = { ru: 'Закрыть', en: 'Close', tr: 'Kapat' };

    document.getElementById('n-modal-title').textContent = titles[currentLang] || titles.ru;
    document.getElementById('n-modal-hint').textContent = hints[currentLang] || hints.ru;
    document.getElementById('n-save-btn').textContent = saves[currentLang] || saves.ru;
    document.getElementById('n-close-btn').textContent = closes[currentLang] || closes.ru;

    var inp = document.getElementById('nick-input');
    inp.value = extraState.playerName || '';

    var authBtn = document.getElementById('n-auth-btn');
    if (yandexPlayer && typeof yandexPlayer.isAuthorized === 'function' && !yandexPlayer.isAuthorized()) {
        authBtn.style.display = 'flex';
    } else {
        authBtn.style.display = 'none';
    }

    modal.style.display = 'flex';
}
// Сохранение введённого никнейма
function savePlayerNick() {
    var inp = document.getElementById('nick-input');
    if (!inp) return;
    extraState.playerName = sanitizeNick(inp.value); // Очищаем и сохраняем имя
    saveExtra();                                     // Записываем в localStorage
    if (typeof syncLeaderToSupabase === 'function') syncLeaderToSupabase();
    playTone(640, 'sine', 0.15);                     // Звук подтверждения
    closeModals();                                   // Закрываем окно
    openLeaderboard();                               // Сразу открываем Топ, чтобы игрок увидел своё имя!
}

// Кнопка авторизации через Яндекс ID (чтобы реальный профиль Яндекса подтянулся в глобальный топ)
function authYandexProfile() {
    if (!ysdk || !ysdk.auth) return;
    ysdk.auth.openAuthDialog().then(() => {
        // После успешного входа перезагружаем данные игрока
        return ysdk.getPlayer({ scopes: true });
    }).then(_p => {
        yandexPlayer = _p;
        closeModals();
        openLeaderboard();
    }).catch(() => {});
}

// Обновляем отображение таблицы лидеров, чтобы в строке игрока показывался его выбранный никнейм
renderFallbackLb = function(list) {
    var myName = extraState.playerName || t('you');
    list.innerHTML = `<div class="lb-row me">
        <span><strong>#1</strong> ${myName}</span>
        <strong style="color:#fbbf24">${state.bestScore}</strong>
    </div>`;
};

openLeaderboard = function() {
    closeModals();
    var modal = document.getElementById('lb-modal');
    var list = document.getElementById('lb-list');
    modal.style.display = 'flex';
    list.innerHTML = `<div style="color:#94a3b8;padding:20px;">${t('loadingLb')}</div>`;

    if (yandexLb) {
        yandexLb.getLeaderboardEntries('bestscore', { quantityTop: 10, includeUser: true, quantityAround: 2 })
            .then(res => {
                if (!res.entries || !res.entries.length) { renderFallbackLb(list); return; }
                list.innerHTML = res.entries.map(e => {
                    var isMe = res.userRank && e.rank === res.userRank;
                    // Если это строка текущего игрока и у него задан свой ник — показываем его
                    var name = isMe && extraState.playerName
                        ? extraState.playerName
                        : (e.player.publicName || (isMe ? t('you') : 'Player'));
                    return `<div class="lb-row ${isMe ? 'me' : ''}">
                        <span><strong>#${e.rank}</strong> ${name}</span>
                        <strong style="color:#fbbf24">${e.score}</strong>
                    </div>`;
                }).join('');
            }).catch(() => renderFallbackLb(list));
    } else {
        renderFallbackLb(list);
    }
};

// =========================================================================
// === СИСТЕМА УРОВНЕЙ И ОПЫТА АККАУНТА (1, 2, 3... EXP) С НАГРАДАМИ ===
// =========================================================================

// Загружаем сохранённый уровень и опыт игрока (если не было — ставим 1 уровень и 0 опыта)
extraState.accountLvl = extraState.accountLvl || 1;
extraState.accountExp = extraState.accountExp || 0;

// Формула расчёта, сколько опыта нужно для перехода на следующий уровень
// На 1 уровне нужно 150 EXP, дальше с каждым уровнем на 90 EXP больше
function getNeededExp(lvl) {
    return 150 + (lvl - 1) * 90;
}

// Создаём полоску уровня и опыта сразу под верхней панелью при загрузке игры
window.addEventListener('load', () => {
    var wrapper = document.getElementById('game-wrapper');
    var header = wrapper?.querySelector('.header');

    if (wrapper && header && !document.getElementById('exp-bar-wrap')) {
        var expBox = document.createElement('div');
        expBox.id = 'exp-bar-wrap';
        expBox.style.cssText = `
            width: 100%;
            background: rgba(15, 23, 42, 0.75);
            border: 1px solid rgba(56, 189, 248, 0.3);
            border-radius: 10px;
            padding: 4px 10px;
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 11px;
            font-weight: 800;
        `;
        expBox.innerHTML = `
            <span id="acc-lvl-badge" style="color:#38bdf8;white-space:nowrap;">⭐ Ур. 1</span>
            <div style="flex:1;height:8px;background:rgba(255,255,255,0.1);border-radius:6px;overflow:hidden;">
                <div id="acc-exp-fill" style="width:0%;height:100%;background:linear-gradient(90deg,#38bdf8,#818cf8);transition:width 0.3s ease;"></div>
            </div>
            <span id="acc-exp-text" style="color:#94a3b8;font-size:10px;white-space:nowrap;">0/150 EXP</span>
        `;
        // Вставляем полоску опыта аккуратно перед блоком счёта (.header)
        wrapper.insertBefore(expBox, header);
        updateExpUI();
    }
});

// Обновление текста и ширины синей полоски опыта на экране
function updateExpUI() {
    var badge = document.getElementById('acc-lvl-badge');
    var fill = document.getElementById('acc-exp-fill');
    var txt = document.getElementById('acc-exp-text');
    if (!badge || !fill || !txt) return;

    var need = getNeededExp(extraState.accountLvl);
    var pct = Math.min(100, Math.floor((extraState.accountExp / need) * 100));

    // Локализация слова «Ур.» под 3 языка (RU / EN / TR)
    var lvlWord = currentLang === 'en' ? 'Lvl' : (currentLang === 'tr' ? 'Sv.' : 'Ур.');
    badge.textContent = `⭐ ${lvlWord} ${extraState.accountLvl}`;
    fill.style.width = `${pct}%`;
    txt.textContent = `${extraState.accountExp}/${need} EXP`;
}

// Начисление опыта при каждом слиянии и проверка повышения уровня
function addAccountExp(amount) {
    extraState.accountExp += amount;
    var need = getNeededExp(extraState.accountLvl);

    // Если опыта накопилось достаточно — повышаем уровень (может вырасти сразу на несколько)
    while (extraState.accountExp >= need) {
        extraState.accountExp -= need;
        extraState.accountLvl++;
        need = getNeededExp(extraState.accountLvl);

        // Награда монетами за каждый новый уровень (чем выше уровень, тем больше награда)
        var levelReward = extraState.accountLvl * 75;
        state.coins += levelReward;
        updateUpgradeUI();
        saveProgress();

        // Показываем всплывающее уведомление о новом уровне прямо поверх стакана
        var msg = currentLang === 'en'
            ? `LEVEL ${extraState.accountLvl}! +$${levelReward}`
            : (currentLang === 'tr' ? `SEVİYE ${extraState.accountLvl}! +$${levelReward}` : `УРОВЕНЬ ${extraState.accountLvl}! +$${levelReward}`);
        floatingTexts.push({ x: width / 2, y: height / 2, text: `⭐ ${msg}`, alpha: 1.5 });
        playTone(760, 'sine', 0.25);
    }

    saveExtra();
    updateExpUI();
}

// Подключаем начисление опыта к каждому слиянию предметов
var prevSpawnExplosionForExp = spawnExplosion;
spawnExplosion = function(x, y, color) {
    prevSpawnExplosionForExp(x, y, color);
    // За каждое слияние даём от 12 до 40 EXP (в зависимости от текущего комбо)
    var gainedExp = 12 + Math.min(28, comboCount * 4);
    addAccountExp(gainedExp);
};

// Обновляем подпись уровня при переключении языка (RU / EN / TR)
var prevCycleLangForExp = cycleLang;
cycleLang = function() {
    prevCycleLangForExp();
    updateExpUI();
};

// =========================================================================
// === РАСШИРЕННЫЙ ТОП ИГРОКОВ: 3 ВКЛАДКИ (ОЧКИ / БАЛАНС / УРОВЕНЬ) ===
// =========================================================================

// Текущая выбранная вкладка топа ('bestscore' | 'bestcoins' | 'bestlevel')
var activeLbTab = 'bestscore';

// Автоматическая отправка рекордов по очкам, балансу и уровню (с безопасной задержкой > 1 сек)
var lastLbSyncTime = 0;
function syncAllLeaderboards() {
    if (!yandexLb) return;
    var now = Date.now();
    // Защита от спама: не запускаем отправку чаще одного раза в 5 секунд
    if (now - lastLbSyncTime < 5000) return;
    lastLbSyncTime = now;

    // Отправляем каждый из 3 лидербордов по очереди с шагом 1.5 секунды (требование Яндекс SDK)
    if (state.bestScore > 0) {
        yandexLb.setLeaderboardScore('bestscore', Math.floor(state.bestScore)).catch(() => {});
    }
    if (state.coins > 0) {
        setTimeout(() => {
            yandexLb.setLeaderboardScore('bestcoins', Math.floor(state.coins)).catch(() => {});
        }, 1500);
    }
    if (extraState.accountLvl > 1) {
        setTimeout(() => {
            yandexLb.setLeaderboardScore('bestlevel', Math.floor(extraState.accountLvl)).catch(() => {});
        }, 3000);
    }
}

// Периодически (раз в 15 секунд) синхронизируем баланс и уровень с таблицами лидеров Яндекса
setInterval(syncAllLeaderboards, 15000);

// Отрисовка кнопок переключения 3 вкладок внутри окна 🏆 Топ
function renderLbTabs() {
    var modal = document.getElementById('lb-modal');
    if (!modal) return;

    var tabsBar = document.getElementById('lb-tabs-bar');
    if (!tabsBar) {
        tabsBar = document.createElement('div');
        tabsBar.id = 'lb-tabs-bar';
        tabsBar.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:5px;width:100%;';
        var list = document.getElementById('lb-list');
        modal.insertBefore(tabsBar, list);
    }

    // Локализация названий вкладок под 3 языка (RU / EN / TR)
    var names = {
        ru: { bestscore: '🏆 Очки', bestcoins: '💰 Баланс', bestlevel: '⭐ Уровень' },
        en: { bestscore: '🏆 Score', bestcoins: '💰 Coins', bestlevel: '⭐ Level' },
        tr: { bestscore: '🏆 Puan', bestcoins: '💰 Bakiye', bestlevel: '⭐ Seviye' }
    }[currentLang] || { bestscore: '🏆 Очки', bestcoins: '💰 Баланс', bestlevel: '⭐ Уровень' };

    tabsBar.innerHTML = ['bestscore', 'bestcoins', 'bestlevel'].map(tabId => {
        var isActive = activeLbTab === tabId;
        return `<button onclick="switchLbTab('${tabId}')" style="
            padding: 7px 4px;
            border-radius: 8px;
            border: 1px solid ${isActive ? '#fbbf24' : 'rgba(255,255,255,0.15)'};
            background: ${isActive ? 'rgba(251,191,36,0.22)' : 'rgba(255,255,255,0.06)'};
            color: ${isActive ? '#fbbf24' : '#cbd5e1'};
            font-size: 11px;
            font-weight: 800;
            cursor: pointer;
        ">${names[tabId]}</button>`;
    }).join('');
}

// Переключение вкладки в таблице лидеров
function switchLbTab(tabId) {
    activeLbTab = tabId;
    playTone(520, 'sine', 0.08);
    openLeaderboard();
}

// Запасной вывод (если игра запущена локально на ПК или в топе пока нет других игроков)
function renderLocalTabFallback(list) {
    var myName = extraState.playerName || t('you');
    var val = state.bestScore;
    if (activeLbTab === 'bestcoins') val = `$ ${Math.floor(state.coins)}`;
    if (activeLbTab === 'bestlevel') val = `⭐ ${extraState.accountLvl}`;

    list.innerHTML = `<div class="lb-row me">
        <span><strong>#1</strong> ${myName}</span>
        <strong style="color:#fbbf24">${val}</strong>
    </div>`;
}

// Переопределяем открытие окна 🏆 Топ для работы со всеми 3 лидербордами
openLeaderboard = function() {
    closeModals();
    syncAllLeaderboards();

    var modal = document.getElementById('lb-modal');
    var list = document.getElementById('lb-list');
    modal.style.display = 'flex';
    renderLbTabs();
    list.innerHTML = `<div style="color:#94a3b8;padding:20px;">${t('loadingLb')}</div>`;

    if (yandexLb) {
        yandexLb.getLeaderboardEntries(activeLbTab, { quantityTop: 10, includeUser: true, quantityAround: 2 })
            .then(res => {
                if (!res.entries || !res.entries.length) {
                    renderLocalTabFallback(list);
                    return;
                }
                list.innerHTML = res.entries.map(e => {
                    var isMe = res.userRank && e.rank === res.userRank;
                    var name = isMe && extraState.playerName
                        ? extraState.playerName
                        : (e.player.publicName || (isMe ? t('you') : 'Player'));

                    // Красиво форматируем значение в зависимости от вкладки
                    var displayVal = e.score;
                    if (activeLbTab === 'bestcoins') displayVal = `$ ${e.score}`;
                    if (activeLbTab === 'bestlevel') displayVal = `⭐ ${e.score}`;

                    return `<div class="lb-row ${isMe ? 'me' : ''}">
                        <span><strong>#${e.rank}</strong> ${name}</span>
                        <strong style="color:#fbbf24">${displayVal}</strong>
                    </div>`;
                }).join('');
            })
            .catch(() => renderLocalTabFallback(list));
    } else {
        renderLocalTabFallback(list);
    }
};

// =========================================================================
// === ФИНАЛЬНЫЙ ПАТЧ ПОД ТРЕБОВАНИЯ ЯНДЕКС ИГР ===
// =========================================================================

// 1. Запрещаем контекстное меню браузера (правый клик и долгое нажатие на телефоне)
window.addEventListener('contextmenu', e => e.preventDefault());

// 2. Автоматическая пауза при сворачивании вкладки или переключении окна браузера
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        isPaused = true;
        if (ysdk && ysdk.features && ysdk.features.GameplayAPI) {
            try { ysdk.features.GameplayAPI.stop(); } catch (e) {}
        }
    } else {
        var anyModalOpen = Array.from(document.querySelectorAll('.modal')).some(m => m.style.display === 'flex');
        if (!anyModalOpen && !isGameOver) {
            isPaused = false;
            if (ysdk && ysdk.features && ysdk.features.GameplayAPI) {
                try { ysdk.features.GameplayAPI.start(); } catch (e) {}
            }
        }
    }
});

// 3. При открытии любого окна ставим геймплей на паузу, а при закрытии — возобновляем
var modalIds = ['lb-modal', 'shop-modal', 'quest-modal', 'daily-modal', 'name-modal'];
setInterval(() => {
    if (isGameOver) return;
    var opened = modalIds.some(id => document.getElementById(id)?.style.display === 'flex');
    if (opened && !isPaused) {
        isPaused = true;
        if (ysdk && ysdk.features && ysdk.features.GameplayAPI) {
            try { ysdk.features.GameplayAPI.stop(); } catch (e) {}
        }
    }
}, 250);

var finalCloseModals = closeModals;
closeModals = function() {
    finalCloseModals();
    if (!isGameOver) {
        isPaused = false;
        if (ysdk && ysdk.features && ysdk.features.GameplayAPI) {
            try { ysdk.features.GameplayAPI.start(); } catch (e) {}
        }
    }
};

// =========================================================================
// === ДВУХВКЛАДОЧНЫЙ МАГАЗИН: ЖИВЫЕ ФОНЫ СТАКАНА + ЭФФЕКТЫ СЛИЯНИЯ ===
// =========================================================================

if (!THEMES.some(x => x.id === 'ocean')) {
    THEMES.splice(3, 0, {
        id: 'ocean',
        name: { ru: '🌊 Глубокий Океан', en: '🌊 Deep Ocean', tr: '🌊 Derin Okyanus' },
        price: 7500, adOnly: false, bg: '#041526', glass: '#082f49', border: '#38bdf8'
    });
}

THEMES.forEach(th => {
    if (th.id === 'neon')      th.price = 1200;
    if (th.id === 'blueprint') th.price = 3500;
    if (th.id === 'gold')      th.name = { ru: '🌌 Северное сияние VIP', en: '🌌 Aurora VIP', tr: '🌌 Kuzey Işıkları VIP' };
});

var _baseApplyTheme = applyTheme;
applyTheme = function(themeId) {
    _baseApplyTheme(themeId);
    var box = document.getElementById('canvas-container');
    if (!box) return;
    box.classList.remove('st-neon', 'st-blueprint', 'st-ocean', 'st-gold');
    if (themeId === 'neon')      box.classList.add('st-neon');
    if (themeId === 'blueprint') box.classList.add('st-blueprint');
    if (themeId === 'ocean')     box.classList.add('st-ocean');
    if (themeId === 'gold')      box.classList.add('st-gold');
};
applyTheme(state.activeTheme);

state.unlockedFx = state.unlockedFx || ['default'];
state.activeFx = state.activeFx || 'default';

if (!window._fxLoaded) {
    window._fxLoaded = true;

    window.FX_ITEMS = [
        { id: 'default', price: 0,    adOnly: false, name: { ru: '✨ Стандартные искры',  en: '✨ Classic Sparks',  tr: '✨ Klasik Kıvılcım' } },
        { id: 'emerald', price: 1500, adOnly: false, name: { ru: '💚 Изумрудная волна',    en: '💚 Emerald Wave',    tr: '💚 Zümrüt Dalga' } },
        { id: 'inferno', price: 4500, adOnly: false, name: { ru: '🔥 Огненная сверхновая', en: '🔥 Fire Supernova',  tr: '🔥 Ateş Süpernova' } },
        { id: 'rainbow', price: 0,    adOnly: true,  name: { ru: '🌈 Радужный салют',     en: '🌈 Rainbow Blast',   tr: '🌈 Gökkuşağı Patlama' } }
    ];

    window._baseMergeExplosion = spawnExplosion;
    spawnExplosion = function(x, y, color) {
        if (state.activeFx === 'emerald') {
            waves.push({ x, y, r: 14, alpha: 1, color: '#10b981' });
            waves.push({ x, y, r: 28, alpha: 0.9, color: '#6ee7b7' });
            for (var i = 0; i < 28; i++) {
                var ang = Math.random() * Math.PI * 2;
                var spd = 2.5 + Math.random() * 6;
                particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1.5, color: i % 2 ? '#10b981' : '#a7f3d0' });
            }
        } else if (state.activeFx === 'inferno') {
            waves.push({ x, y, r: 16, alpha: 1, color: '#ef4444' });
            waves.push({ x, y, r: 30, alpha: 0.9, color: '#facc15' });
            for (var i = 0; i < 32; i++) {
                var ang = Math.random() * Math.PI * 2;
                var spd = 3 + Math.random() * 6.5;
                particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1.6, color: i % 2 ? '#f97316' : '#facc15' });
            }
        } else if (state.activeFx === 'rainbow') {
            var cols = ['#ef4444', '#fbbf24', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];
            waves.push({ x, y, r: 16, alpha: 1, color: '#38bdf8' });
            waves.push({ x, y, r: 30, alpha: 1, color: '#f472b6' });
            waves.push({ x, y, r: 44, alpha: 0.85, color: '#fbbf24' });
            for (var i = 0; i < 38; i++) {
                var ang = Math.random() * Math.PI * 2;
                var spd = 3 + Math.random() * 7;
                particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1.7, color: cols[i % cols.length] });
            }
        } else {
            window._baseMergeExplosion(x, y, color);
            return;
        }

        extraState.mergesTotal++;
        if (comboCount > extraState.maxComboReached) extraState.maxComboReached = comboCount;
        for (var b of balls) { if (b.level > extraState.maxLvlReached) extraState.maxLvlReached = b.level; }
        saveExtra();
        updateBadges();
        addAccountExp(12 + Math.min(28, comboCount * 4));
    };

    window.lastActiveClickTime = Date.now();
    window.addEventListener('pointerdown', () => { window.lastActiveClickTime = Date.now(); });

    window._baseUpdateUpgUI = updateUpgradeUI;
    updateUpgradeUI = function() {
        window._baseUpdateUpgUI();
        var isAfk = (Date.now() - window.lastActiveClickTime) > 25000;
        if (isAfk && state.upgAuto > 0) {
            document.getElementById('income-badge').textContent = '💤 AFK';
        }
    };

    window.mergeShopTab = 'bg';
    window.setMergeShopTab = function(tab) { window.mergeShopTab = tab; playTone(500, 'sine', 0.08); renderShop(); };

    renderShop = function() {
        var list = document.getElementById('shop-list');
        var t1 = currentLang === 'en' ? '🎨 Container' : (currentLang === 'tr' ? '🎨 Arka Plan' : '🎨 Стаканы');
        var t2 = currentLang === 'en' ? '✨ Merge FX'  : (currentLang === 'tr' ? '✨ Efektler'  : '✨ Эффекты');

        var tabs = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">' +
            '<button onclick="setMergeShopTab(\'bg\')" style="padding:8px;border-radius:8px;border:1px solid ' + (window.mergeShopTab === 'bg' ? '#38bdf8' : 'rgba(255,255,255,0.15)') + ';background:' + (window.mergeShopTab === 'bg' ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.06)') + ';color:#fff;font-weight:800;font-size:12px;cursor:pointer;">' + t1 + '</button>' +
            '<button onclick="setMergeShopTab(\'fx\')" style="padding:8px;border-radius:8px;border:1px solid ' + (window.mergeShopTab === 'fx' ? '#38bdf8' : 'rgba(255,255,255,0.15)') + ';background:' + (window.mergeShopTab === 'fx' ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.06)') + ';color:#fff;font-weight:800;font-size:12px;cursor:pointer;">' + t2 + '</button>' +
        '</div>';

        if (window.mergeShopTab === 'bg') {
            list.innerHTML = tabs + THEMES.map(th => {
                var unlocked = state.unlockedThemes.includes(th.id);
                var isActive = state.activeTheme === th.id;
                var title = th.name[currentLang] || th.name.ru;
                var btn = '';
                if (isActive) btn = '<button class="mini-btn equipped">' + t('equipped') + '</button>';
                else if (unlocked) btn = '<button class="mini-btn" onclick="selectTheme(\'' + th.id + '\')">' + t('select') + '</button>';
                else if (th.adOnly) btn = '<button class="mini-btn ad-theme" onclick="unlockThemeAd(\'' + th.id + '\')">' + t('freeAd') + '</button>';
                else btn = '<button class="mini-btn" onclick="buyTheme(\'' + th.id + '\')">$ ' + th.price + '</button>';
                return '<div class="card-item ' + (isActive ? 'active-theme' : '') + '"><div style="font-weight:700;font-size:13px;">' + title + '</div>' + btn + '</div>';
            }).join('');
        } else {
            list.innerHTML = tabs + window.FX_ITEMS.map(fx => {
                var unlocked = state.unlockedFx.includes(fx.id);
                var isActive = state.activeFx === fx.id;
                var title = fx.name[currentLang] || fx.name.ru;
                var btn = '';
                if (isActive) btn = '<button class="mini-btn equipped">' + t('equipped') + '</button>';
                else if (unlocked) btn = '<button class="mini-btn" onclick="selectFx(\'' + fx.id + '\')">' + t('select') + '</button>';
                else if (fx.adOnly) btn = '<button class="mini-btn ad-theme" onclick="unlockFxAd(\'' + fx.id + '\')">' + t('freeAd') + '</button>';
                else btn = '<button class="mini-btn" onclick="buyFx(\'' + fx.id + '\')">$ ' + fx.price + '</button>';
                return '<div class="card-item ' + (isActive ? 'active-theme' : '') + '"><div style="font-weight:700;font-size:13px;">' + title + '</div>' + btn + '</div>';
            }).join('');
        }
    };

    window.selectFx = function(id) { state.activeFx = id; saveProgress(); renderShop(); playTone(520, 'sine', 0.1); };
    window.buyFx = function(id) {
        var fx = window.FX_ITEMS.find(x => x.id === id);
        if (!fx || state.coins < fx.price) return;
        state.coins -= fx.price; state.unlockedFx.push(id);
        selectFx(id); updateUpgradeUI();
    };
    window.unlockFxAd = function(id) {
        showRewarded(() => {
            if (!state.unlockedFx.includes(id)) state.unlockedFx.push(id);
            selectFx(id);
        });
    };
}