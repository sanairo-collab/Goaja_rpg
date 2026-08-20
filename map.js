// map.js - 마을 지도(더블 4거리), 2단 케이크 성, 병원/성 실내 맵, 던전 미로 및 3D 계단/상자 드로잉

// 11. 마을 건물 (크기를 아담하게 조절하고 기능 없는 예쁜 집 추가)
const buildings = [
    { x: 60, y: 40, width: 85, height: 75, name: "상점", type: "shop", color: "#2563eb", topColor: "#1d4ed8" },
    { x: 340, y: 40, width: 85, height: 75, name: "병원", type: "hospital", color: "#dc2626", topColor: "#b91c1c" },
    { x: 600, y: 25, width: 110, height: 95, name: "초코 성", type: "castle", color: "#78350f", topColor: "#451a03" }, // 2단 케이크 성
    { x: 60, y: 280, width: 75, height: 65, name: "와플 하우스", type: "house", color: "#d97706", topColor: "#b45309", desc: "달콤한 버터 향기가 솔솔 풍기는 평화로운 과자 민가입니다." },
    { x: 340, y: 280, width: 75, height: 65, name: "마카롱 빌라", type: "house", color: "#ec4899", topColor: "#be185d", desc: "알록달록한 마카롱 장식이 돋보이는 주민들의 쉼터입니다." },
    { x: 610, y: 270, width: 95, height: 80, name: "초보 던전", type: "dungeon", color: "#334155", topColor: "#1e293b" }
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
const tileSize = 70;
const mapCols = 11;
const mapRows = 6;
let dungeonFloors = {};

const monsterTypes = [
    { name: "초코칩 슬라임", hp: 40, atk: 8, gold: 20, exp: 15 },
    { name: "마멜로우 고블린", hp: 75, atk: 14, gold: 38, exp: 28 },
    { name: "빼빼로 해골 전사", hp: 120, atk: 21, gold: 60, exp: 45 },
    { name: "왕관 초코 드래곤", hp: 220, atk: 32, gold: 130, exp: 90 }
];

function selectWeightedMonsterType(floor) {
    let rand = Math.random() * 100;
    if (floor === 1) {
        if (rand < 65) return 0;
        if (rand < 90) return 1;
        if (rand < 98) return 2;
        return 3;
    } else if (floor === 2) {
        if (rand < 30) return 0;
        if (rand < 65) return 1;
        if (rand < 90) return 2;
        return 3;
    } else if (floor === 3) {
        if (rand < 15) return 0;
        if (rand < 35) return 1;
        if (rand < 75) return 2;
        return 3;
    } else {
        if (rand < 8) return 0;
        if (rand < 20) return 1;
        if (rand < 55) return 2;
        return 3;
    }
}

function generateDungeonMazeForFloor(floor, playerLevel) {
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
    const numMonsters = 3;
    const monsterTypeIdx = selectWeightedMonsterType(floor);
    const base = monsterTypes[monsterTypeIdx];
    const scale = 1 + (floor - 1) * 0.4 + (playerLevel - 1) * 0.2;

    let placed = 0;
    let attempts = 0;
    while (placed < numMonsters && attempts < 100) {
        attempts++;
        let rx = Math.floor(Math.random() * (mapCols - 2)) + 1;
        let ry = Math.floor(Math.random() * (mapRows - 2)) + 1;
        if (map[ry][rx] === 0 && !(rx === 1 && ry === 1) && !(rx === exit.x && ry === exit.y)) {
            monsters.push({
                x: rx * tileSize + tileSize / 2,
                y: ry * tileSize + tileSize / 2,
                col: rx,
                row: ry,
                name: `${base.name} (Lv.${playerLevel + floor - 1})`,
                baseName: base.name,
                hp: Math.floor(base.hp * scale),
                maxHp: Math.floor(base.hp * scale),
                atk: Math.floor(base.atk * scale),
                gold: Math.floor(base.gold * scale),
                exp: Math.floor(base.exp * scale)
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
function loadDungeonFloor(floor, playerLevel) {
    currentLocation = `초보 던전 지하 ${floor}층`;
    gameState = "dungeon";

    if (!dungeonFloors[floor]) {
        generateDungeonMazeForFloor(floor, playerLevel);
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
        if (c.x < mapCols && c.y < mapRows && dungeonMap[c.y][c.x] === 0) {
            return c;
        }
    }
    return {x: 1, y: 1};
}

// 10. 2단 케이크 성 및 외곽선 없는 건물 렌더링
function drawPapercraftBuilding(ctx, b) {
    ctx.save();
    
    // 바닥 그림자
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(b.x + 6, b.y + 6, b.width, b.height);

    if (b.type === "castle") {
        // === 2단 케이크 성 (2-Tier Cake Castle) ===
        // 1단 케이크 하단 베이스 (초코 스폰지)
        ctx.fillStyle = "#451a03";
        ctx.fillRect(b.x, b.y + 35, b.width, b.height - 35);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(b.x + 4, b.y + 38, b.width - 8, b.height - 42);

        // 1단 생크림 드리핑 (화이트/바닐라 크림)
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(b.x, b.y + 32, b.width, 10);
        // 크림 방울들
        for (let i = 0; i < 5; i++) {
            ctx.fillRect(b.x + 8 + i * 22, b.y + 40, 10, 8);
        }

        // 2단 케이크 상단 레이어
        ctx.fillStyle = "#451a03";
        ctx.fillRect(b.x + 18, b.y + 4, b.width - 36, 32);
        ctx.fillStyle = "#92400e";
        ctx.fillRect(b.x + 22, b.y + 6, b.width - 44, 28);

        // 2단 생크림 및 딸기/체리 토핑
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(b.x + 18, b.y + 2, b.width - 36, 6);
        // 체리 & 황금 왕관 토핑
        ctx.fillStyle = "#ef4444"; // 체리
        ctx.fillRect(b.x + 24, b.y - 6, 12, 10);
        ctx.fillRect(b.x + b.width - 36, b.y - 6, 12, 10);
        ctx.fillStyle = "#fbbf24"; // 중앙 왕관
        ctx.fillRect(b.x + b.width / 2 - 10, b.y - 12, 20, 14);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(b.x + b.width / 2 - 6, b.y - 10, 12, 8);

        // 성 중앙 황금 아치 문
        ctx.fillStyle = "#1e1b4b";
        ctx.fillRect(b.x + b.width / 2 - 14, b.y + b.height - 30, 28, 30);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(b.x + b.width / 2 - 10, b.y + b.height - 26, 20, 26);
    } else if (b.type === "hospital") {
        // === 병원 (크림 화이트 & 레드 십자가) ===
        ctx.fillStyle = "#991b1b";
        ctx.fillRect(b.x, b.y, b.width, b.height);
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(b.x + 4, b.y + 4, b.width - 8, b.height - 8);

        // 병원 지붕
        ctx.fillStyle = "#dc2626";
        ctx.fillRect(b.x - 4, b.y - 10, b.width + 8, 14);

        // 레드 십자가 마크
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(b.x + b.width / 2 - 4, b.y + 14, 8, 20);
        ctx.fillRect(b.x + b.width / 2 - 10, b.y + 20, 20, 8);

        // 문
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(b.x + b.width / 2 - 12, b.y + b.height - 26, 24, 26);
        ctx.fillStyle = "#3b82f6";
        ctx.fillRect(b.x + b.width / 2 - 8, b.y + b.height - 22, 16, 12);
    } else if (b.type === "shop") {
        // === 상점 (비비드 블루 & 골드 마크) ===
        ctx.fillStyle = "#1e3a8a";
        ctx.fillRect(b.x, b.y, b.width, b.height);
        ctx.fillStyle = "#3b82f6";
        ctx.fillRect(b.x + 4, b.y + 4, b.width - 8, b.height - 8);

        // 상점 차양 (스트라이프 천막)
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(b.x - 4, b.y - 8, b.width + 8, 12);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(b.x + 8, b.y - 8, 14, 12);
        ctx.fillRect(b.x + 36, b.y - 8, 14, 12);
        ctx.fillRect(b.x + 64, b.y - 8, 14, 12);

        // 골드 코인 간판
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(b.x + b.width / 2 - 8, b.y + 12, 16, 16);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(b.x + b.width / 2 - 5, b.y + 15, 10, 10);

        // 문
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(b.x + b.width / 2 - 12, b.y + b.height - 26, 24, 26);
    } else if (b.type === "dungeon") {
        // === 초보 던전 입구 ===
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(b.x, b.y, b.width, b.height);
        ctx.fillStyle = "#334155";
        ctx.fillRect(b.x + 4, b.y + 4, b.width - 8, b.height - 8);

        // 어두운 동굴 아치
        ctx.fillStyle = "#020617";
        ctx.fillRect(b.x + b.width / 2 - 18, b.y + b.height - 38, 36, 38);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(b.x + b.width / 2 - 14, b.y + b.height - 34, 28, 34);

        // 횃불
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(b.x + 10, b.y + 20, 6, 12);
        ctx.fillRect(b.x + b.width - 16, b.y + 20, 6, 12);
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(b.x + 11, b.y + 16, 4, 6);
        ctx.fillRect(b.x + b.width - 15, b.y + 16, 4, 6);
    } else {
        // === 기능 없는 아기자기한 과자 민가 ===
        ctx.fillStyle = b.topColor;
        ctx.fillRect(b.x, b.y, b.width, b.height);
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x + 3, b.y + 3, b.width - 6, b.height - 6);

        // 삼각/쿠키 지붕
        ctx.fillStyle = "#451a03";
        ctx.fillRect(b.x - 2, b.y - 8, b.width + 4, 10);
        ctx.fillStyle = "#fed7aa";
        ctx.fillRect(b.x + 8, b.y + 12, 14, 14); // 창문
        ctx.fillStyle = "#78350f";
        ctx.fillRect(b.x + b.width - 24, b.y + b.height - 26, 16, 26); // 문
    }

    // 건물 이름표
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px 'Georgia', sans-serif";
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = 4;
    ctx.fillText(b.name, b.x + b.width / 2, b.y + b.height / 2 + 22);

    ctx.restore();
}

// 9. 병원 내부 맵 렌더링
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

// 5. 3D 입체 계단 드로잉 (올라가는 계단 vs 내려가는 계단)
function drawDungeonStairs(ctx, x, y, type) {
    ctx.save();
    const upX = x * tileSize;
    const upY = y * tileSize;

    if (type === 'up') {
        // === 올라가는 계단 (지상/윗층으로 승강 - 밝은 빛으로 연결) ===
        ctx.fillStyle = "rgba(0,0,0,0.3)";
        ctx.fillRect(upX + 4, upY + 4, tileSize - 8, tileSize - 8);

        // 계단 틀
        ctx.fillStyle = "#451a03";
        ctx.fillRect(upX + 6, upY + 6, tileSize - 12, tileSize - 12);

        // 위로 올라갈수록 좁아지고 밝아지는 3D 스텝 블록
        ctx.fillStyle = "#78350f";
        ctx.fillRect(upX + 10, upY + 38, tileSize - 20, 18); // 1단 (가장 아래)
        ctx.fillStyle = "#92400e";
        ctx.fillRect(upX + 14, upY + 24, tileSize - 28, 16); // 2단
        ctx.fillStyle = "#b45309";
        ctx.fillRect(upX + 18, upY + 12, tileSize - 36, 14); // 3단 (상단)

        // 최상단 햇살 광채
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(upX + 22, upY + 10, tileSize - 44, 8);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.shadowColor = "#000";
        ctx.shadowBlur = 3;
        ctx.fillText("▲ 위층으로", upX + tileSize / 2, upY + tileSize / 2 + 18);
    } else {
        // === 내려가는 계단 (지하 심층부로 하강 - 어두운 심연으로 연결) ===
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.fillRect(upX + 4, upY + 4, tileSize - 8, tileSize - 8);

        // 계단 깊은 구덩이 베이스
        ctx.fillStyle = "#020617";
        ctx.fillRect(upX + 6, upY + 6, tileSize - 12, tileSize - 12);

        // 아래로 내려갈수록 깊어지는 3D 음영 스텝 블록
        ctx.fillStyle = "#334155";
        ctx.fillRect(upX + 10, upY + 10, tileSize - 20, 14); // 1단
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(upX + 14, upY + 22, tileSize - 28, 14); // 2단
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(upX + 18, upY + 34, tileSize - 36, 16); // 3단 (심연)

        // 신비로운 블루 지하 발광
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(upX + 24, upY + 42, tileSize - 48, 6);

        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.shadowColor = "#000";
        ctx.shadowBlur = 3;
        ctx.fillText("▼ 아래로", upX + tileSize / 2, upY + tileSize / 2 - 4);
    }

    ctx.restore();
}

// 4. 보물상자 드로잉 (닫힌 상자 / 열린 상자)
function drawTreasureChest(ctx, cx, cy, opened) {
    ctx.save();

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
