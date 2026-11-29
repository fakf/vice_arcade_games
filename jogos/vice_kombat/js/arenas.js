(function () {
  'use strict';

  window.VK = window.VK || {};

  var currentScene = null;
  var currentArenaId = null;
  var arenaGroup = null;
  var vfxGroup = null;
  var projGroup = null;

  var animState = {
    clouds: [],
    orbs: [],
    lavaMesh: null,
    lavaBaseY: [],
    lightningLight: null,
    lightningTimer: 6.0,
    lightningFlash: 0,
    spotBeams: [],
    spectators: []
  };

  var vfxList = [];
  var projMap = {};

  function disposeObject(obj) {
    if (!obj) return;
    obj.traverse(function (child) {
      if (child.geometry && typeof child.geometry.dispose === 'function') {
        child.geometry.dispose();
      }
      if (child.material) {
        if (Array.isArray(child.material)) {
          for (var i = 0; i < child.material.length; i++) {
            if (child.material[i].map) child.material[i].map.dispose();
            child.material[i].dispose();
          }
        } else {
          if (child.material.map) child.material.map.dispose();
          child.material.dispose();
        }
      }
    });
  }

  function createGradientSkyTexture(topHex, midHex, botHex) {
    var canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.55, midHex);
    grad.addColorStop(1, botHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 256);
    var tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createBannerTexture(text) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#090d1a';
    ctx.fillRect(0, 0, 512, 128);

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);

    ctx.font = 'bold 62px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ec4899';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(text, 256, 66);

    var tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function clearProjectiles() {
    var ids = Object.keys(projMap);
    for (var i = 0; i < ids.length; i++) {
      var mesh = projMap[ids[i]];
      if (projGroup) projGroup.remove(mesh);
      disposeObject(mesh);
    }
    projMap = {};
  }

  function clearVfx() {
    for (var i = 0; i < vfxList.length; i++) {
      if (vfxGroup && vfxList[i].obj) vfxGroup.remove(vfxList[i].obj);
      disposeObject(vfxList[i].obj);
    }
    vfxList = [];
  }

  function resetAnimState() {
    animState.clouds = [];
    animState.orbs = [];
    animState.lavaMesh = null;
    animState.lavaBaseY = [];
    animState.lightningLight = null;
    animState.lightningTimer = 5.5 + Math.random() * 3.5;
    animState.lightningFlash = 0;
    animState.spotBeams = [];
    animState.spectators = [];
  }

  function buildTemple(scene, group) {
    scene.background = createGradientSkyTexture('#1e1b4b', '#6d28d9', '#f59e0b');
    scene.fog = new THREE.FogExp2(0x4c1d95, 0.012);

    var hemi = new THREE.HemisphereLight(0xfef3c7, 0x312e81, 0.95);
    group.add(hemi);
    var dir = new THREE.DirectionalLight(0xffedd5, 1.15);
    dir.position.set(8, 16, 10);
    group.add(dir);

    // Circular marble platform (radius 15, thickness 1.2, top at y = 0)
    var platGeo = new THREE.CylinderGeometry(15, 14.4, 1.2, 48);
    var platMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.12 });
    var plat = new THREE.Mesh(platGeo, platMat);
    plat.position.y = -0.6;
    group.add(plat);

    // Gold trim rings
    var goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x78350f,
      emissiveIntensity: 0.25,
      roughness: 0.3,
      metalness: 0.7
    });
    var outerRim = new THREE.Mesh(new THREE.TorusGeometry(14.9, 0.18, 10, 48), goldMat);
    outerRim.rotation.x = Math.PI / 2;
    outerRim.position.y = 0.02;
    group.add(outerRim);

    var innerRim = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.09, 8, 36), goldMat);
    innerRim.rotation.x = Math.PI / 2;
    innerRim.position.y = 0.015;
    group.add(innerRim);

    // 6 Greco-oriental pillars in arc behind (Z ~ -6.5)
    var pillarMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.08 });
    for (var i = 0; i < 6; i++) {
      var frac = (i / 5) - 0.5;
      var px = frac * 20;
      var pz = -6.5 - Math.cos(frac * Math.PI) * 2.5;
      var pGroup = new THREE.Group();
      pGroup.position.set(px, 0, pz);

      var base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 1.4), goldMat);
      base.position.y = 0.25;
      var col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 6.2, 12), pillarMat);
      col.position.y = 3.6;
      var cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.5), goldMat);
      cap.position.y = 6.9;

      pGroup.add(base, col, cap);
      group.add(pGroup);
    }

    // Volumetric clouds drifting in y in [-4, -1]
    var cloudMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9, transparent: true, opacity: 0.78 });
    for (var c = 0; c < 14; c++) {
      var cloud = new THREE.Group();
      var puffs = 3 + (c % 2);
      for (var p = 0; p < puffs; p++) {
        var puff = new THREE.Mesh(new THREE.SphereGeometry(1.1 + (p % 2) * 0.45, 10, 8), cloudMat);
        puff.position.set((p - 1) * 1.1, (p % 2) * 0.25, (p % 3 - 1) * 0.3);
        puff.scale.set(1.4, 0.65, 1.0);
        cloud.add(puff);
      }
      cloud.position.set(
        -22 + (c / 14) * 44,
        -4.0 + (c % 4) * 0.9,
        -5.0 - (c % 5) * 3.2
      );
      cloud.userData = { speed: 0.65 + (c % 3) * 0.35 };
      group.add(cloud);
      animState.clouds.push(cloud);
    }

    // 4 floating luminous golden orbs
    var orbMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    var orbHaloMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending
    });
    for (var o = 0; o < 4; o++) {
      var orb = new THREE.Group();
      orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), orbMat));
      orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 12), orbHaloMat));
      var ox = -7.5 + o * 5.0;
      var oy = 3.8 + (o % 2) * 1.1;
      orb.position.set(ox, oy, -4.8);
      orb.userData = { baseY: oy, phase: o * 1.5 };
      group.add(orb);
      animState.orbs.push(orb);
    }
  }

  function buildVolcano(scene, group) {
    scene.background = createGradientSkyTexture('#1a0b2e', '#3b0764', '#7c2d12');
    scene.fog = new THREE.FogExp2(0x1a0b2e, 0.018);

    var hemi = new THREE.HemisphereLight(0xfb923c, 0x1c1917, 0.85);
    group.add(hemi);
    var dir = new THREE.DirectionalLight(0xfdba74, 1.05);
    dir.position.set(-6, 14, 9);
    group.add(dir);

    var lightning = new THREE.DirectionalLight(0xe0f2fe, 0);
    lightning.position.set(0, 18, -6);
    group.add(lightning);
    animState.lightningLight = lightning;

    // Dark basalt fighting platform with glowing orange fissures
    var platMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.88, metalness: 0.15 });
    var plat = new THREE.Mesh(new THREE.BoxGeometry(27, 1.6, 10), platMat);
    plat.position.y = -0.8;
    group.add(plat);

    var fissureMat = new THREE.MeshBasicMaterial({ color: 0xea580c });
    for (var f = 0; f < 8; f++) {
      var fissure = new THREE.Mesh(new THREE.BoxGeometry(2.6 + (f % 3), 0.03, 0.14), fissureMat);
      fissure.position.set(-10 + f * 2.9, 0.015, ((f % 3) - 1) * 2.1);
      fissure.rotation.y = (f % 2 === 0 ? 0.35 : -0.4);
      group.add(fissure);
    }

    // Undulating lava plane at y = -2.8
    var lavaGeo = new THREE.PlaneGeometry(75, 45, 24, 14);
    lavaGeo.rotateX(-Math.PI / 2);
    var lavaMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: 0xdc2626,
      emissiveIntensity: 0.85,
      roughness: 0.4
    });
    var lavaMesh = new THREE.Mesh(lavaGeo, lavaMat);
    lavaMesh.position.set(0, -2.8, -6);
    group.add(lavaMesh);
    animState.lavaMesh = lavaMesh;
    var posAttr = lavaGeo.attributes.position;
    for (var vi = 0; vi < posAttr.count; vi++) {
      animState.lavaBaseY.push(posAttr.getY(vi));
    }

    // Volcanic rocks & glowing orange crystals at Z = -8
    var rockMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.92, flatShading: true });
    var crystalMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      flatShading: true
    });
    for (var r = 0; r < 9; r++) {
      var rx = -14 + r * 3.5;
      var rh = 2.4 + (r % 3) * 1.9;
      var rock = new THREE.Mesh(new THREE.ConeGeometry(1.8 + (r % 2) * 0.7, rh, 6), rockMat);
      rock.position.set(rx, rh * 0.5 - 1.5, -8.0 - (r % 3) * 1.6);
      group.add(rock);

      if (r % 2 === 0) {
        var crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), crystalMat);
        crys.scale.set(0.7, 2.2, 0.7);
        crys.position.set(rx + 0.9, 1.0, -7.2);
        crys.rotation.z = (r % 4 === 0) ? 0.25 : -0.25;
        group.add(crys);
      }
    }
  }

  function buildNeonRing(scene, group) {
    scene.background = createGradientSkyTexture('#020617', '#0f172a', '#1e1b4b');
    scene.fog = new THREE.FogExp2(0x020617, 0.015);

    var hemi = new THREE.HemisphereLight(0x38bdf8, 0x1e1b4b, 0.9);
    group.add(hemi);
    var dir = new THREE.DirectionalLight(0xf8fafc, 1.05);
    dir.position.set(5, 15, 11);
    group.add(dir);

    // Official ring (26 x 10 u) with polished dark tatami
    var ringMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.22, metalness: 0.35 });
    var ringMesh = new THREE.Mesh(new THREE.BoxGeometry(26, 1.2, 10), ringMat);
    ringMesh.position.y = -0.6;
    group.add(ringMesh);

    var cyanMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    var pinkMat = new THREE.MeshBasicMaterial({ color: 0xec4899 });

    // Neon border lines
    var frontLine = new THREE.Mesh(new THREE.BoxGeometry(26.1, 0.04, 0.14), cyanMat);
    frontLine.position.set(0, 0.02, 4.9);
    var backLine = new THREE.Mesh(new THREE.BoxGeometry(26.1, 0.04, 0.14), pinkMat);
    backLine.position.set(0, 0.02, -4.9);
    var leftLine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 10), cyanMat);
    leftLine.position.set(-12.9, 0.02, 0);
    var rightLine = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 10), cyanMat);
    rightLine.position.set(12.9, 0.02, 0);
    var centerLine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 9.8), pinkMat);
    centerLine.position.set(0, 0.015, 0);
    group.add(frontLine, backLine, leftLine, rightLine, centerLine);

    // 4 Corner posts + moving spotlight beams
    var postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.6 });
    var beamMatCyan = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var beamMatPink = new THREE.MeshBasicMaterial({
      color: 0xec4899,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var corners = [
      [-12.6, -4.6, beamMatCyan, 0],
      [12.6, -4.6, beamMatPink, 1.5],
      [-12.6, 4.6, beamMatPink, 3.0],
      [12.6, 4.6, beamMatCyan, 4.5]
    ];
    for (var c = 0; c < corners.length; c++) {
      var cx = corners[c][0];
      var cz = corners[c][1];
      var post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.4, 10), postMat);
      post.position.set(cx, 2.2, cz);
      group.add(post);

      var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), c % 2 === 0 ? cyanMat : pinkMat);
      lamp.position.set(cx, 4.5, cz);
      group.add(lamp);

      var beamPivot = new THREE.Group();
      beamPivot.position.set(cx, 4.5, cz);
      var cone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 11.0, 12, 1, true), corners[c][2]);
      cone.position.y = -5.5;
      beamPivot.add(cone);
      beamPivot.userData = { phase: corners[c][3], side: cx < 0 ? 1 : -1 };
      group.add(beamPivot);
      animState.spotBeams.push(beamPivot);
    }

    // Luminous rear archway "VICE KOMBAT"
    var archMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
    var archL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.2, 0.6), archMat);
    archL.position.set(-5.8, 3.1, -6.2);
    var archR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.2, 0.6), archMat);
    archR.position.set(5.8, 3.1, -6.2);
    group.add(archL, archR);

    var bannerTex = createBannerTexture('VICE KOMBAT');
    var bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex });
    var banner = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 2.4), bannerMat);
    banner.position.set(0, 5.4, -5.9);
    group.add(banner);

    // Bleachers & 24 stylized spectator silhouettes at Z = -7.5
    var standMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    var stand = new THREE.Mesh(new THREE.BoxGeometry(28, 2.0, 3.2), standMat);
    stand.position.set(0, 0.5, -8.2);
    group.add(stand);

    var specColors = [0x38bdf8, 0xec4899, 0xfacc15, 0xa855f7, 0x22c55e, 0xf97316];
    for (var s = 0; s < 24; s++) {
      var spec = new THREE.Group();
      var colHex = specColors[s % specColors.length];
      var sMat = new THREE.MeshBasicMaterial({ color: colHex });
      var body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.85, 6), sMat);
      body.position.y = 0.42;
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), sMat);
      head.position.y = 1.02;
      spec.add(body, head);

      var sx = -11.5 + s * 1.0;
      var row = s % 2;
      var sy = 1.5 + row * 0.45;
      var sz = -7.4 - row * 0.8;
      spec.position.set(sx, sy, sz);
      spec.userData = { baseY: sy, phase: s * 0.7 };
      group.add(spec);
      animState.spectators.push(spec);
    }
  }

  function buildArena(scene, arenaId) {
    if (!scene) return;
    currentScene = scene;
    var validId = window.VK.Config.isValidArenaId(arenaId) ? arenaId : 'temple';
    currentArenaId = validId;

    clearProjectiles();
    clearVfx();
    resetAnimState();

    if (arenaGroup) {
      scene.remove(arenaGroup);
      disposeObject(arenaGroup);
    }
    if (!vfxGroup) {
      vfxGroup = new THREE.Group();
      scene.add(vfxGroup);
    } else if (!vfxGroup.parent) {
      scene.add(vfxGroup);
    }
    if (!projGroup) {
      projGroup = new THREE.Group();
      scene.add(projGroup);
    } else if (!projGroup.parent) {
      scene.add(projGroup);
    }

    arenaGroup = new THREE.Group();
    scene.add(arenaGroup);

    if (validId === 'temple') {
      buildTemple(scene, arenaGroup);
    } else if (validId === 'volcano') {
      buildVolcano(scene, arenaGroup);
    } else {
      buildNeonRing(scene, arenaGroup);
    }
  }

  function updateArena(dt, time, intensity) {
    var safeDt = Math.min(Math.max(dt || 0.016, 0), 0.1);
    var t = Number.isFinite(time) ? time : performance.now() * 0.001;
    var hype = Math.max(0, Number.isFinite(intensity) ? intensity : 0);

    if (currentArenaId === 'temple') {
      for (var c = 0; c < animState.clouds.length; c++) {
        var cloud = animState.clouds[c];
        cloud.position.x += cloud.userData.speed * safeDt;
        if (cloud.position.x > 24) cloud.position.x = -24;
      }
      for (var o = 0; o < animState.orbs.length; o++) {
        var orb = animState.orbs[o];
        orb.position.y = orb.userData.baseY + Math.sin(t * 1.6 + orb.userData.phase) * 0.45;
      }
    } else if (currentArenaId === 'volcano') {
      if (animState.lavaMesh) {
        var pos = animState.lavaMesh.geometry.attributes.position;
        for (var i = 0; i < pos.count; i++) {
          var vx = pos.getX(i);
          var vz = pos.getZ(i);
          pos.setY(i, animState.lavaBaseY[i] + Math.sin(vx * 0.35 + t * 2.2) * 0.22 + Math.cos(vz * 0.3 + t * 1.8) * 0.18);
        }
        pos.needsUpdate = true;
      }
      if (animState.lightningLight) {
        animState.lightningTimer -= safeDt;
        if (animState.lightningTimer <= 0) {
          animState.lightningFlash = 1.0;
          animState.lightningTimer = 5.0 + Math.random() * 4.0;
        }
        if (animState.lightningFlash > 0) {
          animState.lightningFlash = Math.max(0, animState.lightningFlash - safeDt * 4.5);
          animState.lightningLight.intensity = animState.lightningFlash * 3.8;
        } else {
          animState.lightningLight.intensity = 0;
        }
      }
    } else if (currentArenaId === 'neon_ring') {
      for (var b = 0; b < animState.spotBeams.length; b++) {
        var beam = animState.spotBeams[b];
        beam.rotation.z = beam.userData.side * (0.45 + Math.sin(t * 1.4 + beam.userData.phase) * 0.35);
        beam.rotation.x = Math.cos(t * 1.1 + beam.userData.phase) * 0.22;
      }
      var amp = 0.14 * (1.0 + Math.min(1.5, hype));
      var freq = 5.5 + hype * 3.0;
      for (var s = 0; s < animState.spectators.length; s++) {
        var sp = animState.spectators[s];
        sp.position.y = sp.userData.baseY + Math.abs(Math.sin(t * freq + sp.userData.phase)) * amp;
      }
    }
  }

  // --- Projectile Mesh Manager ---
  function createProjectileMesh(p) {
    var g = new THREE.Group();
    var col = new THREE.Color(p.color || '#facc15');
    var rad = p.radius || 0.38;

    if (p.kind === 'zen_disc') {
      var disc = new THREE.Mesh(
        new THREE.CylinderGeometry(rad, rad, 0.10, 16),
        new THREE.MeshBasicMaterial({ color: col })
      );
      var core = new THREE.Mesh(
        new THREE.TorusGeometry(rad * 0.92, 0.07, 8, 20),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      core.rotation.x = Math.PI / 2;
      g.add(disc, core);
    } else if (p.kind === 'glacius_wave') {
      var crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(rad * 1.15, 0),
        new THREE.MeshPhongMaterial({
          color: col,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.7,
          transparent: true,
          opacity: 0.88,
          flatShading: true
        })
      );
      crystal.scale.set(1.4, 1.0, 0.9);
      g.add(crystal);
    } else {
      // ki_orb / vex_orb / generic energy sphere
      var inner = new THREE.Mesh(
        new THREE.SphereGeometry(rad * 0.65, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      var outer = new THREE.Mesh(
        new THREE.SphereGeometry(rad, 14, 14),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending
        })
      );
      g.add(inner, outer);
    }
    return g;
  }

  function syncProjectiles(projectiles, dt, time) {
    if (!projGroup) return;
    var list = Array.isArray(projectiles) ? projectiles : [];
    var t = Number.isFinite(time) ? time : performance.now() * 0.001;
    var alive = {};

    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var key = String(p.id);
      alive[key] = true;
      var mesh = projMap[key];
      if (!mesh) {
        mesh = createProjectileMesh(p);
        projGroup.add(mesh);
        projMap[key] = mesh;
      }
      mesh.position.set(p.x, p.y, 0);
      if (p.kind === 'zen_disc') {
        mesh.rotation.y = t * 18.0;
      } else {
        mesh.rotation.z = t * 8.0;
        var s = 1.0 + Math.sin(t * 24.0) * 0.1;
        mesh.scale.setScalar(s);
      }
    }

    var existingKeys = Object.keys(projMap);
    for (var k = 0; k < existingKeys.length; k++) {
      var id = existingKeys[k];
      if (!alive[id]) {
        projGroup.remove(projMap[id]);
        disposeObject(projMap[id]);
        delete projMap[id];
      }
    }
  }

  // --- 3D VFX System ---
  function spawnHitSparks(x, y, color, isHeavy) {
    if (!vfxGroup) return;
    var g = new THREE.Group();
    g.position.set(x, y, 0.25);

    var count = isHeavy ? 14 : 8;
    var col = new THREE.Color(color || '#facc15');
    var mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending
    });
    var geo = new THREE.BoxGeometry(isHeavy ? 0.14 : 0.09, isHeavy ? 0.36 : 0.24, 0.09);
    var particles = [];

    for (var i = 0; i < count; i++) {
      var m = new THREE.Mesh(geo, mat);
      var ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      var spd = (isHeavy ? 8.5 : 5.5) + Math.random() * 4.5;
      m.rotation.z = ang - Math.PI / 2;
      m.userData = { vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, vz: (Math.random() - 0.5) * 2.5 };
      g.add(m);
      particles.push(m);
    }

    vfxGroup.add(g);
    vfxList.push({
      kind: 'sparks',
      obj: g,
      mat: mat,
      particles: particles,
      age: 0,
      duration: isHeavy ? 0.34 : 0.24
    });
  }

  function spawnShockwave(x, y, color, radius) {
    if (!vfxGroup) return;
    var r = radius || 2.2;
    var geo = new THREE.RingGeometry(0.18, 0.45, 28);
    var mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color || '#facc15'),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, 0.2);
    vfxGroup.add(mesh);

    vfxList.push({
      kind: 'shockwave',
      obj: mesh,
      mat: mat,
      maxScale: r * 2.0,
      age: 0,
      duration: 0.36
    });
  }

  function spawnDashTrail(x, y, color, facing) {
    if (!vfxGroup) return;
    var geo = new THREE.ConeGeometry(0.42, 1.5, 8);
    geo.rotateZ((facing >= 0 ? 1 : -1) * Math.PI / 2);
    var mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color || '#38bdf8'),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x - (facing >= 0 ? 0.5 : -0.5), y + 1.0, 0);
    vfxGroup.add(mesh);

    vfxList.push({
      kind: 'fade',
      obj: mesh,
      mat: mat,
      age: 0,
      duration: 0.22
    });
  }

  function spawnTeleportFlash(x, y, color) {
    if (!vfxGroup) return;
    var g = new THREE.Group();
    g.position.set(x, y + 1.05, 0.15);
    var mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color || '#ff4500'),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.4, 12), mat);
    g.add(pillar);
    vfxGroup.add(g);

    vfxList.push({
      kind: 'teleport',
      obj: g,
      mat: mat,
      age: 0,
      duration: 0.26
    });
  }

  function spawnBeam(originX, originY, facing, color, coreColor, height, duration) {
    if (!vfxGroup) return;
    var dir = facing >= 0 ? 1 : -1;
    var beamLen = 24;
    var beamRad = (height || 1.1) * 0.5;
    var g = new THREE.Group();
    g.position.set(originX, originY, 0.1);

    var outerMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color || '#38bdf8'),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var coreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(coreColor || '#fef08a'),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    var outerCyl = new THREE.Mesh(new THREE.CylinderGeometry(beamRad, beamRad, beamLen, 14), outerMat);
    outerCyl.rotation.z = Math.PI / 2;
    outerCyl.position.x = dir * (beamLen * 0.5);

    var coreCyl = new THREE.Mesh(new THREE.CylinderGeometry(beamRad * 0.48, beamRad * 0.48, beamLen, 12), coreMat);
    coreCyl.rotation.z = Math.PI / 2;
    coreCyl.position.x = dir * (beamLen * 0.5);

    var originSphere = new THREE.Mesh(new THREE.SphereGeometry(beamRad * 1.35, 14, 14), coreMat);
    g.add(outerCyl, coreCyl, originSphere);

    vfxGroup.add(g);
    vfxList.push({
      kind: 'beam',
      obj: g,
      outerMat: outerMat,
      coreMat: coreMat,
      age: 0,
      duration: duration || 0.55
    });
  }

  function spawnStarTwinkle(x, y, color) {
    if (!vfxGroup) return;
    var g = new THREE.Group();
    g.position.set(x, y, 0.5);
    var mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color || '#fef08a'),
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var arm1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), mat);
    arm1.scale.set(2.4, 0.35, 0.35);
    var arm2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), mat);
    arm2.scale.set(0.35, 2.4, 0.35);
    g.add(arm1, arm2);
    vfxGroup.add(g);

    vfxList.push({
      kind: 'star',
      obj: g,
      mat: mat,
      age: 0,
      duration: 0.85
    });
  }

  function updateVfx(dt) {
    var safeDt = Math.min(Math.max(dt || 0.016, 0), 0.1);
    for (var i = vfxList.length - 1; i >= 0; i--) {
      var fx = vfxList[i];
      fx.age += safeDt;
      var p = Math.min(1, fx.age / fx.duration);

      if (fx.kind === 'sparks') {
        for (var j = 0; j < fx.particles.length; j++) {
          var part = fx.particles[j];
          part.position.x += part.userData.vx * safeDt;
          part.position.y += part.userData.vy * safeDt;
          part.position.z += part.userData.vz * safeDt;
        }
        fx.mat.opacity = 1 - p;
      } else if (fx.kind === 'shockwave') {
        var s = 0.4 + p * fx.maxScale;
        fx.obj.scale.setScalar(s);
        fx.mat.opacity = (1 - p) * 0.88;
      } else if (fx.kind === 'fade') {
        fx.mat.opacity = (1 - p) * 0.55;
        fx.obj.scale.setScalar(1 + p * 0.4);
      } else if (fx.kind === 'teleport') {
        fx.obj.scale.set(1 + p * 1.4, 1 + p * 0.4, 1 + p * 1.4);
        fx.mat.opacity = 1 - p;
      } else if (fx.kind === 'beam') {
        var pulse = 1.0 + Math.sin(fx.age * 45) * 0.14;
        var fadeOut = p > 0.75 ? (1 - (p - 0.75) / 0.25) : 1.0;
        fx.obj.scale.set(1, pulse * fadeOut, pulse * fadeOut);
        fx.outerMat.opacity = 0.72 * fadeOut;
        fx.coreMat.opacity = 0.95 * fadeOut;
      } else if (fx.kind === 'star') {
        var scale = p < 0.35 ? (p / 0.35) * 1.4 : (1.4 * (1 - (p - 0.35) / 0.65));
        fx.obj.scale.setScalar(Math.max(0.01, scale));
        fx.obj.rotation.z += safeDt * 4.0;
        fx.mat.opacity = 1 - p * 0.8;
      }

      if (fx.age >= fx.duration) {
        if (vfxGroup && fx.obj) vfxGroup.remove(fx.obj);
        disposeObject(fx.obj);
        vfxList.splice(i, 1);
      }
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
    updateVfx: updateVfx,
    clearVfx: clearVfx
  };
})();
