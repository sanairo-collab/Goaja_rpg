// map.js - 마을 지도(더블 4거리), 2단 케이크 성, 병원/성 실내 맵, 던전 미로 및 3D 계단/상자 드로잉

// 11. 마을 건물 (크기를 아담하게 조절하고 기능 없는 예쁜 집 추가)
const buildings = [
    { x: 80,  y: 90,  width: 95,  height: 85,  name: "비스킷 상점", type: "shop",     color: "#2563eb", topColor: "#1d4ed8" },
    { x: 260, y: 90,  width: 90,  height: 85,  name: "쿠키 병원",   type: "hospital", color: "#dc2626", topColor: "#b91c1c" },
    { x: 615, y: 60,  width: 130, height: 115, name: "초코 왕궁",   type: "castle",   color: "#78350f", topColor: "#451a03" },
    { x: 85,  y: 275, width: 90,  height: 75,  name: "와플 하우스", type: "house",    color: "#d97706", topColor: "#b45309", desc: "달콤한 버터 향기가 솔솔 풍기는 평화로운 과자 민가입니다." },
    { x: 265, y: 275, width: 90,  height: 75,  name: "마카롱 빌라", type: "house",    color: "#ec4899", topColor: "#be185d", desc: "알록달록한 마카롱 장식이 돋보이는 주민들의 쉼터입니다." },
    { x: 620, y: 265, width: 115, height: 95,  name: "초보 던전",   type: "dungeon",  color: "#334155", topColor: "#1e293b" }
];
// 12. 마을 방문 시 랜덤 배치되는 과자 NPC 풀
const townNPCPool = [
    { name: "마카롱 할아버지", type: "macaron", dialog: "👴 허허, 초보 던전 지하 깊은 곳에는 달콤한 보물상자가 숨겨져 있다더군." },
    { name: "딸기웨하스 소녀", type: "wafer", dialog: "👧 오늘도 평화로운 과자 왕국이에요! 용사님, 다치지 마시고 힘내세요!" },
    { name: "초코칩 꼬마", type: "chocochip", dialog: "👦 나도 크면 용사님처럼 멋진 초코 검을 들고 모험을 떠날 거예요!" },
    { name: "바닐라 음유시인", type: "bard", dialog: "🎵 바삭바삭~ 달콤한 과자 왕국의 평화를 지키는 용사의 노래를 들려드립니다~" },
    { name: "생크림 요정", type: "fairy", dialog: "✨ 모험가님에게 부드럽고 달콤한 생크림의 가호가 깃들기를!" }
];

let activeTownNPCs = [];

function refreshTownNPCs() {
    activeTownNPCs = [];
    const count = Math.random() < 0.5 ? 1 : 2; // 1~2명 랜덤
    const positions = [
        { x: 230, y: 215 },
        { x: 510, y: 215 },
        { x: 230, y: 340 },
        { x: 510, y: 130 }
    ];
    let shuffledPool = [...townNPCPool].sort(() => Math.random() - 0.5);
    let shuffledPos = [...positions].sort(() => Math.random() - 0.5);

    for (let i = 0; i < count; i++) {
        activeTownNPCs.push({
            ...shuffledPool[i],
            x: shuffledPos[i].x,
            y: shuffledPos[i].y
        });
    }
}

let dungeonMap = [];
let dungeonMonsters = [];
let dungeonChests = []; // { x, y, opened }
let dungeonExit = { x: 0, y: 0 };
let dungeonStairsUp = { x: 1, y: 1 };
const tileSize = 50;
const mapCols = 15;
const mapRows = 9;
let dungeonFloors = {};

// 층별 고정 난이도용 기본 몬스터 스탯 (지하 1층은 쉽게, 내려갈수록 완만하게 상승)
const monsterTypes = [
    { name: "초코칩 슬라임", hp: 28, atk: 5, gold: 18, exp: 14 },
    { name: "마시멜로우 고블린", hp: 46, atk: 8, gold: 28, exp: 22 },
    { name: "빼빼로 해골 전사", hp: 72, atk: 12, gold: 42, exp: 34 },
    { name: "왕관 초코 드래곤", hp: 115, atk: 17, gold: 75, exp: 58 }
];

// 층수에 따라 출현 몬스터를 단계적으로 해금 (갑작스러운 난이도 급상승 방지)
function selectWeightedMonsterType(floor) {
    let rand = Math.random() * 100;
    if (floor === 1) {
        return 0; // 지하 1층: 초코칩 슬라임만 등장 (입문용)
    } else if (floor === 2) {
        return rand < 65 ? 0 : 1; // 지하 2층: 슬라임 / 고블린
    } else if (floor === 3) {
        if (rand < 30) return 0;
        if (rand < 85) return 1;
        return 2; // 지하 3층부터 해골 전사 소량 등장
    } else if (floor === 4) {
        if (rand < 15) return 0;
        if (rand < 60) return 1;
        return 2;
    } else if (floor === 5) {
        if (rand < 25) return 1;
        if (rand < 80) return 2;
        return 3; // 지하 5층부터 드래곤 등장
    } else if (floor <= 7) {
        if (rand < 15) return 1;
        if (rand < 60) return 2;
        return 3;
    } else {
        if (rand < 40) return 2;
        return 3;
    }
}

