(function () {
  'use strict';

  window.VK = window.VK || {};

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createFaceTexture(skinHex, eyeHex, browHex, isTransformed, hasMask, maskHex) {
    var canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = skinHex;
    ctx.fillRect(0, 0, 128, 128);

    // Subtle cheek shading
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, 74, 128, 54);

    // Anime eyes (centered around u = 0.5 -> x = 64)
    var eyeY = 60;
    var eyeW = 11;
    var eyeH = 7;

    // Eye whites
    ctx.fillStyle = isTransformed ? '#ffffff' : '#f8fafc';
    ctx.fillRect(46, eyeY - 3, eyeW, eyeH);
    ctx.fillRect(71, eyeY - 3, eyeW, eyeH);

    // Irises
    ctx.fillStyle = eyeHex;
    ctx.fillRect(50, eyeY - 2, 6, 6);
    ctx.fillRect(72, eyeY - 2, 6, 6);

    // Pupils & highlight
    if (!isTransformed) {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(52, eyeY, 3, 3);
      ctx.fillRect(74, eyeY, 3, 3);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(51, eyeY - 2, 2, 2);
    ctx.fillRect(73, eyeY - 2, 2, 2);

    // Upper lash outline
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(45, eyeY - 4, eyeW + 2, 2);
    ctx.fillRect(70, eyeY - 4, eyeW + 2, 2);

    // Determined angled anime eyebrows
    ctx.strokeStyle = browHex;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(44, eyeY - 10);
    ctx.lineTo(59, eyeY - 6);
    ctx.moveTo(84, eyeY - 10);
    ctx.lineTo(69, eyeY - 6);
    ctx.stroke();

    // Nose hint
    ctx.strokeStyle = 'rgba(15,23,42,0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(64, 67);
    ctx.lineTo(62, 73);
    ctx.lineTo(65, 74);
    ctx.stroke();

    // Mouth (determined smirk)
    ctx.strokeStyle = '#3f1d1d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(56, 82);
    ctx.quadraticCurveTo(64, 80, 72, 83);
    ctx.stroke();

    // Ninja mask for Glacius
    if (hasMask) {
      ctx.fillStyle = maskHex || '#0284c7';
      ctx.fillRect(0, 69, 128, 59);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, 69, 128, 3);
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createHairSpikes(hairStyle, hairMat) {
    var group = new THREE.Group();
    var specs = [];

    if (hairStyle === 'spiky_open') {
      // Kairo: Goku-style sweeping open multi-directional spikes (12 cones)
      specs = [
        [0.00, 0.24, -0.02, 0.13, 0.44, -0.15, 0.00, 0.00],
        [0.14, 0.20, -0.04, 0.12, 0.46, -0.20, 0.00, -0.65],
        [-0.14, 0.20, -0.04, 0.12, 0.46, -0.20, 0.00, 0.65],
        [0.22, 0.10, -0.05, 0.11, 0.42, -0.15, 0.00, -1.15],
        [-0.22, 0.10, -0.05, 0.11, 0.42, -0.15, 0.00, 1.15],
        [0.19, -0.02, -0.08, 0.10, 0.36, -0.25, 0.00, -1.45],
        [-0.19, -0.02, -0.08, 0.10, 0.36, -0.25, 0.00, 1.45],
        [0.00, 0.14, -0.18, 0.13, 0.44, -0.95, 0.00, 0.00],
        [0.12, 0.06, -0.18, 0.11, 0.38, -1.05, 0.00, -0.45],
        [-0.12, 0.06, -0.18, 0.11, 0.38, -1.05, 0.00, 0.45],
        [0.07, 0.16, 0.14, 0.07, 0.28, 0.95, 0.00, -0.35],
        [-0.08, 0.16, 0.14, 0.07, 0.26, 0.90, 0.00, 0.40]
      ];
    } else if (hairStyle === 'spiky_tall') {
      // Vex: Vegeta-style tall upward flame crown (11 cones)
      specs = [
        [0.00, 0.32, -0.02, 0.14, 0.52, -0.05, 0.00, 0.00],
        [0.10, 0.28, -0.03, 0.11, 0.48, -0.08, 0.00, -0.26],
        [-0.10, 0.28, -0.03, 0.11, 0.48, -0.08, 0.00, 0.26],
        [0.17, 0.22, -0.05, 0.10, 0.42, -0.10, 0.00, -0.48],
        [-0.17, 0.22, -0.05, 0.10, 0.42, -0.10, 0.00, 0.48],
        [0.00, 0.24, -0.14, 0.12, 0.46, -0.45, 0.00, 0.00],
        [0.11, 0.18, -0.15, 0.10, 0.40, -0.55, 0.00, -0.32],
        [-0.11, 0.18, -0.15, 0.10, 0.40, -0.55, 0.00, 0.32],
        [0.00, 0.12, -0.20, 0.11, 0.36, -0.85, 0.00, 0.00],
        [0.13, 0.14, 0.08, 0.08, 0.30, 0.30, 0.00, -0.38],
        [-0.13, 0.14, 0.08, 0.08, 0.30, 0.30, 0.00, 0.38]
      ];
    } else if (hairStyle === 'spiky_wild_back') {
      // Pyro: wild fiery swept-back mane (13 cones)
      specs = [
        [0.00, 0.22, -0.08, 0.13, 0.48, -0.65, 0.00, 0.00],
        [0.12, 0.20, -0.08, 0.11, 0.46, -0.70, 0.00, -0.38],
        [-0.12, 0.20, -0.08, 0.11, 0.46, -0.70, 0.00, 0.38],
        [0.00, 0.12, -0.18, 0.13, 0.50, -1.10, 0.00, 0.00],
        [0.15, 0.10, -0.16, 0.11, 0.46, -1.05, 0.00, -0.52],
        [-0.15, 0.10, -0.16, 0.11, 0.46, -1.05, 0.00, 0.52],
        [0.00, 0.00, -0.22, 0.12, 0.44, -1.35, 0.00, 0.00],
        [0.14, -0.02, -0.20, 0.10, 0.40, -1.30, 0.00, -0.45],
        [-0.14, -0.02, -0.20, 0.10, 0.40, -1.30, 0.00, 0.45],
        [0.20, 0.12, -0.02, 0.09, 0.36, -0.50, 0.00, -0.95],
        [-0.20, 0.12, -0.02, 0.09, 0.36, -0.50, 0.00, 0.95],
        [0.06, 0.18, 0.12, 0.07, 0.30, 0.60, 0.00, -0.25],
        [-0.06, 0.18, 0.12, 0.07, 0.30, 0.60, 0.00, 0.25]
      ];
    } else if (hairStyle === 'spiky_sharp') {
      // Zen: sleek sharp lightning-bolt spikes (10 cones)
      specs = [
        [0.00, 0.26, -0.04, 0.10, 0.46, -0.35, 0.00, 0.00],
        [0.13, 0.22, -0.04, 0.09, 0.42, -0.30, 0.00, -0.55],
        [-0.13, 0.22, -0.04, 0.09, 0.42, -0.30, 0.00, 0.55],
        [0.20, 0.12, -0.08, 0.08, 0.38, -0.45, 0.00, -1.00],
        [-0.20, 0.12, -0.08, 0.08, 0.38, -0.45, 0.00, 1.00],
        [0.00, 0.14, -0.18, 0.10, 0.42, -0.95, 0.00, 0.00],
        [0.12, 0.06, -0.18, 0.09, 0.36, -1.10, 0.00, -0.40],
        [-0.12, 0.06, -0.18, 0.09, 0.36, -1.10, 0.00, 0.40],
        [0.09, 0.14, 0.15, 0.06, 0.28, 1.15, 0.00, -0.30],
        [-0.09, 0.14, 0.15, 0.06, 0.28, 1.15, 0.00, 0.30]
      ];
    } else if (hairStyle === 'spiky_crystal') {
      // Glacius: faceted crystalline ice spikes (11 cones)
      specs = [
        [0.00, 0.28, -0.02, 0.11, 0.48, -0.20, 0.00, 0.00],
        [0.13, 0.22, -0.05, 0.10, 0.44, -0.30, 0.00, -0.52],
        [-0.13, 0.22, -0.05, 0.10, 0.44, -0.30, 0.00, 0.52],
        [0.20, 0.10, -0.08, 0.09, 0.36, -0.40, 0.00, -1.05],
        [-0.20, 0.10, -0.08, 0.09, 0.36, -0.40, 0.00, 1.05],
        [0.00, 0.16, -0.17, 0.11, 0.42, -0.85, 0.00, 0.00],
        [0.11, 0.08, -0.18, 0.09, 0.38, -1.00, 0.00, -0.35],
        [-0.11, 0.08, -0.18, 0.09, 0.38, -1.00, 0.00, 0.35],
        [0.00, 0.02, -0.20, 0.10, 0.34, -1.25, 0.00, 0.00],
        [0.08, 0.18, 0.12, 0.07, 0.28, 0.70, 0.00, -0.25],
        [-0.08, 0.18, 0.12, 0.07, 0.28, 0.70, 0.00, 0.25]
      ];
    } else {
      // Brok: spiky_titan massive sweeping spikes (14 cones)
      specs = [
        [0.00, 0.28, -0.02, 0.15, 0.52, -0.20, 0.00, 0.00],
        [0.14, 0.24, -0.04, 0.13, 0.50, -0.25, 0.00, -0.50],
        [-0.14, 0.24, -0.04, 0.13, 0.50, -0.25, 0.00, 0.50],
        [0.24, 0.14, -0.06, 0.12, 0.46, -0.30, 0.00, -0.95],
        [-0.24, 0.14, -0.06, 0.12, 0.46, -0.30, 0.00, 0.95],
        [0.22, 0.00, -0.10, 0.11, 0.42, -0.45, 0.00, -1.35],
        [-0.22, 0.00, -0.10, 0.11, 0.42, -0.45, 0.00, 1.35],
        [0.00, 0.16, -0.18, 0.14, 0.50, -0.88, 0.00, 0.00],
        [0.13, 0.10, -0.18, 0.12, 0.46, -0.98, 0.00, -0.42],
        [-0.13, 0.10, -0.18, 0.12, 0.46, -0.98, 0.00, 0.42],
        [0.00, 0.02, -0.22, 0.13, 0.44, -1.25, 0.00, 0.00],
        [0.14, -0.04, -0.20, 0.11, 0.38, -1.30, 0.00, -0.50],
        [-0.14, -0.04, -0.20, 0.11, 0.38, -1.30, 0.00, 0.50],
        [0.00, 0.18, 0.14, 0.08, 0.30, 0.90, 0.00, 0.00]
      ];
    }

    var radialSegs = (hairStyle === 'spiky_crystal') ? 4 : 5;
    // Cap skull base so no bald gaps appear
    var capGeo = new THREE.SphereGeometry(0.215, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
    var capMesh = new THREE.Mesh(capGeo, hairMat);
    capMesh.position.set(0, 0.01, -0.01);
    group.add(capMesh);

    for (var i = 0; i < specs.length; i++) {
      var s = specs[i];
      var coneGeo = new THREE.ConeGeometry(s[3], s[4], radialSegs);
      var cone = new THREE.Mesh(coneGeo, hairMat);
      cone.position.set(s[0], s[1], s[2]);
      cone.rotation.set(s[5], s[6], s[7]);
      cone.scale.set(1.0, 1.0, 0.72);
      group.add(cone);
    }

    return group;
  }

  function createStarMesh(mat) {
    var g = new THREE.Group();
    var geo1 = new THREE.OctahedronGeometry(0.11, 0);
    var m1 = new THREE.Mesh(geo1, mat);
    m1.scale.set(1.4, 0.5, 0.5);
    var m2 = new THREE.Mesh(geo1, mat);
    m2.scale.set(0.5, 1.4, 0.5);
    var m3 = new THREE.Mesh(geo1, mat);
    m3.scale.set(0.5, 0.5, 1.4);
    g.add(m1, m2, m3);
    return g;
  }

  function createAuraGroup(auraHex) {
    var group = new THREE.Group();
    group.visible = false;

    var outerMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(auraHex),
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var innerMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    var outerShell = new THREE.Mesh(new THREE.ConeGeometry(0.76, 2.55, 8, 1, true), outerMat);
    outerShell.position.y = 1.25;
    group.add(outerShell);

    var innerShell = new THREE.Mesh(new THREE.ConeGeometry(0.50, 2.15, 7, 1, true), innerMat);
    innerShell.position.y = 1.10;
    group.add(innerShell);

    var ringGeo = new THREE.RingGeometry(0.45, 0.95, 20);
    var ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(auraHex),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);

    var motes = [];
    var moteGeo = new THREE.OctahedronGeometry(0.075, 0);
    for (var i = 0; i < 8; i++) {
      var mote = new THREE.Mesh(moteGeo, outerMat);
      mote.userData = {
        angle: (i / 8) * Math.PI * 2,
        speed: 2.2 + (i % 3) * 0.7,
        radius: 0.48 + (i % 2) * 0.22,
        offset: (i / 8) * 2.2
      };
      group.add(mote);
      motes.push(mote);
    }

    group.userData = {
      outerShell: outerShell,
      innerShell: innerShell,
      ring: ring,
      motes: motes
    };
    return group;
  }

  function createIcePrisonMesh() {
    var group = new THREE.Group();
    group.visible = false;

    var iceGeo = new THREE.CylinderGeometry(0.68, 0.80, 2.35, 6);
    var iceMat = new THREE.MeshPhongMaterial({
      color: 0x67e8f9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      shininess: 110,
      transparent: true,
      opacity: 0.58,
      flatShading: true
    });
    var mainBlock = new THREE.Mesh(iceGeo, iceMat);
    mainBlock.position.y = 1.18;
    group.add(mainBlock);

    var wireGeo = new THREE.EdgesGeometry(iceGeo);
    var wireMat = new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 });
    var edges = new THREE.LineSegments(wireGeo, wireMat);
    edges.position.y = 1.18;
    group.add(edges);

    // Extra side crystal shards
    var shardGeo = new THREE.ConeGeometry(0.24, 0.85, 5);
    for (var i = 0; i < 4; i++) {
      var shard = new THREE.Mesh(shardGeo, iceMat);
      var ang = (i / 4) * Math.PI * 2 + 0.4;
      shard.position.set(Math.cos(ang) * 0.62, 0.55, Math.sin(ang) * 0.62);
      shard.rotation.set(Math.sin(ang) * 0.4, 0, -Math.cos(ang) * 0.4);
      group.add(shard);
    }

    return group;
  }

  function createDizzyStarsGroup() {
    var group = new THREE.Group();
    group.visible = false;
    var starMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    var stars = [];
    for (var i = 0; i < 3; i++) {
      var star = createStarMesh(starMat);
      group.add(star);
      stars.push(star);
    }
    group.userData = { stars: stars };
    return group;
  }

  function createFighterMesh(fighterId, useAltPalette) {
    var cfg = window.VK.Config.getFighter(fighterId);
    var pal = useAltPalette ? cfg.altPalette : cfg.palette;

    var root = new THREE.Group();
    root.scale.setScalar(cfg.scale);

    var rig = new THREE.Group();
    root.add(rig);

    // Materials
    var skinMat = new THREE.MeshStandardMaterial({ color: pal.skin, roughness: 0.65, metalness: 0.05 });
    var primaryMat = new THREE.MeshStandardMaterial({ color: pal.primary, roughness: 0.55, metalness: 0.12 });
    var secondaryMat = new THREE.MeshStandardMaterial({ color: pal.secondary, roughness: 0.45, metalness: 0.25 });
    var accentMat = new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.4, metalness: 0.2 });
    var pantsMat = new THREE.MeshStandardMaterial({ color: pal.pants, roughness: 0.65, metalness: 0.05 });
    var bootsMat = new THREE.MeshStandardMaterial({ color: pal.boots, roughness: 0.5, metalness: 0.15 });
    var glovesMat = new THREE.MeshStandardMaterial({ color: pal.gloves, roughness: 0.45, metalness: 0.18 });
    var hairMat = new THREE.MeshStandardMaterial({
      color: cfg.hairBaseHex,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
      roughness: cfg.hairStyle === 'spiky_crystal' ? 0.2 : 0.48,
      metalness: cfg.hairStyle === 'spiky_crystal' ? 0.35 : 0.1
    });

    // Face textures (base & transformed)
    var hasMask = cfg.id === 'glacius';
    var baseFaceTex = createFaceTexture(pal.skin, pal.eyeBase, cfg.hairBaseHex, false, hasMask, pal.mask);
    var transFaceTex = createFaceTexture(pal.skin, pal.eyeTransformed, cfg.hairTransformedHex, true, hasMask, pal.mask);
    var headMat = new THREE.MeshStandardMaterial({
      map: baseFaceTex,
      roughness: 0.6,
      metalness: 0.04,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0
    });

    // Hips (y = 1.04)
    var hips = new THREE.Group();
    hips.position.set(0, 1.04, 0);
    rig.add(hips);

    var pelvisWidth = cfg.id === 'brok' ? 0.56 : 0.46;
    var pelvisMesh = new THREE.Mesh(new THREE.BoxGeometry(pelvisWidth, 0.20, 0.28), pantsMat);
    hips.add(pelvisMesh);

    // Waist Belt + 2 animated trailing sashes
    var beltMesh = new THREE.Mesh(new THREE.BoxGeometry(pelvisWidth + 0.05, 0.10, 0.32), accentMat);
    beltMesh.position.y = 0.08;
    hips.add(beltMesh);

    var sashL = new THREE.Group();
    sashL.position.set(-0.10, 0.06, -0.16);
    var sashLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.03), accentMat);
    sashLMesh.position.y = -0.19;
    sashL.add(sashLMesh);
    hips.add(sashL);

    var sashR = new THREE.Group();
    sashR.position.set(0.10, 0.06, -0.16);
    var sashRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.03), accentMat);
    sashRMesh.position.y = -0.17;
    sashR.add(sashRMesh);
    hips.add(sashR);

    // Torso (w 0.54, h 0.55, d 0.30; Brok 1.22x wider)
    var torso = new THREE.Group();
    torso.position.set(0, 0.10, 0);
    hips.add(torso);

    var torsoW = cfg.id === 'brok' ? 0.54 * 1.22 : 0.54;
    var torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(torsoW, 0.55, 0.30), primaryMat);
    torsoMesh.position.y = 0.275;
    torso.add(torsoMesh);

    // Chest V-insert / undersleeve detail
    var chestDetail = new THREE.Mesh(new THREE.BoxGeometry(torsoW * 0.42, 0.36, 0.315), secondaryMat);
    chestDetail.position.set(0, 0.31, 0.005);
    torso.add(chestDetail);

    // Character-specific accessories
    var scarfTail = null;
    if (cfg.id === 'vex') {
      // Saiyan armor shoulder pads
      var padGeo = new THREE.BoxGeometry(0.24, 0.09, 0.34);
      var padL = new THREE.Mesh(padGeo, secondaryMat);
      padL.position.set(-torsoW * 0.5 - 0.05, 0.52, 0);
      padL.rotation.z = 0.22;
      var padR = new THREE.Mesh(padGeo, secondaryMat);
      padR.position.set(torsoW * 0.5 + 0.05, 0.52, 0);
      padR.rotation.z = -0.22;
      torso.add(padL, padR);
    } else if (cfg.id === 'pyro') {
      // Open vest lapels
      var lapelGeo = new THREE.BoxGeometry(0.14, 0.54, 0.33);
      var lapelL = new THREE.Mesh(lapelGeo, primaryMat);
      lapelL.position.set(-0.18, 0.28, 0.01);
      var lapelR = new THREE.Mesh(lapelGeo, primaryMat);
      lapelR.position.set(0.18, 0.28, 0.01);
      torso.add(lapelL, lapelR);
    } else if (cfg.id === 'zen') {
      // Cyan scarf around neck + animated tail
      var scarfNeck = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.06, 8, 16), secondaryMat);
      scarfNeck.rotation.x = Math.PI / 2;
      scarfNeck.position.set(0, 0.56, 0);
      torso.add(scarfNeck);

      scarfTail = new THREE.Group();
      scarfTail.position.set(0.06, 0.54, -0.17);
      var tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.035), secondaryMat);
      tailMesh.position.y = -0.26;
      scarfTail.add(tailMesh);
      torso.add(scarfTail);
    } else if (cfg.id === 'glacius') {
      // Crystalline shoulder spikes
      var crysMat = new THREE.MeshStandardMaterial({
        color: pal.crystal || '#67e8f9',
        emissive: new THREE.Color(pal.crystal || '#38bdf8'),
        emissiveIntensity: 0.35,
        roughness: 0.15,
        metalness: 0.35
      });
      var spikeGeo = new THREE.ConeGeometry(0.09, 0.30, 4);
      var spL = new THREE.Mesh(spikeGeo, crysMat);
      spL.position.set(-torsoW * 0.5 - 0.06, 0.54, 0);
      spL.rotation.z = 0.55;
      var spR = new THREE.Mesh(spikeGeo, crysMat);
      spR.position.set(torsoW * 0.5 + 0.06, 0.54, 0);
      spR.rotation.z = -0.55;
      torso.add(spL, spR);
    } else if (cfg.id === 'brok') {
      // Ornate golden/cyan collar
      var collarMat = new THREE.MeshStandardMaterial({
        color: pal.collar || '#fbbf24',
        roughness: 0.25,
        metalness: 0.7
      });
      var collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 16), collarMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.55, 0.02);
      torso.add(collar);
    }

    // Neck + Head (centered at world y = 1.94 -> torso y=0.80 above torso base 1.14)
    var headGroup = new THREE.Group();
    headGroup.position.set(0, 0.80, 0);
    torso.add(headGroup);

    var neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.16, 10), skinMat);
    neckMesh.position.y = -0.18;
    headGroup.add(neckMesh);

    var headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), headMat);
    headMesh.scale.set(0.95, 1.04, 0.96);
    headMesh.rotation.y = -Math.PI / 2; // Align u=0.5 anime face to +Z
    headGroup.add(headMesh);

    var hairGroup = createHairSpikes(cfg.hairStyle, hairMat);
    headGroup.add(hairGroup);

    // Helper for arms
    function buildArm(side) {
      var shoulderX = side * (torsoW * 0.5 + 0.09);
      var upper = new THREE.Group();
      upper.position.set(shoulderX, 0.48, 0);
      torso.add(upper);

      var upperMat = (cfg.id === 'brok' || cfg.id === 'pyro') ? skinMat : primaryMat;
      var upperMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.32, 8), upperMat);
      upperMesh.position.y = -0.16;
      upper.add(upperMesh);

      var forearm = new THREE.Group();
      forearm.position.set(0, -0.32, 0);
      upper.add(forearm);

      var foreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.065, 0.30, 8), skinMat);
      foreMesh.position.y = -0.15;
      forearm.add(foreMesh);

      var bandMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.076, 0.11, 8), glovesMat);
      bandMesh.position.y = -0.22;
      forearm.add(bandMesh);

      var fist = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), glovesMat);
      fist.position.y = -0.32;
      forearm.add(fist);

      return { upper: upper, forearm: forearm, fist: fist };
    }

    var armL = buildArm(-1);
    var armR = buildArm(1);

    // Helper for legs (thigh 0.42, shin 0.42, foot 0.20 => total 1.04)
    function buildLeg(side) {
      var hipX = side * (pelvisWidth * 0.32);
      var thigh = new THREE.Group();
      thigh.position.set(hipX, -0.02, 0);
      hips.add(thigh);

      var thighMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.42, 8), pantsMat);
      thighMesh.position.y = -0.21;
      thigh.add(thighMesh);

      var shin = new THREE.Group();
      shin.position.set(0, -0.42, 0);
      thigh.add(shin);

      var shinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.078, 0.42, 8), bootsMat);
      shinMesh.position.y = -0.21;
      shin.add(shinMesh);

      var foot = new THREE.Group();
      foot.position.set(0, -0.42, 0);
      shin.add(foot);

      var footMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.34), bootsMat);
      footMesh.position.set(0, -0.09, 0.06);
      foot.add(footMesh);

      return { thigh: thigh, shin: shin, foot: foot };
    }

    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    // Aura, Ice Prison, Dizzy Stars
    var auraGroup = createAuraGroup(cfg.auraHex);
    root.add(auraGroup);

    var icePrisonMesh = createIcePrisonMesh();
    root.add(icePrisonMesh);

    var dizzyStarsGroup = createDizzyStarsGroup();
    dizzyStarsGroup.position.set(0, 2.38, 0);
    root.add(dizzyStarsGroup);

    var isTransformed = false;
    var isFrozen = false;
    var isDizzy = false;

    function setTransformed(flag) {
      var next = !!flag;
      if (next === isTransformed) return;
      isTransformed = next;
      if (isTransformed) {
        hairMat.color.set(cfg.hairTransformedHex);
        hairMat.emissive.set(cfg.hairTransformedHex);
        hairMat.emissiveIntensity = 0.65;
        headMat.map = transFaceTex;
        headMat.emissive.set(cfg.auraHex);
        headMat.emissiveIntensity = 0.14;
      } else {
        hairMat.color.set(cfg.hairBaseHex);
        hairMat.emissive.set(0x000000);
        hairMat.emissiveIntensity = 0;
        headMat.map = baseFaceTex;
        headMat.emissive.set(0x000000);
        headMat.emissiveIntensity = 0;
      }
      headMat.needsUpdate = true;
    }

    function setFrozen(flag) {
      isFrozen = !!flag;
      icePrisonMesh.visible = isFrozen;
    }

    function setDizzy(flag) {
      isDizzy = !!flag;
      dizzyStarsGroup.visible = isDizzy;
    }

    var parts = {
      rig: rig,
      hips: hips,
      torso: torso,
      head: headGroup,
      hairGroup: hairGroup,
      sashL: sashL,
      sashR: sashR,
      scarfTail: scarfTail,
      upperArmL: armL.upper,
      forearmL: armL.forearm,
      fistL: armL.fist,
      upperArmR: armR.upper,
      forearmR: armR.forearm,
      fistR: armR.fist,
      thighL: legL.thigh,
      shinL: legL.shin,
      footL: legL.foot,
      thighR: legR.thigh,
      shinR: legR.shin,
      footR: legR.foot
    };

    // Pose target helper
    var pose = {
      hipsY: 1.04, hipsRotX: 0, hipsRotY: 0, hipsRotZ: 0,
      torsoRotX: 0, torsoRotY: 0, torsoRotZ: 0,
      headRotX: 0, headRotY: 0,
      armLX: 0, armLY: 0, armLZ: 0.2, foreLX: -0.5,
      armRX: 0, armRY: 0, armRZ: -0.2, foreRX: -0.5,
      thighLX: 0, thighLZ: 0.08, shinLX: 0,
      thighRX: 0, thighRZ: -0.08, shinRX: 0
    };

    function resetPose() {
      pose.hipsY = 1.04; pose.hipsRotX = 0; pose.hipsRotY = 0; pose.hipsRotZ = 0;
      pose.torsoRotX = 0.06; pose.torsoRotY = 0; pose.torsoRotZ = 0;
      pose.headRotX = 0; pose.headRotY = 0;
      pose.armLX = -0.65; pose.armLY = 0.25; pose.armLZ = 0.22; pose.foreLX = -1.15;
      pose.armRX = -0.85; pose.armRY = -0.25; pose.armRZ = -0.22; pose.foreRX = -1.25;
      pose.thighLX = -0.18; pose.thighLZ = 0.12; pose.shinLX = 0.24;
      pose.thighRX = 0.18; pose.thighRZ = -0.12; pose.shinRX = 0.20;
    }

    function computePose(anim, animT, time) {
      resetPose();
      var breath = Math.sin(time * 4.0);

      switch (anim) {
        case 'idle':
          pose.hipsY = 1.03 + breath * 0.025;
          pose.torsoRotY = 0.22;
          pose.armLX = -0.75 + breath * 0.05;
          pose.armRX = -0.95 - breath * 0.05;
          pose.foreLX = -1.25;
          pose.foreRX = -1.35;
          break;

        case 'walk': {
          var w = Math.sin(time * 9.0);
          pose.hipsY = 1.02 + Math.abs(w) * 0.04;
          pose.torsoRotX = 0.14;
          pose.torsoRotY = w * 0.18;
          pose.thighLX = w * 0.65;
          pose.shinLX = Math.max(0.05, -w * 0.55 + 0.25);
          pose.thighRX = -w * 0.65;
          pose.shinRX = Math.max(0.05, w * 0.55 + 0.25);
          pose.armLX = -0.55 - w * 0.45;
          pose.armRX = -0.55 + w * 0.45;
          pose.foreLX = -1.1;
          pose.foreRX = -1.1;
          break;
        }

        case 'jump':
          pose.hipsY = 1.08;
          pose.torsoRotX = 0.12;
          pose.thighLX = -0.65; pose.shinLX = 0.95;
          pose.thighRX = 0.25; pose.shinRX = 0.45;
          pose.armLX = -1.2; pose.armLZ = 0.5; pose.foreLX = -0.8;
          pose.armRX = -1.1; pose.armRZ = -0.5; pose.foreRX = -0.8;
          break;

        case 'doubleJump':
          pose.hipsY = 1.06;
          pose.hipsRotX = (animT || 0) * 14.0;
          pose.thighLX = -0.95; pose.shinLX = 1.35;
          pose.thighRX = -0.95; pose.shinRX = 1.35;
          pose.armLX = -1.1; pose.foreLX = -1.4;
          pose.armRX = -1.1; pose.foreRX = -1.4;
          break;

        case 'crouch':
          pose.hipsY = 0.62;
          pose.torsoRotX = 0.28;
          pose.thighLX = -1.15; pose.shinLX = 1.65;
          pose.thighRX = -0.95; pose.shinRX = 1.55;
          pose.armLX = -0.8; pose.foreLX = -1.3;
          pose.armRX = -0.9; pose.foreRX = -1.35;
          break;

        case 'dash':
          pose.hipsY = 0.96;
          pose.torsoRotX = 0.55;
          pose.armLX = 0.85; pose.armLZ = 0.35; pose.foreLX = -0.25;
          pose.armRX = 0.85; pose.armRZ = -0.35; pose.foreRX = -0.25;
          pose.thighLX = -0.45; pose.shinLX = 0.55;
          pose.thighRX = 0.55; pose.shinRX = 0.45;
          break;

        case 'guard':
          pose.hipsY = 0.94;
          pose.torsoRotX = 0.12;
          pose.armLX = -1.45; pose.armLY = 0.55; pose.armLZ = -0.35; pose.foreLX = -1.45;
          pose.armRX = -1.45; pose.armRY = -0.55; pose.armRZ = 0.35; pose.foreRX = -1.45;
          pose.thighLX = -0.32; pose.shinLX = 0.48;
          pose.thighRX = 0.32; pose.shinRX = 0.38;
          break;

        case 'charge': {
          var vib = Math.sin(time * 48) * 0.03;
          pose.hipsY = 0.92 + vib;
          pose.torsoRotX = -0.08;
          pose.headRotX = -0.18;
          pose.armLX = 0.35; pose.armLZ = 0.55; pose.foreLX = -1.55;
          pose.armRX = 0.35; pose.armRZ = -0.55; pose.foreRX = -1.55;
          pose.thighLX = -0.30; pose.thighLZ = 0.32; pose.shinLX = 0.55;
          pose.thighRX = -0.30; pose.thighRZ = -0.32; pose.shinRX = 0.55;
          break;
        }

        case 'punch1':
          pose.hipsY = 1.02;
          pose.torsoRotY = -0.55;
          pose.armLX = -1.55; pose.armLY = 0.15; pose.armLZ = 0.05; pose.foreLX = -0.05;
          pose.armRX = -0.45; pose.foreRX = -1.45;
          break;

        case 'punch2':
          pose.hipsY = 1.00;
          pose.torsoRotY = 0.65;
          pose.torsoRotX = 0.15;
          pose.armRX = -1.58; pose.armRY = -0.15; pose.armRZ = -0.05; pose.foreRX = -0.05;
          pose.armLX = -0.35; pose.foreLX = -1.45;
          break;

        case 'punch3':
          pose.hipsY = 1.08;
          pose.torsoRotY = 0.72;
          pose.torsoRotX = -0.16;
          pose.armRX = -2.15; pose.armRY = -0.25; pose.armRZ = -0.12; pose.foreRX = -0.35;
          pose.armLX = 0.45; pose.foreLX = -1.1;
          pose.thighLX = -0.35; pose.shinLX = 0.35;
          break;

        case 'lowPunch':
          pose.hipsY = 0.62;
          pose.torsoRotX = 0.30;
          pose.torsoRotY = 0.55;
          pose.thighLX = -1.15; pose.shinLX = 1.65;
          pose.thighRX = -0.95; pose.shinRX = 1.55;
          pose.armRX = -1.45; pose.foreRX = -0.08;
          pose.armLX = -0.4; pose.foreLX = -1.4;
          break;

        case 'airPunch':
          pose.hipsY = 1.04;
          pose.torsoRotX = 0.22;
          pose.torsoRotY = 0.55;
          pose.armRX = -1.55; pose.foreRX = -0.05;
          pose.armLX = -0.5; pose.foreLX = -1.3;
          pose.thighLX = -0.75; pose.shinLX = 1.1;
          pose.thighRX = -0.35; pose.shinRX = 0.7;
          break;

        case 'kick':
          pose.hipsY = 1.04;
          pose.torsoRotX = -0.26;
          pose.torsoRotY = -0.45;
          pose.thighRX = -1.75; pose.shinRX = 0.08; // ~100 deg extension
          pose.thighLX = 0.10; pose.shinLX = 0.15;
          pose.armLX = -0.6; pose.armLZ = 0.6; pose.foreLX = -0.9;
          pose.armRX = 0.5; pose.armRZ = -0.5; pose.foreRX = -0.9;
          break;

        case 'lowKick':
          pose.hipsY = 0.54;
          pose.torsoRotX = 0.32;
          pose.torsoRotY = -0.55;
          pose.thighRX = -1.45; pose.shinRX = 0.10;
          pose.thighLX = -1.20; pose.shinLX = 1.75;
          pose.armLX = -0.6; pose.armLZ = 0.5; pose.foreLX = -0.8;
          pose.armRX = 0.5; pose.foreRX = -0.9;
          break;

        case 'airKick':
          pose.hipsY = 1.00;
          pose.torsoRotX = -0.32;
          pose.thighRX = -1.85; pose.shinRX = 0.05;
          pose.thighLX = -0.85; pose.shinLX = 1.45;
          pose.armLX = -0.9; pose.armLZ = 0.6; pose.foreLX = -0.7;
          pose.armRX = 0.6; pose.armRZ = -0.5; pose.foreRX = -0.7;
          break;

        case 'kiShot':
          pose.hipsY = 1.00;
          pose.torsoRotX = 0.14;
          pose.torsoRotY = 0.25;
          pose.armLX = -1.48; pose.armLY = 0.22; pose.foreLX = -0.10;
          pose.armRX = -1.48; pose.armRY = -0.22; pose.foreRX = -0.10;
          break;

        case 'superCast':
        case 'finisherPose':
          pose.hipsY = 0.98;
          pose.torsoRotX = 0.16;
          pose.armLX = -1.52; pose.armLY = 0.30; pose.armLZ = -0.10; pose.foreLX = -0.12;
          pose.armRX = -1.52; pose.armRY = -0.30; pose.armRZ = 0.10; pose.foreRX = -0.12;
          pose.thighLX = -0.35; pose.thighLZ = 0.28; pose.shinLX = 0.45;
          pose.thighRX = 0.30; pose.thighRZ = -0.22; pose.shinRX = 0.35;
          break;

        case 'hit':
          pose.hipsY = 1.00;
          pose.torsoRotX = -0.38;
          pose.headRotX = -0.35;
          pose.armLX = -0.35; pose.armLZ = 0.65; pose.foreLX = -0.6;
          pose.armRX = -0.35; pose.armRZ = -0.65; pose.foreRX = -0.6;
          break;

        case 'knockdown':
          pose.hipsY = 0.22;
          pose.hipsRotX = -Math.PI / 2;
          pose.torsoRotX = 0.05;
          pose.armLX = -0.2; pose.armLZ = 0.85; pose.foreLX = -0.3;
          pose.armRX = -0.2; pose.armRZ = -0.85; pose.foreRX = -0.3;
          pose.thighLX = 0.08; pose.thighLZ = 0.18; pose.shinLX = 0.15;
          pose.thighRX = 0.08; pose.thighRZ = -0.18; pose.shinRX = 0.15;
          break;

        case 'frozen':
          pose.hipsY = 1.02;
          pose.torsoRotX = -0.05;
          pose.armLX = -0.8; pose.armLZ = 0.55; pose.foreLX = -0.9;
          pose.armRX = -0.8; pose.armRZ = -0.55; pose.foreRX = -0.9;
          break;

        case 'dizzy': {
          var sway = Math.sin(time * 4.5);
          pose.hipsY = 0.98;
          pose.torsoRotZ = sway * 0.22;
          pose.torsoRotX = 0.16;
          pose.headRotX = 0.28;
          pose.armLX = 0.2; pose.armLZ = 0.35; pose.foreLX = -0.35;
          pose.armRX = 0.2; pose.armRZ = -0.35; pose.foreRX = -0.35;
          break;
        }

        case 'victory': {
          var pulse = Math.sin(time * 5.0) * 0.06;
          pose.hipsY = 1.06;
          pose.torsoRotX = -0.08;
          pose.armLX = -2.65 + pulse; pose.armLZ = 0.35; pose.foreLX = -0.25;
          pose.armRX = -2.65 - pulse; pose.armRZ = -0.35; pose.foreRX = -0.25;
          pose.thighLX = -0.12; pose.thighLZ = 0.20; pose.shinLX = 0.12;
          pose.thighRX = -0.12; pose.thighRZ = -0.20; pose.shinRX = 0.12;
          break;
        }

        case 'defeatedSit': {
          var slump = Math.sin(time * 3.0) * 0.08;
          pose.hipsY = 0.36;
          pose.torsoRotX = 0.34;
          pose.torsoRotZ = slump;
          pose.headRotX = 0.36;
          pose.thighLX = -1.52; pose.thighLZ = 0.26; pose.shinLX = 0.15;
          pose.thighRX = -1.52; pose.thighRZ = -0.26; pose.shinRX = 0.15;
          pose.armLX = 0.25; pose.armLZ = 0.38; pose.foreLX = -0.3;
          pose.armRX = 0.25; pose.armRZ = -0.38; pose.foreRX = -0.3;
          break;
        }

        case 'launchedStar':
          pose.hipsY = 1.04;
          pose.hipsRotX = time * 18.0;
          pose.hipsRotZ = time * 13.0;
          pose.armLX = -1.6; pose.armLZ = 1.2; pose.foreLX = -0.2;
          pose.armRX = -1.6; pose.armRZ = -1.2; pose.foreRX = -0.2;
          pose.thighLX = -0.5; pose.thighLZ = 0.6; pose.shinLX = 0.2;
          pose.thighRX = -0.5; pose.thighRZ = -0.6; pose.shinRX = 0.2;
          break;

        default:
          break;
      }
    }

    function updateVisuals(state, dt, time) {
      var st = state || {};
      var safeDt = Math.min(Math.max(dt || 0.016, 0), 0.1);
      var t = Number.isFinite(time) ? time : performance.now() * 0.001;
      var anim = st.anim || 'idle';

      // Position & facing
      if (Number.isFinite(st.x)) root.position.x = st.x;
      if (Number.isFinite(st.y)) root.position.y = st.y;
      var facing = (st.facing === -1) ? -1 : 1;
      var targetYaw = (anim === 'victory' || anim === 'defeatedSit')
        ? (facing >= 0 ? 0.35 : -0.35)
        : (facing >= 0 ? Math.PI * 0.44 : -Math.PI * 0.44);

      var alpha = 1 - Math.exp(-18 * safeDt);
      rig.rotation.y = lerp(rig.rotation.y, targetYaw, alpha);

      // State flags
      if (typeof st.isTransformed === 'boolean') setTransformed(st.isTransformed);
      if (typeof st.isFrozen === 'boolean') setFrozen(st.isFrozen);
      var showDizzy = !!st.isDizzy || anim === 'dizzy' || anim === 'defeatedSit';
      setDizzy(showDizzy);

      // LaunchedStar scale shrink
      if (anim === 'launchedStar') {
        var shrink = Math.max(0.12, 1.0 - (st.animT || 0) * 0.55);
        root.scale.setScalar(cfg.scale * shrink);
      } else {
        root.scale.setScalar(cfg.scale);
      }

      // Wake-up invulnerability subtle flicker
      if (st.wakeUpInvuln && st.wakeUpInvuln > 0) {
        rig.visible = Math.floor(t * 24) % 2 === 0;
      } else if (st.hidden) {
        rig.visible = false;
      } else {
        rig.visible = true;
      }

      // Compute & interpolate pose (freeze stops interpolation)
      if (!isFrozen) {
        computePose(anim, st.animT || 0, t);

        hips.position.y = lerp(hips.position.y, pose.hipsY, alpha);
        if (anim === 'doubleJump' || anim === 'launchedStar') {
          hips.rotation.x = pose.hipsRotX;
          hips.rotation.z = pose.hipsRotZ;
        } else {
          hips.rotation.x = lerp(hips.rotation.x, pose.hipsRotX, alpha);
          hips.rotation.y = lerp(hips.rotation.y, pose.hipsRotY, alpha);
          hips.rotation.z = lerp(hips.rotation.z, pose.hipsRotZ, alpha);
        }

        torso.rotation.x = lerp(torso.rotation.x, pose.torsoRotX, alpha);
        torso.rotation.y = lerp(torso.rotation.y, pose.torsoRotY, alpha);
        torso.rotation.z = lerp(torso.rotation.z, pose.torsoRotZ, alpha);

        headGroup.rotation.x = lerp(headGroup.rotation.x, pose.headRotX, alpha);
        headGroup.rotation.y = lerp(headGroup.rotation.y, pose.headRotY, alpha);

        armL.upper.rotation.x = lerp(armL.upper.rotation.x, pose.armLX, alpha);
        armL.upper.rotation.y = lerp(armL.upper.rotation.y, pose.armLY, alpha);
        armL.upper.rotation.z = lerp(armL.upper.rotation.z, pose.armLZ, alpha);
        armL.forearm.rotation.x = lerp(armL.forearm.rotation.x, pose.foreLX, alpha);

        armR.upper.rotation.x = lerp(armR.upper.rotation.x, pose.armRX, alpha);
        armR.upper.rotation.y = lerp(armR.upper.rotation.y, pose.armRY, alpha);
        armR.upper.rotation.z = lerp(armR.upper.rotation.z, pose.armRZ, alpha);
        armR.forearm.rotation.x = lerp(armR.forearm.rotation.x, pose.foreRX, alpha);

        legL.thigh.rotation.x = lerp(legL.thigh.rotation.x, pose.thighLX, alpha);
        legL.thigh.rotation.z = lerp(legL.thigh.rotation.z, pose.thighLZ, alpha);
        legL.shin.rotation.x = lerp(legL.shin.rotation.x, pose.shinLX, alpha);

        legR.thigh.rotation.x = lerp(legR.thigh.rotation.x, pose.thighRX, alpha);
        legR.thigh.rotation.z = lerp(legR.thigh.rotation.z, pose.thighRZ, alpha);
        legR.shin.rotation.x = lerp(legR.shin.rotation.x, pose.shinRX, alpha);

        // Animate belt sashes & scarf tail
        var wind = Math.sin(t * 7.5) * 0.25 + (Math.abs(st.vx || 0) * 0.08);
        sashL.rotation.x = 0.25 + wind;
        sashR.rotation.x = 0.22 + Math.cos(t * 7.5) * 0.25 + (Math.abs(st.vx || 0) * 0.08);
        if (scarfTail) {
          scarfTail.rotation.x = 0.4 + wind * 1.4;
          scarfTail.rotation.z = Math.sin(t * 6.0) * 0.18;
        }
      }

      // Animate 3D Flame Aura
      var showAura = isTransformed || !!st.isCharging || anim === 'charge' || anim === 'superCast' || anim === 'finisherPose';
      auraGroup.visible = showAura && !st.hidden;
      if (auraGroup.visible) {
        var ad = auraGroup.userData;
        var intensity = isTransformed ? 1.15 : (st.isCharging ? 0.95 : 1.0);
        var flicker = 1.0 + Math.sin(t * 28.0) * 0.12;
        ad.outerShell.scale.set(intensity * flicker, intensity * (1.0 + Math.cos(t * 22.0) * 0.10), intensity * flicker);
        ad.outerShell.rotation.y = t * 4.5;
        ad.innerShell.scale.set(intensity * 0.92, intensity * flicker, intensity * 0.92);
        ad.innerShell.rotation.y = -t * 6.0;
        ad.ring.scale.setScalar(intensity * (0.95 + Math.sin(t * 16) * 0.15));

        for (var m = 0; m < ad.motes.length; m++) {
          var mote = ad.motes[m];
          var u = mote.userData;
          var h = ((t * u.speed + u.offset) % 2.4);
          var ang = u.angle + t * 3.0;
          mote.position.set(Math.cos(ang) * u.radius, h, Math.sin(ang) * u.radius);
          mote.scale.setScalar(1.0 - (h / 2.6));
        }
      }

      // Animate Dizzy Stars
      if (dizzyStarsGroup.visible) {
        dizzyStarsGroup.position.y = (anim === 'defeatedSit') ? 1.55 : 2.38;
        var stars = dizzyStarsGroup.userData.stars;
        for (var s = 0; s < stars.length; s++) {
          var a = t * 4.2 + (s * Math.PI * 2) / 3;
          stars[s].position.set(Math.cos(a) * 0.42, Math.sin(a * 2) * 0.06, Math.sin(a) * 0.42);
          stars[s].rotation.y = t * 5.0;
          stars[s].rotation.x = t * 3.0;
        }
      }
    }

    return {
      root: root,
      parts: parts,
      auraGroup: auraGroup,
      icePrisonMesh: icePrisonMesh,
      dizzyStarsGroup: dizzyStarsGroup,
      setTransformed: setTransformed,
      setFrozen: setFrozen,
      setDizzy: setDizzy,
      updateVisuals: updateVisuals
    };
  }

  window.VK.Fighters = {
    createFighterMesh: createFighterMesh
  };
})();
