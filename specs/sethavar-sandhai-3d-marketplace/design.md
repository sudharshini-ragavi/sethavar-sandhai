# Design Document

## Overview

Sethavar Sandhai ("Artisan Market") is an interactive 3D cultural-heritage web application built with
Three.js v0.187, Vite 8, and vanilla JavaScript. The application consists of a styled HTML landing page
and an embedded WebGL scene that places the user inside a procedurally constructed Tamil night
marketplace containing six craft stalls, six animated shopkeepers, fifteen roaming customers, two camera
modes, and an HTML popup layer for craft details.

This document covers two scopes:

- **Existing architecture** — a faithful record of the system as it stands, so that maintainers can
  navigate the codebase and understand every major subsystem without reading all 124 kB of source.
- **Improvement designs** — five targeted, surgical changes to the existing code that raise
  reliability, accessibility, and usability to production quality. None of the improvements involve
  rewriting existing modules; all changes are additive edits or minimal replacements of specific
  functions and constants.

---

## Architecture

### High-Level Component Diagram

```mermaid
graph TD
    Browser["Browser (DOM)"]

    subgraph "HTML Entry (index.html)"
        AppDiv["#app div"]
    end

    subgraph "src/main.js"
        CraftsArray["crafts[] data array"]
        HTMLBuilder["HTML builder (innerHTML)"]
        ModalLogic["CraftModal open/close"]
        StallEventListener["window 'market-stall-selected' listener"]
        SceneInit["createMarketScene(container)"]
    end

    subgraph "src/market3d.js — createMarketScene(container)"
        SceneGraph["THREE.Scene"]
        Renderer["WebGLRenderer (ACES, PCF shadows)"]
        Camera["PerspectiveCamera"]
        OrbitCtrl["OrbitControls"]
        WalkCtrl["PointerLockControls"]
        GLBLoader["GLTFLoader + MeshoptDecoder"]
        ModelCache["modelCache Map<file, Promise<GLTF>>"]
        StallBuilder["createStall() ×6 → stalls[]"]
        CharLoader["loadMarketCharacter() ×21"]
        AnimChars["animatedCharacters[]"]
        UpdateLoop["animate() — RAF loop"]
        RaycasterClick["onPointerDown raycaster"]
        UpdateWalking["updateWalking(delta)"]
    end

    subgraph "External Resources"
        CDN["GitHub CDN (GLB files)"]
        LocalModels["public/models/characters/ (bundled GLBs)"]
        GoogleFonts["fonts.gstatic.com (Noto Sans Tamil)"]
    end

    Browser --> AppDiv
    AppDiv --> HTMLBuilder
    HTMLBuilder --> SceneInit
    SceneInit --> Renderer
    SceneInit --> SceneGraph
    SceneInit --> StallBuilder
    SceneInit --> CharLoader
    CharLoader --> ModelCache
    ModelCache --> LocalModels
    ModelCache --> CDN
    StallBuilder --> SceneGraph
    AnimChars --> UpdateLoop
    UpdateLoop --> Renderer
    RaycasterClick -->|CustomEvent| StallEventListener
    StallEventListener --> ModalLogic
    CraftsArray --> ModalLogic
```

### Camera Mode State Machine

```mermaid
stateDiagram-v2
    [*] --> Overview : page load
    Overview : OrbitControls enabled\ncamera at (13, 10, 17)
    WalkMode : PointerLockControls locked\ncamera at (1.7 y)\nWASD movement\nHUD visible

    Overview --> WalkMode : "Enter the Market" button clicked\n→ walkControls.lock()
    WalkMode --> Overview : Escape key or button click\n→ walkControls.unlock()\ncamera reset to overviewPosition
```

### Asset Loading Data Flow

```mermaid
sequenceDiagram
    participant MS as market3d.js
    participant Cache as modelCache Map
    participant Local as /models/characters/
    participant CDN as GitHub CDN

    MS->>Cache: loadModel(file) — cache miss?
    Cache-->>MS: miss
    MS->>Local: HEAD /models/characters/{file}
    alt 200 OK
        Local-->>MS: 200
        MS->>Local: GLTFLoader.load(localURL)
        Local-->>MS: GLTF
    else 404 / error
        MS->>CDN: GLTFLoader.load(cdnURL)
        CDN-->>MS: GLTF (or error)
        alt load error
            CDN-->>MS: error
            MS->>MS: createFallbackCharacter(info)
        end
    end
    MS->>Cache: store Promise in modelCache
```

