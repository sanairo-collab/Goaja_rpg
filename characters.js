// ==================================================================================
// [기능 영역 B] VISUAL ART & RENDERING ENGINE (characters.js)
// - 담당 범위: 2D 캔버스 드로잉 (용사, 몬스터, 보스, 상점/병원/성 NPC, 실내 인물들)
// - 특징: 외곽선(Stroke) 없는 순수 입체 블록(Voxel) 렌더링, 물리 방향 반전 기하 연산
// - 수정 시 선순위 검증 규칙:
//   1. 캐릭터/몬스터의 그래픽 깨짐, 이격, 레이어 렌더링 순서 오류 우선 검증
//   2. legOffset, flipAngle 등 실시간 애니메이션 연산의 런타임 오류(예: curveTo 미존재 등) 우선 검증
// ==================================================================================

// 1. 기사 캐릭터 드로잉 (부드러운 1회 180도 플립)
// IMPORTANT: Draw Knight character (player)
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

    // 머리 및 큐브 헬멧
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-16, -38, 32, 24);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-14, -42, 28, 6);
    ctx.fillStyle = "#475569";
    ctx.fillRect(-12, -40, 24, 3);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(-10, -40, 8, 2);

    // 헤드기어 (리얼리즘)
    // 후드와 머리 보호구를 그라디언트로 표현
    const helmGrad = ctx.createLinearGradient(-16, -38, 16, -14);
    helmGrad.addColorStop(0, "#555555");
    helmGrad.addColorStop(0.5, "#bbbbbb");
    helmGrad.addColorStop(1, "#777777");
    ctx.fillStyle = helmGrad;
    ctx.fillRect(-16, -38, 32, 24); // 헬멧 기본 형태

    // 바이저(눈 부분) - 다크 메탈
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(-12, -32, 24, 8);
    // 눈동자 하이라이트
    ctx.fillStyle = "#4a90e2";
    ctx.fillRect(-9, -31, 6, 6);
    ctx.fillRect(3, -31, 6, 6);
    // 반사광
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.fillRect(-8, -30, 4, 4);
    ctx.fillRect(4, -30, 4, 4);
    // 눈동자 중앙 반사
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-7, -29, 2, 2);
    ctx.fillRect(5, -29, 2, 2);

    // === 진행 방향 전방 팔 & 검 (앞쪽에 들고 이동) ===
    const armBob = isMoving ? Math.sin(timer * 12) * 2 : 0;

    // 앞쪽 팔 (갑옷 어깨 및 팔)
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(4, -8 + armBob * 0.5, 9, 14);
    ctx.fillStyle = "#334155";
    ctx.fillRect(6, -6 + armBob * 0.5, 7, 10);
    ctx.fillStyle = "#64748b";
    ctx.fillRect(8, -5 + armBob * 0.5, 3, 7);

    // 건틀릿 (철갑 손)
    ctx.fillStyle = "#475569";
    ctx.fillRect(10, 0 + armBob, 7, 7);
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(12, 1 + armBob, 5, 4);

    // 검 (진행 방향인 전방으로 비스듬히 겨누며 전진)
    ctx.save();
    ctx.translate(14, 3 + armBob);
    // 이동 시 전방으로 더 기울여 역동적인 돌진/가드 모션
    const swordTilt = isMoving ? 0.35 : 0.20;
    ctx.rotate(swordTilt);

    // 폼멜 (손잡이 끝 추)
    ctx.fillStyle = "#b45309";
    ctx.fillRect(-2, 7, 4, 4);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-1, 8, 2, 2);

    // 손잡이 (그립)
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-1.5, 0, 3, 7);
    ctx.fillStyle = "#b45309";
    ctx.fillRect(-1.5, 2, 3, 1.5);
    ctx.fillRect(-1.5, 4.5, 3, 1.5);

    // 코드가드 (황금 십자 가드)
    ctx.fillStyle = "#b45309";
    ctx.fillRect(-7, -3, 14, 4);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-6, -2.5, 12, 2.5);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(-2, -2, 4, 1.5);

    // 검신 / 칼날 (Blade - 전방 위를 향해 뻗은 리얼 강철검)
    ctx.fillStyle = "#475569";
    ctx.fillRect(-3, -37, 6, 34);
    
    // 칼날 메탈 그라디언트
    const bladeGrad = ctx.createLinearGradient(-3, -37, 3, -37);
    bladeGrad.addColorStop(0, "#cbd5e1");
    bladeGrad.addColorStop(0.5, "#ffffff");
    bladeGrad.addColorStop(1, "#94a3b8");
    ctx.fillStyle = bladeGrad;
    ctx.fillRect(-2.5, -36, 5, 33);

    // 칼날 중앙 혈조 (Fuller) 및 푸른빛 반사광
    ctx.fillStyle = "#60a5fa";
    ctx.fillRect(-0.5, -34, 1, 26);

    // 칼끝 (검 팁 - 날카로운 삼각형 포인트)
    ctx.beginPath();
    ctx.moveTo(-3, -36);
    ctx.lineTo(0, -42);
    ctx.lineTo(3, -36);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    ctx.restore();

    ctx.restore();
}

