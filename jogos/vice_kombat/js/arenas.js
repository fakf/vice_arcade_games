/* ============================================================================
 * Vice Kombat — 2D HD Painted Arcade Stages, Projectiles & Anime VFX (VK.Arenas)
 * ============================================================================ */
(function () {
    'use strict';

    window.VK = window.VK || {};

    let currentArenaId = 'temple';
    let arenaTime = 0;
    let arenaIntensity = 0.15;
    let lightningFlash = 0;
    let nextLightning = 4.0;
    let superFlashTimer = 0;
    let superFlashColor = '#facc15';

    // Preload HD 2D painted stage backgrounds
    const stageImages = {};
    const stageSources = {
        temple: 'assets/stage_temple.jpg',
        volcano: 'assets/stage_volcano.jpg',
        neon_ring: 'assets/stage_neon_ring.jpg'
    };

    Object.keys(stageSources).forEach(function (id) {
        const img = new Image();
        img.src = stageSources[id];
        stageImages[id] = img;
    });

    // Subtle animated atmospheric overlays on top of painted HD backgrounds
    const embers = [];
    for (let i = 0; i < 34; i++) {
        embers.push({
            x: (Math.random() - 0.5) * 30,
            y: Math.random() * 8,
            vy: 0.7 + Math.random() * 1.5,
            size: 1.5 + Math.random() * 2.6,
            phase: Math.random() * Math.PI * 2
        });
    }

    let vfxList = [];
    let activeProjectiles = [];

    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    function buildArena(_scene, arenaId) {
        currentArenaId = (arenaId === 'volcano' || arenaId === 'neon_ring') ? arenaId : 'temple';
        lightningFlash = 0;
        nextLightning = 3.5 + Math.random() * 3.5;
    }

    function updateArena(dt, time, intensity) {
        arenaTime = time || (arenaTime + dt);
        arenaIntensity = clamp(intensity || 0.15, 0, 1);

        if (superFlashTimer > 0) {
            superFlashTimer = Math.max(0, superFlashTimer - dt);
        }

        if (currentArenaId === 'volcano') {
            nextLightning -= dt;
            if (nextLightning <= 0) {
                lightningFlash = 0.78;
                nextLightning = 4.5 + Math.random() * 4.5;
            }
            if (lightningFlash > 0) {
                lightningFlash = Math.max(0, lightningFlash - dt * 3.0);
            }
            for (let i = 0; i < embers.length; i++) {
                const e = embers[i];
                e.y += e.vy * dt;
                e.x += Math.sin(arenaTime * 2 + e.phase) * 0.35 * dt;
                if (e.y > 9) {
                    e.y = -0.3;
                    e.x = (Math.random() - 0.5) * 30;
                }
            }
        }
    }

    // =========================================================================
    // VFX SPAWNERS
    // =========================================================================
    function spawnHitSparks(x, y, color, isHeavy) {
        const count = isHeavy ? 16 : 9;
        const col = color || '#facc15';
        vfxList.push({
            kind: 'hit_burst',
            x: x,
            y: y,
            color: col,
            radius: isHeavy ? 1.25 : 0.78,
            t: 0,
            dur: isHeavy ? 0.24 : 0.16
        });
        for (let i = 0; i < count; i++) {
            const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
            const spd = (isHeavy ? 7.0 : 4.4) + Math.random() * 5.2;
            vfxList.push({
                kind: 'spark',
                x: x,
                y: y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                color: i % 3 === 0 ? '#ffffff' : col,
                size: isHeavy ? 4.8 : 3.2,
                t: 0,
                dur: 0.22 + Math.random() * 0.16
            });
        }
    }

    function spawnShockwave(x, y, color, radius) {
        vfxList.push({
            kind: 'shockwave',
            x: x,
            y: y,
            color: color || '#38bdf8',
            maxR: radius || 2.5,
            t: 0,
            dur: 0.34
        });
    }

    function spawnDashTrail(x, y, color, facing) {
        vfxList.push({
            kind: 'dash_trail',
            x: x,
            y: y,
            color: color || '#38bdf8',
            facing: facing || 1,
            t: 0,
            dur: 0.22
        });
    }

    function spawnTeleportFlash(x, y, color) {
        vfxList.push({
            kind: 'teleport',
            x: x,
            y: y,
            color: color || '#fb923c',
            t: 0,
            dur: 0.26
        });
    }

    function spawnBeam(originX, originY, facing, color, coreColor, height, duration) {
        vfxList.push({
            kind: 'beam',
            x: originX,
            y: originY,
            facing: facing || 1,
            color: color || '#38bdf8',
            coreColor: coreColor || '#ffffff',
            height: height || 1.25,
            t: 0,
            dur: duration || 0.55
        });
        superFlashTimer = Math.max(superFlashTimer, 0.30);
        superFlashColor = color || '#38bdf8';
    }

    function spawnStarTwinkle(x, y, color) {
        vfxList.push({
            kind: 'star_twinkle',
            x: x,
            y: y,
            color: color || '#fde047',
            t: 0,
            dur: 0.95
        });
    }

    function triggerSuperBackdrop(color, dur) {
        superFlashColor = color || '#facc15';
        superFlashTimer = Math.max(superFlashTimer, dur || 0.35);
    }

    function updateVfx(dt) {
        for (let i = vfxList.length - 1; i >= 0; i--) {
            const v = vfxList[i];
            v.t += dt;
            if (v.kind === 'spark') {
                v.x += v.vx * dt;
                v.y += v.vy * dt;
                v.vy -= 14 * dt;
            }
            if (v.t >= v.dur) {
                vfxList.splice(i, 1);
            }
        }
    }

    function clearVfx() {
        vfxList = [];
        superFlashTimer = 0;
    }

    function syncProjectiles(projList) {
        activeProjectiles = Array.isArray(projList) ? projList.slice() : [];
    }

    function clearProjectiles() {
        activeProjectiles = [];
    }

    // =========================================================================
    // HD PAINTED STAGE RENDERER WITH PARALLAX + LIVING ATMOSPHERE
    // =========================================================================
    function renderBackground(ctx, cam) {
        const w = cam.w;
        const h = cam.h;
        const img = stageImages[currentArenaId];

        if (img && img.complete && img.naturalWidth > 0) {
            // Slight 14% horizontal overscan for smooth Mortal Kombat 2D camera parallax!
            const imgAspect = img.naturalWidth / img.naturalHeight;
            const viewAspect = w / Math.max(1, h);
            let drawW, drawH;
            if (viewAspect > imgAspect) {
                drawW = w * 1.14;
                drawH = drawW / imgAspect;
            } else {
                drawH = h * 1.06;
                drawW = drawH * imgAspect;
                if (drawW < w * 1.14) {
                    drawW = w * 1.14;
                    drawH = drawW / imgAspect;
                }
            }
            const maxPanX = (drawW - w) * 0.48;
            const panX = clamp((-cam.x / 6.5) * maxPanX, -maxPanX, maxPanX);
            const drawX = (w - drawW) * 0.5 + panX + cam.sx * 0.35;
            // Anchor bottom slightly below viewport so the painted stage floor aligns right under boots
            const drawY = h - drawH + cam.sy * 0.35;
            ctx.drawImage(img, drawX, drawY, drawW, drawH);

            // Subtle dark vignette at very top so HUD bars always stay super crisp & legible
            const topShade = ctx.createLinearGradient(0, 0, 0, h * 0.22);
            topShade.addColorStop(0, 'rgba(2, 6, 23, 0.55)');
            topShade.addColorStop(1, 'rgba(2, 6, 23, 0)');
            ctx.fillStyle = topShade;
            ctx.fillRect(0, 0, w, h * 0.22);
        } else {
            // Instant fallback gradient while image decodes
            const bg = ctx.createLinearGradient(0, 0, 0, h);
            bg.addColorStop(0, '#0f172a');
            bg.addColorStop(1, '#1e1b4b');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, w, h);
        }

        // Living animated stage atmosphere overlays
        if (currentArenaId === 'temple') {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let o = 0; o < 4; o++) {
                const ox = w * (0.18 + o * 0.21) - cam.x * cam.ppu * 0.25;
                const oy = h * 0.34 + Math.sin(arenaTime * 1.9 + o * 1.6) * 18;
                const og = ctx.createRadialGradient(ox, oy, 2, ox, oy, 28);
                og.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
                og.addColorStop(0.4, 'rgba(253, 224, 71, 0.55)');
                og.addColorStop(1, 'rgba(253, 224, 71, 0)');
                ctx.fillStyle = og;
                ctx.beginPath();
                ctx.arc(ox, oy, 28, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        } else if (currentArenaId === 'volcano') {
            if (lightningFlash > 0.05) {
                ctx.fillStyle = 'rgba(224, 242, 254, ' + (lightningFlash * 0.26) + ')';
                ctx.fillRect(0, 0, w, h * 0.72);
            }
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < embers.length; i++) {
                const e = embers[i];
                const ex = w * 0.5 + (e.x - cam.x * 0.45) * cam.ppu;
                const ey = cam.groundY - e.y * cam.ppu;
                ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#fb923c';
                ctx.beginPath();
                ctx.arc(ex, ey, e.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        } else if (currentArenaId === 'neon_ring') {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let s = 0; s < 3; s++) {
                const sx = w * (0.2 + s * 0.3);
                const sway = Math.sin(arenaTime * (1.2 + s * 0.28) + s) * (w * 0.14);
                const beamGrad = ctx.createLinearGradient(sx, 0, sx + sway, h * 0.8);
                beamGrad.addColorStop(0, s % 2 === 0 ? 'rgba(34, 211, 238, 0.16)' : 'rgba(236, 72, 153, 0.16)');
                beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = beamGrad;
                ctx.beginPath();
                ctx.moveTo(sx - 16, 0);
                ctx.lineTo(sx + 16, 0);
                ctx.lineTo(sx + sway + 85, h * 0.8);
                ctx.lineTo(sx + sway - 85, h * 0.8);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }

        // Dramatic anime speed-lines backdrop during Super Flash / Finisher
        if (superFlashTimer > 0) {
            const alpha = clamp(superFlashTimer * 2.2, 0, 0.58);
            ctx.save();
            ctx.fillStyle = 'rgba(2, 6, 23, ' + alpha + ')';
            ctx.fillRect(0, 0, w, h);

            const cx = w * 0.5;
            const cy = h * 0.48;
            const maxR = Math.hypot(w, h) * 0.65;
            ctx.strokeStyle = superFlashColor;
            ctx.globalAlpha = alpha * 0.8;
            ctx.lineWidth = 2.5;
            for (let i = 0; i < 30; i++) {
                const ang = (Math.PI * 2 * i) / 30 + arenaTime * 3.8;
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(ang) * maxR * 0.32, cy + Math.sin(ang) * maxR * 0.32);
                ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    // =========================================================================
    // FOREGROUND: PROJECTILES & 2D ANIME VFX
    // =========================================================================
    function renderProjectiles(ctx, cam) {
        for (let i = 0; i < activeProjectiles.length; i++) {
            const p = activeProjectiles[i];
            const pos = cam.worldToScreen(p.x, p.y);
            const r = Math.max(12, (p.radius || 0.38) * cam.ppu);
            const col = p.color || '#facc15';
            const dir = (p.vx || 1) >= 0 ? 1 : -1;

            ctx.save();
            ctx.translate(pos.x, pos.y);

            if (p.kind === 'thunder_disc') {
                ctx.save();
                ctx.scale(1.4, 0.36);
                ctx.rotate(arenaTime * 18);
                const g = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.5);
                g.addColorStop(0, '#ffffff');
                g.addColorStop(0.5, col);
                g.addColorStop(1, 'rgba(34, 211, 238, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            } else if (p.kind === 'cryo_wave') {
                const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.65);
                g.addColorStop(0, '#ffffff');
                g.addColorStop(0.45, '#67e8f9');
                g.addColorStop(1, 'rgba(6, 182, 212, 0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#e0f2fe';
                ctx.strokeStyle = '#0284c7';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(dir * r * 1.45, 0);
                ctx.lineTo(-dir * r * 0.75, -r * 0.9);
                ctx.lineTo(-dir * r * 0.35, 0);
                ctx.lineTo(-dir * r * 0.75, r * 0.9);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            } else {
                const tailGrad = ctx.createLinearGradient(0, 0, -dir * r * 3.4, 0);
                tailGrad.addColorStop(0, col);
                tailGrad.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = tailGrad;
                ctx.beginPath();
                ctx.moveTo(0, -r * 0.8);
                ctx.lineTo(-dir * r * 3.4, 0);
                ctx.lineTo(0, r * 0.8);
                ctx.closePath();
                ctx.fill();

                const orbGrad = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.6);
                orbGrad.addColorStop(0, '#ffffff');
                orbGrad.addColorStop(0.45, col);
                orbGrad.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = orbGrad;
                ctx.beginPath();
                ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
                ctx.fill();

                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(0, 0, r * 0.54, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();
        }
    }

    function renderForegroundAndVfx(ctx, cam) {
        renderProjectiles(ctx, cam);

        for (let i = 0; i < vfxList.length; i++) {
            const v = vfxList[i];
            const p = clamp(v.t / v.dur, 0, 1);
            const alpha = 1 - p;
            const pos = cam.worldToScreen(v.x, v.y);

            ctx.save();
            if (v.kind === 'hit_burst') {
                const r = v.radius * cam.ppu * (0.48 + p * 0.95);
                ctx.translate(pos.x, pos.y);
                ctx.globalAlpha = alpha;
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = v.color;
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                const spikes = 8;
                for (let s = 0; s < spikes * 2; s++) {
                    const rad = s % 2 === 0 ? r : r * 0.34;
                    const ang = (Math.PI * s) / spikes;
                    if (s === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
                    else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            } else if (v.kind === 'spark') {
                ctx.globalAlpha = alpha;
                ctx.fillStyle = v.color;
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, v.size * (1 - p * 0.5), 0, Math.PI * 2);
                ctx.fill();
            } else if (v.kind === 'shockwave') {
                const r = v.maxR * cam.ppu * (0.2 + p * 0.92);
                ctx.globalAlpha = alpha * 0.88;
                ctx.strokeStyle = v.color;
                ctx.lineWidth = Math.max(2, 9 * alpha);
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
                ctx.stroke();
            } else if (v.kind === 'dash_trail') {
                ctx.globalAlpha = alpha * 0.78;
                ctx.strokeStyle = v.color;
                ctx.lineWidth = 4.5;
                for (let l = 0; l < 4; l++) {
                    const ly = pos.y - (0.35 + l * 0.45) * cam.ppu;
                    ctx.beginPath();
                    ctx.moveTo(pos.x, ly);
                    ctx.lineTo(pos.x - v.facing * cam.ppu * (1.35 + (l % 2) * 0.65), ly);
                    ctx.stroke();
                }
            } else if (v.kind === 'teleport') {
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = v.color;
                ctx.lineWidth = 3.5;
                const h = 2.4 * cam.ppu;
                for (let l = -2; l <= 2; l++) {
                    ctx.beginPath();
                    ctx.moveTo(pos.x + l * 12, pos.y - h * (0.2 + p * 0.8));
                    ctx.lineTo(pos.x + l * 12, pos.y + 10);
                    ctx.stroke();
                }
            } else if (v.kind === 'beam') {
                const beamLen = 25 * cam.ppu;
                const fade = p > 0.82 ? (1 - p) / 0.18 : 1;
                const halfH = (v.height * 0.54) * cam.ppu * fade;
                const pulse = 1 + Math.sin(arenaTime * 48) * 0.12;
                const x0 = pos.x;
                const x1 = pos.x + v.facing * beamLen;

                ctx.globalCompositeOperation = 'lighter';
                ctx.fillStyle = v.color;
                ctx.globalAlpha = 0.78 * fade;
                ctx.fillRect(Math.min(x0, x1), pos.y - halfH * 1.45 * pulse, beamLen, halfH * 2.9 * pulse);

                ctx.fillStyle = v.coreColor || '#ffffff';
                ctx.globalAlpha = 0.96 * fade;
                ctx.fillRect(Math.min(x0, x1), pos.y - halfH * 0.64, beamLen, halfH * 1.28);

                const sg = ctx.createRadialGradient(x0, pos.y, 4, x0, pos.y, halfH * 1.9);
                sg.addColorStop(0, '#ffffff');
                sg.addColorStop(0.5, v.color);
                sg.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = sg;
                ctx.beginPath();
                ctx.arc(x0, pos.y, halfH * 1.9, 0, Math.PI * 2);
                ctx.fill();
            } else if (v.kind === 'star_twinkle') {
                const scale = p < 0.35 ? p / 0.35 : (1 - p) / 0.65;
                const r = cam.ppu * 1.75 * Math.max(0.05, scale);
                ctx.translate(pos.x, pos.y);
                ctx.globalAlpha = Math.max(0, scale);
                ctx.fillStyle = '#ffffff';
                ctx.shadowColor = v.color;
                ctx.shadowBlur = 26;
                ctx.beginPath();
                for (let s = 0; s < 8; s++) {
                    const rad = s % 2 === 0 ? r : r * 0.18;
                    const ang = (Math.PI * s) / 4;
                    if (s === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
                    else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
                }
                ctx.closePath();
                ctx.fill();
                ctx.shadowBlur = 0;
            }
            ctx.restore();
        }
    }

    window.VK.Arenas = {
        buildArena: buildArena,
        updateArena: updateArena,
        syncProjectiles: syncProjectiles,
        clearProjectiles: clearProjectiles,
        spawnHitSparks: spawnHitSparks,
        spawnShockwave: spawnShockwave,
        spawnDashTrail: spawnDashTrail,
        spawnTeleportFlash: spawnTeleportFlash,
        spawnBeam: spawnBeam,
        spawnStarTwinkle: spawnStarTwinkle,
        triggerSuperBackdrop: triggerSuperBackdrop,
        updateVfx: updateVfx,
        clearVfx: clearVfx,
        renderBackground: renderBackground,
        renderForegroundAndVfx: renderForegroundAndVfx
    };
})();