---

## Components and Interfaces

### `index.html`

A minimal HTML shell. Contains a single `<div id="app">` and one `<script type="module">`
pointing at `src/main.js`. The only content that must change for Improvement 5 is the
`<title>` text.

### `src/main.js`

**Responsibilities:**
- Defines the `crafts` array (6 objects with `id`, `icon`, `name`, `subtitle`, `description`,
  `skills`, `story`).
- Builds the full page DOM via a single `app.innerHTML = …` assignment, including the sticky nav,
  hero section, `#virtual-market` section containing `#market-3d`, the craft grid, mission section,
  and footer.
- Calls `createMarketScene(marketContainer)` to boot the 3D scene.
- Manages the `#craft-modal` overlay: `openCraftModal(craft)`, `closeModal()`.
- Listens for `market-stall-selected` CustomEvents on `window` and maps the stall name to a craft
  object.

**Key interfaces:**

```js
// crafts array entry shape
{
  id: string,          // 'potter' | 'weaver' | 'blacksmith' | 'flower' | 'snacks' | 'basketry'
  icon: string,        // emoji
  name: string,        // display name, matches stall.userData.stallName
  subtitle: string,
  description: string,
  skills: string[],
  story: string
}

// CustomEvent from market3d.js
new CustomEvent('market-stall-selected', { detail: { name: string } })
```

### `src/market3d.js` — `createMarketScene(container)`

The single export. Everything 3D lives inside this factory function's closure. Returns
`destroyMarketScene()`.

**Scene initialisation constants:**
| Constant | Value |
|---|---|
| Background colour | `#080d1c` |
| Fog near / far | 18 / 55 |
| Hemisphere light sky / ground | `#1a2a4a` / `#0d1a0d` |
| Directional light colour | `#e8d5b0`, intensity 1.8, shadow map 2048×2048 |
| Ambient light | `#162030`, intensity 0.4 |
| Moon position | `(-13, 12, -14)` |
| Star count | 350 |
| Tone mapping | `ACESFilmicToneMapping`, exposure 1.15 |
| Shadow map type | `PCFShadowMap` |
| Overview camera position | `(13, 10, 17)` |

**Key functions (existing):**

```js
// GLB loader with Map cache; Improvement 1 adds local-first probe
function loadModel(file: string): Promise<GLTF>

// Builds one stall group with all craft props, lights, sign texture
// Improvement 3 adds: roof.userData.isRoof = true; stall.userData.roofMesh = roof
// Improvement 4 makes sign texture rendering async
function createStall(name: string, x: number, z: number, roofColor: string, index: number): THREE.Group

// Clones skeleton from GLTF, normalises height, positions, calls prepareCharacterAnimation
// Improvement 1 adds fallback on catch
async function loadMarketCharacter(info: CharacterInfo): Promise<void>

// Pushes bone references and state into animatedCharacters[]
function prepareCharacterAnimation(character: THREE.Group, info: CharacterInfo): void

// Drives all shopkeeper and customer bone animations each frame
function updateCharacterAnimations(time: number, delta: number): void

// Per-customer waypoint path-following and collision side-step
function updateCustomerMovement(data: CharacterData, delta: number): void

// Applies WASD movement and WalkClamp; Improvement 2 changes clamp constants
function updateWalking(delta: number): void

// RAF loop — calls all update functions then renderer.render()
function animate(): void

// Raycaster click → market-stall-selected CustomEvent
function onPointerDown(event: PointerEvent): void

// Improvement 3 adds this new listener
function onPointerMove(event: PointerEvent): void

// Cancels RAF, removes listeners, disposes renderer
function destroyMarketScene(): void
```

### `src/style.css`

All styles in one file (~12 kB). Includes layout for `.topbar`, `.hero`, `.virtual-market-section`,
`#market-3d` (height 600 px, `position: relative`), `.craft-grid`, `.craft-card`, `.modal`, and
responsive breakpoints at 850 px and 600 px. The improvements add CSS rules for `#market-loading`
and `#walk-hud` only; no existing rules change.

---

## Data Models

### CharacterInfo (input to `loadMarketCharacter`)

