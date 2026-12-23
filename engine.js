// ==================================================================================
// [기능 영역 D] CORE GAME LOGIC, STATE MACHINE & AUDIO SYNTHESIZER (engine.js)
// - 담당 범위: 실시간 업데이트 루프(update/draw), Web Audio 신디사이저, 멀티 계정 세이브/로드, 상점 거래 및 강화 연산
// - 특징: 60% 리니지식 주문서 강화 연산, 패배 시 골드 절반/10% 템 손실 패널티, 포탈 순간이동 상태 제어
// - 수정 시 선순위 검증 규칙:
//   1. 캐릭터 물리 이동 불가 현상, 캔버스 비율 클릭 타겟 빗나감(클릭 오프셋) 우선 검증
//   2. 효과음 합성 연산 시 Web Audio 서스펜드 락 해제 및 아이템 강화/포션 인벤토리 상태 변경 우선 검증
// ==================================================================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
    canvas.width = 800;
    canvas.height = 450;
}
resizeCanvas();

const AudioContextClass = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function getAudioContext() {
    if (!audioCtx) {
        audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    return audioCtx;
}

function playSound(type) {
    try {
        const actx = getAudioContext();
        const now = actx.currentTime;

        if (type === 'hit') {
            const osc = actx.createOscillator();
            const gain = actx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(360, now);
            osc.frequency.exponentialRampToValueAtTime(70, now + 0.14);
            gain.gain.setValueAtTime(0.35, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
            osc.connect(gain);
            gain.connect(actx.destination);
            osc.start(now);
            osc.stop(now + 0.14);

            const bufferSize = actx.sampleRate * 0.08;
            const buffer = actx.createBuffer(1, bufferSize, actx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            const noise = actx.createBufferSource();
            noise.buffer = buffer;
            const noiseGain = actx.createGain();
            noiseGain.gain.setValueAtTime(0.25, now);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
            noise.connect(noiseGain);
            noiseGain.connect(actx.destination);
            noise.start(now);
        } else if (type === 'skill') {
            const osc = actx.createOscillator();
            const gain = actx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(140, now);
            osc.frequency.exponentialRampToValueAtTime(650, now + 0.15);
            osc.frequency.exponentialRampToValueAtTime(80, now + 0.32);
            gain.gain.setValueAtTime(0.4, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.32);
            osc.connect(gain);
            gain.connect(actx.destination);
            osc.start(now);
            osc.stop(now + 0.32);
        } else if (type === 'chest') {
            const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
            notes.forEach((freq, i) => {
                const osc = actx.createOscillator();
                const gain = actx.createGain();
                const start = now + i * 0.07;
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, start);
                gain.gain.setValueAtTime(0.28, start);
                gain.gain.exponentialRampToValueAtTime(0.01, start + 0.3);
                osc.connect(gain);
                gain.connect(actx.destination);
                osc.start(start);
                osc.stop(start + 0.3);
            });
        } else if (type === 'heal') {
            const notes = [440, 554.37, 659.25, 880];
            notes.forEach((freq, i) => {
                const osc = actx.createOscillator();
                const gain = actx.createGain();
                const start = now + i * 0.1;
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, start);
                gain.gain.setValueAtTime(0.25, start);
                gain.gain.exponentialRampToValueAtTime(0.01, start + 0.35);
                osc.connect(gain);
                gain.connect(actx.destination);
                osc.start(start);
                osc.stop(start + 0.35);
            });
        } else if (type === 'victory') {
            const notes = [523.25, 783.99, 1046.50];
            notes.forEach((freq, i) => {
                const osc = actx.createOscillator();
                const gain = actx.createGain();
                const start = now + i * 0.12;
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, start);
                gain.gain.setValueAtTime(0.3, start);
                gain.gain.exponentialRampToValueAtTime(0.01, start + 0.4);
                osc.connect(gain);
                gain.connect(actx.destination);
                osc.start(start);
                osc.stop(start + 0.4);
            });
        } else if (type === 'defeat') {
            const notes = [400, 350, 300, 220];
            notes.forEach((freq, i) => {
                const osc = actx.createOscillator();
                const gain = actx.createGain();
                const start = now + i * 0.18;
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(freq, start);
                gain.gain.setValueAtTime(0.3, start);
                gain.gain.exponentialRampToValueAtTime(0.01, start + 0.25);
                osc.connect(gain);
                gain.connect(actx.destination);
                osc.start(start);
                osc.stop(start + 0.25);
            });
        }
    } catch(e) {}
}

const player = {
    name: "용사",
    x: 400,
    y: 225,
    targetX: 400,
    targetY: 225,
    speed: 3.5,
    facing: 'right',
    isMoving: false,
    animTimer: 0,
    level: 1,
    hp: 100,
    maxHp: 100,
    mp: 30,
    maxMp: 30,
    baseAtk: 15,
    baseDef: 2,
    gold: 50,
    exp: 0,
    maxExp: 30,
    hasDefeatedBoss: false
};

let currentUsername = "";

function getPlayerAtk() {
    let eqAtk = 0;
    for (let slot in equipment) {
        if (equipment[slot] && equipment[slot].stats && equipment[slot].stats.atk) {
            eqAtk += equipment[slot].stats.atk;
        }
    }
    return player.baseAtk + eqAtk;
}

function getPlayerDef() {
    let eqDef = 0;
    for (let slot in equipment) {
        if (equipment[slot] && equipment[slot].stats && equipment[slot].stats.def) {
            eqDef += equipment[slot].stats.def;
        }
    }
    return player.baseDef + eqDef;
}

function getPlayerMaxHp() {
    let eqHp = 0;
    for (let slot in equipment) {
        if (equipment[slot] && equipment[slot].stats && equipment[slot].stats.hp) {
            eqHp += equipment[slot].stats.hp;
        }
    }
    return 100 + ((player.level - 1) * 25) + eqHp;
}

let currentLocation = "마을";
let gameState = "explore";
let currentMonster = null;
let isFlipping = false;
let flipAngle = 0;
let battleInProgress = false;
let dungeonFloor = 1;
let lastStairsUsed = null;
let pendingBuildingEntry = null;
let activePortal = null;
let linkedPortalPair = null; // 1회용 양방향 타운포탈 쌍 { town: {x,y}, dungeon: {floor,x,y} }
let pendingStairAction = null; // 'up' | 'down' | null (클릭한 계단만 이동 허용)
const TOWN_ZOOM = 0.5;
const TOWN_OFFSET_X = 200; // (800 - 800 * 0.5) / 2
const TOWN_OFFSET_Y = 112.5; // (450 - 450 * 0.5) / 2

let equipment = {
    head: null,
    chest: null,
    legs: null,
    boots: null,
    leftHand: null,
    rightHand: null,
    necklace: null,
    leftRing: null,
    rightRing: null
};

let inventory = new Array(12).fill(null);
inventory[0] = { id: 'tp_scroll', name: '타운포탈 주문서', type: 'scroll', count: 2, maxStack: 20, icon: '📜' };

let selectedScrollIndex = -1;

const shopCatalog = [
    { id: 'sh_wood_sword', name: '나무검', type: 'rightHand', stats: { atk: 4 }, cost: 20, icon: '⚔️' },
    { id: 'sh_copper_sword', name: '구리검', type: 'rightHand', stats: { atk: 8 }, cost: 60, icon: '⚔️' },
    { id: 'sh_iron_sword', name: '철검', type: 'rightHand', stats: { atk: 15 }, cost: 150, icon: '⚔️' },
    { id: 'sh_wood_shield', name: '나무방패', type: 'leftHand', stats: { def: 2 }, cost: 25, icon: '🛡️' },
    { id: 'sh_wood_helm', name: '나무투구', type: 'head', stats: { def: 2 }, cost: 25, icon: '🧢' },
    { id: 'sh_enhance_scroll', name: '60% 강화 주문서', type: 'scroll', cost: 40, maxStack: 20, icon: '📜' },
    { id: 'tp_scroll', name: '타운포탈 주문서', type: 'scroll', cost: 10, maxStack: 20, icon: '📜' },
    { id: 'sh_red_potion', name: '빨간 물약', type: 'potion', cost: 10, maxStack: 40, icon: '🧪', heals: 40 }
];

function log(msg) {
    const logBox = document.getElementById("log");
    if (!logBox) return;
    const entry = document.createElement("div");
    entry.className = "log-entry";
    entry.innerHTML = msg;
    logBox.appendChild(entry);
    logBox.scrollTop = logBox.scrollHeight;
}

function updateUI() {
    let nameEl = document.getElementById("player-name-display");
    if (nameEl) nameEl.innerText = player.name;

    document.getElementById("player-level").innerText = player.level;
    document.getElementById("player-hp").innerText = `${player.hp}/${getPlayerMaxHp()}`;
    document.getElementById("player-mp").innerText = `${player.mp}/${player.maxMp}`;
    document.getElementById("player-atk").innerText = getPlayerAtk();
    document.getElementById("player-def").innerText = getPlayerDef();
    document.getElementById("player-gold").innerText = player.gold;
    document.getElementById("current-location").innerText = currentLocation;

    let infoNameEl = document.getElementById("info-name");
    if (infoNameEl) infoNameEl.innerText = player.name;
    document.getElementById("info-lvl").innerText = player.level;
    document.getElementById("info-exp").innerText = player.exp;
    document.getElementById("info-maxexp").innerText = player.maxExp;
    document.getElementById("info-atk").innerText = getPlayerAtk();
    document.getElementById("info-def").innerText = getPlayerDef();
    document.getElementById("info-gold").innerText = player.gold;
    document.getElementById("info-hp").innerText = `${player.hp}/${getPlayerMaxHp()}`;
}

function getAllAccounts() {
    try {
        let raw = localStorage.getItem('cookie_rpg_accounts_v2');
        return raw ? JSON.parse(raw) : {};
    } catch(e) {
        return {};
    }
}

function saveAllAccounts(accounts) {
    try {
        localStorage.setItem('cookie_rpg_accounts_v2', JSON.stringify(accounts));
    } catch(e) {}
}

