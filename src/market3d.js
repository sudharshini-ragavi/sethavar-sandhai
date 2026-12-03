import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

export function createMarketScene(container) {
  if (!container) return;

  // ==========================================
  // SCENE
  // ==========================================

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#080d1c');
  scene.fog = new THREE.Fog('#080d1c', 18, 55);

  // ==========================================
  // CHARACTER LOADER
  // ==========================================

  const characterLoader = new GLTFLoader();
  characterLoader.setMeshoptDecoder(MeshoptDecoder);

  const modelCache = new Map();
  const animatedCharacters = [];

  const CDN_BASE =
    'https://raw.githubusercontent.com/sudharshini-ragavi/sethavar-assets/main/';
  const LOCAL_BASE = '/models/characters/';

  function loadModel(file) {
    if (!modelCache.has(file)) {
      const promise = fetch(LOCAL_BASE + file, { method: 'HEAD' })
        .then((res) => {
          const url = res.ok ? LOCAL_BASE + file : CDN_BASE + file;
          return new Promise((resolve, reject) =>
            characterLoader.load(url, resolve, undefined, reject)
          );
        })
        .catch(() =>
          new Promise((resolve, reject) =>
            characterLoader.load(CDN_BASE + file, resolve, undefined, reject)
          )
        );
      modelCache.set(file, promise);
    }
    return modelCache.get(file);
  }

  let onCharacterSettled = () => {};  // no-op stub; replaced inside buildScene

  // ==========================================
  // TAMIL FONT CONSTANTS
  // ==========================================

  const TAMIL_FONT_FAMILY = 'NotoSansTamil';
  const TAMIL_FONT_URL =
    'url(https://fonts.gstatic.com/s/notosanstamil/v35/' +
    'ieVc2YdFI3GCY6SyQy1KfStzYKZgzN1z4LKDbeZce-0429tBManUktuex7vGo70RqKDt_EvT.woff2)';
  const TAMIL_FONT_TIMEOUT_MS = 5000;

  const shopTamilNames = [
    'மண்பாண்டக் கடை',
    'நெசவாளர் கூடம்',
    'இரும்புப் பட்டறை',
    'மலர் மற்றும் மாலை கடை',
    'பாரம்பரிய உணவுக் கடை',
    'கைவினைப் பொருட்கள் கடை',
  ];

  const shopEnglishNames = [
    'Mann Paanda Kadai',
    'Nesavalar Kudam',
    'Irumbu Pattarai',
    'Malar Malai Kadai',
    'Parampariya Unavu Kadai',
    'Kaivina Porul Kadai',
  ];

  // ==========================================
  // TAMIL FONT LOADER
  // ==========================================

  async function loadTamilFont() {
    const face = new FontFace(TAMIL_FONT_FAMILY, TAMIL_FONT_URL);
    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Tamil font timeout')), TAMIL_FONT_TIMEOUT_MS)
    );
    try {
      const loaded = await Promise.race([face.load(), timeout]);
      document.fonts.add(loaded);
      return true;
    } catch {
      console.warn('Tamil font unavailable — falling back to English sign names.');
      return false;
    }
  }

  // ==========================================
  // SIGN TEXTURE CREATOR
  // ==========================================

  function createSignTexture(index, tamilAvailable) {
    const signCanvas = document.createElement('canvas');
    signCanvas.width  = 1024;
    signCanvas.height = 256;
    const ctx = signCanvas.getContext('2d');

    // Wooden background
    ctx.fillStyle = '#704326';
    ctx.fillRect(0, 0, 1024, 256);

    // Decorative golden border
    ctx.strokeStyle = '#e5b45c';
    ctx.lineWidth = 12;
    ctx.strokeRect(18, 18, 988, 220);

    // Inner border
    ctx.strokeStyle = '#bd8b48';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, 960, 192);

    ctx.fillStyle = '#ffe1a0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#2b160c';
    ctx.shadowBlur = 5;

    const label = shopTamilNames[index];
    const fontFamily = tamilAvailable
      ? `"${TAMIL_FONT_FAMILY}", "Noto Sans Tamil", "Latha", "Tamil MN", sans-serif`
      : `"Noto Sans Tamil", "Latha", "Tamil MN", sans-serif`;

    let fontSize = 76;
    ctx.font = `bold ${fontSize}px ${fontFamily}`;
    while (ctx.measureText(label).width > 900 && fontSize > 38) {
      fontSize -= 2;
      ctx.font = `bold ${fontSize}px ${fontFamily}`;
    }

    ctx.fillText(label, 512, 128);

    const texture = new THREE.CanvasTexture(signCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  // ==========================================
  // CUSTOMER ROUTE VARIATIONS
  // ==========================================

  const customerRoutes = [
    [
      [-10.2, -8.0],
      [-10.2, -5.5],
      [-10.2, -3.0],
      [-9.2, -2.1],
      [-7.0, -2.1],
      [-4.8, -2.1],
      [-3.7, -3.1],
      [-3.7, -5.2],
      [-3.7, -7.4],
      [-5.0, -8.2],
      [-7.5, -8.2],
      [-9.5, -8.2],
      [-10.2, -8.0],
    ],
    [
      [-10.6, -7.8],
      [-10.6, -5.0],
      [-10.6, -2.6],
      [-9.4, -1.7],
      [-7.0, -1.7],
      [-4.6, -1.7],
      [-3.3, -2.8],
      [-3.3, -5.2],
      [-3.3, -7.8],
      [-4.8, -8.6],
      [-7.2, -8.6],
      [-9.5, -8.6],
      [-10.6, -7.8],
    ],
    [
      [-10.0, -7.5],
      [-10.0, -5.0],
      [-10.0, -2.9],
      [-9.0, -2.4],
      [-7.0, -2.4],
      [-4.9, -2.4],
      [-4.0, -3.4],
      [-4.0, -5.2],
      [-4.0, -7.5],
      [-5.0, -7.9],
      [-7.5, -7.9],
      [-9.2, -7.9],
      [-10.0, -7.5],
    ],
    [
      [3.4, -8.2],
      [3.4, -5.8],
      [3.4, -3.2],
      [4.5, -2.1],
      [7.0, -2.1],
      [9.7, -2.1],
      [10.7, -3.2],
      [10.7, -5.4],
      [10.7, -7.8],
      [9.5, -8.4],
      [7.0, -8.4],
      [4.8, -8.4],
      [3.4, -8.2],
    ],
    [
      [3.1, -8.4],
      [3.1, -5.8],
      [3.1, -3.0],
      [4.2, -1.7],
      [6.8, -1.7],
      [9.8, -1.7],
      [11.0, -2.9],
      [11.0, -5.3],
      [11.0, -8.1],
      [9.7, -8.7],
      [7.0, -8.7],
      [4.7, -8.7],
      [3.1, -8.4],
    ],
    [
      [3.7, -8.0],
      [3.7, -5.5],
      [3.7, -3.3],
      [4.8, -2.4],
      [7.0, -2.4],
      [9.5, -2.4],
      [10.3, -3.4],
      [10.3, -5.5],
      [10.3, -7.7],
      [9.2, -8.0],
      [7.0, -8.0],
      [5.0, -8.0],
      [3.7, -8.0],
    ],
    [
      [-3.4, 3.2],
      [-3.4, 5.0],
      [-3.4, 7.0],
      [-3.4, 8.7],
      [-1.8, 8.7],
      [0, 8.7],
      [1.8, 8.7],
      [3.4, 8.7],
      [3.4, 6.5],
      [3.4, 4.5],
      [2.5, 3.2],
      [0, 3.2],
      [-2.0, 3.2],
      [-3.4, 3.2],
    ],
    [
      [3.6, 3.0],
      [3.6, 5.0],
      [3.6, 7.0],
      [3.6, 8.9],
      [1.8, 8.9],
      [0, 8.9],
      [-1.8, 8.9],
      [-3.6, 8.9],
      [-3.6, 6.5],
      [-3.6, 4.5],
      [-2.5, 3.0],
      [0, 3.0],
      [2.0, 3.0],
      [3.6, 3.0],
    ],
    [
      [-3.2, 8.5],
      [-3.2, 6.5],
      [-3.2, 4.5],
      [-2.2, 3.5],
      [0, 3.5],
      [2.2, 3.5],
      [3.2, 4.5],
      [3.2, 6.5],
      [3.2, 8.5],
      [1.5, 8.5],
      [-1.5, 8.5],
      [-3.2, 8.5],
    ],
    [
      [-1.8, -10],
      [-2.0, -7],
      [-2.0, -3],
      [2.0, -3],
      [2.0, -7],
      [1.8, -10],
      [-1.8, -10],
    ],
    [
      [-9.8, -2.0],
      [-8.0, -1.9],
      [-6.0, -1.9],
      [-4.2, -1.9],
      [-3.5, -3.0],
      [-3.5, -5.0],
      [-3.5, -7.5],
      [-5.0, -8.0],
      [-7.5, -8.0],
      [-9.8, -8.0],
      [-9.8, -2.0],
    ],
    [
      [-10.8, -7.8],
      [-10.8, -5.5],
      [-10.8, -3.0],
      [-9.8, -1.6],
      [-7.0, -1.6],
      [-4.5, -1.6],
      [-3.1, -2.8],
      [-3.1, -5.0],
      [-3.1, -7.8],
      [-5.0, -8.8],
      [-8.0, -8.8],
      [-10.8, -7.8],
    ],
    [
      [3.0, -8.2],
      [3.0, -5.5],
      [3.0, -3.0],
      [4.2, -1.6],
      [6.5, -1.6],
      [9.8, -1.6],
      [11.2, -3.0],
      [11.2, -5.5],
      [11.2, -8.2],
      [9.5, -8.8],
      [6.5, -8.8],
      [3.0, -8.2],
    ],
    [
      [3.6, -8.5],
      [3.6, -6.0],
      [3.6, -3.4],
      [4.8, -2.3],
      [7.0, -2.3],
      [9.5, -2.3],
      [10.5, -3.4],
      [10.5, -5.8],
      [10.5, -8.3],
      [8.8, -8.8],
      [6.0, -8.8],
      [3.6, -8.5],
    ],
    [
      [-3.8, 3.0],
      [-3.8, 5.0],
      [-3.8, 7.0],
      [-3.8, 9.0],
      [-1.8, 9.0],
      [0, 9.0],
      [1.8, 9.0],
      [3.8, 9.0],
      [3.8, 6.5],
      [3.8, 4.5],
      [2.5, 3.0],
      [0, 3.0],
      [-2.0, 3.0],
      [-3.8, 3.0],
    ],
  ];

  // ==========================================
  // BUILD A COMPLETE THREE-SHOP ROUTE
  // ==========================================

  function buildAllShopRoute(customerIndex) {
    const variation = customerIndex % 3;

    const potterRoute = customerRoutes[variation];
    const weaverRoute = customerRoutes[3 + variation];
    const blacksmithRoute = customerRoutes[6 + variation];

    const potterToWeaver = [
      potterRoute[potterRoute.length - 1],

      // Detour to the Flower & Garland Stall
      [-12.0, -8.0],
      [-17.2, -8.0],
      [-17.2, -2.2],
      [-14.0, -2.2],
      [-17.2, -2.2],
      [-17.2, -8.0],
      [-12.0, -8.0],

      // Main walkway toward the Weaver's Courtyard
      [-7.5, -8.2],
      [-4.5, -8.2],
      [-2.0, -7.0],
      [-2.0, -3.0],
      [2.0, -3.0],
      [2.0, -7.0],

      // Detour to the Traditional Snacks Stall
      [12.0, -8.0],
      [17.2, -8.0],
      [17.2, -2.2],
      [14.0, -2.2],
      [17.2, -2.2],
      [17.2, -8.0],
      [12.0, -8.0],

      weaverRoute[0],
    ];

    const weaverToBlacksmith = [
      weaverRoute[weaverRoute.length - 1],
      [2.0, -8.0],
      [2.0, -5.0],
      [2.0, -2.0],
      [2.0, 1.0],
      [2.0, 3.0],
      [0, 3.2],
      blacksmithRoute[0],
    ];

    const blacksmithToPotter = [
      blacksmithRoute[blacksmithRoute.length - 1],

      // Detour to the Basketry & Handicrafts Stall
      [3.2, 11.5],
      [3.2, 15.0],
      [3.2, 16.3],
      [0.0, 16.3],
      [-3.2, 16.3],
      [-3.2, 15.0],
      [-3.2, 11.5],
      [-2.0, 8.7],

      // Return through the central market walkway
      [-2.0, 3.2],
      [-2.0, 1.0],
      [-2.0, -2.0],
      [-2.0, -5.0],
      [-2.0, -7.0],
      [-5.0, -8.0],
      potterRoute[0],
    ];

    const completeRoute = [];

    function appendRoute(points) {
      points.forEach((point) => {
        const previous = completeRoute[completeRoute.length - 1];

        if (
          !previous ||
          Math.hypot(previous[0] - point[0], previous[1] - point[1]) > 0.05
        ) {
          completeRoute.push([...point]);
        }
      });
    }

    appendRoute(potterRoute);
    appendRoute(potterToWeaver.slice(1));
    appendRoute(weaverRoute.slice(1));
    appendRoute(weaverToBlacksmith.slice(1));
    appendRoute(blacksmithRoute.slice(1));
    appendRoute(blacksmithToPotter.slice(1));

    if (completeRoute.length > 1) {
      const first = completeRoute[0];
      const last = completeRoute[completeRoute.length - 1];

      if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.05) {
        completeRoute.pop();
      }
    }

    const shift = Math.floor((customerIndex * completeRoute.length) / 15);

    const rotatedRoute = [
      ...completeRoute.slice(shift),
      ...completeRoute.slice(0, shift),
    ];

    rotatedRoute.push([...rotatedRoute[0]]);

    return rotatedRoute;
  }

  // ==========================================
  // FIND ALL THREE STALL VIEWING POINTS
  // ==========================================

  function getCustomerVisits(path) {
    const viewingSpots = [
      {
        shop: 'potter',
        x: -7,
        z: -2.1,
        lookAt: { x: -7, z: -5 },
      },
      {
        shop: 'weaver',
        x: 7,
        z: -2.1,
        lookAt: { x: 7, z: -5 },
      },
      {
        shop: 'blacksmith',
        x: 0,
        z: 3.2,
        lookAt: { x: 0, z: 6 },
      },
      {
        shop: 'flower',
        x: -14,
        z: -2.2,
        lookAt: { x: -14, z: -5 },
      },
      {
        shop: 'snacks',
        x: 14,
        z: -2.2,
        lookAt: { x: 14, z: -5 },
      },
      {
        shop: 'basketry',
        x: 0,
        z: 16.3,
        lookAt: { x: 0, z: 19 },
      },
    ];

    return viewingSpots
      .map((spot) => {
        let best = null;

        path.forEach(([x, z], waypoint) => {
          const distance = Math.hypot(x - spot.x, z - spot.z);

          if (!best || distance < best.distance) {
            best = {
              waypoint,
              distance,
              shop: spot.shop,
              lookAt: spot.lookAt,
            };
          }
        });

        if (!best || best.distance > 1.25) {
          console.warn(`Could not find viewing point for ${spot.shop}.`);
          return null;
        }

        return best;
      })
      .filter(Boolean);
  }

  // ==========================================
  // MARKET CHARACTERS
  // ==========================================

  const marketCharacters = [
    {
      file: 'Female_Adult_11.glb',
      name: 'Potter shopkeeper',
      role: 'potter',
      x: -7,
      z: -4.8,
      rotation: Math.PI,
      phase: 1,
    },
    {
      file: 'Male_Adult_11.glb',
      name: 'Weaver shopkeeper',
      role: 'weaver',
      x: 7,
      z: -5,
      rotation: Math.PI,
      phase: 3,
    },
    {
      file: 'Male_Adult_17.glb',
      name: 'Blacksmith',
      role: 'blacksmith',
      x: 0,
      z: 6,
      rotation: Math.PI,
      phase: 5,
    },
    {
      file: 'Female_Adult_11.glb',
      name: 'Flower shopkeeper',
      role: 'flowerVendor',
      x: -14,
      z: -5,
      rotation: Math.PI,
      phase: 7,
    },
    {
      file: 'Male_Adult_02.glb',
      name: 'Traditional snacks shopkeeper',
      role: 'snackVendor',
      x: 14,
      z: -5,
      rotation: Math.PI,
      phase: 9,
    },
    {
      file: 'Female_Adult_01.glb',
      name: 'Basketry shopkeeper',
      role: 'basketVendor',
      x: 0,
      z: 19,
      rotation: Math.PI,
      phase: 11,
    },

    ...Array.from({ length: 15 }, (_, i) => {
      const path = buildAllShopRoute(i);
      const visits = getCustomerVisits(path);

      return {
        file: ['Female_Adult_01.glb', 'Male_Adult_02.glb', 'Male_Adult_16.glb'][
          i % 3
        ],
        name: `Customer ${i + 1}`,
        role: 'customer',
        phase: i,
        path,
        visits,
      };
    }),
  ];

  // ==========================================
  // BONE HELPERS
  // ==========================================

  function findBone(character, names) {
    for (const name of names) {
      const bone = character.getObjectByName(name);
      if (bone?.isBone) return bone;
    }
    return null;
  }

  function createBoneData(character, names) {
    const bone = findBone(character, names);
    return bone ? { bone, original: bone.rotation.clone() } : null;
  }

  function animateBone(data, x = 0, y = 0, z = 0) {
    if (!data) return;

    const { bone, original } = data;

    bone.rotation.set(
      original.x + x,
      original.y + y,
      original.z + z,
      bone.rotation.order
    );
  }

  // ==========================================
  // PROP MATERIALS
  // ==========================================

  const propMaterials = {
    clay: new THREE.MeshStandardMaterial({
      color: '#b96e48',
      roughness: 0.75,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: '#704326',
      roughness: 0.8,
    }),
    metal: new THREE.MeshStandardMaterial({
      color: '#929ba5',
      metalness: 0.75,
      roughness: 0.3,
    }),
    fabric: new THREE.MeshStandardMaterial({
      color: '#c18b48',
      roughness: 0.9,
    }),
  };

  function createClayPot() {
    const points = [
      [0.02, 0],
      [0.12, 0.03],
      [0.19, 0.13],
      [0.23, 0.29],
      [0.18, 0.43],
      [0.09, 0.48],
      [0.08, 0.52],
      [0.12, 0.54],
    ].map(([r, y]) => new THREE.Vector2(r, y));

    const pot = new THREE.Mesh(
      new THREE.LatheGeometry(points, 24),
      propMaterials.clay
    );

    pot.castShadow = true;

    const group = new THREE.Group();
    group.add(pot);

    return group;
  }

  function createWeavingShuttle() {
    const group = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.09, 0.09),
      propMaterials.wood
    );

    const thread = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.11, 12),
      propMaterials.fabric
    );

    thread.rotation.z = Math.PI / 2;

    group.add(body, thread);

    return group;
  }

  function createHammer() {
    const group = new THREE.Group();

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.045, 0.65, 10),
      propMaterials.wood
    );

    handle.position.y = -0.2;

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.17, 0.19),
      propMaterials.metal
    );

    head.position.y = 0.16;

    group.add(handle, head);

    return group;
  }

  function attachPropToHand(character, side, prop, role) {
    const names =
      side === 'right'
        ? ['Bip01_R_Hand', 'Bip01_RightHand', 'RightHand']
        : ['Bip01_L_Hand', 'Bip01_LeftHand', 'LeftHand'];

    const hand = findBone(character, names);

    if (!hand) {
      console.warn(`${role}: hand bone not found.`);
      return null;
    }

    hand.add(prop);
    prop.position.set(0, -0.09, 0.07);
    prop.rotation.set(-0.15, 0, -0.2);
    prop.scale.setScalar(1);

    return prop;
  }

  // ==========================================
  // CHARACTER ANIMATION SETUP
  // ==========================================

  function prepareCharacterAnimation(character, info) {
    const bones = {
      head: createBoneData(character, ['Bip01_Head', 'Head']),
      neck: createBoneData(character, ['Bip01_Neck', 'Neck']),
      spine: createBoneData(character, ['Bip01_Spine', 'Spine']),
      spine1: createBoneData(character, ['Bip01_Spine1', 'Spine1']),

      rightArm: createBoneData(character, [
        'Bip01_R_UpperArm',
        'Bip01_RightUpperArm',
        'RightArm',
      ]),
      leftArm: createBoneData(character, [
        'Bip01_L_UpperArm',
        'Bip01_LeftUpperArm',
        'LeftArm',
      ]),

      rightForearm: createBoneData(character, [
        'Bip01_R_Forearm',
        'Bip01_R_ForeArm',
        'Bip01_RightForeArm',
      ]),
      leftForearm: createBoneData(character, [
        'Bip01_L_Forearm',
        'Bip01_L_ForeArm',
        'LeftForeArm',
      ]),

      rightThigh: createBoneData(character, [
        'Bip01_R_Thigh',
        'Bip01_R_UpperLeg',
        'Bip01_RightUpLeg',
        'RightUpLeg',
      ]),
      leftThigh: createBoneData(character, [
        'Bip01_L_Thigh',
        'Bip01_L_UpperLeg',
        'Bip01_LeftUpLeg',
        'LeftUpLeg',
      ]),

      rightCalf: createBoneData(character, [
        'Bip01_R_Calf',
        'Bip01_R_LowerLeg',
        'Bip01_RightLeg',
        'RightLeg',
      ]),
      leftCalf: createBoneData(character, [
        'Bip01_L_Calf',
        'Bip01_L_LowerLeg',
        'Bip01_LeftLeg',
        'LeftLeg',
      ]),

      rightFoot: createBoneData(character, [
        'Bip01_R_Foot',
        'Bip01_RightFoot',
        'RightFoot',
      ]),
      leftFoot: createBoneData(character, [
        'Bip01_L_Foot',
        'Bip01_LeftFoot',
        'LeftFoot',
      ]),
    };

    const data = {
      character,
      name: info.name,
      role: info.role,
      phase: info.phase,
      baseY: character.position.y,
      bones,
      path: info.path || null,
      waypoint: 1,

      speed:
        (0.65 + (info.phase % 4) * 0.1) *
        (0.88 + ((info.phase * 37) % 9) * 0.03),

      walkTime: info.phase * 0.7,
      isMoving: false,

      visits: info.visits || [],
      currentVisit: null,

      pauseTimer: 0,
      pauseDuration: 2.5 + (info.phase % 3) * 0.65,
      pauseElapsed: 0,

      observationPhase: info.phase * 1.91,
      observationSpeed: 0.75 + (info.phase % 4) * 0.13,

      prop: null,
    };

    // Potter no longer holds a finished pot.
    // Her hands remain free to work on the pottery wheel.

    if (info.role === 'weaver') {
      data.prop = attachPropToHand(
        character,
        'right',
        createWeavingShuttle(),
        info.name
      );
    }

    if (info.role === 'blacksmith') {
      data.prop = attachPropToHand(
        character,
        'right',
        createHammer(),
        info.name
      );
    }

    animatedCharacters.push(data);

    console.log(`${info.name} animation prepared.`);
  }

  // ==========================================
  // LOAD CHARACTERS
  // ==========================================

  function createFallbackCharacter(info) {
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.8 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.25), bodyMat);
    torso.position.y = 0.9;
    group.add(torso);

    const headMat = new THREE.MeshStandardMaterial({ color: '#e8c49a', roughness: 0.7 });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), headMat);
    head.position.y = 1.45;
    group.add(head);

    const startX = info.path ? info.path[0][0] : info.x;
    const startZ = info.path ? info.path[0][1] : info.z;
    group.position.set(startX, 0, startZ);
    group.rotation.y = info.rotation ?? 0;

    scene.add(group);

    if (info.role === 'customer') {
      animatedCharacters.push({
        character: group,
        name: info.name,
        role: info.role,
        phase: info.phase,
        baseY: 0,
        bones: {},
        walkTime: info.phase * 0.7,
        isMoving: false,
        path: info.path ?? [],
        waypoint: 1,
        visits: info.visits ?? [],
        currentVisit: null,
        pauseTimer: 0,
        pauseDuration: 3.0,
        pauseElapsed: 0,
        speed: (0.65 + (info.phase % 4) * 0.1) * (0.88 + ((info.phase * 37) % 9) * 0.03),
        observationSpeed: 1.0,
        observationPhase: 0,
      });
    }

    return group;
  }

  async function loadMarketCharacter(info) {
    try {
      const gltf = await loadModel(info.file);
      const model = cloneSkeleton(gltf.scene);

      model.updateMatrixWorld(true);

      const originalBox = new THREE.Box3().setFromObject(model);
      const originalSize = originalBox.getSize(new THREE.Vector3());

      if (originalSize.y <= 0) {
        console.error(`${info.name}: invalid model dimensions.`);
        return;
      }

      const characterRoot = new THREE.Group();
      characterRoot.add(model);

      // The three newer vendor models have shorter-looking proportions.
      // Increase only their normalized height so they visually match the
      // original shopkeepers; customers and the original vendors stay unchanged.
      const isNewShopkeeper =
        info.role === 'flowerVendor' ||
        info.role === 'snackVendor' ||
        info.role === 'basketVendor';
      const targetHeight = isNewShopkeeper ? 1.45 : 1.3;
      const scaleFactor = targetHeight / originalSize.y;

      model.scale.multiplyScalar(scaleFactor);

      model.updateMatrixWorld(true);
      characterRoot.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(characterRoot);
      const scaledSize = scaledBox.getSize(new THREE.Vector3());

      if (scaledSize.y > 0) {
        const correction = targetHeight / scaledSize.y;
        model.scale.multiplyScalar(correction);
      }

      model.updateMatrixWorld(true);
      characterRoot.updateMatrixWorld(true);

      const finalBox = new THREE.Box3().setFromObject(characterRoot);
      const finalSize = finalBox.getSize(new THREE.Vector3());
      const center = finalBox.getCenter(new THREE.Vector3());

      const startX = info.path ? info.path[0][0] : info.x;
      const startZ = info.path ? info.path[0][1] : info.z;

      characterRoot.position.set(
        startX - center.x,
        -finalBox.min.y,
        startZ - center.z
      );

      characterRoot.rotation.y = info.rotation ?? 0;
      characterRoot.updateMatrixWorld(true);

      characterRoot.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      scene.add(characterRoot);

      prepareCharacterAnimation(characterRoot, info);

      console.log(`${info.name} FINAL HEIGHT: ${finalSize.y.toFixed(3)} units`);
      onCharacterSettled();
    } catch (error) {
      console.error(`Could not load ${info.file}:`, error);
      createFallbackCharacter(info);
      onCharacterSettled();
    }
  }

  // ==========================================
  // CUSTOMER MOVEMENT
  // ==========================================

  function updateCustomerMovement(data, delta) {
    if (!data.path || data.path.length < 2) return;

    if (data.pauseTimer > 0) {
      data.pauseTimer = Math.max(0, data.pauseTimer - delta);
      data.pauseElapsed += delta;

      data.isMoving = false;

      if (data.currentVisit?.lookAt) {
        const dx = data.currentVisit.lookAt.x - data.character.position.x;
        const dz = data.currentVisit.lookAt.z - data.character.position.z;

        const targetRotation = Math.atan2(dx, dz);

        const difference = Math.atan2(
          Math.sin(targetRotation - data.character.rotation.y),
          Math.cos(targetRotation - data.character.rotation.y)
        );

        data.character.rotation.y += difference * Math.min(1, delta * 3.5);
      }

      return;
    }

    const target = data.path[data.waypoint];

    const dx = target[0] - data.character.position.x;
    const dz = target[1] - data.character.position.z;

    const distance = Math.hypot(dx, dz);

    if (distance < 0.18) {
      const reachedWaypoint = data.waypoint;

      data.waypoint = (data.waypoint + 1) % data.path.length;

      const visit = data.visits.find(
        (item) => item.waypoint === reachedWaypoint
      );

      if (visit) {
        data.currentVisit = visit;
        data.pauseTimer = data.pauseDuration;
        data.pauseElapsed = 0;
        data.isMoving = false;

        console.log(`${data.name} is visiting ${visit.shop}.`);

        return;
      }

      data.isMoving = false;
      return;
    }

    const directionX = dx / distance;
    const directionZ = dz / distance;

    let steerX = directionX;
    let steerZ = directionZ;
    let sideStep = 0;

    for (const other of animatedCharacters) {
      if (other === data || other.role !== 'customer' || !other.character) {
        continue;
      }

      const offsetX = other.character.position.x - data.character.position.x;
      const offsetZ = other.character.position.z - data.character.position.z;

      const separation = Math.hypot(offsetX, offsetZ);

      if (separation < 0.001 || separation > 1.55) continue;

      const forwardGap = offsetX * directionX + offsetZ * directionZ;
      const sideGap = Math.abs(offsetX * directionZ - offsetZ * directionX);

      if (forwardGap > -0.15 && forwardGap < 1.35 && sideGap < 0.95) {
        const strength =
          (1 - separation / 1.55) *
          THREE.MathUtils.clamp((1.35 - forwardGap) / 1.5, 0.25, 1);

        sideStep += strength * 0.85;
      }
    }

    steerX += -directionZ * sideStep;
    steerZ += directionX * sideStep;

    const steerLength = Math.hypot(steerX, steerZ) || 1;

    steerX /= steerLength;
    steerZ /= steerLength;

    data.walkTime += delta;

    const naturalPace = 0.94 + Math.sin(data.walkTime * 1.15) * 0.06;
    const step = Math.min(distance, data.speed * naturalPace * delta);

    data.isMoving = step > 0.002;

    if (step > 0) {
      data.character.position.x += steerX * step;
      data.character.position.z += steerZ * step;
    }

    const targetRotation = Math.atan2(steerX, steerZ);

    const difference = Math.atan2(
      Math.sin(targetRotation - data.character.rotation.y),
      Math.cos(targetRotation - data.character.rotation.y)
    );

    data.character.rotation.y += difference * Math.min(1, delta * 4);
  }

  // ==========================================
  // CHARACTER ANIMATIONS
  // ==========================================

  function updateCharacterAnimations(time, delta) {
    animatedCharacters.forEach((data) => {
      const { character, role, phase, bones } = data;
      const t = time + phase * 1.7;

      if (role === 'customer') {
        updateCustomerMovement(data, delta);

        const walkCycle = t * 8;
        const gait = data.isMoving ? Math.sin(walkCycle) : 0;

        animateBone(bones.rightThigh, gait * 0.48);
        animateBone(bones.leftThigh, -gait * 0.48);
        animateBone(bones.rightCalf, Math.max(0, -gait) * 0.65);
        animateBone(bones.leftCalf, Math.max(0, gait) * 0.65);
        animateBone(bones.rightFoot, Math.max(0, gait) * 0.2);
        animateBone(bones.leftFoot, Math.max(0, -gait) * 0.2);

        if (data.isMoving) {
          animateBone(bones.rightArm, -gait * 0.32, 0, 0.04);
          animateBone(bones.leftArm, gait * 0.32, 0, -0.04);
          animateBone(bones.rightForearm, 0.12);
          animateBone(bones.leftForearm, 0.12);
        } else {
          const observationTime =
            data.pauseElapsed * data.observationSpeed + data.observationPhase;

          const armRelaxation = Math.sin(observationTime * 0.85);
          const armShift = Math.sin(observationTime * 0.55 + 1.2);

          animateBone(
            bones.rightArm,
            0.015 * armRelaxation,
            0.012 * armShift,
            0.04 + 0.012 * armShift
          );

          animateBone(
            bones.leftArm,
            -0.012 * armRelaxation,
            -0.012 * armShift,
            -0.04 - 0.012 * armShift
          );

          animateBone(
            bones.rightForearm,
            0.12 + 0.018 * Math.sin(observationTime * 0.7)
          );

          animateBone(
            bones.leftForearm,
            0.12 + 0.016 * Math.sin(observationTime * 0.65 + 1.5)
          );
        }

        if (data.isMoving) {
          character.position.y =
            data.baseY + Math.abs(Math.sin(walkCycle * 2)) * 0.025;
        } else {
          character.position.y = data.baseY;
        }

        if (data.pauseTimer > 0) {
          const observationTime =
            data.pauseElapsed * data.observationSpeed + data.observationPhase;

          const headGlance =
            Math.sin(observationTime * 0.65) * 0.055 +
            Math.sin(observationTime * 0.32 + 1.4) * 0.025;

          const headTilt = Math.sin(observationTime * 0.48 + 0.7) * 0.018;
          const headNod = Math.sin(observationTime * 0.9 + 0.5) * 0.018;

          animateBone(bones.head, headNod, headGlance, headTilt);

          animateBone(
            bones.neck,
            headNod * 0.35,
            headGlance * 0.28,
            headTilt * 0.3
          );

          const breathing = Math.sin(observationTime * 1.25) * 0.012;
          const bodySway = Math.sin(observationTime * 0.42 + 1.1) * 0.012;

          animateBone(bones.spine, breathing, bodySway, 0);
          animateBone(bones.spine1, breathing * 0.65, bodySway * 0.65, 0);
        } else {
          const look = Math.sin(t * 0.8) * 0.08;

          animateBone(bones.head, 0, look, 0.025 * Math.sin(t));
          animateBone(bones.neck, 0, look * 0.25);
          animateBone(bones.spine, Math.sin(walkCycle * 2) * 0.012, 0, 0);
          animateBone(bones.spine1, Math.sin(walkCycle * 2) * 0.008, 0, 0);
        }

        return;
      }

      // ==========================================
      // POTTER - ACTIVE POTTERY MAKING
      // ==========================================

      if (role === 'potter') {
        const working = Math.sin(t * 2.8);

        const shaping = (working + 1) / 2;

        // Gentle alternating hand pressure
        const rightPressure = Math.sin(t * 2.8);
        const leftPressure = Math.sin(t * 2.8 + Math.PI);

        // Small forward and backward working movement
        const handMovement = Math.sin(t * 2.8) * 0.045;

        // RIGHT ARM - REACHING TOWARDS THE CLAY
        animateBone(
          bones.rightArm,
          0.72 + handMovement,
          0.02 + rightPressure * 0.025,
          0.28
        );

        animateBone(bones.rightForearm, -1.05 - shaping * 0.12, 0, 0);

        // LEFT ARM - SUPPORTING THE OTHER SIDE OF THE CLAY
        animateBone(
          bones.leftArm,
          0.72 - handMovement,
          -0.02 + leftPressure * 0.025,
          -0.28
        );

        animateBone(bones.leftForearm, -1.05 - (1 - shaping) * 0.12, 0, 0);

        // LOOK DOWN TOWARDS THE POTTERY
        animateBone(
          bones.head,
          0.24 + Math.sin(t * 1.4) * 0.025,
          Math.sin(t * 0.6) * 0.018,
          0.01
        );

        animateBone(bones.neck, 0.08, 0, 0);

        // SLIGHT FORWARD LEAN
        animateBone(bones.spine, 0.09 + Math.sin(t * 1.4) * 0.015, 0, 0);

        animateBone(bones.spine1, 0.055 + Math.sin(t * 1.4) * 0.01, 0, 0);
      }

      // ==========================================
      // WEAVER
      // ==========================================

      if (role === 'weaver') {
        const weave = Math.sin(t * 3.2);

        animateBone(bones.rightArm, 0.25 + weave * 0.32, 0, 0.18);
        animateBone(bones.leftArm, 0.25 - weave * 0.32, 0, -0.18);

        animateBone(bones.rightForearm, -0.45 - Math.max(0, weave) * 0.25);
        animateBone(bones.leftForearm, -0.45 - Math.max(0, -weave) * 0.25);

        animateBone(bones.head, 0.08, Math.sin(t * 0.8) * 0.08);

        if (data.prop) {
          data.prop.rotation.y = Math.sin(t * 3.2) * 0.3;
        }
      }

      // ==========================================
      // BLACKSMITH
      // ==========================================

      if (role === 'blacksmith') {
        const hammerCycle = (Math.sin(t * 3.2) + 1) / 2;
        const hammerLift = hammerCycle * hammerCycle;

        animateBone(bones.rightArm, -0.25 - hammerLift * 0.75, 0, 0.2);
        animateBone(bones.rightForearm, 0.3 + hammerLift * 0.45);
        animateBone(bones.leftArm, 0.25, 0, -0.12);
        animateBone(bones.leftForearm, -0.35);
        animateBone(bones.head, 0.1);

        if (data.prop) {
          data.prop.rotation.z = -0.3 - hammerLift * 0.65;
        }
      }

      // ==========================================
      // FLOWER SELLER - ARRANGING FLOWERS
      // ==========================================

      if (role === 'flowerVendor') {
        const arranging = Math.sin(t * 2.1);
        const reach = (Math.sin(t * 1.05 + 0.8) + 1) / 2;

        animateBone(bones.rightArm, 0.48 + arranging * 0.13, 0.02, 0.16);
        animateBone(bones.rightForearm, -0.62 - reach * 0.22);
        animateBone(bones.leftArm, 0.42 - arranging * 0.11, -0.02, -0.16);
        animateBone(bones.leftForearm, -0.58 - (1 - reach) * 0.2);
        animateBone(
          bones.head,
          0.16 + Math.sin(t * 0.7) * 0.025,
          Math.sin(t * 0.55) * 0.035
        );
        animateBone(bones.spine, 0.045 + Math.sin(t * 1.4) * 0.012);
      }

      // ==========================================
      // SNACK SELLER - SERVING CUSTOMERS
      // ==========================================

      if (role === 'snackVendor') {
        const serving = (Math.sin(t * 1.7) + 1) / 2;
        const handMotion = Math.sin(t * 1.7) * 0.16;

        animateBone(bones.rightArm, 0.32 + handMotion, 0, 0.12);
        animateBone(bones.rightForearm, -0.78 - serving * 0.2);
        animateBone(bones.leftArm, 0.28 - handMotion * 0.45, 0, -0.12);
        animateBone(bones.leftForearm, -0.62 - (1 - serving) * 0.16);
        animateBone(
          bones.head,
          0.08 + Math.sin(t * 0.8) * 0.025,
          Math.sin(t * 0.6) * 0.045
        );
      }

      // ==========================================
      // BASKETRY SELLER - WEAVING A PALM-LEAF ITEM
      // ==========================================

      if (role === 'basketVendor') {
        const weaving = Math.sin(t * 2.6);
        const working = (Math.sin(t * 1.3 + 0.5) + 1) / 2;

        animateBone(bones.rightArm, 0.52 + weaving * 0.12, 0.02, 0.18);
        animateBone(bones.rightForearm, -0.82 - working * 0.18);
        animateBone(bones.leftArm, 0.5 - weaving * 0.12, -0.02, -0.18);
        animateBone(bones.leftForearm, -0.8 - (1 - working) * 0.18);
        animateBone(
          bones.head,
          0.2 + Math.sin(t * 0.9) * 0.025,
          Math.sin(t * 0.5) * 0.025
        );
        animateBone(bones.spine, 0.065 + Math.sin(t * 1.3) * 0.012);
      }
    });
  }

  // ==========================================
  // CAMERA
  // ==========================================

  const camera = new THREE.PerspectiveCamera(
    55,
    container.clientWidth / Math.max(container.clientHeight, 1),
    0.1,
    100
  );

  const overviewPosition = new THREE.Vector3(13, 10, 17);
  camera.position.copy(overviewPosition);

  // ==========================================
  // RENDERER
  // ==========================================

  const renderer = new THREE.WebGLRenderer({ antialias: true });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  container.appendChild(renderer.domElement);

  // ==========================================
  // OVERVIEW CONTROLS
  // ==========================================

  const controls = new OrbitControls(camera, renderer.domElement);

  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2.05;
  controls.minDistance = 8;
  controls.maxDistance = 30;
  controls.target.set(0, 1, 0);

  // ==========================================
  // FIRST-PERSON WALKING
  // ==========================================

  const walkControls = new PointerLockControls(camera, renderer.domElement);

  walkControls.pointerSpeed = 0.7;

  let walkMode = false;

  const walkButton = document.createElement('button');

  walkButton.textContent = '🚶 Enter the Market';
  walkButton.className = 'walk-market-button';

  Object.assign(walkButton.style, {
    position: 'absolute',
    top: '18px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: '10',
    padding: '12px 22px',
    border: '1px solid #e5b65e',
    borderRadius: '30px',
    background: '#261b13',
    color: '#f5d28d',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
    whiteSpace: 'nowrap',
  });

  container.style.position = 'relative';
  container.appendChild(walkButton);

  const loadingEl = document.createElement('div');
  loadingEl.id = 'market-loading';
  loadingEl.innerHTML = `
    <div class="market-spinner"></div>
    <p>Loading the market…</p>
  `;
  container.appendChild(loadingEl);

  walkButton.addEventListener('click', () => {
    if (walkMode) {
      walkControls.unlock();
      return;
    }

    camera.position.set(0, 1.7, 13);
    camera.lookAt(0, 1.7, 0);

    controls.enabled = false;
    walkControls.lock();
  });

  walkControls.addEventListener('lock', () => {
    walkMode = true;
    walkButton.textContent = '✕ Exit Walk Mode';
    walkButton.style.background = '#704326';
  });

  walkControls.addEventListener('unlock', () => {
    walkMode = false;

    camera.position.copy(overviewPosition);
    controls.target.set(0, 1, 0);
    controls.enabled = true;

    walkButton.textContent = '🚶 Enter the Market';
    walkButton.style.background = '#261b13';

    clearMovement();
  });

  // ==========================================
  // KEYBOARD MOVEMENT
  // ==========================================

  const movement = {
    forward: false,
    backward: false,
    left: false,
    right: false,
  };

  function onKeyDown(event) {
    switch (event.code) {
      case 'KeyW':
      case 'ArrowUp':
        movement.forward = true;
        break;

      case 'KeyS':
      case 'ArrowDown':
        movement.backward = true;
        break;

      case 'KeyA':
      case 'ArrowLeft':
        movement.left = true;
        break;

      case 'KeyD':
      case 'ArrowRight':
        movement.right = true;
        break;
    }
  }

  function onKeyUp(event) {
    switch (event.code) {
      case 'KeyW':
      case 'ArrowUp':
        movement.forward = false;
        break;

      case 'KeyS':
      case 'ArrowDown':
        movement.backward = false;
        break;

      case 'KeyA':
      case 'ArrowLeft':
        movement.left = false;
        break;

      case 'KeyD':
      case 'ArrowRight':
        movement.right = false;
        break;
    }
  }

  function clearMovement() {
    movement.forward = false;
    movement.backward = false;
    movement.left = false;
    movement.right = false;
  }

  document.addEventListener('keydown', onKeyDown);
  document.addEventListener('keyup', onKeyUp);

  // ==========================================
  // REALISTIC NIGHT MARKET LIGHTING
  // ==========================================

  // Soft environmental fill light
  const hemisphereLight = new THREE.HemisphereLight('#c5d6ff', '#49301f', 1.3);

  scene.add(hemisphereLight);

  const moonLight = new THREE.DirectionalLight('#b5ccf5', 1.2);

  moonLight.position.set(-12, 18, -10);
  moonLight.castShadow = true;

  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.left = -25;
  moonLight.shadow.camera.right = 25;
  moonLight.shadow.camera.top = 25;
  moonLight.shadow.camera.bottom = -25;
  moonLight.shadow.camera.updateProjectionMatrix();

  scene.add(moonLight);

  const ambientFill = new THREE.AmbientLight('#9b91a5', 0.4);

  scene.add(ambientFill);

  // ==========================================
  // MATERIALS
  // ==========================================

  const wood = new THREE.MeshStandardMaterial({
    color: '#704326',
    roughness: 0.85,
  });

  const darkWood = new THREE.MeshStandardMaterial({
    color: '#39251d',
    roughness: 0.9,
  });

  const gold = new THREE.MeshStandardMaterial({
    color: '#e5a83d',
    emissive: '#9b5012',
    emissiveIntensity: 0.5,
  });

  const groundMaterial = new THREE.MeshStandardMaterial({
    color: '#292522',
    roughness: 1,
  });

  // ==========================================
  // GROUND
  // ==========================================

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 50),
    groundMaterial
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;

  scene.add(ground);

  // ==========================================
  // MARKET WALKWAY
  // ==========================================

  const path = new THREE.Mesh(
    new THREE.BoxGeometry(5, 0.08, 30),
    new THREE.MeshStandardMaterial({
      color: '#514032',
      roughness: 1,
    })
  );

  path.position.set(0, 0, 0);
  path.receiveShadow = true;

  scene.add(path);

  // ==========================================
  // STALL CREATION
  // ==========================================

  function createStall(name, x, z, roofColor, index, tamilAvailable) {
    const stall = new THREE.Group();

    stall.position.set(x, 0, z);
    stall.userData.stallName = name;

    const floor = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 4.2), wood);

    floor.position.y = 0.15;
    floor.castShadow = true;
    floor.receiveShadow = true;

    stall.add(floor);

    // PILLARS

    for (const px of [-2.3, 2.3]) {
      for (const pz of [-1.7, 1.7]) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 3.2, 0.22),
          darkWood
        );

        pillar.position.set(px, 1.75, pz);
        pillar.castShadow = true;

        stall.add(pillar);
      }
    }

    // ROOF

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.3, 1.8, 4),
      new THREE.MeshStandardMaterial({
        color: roofColor,
        roughness: 0.85,
      })
    );

    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1, 1, 0.85);
    roof.position.y = 3.55;
    roof.castShadow = true;

    stall.add(roof);

    // ==========================================
    // TRADITIONAL HANGING TAMIL SHOP SIGNBOARD
    // ==========================================

    const signGroup = new THREE.Group();

    // Signboard wooden body
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.62, 0.14),
      darkWood
    );

    signBoard.castShadow = true;
    signBoard.receiveShadow = true;

    signGroup.add(signBoard);

    const signTexture = createSignTexture(index, tamilAvailable);

    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 0.48),
      new THREE.MeshBasicMaterial({
        map: signTexture,
        side: THREE.DoubleSide,
      })
    );

    signFace.position.z = 0.076;

    signGroup.add(signFace);

    // Hanging ropes
    const ropeMaterial = new THREE.MeshStandardMaterial({
      color: '#b38a55',
      roughness: 0.95,
    });

    [-1.15, 1.15].forEach((ropeX) => {
      const rope = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8),
        ropeMaterial
      );

      rope.position.set(ropeX, 0.48, 0);

      signGroup.add(rope);
    });

    // Position according to the shop's entrance direction
    if (index === 2 || index === 5) {
      // Blacksmith and Basketry stalls face the opposite direction
      signGroup.rotation.y = Math.PI;
      signGroup.position.set(0, 2.68, -2.4);
    } else {
      // Other stalls face the main walkway
      signGroup.position.set(0, 2.68, 2.4);
    }
    stall.add(signGroup);

    // LANTERN

    const lanternMaterial = gold.clone();

    const lantern = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.55, 0.38),
      lanternMaterial
    );

    lantern.position.set(0, 2.05, 1.9);
    stall.add(lantern);

    const warmLight = new THREE.PointLight('#ffad52', 12, 9, 2);

    warmLight.position.set(0, 2.2, 0.5);
    stall.add(warmLight);

    stall.userData.lantern = lantern;
    stall.userData.lanternLight = warmLight;
    stall.userData.lanternMaterial = lanternMaterial;
    stall.userData.lanternBaseIntensity = 12;
    stall.userData.lanternPhase = index * 1.8;

    // ==========================================
    // POTTER'S CORNER
    // ==========================================

    if (index === 0) {
      const clayColors = [
        '#bd7047',
        '#a95735',
        '#d18b5b',
        '#985035',
        '#c77a4d',
      ];

      const clayMaterials = clayColors.map(
        (color) =>
          new THREE.MeshStandardMaterial({
            color,
            roughness: 0.82,
          })
      );

      function makePot(radius, height, material, type = 0) {
        const profiles = [
          [
            [0.02, 0],
            [radius * 0.55, height * 0.08],
            [radius, height * 0.35],
            [radius * 0.92, height * 0.65],
            [radius * 0.55, height * 0.9],
            [radius * 0.48, height],
            [radius * 0.58, height],
          ],
          [
            [0.02, 0],
            [radius * 0.7, height * 0.1],
            [radius, height * 0.4],
            [radius * 0.95, height * 0.8],
            [radius * 0.65, height],
            [radius * 0.7, height],
          ],
          [
            [0.02, 0],
            [radius, height * 0.2],
            [radius * 0.85, height * 0.55],
            [radius * 0.55, height * 0.85],
            [radius * 0.5, height],
            [radius * 0.65, height],
          ],
        ];

        const points = profiles[type].map(([r, y]) => new THREE.Vector2(r, y));

        const mesh = new THREE.Mesh(
          new THREE.LatheGeometry(points, 32),
          material
        );

        mesh.castShadow = true;
        mesh.receiveShadow = true;

        return mesh;
      }

      // LARGE DISPLAY POTS

      const largePots = [
        [-1.75, 0.28, -0.95, 0.48, 1.25, 0],
        [-1.05, 0.28, -0.95, 0.36, 0.95, 1],
        [1.15, 0.28, -0.95, 0.43, 1.1, 0],
        [1.85, 0.28, -0.95, 0.3, 0.8, 2],
      ];

      largePots.forEach(([px, py, pz, radius, height, type], i) => {
        const pot = makePot(radius, height, clayMaterials[i], type);

        pot.position.set(px, py, pz);
        stall.add(pot);
      });

      const shelfMaterial = new THREE.MeshStandardMaterial({
        color: '#593722',
        roughness: 0.85,
      });

      function createPotteryShelf(sx, sz) {
        const shelf = new THREE.Group();

        for (let level = 0; level < 3; level++) {
          const plank = new THREE.Mesh(
            new THREE.BoxGeometry(1.35, 0.12, 0.55),
            shelfMaterial
          );

          plank.position.y = 0.45 + level * 0.62;
          shelf.add(plank);

          if (level === 0) {
            for (const px of [-0.58, 0.58]) {
              const post = new THREE.Mesh(
                new THREE.BoxGeometry(0.1, 1.55, 0.12),
                darkWood
              );

              post.position.set(px, 0.9, 0);
              shelf.add(post);
            }
          }
        }

        shelf.position.set(sx, 0, sz);
        stall.add(shelf);
      }

      createPotteryShelf(-1.65, 0.25);
      createPotteryShelf(1.65, 0.25);

      // SMALL POTS ON SHELVES

      for (let side = 0; side < 2; side++) {
        const shelfX = side === 0 ? -1.65 : 1.65;

        for (let level = 0; level < 3; level++) {
          for (let item = 0; item < 2; item++) {
            const radius = 0.13 + item * 0.035;
            const height = 0.25 + (item % 2) * 0.12;

            const pot = makePot(
              radius,
              height,
              clayMaterials[(level + item + side) % clayMaterials.length],
              (level + item) % 3
            );

            pot.position.set(
              shelfX - 0.3 + item * 0.58,
              0.53 + level * 0.62,
              0.25
            );

            stall.add(pot);
          }
        }
      }

      // BOWLS

      for (let i = 0; i < 4; i++) {
        const bowl = new THREE.Mesh(
          new THREE.LatheGeometry(
            [
              [0.02, 0],
              [0.18, 0.02],
              [0.24, 0.12],
              [0.2, 0.2],
              [0.22, 0.21],
            ].map(([r, y]) => new THREE.Vector2(r, y)),
            24
          ),
          clayMaterials[i]
        );

        bowl.position.set(-0.8 + i * 0.52, 0.29, 1.15);
        bowl.castShadow = true;

        stall.add(bowl);
      }

      // ==========================================
      // POTTERY WHEEL - VISIBLE ROTATION
      // ==========================================

      const wheel = new THREE.Group();

      const wheelBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.22, 0.48, 24),
        shelfMaterial
      );

      wheelBase.position.y = 0.4;

      const wheelTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 0.1, 48),
        shelfMaterial
      );

      wheelTop.position.y = 0.7;

      // Visible rotating radial markings
      const wheelDetailMaterial = new THREE.MeshStandardMaterial({
        color: '#d6a66b',
        roughness: 0.55,
        metalness: 0.15,
      });

      const wheelMarkings = new THREE.Group();

      for (let i = 0; i < 8; i++) {
        const marking = new THREE.Mesh(
          new THREE.BoxGeometry(0.72, 0.025, 0.045),
          wheelDetailMaterial
        );

        marking.rotation.y = (Math.PI / 4) * i;
        marking.position.y = 0.765;

        wheelMarkings.add(marking);
      }

      const wheelCenter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.035, 24),
        gold
      );

      wheelCenter.position.y = 0.775;

      const wheelRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.4, 0.025, 8, 40),
        gold
      );

      wheelRim.rotation.x = Math.PI / 2;
      wheelRim.position.y = 0.77;

      wheel.add(wheelBase, wheelTop, wheelRim, wheelMarkings, wheelCenter);

      wheel.position.set(0, 0, -0.35);

      // ==========================================
      // UNFINISHED CLAY POT
      // ==========================================

      const unfinishedPot = makePot(0.22, 0.35, clayMaterials[2], 1);

      unfinishedPot.position.set(0, 0.77, 0);

      wheel.add(unfinishedPot);

      stall.userData.potteryWheel = wheel;
      stall.userData.unfinishedPot = unfinishedPot;

      stall.add(wheel);

      // STACKED PLATES

      for (let i = 0; i < 4; i++) {
        const plate = new THREE.Mesh(
          new THREE.CylinderGeometry(
            0.22 - i * 0.015,
            0.22 - i * 0.015,
            0.045,
            24
          ),
          clayMaterials[i]
        );

        plate.position.set(-1.9, 0.32 + i * 0.05, 1.05);
        plate.castShadow = true;

        stall.add(plate);
      }
    }

    // ==========================================
    // WEAVER'S COURTYARD
    // ==========================================

    if (index === 1) {
      const fabricColors = [
        '#b52e43',
        '#e0ad45',
        '#286b78',
        '#75448c',
        '#e07842',
        '#38734f',
      ];

      const fabrics = fabricColors.map(
        (color) =>
          new THREE.MeshStandardMaterial({
            color,
            roughness: 0.85,
            side: THREE.DoubleSide,
          })
      );

      const loomWood = new THREE.MeshStandardMaterial({
        color: '#704326',
        roughness: 0.82,
      });

      // HANDLOOM FRAME

      const loom = new THREE.Group();

      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.16, 0.16),
        loomWood
      );

      beam.position.set(0, 1.95, 0.25);
      loom.add(beam);

      const lowerBeam = beam.clone();
      lowerBeam.position.y = 0.65;
      loom.add(lowerBeam);

      for (const lx of [-1.3, 1.3]) {
        const support = new THREE.Mesh(
          new THREE.BoxGeometry(0.15, 1.5, 0.15),
          loomWood
        );

        support.position.set(lx, 1.3, 0.25);
        loom.add(support);
      }

      const threadMaterial = new THREE.MeshStandardMaterial({
        color: '#e8d19b',
        roughness: 0.9,
      });

      for (let i = 0; i < 19; i++) {
        const thread = new THREE.Mesh(
          new THREE.BoxGeometry(0.025, 1.22, 0.035),
          threadMaterial
        );

        thread.position.set(-1.05 + i * 0.117, 1.3, 0.34);
        loom.add(thread);
      }

      const wovenCloth = new THREE.Mesh(
        new THREE.PlaneGeometry(1.85, 0.85),
        fabrics[0]
      );

      wovenCloth.position.set(0, 1.25, 0.39);
      loom.add(wovenCloth);

      loom.position.set(0, 0, -0.45);
      stall.add(loom);

      // ==========================================
      // HANGING SAREES - GENTLE SWAY
      // ==========================================

      const sareePivots = [];

      for (let i = 0; i < 5; i++) {
        const pivot = new THREE.Group();

        pivot.position.set(-1.65 + i * 0.82, 2.225, 1.72);

        const saree = new THREE.Mesh(
          new THREE.PlaneGeometry(0.65, 1.55),
          fabrics[i]
        );

        saree.position.set(0, -0.775, 0);
        saree.rotation.y = (i - 2) * 0.035;
        saree.castShadow = true;

        pivot.add(saree);

        for (const sy of [-0.055, -1.495]) {
          const border = new THREE.Mesh(
            new THREE.BoxGeometry(0.65, 0.07, 0.035),
            fabrics[(i + 1) % fabrics.length]
          );

          border.position.set(0, sy, 0.025);
          pivot.add(border);
        }

        pivot.userData.swayPhase = i * 1.2;

        sareePivots.push(pivot);
        stall.add(pivot);
      }

      stall.userData.sarees = sareePivots;

      // FABRIC DISPLAY RACK

      const rack = new THREE.Group();

      for (const rx of [-1.7, 1.7]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 1.8, 0.12),
          loomWood
        );

        post.position.set(rx, 1.15, -1.45);
        rack.add(post);
      }

      const rackBar = new THREE.Mesh(
        new THREE.BoxGeometry(3.5, 0.13, 0.13),
        loomWood
      );

      rackBar.position.set(0, 2.05, -1.45);
      rack.add(rackBar);

      stall.add(rack);

      // FABRIC ROLLS

      for (let i = 0; i < 6; i++) {
        const roll = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.85, 20),
          fabrics[i]
        );

        roll.rotation.z = Math.PI / 2;
        roll.position.set(-1.25 + i * 0.5, 0.43, -1.35);
        roll.castShadow = true;

        stall.add(roll);
      }

      // FOLDED FABRIC

      for (let stack = 0; stack < 3; stack++) {
        for (let layer = 0; layer < 4; layer++) {
          const folded = new THREE.Mesh(
            new THREE.BoxGeometry(0.65, 0.13, 0.48),
            fabrics[(stack + layer) % fabrics.length]
          );

          folded.position.set(-1.55 + stack * 1.35, 0.34 + layer * 0.14, 1.0);

          folded.castShadow = true;
          stall.add(folded);
        }
      }

      // YARN BUNDLES

      for (let i = 0; i < 6; i++) {
        const yarn = new THREE.Mesh(
          new THREE.SphereGeometry(0.19, 16, 16),
          fabrics[i]
        );

        yarn.scale.set(1, 0.85, 1);
        yarn.position.set(-1.35 + i * 0.53, 0.38, 0.45);
        yarn.castShadow = true;

        stall.add(yarn);

        const winding = new THREE.Mesh(
          new THREE.TorusGeometry(0.15, 0.018, 6, 24),
          threadMaterial
        );

        winding.position.copy(yarn.position);
        winding.rotation.y = Math.PI / 2;

        stall.add(winding);
      }
    }

    // ==========================================
    // BLACKSMITH'S FORGE
    // ==========================================

    if (index === 2) {
      const brickMaterial = new THREE.MeshStandardMaterial({
        color: '#713b2d',
        roughness: 0.95,
      });

      const darkBrick = new THREE.MeshStandardMaterial({
        color: '#40251f',
        roughness: 0.95,
      });

      const ironMaterial = new THREE.MeshStandardMaterial({
        color: '#737d88',
        metalness: 0.85,
        roughness: 0.28,
      });

      const darkIron = new THREE.MeshStandardMaterial({
        color: '#303942',
        metalness: 0.8,
        roughness: 0.4,
      });

      const coalMaterial = new THREE.MeshStandardMaterial({
        color: '#171515',
        roughness: 1,
      });

      const emberMaterial = new THREE.MeshBasicMaterial({
        color: '#ff5b20',
      });

      const hotIronMaterial = new THREE.MeshStandardMaterial({
        color: '#ff6b28',
        emissive: '#ff3b08',
        emissiveIntensity: 2.5,
        metalness: 0.45,
        roughness: 0.35,
      });

      // BRICK FURNACE

      const furnace = new THREE.Group();

      const furnaceBase = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.85, 1.15),
        brickMaterial
      );

      furnaceBase.position.set(0, 0.72, -0.85);
      furnace.add(furnaceBase);

      const furnaceTop = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, 0.35, 1.3),
        darkBrick
      );

      furnaceTop.position.set(0, 1.28, -0.85);
      furnace.add(furnaceTop);

      // BRICK DETAILS

      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 4; i++) {
          const brick = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 0.17, 0.08),
            row % 2 === 0 ? darkBrick : brickMaterial
          );

          brick.position.set(
            -0.66 + i * 0.44 + (row % 2) * 0.2,
            0.48 + row * 0.34,
            -0.255
          );

          furnace.add(brick);
        }
      }

      // FURNACE OPENING

      const opening = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.58, 0.08),
        new THREE.MeshBasicMaterial({ color: '#160d0b' })
      );

      opening.position.set(0, 0.82, -0.245);
      furnace.add(opening);

      const fireCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 16, 12),
        new THREE.MeshBasicMaterial({ color: '#ff4b16' })
      );

      fireCore.scale.set(1.3, 0.75, 0.45);
      fireCore.position.set(0, 0.78, -0.17);
      furnace.add(fireCore);

      const fireYellow = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 12, 10),
        new THREE.MeshBasicMaterial({ color: '#ffbd45' })
      );

      fireYellow.scale.set(1.2, 0.8, 0.5);
      fireYellow.position.set(0, 0.83, -0.12);
      furnace.add(fireYellow);

      // FURNACE OPENING FRAME

      for (const fx of [-0.52, 0.52]) {
        const border = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.75, 0.13),
          darkIron
        );

        border.position.set(fx, 0.82, -0.16);
        furnace.add(border);
      }

      const topBorder = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.12, 0.13),
        darkIron
      );

      topBorder.position.set(0, 1.2, -0.16);
      furnace.add(topBorder);

      // CHIMNEY

      const chimney = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 1.15, 0.75),
        darkBrick
      );

      chimney.position.set(0, 2.0, -1.0);
      furnace.add(chimney);

      const chimneyTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.14, 0.95),
        brickMaterial
      );

      chimneyTop.position.set(0, 2.62, -1.0);
      furnace.add(chimneyTop);

      const chimneyOpening = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.04, 0.48),
        coalMaterial
      );

      chimneyOpening.position.set(0, 2.7, -1.0);
      furnace.add(chimneyOpening);

      stall.add(furnace);

      // ==========================================
      // CHIMNEY SMOKE PARTICLES
      // ==========================================

      const smokeGeometry = new THREE.SphereGeometry(0.16, 10, 8);

      const smokeParticles = [];

      for (let i = 0; i < 20; i++) {
        const smokeMaterial = new THREE.MeshBasicMaterial({
          color: '#777777',
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
        });

        const smoke = new THREE.Mesh(smokeGeometry, smokeMaterial);

        const phase = Math.random() * Math.PI * 2;
        const age = Math.random() * 2.4;
        const life = 3.2 + Math.random() * 1.5;
        const baseX = (Math.random() - 0.5) * 0.18;
        const baseZ = -1 + (Math.random() - 0.5) * 0.12;

        smoke.userData = {
          age,
          life,
          phase,
          baseX,
          baseZ,
          speed: 0.65 + Math.random() * 0.25,
        };

        const progress = age / life;

        smoke.position.set(baseX, 2.78 + progress * 2.7, baseZ);

        smoke.scale.setScalar(0.55 + progress * 1.4);
        smoke.material.opacity = (1 - progress) * 0.2;

        stall.add(smoke);
        smokeParticles.push(smoke);
      }

      stall.userData.smokeParticles = smokeParticles;

      // ==========================================
      // FORGE SPARK PARTICLES
      // ==========================================

      const sparkGeometry = new THREE.SphereGeometry(0.035, 8, 8);

      const sparks = [];

      for (let i = 0; i < 15; i++) {
        const sparkMaterial = new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? '#ffd36a' : '#ff7a24',
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        });

        const spark = new THREE.Mesh(sparkGeometry, sparkMaterial);

        const life = 0.55 + Math.random() * 0.65;
        const age = Math.random() * life;

        spark.userData = {
          age,
          life,
          startX: (Math.random() - 0.5) * 0.65,
          startY: 0.88,
          startZ: -0.12 + (Math.random() - 0.5) * 0.12,
          velocityX: (Math.random() - 0.5) * 0.55,
          velocityZ: (Math.random() - 0.5) * 0.25,
          riseSpeed: 0.65 + Math.random() * 0.8,
        };

        stall.add(spark);
        sparks.push(spark);
      }

      stall.userData.sparks = sparks;

      // ANVIL STAND

      const anvilStand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.43, 0.52, 0.8, 8),
        wood
      );

      anvilStand.position.set(1.15, 0.68, 0.45);
      anvilStand.castShadow = true;

      stall.add(anvilStand);

      // ANVIL

      const anvil = new THREE.Group();

      const anvilBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.28, 0.48),
        ironMaterial
      );

      anvilBody.position.y = 0.18;
      anvil.add(anvilBody);

      const anvilTop = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.09, 0.53),
        darkIron
      );

      anvilTop.position.y = 0.36;
      anvil.add(anvilTop);

      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.23, 0.65, 12),
        ironMaterial
      );

      horn.rotation.z = -Math.PI / 2;
      horn.position.set(-0.76, 0.36, 0);
      anvil.add(horn);

      const anvilFoot = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.2, 0.38),
        darkIron
      );

      anvilFoot.position.y = -0.04;
      anvil.add(anvilFoot);

      anvil.position.set(1.15, 1.08, 0.45);

      anvil.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      stall.add(anvil);

      // HOT IRON ON THE ANVIL

      const hotRod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.95, 10),
        hotIronMaterial
      );

      hotRod.rotation.z = Math.PI / 2;
      hotRod.position.set(1.12, 1.55, 0.45);
      hotRod.castShadow = true;

      stall.add(hotRod);

      // COAL PILE

      for (let i = 0; i < 12; i++) {
        const coal = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.09 + Math.random() * 0.055, 0),
          coalMaterial
        );

        coal.position.set(
          -0.65 + Math.random() * 1.2,
          0.32 + Math.random() * 0.12,
          -0.05 + Math.random() * 0.25
        );

        coal.rotation.set(Math.random(), Math.random(), Math.random());
        stall.add(coal);
      }

      // FIREWOOD STACK

      for (let i = 0; i < 5; i++) {
        const log = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.85, 10),
          wood
        );

        log.rotation.z = Math.PI / 2;

        log.position.set(
          -1.75 + (i % 2) * 0.12,
          0.36 + Math.floor(i / 2) * 0.17,
          0.9 + (i % 2) * 0.15
        );

        log.castShadow = true;
        stall.add(log);
      }

      // HAMMERS AND FORGE TOOLS

      function createForgeTool(tx, tz, rotation = 0) {
        const tool = new THREE.Group();

        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.035, 0.72, 8),
          wood
        );

        handle.position.y = 0.36;

        const head = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.12, 0.12),
          ironMaterial
        );

        head.position.y = 0.72;

        tool.add(handle, head);

        tool.position.set(tx, 0.3, tz);
        tool.rotation.z = rotation;

        tool.traverse((child) => {
          if (child.isMesh) child.castShadow = true;
        });

        stall.add(tool);
      }

      createForgeTool(-1.8, -0.15, 0.2);
      createForgeTool(-1.55, -0.05, -0.25);

      // TONGS

      const tongs = new THREE.Group();

      for (let i = 0; i < 2; i++) {
        const arm = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.9, 0.045),
          ironMaterial
        );

        arm.position.set(i === 0 ? -0.07 : 0.07, 0.45, 0);
        arm.rotation.z = i === 0 ? -0.12 : 0.12;

        tongs.add(arm);
      }

      tongs.position.set(-1.7, 0.3, 0.5);
      stall.add(tongs);

      // FIRE LIGHT

      const fireLight = new THREE.PointLight('#ff632b', 16, 7);

      fireLight.position.set(0, 1.0, -0.15);
      stall.add(fireLight);

      const fireGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 10),
        emberMaterial
      );

      fireGlow.position.set(0, 0.9, -0.1);
      fireGlow.scale.set(1.4, 0.8, 0.5);

      stall.add(fireGlow);

      stall.userData.fire = fireLight;
      stall.userData.flame = fireGlow;
      stall.userData.fireCore = fireCore;
      stall.userData.fireYellow = fireYellow;
    }

    // ==========================================
    // FLOWER & GARLAND STALL
    // ==========================================

    if (index === 3) {
      const flowerGarlands = [];
      // FLOWER MATERIALS

      const jasmineMaterial = new THREE.MeshStandardMaterial({
        color: '#fffdf0',
        roughness: 0.75,
        side: THREE.DoubleSide,
      });

      const roseMaterials = [
        new THREE.MeshStandardMaterial({
          color: '#b51f36',
          roughness: 0.7,
          side: THREE.DoubleSide,
        }),
        new THREE.MeshStandardMaterial({
          color: '#e85b79',
          roughness: 0.7,
          side: THREE.DoubleSide,
        }),
        new THREE.MeshStandardMaterial({
          color: '#f4a1b2',
          roughness: 0.7,
          side: THREE.DoubleSide,
        }),
      ];

      const marigoldMaterials = [
        new THREE.MeshStandardMaterial({
          color: '#f28b16',
          roughness: 0.8,
          side: THREE.DoubleSide,
        }),
        new THREE.MeshStandardMaterial({
          color: '#ffc12e',
          roughness: 0.8,
          side: THREE.DoubleSide,
        }),
      ];

      const flowerCenterMaterial = new THREE.MeshStandardMaterial({
        color: '#e8bd43',
        roughness: 0.8,
      });

      const leafMaterial = new THREE.MeshStandardMaterial({
        color: '#397343',
        roughness: 0.85,
        side: THREE.DoubleSide,
      });

      const stemMaterial = new THREE.MeshStandardMaterial({
        color: '#486b36',
        roughness: 0.9,
      });

      const basketMaterial = new THREE.MeshStandardMaterial({
        color: '#a87943',
        roughness: 0.95,
      });

      const basketDetailMaterial = new THREE.MeshStandardMaterial({
        color: '#d0a16a',
        roughness: 0.9,
      });

      const displayWood = new THREE.MeshStandardMaterial({
        color: '#704326',
        roughness: 0.9,
      });

      const lightWood = new THREE.MeshStandardMaterial({
        color: '#a87545',
        roughness: 0.9,
      });

      // ==========================================
      // INDIVIDUAL PETAL SHAPES
      // ==========================================

      function makePetalGeometry(length, width) {
        const shape = new THREE.Shape();

        shape.moveTo(0, 0);

        shape.bezierCurveTo(
          -width * 0.75,
          length * 0.28,
          -width * 0.9,
          length * 0.78,
          0,
          length
        );

        shape.bezierCurveTo(
          width * 0.9,
          length * 0.78,
          width * 0.75,
          length * 0.28,
          0,
          0
        );

        return new THREE.ExtrudeGeometry(shape, {
          depth: 0.012,
          bevelEnabled: true,
          bevelSegments: 2,
          steps: 1,
          bevelSize: 0.006,
          bevelThickness: 0.005,
        });
      }

      const jasminePetalGeometry = makePetalGeometry(0.065, 0.025);
      const rosePetalGeometry = makePetalGeometry(0.13, 0.075);
      const innerRosePetalGeometry = makePetalGeometry(0.095, 0.065);
      const marigoldPetalGeometry = makePetalGeometry(0.09, 0.025);
      const leafGeometry = makePetalGeometry(0.16, 0.045);

      // ==========================================
      // CREATE A REALISTIC-LOOKING FLOWER
      // ==========================================

      function createFlower(parent, x, y, z, type, scale = 1, faceUp = false) {
        const flower = new THREE.Group();

        flower.position.set(x, y, z);
        flower.scale.setScalar(scale);

        if (faceUp) {
          flower.rotation.x = -Math.PI / 2;
        }

        function addPetal(geometry, material, angle, radius, tilt = 0) {
          const petal = new THREE.Mesh(geometry, material);

          petal.position.set(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius,
            tilt
          );

          petal.rotation.z = angle - Math.PI / 2;

          petal.castShadow = true;

          flower.add(petal);
        }

        if (type === 'jasmine') {
          // Six separate white petals

          for (let i = 0; i < 6; i++) {
            const angle = (Math.PI * 2 * i) / 6;

            addPetal(jasminePetalGeometry, jasmineMaterial, angle, 0.012);
          }

          const center = new THREE.Mesh(
            new THREE.SphereGeometry(0.016, 10, 8),
            flowerCenterMaterial
          );

          center.position.z = 0.018;
          flower.add(center);
        }

        if (type === 'rose') {
          // Outer layer of rose petals

          for (let i = 0; i < 9; i++) {
            const angle = (Math.PI * 2 * i) / 9;

            addPetal(rosePetalGeometry, roseMaterials[0], angle, 0.018, 0.008);
          }

          // Inner layered petals

          for (let i = 0; i < 7; i++) {
            const angle = (Math.PI * 2 * i) / 7 + 0.2;

            addPetal(
              innerRosePetalGeometry,
              roseMaterials[1],
              angle,
              0.012,
              0.025
            );
          }

          const center = new THREE.Mesh(
            new THREE.SphereGeometry(0.027, 12, 10),
            roseMaterials[2]
          );

          center.position.z = 0.04;
          flower.add(center);
        }

        if (type === 'marigold') {
          // Two rings of narrow orange/yellow petals

          for (let layer = 0; layer < 2; layer++) {
            const count = layer === 0 ? 12 : 10;

            for (let i = 0; i < count; i++) {
              const angle = (Math.PI * 2 * i) / count + layer * 0.22;

              addPetal(
                marigoldPetalGeometry,
                marigoldMaterials[(i + layer) % 2],
                angle,
                layer === 0 ? 0.012 : 0.025,
                layer * 0.018
              );
            }
          }

          const center = new THREE.Mesh(
            new THREE.SphereGeometry(0.035, 12, 10),
            flowerCenterMaterial
          );

          center.position.z = 0.035;
          flower.add(center);
        }

        flower.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        parent.add(flower);

        return flower;
      }

      // ==========================================
      // WOODEN FLOWER DISPLAY COUNTER
      // ==========================================

      const counter = new THREE.Group();

      const counterTop = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 0.16, 0.85),
        lightWood
      );

      counterTop.position.y = 1.0;
      counter.add(counterTop);

      const counterFront = new THREE.Mesh(
        new THREE.BoxGeometry(4.3, 0.75, 0.12),
        displayWood
      );

      counterFront.position.set(0, 0.56, 0.42);
      counter.add(counterFront);

      for (const cx of [-1.95, 1.95]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.85, 0.14),
          displayWood
        );

        leg.position.set(cx, 0.55, 0);
        counter.add(leg);
      }

      counter.position.set(0, 0, 1.0);

      stall.add(counter);

      // ==========================================
      // FLOWER BASKETS
      // ==========================================

      function createFlowerBasket(bx, bz, flowerType) {
        const basket = new THREE.Group();

        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.43, 0.32, 0.4, 24, 1, true),
          basketMaterial
        );

        body.position.y = 0.2;
        basket.add(body);

        const bottom = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.055, 24),
          basketMaterial
        );

        bottom.position.y = 0.035;
        basket.add(bottom);

        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.42, 0.035, 8, 28),
          basketDetailMaterial
        );

        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.4;
        basket.add(rim);

        // Woven vertical basket strips

        for (let i = 0; i < 18; i++) {
          const angle = (Math.PI * 2 * i) / 18;

          const strip = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6),
            basketDetailMaterial
          );

          strip.position.set(
            Math.cos(angle) * 0.37,
            0.2,
            Math.sin(angle) * 0.37
          );

          basket.add(strip);
        }

        // Fill basket with individual flowers

        for (let i = 0; i < 32; i++) {
          const angle = i * 2.399;
          const radius = Math.sqrt(i / 32) * 0.32;

          const fx = Math.cos(angle) * radius;
          const fz = Math.sin(angle) * radius;

          const flowerY = 0.39 + Math.random() * 0.12;

          createFlower(
            basket,
            fx,
            flowerY,
            fz,
            flowerType,
            0.65 + Math.random() * 0.2,
            true
          );
        }

        basket.position.set(bx, 1.04, bz);

        basket.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        stall.add(basket);
      }

      createFlowerBasket(-1.35, 1.0, 'jasmine');
      createFlowerBasket(0, 1.0, 'rose');
      createFlowerBasket(1.35, 1.0, 'marigold');

      // ==========================================
      // GARLAND DISPLAY RACK
      // ==========================================

      const garlandRack = new THREE.Group();

      for (const gx of [-1.9, 1.9]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 2.25, 0.13),
          displayWood
        );

        post.position.set(gx, 1.35, -1.45);
        garlandRack.add(post);
      }

      const topBar = new THREE.Mesh(
        new THREE.BoxGeometry(4.0, 0.15, 0.15),
        displayWood
      );

      topBar.position.set(0, 2.48, -1.45);
      garlandRack.add(topBar);

      const lowerBar = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.12, 0.12),
        displayWood
      );

      lowerBar.position.set(0, 0.35, -1.45);
      garlandRack.add(lowerBar);

      stall.add(garlandRack);

      // ==========================================
      // LONG HANGING FLOWER GARLANDS
      // ==========================================

      function createGarland(gx, type, flowerCount) {
        const garland = new THREE.Group();

        const length = 1.75;

        const cord = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018, 0.018, length, 8),
          stemMaterial
        );

        cord.position.y = -length / 2;
        garland.add(cord);

        for (let i = 0; i < flowerCount; i++) {
          const t = i / (flowerCount - 1);

          const gy = -t * length;

          const sideOffset = Math.sin(i * 1.4) * 0.035;

          const flowerType =
            type === 'mixed' ? (i % 4 === 0 ? 'rose' : 'jasmine') : type;

          createFlower(
            garland,
            sideOffset,
            gy,
            0.045,
            flowerType,
            type === 'jasmine' ? 0.75 : 0.85,
            false
          );

          // Small green leaves between flowers

          if (i % 3 === 0) {
            const leaf = new THREE.Mesh(leafGeometry, leafMaterial);

            leaf.position.set(sideOffset + 0.075, gy - 0.035, 0.015);

            leaf.rotation.z = -0.65;

            leaf.scale.setScalar(0.65);

            garland.add(leaf);
          }
        }

        garland.position.set(gx, 2.48, -1.25);

        stall.add(garland);

        flowerGarlands.push({
          object: garland,
          phase: gx * 1.5,
        });
      }

      createGarland(-1.25, 'jasmine', 15);
      createGarland(0, 'mixed', 15);
      createGarland(1.25, 'marigold', 15);
      stall.userData.flowerGarlands = flowerGarlands;

      // ==========================================
      // LOOSE FLOWER DISPLAY
      // ==========================================

      const looseFlowers = new THREE.Group();

      for (let i = 0; i < 24; i++) {
        const angle = i * 2.399;
        const radius = Math.sqrt(i / 24) * 0.32;

        const type =
          i % 3 === 0 ? 'rose' : i % 3 === 1 ? 'jasmine' : 'marigold';

        createFlower(
          looseFlowers,
          Math.cos(angle) * radius,
          0,
          Math.sin(angle) * radius,
          type,
          0.55 + Math.random() * 0.2,
          true
        );
      }

      looseFlowers.position.set(0, 1.08, 1.3);

      stall.add(looseFlowers);

      // ==========================================
      // DECORATIVE LEAVES ON THE DISPLAY
      // ==========================================

      for (let i = 0; i < 8; i++) {
        const leaf = new THREE.Mesh(leafGeometry, leafMaterial);

        leaf.position.set(-1.8 + i * 0.5, 1.16, 1.3);

        leaf.rotation.x = -Math.PI / 2;
        leaf.rotation.z = i % 2 === 0 ? 0.5 : -0.5;
        leaf.scale.setScalar(0.55);

        stall.add(leaf);
      }
    }

    // ==========================================
    // TRADITIONAL TAMIL SNACKS STALL
    // ==========================================

    if (index === 4) {
      // FOOD MATERIALS

      const snackBasketMaterial = new THREE.MeshStandardMaterial({
        color: '#a87943',
        roughness: 0.95,
      });

      const murukkuMaterial = new THREE.MeshStandardMaterial({
        color: '#c98232',
        roughness: 0.82,
      });

      const thattaiMaterial = new THREE.MeshStandardMaterial({
        color: '#c98a3e',
        roughness: 0.9,
      });

      const adhirasamMaterial = new THREE.MeshStandardMaterial({
        color: '#743a20',
        roughness: 0.88,
      });

      const seedaiMaterial = new THREE.MeshStandardMaterial({
        color: '#bd813b',
        roughness: 0.9,
      });

      const bananaMaterial = new THREE.MeshStandardMaterial({
        color: '#e8bd58',
        roughness: 0.8,
        side: THREE.DoubleSide,
      });

      const mysorePakMaterial = new THREE.MeshStandardMaterial({
        color: '#e6a84e',
        roughness: 0.92,
      });

      const jangiriMaterial = new THREE.MeshStandardMaterial({
        color: '#e77b20',
        roughness: 0.7,
      });

      const ladduMaterial = new THREE.MeshStandardMaterial({
        color: '#d99a36',
        roughness: 0.9,
      });

      const mixtureMaterial = new THREE.MeshStandardMaterial({
        color: '#c98a3b',
        roughness: 0.9,
      });

      const peanutMaterial = new THREE.MeshStandardMaterial({
        color: '#b77b42',
        roughness: 0.9,
      });

      const displayWood = new THREE.MeshStandardMaterial({
        color: '#704326',
        roughness: 0.9,
      });

      const trayMaterial = new THREE.MeshStandardMaterial({
        color: '#b78b55',
        roughness: 0.8,
        metalness: 0.15,
      });

      const brassMaterial = new THREE.MeshStandardMaterial({
        color: '#bd8738',
        metalness: 0.65,
        roughness: 0.35,
      });

      // ==========================================
      // WOODEN SNACK COUNTER
      // ==========================================

      const counter = new THREE.Group();

      const counterTop = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 0.16, 1.0),
        displayWood
      );

      counterTop.position.y = 1.0;
      counter.add(counterTop);

      const counterFront = new THREE.Mesh(
        new THREE.BoxGeometry(4.3, 0.75, 0.12),
        darkWood
      );

      counterFront.position.set(0, 0.55, 0.5);
      counter.add(counterFront);

      for (const cx of [-1.95, 1.95]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.85, 0.14),
          displayWood
        );

        leg.position.set(cx, 0.55, 0);
        counter.add(leg);
      }

      counter.position.set(0, 0, 0.85);
      stall.add(counter);

      // ==========================================
      // SERVING TRAYS
      // ==========================================

      function createSnackTray(x, z, width = 0.95, depth = 0.72) {
        const tray = new THREE.Group();

        const base = new THREE.Mesh(
          new THREE.BoxGeometry(width, 0.065, depth),
          trayMaterial
        );

        base.position.y = 0.035;
        tray.add(base);

        for (const sx of [-width / 2, width / 2]) {
          const side = new THREE.Mesh(
            new THREE.BoxGeometry(0.045, 0.09, depth),
            brassMaterial
          );

          side.position.set(sx, 0.08, 0);
          tray.add(side);
        }

        for (const sz of [-depth / 2, depth / 2]) {
          const side = new THREE.Mesh(
            new THREE.BoxGeometry(width, 0.09, 0.045),
            brassMaterial
          );

          side.position.set(0, 0.08, sz);
          tray.add(side);
        }

        tray.position.set(x, 1.08, z);
        stall.add(tray);

        return tray;
      }

      // ==========================================
      // MURUKKU - RIDGED SPIRAL SHAPES
      // ==========================================

      function createMurukku(parent, x, z, size = 0.25) {
        const murukku = new THREE.Group();

        const rings = 3;

        for (let i = 0; i < rings; i++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(
              size * (0.72 - i * 0.12),
              size * 0.095,
              8,
              40
            ),
            murukkuMaterial
          );

          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.035 + i * 0.055;
          murukku.add(ring);
        }

        murukku.position.set(x, 0, z);

        murukku.rotation.y = Math.random() * Math.PI;

        parent.add(murukku);
      }

      const murukkuTray = createSnackTray(-1.58, 0.85);

      for (let i = 0; i < 7; i++) {
        createMurukku(
          murukkuTray,
          -0.3 + (i % 3) * 0.3,
          -0.18 + Math.floor(i / 3) * 0.22,
          0.16
        );
      }

      // ==========================================
      // THATTAI - FLAT CRISPY DISC SHAPES
      // ==========================================

      const thattaiTray = createSnackTray(-0.53, 0.85);

      for (let i = 0; i < 8; i++) {
        const thattai = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.135, 0.035, 32),
          thattaiMaterial
        );

        thattai.position.set(
          -0.27 + (i % 3) * 0.26,
          0.075 + Math.floor(i / 3) * 0.025,
          -0.18 + Math.floor(i / 3) * 0.17
        );

        thattai.rotation.y = i * 0.4;
        thattai.castShadow = true;

        thattaiTray.add(thattai);
      }

      // ==========================================
      // ADHIRASAM - FLATTENED JAGGERY SWEETS
      // ==========================================

      const adhirasamTray = createSnackTray(0.53, 0.85);

      for (let i = 0; i < 6; i++) {
        const adhirasam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.18, 0.075, 24),
          adhirasamMaterial
        );

        adhirasam.scale.set(
          1 + Math.sin(i) * 0.08,
          1,
          0.88 + Math.cos(i) * 0.08
        );

        adhirasam.position.set(
          -0.25 + (i % 3) * 0.25,
          0.085 + Math.floor(i / 3) * 0.035,
          -0.14 + Math.floor(i / 3) * 0.24
        );

        adhirasam.rotation.y = i * 0.55;
        adhirasam.castShadow = true;

        adhirasamTray.add(adhirasam);
      }

      // ==========================================
      // BANANA CHIPS - THIN CURVED SLICES
      // ==========================================

      const bananaTray = createSnackTray(1.58, 0.85);

      function createBananaChip(parent, x, z, rotation = 0) {
        const shape = new THREE.Shape();

        shape.moveTo(-0.11, -0.07);

        shape.bezierCurveTo(-0.16, 0.02, -0.08, 0.13, 0.02, 0.13);

        shape.bezierCurveTo(0.12, 0.12, 0.16, 0.02, 0.1, -0.07);

        shape.bezierCurveTo(0.02, -0.12, -0.07, -0.12, -0.11, -0.07);

        const chip = new THREE.Mesh(
          new THREE.ShapeGeometry(shape, 12),
          bananaMaterial
        );

        chip.rotation.x = -Math.PI / 2;
        chip.rotation.y = rotation;

        chip.position.set(x, 0.1, z);

        chip.castShadow = true;

        parent.add(chip);
      }

      for (let i = 0; i < 16; i++) {
        createBananaChip(
          bananaTray,
          (Math.random() - 0.5) * 0.65,
          (Math.random() - 0.5) * 0.45,
          Math.random() * Math.PI
        );
      }

      // ==========================================
      // SEEDAI - SMALL CRISPY FRIED BALLS
      // ==========================================

      const seedaiBasket = new THREE.Group();

      const seedaiBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.32, 0.3, 24, 1, true),
        snackBasketMaterial
      );

      seedaiBase.position.y = 0.15;
      seedaiBasket.add(seedaiBase);

      const seedaiBottom = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24),
        snackBasketMaterial
      );

      seedaiBottom.position.y = 0.02;
      seedaiBasket.add(seedaiBottom);

      for (let i = 0; i < 34; i++) {
        const angle = i * 2.399;
        const radius = Math.sqrt(i / 34) * 0.3;

        const seedai = new THREE.Mesh(
          new THREE.SphereGeometry(0.065, 12, 10),
          seedaiMaterial
        );

        seedai.scale.set(1, 0.85 + Math.random() * 0.2, 1);

        seedai.position.set(
          Math.cos(angle) * radius,
          0.28 + Math.random() * 0.1,
          Math.sin(angle) * radius
        );

        seedai.castShadow = true;
        seedaiBasket.add(seedai);
      }

      seedaiBasket.position.set(-1.45, 1.08, 0.85);
      stall.add(seedaiBasket);

      // ==========================================
      // MYSORE PAK - SOFT SQUARE SWEET PIECES
      // ==========================================

      const sweetShelf = new THREE.Group();

      for (let i = 0; i < 8; i++) {
        const piece = new THREE.Mesh(
          new THREE.BoxGeometry(0.27, 0.16, 0.23),
          mysorePakMaterial
        );

        piece.position.set(
          -0.42 + (i % 4) * 0.28,
          0.1 + Math.floor(i / 4) * 0.13,
          0
        );

        piece.rotation.y = (i % 3) * 0.08;
        piece.castShadow = true;

        sweetShelf.add(piece);
      }

      sweetShelf.position.set(0, 1.08, 0.85);
      stall.add(sweetShelf);

      // ==========================================
      // JANGIRI - ORANGE SPIRAL SWEETS
      // ==========================================

      function createJangiri(parent, x, z) {
        const points = [];

        for (let i = 0; i <= 100; i++) {
          const t = i / 100;
          const angle = t * Math.PI * 5;

          const radius = 0.035 + t * 0.16;

          points.push(
            new THREE.Vector3(
              Math.cos(angle) * radius,
              0,
              Math.sin(angle) * radius
            )
          );
        }

        const curve = new THREE.CatmullRomCurve3(points);

        const geometry = new THREE.TubeGeometry(curve, 100, 0.035, 8, false);

        const jangiri = new THREE.Mesh(geometry, jangiriMaterial);

        jangiri.position.set(x, 0.12, z);
        jangiri.castShadow = true;

        parent.add(jangiri);
      }

      for (let i = 0; i < 5; i++) {
        createJangiri(
          sweetShelf,
          -0.38 + (i % 3) * 0.38,
          -0.12 + Math.floor(i / 3) * 0.28
        );
      }

      // ==========================================
      // LADDU - ROUND SWEETS
      // ==========================================

      for (let i = 0; i < 5; i++) {
        const laddu = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 20, 16),
          ladduMaterial
        );

        laddu.position.set(
          1.4 + (i % 3) * 0.24,
          1.22 + Math.floor(i / 3) * 0.16,
          0.85 + Math.floor(i / 3) * 0.2
        );

        laddu.castShadow = true;
        stall.add(laddu);
      }

      // ==========================================
      // MIXTURE - FRIED NOODLES AND PEANUTS
      // ==========================================

      const mixtureBasket = new THREE.Group();

      for (let i = 0; i < 32; i++) {
        const strand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6),
          mixtureMaterial
        );

        strand.position.set(
          (Math.random() - 0.5) * 0.65,
          0.25 + Math.random() * 0.16,
          (Math.random() - 0.5) * 0.55
        );

        strand.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );

        mixtureBasket.add(strand);
      }

      for (let i = 0; i < 12; i++) {
        const peanut = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 10, 8),
          peanutMaterial
        );

        peanut.scale.set(1.5, 0.8, 0.8);

        peanut.position.set(
          (Math.random() - 0.5) * 0.55,
          0.35 + Math.random() * 0.08,
          (Math.random() - 0.5) * 0.45
        );

        mixtureBasket.add(peanut);
      }

      mixtureBasket.position.set(1.45, 1.08, 0.85);
      stall.add(mixtureBasket);

      // ==========================================
      // BRASS STORAGE JARS
      // ==========================================

      function createSnackJar(x, z) {
        const jar = new THREE.Group();

        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.25, 0.75, 24),
          brassMaterial
        );

        body.position.y = 0.4;
        jar.add(body);

        const neck = new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.28, 0.16, 24),
          brassMaterial
        );

        neck.position.y = 0.85;
        jar.add(neck);

        const lid = new THREE.Mesh(
          new THREE.CylinderGeometry(0.23, 0.23, 0.07, 24),
          brassMaterial
        );

        lid.position.y = 0.97;
        jar.add(lid);

        jar.position.set(x, 0.28, z);

        jar.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        stall.add(jar);
      }

      createSnackJar(-2.0, -1.4);
      createSnackJar(2.0, -1.4);
      // SUBTLE AROMA WISPS ABOVE THE SNACK DISPLAY
      const snackSteamParticles = [];

      const steamGeometry = new THREE.SphereGeometry(0.045, 8, 8);

      const steamBaseMaterial = new THREE.MeshBasicMaterial({
        color: '#fff0d8',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });

      for (let i = 0; i < 12; i++) {
        const material = steamBaseMaterial.clone();

        const particle = new THREE.Mesh(steamGeometry, material);

        const trayPositions = [-1.58, -0.53, 0.53, 1.58];

        particle.userData = {
          age: (i % 4) * 0.4,
          life: 1.8 + (i % 3) * 0.3,
          phase: i * 1.7,
          baseX: trayPositions[i % 4] + (Math.floor(i / 4) - 1) * 0.08,
          baseZ: 0.85,
        };

        stall.add(particle);
        snackSteamParticles.push(particle);
      }

      stall.userData.snackSteamParticles = snackSteamParticles;
    }

    // ==========================================
    // BASKETRY & HANDICRAFTS STALL
    // ==========================================

    if (index === 5) {
      const wovenBaseMaterial = new THREE.MeshStandardMaterial({
        color: '#a87543',
        roughness: 0.96,
      });

      const wovenLightMaterial = new THREE.MeshStandardMaterial({
        color: '#d1a36b',
        roughness: 0.95,
      });

      const wovenDarkMaterial = new THREE.MeshStandardMaterial({
        color: '#76502f',
        roughness: 0.96,
      });

      const bambooMaterial = new THREE.MeshStandardMaterial({
        color: '#c99a5d',
        roughness: 0.9,
      });

      const craftWoodMaterial = new THREE.MeshStandardMaterial({
        color: '#68452e',
        roughness: 0.92,
      });

      // A low wooden display table keeps the smaller crafts visible.
      const craftTable = new THREE.Group();

      const craftTop = new THREE.Mesh(
        new THREE.BoxGeometry(4.35, 0.14, 1.15),
        craftWoodMaterial
      );
      craftTop.position.y = 0.98;
      craftTable.add(craftTop);

      const craftFront = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.62, 0.12),
        wovenDarkMaterial
      );
      craftFront.position.set(0, 0.59, 0.57);
      craftTable.add(craftFront);

      for (const x of [-1.95, 1.95]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 0.9, 0.13),
          craftWoodMaterial
        );
        leg.position.set(x, 0.5, 0.05);
        craftTable.add(leg);
      }

      craftTable.position.set(0, 0, 0.65);
      stall.add(craftTable);

      // Create a hand-woven basket with visible vertical and horizontal strips.
      function createWovenBasket(x, z, scale = 1, tall = false) {
        const basket = new THREE.Group();
        const height = tall ? 0.78 : 0.52;
        const bottomRadius = tall ? 0.31 : 0.34;
        const topRadius = tall ? 0.43 : 0.46;

        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(
            topRadius,
            bottomRadius,
            height,
            28,
            1,
            true
          ),
          wovenBaseMaterial
        );
        body.position.y = height / 2;
        basket.add(body);

        const bottom = new THREE.Mesh(
          new THREE.CylinderGeometry(bottomRadius, bottomRadius, 0.055, 28),
          wovenDarkMaterial
        );
        bottom.position.y = 0.035;
        basket.add(bottom);

        // Vertical reed strips around the basket wall.
        const stripCount = 22;
        for (let i = 0; i < stripCount; i++) {
          const angle = (Math.PI * 2 * i) / stripCount;
          const radius = bottomRadius + (topRadius - bottomRadius) * 0.72;
          const strip = new THREE.Mesh(
            new THREE.BoxGeometry(0.025, height * 0.9, 0.035),
            i % 2 === 0 ? wovenLightMaterial : wovenDarkMaterial
          );
          strip.position.set(
            Math.cos(angle) * radius,
            height / 2,
            Math.sin(angle) * radius
          );
          strip.rotation.y = -angle;
          basket.add(strip);
        }

        // Woven horizontal bands around the basket.
        for (let band = 0; band < 4; band++) {
          const t = 0.18 + band * 0.2;
          const radius = bottomRadius + (topRadius - bottomRadius) * t;
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(radius, 0.022, 6, 36),
            band % 2 === 0 ? wovenLightMaterial : wovenDarkMaterial
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 0.08 + band * (height * 0.23);
          basket.add(ring);
        }

        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(topRadius, 0.035, 8, 36),
          wovenLightMaterial
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.y = height;
        basket.add(rim);

        // Curved reed handle, shaped as an arch over the opening.
        const handlePoints = [
          new THREE.Vector3(-topRadius * 0.72, height * 0.82, 0),
          new THREE.Vector3(-topRadius * 0.62, height + 0.22, 0),
          new THREE.Vector3(0, height + 0.34, 0),
          new THREE.Vector3(topRadius * 0.62, height + 0.22, 0),
          new THREE.Vector3(topRadius * 0.72, height * 0.82, 0),
        ];
        const handleCurve = new THREE.CatmullRomCurve3(handlePoints);
        const handle = new THREE.Mesh(
          new THREE.TubeGeometry(handleCurve, 24, 0.035, 8, false),
          bambooMaterial
        );
        basket.add(handle);

        basket.scale.setScalar(scale);
        basket.position.set(x, 0.275, z);
        basket.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        stall.add(basket);
        return basket;
      }

      // Three larger woven baskets arranged behind the table display.
      createWovenBasket(-1.55, -0.9, 0.92, true);
      createWovenBasket(0, -1.0, 1.08, false);
      createWovenBasket(1.55, -0.9, 0.92, true);

      // Shallow woven trays for the counter.
      function createWovenTray(x, z, radius, height = 0.12) {
        const tray = new THREE.Group();
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(radius, radius * 0.94, 0.045, 32),
          wovenLightMaterial
        );
        base.position.y = 0.04;
        tray.add(base);

        const wall = new THREE.Mesh(
          new THREE.CylinderGeometry(
            radius,
            radius * 0.94,
            height,
            32,
            1,
            true
          ),
          wovenBaseMaterial
        );
        wall.position.y = height / 2 + 0.04;
        tray.add(wall);

        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(radius, 0.025, 6, 36),
          wovenDarkMaterial
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.y = height + 0.04;
        tray.add(rim);

        for (let i = 0; i < 18; i++) {
          const angle = (Math.PI * 2 * i) / 18;
          const reed = new THREE.Mesh(
            new THREE.BoxGeometry(0.018, height * 0.85, 0.025),
            i % 2 ? wovenLightMaterial : wovenDarkMaterial
          );
          reed.position.set(
            Math.cos(angle) * radius * 0.94,
            height / 2 + 0.04,
            Math.sin(angle) * radius * 0.94
          );
          reed.rotation.y = -angle;
          tray.add(reed);
        }

        tray.position.set(x, 1.01, z);
        tray.traverse((child) => {
          if (child.isMesh) child.castShadow = true;
        });
        stall.add(tray);
        return tray;
      }

      const smallTray = createWovenTray(-1.35, 0.85, 0.42, 0.13);
      const mediumTray = createWovenTray(0, 0.85, 0.48, 0.14);
      const flatBasket = createWovenTray(1.35, 0.85, 0.43, 0.1);

      // Rolled bamboo mat, with visible parallel reeds and binding cords.
      const rolledMat = new THREE.Group();
      const matRoll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 1.15, 24),
        bambooMaterial
      );
      matRoll.rotation.z = Math.PI / 2;
      matRoll.position.y = 0.2;
      rolledMat.add(matRoll);

      for (let i = 0; i < 15; i++) {
        const reed = new THREE.Mesh(
          new THREE.CylinderGeometry(0.012, 0.012, 1.16, 6),
          i % 2 ? wovenLightMaterial : wovenDarkMaterial
        );
        reed.rotation.z = Math.PI / 2;
        reed.position.set(
          0,
          0.2 + Math.cos((i / 15) * Math.PI * 2) * 0.16,
          Math.sin((i / 15) * Math.PI * 2) * 0.16
        );
        rolledMat.add(reed);
      }

      for (const x of [-0.32, 0.32]) {
        const tie = new THREE.Mesh(
          new THREE.TorusGeometry(0.195, 0.018, 6, 24),
          wovenDarkMaterial
        );
        tie.rotation.y = Math.PI / 2;
        tie.position.x = x;
        tie.position.y = 0.2;
        rolledMat.add(tie);
      }
      rolledMat.position.set(0, 0.2, -1.55);
      stall.add(rolledMat);

      // Small handmade palm-leaf fan on the counter.
      const fan = new THREE.Group();
      const fanHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.045, 0.48, 10),
        craftWoodMaterial
      );
      fanHandle.position.y = 0.24;
      fan.add(fanHandle);

      const fanShape = new THREE.Shape();
      fanShape.moveTo(0, 0);
      fanShape.quadraticCurveTo(-0.52, 0.38, -0.46, 0.82);
      fanShape.quadraticCurveTo(0, 1.02, 0.46, 0.82);
      fanShape.quadraticCurveTo(0.52, 0.38, 0, 0);
      const fanFace = new THREE.Mesh(
        new THREE.ShapeGeometry(fanShape, 16),
        wovenLightMaterial
      );
      fanFace.position.y = 0.42;
      fan.add(fanFace);

      for (let i = -4; i <= 4; i++) {
        const rib = new THREE.Mesh(
          new THREE.CylinderGeometry(0.009, 0.009, 0.82, 5),
          wovenDarkMaterial
        );
        rib.position.set(i * 0.09, 0.82, 0.012);
        rib.rotation.z = i * 0.12;
        fan.add(rib);
      }
      fan.rotation.x = -0.18;
      fan.position.set(1.65, 1.12, 0.45);
      stall.add(fan);
      stall.userData.basketryFan = fan;

      // A few small wooden handicraft bowls complete the display.
      const bowlMaterial = new THREE.MeshStandardMaterial({
        color: '#9b6539',
        roughness: 0.82,
      });
      for (let i = 0; i < 3; i++) {
        const bowl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.19, 0.13, 0.12, 24, 1, true),
          bowlMaterial
        );
        bowl.position.set(-1.65 + i * 0.22, 1.11 + i * 0.015, 1.35);
        bowl.rotation.z = (i - 1) * 0.08;
        bowl.castShadow = true;
        stall.add(bowl);
      }
    }

    scene.add(stall);

    return stall;
  }

  // ==========================================
  // BUILD SCENE (awaits Tamil font then constructs stalls)
  // ==========================================

  async function buildScene() {
    const tamilFontAvailable = await loadTamilFont();

    // ==========================================
    // THREE MARKET STALLS
    // ==========================================

    const stalls = [
      createStall("The Potter's Corner",          -7,  -5, '#a64f32', 0, tamilFontAvailable),
      createStall("The Weaver's Courtyard",         7,  -5, '#355d75', 1, tamilFontAvailable),
      createStall("The Blacksmith's Forge",         0,   6, '#76513a', 2, tamilFontAvailable),
      createStall('Flower & Garland Stall',       -14,  -5, '#a64f32', 3, tamilFontAvailable),
      createStall('Traditional Snacks Stall',      14,  -5, '#b87932', 4, tamilFontAvailable),
      createStall('Basketry & Handicrafts Stall',   0,  19, '#47734c', 5, tamilFontAvailable),
    ];

    let pendingLoads = marketCharacters.length;   // 21
    onCharacterSettled = function () {
      pendingLoads -= 1;
      if (pendingLoads <= 0) loadingEl.style.display = 'none';
    };

  // ==========================================
  // TRADITIONAL MARKET HANGING STRING LIGHTS
  // ==========================================

  const marketStringLights = [];

  function createMarketStringLights() {
    const bulbMaterial = new THREE.MeshStandardMaterial({
      color: '#fff0c2',
      emissive: '#ffb94f',
      emissiveIntensity: 2.2,
      roughness: 0.35,
    });

    const wireMaterial = new THREE.LineBasicMaterial({
      color: '#49301e',
    });

    const woodMaterial = new THREE.MeshStandardMaterial({
      color: '#684329',
      roughness: 0.9,
    });

    const bulbGeometry = new THREE.SphereGeometry(0.105, 12, 10);

    // Wooden support poles on both sides of the walkway
    const polePositions = [
      { x: -3.4, z: -9 },
      { x: 3.4, z: -9 },
      { x: -3.4, z: -3 },
      { x: 3.4, z: -3 },
      { x: -3.4, z: 3 },
      { x: 3.4, z: 3 },
      { x: -3.4, z: 9 },
      { x: 3.4, z: 9 },
    ];

    const poleHeight = 5.0;

    // Create wooden poles and their top crossbars
    polePositions.forEach((position) => {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.15, poleHeight, 10),
        woodMaterial
      );

      pole.position.set(position.x, poleHeight / 2, position.z);

      pole.castShadow = true;
      pole.receiveShadow = true;
      scene.add(pole);

      // Crossbar at the top of each pole
      const crossbar = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.12, 0.12),
        woodMaterial
      );

      crossbar.position.set(position.x, poleHeight, position.z);

      crossbar.castShadow = true;
      scene.add(crossbar);
    });

    // Four strings connecting the support poles
    const stringPositions = [-9, -3, 3, 9];

    stringPositions.forEach((z, stringIndex) => {
      const wirePoints = [
        new THREE.Vector3(-3.4, 5.0, z),
        new THREE.Vector3(-1.7, 4.75, z),
        new THREE.Vector3(0, 4.65, z),
        new THREE.Vector3(1.7, 4.75, z),
        new THREE.Vector3(3.4, 5.0, z),
      ];

      const wireCurve = new THREE.CatmullRomCurve3(wirePoints);

      const wire = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(wireCurve.getPoints(30)),
        wireMaterial
      );

      scene.add(wire);

      // Three warm bulbs along each wire
      [-2, 0, 2].forEach((x, bulbIndex) => {
        const bulb = new THREE.Mesh(bulbGeometry, bulbMaterial.clone());

        const t = (x + 3.4) / 6.8;
        const wirePosition = wireCurve.getPoint(t);

        bulb.position.copy(wirePosition);
        bulb.position.y -= 0.05;

        scene.add(bulb);

        if (bulbIndex !== 1) {
          const light = new THREE.PointLight('#ffbd70', 5.5, 7, 2);

          light.position.copy(bulb.position);
          light.position.y -= 0.08;

          scene.add(light);

          marketStringLights.push({
            light,
            baseIntensity: 5.5,
            phase: stringIndex * 1.7 + bulbIndex,
          });
        }
      });
    });
  }

  createMarketStringLights();
  // ==========================================
  // TRADITIONAL MARKET DECORATIVE BANNERS
  // ==========================================

  function createMarketBanners() {
    const bannerColors = [
      '#a83232',
      '#e6ad35',
      '#267c70',
      '#d66b32',
      '#704080',
    ];

    const bannerMaterials = bannerColors.map(
      (color) =>
        new THREE.MeshStandardMaterial({
          color,
          side: THREE.DoubleSide,
          roughness: 0.85,
        })
    );

    const cordMaterial = new THREE.LineBasicMaterial({
      color: '#49301e',
    });

    // Both sides of the market walkway
    const sides = [-3.4, 3.4];

    // Four existing support-pole positions
    const poleRows = [-9, -3, 3, 9];

    sides.forEach((x) => {
      for (let i = 0; i < poleRows.length - 1; i++) {
        const startZ = poleRows[i];
        const endZ = poleRows[i + 1];

        // Hanging cord between two wooden poles
        const cordPoints = [
          new THREE.Vector3(x, 4.65, startZ),
          new THREE.Vector3(x, 4.48, (startZ + endZ) / 2),
          new THREE.Vector3(x, 4.65, endZ),
        ];

        const cordCurve = new THREE.CatmullRomCurve3(cordPoints);

        const cord = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(cordCurve.getPoints(20)),
          cordMaterial
        );

        scene.add(cord);

        // Three colourful triangular flags per section
        for (let j = 0; j < 3; j++) {
          const centerZ = startZ + (j + 0.5) * 2;

          const halfWidth = 0.38;
          const topY = 4.48;
          const bottomY = 3.78;

          const flagGeometry = new THREE.BufferGeometry();

          const vertices = new Float32Array([
            x,
            topY,
            centerZ - halfWidth,
            x,
            topY,
            centerZ + halfWidth,
            x,
            bottomY,
            centerZ,
          ]);

          flagGeometry.setAttribute(
            'position',
            new THREE.BufferAttribute(vertices, 3)
          );

          flagGeometry.computeVertexNormals();

          const flag = new THREE.Mesh(
            flagGeometry,
            bannerMaterials[(i * 3 + j) % bannerMaterials.length]
          );

          flag.position.y -= 0.08;

          flag.castShadow = true;
          flag.receiveShadow = true;

          scene.add(flag);
        }
      }
    });
  }

  createMarketBanners();

  // Natural subtle bulb flickering
  function updateMarketStringLights(time) {
    marketStringLights.forEach((item) => {
      const flicker =
        0.96 +
        Math.sin(time * 4 + item.phase) * 0.025 +
        Math.sin(time * 8 + item.phase * 1.5) * 0.015;

      item.light.intensity = item.baseIntensity * flicker;
    });
  }

  // ==========================================
  // POTTERY WHEEL ANIMATION
  // ==========================================

  function updatePotteryWheel(time) {
    const potterStall = stalls[0];

    const wheel = potterStall?.userData.potteryWheel;
    const clayPot = potterStall?.userData.unfinishedPot;

    if (!wheel || !clayPot) return;

    // Continuous wheel rotation
    wheel.rotation.y += Math.min(0.05, 0.03 * 1.8);

    // Natural shaping movement
    const shaping = Math.sin(time * 2.8);

    clayPot.scale.y = 1 + shaping * 0.025;
    clayPot.scale.x = 1 - shaping * 0.012;
    clayPot.scale.z = 1 - shaping * 0.012;
  }

  // ==========================================
  // MOON
  // ==========================================

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 32, 32),
    new THREE.MeshBasicMaterial({ color: '#f6e8bd' })
  );

  moon.position.set(-13, 12, -14);
  scene.add(moon);

  // ==========================================
  // STARS
  // ==========================================

  const starPositions = [];

  for (let i = 0; i < 350; i++) {
    starPositions.push(
      (Math.random() - 0.5) * 45,
      5 + Math.random() * 18,
      (Math.random() - 0.5) * 45
    );
  }

  const starGeometry = new THREE.BufferGeometry();

  starGeometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(starPositions, 3)
  );

  const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({
      color: '#fff1cf',
      size: 0.09,
    })
  );

  scene.add(stars);

  // ==========================================
  // CLICKABLE STALLS
  // ==========================================

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function onPointerDown(event) {
    if (walkMode) return;

    const rect = renderer.domElement.getBoundingClientRect();

    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(stalls, true);

    if (hits.length) {
      let parent = hits[0].object;

      while (parent && !parent.userData.stallName) {
        parent = parent.parent;
      }

      if (parent?.userData.stallName) {
        window.dispatchEvent(
          new CustomEvent('market-stall-selected', {
            detail: { name: parent.userData.stallName },
          })
        );
      }
    }
  }

  renderer.domElement.addEventListener('pointerdown', onPointerDown);

  // ==========================================
  // RESIZE
  // ==========================================

  function onResize() {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
  }

  window.addEventListener('resize', onResize);

  // ==========================================
  // FIRST-PERSON MOVEMENT
  // ==========================================

  const clock = new THREE.Clock();
  const movementSpeed = 5;

  function updateWalking(delta) {
    if (!walkMode || !walkControls.isLocked) return;

    let forward = 0;
    let sideways = 0;

    if (movement.forward) forward += 1;
    if (movement.backward) forward -= 1;
    if (movement.right) sideways += 1;
    if (movement.left) sideways -= 1;

    const length = Math.hypot(forward, sideways);

    if (length > 0) {
      forward /= length;
      sideways /= length;

      walkControls.moveForward(forward * movementSpeed * delta);
      walkControls.moveRight(sideways * movementSpeed * delta);
    }

    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -14, 14);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -14, 14);
    camera.position.y = 1.7;
  }

  // ==========================================
  // ENVIRONMENTAL EFFECT UPDATES
  // ==========================================

  function updateLanterns(time) {
    stalls.forEach((stall) => {
      const phase = stall.userData.lanternPhase || 0;
      const baseIntensity = stall.userData.lanternBaseIntensity || 18;

      const flicker =
        0.94 +
        Math.sin(time * 5 + phase) * 0.045 +
        Math.sin(time * 11 + phase * 1.7) * 0.025;

      if (stall.userData.lanternLight) {
        stall.userData.lanternLight.intensity = baseIntensity * flicker;
      }

      if (stall.userData.lanternMaterial) {
        stall.userData.lanternMaterial.emissiveIntensity = 0.5 * flicker;
      }
    });
  }

  function updateSarees(time) {
    const weaverStall = stalls[1];

    if (!weaverStall?.userData.sarees) return;

    weaverStall.userData.sarees.forEach((pivot) => {
      const phase = pivot.userData.swayPhase;

      pivot.rotation.z = Math.sin(time * 0.8 + phase) * 0.035;
      pivot.rotation.y = Math.sin(time * 0.55 + phase) * 0.012;
    });
  }

  // ==========================================
  // FLOWER GARLAND SWAYING
  // ==========================================

  function updateFlowerGarlands(time) {
    const flowerStall = stalls[3];

    if (!flowerStall?.userData.flowerGarlands) return;

    flowerStall.userData.flowerGarlands.forEach((item) => {
      item.object.rotation.z = Math.sin(time * 1.1 + item.phase) * 0.035;
    });
  }

  // ==========================================
  // SNACK AROMA WISPS
  // ==========================================

  function updateSnackSteam(delta, time) {
    const snackStall = stalls[4];

    if (!snackStall?.userData.snackSteamParticles) return;

    snackStall.userData.snackSteamParticles.forEach((particle) => {
      const data = particle.userData;

      data.age += delta;

      if (data.age >= data.life) {
        data.age = 0;
        data.phase = Math.random() * Math.PI * 2;
        data.life = 1.8 + Math.random() * 0.6;
      }

      const progress = data.age / data.life;

      particle.position.set(
        data.baseX + Math.sin(time * 1.5 + data.phase) * 0.035,
        1.23 + progress * 0.58,
        data.baseZ + Math.cos(time * 1.2 + data.phase) * 0.025
      );

      const scale = 0.5 + progress * 1.1;

      particle.scale.setScalar(scale);

      particle.material.opacity = Math.sin(progress * Math.PI) * 0.22;
    });
  }

  // ==========================================
  // BASKETRY FAN MOVEMENT
  // ==========================================

  function updateBasketryFan(time) {
    const basketryStall = stalls[5];

    const fan = basketryStall?.userData.basketryFan;

    if (!fan) return;

    fan.rotation.z = -0.18 + Math.sin(time * 1.3) * 0.045;

    fan.rotation.y = Math.sin(time * 0.9) * 0.025;
  }

  function updateSmoke(delta) {
    const blacksmithStall = stalls[2];
    const particles = blacksmithStall.userData.smokeParticles || [];

    particles.forEach((smoke) => {
      const data = smoke.userData;

      data.age += delta;

      if (data.age >= data.life) {
        data.age = 0;
        data.life = 3.2 + Math.random() * 1.5;
        data.phase = Math.random() * Math.PI * 2;
        data.baseX = (Math.random() - 0.5) * 0.18;
        data.baseZ = -1 + (Math.random() - 0.5) * 0.12;
        data.speed = 0.65 + Math.random() * 0.25;
      }

      const progress = THREE.MathUtils.clamp(data.age / data.life, 0, 1);

      smoke.position.set(
        data.baseX + Math.sin(data.age * 1.5 + data.phase) * 0.13,
        2.78 + progress * 2.7,
        data.baseZ + Math.sin(data.age * 0.9 + data.phase) * 0.07
      );

      const scale = 0.55 + progress * 1.4;

      smoke.scale.setScalar(scale);
      smoke.material.opacity = (1 - progress) * 0.2;
    });
  }

  function updateSparks(delta) {
    const blacksmithStall = stalls[2];
    const sparks = blacksmithStall.userData.sparks || [];

    sparks.forEach((spark) => {
      const data = spark.userData;

      data.age += delta;

      if (data.age >= data.life) {
        data.age = 0;
        data.life = 0.55 + Math.random() * 0.65;
        data.startX = (Math.random() - 0.5) * 0.65;
        data.startY = 0.88;
        data.startZ = -0.12 + (Math.random() - 0.5) * 0.12;
        data.velocityX = (Math.random() - 0.5) * 0.55;
        data.velocityZ = (Math.random() - 0.5) * 0.25;
        data.riseSpeed = 0.65 + Math.random() * 0.8;
      }

      const progress = THREE.MathUtils.clamp(data.age / data.life, 0, 1);

      spark.position.set(
        data.startX + data.velocityX * data.age,
        data.startY + data.riseSpeed * data.age,
        data.startZ + data.velocityZ * data.age
      );

      const visibility = 1 - progress;

      spark.material.opacity = visibility * 0.9;
      spark.scale.setScalar(0.45 + visibility * 0.55);
    });
  }

  // ==========================================
  // MAIN ANIMATION LOOP
  // ==========================================

  let animationId;

  function animate() {
    animationId = requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsedTime = clock.elapsedTime;

    if (walkMode) {
      updateWalking(delta);
    } else {
      controls.update();
    }

    updateCharacterAnimations(elapsedTime, delta);

    // ROTATING POTTERY WHEEL
    updatePotteryWheel(elapsedTime, delta);

    // LANTERN FLICKERING
    updateLanterns(elapsedTime);

    // MARKET STRING LIGHT FLICKERING
    updateMarketStringLights(elapsedTime);

    // SAREE SWAYING
    updateSarees(elapsedTime);

    // FLOWER GARLAND MOVEMENT
    updateFlowerGarlands(elapsedTime);

    // SNACK AROMA EFFECT
    updateSnackSteam(delta, elapsedTime);

    // BASKETRY FAN MOVEMENT
    updateBasketryFan(elapsedTime);

    // CHIMNEY SMOKE
    updateSmoke(delta);

    // FLOATING FORGE SPARKS
    updateSparks(delta);

    // ORIGINAL FORGE FIRE FLICKER
    const blacksmithStall = stalls[2];

    if (blacksmithStall.userData.fire) {
      const flicker = 0.8 + Math.random() * 0.4;

      blacksmithStall.userData.fire.intensity = 16 * flicker;

      blacksmithStall.userData.flame.scale.y = 0.8 + Math.random() * 0.5;

      if (blacksmithStall.userData.fireCore) {
        blacksmithStall.userData.fireCore.scale.y = 0.65 + Math.random() * 0.2;
      }

      if (blacksmithStall.userData.fireYellow) {
        blacksmithStall.userData.fireYellow.scale.y = 0.7 + Math.random() * 0.3;
      }
    }

    renderer.render(scene, camera);
  }

  marketCharacters.forEach(loadMarketCharacter);
  animate();
  }

  buildScene();

  // ==========================================
  // CLEANUP
  // ==========================================

  return function destroyMarketScene() {
    cancelAnimationFrame(animationId);

    window.removeEventListener('resize', onResize);

    document.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('keyup', onKeyUp);

    renderer.domElement.removeEventListener('pointerdown', onPointerDown);

    walkButton.remove();
    loadingEl.remove();

    if (walkControls.isLocked) {
      walkControls.unlock();
    }

    controls.dispose();
    renderer.dispose();
  };
}