// 2. 일반 몬스터 및 보스 드로잉
// IMPORTANT: Draw monster or boss (Papercraft style)
function drawPapercraftMonster(ctx, cx, cy, monsterName, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    const isBoss = monsterName.includes("BOSS") || monsterName.includes("킹");

    // 바닥 그림자
    ctx.fillStyle = isBoss ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, isBoss ? 55 : 42, isBoss ? 48 : 32, isBoss ? 15 : 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isBoss) {
        // === 최종 보스: 심연의 다크초코 드래곤 킹 ===
        // 보스 오라
        const auraGrad = ctx.createRadialGradient(0, -10, 10, 0, -10, 72);
        auraGrad.addColorStop(0, "rgba(168, 85, 247, 0.45)");
        auraGrad.addColorStop(0.6, "rgba(239, 68, 68, 0.22)");
        auraGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, -10, 72, 0, Math.PI * 2);
        ctx.fill();

        // 거대 날개 (좌/우)
        for (const dir of [-1, 1]) {
            ctx.fillStyle = "#2e1065";
            ctx.strokeStyle = "#1c0a00";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(dir * 20, -18);
            ctx.quadraticCurveTo(dir * 62, -62, dir * 74, -28);
            ctx.quadraticCurveTo(dir * 62, -16, dir * 68, 0);
            ctx.quadraticCurveTo(dir * 52, -4, dir * 48, 12);
            ctx.quadraticCurveTo(dir * 34, 4, dir * 24, 16);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "rgba(147, 51, 234, 0.45)";
            ctx.beginPath();
            ctx.moveTo(dir * 24, -14);
            ctx.quadraticCurveTo(dir * 52, -46, dir * 62, -24);
            ctx.quadraticCurveTo(dir * 46, -8, dir * 28, 6);
            ctx.closePath();
            ctx.fill();
        }

        // 꼬리
        ctx.strokeStyle = "#2e1065";
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(22, 22);
        ctx.quadraticCurveTo(54, 28, 48, 44);
        ctx.stroke();
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.moveTo(48, 44);
        ctx.lineTo(58, 38);
        ctx.lineTo(52, 52);
        ctx.closePath();
        ctx.fill();

        // 몸통
        const bossBody = ctx.createLinearGradient(0, -28, 0, 38);
        bossBody.addColorStop(0, "#581c87");
        bossBody.addColorStop(0.5, "#451a03");
        bossBody.addColorStop(1, "#1c0a00");
        ctx.fillStyle = bossBody;
        ctx.strokeStyle = "#1c0a00";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 12, 34, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 황금 비늘 배
        ctx.fillStyle = "#d97706";
        ctx.beginPath();
        ctx.ellipse(0, 16, 18, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#92400e";
        ctx.lineWidth = 1.5;
        for (let py = 4; py <= 28; py += 7) {
            ctx.beginPath();
            ctx.moveTo(-13, py);
            ctx.quadraticCurveTo(0, py + 4, 13, py);
            ctx.stroke();
        }

        // 머리
        ctx.fillStyle = "#3b0764";
        ctx.strokeStyle = "#1c0a00";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, -28, 25, 21, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 주둥이
        ctx.fillStyle = "#451a03";
        ctx.beginPath();
        ctx.ellipse(0, -18, 16, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 송곳니
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.moveTo(-9, -12); ctx.lineTo(-6, -5); ctx.lineTo(-3, -12);
        ctx.moveTo(3, -12); ctx.lineTo(6, -5); ctx.lineTo(9, -12);
        ctx.fill();

        // 황금 3단 왕관 & 루비
        ctx.fillStyle = "#fbbf24";
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-20, -42);
        ctx.lineTo(-22, -62);
        ctx.lineTo(-10, -52);
        ctx.lineTo(0, -68);
        ctx.lineTo(10, -52);
        ctx.lineTo(22, -62);
        ctx.lineTo(20, -42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(0, -49, 4, 0, Math.PI * 2);
        ctx.fill();

        // 붉은 마안
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.moveTo(-17, -34); ctx.lineTo(-5, -28); ctx.lineTo(-14, -24); ctx.closePath();
        ctx.moveTo(17, -34); ctx.lineTo(5, -28); ctx.lineTo(14, -24); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(-11, -29, 2.2, 0, Math.PI * 2);
        ctx.arc(11, -29, 2.2, 0, Math.PI * 2);
        ctx.fill();
    } else if (monsterName.includes("슬라임") || monsterName.includes("모찌") || monsterName.includes("젤리")) {
        // === 초코칩 슬라임 ===
        const slimeGrad = ctx.createRadialGradient(-8, -10, 4, 0, 8, 36);
        slimeGrad.addColorStop(0, "#fbbf24");
        slimeGrad.addColorStop(0.45, "#b45309");
        slimeGrad.addColorStop(1, "#5c2d0c");

        ctx.fillStyle = slimeGrad;
        ctx.strokeStyle = "#3b1d0a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-29, 18);
        ctx.bezierCurveTo(-32, -8, -16, -24, 0, -24);
        ctx.bezierCurveTo(16, -24, 32, -8, 29, 18);
        ctx.quadraticCurveTo(22, 26, 0, 26);
        ctx.quadraticCurveTo(-22, 26, -29, 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 상단 광택 하이라이트
        ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
        ctx.beginPath();
        ctx.ellipse(-10, -10, 9, 4.5, -0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-2, -16, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // 초코칩 토핑
        ctx.fillStyle = "#3b1d0a";
        const chips = [[-16, -2, 3.5], [14, -8, 3], [18, 12, 3.5], [-19, 13, 3], [2, -12, 2.8]];
        for (const [cx, cy, cr] of chips) {
            ctx.beginPath();
            ctx.arc(cx, cy, cr, 0, Math.PI * 2);
            ctx.fill();
        }

        // 발그레한 볼
        ctx.fillStyle = "rgba(251, 113, 133, 0.55)";
        ctx.beginPath();
        ctx.ellipse(-15, 11, 5, 3, 0, 0, Math.PI * 2);
        ctx.ellipse(15, 11, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // 반짝이는 눈
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.ellipse(-9, 5, 4.2, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(9, 5, 4.2, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-10.5, 3, 1.8, 0, Math.PI * 2);
        ctx.arc(7.5, 3, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // 미소 입
        ctx.strokeStyle = "#3b1d0a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 9, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
    } else if (monsterName.includes("고블린") || monsterName.includes("오크") || monsterName.includes("임프")) {
        // === 마시멜로우 고블린 ===
        // 몽둥이 (오른손)
        ctx.strokeStyle = "#451a03";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(22, 10);
        ctx.lineTo(35, -18);
        ctx.stroke();
        ctx.fillStyle = "#fef3c7";
        ctx.strokeStyle = "#b45309";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(36, -20, 7, 6, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 다리
        ctx.fillStyle = "#15803d";
        ctx.strokeStyle = "#052e16";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(-9, 24, 6, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(9, 24, 6, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 몸통 + 가죽 조끼
        ctx.fillStyle = "#16a34a";
        ctx.beginPath();
        ctx.ellipse(0, 12, 18, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#92400e";
        ctx.beginPath();
        ctx.moveTo(-16, 4);
        ctx.lineTo(16, 4);
        ctx.lineTo(14, 21);
        ctx.lineTo(-14, 21);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(-4, 11, 8, 5);

        // 뾰족한 귀
        ctx.fillStyle = "#22c55e";
        ctx.strokeStyle = "#052e16";
        ctx.lineWidth = 2;
        for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(dir * 16, -16);
            ctx.quadraticCurveTo(dir * 34, -28, dir * 32, -10);
            ctx.quadraticCurveTo(dir * 24, -4, dir * 16, -8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#86efac";
            ctx.beginPath();
            ctx.moveTo(dir * 19, -15);
            ctx.lineTo(dir * 28, -19);
            ctx.lineTo(dir * 26, -11);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#22c55e";
        }

        // 머리
        const gobGrad = ctx.createRadialGradient(-5, -18, 3, 0, -12, 22);
        gobGrad.addColorStop(0, "#4ade80");
        gobGrad.addColorStop(1, "#15803d");
        ctx.fillStyle = gobGrad;
        ctx.beginPath();
        ctx.ellipse(0, -12, 20, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 눈 & 눈썹
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.ellipse(-7, -11, 5, 4.5, 0, 0, Math.PI * 2);
        ctx.ellipse(7, -11, 5, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#991b1b";
        ctx.beginPath();
        ctx.arc(-6.5, -11, 2.3, 0, Math.PI * 2);
        ctx.arc(6.5, -11, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#052e16";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-13, -17); ctx.lineTo(-3, -14);
        ctx.moveTo(13, -17); ctx.lineTo(3, -14);
        ctx.stroke();

        // 장난스러운 입 & 작은 엄니
        ctx.strokeStyle = "#052e16";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-8, -2);
        ctx.quadraticCurveTo(0, 3, 8, -2);
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(-5, -1); ctx.lineTo(-3, 3); ctx.lineTo(-1, -1);
        ctx.moveTo(1, -1); ctx.lineTo(3, 3); ctx.lineTo(5, -1);
        ctx.fill();
    } else if (monsterName.includes("해골") || monsterName.includes("스켈레톤") || monsterName.includes("유령") || monsterName.includes("리치")) {
        // === 빼빼로 해골 전사 ===
        // 빼빼로 검 (오른손)
        ctx.strokeStyle = "#d97706";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(22, 16);
        ctx.lineTo(34, -28);
        ctx.stroke();
        ctx.strokeStyle = "#451a03";
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(26, 2);
        ctx.lineTo(34, -28);
        ctx.stroke();
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(18, 8);
        ctx.lineTo(28, 12);
        ctx.stroke();

        // 둥근 방패 (왼손)
        ctx.fillStyle = "#475569";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-22, 8, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(-22, 8, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // 갈비뼈 몸통
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(0, 22);
        ctx.stroke();
        ctx.lineWidth = 3;
        for (let ry = 2; ry <= 14; ry += 6) {
            ctx.beginPath();
            ctx.moveTo(-11, ry);
            ctx.quadraticCurveTo(0, ry + 3, 11, ry);
            ctx.stroke();
        }

        // 두개골
        const skullGrad = ctx.createRadialGradient(-5, -24, 3, 0, -18, 22);
        skullGrad.addColorStop(0, "#ffffff");
        skullGrad.addColorStop(0.75, "#e2e8f0");
        skullGrad.addColorStop(1, "#94a3b8");
        ctx.fillStyle = skullGrad;
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, -20, 17, Math.PI * 0.9, Math.PI * 2.1);
        ctx.quadraticCurveTo(15, -6, 9, -4);
        ctx.lineTo(-9, -4);
        ctx.quadraticCurveTo(-15, -6, -17, -15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 눈구멍 + 붉은 안광
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.ellipse(-6.5, -19, 5, 5.5, -0.1, 0, Math.PI * 2);
        ctx.ellipse(6.5, -19, 5, 5.5, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(-6, -19, 2.2, 0, Math.PI * 2);
        ctx.arc(6, -19, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // 코 & 이빨
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.moveTo(0, -14); ctx.lineTo(-2.5, -10); ctx.lineTo(2.5, -10); ctx.closePath();
        ctx.fill();
        for (let tx = -6; tx <= 6; tx += 4) {
            ctx.fillRect(tx - 1, -8, 1.5, 4);
        }
    } else {
        // === 왕관 초코 드래곤 / 일반 드래곤 ===
        // 날개
        for (const dir of [-1, 1]) {
            ctx.fillStyle = "#7e22ce";
            ctx.strokeStyle = "#3b0764";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(dir * 16, -6);
            ctx.quadraticCurveTo(dir * 46, -42, dir * 52, -14);
            ctx.quadraticCurveTo(dir * 38, -2, dir * 32, 12);
            ctx.quadraticCurveTo(dir * 22, 6, dir * 16, 12);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }

        // 꼬리
        ctx.strokeStyle = "#991b1b";
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(18, 18);
        ctx.quadraticCurveTo(42, 24, 38, 8);
        ctx.stroke();

        // 몸통
        const drgGrad = ctx.createRadialGradient(-6, 0, 4, 0, 10, 30);
        drgGrad.addColorStop(0, "#ef4444");
        drgGrad.addColorStop(0.6, "#b91c1c");
        drgGrad.addColorStop(1, "#7f1d1d");
        ctx.fillStyle = drgGrad;
        ctx.strokeStyle = "#450a0a";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 10, 25, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 크림 배 비늘
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.ellipse(0, 13, 13, 14, 0, 0, Math.PI * 2);
        ctx.fill();

        // 머리
        ctx.fillStyle = "#dc2626";
        ctx.strokeStyle = "#450a0a";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, -18, 20, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 뿔 & 미니 황금 왕관
        ctx.fillStyle = "#fbbf24";
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-12, -30); ctx.lineTo(-18, -44); ctx.lineTo(-5, -33); ctx.closePath();
        ctx.moveTo(12, -30); ctx.lineTo(18, -44); ctx.lineTo(5, -33); ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-9, -31); ctx.lineTo(-8, -41); ctx.lineTo(-3, -35); ctx.lineTo(0, -44);
        ctx.lineTo(3, -35); ctx.lineTo(8, -41); ctx.lineTo(9, -31); ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 눈
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.ellipse(-7, -18, 4.5, 5, -0.15, 0, Math.PI * 2);
        ctx.ellipse(7, -18, 4.5, 5, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(-6.5, -18, 2.2, 0, Math.PI * 2);
        ctx.arc(6.5, -18, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-7.5, -19.5, 1.2, 0, Math.PI * 2);
        ctx.arc(5.5, -19.5, 1.2, 0, Math.PI * 2);
        ctx.fill();

        // 작은 콧구멍
        ctx.fillStyle = "#450a0a";
        ctx.beginPath();
        ctx.arc(-4, -10, 1.5, 0, Math.PI * 2);
        ctx.arc(4, -10, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

function drawMonsterArt(monsterName) {
    const mCanvas = document.getElementById("monsterCanvas");
    if (!mCanvas) return;
    const mCtx = mCanvas.getContext("2d");
    mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
    const isBoss = monsterName.includes("BOSS") || monsterName.includes("킹");
    drawPapercraftMonster(mCtx, mCanvas.width / 2, mCanvas.height / 2, monsterName, isBoss ? 0.95 : 1.2);
}

// 3. 마을 과자 NPC 드로잉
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
        ctx.fillStyle = "#fda4af";
        ctx.fillRect(-8, -10, 4, 2);
        ctx.fillRect(4, -10, 4, 2);
    } else if (npc.type === "chocochip") {
        ctx.fillStyle = "#78350f";
        ctx.fillRect(-10, -4, 20, 18);
        ctx.fillStyle = "#d97706";
        ctx.fillRect(-12, -18, 24, 16);
        ctx.fillStyle = "#451a03";
        ctx.fillRect(-8, -14, 4, 4);
        ctx.fillRect(4, -16, 4, 4);
        ctx.fillRect(-2, -8, 4, 4);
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
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(npc.name, 0, -34);

    ctx.restore();
}

// 4. 상점 주인 / 의사 / 국왕 NPC 드로잉
function drawMerchantNPC(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, 20, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 상인 가죽 앞치마 & 튜닉
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-14, -10, 28, 28);
    ctx.fillStyle = "#b45309";
    ctx.fillRect(-10, -6, 20, 22);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-8, 2, 16, 4); // 금화 주머니 벨트

    // 머리 & 상인 모자
    ctx.fillStyle = "#fed7aa";
    ctx.fillRect(-12, -28, 24, 20);
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(-16, -34, 32, 10);
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(-12, -40, 24, 8);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-4, -36, 8, 4);

    // 눈 & 콧수염
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-8, -20, 4, 4);
    ctx.fillRect(4, -20, 4, 4);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-8, -14, 16, 4);

    // 이름표
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(-45, -54, 90, 16);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("무기상 비스킷", 0, -42);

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

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        drawKnight,
        drawPapercraftMonster,
        drawMonsterArt,
        drawTownNPC,
        drawMerchantNPC,
        drawDoctorNPC,
        drawKingNPC
    };
}