// 던전 층 생성 (플레이어 레벨과 무관하게 층수 기준으로 몬스터 레벨/스탯 고정)
function generateDungeonMazeForFloor(floor) {
    let map = [];
    for (let r = 0; r < mapRows; r++) {
        let row = [];
        for (let c = 0; c < mapCols; c++) {
            row.push(1);
        }
        map.push(row);
    }

    let startX = 1, startY = 1;
    map[startY][startX] = 0;

    let stack = [{x: startX, y: startY}];
    while (stack.length > 0) {
        let current = stack[stack.length - 1];
        let neighbors = [];
        let dirs = [{x:0, y:-2}, {x:0, y:2}, {x:-2, y:0}, {x:2, y:0}];
        for (let d of dirs) {
            let nx = current.x + d.x;
            let ny = current.y + d.y;
            if (nx > 0 && nx < mapCols - 1 && ny > 0 && ny < mapRows - 1) {
                if (map[ny][nx] === 1) {
                    neighbors.push({x: nx, y: ny, mx: current.x + d.x/2, my: current.y + d.y/2});
                }
            }
        }
        if (neighbors.length > 0) {
            let next = neighbors[Math.floor(Math.random() * neighbors.length)];
            map[next.my][next.mx] = 0;
            map[next.y][next.x] = 0;
            stack.push({x: next.x, y: next.y});
        } else {
            stack.pop();
        }
    }

    map[1][1] = 0;
    map[1][2] = 0;
    map[2][1] = 0;
    let stairsUp = { x: 1, y: 1 };

    let exit = { x: mapCols - 2, y: mapRows - 2 };
    map[exit.y][exit.x] = 0;
    map[exit.y][exit.x - 1] = 0;
    map[exit.y - 1][exit.x] = 0;

    let monsters = [];
    const numMonsters = 5; // 2배 넓어진 맵에 맞춰 층당 5마리 배치
    // 층별 고정 배율: 지하 1층 = 1.00, 매 층 +18% 완만 상승 (플레이어 레벨 무관)
    const monsterLevel = floor;
    const scale = 1 + (floor - 1) * 0.18;

    let placed = 0;
    let attempts = 0;
    while (placed < numMonsters && attempts < 200) {
        attempts++;
        let rx = Math.floor(Math.random() * (mapCols - 2)) + 1;
        let ry = Math.floor(Math.random() * (mapRows - 2)) + 1;
        const occupied = monsters.some(m => m.col === rx && m.row === ry);
        const nearStart = Math.abs(rx - 1) + Math.abs(ry - 1) <= 1;
        if (map[ry][rx] === 0 && !nearStart && !occupied && !(rx === exit.x && ry === exit.y)) {
            const monsterTypeIdx = selectWeightedMonsterType(floor);
            const base = monsterTypes[monsterTypeIdx];
            const finalHp = Math.round(base.hp * scale);
            const finalAtk = Math.round(base.atk * scale);
            const finalGold = Math.round(base.gold * scale);
            const finalExp = Math.round(base.exp * scale);
            monsters.push({
                x: rx * tileSize + tileSize / 2,
                y: ry * tileSize + tileSize / 2,
                col: rx,
                row: ry,
                level: monsterLevel,
                name: `${base.name} (Lv.${monsterLevel})`,
                baseName: base.name,
                hp: finalHp,
                maxHp: finalHp,
                atk: finalAtk,
                gold: finalGold,
                exp: finalExp
            });
            placed++;
        }
    }

    // 7. 상자는 3층(지하 3층)부터 1%씩 확률 증가, 층당 최대 1개 스폰
    let chests = [];
    if (floor >= 3) {
        // 지하 3층 = 1%, 지하 4층 = 2%, 지하 5층 = 3%...
        const chestSpawnRate = (floor - 2) * 0.01;
        if (Math.random() < chestSpawnRate) {
            let cAttempts = 0;
            while (cAttempts < 100) {
                cAttempts++;
                let cx = Math.floor(Math.random() * (mapCols - 2)) + 1;
                let cy = Math.floor(Math.random() * (mapRows - 2)) + 1;
                let isReserved = (cx === 1 && cy === 1) || (cx === exit.x && cy === exit.y);
                let onMonster = monsters.some(m => m.col === cx && m.row === cy);

                if (map[cy][cx] === 0 && !isReserved && !onMonster) {
                    chests.push({
                        x: cx * tileSize + tileSize / 2,
                        y: cy * tileSize + tileSize / 2,
                        col: cx,
                        row: cy,
                        opened: false
                    });
                    break; // 한 층에 최대 1개
                }
            }
        }
    }

    dungeonFloors[floor] = {
        map: map,
        monsters: monsters,
        chests: chests,
        stairsUp: stairsUp,
        exit: exit
    };

    dungeonMap = map;
    dungeonMonsters = monsters;
    dungeonChests = chests;
    dungeonStairsUp = stairsUp;
    dungeonExit = exit;
}

