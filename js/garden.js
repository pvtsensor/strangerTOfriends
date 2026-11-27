import * as THREE from 'three';
import gsap from 'gsap';
import { soundEngine, updateReport } from './main.js';
import { isReducedMotion } from './transitions.js';

export function initGardenScene({ canvas, fallbackEl, onInteract, onSpecialAppear }) {
  const clickedSmallPots = new Set();
  const clickedButterflies = new Set();
  let starFound = false;
  const SMALL_POT_COUNT = 5;
  let specialUnlocked = false;
  let specialBloomed = false;
  let hasWebGL = true;

  updateReport({ gardenVisited: true });

  const itemsData = {
    'pot-0': {
      kind: 'pot',
      label: 'Wild Daisy Pot',
      message: 'Garden mein butterflies thi, ab lagta hai unhe competition mil gaya. 😂',
    },
    'pot-1': {
      kind: 'pot',
      label: 'Coral Blossom Pot',
      message: 'Flower toh khil gaya… par asli glow toh tumhari wajah se hai. 👀',
    },
    'pot-2': {
      kind: 'pot',
      label: 'Aqua Lotus Pot',
      message: 'Lagta hai garden ko bhi pata hai ki aaj koi special aaya hai.',
    },
    'pot-3': {
      kind: 'pot',
      label: 'Lavender Pot',
      message: 'Yeh flower secretly tumse jealous hai.',
    },
    'pot-4': {
      kind: 'pot',
      label: 'Apricot Bloom Pot',
      message: 'Garden ka owner main hoon, lekin attention tumne chura li. 👀',
    },
    'pot-special': {
      kind: 'special',
      label: 'The Special Bloom',
      message: 'Yeh flower special hai… kyunki isse dekhne wali bhi. 👀',
    },
    'butterfly-0': {
      kind: 'butterfly',
      label: 'Aqua Butterfly',
      message: "Main free mein nahi ghoomti, sirf good vibes pe chalti hoon. 🦋",
    },
    'butterfly-1': {
      kind: 'butterfly',
      label: 'Sunlight Butterfly',
      message: "Excuse me, privacy please — pollen inspection chal raha hai. 😂",
    },
    'butterfly-2': {
      kind: 'butterfly',
      label: 'Ivory Butterfly',
      message: "Honestly, Varshaa ke aane ke baad sab thoda zyada dreamy ho gaya hai. ✨",
    },
    'secret-star': {
      kind: 'star',
      label: 'Hidden Garden Star',
      message: "Bonus points! Most people rush past quiet corners — glad you noticed the details. 🌟",
    },
  };

  let renderer = null;
  let scene = null;
  let camera = null;
  let animFrameId = null;
  const disposables = [];
  const interactiveMeshes = [];
  const potMap = new Map();
  const butterflies = [];
  const swayObjects = [];
  const waterRipples = [];
  let secretStarGroup = null;
  let specialGroup = null;
  let specialHitMesh = null;
  let pondMesh = null;
  let particles = null;

  const track = (obj) => {
    disposables.push(obj);
    return obj;
  };

  function getScreenPos(worldVec) {
    if (!camera || !canvas) return { xPct: 50, yPct: 45 };
    const projected = worldVec.clone().project(camera);
    const xPct = (projected.x * 0.5 + 0.5) * 100;
    const yPct = (-projected.y * 0.5 + 0.5) * 100;
    return { xPct, yPct };
  }

  function revealSpecialFlower() {
    if (specialUnlocked || !specialGroup) return;
    specialUnlocked = true;
    specialGroup.visible = true;
    if (specialHitMesh) interactiveMeshes.push(specialHitMesh);

    soundEngine.playSfx('sparkle');
    gsap.fromTo(
      specialGroup.scale,
      { x: 0.01, y: 0.01, z: 0.01 },
      {
        x: 1,
        y: 1,
        z: 1,
        duration: isReducedMotion() ? 0.1 : 1.0,
        ease: 'elastic.out(1, 0.55)',
      }
    );
    onSpecialAppear?.();
  }

  function handleObjectActivation(id, worldOrigin) {
    const info = itemsData[id];
    if (!info) return;

    if (id.startsWith('pot-') && potMap.has(id)) {
      const entry = potMap.get(id);
      // Anchor message right at the flower's bloom tip!
      worldOrigin = entry.tipWorldPos.clone();
      if (id === 'pot-special') {
        if (!specialBloomed) {
          specialBloomed = true;
          updateReport({ gardenSpecialBloomed: true });
          entry.sparkle.visible = false;
          const dur = isReducedMotion() ? 0.1 : 1.05;
          const tl = gsap.timeline();
          tl.to(entry.flower.scale, {
            x: 1,
            y: 1,
            z: 1,
            duration: dur,
            ease: 'elastic.out(1, 0.5)',
          });
          tl.to(
            entry.blossom.scale,
            {
              x: 1,
              y: 1,
              z: 1,
              duration: dur * 0.9,
              ease: 'back.out(2.1)',
            },
            dur * 0.2
          );
          soundEngine.playSfx('envelope');
        } else {
          gsap.fromTo(
            entry.flower.rotation,
            { z: -0.14 },
            { z: 0, duration: 0.55, ease: 'elastic.out(1, 0.4)' }
          );
          soundEngine.playSfx('chime');
        }
      } else {
        clickedSmallPots.add(id);
        updateReport({ gardenSmallCount: clickedSmallPots.size });
        if (!entry.bloomed) {
          entry.bloomed = true;
          entry.sparkle.visible = false;
          const dur = isReducedMotion() ? 0.08 : 0.85;
          const tl = gsap.timeline({
            onComplete: () => {
              if (clickedSmallPots.size === SMALL_POT_COUNT) {
                setTimeout(revealSpecialFlower, 450);
              }
            },
          });
          tl.to(entry.flower.scale, {
            x: 1,
            y: 1,
            z: 1,
            duration: dur,
            ease: 'elastic.out(1, 0.52)',
          });
          tl.to(
            entry.blossom.scale,
            {
              x: 1,
              y: 1,
              z: 1,
              duration: dur * 0.8,
              ease: 'back.out(2)',
            },
            dur * 0.25
          );
        } else {
          gsap.fromTo(
            entry.flower.rotation,
            { z: -0.15 },
            { z: 0, duration: 0.55, ease: 'elastic.out(1, 0.4)' }
          );
        }
        soundEngine.playSfx('bloom');
      }
    } else if (id.startsWith('butterfly-')) {
      clickedButterflies.add(id);
      updateReport({ gardenButterfliesCount: clickedButterflies.size });
      soundEngine.playSfx('chime');
    } else if (id === 'secret-star') {
      starFound = true;
      updateReport({ gardenStarFound: true });
      soundEngine.playSfx('sparkle');
      if (secretStarGroup) {
        gsap.to(secretStarGroup.scale, {
          x: 1.45,
          y: 1.45,
          z: 1.45,
          duration: 0.38,
          yoyo: true,
          repeat: 1,
          ease: 'back.out(2)',
        });
      }
    }

    const screen = getScreenPos(worldOrigin);
    onInteract?.({
      id,
      info,
      xPct: screen.xPct,
      yPct: screen.yPct,
      smallCount: clickedSmallPots.size,
      totalSmall: SMALL_POT_COUNT,
      specialUnlocked,
    });
  }

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    });
  } catch {
    renderer = null;
  }

  if (!renderer) {
    hasWebGL = false;
    if (fallbackEl) fallbackEl.classList.add('is-visible');
    return {
      getProgress: () => ({
        smallCount: clickedSmallPots.size,
        totalSmall: SMALL_POT_COUNT,
        specialUnlocked,
        specialBloomed,
        hasWebGL,
      }),
      dispose: () => {},
    };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xdcead9, 0.032);

  const width = canvas.clientWidth || 720;
  const height = canvas.clientHeight || 450;
  const aspect = width / height;
  camera = new THREE.PerspectiveCamera(aspect < 1.15 ? 53 : 39, aspect, 0.1, 70);
  camera.position.set(0, 4.45, 9.1);
  camera.lookAt(0, 0.55, -0.35);
  renderer.setSize(width, height, false);

  // Soft Golden-Hour Botanical Lighting
  const hemiLight = new THREE.HemisphereLight(0xfff6dc, 0x3b5f42, 1.35);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffeed0, 1.45);
  sunLight.position.set(6.5, 9.5, 5.5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 26;
  sunLight.shadow.camera.left = -7;
  sunLight.shadow.camera.right = 7;
  sunLight.shadow.camera.top = 7;
  sunLight.shadow.camera.bottom = -7;
  sunLight.shadow.bias = -0.0008;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xa3ddd6, 0.45);
  rimLight.position.set(-6, 4, -4);
  scene.add(rimLight);

  // Procedural Grass Texture for Rich Organic Ground Detail (zero plastic look!)
  function createMeadowTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#7ba374';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const shade = i % 3 === 0 ? '#678f60' : i % 3 === 1 ? '#8eb682' : '#9bc28b';
      g.fillStyle = shade;
      g.globalAlpha = 0.28 + Math.random() * 0.25;
      g.fillRect(x, y, 1.5, 4);
    }
    const tex = track(new THREE.CanvasTexture(c));
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 6);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Soft Glowing Bokeh Sprite Texture (eliminates square particle pixels!)
  function createSoftDotTexture(innerColor, outerColor) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.45, outerColor);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const tex = track(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Terrain Height Function so every pot, rock & shrub sits naturally on the ground!
  function getTerrainHeight(x, z) {
    const gentleRoll =
      Math.sin(x * 0.35 + 0.4) * 0.22 +
      Math.cos(z * 0.42 - 0.3) * 0.18 +
      Math.sin(x * 0.8 + z * 0.6) * 0.05;
    // Smooth rising hillside toward the back without any harsh seam
    const backHill = z < -1.2 ? Math.pow((-z - 1.2) / 5.5, 1.45) * 2.5 : 0;
    const sideBank = Math.abs(x) > 3.6 ? Math.pow((Math.abs(x) - 3.6) / 4.2, 1.4) * 0.9 : 0;
    // Smooth pond basin at (1.55, 0.55)
    const pondDist = Math.hypot((x - 1.55) / 1.32, z - 0.55);
    const pondDip = Math.exp(-(pondDist * pondDist) / 1.75) * -0.58;
    return gentleRoll * 0.6 + backHill + sideBank + pondDip;
  }

  // Single Seamless Lush Terrain Mesh
  const groundGeo = track(new THREE.PlaneGeometry(32, 26, 88, 72));
  groundGeo.rotateX(-Math.PI / 2);
  const pos = groundGeo.attributes.position;
  const vColors = new Float32Array(pos.count * 3);
  const cMoss = new THREE.Color(0x63875f);
  const cMeadow = new THREE.Color(0x88b07e);
  const cHilltop = new THREE.Color(0xa6c792);
  const cBank = new THREE.Color(0x7c745c);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const pondDist = Math.hypot((x - 1.55) / 1.32, z - 0.55);
    if (pondDist < 1.5) {
      tmpCol.copy(cBank).lerp(cMoss, Math.min(1, pondDist / 1.5));
    } else if (y > 0.6) {
      tmpCol.copy(cMeadow).lerp(cHilltop, Math.min(1, (y - 0.6) / 1.8));
    } else {
      tmpCol.copy(cMoss).lerp(cMeadow, Math.max(0, Math.min(1, (y + 0.15) * 1.3)));
    }
    vColors[i * 3] = tmpCol.r;
    vColors[i * 3 + 1] = tmpCol.g;
    vColors[i * 3 + 2] = tmpCol.b;
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));
  groundGeo.computeVertexNormals();

  const groundMat = track(
    new THREE.MeshStandardMaterial({
      map: createMeadowTexture(),
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Lush Botanical Bushes & Flowering Shrubs framing the back hills
  const shrubColors = [0x3d6d46, 0x4b7e50, 0x5d9059, 0x355e3d];
  const shrubGeo = track(new THREE.DodecahedronGeometry(0.42, 1));
  const tinyBloomGeo = track(new THREE.SphereGeometry(0.065, 8, 6));
  const tinyBloomMat = track(new THREE.MeshStandardMaterial({ color: 0xf7e19c, roughness: 0.5 }));
  const pinkBloomMat = track(new THREE.MeshStandardMaterial({ color: 0xf2b5b8, roughness: 0.5 }));

  [
    [-4.3, -2.5, 1.3],
    [-3.3, -3.1, 1.5],
    [-1.9, -3.6, 1.2],
    [1.8, -3.7, 1.35],
    [3.6, -3.1, 1.45],
    [4.6, -2.1, 1.15],
  ].forEach(([bx, bz, s], idx) => {
    const bush = new THREE.Group();
    const by = getTerrainHeight(bx, bz);
    bush.position.set(bx, by + 0.15 * s, bz);

    for (let k = 0; k < 5; k++) {
      const puffMat = track(
        new THREE.MeshStandardMaterial({
          color: shrubColors[(idx + k) % shrubColors.length],
          roughness: 0.9,
        })
      );
      const puff = new THREE.Mesh(shrubGeo, puffMat);
      puff.position.set(
        (Math.sin(k * 2.1 + idx) * 0.42) * s,
        (k === 0 ? 0.32 : 0.12 + (k % 2) * 0.14) * s,
        (Math.cos(k * 1.9 + idx) * 0.35) * s
      );
      puff.scale.setScalar((0.75 + (k % 3) * 0.22) * s);
      puff.castShadow = true;
      puff.receiveShadow = true;
      bush.add(puff);
    }

    // Scatter tiny blossoms across the shrub
    for (let f = 0; f < 5; f++) {
      const fl = new THREE.Mesh(tinyBloomGeo, (idx + f) % 2 === 0 ? tinyBloomMat : pinkBloomMat);
      fl.position.set(
        Math.cos(f * 1.3) * 0.5 * s,
        0.35 * s + (f % 2) * 0.2 * s,
        0.42 * s
      );
      bush.add(fl);
    }

    scene.add(bush);
    swayObjects.push({ obj: bush, phase: idx * 0.9, amp: 0.018 });
  });

  // Tranquil Reflective Pond + River Pebbles + Reeds + Waterlilies
  const pondGeo = track(new THREE.CircleGeometry(1.62, 40));
  pondGeo.rotateX(-Math.PI / 2);
  const pondMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x5eaeb0,
      roughness: 0.1,
      metalness: 0.08,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.9,
    })
  );
  pondMesh = new THREE.Mesh(pondGeo, pondMat);
  pondMesh.position.set(1.55, -0.04, 0.55);
  pondMesh.scale.set(1.26, 1, 0.86);
  pondMesh.receiveShadow = true;
  scene.add(pondMesh);

  // River rocks & mossy stones around shoreline
  const rockGeo = track(new THREE.DodecahedronGeometry(0.18, 1));
  const rockMat = track(new THREE.MeshStandardMaterial({ color: 0x898e82, roughness: 0.92 }));
  const mossRockMat = track(new THREE.MeshStandardMaterial({ color: 0x62805e, roughness: 0.95 }));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const rx = 1.55 + Math.cos(a) * 1.98;
    const rz = 0.55 + Math.sin(a) * 1.35;
    const ry = getTerrainHeight(rx, rz);
    const rock = new THREE.Mesh(rockGeo, i % 3 === 0 ? mossRockMat : rockMat);
    rock.position.set(rx, Math.max(-0.02, ry) + 0.03, rz);
    rock.scale.set(0.7 + (i % 3) * 0.35, 0.48, 0.75 + (i % 2) * 0.25);
    rock.rotation.set(i * 0.4, i * 0.9, 0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);
  }

  // Pond Reeds & Cattails at back right edge of pond
  const reedMat = track(new THREE.MeshStandardMaterial({ color: 0x3b6e49, roughness: 0.8 }));
  const cattailMat = track(new THREE.MeshStandardMaterial({ color: 0x6b4730, roughness: 0.9 }));
  const reedGeo = track(new THREE.CylinderGeometry(0.012, 0.018, 0.95, 6));
  const cattailGeo = track(new THREE.CapsuleGeometry(0.032, 0.16, 4, 8));
  [
    [3.15, -0.15],
    [3.28, -0.02],
    [3.02, -0.3],
    [-0.1, -0.2],
    [-0.22, -0.05],
  ].forEach(([rx, rz], idx) => {
    const g = new THREE.Group();
    g.position.set(rx, getTerrainHeight(rx, rz), rz);
    const stalk = new THREE.Mesh(reedGeo, reedMat);
    stalk.position.y = 0.45;
    stalk.rotation.z = (idx % 2 ? 1 : -1) * 0.08;
    g.add(stalk);
    if (idx % 2 === 0) {
      const tip = new THREE.Mesh(cattailGeo, cattailMat);
      tip.position.y = 0.78;
      g.add(tip);
    }
    scene.add(g);
    swayObjects.push({ obj: g, phase: idx * 0.7, amp: 0.06 });
  });

  // Water ripple rings
  const rippleGeo = track(new THREE.RingGeometry(0.18, 0.21, 28));
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleMat = track(
    new THREE.MeshBasicMaterial({ color: 0xecfaf8, transparent: true, opacity: 0.45 })
  );
  [
    [1.05, 0.35],
    [2.1, 0.8],
  ].forEach(([lx, lz], idx) => {
    const rip = new THREE.Mesh(rippleGeo, rippleMat.clone());
    rip.position.set(lx, -0.025, lz);
    scene.add(rip);
    waterRipples.push({ mesh: rip, phase: idx * 1.6 });
  });

  // Notched Lily Pads + Detailed Waterlily Blossoms
  const lilyShape = new THREE.Shape();
  lilyShape.moveTo(0, 0);
  lilyShape.absarc(0, 0, 0.25, 0.25, Math.PI * 2 - 0.25, false);
  lilyShape.lineTo(0, 0);
  const lilyGeo = track(new THREE.ExtrudeGeometry(lilyShape, { depth: 0.02, bevelEnabled: false }));
  lilyGeo.rotateX(-Math.PI / 2);
  const lilyMat = track(new THREE.MeshStandardMaterial({ color: 0x3b7352, roughness: 0.75 }));
  const budMat = track(new THREE.MeshStandardMaterial({ color: 0xf6b9c3, roughness: 0.5 }));
  const budGeo = track(new THREE.ConeGeometry(0.065, 0.14, 7));

  [
    [1.05, -0.02, 0.32, 0.5],
    [2.12, -0.02, 0.82, 2.2],
  ].forEach(([lx, ly, lz, rot], idx) => {
    const pad = new THREE.Mesh(lilyGeo, lilyMat);
    pad.position.set(lx, ly, lz);
    pad.rotation.y = rot;
    scene.add(pad);
    if (idx === 0) {
      const bud = new THREE.Mesh(budGeo, budMat);
      bud.position.set(lx + 0.06, 0.05, lz - 0.04);
      scene.add(bud);
    }
  });

  // Winding Natural Stone Stepping Path (clear of pot pads)
  const stoneGeo = track(new THREE.CylinderGeometry(0.24, 0.28, 0.055, 12));
  const stoneMat = track(new THREE.MeshStandardMaterial({ color: 0xd0c6b2, roughness: 0.92 }));
  [
    [-2.45, 2.65],
    [-1.95, 2.25],
    [-0.35, 1.45],
    [0.08, 1.0],
  ].forEach(([sx, sz], idx) => {
    const st = new THREE.Mesh(stoneGeo, stoneMat);
    st.position.set(sx, getTerrainHeight(sx, sz) + 0.02, sz);
    st.scale.set(1 + (idx % 2) * 0.18, 1, 0.78);
    st.rotation.y = idx * 0.65;
    st.receiveShadow = true;
    scene.add(st);
  });

  // Sculpted Realistic Cupped Petal & Leaf Shapes
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(0.095, 0.07, 0.125, 0.24, 0.0, 0.32);
  petalShape.bezierCurveTo(-0.125, 0.24, -0.095, 0.07, 0, 0);
  const petalGeo = track(
    new THREE.ExtrudeGeometry(petalShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
  );

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.085, 0.08, 0.085, 0.26, 0, 0.34);
  leafShape.bezierCurveTo(-0.085, 0.26, -0.085, 0.08, 0, 0);
  const leafGeo = track(new THREE.ShapeGeometry(leafShape));

  // Lush Arching Fern Rosettes & Meadow Wildflower Tufts
  const fernMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b764e, roughness: 0.8, side: THREE.DoubleSide })
  );
  const grassBladeMat = track(
    new THREE.MeshStandardMaterial({ color: 0x528859, roughness: 0.84, side: THREE.DoubleSide })
  );

  for (let i = 0; i < 28; i++) {
    const gx = -3.8 + (i % 7) * 1.25 + Math.sin(i * 3.7) * 0.35;
    const gz = -2.1 + Math.floor(i / 7) * 1.35 + Math.cos(i * 2.3) * 0.25;
    if (Math.hypot((gx - 1.55) / 1.3, gz - 0.55) < 1.9) continue;

    const clump = new THREE.Group();
    clump.position.set(gx, getTerrainHeight(gx, gz) + 0.01, gz);
    const frondCount = i % 3 === 0 ? 7 : 4;
    for (let f = 0; f < frondCount; f++) {
      const frond = new THREE.Mesh(leafGeo, i % 3 === 0 ? fernMat : grassBladeMat);
      frond.scale.set(0.65, 1.15 + (f % 2) * 0.45, 1);
      frond.rotation.y = (f / frondCount) * Math.PI * 2 + i;
      frond.rotation.x = i % 3 === 0 ? 0.95 : 0.42;
      clump.add(frond);
    }
    // Occasional tiny ambient meadow wildflower
    if (i % 4 === 1) {
      const wf = new THREE.Mesh(tinyBloomGeo, i % 8 === 1 ? tinyBloomMat : pinkBloomMat);
      wf.scale.setScalar(0.65);
      wf.position.set(0.05, 0.34, 0.02);
      clump.add(wf);
    }
    scene.add(clump);
    swayObjects.push({ obj: clump, phase: i * 0.55, amp: 0.065 });
  }

  // Detailed Terracotta Pot Builder
  const potProfiles = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.21, 0.0),
    new THREE.Vector2(0.29, 0.38),
    new THREE.Vector2(0.33, 0.39),
    new THREE.Vector2(0.33, 0.46),
    new THREE.Vector2(0.28, 0.46),
    new THREE.Vector2(0.25, 0.39),
  ];
  const potGeo = track(new THREE.LatheGeometry(potProfiles, 22));
  const potMat = track(new THREE.MeshStandardMaterial({ color: 0xc26c47, roughness: 0.78 }));
  const specialPotMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd49c54, roughness: 0.45, metalness: 0.18 })
  );
  const soilGeo = track(new THREE.SphereGeometry(0.26, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45));
  const soilMat = track(new THREE.MeshStandardMaterial({ color: 0x453224, roughness: 1.0 }));
  const stemMat = track(new THREE.MeshStandardMaterial({ color: 0x2e6141, roughness: 0.74 }));
  const leafMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3c7b51, roughness: 0.7, side: THREE.DoubleSide })
  );
  const centerMat = track(new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.55 }));
  const centerGeo = track(new THREE.SphereGeometry(0.085, 12, 10));
  const sparkleTex = createSoftDotTexture('rgba(255,248,200,1)', 'rgba(246,214,110,0.45)');

  const smallPotDefs = [
    { id: 'pot-0', x: -2.85, z: 1.15, colors: [0xf7df86, 0xfcf0be] },
    { id: 'pot-1', x: -1.15, z: 1.95, colors: [0xe88270, 0xf6b2a6] },
    { id: 'pot-2', x: -1.9, z: -0.75, colors: [0x7ec9c3, 0xb7e5e1] },
    { id: 'pot-3', x: 0.25, z: -1.25, colors: [0xc7addc, 0xe4d5f0] },
    { id: 'pot-4', x: 2.9, z: -0.95, colors: [0xf4a86e, 0xfacba5] },
  ];

  function createFlowerPot({ id, x, z, colors, isSpecial = false }) {
    const group = new THREE.Group();
    const y = getTerrainHeight(x, z);
    group.position.set(x, y, z);
    const scaleMult = isSpecial ? 1.85 : 1.0;

    // Flat garden stone coaster under pot so it sits solidly without clipping
    const pad = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.36 * scaleMult, 0.39 * scaleMult, 0.05, 16)),
      stoneMat
    );
    pad.position.y = 0.025;
    pad.receiveShadow = true;
    group.add(pad);

    const pot = new THREE.Mesh(potGeo, isSpecial ? specialPotMat : potMat);
    pot.position.y = 0.04;
    pot.scale.setScalar(scaleMult);
    pot.castShadow = true;
    pot.receiveShadow = true;
    pot.userData.interactId = id;
    group.add(pot);

    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.y = 0.04 + 0.34 * scaleMult;
    soil.scale.set(scaleMult, 0.35 * scaleMult, scaleMult);
    soil.userData.interactId = id;
    group.add(soil);

    // Subtle floating golden sprite bud hovering above unbloomed pot (no harsh ground ring!)
    const sparkleMat = track(
      new THREE.SpriteMaterial({
        map: sparkleTex,
        color: isSpecial ? 0xffd580 : 0xfff3b8,
        transparent: true,
        opacity: 0.92,
      })
    );
    const sparkle = new THREE.Sprite(sparkleMat);
    sparkle.position.set(0, 0.65 * scaleMult, 0);
    sparkle.scale.setScalar(isSpecial ? 0.55 : 0.36);
    group.add(sparkle);

    const hitMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.58 * scaleMult, 0.58 * scaleMult, 1.35 * scaleMult, 10)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitMesh.position.y = 0.65 * scaleMult;
    hitMesh.userData.interactId = id;
    group.add(hitMesh);
    if (!isSpecial) interactiveMeshes.push(hitMesh);
    else specialHitMesh = hitMesh;

    // Multi-layered Flower
    const flower = new THREE.Group();
    flower.position.y = 0.04 + 0.4 * scaleMult;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.03 * (isSpecial ? 1 : -1), 0.38 * scaleMult, 0.02),
      new THREE.Vector3(0, 0.78 * scaleMult, 0),
    ]);
    const stemGeo = track(new THREE.TubeGeometry(curve, 14, 0.028 * scaleMult, 8, false));
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.castShadow = true;
    flower.add(stem);

    for (let l = 0; l < 4; l++) {
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      const ang = (l / 4) * Math.PI * 2 + 0.4;
      leaf.scale.setScalar(scaleMult);
      leaf.position.set(Math.cos(ang) * 0.02, (0.16 + l * 0.08) * scaleMult, Math.sin(ang) * 0.02);
      leaf.rotation.y = ang;
      leaf.rotation.x = 1.02;
      flower.add(leaf);
    }

    const blossom = new THREE.Group();
    blossom.position.y = 0.79 * scaleMult;
    blossom.rotation.x = 0.24;

    const [outerCol, innerCol] = colors;
    const outerMat = track(
      new THREE.MeshStandardMaterial({ color: outerCol, roughness: 0.42, side: THREE.DoubleSide })
    );
    const innerMat = track(
      new THREE.MeshStandardMaterial({ color: innerCol, roughness: 0.36, side: THREE.DoubleSide })
    );

    const outerCount = isSpecial ? 10 : 7;
    for (let p = 0; p < outerCount; p++) {
      const ang = (p / outerCount) * Math.PI * 2;
      const pHolder = new THREE.Group();
      pHolder.rotation.y = ang;
      const petal = new THREE.Mesh(petalGeo, outerMat);
      petal.scale.setScalar(scaleMult * (isSpecial ? 1.15 : 1));
      petal.rotation.x = 1.15;
      petal.castShadow = true;
      pHolder.add(petal);
      blossom.add(pHolder);
    }

    const innerCount = isSpecial ? 7 : 5;
    for (let p = 0; p < innerCount; p++) {
      const ang = (p / innerCount) * Math.PI * 2 + 0.3;
      const pHolder = new THREE.Group();
      pHolder.rotation.y = ang;
      const petal = new THREE.Mesh(petalGeo, innerMat);
      petal.scale.setScalar(0.72 * scaleMult * (isSpecial ? 1.12 : 1));
      petal.rotation.x = 0.82;
      pHolder.add(petal);
      blossom.add(pHolder);
    }

    const center = new THREE.Mesh(centerGeo, centerMat);
    center.scale.set(scaleMult, 0.65 * scaleMult, scaleMult);
    center.position.y = 0.04 * scaleMult;
    blossom.add(center);

    blossom.scale.setScalar(0.001);
    flower.add(blossom);

    flower.scale.setScalar(0.001);
    group.add(flower);

    if (isSpecial) {
      group.visible = false;
      group.scale.setScalar(0.001);
      specialGroup = group;
    }

    scene.add(group);
    // Exact world coordinates above the grown flower's top petals
    const tipWorldPos = new THREE.Vector3(x, y + 0.04 + 1.6 * scaleMult, z);
    potMap.set(id, { group, flower, blossom, sparkle, bloomed: false, tipWorldPos });
    swayObjects.push({ obj: flower, phase: x, amp: 0.04 });
    return { group, tipWorldPos };
  }

  smallPotDefs.forEach((def) => createFlowerPot(def));

  // 6th Big Special Flower (hidden until all 5 small flowers are clicked!)
  createFlowerPot({
    id: 'pot-special',
    x: -0.35,
    z: 0.35,
    colors: [0xeb788c, 0xfbe2c4],
    isSpecial: true,
  });

  // Shaped 4-Wing Butterflies
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.16, 0.22, 0.28, 0.16, 0.24, 0.02);
  wingShape.bezierCurveTo(0.22, -0.06, 0.12, -0.18, 0.04, -0.15);
  wingShape.lineTo(0, 0);
  const butterflyWingGeo = track(new THREE.ShapeGeometry(wingShape));
  const bodyGeo = track(new THREE.CapsuleGeometry(0.018, 0.16, 4, 6));
  const bodyMat = track(new THREE.MeshStandardMaterial({ color: 0x3b3530, roughness: 0.8 }));

  const bfColors = [0x7bbfb8, 0xf6e299, 0xfff5e4];
  const bfConfigs = [
    { id: 'butterfly-0', cx: 1.5, cz: 0.4, ry: 1.35, radius: 1.3, speed: 0.72 },
    { id: 'butterfly-1', cx: -1.5, cz: 0.5, ry: 1.55, radius: 1.45, speed: 0.6 },
    { id: 'butterfly-2', cx: 0.2, cz: -0.9, ry: 1.8, radius: 1.65, speed: 0.54 },
  ];

  bfConfigs.forEach((cfg, idx) => {
    const bfGroup = new THREE.Group();
    const wingMat = track(
      new THREE.MeshStandardMaterial({
        color: bfColors[idx],
        side: THREE.DoubleSide,
        roughness: 0.4,
      })
    );

    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.x = Math.PI / 2;
    bfGroup.add(body);

    const leftWing = new THREE.Mesh(butterflyWingGeo, wingMat);
    leftWing.rotation.x = -Math.PI / 2;
    leftWing.scale.x = -1;

    const rightWing = new THREE.Mesh(butterflyWingGeo, wingMat);
    rightWing.rotation.x = -Math.PI / 2;

    const hitSphere = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.48, 8, 8)),
      track(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitSphere.userData.interactId = cfg.id;

    bfGroup.add(leftWing, rightWing, hitSphere);
    scene.add(bfGroup);
    interactiveMeshes.push(hitSphere);
    butterflies.push({ ...cfg, group: bfGroup, leftWing, rightWing, phase: idx * 2.1 });
  });

  // Clearly Visible Subtle Golden Secret Star tucked near far left fern edge
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.22 : 0.095;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const starGeo = track(
    new THREE.ExtrudeGeometry(starShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  starGeo.center();
  const starMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf7df86,
      emissive: 0xf2c94c,
      emissiveIntensity: 0.8,
      roughness: 0.22,
    })
  );
  const starX = -3.1;
  const starZ = -1.65;
  const starBaseY = getTerrainHeight(starX, starZ) + 0.45;
  secretStarGroup = new THREE.Group();
  secretStarGroup.position.set(starX, starBaseY, starZ);
  const starMesh = new THREE.Mesh(starGeo, starMat);
  const starHit = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.5, 8, 8)),
    track(new THREE.MeshBasicMaterial({ visible: false }))
  );
  starHit.userData.interactId = 'secret-star';
  secretStarGroup.add(starMesh, starHit);
  scene.add(secretStarGroup);
  interactiveMeshes.push(starHit);

  // Soft Round Golden Sun-Dust Motes (no sharp square pixels!)
  const particleCount = 65;
  const pPositions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    pPositions[i * 3] = (Math.random() - 0.5) * 11;
    pPositions[i * 3 + 1] = 0.25 + Math.random() * 3.6;
    pPositions[i * 3 + 2] = (Math.random() - 0.5) * 7.5;
  }
  const pGeo = track(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const pMat = track(
    new THREE.PointsMaterial({
      map: sparkleTex,
      color: 0xfff3c4,
      size: 0.24,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  // Raycaster & Camera Sway
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const targetCamOffset = { x: 0, y: 0 };

  function getPointerNDC(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function handlePointerMove(e) {
    getPointerNDC(e);
    targetCamOffset.x = pointer.x * 0.4;
    targetCamOffset.y = pointer.y * 0.18;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    canvas.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  }

  function handlePointerDown(e) {
    getPointerNDC(e);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const id = hitObj.userData.interactId;
      if (!id) return;
      const worldPos = new THREE.Vector3();
      hitObj.getWorldPosition(worldPos);
      worldPos.y += id.startsWith('pot-') ? 0.55 : 0.28;
      handleObjectActivation(id, worldPos);
    }
  }

  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerdown', handlePointerDown);

  function handleResize() {
    if (!renderer || !camera) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.fov = camera.aspect < 1.15 ? 53 : 39;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', handleResize);

  const clock = new THREE.Clock();
  const reduced = isReducedMotion();

  function animate() {
    animFrameId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    if (!reduced) {
      camera.position.x += (targetCamOffset.x - camera.position.x) * 0.04;
      camera.position.y += (4.45 + targetCamOffset.y - camera.position.y) * 0.04;
      camera.lookAt(0, 0.55, -0.35);

      swayObjects.forEach((item) => {
        item.obj.rotation.z = Math.sin(t * 1.45 + item.phase) * item.amp;
      });

      waterRipples.forEach((r) => {
        const cycle = (t * 0.5 + r.phase) % 2;
        r.mesh.scale.setScalar(1 + cycle * 1.4);
        r.mesh.material.opacity = Math.max(0, 0.45 * (1 - cycle / 2));
      });

      potMap.forEach((entry) => {
        if (entry.sparkle.visible) {
          const pulse = (entry.group === specialGroup ? 0.55 : 0.36) + Math.sin(t * 3.0) * 0.07;
          entry.sparkle.scale.setScalar(pulse);
          entry.sparkle.position.y = (entry.group === specialGroup ? 0.85 : 0.62) + Math.sin(t * 2.2) * 0.06;
        }
      });

      butterflies.forEach((bf) => {
        const angle = t * bf.speed + bf.phase;
        bf.group.position.x = bf.cx + Math.sin(angle) * bf.radius;
        bf.group.position.z = bf.cz + Math.sin(angle * 2) * (bf.radius * 0.45);
        bf.group.position.y = bf.ry + Math.sin(t * 2.2 + bf.phase) * 0.22;
        bf.group.rotation.y = Math.cos(angle) * 0.85;

        const flap = Math.sin(t * 14 + bf.phase) * 0.72;
        bf.leftWing.rotation.z = -flap;
        bf.rightWing.rotation.z = flap;
      });

      if (secretStarGroup) {
        secretStarGroup.rotation.y = 0.25 + Math.sin(t * 0.9) * 0.35;
        secretStarGroup.position.y = starBaseY + Math.sin(t * 2.1) * 0.08;
      }

      if (particles) {
        const arr = particles.geometry.attributes.position.array;
        for (let i = 0; i < particleCount; i++) {
          arr[i * 3 + 1] += 0.0028;
          if (arr[i * 3 + 1] > 3.9) arr[i * 3 + 1] = 0.25;
        }
        particles.geometry.attributes.position.needsUpdate = true;
      }
    }

    renderer.render(scene, camera);
  }
  animate();

  function dispose() {
    if (animFrameId) cancelAnimationFrame(animFrameId);
    canvas.removeEventListener('pointermove', handlePointerMove);
    canvas.removeEventListener('pointerdown', handlePointerDown);
    window.removeEventListener('resize', handleResize);
    disposables.forEach((d) => {
      if (typeof d.dispose === 'function') d.dispose();
    });
    if (renderer) renderer.dispose();
  }

  window.addEventListener('pagehide', dispose, { once: true });

  return {
    getProgress: () => ({
      smallCount: clickedSmallPots.size,
      totalSmall: SMALL_POT_COUNT,
      specialUnlocked,
      specialBloomed,
      hasWebGL,
    }),
    dispose,
  };
}