```js
{
  file: string,          // GLB filename, e.g. 'Female_Adult_01.glb'
  name: string,          // human label, e.g. 'Customer 1'
  role: 'potter' | 'weaver' | 'blacksmith' | 'flowerVendor' |
        'snackVendor' | 'basketVendor' | 'customer',
  x: number,             // shopkeeper spawn x (shopkeepers only)
  z: number,             // shopkeeper spawn z (shopkeepers only)
  rotation: number,      // initial Y-axis rotation (radians)
  phase: number,         // animation phase offset
  path?: [number, number][],  // customer route waypoints [x, z]
  visits?: VisitEntry[],      // customer stall visit data
  speed?: number,             // customer walk speed (default 1.6)
}
```

### CharacterData (stored in `animatedCharacters[]`)

```js
{
  character: THREE.Group,
  name: string,
  role: string,
  phase: number,
  baseY: number,
  bones: BoneMap,          // { spine, head, rightArm, leftArm, ... }
  walkTime: number,
  isMoving: boolean,
  path?: [number, number][],
  waypoint: number,
  visits: VisitEntry[],
  currentVisit: VisitEntry | null,
  pauseTimer: number,
  pauseDuration: number,
  pauseElapsed: number,
  speed: number,
  observationSpeed: number,
  observationPhase: number,
  prop?: THREE.Object3D,     // weaver shuttle or blacksmith hammer
}
```

### VisitEntry

```js
{
  waypoint: number,          // index into path[] where customer stops
  shop: string,              // stall display name
  lookAt: { x: number, z: number }  // point the customer faces while visiting
}
```

### StallGroup (`userData` extensions)

```js
stall.userData = {
  stallName: string,
  lanternLight: THREE.PointLight,
  lanternBaseIntensity: number,
  lanternPhase: number,
  lanternMaterial: THREE.MeshStandardMaterial,  // lantern globe
  sarees?: THREE.Object3D[],           // weaver stall only
  flowerGarlands?: { object, phase }[], // flower stall only
  snackSteamParticles?: THREE.Mesh[],  // snack stall only
  basketryFan?: THREE.Object3D,        // basketry stall only
  smokeParticles?: THREE.Mesh[],       // blacksmith stall only
  sparks?: THREE.Mesh[],               // blacksmith stall only
  fire?: THREE.PointLight,             // blacksmith stall only
  flame?: THREE.Mesh,                  // blacksmith stall only
  fireCore?: THREE.Mesh,               // blacksmith stall only
  // Added by Improvement 3:
  roofMesh: THREE.Mesh,
}
```

### SignTextureParams (Improvement 4)

```js
{
  shopName: string,     // Tamil Unicode text, e.g. 'மண்பாண்டக் கடை'
  englishName: string,  // romanisation fallback, e.g. "Mann Paanda Kadai"
  index: number,        // stall index 0–5 (selects canvas background colour tint)
}
```

---

## Improvement Designs

### Improvement 1: Asset Reliability

**Scope:** `loadModel`, `loadMarketCharacter`, and new helpers inside `createMarketScene`.

#### 1.1 Loading Indicator

Inject a `<div id="market-loading">` as the first child of `container` immediately inside
`createMarketScene`, before the renderer canvas is appended:

```js
const loadingEl = document.createElement('div');
loadingEl.id = 'market-loading';
loadingEl.innerHTML = `
  <div class="market-spinner"></div>
  <p>Loading the market…</p>
`;
container.appendChild(loadingEl);
```

Track all 21 character load promises. When every promise has either resolved or rejected, set
`loadingEl.style.display = 'none'`.

```js
let pendingLoads = marketCharacters.length;   // 21

function onCharacterSettled() {
  pendingLoads -= 1;
  if (pendingLoads <= 0) loadingEl.style.display = 'none';
}
```

Each `loadMarketCharacter` call must call `onCharacterSettled()` in both its success path and its
catch block.

The loading indicator element must also be removed in `destroyMarketScene`:

```js
loadingEl.remove();
```

#### 1.2 Local-first GLB probe

Replace `loadModel` with a version that probes `/models/characters/${file}` with a `HEAD` request
before falling back to the CDN:

```js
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
```

The `HEAD` request succeeds silently for local files and falls back to CDN on a network error or
non-2xx response.

#### 1.3 Fallback character

Add a `createFallbackCharacter(info)` helper that returns a styled placeholder:

```js
function createFallbackCharacter(info) {
  const group = new THREE.Group();

  // Body: capsule-like stack (BoxGeometry is universally supported)
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#c0392b',
    roughness: 0.8,
  });
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.25), bodyMat);
  torso.position.y = 0.9;
  group.add(torso);

  const headMat = new THREE.MeshStandardMaterial({
    color: '#e8c49a',
    roughness: 0.7,
  });
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), headMat);
  head.position.y = 1.45;
  group.add(head);

  const startX = info.path ? info.path[0][0] : info.x;
  const startZ = info.path ? info.path[0][1] : info.z;
  group.position.set(startX, 0, startZ);
  group.rotation.y = info.rotation ?? 0;

  scene.add(group);

  // Push minimal entry so customer path-finding does not crash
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
      waypoint: 0,
      visits: info.visits ?? [],
      currentVisit: null,
      pauseTimer: 0,
      pauseDuration: 3.0,
      pauseElapsed: 0,
      speed: info.speed ?? 1.6,
      observationSpeed: 1.0,
      observationPhase: 0,
    });
  }

  return group;
}
```

#### 1.4 Updated `loadMarketCharacter` catch block

Replace the existing `catch` block:

```js
// Before (logs only):
catch (error) {
  console.error(`Could not load ${info.file}:`, error);
}

// After (fallback + settled counter):
catch (error) {
  console.error(`Could not load ${info.file}:`, error);
  createFallbackCharacter(info);
  onCharacterSettled();
}
```

The success path gains `onCharacterSettled()` just before the closing brace of the `try` block.

---

### Improvement 2: Walk Mode Camera Bounds

**Scope:** Two constant values inside `updateWalking` in `market3d.js`.

#### Stall positions and clearance analysis

| Stall | World (x, z) | Required clearance (6 units) | Needed x range | Needed z range |
|---|---|---|---|---|
| Potter's Corner | (−7, −5) | ±6 | [−13, −1] | [−11, 1] |
| Weaver's Courtyard | (7, −5) | ±6 | [1, 13] | [−11, 1] |
| Blacksmith's Forge | (0, 6) | ±6 | [−6, 6] | [0, 12] |
| Flower & Garland Stall | (−14, −5) | ±6 | [**−20**, −8] | [−11, 1] |
| Traditional Snacks Stall | (14, −5) | ±6 | [8, **20**] | [−11, 1] |
| Basketry & Handicrafts | (0, 19) | ±6 | [−6, 6] | [13, **25**] |

The Flower Stall needs x ≥ −20 and the Snacks Stall needs x ≤ 20, so the x bounds must be at
least [−22, 22] (3 units of extra clearance beyond the furthest stall reach). The Basketry Stall
at z = 19 needs z ≤ 25, so z must reach at least +22. The z lower bound can remain −14 because the
southernmost stalls sit at z = −5, comfortably inside [−14, …].

#### Surgical fix

In `updateWalking`, change two lines (currently at line 4385–4386):

```js
// Before:
camera.position.x = THREE.MathUtils.clamp(camera.position.x, -14, 14);
camera.position.z = THREE.MathUtils.clamp(camera.position.z, -14, 14);

// After:
camera.position.x = THREE.MathUtils.clamp(camera.position.x, -22, 22);
camera.position.z = THREE.MathUtils.clamp(camera.position.z, -14, 22);
```

No other code changes are required for this improvement.

---

### Improvement 3: Interactive Hover Feedback

**Scope:** `createStall` (tag roof), plus a new `onPointerMove` listener and `hoveredStall` state
variable inside `createMarketScene`.

#### 3.1 Tag roof mesh in `createStall`

After `stall.add(roof)` (line ≈1578), add:

```js
roof.userData.isRoof = true;
stall.userData.roofMesh = roof;
```

The roof mesh is the `ConeGeometry` added with `roofColor`. Its material is a
`MeshStandardMaterial`, so `emissive` and `emissiveIntensity` are available.

#### 3.2 Hover state variables

Declare after the `stalls` array is built:

```js
let hoveredStall = null;      // THREE.Group | null

const HOVER_EMISSIVE_COLOR   = '#ffad52';
const HOVER_EMISSIVE_INTENSITY = 0.5;
const REST_EMISSIVE_INTENSITY  = 0.0;
```

#### 3.3 `onPointerMove` listener

