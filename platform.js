const SUPABASE_URL = 'https://vnrwplmznprluqgafcke.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZucndwbG16bnBybHVxZ2FmY2tlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2OTgyNjIsImV4cCI6MjExMTI3NDI2Mn0.idFgNFunD4Z0JtchsAvEt1--wltWRLC-o7WbAuv3la0';
const GAME_ID = 'tower_merge';

let cloudRestored = false;
let cloudBestScore = 0;


const _sp = new URLSearchParams(location.search);
window.PlatformSDK = {
    type: 'web',
    vkUserId: _sp.get('vk_user_id') || null,
    okUserId: _sp.get('logged_user_id') || _sp.get('ok_user_id') || null,
    vkPhoto: '',
    lastShareBonusDay: localStorage.getItem('vk_merge_share_day') || ''
};

function getSupabaseHeaders(extraHeaders) {
    return Object.assign({
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json'
    }, extraHeaders || {});
}

function syncLeaderToSupabase() {
    if (!SUPABASE_URL.startsWith('http') || typeof state === 'undefined') return;

    if (PlatformSDK.type === 'vk' && !cloudRestored) return;
    const curBest = Math.max(state.bestScore || 0, typeof score !== 'undefined' ? score : 0);
    if (cloudBestScore > 0 && curBest < cloudBestScore) return;

    if (!PlatformSDK.vkUserId && !PlatformSDK.okUserId) {
        const sp = new URLSearchParams(location.search);
        PlatformSDK.vkUserId = sp.get('vk_user_id') || null;
        PlatformSDK.okUserId = sp.get('logged_user_id') || sp.get('ok_user_id') || null;
    }
    if (PlatformSDK.type === 'vk' && !PlatformSDK.vkUserId && !PlatformSDK.okUserId) return;

    const uid = PlatformSDK.vkUserId ? 'vk_' + PlatformSDK.vkUserId : (PlatformSDK.okUserId ? 'ok_' + PlatformSDK.okUserId : (localStorage.getItem('guest_merge_uid') || (() => {
        const id = 'web_' + Math.random().toString(36).slice(2, 10);
        localStorage.setItem('guest_merge_uid', id);
        return id;
    })()));

    const pName = (typeof extraState !== 'undefined' && extraState.playerName) ? extraState.playerName : 'Строитель';
    const pScore = Math.max(state.bestScore || 0, typeof score !== 'undefined' ? score : 0);
    const pRank = (typeof extraState !== 'undefined' && extraState.accountLvl) ? extraState.accountLvl : 1;
    const pCoins = Math.floor(state.coins || 0);

    const fullSave = JSON.stringify({
        state: state,
        extraState: typeof extraState !== 'undefined' ? extraState : {}
    });

    fetch(SUPABASE_URL + '/rest/v1/leaders?on_conflict=game_id,user_id', {
        method: 'POST',
        headers: getSupabaseHeaders({ 'Prefer': 'resolution=merge-duplicates' }),
        body: JSON.stringify({
            game_id: GAME_ID, user_id: uid, name: pName, photo: PlatformSDK.vkPhoto || '',
            score: Math.floor(pScore), rank: Math.floor(pRank), coins: pCoins,
            save_data: fullSave, updated_at: new Date().toISOString()
        })
    }).catch(() => {});
}