function saveGame() {
    if (!currentUsername) return;
    const accounts = getAllAccounts();
    if (!accounts[currentUsername]) return;

    accounts[currentUsername].data = {
        name: player.name,
        level: player.level,
        hp: player.hp,
        mp: player.mp,
        baseAtk: player.baseAtk,
        baseDef: player.baseDef,
        gold: player.gold,
        exp: player.exp,
        maxExp: player.maxExp,
        equipment: equipment,
        inventory: inventory,
        dungeonFloor: dungeonFloor,
        hasDefeatedBoss: player.hasDefeatedBoss
    };
    saveAllAccounts(accounts);
    log(`💾 <b>${player.name}</b> 계정의 데이터가 안전하게 저장되었습니다!`);
}

function loadUserAccount(username) {
    const accounts = getAllAccounts();
    if (!accounts[username]) return;

    currentUsername = username;
    const d = accounts[username].data;
    player.name = d.name || username;
    player.level = d.level || 1;
    player.hp = d.hp || 100;
    player.mp = d.mp || 30;
    player.baseAtk = d.baseAtk || 15;
    player.baseDef = d.baseDef || 2;
    player.gold = d.gold || 50;
    player.exp = d.exp || 0;
    player.maxExp = d.maxExp || 30;
    player.hasDefeatedBoss = d.hasDefeatedBoss || false;
    
    if (d.equipment) equipment = d.equipment;
    if (d.inventory) inventory = d.inventory;
    if (d.dungeonFloor) dungeonFloor = d.dungeonFloor;

    currentLocation = "마을";
    gameState = "explore";
    player.x = 400;
    player.y = 225;
    player.targetX = 400;
    player.targetY = 225;
    player.isMoving = false;

    refreshTownNPCs();
    updateInventoryUI();
    updateUI();
    log(`✨ <b>${player.name}</b>님, 환영합니다! 모험을 시작하세요.`);
}

function handleLoginSubmit() {
    const usernameInput = document.getElementById("loginUsername").value.trim();
    const passwordInput = document.getElementById("loginPassword").value.trim();
    const errorEl = document.getElementById("loginErrorMsg");

    if (!usernameInput || !passwordInput) {
        errorEl.innerText = "이름과 암호를 모두 입력해주세요.";
        return;
    }

    const accounts = getAllAccounts();
    if (accounts[usernameInput]) {
        if (accounts[usernameInput].password === passwordInput) {
            document.getElementById("loginModal").style.display = "none";
            loadUserAccount(usernameInput);
        } else {
            errorEl.innerText = "❌ 암호가 일치하지 않습니다!";
        }
    } else {
        accounts[usernameInput] = {
            password: passwordInput,
            data: {
                name: usernameInput,
                level: 1,
                hp: 100,
                mp: 30,
                baseAtk: 15,
                baseDef: 2,
                gold: 50,
                exp: 0,
                maxExp: 30,
                equipment: { head:null, chest:null, legs:null, boots:null, leftHand:null, rightHand:null, necklace:null, leftRing:null, rightRing:null },
                inventory: [{ id: 'tp_scroll', name: '타운포탈 주문서', type: 'scroll', count: 2, maxStack: 20, icon: '📜' }, null, null, null, null, null, null, null, null, null, null, null],
                dungeonFloor: 1,
                hasDefeatedBoss: false
            }
        };
        saveAllAccounts(accounts);
        document.getElementById("loginModal").style.display = "none";
        loadUserAccount(usernameInput);
        log(`🎉 <b>${usernameInput}</b>님의 신규 계정이 생성되었습니다!`);
    }
}

function logoutUser() {
    saveGame();
    currentUsername = "";
    document.getElementById("loginUsername").value = "";
    document.getElementById("loginPassword").value = "";
    document.getElementById("loginErrorMsg").innerText = "";
    document.getElementById("loginModal").style.display = "flex";
}

function openNameModal() {
    let input = document.getElementById("charNameInput");
    if (input) input.value = player.name;
    document.getElementById("nameModal").style.display = "flex";
}

function closeNameModal() {
    document.getElementById("nameModal").style.display = "none";
}

function confirmNameChange() {
    let input = document.getElementById("charNameInput");
    if (input && input.value.trim().length > 0) {
        player.name = input.value.trim();
        log(`✨ 캐릭터 이름이 <b>${player.name}</b>(으)로 변경되었습니다!`);
        updateUI();
        saveGame();
    }
    closeNameModal();
}

// =========================================================================
// 디아블로식 등급(일반~전설) & 접두사/접미사 아이템 생성 시스템
// =========================================================================
const ITEM_RARITIES = {
    normal:    { key: 'normal',    name: '일반', color: '#d6d3d1', mult: 1.00, affixMode: 'none' },
    magic:     { key: 'magic',     name: '매직', color: '#60a5fa', mult: 1.25, affixMode: 'one'  },
    rare:      { key: 'rare',      name: '레어', color: '#facc15', mult: 1.55, affixMode: 'both' },
    hero:      { key: 'hero',      name: '영웅', color: '#c084fc', mult: 1.90, affixMode: 'both' },
    legendary: { key: 'legendary', name: '전설', color: '#fb923c', mult: 2.35, affixMode: 'both' }
};

const SLOT_LABELS = {
    head: '머리 (투구)',
    chest: '가슴 (갑옷)',
    legs: '다리 (각반)',
    boots: '신발 (장화)',
    leftHand: '왼손 (방패)',
    rightHand: '오른손 (무기)',
    necklace: '목걸이',
    leftRing: '왼손 반지',
    rightRing: '오른손 반지',
    scroll: '주문서',
    potion: '소비 물약'
};

const BASE_EQUIP_TEMPLATES = [
    { baseName: '나무검', type: 'rightHand', stats: { atk: 4 }, icon: '⚔️', minFloor: 1 },
    { baseName: '구리검', type: 'rightHand', stats: { atk: 7 }, icon: '⚔️', minFloor: 1 },
    { baseName: '철검', type: 'rightHand', stats: { atk: 12 }, icon: '🗡️', minFloor: 2 },
    { baseName: '기사 대검', type: 'rightHand', stats: { atk: 18 }, icon: '🗡️', minFloor: 4 },
    { baseName: '나무방패', type: 'leftHand', stats: { def: 2 }, icon: '🛡️', minFloor: 1 },
    { baseName: '철방패', type: 'leftHand', stats: { def: 4 }, icon: '🛡️', minFloor: 2 },
    { baseName: '성기사 방패', type: 'leftHand', stats: { def: 7, hp: 15 }, icon: '🛡️', minFloor: 4 },
    { baseName: '나무투구', type: 'head', stats: { def: 2 }, icon: '🧢', minFloor: 1 },
    { baseName: '철투구', type: 'head', stats: { def: 4 }, icon: '⛑️', minFloor: 2 },
    { baseName: '기사 투구', type: 'head', stats: { def: 6, hp: 10 }, icon: '🪖', minFloor: 4 },
    { baseName: '가죽갑옷', type: 'chest', stats: { def: 3, hp: 10 }, icon: '🎽', minFloor: 1 },
    { baseName: '사슬갑옷', type: 'chest', stats: { def: 5, hp: 20 }, icon: '🥋', minFloor: 2 },
    { baseName: '판금갑옷', type: 'chest', stats: { def: 9, hp: 35 }, icon: '🛡️', minFloor: 4 },
    { baseName: '가죽각반', type: 'legs', stats: { def: 2 }, icon: '👖', minFloor: 1 },
    { baseName: '철각반', type: 'legs', stats: { def: 4, hp: 12 }, icon: '👖', minFloor: 3 },
    { baseName: '가죽장화', type: 'boots', stats: { def: 1, hp: 8 }, icon: '👢', minFloor: 1 },
    { baseName: '철장화', type: 'boots', stats: { def: 3, hp: 15 }, icon: '👢', minFloor: 3 },
    { baseName: '구리목걸이', type: 'necklace', stats: { hp: 15 }, icon: '📿', minFloor: 1 },
    { baseName: '은목걸이', type: 'necklace', stats: { hp: 28, atk: 2 }, icon: '📿', minFloor: 3 },
    { baseName: '구리반지', type: 'leftRing', stats: { atk: 2 }, icon: '💍', minFloor: 1 },
    { baseName: '루비반지', type: 'rightRing', stats: { atk: 4, hp: 10 }, icon: '💍', minFloor: 3 }
];

const ITEM_PREFIXES = [
    { name: '날카로운', stats: { atk: 3 } },
    { name: '강력한',   stats: { atk: 5 } },
    { name: '불타는',   stats: { atk: 6 } },
    { name: '단단한',   stats: { def: 2 } },
    { name: '튼튼한',   stats: { hp: 18 } },
    { name: '성스러운', stats: { def: 2, hp: 20 } },
    { name: '용사의',   stats: { atk: 3, def: 2 } },
    { name: '달콤한',   stats: { hp: 25 } }
];

const ITEM_SUFFIXES = [
    { name: '힘의',   stats: { atk: 3 } },
    { name: '광폭의', stats: { atk: 5 } },
    { name: '수호의', stats: { def: 2 } },
    { name: '철벽의', stats: { def: 4 } },
    { name: '생명의', stats: { hp: 22 } },
    { name: '거인의', stats: { hp: 25, atk: 2 } },
    { name: '가호의', stats: { def: 2, hp: 18 } }
];

function getItemRarityMeta(item) {
    if (!item || !item.rarity || !ITEM_RARITIES[item.rarity]) {
        return ITEM_RARITIES.normal;
    }
    return ITEM_RARITIES[item.rarity];
}

function rollItemRarity(floor = 1) {
    const r = Math.random() * 100;
    const bonus = Math.min(20, (floor - 1) * 2.5);
    if (r < 2 + bonus * 0.25) return ITEM_RARITIES.legendary;
    if (r < 8 + bonus * 0.55) return ITEM_RARITIES.hero;
    if (r < 22 + bonus * 0.9) return ITEM_RARITIES.rare;
    if (r < 54 + bonus * 0.6) return ITEM_RARITIES.magic;
    return ITEM_RARITIES.normal;
}

