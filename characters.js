// characters.js - 네모/블록 스타일 캐릭터, 몬스터, NPC (외곽선 없음)

function drawKnight(ctx, x, y, facing, isMoving, timer, isFlipping, flipAngle) {
    ctx.save();
    ctx.translate(x, y);

    let scaleX = facing === 'right' ? 1 : -1;
    if (isFlipping) {
        if (facing === 'left') {
            scaleX = Math.cos(flipAngle);
        } else {
            scaleX = -Math.cos(flipAngle);
        }
    }
    ctx.scale(scaleX, 1);

    const legOffset = isMoving ? Math.sin(timer * 12) * 5 : 0;

    // 바닥 그림자
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 26, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 망토
    ctx.fillStyle = "#1e3a8a";
    ctx.fillRect(-14, -12, 10, 32);
    ctx.fillStyle = "#2563eb";
    ctx.fillRect(-12, -10, 6, 28);
    ctx.fillStyle = "#60a5fa";
    ctx.fillRect(-10, -8, 3, 24);

    // 다리
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-7, 10, 6, 14 + legOffset);
    ctx.fillStyle = "#334155";
    ctx.fillRect(-7, 10, 4, 14 + legOffset);
    ctx.fillStyle = "#64748b";
    ctx.fillRect(-7, 10, 2, 14 + legOffset);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(2, 10, 6, 14 - legOffset);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(2, 10, 4, 14 - legOffset);
    ctx.fillStyle = "#475569";
    ctx.fillRect(2, 10, 2, 14 - legOffset);

    // 몸통 갑옷
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-14, -16, 28, 28);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(-12, -14, 24, 24);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-10, -12, 20, 20);
    ctx.fillStyle = "#bae6fd";
    ctx.fillRect(-8, -10, 6, 16);

    // 골드 버클
    ctx.fillStyle = "#b45309";
    ctx.fillRect(-4, -3, 8, 8);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-3, -2, 6, 6);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(-2, -1, 4, 4);

    // 팔 및 검
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-20, -10, 7, 18);
    ctx.fillStyle = "#334155";
    ctx.fillRect(-19, -9, 5, 16);
    ctx.fillStyle = "#64748b";
    ctx.fillRect(-19, -9, 2, 16);

    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(-23, -44, 6, 36);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-22, -44, 4, 36);
    ctx.fillStyle = "#93c5fd";
    ctx.fillRect(-22, -44, 2, 36);

    ctx.fillStyle = "#b45309";
    ctx.fillRect(-27, -10, 14, 4);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-26, -9, 12, 2);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-21, -14, 3, 6);

    // 머리 및 큐브 헬멧
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-16, -38, 32, 24);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-14, -42, 28, 6);
    ctx.fillStyle = "#475569";
    ctx.fillRect(-12, -40, 24, 3);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-10, -40, 8, 2);

    // 바이저 (눈)
    ctx.fillStyle = "#020617";
    ctx.fillRect(-12, -32, 24, 8);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(-9, -31, 6, 6);
    ctx.fillRect(3, -31, 6, 6);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-8, -30, 4, 4);
    ctx.fillRect(4, -30, 4, 4);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-7, -29, 2, 2);
    ctx.fillRect(5, -29, 2, 2);

    ctx.restore();
}

function drawPapercraftMonster(ctx, cx, cy, monsterName, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, 42, 32, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (monsterName.includes("보스")) {
        // 거대 초코 대왕 드래곤 보스
        ctx.fillStyle = "#3b0764";
        ctx.fillRect(-44, -26, 88, 68);
        ctx.fillStyle = "#7e22ce";
        ctx.fillRect(-38, -20, 76, 56);
        ctx.fillStyle = "#a855f7";
        ctx.fillRect(-32, -14, 64, 44);

        // 거대한 황금 왕관
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(-20, -56, 40, 16);
        ctx.fillRect(-22, -64, 10, 12);
        ctx.fillRect(-5, -68, 10, 16);
        ctx.fillRect(12, -64, 10, 12);

        // 붉은 눈
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(-14, -34, 10, 10);
        ctx.fillRect(4, -34, 10, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-12, -32, 4, 4);
        ctx.fillRect(6, -32, 4, 4);
    } else if (monsterName.includes("슬라임") || monsterName.includes("쿠키") || monsterName.includes("박쥐") || monsterName.includes("쥐")) {
        ctx.fillStyle = "#451a03";
        ctx.fillRect(-28, -10, 56, 44);
        ctx.fillStyle = "#92400e";
        ctx.fillRect(-24, -6, 48, 36);

        ctx.fillStyle = "#fef08a";
        ctx.fillRect(-14, 4, 8, 8);
        ctx.fillRect(6, 4, 8, 8);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-12, 6, 4, 4);
        ctx.fillRect(8, 6, 4, 4);
    } else if (monsterName.includes("고블린") || monsterName.includes("오크") || monsterName.includes("전사")) {
        ctx.fillStyle = "#14532d";
        ctx.fillRect(-28, -26, 56, 56);
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(-22, -20, 44, 44);

        ctx.fillStyle = "#fef08a";
        ctx.fillRect(-14, -10, 8, 8);
        ctx.fillRect(6, -10, 8, 8);
        ctx.fillStyle = "#991b1b";
        ctx.fillRect(-12, -8, 4, 4);
        ctx.fillRect(8, -8, 4, 4);
    } else {
        ctx.fillStyle = "#7f1d1d";
        ctx.fillRect(-32, -20, 64, 52);
        ctx.fillStyle = "#b91c1c";
        ctx.fillRect(-26, -14, 52, 40);

        ctx.fillStyle = "#fef08a";
        ctx.fillRect(-12, -28, 8, 8);
        ctx.fillRect(4, -28, 8, 8);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-10, -26, 4, 4);
        ctx.fillRect(6, -26, 4, 4);
    }

    ctx.restore();
}

