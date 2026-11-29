/* ============================================================================
 * Vice Kombat — Tactical AI Controller & Tower Ladder (window.VK.AI)
 * SPEC 7.1 & 7.3
 * ============================================================================ */
(function () {
    'use strict';

    window.VK = window.VK || {};

    const DIFF_PROFILES = {
        easy: {
            decisionInterval: 0.42,
            blockRate: 0.15,
            superProb: 0.65,
            jumpProjProb: 0.0,
            useCharge: false,
            useSweep: false,
            useDashMid: false
        },
        medium: {
            decisionInterval: 0.24,
            blockRate: 0.35,
            superProb: 0.85,
            jumpProjProb: 0.30,
            useCharge: true,
            useSweep: true,
            useDashMid: true
        },
        hard: {
            decisionInterval: 0.14,
            blockRate: 0.50,
            superProb: 0.85,
            jumpProjProb: 0.30,
            useCharge: true,
            useSweep: true,
            useDashMid: true
        }
    };

    const LONG_SUPER_FIGHTERS = { kairo: true, zen: true, glacius: true };
    const DEFAULT_TOWER_ARENAS = ['neon_ring', 'temple', 'volcano', 'temple', 'volcano'];
    const TOWER_DIFFICULTIES = ['easy', 'easy', 'medium', 'medium', 'hard'];
    const TOWER_STEP_LABELS = [
        'Degrau 1 • Desafiante',
        'Degrau 2 • Guerreiro',
        'Degrau 3 • Elite',
        'Degrau 4 • Mestre',
        'Degrau 5 • Grande Campeão'
    ];

    function emptyInput() {
        return {
            moveX: 0,
            crouch: false,
            guard: false,
            chargeHold: false,
            jumpPressed: false,
            punchPressed: false,
            kickPressed: false,
            kiTapPressed: false,
            dashPressed: false,
            dashDir: 1,
            superPressed: false
        };
    }

    function createController(difficulty) {
        const profile = DIFF_PROFILES[difficulty] || DIFF_PROFILES.medium;

        let decisionTimer = 0.08;
        let kiCooldown = 0;
        let chargeTimer = 0;
        let guardTimer = 0;
        let guardLow = false;
        let comboRemaining = 0;
        let comboGapTimer = 0;
        let flyingKickPending = false;
        let flyingKickTimer = 0;
        let currentMoveX = 0;
        let currentCrouch = false;
        let retreatTimer = 0;

        function reset() {
            decisionTimer = 0.08;
            kiCooldown = 0;
            chargeTimer = 0;
            guardTimer = 0;
            guardLow = false;
            comboRemaining = 0;
            comboGapTimer = 0;
            flyingKickPending = false;
            flyingKickTimer = 0;
            currentMoveX = 0;
            currentCrouch = false;
            retreatTimer = 0;
        }

        function computeInput(self, opponent, projectiles, combatState, dt) {
            const inp = emptyInput();
            if (!self || !opponent) return inp;

            const stepDt = Math.max(0, Math.min(0.1, dt || 0.016));
            if (kiCooldown > 0) kiCooldown = Math.max(0, kiCooldown - stepDt);
            if (guardTimer > 0) guardTimer = Math.max(0, guardTimer - stepDt);
            if (retreatTimer > 0) retreatTimer = Math.max(0, retreatTimer - stepDt);

            // Do not act outside active combat phases (and CPU never executes Finisher per SPEC 4.4)
            if (combatState && combatState.phase !== 'FIGHTING') {
                chargeTimer = 0;
                comboRemaining = 0;
                return inp;
            }

            const dx = opponent.x - self.x;
            const dist = Math.abs(dx);
            const dirToOpp = dx >= 0 ? 1 : -1;
            inp.dashDir = dirToOpp;

            // Active ongoing flying kick follow-up
            if (flyingKickPending) {
                flyingKickTimer -= stepDt;
                inp.moveX = dirToOpp;
                if (self.y > 0.35 || flyingKickTimer <= 0) {
                    flyingKickPending = false;
                    inp.kickPressed = true;
                }
                return inp;
            }

            // Active ongoing punch combo chain
            if (comboRemaining > 0) {
                comboGapTimer -= stepDt;
                if (dist > 2.4) {
                    comboRemaining = 0;
                } else if (comboGapTimer <= 0) {
                    inp.punchPressed = true;
                    comboRemaining -= 1;
                    comboGapTimer = 0.16;
                    return inp;
                }
            }

            // Active ongoing aura charge (cancel if opponent gets close or projectile incoming)
            if (chargeTimer > 0) {
                const dangerProj = findIncomingProjectile(self, projectiles, 5.0);
                if (dangerProj || dist < 5.2 || self.ki >= 100 || self.y > 0.05) {
                    chargeTimer = 0;
                } else {
                    chargeTimer = Math.max(0, chargeTimer - stepDt);
                    inp.chargeHold = true;
                    return inp;
                }
            }

            // Active guard window
            if (guardTimer > 0) {
                inp.guard = true;
                inp.crouch = guardLow;
                return inp;
            }

            // Immediate reactive check for projectiles (Priority 1)
            const incomingProj = findIncomingProjectile(self, projectiles, 4.5);
            if (incomingProj && decisionTimer <= profile.decisionInterval * 0.6) {
                decisionTimer = profile.decisionInterval;
                const r = Math.random();
                if (r < profile.jumpProjProb && self.y === 0) {
                    inp.jumpPressed = true;
                    inp.moveX = dirToOpp;
                    currentMoveX = dirToOpp;
                    return inp;
                }
                if (r < profile.jumpProjProb + profile.blockRate) {
                    guardTimer = 0.28;
                    guardLow = false;
                    inp.guard = true;
                    return inp;
                }
            }

            decisionTimer -= stepDt;
            if (decisionTimer > 0) {
                inp.moveX = currentMoveX;
                inp.crouch = currentCrouch;
                return inp;
            }

            // Re-evaluate tactical priorities
            decisionTimer = profile.decisionInterval * (0.85 + Math.random() * 0.3);
            currentMoveX = 0;
            currentCrouch = false;

            // Priority 1: Projectile reaction
            if (incomingProj) {
                const r = Math.random();
                if (r < profile.jumpProjProb && self.y === 0) {
                    inp.jumpPressed = true;
                    inp.moveX = dirToOpp;
                    currentMoveX = dirToOpp;
                    return inp;
                }
                if (r < profile.jumpProjProb + profile.blockRate) {
                    guardTimer = 0.30;
                    guardLow = false;
                    inp.guard = true;
                    return inp;
                }
            }

            // Priority 2: Frozen opponent — punish immediately for +25% shatter bonus
            if (opponent.isFrozen) {
                if (dist <= 2.3) {
                    if (Math.random() < 0.55) {
                        inp.kickPressed = true;
                    } else {
                        inp.punchPressed = true;
                        comboRemaining = 2;
                        comboGapTimer = 0.16;
                    }
                    return inp;
                }
                if (dist > 3.2 && self.dashCooldown <= 0 && self.y === 0) {
                    inp.dashPressed = true;
                    inp.dashDir = dirToOpp;
                    inp.moveX = dirToOpp;
                    currentMoveX = dirToOpp;
                    return inp;
                }
                currentMoveX = dirToOpp;
                inp.moveX = dirToOpp;
                return inp;
            }

            // Priority 3: Super Power at 100 Ki
            if (self.ki >= 100) {
                const maxSuperRange = LONG_SUPER_FIGHTERS[self.fighterId] ? 12.0 : 8.5;
                if (dist <= maxSuperRange && opponent.y < 2.2) {
                    if (Math.random() < profile.superProb) {
                        inp.superPressed = true;
                        return inp;
                    }
                }
            }

            // Priority 4: Long range (d > 7.5 u)
            if (dist > 7.5) {
                if (self.ki < 80 && profile.useCharge && self.y === 0 && Math.random() < 0.58) {
                    chargeTimer = 0.65;
                    inp.chargeHold = true;
                    return inp;
                }
                if (self.ki >= 20 && kiCooldown <= 0 && Math.random() < 0.35) {
                    inp.kiTapPressed = true;
                    kiCooldown = 2.2;
                    return inp;
                }
                if (self.dashCooldown <= 0 && self.y === 0 && Math.random() < 0.45) {
                    inp.dashPressed = true;
                    inp.dashDir = dirToOpp;
                    inp.moveX = dirToOpp;
                    currentMoveX = dirToOpp;
                    return inp;
                }
                currentMoveX = dirToOpp;
                inp.moveX = dirToOpp;
                return inp;
            }

            // Priority 5: Close range (d <= 2.35 u)
            if (dist <= 2.35) {
                if (opponent.isAttacking && Math.random() < profile.blockRate) {
                    guardTimer = 0.26;
                    guardLow = !!opponent.isLowAttack;
                    inp.guard = true;
                    inp.crouch = guardLow;
                    return inp;
                }
                const roll = Math.random();
                if (roll < 0.45) {
                    inp.punchPressed = true;
                    comboRemaining = difficulty === 'easy' ? 1 : 2;
                    comboGapTimer = 0.16;
                    return inp;
                }
                if (roll < 0.70) {
                    inp.kickPressed = true;
                    return inp;
                }
                if (roll < 0.85 && profile.useSweep && self.y === 0) {
                    currentCrouch = true;
                    inp.crouch = true;
                    inp.kickPressed = true;
                    return inp;
                }
                // Jump or retreat
                if (Math.random() < 0.5 && self.y === 0) {
                    inp.jumpPressed = true;
                    currentMoveX = -dirToOpp;
                    inp.moveX = -dirToOpp;
                } else {
                    retreatTimer = 0.28;
                    currentMoveX = -dirToOpp;
                    inp.moveX = -dirToOpp;
                }
                return inp;
            }

            // Priority 6: Mid range (2.35 < d <= 7.5 u)
            if (retreatTimer > 0) {
                currentMoveX = -dirToOpp;
                inp.moveX = -dirToOpp;
                return inp;
            }

            const midRoll = Math.random();
            if (profile.useDashMid && self.dashCooldown <= 0 && self.y === 0 && midRoll < 0.20) {
                inp.dashPressed = true;
                inp.dashDir = dirToOpp;
                inp.moveX = dirToOpp;
                currentMoveX = dirToOpp;
                return inp;
            }
            if (midRoll < 0.35 && self.y === 0 && dist < 5.5) {
                inp.jumpPressed = true;
                inp.moveX = dirToOpp;
                currentMoveX = dirToOpp;
                flyingKickPending = true;
                flyingKickTimer = 0.18;
                return inp;
            }
            if (self.ki >= 20 && kiCooldown <= 0 && dist > 4.5 && midRoll < 0.48) {
                inp.kiTapPressed = true;
                kiCooldown = 2.2;
                return inp;
            }

            currentMoveX = dirToOpp;
            inp.moveX = dirToOpp;
            return inp;
        }

        return {
            difficulty: difficulty,
            computeInput: computeInput,
            reset: reset
        };
    }

    function findIncomingProjectile(self, projectiles, maxDist) {
        if (!Array.isArray(projectiles) || projectiles.length === 0) return null;
        for (let i = 0; i < projectiles.length; i++) {
            const p = projectiles[i];
            if (!p || p.owner === self.slot) continue;
            const dx = self.x - p.x;
            const dist = Math.abs(dx);
            if (dist < maxDist) {
                // Moving toward self
                if ((dx > 0 && p.vx > 0) || (dx < 0 && p.vx < 0)) {
                    return p;
                }
            }
        }
        return null;
    }

    function buildTowerLadder(playerFighterId) {
        const cfg = window.VK.Config || {};
        const allIds = Array.isArray(cfg.FIGHTERS)
            ? cfg.FIGHTERS.map(function (f) { return f.id; })
            : ['kairo', 'vex', 'pyro', 'zen', 'glacius', 'brok'];

        const bossId = playerFighterId === 'brok' ? 'kairo' : 'brok';
        const others = allIds.filter(function (id) {
            return id !== playerFighterId && id !== bossId;
        });

        // Deterministic but varied order for the first 4 rungs, ending with bossId
        const ordered = others.slice(0, 4);
        ordered.push(bossId);

        const arenas = Array.isArray(cfg.TOWER_ARENAS) && cfg.TOWER_ARENAS.length >= 5
            ? cfg.TOWER_ARENAS
            : DEFAULT_TOWER_ARENAS;

        return ordered.map(function (fighterId, idx) {
            return {
                step: idx + 1,
                fighterId: fighterId,
                arenaId: arenas[idx] || 'temple',
                difficulty: TOWER_DIFFICULTIES[idx] || 'medium',
                isBoss: idx === 4,
                label: TOWER_STEP_LABELS[idx] || ('Degrau ' + (idx + 1))
            };
        });
    }

    window.VK.AI = {
        createController: createController,
        buildTowerLadder: buildTowerLadder
    };
})();