function generateDiabloItem(floor = 1, forcedRarityKey = null) {
    const rarity = forcedRarityKey && ITEM_RARITIES[forcedRarityKey]
        ? ITEM_RARITIES[forcedRarityKey]
        : rollItemRarity(floor);

    const eligible = BASE_EQUIP_TEMPLATES.filter(t => t.minFloor <= Math.max(1, floor));
    const base = eligible[Math.floor(Math.random() * eligible.length)];

    let prefix = null;
    let suffix = null;
    if (rarity.affixMode === 'one') {
        if (Math.random() < 0.5) {
            prefix = ITEM_PREFIXES[Math.floor(Math.random() * ITEM_PREFIXES.length)];
        } else {
            suffix = ITEM_SUFFIXES[Math.floor(Math.random() * ITEM_SUFFIXES.length)];
        }
    } else if (rarity.affixMode === 'both') {
        prefix = ITEM_PREFIXES[Math.floor(Math.random() * ITEM_PREFIXES.length)];
        suffix = ITEM_SUFFIXES[Math.floor(Math.random() * ITEM_SUFFIXES.length)];
    }

    const stats = {};
    const addStats = (src, mult) => {
        if (!src) return;
        for (const key in src) {
            stats[key] = (stats[key] || 0) + Math.max(1, Math.round(src[key] * mult));
        }
    };

    addStats(base.stats, rarity.mult);
    if (prefix) addStats(prefix.stats, rarity.mult * 0.8);
    if (suffix) addStats(suffix.stats, rarity.mult * 0.8);

    const nameParts = [];
    if (prefix) nameParts.push(prefix.name);
    if (suffix) nameParts.push(suffix.name);
    nameParts.push(base.baseName);

    return {
        id: `eq_${rarity.key}_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
        name: nameParts.join(' '),
        baseName: base.baseName,
        prefixName: prefix ? prefix.name : null,
        suffixName: suffix ? suffix.name : null,
        rarity: rarity.key,
        rarityName: rarity.name,
        type: base.type,
        stats,
        icon: base.icon,
        count: 1
    };
}

function showItemTooltip(event, item, hintText) {
    const tooltip = document.getElementById("itemTooltip");
    if (!tooltip || !item) return;

    const rarity = getItemRarityMeta(item);
    const slotText = SLOT_LABELS[item.type] || '기타 아이템';
    const statLines = [];
    if (item.stats) {
        if (item.stats.atk) statLines.push(`<div style="color:#fca5a5;">⚔️ 공격력 +${item.stats.atk}</div>`);
        if (item.stats.def) statLines.push(`<div style="color:#93c5fd;">🛡️ 방어력 +${item.stats.def}</div>`);
        if (item.stats.hp)  statLines.push(`<div style="color:#86efac;">❤️ 최대 HP +${item.stats.hp}</div>`);
    }
    if (item.heals) {
        statLines.push(`<div style="color:#86efac;">🧪 HP 회복 +${item.heals}</div>`);
    }

    const affixLines = [];
    if (item.prefixName) affixLines.push(`접두: ${item.prefixName}`);
    if (item.suffixName) affixLines.push(`접미: ${item.suffixName}`);

    tooltip.style.borderColor = rarity.color;
    tooltip.innerHTML = `
        <div style="font-weight:bold; color:${rarity.color}; font-size:1.05em;">${item.icon || '📦'} ${item.name}</div>
        <div style="font-size:0.82em; color:#a8a29e; margin-bottom:4px;">[${rarity.name}] ${slotText}</div>
        ${statLines.join('')}
        ${affixLines.length ? `<div style="margin-top:4px; font-size:0.8em; color:#d6d3d1;">${affixLines.join(' · ')}</div>` : ''}
        <div style="margin-top:5px; font-size:0.78em; color:#fbbf24;">${hintText}</div>
    `;
    tooltip.style.display = "block";
    moveItemTooltip(event);
}

function moveItemTooltip(event) {
    const tooltip = document.getElementById("itemTooltip");
    if (!tooltip || tooltip.style.display === "none") return;
    const pad = 14;
    let left = event.clientX + pad;
    let top = event.clientY + pad;
    if (left + tooltip.offsetWidth > window.innerWidth - 8) {
        left = event.clientX - tooltip.offsetWidth - pad;
    }
    if (top + tooltip.offsetHeight > window.innerHeight - 8) {
        top = event.clientY - tooltip.offsetHeight - pad;
    }
    tooltip.style.left = `${Math.max(8, left)}px`;
    tooltip.style.top = `${Math.max(8, top)}px`;
}

function hideItemTooltip() {
    const tooltip = document.getElementById("itemTooltip");
    if (tooltip) tooltip.style.display = "none";
}

function updateInventoryUI() {
    const grid = document.getElementById("inventoryGrid");
    if (!grid) return;
    grid.innerHTML = "";
    for (let i = 0; i < inventory.length; i++) {
        let item = inventory[i];
        let slotDiv = document.createElement("div");
        slotDiv.className = "item-slot";
        if (item) {
            const rarity = getItemRarityMeta(item);
            slotDiv.classList.add(`rarity-${rarity.key}`);
            const shortName = (item.baseName || item.name).replace(/\s*\+\d+$/, '').slice(0, 4);
            const plusMatch = item.name.match(/(\+\d+)$/);
            slotDiv.innerHTML = `
                <div>${item.icon || '📦'}</div>
                <div class="slot-label" style="color:${rarity.color};">${shortName}</div>
                ${plusMatch ? `<div class="slot-plus">${plusMatch[1]}</div>` : ''}
                ${item.count > 1 ? `<div class="slot-count">${item.count}</div>` : ''}
            `;
            slotDiv.onclick = () => {
                hideItemTooltip();
                useOrEquipItem(i);
            };
            const hint = (item.type === 'potion' || item.type === 'scroll') ? '클릭하여 사용' : '클릭하여 장착';
            slotDiv.onmouseenter = (e) => showItemTooltip(e, item, hint);
            slotDiv.onmousemove = moveItemTooltip;
            slotDiv.onmouseleave = hideItemTooltip;
        }
        grid.appendChild(slotDiv);
    }

    let defaultIcons = { head:'🧢', chest:'🎽', legs:'👖', boots:'👢', leftHand:'🛡️', rightHand:'⚔️', necklace:'📿', leftRing:'💍', rightRing:'💍' };
    for (let slot in equipment) {
        let item = equipment[slot];
        let slotEl = document.getElementById(`slot-${slot}`);
        if (!slotEl) continue;
        slotEl.className = "item-slot";
        if (item) {
            const rarity = getItemRarityMeta(item);
            slotEl.classList.add(`rarity-${rarity.key}`);
            const plusMatch = item.name.match(/(\+\d+)$/);
            slotEl.innerHTML = `
                <div>${item.icon || '🛡️'}</div>
                ${plusMatch ? `<div class="slot-plus">${plusMatch[1]}</div>` : ''}
            `;
            slotEl.onmouseenter = (e) => showItemTooltip(e, item, '클릭하여 장착 해제');
            slotEl.onmousemove = moveItemTooltip;
            slotEl.onmouseleave = hideItemTooltip;
        } else {
            slotEl.innerHTML = `<span style="opacity:0.35; font-size:0.95em;">${defaultIcons[slot]}</span>`;
            slotEl.onmouseenter = null;
            slotEl.onmousemove = null;
            slotEl.onmouseleave = null;
        }
    }
}

function openEquipModal() {
    updateInventoryUI();
    document.getElementById("equipModal").style.display = "flex";
}

function closeEquipModal() {
    hideItemTooltip();
    document.getElementById("equipModal").style.display = "none";
}

function addItemToInventory(item) {
    if (item.maxStack && item.maxStack > 1) {
        for (let i = 0; i < inventory.length; i++) {
            if (inventory[i] && inventory[i].id === item.id && inventory[i].count < inventory[i].maxStack) {
                inventory[i].count += (item.count || 1);
                updateInventoryUI();
                return true;
            }
        }
    }
    for (let i = 0; i < inventory.length; i++) {
        if (!inventory[i]) {
            inventory[i] = { ...item, count: item.count || 1 };
            updateInventoryUI();
            return true;
        }
    }
    log("❌ 인벤토리가 가득 찼습니다!");
    return false;
}

function useOrEquipItem(index) {
    let item = inventory[index];
    if (!item) return;

    if (item.id === 'tp_scroll') {
        openTownPortalModal(index);
    } else if (item.name.includes("강화 주문서")) {
        selectedScrollIndex = index;
        openEnhanceModal();
    } else if (item.type === 'potion') {
        consumePotion(index);
    } else if (['head', 'chest', 'legs', 'boots', 'leftHand', 'rightHand', 'necklace', 'leftRing', 'rightRing'].includes(item.type)) {
        let currentEquipped = equipment[item.type];
        equipment[item.type] = item;
        inventory[index] = currentEquipped || null;
        log(`🛡️ <b>${item.name}</b>을(를) 장착했습니다.`);
        updateInventoryUI();
        updateUI();
    }
}

function consumePotion(index) {
    let item = inventory[index];
    if (!item || item.type !== 'potion') return;

    let healAmount = item.heals || 40;
    let oldHp = player.hp;
    player.hp = Math.min(getPlayerMaxHp(), player.hp + healAmount);
    let cured = player.hp - oldHp;

    playSound('heal');
    log(`🧪 <b>${item.name}</b>을(를) 마셨습니다! HP를 <b style="color:#059669">+${cured}</b>만큼 치유했습니다.`);

    item.count--;
    if (item.count <= 0) {
        inventory[index] = null;
    }
    updateInventoryUI();
    updateUI();
}

function openEnhanceModal() {
    const listContainer = document.getElementById("enhanceTargetList");
    if (!listContainer) return;
    listContainer.innerHTML = "";

    let targets = [];

    for (let slot in equipment) {
        let item = equipment[slot];
        if (item && ['rightHand', 'leftHand', 'head', 'chest', 'legs', 'boots'].includes(item.type)) {
            targets.push({ item: item, location: 'equip', slotKey: slot });
        }
    }
    for (let i = 0; i < inventory.length; i++) {
        let item = inventory[i];
        if (item && ['rightHand', 'leftHand', 'head', 'chest', 'legs', 'boots'].includes(item.type)) {
            targets.push({ item: item, location: 'inventory', invIndex: i });
        }
    }

    if (targets.length === 0) {
        listContainer.innerHTML = "<p style='color:#a0a0a0; font-size:0.85em;'>강화할 수 있는 무기/방어구가 없습니다.</p>";
    } else {
        targets.forEach(t => {
            let item = t.item;
            let displayLoc = t.location === 'equip' ? "[착용중]" : "[인벤토리]";
            let btn = document.createElement("button");
            btn.style.cssText = "text-align:left; background-color:#2a221c; color:#f0f0f0; border:1px solid #5a4a3a; margin-bottom:4px; padding:6px 10px; width:100%; border-radius:5px;";
            btn.innerHTML = `${item.icon} ${item.name} ${displayLoc}`;
            btn.onclick = () => performEnhancement(t);
            listContainer.appendChild(btn);
        });
    }

    document.getElementById("enhanceModal").style.display = "flex";
}

function closeEnhanceModal() {
    document.getElementById("enhanceModal").style.display = "none";
    selectedScrollIndex = -1;
}

function performEnhancement(target) {
    if (selectedScrollIndex === -1) return;
    let scroll = inventory[selectedScrollIndex];
    if (!scroll) return;

    let item = target.item;
    let roll = Math.random();

    let currentPlus = 0;
    let plusMatch = item.name.match(/\+(\d+)$/);
    if (plusMatch) {
        currentPlus = parseInt(plusMatch[1]);
    }

    let baseName = item.name.replace(/\s*\+\d+$/, "");

    if (roll < 0.60) {
        currentPlus++;
        item.name = `${baseName} +${currentPlus}`;
        
        if (item.type === 'rightHand') {
            item.stats.atk = (item.stats.atk || 0) + 3;
        } else {
            item.stats.def = (item.stats.def || 0) + 2;
        }

        playSound('chest');
        log(`✨ <b>강화 성공!</b> <b>[${item.name}]</b> 제작에 성공했습니다!`);
    } else {
        playSound('defeat');
        if (currentPlus > 0) {
            currentPlus--;
            if (currentPlus === 0) {
                item.name = baseName;
            } else {
                item.name = `${baseName} +${currentPlus}`;
            }

            if (item.type === 'rightHand') {
                item.stats.atk = Math.max(1, (item.stats.atk || 0) - 3);
            } else {
                item.stats.def = Math.max(0, (item.stats.def || 0) - 2);
            }
            log(`💥 <b>강화 실패!</b> 강화 등급이 한 단계 미끄러져 <b>[${item.name}]</b>이(가) 되었습니다.`);
        } else {
            log(`💥 <b>강화 실패!</b> 다행히 기본 등급이어서 더 이상 떨어지지 않았습니다.`);
        }
    }

    scroll.count--;
    if (scroll.count <= 0) {
        inventory[selectedScrollIndex] = null;
    }

    closeEnhanceModal();
    updateInventoryUI();
    updateUI();
    saveGame();
}

function unequipItem(slot) {
    hideItemTooltip();
    let item = equipment[slot];
    if (!item) return;

    if (addItemToInventory(item)) {
        equipment[slot] = null;
        log(`🎒 <b>${item.name}</b>을(를) 해제하여 인벤토리에 넣었습니다.`);
        updateInventoryUI();
        updateUI();
    }
}

let pendingScrollIndex = -1;
function openTownPortalModal(invIndex) {
    pendingScrollIndex = invIndex;
    document.getElementById("tpModal").style.display = "flex";
}

function confirmTownPortal(confirmed) {
    document.getElementById("tpModal").style.display = "none";
    if (confirmed && pendingScrollIndex !== -1) {
        if (gameState !== "dungeon") {
            log("ℹ️ 타운포탈 주문서는 던전 안에서 사용할 수 있습니다.");
            pendingScrollIndex = -1;
            return;
        }
        let item = inventory[pendingScrollIndex];
        if (item && item.count > 0) {
            item.count--;
            if (item.count <= 0) {
                inventory[pendingScrollIndex] = null;
            }
            // 기존 포탈 쌍을 제거하고 새로운 1회용 양방향 포탈 쌍 생성
            linkedPortalPair = {
                town: { x: 400, y: 270 },
                dungeon: { floor: dungeonFloor, x: player.x, y: player.y }
            };
            dungeonPath = [];
            pendingStairAction = null;
            log(`🌀 타운포탈이 열렸습니다! (기존 포탈은 닫혔으며, 마을 포탈로 지하 ${dungeonFloor}층에 1회 복귀할 수 있습니다.)`);
            currentLocation = "마을";
            gameState = "explore";
            player.x = 400;
            player.y = 305;
            player.targetX = player.x;
            player.targetY = player.y;
            player.isMoving = false;
            pendingBuildingEntry = null;
            refreshTownNPCs();
            updateInventoryUI();
            updateUI();
        }
    }
    pendingScrollIndex = -1;
}

function useLinkedTownPortalToDungeon() {
    if (!linkedPortalPair || !linkedPortalPair.dungeon) return;
    const target = linkedPortalPair.dungeon;
    // 1회용: 마을에서 들어가면 포탈 쌍 즉시 소멸
    linkedPortalPair = null;
    dungeonPath = [];
    pendingStairAction = null;
    dungeonFloor = target.floor;
    gameState = "dungeon";
    loadDungeonFloor(dungeonFloor);
    ensureFogArray(dungeonFloor);
    player.x = target.x;
    player.y = target.y;
    player.targetX = player.x;
    player.targetY = player.y;
    player.isMoving = false;
    revealDungeonFog(dungeonFloor, player.x, player.y);
    log(`🌀 포탈이 닫히며 초보 던전 <b>지하 ${dungeonFloor}층</b>의 이전 위치로 복귀했습니다!`);
    updateUI();
}

// 스타크래프트식 검은 안개(Fog of War) 관리 함수
function ensureFogArray(floor) {
    if (!dungeonFloors[floor]) return null;
    if (!dungeonFloors[floor].revealed) {
        const grid = [];
        for (let r = 0; r < mapRows; r++) {
            grid.push(new Array(mapCols).fill(false));
        }
        dungeonFloors[floor].revealed = grid;
    }
    return dungeonFloors[floor].revealed;
}

function isTileRevealed(floor, col, row) {
    const fog = ensureFogArray(floor);
    if (!fog || !fog[row]) return false;
    return !!fog[row][col];
}

function revealDungeonFog(floor, px, py, radius = 2.35) {
    const fog = ensureFogArray(floor);
    if (!fog) return;
    const pCol = Math.floor(px / tileSize);
    const pRow = Math.floor(py / tileSize);
    for (let r = 0; r < mapRows; r++) {
        for (let c = 0; c < mapCols; c++) {
            if (!fog[r][c] && Math.hypot(c - pCol, r - pRow) <= radius) {
                fog[r][c] = true;
            }
        }
    }
}

function renderShopPurchaseUI() {
    const container = document.getElementById("shopItemsContainer");
    if (!container) return;
    container.innerHTML = "";

    shopCatalog.forEach(item => {
        let card = document.createElement("div");
        card.className = "shop-item-card";

        let nameDisplay = item.name;
        if (item.stats) {
            if (item.stats.atk) nameDisplay += ` (공격+${item.stats.atk})`;
            if (item.stats.def) nameDisplay += ` (방어+${item.stats.def})`;
        } else if (item.heals) {
            nameDisplay += ` (HP+${item.heals})`;
        }

        card.innerHTML = `
            <div class="shop-item-info">
                <span style="font-size:1.4em;">${item.icon}</span>
                <div>
                    <div><b>${nameDisplay}</b></div>
                    <div style="color:#fbbf24; font-size:0.85em;">${item.cost} Gold</div>
                </div>
            </div>
            <button onclick="buyShopItem('${item.id}')" style="background-color:#059669; padding:4px 10px; font-size:0.85em;">구매</button>
        `;
        container.appendChild(card);
    });
}

// 2. 상점 구매 시 인벤토리에 즉시 추가 및 반영되도록 수정
function buyShopItem(itemId) {
    let item = shopCatalog.find(i => i.id === itemId);
    if (!item) return;

    if (player.gold >= item.cost) {
        player.gold -= item.cost;
        let success = addItemToInventory({ ...item, count: 1 });
        if (success) {
            log(`🛒 상점에서 <b>[${item.name}]</b>을(를) 구매했습니다!`);
            updateInventoryUI(); // 인벤토리 UI 즉시 동기화
        } else {
            player.gold += item.cost;
        }
        updateUI();
        saveGame();
    } else {
        log("❌ 골드가 부족합니다!");
    }
}

function onViewportClick(e) {
    if (gameState === "battle" || gameState === "shop") return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    if (gameState === "explore") {
        pendingBuildingEntry = null;
        // 2배 줌아웃된 마을 좌표로 변환
        const worldX = (clickX - TOWN_OFFSET_X) / TOWN_ZOOM;
        const worldY = (clickY - TOWN_OFFSET_Y) / TOWN_ZOOM;

        if (linkedPortalPair && linkedPortalPair.town && Math.hypot(worldX - linkedPortalPair.town.x, worldY - linkedPortalPair.town.y) < 38) {
            useLinkedTownPortalToDungeon();
            return;
        }

        if (activePortal && Math.hypot(worldX - activePortal.x, worldY - activePortal.y) < 35) {
            teleportToCastleGate();
            return;
        }

        for (let npc of activeTownNPCs) {
            if (Math.hypot(worldX - npc.x, worldY - npc.y) < 35) {
                log(npc.dialog);
                return;
            }
        }

        for (let b of buildings) {
            if (worldX >= b.x && worldX <= b.x + b.width && worldY >= b.y && worldY <= b.y + b.height) {
                let targetDoorX = b.x + b.width / 2;
                let targetDoorY = b.y + b.height - 10;
                player.targetX = targetDoorX;
                player.targetY = targetDoorY;
                player.isMoving = true;
                pendingBuildingEntry = { type: b.type, name: b.name, cx: targetDoorX, cy: targetDoorY, desc: b.desc };
                log(`🚶 <b>${b.name}</b>(으)로 걸어갑니다...`);
                return;
            }
        }

        // 넓은 외곽 초원까지 자유롭게 이동
        player.targetX = Math.max(-360, Math.min(1160, worldX));
        player.targetY = Math.max(-190, Math.min(640, worldY));
        player.isMoving = true;
        return;
    }

    if (gameState === "hospital") {
        if (Math.hypot(clickX - 400, clickY - 110) < 50) {
            interactWithDoctor();
            return;
        }
    }

    if (gameState === "castle") {
        if (Math.hypot(clickX - 400, clickY - 110) < 60) {
            interactWithKing();
            return;
        }
    }

    if (gameState === "shop_interior") {
        if (Math.hypot(clickX - 400, clickY - 90) < 50) {
            openShop();
            return;
        }
    }

    // 던전 이동 (BFS 최단 경로 길찾기 + 검은 안개 미탐험 구간 클릭 차단 + 계단 클릭 시에만 이동)
    if (gameState === "dungeon") {
        let targetCol = Math.floor(clickX / tileSize);
        let targetRow = Math.floor(clickY / tileSize);
        if (targetCol < 0 || targetCol >= mapCols || targetRow < 0 || targetRow >= mapRows) {
            return;
        }

        // 아직 검은 안개가 남은 미지의 구간은 클릭 이동 불가
        if (!isTileRevealed(dungeonFloor, targetCol, targetRow)) {
            log("🌫️ 아직 탐험하지 않은 어두운 구간입니다.");
            return;
        }

        // 유저가 출구(위/아래 계단)를 직접 클릭했을 때만 층 이동 예약
        if (targetCol === dungeonStairsUp.x && targetRow === dungeonStairsUp.y) {
            pendingStairAction = 'up';
        } else if (targetCol === dungeonExit.x && targetRow === dungeonExit.y) {
            pendingStairAction = 'down';
        } else {
            pendingStairAction = null;
        }

        const startCol = Math.max(0, Math.min(mapCols - 1, Math.floor(player.x / tileSize)));
        const startRow = Math.max(0, Math.min(mapRows - 1, Math.floor(player.y / tileSize)));

        const path = findDungeonPath(startCol, startRow, targetCol, targetRow, clickX, clickY);
        if (path.length > 0) {
            dungeonPath = path;
            // 마지막 목적지가 클릭 좌표 자체(열린 타일)면 정확한 클릭 좌표 사용
            if (dungeonMap[targetRow] && dungeonMap[targetRow][targetCol] === 0 && pendingStairAction === null) {
                dungeonPath[dungeonPath.length - 1] = { x: clickX, y: clickY };
            }
            const first = dungeonPath.shift();
            player.targetX = first.x;
            player.targetY = first.y;
            player.isMoving = true;
        }
        return;
    }

    player.targetX = clickX;
    player.targetY = clickY;
    player.isMoving = true;
}

let dungeonPath = [];

// 던전 BFS 길찾기: 벽을 우회해 목적지(벽 클릭 시 가장 가까운 열린 칸)까지 최단 경로 반환
function findDungeonPath(startCol, startRow, goalCol, goalRow, clickX, clickY) {
    if (!dungeonMap || dungeonMap.length === 0) return [];

    // 클릭한 칸이 벽이면 클릭 좌표와 가장 가까운 (밝혀진) 열린 칸으로 보정
    let targetCol = goalCol;
    let targetRow = goalRow;
    if (!dungeonMap[targetRow] || dungeonMap[targetRow][targetCol] === 1 || !isTileRevealed(dungeonFloor, targetCol, targetRow)) {
        let bestDist = Infinity;
        let found = false;
        for (let r = 0; r < mapRows; r++) {
            for (let c = 0; c < mapCols; c++) {
                if (dungeonMap[r] && dungeonMap[r][c] === 0 && isTileRevealed(dungeonFloor, c, r)) {
                    const cx = c * tileSize + tileSize / 2;
                    const cy = r * tileSize + tileSize / 2;
                    const d = Math.hypot(cx - clickX, cy - clickY);
                    if (d < bestDist) {
                        bestDist = d;
                        targetCol = c;
                        targetRow = r;
                        found = true;
                    }
                }
            }
        }
        if (!found) return [];
    }

    if (startCol === targetCol && startRow === targetRow) {
        return [{ x: targetCol * tileSize + tileSize / 2, y: targetRow * tileSize + tileSize / 2 }];
    }

    const dirs = [
        { dc: 1, dr: 0 },
        { dc: -1, dr: 0 },
        { dc: 0, dr: 1 },
        { dc: 0, dr: -1 }
    ];
    const visited = new Set([`${startCol},${startRow}`]);
    const parent = {};
    const queue = [{ c: startCol, r: startRow }];

    let reached = false;
    while (queue.length > 0) {
        const cur = queue.shift();
        if (cur.c === targetCol && cur.r === targetRow) {
            reached = true;
            break;
        }
        for (const d of dirs) {
            const nc = cur.c + d.dc;
            const nr = cur.r + d.dr;
            const key = `${nc},${nr}`;
            if (nc >= 0 && nc < mapCols && nr >= 0 && nr < mapRows && !visited.has(key) && dungeonMap[nr] && dungeonMap[nr][nc] === 0 && isTileRevealed(dungeonFloor, nc, nr)) {
                visited.add(key);
                parent[key] = `${cur.c},${cur.r}`;
                queue.push({ c: nc, r: nr });
            }
        }
    }

    if (!reached) return [];

    const path = [];
    let curKey = `${targetCol},${targetRow}`;
    const startKey = `${startCol},${startRow}`;
    while (curKey && curKey !== startKey) {
        const [c, r] = curKey.split(',').map(Number);
        path.push({ x: c * tileSize + tileSize / 2, y: r * tileSize + tileSize / 2 });
        curKey = parent[curKey];
    }
    path.reverse();
    return path;
}

function teleportToCastleGate() {
    dungeonPath = [];
    activePortal = null;
    gameState = "explore";
    currentLocation = "마을 (초코 성 앞)";
    player.x = 655;
    player.y = 120;
    player.targetX = player.x;
    player.targetY = player.y;
    player.isMoving = false;
    refreshTownNPCs();
    log("🌀 보스 격퇴 기념 차원 포탈을 타고 지상의 <b>초코 성 앞</b>으로 순간이동했습니다!");
    updateUI();
}

function interactWithDoctor() {
    player.hp = getPlayerMaxHp();
    player.mp = player.maxMp;
    playSound('heal');
    log("🩺 <b>닥터 쿠키</b>: '치료가 완료되었습니다! 모험을 조심해서 계속해 나가세요.' (HP/MP 완치)");
    updateUI();
}

function interactWithKing() {
    if (player.hasDefeatedBoss) {
        log("👑 <b>국왕 초코 3세</b>: '오오! 지하 10층의 보스 몬스터를 격퇴하다니 대단하구나! 진정한 왕국의 영웅이 탄생했도다!'");
    } else {
        log("👑 <b>국왕 초코 3세</b>: '과자 왕국의 용사여! 지하 던전 10층 끝바닥의 악당을 물리치고 왕국의 평화를 되찾아주게!'");
    }
}

function enterHospitalInterior() {
    gameState = "hospital";
    currentLocation = "병원 내부";
    player.x = 400;
    player.y = 330;
    player.targetX = player.x;
    player.targetY = player.y;
    player.isMoving = false;
    log("🏥 <b>병원</b>에 들어왔습니다. 닥터 쿠키에게 다가가 진료를 받으세요.");
    updateUI();
}

function enterCastleInterior() {
    gameState = "castle";
    currentLocation = "케이크 성 내부";
    player.x = 400;
    player.y = 330;
    player.targetX = player.x;
    player.targetY = player.y;
    player.isMoving = false;
    log("🏰 <b>초코 케이크 성</b> 알현실에 들어왔습니다. 국왕 초코 3세가 기다리고 있습니다.");
    updateUI();
}

function enterShopInterior() {
    gameState = "shop_interior";
    currentLocation = "상점 내부";
    player.x = 400;
    player.y = 330;
    player.targetX = player.x;
    player.targetY = player.y;
    player.isMoving = false;
    log("🛍️ <b>비스킷 상점</b>에 들어왔습니다. 매대 위 상인 NPC를 클릭하면 물건을 살 수 있습니다.");
    updateUI();
}

function exitToTown() {
    gameState = "explore";
    currentLocation = "마을";
    player.x = 400;
    player.y = 225;
    player.targetX = player.x;
    player.targetY = player.y;
    player.isMoving = false;
    refreshTownNPCs();
    log("🚪 마을 광장으로 나왔습니다.");
    updateUI();
}

function enterDungeon() {
    dungeonPath = [];
    pendingStairAction = null;
    dungeonFloor = 1;
    dungeonFloors = {};
    activePortal = null;
    gameState = "dungeon";
    loadDungeonFloor(dungeonFloor);
    ensureFogArray(dungeonFloor);
    
    let spawn = getSpawnTile();
    player.x = spawn.x * tileSize + tileSize / 2;
    player.y = spawn.y * tileSize + tileSize / 2;
    player.targetX = player.x;
    player.targetY = player.y;
    player.isMoving = false;
    lastStairsUsed = 'up';
    revealDungeonFog(dungeonFloor, player.x, player.y);

    log(`🦇 초보 던전 <b>지하 1층</b>에 입장했습니다! 출구(계단)를 직접 클릭해야 층을 이동합니다.`);
    updateUI();
}

function nextDungeonFloor() {
    dungeonPath = [];
    pendingStairAction = null;
    dungeonFloor++;
    gameState = "dungeon";
    loadDungeonFloor(dungeonFloor);
    ensureFogArray(dungeonFloor);

    let spawn = getSpawnTile();
    player.x = spawn.x * tileSize + tileSize / 2;
    player.y = spawn.y * tileSize + tileSize / 2;
    player.targetX = player.x;
    player.targetY = player.y;
    player.isMoving = false;
    lastStairsUsed = 'up';
    revealDungeonFog(dungeonFloor, player.x, player.y);

    if (dungeonFloor === 10) {
        log(`💀 ⚠️ <b>지하 10층 (최종 보스 구역)</b>에 도달했습니다! 최강의 보스가 도사리고 있습니다!`);
    } else {
        log(`⬇️ 초보 던전 <b>지하 ${dungeonFloor}층</b>으로 내려왔습니다!`);
    }
    updateUI();
}

function prevDungeonFloor() {
    dungeonPath = [];
    pendingStairAction = null;
    if (dungeonFloor > 1) {
        dungeonFloor--;
        gameState = "dungeon";
        loadDungeonFloor(dungeonFloor);
        ensureFogArray(dungeonFloor);
        player.x = dungeonExit.x * tileSize + tileSize / 2;
        player.y = dungeonExit.y * tileSize + tileSize / 2;
        player.targetX = player.x;
        player.targetY = player.y;
        player.isMoving = false;
        lastStairsUsed = 'down';
        revealDungeonFog(dungeonFloor, player.x, player.y);
        log(`⬆️ 초보 던전 <b>지하 ${dungeonFloor}층</b>으로 올라왔습니다.`);
    } else {
        log("🚪 초보 던전 출구를 통해 지상 마을로 복귀했습니다!");
        currentLocation = "마을";
        gameState = "explore";
        player.x = 640;
        player.y = 350;
        player.targetX = player.x;
        player.targetY = player.y;
        player.isMoving = false;
        lastStairsUsed = null;
        refreshTownNPCs();
    }
    updateUI();
}

function openShop() {
    gameState = "shop";
    renderShopPurchaseUI();
    document.getElementById("shopModal").style.display = "flex";
    updateUI();
}

function closeShop() {
    gameState = "shop_interior";
    document.getElementById("shopModal").style.display = "none";
}

let activeMonsterIndex = -1;

function startBattle(monster, index) {
    dungeonPath = [];
    activeMonsterIndex = index;
    currentMonster = monster;
    gameState = "battle";
    battleInProgress = false;

    document.getElementById("monsterName").innerText = currentMonster.name;
    document.getElementById("battleActions").style.display = "flex";
    document.getElementById("battleResultBox").innerHTML = "";
    drawMonsterArt(currentMonster.baseName);
    updateBattleUI();
    document.getElementById("battleModal").style.display = "flex";
    log(`⚔️ 던전 지하 ${dungeonFloor}층에서 적 조우! <b>${currentMonster.name}</b>이(가) 나타났습니다!`);
}

function updateBattleUI() {
    if (currentMonster) {
        document.getElementById("monsterHpText").innerText = `${currentMonster.hp}/${currentMonster.maxHp}`;
        document.getElementById("monsterHpBar").style.width = `${Math.max(0, (currentMonster.hp / currentMonster.maxHp) * 100)}%`;
    }
    const maxHp = getPlayerMaxHp();
    const pNameEl = document.getElementById("battlePlayerName");
    const pHpText = document.getElementById("battlePlayerHpText");
    const pHpBar = document.getElementById("battlePlayerHpBar");
    const pMpText = document.getElementById("battlePlayerMpText");
    const pMpBar = document.getElementById("battlePlayerMpBar");
    if (pNameEl) pNameEl.innerText = player.name;
    if (pHpText) pHpText.innerText = `${Math.max(0, player.hp)}/${maxHp}`;
    if (pHpBar) pHpBar.style.width = `${Math.max(0, (player.hp / maxHp) * 100)}%`;
    if (pMpText) pMpText.innerText = `${Math.max(0, player.mp)}/${player.maxMp}`;
    if (pMpBar) pMpBar.style.width = `${Math.max(0, (player.mp / player.maxMp) * 100)}%`;
}

function battleAction(action) {
    if (!currentMonster || battleInProgress) return;

    if (action === 'attack') {
        playSound('hit');
        let dmg = getPlayerAtk() + Math.floor(Math.random() * 5);
        currentMonster.hp -= dmg;
        log(`⚔️ 기사의 검격! ${currentMonster.name}에게 <b style="color:#d4a373">${dmg}</b>의 데미지를 입혔습니다.`);
    } else if (action === 'skill') {
        if (player.mp < 10) {
            log("❌ 마나가 부족합니다!");
            return;
        }
        playSound('skill');
        player.mp -= 10;
        let dmg = Math.floor(getPlayerAtk() * 2.2);
        currentMonster.hp -= dmg;
        log(`🔥 쿠키 화염구 폭발! ${currentMonster.name}에게 <b style="color:#dc2626">${dmg}</b>의 강력한 데미지!`);
    } else if (action === 'run') {
        log("🏃 전투에서 도망쳐 미로로 복귀합니다!");
        endBattle(false);
        return;
    }

    updateBattleUI();

    if (currentMonster.hp <= 0) {
        handleVictory();
        return;
    }

    let mDmg = Math.max(1, currentMonster.atk - getPlayerDef() + Math.floor(Math.random() * 4) - 2);
    player.hp -= mDmg;
    playSound('hit');
    log(`💥 ${currentMonster.name}의 반격! 기사가 <b style="color:#dc2626">${mDmg}</b>의 피해를 입었습니다.`);

    if (player.hp <= 0) {
        player.hp = 0;
        updateBattleUI();
        handleDefeat();
        return;
    }
    updateBattleUI();
    updateUI();
}

function handleVictory() {
    battleInProgress = true;
    playSound('victory');
    document.getElementById("battleActions").style.display = "none";
    
    const resultBox = document.getElementById("battleResultBox");
    resultBox.innerHTML = `<span style="color: #d4a373; font-size: 1.4em;">🎉 승리!</span>`;

    let earnedGold = currentMonster.gold;
    let earnedExp = currentMonster.exp;
    player.gold += earnedGold;
    player.exp += earnedExp;

    let isBossDefeated = currentMonster.isBoss;
    if (isBossDefeated) {
        player.hasDefeatedBoss = true;
    }

    if (activeMonsterIndex !== -1 && activeMonsterIndex < dungeonMonsters.length) {
        dungeonMonsters.splice(activeMonsterIndex, 1);
        activeMonsterIndex = -1;
    }

    if (dungeonFloors[dungeonFloor]) {
        dungeonFloors[dungeonFloor].monsters = dungeonMonsters;
    }

    let hasLevelUp = false;
    if (player.exp >= player.maxExp) {
        player.level++;
        player.exp -= player.maxExp;
        player.maxExp = Math.floor(player.maxExp * 1.5);
        player.hp = getPlayerMaxHp();
        player.mp = player.maxMp;
        hasLevelUp = true;
    }

    setTimeout(() => {
        resultBox.innerHTML += `<div style="color: #d4a373; font-size: 0.8em; margin-top: 3px;">💰 +${earnedGold} 골드 획득!</div>`;
    }, 500);

    setTimeout(() => {
        resultBox.innerHTML += `<div style="color: #059669; font-size: 0.8em; margin-top: 2px;">✨ +${earnedExp} 경험치 획득!</div>`;
    }, 1000);

    if (hasLevelUp) {
        setTimeout(() => {
            resultBox.innerHTML += `<div style="color: #dc2626; font-size: 0.85em; margin-top: 2px;">🌟 레벨 업! (Lv.${player.level}) 모든 능력치 상승!</div>`;
            log(`🌟 <b>레벨 업!</b> (Lv.${player.level}) 체력과 마나가 모두 회복되었습니다!`);
        }, 1500);
    }

    // 전투 승리 시 아이템 드랍 (일반 22%, 보스 100% 레어 이상)
    let droppedItem = null;
    if (isBossDefeated) {
        const bossPool = ['rare', 'hero', 'legendary'];
        const forcedKey = bossPool[Math.floor(Math.random() * bossPool.length)];
        droppedItem = generateDiabloItem(dungeonFloor, forcedKey);
    } else if (Math.random() < 0.22) {
        droppedItem = generateDiabloItem(dungeonFloor);
    }

    if (droppedItem) {
        const rarity = getItemRarityMeta(droppedItem);
        const added = addItemToInventory(droppedItem);
        setTimeout(() => {
            if (added) {
                resultBox.innerHTML += `<div style="color: ${rarity.color}; font-size: 0.78em; margin-top: 3px;">🎁 [${rarity.name}] ${droppedItem.icon} ${droppedItem.name} 획득!</div>`;
                log(`🎁 전리품 드랍! <b style="color:${rarity.color}">[${rarity.name}] ${droppedItem.icon} ${droppedItem.name}</b>을(를) 획득했습니다!`);
            } else {
                resultBox.innerHTML += `<div style="color: #f87171; font-size: 0.75em; margin-top: 3px;">🎒 인벤토리가 가득 차 전리품을 놓쳤습니다!</div>`;
            }
        }, 1250);
    }

    log(`🎉 <b>${currentMonster.name}</b>을(를) 처치했습니다! (+${earnedGold}G, +${earnedExp}EXP)`);

    if (isBossDefeated) {
        setTimeout(() => {
            activePortal = { x: player.x, y: player.y };
            log("🌀 <b>성스러운 포탈 출현!</b> 마을 초코 성 앞으로 바로 복귀할 수 있는 포탈(🌀)이 활성화되었습니다!");
        }, 2000);
    }

    saveGame();

    setTimeout(() => {
        endBattle(true);
    }, 2800);
}

function handleDefeat() {
    battleInProgress = true;
    playSound('defeat');
    document.getElementById("battleActions").style.display = "none";
    
    let resultBox = document.getElementById("battleResultBox");
    resultBox.innerHTML = `<span style="color: #dc2626; font-size: 1.4em;">💀 패배...</span>`;

    let lostGold = Math.floor(player.gold / 2);
    player.gold -= lostGold;

    let lostItemName = null;
    if (Math.random() < 0.10) {
        let occupiedIndices = [];
        for (let i = 0; i < inventory.length; i++) {
            if (inventory[i]) occupiedIndices.push(i);
        }
        if (occupiedIndices.length > 0) {
            let targetIdx = occupiedIndices[Math.floor(Math.random() * occupiedIndices.length)];
            lostItemName = inventory[targetIdx].name;
            inventory[targetIdx] = null;
            updateInventoryUI();
        }
    }

    log(`💀 전투에서 쓰러졌습니다... 응급구조대에 의해 병원으로 호송됩니다.`);
    log(`💸 패배 패널티: 가진 골드의 절반(<b style="color:#ef4444">-${lostGold}G</b>)을 잃었습니다!`);
    if (lostItemName) {
        log(`🎒 패배 충격으로 가방에서 <b style="color:#ef4444">[${lostItemName}]</b>을(를) 떨어뜨려 잃어버렸습니다!`);
    }

    saveGame();

    setTimeout(() => {
        player.hp = getPlayerMaxHp();
        player.mp = player.maxMp;
        enterHospitalInterior();
        endBattle(false);
    }, 3000);
}

function endBattle(won) {
    currentMonster = null;
    if (gameState !== "explore" && gameState !== "hospital") {
        gameState = "dungeon";
    }
    battleInProgress = false;
    document.getElementById("battleModal").style.display = "none";
    updateUI();
}

// 3. 던전 벽 관통 방지 (매 프레임 단위 이동 시 벽 충돌 실시간 검사)
function update() {
    if (gameState === "explore" && pendingBuildingEntry) {
        let b = pendingBuildingEntry;
        if (Math.hypot(player.x - b.cx, player.y - b.cy) < 38) {
            pendingBuildingEntry = null;
            player.isMoving = false;
            if (b.type === "shop") {
                enterShopInterior();
            } else if (b.type === "hospital") {
                enterHospitalInterior();
            } else if (b.type === "castle") {
                enterCastleInterior();
            } else if (b.type === "dungeon") {
                enterDungeon();
            } else if (b.desc) {
                log(`🏠 <b>${b.name}</b>: ${b.desc}`);
            }
            return;
        }
    }

    if (gameState === "hospital" || gameState === "castle" || gameState === "shop_interior") {
        if (player.y >= 360 && player.x >= 350 && player.x <= 450) {
            exitToTown();
            return;
        }
    }

    if (player.isMoving) {
        let nextX = player.targetX;
        let nextY = player.targetY;

        const dx = nextX - player.x;
        const dy = nextY - player.y;
        const dist = Math.hypot(dx, dy);

        if (dist < player.speed) {
            player.x = nextX;
            player.y = nextY;
            if (gameState === "dungeon" && dungeonPath.length > 0) {
                const nextNode = dungeonPath.shift();
                player.targetX = nextNode.x;
                player.targetY = nextNode.y;
                player.isMoving = true;
            } else {
                player.isMoving = false;
            }
        } else {
            const newFacing = dx >= 0 ? 'right' : 'left';
            if (newFacing !== player.facing) {
                player.facing = newFacing;
                startPaperFlip();
            }

            let stepX = (dx / dist) * player.speed;
            let stepY = (dy / dist) * player.speed;

            // 3. 던전 내 벽(1) 충돌 처리: 벽 슬라이딩 + 모퉁이 자동 보정
            if (gameState === "dungeon") {
                const hitRadius = 8;
                const isDungeonPosWalkable = (px, py) => {
                    const checks = [
                        [px - hitRadius, py - hitRadius],
                        [px + hitRadius, py - hitRadius],
                        [px - hitRadius, py + hitRadius],
                        [px + hitRadius, py + hitRadius]
                    ];
                    for (const [cx, cy] of checks) {
                        const c = Math.floor(cx / tileSize);
                        const r = Math.floor(cy / tileSize);
                        if (c < 0 || c >= mapCols || r < 0 || r >= mapRows || !dungeonMap[r] || dungeonMap[r][c] === 1) {
                            return false;
                        }
                    }
                    return true;
                };

                let moved = false;
                if (isDungeonPosWalkable(player.x + stepX, player.y + stepY)) {
                    player.x += stepX;
                    player.y += stepY;
                    moved = true;
                } else {
                    // X축 / Y축 분리 슬라이딩 (벽을 타고 부드럽게 미끄러짐)
                    const canMoveX = Math.abs(stepX) > 0.01 && isDungeonPosWalkable(player.x + stepX, player.y);
                    const canMoveY = Math.abs(stepY) > 0.01 && isDungeonPosWalkable(player.x, player.y + stepY);
                    if (canMoveX) {
                        player.x += stepX;
                        moved = true;
                    }
                    if (canMoveY) {
                        player.y += stepY;
                        moved = true;
                    }

                    // 모서리 걸림 방지: 진행 방향 근처 열린 통로 중앙으로 살짝 유도
                    if (!moved) {
                        const curCol = Math.floor(player.x / tileSize);
                        const curRow = Math.floor(player.y / tileSize);
                        const nudge = player.speed * 0.85;
                        const cornerTolerance = tileSize * 0.45;

                        if (Math.abs(stepX) >= Math.abs(stepY) && Math.abs(stepX) > 0.01) {
                            const nextCol = curCol + (stepX > 0 ? 1 : -1);
                            if (nextCol >= 0 && nextCol < mapCols && dungeonMap[curRow] && dungeonMap[curRow][nextCol] === 0) {
                                const centerY = curRow * tileSize + tileSize / 2;
                                const offY = centerY - player.y;
                                if (Math.abs(offY) > 0.5 && Math.abs(offY) <= cornerTolerance) {
                                    const ny = player.y + Math.sign(offY) * Math.min(nudge, Math.abs(offY));
                                    if (isDungeonPosWalkable(player.x, ny)) {
                                        player.y = ny;
                                        moved = true;
                                    }
                                }
                            }
                        } else if (Math.abs(stepY) > 0.01) {
                            const nextRow = curRow + (stepY > 0 ? 1 : -1);
                            if (nextRow >= 0 && nextRow < mapRows && dungeonMap[nextRow] && dungeonMap[nextRow][curCol] === 0) {
                                const centerX = curCol * tileSize + tileSize / 2;
                                const offX = centerX - player.x;
                                if (Math.abs(offX) > 0.5 && Math.abs(offX) <= cornerTolerance) {
                                    const nx = player.x + Math.sign(offX) * Math.min(nudge, Math.abs(offX));
                                    if (isDungeonPosWalkable(nx, player.y)) {
                                        player.x = nx;
                                        moved = true;
                                    }
                                }
                            }
                        }
                    }
                }

                if (!moved) {
                    // 벽에 완전히 막혔을 때 남은 경로가 있으면 다음 우회 경유지를 시도, 없으면 중단
                    if (dungeonPath.length > 0) {
                        const nextNode = dungeonPath.shift();
                        player.targetX = nextNode.x;
                        player.targetY = nextNode.y;
                    } else {
                        player.isMoving = false;
                        return;
                    }
                }
                player.animTimer += 0.15;
            } else {
                player.x += stepX;
                player.y += stepY;
                player.animTimer += 0.15;
            }
        }

        if (gameState === "dungeon") {
            // 이동하면서 주변 검은 안개 밝히기
            revealDungeonFog(dungeonFloor, player.x, player.y);

            for (let i = dungeonMonsters.length - 1; i >= 0; i--) {
                let m = dungeonMonsters[i];
                let mDist = Math.hypot(player.x - m.x, player.y - m.y);
                if (mDist < 22) {
                    player.isMoving = false;
                    pendingStairAction = null;
                    startBattle(m, i);
                    break;
                }
            }

            for (let i = 0; i < dungeonChests.length; i++) {
                let chest = dungeonChests[i];
                if (!chest.opened && Math.hypot(player.x - chest.x, player.y - chest.y) < 22) {
                    chest.opened = true;
                    openTreasureChest();
                }
            }

            let upPixelX = dungeonStairsUp.x * tileSize + tileSize / 2;
            let upPixelY = dungeonStairsUp.y * tileSize + tileSize / 2;
            let distToUp = Math.hypot(player.x - upPixelX, player.y - upPixelY);

            let downPixelX = dungeonExit.x * tileSize + tileSize / 2;
            let downPixelY = dungeonExit.y * tileSize + tileSize / 2;
            let distToDown = Math.hypot(player.x - downPixelX, player.y - downPixelY);

            if (distToUp > 30 && distToDown > 30) {
                lastStairsUsed = null;
            }

            // 유저가 출구를 직접 클릭했을 때만 층 이동 (길찾기로 밟고 지나갈 때는 무시)
            if (pendingStairAction === 'up' && distToUp < 18 && lastStairsUsed !== 'up') {
                player.isMoving = false;
                pendingStairAction = null;
                lastStairsUsed = 'up';
                prevDungeonFloor();
                return;
            }

            if (pendingStairAction === 'down' && distToDown < 18 && lastStairsUsed !== 'down') {
                player.isMoving = false;
                pendingStairAction = null;
                lastStairsUsed = 'down';
                nextDungeonFloor();
                return;
            }
        }
    }

    if (isFlipping) {
        flipAngle += 0.2;
        if (flipAngle >= Math.PI) {
            flipAngle = Math.PI;
            isFlipping = false;
        }
    }
}

function openTreasureChest() {
    playSound('chest');
    let lootPool = [
        { id: 'eq_sword', name: '나무검', type: 'rightHand', stats: { atk: 4 }, icon: '⚔️' },
        { id: 'eq_shield', name: '나무방패', type: 'leftHand', stats: { def: 2 }, icon: '🛡️' },
        { id: 'eq_helm', name: '나무투구', type: 'head', stats: { def: 2 }, icon: '🧢' },
        { id: 'tp_scroll', name: '타운포탈 주문서', type: 'scroll', count: 2, maxStack: 20, icon: '📜' },
        { id: 'sh_red_potion', name: '빨간 물약', type: 'potion', count: 5, maxStack: 40, icon: '🧪', heals: 40 },
        { id: 'gold', name: '60 골드', type: 'gold', amount: 60, icon: '💰' }
    ];
    let loot = lootPool[Math.floor(Math.random() * lootPool.length)];

    if (loot.type === 'gold') {
        player.gold += loot.amount;
        log(`🎁 보물상자를 열었습니다! <b>+${loot.amount} 골드</b>를 획득했습니다!`);
    } else {
        let success = addItemToInventory(loot);
        if (success) {
            log(`🎁 보물상자를 열었습니다! <b>[${loot.name}]</b>을(를) 획득했습니다!`);
        }
    }
    updateUI();
    saveGame();
}

function startPaperFlip() {
    isFlipping = true;
    flipAngle = 0;
}

function drawShopInterior(ctx) {
    ctx.fillStyle = "#1e130c";
    ctx.fillRect(0, 0, 800, 450);

    ctx.fillStyle = "#451a03";
    ctx.fillRect(100, 50, 600, 350);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(104, 54, 592, 342);

    ctx.fillStyle = "#92400e";
    for (let y = 70; y < 380; y += 30) {
        ctx.fillRect(110, y, 580, 26);
    }

    ctx.fillStyle = "#451a03";
    ctx.fillRect(300, 110, 200, 50);
    ctx.fillStyle = "#b45309";
    ctx.fillRect(304, 114, 192, 42);

    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(320, 120, 4, 20);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(450, 120, 10, 15);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(453, 117, 4, 3);

    ctx.fillStyle = "#d97706";
    ctx.fillRect(388, 70, 24, 40);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(388, 100, 24, 10);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(393, 80, 3, 3);
    ctx.fillRect(404, 80, 3, 3);

    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(350, 45, 100, 18);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🍪 초코쿠키 상인", 400, 58);

    ctx.fillStyle = "#2563eb";
    ctx.fillRect(360, 360, 80, 30);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🚪 마을로 나가기", 400, 380);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (gameState === "explore") {
        // 1) 넓은 외곽 초원 & 연장 도로 (2배 줌아웃 마을을 자연스럽게 감싸는 배경)
        const outerGrass = ctx.createLinearGradient(0, 0, 0, 450);
        outerGrass.addColorStop(0, "#3f6212");
        outerGrass.addColorStop(0.5, "#4d7c0f");
        outerGrass.addColorStop(1, "#365314");
        ctx.fillStyle = outerGrass;
        ctx.fillRect(0, 0, 800, 450);

        // 외곽 잔디 질감
        ctx.fillStyle = "rgba(132, 204, 22, 0.2)";
        for (let gx = 20; gx < 800; gx += 65) {
            for (let gy = 20; gy < 450; gy += 55) {
                ctx.fillRect(gx, gy, 7, 3);
                ctx.fillRect(gx + 3, gy - 3, 3, 6);
            }
        }

        // 사방으로 뻗어나가는 외곽 자갈길 연장선
        ctx.fillStyle = "#5c3317";
        ctx.fillRect(0, 209, 800, 32);
        ctx.fillRect(289, 0, 32, 450);
        ctx.fillRect(474, 0, 32, 450);
        ctx.fillStyle = "#a16207";
        ctx.fillRect(0, 211, 800, 28);
        ctx.fillRect(291, 0, 28, 450);
        ctx.fillRect(476, 0, 28, 450);

        // 외곽 나무 숲 장식
        const outerTrees = [
            [45, 55], [115, 40], [160, 120], [60, 165],
            [660, 50], [745, 70], [710, 150], [760, 175],
            [55, 290], [135, 340], [70, 400], [190, 410],
            [640, 310], [730, 330], [685, 405], [760, 400],
            [385, 55], [405, 400], [235, 42], [565, 42]
        ];
        for (const [tx, ty] of outerTrees) {
            ctx.fillStyle = "rgba(0,0,0,0.22)";
            ctx.beginPath();
            ctx.ellipse(tx, ty + 14, 16, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#5c3317";
            ctx.fillRect(tx - 3, ty, 6, 15);
            ctx.fillStyle = "#166534";
            ctx.beginPath();
            ctx.arc(tx, ty - 6, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#22c55e";
            ctx.beginPath();
            ctx.arc(tx - 4, ty - 10, 9, 0, Math.PI * 2);
            ctx.fill();
        }

        // 2) 2배 줌아웃 마을 본체 렌더링
        ctx.save();
        ctx.translate(TOWN_OFFSET_X, TOWN_OFFSET_Y);
        ctx.scale(TOWN_ZOOM, TOWN_ZOOM);

        drawTownLandscape(ctx, player.animTimer);

        // 마을 외곽 테두리 울타리 느낌의 은은한 프레임
        ctx.strokeStyle = "rgba(120, 53, 15, 0.55)";
        ctx.lineWidth = 4;
        ctx.strokeRect(0, 0, 800, 450);

        for (let b of buildings) {
            drawPapercraftBuilding(ctx, b);
        }

        for (let npc of activeTownNPCs) {
            drawTownNPC(ctx, npc);
        }

        // 1회용 양방향 타운포탈 (마을 측)
        if (linkedPortalPair && linkedPortalPair.town) {
            const tp = linkedPortalPair.town;
            const pulse = Math.sin(Date.now() / 140) * 4;
            ctx.save();
            ctx.fillStyle = "rgba(14, 165, 233, 0.38)";
            ctx.beginPath();
            ctx.arc(tp.x, tp.y, 28 + pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
            ctx.beginPath();
            ctx.arc(tp.x, tp.y, 16 - pulse * 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 14px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`🌀 던전 ${linkedPortalPair.dungeon.floor}층 포탈`, tp.x, tp.y - 34);
            ctx.restore();
        }

        if (activePortal) {
            ctx.save();
            ctx.fillStyle = "rgba(147, 51, 234, 0.4)";
            ctx.beginPath();
            ctx.arc(activePortal.x, activePortal.y, 25 + Math.sin(Date.now() / 150) * 4, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "rgba(192, 132, 252, 0.8)";
            ctx.beginPath();
            ctx.arc(activePortal.x, activePortal.y, 14 + Math.sin(Date.now() / 150) * -3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 12px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("🌀 성 앞 포탈", activePortal.x, activePortal.y + 4);
            ctx.restore();
        }

        drawKnight(ctx, player.x, player.y, player.facing, player.isMoving, player.animTimer, isFlipping, flipAngle);
        ctx.restore();
        return;
    } else if (gameState === "hospital") {
        drawHospitalInterior(ctx);
    } else if (gameState === "castle") {
        drawCastleInterior(ctx);
    } else if (gameState === "shop_interior") {
        drawShopInterior(ctx);
    } else if (gameState === "dungeon") {
        const fog = ensureFogArray(dungeonFloor);

        for (let r = 0; r < mapRows; r++) {
            for (let c = 0; c < mapCols; c++) {
                let tileX = c * tileSize;
                let tileY = r * tileSize;
                if (!fog || !fog[r] || !fog[r][c]) {
                    // 스타크래프트식 미탐험 검은 안개
                    ctx.fillStyle = "#02040a";
                    ctx.fillRect(tileX, tileY, tileSize, tileSize);
                    continue;
                }
                if (dungeonMap[r][c] === 1) {
                    ctx.fillStyle = "#1e293b";
                    ctx.fillRect(tileX, tileY, tileSize, tileSize);
                    ctx.fillStyle = "#334155";
                    ctx.fillRect(tileX + 2, tileY + 2, tileSize - 4, tileSize - 8);
                    ctx.fillStyle = "#475569";
                    ctx.fillRect(tileX + 4, tileY + 4, tileSize - 8, 6);
                } else {
                    ctx.fillStyle = "#0f172a";
                    ctx.fillRect(tileX, tileY, tileSize, tileSize);
                    ctx.fillStyle = "#1e293b";
                    ctx.fillRect(tileX + 2, tileY + 2, tileSize - 4, tileSize - 4);
                }
            }
        }

        for (let chest of dungeonChests) {
            if (isTileRevealed(dungeonFloor, chest.col, chest.row)) {
                drawTreasureChest(ctx, chest.x, chest.y, chest.opened, 0.78);
            }
        }

        if (isTileRevealed(dungeonFloor, dungeonStairsUp.x, dungeonStairsUp.y)) {
            drawDungeonStairs(ctx, dungeonStairsUp.x, dungeonStairsUp.y, 'up');
        }
        if (isTileRevealed(dungeonFloor, dungeonExit.x, dungeonExit.y)) {
            drawDungeonStairs(ctx, dungeonExit.x, dungeonExit.y, 'down');
        }

        // 던전에 열려있는 타운포탈 표시
        if (linkedPortalPair && linkedPortalPair.dungeon && linkedPortalPair.dungeon.floor === dungeonFloor) {
            const dp = linkedPortalPair.dungeon;
            const pulse = Math.sin(Date.now() / 140) * 3;
            ctx.save();
            ctx.fillStyle = "rgba(14, 165, 233, 0.35)";
            ctx.beginPath();
            ctx.arc(dp.x, dp.y, 19 + pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
            ctx.beginPath();
            ctx.arc(dp.x, dp.y, 11 - pulse * 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#e0f2fe";
            ctx.font = "bold 9px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("포탈", dp.x, dp.y + 3);
            ctx.restore();
        }

        for (let m of dungeonMonsters) {
            if (isTileRevealed(dungeonFloor, m.col, m.row)) {
                drawPapercraftMonster(ctx, m.x, m.y, m.baseName, 0.52);
            }
        }
    }

    if (gameState === "dungeon") {
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.scale(0.72, 0.72);
        drawKnight(ctx, 0, 0, player.facing, player.isMoving, player.animTimer, isFlipping, flipAngle);
        ctx.restore();
    } else {
        drawKnight(ctx, player.x, player.y, player.facing, player.isMoving, player.animTimer, isFlipping, flipAngle);
    }
}

function gameLoop() {
    update();
    draw();
    updateUI();
    requestAnimationFrame(gameLoop);
}

window.addEventListener('DOMContentLoaded', () => {
    document.getElementById("loginModal").style.display = "flex";
});

requestAnimationFrame(gameLoop);