function drawMonsterArt(monsterName) {
    const mCanvas = document.getElementById("monsterCanvas");
    if (!mCanvas) return;
    const mCtx = mCanvas.getContext("2d");
    mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
    drawPapercraftMonster(mCtx, mCanvas.width / 2, mCanvas.height / 2, monsterName, 1.2);
}

// 상점 상인 NPC 드로잉
function drawShopkeeper(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, 20, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 상인 앞치마
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-12, -8, 24, 26);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(-10, -4, 20, 18);

    // 머리
    ctx.fillStyle = "#fed7aa";
    ctx.fillRect(-12, -28, 24, 20);
    ctx.fillStyle = "#b45309";
    ctx.fillRect(-14, -32, 28, 8); // 모자/헤어

    // 안경 & 미소
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-8, -20, 5, 4);
    ctx.fillRect(3, -20, 5, 4);
    ctx.fillRect(-3, -19, 6, 2);

    // 이름표
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(-45, -48, 90, 16);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("💰 상인 브라우니", 0, -36);

    ctx.restore();
}

function drawTownNPC(ctx, npc) {
    ctx.save();
    ctx.translate(npc.x, npc.y);

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, 18, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (npc.type === "macaron") {
        ctx.fillStyle = "#d97706";
        ctx.fillRect(-14, -8, 28, 24);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(-12, -4, 24, 8);
        ctx.fillStyle = "#b45309";
        ctx.fillRect(-16, -20, 32, 14);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-10, -2, 20, 8);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-8, -14, 4, 4);
        ctx.fillRect(4, -14, 4, 4);
    } else if (npc.type === "wafer") {
        ctx.fillStyle = "#ec4899";
        ctx.fillRect(-12, -6, 24, 22);
        ctx.fillStyle = "#fbcfe8";
        ctx.fillRect(-10, -22, 20, 18);
        ctx.fillStyle = "#f43f5e";
        ctx.fillRect(-14, -26, 28, 8);
        ctx.fillRect(-4, -30, 8, 8);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-7, -16, 4, 4);
        ctx.fillRect(3, -16, 4, 4);
    } else if (npc.type === "chocochip") {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(-10, -4, 20, 18);
        ctx.fillStyle = "#d97706";
        ctx.fillRect(-12, -18, 24, 16);
        ctx.fillStyle = "#451a03";
        ctx.fillRect(-8, -14, 4, 4);
        ctx.fillRect(4, -16, 4, 4);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-6, -12, 3, 3);
        ctx.fillRect(3, -12, 3, 3);
    } else if (npc.type === "bard") {
        ctx.fillStyle = "#6366f1";
        ctx.fillRect(-12, -8, 24, 24);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(-10, -24, 20, 18);
        ctx.fillStyle = "#4f46e5";
        ctx.fillRect(-14, -28, 28, 8);
        ctx.fillStyle = "#ec4899";
        ctx.fillRect(8, -34, 4, 10);
        ctx.fillStyle = "#d97706";
        ctx.fillRect(10, -6, 8, 14);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-7, -16, 4, 4);
        ctx.fillRect(3, -16, 4, 4);
    } else {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(-10, -6, 20, 20);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(-20, -14, 10, 16);
        ctx.fillRect(10, -14, 10, 16);
        ctx.fillStyle = "#fef08a";
        ctx.fillRect(-8, -20, 16, 16);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(-10, -24, 20, 6);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-5, -14, 3, 3);
        ctx.fillRect(2, -14, 3, 3);
    }

    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(-35, -46, 70, 16);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 10px 'Georgia', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(npc.name, 0, -34);

    ctx.restore();
}

function drawDoctorNPC(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, 20, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-14, -10, 28, 28);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(-12, 10, 24, 8);

    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(-8, -6, 16, 4);
    ctx.fillRect(-2, -2, 4, 8);

    ctx.fillStyle = "#fed7aa";
    ctx.fillRect(-12, -28, 24, 20);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-14, -32, 28, 8);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-10, -38, 20, 8);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-2, -37, 4, 6);
    ctx.fillRect(-4, -35, 8, 2);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-8, -20, 4, 4);
    ctx.fillRect(4, -20, 4, 4);

    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(-40, -54, 80, 16);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("닥터 쿠키 (의사)", 0, -42);

    ctx.restore();
}

function drawKingNPC(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "#991b1b";
    ctx.fillRect(-20, -12, 40, 36);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(-16, -10, 32, 32);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-6, -6, 12, 28);

    ctx.fillStyle = "#fed7aa";
    ctx.fillRect(-14, -32, 28, 22);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-12, -18, 24, 14);

    ctx.fillStyle = "#b45309";
    ctx.fillRect(-18, -44, 36, 14);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-16, -42, 32, 10);
    ctx.fillRect(-16, -48, 8, 8);
    ctx.fillRect(-4, -50, 8, 10);
    ctx.fillRect(8, -48, 8, 8);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-1, -44, 3, 3);
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(-13, -42, 3, 3);
    ctx.fillRect(10, -42, 3, 3);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-9, -24, 4, 4);
    ctx.fillRect(5, -24, 4, 4);

    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(-50, -66, 100, 18);
    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("👑 국왕 초코 3세", 0, -52);

    ctx.restore();
}