```js
function onPointerMove(event) {
  if (walkMode) return;

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(stalls, true);

  let newHovered = null;

  if (hits.length > 0) {
    let ancestor = hits[0].object;
    while (ancestor && !ancestor.userData.stallName) {
      ancestor = ancestor.parent;
    }
    if (ancestor?.userData.stallName) newHovered = ancestor;
  }

  if (newHovered !== hoveredStall) {
    // Restore previous hovered stall
    if (hoveredStall) {
      const prevRoof = hoveredStall.userData.roofMesh;
      if (prevRoof) {
        prevRoof.material.emissiveIntensity = REST_EMISSIVE_INTENSITY;
      }
    }

    // Apply glow to new hovered stall
    if (newHovered) {
      const roof = newHovered.userData.roofMesh;
      if (roof) {
        roof.material.emissive.set(HOVER_EMISSIVE_COLOR);
        roof.material.emissiveIntensity = HOVER_EMISSIVE_INTENSITY;
      }
      renderer.domElement.style.cursor = 'pointer';
    } else {
      renderer.domElement.style.cursor = 'grab';
    }

    hoveredStall = newHovered;
  }
}

renderer.domElement.addEventListener('pointermove', onPointerMove);
```

The `pointer` vector is already declared for `onPointerDown`; it is reused here.

#### 3.4 Cleanup in `destroyMarketScene`

```js
renderer.domElement.removeEventListener('pointermove', onPointerMove);
```

#### 3.5 Walk mode cursor reset

Inside the existing `walkControls.addEventListener('lock', …)` handler, add:

```js
renderer.domElement.style.cursor = 'default';
```

Inside the existing `walkControls.addEventListener('unlock', …)` handler, add:

```js
renderer.domElement.style.cursor = 'grab';
if (hoveredStall) {
  const roof = hoveredStall.userData.roofMesh;
  if (roof) roof.material.emissiveIntensity = REST_EMISSIVE_INTENSITY;
  hoveredStall = null;
}
```

---

### Improvement 4: Reliable Tamil Font

**Scope:** The sign canvas rendering block inside `createStall`, extracted into an async helper and
hoisted before stall construction.

#### 4.1 Font constants

```js
const TAMIL_FONT_FAMILY = 'NotoSansTamil';
const TAMIL_FONT_URL =
  'url(https://fonts.gstatic.com/s/notosanstamil/v35/' +
  'ieVc2YdFI3GCY6SyQy1KfSoxlIFqPHe7Ajk9abQ.woff2)';
const TAMIL_FONT_TIMEOUT_MS = 5000;

const shopTamilNames = [
  'மண்பாண்டக் கடை',
  'நெசவாளர் கூடம்',
  'கொல்லன் பட்டறை',
  'பூ மற்றும் மாலை கடை',
  'பாரம்பரிய தின்பண்ட கடை',
  'கூடைப்பின்னல் கடை',
];

const shopEnglishNames = [
  'Mann Paanda Kadai',
  'Nesavalar Koodam',
  'Kollan Pattarai',
  'Poo Maalai Kadai',
  'Parambariya Thindal Kadai',
  'Koodai Pinnal Kadai',
];
```

#### 4.2 `loadTamilFont()` — one-time async helper

```js
async function loadTamilFont() {
  const face = new FontFace(TAMIL_FONT_FAMILY, TAMIL_FONT_URL);
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Tamil font timeout')), TAMIL_FONT_TIMEOUT_MS)
  );
  try {
    const loaded = await Promise.race([face.load(), timeout]);
    document.fonts.add(loaded);
    return true;   // font available
  } catch {
    console.warn('Tamil font unavailable — falling back to English sign names.');
    return false;  // use English fallback
  }
}
```

#### 4.3 `createSignTexture(index, tamilAvailable)` — synchronous canvas draw

```js
function createSignTexture(index, tamilAvailable) {
  const signCanvas = document.createElement('canvas');
  signCanvas.width  = 1024;
  signCanvas.height = 256;
  const ctx = signCanvas.getContext('2d');

  // Background
  ctx.fillStyle = '#704326';
  ctx.fillRect(0, 0, 1024, 256);

  // Outer golden border
  ctx.strokeStyle = '#e5b45c';
  ctx.lineWidth = 12;
  ctx.strokeRect(18, 18, 988, 220);

  // Inner border
  ctx.strokeStyle = '#bd8b48';
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 32, 960, 192);

  // Text
  ctx.fillStyle = '#ffe1a0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#2b160c';
  ctx.shadowBlur = 5;

  const label = tamilAvailable
    ? shopTamilNames[index]
    : shopEnglishNames[index];

  const fontFamily = tamilAvailable
    ? `"${TAMIL_FONT_FAMILY}", "Latha", sans-serif`
    : 'sans-serif';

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
```