function restoreProgressFromSupabase() {
    const sp = new URLSearchParams(location.search);
    const vkId = PlatformSDK.vkUserId || sp.get('vk_user_id');
    const okId = PlatformSDK.okUserId || sp.get('logged_user_id') || sp.get('ok_user_id');
    const cloudUid = vkId ? 'vk_' + vkId : (okId ? 'ok_' + okId : null);
    if (!cloudUid || typeof state === 'undefined') return;

    fetch(SUPABASE_URL + '/rest/v1/leaders?game_id=eq.' + GAME_ID + '&user_id=eq.' + cloudUid + '&limit=1', {
        headers: getSupabaseHeaders()
    })
    .then(r => r.json())
    .then(rows => {
        cloudRestored = true;
        if (!Array.isArray(rows) || rows.length === 0) return;
        const [row] = rows;
        cloudBestScore = Math.max(cloudBestScore, row.score || 0);
        let changed = false;

        if (row.save_data) {
            try {
                const parsed = JSON.parse(row.save_data);
                if (parsed.state) {
                    if ((parsed.state.bestScore || 0) > (state.bestScore || 0)) {
                        state.bestScore = parsed.state.bestScore;
                        changed = true;
                    }
                    if ((parsed.state.coins || 0) > (state.coins || 0) && (parsed.state.bestScore || 0) >= (state.bestScore || 0)) {
                        state.coins = parsed.state.coins;
                        changed = true;
                    }
                    state.upgMult = Math.max(state.upgMult || 1, parsed.state.upgMult || 1);
                    state.upgStart = Math.max(state.upgStart || 1, parsed.state.upgStart || 1);
                    state.upgAuto = Math.max(state.upgAuto || 0, parsed.state.upgAuto || 0);
                }
                if (parsed.extraState && typeof extraState !== 'undefined') {
                    if ((parsed.extraState.accountLvl || 1) > (extraState.accountLvl || 1)) {
                        Object.assign(extraState, parsed.extraState);
                        changed = true;
                    }
                }
            } catch (e) {}
        }

        if ((row.score || 0) > (state.bestScore || 0)) { state.bestScore = row.score; changed = true; }
        if (typeof extraState !== 'undefined' && (row.rank || 1) > (extraState.accountLvl || 1)) { extraState.accountLvl = row.rank; changed = true; }

        if (changed) {
            if (typeof saveProgress === 'function') saveProgress();
            if (typeof saveExtra === 'function') saveExtra();
            if (typeof applyTheme === 'function') applyTheme(state.activeTheme);
            if (typeof updateUpgradeUI === 'function') updateUpgradeUI();
            if (typeof updateExpUI === 'function') updateExpUI();
            if (typeof updateBadges === 'function') updateBadges();
        }
    })
    .catch(() => { cloudRestored = true; });
}
async function openGlobalMergeLeaderboard(sortBy = 'score') {
    if (typeof closeModals === 'function') closeModals();
    const modal = document.getElementById('lb-modal');
    const listEl = document.getElementById('lb-list');
    if (!modal || !listEl) return;

    modal.style.display = 'flex';
    const oldTabs = document.getElementById('lb-tabs-bar');
    if (oldTabs) oldTabs.remove();
    listEl.innerHTML = '';

    const tabsRow = document.createElement('div');
    tabsRow.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;';
    [{ key: 'score', label: '🏆 Очки' }, { key: 'coins', label: '💰 Баланс' }, { key: 'rank', label: '⭐ Уровень' }].forEach(t => {
        const b = document.createElement('button');
        const active = sortBy === t.key;
        b.style.cssText = 'padding:8px 4px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;background:' +
            (active ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.06)') + ';border:1px solid ' +
            (active ? '#38bdf8' : 'rgba(255,255,255,0.14)') + ';color:' + (active ? '#fff' : '#cbd5e1') + ';';
        b.textContent = t.label;
        b.onclick = () => openGlobalMergeLeaderboard(t.key);
        tabsRow.appendChild(b);
    });
    listEl.appendChild(tabsRow);

    const rowsBox = document.createElement('div');
    listEl.appendChild(rowsBox);

    const myUid = PlatformSDK.vkUserId ? 'vk_' + PlatformSDK.vkUserId : (PlatformSDK.okUserId ? 'ok_' + PlatformSDK.okUserId : localStorage.getItem('guest_merge_uid'));
    const cacheKey = 'merge_lb_cache_' + sortBy;

    const renderRows = (rows) => {
        if (!Array.isArray(rows) || rows.length === 0) {
            rowsBox.innerHTML = '<div style="padding:16px;text-align:center;color:#94a3b8;font-size:13px;">Пока нет записей. Сыграй партию!</div>';
            return;
        }
        rowsBox.innerHTML = rows.map((r, idx) => {
            const isMe = r.user_id === myUid;
            const medal = idx === 0 ? '🥇' : (idx === 1 ? '🥈' : (idx === 2 ? '🥉' : '#' + (idx + 1)));
            const avatar = r.photo ? `<img src="${r.photo}" style="width:26px;height:26px;border-radius:50%;object-fit:cover;">` : '';
            const val = sortBy === 'rank' ? '⭐ Ур. ' + r.rank : (sortBy === 'coins' ? '$' + Number(r.coins).toLocaleString('ru-RU') : Number(r.score).toLocaleString('ru-RU'));
            return `<div class="card-item ${isMe ? 'active-theme' : ''}" style="margin-bottom:6px;">
                <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                    <span style="font-weight:900;min-width:26px;color:#fbbf24;">${medal}</span>
                    ${avatar}
                    <span style="font-weight:700;font-size:13px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px;">${(r.name || 'Строитель') + (isMe ? ' (Вы)' : '')}</span>
                </div>
                <strong style="font-size:13px;color:#38bdf8;white-space:nowrap;">${val}</strong>
            </div>`;
        }).join('');
    };

    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
        if (cached && cached.length > 0) renderRows(cached);
        else rowsBox.innerHTML = '<div style="padding:16px;text-align:center;color:#94a3b8;font-size:13px;">⏳ Загрузка рейтинга...</div>';
    } catch (e) {}

    try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 6000);
        const url = `${SUPABASE_URL}/rest/v1/leaders?game_id=eq.${GAME_ID}&select=user_id,name,photo,score,rank,coins&order=${sortBy}.desc&limit=50`;
        const res = await fetch(url, { headers: getSupabaseHeaders(), signal: ctrl.signal });
        clearTimeout(timer);
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0) {
            localStorage.setItem(cacheKey, JSON.stringify(rows));
            renderRows(rows);
        }
    } catch (e) {
        if (!rowsBox.querySelector('.card-item')) {
            rowsBox.innerHTML = '<div style="padding:16px;text-align:center;color:#94a3b8;font-size:13px;">⚠️ Нет связи с сервером. Попробуйте ещё раз</div>';
        }
    }
}

