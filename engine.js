// engine.js - 게임 루프, 멀티 유저 세이브 시스템, Web Audio 효과음, 실내 맵 이동 및 전투 패널티 엔진

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

function resizeCanvas() {
    canvas.width = 800;
    canvas.height = 450;
}
resizeCanvas();

// 2 & 3. Web Audio API 효과음 시스템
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
            // 타격 효과음 (묵직한 칼날 타격 및 슬래시 사운드)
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

            // 임팩트 노이즈 버스트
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
            // 화염구 마법 폭발음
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
            // 상자 열릴 때 경쾌하고 신비로운 팡파르 아르페지오 (C5 -> E5 -> G5 -> C6)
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
            // 병원 치료 회복음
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
        } else if (type === 'defeat') {
            // 패배 하강음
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
    maxExp: 30
};

let currentUsername = "";

function getPlayerAtk() {
    let eqAtk = 0;
    for (let slot in equipment) {
        if (equipment[slot] && equipment[slot].stats && equipment[slot].stats.atk) {
            eqAtk += equipment[slot].stats.atk;
        }
    }
    return player.baseAtk + eqAtk + (enhanceLevels.atk.count * 5);
}

function getPlayerDef() {
    let eqDef = 0;
    for (let slot in equipment) {
        if (equipment[slot] && equipment[slot].stats && equipment[slot].stats.def) {
            eqDef += equipment[slot].stats.def;
        }
    }
    return player.baseDef + eqDef + (enhanceLevels.def.count * 3);
}

function getPlayerMaxHp() {
    let eqHp = 0;
    for (let slot in equipment) {
        if (equipment[slot] && equipment[slot].stats && equipment[slot].stats.hp) {
            eqHp += equipment[slot].stats.hp;
        }
    }
    return 100 + ((player.level - 1) * 25) + eqHp + (enhanceLevels.hp.count * 30);
}

let currentLocation = "마을";
let gameState = "explore"; // "explore", "hospital", "castle", "dungeon", "battle", "shop"
let currentMonster = null;
let isFlipping = false;
let flipAngle = 0;
let battleInProgress = false;
let dungeonFloor = 1;
let lastStairsUsed = null;
let pendingBuildingEntry = null; // { type, name, cx, cy }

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

let enhanceLevels = {
    atk: { count: 0, baseCost: 50 },
    def: { count: 0, baseCost: 40 },
    hp: { count: 0, baseCost: 40 }
};

function getCost(type) {
    let item = enhanceLevels[type];
    return Math.floor(item.baseCost * Math.pow(1.4, item.count));
}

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

    document.getElementById("costAtk").innerText = getCost('atk');
    document.getElementById("costDef").innerText = getCost('def');
    document.getElementById("costHp").innerText = getCost('hp');
}