#### 4.4 Integration: pre-pass before stall construction

Before the `stalls` array is built, await font loading:

```js
// Runs once; resolves to true (Tamil) or false (English fallback)
const tamilFontAvailable = await loadTamilFont();

const stalls = [
  createStall("The Potter's Corner",        -7,  -5, '#a64f32', 0, tamilFontAvailable),
  createStall("The Weaver's Courtyard",      7,  -5, '#355d75', 1, tamilFontAvailable),
  createStall("The Blacksmith's Forge",      0,   6, '#76513a', 2, tamilFontAvailable),
  createStall('Flower & Garland Stall',    -14,  -5, '#a64f32', 3, tamilFontAvailable),
  createStall('Traditional Snacks Stall',   14,  -5, '#b87932', 4, tamilFontAvailable),
  createStall('Basketry & Handicrafts Stall', 0, 19, '#47734c', 5, tamilFontAvailable),
];
```

`createStall` gains the fifth parameter `tamilFontAvailable: boolean` and calls
`createSignTexture(index, tamilFontAvailable)` instead of the inline canvas block.

Because `createMarketScene` is called synchronously from `main.js` and returns a cleanup function,
the async pre-pass must be wrapped:

```js
export function createMarketScene(container) {
  if (!container) return;

  // ... synchronous setup (scene, renderer, camera, lights) ...

  async function buildScene() {
    const tamilFontAvailable = await loadTamilFont();
    // build stalls, then start loadMarketCharacter loop, then animate()
  }

  buildScene();

  return destroyMarketScene;
}
```

The existing synchronous setup (scene, renderer, camera, OrbitControls, lighting, ground, moon,
stars, string lights) stays outside `buildScene`. Only stall construction and character loading
move inside it.

---

### Improvement 5: General UX and Polish

#### 5.1 Page title

In `index.html`, change:

```html
<!-- Before -->
<title>Vite + JS</title>

<!-- After -->
<title>Sethavar Sandhai</title>
```

#### 5.2 Remove unused files

Delete the following files from the project:

- `src/counter.js`
- `src/assets/hero.png`
- `src/assets/vite.svg`
- `src/assets/javascript.svg`

No import in `main.js` or `market3d.js` references these files, so deletion is safe.

#### 5.3 Loading indicator styles

Add to `src/style.css`:

```css
#market-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(8, 13, 28, 0.85);
  color: #f5d28d;
  font-family: inherit;
  font-size: 1rem;
  gap: 1rem;
  z-index: 10;
  pointer-events: none;
}

.market-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(245, 210, 141, 0.2);
  border-top-color: #f5d28d;
  border-radius: 50%;
  animation: market-spin 0.9s linear infinite;
}

@keyframes market-spin {
  to { transform: rotate(360deg); }
}
```

#### 5.4 Walk mode HUD

Inject a `<div id="walk-hud">` inside `container` alongside the walk button, initially hidden:

```js
const hudEl = document.createElement('div');
hudEl.id = 'walk-hud';
hudEl.innerHTML = `
  <span class="hud-key">W</span> Forward &nbsp;
  <span class="hud-key">S</span> Backward &nbsp;
  <span class="hud-key">A</span> Left &nbsp;
  <span class="hud-key">D</span> Right &nbsp;
  <span class="hud-key">ESC</span> Exit
`;
hudEl.style.display = 'none';
container.appendChild(hudEl);
```

Show on lock, hide on unlock — added to the existing `walkControls` event handlers:

```js
walkControls.addEventListener('lock', () => {
  walkMode = true;
  walkButton.textContent = '✕ Exit Walk Mode';
  walkButton.style.background = '#704326';
  hudEl.style.display = 'block';          // ← new
});

walkControls.addEventListener('unlock', () => {
  walkMode = false;
  hudEl.style.display = 'none';           // ← new
  // ... existing reset code ...
});
```

HUD CSS in `src/style.css`:

```css
#walk-hud {
  position: absolute;
  bottom: 56px;
  left: 16px;
  background: rgba(8, 13, 28, 0.78);
  color: #f5d28d;
  font-size: 0.78rem;
  padding: 8px 14px;
  border-radius: 6px;
  pointer-events: none;
  z-index: 10;
  white-space: nowrap;
}

.hud-key {
  display: inline-block;
  background: rgba(245, 210, 141, 0.15);
  border: 1px solid rgba(245, 210, 141, 0.4);
  border-radius: 3px;
  padding: 1px 6px;
  font-weight: 700;
  font-size: 0.75rem;
}
```

