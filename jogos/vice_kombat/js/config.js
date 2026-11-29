(function () {
  'use strict';

  window.VK = window.VK || {};

  var FIGHTERS = [
    {
      id: 'kairo',
      name: 'Kairo',
      title: 'Guerreiro Solar',
      scale: 1.00,
      walkSpeed: 6.8,
      hairStyle: 'spiky_open',
      hairBaseHex: '#111827',
      hairTransformedHex: '#facc15',
      auraHex: '#fde047',
      kiColor: '#facc15',
      accentHex: '#f97316',
      cardGradient: 'from-blue-600 via-indigo-700 to-amber-500',
      palette: {
        skin: '#f4c29f',
        primary: '#1d4ed8',
        secondary: '#f97316',
        accent: '#f97316',
        pants: '#1d4ed8',
        boots: '#1e3a8a',
        gloves: '#1e3a8a',
        hair: '#111827',
        hairTransformed: '#facc15',
        aura: '#fde047',
        eyeBase: '#111827',
        eyeTransformed: '#38bdf8'
      },
      altPalette: {
        skin: '#f4c29f',
        primary: '#dc2626',
        secondary: '#0f172a',
        accent: '#38bdf8',
        pants: '#dc2626',
        boots: '#0f172a',
        gloves: '#0f172a',
        hair: '#111827',
        hairTransformed: '#facc15',
        aura: '#fde047',
        eyeBase: '#111827',
        eyeTransformed: '#38bdf8'
      },
      special: {
        id: 'solar_kame',
        name: 'Canhão Solar Kame',
        description: 'Feixe solar contínuo de longo alcance (dá para saltar por cima!).',
        chargeTime: 0.28,
        duration: 0.55,
        range: 24,
        centerY: 1.15,
        minY: 0.60,
        maxY: 1.70,
        ticks: 4,
        tickInterval: 0.12,
        tickDamage: 7,
        blockTickDamage: 2,
        color: '#38bdf8',
        coreColor: '#fef08a'
      },
      finisher: {
        name: 'Super Canhão Solar!',
        color: '#38bdf8',
        coreColor: '#fef08a'
      }
    },
    {
      id: 'vex',
      name: 'Vex',
      title: 'Príncipe Cósmico',
      scale: 0.98,
      walkSpeed: 7.1,
      hairStyle: 'spiky_tall',
      hairBaseHex: '#1e3a8a',
      hairTransformedHex: '#22d3ee',
      auraHex: '#38bdf8',
      kiColor: '#a855f7',
      accentHex: '#a855f7',
      cardGradient: 'from-indigo-700 via-purple-700 to-cyan-500',
      palette: {
        skin: '#f2c09d',
        primary: '#f8fafc',
        secondary: '#eab308',
        accent: '#eab308',
        pants: '#1e293b',
        boots: '#f8fafc',
        gloves: '#f8fafc',
        hair: '#1e3a8a',
        hairTransformed: '#22d3ee',
        aura: '#38bdf8',
        eyeBase: '#1e3a8a',
        eyeTransformed: '#22d3ee'
      },
      altPalette: {
        skin: '#f2c09d',
        primary: '#1e1b4b',
        secondary: '#c084fc',
        accent: '#c084fc',
        pants: '#0f172a',
        boots: '#c084fc',
        gloves: '#c084fc',
        hair: '#1e3a8a',
        hairTransformed: '#22d3ee',
        aura: '#38bdf8',
        eyeBase: '#1e3a8a',
        eyeTransformed: '#22d3ee'
      },
      special: {
        id: 'galactic_storm',
        name: 'Tempestade Galáctica',
        description: 'Eleva-se no ar e dispara 6 esferas cósmicas descendentes.',
        riseTime: 0.22,
        hoverY: 2.6,
        hoverDuration: 0.60,
        orbCount: 6,
        orbInterval: 0.08,
        orbSpeed: 16,
        orbRadius: 0.38,
        orbDamage: 5,
        minAngleDeg: -25,
        maxAngleDeg: -55,
        color: '#a855f7',
        coreColor: '#e9d5ff'
      },
      finisher: {
        name: 'Explosão Galáctica Final!',
        color: '#a855f7',
        coreColor: '#38bdf8'
      }
    },
    {
      id: 'pyro',
      name: 'Pyro',
      title: 'Punho Vulcânico',
      scale: 1.02,
      walkSpeed: 7.0,
      hairStyle: 'spiky_wild_back',
      hairBaseHex: '#7f1d1d',
      hairTransformedHex: '#ff4500',
      auraHex: '#fb923c',
      kiColor: '#f97316',
      accentHex: '#ef4444',
      cardGradient: 'from-red-700 via-orange-600 to-amber-400',
      palette: {
        skin: '#ebb48d',
        primary: '#18181b',
        secondary: '#f59e0b',
        accent: '#f97316',
        pants: '#b91c1c',
        boots: '#18181b',
        gloves: '#f97316',
        hair: '#7f1d1d',
        hairTransformed: '#ff4500',
        aura: '#fb923c',
        eyeBase: '#7f1d1d',
        eyeTransformed: '#fbbf24'
      },
      altPalette: {
        skin: '#ebb48d',
        primary: '#f8fafc',
        secondary: '#ef4444',
        accent: '#facc15',
        pants: '#312e81',
        boots: '#18181b',
        gloves: '#facc15',
        hair: '#7f1d1d',
        hairTransformed: '#ff4500',
        aura: '#fb923c',
        eyeBase: '#7f1d1d',
        eyeTransformed: '#fbbf24'
      },
      special: {
        id: 'meteor_impact',
        name: 'Impacto Meteoro',
        description: 'Teletransporta-se para trás do rival com um gancho vulcânico explosivo.',
        vanishTime: 0.14,
        offsetX: 1.4,
        minDistCheck: 1.0,
        clampLimit: 10.8,
        activeTime: 0.16,
        range: 2.2,
        damage: 29,
        launchVx: 6.5,
        launchVy: 11.5,
        color: '#ff4500',
        coreColor: '#fef08a'
      },
      finisher: {
        name: 'Meteoro Vulcânico Supremo!',
        color: '#ff4500',
        coreColor: '#fde047'
      }
    },
    {
      id: 'zen',
      name: 'Zen',
      title: 'Mestre Relâmpago',
      scale: 1.00,
      walkSpeed: 7.2,
      hairStyle: 'spiky_sharp',
      hairBaseHex: '#94a3b8',
      hairTransformedHex: '#ffffff',
      auraHex: '#22d3ee',
      kiColor: '#22d3ee',
      accentHex: '#06b6d4',
      cardGradient: 'from-slate-800 via-cyan-600 to-sky-300',
      palette: {
        skin: '#f3c6a5',
        primary: '#0f172a',
        secondary: '#06b6d4',
        accent: '#06b6d4',
        pants: '#0f172a',
        boots: '#1e293b',
        gloves: '#06b6d4',
        hair: '#94a3b8',
        hairTransformed: '#ffffff',
        aura: '#22d3ee',
        eyeBase: '#0284c7',
        eyeTransformed: '#ffffff'
      },
      altPalette: {
        skin: '#f3c6a5',
        primary: '#3b0764',
        secondary: '#34d399',
        accent: '#34d399',
        pants: '#3b0764',
        boots: '#1e1b4b',
        gloves: '#34d399',
        hair: '#94a3b8',
        hairTransformed: '#ffffff',
        aura: '#22d3ee',
        eyeBase: '#059669',
        eyeTransformed: '#ffffff'
      },
      special: {
        id: 'double_thunder_disc',
        name: 'Duplo Disco Trovão',
        description: 'Dispara 2 discos elétricos rotativos (1 baixo e 1 alto).',
        discCount: 2,
        discInterval: 0.18,
        speed: 21,
        radius: 0.50,
        maxRange: 24,
        maxAbsX: 13,
        lowY: 0.85,
        highY: 1.85,
        damage: 14,
        color: '#22d3ee',
        coreColor: '#ffffff'
      },
      finisher: {
        name: 'Tempestade Relâmpago!',
        color: '#22d3ee',
        coreColor: '#ffffff'
      }
    },
    {
      id: 'glacius',
      name: 'Glacius',
      title: 'Ninja Zero Absoluto',
      scale: 1.01,
      walkSpeed: 6.7,
      hairStyle: 'spiky_crystal',
      hairBaseHex: '#0369a1',
      hairTransformedHex: '#67e8f9',
      auraHex: '#38bdf8',
      kiColor: '#38bdf8',
      accentHex: '#0284c7',
      cardGradient: 'from-sky-700 via-blue-800 to-cyan-300',
      palette: {
        skin: '#e8c4b0',
        primary: '#0284c7',
        secondary: '#0f172a',
        accent: '#67e8f9',
        pants: '#0f172a',
        boots: '#0369a1',
        gloves: '#0284c7',
        mask: '#0284c7',
        crystal: '#67e8f9',
        hair: '#0369a1',
        hairTransformed: '#67e8f9',
        aura: '#38bdf8',
        eyeBase: '#38bdf8',
        eyeTransformed: '#e0f2fe'
      },
      altPalette: {
        skin: '#e8c4b0',
        primary: '#4338ca',
        secondary: '#090d16',
        accent: '#a5b4fc',
        pants: '#090d16',
        boots: '#312e81',
        gloves: '#4338ca',
        mask: '#e0f2fe',
        crystal: '#a5b4fc',
        hair: '#0369a1',
        hairTransformed: '#67e8f9',
        aura: '#38bdf8',
        eyeBase: '#818cf8',
        eyeTransformed: '#e0f2fe'
      },
      special: {
        id: 'absolute_zero',
        name: 'Zero Absoluto',
        description: 'Onda criogénica que anula Ki e congela o adversário por 1.8s!',
        speed: 18,
        radius: 0.55,
        centerY: 1.05,
        range: 14,
        damage: 16,
        freezeDuration: 1.8,
        color: '#38bdf8',
        coreColor: '#e0f2fe'
      },
      finisher: {
        name: 'Super Nova Glacial!',
        color: '#67e8f9',
        coreColor: '#ffffff'
      }
    },
    {
      id: 'brok',
      name: 'Brok',
      title: 'Titã Esmeralda',
      scale: 1.14,
      walkSpeed: 6.1,
      hairStyle: 'spiky_titan',
      hairBaseHex: '#0f172a',
      hairTransformedHex: '#4ade80',
      auraHex: '#22c55e',
      kiColor: '#4ade80',
      accentHex: '#22c55e',
      cardGradient: 'from-emerald-700 via-green-600 to-purple-800',
      palette: {
        skin: '#e9b592',
        primary: '#e9b592',
        secondary: '#fbbf24',
        accent: '#9333ea',
        pants: '#f1f5f9',
        boots: '#1e293b',
        gloves: '#fbbf24',
        collar: '#fbbf24',
        hair: '#0f172a',
        hairTransformed: '#4ade80',
        aura: '#22c55e',
        eyeBase: '#14532d',
        eyeTransformed: '#bbf7d0'
      },
      altPalette: {
        skin: '#e9b592',
        primary: '#e9b592',
        secondary: '#38bdf8',
        accent: '#ef4444',
        pants: '#1e293b',
        boots: '#0f172a',
        gloves: '#38bdf8',
        collar: '#38bdf8',
        hair: '#0f172a',
        hairTransformed: '#4ade80',
        aura: '#22c55e',
        eyeBase: '#14532d',
        eyeTransformed: '#bbf7d0'
      },
      special: {
        id: 'omega_collision',
        name: 'Colisão Omega',
        description: 'Esfera esmeralda imparável que destrói Ki e explode no impacto.',
        radius: 1.5,
        centerY: 1.15,
        speed: 15,
        maxDuration: 0.65,
        damage: 30,
        launchVx: 8.5,
        launchVy: 7.5,
        color: '#22c55e',
        coreColor: '#bbf7d0'
      },
      finisher: {
        name: 'Impacto Titã Esmeralda!',
        color: '#22c55e',
        coreColor: '#bbf7d0'
      }
    }
  ];

  var FIGHTER_MAP = {};
  for (var i = 0; i < FIGHTERS.length; i++) {
    FIGHTER_MAP[FIGHTERS[i].id] = FIGHTERS[i];
  }

  var ARENAS = [
    {
      id: 'temple',
      name: 'Templo Celeste',
      emoji: '🏛️',
      description: 'Plataforma de mármore acima das nuvens ao pôr do sol.',
      accentHex: '#f59e0b'
    },
    {
      id: 'volcano',
      name: 'Planeta Vulcão',
      emoji: '🌋',
      description: 'Rocha basáltica sobre lava ardente e relâmpagos.',
      accentHex: '#ea580c'
    },
    {
      id: 'neon_ring',
      name: 'Torneio Néon',
      emoji: '🏟️',
      description: 'Ringue futurista com holofotes e público vibrante.',
      accentHex: '#22d3ee'
    }
  ];

  var ARENA_MAP = {};
  for (var a = 0; a < ARENAS.length; a++) {
    ARENA_MAP[ARENAS[a].id] = ARENAS[a];
  }

  var TOWER_ARENAS = ['neon_ring', 'temple', 'volcano', 'temple', 'volcano'];

  var OPEN_ROOMS = [
    { slug: 'kame', name: 'Sala Kame', emoji: '🔵', color: '#3b82f6', badgeClass: 'from-blue-600 to-cyan-500' },
    { slug: 'meteoro', name: 'Sala Meteoro', emoji: '🔴', color: '#ef4444', badgeClass: 'from-red-600 to-orange-500' },
    { slug: 'relampago', name: 'Sala Relâmpago', emoji: '⚡', color: '#eab308', badgeClass: 'from-amber-500 to-yellow-400' },
    { slug: 'galaxia', name: 'Sala Galáxia', emoji: '🟣', color: '#a855f7', badgeClass: 'from-purple-600 to-fuchsia-500' }
  ];

  var COMBAT = {
    stageMinX: -11.5,
    stageMaxX: 11.5,
    groundY: 0,
    startX: 4.5,

    gravity: -32,
    jumpVy: 12.8,
    doubleJumpVy: 11.2,

    dashSpeed: 16.5,
    dashDuration: 0.20,
    dashCooldown: 0.55,
    dashKiInvuln: 0.12,
    doubleTapWindow: 0.24,

    inputBufferMs: 140,
    inputBufferSec: 0.14,

    hurtboxStanding: { width: 1.05, height: 2.15 },
    hurtboxCrouch: { width: 1.10, height: 1.25 },
    pushboxRadius: 0.62,
    jumpPassHeight: 1.35,

    maxHp: 100,
    maxKi: 100,
    startKi: 25,
    comebackKiRatio: 0.5,
    transformDamageMult: 1.10,
    transformSpeedMult: 1.10,

    kiOrbCost: 20,
    kiOrbSpeed: 15,
    kiOrbY: 1.15,
    kiOrbRadius: 0.38,
    kiOrbDamage: 9,
    kiOrbStartup: 0.12,
    kiOrbRecovery: 0.18,
    kiOrbHitstun: 0.24,
    kiOrbBlockstun: 0.16,

    chargeHoldThreshold: 0.22,
    chargeKiPerSec: 34,

    blockDamageMult: 0.2,
    blockKiGain: 4,

    wakeUpInvuln: 0.35,

    freezeDuration: 1.8,
    freezeBreakDamageMult: 1.25,
    freezeImmunityDuration: 4.0,

    roundDuration: 60,
    roundIntroDuration: 1.6,
    roundAnnounceSplit: 0.9,
    suddenDeathDuration: 15,
    roundsToWin: 2,

    dizzyDuration: 4.5,
    finisherDuration: 2.6,
    finisherAutoDashRange: 3.2,
    finisherTargetDist: 2.6,
    finisherAutoDashTime: 0.25,

    superFlashDuration: 0.32,
    superCost: 100,
    superHitstun: 0.45,
    superKnockdown: 0.55,
    superBlockstun: 0.26,

    comboChainWindow: 0.42,

    moves: {
      punch1: {
        name: 'Soco 1',
        startup: 0.07,
        active: 0.10,
        recovery: 0.14,
        range: 1.75,
        hitY: 1.35,
        hitHeight: 0.65,
        damage: 6,
        hitstun: 0.24,
        blockstun: 0.16,
        kiGain: 8,
        knockback: 2.0,
        lowHit: false,
        knockdown: false,
        heavy: false
      },
      punch2: {
        name: 'Soco 2',
        startup: 0.08,
        active: 0.11,
        recovery: 0.16,
        range: 1.85,
        hitY: 1.35,
        hitHeight: 0.65,
        damage: 7,
        hitstun: 0.26,
        blockstun: 0.18,
        kiGain: 9,
        knockback: 2.6,
        lowHit: false,
        knockdown: false,
        heavy: false
      },
      punch3: {
        name: 'Soco 3',
        startup: 0.10,
        active: 0.12,
        recovery: 0.24,
        range: 2.00,
        hitY: 1.40,
        hitHeight: 0.72,
        damage: 10,
        hitstun: 0.34,
        blockstun: 0.22,
        kiGain: 12,
        knockback: 4.8,
        lowHit: false,
        knockdown: false,
        heavy: true
      },
      lowPunch: {
        name: 'Soco Baixo',
        startup: 0.06,
        active: 0.09,
        recovery: 0.12,
        range: 1.65,
        hitY: 0.75,
        hitHeight: 0.55,
        damage: 5,
        hitstun: 0.20,
        blockstun: 0.14,
        kiGain: 6,
        knockback: 1.8,
        lowHit: false,
        knockdown: false,
        heavy: false
      },
      airPunch: {
        name: 'Soco Aéreo',
        startup: 0.07,
        active: 0.16,
        recovery: 0.12,
        range: 1.80,
        hitY: 1.10,
        hitHeight: 0.70,
        damage: 8,
        hitstun: 0.26,
        blockstun: 0.16,
        kiGain: 8,
        knockback: 2.8,
        lowHit: false,
        knockdown: false,
        heavy: false
      },
      kick: {
        name: 'Pontapé Circular',
        startup: 0.12,
        active: 0.14,
        recovery: 0.24,
        range: 2.35,
        hitY: 1.20,
        hitHeight: 0.72,
        damage: 12,
        hitstun: 0.36,
        blockstun: 0.24,
        kiGain: 12,
        knockback: 6.2,
        lowHit: false,
        knockdown: false,
        heavy: true
      },
      lowKick: {
        name: 'Rasteira',
        startup: 0.11,
        active: 0.14,
        recovery: 0.26,
        range: 2.45,
        hitY: 0.35,
        hitHeight: 0.55,
        damage: 10,
        hitstun: 0.45,
        blockstun: 0.22,
        kiGain: 10,
        knockback: 4.0,
        lowHit: true,
        knockdown: true,
        knockdownTime: 0.45,
        heavy: true
      },
      airKick: {
        name: 'Pontapé Voador',
        startup: 0.08,
        active: 0.22,
        recovery: 0.14,
        range: 2.10,
        hitY: 0.85,
        hitHeight: 0.70,
        damage: 11,
        hitstun: 0.32,
        blockstun: 0.20,
        kiGain: 10,
        knockback: 5.2,
        diveVx: 9.5,
        diveVy: -4.5,
        lowHit: false,
        knockdown: false,
        heavy: true
      }
    }
  };

  var REACTIONS = {
    gg: '🔥 Boa luta!',
    wow: '⚡ Que poder!',
    rematch: '🥊 Desforra!'
  };

  var SAVE_KEY = 'vk_vice_kombat_save_v1';
  var DEFAULT_SAVE = {
    muted: false,
    preferredDifficulty: 'medium',
    lastFighterId: 'kairo',
    towerChampions: {},
    totalWins: 0
  };

  window.VK.Config = {
    FIGHTERS: FIGHTERS,
    FIGHTER_MAP: FIGHTER_MAP,
    ARENAS: ARENAS,
    ARENA_MAP: ARENA_MAP,
    TOWER_ARENAS: TOWER_ARENAS,
    OPEN_ROOMS: OPEN_ROOMS,
    COMBAT: COMBAT,
    REACTIONS: REACTIONS,
    SAVE_KEY: SAVE_KEY,
    DEFAULT_SAVE: DEFAULT_SAVE,
    getFighter: function (id) {
      return FIGHTER_MAP[id] || FIGHTERS[0];
    },
    getArena: function (id) {
      return ARENA_MAP[id] || ARENAS[0];
    },
    isValidFighterId: function (id) {
      return typeof id === 'string' && Object.prototype.hasOwnProperty.call(FIGHTER_MAP, id);
    },
    isValidArenaId: function (id) {
      return typeof id === 'string' && Object.prototype.hasOwnProperty.call(ARENA_MAP, id);
    },
    isValidReaction: function (key) {
      return typeof key === 'string' && Object.prototype.hasOwnProperty.call(REACTIONS, key);
    }
  };
})();