// 1. 유저 계정 및 개별 저장 시스템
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
        enhanceLevels: enhanceLevels,
        dungeonFloor: dungeonFloor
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
    
    if (d.equipment) equipment = d.equipment;
    if (d.inventory) inventory = d.inventory;
    if (d.enhanceLevels) enhanceLevels = d.enhanceLevels;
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
        // 기존 유저 로그인
        if (accounts[usernameInput].password === passwordInput) {
            document.getElementById("loginModal").style.display = "none";
            loadUserAccount(usernameInput);
        } else {
            errorEl.innerText = "❌ 암호가 일치하지 않습니다!";
        }
    } else {
        // 신규 유저 생성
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
                enhanceLevels: { atk: { count: 0, baseCost: 50 }, def: { count: 0, baseCost: 40 }, hp: { count: 0, baseCost: 40 } },
                dungeonFloor: 1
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

function updateInventoryUI() {
    const grid = document.getElementById("inventoryGrid");
    if (!grid) return;
    grid.innerHTML = "";
    for (let i = 0; i < inventory.length; i++) {
        let item = inventory[i];
        let slotDiv = document.createElement("div");
        slotDiv.className = "item-slot";
        if (item) {
            slotDiv.innerHTML = `${item.icon || '📦'}<span style="font-size:0.65em;">${item.name.slice(0,4)}</span>`;
            if (item.count > 1) {
                let countSpan = document.createElement("span");
                countSpan.innerText = item.count;
                countSpan.style.cssText = "position:absolute; bottom:1px; right:2px; font-size:0.65em; color:#d4a373;";
                slotDiv.appendChild(countSpan);
            }
            slotDiv.onclick = () => useOrEquipItem(i);
        }
        grid.appendChild(slotDiv);
    }

    for (let slot in equipment) {
        let item = equipment[slot];
        let slotEl = document.getElementById(`slot-${slot}`);
        if (!slotEl) continue;
        if (item) {
            slotEl.innerHTML = `${item.icon || '🛡️'}<span>${item.name.slice(0,3)}</span>`;
        } else {
            let defaultIcons = { head:'🧢', chest:'🎽', legs:'👖', boots:'👢', leftHand:'🛡️', rightHand:'⚔️', necklace:'📿', leftRing:'💍', rightRing:'💍' };
            let defaultNames = { head:'머리', chest:'가슴', legs:'다리', boots:'신발', leftHand:'왼손', rightHand:'오른손', necklace:'목걸이', leftRing:'왼반지', rightRing:'오른반지' };
            slotEl.innerHTML = `${defaultIcons[slot]}<span>${defaultNames[slot]}</span>`;
        }
    }
}

function openEquipModal() {
    updateInventoryUI();
    document.getElementById("equipModal").style.display = "flex";
}

function closeEquipModal() {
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

    if (item.type === 'scroll') {
        openTownPortalModal(index);
    } else if (['head', 'chest', 'legs', 'boots', 'leftHand', 'rightHand', 'necklace', 'leftRing', 'rightRing'].includes(item.type)) {
        let currentEquipped = equipment[item.type];
        equipment[item.type] = item;
        inventory[index] = currentEquipped || null;
        log(`🛡️ <b>${item.name}</b>을(를) 장착했습니다.`);
        updateInventoryUI();
        updateUI();
    }
}

function unequipItem(slot) {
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
        let item = inventory[pendingScrollIndex];
        if (item && item.count > 0) {
            item.count--;
            if (item.count <= 0) {
                inventory[pendingScrollIndex] = null;
            }
            log("📜 타운포탈 주문서를 사용하여 안전하게 마을로 순간이동했습니다!");
            currentLocation = "마을";
            gameState = "explore";
            player.x = 400;
            player.y = 225;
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

function buyTownPortalScroll() {
    if (player.gold >= 30) {
        player.gold -= 30;
        let success = addItemToInventory({ id: 'tp_scroll', name: '타운포탈 주문서', type: 'scroll', count: 1, maxStack: 20, icon: '📜' });
        if (success) {
            log("🛒 상점에서 타운포탈 주문서를 구매했습니다.");
        } else {
            player.gold += 30;
        }
        updateUI();
    } else {
        log("❌ 골드가 부족합니다! (필요: 30G)");
    }
}

function isPathClear(startX, startY, endX, endY) {
    let steps = Math.ceil(Math.hypot(endX - startX, endY - startY) / 6);
    for (let i = 1; i <= steps; i++) {
        let interpX = startX + (endX - startX) * (i / steps);
        let interpY = startY + (endY - startY) * (i / steps);
        let col = Math.floor(interpX / tileSize);
        let row = Math.floor(interpY / tileSize);
        if (col < 0 || col >= mapCols || row < 0 || row >= mapRows || dungeonMap[row][col] === 1) {
            return false;
        }
    }
    return true;
}

// 4. 이동 불가 타일 클릭 시 메시지 출력 없이 무시
function onViewportClick(e) {
    if (gameState === "battle" || gameState === "shop" || !currentUsername) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    if (gameState === "explore") {
        pendingBuildingEntry = null;

        // NPC 클릭 확인
        for (let npc of activeTownNPCs) {
            if (Math.hypot(clickX - npc.x, clickY - npc.y) < 30) {
                log(npc.dialog);
                return;
            }
        }

        // 건물 클릭 확인 (직접 걸어가서 입장)
        for (let b of buildings) {
            if (clickX >= b.x && clickX <= b.x + b.width && clickY >= b.y && clickY <= b.y + b.height) {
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
    }

    if (gameState === "hospital") {
        // 의사 NPC 클릭 시 치료
        if (Math.hypot(clickX - 400, clickY - 110) < 50) {
            interactWithDoctor();
            return;
        }
    }

    if (gameState === "castle") {
        // 국왕 NPC 클릭 시 대화
        if (Math.hypot(clickX - 400, clickY - 110) < 60) {
            interactWithKing();
            return;
        }
    }

    if (gameState === "dungeon") {
        let targetCol = Math.floor(clickX / tileSize);
        let targetRow = Math.floor(clickY / tileSize);
        if (targetCol >= 0 && targetCol < mapCols && targetRow >= 0 && targetRow < mapRows) {
            // 벽이거나 경로 막힘 시 조용히 무시 (더 이상 에러 메시지 띄우지 않음)
            if (dungeonMap[targetRow][targetCol] === 1 || !isPathClear(player.x, player.y, clickX, clickY)) {
                return;
            }
        } else {
            return;
        }
    }

    player.targetX = clickX;
    player.targetY = clickY;
    player.isMoving = true;
}

// 9. 병원 실내 치료 상호작용
function interactWithDoctor() {
    player.hp = getPlayerMaxHp();
    player.mp = player.maxMp;
    playSound('heal');
    log("🩺 <b>닥터 쿠키</b>: '상처 치료와 기력 보충이 모두 완료되었습니다! 건강히 모험하세요.' (HP/MP 완치)");
    updateUI();
}

// 10. 성 국왕 상호작용
function interactWithKing() {
    log("👑 <b>국왕 초코 3세</b>: '과자 왕국의 용사여! 지하 던전 깊은 곳의 몬스터를 물리치고 왕국의 평화를 되찾아주게!'");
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

// 8. 초보 던전 지하 1층 입장
function enterDungeon() {
    dungeonFloor = 1;
    dungeonFloors = {};
    gameState = "dungeon";
    loadDungeonFloor(dungeonFloor, player.level);
    
    let spawn = getSpawnTile();
    player.x = spawn.x * tileSize + tileSize / 2;
    player.y = spawn.y * tileSize + tileSize / 2;
    player.targetX = player.x;
    player.targetY = player.y;
    player.isMoving = false;
    lastStairsUsed = 'up';

    log(`🦇 초보 던전 <b>지하 1층</b>에 입장했습니다! 올라가는 계단으로 마을 복귀, 내려가는 계단으로 더 깊은 지하로 이동하세요.`);
    updateUI();
}

function nextDungeonFloor() {
    dungeonFloor++;
    gameState = "dungeon";
    loadDungeonFloor(dungeonFloor, player.level);

    let spawn = getSpawnTile();
    player.x = spawn.x * tileSize + tileSize / 2;
    player.y = spawn.y * tileSize + tileSize / 2;
    player.targetX = player.x;
    player.targetY = player.y;
    player.isMoving = false;
    lastStairsUsed = 'up';

    log(`⬇️ 초보 던전 <b>지하 ${dungeonFloor}층</b>으로 내려왔습니다!`);
    updateUI();
}

function prevDungeonFloor() {
    if (dungeonFloor > 1) {
        dungeonFloor--;
        gameState = "dungeon";
        loadDungeonFloor(dungeonFloor, player.level);
        player.x = dungeonExit.x * tileSize + tileSize / 2;
        player.y = dungeonExit.y * tileSize + tileSize / 2;
        player.targetX = player.x;
        player.targetY = player.y;
        player.isMoving = false;
        lastStairsUsed = 'down';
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
    document.getElementById("shopModal").style.display = "flex";
    updateUI();
}

function closeShop() {
    gameState = "explore";
    document.getElementById("shopModal").style.display = "none";
}

function enhanceItem(type) {
    let cost = getCost(type);
    if (player.gold >= cost) {
        player.gold -= cost;
        enhanceLevels[type].count++;

        if (type === 'atk') {
            log(`🛠️ 초코 검 강화 성공! 공격력이 5 증가했습니다.`);
        } else if (type === 'def') {
            log(`🛠️ 비스킷 방패 강화 성공! 방어력이 3 증가했습니다.`);
        } else if (type === 'hp') {
            player.hp = getPlayerMaxHp();
            log(`🛠️ 마법 비스킷 강화 성공! 최대 HP가 30 증가하고 완전 회복되었습니다.`);
        }
        updateUI();
        saveGame();
    } else {
        log(`❌ 골드가 부족합니다! (필요: ${cost}G)`);
    }
}

let activeMonsterIndex = -1;

function startBattle(monster, index) {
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
    if (!currentMonster) return;
    document.getElementById("monsterHpText").innerText = `${currentMonster.hp}/${currentMonster.maxHp}`;
    document.getElementById("monsterHpBar").style.width = `${Math.max(0, (currentMonster.hp / currentMonster.maxHp) * 100)}%`;
}

function battleAction(action) {
    if (!currentMonster || battleInProgress) return;

    if (action === 'attack') {
        playSound('hit'); // 타격 효과음
        let dmg = getPlayerAtk() + Math.floor(Math.random() * 5);
        currentMonster.hp -= dmg;
        log(`⚔️ 기사의 검격! ${currentMonster.name}에게 <b style="color:#d4a373">${dmg}</b>의 데미지를 입혔습니다.`);
    } else if (action === 'skill') {
        if (player.mp < 10) {
            log("❌ 마나가 부족합니다!");
            return;
        }
        playSound('skill'); // 마법 효과음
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
        handleDefeat();
        return;
    }
    updateUI();
}

function handleVictory() {
    battleInProgress = true;
    document.getElementById("battleActions").style.display = "none";
    
    const resultBox = document.getElementById("battleResultBox");
    resultBox.innerHTML = `<span style="color: #d4a373; font-size: 1.4em;">🎉 승리!</span>`;

    let earnedGold = currentMonster.gold * dungeonFloor;
    let earnedExp = currentMonster.exp * dungeonFloor;
    player.gold += earnedGold;
    player.exp += earnedExp;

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

    log(`🎉 <b>${currentMonster.name}</b>을(를) 처치했습니다! (+${earnedGold}G, +${earnedExp}EXP)`);
    saveGame();

    setTimeout(() => {
        endBattle(true);
    }, 2800);
}

// 6. 패배 시 가진 돈의 50% 분실 및 10% 확률로 인벤토리 아이템 1개 분실
function handleDefeat() {
    battleInProgress = true;
    playSound('defeat');
    document.getElementById("battleActions").style.display = "none";
    
    let resultBox = document.getElementById("battleResultBox");
    resultBox.innerHTML = `<span style="color: #dc2626; font-size: 1.4em;">💀 패배...</span>`;

    // 골드 50% 분실
    let lostGold = Math.floor(player.gold / 2);
    player.gold -= lostGold;

    // 10% 확률로 인벤토리 아이템 1개 분실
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

function startPaperFlip() {
    isFlipping = true;
    flipAngle = 0;
}

function update() {
    if (gameState === "explore" && pendingBuildingEntry) {
        let b = pendingBuildingEntry;
        if (Math.hypot(player.x - b.cx, player.y - b.cy) < 30) {
            pendingBuildingEntry = null;
            player.isMoving = false;
            if (b.type === "shop") {
                openShop();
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

    // 병원 / 성 내부에서 출구 문에 닿으면 마을 복귀
    if (gameState === "hospital" || gameState === "castle") {
        if (player.y >= 360 && player.x >= 350 && player.x <= 450) {
            exitToTown();
            return;
        }
    }

    if (player.isMoving) {
        let nextX = player.targetX;
        let nextY = player.targetY;

        if (gameState === "dungeon") {
            let targetCol = Math.floor(nextX / tileSize);
            let targetRow = Math.floor(nextY / tileSize);
            if (targetCol >= 0 && targetCol < mapCols && targetRow >= 0 && targetRow < mapRows) {
                if (dungeonMap[targetRow][targetCol] === 1) {
                    player.isMoving = false;
                    return;
                }
            }
        }

        const dx = nextX - player.x;
        const dy = nextY - player.y;
        const dist = Math.hypot(dx, dy);

        if (dist < player.speed) {
            player.x = nextX;
            player.y = nextY;
            player.isMoving = false;
        } else {
            const newFacing = dx >= 0 ? 'right' : 'left';
            if (newFacing !== player.facing) {
                player.facing = newFacing;
                startPaperFlip();
            }
            player.x += (dx / dist) * player.speed;
            player.y += (dy / dist) * player.speed;
            player.animTimer += 0.15;
        }

        if (gameState === "dungeon") {
            for (let i = dungeonMonsters.length - 1; i >= 0; i--) {
                let m = dungeonMonsters[i];
                let mDist = Math.hypot(player.x - m.x, player.y - m.y);
                if (mDist < 28) {
                    player.isMoving = false;
                    startBattle(m, i);
                    break;
                }
            }

            for (let i = 0; i < dungeonChests.length; i++) {
                let chest = dungeonChests[i];
                if (!chest.opened && Math.hypot(player.x - chest.x, player.y - chest.y) < 28) {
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

            if (distToUp > 40 && distToDown > 40) {
                lastStairsUsed = null;
            }

            if (distToUp < 25 && lastStairsUsed !== 'up') {
                player.isMoving = false;
                lastStairsUsed = 'up';
                prevDungeonFloor();
                return;
            }

            if (distToDown < 25 && lastStairsUsed !== 'down') {
                player.isMoving = false;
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

// 3. 상자 열릴 때 사운드 재생 & 루팅
function openTreasureChest() {
    playSound('chest');
    let lootPool = [
        { id: 'eq_sword', name: '빛나는 초코검', type: 'rightHand', stats: { atk: 8 }, icon: '⚔️' },
        { id: 'eq_shield', name: '비스킷 방패', type: 'leftHand', stats: { def: 5 }, icon: '🛡️' },
        { id: 'eq_helm', name: '캔디 투구', type: 'head', stats: { def: 4, hp: 20 }, icon: '🧢' },
        { id: 'tp_scroll', name: '타운포탈 주문서', type: 'scroll', count: 2, maxStack: 20, icon: '📜' },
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

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (gameState === "explore") {
        // 잔디 바닥
        ctx.fillStyle = "#3f6212";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 11. 더블 4거리 길 구조 (메인 가로 대로 + 세로 교차로 2개 = 4거리 2개)
        ctx.fillStyle = "#713f12";
        ctx.fillRect(0, 195, canvas.width, 60); // 가로 도로
        ctx.fillRect(215, 0, 60, canvas.height); // 세로 교차로 1
        ctx.fillRect(495, 0, 60, canvas.height); // 세로 교차로 2

        // 도로 내부 부드러운 자갈길
        ctx.fillStyle = "#a16207";
        ctx.fillRect(0, 200, canvas.width, 50);
        ctx.fillRect(220, 0, 50, canvas.height);
        ctx.fillRect(500, 0, 50, canvas.height);

        // 4거리 교차점 중앙 광장 무늬
        ctx.fillStyle = "#ca8a04";
        ctx.fillRect(220, 200, 50, 50);
        ctx.fillRect(500, 200, 50, 50);

        // 마을 건물 렌더링
        for (let b of buildings) {
            drawPapercraftBuilding(ctx, b);
        }

        // 12. 마을 과자 NPC 렌더링
        for (let npc of activeTownNPCs) {
            drawTownNPC(ctx, npc);
        }
    } else if (gameState === "hospital") {
        // 9. 병원 내부 맵
        drawHospitalInterior(ctx);
    } else if (gameState === "castle") {
        // 10. 성 내부 맵
        drawCastleInterior(ctx);
    } else if (gameState === "dungeon") {
        for (let r = 0; r < mapRows; r++) {
            for (let c = 0; c < mapCols; c++) {
                let tileX = c * tileSize;
                let tileY = r * tileSize;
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

        // 4. 보물상자 렌더링
        for (let chest of dungeonChests) {
            drawTreasureChest(ctx, chest.x, chest.y, chest.opened);
        }

        // 5. 3D 올라가는 계단 & 내려가는 계단 드로잉
        drawDungeonStairs(ctx, dungeonStairsUp.x, dungeonStairsUp.y, 'up');
        drawDungeonStairs(ctx, dungeonExit.x, dungeonExit.y, 'down');

        for (let m of dungeonMonsters) {
            drawPapercraftMonster(ctx, m.x, m.y, m.baseName, 0.7);
        }
    }

    drawKnight(ctx, player.x, player.y, player.facing, player.isMoving, player.animTimer, isFlipping, flipAngle);
}

function gameLoop() {
    update();
    draw();
    updateUI();
    requestAnimationFrame(gameLoop);
}

// 초기화: 첫 시작 시 로그인 모달 띄우기
window.addEventListener('DOMContentLoaded', () => {
    document.getElementById("loginModal").style.display = "flex";
});

requestAnimationFrame(gameLoop);