function shareGameWithFriends() {
    const sp = new URLSearchParams(location.search);
    const isOk = Boolean(PlatformSDK.okUserId || sp.get('logged_user_id') || (document.referrer && document.referrer.includes('ok.ru')));
    const appId = sp.get('vk_app_id') || '';
    const appUrl = isOk
        ? (appId ? 'https://ok.ru' + '/game/' + appId : 'https://ok.ru')
        : (appId ? 'https://vk.com' + '/app' + appId : 'https://vk.com');
    if (typeof vkBridge !== 'undefined') {
        vkBridge.send('VKWebAppShare', { link: appUrl }).catch(() => {});
    }
}



(function initUniversalPlatform() {
    const isVk = location.search.includes('vk_') || location.hash.includes('vk_') || location.search.includes('logged_user_id') || (document.referrer && (document.referrer.includes('vk.') || document.referrer.includes('ok.ru')));
    if (isVk) {
        PlatformSDK.type = 'vk';
        restoreProgressFromSupabase();

        setTimeout(restoreProgressFromSupabase, 350);
        setTimeout(() => {
            fetch(`${SUPABASE_URL}/rest/v1/leaders?game_id=eq.${GAME_ID}&select=user_id,name,photo,score,rank,coins&order=score.desc&limit=50`, {
                headers: getSupabaseHeaders()
            })
            .then(r => r.json())
            .then(rows => {
                if (Array.isArray(rows) && rows.length > 0) {
                    localStorage.setItem('merge_lb_cache_score', JSON.stringify(rows));
                }
            })
            .catch(() => {});
        }, 800);
        const hookVk = () => {
            if (typeof vkBridge === 'undefined' || PlatformSDK.vkHooked) return;
            PlatformSDK.vkHooked = true;
            vkBridge.send('VKWebAppInit').catch(() => {});
            vkBridge.subscribe(e => {
                if (!e || !e.detail) return;
                if (e.detail.type === 'VKWebAppViewHide') {
                    isPaused = true;
                    if (typeof audioCtx !== 'undefined' && audioCtx) audioCtx.suspend().catch(() => {});
                }
                if (e.detail.type === 'VKWebAppViewRestore') {
                    isPaused = false;
                    if (typeof audioCtx !== 'undefined' && audioCtx && typeof soundEnabled !== 'undefined' && soundEnabled) {
                        audioCtx.resume().catch(() => {});
                    }
                }
            });
            vkBridge.send('VKWebAppGetUserInfo').then(u => {
                PlatformSDK.vkUserId = u.id;
                PlatformSDK.vkPhoto = u.photo_100 || u.photo_50 || '';
                localStorage.removeItem('guest_merge_uid');
                if (u.first_name && typeof extraState !== 'undefined' && (!extraState.playerName || extraState.playerName === 'Строитель')) {
                    extraState.playerName = (u.first_name + ' ' + (u.last_name || '')).trim().slice(0, 16);
                    if (typeof saveExtra === 'function') saveExtra();
                }
                restoreProgressFromSupabase();
                syncLeaderToSupabase();
            }).catch(() => {});

            window.showInterstitial = (cb) => {
                isPaused = true;
                vkBridge.send('VKWebAppShowNativeAds', { ad_format: 'interstitial' }).finally(() => { isPaused = false; if (cb) cb(); });
            };
            window.showRewarded = (onReward) => {
                isPaused = true;
                vkBridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' })
                    .then(r => { isPaused = false; if (r && r.result && typeof onReward === 'function') onReward(); })
                    .catch(() => { isPaused = false; });
            };
        };
        hookVk();
        let t = 0;
        const iv = setInterval(() => { hookVk(); if (PlatformSDK.vkHooked || ++t > 20) clearInterval(iv); }, 200);
    }

    window.addEventListener('load', () => {
        const origSave = window.saveProgress;
        window.saveProgress = function() {
            if (typeof origSave === 'function') origSave();
            syncLeaderToSupabase();
        };

        window.openLeaderboard = () => {
            syncLeaderToSupabase();
            openGlobalMergeLeaderboard('score');
        };

        if (PlatformSDK.type === 'vk') {
            const topBar = document.querySelector('.top-bar');
            const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
            if (topBar && !isMobile && !document.getElementById('fullscreen-btn')) {
                const fsBtn = document.createElement('button');
                fsBtn.className = 'icon-btn';
                fsBtn.id = 'fullscreen-btn';
                fsBtn.title = 'На весь экран';
                fsBtn.textContent = '⛶';
                let savedW = 430, savedH = 660;
                const applyFsStyle = () => {
                    const wrap = document.getElementById('game-wrapper');
                    if (document.fullscreenElement && wrap) {
                        wrap.style.setProperty('width', savedW + 'px', 'important');
                        wrap.style.setProperty('height', savedH + 'px', 'important');
                        wrap.style.setProperty('max-height', savedH + 'px', 'important');
                        wrap.style.setProperty('min-height', savedH + 'px', 'important');
                        wrap.style.flexShrink = '0';
                        const scale = Math.min((window.innerWidth - 16) / savedW, (window.innerHeight - 16) / savedH);
                        wrap.style.transform = `scale(${scale.toFixed(3)})`;
                        wrap.style.transformOrigin = 'center center';
                        if (typeof resizeCanvas === 'function') resizeCanvas();
                        fsBtn.textContent = '🗗';
                    } else if (wrap) {
                        wrap.style.removeProperty('width');
                        wrap.style.removeProperty('height');
                        wrap.style.removeProperty('max-height');
                        wrap.style.removeProperty('min-height');
                        wrap.style.flexShrink = '';
                        wrap.style.transform = '';
                        wrap.style.transformOrigin = '';
                        if (typeof resizeCanvas === 'function') resizeCanvas();
                        fsBtn.textContent = '⛶';
                    }
                };

                window.addEventListener('resize', applyFsStyle);
                fsBtn.onclick = () => {
                    const wrap = document.getElementById('game-wrapper');
                    if (!document.fullscreenElement) {
                        if (wrap) { savedW = wrap.offsetWidth; savedH = wrap.offsetHeight; }
                        document.documentElement.requestFullscreen().catch(() => {});
                    } else {
                        document.exitFullscreen().catch(() => {});
                    }
                };
                document.addEventListener('fullscreenchange', applyFsStyle);
                topBar.appendChild(fsBtn);

            }

            if (topBar && !document.getElementById('more-games-btn')) {
                fetch(`${SUPABASE_URL}/rest/v1/games_catalog?active=eq.true&game_id=neq.${GAME_ID}&order=sort_order.asc`, {
                    headers: getSupabaseHeaders()
                })
                .then(r => r.json())
                .then(games => {
                    const isOk = Boolean(PlatformSDK.okUserId);
                    const list = Array.isArray(games) ? games.filter(g => {
                        const url = isOk ? g.ok_url : g.vk_url;
                        return url && (url.includes('vk.com' + '/app') || url.includes('ok.ru' + '/game/'));

                    }) : [];
                    if (list.length === 0) return;

                    const mgBtn = document.createElement('button');
                    mgBtn.className = 'icon-btn';
                    mgBtn.id = 'more-games-btn';
                    mgBtn.title = 'Другие игры';
                    mgBtn.textContent = '🎮';
                    mgBtn.onclick = () => {
                        if (typeof closeModals === 'function') closeModals();
                        let m = document.getElementById('more-games-modal');
                        if (!m) {
                            m = document.createElement('div');
                            m.id = 'more-games-modal';
                            m.className = 'modal';
                            document.getElementById('game-wrapper').appendChild(m);
                        }
                        m.innerHTML = `<h2>🎮 Наши игры</h2>
                            <div class="modal-list">${list.map(g => {
                                const targetUrl = isOk ? g.ok_url : g.vk_url;
                                return `<div class="card-item" style="gap:10px;">
                                    <div style="display:flex;align-items:center;gap:10px;text-align:left;">
                                        ${g.icon_url ? `<img src="${g.icon_url}" style="width:42px;height:42px;border-radius:10px;object-fit:cover;">` : ''}
                                        <div>
                                            <div style="font-weight:800;font-size:13px;color:#fff;">${g.title}</div>
                                            <div style="font-size:11px;color:#94a3b8;">${g.subtitle || ''}</div>
                                        </div>
                                    </div>
                                    <button class="mini-btn equipped" onclick="window.open('${targetUrl}', '_blank')">Играть</button>
                                </div>`;
                            }).join('')}
                            </div>
                            <button class="action-btn btn-gray modal-btn-sm" onclick="document.getElementById('more-games-modal').style.display='none'">Закрыть</button>`;
                        m.style.display = 'flex';
                    };
                    topBar.appendChild(mgBtn);
                }).catch(() => {});
            }

            const overModal = document.getElementById('game-over-modal');
            if (overModal && !document.getElementById('vk-share-modal-btn')) {
                const btn = document.createElement('button');
                btn.id = 'vk-share-modal-btn';
                btn.className = 'action-btn modal-btn';
                btn.style.cssText = 'background:linear-gradient(135deg,#2563eb,#7c3aed);';
                btn.textContent = '👥 Поделиться рекордом';
                btn.onclick = () => shareGameWithFriends();
                const lastBtn = overModal.querySelector('button:last-of-type');
                if (lastBtn) overModal.insertBefore(btn, lastBtn); else overModal.appendChild(btn);
            }
        }
    });
})();