Remove `hudEl` in `destroyMarketScene`:

```js
hudEl.remove();
```

#### 5.5 Mobile / no-pointer-lock guard

Replace the `walkButton` click handler:

```js
walkButton.addEventListener('click', () => {
  if (walkMode) {
    walkControls.unlock();
    return;
  }

  // Guard: pointer lock requires a desktop browser
  const hasPointerLock = typeof document.exitPointerLock === 'function';
  const isMobileWidth  = window.innerWidth < 600;

  if (!hasPointerLock || isMobileWidth) {
    walkButton.title =
      'Walk mode requires a desktop browser with pointer lock support.';
    walkButton.setAttribute('aria-disabled', 'true');
    return;
  }

  controls.enabled = false;
  walkControls.lock();
});
```

The `title` attribute surfaces as a native browser tooltip on hover. No additional DOM element is
needed unless a custom tooltip is preferred.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a
system — essentially, a formal statement about what the system should do. Properties serve as the
bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Fallback character placed on load failure

*For any* character slot index (0–20), if the GLB load promise rejects, a visible mesh group SHALL
exist in the scene at the character's intended spawn position after the catch block executes, and no
unhandled JavaScript exception SHALL propagate.

**Validates: Requirements 10.2, 10.3**

---

### Property 2: Local-first asset resolution

*For any* GLB filename, if a `HEAD` request to `/models/characters/{file}` returns a 2xx status,
the URL passed to `GLTFLoader.load` SHALL be the local path, not the CDN URL.

**Validates: Requirements 10.5**

---

### Property 3: Surviving characters animate after partial failure

*For any* non-empty subset of character indices whose loads fail, every entry in `animatedCharacters`
whose character was successfully loaded SHALL have a non-empty `bones` object and a valid `character`
group, and SHALL be updated without error on the next call to `updateCharacterAnimations`.

**Validates: Requirements 10.6**

---

### Property 4: Walk camera stays inside bounding volume

*For any* `(x, z)` pair supplied to `updateWalking` as the starting camera position, the resulting
`camera.position` after one call SHALL satisfy `x ∈ [−22, 22]` and `z ∈ [−14, 22]`.

**Validates: Requirements 11.3**

---

### Property 5: All stall positions are inside WalkClamp bounds

*For all* six stall world-space coordinates `(x, z)`, each coordinate SHALL strictly satisfy
`x > −22`, `x < 22`, `z > −14`, and `z < 22`.

**Validates: Requirements 11.4, 11.5**

---

### Property 6: Hover applies EmissiveGlow to the nearest stall only

*For any* raycaster hit list containing two or more stall meshes at different distances, the
EmissiveGlow (emissiveIntensity ≥ 0.4 on the roof mesh) SHALL be applied only to the stall whose
first hit has the smallest distance value, and all other stall roof meshes SHALL have
emissiveIntensity equal to their resting value (0.0).

**Validates: Requirements 12.1, 12.6**

---

### Property 7: Hover glow is restored on cursor leave

*For any* stall, after a pointermove event that hits the stall followed by a pointermove event that
hits no stall, the stall's roof `emissiveIntensity` SHALL equal its resting value (0.0).

**Validates: Requirements 12.2**

---

### Property 8: Sign canvas contains non-background pixels after rendering

*For any* stall index (0–5), after `createSignTexture` executes (regardless of Tamil font
availability), sampling the canvas pixel data at the vertical centre row SHALL reveal at least one
pixel whose RGB values differ from the background colour `(112, 67, 38)`.

**Validates: Requirements 13.2, 13.3, 13.4**

---

## Error Handling

### GLB Load Failures (Requirement 10)

Every `loadMarketCharacter` invocation is wrapped in a `try / catch`. On error, the catch block:
1. Logs the error to `console.error` with the filename.
2. Calls `createFallbackCharacter(info)` to place a placeholder mesh.
3. Calls `onCharacterSettled()` to decrement the pending-load counter so the loading indicator
   eventually hides.

The `animate()` loop is never involved in loading; a failed character does not affect the RAF
continuation.

### Tamil Font Load Failures (Requirement 13)