// 8. 지하 1층, 지하 2층 등 지하 던전 표기
function loadDungeonFloor(floor) {
    currentLocation = `초보 던전 지하 ${floor}층`;
    gameState = "dungeon";

    if (!dungeonFloors[floor]) {
        generateDungeonMazeForFloor(floor);
    } else {
        let data = dungeonFloors[floor];
        dungeonMap = data.map;
        dungeonMonsters = data.monsters;
        dungeonChests = data.chests;
        dungeonStairsUp = data.stairsUp;
        dungeonExit = data.exit;
    }
}

function getSpawnTile() {
    let candidates = [{x: 1, y: 2}, {x: 2, y: 1}, {x: 2, y: 2}];
    for (let c of candidates) {
        if (c.x < mapCols && c.y < mapRows && dungeonMap[c.y] && dungeonMap[c.y][c.x] === 0) {
            return c;
        }
    }
    return {x: 1, y: 1};
}


// ═══════════════════════════════════════════════════════════════
// TOWN LANDSCAPE – 마을 지형 전체 렌더링
// ═══════════════════════════════════════════════════════════════

function drawTownLandscape(ctx, timer) {
    const w = 800, h = 450;

    // 잔디밭 그라디언트
    const grassGrad = ctx.createLinearGradient(0, 0, 0, h);
    grassGrad.addColorStop(0, "#4d7c0f");
    grassGrad.addColorStop(1, "#3f6212");
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, 0, w, h);

    // 잔디 질감
    ctx.fillStyle = "rgba(101,163,13,0.35)";
    for (let gx = 30; gx < w; gx += 80)
        for (let gy = 25; gy < h; gy += 70) {
            ctx.fillRect(gx, gy, 8, 3);
            ctx.fillRect(gx + 4, gy - 3, 3, 6);
        }

    // 도로 기단 (어두운 흙)
    ctx.fillStyle = "#5c3317";
    ctx.fillRect(0, 193, w, 64);
    ctx.fillRect(178, 0, 64, h);
    ctx.fillRect(548, 0, 64, h);
    ctx.fillRect(358, 70, 84, 130);
    ctx.beginPath();
    ctx.arc(400, 225, 66, 0, Math.PI * 2);
    ctx.fill();

    // 도로 자갈면 그라디언트
    const roadGrad = ctx.createLinearGradient(0, 195, 0, 255);
    roadGrad.addColorStop(0,   "#a16207");
    roadGrad.addColorStop(0.5, "#b45309");
    roadGrad.addColorStop(1,   "#92400e");
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, 196, w, 58);
    ctx.fillRect(181, 0, 58, h);
    ctx.fillRect(551, 0, 58, h);
    ctx.fillRect(361, 72, 78, 128);

    // 광장 원형 석조
    ctx.beginPath(); ctx.arc(400, 225, 62, 0, Math.PI * 2);
    ctx.fillStyle = "#ca8a04"; ctx.fill();
    ctx.beginPath(); ctx.arc(400, 225, 42, 0, Math.PI * 2);
    ctx.fillStyle = "#d97706"; ctx.fill();

    // 자갈돌 패턴
    ctx.fillStyle = "rgba(254,240,138,0.22)";
    for (let rx = 10; rx < w; rx += 28) {
        ctx.fillRect(rx,      204, 18, 10);
        ctx.fillRect(rx + 12, 220, 18, 10);
        ctx.fillRect(rx,      236, 18, 10);
    }
    for (let ry = 10; ry < h; ry += 24) {
        ctx.fillRect(190, ry,      16, 8);
        ctx.fillRect(212, ry + 12, 16, 8);
        ctx.fillRect(560, ry,      16, 8);
        ctx.fillRect(582, ry + 12, 16, 8);
    }
    ctx.fillStyle = "#78350f";
    for (let ex = 0; ex < w; ex += 20) {
        ctx.fillRect(ex, 194, 10, 2);
        ctx.fillRect(ex, 254, 10, 2);
    }

    // 꽃밭
    drawFlowerBed(ctx, 40, 205); drawFlowerBed(ctx, 40, 245);
    drawFlowerBed(ctx, 300, 205); drawFlowerBed(ctx, 480, 205);
    drawFlowerBed(ctx, 740, 205);

    // 울타리
    drawWoodFence(ctx, 80, 255, 95);
    drawWoodFence(ctx, 260, 255, 95);

    // 분수대
    drawTownFountain(ctx, 400, 145, timer);

    // 나무
    drawFantasyTree(ctx, 35, 60, 26);
    drawFantasyTree(ctx, 210, 50, 22);
    drawFantasyTree(ctx, 385, 45, 20);
    drawFantasyTree(ctx, 580, 45, 24);
    drawFantasyTree(ctx, 765, 45, 28);
    drawFantasyTree(ctx, 35, 395, 26);
    drawFantasyTree(ctx, 210, 400, 22);
    drawFantasyTree(ctx, 520, 395, 24);
    drawFantasyTree(ctx, 765, 400, 28);

    // 가로등
    [165,255,345,455,535,625].forEach(lx => drawStreetLamp(ctx, lx, 185));
    [165,255,535].forEach(lx => drawStreetLamp(ctx, lx, 265));

    // 이정표
    drawTownSignpost(ctx, 345, 235);
}

