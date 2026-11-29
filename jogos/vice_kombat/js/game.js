/* ============================================================================
 * Vice Kombat — Core 2.5D Combat Engine, State Machine, Input & UI (VK.Game)
 * SPEC Sections 3, 4, 6.4, 7, 8, 9.2, 10, 11
 * ============================================================================ */
(function () {
    'use strict';

    window.VK = window.VK || {};

    // =========================================================================
    // CONSTANTS & HELPERS
    // =========================================================================
    const SAVE_KEY = 'vk_vice_kombat_save_v1';
    const DEFAULT_SAVE = {
        muted: false,
        preferredDifficulty: 'medium',
        lastFighterId: 'kairo',
        towerChampions: {},
        totalWins: 0
    };

    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function cfg() {
        return window.VK.Config;
    }

    function audio() {
        return window.VK.Audio || {
            unlock: function () {},
            setMuted: function () {},
            isMuted: function () { return false; },
            setMusicMode: function () {},
            playSfx: function () {},
            setChargeSound: function () {}
        };
    }

    function arenasMod() {
        return window.VK.Arenas || null;
    }

    function fightersMod() {
        return window.VK.Fighters || null;
    }

    function netMod() {
        return window.VK.Net || null;
    }

    function aiMod() {
        return window.VK.AI || null;
    }

    function getFighterCfg(id) {
        const c = cfg();
        if (c && typeof c.getFighter === 'function') return c.getFighter(id);
        if (c && Array.isArray(c.FIGHTERS)) {
            for (let i = 0; i < c.FIGHTERS.length; i++) {
                if (c.FIGHTERS[i].id === id) return c.FIGHTERS[i];
            }
            return c.FIGHTERS[0];
        }
        return { id: id || 'kairo', name: 'Kairo', title: 'Guerreiro Solar', scale: 1, walkSpeed: 6.8, kiColor: '#facc15', auraHex: '#fde047', special: { name: 'Super' }, finisher: { name: 'Final', color: '#facc15', coreColor: '#ffffff' } };
    }

    function getArenaName(id) {
        if (id === 'random') return 'Aleatória';
        const c = cfg();
        if (c && typeof c.getArena === 'function') return c.getArena(id).name;
        const map = { temple: 'Templo Celeste', volcano: 'Planeta Vulcão', neon_ring: 'Torneio Néon' };
        return map[id] || 'Templo Celeste';
    }

    function resolveArenaId(id) {
        if (id && id !== 'random') return id;
        const ids = ['temple', 'volcano', 'neon_ring'];
        return ids[Math.floor(Math.random() * ids.length)];
    }

    function isTouchDevice() {
        return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    }

    // =========================================================================
    // PERSISTENCE (localStorage with safe fallback)
    // =========================================================================
    let saveData = Object.assign({}, DEFAULT_SAVE, { towerChampions: {} });

    function loadSave() {
        try {
            const raw = window.localStorage.getItem(SAVE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    saveData = {
                        muted: !!parsed.muted,
                        preferredDifficulty: ['easy', 'medium', 'hard'].indexOf(parsed.preferredDifficulty) !== -1 ? parsed.preferredDifficulty : 'medium',
                        lastFighterId: (cfg() && cfg().isValidFighterId && cfg().isValidFighterId(parsed.lastFighterId)) ? parsed.lastFighterId : 'kairo',
                        towerChampions: (parsed.towerChampions && typeof parsed.towerChampions === 'object') ? parsed.towerChampions : {},
                        totalWins: Number.isFinite(parsed.totalWins) && parsed.totalWins >= 0 ? Math.floor(parsed.totalWins) : 0
                    };
                }
            }
        } catch (e) {
            // Restricted private mode fallback in memory
        }
    }

    function persistSave() {
        try {
            window.localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
        } catch (e) {}
    }

    // =========================================================================
    // DOM REFERENCES
    // =========================================================================
    const dom = {};
    function cacheDom() {
        const ids = [
            'game-canvas-container',
            'screen-menu', 'menu-total-wins', 'btn-menu-mute',
            'btn-mode-online', 'btn-mode-tower', 'btn-mode-cpu', 'btn-mode-local2p',
            'screen-online-lobby', 'btn-lobby-back', 'lobby-status-box', 'lobby-status-text',
            'lobby-code-panel', 'lobby-host-code', 'btn-copy-code', 'btn-lobby-cancel',
            'lobby-panels', 'btn-create-private', 'priv-keypad', 'btn-join-private',
            'screen-select', 'btn-select-back', 'select-mode-title', 'select-online-badge',
            'select-p1-card', 'select-p2-card', 'select-p1-slot-label', 'select-p2-slot-label',
            'select-p1-name', 'select-p2-name', 'select-p1-super', 'select-p2-super',
            'select-p1-ready', 'select-p2-ready', 'btn-p2-random',
            'select-turn-tabs', 'tab-pick-p1', 'tab-pick-p2',
            'fighters-grid', 'arena-selector-wrap', 'arena-host-note', 'difficulty-selector-wrap',
            'btn-select-confirm', 'select-wait-msg',
            'screen-tower', 'tower-player-sub', 'tower-steps-list', 'btn-tower-back', 'btn-tower-fight',
            'hud-playing', 'portrait-tip', 'btn-close-portrait-tip',
            'hud-p1-name', 'hud-p2-name', 'hud-p1-super-tag', 'hud-p2-super-tag',
            'hud-p1-rounds', 'hud-p2-rounds',
            'hud-p1-hp-trail', 'hud-p1-hp', 'hud-p2-hp-trail', 'hud-p2-hp',
            'hud-p1-ki-wrap', 'hud-p1-ki', 'hud-p1-ki-text',
            'hud-p2-ki-wrap', 'hud-p2-ki', 'hud-p2-ki-text',
            'hud-timer', 'hud-round-label', 'hud-ping-badge', 'btn-hud-mute', 'btn-hud-pause',
            'hud-p1-combo', 'hud-p2-combo', 'hud-banner', 'hud-banner-title', 'hud-banner-sub',
            'pc-legend-1p', 'pc-legend-2p',
            'touch-controls', 'touch-jump', 'touch-joystick', 'touch-stick-knob',
            'touch-super', 'touch-ki', 'touch-punch', 'touch-kick', 'touch-guard',
            'screen-paused', 'pause-online-note', 'btn-pause-resume', 'btn-pause-restart',
            'btn-pause-reselect', 'btn-pause-mute', 'btn-pause-touch', 'btn-pause-leave',
            'btn-pause-menu', 'btn-pause-catalog',
            'screen-match-over', 'over-title', 'over-subtitle', 'over-session-score',
            'over-reaction-bubble', 'over-reactions', 'over-online-status',
            'btn-over-next-tower', 'btn-over-rematch', 'btn-over-reselect', 'btn-over-leave', 'btn-over-menu',
            'modal-online-disconnect', 'disconnect-modal-msg', 'btn-disc-lobby', 'btn-disc-menu'
        ];
        for (let i = 0; i < ids.length; i++) {
            dom[ids[i]] = document.getElementById(ids[i]);
        }
    }

    // =========================================================================
    // THREE.JS SCENE & RENDERER
    // =========================================================================
    let scene = null;
    let camera = null;
    let renderer = null;
    let currentArenaId = null;
    let p1Visual = null;
    let p2Visual = null;
    let fallbackProjGroup = null;
    let fallbackProjMeshes = {};
    let shakeTime = 0;
    let shakeIntensity = 0;
    let camPos = { x: 0, y: 2.4, z: 10.5 };
    let camLook = { x: 0, y: 1.4, z: 0 };

    function initThree() {
        const container = dom['game-canvas-container'];
        scene = new window.THREE.Scene();
        scene.background = new window.THREE.Color('#090d1a');

        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera = new window.THREE.PerspectiveCamera(44, w / h, 0.1, 180);
        camera.position.set(0, 2.5, 10.5);
        camera.lookAt(0, 1.4, 0);

        renderer = new window.THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = window.THREE.PCFSoftShadowMap;
        container.replaceChildren(renderer.domElement);

        fallbackProjGroup = new window.THREE.Group();
        scene.add(fallbackProjGroup);

        window.addEventListener('resize', onWindowResize);
    }

    function onWindowResize() {
        if (!renderer || !camera) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        updatePortraitTip();
    }

    function buildSceneArena(arenaId) {
        const target = resolveArenaId(arenaId);
        if (currentArenaId === target && arenasMod()) return;
        currentArenaId = target;
        const aMod = arenasMod();
        if (aMod && typeof aMod.buildArena === 'function') {
            aMod.buildArena(scene, target);
        }
    }

    function clearFighterMeshes() {
        if (p1Visual && p1Visual.root) {
            scene.remove(p1Visual.root);
            p1Visual = null;
        }
        if (p2Visual && p2Visual.root) {
            scene.remove(p2Visual.root);
            p2Visual = null;
        }
    }

    function spawnFighterMeshes(f1Id, f2Id) {
        clearFighterMeshes();
        const fMod = fightersMod();
        if (!fMod || typeof fMod.createFighterMesh !== 'function') return;
        const isMirror = f1Id === f2Id;
        p1Visual = fMod.createFighterMesh(f1Id, false);
        p2Visual = fMod.createFighterMesh(f2Id, isMirror);
        if (p1Visual && p1Visual.root) scene.add(p1Visual.root);
        if (p2Visual && p2Visual.root) scene.add(p2Visual.root);
    }

    function triggerShake(intensity, duration) {
        shakeIntensity = Math.max(shakeIntensity, intensity || 0.25);
        shakeTime = Math.max(shakeTime, duration || 0.16);
    }

    // Safe wrappers for Arenas VFX & projectile rendering
    function vfxCall(methodName) {
        const aMod = arenasMod();
        if (!aMod || typeof aMod[methodName] !== 'function') return;
        const args = Array.prototype.slice.call(arguments, 1);
        try {
            aMod[methodName].apply(aMod, args);
        } catch (e) {}
    }

    function syncProjectileVisuals(projList, dt, time) {
        const aMod = arenasMod();
        if (aMod && typeof aMod.syncProjectiles === 'function') {
            aMod.syncProjectiles(projList, dt, time);
            return;
        }
        if (aMod && typeof aMod.updateProjectiles === 'function') {
            aMod.updateProjectiles(projList, dt, time);
            return;
        }
        // Fallback projectile renderer if Arenas doesn't expose syncProjectiles/updateProjectiles
        const activeIds = {};
        for (let i = 0; i < projList.length; i++) {
            const p = projList[i];
            activeIds[p.id] = true;
            let mesh = fallbackProjMeshes[p.id];
            if (!mesh) {
                const geom = p.kind === 'thunder_disc'
                    ? new window.THREE.TorusGeometry(p.radius || 0.45, 0.12, 8, 20)
                    : new window.THREE.SphereGeometry(p.radius || 0.38, 14, 14);
                const mat = new window.THREE.MeshBasicMaterial({ color: p.color || '#facc15' });
                mesh = new window.THREE.Mesh(geom, mat);
                if (p.kind === 'thunder_disc') mesh.rotation.x = Math.PI * 0.5;
                fallbackProjGroup.add(mesh);
                fallbackProjMeshes[p.id] = mesh;
            }
            mesh.position.set(p.x, p.y, 0);
            if (p.kind === 'thunder_disc') mesh.rotation.z += dt * 18;
        }
        const keys = Object.keys(fallbackProjMeshes);
        for (let k = 0; k < keys.length; k++) {
            const id = keys[k];
            if (!activeIds[id]) {
                fallbackProjGroup.remove(fallbackProjMeshes[id]);
                delete fallbackProjMeshes[id];
            }
        }
    }

    // =========================================================================
    // GAME APP STATE
    // =========================================================================
    let screenState = 'MENU'; // MENU | ONLINE_LOBBY | CHARACTER_SELECT | TOWER_LADDER | PLAYING | PAUSED | MATCH_OVER | TOWER_VICTORY
    let gameMode = 'QUICK_CPU'; // ARCADE_TOWER | QUICK_CPU | LOCAL_2P | ONLINE
    let onlineRole = null; // 'host' | 'guest' | null

    // Selection state
    let selP1 = 'kairo';
    let selP2 = 'vex';
    let selArena = 'temple';
    let selDifficulty = 'medium';
    let selPickingSlot = 'p1'; // for LOCAL_2P / QUICK_CPU
    let selP1Ready = false;
    let selP2Ready = false;

    // Tower state
    let towerLadder = [];
    let towerStepIdx = 0;

    // Session wins
    let sessionWins = { p1: 0, p2: 0 };

    // Post-match online handshake
    let localPostCmd = null; // 'rematch' | 'reselect' | null
    let remotePostCmd = null;
    let reactionBubbleTimer = 0;

    // Private keypad buffer
    let privCodeDigits = '';

    // Touch controls state
    let touchEnabled = false;
    let portraitTipDismissed = false;

    // AI controller
    let aiController = null;

    // =========================================================================
    // COMBAT ENGINE STATE
    // =========================================================================
    let combat = null;
    let simTime = 0;
    let lastFrameTime = performance.now();
    let hostTick = 0;
    let hostStateAccum = 0;
    let hostBgInterval = null;
    let nextEventId = 1;
    let recentEvents = []; // kept for last 3 HOST_STATE packets
    let lastProcessedEventId = 0;
    let nextProjectileId = 1;

    // Guest input transmission state
    let guestInputAccum = 0;
    let guestSeq = { jump: 0, punch: 0, kick: 0, kiTap: 0, dash: 0, super: 0 };
    let hostLastGuestSeq = { jump: 0, punch: 0, kick: 0, kiTap: 0, dash: 0, super: 0 };
    let hostLatestGuestRaw = {
        moveX: 0, crouch: false, guard: false, chargeHold: false, dashDir: 1,
        seqJump: 0, seqPunch: 0, seqKick: 0, seqKiTap: 0, seqDash: 0, seqSuper: 0
    };
    let lastGuestSentSignature = '';

    // Guest snapshot target for smooth 60 FPS lerp
    let guestSnapshot = null;

    function createFighterState(slot, fighterId, startX, facing) {
        const fCfg = getFighterCfg(fighterId);
        return {
            slot: slot,
            fighterId: fCfg.id,
            name: fCfg.name,
            scale: fCfg.scale || 1.0,
            walkSpeed: fCfg.walkSpeed || 6.8,
            kiColor: fCfg.kiColor || '#facc15',
            auraHex: fCfg.auraHex || '#fde047',
            x: startX,
            y: 0,
            vx: 0,
            vy: 0,
            facing: facing,
            hp: 100,
            ki: 25,
            jumpsUsed: 0,
            isTransformed: false,
            isFrozen: false,
            freezeTimer: 0,
            freezeImmunity: 0,
            isDizzy: false,
            isCharging: false,
            isGuarding: false,
            isCrouching: false,
            wakeUpInvuln: 0,
            superArmor: false,
            visible: true,

            state: 'idle',
            stateTimer: 0,
            anim: 'idle',
            animT: 0,

            dashTimer: 0,
            dashCooldown: 0,
            dashDir: facing,
            dashKiInvuln: 0,

            moveKey: null,
            moveTimer: 0,
            moveHitApplied: false,
            comboStep: 0,
            comboWindowTimer: 0,
            comboCount: 0,
            comboDisplayTimer: 0,

            isAttacking: false,
            isLowAttack: false,

            superData: null,
            finisherData: null,
            buffer: { action: null, time: -99, dashDir: 1 }
        };
    }

    function initCombatMatch(f1Id, f2Id, arenaId) {
        const resolvedArena = resolveArenaId(arenaId);
        buildSceneArena(resolvedArena);
        spawnFighterMeshes(f1Id, f2Id);

        const c = cfg().COMBAT;
        const p1 = createFighterState('p1', f1Id, -c.startX, 1);
        const p2 = createFighterState('p2', f2Id, c.startX, -1);

        combat = {
            arenaId: resolvedArena,
            p1: p1,
            p2: p2,
            round: 1,
            p1Wins: 0,
            p2Wins: 0,
            roundTimer: c.roundDuration,
            suddenDeath: false,
            phase: 'ROUND_INTRO', // ROUND_INTRO | FIGHTING | DIZZY_WINDOW | FINISHER | ROUND_END | MATCH_END
            phaseTimer: c.roundIntroDuration,
            roundEndWinner: null,
            finisherWinnerSlot: null,
            matchWinnerSlot: null,
            matchWonByFinisher: false,
            projectiles: [],
            superFlashTimer: 0,
            superFlashActor: null,
            bannerText: 'RONDA 1',
            bannerSub: '',
            bannerVisible: true,
            intensity: 0
        };

        hostTick = 0;
        nextEventId = 1;
        recentEvents = [];
        lastProcessedEventId = 0;
        nextProjectileId = 1;
        guestSnapshot = null;
        hostLastGuestSeq = { jump: 0, punch: 0, kick: 0, kiTap: 0, dash: 0, super: 0 };
        hostLatestGuestRaw = {
            moveX: 0, crouch: false, guard: false, chargeHold: false, dashDir: 1,
            seqJump: 0, seqPunch: 0, seqKick: 0, seqKiTap: 0, seqDash: 0, seqSuper: 0
        };
        guestSeq = { jump: 0, punch: 0, kick: 0, kiTap: 0, dash: 0, super: 0 };
        lastGuestSentSignature = '';

        // Setup AI if needed
        if (gameMode === 'QUICK_CPU') {
            aiController = aiMod() ? aiMod().createController(selDifficulty) : null;
        } else if (gameMode === 'ARCADE_TOWER') {
            const step = towerLadder[towerStepIdx];
            aiController = aiMod() ? aiMod().createController(step ? step.difficulty : 'medium') : null;
        } else {
            aiController = null;
        }

        // Update HUD labels
        const p1Tag = gameMode === 'LOCAL_2P' || gameMode === 'ONLINE' ? 'J1' : 'TU';
        const p2Tag = gameMode === 'LOCAL_2P' || gameMode === 'ONLINE' ? 'J2' : 'CPU';
        dom['hud-p1-name'].textContent = p1Tag + ' • ' + p1.name;
        dom['hud-p2-name'].textContent = p2Tag + ' • ' + p2.name;
        dom['hud-p1-hp-trail'].style.width = '100%';
        dom['hud-p2-hp-trail'].style.width = '100%';
        dom['hud-ping-badge'].classList.toggle('hidden', gameMode !== 'ONLINE');

        audio().setChargeSound('p1', false, 0);
        audio().setChargeSound('p2', false, 0);
        audio().setMusicMode('battle');

        emitCombatEvent({ kind: 'roundAnnounce', text: 'RONDA 1', sub: '' });
        showBanner('RONDA 1', '');
        updateHud();
        updateLegendsAndTouchVisibility();
    }

    function resetForNextRound(keepSuddenDeath) {
        const c = cfg().COMBAT;
        const prevKi1 = combat.p1.ki;
        const prevKi2 = combat.p2.ki;
        const f1Id = combat.p1.fighterId;
        const f2Id = combat.p2.fighterId;

        combat.p1 = createFighterState('p1', f1Id, -c.startX, 1);
        combat.p2 = createFighterState('p2', f2Id, c.startX, -1);

        if (keepSuddenDeath) {
            combat.p1.hp = 1;
            combat.p2.hp = 1;
            combat.p1.ki = prevKi1;
            combat.p2.ki = prevKi2;
            combat.p1.isTransformed = prevKi1 >= 100;
            combat.p2.isTransformed = prevKi2 >= 100;
            combat.suddenDeath = true;
            combat.roundTimer = c.suddenDeathDuration;
            combat.phase = 'ROUND_INTRO';
            combat.phaseTimer = 1.6;
            showBanner('⚡ MORTE SÚBITA!', 'Próximo golpe limpo decide!');
            emitCombatEvent({ kind: 'roundAnnounce', text: '⚡ MORTE SÚBITA!', sub: 'Próximo golpe limpo decide!' });
        } else {
            combat.p1.ki = Math.max(c.startKi, Math.round(prevKi1 * 0.5));
            combat.p2.ki = Math.max(c.startKi, Math.round(prevKi2 * 0.5));
            combat.suddenDeath = false;
            combat.roundTimer = c.roundDuration;
            combat.phase = 'ROUND_INTRO';
            combat.phaseTimer = c.roundIntroDuration;
            const label = (combat.p1Wins === 1 && combat.p2Wins === 1) ? 'RONDA FINAL' : ('RONDA ' + combat.round);
            showBanner(label, '');
            emitCombatEvent({ kind: 'roundAnnounce', text: label, sub: '' });
        }

        combat.projectiles = [];
        combat.superFlashTimer = 0;
        combat.superFlashActor = null;
        if (aiController && typeof aiController.reset === 'function') aiController.reset();

        audio().setChargeSound('p1', false, 0);
        audio().setChargeSound('p2', false, 0);
        syncVisualFlags();
    }

    // =========================================================================
    // COMBAT EVENTS (Audio + VFX + Online Deduplication)
    // =========================================================================
    function emitCombatEvent(ev) {
        const full = Object.assign({ eventId: nextEventId++, ttl: 3 }, ev);
        if (gameMode === 'ONLINE' && onlineRole === 'host') {
            recentEvents.push(full);
            if (recentEvents.length > 24) recentEvents.shift();
        }
        applyCombatEventEffects(full);
    }

    function applyCombatEventEffects(ev) {
        if (!ev || !ev.kind) return;
        const a = audio();
        switch (ev.kind) {
            case 'hit':
                a.playSfx(ev.heavy ? 'heavyHit' : 'punch');
                vfxCall('spawnHitSparks', ev.x, ev.y, ev.color || '#facc15', !!ev.heavy);
                if (ev.heavy) {
                    vfxCall('spawnShockwave', ev.x, ev.y, ev.color || '#f97316', 1.4);
                    triggerShake(0.32, 0.16);
                } else {
                    triggerShake(0.14, 0.08);
                }
                if (combat) combat.intensity = Math.min(1, combat.intensity + 0.35);
                break;
            case 'block':
                a.playSfx('block');
                vfxCall('spawnHitSparks', ev.x, ev.y, '#38bdf8', false);
                triggerShake(0.10, 0.06);
                break;
            case 'jump':
                a.playSfx('jump');
                break;
            case 'doubleJump':
                a.playSfx('doubleJump');
                vfxCall('spawnShockwave', ev.x, ev.y, '#e2e8f0', 0.9);
                break;
            case 'dash':
                a.playSfx('dash');
                vfxCall('spawnDashTrail', ev.x, ev.y, ev.color || '#38bdf8', ev.facing || 1);
                break;
            case 'kiBlast':
                a.playSfx('kiBlast');
                break;
            case 'transform':
                a.playSfx('transform');
                vfxCall('spawnShockwave', ev.x, ev.y, ev.color || '#facc15', 2.4);
                triggerShake(0.35, 0.25);
                if (combat) combat.intensity = 1;
                break;
            case 'superFlash':
                a.playSfx('transform');
                vfxCall('spawnShockwave', ev.x, ev.y, ev.color || '#facc15', 2.8);
                triggerShake(0.28, 0.22);
                break;
            case 'beam':
                a.playSfx('beam');
                vfxCall('spawnBeam', ev.x, ev.y, ev.facing || 1, ev.color || '#38bdf8', ev.coreColor || '#fef08a', ev.height || 1.1, ev.duration || 0.55);
                triggerShake(0.35, 0.45);
                break;
            case 'teleport':
                a.playSfx('teleport');
                vfxCall('spawnTeleportFlash', ev.x, ev.y, ev.color || '#ff4500');
                break;
            case 'electric':
                a.playSfx('electric');
                break;
            case 'freeze':
                a.playSfx('freeze');
                vfxCall('spawnShockwave', ev.x, ev.y, '#67e8f9', 1.8);
                break;
            case 'iceShatter':
                a.playSfx('iceShatter');
                vfxCall('spawnHitSparks', ev.x, ev.y, '#67e8f9', true);
                triggerShake(0.30, 0.16);
                break;
            case 'dizzy':
                a.playSfx('finishHim');
                showBanner('⚡ FINALIZA-O! ⚡', 'Prime SUPER / FINALIZAR!');
                triggerShake(0.25, 0.2);
                break;
            case 'finisher':
                a.playSfx('finisherExplosion');
                vfxCall('spawnShockwave', ev.x, ev.y, ev.color || '#facc15', 4.0);
                vfxCall('spawnStarTwinkle', ev.starX !== undefined ? ev.starX : ev.x, ev.starY !== undefined ? ev.starY : 6.5, ev.color || '#fef08a');
                showBanner('🌟 SUPER K.O. ÉPICO! 🌟', ev.finisherName || '');
                triggerShake(0.65, 0.5);
                break;
            case 'ko':
                a.playSfx('ko');
                showBanner(ev.text || 'K.O.!', ev.sub || '');
                triggerShake(0.45, 0.3);
                break;
            case 'roundAnnounce':
                a.playSfx(ev.text === 'LUTAR!' ? 'uiConfirm' : 'uiClick');
                showBanner(ev.text || '', ev.sub || '');
                break;
        }
    }

    function showBanner(title, sub) {
        if (!title) {
            dom['hud-banner'].classList.add('hidden');
            return;
        }
        dom['hud-banner-title'].textContent = title;
        if (sub) {
            dom['hud-banner-sub'].textContent = sub;
            dom['hud-banner-sub'].classList.remove('hidden');
        } else {
            dom['hud-banner-sub'].classList.add('hidden');
        }
        dom['hud-banner'].classList.remove('hidden', 'banner-pop');
        void dom['hud-banner'].offsetWidth;
        dom['hud-banner'].classList.add('banner-pop');
    }

    function hideBanner() {
        dom['hud-banner'].classList.add('hidden');
    }

    // =========================================================================
    // INPUT MANAGER (PC 1P/Online, PC 2P Local, Mobile Multitouch)
    // =========================================================================
    const keysDown = {};
    const slotInputTrack = {
        p1: { kiDownAt: 0, kiHeld: false, kiFiredTap: false, lastTapDir: 0, lastTapTime: 0, lastMoveX: 0 },
        p2: { kiDownAt: 0, kiHeld: false, kiFiredTap: false, lastTapDir: 0, lastTapTime: 0, lastMoveX: 0 }
    };
    const pendingPresses = {
        p1: { jump: false, punch: false, kick: false, kiTap: false, dash: false, dashDir: 1, super: false },
        p2: { jump: false, punch: false, kick: false, kiTap: false, dash: false, dashDir: 1, super: false }
    };

    // Mobile touch state (controls local player: p1, or p2 if Online Guest)
    const touchState = {
        joyId: null,
        joyX: 0,
        joyY: 0,
        joyJumpLocked: false,
        guardDown: false,
        kiDown: false,
        kiDownAt: 0,
        kiCharging: false
    };

    function getLocalPlayerSlot() {
        if (gameMode === 'ONLINE' && onlineRole === 'guest') return 'p2';
        return 'p1';
    }

    function resetAllInputs() {
        const ks = Object.keys(keysDown);
        for (let i = 0; i < ks.length; i++) keysDown[ks[i]] = false;
        ['p1', 'p2'].forEach(function (s) {
            slotInputTrack[s].kiHeld = false;
            slotInputTrack[s].kiDownAt = 0;
            pendingPresses[s].jump = false;
            pendingPresses[s].punch = false;
            pendingPresses[s].kick = false;
            pendingPresses[s].kiTap = false;
            pendingPresses[s].dash = false;
            pendingPresses[s].super = false;
        });
        touchState.joyId = null;
        touchState.joyX = 0;
        touchState.joyY = 0;
        touchState.joyJumpLocked = false;
        touchState.guardDown = false;
        touchState.kiDown = false;
        touchState.kiCharging = false;
        if (dom['touch-stick-knob']) dom['touch-stick-knob'].style.transform = 'translate(0px, 0px)';
        if (dom['touch-ki']) dom['touch-ki'].classList.remove('charging-ring', 'pressed');
        audio().setChargeSound('p1', false, 0);
        audio().setChargeSound('p2', false, 0);
    }

    function registerDashDoubleTap(slot, dir) {
        const now = performance.now() * 0.001;
        const tr = slotInputTrack[slot];
        if (tr.lastTapDir === dir && (now - tr.lastTapTime) <= 0.24) {
            pendingPresses[slot].dash = true;
            pendingPresses[slot].dashDir = dir;
            tr.lastTapDir = 0;
            tr.lastTapTime = 0;
        } else {
            tr.lastTapDir = dir;
            tr.lastTapTime = now;
        }
    }

    function onKeyDown(e) {
        audio().unlock();
        const code = e.code;

        if (code === 'Escape') {
            if (screenState === 'PLAYING') {
                openPause();
                e.preventDefault();
            } else if (screenState === 'PAUSED') {
                closePause();
                e.preventDefault();
            }
            return;
        }

        if (screenState !== 'PLAYING') return;

        // Prevent page scroll on arrow keys / space
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(code) !== -1) {
            e.preventDefault();
        }

        if (keysDown[code]) return; // ignore key repeat
        keysDown[code] = true;

        if (gameMode === 'LOCAL_2P') {
            // Player 1: WASD + F punch, G kick, R ki, H guard/dash, T super
            if (code === 'KeyA') registerDashDoubleTap('p1', -1);
            if (code === 'KeyD') registerDashDoubleTap('p1', 1);
            if (code === 'KeyW') pendingPresses.p1.jump = true;
            if (code === 'KeyF') pendingPresses.p1.punch = true;
            if (code === 'KeyG') pendingPresses.p1.kick = true;
            if (code === 'KeyT') pendingPresses.p1.super = true;
            if (code === 'KeyR') {
                slotInputTrack.p1.kiHeld = true;
                slotInputTrack.p1.kiDownAt = performance.now() * 0.001;
            }
            if (code === 'KeyH') {
                // Dash if not crouching and holding direction
                const crouch1 = !!keysDown['KeyS'];
                const mx1 = (keysDown['KeyD'] ? 1 : 0) - (keysDown['KeyA'] ? 1 : 0);
                if (!crouch1 && mx1 !== 0) {
                    pendingPresses.p1.dash = true;
                    pendingPresses.p1.dashDir = mx1;
                }
            }

            // Player 2: Arrows + K/Num1 punch, L/Num2 kick, I/Num4 ki, O/Num3 guard/dash, P/Enter/Num0 super
            if (code === 'ArrowLeft') registerDashDoubleTap('p2', -1);
            if (code === 'ArrowRight') registerDashDoubleTap('p2', 1);
            if (code === 'ArrowUp') pendingPresses.p2.jump = true;
            if (code === 'KeyK' || code === 'Numpad1') pendingPresses.p2.punch = true;
            if (code === 'KeyL' || code === 'Numpad2') pendingPresses.p2.kick = true;
            if (code === 'KeyP' || code === 'Enter' || code === 'Numpad0') pendingPresses.p2.super = true;
            if (code === 'KeyI' || code === 'Numpad4') {
                slotInputTrack.p2.kiHeld = true;
                slotInputTrack.p2.kiDownAt = performance.now() * 0.001;
            }
            if (code === 'KeyO' || code === 'Numpad3') {
                const crouch2 = !!keysDown['ArrowDown'];
                const mx2 = (keysDown['ArrowRight'] ? 1 : 0) - (keysDown['ArrowLeft'] ? 1 : 0);
                if (!crouch2 && mx2 !== 0) {
                    pendingPresses.p2.dash = true;
                    pendingPresses.p2.dashDir = mx2;
                }
            }
        } else {
            // 1P / Tower / Online: WASD or Arrows + J/Z punch, K/X kick, U/C ki, L/Shift guard/dash, Space/I/V super
            const slot = getLocalPlayerSlot();
            if (code === 'KeyA' || code === 'ArrowLeft') registerDashDoubleTap(slot, -1);
            if (code === 'KeyD' || code === 'ArrowRight') registerDashDoubleTap(slot, 1);
            if (code === 'KeyW' || code === 'ArrowUp') pendingPresses[slot].jump = true;
            if (code === 'KeyJ' || code === 'KeyZ') pendingPresses[slot].punch = true;
            if (code === 'KeyK' || code === 'KeyX') pendingPresses[slot].kick = true;
            if (code === 'Space' || code === 'KeyI' || code === 'KeyV') pendingPresses[slot].super = true;
            if (code === 'KeyU' || code === 'KeyC') {
                slotInputTrack[slot].kiHeld = true;
                slotInputTrack[slot].kiDownAt = performance.now() * 0.001;
            }
            if (code === 'KeyL' || code === 'ShiftLeft' || code === 'ShiftRight') {
                const crouch = !!(keysDown['KeyS'] || keysDown['ArrowDown']);
                const mx = ((keysDown['KeyD'] || keysDown['ArrowRight']) ? 1 : 0) - ((keysDown['KeyA'] || keysDown['ArrowLeft']) ? 1 : 0);
                if (!crouch && mx !== 0) {
                    pendingPresses[slot].dash = true;
                    pendingPresses[slot].dashDir = mx;
                }
            }
        }
    }

    function onKeyUp(e) {
        const code = e.code;
        keysDown[code] = false;

        if (screenState !== 'PLAYING') return;
        const now = performance.now() * 0.001;

        if (gameMode === 'LOCAL_2P') {
            if (code === 'KeyR' && slotInputTrack.p1.kiHeld) {
                if (now - slotInputTrack.p1.kiDownAt < 0.22) pendingPresses.p1.kiTap = true;
                slotInputTrack.p1.kiHeld = false;
            }
            if ((code === 'KeyI' || code === 'Numpad4') && slotInputTrack.p2.kiHeld) {
                if (now - slotInputTrack.p2.kiDownAt < 0.22) pendingPresses.p2.kiTap = true;
                slotInputTrack.p2.kiHeld = false;
            }
        } else {
            const slot = getLocalPlayerSlot();
            if ((code === 'KeyU' || code === 'KeyC') && slotInputTrack[slot].kiHeld) {
                if (now - slotInputTrack[slot].kiDownAt < 0.22) pendingPresses[slot].kiTap = true;
                slotInputTrack[slot].kiHeld = false;
            }
        }
    }

    function setupTouchControls() {
        const joyEl = dom['touch-joystick'];
        const knobEl = dom['touch-stick-knob'];
        const maxR = 42;

        function updateJoystickFromPoint(clientX, clientY) {
            const rect = joyEl.getBoundingClientRect();
            const cx = rect.left + rect.width * 0.5;
            const cy = rect.top + rect.height * 0.5;
            let dx = clientX - cx;
            let dy = clientY - cy;
            const dist = Math.hypot(dx, dy);
            if (dist > maxR) {
                dx = (dx / dist) * maxR;
                dy = (dy / dist) * maxR;
            }
            knobEl.style.transform = 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px)';
            touchState.joyX = dx / maxR;
            touchState.joyY = dy / maxR;

            const slot = getLocalPlayerSlot();
            if (touchState.joyY < -0.48 && !touchState.joyJumpLocked) {
                touchState.joyJumpLocked = true;
                pendingPresses[slot].jump = true;
            } else if (touchState.joyY > -0.20) {
                touchState.joyJumpLocked = false;
            }
        }

        joyEl.addEventListener('touchstart', function (e) {
            audio().unlock();
            e.preventDefault();
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (touchState.joyId === null) {
                    const t = e.changedTouches[i];
                    touchState.joyId = t.identifier;
                    updateJoystickFromPoint(t.clientX, t.clientY);
                    break;
                }
            }
        }, { passive: false });

        joyEl.addEventListener('touchmove', function (e) {
            e.preventDefault();
            for (let i = 0; i < e.changedTouches.length; i++) {
                const t = e.changedTouches[i];
                if (t.identifier === touchState.joyId) {
                    updateJoystickFromPoint(t.clientX, t.clientY);
                    break;
                }
            }
        }, { passive: false });

        function endJoystick(e) {
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === touchState.joyId) {
                    touchState.joyId = null;
                    touchState.joyX = 0;
                    touchState.joyY = 0;
                    touchState.joyJumpLocked = false;
                    knobEl.style.transform = 'translate(0px, 0px)';
                    break;
                }
            }
        }
        joyEl.addEventListener('touchend', endJoystick, { passive: false });
        joyEl.addEventListener('touchcancel', endJoystick, { passive: false });

        function bindSimpleTouchBtn(el, onPress, onRelease) {
            let activeIds = {};
            el.addEventListener('touchstart', function (e) {
                audio().unlock();
                e.preventDefault();
                for (let i = 0; i < e.changedTouches.length; i++) {
                    activeIds[e.changedTouches[i].identifier] = true;
                }
                el.classList.add('pressed');
                if (onPress) onPress();
            }, { passive: false });

            function handleEnd(e) {
                e.preventDefault();
                for (let i = 0; i < e.changedTouches.length; i++) {
                    delete activeIds[e.changedTouches[i].identifier];
                }
                if (Object.keys(activeIds).length === 0) {
                    el.classList.remove('pressed');
                    if (onRelease) onRelease();
                }
            }
            el.addEventListener('touchend', handleEnd, { passive: false });
            el.addEventListener('touchcancel', handleEnd, { passive: false });

            // Also support mouse click when touch controls are manually toggled on desktop
            el.addEventListener('mousedown', function (e) {
                audio().unlock();
                e.preventDefault();
                el.classList.add('pressed');
                if (onPress) onPress();
            });
            el.addEventListener('mouseup', function () {
                el.classList.remove('pressed');
                if (onRelease) onRelease();
            });
            el.addEventListener('mouseleave', function () {
                if (el.classList.contains('pressed')) {
                    el.classList.remove('pressed');
                    if (onRelease) onRelease();
                }
            });
        }

        bindSimpleTouchBtn(dom['touch-jump'], function () {
            pendingPresses[getLocalPlayerSlot()].jump = true;
        });
        bindSimpleTouchBtn(dom['touch-punch'], function () {
            pendingPresses[getLocalPlayerSlot()].punch = true;
        });
        bindSimpleTouchBtn(dom['touch-kick'], function () {
            pendingPresses[getLocalPlayerSlot()].kick = true;
        });
        bindSimpleTouchBtn(dom['touch-super'], function () {
            pendingPresses[getLocalPlayerSlot()].super = true;
        });

        // Guard / Dash with explicit Crouch/Low-Block precedence (SPEC 4.2 & 8.3)
        bindSimpleTouchBtn(dom['touch-guard'], function () {
            touchState.guardDown = true;
            const slot = getLocalPlayerSlot();
            const isCrouch = touchState.joyY > 0.45;
            if (!isCrouch && Math.abs(touchState.joyX) > 0.22) {
                pendingPresses[slot].dash = true;
                pendingPresses[slot].dashDir = touchState.joyX > 0 ? 1 : -1;
            }
        }, function () {
            touchState.guardDown = false;
        });

        // Ki button: tap < 0.22s = Ki Orb, hold >= 0.22s = Charge Aura
        bindSimpleTouchBtn(dom['touch-ki'], function () {
            touchState.kiDown = true;
            touchState.kiDownAt = performance.now() * 0.001;
            touchState.kiCharging = false;
        }, function () {
            const now = performance.now() * 0.001;
            if (touchState.kiDown && (now - touchState.kiDownAt) < 0.22) {
                pendingPresses[getLocalPlayerSlot()].kiTap = true;
            }
            touchState.kiDown = false;
            touchState.kiCharging = false;
            dom['touch-ki'].classList.remove('charging-ring');
        });
    }

    function readHumanInput(slot) {
        // In Online mode, while paused, send neutral input (SPEC 8.1)
        if (gameMode === 'ONLINE' && screenState === 'PAUSED' && slot === getLocalPlayerSlot()) {
            return {
                moveX: 0, crouch: false, guard: false, chargeHold: false,
                jumpPressed: false, punchPressed: false, kickPressed: false,
                kiTapPressed: false, dashPressed: false, dashDir: 1, superPressed: false
            };
        }

        const now = performance.now() * 0.001;
        let moveX = 0;
        let crouch = false;
        let guard = false;
        let chargeHold = false;

        if (gameMode === 'LOCAL_2P') {
            if (slot === 'p1') {
                moveX = (keysDown['KeyD'] ? 1 : 0) - (keysDown['KeyA'] ? 1 : 0);
                crouch = !!keysDown['KeyS'];
                guard = !!keysDown['KeyH'];
                chargeHold = slotInputTrack.p1.kiHeld && (now - slotInputTrack.p1.kiDownAt >= 0.22);
            } else {
                moveX = (keysDown['ArrowRight'] ? 1 : 0) - (keysDown['ArrowLeft'] ? 1 : 0);
                crouch = !!keysDown['ArrowDown'];
                guard = !!(keysDown['KeyO'] || keysDown['Numpad3']);
                chargeHold = slotInputTrack.p2.kiHeld && (now - slotInputTrack.p2.kiDownAt >= 0.22);
            }
        } else if (slot === getLocalPlayerSlot()) {
            moveX = ((keysDown['KeyD'] || keysDown['ArrowRight']) ? 1 : 0) - ((keysDown['KeyA'] || keysDown['ArrowLeft']) ? 1 : 0);
            crouch = !!(keysDown['KeyS'] || keysDown['ArrowDown']);
            guard = !!(keysDown['KeyL'] || keysDown['ShiftLeft'] || keysDown['ShiftRight']);
            chargeHold = slotInputTrack[slot].kiHeld && (now - slotInputTrack[slot].kiDownAt >= 0.22);

            if (touchEnabled) {
                if (Math.abs(touchState.joyX) > 0.22) moveX = touchState.joyX > 0 ? 1 : -1;
                if (touchState.joyY > 0.45) crouch = true;
                if (touchState.guardDown) guard = true;
                if (touchState.kiDown && (now - touchState.kiDownAt >= 0.22)) {
                    chargeHold = true;
                    touchState.kiCharging = true;
                    dom['touch-ki'].classList.add('charging-ring');
                }
            }
        }

        const p = pendingPresses[slot];
        const out = {
            moveX: moveX,
            crouch: crouch,
            guard: guard,
            chargeHold: chargeHold,
            jumpPressed: p.jump,
            punchPressed: p.punch,
            kickPressed: p.kick,
            kiTapPressed: p.kiTap,
            dashPressed: p.dash,
            dashDir: p.dashDir,
            superPressed: p.super
        };

        // Consume one-shot presses
        p.jump = false;
        p.punch = false;
        p.kick = false;
        p.kiTap = false;
        p.dash = false;
        p.super = false;

        return out;
    }

    function readRemoteGuestInputOnHost() {
        const raw = hostLatestGuestRaw;
        const out = {
            moveX: raw.moveX || 0,
            crouch: !!raw.crouch,
            guard: !!raw.guard,
            chargeHold: !!raw.chargeHold,
            jumpPressed: raw.seqJump > hostLastGuestSeq.jump,
            punchPressed: raw.seqPunch > hostLastGuestSeq.punch,
            kickPressed: raw.seqKick > hostLastGuestSeq.kick,
            kiTapPressed: raw.seqKiTap > hostLastGuestSeq.kiTap,
            dashPressed: raw.seqDash > hostLastGuestSeq.dash,
            dashDir: raw.dashDir === -1 ? -1 : 1,
            superPressed: raw.seqSuper > hostLastGuestSeq.super
        };
        hostLastGuestSeq.jump = Math.max(hostLastGuestSeq.jump, raw.seqJump);
        hostLastGuestSeq.punch = Math.max(hostLastGuestSeq.punch, raw.seqPunch);
        hostLastGuestSeq.kick = Math.max(hostLastGuestSeq.kick, raw.seqKick);
        hostLastGuestSeq.kiTap = Math.max(hostLastGuestSeq.kiTap, raw.seqKiTap);
        hostLastGuestSeq.dash = Math.max(hostLastGuestSeq.dash, raw.seqDash);
        hostLastGuestSeq.super = Math.max(hostLastGuestSeq.super, raw.seqSuper);
        return out;
    }

    // =========================================================================
    // COMBAT ENGINE PHYSICS, HITBOXES, SUPER POWERS & FINISHER
    // =========================================================================
    function addKi(fighter, delta) {
        const prev = fighter.ki;
        fighter.ki = clamp(fighter.ki + delta, 0, 100);
        if (prev < 100 && fighter.ki >= 100 && !fighter.isTransformed) {
            fighter.isTransformed = true;
            emitCombatEvent({
                kind: 'transform',
                slot: fighter.slot,
                x: fighter.x,
                y: fighter.y + 1.1,
                color: fighter.auraHex
            });
            syncVisualFlags();
        }
    }

    function getHurtbox(f) {
        const c = cfg().COMBAT;
        const hb = f.isCrouching ? c.hurtboxCrouch : c.hurtboxStanding;
        const hw = (hb.width * f.scale) * 0.5;
        return {
            minX: f.x - hw,
            maxX: f.x + hw,
            minY: f.y,
            maxY: f.y + hb.height * f.scale
        };
    }

    function boxesOverlap(a, b) {
        return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
    }

    function isHumanControlled(slot) {
        if (gameMode === 'LOCAL_2P' || gameMode === 'ONLINE') return true;
        return slot === 'p1';
    }

    function applyDamage(attacker, defender, rawDamage, opts) {
        opts = opts || {};
        if (!combat || combat.phase === 'ROUND_END' || combat.phase === 'MATCH_END' || combat.phase === 'FINISHER') return false;

        // Invulnerability checks
        if (!defender.visible) return false;
        if (defender.wakeUpInvuln > 0) return false;
        if (opts.isNormalKi && defender.dashKiInvuln > 0) return false;

        // If defender is in DIZZY_WINDOW and hit by a normal attack -> fallback K.O.
        if (combat.phase === 'DIZZY_WINDOW' && defender.isDizzy) {
            defender.hp = 0;
            defender.isDizzy = false;
            defender.state = 'knockdown';
            defender.anim = 'knockdown';
            defender.vy = 4.5;
            defender.vx = (attacker.x <= defender.x ? 1 : -1) * 5.0;
            emitCombatEvent({ kind: 'hit', slot: defender.slot, x: defender.x, y: 1.1, color: attacker.kiColor, heavy: true });
            concludeRound(attacker.slot, false);
            return true;
        }

        const c = cfg().COMBAT;
        const hitDir = attacker.x <= defender.x ? 1 : -1;

        // Blocking check: frontal guard, on ground, not frozen/hitstun/attacking
        const isFacingAttacker = (defender.facing === -hitDir);
        const canBlock = defender.isGuarding && defender.y === 0 && !defender.isFrozen && isFacingAttacker &&
            (!opts.lowHit || defender.isCrouching);

        if (canBlock) {
            let blkDmg = combat.suddenDeath ? 0 : (opts.blockDamageOverride !== undefined ? opts.blockDamageOverride : Math.max(1, Math.round(rawDamage * c.blockDamageMult)));
            defender.hp = Math.max(0, defender.hp - blkDmg);
            addKi(defender, c.blockKiGain);
            if (!defender.superArmor) {
                defender.state = 'hitstun';
                defender.stateTimer = opts.blockstun || 0.16;
                defender.anim = 'guard';
                defender.vx = hitDir * (opts.knockback ? opts.knockback * 0.45 : 2.2);
                // Corner pushback transfer (SPEC 11)
                if (Math.abs(defender.x) >= c.stageMaxX - 0.1) {
                    attacker.vx = -hitDir * 3.5;
                }
            }
            emitCombatEvent({ kind: 'block', slot: defender.slot, x: defender.x - hitDir * 0.4, y: opts.hitY || (defender.y + 1.1) });

            if (defender.hp <= 0) {
                handleZeroHp(attacker, defender);
            }
            return true;
        }

        // Unblocked hit!
        let dmg = rawDamage;
        if (opts.applyTransformMult && attacker.isTransformed) {
            dmg = Math.round(dmg * c.transformDamageMult);
        }

        // Glacius freeze shatter bonus (+25%) + 4s freeze immunity (SPEC 4.3 & 11)
        let shatteredIce = false;
        if (defender.isFrozen) {
            dmg = Math.round(dmg * c.freezeBreakDamageMult);
            defender.isFrozen = false;
            defender.freezeTimer = 0;
            defender.freezeImmunity = c.freezeImmunityDuration;
            shatteredIce = true;
            emitCombatEvent({ kind: 'iceShatter', slot: defender.slot, x: defender.x, y: defender.y + 1.1 });
        }

        dmg = Math.max(1, Math.round(dmg));
        defender.hp = Math.max(0, defender.hp - dmg);
        if (opts.kiGain) addKi(attacker, opts.kiGain);
        addKi(defender, dmg * c.comebackKiRatio);

        // Combo counter
        attacker.comboCount += 1;
        attacker.comboDisplayTimer = 1.4;

        // Apply freeze from Glacius Super
        if (opts.applyFreeze && defender.freezeImmunity <= 0 && !shatteredIce) {
            defender.isFrozen = true;
            defender.freezeTimer = c.freezeDuration;
            defender.state = 'frozen';
            defender.anim = 'frozen';
            defender.isCharging = false;
            defender.isGuarding = false;
            defender.vx = 0;
            emitCombatEvent({ kind: 'freeze', slot: defender.slot, x: defender.x, y: defender.y + 1.1 });
        } else if (!defender.superArmor) {
            defender.isCharging = false;
            defender.isGuarding = false;
            defender.isAttacking = false;
            if (opts.knockdown) {
                defender.state = 'knockdown';
                defender.stateTimer = opts.knockdownTime || 0.45;
                defender.anim = 'knockdown';
                defender.vx = opts.launchVx !== undefined ? hitDir * opts.launchVx : hitDir * (opts.knockback || 4.5);
                defender.vy = opts.launchVy !== undefined ? opts.launchVy : 5.5;
            } else {
                defender.state = 'hitstun';
                defender.stateTimer = opts.hitstun || 0.24;
                defender.anim = 'hit';
                defender.vx = hitDir * (opts.knockback || 2.8);
                if (Math.abs(defender.x) >= c.stageMaxX - 0.1) {
                    attacker.vx = -hitDir * 3.8;
                }
            }
        }

        emitCombatEvent({
            kind: 'hit',
            slot: defender.slot,
            x: defender.x,
            y: opts.hitY || (defender.y + 1.2),
            color: opts.color || attacker.kiColor,
            heavy: !!opts.heavy
        });

        if (defender.hp <= 0) {
            handleZeroHp(attacker, defender);
        }
        return true;
    }

    function handleZeroHp(winner, loser) {
        const c = cfg().COMBAT;
        const winnerCurrentWins = winner.slot === 'p1' ? combat.p1Wins : combat.p2Wins;
        const isDecisiveRound = (winnerCurrentWins + 1) >= c.roundsToWin;

        // "FINALIZA-O!" triggers ONLY for human winners on decisive round (SPEC 4.4)
        if (isDecisiveRound && isHumanControlled(winner.slot)) {
            loser.hp = 1;
            loser.y = 0;
            loser.vx = 0;
            loser.vy = 0;
            loser.isFrozen = false;
            loser.isDizzy = true;
            loser.isGuarding = false;
            loser.isCharging = false;
            loser.state = 'dizzy';
            loser.anim = 'dizzy';
            loser.stateTimer = c.dizzyDuration;

            combat.phase = 'DIZZY_WINDOW';
            combat.phaseTimer = c.dizzyDuration;
            combat.finisherWinnerSlot = winner.slot;
            combat.projectiles = [];
            syncVisualFlags();
            emitCombatEvent({ kind: 'dizzy', slot: loser.slot });
            return;
        }

        loser.hp = 0;
        loser.state = 'knockdown';
        loser.anim = 'knockdown';
        loser.vx = (winner.x <= loser.x ? 1 : -1) * 5.5;
        loser.vy = 6.0;
        concludeRound(winner.slot, false);
    }

    function startFinisherSequence(winner, loser) {
        const c = cfg().COMBAT;
        combat.phase = 'FINISHER';
        combat.phaseTimer = c.finisherDuration;
        combat.projectiles = [];
        winner.isCharging = false;
        winner.isGuarding = false;
        winner.y = 0;
        winner.vx = 0;
        winner.vy = 0;
        winner.facing = loser.x >= winner.x ? 1 : -1;

        const dist = Math.abs(winner.x - loser.x);
        const needsDash = dist > c.finisherAutoDashRange;
        winner.finisherData = {
            elapsed: 0,
            needsDash: needsDash,
            dashDone: !needsDash,
            startX: winner.x,
            targetX: clamp(loser.x - winner.facing * c.finisherTargetDist, -10.8, 10.8),
            blastFired: false
        };
        winner.state = needsDash ? 'finisherDash' : 'finisherExec';
        winner.anim = needsDash ? 'dash' : 'finisherPose';
        if (needsDash) {
            emitCombatEvent({ kind: 'teleport', x: winner.x, y: 1.2, color: winner.auraHex });
        }
        hideBanner();
    }

    function concludeRound(winnerSlot, byFinisher) {
        const c = cfg().COMBAT;
        if (winnerSlot === 'p1') combat.p1Wins += 1;
        else if (winnerSlot === 'p2') combat.p2Wins += 1;
        else if (winnerSlot === 'tie') {
            combat.p1Wins += 1;
            combat.p2Wins += 1;
        }

        combat.roundEndWinner = winnerSlot;
        combat.matchWonByFinisher = !!byFinisher;
        combat.projectiles = [];
        audio().setChargeSound('p1', false, 0);
        audio().setChargeSound('p2', false, 0);

        const p1WonMatch = combat.p1Wins >= c.roundsToWin;
        const p2WonMatch = combat.p2Wins >= c.roundsToWin;

        if (p1WonMatch || p2WonMatch) {
            combat.matchWinnerSlot = p1WonMatch ? 'p1' : 'p2';
            combat.phase = 'MATCH_END';
            combat.phaseTimer = byFinisher ? 0.6 : 1.8;
            if (!byFinisher) {
                const wName = combat.matchWinnerSlot === 'p1' ? combat.p1.name : combat.p2.name;
                emitCombatEvent({ kind: 'ko', text: '🏆 VITÓRIA!', sub: wName + ' venceu o combate!' });
            }
        } else {
            combat.phase = 'ROUND_END';
            combat.phaseTimer = 2.0;
            const text = winnerSlot === 'tie' ? 'EMPATE NA RONDA!' : 'K.O.!';
            const sub = winnerSlot === 'p1' ? (combat.p1.name + ' vence a ronda!') : (winnerSlot === 'p2' ? (combat.p2.name + ' vence a ronda!') : 'Ambos ganham 1 ponto!');
            emitCombatEvent({ kind: 'ko', text: text, sub: sub });
        }
    }

    function queueBufferedAction(f, action, dashDir) {
        f.buffer.action = action;
        f.buffer.time = simTime;
        f.buffer.dashDir = dashDir || f.facing;
    }

    function canActFreely(f) {
        return f.state === 'idle' || f.state === 'move' || f.state === 'crouch' || f.state === 'guard' || f.state === 'charge';
    }

    function startMeleeMove(f, moveKey) {
        const m = cfg().COMBAT.moves[moveKey];
        if (!m) return;
        f.state = 'attack';
        f.moveKey = moveKey;
        f.moveTimer = 0;
        f.moveHitApplied = false;
        f.anim = moveKey;
        f.animT = 0;
        f.isCharging = false;
        f.isGuarding = false;
        f.isAttacking = true;
        f.isLowAttack = !!m.lowHit;

        if (moveKey === 'airKick') {
            f.vx = f.facing * (m.diveVx || 9.5);
            f.vy = m.diveVy || -4.5;
        } else if (f.y === 0) {
            f.vx = f.facing * 1.4;
        }
    }

    function startKiOrb(f) {
        const c = cfg().COMBAT;
        if (f.ki < c.kiOrbCost) return false;
        f.ki = Math.max(0, f.ki - c.kiOrbCost);
        f.state = 'attack';
        f.moveKey = 'kiShot';
        f.moveTimer = 0;
        f.moveHitApplied = false;
        f.anim = 'kiShot';
        f.animT = 0;
        f.isCharging = false;
        f.isGuarding = false;
        f.isAttacking = true;
        f.isLowAttack = false;
        if (f.y === 0) f.vx = 0;
        return true;
    }

    function startSuperPower(f, opp) {
        const c = cfg().COMBAT;
        if (f.ki < c.superCost) return false;
        f.ki = 0;
        f.isTransformed = true; // stays transformed visually until super finishes (SPEC 3.2)
        f.state = 'superFlash';
        f.stateTimer = c.superFlashDuration;
        f.anim = 'superCast';
        f.animT = 0;
        f.isCharging = false;
        f.isGuarding = false;
        f.isAttacking = true;
        f.isLowAttack = false;
        f.vx = 0;
        f.vy = 0;
        f.facing = opp.x >= f.x ? 1 : -1;
        f.superData = { elapsed: 0, ticksFired: 0, orbsFired: 0, discsFired: 0, phase: 0, hitDone: false, startY: f.y };

        combat.superFlashTimer = c.superFlashDuration;
        combat.superFlashActor = f.slot;
        emitCombatEvent({ kind: 'superFlash', slot: f.slot, x: f.x, y: f.y + 1.2, color: f.auraHex });
        return true;
    }

    function tryExecuteAction(f, opp, action, inp) {
        const c = cfg().COMBAT;

        // During DIZZY_WINDOW, winner pressing Super executes Finisher from anywhere!
        if (combat.phase === 'DIZZY_WINDOW') {
            if (f.slot === combat.finisherWinnerSlot && action === 'super') {
                startFinisherSequence(f, opp);
                return true;
            }
        }

        if (action === 'super') {
            return startSuperPower(f, opp);
        }

        if (action === 'jump') {
            if (f.y === 0) {
                f.vy = c.jumpVy;
                f.jumpsUsed = 1;
                f.state = 'move';
                f.anim = 'jump';
                f.isCrouching = false;
                f.isCharging = false;
                f.isGuarding = false;
                emitCombatEvent({ kind: 'jump', slot: f.slot, x: f.x, y: 0.1 });
                return true;
            } else if (f.jumpsUsed === 1) {
                f.vy = c.doubleJumpVy;
                f.jumpsUsed = 2;
                f.state = 'move';
                f.anim = 'doubleJump';
                emitCombatEvent({ kind: 'doubleJump', slot: f.slot, x: f.x, y: f.y });
                return true;
            }
            return false;
        }

        if (action === 'dash') {
            if (inp.crouch || f.dashCooldown > 0) return false;
            const dir = inp.dashDir || f.facing;
            f.state = 'dash';
            f.dashTimer = c.dashDuration;
            f.dashCooldown = c.dashCooldown;
            f.dashKiInvuln = c.dashKiInvuln;
            f.dashDir = dir;
            f.vx = dir * c.dashSpeed;
            f.anim = 'dash';
            f.isCharging = false;
            f.isGuarding = false;
            emitCombatEvent({ kind: 'dash', slot: f.slot, x: f.x, y: f.y + 1.0, color: f.kiColor, facing: dir });
            return true;
        }

        if (action === 'punch') {
            if (f.y > 0.05) {
                startMeleeMove(f, 'airPunch');
                return true;
            }
            if (inp.crouch) {
                f.comboStep = 0;
                startMeleeMove(f, 'lowPunch');
                return true;
            }
            // Guaranteed 3-hit standing punch combo (SPEC 4.3)
            if (f.comboWindowTimer > 0 && f.comboStep === 1) {
                f.comboStep = 2;
                f.comboWindowTimer = c.comboChainWindow;
                startMeleeMove(f, 'punch2');
            } else if (f.comboWindowTimer > 0 && f.comboStep === 2) {
                f.comboStep = 3;
                f.comboWindowTimer = 0;
                startMeleeMove(f, 'punch3');
            } else {
                f.comboStep = 1;
                f.comboWindowTimer = c.comboChainWindow;
                startMeleeMove(f, 'punch1');
            }
            return true;
        }

        if (action === 'kick') {
            f.comboStep = 0;
            if (f.y > 0.05) {
                startMeleeMove(f, 'airKick');
            } else if (inp.crouch) {
                startMeleeMove(f, 'lowKick');
            } else {
                startMeleeMove(f, 'kick');
            }
            return true;
        }

        if (action === 'kiTap') {
            return startKiOrb(f);
        }

        return false;
    }

    function updateSuperExecution(f, opp, dt) {
        const c = cfg().COMBAT;
        const fCfg = getFighterCfg(f.fighterId);
        const sp = fCfg.special;
        const sd = f.superData;
        sd.elapsed += dt;
        f.anim = 'superCast';

        if (f.fighterId === 'kairo') {
            // Canhão Solar Kame: 0.28s charge -> 0.55s beam, 4 ticks of 7 dmg (2 blocked), y in [0.60, 1.70]
            if (sd.elapsed >= sp.chargeTime && sd.phase === 0) {
                sd.phase = 1;
                emitCombatEvent({
                    kind: 'beam',
                    slot: f.slot,
                    x: f.x + f.facing * 0.8,
                    y: sp.centerY,
                    facing: f.facing,
                    color: sp.color,
                    coreColor: sp.coreColor,
                    height: sp.maxY - sp.minY,
                    duration: sp.duration
                });
            }
            if (sd.phase === 1) {
                const beamT = sd.elapsed - sp.chargeTime;
                while (sd.ticksFired < sp.ticks && beamT >= sd.ticksFired * sp.tickInterval) {
                    sd.ticksFired += 1;
                    // Check beam hitbox: horizontal in front up to 24u, vertical [0.60, 1.70] (jumpable!)
                    const beamBox = {
                        minX: f.facing === 1 ? f.x : f.x - sp.range,
                        maxX: f.facing === 1 ? f.x + sp.range : f.x,
                        minY: sp.minY,
                        maxY: sp.maxY
                    };
                    if (boxesOverlap(beamBox, getHurtbox(opp))) {
                        applyDamage(f, opp, sp.tickDamage, {
                            blockDamageOverride: sp.blockTickDamage,
                            hitstun: 0.22,
                            blockstun: 0.16,
                            knockback: sd.ticksFired === sp.ticks ? 6.5 : 1.5,
                            heavy: sd.ticksFired === sp.ticks,
                            hitY: sp.centerY,
                            color: sp.color
                        });
                    }
                }
                if (beamT >= sp.duration) {
                    finishSuper(f);
                }
            }
        } else if (f.fighterId === 'vex') {
            // Tempestade Galáctica: rise to y=2.6 in 0.22s, hover 0.60s with super armor, 6 orbs every 0.08s
            f.superArmor = true;
            if (sd.elapsed < sp.riseTime) {
                const t = clamp(sd.elapsed / sp.riseTime, 0, 1);
                f.y = lerp(sd.startY, sp.hoverY, t);
                f.vy = 0;
            } else {
                f.y = sp.hoverY;
                f.vy = 0;
                const hoverT = sd.elapsed - sp.riseTime;
                while (sd.orbsFired < sp.orbCount && hoverT >= sd.orbsFired * sp.orbInterval) {
                    const idx = sd.orbsFired;
                    sd.orbsFired += 1;
                    const deg = lerp(sp.minAngleDeg, sp.maxAngleDeg, idx / Math.max(1, sp.orbCount - 1));
                    const rad = deg * Math.PI / 180;
                    const dir = opp.x >= f.x ? 1 : -1;
                    f.facing = dir;
                    combat.projectiles.push({
                        id: nextProjectileId++,
                        owner: f.slot,
                        kind: 'super_orb',
                        x: f.x + dir * 0.6,
                        y: f.y + 1.0,
                        vx: Math.cos(rad) * sp.orbSpeed * dir,
                        vy: Math.sin(rad) * sp.orbSpeed,
                        radius: sp.orbRadius,
                        damage: sp.orbDamage,
                        color: sp.color,
                        isSuper: true,
                        maxRange: 20,
                        traveled: 0
                    });
                    emitCombatEvent({ kind: 'kiBlast', slot: f.slot, x: f.x, y: f.y + 1.0 });
                }
                if (hoverT >= sp.hoverDuration) {
                    f.superArmor = false;
                    finishSuper(f);
                }
            }
        } else if (f.fighterId === 'pyro') {
            // Impacto Meteoro: vanish 0.14s (invuln) -> corner-safe teleport -> explosive uppercut 0.16s (29 dmg, launch 6.5/11.5)
            if (sd.phase === 0) {
                f.visible = false;
                if (sd.elapsed >= sp.vanishTime) {
                    sd.phase = 1;
                    let targetX = clamp(opp.x - opp.facing * sp.offsetX, -sp.clampLimit, sp.clampLimit);
                    if (Math.abs(targetX - opp.x) < sp.minDistCheck) {
                        targetX = clamp(opp.x + opp.facing * sp.offsetX, -sp.clampLimit, sp.clampLimit);
                    }
                    f.x = targetX;
                    f.y = 0;
                    f.facing = opp.x >= f.x ? 1 : -1;
                    f.visible = true;
                    f.anim = 'punch3';
                    emitCombatEvent({ kind: 'teleport', slot: f.slot, x: f.x, y: 1.2, color: sp.color });
                }
            } else if (sd.phase === 1) {
                f.anim = 'punch3';
                const actT = sd.elapsed - sp.vanishTime;
                if (!sd.hitDone && actT <= sp.activeTime) {
                    const hitBox = {
                        minX: f.facing === 1 ? f.x : f.x - sp.range,
                        maxX: f.facing === 1 ? f.x + sp.range : f.x,
                        minY: 0.2,
                        maxY: 2.3
                    };
                    if (boxesOverlap(hitBox, getHurtbox(opp))) {
                        sd.hitDone = true;
                        applyDamage(f, opp, sp.damage, {
                            knockdown: true,
                            knockdownTime: c.superKnockdown,
                            blockstun: c.superBlockstun,
                            launchVx: sp.launchVx,
                            launchVy: sp.launchVy,
                            heavy: true,
                            color: sp.color
                        });
                    }
                }
                if (actT >= sp.activeTime + 0.18) {
                    finishSuper(f);
                }
            }
        } else if (f.fighterId === 'zen') {
            // Duplo Disco Trovão: 2 discs 0.18s apart, vel=21, r=0.50, y=0.85 then y=1.85, 14 dmg each
            while (sd.discsFired < sp.discCount && sd.elapsed >= sd.discsFired * sp.discInterval) {
                const idx = sd.discsFired;
                sd.discsFired += 1;
                const yPos = idx === 0 ? sp.lowY : sp.highY;
                combat.projectiles.push({
                    id: nextProjectileId++,
                    owner: f.slot,
                    kind: 'thunder_disc',
                    x: f.x + f.facing * 0.7,
                    y: yPos,
                    vx: f.facing * sp.speed,
                    vy: 0,
                    radius: sp.radius,
                    damage: sp.damage,
                    color: sp.color,
                    isSuper: true,
                    maxRange: sp.maxRange,
                    traveled: 0
                });
                emitCombatEvent({ kind: 'electric', slot: f.slot, x: f.x, y: yPos });
            }
            if (sd.elapsed >= sp.discInterval + 0.24) {
                finishSuper(f);
            }
        } else if (f.fighterId === 'glacius') {
            // Zero Absoluto: cryogenic wave vel=18, r=0.55, y=1.05, range=14, destroys normal Ki, 16 dmg + 1.8s freeze
            if (sd.phase === 0 && sd.elapsed >= 0.10) {
                sd.phase = 1;
                combat.projectiles.push({
                    id: nextProjectileId++,
                    owner: f.slot,
                    kind: 'ice_wave',
                    x: f.x + f.facing * 0.8,
                    y: sp.centerY,
                    vx: f.facing * sp.speed,
                    vy: 0,
                    radius: sp.radius,
                    damage: sp.damage,
                    color: sp.color,
                    isSuper: true,
                    destroysNormalKi: true,
                    applyFreeze: true,
                    maxRange: sp.range,
                    traveled: 0
                });
                emitCombatEvent({ kind: 'freeze', slot: f.slot, x: f.x + f.facing * 0.8, y: sp.centerY });
            }
            if (sd.elapsed >= 0.34) {
                finishSuper(f);
            }
        } else if (f.fighterId === 'brok') {
            // Colisão Omega: sphere r=1.5, y=1.15, vel=15 up to 0.65s, destroys normal Ki, ends IMMEDIATELY on hit (30 dmg)
            f.vx = f.facing * sp.speed;
            f.x = clamp(f.x + f.vx * dt, c.stageMinX, c.stageMaxX);

            // Destroy enemy normal Ki orbs on contact
            for (let i = combat.projectiles.length - 1; i >= 0; i--) {
                const pr = combat.projectiles[i];
                if (pr.owner !== f.slot && !pr.isSuper) {
                    const dist = Math.hypot(pr.x - f.x, pr.y - (f.y + sp.centerY));
                    if (dist <= sp.radius + pr.radius) {
                        vfxCall('spawnHitSparks', pr.x, pr.y, sp.color, false);
                        combat.projectiles.splice(i, 1);
                    }
                }
            }

            // Check collision with opponent
            const sphereBox = {
                minX: f.x - sp.radius,
                maxX: f.x + sp.radius,
                minY: f.y + sp.centerY - sp.radius,
                maxY: f.y + sp.centerY + sp.radius
            };
            if (!sd.hitDone && boxesOverlap(sphereBox, getHurtbox(opp))) {
                sd.hitDone = true;
                vfxCall('spawnShockwave', f.x, f.y + sp.centerY, sp.color, 2.8);
                applyDamage(f, opp, sp.damage, {
                    knockdown: true,
                    knockdownTime: c.superKnockdown,
                    blockstun: c.superBlockstun,
                    launchVx: sp.launchVx,
                    launchVy: sp.launchVy,
                    heavy: true,
                    color: sp.color
                });
                finishSuper(f);
                return;
            }

            if (sd.elapsed >= sp.maxDuration || Math.abs(f.x) >= c.stageMaxX - 0.05) {
                finishSuper(f);
            }
        }
    }

    function finishSuper(f) {
        f.isTransformed = false;
        f.superArmor = false;
        f.visible = true;
        f.isAttacking = false;
        f.superData = null;
        f.state = 'idle';
        f.anim = 'idle';
        f.vx = 0;
        syncVisualFlags();
    }

    function updateFighter(f, opp, inp, dt) {
        const c = cfg().COMBAT;
        f.animT += dt;
        if (f.dashCooldown > 0) f.dashCooldown = Math.max(0, f.dashCooldown - dt);
        if (f.dashKiInvuln > 0) f.dashKiInvuln = Math.max(0, f.dashKiInvuln - dt);
        if (f.wakeUpInvuln > 0) f.wakeUpInvuln = Math.max(0, f.wakeUpInvuln - dt);
        if (f.freezeImmunity > 0) f.freezeImmunity = Math.max(0, f.freezeImmunity - dt);
        if (f.comboWindowTimer > 0) {
            f.comboWindowTimer = Math.max(0, f.comboWindowTimer - dt);
            if (f.comboWindowTimer === 0) f.comboStep = 0;
        }
        if (f.comboDisplayTimer > 0) {
            f.comboDisplayTimer = Math.max(0, f.comboDisplayTimer - dt);
            if (f.comboDisplayTimer === 0) f.comboCount = 0;
        }

        // Capture discrete actions into 140ms input buffer
        if (combat.phase === 'FIGHTING' || combat.phase === 'DIZZY_WINDOW') {
            if (inp.superPressed) queueBufferedAction(f, 'super', inp.dashDir);
            else if (inp.punchPressed) queueBufferedAction(f, 'punch', inp.dashDir);
            else if (inp.kickPressed) queueBufferedAction(f, 'kick', inp.dashDir);
            else if (inp.kiTapPressed) queueBufferedAction(f, 'kiTap', inp.dashDir);
            else if (inp.dashPressed && !inp.crouch) queueBufferedAction(f, 'dash', inp.dashDir);
            else if (inp.jumpPressed) queueBufferedAction(f, 'jump', inp.dashDir);
        }

        // Launched Star (during Finisher)
        if (f.state === 'launchedStar') {
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            f.anim = 'launchedStar';
            return;
        }

        // Dizzy state (waiting for Finisher)
        if (f.state === 'dizzy') {
            f.y = 0;
            f.vx = 0;
            f.vy = 0;
            f.anim = 'dizzy';
            f.isCharging = false;
            return;
        }

        // Finisher Dash / Execution
        if (f.state === 'finisherDash' || f.state === 'finisherExec') {
            const fd = f.finisherData;
            fd.elapsed += dt;
            if (!fd.dashDone) {
                const t = clamp(fd.elapsed / c.finisherAutoDashTime, 0, 1);
                f.x = lerp(fd.startX, fd.targetX, t);
                f.anim = 'dash';
                if (t >= 1) {
                    fd.dashDone = true;
                    f.state = 'finisherExec';
                    f.anim = 'finisherPose';
                    emitCombatEvent({ kind: 'teleport', slot: f.slot, x: f.x, y: 1.2, color: f.auraHex });
                }
            } else {
                f.anim = 'finisherPose';
                const execT = fd.elapsed - (fd.needsDash ? c.finisherAutoDashTime : 0);
                if (!fd.blastFired && execT >= 0.45) {
                    fd.blastFired = true;
                    const fCfg = getFighterCfg(f.fighterId);
                    const fin = fCfg.finisher || { name: 'SUPER FINAL!', color: f.auraHex, coreColor: '#ffffff' };
                    vfxCall('spawnBeam', f.x + f.facing * 0.9, 1.2, f.facing, fin.color, fin.coreColor, 2.2, 0.85);
                    opp.isDizzy = false;
                    opp.hp = 0;
                    opp.state = 'launchedStar';
                    opp.anim = 'launchedStar';
                    opp.vx = f.facing * 14;
                    opp.vy = 22;
                    emitCombatEvent({
                        kind: 'finisher',
                        slot: f.slot,
                        x: opp.x,
                        y: 1.4,
                        starX: opp.x + f.facing * 6,
                        starY: 7.5,
                        color: fin.color,
                        finisherName: fin.name
                    });
                }
            }
            return;
        }

        // Super Flash freeze
        if (f.state === 'superFlash') {
            f.stateTimer -= dt;
            if (f.stateTimer <= 0) {
                f.state = 'superExec';
            }
            return;
        }

        // Super Execution
        if (f.state === 'superExec') {
            updateSuperExecution(f, opp, dt);
            return;
        }

        // Frozen state (still falls with gravity if hit mid-air! SPEC 3.3)
        if (f.state === 'frozen') {
            f.freezeTimer -= dt;
            if (f.y > 0 || f.vy !== 0) {
                f.vy += c.gravity * dt;
                f.y += f.vy * dt;
                if (f.y <= 0) { f.y = 0; f.vy = 0; f.jumpsUsed = 0; }
            }
            f.anim = 'frozen';
            if (f.freezeTimer <= 0) {
                f.isFrozen = false;
                f.freezeImmunity = c.freezeImmunityDuration;
                f.state = 'idle';
                f.anim = 'idle';
                emitCombatEvent({ kind: 'iceShatter', slot: f.slot, x: f.x, y: 1.1 });
                syncVisualFlags();
            }
            return;
        }

        // Hitstun / Knockdown
        if (f.state === 'hitstun' || f.state === 'knockdown') {
            f.stateTimer -= dt;
            f.x = clamp(f.x + f.vx * dt, c.stageMinX, c.stageMaxX);
            f.vx *= Math.exp(-7 * dt);
            if (f.y > 0 || f.vy !== 0) {
                f.vy += c.gravity * dt;
                f.y += f.vy * dt;
                if (f.y <= 0) { f.y = 0; f.vy = 0; f.jumpsUsed = 0; }
            }
            if (f.stateTimer <= 0 && f.y === 0) {
                if (f.state === 'knockdown') {
                    f.wakeUpInvuln = c.wakeUpInvuln; // 0.35s wake-up invuln (SPEC 4.3)
                }
                f.state = 'idle';
                f.anim = 'idle';
                f.vx = 0;
            }
            return;
        }

        // Dash state
        if (f.state === 'dash') {
            f.dashTimer -= dt;
            f.x = clamp(f.x + f.vx * dt, c.stageMinX, c.stageMaxX);
            if (f.y > 0 || f.vy !== 0) {
                f.vy += c.gravity * dt;
                f.y += f.vy * dt;
                if (f.y <= 0) { f.y = 0; f.vy = 0; f.jumpsUsed = 0; }
            }
            if (f.dashTimer <= 0) {
                f.state = 'idle';
                f.vx = 0;
            }
            return;
        }

        // Attack state (melee or kiShot)
        if (f.state === 'attack') {
            f.moveTimer += dt;
            if (f.moveKey === 'kiShot') {
                if (!f.moveHitApplied && f.moveTimer >= c.kiOrbStartup) {
                    f.moveHitApplied = true;
                    combat.projectiles.push({
                        id: nextProjectileId++,
                        owner: f.slot,
                        kind: 'ki_orb',
                        x: f.x + f.facing * 0.75,
                        y: f.y + c.kiOrbY,
                        vx: f.facing * c.kiOrbSpeed,
                        vy: 0,
                        radius: c.kiOrbRadius,
                        damage: f.isTransformed ? Math.round(c.kiOrbDamage * c.transformDamageMult) : c.kiOrbDamage,
                        color: f.kiColor,
                        isSuper: false,
                        maxRange: 24,
                        traveled: 0
                    });
                    emitCombatEvent({ kind: 'kiBlast', slot: f.slot, x: f.x + f.facing * 0.75, y: f.y + c.kiOrbY });
                }
                if (f.moveTimer >= c.kiOrbStartup + c.kiOrbRecovery) {
                    f.state = 'idle';
                    f.isAttacking = false;
                }
            } else {
                const m = c.moves[f.moveKey];
                // Allow aerial movement / dive during air attacks
                if (f.y > 0 || f.vy !== 0) {
                    f.x = clamp(f.x + f.vx * dt, c.stageMinX, c.stageMaxX);
                    f.vy += c.gravity * dt;
                    f.y += f.vy * dt;
                    if (f.y <= 0) { f.y = 0; f.vy = 0; f.jumpsUsed = 0; f.vx = 0; }
                } else {
                    f.x = clamp(f.x + f.vx * dt, c.stageMinX, c.stageMaxX);
                    f.vx *= Math.exp(-12 * dt);
                }

                // Active hit window
                if (!f.moveHitApplied && f.moveTimer >= m.startup && f.moveTimer <= m.startup + m.active) {
                    const hitBox = {
                        minX: f.facing === 1 ? f.x : f.x - m.range,
                        maxX: f.facing === 1 ? f.x + m.range : f.x,
                        minY: f.y + m.hitY - m.hitHeight * 0.5,
                        maxY: f.y + m.hitY + m.hitHeight * 0.5
                    };
                    if (boxesOverlap(hitBox, getHurtbox(opp))) {
                        f.moveHitApplied = true;
                        applyDamage(f, opp, m.damage, {
                            applyTransformMult: true,
                            hitstun: m.hitstun,
                            blockstun: m.blockstun,
                            kiGain: m.kiGain,
                            knockback: m.knockback,
                            lowHit: m.lowHit,
                            knockdown: m.knockdown,
                            knockdownTime: m.knockdownTime,
                            heavy: m.heavy,
                            hitY: f.y + m.hitY
                        });
                    }
                }

                // Allow guaranteed combo cancel into punch2 / punch3 right after active frames!
                const inComboCancel = (f.moveKey === 'punch1' || f.moveKey === 'punch2') &&
                    f.moveTimer >= m.startup + m.active * 0.8 &&
                    f.buffer.action === 'punch' && (simTime - f.buffer.time) <= c.inputBufferSec;

                if (inComboCancel) {
                    f.buffer.action = null;
                    tryExecuteAction(f, opp, 'punch', inp);
                    return;
                }

                if (f.moveTimer >= m.startup + m.active + m.recovery) {
                    f.state = 'idle';
                    f.isAttacking = false;
                    f.isLowAttack = false;
                }
            }
            return;
        }

        // Free / neutral states: auto-facing on ground (SPEC 4.1)
        if (f.y === 0) {
            f.facing = opp.x >= f.x ? 1 : -1;
        }

        // Check 140ms Input Buffer first!
        if (f.buffer.action && (simTime - f.buffer.time) <= c.inputBufferSec) {
            const act = f.buffer.action;
            const dDir = f.buffer.dashDir;
            f.buffer.action = null;
            if (tryExecuteAction(f, opp, act, Object.assign({}, inp, { dashDir: dDir }))) {
                return;
            }
        }

        // Guard (with explicit Low-Block precedence over Dash!)
        if (inp.guard && f.y === 0) {
            f.state = 'guard';
            f.isGuarding = true;
            f.isCrouching = !!inp.crouch;
            f.isCharging = false;
            f.vx = 0;
            f.anim = 'guard';
            return;
        }
        f.isGuarding = false;

        // Charge Aura (on ground, instant cancel on any other action)
        if (inp.chargeHold && f.y === 0 && f.ki < 100 && combat.phase === 'FIGHTING') {
            f.state = 'charge';
            f.isCharging = true;
            f.isCrouching = false;
            f.vx = 0;
            f.anim = 'charge';
            addKi(f, c.chargeKiPerSec * dt);
            return;
        }
        f.isCharging = false;

        // Crouch on ground
        if (inp.crouch && f.y === 0) {
            f.state = 'crouch';
            f.isCrouching = true;
            f.vx = 0;
            f.anim = 'crouch';
            return;
        }
        f.isCrouching = false;

        // Horizontal movement & gravity
        const speedMult = f.isTransformed ? c.transformSpeedMult : 1.0;
        const speed = f.walkSpeed * speedMult;
        if (Math.abs(inp.moveX) > 0.1) {
            f.vx = (inp.moveX > 0 ? 1 : -1) * speed;
            f.state = 'move';
        } else {
            f.vx = 0;
            if (f.y === 0) f.state = 'idle';
        }

        f.x = clamp(f.x + f.vx * dt, c.stageMinX, c.stageMaxX);

        if (f.y > 0 || f.vy !== 0) {
            f.vy += c.gravity * dt;
            f.y += f.vy * dt;
            if (f.y <= 0) {
                f.y = 0;
                f.vy = 0;
                f.jumpsUsed = 0;
            }
        }

        if (f.y > 0.05) {
            f.anim = f.jumpsUsed >= 2 ? 'doubleJump' : 'jump';
        } else {
            f.anim = Math.abs(f.vx) > 0.2 ? 'walk' : 'idle';
        }
    }

    function updateProjectiles(dt) {
        const c = cfg().COMBAT;
        const list = combat.projectiles;

        // Move projectiles
        for (let i = list.length - 1; i >= 0; i--) {
            const p = list[i];
            const dx = p.vx * dt;
            const dy = p.vy * dt;
            p.x += dx;
            p.y += dy;
            p.traveled += Math.hypot(dx, dy);

            if (Math.abs(p.x) > 13.0 || p.y < 0.05 || p.traveled > (p.maxRange || 24)) {
                if (p.y < 0.05) vfxCall('spawnHitSparks', p.x, 0.15, p.color, false);
                list.splice(i, 1);
            }
        }

        // Projectile-vs-Projectile collisions (2 normal Ki orbs cancel each other; Glacius wave destroys normal Ki)
        for (let i = list.length - 1; i >= 0; i--) {
            const a = list[i];
            if (!a) continue;
            for (let j = i - 1; j >= 0; j--) {
                const b = list[j];
                if (!b || a.owner === b.owner) continue;
                const dist = Math.hypot(a.x - b.x, a.y - b.y);
                if (dist <= a.radius + b.radius) {
                    if (!a.isSuper && !b.isSuper) {
                        vfxCall('spawnShockwave', (a.x + b.x) * 0.5, (a.y + b.y) * 0.5, '#fde047', 1.2);
                        vfxCall('spawnHitSparks', (a.x + b.x) * 0.5, (a.y + b.y) * 0.5, '#ffffff', true);
                        list.splice(i, 1);
                        list.splice(j, 1);
                        i = Math.min(i, list.length);
                        break;
                    } else if (a.destroysNormalKi && !b.isSuper) {
                        vfxCall('spawnHitSparks', b.x, b.y, a.color, false);
                        list.splice(j, 1);
                        i -= 1;
                    } else if (b.destroysNormalKi && !a.isSuper) {
                        vfxCall('spawnHitSparks', a.x, a.y, b.color, false);
                        list.splice(i, 1);
                        break;
                    }
                }
            }
        }

        // Projectile-vs-Fighter collisions
        for (let i = list.length - 1; i >= 0; i--) {
            const p = list[i];
            const attacker = p.owner === 'p1' ? combat.p1 : combat.p2;
            const defender = p.owner === 'p1' ? combat.p2 : combat.p1;
            const pBox = { minX: p.x - p.radius, maxX: p.x + p.radius, minY: p.y - p.radius, maxY: p.y + p.radius };
            if (boxesOverlap(pBox, getHurtbox(defender))) {
                const hit = applyDamage(attacker, defender, p.damage, {
                    isNormalKi: !p.isSuper,
                    hitstun: p.isSuper ? c.superHitstun : c.kiOrbHitstun,
                    blockstun: p.isSuper ? c.superBlockstun : c.kiOrbBlockstun,
                    knockback: p.isSuper ? 4.2 : 2.6,
                    heavy: !!p.isSuper,
                    applyFreeze: !!p.applyFreeze,
                    hitY: p.y,
                    color: p.color
                });
                if (hit) {
                    list.splice(i, 1);
                }
            }
        }
    }

    function resolvePushbox() {
        const c = cfg().COMBAT;
        const p1 = combat.p1;
        const p2 = combat.p2;
        if (!p1.visible || !p2.visible) return;
        if (Math.abs(p1.y - p2.y) > c.jumpPassHeight) return;
        const minDist = c.pushboxRadius * 2;
        const dx = p2.x - p1.x;
        const absDx = Math.abs(dx);
        if (absDx < minDist) {
            const push = (minDist - absDx) * 0.5;
            const dir = dx >= 0 ? 1 : -1;
            p1.x = clamp(p1.x - dir * push, c.stageMinX, c.stageMaxX);
            p2.x = clamp(p2.x + dir * push, c.stageMinX, c.stageMaxX);
        }
    }

    function stepAuthoritativeCombat(dt) {
        if (!combat) return;
        const c = cfg().COMBAT;
        simTime += dt;
        combat.intensity = Math.max(0, combat.intensity - dt * 0.45);

        // Super Flash global pause (only the actor animates flash)
        if (combat.superFlashTimer > 0) {
            combat.superFlashTimer -= dt;
            if (combat.superFlashActor === 'p1') updateFighter(combat.p1, combat.p2, {}, dt);
            else if (combat.superFlashActor === 'p2') updateFighter(combat.p2, combat.p1, {}, dt);
            if (combat.superFlashTimer <= 0) combat.superFlashActor = null;
            return;
        }

        // Phase state machine
        if (combat.phase === 'ROUND_INTRO') {
            const prevTimer = combat.phaseTimer;
            combat.phaseTimer -= dt;
            if (prevTimer > (c.roundIntroDuration - c.roundAnnounceSplit) && combat.phaseTimer <= (c.roundIntroDuration - c.roundAnnounceSplit)) {
                emitCombatEvent({ kind: 'roundAnnounce', text: 'LUTAR!', sub: '' });
            }
            if (combat.phaseTimer <= 0) {
                combat.phase = 'FIGHTING';
                hideBanner();
            }
            return;
        }

        if (combat.phase === 'FIGHTING') {
            // Read inputs
            const inp1 = readHumanInput('p1');
            let inp2;
            if (gameMode === 'LOCAL_2P') {
                inp2 = readHumanInput('p2');
            } else if (gameMode === 'ONLINE' && onlineRole === 'host') {
                inp2 = readRemoteGuestInputOnHost();
            } else if (aiController) {
                inp2 = aiController.computeInput(combat.p2, combat.p1, combat.projectiles, combat, dt);
            } else {
                inp2 = { moveX: 0, crouch: false, guard: false, chargeHold: false };
            }

            updateFighter(combat.p1, combat.p2, inp1, dt);
            updateFighter(combat.p2, combat.p1, inp2, dt);
            resolvePushbox();
            updateProjectiles(dt);

            // Charge sound audio feedback
            audio().setChargeSound('p1', combat.p1.isCharging, combat.p1.ki / 100);
            audio().setChargeSound('p2', combat.p2.isCharging, combat.p2.ki / 100);

            // Round Timer
            combat.roundTimer = Math.max(0, combat.roundTimer - dt);
            if (combat.roundTimer <= 0 && combat.phase === 'FIGHTING') {
                if (combat.suddenDeath) {
                    // Technical tiebreak after 15s Sudden Death -> J1 wins (SPEC 4.4)
                    concludeRound('p1', false);
                } else if (combat.p1.hp > combat.p2.hp) {
                    concludeRound('p1', false);
                } else if (combat.p2.hp > combat.p1.hp) {
                    concludeRound('p2', false);
                } else {
                    // Equal HP on timeout
                    if (combat.p1Wins === 1 && combat.p2Wins === 1) {
                        resetForNextRound(true); // Sudden Death!
                    } else {
                        concludeRound('tie', false);
                    }
                }
            }
            return;
        }

        if (combat.phase === 'DIZZY_WINDOW') {
            combat.phaseTimer -= dt;
            const inp1 = readHumanInput('p1');
            const inp2 = (gameMode === 'LOCAL_2P') ? readHumanInput('p2') : (gameMode === 'ONLINE' && onlineRole === 'host' ? readRemoteGuestInputOnHost() : { moveX: 0 });
            if (combat.finisherWinnerSlot === 'p1') {
                updateFighter(combat.p1, combat.p2, inp1, dt);
                updateFighter(combat.p2, combat.p1, {}, dt);
            } else {
                updateFighter(combat.p1, combat.p2, {}, dt);
                updateFighter(combat.p2, combat.p1, inp2, dt);
            }
            if (combat.phaseTimer <= 0 && combat.phase === 'DIZZY_WINDOW') {
                const loser = combat.finisherWinnerSlot === 'p1' ? combat.p2 : combat.p1;
                loser.isDizzy = false;
                loser.hp = 0;
                loser.state = 'knockdown';
                loser.anim = 'knockdown';
                concludeRound(combat.finisherWinnerSlot, false);
            }
            return;
        }

        if (combat.phase === 'FINISHER') {
            combat.phaseTimer -= dt;
            updateFighter(combat.p1, combat.p2, {}, dt);
            updateFighter(combat.p2, combat.p1, {}, dt);
            if (combat.phaseTimer <= 0) {
                concludeRound(combat.finisherWinnerSlot, true);
            }
            return;
        }

        if (combat.phase === 'ROUND_END') {
            combat.phaseTimer -= dt;
            // Let knocked down fighter finish landing
            [combat.p1, combat.p2].forEach(function (f) {
                if (f.y > 0 || f.vy !== 0) {
                    f.vy += c.gravity * dt;
                    f.y += f.vy * dt;
                    if (f.y <= 0) { f.y = 0; f.vy = 0; }
                }
            });
            if (combat.phaseTimer <= 0) {
                combat.round += 1;
                resetForNextRound(false);
            }
            return;
        }

        if (combat.phase === 'MATCH_END') {
            combat.phaseTimer -= dt;
            if (combat.phaseTimer <= 0) {
                enterMatchOver(combat.matchWinnerSlot);
            }
        }
    }

    // =========================================================================
    // ONLINE SYNC: HOST_STATE & GUEST_INPUT
    // =========================================================================
    function serializeFighter(f) {
        return {
            x: Math.round(f.x * 100) / 100,
            y: Math.round(f.y * 100) / 100,
            vx: Math.round(f.vx * 100) / 100,
            vy: Math.round(f.vy * 100) / 100,
            facing: f.facing,
            hp: f.hp,
            ki: Math.round(f.ki * 10) / 10,
            anim: f.anim,
            animT: Math.round(f.animT * 100) / 100,
            isTransformed: f.isTransformed,
            isFrozen: f.isFrozen,
            isDizzy: f.isDizzy,
            isCharging: f.isCharging,
            isGuarding: f.isGuarding,
            wakeUpInvuln: Math.round(f.wakeUpInvuln * 100) / 100,
            visible: f.visible,
            comboCount: f.comboCount
        };
    }

    function sendHostStateSnapshot() {
        if (!combat || gameMode !== 'ONLINE' || onlineRole !== 'host') return;
        const nMod = netMod();
        if (!nMod || !nMod.isConnected()) return;

        hostTick += 1;
        const eventsOut = [];
        for (let i = recentEvents.length - 1; i >= 0; i--) {
            eventsOut.push(recentEvents[i]);
            recentEvents[i].ttl -= 1;
            if (recentEvents[i].ttl <= 0) recentEvents.splice(i, 1);
        }

        nMod.send({
            type: 'HOST_STATE',
            tick: hostTick,
            phase: combat.phase,
            phaseTimer: Math.round(combat.phaseTimer * 100) / 100,
            round: combat.round,
            roundTimer: Math.round(combat.roundTimer * 10) / 10,
            suddenDeath: combat.suddenDeath,
            p1Wins: combat.p1Wins,
            p2Wins: combat.p2Wins,
            finisherWinnerSlot: combat.finisherWinnerSlot,
            matchWinnerSlot: combat.matchWinnerSlot,
            sessionWins: { p1: sessionWins.p1, p2: sessionWins.p2 },
            p1: serializeFighter(combat.p1),
            p2: serializeFighter(combat.p2),
            projectiles: combat.projectiles.map(function (p) {
                return {
                    id: p.id, owner: p.owner, kind: p.kind,
                    x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100,
                    vx: p.vx, vy: p.vy, radius: p.radius, color: p.color
                };
            }),
            events: eventsOut
        });
    }

    function sendGuestInput(dt) {
        if (!combat || gameMode !== 'ONLINE' || onlineRole !== 'guest') return;
        const nMod = netMod();
        if (!nMod || !nMod.isConnected()) return;

        const inp = readHumanInput('p2');
        if (inp.jumpPressed) guestSeq.jump += 1;
        if (inp.punchPressed) guestSeq.punch += 1;
        if (inp.kickPressed) guestSeq.kick += 1;
        if (inp.kiTapPressed) guestSeq.kiTap += 1;
        if (inp.dashPressed) guestSeq.dash += 1;
        if (inp.superPressed) guestSeq.super += 1;

        const payload = {
            type: 'GUEST_INPUT',
            moveX: inp.moveX,
            crouch: inp.crouch,
            guard: inp.guard,
            chargeHold: inp.chargeHold,
            dashDir: inp.dashDir,
            seqJump: guestSeq.jump,
            seqPunch: guestSeq.punch,
            seqKick: guestSeq.kick,
            seqKiTap: guestSeq.kiTap,
            seqDash: guestSeq.dash,
            seqSuper: guestSeq.super
        };

        const sig = JSON.stringify(payload);
        guestInputAccum += dt;
        if (sig !== lastGuestSentSignature || guestInputAccum >= 0.05) {
            lastGuestSentSignature = sig;
            guestInputAccum = 0;
            nMod.send(payload);
        }
    }

    function applyGuestSnapshot(msg) {
        if (!combat) return;
        guestSnapshot = msg;

        combat.phase = msg.phase;
        combat.phaseTimer = msg.phaseTimer || 0;
        combat.round = msg.round || 1;
        combat.roundTimer = msg.roundTimer !== undefined ? msg.roundTimer : 60;
        combat.suddenDeath = !!msg.suddenDeath;
        combat.p1Wins = msg.p1Wins || 0;
        combat.p2Wins = msg.p2Wins || 0;
        combat.finisherWinnerSlot = msg.finisherWinnerSlot || null;
        if (msg.sessionWins) {
            sessionWins.p1 = msg.sessionWins.p1 || 0;
            sessionWins.p2 = msg.sessionWins.p2 || 0;
        }

        if (combat.phase === 'FIGHTING') hideBanner();

        // Copy scalar fields immediately, x/y will lerp at 60 FPS
        ['p1', 'p2'].forEach(function (slot) {
            const src = msg[slot];
            const dst = combat[slot];
            if (!src || !dst) return;
            dst.facing = src.facing;
            dst.hp = src.hp;
            dst.ki = src.ki;
            dst.anim = src.anim;
            dst.animT = src.animT;
            dst.isTransformed = !!src.isTransformed;
            dst.isFrozen = !!src.isFrozen;
            dst.isDizzy = !!src.isDizzy;
            dst.isCharging = !!src.isCharging;
            dst.isGuarding = !!src.isGuarding;
            dst.wakeUpInvuln = src.wakeUpInvuln || 0;
            dst.visible = src.visible !== false;
            dst.comboCount = src.comboCount || 0;
            dst.comboDisplayTimer = dst.comboCount >= 2 ? 1.0 : 0;
        });

        audio().setChargeSound('p1', combat.p1.isCharging, combat.p1.ki / 100);
        audio().setChargeSound('p2', combat.p2.isCharging, combat.p2.ki / 100);

        if (Array.isArray(msg.projectiles)) {
            combat.projectiles = msg.projectiles;
        }

        // Deduplicated event playback (SPEC 6.4)
        if (Array.isArray(msg.events)) {
            msg.events.sort(function (a, b) { return a.eventId - b.eventId; });
            for (let i = 0; i < msg.events.length; i++) {
                const ev = msg.events[i];
                if (ev && Number.isFinite(ev.eventId) && ev.eventId > lastProcessedEventId) {
                    lastProcessedEventId = ev.eventId;
                    applyCombatEventEffects(ev);
                }
            }
        }

        syncVisualFlags();

        if (msg.phase === 'MATCH_END' && msg.matchWinnerSlot && screenState === 'PLAYING') {
            enterMatchOver(msg.matchWinnerSlot);
        }
    }

    function stepGuestInterpolation() {
        if (!combat || !guestSnapshot) return;
        ['p1', 'p2'].forEach(function (slot) {
            const src = guestSnapshot[slot];
            const dst = combat[slot];
            if (!src || !dst) return;
            if (Math.abs(src.x - dst.x) > 4.0) {
                dst.x = src.x;
                dst.y = src.y;
            } else {
                dst.x = lerp(dst.x, src.x, 0.48);
                dst.y = lerp(dst.y, src.y, 0.48);
            }
        });
    }

    // Background tab keep-alive for Host in Online PLAYING (SPEC 11)
    function updateHostBackgroundTimer() {
        const shouldRun = document.hidden && gameMode === 'ONLINE' && onlineRole === 'host' &&
            (screenState === 'PLAYING' || screenState === 'PAUSED');
        if (shouldRun && !hostBgInterval) {
            hostBgInterval = setInterval(function () {
                if (!combat || !document.hidden) return;
                stepAuthoritativeCombat(1 / 30);
                sendHostStateSnapshot();
            }, 33);
        } else if (!shouldRun && hostBgInterval) {
            clearInterval(hostBgInterval);
            hostBgInterval = null;
        }
    }

    // =========================================================================
    // VISUALS, CAMERA & HUD SYNC
    // =========================================================================
    function syncVisualFlags() {
        if (!combat) return;
        if (p1Visual) {
            if (p1Visual.setTransformed) p1Visual.setTransformed(combat.p1.isTransformed);
            if (p1Visual.setFrozen) p1Visual.setFrozen(combat.p1.isFrozen);
            if (p1Visual.setDizzy) p1Visual.setDizzy(combat.p1.isDizzy);
        }
        if (p2Visual) {
            if (p2Visual.setTransformed) p2Visual.setTransformed(combat.p2.isTransformed);
            if (p2Visual.setFrozen) p2Visual.setFrozen(combat.p2.isFrozen);
            if (p2Visual.setDizzy) p2Visual.setDizzy(combat.p2.isDizzy);
        }
    }

    function updateFighterVisual(vis, f, dt, time) {
        if (!vis || !vis.root || !f) return;
        vis.root.visible = f.visible !== false;
        vis.root.position.set(f.x, f.y, 0);
        vis.root.rotation.y = 0;
        if (typeof vis.setTransformed === 'function') vis.setTransformed(f.isTransformed);
        if (typeof vis.setFrozen === 'function') vis.setFrozen(f.isFrozen);
        if (typeof vis.setDizzy === 'function') vis.setDizzy(f.isDizzy || f.anim === 'defeatedSit');
        if (typeof vis.updateVisuals === 'function') {
            vis.updateVisuals({
                x: f.x,
                y: f.y,
                anim: f.anim,
                animT: f.animT,
                facing: f.facing,
                isTransformed: f.isTransformed,
                isFrozen: f.isFrozen,
                isDizzy: f.isDizzy,
                isCharging: f.isCharging,
                isGuarding: f.isGuarding,
                wakeUpInvuln: f.wakeUpInvuln,
                hidden: f.visible === false,
                hp: f.hp,
                ki: f.ki
            }, dt, time);
        }
    }

    function updateCamera(dt) {
        if (!camera) return;
        let tx = 0, ty = 2.4, tz = 10.5, lx = 0, ly = 1.4;

        if (screenState === 'MENU' || screenState === 'ONLINE_LOBBY' || screenState === 'CHARACTER_SELECT' || screenState === 'TOWER_LADDER') {
            const t = performance.now() * 0.0004;
            tx = Math.sin(t) * 2.4;
            ty = 2.6;
            tz = 9.2;
            lx = 0;
            ly = 1.3;
        } else if (screenState === 'MATCH_OVER' || screenState === 'TOWER_VICTORY') {
            tx = 0.2;
            ty = 1.95;
            tz = 7.2;
            lx = 0.2;
            ly = 1.15;
        } else if (combat) {
            const p1 = combat.p1;
            const p2 = combat.p2;
            if (combat.phase === 'FINISHER' && combat.finisherWinnerSlot) {
                const w = combat.finisherWinnerSlot === 'p1' ? p1 : p2;
                tx = clamp(w.x, -6.5, 6.5);
                ty = 2.2;
                tz = 7.2;
                lx = w.x;
                ly = 1.4;
            } else {
                tx = clamp((p1.x + p2.x) * 0.5, -6.5, 6.5);
                ty = 2.1 + Math.max(p1.y, p2.y) * 0.28;
                tz = clamp(8.2 + Math.abs(p1.x - p2.x) * 0.42, 8.6, 13.8);
                if (camera.aspect < 1.3) tz *= 1.22;
                lx = tx;
                ly = 1.3 + Math.max(p1.y, p2.y) * 0.25;
            }
        }

        const k = 1 - Math.exp(-8 * dt);
        camPos.x = lerp(camPos.x, tx, k);
        camPos.y = lerp(camPos.y, ty, k);
        camPos.z = lerp(camPos.z, tz, k);
        camLook.x = lerp(camLook.x, lx, k);
        camLook.y = lerp(camLook.y, ly, k);

        let sx = 0, sy = 0;
        if (shakeTime > 0) {
            shakeTime = Math.max(0, shakeTime - dt);
            sx = (Math.random() - 0.5) * shakeIntensity;
            sy = (Math.random() - 0.5) * shakeIntensity;
            if (shakeTime <= 0) shakeIntensity = 0;
        }

        camera.position.set(camPos.x + sx, camPos.y + sy, camPos.z);
        camera.lookAt(camLook.x, camLook.y, 0);
    }

    function updateHud() {
        if (!combat) return;
        const p1 = combat.p1;
        const p2 = combat.p2;

        // HP bars & trails
        dom['hud-p1-hp'].style.width = clamp(p1.hp, 0, 100) + '%';
        dom['hud-p1-hp-trail'].style.width = clamp(p1.hp, 0, 100) + '%';
        dom['hud-p2-hp'].style.width = clamp(p2.hp, 0, 100) + '%';
        dom['hud-p2-hp-trail'].style.width = clamp(p2.hp, 0, 100) + '%';

        // Ki bars & glow at 100%
        const ki1 = Math.floor(p1.ki);
        const ki2 = Math.floor(p2.ki);
        dom['hud-p1-ki'].style.width = clamp(p1.ki, 0, 100) + '%';
        dom['hud-p1-ki-text'].textContent = ki1 + '%';
        dom['hud-p1-ki-wrap'].classList.toggle('ki-full-glow', ki1 >= 100);
        dom['hud-p1-super-tag'].classList.toggle('hidden', !p1.isTransformed);

        dom['hud-p2-ki'].style.width = clamp(p2.ki, 0, 100) + '%';
        dom['hud-p2-ki-text'].textContent = ki2 + '%';
        dom['hud-p2-ki-wrap'].classList.toggle('ki-full-glow', ki2 >= 100);
        dom['hud-p2-super-tag'].classList.toggle('hidden', !p2.isTransformed);

        // Round dots
        renderRoundDots(dom['hud-p1-rounds'], combat.p1Wins);
        renderRoundDots(dom['hud-p2-rounds'], combat.p2Wins);

        // Timer & label
        dom['hud-timer'].textContent = String(Math.ceil(combat.roundTimer));
        dom['hud-round-label'].textContent = combat.suddenDeath ? '⚡ Morte Súbita' : ('Ronda ' + combat.round);

        // Combo popups
        if (p1.comboCount >= 2 && p1.comboDisplayTimer > 0) {
            dom['hud-p1-combo'].textContent = p1.comboCount + ' HITS!';
            dom['hud-p1-combo'].classList.remove('hidden');
        } else {
            dom['hud-p1-combo'].classList.add('hidden');
        }
        if (p2.comboCount >= 2 && p2.comboDisplayTimer > 0) {
            dom['hud-p2-combo'].textContent = p2.comboCount + ' HITS!';
            dom['hud-p2-combo'].classList.remove('hidden');
        } else {
            dom['hud-p2-combo'].classList.add('hidden');
        }

        // Dynamic Mobile SUPER / FINALIZAR button (SPEC 8.3)
        if (touchEnabled && screenState === 'PLAYING') {
            const localSlot = getLocalPlayerSlot();
            const localF = localSlot === 'p1' ? p1 : p2;
            const canFinisher = combat.phase === 'DIZZY_WINDOW' && combat.finisherWinnerSlot === localSlot;
            const canSuper = combat.phase === 'FIGHTING' && localF.ki >= 100;
            if (canFinisher) {
                dom['touch-super'].textContent = '💥 FINALIZAR!';
                dom['touch-super'].classList.remove('hidden');
            } else if (canSuper) {
                dom['touch-super'].textContent = '⚡ SUPER!';
                dom['touch-super'].classList.remove('hidden');
            } else {
                dom['touch-super'].classList.add('hidden');
            }
        }
    }

    function renderRoundDots(container, wins) {
        const dots = container.children;
        for (let i = 0; i < dots.length; i++) {
            if (i < wins) {
                dots[i].className = 'w-3 h-3 rounded-full border border-amber-200 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]';
            } else {
                dots[i].className = 'w-3 h-3 rounded-full border border-amber-300/70 bg-slate-900/80';
            }
        }
    }

    function updatePingBadge(ms) {
        const el = dom['hud-ping-badge'];
        if (!el) return;
        const icon = ms < 80 ? '🟢' : (ms <= 160 ? '🟡' : '🔴');
        el.textContent = icon + ' ' + ms + 'ms';
        el.classList.remove('hidden');
    }

    // =========================================================================
    // SCREEN TRANSITIONS & UI RENDERERS
    // =========================================================================
    function hideAllScreens() {
        ['screen-menu', 'screen-online-lobby', 'screen-select', 'screen-tower', 'hud-playing', 'screen-paused', 'screen-match-over', 'modal-online-disconnect'].forEach(function (id) {
            if (dom[id]) dom[id].classList.add('hidden');
        });
    }

    function updateMuteButtons() {
        const muted = audio().isMuted();
        const label = muted ? '🔇 Mudo' : '🔊 Som';
        if (dom['btn-menu-mute']) dom['btn-menu-mute'].textContent = label;
        if (dom['btn-pause-mute']) dom['btn-pause-mute'].textContent = label;
        if (dom['btn-hud-mute']) dom['btn-hud-mute'].textContent = muted ? '🔇' : '🔊';
    }

    function updatePortraitTip() {
        if (!dom['portrait-tip']) return;
        const show = screenState === 'PLAYING' && isTouchDevice() && !portraitTipDismissed && window.innerHeight > window.innerWidth;
        dom['portrait-tip'].classList.toggle('hidden', !show);
    }

    function updateLegendsAndTouchVisibility() {
        const showTouch = touchEnabled && gameMode !== 'LOCAL_2P';
        dom['touch-controls'].classList.toggle('hidden', !showTouch);
        dom['pc-legend-1p'].classList.toggle('hidden', showTouch || gameMode === 'LOCAL_2P');
        dom['pc-legend-2p'].classList.toggle('hidden', showTouch || gameMode !== 'LOCAL_2P');
        if (dom['btn-pause-touch']) {
            dom['btn-pause-touch'].textContent = '📱 Tátil: ' + (touchEnabled ? 'ON' : 'OFF');
        }
        updatePortraitTip();
    }

    function showMenu() {
        if (netMod()) netMod().disconnect();
        onlineRole = null;
        combat = null;
        screenState = 'MENU';
        resetAllInputs();
        hideAllScreens();
        dom['screen-menu'].classList.remove('hidden');
        dom['menu-total-wins'].textContent = String(saveData.totalWins || 0);
        updateMuteButtons();

        // Live 3D menu backdrop
        buildSceneArena('temple');
        spawnFighterMeshes('kairo', 'vex');
        audio().setMusicMode('menu');
    }

    function showOnlineLobby() {
        if (netMod()) netMod().disconnect();
        onlineRole = null;
        gameMode = 'ONLINE';
        screenState = 'ONLINE_LOBBY';
        privCodeDigits = '';
        renderPrivCodeDisplay();
        hideAllScreens();
        dom['screen-online-lobby'].classList.remove('hidden');
        dom['lobby-status-box'].classList.add('hidden');
        dom['lobby-code-panel'].classList.add('hidden');
        dom['lobby-panels'].classList.remove('opacity-40', 'pointer-events-none');
    }

    function renderPrivCodeDisplay() {
        const boxes = document.querySelectorAll('.priv-digit');
        for (let i = 0; i < boxes.length; i++) {
            boxes[i].textContent = privCodeDigits[i] !== undefined ? privCodeDigits[i] : '-';
        }
    }

    function showCharacterSelect(mode) {
        gameMode = mode;
        screenState = 'CHARACTER_SELECT';
        selP1Ready = false;
        selP2Ready = false;
        selPickingSlot = 'p1';
        selP1 = saveData.lastFighterId || 'kairo';
        if (mode === 'QUICK_CPU' && selP2 === selP1) {
            selP2 = selP1 === 'kairo' ? 'vex' : 'kairo';
        }
        selDifficulty = saveData.preferredDifficulty || 'medium';

        hideAllScreens();
        dom['screen-select'].classList.remove('hidden');

        const titles = {
            ARCADE_TOWER: '🏆 Torre de Campeões — Escolhe o Teu Lutador',
            QUICK_CPU: '🤖 Luta Rápida vs. CPU',
            LOCAL_2P: '👥 2 Jogadores no Mesmo PC',
            ONLINE: '🌐 Combate Online 1v1 — Seleção ao Vivo'
        };
        dom['select-mode-title'].textContent = titles[mode] || 'Escolhe o Teu Lutador';
        dom['select-online-badge'].classList.toggle('hidden', mode !== 'ONLINE');
        if (mode === 'ONLINE') {
            dom['select-online-badge'].textContent = onlineRole === 'host' ? '🔵 És o JOGADOR 1' : '🔴 És o JOGADOR 2';
        }

        dom['select-turn-tabs'].classList.toggle('hidden', mode !== 'LOCAL_2P' && mode !== 'QUICK_CPU');
        dom['btn-p2-random'].classList.toggle('hidden', mode !== 'QUICK_CPU');
        dom['difficulty-selector-wrap'].classList.toggle('hidden', mode !== 'QUICK_CPU');
        dom['arena-selector-wrap'].classList.toggle('hidden', mode === 'ARCADE_TOWER');
        dom['arena-host-note'].classList.toggle('hidden', !(mode === 'ONLINE' && onlineRole === 'guest'));

        dom['select-p1-slot-label'].textContent = mode === 'ARCADE_TOWER' || mode === 'QUICK_CPU' ? 'TU (JOGADOR 1)' : 'JOGADOR 1';
        dom['select-p2-slot-label'].textContent = mode === 'ARCADE_TOWER' ? 'TORRE (5 DEGRAUS)' : (mode === 'QUICK_CPU' ? 'RIVAL (CPU)' : 'JOGADOR 2');
        dom['select-p2-card'].classList.toggle('hidden', mode === 'ARCADE_TOWER');

        dom['btn-select-confirm'].textContent = mode === 'ONLINE' ? '✅ PRONTO!' : (mode === 'ARCADE_TOWER' ? '🏆 VER TORRE!' : '⚔️ LUTAR!');
        dom['select-wait-msg'].classList.add('hidden');

        renderFightersGrid();
        refreshSelectUI();
        if (mode === 'ONLINE') {
            sendOnlineSelectUpdate();
        }
    }

    function renderFightersGrid() {
        const list = (cfg() && cfg().FIGHTERS) ? cfg().FIGHTERS : [];
        const grid = dom['fighters-grid'];
        grid.replaceChildren();

        for (let i = 0; i < list.length; i++) {
            const f = list[i];
            const isChamp = !!(saveData.towerChampions && saveData.towerChampions[f.id]);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset.fighter = f.id;
            btn.className = 'fighter-card relative rounded-2xl p-3 text-left bg-gradient-to-br ' + (f.cardGradient || 'from-slate-800 to-slate-900') +
                ' border-2 border-white/15 hover:border-white/50 shadow-lg transition active:scale-[0.98] overflow-hidden';

            btn.innerHTML =
                '<div class="flex items-start justify-between gap-1">' +
                    '<div>' +
                        '<div class="arcade-font text-base sm:text-lg font-bold text-white leading-tight">' + f.name + (isChamp ? ' 🏆' : '') + '</div>' +
                        '<div class="text-[11px] font-semibold text-white/80">' + f.title + '</div>' +
                    '</div>' +
                    '<div class="cursor-badges flex gap-1"></div>' +
                '</div>' +
                '<div class="mt-2 text-[10px] sm:text-[11px] font-bold bg-slate-950/55 text-amber-200 px-2 py-0.5 rounded-lg inline-block">⚡ ' + (f.special ? f.special.name : 'Super') + '</div>';

            btn.addEventListener('click', function () {
                audio().unlock();
                audio().playSfx('uiClick');
                onFighterCardClick(f.id);
            });
            grid.appendChild(btn);
        }
    }

    function onFighterCardClick(fighterId) {
        if (gameMode === 'ONLINE') {
            if (onlineRole === 'host') {
                if (selP1Ready) return;
                selP1 = fighterId;
            } else {
                if (selP2Ready) return;
                selP2 = fighterId;
            }
            saveData.lastFighterId = fighterId;
            persistSave();
            refreshSelectUI();
            sendOnlineSelectUpdate();
            return;
        }

        if (gameMode === 'ARCADE_TOWER') {
            selP1 = fighterId;
            saveData.lastFighterId = fighterId;
            persistSave();
        } else if (selPickingSlot === 'p1') {
            selP1 = fighterId;
            saveData.lastFighterId = fighterId;
            persistSave();
        } else {
            selP2 = fighterId;
        }
        refreshSelectUI();
    }

    function refreshSelectUI() {
        const f1 = getFighterCfg(selP1);
        const f2 = getFighterCfg(selP2);

        dom['select-p1-name'].textContent = f1.name;
        dom['select-p1-super'].textContent = 'Super: ' + (f1.special ? f1.special.name : '');
        dom['select-p2-name'].textContent = f2.name;
        dom['select-p2-super'].textContent = 'Super: ' + (f2.special ? f2.special.name : '');

        dom['select-p1-ready'].classList.toggle('hidden', !(gameMode === 'ONLINE' && selP1Ready));
        dom['select-p2-ready'].classList.toggle('hidden', !(gameMode === 'ONLINE' && selP2Ready));

        // Turn tabs
        dom['tab-pick-p1'].className = selPickingSlot === 'p1'
            ? 'px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-cyan-400 text-slate-950 transition'
            : 'px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-slate-800 text-slate-300 border border-white/15 transition';
        dom['tab-pick-p2'].className = selPickingSlot === 'p2'
            ? 'px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-rose-400 text-slate-950 transition'
            : 'px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-slate-800 text-slate-300 border border-white/15 transition';

        // Highlight cursors on fighter cards
        const cards = dom['fighters-grid'].querySelectorAll('.fighter-card');
        for (let i = 0; i < cards.length; i++) {
            const card = cards[i];
            const id = card.dataset.fighter;
            const badgesEl = card.querySelector('.cursor-badges');
            badgesEl.replaceChildren();
            const isP1 = id === selP1;
            const isP2 = gameMode !== 'ARCADE_TOWER' && id === selP2;

            card.classList.remove('border-cyan-300', 'border-rose-400', 'border-amber-300', 'border-white/15', 'ring-2', 'ring-cyan-400', 'ring-rose-400');
            if (isP1 && isP2) {
                card.classList.add('border-amber-300', 'ring-2', 'ring-cyan-400');
            } else if (isP1) {
                card.classList.add('border-cyan-300', 'ring-2', 'ring-cyan-400');
            } else if (isP2) {
                card.classList.add('border-rose-400', 'ring-2', 'ring-rose-400');
            } else {
                card.classList.add('border-white/15');
            }

            if (isP1) {
                const b1 = document.createElement('span');
                b1.className = 'px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 text-[10px] font-black';
                b1.textContent = 'J1';
                badgesEl.appendChild(b1);
            }
            if (isP2) {
                const b2 = document.createElement('span');
                b2.className = 'px-1.5 py-0.5 rounded bg-rose-500 text-white text-[10px] font-black';
                b2.textContent = 'J2';
                badgesEl.appendChild(b2);
            }
        }

        // Arena buttons
        const arenaBtns = document.querySelectorAll('.arena-btn');
        const guestLocked = gameMode === 'ONLINE' && onlineRole === 'guest';
        for (let i = 0; i < arenaBtns.length; i++) {
            const b = arenaBtns[i];
            const active = b.dataset.arena === selArena;
            b.disabled = guestLocked;
            b.className = active
                ? 'arena-btn px-3 py-1.5 rounded-xl text-xs font-extrabold bg-amber-400 text-slate-950 shadow transition'
                : 'arena-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-200 border border-white/10 transition' + (guestLocked ? ' opacity-50 cursor-not-allowed' : '');
        }

        // Difficulty buttons
        const diffBtns = document.querySelectorAll('.diff-btn');
        for (let i = 0; i < diffBtns.length; i++) {
            const b = diffBtns[i];
            const active = b.dataset.diff === selDifficulty;
            b.className = active
                ? 'diff-btn px-3 py-1.5 rounded-xl text-xs font-extrabold bg-cyan-400 text-slate-950 shadow transition'
                : 'diff-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-200 border border-white/10 transition';
        }

        // Update 3D preview behind select screen
        spawnFighterMeshes(selP1, gameMode === 'ARCADE_TOWER' ? (selP1 === 'brok' ? 'kairo' : 'brok') : selP2);
    }

    function showTowerLadder() {
        screenState = 'TOWER_LADDER';
        hideAllScreens();
        dom['screen-tower'].classList.remove('hidden');

        const pCfg = getFighterCfg(selP1);
        dom['tower-player-sub'].textContent = 'O teu lutador: ' + pCfg.name + ' (' + pCfg.title + ')';

        const listEl = dom['tower-steps-list'];
        listEl.replaceChildren();

        // Render top (step 5) to bottom (step 1)
        for (let i = towerLadder.length - 1; i >= 0; i--) {
            const step = towerLadder[i];
            const oppCfg = getFighterCfg(step.fighterId);
            const isCurrent = i === towerStepIdx;
            const isDone = i < towerStepIdx;

            const row = document.createElement('div');
            row.className = 'rounded-2xl px-4 py-3 border-2 flex items-center justify-between gap-3 transition ' +
                (isCurrent
                    ? 'bg-gradient-to-r from-amber-500/25 to-orange-500/20 border-amber-400 shadow-lg shadow-amber-500/20 scale-[1.02]'
                    : (isDone
                        ? 'bg-emerald-950/50 border-emerald-500/40 opacity-80'
                        : 'bg-slate-900/80 border-white/10 opacity-75'));

            const statusBadge = isDone
                ? '<span class="px-2.5 py-1 rounded-lg bg-emerald-500/25 text-emerald-300 text-xs font-extrabold">✔ Vencido</span>'
                : (isCurrent
                    ? '<span class="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-black animate-pulse">⚔️ PRÓXIMO</span>'
                    : '<span class="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 text-xs font-bold">🔒 Degrau ' + step.step + '</span>');

            row.innerHTML =
                '<div>' +
                    '<div class="text-[11px] font-bold uppercase tracking-wider ' + (step.isBoss ? 'text-amber-300' : 'text-slate-400') + '">' + step.label + '</div>' +
                    '<div class="arcade-font text-base sm:text-lg font-bold text-white">' + oppCfg.name + ' <span class="text-xs font-normal text-slate-300">• ' + getArenaName(step.arenaId) + '</span></div>' +
                '</div>' + statusBadge;

            listEl.appendChild(row);
        }
    }

    function startPlayingMatch(f1Id, f2Id, arenaId) {
        screenState = 'PLAYING';
        hideAllScreens();
        dom['hud-playing'].classList.remove('hidden');
        touchEnabled = isTouchDevice() && gameMode !== 'LOCAL_2P';
        resetAllInputs();
        initCombatMatch(f1Id, f2Id, arenaId);
    }

    function openPause() {
        if (screenState !== 'PLAYING') return;
        screenState = 'PAUSED';
        resetAllInputs();
        dom['screen-paused'].classList.remove('hidden');
        const isOnline = gameMode === 'ONLINE';
        dom['pause-online-note'].classList.toggle('hidden', !isOnline);
        dom['btn-pause-restart'].classList.toggle('hidden', isOnline);
        dom['btn-pause-reselect'].classList.toggle('hidden', isOnline);
        dom['btn-pause-menu'].classList.toggle('hidden', isOnline);
        dom['btn-pause-catalog'].classList.toggle('hidden', isOnline);
        dom['btn-pause-leave'].classList.toggle('hidden', !isOnline);
        updateMuteButtons();
        updateLegendsAndTouchVisibility();
    }

    function closePause() {
        if (screenState !== 'PAUSED') return;
        screenState = 'PLAYING';
        dom['screen-paused'].classList.add('hidden');
        updateLegendsAndTouchVisibility();
    }

    function enterMatchOver(winnerSlot) {
        const isTowerChampion = gameMode === 'ARCADE_TOWER' && winnerSlot === 'p1' && towerStepIdx >= towerLadder.length - 1;
        screenState = isTowerChampion ? 'TOWER_VICTORY' : 'MATCH_OVER';
        localPostCmd = null;
        remotePostCmd = null;

        resetAllInputs();
        hideAllScreens();
        dom['screen-match-over'].classList.remove('hidden');
        audio().setMusicMode('victory');
        audio().playSfx('victory');

        // Session score & totalWins persistence (SPEC 9.2)
        if (winnerSlot === 'p1') sessionWins.p1 += 1;
        else if (winnerSlot === 'p2') sessionWins.p2 += 1;

        const localSlot = getLocalPlayerSlot();
        if (gameMode !== 'LOCAL_2P' && winnerSlot === localSlot) {
            saveData.totalWins = (saveData.totalWins || 0) + 1;
            if (isTowerChampion) {
                saveData.towerChampions[selP1] = true;
            }
            persistSave();
        }

        // Position 3D models: Winner at X=-1.8 (victory), Loser at X=+2.2 (defeatedSit + 3 spinning stars) (SPEC 8.1)
        const winner = winnerSlot === 'p1' ? combat.p1 : combat.p2;
        const loser = winnerSlot === 'p1' ? combat.p2 : combat.p1;
        winner.x = -1.8;
        winner.y = 0;
        winner.facing = 1;
        winner.visible = true;
        winner.isFrozen = false;
        winner.isDizzy = false;
        winner.anim = 'victory';

        loser.x = 2.2;
        loser.y = 0;
        loser.facing = -1;
        loser.visible = true;
        loser.isFrozen = false;
        loser.isDizzy = true;
        loser.anim = 'defeatedSit';

        combat.projectiles = [];
        syncVisualFlags();

        // Populate UI
        if (isTowerChampion) {
            dom['over-title'].textContent = '🏆 GRANDE CAMPEÃO DO VICE KOMBAT!';
            dom['over-subtitle'].textContent = winner.name + ' conquistou todos os 5 degraus da Torre!';
            vfxCall('spawnShockwave', -1.8, 1.5, '#facc15', 3.5);
            vfxCall('spawnStarTwinkle', -1.8, 3.0, '#fde047');
        } else {
            const label = winnerSlot === 'p1' ? 'JOGADOR 1' : 'JOGADOR 2';
            dom['over-title'].textContent = '🏆 VITÓRIA DE ' + label + ' (' + winner.name + ')!';
            dom['over-subtitle'].textContent = combat.matchWonByFinisher ? '🌟 Finalizado com Super K.O. Épico!' : 'Combate terminado com sucesso!';
        }

        const showScore = gameMode === 'LOCAL_2P' || gameMode === 'ONLINE';
        dom['over-session-score'].classList.toggle('hidden', !showScore);
        dom['over-session-score'].textContent = 'Placar da Sessão: JOGADOR 1  ' + sessionWins.p1 + ' — ' + sessionWins.p2 + '  JOGADOR 2';

        dom['over-reactions'].classList.toggle('hidden', gameMode !== 'ONLINE');
        dom['over-reaction-bubble'].classList.add('hidden');
        dom['over-online-status'].classList.add('hidden');
        dom['btn-over-leave'].classList.toggle('hidden', gameMode !== 'ONLINE');
        dom['btn-over-menu'].classList.toggle('hidden', gameMode === 'ONLINE');

        // Tower progression buttons
        const canNextTower = gameMode === 'ARCADE_TOWER' && winnerSlot === 'p1' && !isTowerChampion;
        dom['btn-over-next-tower'].classList.toggle('hidden', !canNextTower);
        if (gameMode === 'ARCADE_TOWER') {
            dom['btn-over-rematch'].textContent = winnerSlot === 'p1' ? '🔄 Repetir Degrau' : '🔄 Tentar Este Degrau de Novo';
            dom['btn-over-rematch'].classList.toggle('hidden', isTowerChampion);
        } else {
            dom['btn-over-rematch'].textContent = '🥊 Desforra';
            dom['btn-over-rematch'].classList.remove('hidden');
        }
        dom['btn-over-reselect'].textContent = '🔄 Trocar Lutador';
    }

    // =========================================================================
    // ONLINE NETWORKING HANDLERS
    // =========================================================================
    function createNetCallbacks() {
        return {
            onStatus: function (text) {
                dom['lobby-status-box'].classList.remove('hidden');
                dom['lobby-status-text'].textContent = text;
                dom['lobby-panels'].classList.add('opacity-40', 'pointer-events-none');
            },
            onHosting: function (info) {
                dom['lobby-status-box'].classList.remove('hidden');
                if (info.code) {
                    dom['lobby-code-panel'].classList.remove('hidden');
                    dom['lobby-host-code'].textContent = info.code;
                    dom['lobby-status-text'].textContent = '⏳ À espera do teu amigo entrar com este código...';
                } else {
                    dom['lobby-code-panel'].classList.add('hidden');
                    dom['lobby-status-text'].textContent = '⏳ Sala aberta pronta! À espera de adversário...';
                }
            },
            onConnected: function (info) {
                onlineRole = info.role;
                sessionWins = { p1: 0, p2: 0 };
                audio().playSfx('uiConfirm');
                showCharacterSelect('ONLINE');
            },
            onPing: function (ms) {
                updatePingBadge(ms);
            },
            onError: function (text) {
                dom['lobby-status-box'].classList.remove('hidden');
                dom['lobby-code-panel'].classList.add('hidden');
                dom['lobby-status-text'].textContent = '⚠️ ' + text;
                dom['lobby-panels'].classList.remove('opacity-40', 'pointer-events-none');
            },
            onDisconnect: function (reason, text) {
                audio().setChargeSound('p1', false, 0);
                audio().setChargeSound('p2', false, 0);
                if (screenState === 'ONLINE_LOBBY') {
                    dom['lobby-status-text'].textContent = text;
                    dom['lobby-panels'].classList.remove('opacity-40', 'pointer-events-none');
                    return;
                }
                dom['disconnect-modal-msg'].textContent = text || '📡 A ligação com o teu amigo desligou-se!';
                dom['modal-online-disconnect'].classList.remove('hidden');
            },
            onMessage: function (msg) {
                handleOnlineMessage(msg);
            }
        };
    }

    function sendOnlineSelectUpdate() {
        const nMod = netMod();
        if (!nMod || !nMod.isConnected()) return;
        const msg = {
            type: 'SELECT_UPDATE',
            fighterId: onlineRole === 'host' ? selP1 : selP2,
            ready: onlineRole === 'host' ? selP1Ready : selP2Ready
        };
        if (onlineRole === 'host') msg.arenaId = selArena;
        nMod.send(msg);
    }

    function checkOnlineStartMatch() {
        if (gameMode === 'ONLINE' && onlineRole === 'host' && selP1Ready && selP2Ready) {
            const finalArena = resolveArenaId(selArena);
            netMod().send({
                type: 'START_MATCH',
                p1FighterId: selP1,
                p2FighterId: selP2,
                arenaId: finalArena
            });
            startPlayingMatch(selP1, selP2, finalArena);
        }
    }

    function handleOnlineMessage(msg) {
        switch (msg.type) {
            case 'SELECT_UPDATE':
                if (onlineRole === 'host') {
                    if (msg.fighterId) selP2 = msg.fighterId;
                    if (msg.ready !== undefined) selP2Ready = !!msg.ready;
                } else {
                    if (msg.fighterId) selP1 = msg.fighterId;
                    if (msg.ready !== undefined) selP1Ready = !!msg.ready;
                    if (msg.arenaId) selArena = msg.arenaId;
                }
                if (screenState === 'CHARACTER_SELECT') {
                    refreshSelectUI();
                    checkOnlineStartMatch();
                }
                break;

            case 'START_MATCH':
                selP1 = msg.p1FighterId;
                selP2 = msg.p2FighterId;
                selArena = msg.arenaId;
                startPlayingMatch(selP1, selP2, selArena);
                break;

            case 'GOTO_SELECT':
                showCharacterSelect('ONLINE');
                break;

            case 'GUEST_INPUT':
                if (onlineRole === 'host') {
                    hostLatestGuestRaw = msg;
                }
                break;

            case 'HOST_STATE':
                if (onlineRole === 'guest') {
                    applyGuestSnapshot(msg);
                }
                break;

            case 'REACTION': {
                const map = (cfg() && cfg().REACTIONS) ? cfg().REACTIONS : { gg: '🔥 Boa luta!', wow: '⚡ Que poder!', rematch: '🥊 Desforra!' };
                const text = map[msg.key];
                if (text && dom['over-reaction-bubble']) {
                    dom['over-reaction-bubble'].textContent = 'Amigo: ' + text;
                    dom['over-reaction-bubble'].classList.remove('hidden');
                    reactionBubbleTimer = 4.0;
                    audio().playSfx('uiClick');
                }
                break;
            }

            case 'POST_MATCH_CMD':
                remotePostCmd = msg.action;
                updateOnlinePostMatchState();
                break;
        }
    }

    function updateOnlinePostMatchState() {
        const stEl = dom['over-online-status'];
        if (localPostCmd && remotePostCmd && localPostCmd === remotePostCmd) {
            stEl.classList.add('hidden');
            if (onlineRole === 'host') {
                if (localPostCmd === 'rematch') {
                    const finalArena = resolveArenaId(selArena);
                    netMod().send({ type: 'START_MATCH', p1FighterId: selP1, p2FighterId: selP2, arenaId: finalArena });
                    startPlayingMatch(selP1, selP2, finalArena);
                } else if (localPostCmd === 'reselect') {
                    netMod().send({ type: 'GOTO_SELECT' });
                    showCharacterSelect('ONLINE');
                }
            }
            return;
        }

        stEl.classList.remove('hidden');
        if (localPostCmd === 'rematch' && !remotePostCmd) {
            stEl.textContent = '⏳ À espera do amigo para Desforra...';
        } else if (localPostCmd === 'reselect' && !remotePostCmd) {
            stEl.textContent = '⏳ À espera do amigo para Trocar Lutador...';
        } else if (remotePostCmd === 'rematch') {
            stEl.textContent = '⚡ O teu amigo quer desforra! Clica em 🥊 Desforra!';
        } else if (remotePostCmd === 'reselect') {
            stEl.textContent = '🔄 O teu amigo quer trocar de lutador! Clica em 🔄 Trocar Lutador!';
        }
    }

    // =========================================================================
    // UI EVENT LISTENERS
    // =========================================================================
    function bindUIEvents() {
        // Audio unlock on first gesture
        const unlockOnce = function () { audio().unlock(); };
        window.addEventListener('pointerdown', unlockOnce, { passive: true });
        window.addEventListener('touchstart', unlockOnce, { passive: true });
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', resetAllInputs);
        document.addEventListener('visibilitychange', updateHostBackgroundTimer);

        // Mute buttons
        function toggleMute() {
            audio().unlock();
            const next = !audio().isMuted();
            audio().setMuted(next);
            saveData.muted = next;
            persistSave();
            updateMuteButtons();
            audio().playSfx('uiClick');
        }
        dom['btn-menu-mute'].addEventListener('click', toggleMute);
        dom['btn-hud-mute'].addEventListener('click', toggleMute);
        dom['btn-pause-mute'].addEventListener('click', toggleMute);

        // Menu mode buttons
        dom['btn-mode-online'].addEventListener('click', function () {
            audio().playSfx('uiConfirm');
            showOnlineLobby();
        });
        dom['btn-mode-tower'].addEventListener('click', function () {
            audio().playSfx('uiConfirm');
            sessionWins = { p1: 0, p2: 0 };
            showCharacterSelect('ARCADE_TOWER');
        });
        dom['btn-mode-cpu'].addEventListener('click', function () {
            audio().playSfx('uiConfirm');
            sessionWins = { p1: 0, p2: 0 };
            showCharacterSelect('QUICK_CPU');
        });
        dom['btn-mode-local2p'].addEventListener('click', function () {
            audio().playSfx('uiConfirm');
            sessionWins = { p1: 0, p2: 0 };
            showCharacterSelect('LOCAL_2P');
        });

        // Online Lobby
        dom['btn-lobby-back'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            showMenu();
        });
        dom['btn-lobby-cancel'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            if (netMod()) netMod().disconnect();
            dom['lobby-status-box'].classList.add('hidden');
            dom['lobby-code-panel'].classList.add('hidden');
            dom['lobby-panels'].classList.remove('opacity-40', 'pointer-events-none');
        });
        document.querySelectorAll('.open-room-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                audio().playSfx('uiConfirm');
                const slug = btn.dataset.room;
                if (netMod()) netMod().joinOpenRoom(slug, createNetCallbacks());
            });
        });
        dom['btn-create-private'].addEventListener('click', function () {
            audio().playSfx('uiConfirm');
            if (netMod()) netMod().createPrivateRoom(createNetCallbacks());
        });
        dom['btn-copy-code'].addEventListener('click', function () {
            const code = dom['lobby-host-code'].textContent.trim();
            audio().playSfx('uiClick');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(code).catch(function () {});
            }
            dom['btn-copy-code'].textContent = '✅ Código Copiado!';
            setTimeout(function () { dom['btn-copy-code'].textContent = '📋 Copiar Código'; }, 1600);
        });

        // Integrated 4-digit keypad
        dom['priv-keypad'].querySelectorAll('.kp-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                audio().playSfx('uiClick');
                const k = btn.dataset.key;
                if (k === 'back') {
                    privCodeDigits = privCodeDigits.slice(0, -1);
                } else if (k === 'enter') {
                    if (privCodeDigits.length === 4 && netMod()) {
                        netMod().joinPrivateRoom(privCodeDigits, createNetCallbacks());
                    } else {
                        dom['lobby-status-box'].classList.remove('hidden');
                        dom['lobby-status-text'].textContent = '⚠️ Introduz os 4 dígitos do código primeiro!';
                    }
                    return;
                } else if (privCodeDigits.length < 4) {
                    privCodeDigits += k;
                }
                renderPrivCodeDisplay();
            });
        });

        // Character Select
        dom['btn-select-back'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            if (gameMode === 'ONLINE') {
                if (netMod()) netMod().leaveRoom();
                showOnlineLobby();
            } else {
                showMenu();
            }
        });
        dom['tab-pick-p1'].addEventListener('click', function () {
            selPickingSlot = 'p1';
            audio().playSfx('uiClick');
            refreshSelectUI();
        });
        dom['tab-pick-p2'].addEventListener('click', function () {
            selPickingSlot = 'p2';
            audio().playSfx('uiClick');
            refreshSelectUI();
        });
        dom['btn-p2-random'].addEventListener('click', function () {
            const list = cfg().FIGHTERS;
            selP2 = list[Math.floor(Math.random() * list.length)].id;
            audio().playSfx('uiClick');
            refreshSelectUI();
        });
        document.querySelectorAll('.arena-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (gameMode === 'ONLINE' && onlineRole === 'guest') return;
                selArena = btn.dataset.arena;
                audio().playSfx('uiClick');
                refreshSelectUI();
                if (gameMode === 'ONLINE') sendOnlineSelectUpdate();
            });
        });
        document.querySelectorAll('.diff-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                selDifficulty = btn.dataset.diff;
                saveData.preferredDifficulty = selDifficulty;
                persistSave();
                audio().playSfx('uiClick');
                refreshSelectUI();
            });
        });
        dom['btn-select-confirm'].addEventListener('click', function () {
            audio().playSfx('uiConfirm');
            if (gameMode === 'ARCADE_TOWER') {
                towerLadder = aiMod().buildTowerLadder(selP1);
                towerStepIdx = 0;
                showTowerLadder();
                return;
            }
            if (gameMode === 'ONLINE') {
                if (onlineRole === 'host') selP1Ready = true;
                else selP2Ready = true;
                refreshSelectUI();
                dom['select-wait-msg'].textContent = '⏳ À espera que o teu amigo clique em PRONTO...';
                dom['select-wait-msg'].classList.remove('hidden');
                sendOnlineSelectUpdate();
                checkOnlineStartMatch();
                return;
            }
            startPlayingMatch(selP1, selP2, selArena);
        });

        // Tower Ladder
        dom['btn-tower-back'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            showCharacterSelect('ARCADE_TOWER');
        });
        dom['btn-tower-fight'].addEventListener('click', function () {
            audio().playSfx('uiConfirm');
            const step = towerLadder[towerStepIdx];
            if (!step) return;
            selP2 = step.fighterId;
            selArena = step.arenaId;
            startPlayingMatch(selP1, step.fighterId, step.arenaId);
        });

        // HUD & Pause
        dom['btn-hud-pause'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            openPause();
        });
        dom['btn-close-portrait-tip'].addEventListener('click', function () {
            portraitTipDismissed = true;
            updatePortraitTip();
        });
        dom['btn-pause-resume'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            closePause();
        });
        dom['btn-pause-restart'].addEventListener('click', function () {
            audio().playSfx('uiConfirm');
            startPlayingMatch(selP1, selP2, combat ? combat.arenaId : selArena);
        });
        dom['btn-pause-reselect'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            showCharacterSelect(gameMode);
        });
        dom['btn-pause-touch'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            touchEnabled = !touchEnabled;
            updateLegendsAndTouchVisibility();
        });
        dom['btn-pause-leave'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            if (netMod()) netMod().leaveRoom();
            showOnlineLobby();
        });
        dom['btn-pause-menu'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            showMenu();
        });

        // Match Over
        dom['over-reactions'].querySelectorAll('.react-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const key = btn.dataset.reaction;
                audio().playSfx('uiClick');
                if (netMod() && netMod().isConnected()) {
                    netMod().send({ type: 'REACTION', key: key });
                }
                const map = (cfg() && cfg().REACTIONS) ? cfg().REACTIONS : {};
                dom['over-reaction-bubble'].textContent = 'Tu: ' + (map[key] || '');
                dom['over-reaction-bubble'].classList.remove('hidden');
                reactionBubbleTimer = 3.0;
            });
        });

        dom['btn-over-next-tower'].addEventListener('click', function () {
            audio().playSfx('uiConfirm');
            towerStepIdx = Math.min(towerLadder.length - 1, towerStepIdx + 1);
            showTowerLadder();
        });
        dom['btn-over-rematch'].addEventListener('click', function () {
            audio().playSfx('uiConfirm');
            if (gameMode === 'ONLINE') {
                localPostCmd = 'rematch';
                if (netMod()) netMod().send({ type: 'POST_MATCH_CMD', action: 'rematch' });
                updateOnlinePostMatchState();
            } else {
                startPlayingMatch(selP1, selP2, combat ? combat.arenaId : selArena);
            }
        });
        dom['btn-over-reselect'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            if (gameMode === 'ONLINE') {
                localPostCmd = 'reselect';
                if (netMod()) netMod().send({ type: 'POST_MATCH_CMD', action: 'reselect' });
                updateOnlinePostMatchState();
            } else {
                showCharacterSelect(gameMode);
            }
        });
        dom['btn-over-leave'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            if (netMod()) netMod().leaveRoom();
            showOnlineLobby();
        });
        dom['btn-over-menu'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            showMenu();
        });

        // Disconnect modal
        dom['btn-disc-lobby'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            showOnlineLobby();
        });
        dom['btn-disc-menu'].addEventListener('click', function () {
            audio().playSfx('uiClick');
            showMenu();
        });
    }

    // =========================================================================
    // MAIN LOOP (60 FPS)
    // =========================================================================
    function mainLoop(now) {
        window.requestAnimationFrame(mainLoop);
        const rawDt = (now - lastFrameTime) * 0.001;
        lastFrameTime = now;
        const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
        const timeSec = now * 0.001;

        // Update reaction bubble timer
        if (reactionBubbleTimer > 0) {
            reactionBubbleTimer -= dt;
            if (reactionBubbleTimer <= 0 && dom['over-reaction-bubble']) {
                dom['over-reaction-bubble'].classList.add('hidden');
            }
        }

        // Simulation step
        const isOnlinePlaying = gameMode === 'ONLINE' && (screenState === 'PLAYING' || screenState === 'PAUSED');
        const isOfflinePlaying = gameMode !== 'ONLINE' && screenState === 'PLAYING';

        if (isOfflinePlaying || (isOnlinePlaying && onlineRole === 'host')) {
            stepAuthoritativeCombat(dt);
            if (isOnlinePlaying && onlineRole === 'host') {
                hostStateAccum += dt;
                if (hostStateAccum >= 1 / 30) {
                    hostStateAccum = 0;
                    sendHostStateSnapshot();
                }
            }
            updateHud();
        } else if (isOnlinePlaying && onlineRole === 'guest') {
            sendGuestInput(dt);
            stepGuestInterpolation();
            updateHud();
        }

        // Update 3D Arena & VFX
        const aMod = arenasMod();
        if (aMod) {
            if (typeof aMod.updateArena === 'function') {
                aMod.updateArena(dt, timeSec, combat ? combat.intensity : 0.15);
            }
            if (typeof aMod.updateVfx === 'function') {
                aMod.updateVfx(dt);
            }
        }

        // Update 3D Fighter Meshes
        if (combat && (screenState === 'PLAYING' || screenState === 'PAUSED' || screenState === 'MATCH_OVER' || screenState === 'TOWER_VICTORY')) {
            updateFighterVisual(p1Visual, combat.p1, dt, timeSec);
            updateFighterVisual(p2Visual, combat.p2, dt, timeSec);
            syncProjectileVisuals(combat.projectiles, dt, timeSec);
        } else {
            // Menu / Select animated preview poses
            if (p1Visual && p1Visual.root) {
                p1Visual.root.visible = true;
                p1Visual.root.rotation.y = 0;
                if (typeof p1Visual.updateVisuals === 'function') {
                    p1Visual.updateVisuals({ x: -2.3, y: 0, anim: 'idle', animT: timeSec, facing: 1, isTransformed: false, isFrozen: false, isDizzy: false, isCharging: false }, dt, timeSec);
                }
            }
            if (p2Visual && p2Visual.root) {
                p2Visual.root.visible = true;
                p2Visual.root.rotation.y = 0;
                if (typeof p2Visual.updateVisuals === 'function') {
                    p2Visual.updateVisuals({ x: 2.3, y: 0, anim: 'idle', animT: timeSec + 0.5, facing: -1, isTransformed: false, isFrozen: false, isDizzy: false, isCharging: false }, dt, timeSec);
                }
            }
            syncProjectileVisuals([], dt, timeSec);
        }

        updateCamera(dt);
        if (renderer && scene && camera) {
            renderer.render(scene, camera);
        }
    }

    // =========================================================================
    // BOOTSTRAP
    // =========================================================================
    function init() {
        cacheDom();
        loadSave();
        audio().setMuted(!!saveData.muted);
        initThree();
        setupTouchControls();
        bindUIEvents();
        showMenu();
        lastFrameTime = performance.now();
        window.requestAnimationFrame(mainLoop);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.VK.Game = {
        getState: function () { return screenState; },
        getCombat: function () { return combat; },
        showMenu: showMenu,
        startPlayingMatch: startPlayingMatch
    };
})();
