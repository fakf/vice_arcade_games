/* ============================================================================
 * Vice Kombat — 2D HD Illustrated Anime Fighters & Dynamic Animation (VK.Fighters)
 * Renders high-detail cel-shaded PNG sprites with squash/stretch, attack lunges,
 * motion slash arcs, dash afterimages, Super Warrior golden aura & ice prison.
 * ============================================================================ */
(function () {
    'use strict';

    window.VK = window.VK || {};

    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    // Preload all 6 HD transparent fighter PNGs
    const fighterImages = {};
    const fighterIds = ['kairo', 'vex', 'pyro', 'zen', 'glacius', 'brok'];
    for (let i = 0; i < fighterIds.length; i++) {
        const id = fighterIds[i];
        const img = new Image();
        img.src = 'assets/fighter_' + id + '.png';
        fighterImages[id] = img;
    }

    function drawAura2D(ctx, cx, baseY, hPx, color, time, intense) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const layers = intense ? 3 : 2;
        for (let l = 0; l < layers; l++) {
            const w = hPx * (0.44 - l * 0.08);
            const h = hPx * (1.22 - l * 0.14);
            const flicker = Math.sin(time * 30 + l * 2.1) * 0.09;

            const grad = ctx.createLinearGradient(cx, baseY, cx, baseY - h);
            grad.addColorStop(0, l === layers - 1 ? 'rgba(255,255,255,0.8)' : color);
            grad.addColorStop(0.65, color);
            grad.addColorStop(1, 'rgba(255,255,255,0)');

            ctx.fillStyle = grad;
            ctx.globalAlpha = (intense ? 0.56 : 0.40) + l * 0.1;
            ctx.beginPath();
            ctx.moveTo(cx - w, baseY + 6);
            ctx.quadraticCurveTo(cx - w * (1.18 + flicker), baseY - h * 0.45, cx - w * 0.45, baseY - h * (0.85 + flicker));
            ctx.lineTo(cx, baseY - h * (1.06 - flicker));
            ctx.lineTo(cx + w * 0.45, baseY - h * (0.82 - flicker));
            ctx.quadraticCurveTo(cx + w * (1.18 - flicker), baseY - h * 0.45, cx + w, baseY + 6);
            ctx.closePath();
            ctx.fill();
        }

        // Rising aura energy sparks & ground aura ring
        ctx.fillStyle = '#ffffff';
        for (let s = 0; s < 8; s++) {
            const prog = ((time * 2.5 + s * 0.17) % 1);
            const sx = cx + Math.sin(s * 3.1 + time * 4.5) * hPx * 0.36;
            const sy = baseY - prog * hPx * 1.2;
            ctx.globalAlpha = (1 - prog) * 0.92;
            ctx.beginPath();
            ctx.arc(sx, sy, 3.2 * (1 - prog * 0.5), 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.ellipse(cx, baseY + 2, hPx * (0.38 + Math.sin(time * 20) * 0.04), hPx * 0.08, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    function drawDizzyStars2D(ctx, cx, cy, rPx, time) {
        for (let i = 0; i < 3; i++) {
            const ang = time * 4.6 + (i * Math.PI * 2) / 3;
            const sx = cx + Math.cos(ang) * rPx * 1.6;
            const sy = cy + Math.sin(ang) * rPx * 0.45;
            const sr = Math.max(6, rPx * 0.36);

            ctx.save();
            ctx.translate(sx, sy);
            ctx.fillStyle = '#fde047';
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (let k = 0; k < 10; k++) {
                const rad = k % 2 === 0 ? sr : sr * 0.42;
                const a = (Math.PI * k) / 5 - Math.PI / 2;
                if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
    }

    function drawAttackSlash(ctx, anim, hPx, auraColor) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        if (anim === 'punch1' || anim === 'punch2' || anim === 'lowPunch' || anim === 'airPunch') {
            const yOff = anim === 'lowPunch' ? -hPx * 0.38 : -hPx * 0.58;
            const grad = ctx.createLinearGradient(hPx * 0.1, yOff, hPx * 0.72, yOff);
            grad.addColorStop(0, 'rgba(255,255,255,0)');
            grad.addColorStop(0.55, auraColor);
            grad.addColorStop(1, '#ffffff');
            ctx.strokeStyle = grad;
            ctx.lineWidth = Math.max(10, hPx * 0.085);
            ctx.beginPath();
            ctx.moveTo(hPx * 0.1, yOff);
            ctx.lineTo(hPx * 0.74, yOff);
            ctx.stroke();
        } else if (anim === 'punch3') {
            ctx.strokeStyle = auraColor;
            ctx.lineWidth = Math.max(12, hPx * 0.10);
            ctx.beginPath();
            ctx.arc(hPx * 0.18, -hPx * 0.55, hPx * 0.48, -Math.PI * 0.55, Math.PI * 0.25);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(5, hPx * 0.04);
            ctx.stroke();
        } else if (anim === 'kick' || anim === 'airKick') {
            ctx.strokeStyle = auraColor;
            ctx.lineWidth = Math.max(14, hPx * 0.11);
            ctx.beginPath();
            ctx.arc(hPx * 0.12, -hPx * 0.44, hPx * 0.58, -Math.PI * 0.35, Math.PI * 0.28);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(5, hPx * 0.045);
            ctx.stroke();
        } else if (anim === 'lowKick') {
            const grad = ctx.createLinearGradient(0, -hPx * 0.14, hPx * 0.82, -hPx * 0.12);
            grad.addColorStop(0, 'rgba(255,255,255,0)');
            grad.addColorStop(0.5, auraColor);
            grad.addColorStop(1, '#ffffff');
            ctx.strokeStyle = grad;
            ctx.lineWidth = Math.max(12, hPx * 0.09);
            ctx.beginPath();
            ctx.moveTo(0, -hPx * 0.14);
            ctx.lineTo(hPx * 0.84, -hPx * 0.12);
            ctx.stroke();
        }
        ctx.restore();
    }

    // Compute arcade squash/stretch, lean, lunge & rotation for HD 2D sprite
    function getSpriteTransform(anim, animT, time) {
        const breath = Math.sin(time * 4.5);
        const tr = {
            ox: 0,
            oy: 0,
            sx: 1 - breath * 0.014,
            sy: 1 + breath * 0.022,
            rot: 0,
            skewX: 0
        };

        switch (anim) {
            case 'walk': {
                const step = Math.abs(Math.sin(time * 11));
                tr.oy = -step * 0.06;
                tr.rot = 0.07;
                tr.sx = 1.02;
                tr.sy = 0.98 + step * 0.04;
                break;
            }
            case 'jump':
                tr.sx = 0.92;
                tr.sy = 1.09;
                tr.rot = 0.08;
                break;
            case 'doubleJump':
                tr.rot = (animT || 0) * 14;
                tr.sx = 0.92;
                tr.sy = 0.92;
                break;
            case 'crouch':
                tr.sx = 1.14;
                tr.sy = 0.68;
                tr.rot = 0.06;
                break;
            case 'dash':
                tr.ox = 0.16;
                tr.sx = 1.14;
                tr.sy = 0.92;
                tr.rot = 0.24;
                tr.skewX = -0.18;
                break;
            case 'guard':
                tr.ox = -0.08;
                tr.sx = 0.95;
                tr.sy = 0.96;
                tr.rot = -0.06;
                break;
            case 'charge': {
                const vib = Math.sin(time * 50) * 0.025;
                tr.ox = vib;
                tr.sx = 1.08;
                tr.sy = 0.94;
                tr.rot = -0.05;
                break;
            }
            case 'punch1':
                tr.ox = 0.30;
                tr.sx = 1.12;
                tr.sy = 0.96;
                tr.rot = 0.14;
                break;
            case 'punch2':
                tr.ox = 0.38;
                tr.sx = 1.15;
                tr.sy = 0.95;
                tr.rot = 0.18;
                break;
            case 'punch3':
                tr.ox = 0.42;
                tr.oy = -0.10;
                tr.sx = 1.04;
                tr.sy = 1.12;
                tr.rot = -0.10;
                break;
            case 'lowPunch':
                tr.ox = 0.28;
                tr.sx = 1.18;
                tr.sy = 0.68;
                tr.rot = 0.14;
                break;
            case 'airPunch':
                tr.ox = 0.26;
                tr.sx = 1.10;
                tr.sy = 0.96;
                tr.rot = 0.16;
                break;
            case 'kick':
                tr.ox = 0.42;
                tr.sx = 1.16;
                tr.sy = 0.98;
                tr.rot = -0.18;
                break;
            case 'lowKick':
                tr.ox = 0.44;
                tr.sx = 1.24;
                tr.sy = 0.62;
                tr.rot = -0.22;
                break;
            case 'airKick':
                tr.ox = 0.35;
                tr.sx = 1.14;
                tr.sy = 0.92;
                tr.rot = -0.26;
                break;
            case 'kiShot':
                tr.ox = 0.22;
                tr.sx = 1.08;
                tr.sy = 0.98;
                tr.rot = 0.10;
                break;
            case 'superCast':
            case 'finisherPose':
                tr.ox = 0.26;
                tr.sx = 1.10;
                tr.sy = 1.06;
                tr.rot = 0.08;
                break;
            case 'hit':
                tr.ox = -0.18;
                tr.sx = 0.92;
                tr.sy = 1.04;
                tr.rot = -0.26;
                break;
            case 'knockdown':
                tr.oy = 0.12;
                tr.rot = -Math.PI * 0.46;
                tr.sx = 0.95;
                tr.sy = 0.95;
                break;
            case 'dizzy':
                tr.rot = Math.sin(time * 5.2) * 0.16;
                tr.sx = 0.98;
                tr.sy = 0.96;
                break;
            case 'victory':
                tr.oy = -Math.abs(Math.sin(time * 4.5)) * 0.08;
                tr.sx = 1.04;
                tr.sy = 1.05;
                break;
            case 'defeatedSit':
                tr.oy = 0.12;
                tr.sx = 1.12;
                tr.sy = 0.72;
                tr.rot = -0.18 + Math.sin(time * 3.5) * 0.05;
                break;
            case 'launchedStar':
                tr.rot = (animT || 0) * 18;
                tr.sx = 0.85;
                tr.sy = 0.85;
                break;
            default:
                break;
        }
        return tr;
    }

    function createFighterMesh(fighterId, useAltPalette) {
        const cfgMod = window.VK.Config;
        const spec = (cfgMod && cfgMod.getFighter) ? cfgMod.getFighter(fighterId) : {
            id: fighterId || 'kairo',
            name: 'Kairo',
            scale: 1.0,
            auraHex: '#fde047',
            palette: { aura: '#fde047', primary: '#1d4ed8' }
        };

        const pal = (useAltPalette && spec.altPalette) ? spec.altPalette : (spec.palette || {});
        const scale = spec.scale || 1.0;
        const auraColor = pal.aura || spec.auraHex || '#fde047';

        const curState = {
            x: 0,
            y: 0,
            facing: 1,
            anim: 'idle',
            animT: 0,
            isTransformed: false,
            isFrozen: false,
            isDizzy: false,
            isCharging: false,
            wakeUpInvuln: 0
        };

        const smooth = { ox: 0, oy: 0, sx: 1, sy: 1, rot: 0, skewX: 0 };
        const dashGhosts = [];

        const rootStub = {
            visible: true,
            position: { x: 0, y: 0, z: 0, set: function (x, y, z) { this.x = x; this.y = y; this.z = z; } },
            rotation: { x: 0, y: 0, z: 0 }
        };

        function setTransformed(val) { curState.isTransformed = !!val; }
        function setFrozen(val) { curState.isFrozen = !!val; }
        function setDizzy(val) { curState.isDizzy = !!val; }

        function updateVisuals(state, dt, time) {
            if (!state) return;
            curState.x = state.x;
            curState.y = state.y;
            curState.facing = state.facing || 1;
            curState.anim = state.anim || 'idle';
            curState.animT = state.animT || 0;
            curState.isTransformed = !!state.isTransformed;
            curState.isFrozen = !!state.isFrozen;
            curState.isDizzy = !!state.isDizzy;
            curState.isCharging = !!state.isCharging;
            curState.wakeUpInvuln = state.wakeUpInvuln || 0;

            if (!curState.isFrozen) {
                const target = getSpriteTransform(curState.anim, curState.animT, time || 0);
                const k = 1 - Math.exp(-22 * (dt || 0.016));
                smooth.ox = lerp(smooth.ox, target.ox, k);
                smooth.oy = lerp(smooth.oy, target.oy, k);
                smooth.sx = lerp(smooth.sx, target.sx, k);
                smooth.sy = lerp(smooth.sy, target.sy, k);
                smooth.skewX = lerp(smooth.skewX, target.skewX, k);
                smooth.rot = (curState.anim === 'doubleJump' || curState.anim === 'launchedStar')
                    ? target.rot
                    : lerp(smooth.rot, target.rot, k);
            }

            // Record dash afterimage ghosts
            if (curState.anim === 'dash') {
                dashGhosts.push({ x: curState.x, y: curState.y, facing: curState.facing, alpha: 0.55 });
                if (dashGhosts.length > 4) dashGhosts.shift();
            }
            for (let i = dashGhosts.length - 1; i >= 0; i--) {
                dashGhosts[i].alpha -= (dt || 0.016) * 3.2;
                if (dashGhosts[i].alpha <= 0) dashGhosts.splice(i, 1);
            }
        }

        function draw(ctx, cam, time) {
            if (!rootStub.visible) return;
            const img = fighterImages[spec.id] || fighterImages.kairo;
            const ppu = cam.ppu * scale;
            // Crisp large Mortal Kombat / Dragon Ball FighterZ sprite scale (~2.55 world units tall!)
            const spriteH = ppu * 2.55;
            const aspect = (img && img.complete && img.naturalHeight > 0)
                ? (img.naturalWidth / img.naturalHeight)
                : 0.65;
            const spriteW = spriteH * aspect;

            const groundPt = cam.worldToScreen(curState.x, 0);
            const feetPt = cam.worldToScreen(curState.x, curState.y);

            // 1. Ground contact shadow
            const shadowScale = clamp(1 - curState.y * 0.14, 0.32, 1.0);
            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
            ctx.beginPath();
            ctx.ellipse(groundPt.x, groundPt.y + 4, spriteW * 0.44 * shadowScale, ppu * 0.16 * shadowScale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // 2. Dash afterimage ghosts
            if (img && img.complete && img.naturalWidth > 0 && dashGhosts.length > 0) {
                for (let g = 0; g < dashGhosts.length; g++) {
                    const gh = dashGhosts[g];
                    const gp = cam.worldToScreen(gh.x, gh.y);
                    ctx.save();
                    ctx.globalAlpha = gh.alpha * 0.5;
                    ctx.translate(gp.x, gp.y);
                    ctx.scale(gh.facing, 1);
                    ctx.filter = 'brightness(1.4) saturate(1.5) drop-shadow(0 0 10px ' + auraColor + ')';
                    ctx.drawImage(img, -spriteW * 0.5, -spriteH, spriteW, spriteH);
                    ctx.restore();
                }
            }

            // 3. Blazing 2D Anime Ki Aura behind fighter
            if (curState.isTransformed || curState.isCharging) {
                drawAura2D(ctx, feetPt.x, feetPt.y, spriteH, auraColor, time, curState.isTransformed);
            }

            // 4. HD Illustrated Anime Fighter Sprite
            const blinkAlpha = (curState.wakeUpInvuln > 0 && Math.floor(time * 24) % 2 === 0) ? 0.52 : 1.0;

            ctx.save();
            ctx.globalAlpha = blinkAlpha;
            ctx.translate(feetPt.x + smooth.ox * curState.facing * ppu, feetPt.y + smooth.oy * ppu);
            ctx.scale(curState.facing, 1);

            // Rotate around center for mid-air flips or knockdowns, around feet for grounded leans
            if (curState.anim === 'doubleJump' || curState.anim === 'launchedStar') {
                ctx.translate(0, -spriteH * 0.5);
                ctx.rotate(smooth.rot);
                ctx.scale(smooth.sx, smooth.sy);
                ctx.translate(0, spriteH * 0.5);
            } else {
                if (smooth.skewX) ctx.transform(1, 0, smooth.skewX, 1, 0, 0);
                ctx.rotate(smooth.rot);
                ctx.scale(smooth.sx, smooth.sy);
            }

            // Dynamic filters for Mirror Match alternate color, Super Warrior glow, or Hit flash
            const filters = [];
            if (useAltPalette) filters.push('hue-rotate(155deg) saturate(1.15)');
            if (curState.isTransformed) {
                filters.push('brightness(1.14) saturate(1.35) drop-shadow(0 0 14px ' + auraColor + ')');
            }
            if (curState.anim === 'hit') {
                filters.push('brightness(1.55)');
            }
            if (filters.length > 0) {
                ctx.filter = filters.join(' ');
            }

            if (img && img.complete && img.naturalWidth > 0) {
                ctx.drawImage(img, -spriteW * 0.5, -spriteH, spriteW, spriteH);
            }
            ctx.filter = 'none';

            // 5. Crisp 2D Anime Motion Slash Arcs on Punches, Kicks & Sweeps
            drawAttackSlash(ctx, curState.anim, spriteH, auraColor);

            // 6. Energy Guard Shield when blocking
            if (curState.anim === 'guard') {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                const shX = spriteW * 0.34;
                const shY = -spriteH * 0.52;
                const shGrad = ctx.createRadialGradient(shX, shY, 4, shX, shY, spriteH * 0.42);
                shGrad.addColorStop(0, 'rgba(255,255,255,0.55)');
                shGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.45)');
                shGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
                ctx.fillStyle = shGrad;
                ctx.beginPath();
                ctx.ellipse(shX, shY, spriteW * 0.22, spriteH * 0.44, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#7dd3fc';
                ctx.lineWidth = 3;
                ctx.stroke();
                ctx.restore();
            }

            // 7. Super Cast / Ki Charge hand glow
            if (curState.anim === 'superCast' || curState.anim === 'finisherPose' || curState.anim === 'kiShot') {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                const hx = spriteW * 0.36;
                const hy = -spriteH * 0.54;
                const r = spriteH * (curState.anim === 'kiShot' ? 0.14 : 0.24);
                const hg = ctx.createRadialGradient(hx, hy, 2, hx, hy, r);
                hg.addColorStop(0, '#ffffff');
                hg.addColorStop(0.5, auraColor);
                hg.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = hg;
                ctx.beginPath();
                ctx.arc(hx, hy, r, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            ctx.restore();

            // 8. 2D Faceted Ice Crystal Prison (Glacius Zero Absoluto!)
            if (curState.isFrozen) {
                const iceH = spriteH * 1.06;
                const iceW = spriteW * 0.62;
                ctx.save();
                ctx.translate(feetPt.x, feetPt.y);
                ctx.fillStyle = 'rgba(103, 232, 249, 0.46)';
                ctx.strokeStyle = '#e0f2fe';
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                ctx.moveTo(-iceW, 4);
                ctx.lineTo(-iceW * 1.06, -iceH * 0.55);
                ctx.lineTo(-iceW * 0.45, -iceH);
                ctx.lineTo(iceW * 0.55, -iceH * 0.96);
                ctx.lineTo(iceW * 1.04, -iceH * 0.45);
                ctx.lineTo(iceW * 0.92, 4);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                ctx.strokeStyle = 'rgba(255,255,255,0.78)';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(-iceW * 0.55, -iceH * 0.82);
                ctx.lineTo(iceW * 0.25, -iceH * 0.22);
                ctx.stroke();
                ctx.restore();
            }

            // 9. 3 Orbiting Golden Stars when Dizzy ("FINALIZA-O!") or Defeated Sitting
            if (curState.isDizzy || curState.anim === 'defeatedSit') {
                const starY = feetPt.y - (curState.anim === 'defeatedSit' ? spriteH * 0.78 : spriteH * 1.04);
                drawDizzyStars2D(ctx, feetPt.x, starY, ppu * 0.30, time);
            }
        }

        return {
            root: rootStub,
            parts: {},
            auraGroup: null,
            icePrisonMesh: null,
            dizzyStarsGroup: null,
            setTransformed: setTransformed,
            setFrozen: setFrozen,
            setDizzy: setDizzy,
            updateVisuals: updateVisuals,
            draw: draw
        };
    }

    window.VK.Fighters = {
        createFighterMesh: createFighterMesh
    };
})();