function drawFlowerBed(ctx, x, y) {
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    ctx.beginPath(); ctx.ellipse(x, y, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
    const cols = ["#f43f5e","#fbbf24","#ffffff","#ec4899","#38bdf8"];
    for (let i = 0; i < 5; i++) {
        const fx = x + Math.cos(i * 1.25) * 10, fy = y + Math.sin(i * 1.25) * 5;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
}

function drawWoodFence(ctx, startX, y, len) {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(startX, y, len, 3);
    ctx.fillRect(startX, y + 6, len, 3);
    for (let fx = startX; fx <= startX + len; fx += 16) {
        ctx.fillStyle = "#b45309"; ctx.fillRect(fx, y - 4, 4, 16);
        ctx.fillStyle = "#d97706"; ctx.fillRect(fx + 1, y - 3, 2, 14);
        ctx.fillStyle = "#78350f";
        ctx.beginPath(); ctx.moveTo(fx, y-4); ctx.lineTo(fx+2, y-8); ctx.lineTo(fx+4, y-4); ctx.fill();
    }
}

function drawTownFountain(ctx, cx, cy, timer) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath(); ctx.ellipse(cx, cy+8, 42, 22, 0, 0, Math.PI*2); ctx.fill();

    ctx.fillStyle = "#475569"; ctx.beginPath(); ctx.ellipse(cx, cy, 38, 20, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#94a3b8"; ctx.beginPath(); ctx.ellipse(cx, cy-2, 36, 18, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.ellipse(cx, cy-3, 34, 16, 0, 0, Math.PI*2); ctx.fill();

    ctx.fillStyle = "#0284c7"; ctx.beginPath(); ctx.ellipse(cx, cy-3, 31, 14, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.ellipse(cx, cy-3, 25, 10, 0, 0, Math.PI*2); ctx.fill();

    const wave = Math.sin(Date.now() / 250) * 3;
    ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(cx, cy-3, 15+wave, 6+wave*0.4, 0, 0, Math.PI*2); ctx.stroke();

    ctx.fillStyle = "#475569"; ctx.fillRect(cx-5, cy-22, 10, 20);
    ctx.fillStyle = "#94a3b8"; ctx.fillRect(cx-3, cy-20, 6, 18);
    ctx.fillStyle = "#cbd5e1"; ctx.beginPath(); ctx.ellipse(cx, cy-22, 14, 6, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.ellipse(cx, cy-23, 11, 4, 0, 0, Math.PI*2); ctx.fill();

    const waterH = 12 + Math.sin(Date.now() / 150) * 3;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx-1.5, cy-22-waterH, 3, waterH);
    ctx.beginPath();
    ctx.arc(cx-4, cy-20-waterH*0.7, 2, 0, Math.PI*2);
    ctx.arc(cx+4, cy-20-waterH*0.7, 2, 0, Math.PI*2);
    ctx.arc(cx, cy-24-waterH, 2.5, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
}

function drawFantasyTree(ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath(); ctx.ellipse(x, y+r+4, r*0.9, r*0.35, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#451a03"; ctx.fillRect(x-5, y, 10, r+4);
    ctx.fillStyle = "#78350f"; ctx.fillRect(x-3, y+2, 6, r+2);
    ctx.fillStyle = "#14532d"; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#166534"; ctx.beginPath(); ctx.arc(x-3, y-3, r*0.85, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.arc(x-6, y-6, r*0.65, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(x-r*0.4, y+r*0.2, 3, 0, Math.PI*2);
    ctx.arc(x+r*0.5, y-r*0.1, 3, 0, Math.PI*2);
    ctx.arc(x+r*0.1, y+r*0.4, 2.5, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
}

function drawStreetLamp(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = "#0f172a"; ctx.fillRect(x-4, y+10, 8, 3);
    ctx.fillStyle = "#334155"; ctx.fillRect(x-1.5, y-18, 3, 28);
    ctx.fillStyle = "#0f172a";
    ctx.beginPath(); ctx.moveTo(x-6,y-18); ctx.lineTo(x,y-24); ctx.lineTo(x+6,y-18); ctx.fill();
    ctx.fillStyle = "rgba(251,191,36,0.25)";
    ctx.beginPath(); ctx.arc(x, y-14, 12, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#fbbf24"; ctx.fillRect(x-3.5, y-18, 7, 7);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(x-1.5, y-16, 3, 3);
    ctx.restore();
}

function drawTownSignpost(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = "#451a03"; ctx.fillRect(x-2, y, 4, 20);
    ctx.fillStyle = "#b45309"; ctx.fillRect(x-16, y+2, 32, 8);
    ctx.fillStyle = "#fef08a"; ctx.font = "bold 7px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("← 상점  ↔  성 →", x, y+8);
    ctx.restore();
}

// ═══════════════════════════════════════════════════════════════
// TOWN BUILDINGS – 건물 드로잉 업그레이드
// ═══════════════════════════════════════════════════════════════

function drawPapercraftBuilding(ctx, b) {
    ctx.save();

    // 바닥 그림자
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.fillRect(b.x+8, b.y+8, b.width, b.height);

    if (b.type === "castle") {
        // ── 초코 왕궁 ──────────────────────────────────────────
        ctx.fillStyle = "#3b1704"; ctx.fillRect(b.x, b.y+40, b.width, b.height-40);
        ctx.fillStyle = "#5c2406"; ctx.fillRect(b.x+4, b.y+44, b.width-8, b.height-48);
        // 흉벽
        ctx.fillStyle = "#78350f";
        for (let i = 0; i < 6; i++) ctx.fillRect(b.x+4+i*21, b.y+34, 12, 10);
        // 상단 2단 본관
        ctx.fillStyle = "#451a03"; ctx.fillRect(b.x+22, b.y+10, b.width-44, 34);
        ctx.fillStyle = "#92400e"; ctx.fillRect(b.x+26, b.y+14, b.width-52, 28);
        for (let i = 0; i < 4; i++) { ctx.fillStyle = "#fbbf24"; ctx.fillRect(b.x+28+i*19, b.y+4, 10, 8); }
        // 첨탑
        ctx.fillStyle = "#78350f";
        ctx.fillRect(b.x+6, b.y+12, 16, 26);
        ctx.fillRect(b.x+b.width-22, b.y+12, 16, 26);
        ctx.fillStyle = "#991b1b";
        ctx.beginPath(); ctx.moveTo(b.x+6,b.y+12); ctx.lineTo(b.x+14,b.y-4); ctx.lineTo(b.x+22,b.y+12); ctx.fill();
        ctx.beginPath(); ctx.moveTo(b.x+b.width-22,b.y+12); ctx.lineTo(b.x+b.width-14,b.y-4); ctx.lineTo(b.x+b.width-6,b.y+12); ctx.fill();
        // 깃발
        ctx.fillStyle="#ef4444"; ctx.fillRect(b.x+14,b.y-12,12,8); ctx.fillRect(b.x+b.width-14,b.y-12,12,8);
        ctx.fillStyle="#fef08a"; ctx.fillRect(b.x+14,b.y-12,2,14); ctx.fillRect(b.x+b.width-14,b.y-12,2,14);
        // 아치 대문
        ctx.fillStyle="#0f172a"; ctx.fillRect(b.x+b.width/2-18, b.y+b.height-36, 36, 36);
        ctx.fillStyle="#fbbf24"; ctx.fillRect(b.x+b.width/2-14, b.y+b.height-32, 28, 32);
        ctx.fillStyle="#1e293b";
        for (let gx=-10; gx<=10; gx+=5) ctx.fillRect(b.x+b.width/2+gx, b.y+b.height-30, 2, 30);
        for (let gy=6; gy<=26; gy+=6)   ctx.fillRect(b.x+b.width/2-12, b.y+b.height-gy, 24, 2);

    } else if (b.type === "hospital") {
        // ── 쿠키 병원 ──────────────────────────────────────────
        ctx.fillStyle="#991b1b"; ctx.fillRect(b.x,b.y,b.width,b.height);
        ctx.fillStyle="#f8fafc"; ctx.fillRect(b.x+4,b.y+4,b.width-8,b.height-8);
        ctx.fillStyle="#dc2626"; ctx.fillRect(b.x-4,b.y-10,b.width+8,16);
        // 십자가
        ctx.fillStyle="#ef4444"; ctx.fillRect(b.x+b.width/2-4,b.y+8,8,22); ctx.fillRect(b.x+b.width/2-11,b.y+15,22,8);
        ctx.fillStyle="#ffffff"; ctx.fillRect(b.x+b.width/2-2,b.y+10,4,18); ctx.fillRect(b.x+b.width/2-9,b.y+17,18,4);
        // 창문
        ctx.fillStyle="#38bdf8"; ctx.fillRect(b.x+12,b.y+36,18,16); ctx.fillRect(b.x+b.width-30,b.y+36,18,16);
        ctx.fillStyle="#ffffff";
        ctx.fillRect(b.x+20,b.y+36,2,16); ctx.fillRect(b.x+12,b.y+43,18,2);
        ctx.fillRect(b.x+b.width-22,b.y+36,2,16); ctx.fillRect(b.x+b.width-30,b.y+43,18,2);
        // 허브화분
        ctx.fillStyle="#16a34a"; ctx.fillRect(b.x+10,b.y+52,22,4); ctx.fillRect(b.x+b.width-32,b.y+52,22,4);
        // 출입문
        ctx.fillStyle="#1e293b"; ctx.fillRect(b.x+b.width/2-13,b.y+b.height-28,26,28);
        ctx.fillStyle="#3b82f6"; ctx.fillRect(b.x+b.width/2-10,b.y+b.height-25,20,25);
        ctx.fillStyle="#fbbf24"; ctx.fillRect(b.x+b.width/2+5,b.y+b.height-14,3,3);

    } else if (b.type === "shop") {
        // ── 비스킷 상점 ────────────────────────────────────────
        ctx.fillStyle="#1e3a8a"; ctx.fillRect(b.x,b.y,b.width,b.height);
        ctx.fillStyle="#3b82f6"; ctx.fillRect(b.x+4,b.y+4,b.width-8,b.height-8);
        // 스트라이프 차양
        const sw = (b.width+10)/6;
        for (let i=0;i<6;i++) {
            ctx.fillStyle = i%2===0 ? "#ef4444":"#fbbf24";
            ctx.fillRect(b.x-5+i*sw, b.y-10, sw, 14);
            ctx.fillStyle="rgba(0,0,0,0.15)"; ctx.fillRect(b.x-5+i*sw, b.y+2, sw, 3);
        }
        // 쇼윈도
        ctx.fillStyle="#1e293b"; ctx.fillRect(b.x+10,b.y+14,34,26);
        ctx.fillStyle="#0284c7"; ctx.fillRect(b.x+12,b.y+16,30,22);
        ctx.fillStyle="#fbbf24"; ctx.fillRect(b.x+16,b.y+20,4,14); ctx.fillRect(b.x+14,b.y+24,8,3);
        ctx.fillStyle="#f43f5e"; ctx.fillRect(b.x+28,b.y+24,8,10);
        ctx.fillStyle="#ffffff"; ctx.fillRect(b.x+30,b.y+21,4,3);
        // 출입문
        ctx.fillStyle="#1e293b"; ctx.fillRect(b.x+b.width-34,b.y+b.height-30,24,30);
        ctx.fillStyle="#b45309"; ctx.fillRect(b.x+b.width-31,b.y+b.height-27,18,27);
        ctx.fillStyle="#fbbf24"; ctx.fillRect(b.x+b.width-18,b.y+b.height-15,3,3);
        // 굴뚝
        ctx.fillStyle="#78350f"; ctx.fillRect(b.x+b.width-18,b.y-18,10,12);
        ctx.fillStyle="#d97706"; ctx.fillRect(b.x+b.width-19,b.y-20,12,3);

    } else if (b.type === "dungeon") {
        // ── 초보 던전 입구 ─────────────────────────────────────
        ctx.fillStyle="#090d16"; ctx.fillRect(b.x,b.y,b.width,b.height);
        ctx.fillStyle="#1e293b"; ctx.fillRect(b.x+4,b.y+4,b.width-8,b.height-8);
        ctx.fillStyle="#475569"; ctx.fillRect(b.x+10,b.y+12,25,4); ctx.fillRect(b.x+b.width-35,b.y+14,22,4);
        // 아치형 동굴 입구
        ctx.fillStyle="#020617";
        ctx.beginPath();
        ctx.arc(b.x+b.width/2, b.y+b.height-40, 22, Math.PI, 0);
        ctx.rect(b.x+b.width/2-22, b.y+b.height-40, 44, 40);
        ctx.fill();
        ctx.fillStyle="#0f172a";
        for (let sy=0;sy<4;sy++) ctx.fillRect(b.x+b.width/2-16+sy*2, b.y+b.height-28+sy*7, 32-sy*4, 5);
        // 횃불 (애니메이션)
        const fl = Math.sin(Date.now()/120)*2;
        ctx.fillStyle="#78350f"; ctx.fillRect(b.x+8,b.y+26,6,14);
        ctx.fillStyle="#f59e0b"; ctx.beginPath(); ctx.arc(b.x+11,b.y+24+fl,6,0,Math.PI*2); ctx.fill();
        ctx.fillStyle="#ef4444"; ctx.beginPath(); ctx.arc(b.x+11,b.y+22+fl,3.5,0,Math.PI*2); ctx.fill();
        ctx.fillStyle="#78350f"; ctx.fillRect(b.x+b.width-14,b.y+26,6,14);
        ctx.fillStyle="#f59e0b"; ctx.beginPath(); ctx.arc(b.x+b.width-11,b.y+24-fl,6,0,Math.PI*2); ctx.fill();
        ctx.fillStyle="#ef4444"; ctx.beginPath(); ctx.arc(b.x+b.width-11,b.y+22-fl,3.5,0,Math.PI*2); ctx.fill();

    } else {
        // ── 민가 (와플 하우스 / 마카롱 빌라) ──────────────────
        ctx.fillStyle=b.topColor; ctx.fillRect(b.x,b.y,b.width,b.height);
        ctx.fillStyle=b.color; ctx.fillRect(b.x+3,b.y+3,b.width-6,b.height-6);
        ctx.fillStyle="#451a03"; ctx.fillRect(b.x-4,b.y-10,b.width+8,14);
        ctx.fillStyle=b.topColor; ctx.fillRect(b.x-2,b.y-12,b.width+4,4);
        // 창문 (실내 불빛)
        ctx.fillStyle="#fef08a"; ctx.fillRect(b.x+10,b.y+14,18,16);
        ctx.fillStyle="#78350f"; ctx.fillRect(b.x+18,b.y+14,2,16); ctx.fillRect(b.x+10,b.y+21,18,2);
        // 문
        ctx.fillStyle="#78350f"; ctx.fillRect(b.x+b.width-28,b.y+b.height-28,18,28);
        ctx.fillStyle="#b45309"; ctx.fillRect(b.x+b.width-26,b.y+b.height-26,14,26);
        ctx.fillStyle="#fbbf24"; ctx.fillRect(b.x+b.width-16,b.y+b.height-14,3,3);
        // 굴뚝
        ctx.fillStyle="#78350f"; ctx.fillRect(b.x+12,b.y-18,8,10);
    }

    // ── 건물 명판 ───────────────────────────────────────────────
    const tagW = b.name.length * 13 + 18;
    const tagX = b.x + b.width / 2 - tagW / 2;
    const tagY = b.y + b.height - 14;
    ctx.fillStyle = "rgba(15,23,42,0.88)";
    if (ctx.roundRect) {
        ctx.beginPath(); ctx.roundRect(tagX, tagY, tagW, 20, 6); ctx.fill();
    } else {
        ctx.fillRect(tagX, tagY, tagW, 20);
    }
    ctx.strokeStyle = "rgba(251,191,36,0.85)";
    ctx.lineWidth = 1.2;
    if (ctx.roundRect) {
        ctx.beginPath(); ctx.roundRect(tagX, tagY, tagW, 20, 6); ctx.stroke();
    } else {
        ctx.strokeRect(tagX, tagY, tagW, 20);
    }
    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 11px 'Segoe UI',sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.name, b.x + b.width / 2, tagY + 10);

    ctx.restore();
}

function drawHospitalInterior(ctx) {
    // 병원 벽 & 타일 바닥
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 800, 450);

    // 방 내부 타일 바닥 (민트 & 화이트 클린 타일)
    ctx.fillStyle = "#064e3b";
    ctx.fillRect(100, 50, 600, 350);
    ctx.fillStyle = "#0f766e";
    ctx.fillRect(104, 54, 592, 342);

    // 격자 타일 패턴
    ctx.fillStyle = "#115e59";
    for (let x = 120; x < 680; x += 40) {
        for (let y = 70; y < 380; y += 40) {
            ctx.fillRect(x, y, 36, 36);
        }
    }

    // 진료 데스크
    ctx.fillStyle = "#78350f";
    ctx.fillRect(320, 110, 160, 45);
    ctx.fillStyle = "#92400e";
    ctx.fillRect(324, 114, 152, 37);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(340, 120, 20, 15); // 약병/차트

    // 환자 침대 1 (왼쪽)
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(140, 100, 60, 100);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(144, 104, 52, 92); // 시트
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(144, 140, 52, 56); // 파란 이불
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(150, 110, 40, 20); // 베개

    // 환자 침대 2 (오른쪽)
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(600, 100, 60, 100);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(604, 104, 52, 92);
    ctx.fillStyle = "#ec4899";
    ctx.fillRect(604, 140, 52, 56); // 핑크 이불
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(610, 110, 40, 20);

    // 약품 선반
    ctx.fillStyle = "#451a03";
    ctx.fillRect(220, 60, 80, 25);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(230, 65, 8, 12);
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(245, 65, 8, 12);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(260, 65, 8, 12);

    // 출구 매트 (마을 복귀)
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(360, 360, 80, 30);
    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🚪 마을로 나가기", 400, 380);

    // 의사 NPC 렌더링
    drawDoctorNPC(ctx, 400, 95);
}

// 10. 케이크 성 내부 맵 렌더링
function drawCastleInterior(ctx) {
    // 웅장한 왕실 벽 & 짙은 바닥
    ctx.fillStyle = "#1e1b4b";
    ctx.fillRect(0, 0, 800, 450);

    ctx.fillStyle = "#312e81";
    ctx.fillRect(100, 45, 600, 360);
    ctx.fillStyle = "#4338ca";
    ctx.fillRect(104, 49, 592, 352);

    // 황실 레드 카펫
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(350, 50, 100, 350);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(356, 50, 88, 350);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(356, 50, 4, 350); // 금빛 테두리
    ctx.fillRect(440, 50, 4, 350);

    // 황금 기둥들
    const pillarX = [180, 260, 540, 620];
    pillarX.forEach(px => {
        ctx.fillStyle = "#b45309";
        ctx.fillRect(px - 14, 100, 28, 180);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(px - 10, 104, 20, 172);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(px - 6, 108, 12, 164);
    });

    // 웅장한 황금 왕좌
    ctx.fillStyle = "#b45309";
    ctx.fillRect(360, 60, 80, 70);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(366, 66, 68, 58);
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(374, 76, 52, 48); // 벨벳 등받이

    // 출구 매트 (마을 복귀)
    ctx.fillStyle = "#7c3aed";
    ctx.fillRect(360, 365, 80, 30);
    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🚪 마을로 나가기", 400, 385);

    // 국왕 NPC 렌더링
    drawKingNPC(ctx, 400, 95);
}

// 5. 3D 입체 계단 드로잉 (tileSize 비율 대응 - 줌아웃 지원)
function drawDungeonStairs(ctx, x, y, type) {
    ctx.save();
    const upX = x * tileSize;
    const upY = y * tileSize;
    const s = tileSize;

    if (type === 'up') {
        // === 올라가는 계단 (지상/윗층으로 승강 - 밝은 빛으로 연결) ===
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(upX + s * 0.06, upY + s * 0.06, s * 0.88, s * 0.88);

        ctx.fillStyle = "#451a03";
        ctx.fillRect(upX + s * 0.09, upY + s * 0.09, s * 0.82, s * 0.82);

        ctx.fillStyle = "#78350f";
        ctx.fillRect(upX + s * 0.14, upY + s * 0.56, s * 0.72, s * 0.24);
        ctx.fillStyle = "#92400e";
        ctx.fillRect(upX + s * 0.20, upY + s * 0.36, s * 0.60, s * 0.22);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(upX + s * 0.26, upY + s * 0.18, s * 0.48, s * 0.20);

        ctx.fillStyle = "#fef08a";
        ctx.fillRect(upX + s * 0.32, upY + s * 0.14, s * 0.36, s * 0.11);

        ctx.fillStyle = "#ffffff";
        ctx.font = `bold ${Math.max(9, Math.round(s * 0.18))}px sans-serif`;
        ctx.textAlign = "center";
        ctx.shadowColor = "#000";
        ctx.shadowBlur = 3;
        ctx.fillText("▲ 위", upX + s / 2, upY + s * 0.82);
    } else {
        // === 내려가는 계단 (지하 심층부로 하강 - 어두운 심연으로 연결) ===
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.fillRect(upX + s * 0.06, upY + s * 0.06, s * 0.88, s * 0.88);

        ctx.fillStyle = "#020617";
        ctx.fillRect(upX + s * 0.09, upY + s * 0.09, s * 0.82, s * 0.82);

        ctx.fillStyle = "#334155";
        ctx.fillRect(upX + s * 0.14, upY + s * 0.14, s * 0.72, s * 0.20);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(upX + s * 0.20, upY + s * 0.32, s * 0.60, s * 0.20);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(upX + s * 0.26, upY + s * 0.48, s * 0.48, s * 0.24);

        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(upX + s * 0.34, upY + s * 0.60, s * 0.32, s * 0.09);

        ctx.fillStyle = "#38bdf8";
        ctx.font = `bold ${Math.max(9, Math.round(s * 0.18))}px sans-serif`;
        ctx.textAlign = "center";
        ctx.shadowColor = "#000";
        ctx.shadowBlur = 3;
        ctx.fillText("▼ 아래", upX + s / 2, upY + s * 0.30);
    }

    ctx.restore();
}

// 4. 보물상자 드로잉 (닫힌 상자 / 열린 상자, scale 지원)
function drawTreasureChest(ctx, cx, cy, opened, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    cx = 0;
    cy = 0;

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 14, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!opened) {
        // === 닫힌 보물상자 ===
        ctx.fillStyle = "#451a03";
        ctx.fillRect(cx - 16, cy - 8, 32, 22);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(cx - 14, cy - 6, 28, 18);
        ctx.fillStyle = "#92400e";
        ctx.fillRect(cx - 12, cy - 4, 24, 14);

        ctx.fillStyle = "#451a03";
        ctx.fillRect(cx - 17, cy - 18, 34, 12);
        ctx.fillStyle = "#92400e";
        ctx.fillRect(cx - 15, cy - 16, 30, 8);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(cx - 13, cy - 15, 26, 4);

        ctx.fillStyle = "#b45309";
        ctx.fillRect(cx - 11, cy - 18, 4, 30);
        ctx.fillRect(cx + 7, cy - 18, 4, 30);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(cx - 10, cy - 17, 2, 28);
        ctx.fillRect(cx + 8, cy - 17, 2, 28);

        ctx.fillStyle = "#b45309";
        ctx.fillRect(cx - 4, cy - 8, 8, 8);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(cx - 3, cy - 7, 6, 6);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(cx - 2, cy - 6, 4, 4);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-1 + cx, -4 + cy, 2, 2);
    } else {
        // === 열린 보물상자 (보석 & 코인 분출) ===
        ctx.fillStyle = "#451a03";
        ctx.fillRect(cx - 16, cy - 24, 32, 10);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(cx - 14, cy - 22, 28, 6);

        ctx.fillStyle = "#451a03";
        ctx.fillRect(cx - 16, cy - 4, 32, 18);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(cx - 14, cy - 2, 28, 14);

        ctx.fillStyle = "#1c0a00";
        ctx.fillRect(cx - 12, cy - 12, 24, 10);

        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(cx - 10, cy - 10, 20, 8);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(cx - 8, cy - 9, 16, 4);

        ctx.fillStyle = "#38bdf8"; // 사파이어
        ctx.fillRect(cx - 6, cy - 8, 4, 4);
        ctx.fillStyle = "#f43f5e"; // 루비
        ctx.fillRect(cx + 2, cy - 8, 4, 4);
        ctx.fillStyle = "#22c55e"; // 에메랄드
        ctx.fillRect(cx - 1, cy - 5, 3, 3);

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx - 5, cy - 7, 2, 2);
        ctx.fillRect(cx + 3, cy - 7, 2, 2);
    }

    ctx.restore();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        buildings, townNPCPool, activeTownNPCs, refreshTownNPCs,
        getSpawnTile, generateDungeonMazeForFloor, loadDungeonFloor,
        drawTownLandscape, drawPapercraftBuilding,
        drawTownFountain, drawFantasyTree, drawStreetLamp
    };
}