`loadTamilFont()` uses `Promise.race` against a 5-second timeout. Any rejection (network failure
or timeout) causes the function to return `false`. All six `createSignTexture` calls then render
the English romanisation instead. The scene continues to build normally.

### Pointer Lock Unavailability (Requirement 14)

The walk button click handler checks `typeof document.exitPointerLock === 'function'` before
calling `walkControls.lock()`. If the check fails (mobile browser, iFrame, insecure context), the
lock is not attempted and a tooltip message is set on the button.

### Raycaster Miss

Both `onPointerDown` and `onPointerMove` check `hits.length > 0` before traversing the ancestor
chain. An empty hit array causes both functions to return or clear state silently.

### Container Not Found

`createMarketScene(container)` returns `undefined` immediately if `container` is falsy, preventing
all subsequent Three.js construction from running.

---

## Performance Considerations

### Model Caching

`loadModel(file)` stores each load promise in a `Map` keyed by filename. All 15 customers share
three GLB files (cycling `index % 3`), so only three GLB network requests are made for the entire
customer population. The `HEAD` probe for local-first loading adds one extra request per unique
filename, but each probe is tiny and runs in parallel with the GLTFLoader call it triggers.

### Shadow Map Resolution

The directional moonlight shadow map is 2048 × 2048. All other lights (PointLights) use the
renderer default. Lowering `PCFShadowMap` to `PCFSoftShadowMap` would improve quality at a small
cost; this document does not propose changing the existing shadow configuration.

### Particle Systems

All particle systems (smoke, sparks, steam) reuse a fixed pool of meshes. When a particle's age
exceeds its lifespan it is reset to the spawn position rather than created or destroyed, avoiding
garbage-collection pressure on the main thread.

### RAF Cap

`clock.getDelta()` is clamped to 0.05 s (20 fps minimum) to prevent large delta spikes after the
tab is hidden and restored from freezing physics or particle positions.

### Renderer Pixel Ratio

`renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` caps the pixel ratio at 2× to avoid
rendering 3× or 4× on high-density displays at the cost of excessive fill rate.

### Lazy Stall Construction

Stall geometry (with the Improvement 4 async pre-pass) starts building only after the font promise
settles, which adds at most 5 seconds in the worst case (font timeout). The loading indicator is
visible during this period so the user is not presented with a blank container.

---

## Testing Strategy

**Unit and example tests** cover specific lifecycle events, state transitions, and boundary values:
- LoadingIndicator visibility at scene init and after all character promises settle.
- LoadingIndicator hidden after all promises settle.
- WalkClamp boundary values (x = ±17, z = +22 are unblocked).
- Walk mode HUD visible on lock, hidden on unlock.
- Mobile guard prevents pointer lock when `innerWidth < 600`.
- Tamil font fallback renders English text when font times out.
- Font load call precedes `fillText` call.
- Stall geometry added to scene after font promise resolves.

**Property-based tests** cover universally quantified correctness over generated inputs.
The recommended PBT library for this project is [fast-check](https://github.com/dubzzz/fast-check)
(compatible with vanilla JS / Vite, no framework dependency). Each property test runs a minimum of
**100 iterations**.

Tag format for each property test:

```js
// Feature: sethavar-sandhai-3d-marketplace, Property N: <property title>
```

| Design Property | Test focus | fast-check arbitraries |
|---|---|---|
| Property 1 | Fallback on GLB reject | `fc.integer({min:0, max:20})` for character index |
| Property 2 | Local-first URL selection | `fc.string()` for filenames, mock fetch |
| Property 3 | Surviving characters animate | `fc.subarray(range(21))` for failing indices |
| Property 4 | WalkClamp bounds invariant | `fc.float()` for x, `fc.float()` for z |
| Property 5 | Stall positions inside bounds | Static assertion over 6 known coordinates |
| Property 6 | Nearest stall gets glow | `fc.array` of two hit objects with varying distances |
| Property 7 | Glow restored on leave | `fc.integer({min:0, max:5})` for stall index |
| Property 8 | Canvas has non-background pixels | `fc.integer({min:0, max:5})` for stall index, boolean for font availability |

Integration tests verify full end-to-end behaviour with 1–2 representative examples:
- Scene renders without errors when all 21 GLB loads succeed.
- Scene renders without errors when all 21 GLB loads fail.
- `market-stall-selected` event opens the correct CraftModal entry.
