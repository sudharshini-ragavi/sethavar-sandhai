# Implementation Plan: Sethavar Sandhai — Five Targeted Improvements

## Overview

This plan implements five surgical improvements to the existing, working Sethavar Sandhai
codebase. No existing stall geometry, character animations, customer routes, environmental
effects, or camera logic is rewritten. Every task is an additive edit or a minimal
replacement of a specific constant, function body, or block.

The six improvement groups build on each other in a fixed order:

1. **UX & Polish** — isolated, zero-dependency cleanup
2. **Tamil Font Reliability** — must run before sign canvases are drawn
3. **Asset Reliability** — loading indicator and GLB fallback
4. **Walk Camera Bounds** — two-line clamp fix
5. **Hover Feedback + HUD** — depends on stalls array and roofMesh tag
6. **Property-Based Tests** — verify all of the above

---

## Tasks

- [x] 1. UX & Polish — fix title, remove dead files
  - In `index.html`, change `<title>Vite + JS</title>` to `<title>Sethavar Sandhai</title>`.
  - Delete `src/counter.js` (not imported anywhere in the project).
  - Delete `src/assets/hero.png`, `src/assets/vite.svg`, and `src/assets/javascript.svg`
    (not referenced by `main.js` or `market3d.js`).
  - No changes to any other file.
  - _Requirements: 14.1, 14.2_

- [x] 2. Tamil Font Reliability — async font loading and sign texture refactor
  - [x] 2.1 Add font constants and Tamil name arrays inside `createMarketScene` in `src/market3d.js`
    - Add these constants after the closing brace of `loadModel` (after line 44), before the
      `customerRoutes` array starts at line 46:
      ```js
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
      ```
    - The Tamil names must match the existing `shopNames` array in `createStall` (lines 1598–1606)
      exactly character-for-character; the English names are the new fallback.
    - _Requirements: 13.1, 13.2, 13.3_

  - [x] 2.2 Add `loadTamilFont()` async helper inside `createMarketScene` in `src/market3d.js`
    - Define this function inside `createMarketScene`, after the constants from 2.1 and before
      `createStall`:
      ```js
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
      ```
    - Returns `true` when the font is registered in `document.fonts`, `false` on any failure or
      timeout. Never throws.
    - _Requirements: 13.1, 13.3_

  - [x] 2.3 Extract sign canvas drawing into `createSignTexture(index, tamilAvailable)` inside `createMarketScene` in `src/market3d.js`
    - Move the existing inline canvas block (lines 1608–1657) out of `createStall` into a new
      standalone function `createSignTexture(index, tamilAvailable)` defined inside
      `createMarketScene`:
      ```js
      function createSignTexture(index, tamilAvailable) {
        const signCanvas = document.createElement('canvas');
        signCanvas.width  = 1024;
        signCanvas.height = 256;
        const ctx = signCanvas.getContext('2d');

        ctx.fillStyle = '#704326';
        ctx.fillRect(0, 0, 1024, 256);
        ctx.strokeStyle = '#e5b45c';
        ctx.lineWidth = 12;
        ctx.strokeRect(18, 18, 988, 220);
        ctx.strokeStyle = '#bd8b48';
        ctx.lineWidth = 3;
        ctx.strokeRect(32, 32, 960, 192);

        ctx.fillStyle = '#ffe1a0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = '#2b160c';
        ctx.shadowBlur = 5;

        const label = tamilAvailable ? shopTamilNames[index] : shopEnglishNames[index];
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
    - In `createStall`, replace the removed inline block with a call to
      `createSignTexture(index, tamilAvailable)`, where `tamilAvailable` is the new fifth
      parameter added to `createStall`.
    - _Requirements: 13.2, 13.3, 13.4_

  - [x] 2.4 Wrap stall construction in `buildScene()` and await `loadTamilFont()` in `src/market3d.js`
    - Everything from `const stalls = [...]` (line 3997) through `animate()` (line 4630) must be
      wrapped inside `buildScene`. This includes, in order:
      - `const stalls = [...]` — the six `createStall(...)` calls
      - The `createMarketStringLights()` function definition and its call
      - The `createMarketBanners()` function definition and its call
      - The `updateMarketStringLights(time)` function definition
      - The `updatePotteryWheel(time)` function definition
      - `const clock = new THREE.Clock()` and `const movementSpeed`
      - The `updateWalking(delta)` function definition
      - All six `update*` functions that reference `stalls[n]`: `updateLanterns`, `updateSarees`,
        `updateFlowerGarlands`, `updateSnackSteam`, `updateBasketryFan`
      - `updateSmoke(delta)` and `updateSparks(delta)`
      - The moon mesh and stars Points (lines 4259–4299)
      - `const raycaster`, `const pointer`, `function onPointerDown`, and
        `renderer.domElement.addEventListener('pointerdown', onPointerDown)` (lines 4305–4337)
      - `function onResize` and `window.addEventListener('resize', onResize)`
      - `function updateWalking` (already listed above but confirm it stays inside)
      - `marketCharacters.forEach(loadMarketCharacter)`
      - `animate()`
    - What stays OUTSIDE `buildScene` (executes immediately on `createMarketScene` call):
      - scene, camera, renderer, fog
      - `characterLoader`, `modelCache`, `animatedCharacters`
      - `loadModel` function
      - `customerRoutes`, `buildAllShopRoute`, `getCustomerVisits`
      - `marketCharacters` array definition
      - All bone/prop helpers: `findBone`, `createBoneData`, `animateBone`, `propMaterials`,
        `createClayPot`, `createWeavingShuttle`, `createHammer`, `attachPropToHand`
      - `prepareCharacterAnimation`, `loadMarketCharacter`, `createFallbackCharacter`
      - `updateCharacterAnimations`, `updateCustomerMovement`
      - `createStall` function definition (the function itself — only its six CALLS move inside
        `buildScene`)
      - Hemisphere light, moonLight, ambientFill (lines ~1448–1470)
      - Ground plane and walkway path mesh
      - `OrbitControls` setup
      - `PointerLockControls` setup, walk button, keyboard listeners
      - `onCharacterSettled` stub variable (see task 3.2)
      - `destroyMarketScene` return statement
    - At the top of `buildScene`, await the font result:
      ```js
      async function buildScene() {
        const tamilFontAvailable = await loadTamilFont();
        const stalls = [
          createStall("The Potter's Corner",           -7,  -5, '#a64f32', 0, tamilFontAvailable),
          createStall("The Weaver's Courtyard",          7,  -5, '#355d75', 1, tamilFontAvailable),
          createStall("The Blacksmith's Forge",          0,   6, '#76513a', 2, tamilFontAvailable),
          createStall('Flower & Garland Stall',        -14,  -5, '#a64f32', 3, tamilFontAvailable),
          createStall('Traditional Snacks Stall',       14,  -5, '#b87932', 4, tamilFontAvailable),
          createStall('Basketry & Handicrafts Stall',    0,  19, '#47734c', 5, tamilFontAvailable),
        ];
        // ... all stalls-dependent code (string lights, banners, raycaster,
        //     hover vars, pointer listeners, updateWalking, animate, etc.) moves here too
        marketCharacters.forEach(loadMarketCharacter);
        animate();
      }
      buildScene();
      ```
    - All synchronous scene setup that does **not** depend on `stalls[]` (scene, renderer, camera,
      lights, ground, moon, stars, string lights, OrbitControls, PointerLockControls, walk button,
      character loader) stays outside `buildScene` and executes immediately.
    - `destroyMarketScene` is returned outside `buildScene` as before.
    - SAFETY NOTE: `updateCharacterAnimations` and `updateCustomerMovement` already reference
      `animatedCharacters` which is in the outer scope — they do NOT reference `stalls[]` directly
      and must stay OUTSIDE `buildScene`. Moving them inside would be an error. The existing six
      stalls, six shopkeepers, 15 customers, all animations, routes, OrbitControls,
      PointerLockControls, and the craft modal event remain fully intact — `buildScene` is a wrapper
      around only the stalls-dependent construction, not a rewrite.
    - _Requirements: 13.5_

  - [ ]* 2.5 Write unit tests for Tamil font loading and sign texture fallback
    - Verify that when `loadTamilFont` times out (mock `FontFace.load` to never resolve),
      `createSignTexture` is called with `tamilAvailable = false`.
    - Verify that when `loadTamilFont` succeeds, `createSignTexture` is called with
      `tamilAvailable = true` and `document.fonts.add` was called.
    - Verify that `fillText` is not called before the font promise resolves.
    - _Requirements: 13.1, 13.3_

- [x] 3. Asset Reliability — loading indicator, local-first GLB probe, fallback character
  - [x] 3.1 Add loading indicator HTML to `src/market3d.js` and CSS to `src/style.css`
    - In `createMarketScene`, after `container.appendChild(walkButton)` (line 1343), so the
      loading overlay sits above the walk button in DOM order and the CSS `z-index: 10` stacks it
      correctly over the canvas and button, inject:
      ```js
      const loadingEl = document.createElement('div');
      loadingEl.id = 'market-loading';
      loadingEl.innerHTML = `
        <div class="market-spinner"></div>
        <p>Loading the market…</p>
      `;
      container.appendChild(loadingEl);
      ```
    - In `src/style.css`, append the new rules (do not modify any existing selector):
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
    - _Requirements: 10.1, 14.3_

  - [x] 3.2 Add `pendingLoads` counter and `onCharacterSettled()` in `src/market3d.js`
    - Add an `onCharacterSettled` stub in the outer scope of `createMarketScene` (after
      `loadModel`, around line 45), so that `loadMarketCharacter` can reference it:
      ```js
      // In outer createMarketScene scope, after loadModel:
      let onCharacterSettled = () => {};  // no-op stub; replaced inside buildScene
      ```
    - Then, inside `buildScene`, after `loadingEl` is in scope (from task 3.1), replace the stub
      with the real implementation:
      ```js
      // Inside buildScene, after the stalls array is built:
      let pendingLoads = marketCharacters.length;   // 21
      onCharacterSettled = function () {
        pendingLoads -= 1;
        if (pendingLoads <= 0) loadingEl.style.display = 'none';
      };
      ```
    - This pattern keeps `loadMarketCharacter` (outer scope) able to call `onCharacterSettled()`
      while still allowing the counter to close over `loadingEl` and `pendingLoads` from
      `buildScene`.
    - _Requirements: 10.4, 14.4_

  - [x] 3.3 Rewrite `loadModel` for local-first HEAD probe in `src/market3d.js`
    - Replace the existing `loadModel` function body (lines 29–47) with:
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
    - The CDN base URL must match the one already in the existing `loadModel` (the GitHub raw
      content URL). Only the probe logic is new.
    - _Requirements: 10.5_

  - [x] 3.4 Add `createFallbackCharacter(info)` helper in `src/market3d.js`
    - Define the function inside `createMarketScene`, directly before `loadMarketCharacter`
      (around line 810):
      ```js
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
      ```
    - _Requirements: 10.2, 10.3_

  - [x] 3.5 Update `loadMarketCharacter` success and catch paths in `src/market3d.js`
    - In `loadMarketCharacter` (line 810), at the end of the `try` block (after the
      `console.log` on line 882 and before the closing brace), add:
      ```js
      onCharacterSettled();
      ```
    - Replace the existing `catch` block (lines 882–885) with:
      ```js
      } catch (error) {
        console.error(`Could not load ${info.file}:`, error);
        createFallbackCharacter(info);
        onCharacterSettled();
      }
      ```
    - `onCharacterSettled` and `createFallbackCharacter` are both in scope because
      `onCharacterSettled` is declared in the outer `createMarketScene` scope (task 3.2) and
      `createFallbackCharacter` is defined before `loadMarketCharacter`.
    - _Requirements: 10.2, 10.3, 10.4, 10.6_

  - [x] 3.6 Add loading indicator cleanup to `destroyMarketScene` in `src/market3d.js`
    - In the `destroyMarketScene` function (line 4636), add `loadingEl.remove();` after
      `walkButton.remove();` (line 4646).
    - _Requirements: 10.1_

  - [ ]* 3.7 Write unit tests for loading indicator lifecycle
    - Verify `loadingEl` is present in the container after `createMarketScene` is called.
    - Verify `loadingEl` is hidden (`display === 'none'`) after all 21 character promises settle.
    - Verify `loadingEl` is hidden even when all 21 promises reject.
    - _Requirements: 10.1, 10.4_

- [ ] 4. Walk Camera Bounds — extend WalkClamp
  - [ ] 4.1 Update WalkClamp constants in `updateWalking` in `src/market3d.js`
    - In `updateWalking` (line 4364), replace lines 4385–4386 (the two `MathUtils.clamp` calls):
      ```js
      // Before:
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -14, 14);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -14, 14);

      // After:
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -22, 22);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, -14, 22);
      ```
    - No other lines in `updateWalking` change.
    - _Requirements: 11.1, 11.2, 11.3_

  - [ ]* 4.2 Write property test: WalkClamp bounds invariant
    - **Property 4: Walk camera stays inside bounding volume**
    - For any `(x, z)` float pair, after a simulated `updateWalking` call the resulting
      `camera.position` must satisfy `x ∈ [−22, 22]` and `z ∈ [−14, 22]`.
    - Use 100 generated `(x, z)` pairs from the full 32-bit float range.
    - **Validates: Requirements 11.3**

  - [ ]* 4.3 Write property test: all stall positions inside WalkClamp bounds
    - **Property 5: All stall positions are inside WalkClamp bounds**
    - Assert that each of the six hard-coded stall positions satisfies
      `x > −22`, `x < 22`, `z > −14`, and `z < 22`:
      ```
      (−7, −5), (7, −5), (0, 6), (−14, −5), (14, −5), (0, 19)
      ```
    - This is a static assertion (no generation needed); six assertions, one per stall.
    - **Validates: Requirements 11.4, 11.5**

- [ ] 5. Hover Feedback and Walk Mode HUD
  - [ ] 5.1 Tag roof mesh in `createStall` in `src/market3d.js`
    - In `createStall` (line 1533), immediately after `stall.add(roof)` (line 1578), insert:
      ```js
      roof.userData.isRoof = true;
      stall.userData.roofMesh = roof;
      ```
    - The roof is the `ConeGeometry` mesh created at lines 1565–1577, with `stall.add(roof)` at
      line 1578. Insert the two tag lines immediately after line 1578. No geometry or material
      changes.
    - _Requirements: 12.1_

  - [ ] 5.2 Add hover state variables inside `buildScene` in `src/market3d.js`
    - After the `stalls` array is built (inside `buildScene`), declare:
      ```js
      let hoveredStall = null;
      const HOVER_EMISSIVE_COLOR     = '#ffad52';
      const HOVER_EMISSIVE_INTENSITY = 0.5;
      const REST_EMISSIVE_INTENSITY  = 0.0;
      ```
    - _Requirements: 12.1, 12.2_

  - [ ] 5.3 Add `onPointerMove` handler in `src/market3d.js`
    - Declare a stub in the outer scope of `createMarketScene` (alongside `onKeyDown`/`onKeyUp`):
      ```js
      // In outer createMarketScene scope (near keyboard listeners):
      let onPointerMove = () => {};
      ```
    - Then inside `buildScene`, after `hoveredStall` and the emissive constants are declared
      (task 5.2), assign the real implementation:
      ```js
      onPointerMove = function (event) {
        if (walkMode) return;

        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((event.clientX - rect.left) / rect.width)  * 2 - 1;
        pointer.y = -((event.clientY - rect.top)  / rect.height) * 2 + 1;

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
          if (hoveredStall) {
            const prevRoof = hoveredStall.userData.roofMesh;
            if (prevRoof) prevRoof.material.emissiveIntensity = REST_EMISSIVE_INTENSITY;
          }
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
      };

      renderer.domElement.addEventListener('pointermove', onPointerMove);
      ```
    - The `pointer` vector and `raycaster` are already declared for `onPointerDown` and are
      reused here without redeclaration.
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.6_

  - [ ] 5.4 Handle hover state in walk mode lock/unlock events in `src/market3d.js`
    - In the existing `walkControls.addEventListener('lock', …)` handler (line 1357), add:
      ```js
      renderer.domElement.style.cursor = 'default';
      ```
    - In the existing `walkControls.addEventListener('unlock', …)` handler (line 1363), add:
      ```js
      renderer.domElement.style.cursor = 'grab';
      if (hoveredStall) {
        const roof = hoveredStall.userData.roofMesh;
        if (roof) roof.material.emissiveIntensity = REST_EMISSIVE_INTENSITY;
        hoveredStall = null;
      }
      ```
    - _Requirements: 12.5_

  - [ ] 5.5 Remove `onPointerMove` listener in `destroyMarketScene` in `src/market3d.js`
    - In `destroyMarketScene` (line 4636), add after the `onPointerDown` removal (line 4644):
      ```js
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      ```
    - _Requirements: 12.1_

  - [ ] 5.6 Add walk mode HUD HTML and show/hide logic in `src/market3d.js`
    - In `createMarketScene`, after `container.appendChild(loadingEl)` (from task 3.1), add:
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
    - In the `walkControls 'lock'` handler, add: `hudEl.style.display = 'block';`
    - In the `walkControls 'unlock'` handler, add: `hudEl.style.display = 'none';`
    - In `destroyMarketScene`, add: `hudEl.remove();`
    - _Requirements: 14.5, 14.6, 14.7_

  - [ ] 5.7 Add walk mode HUD CSS to `src/style.css`
    - Append to `src/style.css` (after the loading indicator rules from task 3.1):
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
    - _Requirements: 14.7_

  - [ ] 5.8 Add mobile / no-pointer-lock guard to walk button click handler in `src/market3d.js`
    - Replace the existing `walkButton.addEventListener('click', …)` handler (lines 1344–1356)
      with:
      ```js
      walkButton.addEventListener('click', () => {
        if (walkMode) {
          walkControls.unlock();
          return;
        }

        const hasPointerLock = typeof document.exitPointerLock === 'function';
        const isMobileWidth  = window.innerWidth < 600;

        if (!hasPointerLock || isMobileWidth) {
          walkButton.title =
            'Walk mode requires a desktop browser with pointer lock support.';
          walkButton.setAttribute('aria-disabled', 'true');
          return;
        }

        camera.position.set(0, 1.7, 13);
        camera.lookAt(0, 1.7, 0);
        controls.enabled = false;
        walkControls.lock();
      });
      ```
    - The `camera.position.set` and `camera.lookAt` lines are preserved from the original handler
      — without them, entering walk mode would leave the camera at its orbit position instead of
      the correct first-person entry point, breaking walk mode.
    - _Requirements: 14.8_

  - [ ]* 5.9 Write unit tests for hover feedback and HUD
    - Verify `emissiveIntensity` on a stall's roof mesh increases to ≥ 0.4 after a simulated
      `onPointerMove` hit.
    - Verify `emissiveIntensity` returns to 0.0 after a subsequent no-hit `onPointerMove`.
    - Verify HUD is visible after `walkControls` fires `'lock'` and hidden after `'unlock'`.
    - Verify walk button does not call `walkControls.lock()` when `innerWidth < 600`.
    - _Requirements: 12.1, 12.2, 14.5, 14.6, 14.8_

- [ ] 6. Checkpoint — verify all improvements integrate correctly
  - Ensure all tests pass, ask the user if questions arise.
  - Run `npm run build` (or `npx vite build`) and confirm zero build errors.
  - Open the app in a browser and confirm: title reads "Sethavar Sandhai", market loads with
    spinner, sign canvases show Tamil text (or English fallback), cursor changes to pointer on
    stall hover, WalkMode HUD appears on entry and disappears on exit.

- [ ] 7. Property-Based Tests
  - [ ]* 7.1 Write property test: WalkClamp bounds invariant (Property 4)
    - File: create `tests/properties.test.js` (or `tests/properties.js` for plain JS).
    - Using fast-check (`fc.float()` for x and z), generate 100 `(x, z)` float pairs across
      the full range.
    - For each pair, simulate `updateWalking` by applying the two `MathUtils.clamp` calls
      directly and assert the result satisfies `x ∈ [−22, 22]` and `z ∈ [−14, 22]`.
    - Tag comment: `// Feature: sethavar-sandhai-3d-marketplace, Property 4: Walk camera stays inside bounding volume`
    - **Property 4 — Validates: Requirements 11.3**

  - [ ]* 7.2 Write property test: all stall positions inside WalkClamp bounds (Property 5)
    - In the same test file, assert each of the six stall `(x, z)` pairs satisfies the new bounds
      as a static list (no generation required).
    - Tag comment: `// Feature: sethavar-sandhai-3d-marketplace, Property 5: All stall positions are inside WalkClamp bounds`
    - **Property 5 — Validates: Requirements 11.4, 11.5**

  - [ ]* 7.3 Write property test: fallback character placement on GLB reject (Property 1)
    - Mock `loadModel` to reject with an error for a generated character index (0–20).
    - After the catch path runs, assert a mesh group exists in the Three.js scene at the
      character's intended spawn position and no unhandled exception was thrown.
    - Use `fc.integer({ min: 0, max: 20 })` for the character slot index.
    - Tag comment: `// Feature: sethavar-sandhai-3d-marketplace, Property 1: Fallback character placed on load failure`
    - **Property 1 — Validates: Requirements 10.2, 10.3**

  - [ ]* 7.4 Write property test: nearest-stall glow on overlapping hits (Property 6)
    - Generate two stall mock objects at different ray distances using `fc.float` for distance.
    - Simulate the nearest-first selection logic from `onPointerMove` and assert only the
      closer stall's roof has `emissiveIntensity ≥ 0.4`; the other has `emissiveIntensity = 0.0`.
    - Use `fc.integer({ min: 0, max: 5 })` for stall indices and `fc.float` for distances.
    - Tag comment: `// Feature: sethavar-sandhai-3d-marketplace, Property 6: Hover applies EmissiveGlow to the nearest stall only`
    - **Property 6 — Validates: Requirements 12.1, 12.6**

  - [ ]* 7.5 Write property test: sign canvas non-background pixels (Property 8)
    - For each stall index (0–5) and both values of `tamilAvailable`, call
      `createSignTexture(index, tamilAvailable)` and read the canvas pixel data at the vertical
      centre row.
    - Assert at least one pixel has RGB values that differ from the background `(112, 67, 38)`.
    - Tag comment: `// Feature: sethavar-sandhai-3d-marketplace, Property 8: Sign canvas contains non-background pixels after rendering`
    - **Property 8 — Validates: Requirements 13.2, 13.3, 13.4**

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster path to a working build.
  The core improvements (tasks 1, 2.1–2.4, 3.1–3.6, 4.1, 5.1–5.8) are all required.
- Every required task is a surgical edit — existing stall geometry, character animations, customer
  routes, environmental effects, and camera logic are never touched.
- Tasks 2.4 and 3.2 share the `buildScene` scope; complete 2.4 before beginning 3.2.
- Fast-check can be installed with `npm install --save-dev fast-check`. Property tests can
  alternatively be written as plain JS loops with `console.assert` if no test runner is available.
- After completing task 6, run `npm run build` to confirm the Vite bundle has zero errors.
  To run property tests: `node tests/properties.js` (plain JS) or add a `vitest --run` script.
- Eight corrections were applied to this task list (see revision history below):
  1. Task 2.1: Injection point moved to after `loadModel` closing brace (after line 44), not inside it.
  2. Task 2.4: Full explicit scope list for `buildScene` added; safety note added re: `updateCharacterAnimations`/`updateCustomerMovement` staying outside.
  3. Task 3.1: `loadingEl` injection point moved to after `container.appendChild(walkButton)` for correct z-index stacking.
  4. Task 3.2: `onCharacterSettled` now declared as a no-op stub in the outer scope so `loadMarketCharacter` can reference it, then replaced inside `buildScene`.
  5. Task 3.4: `waypoint` corrected to `1` (matching `prepareCharacterAnimation`); `speed` corrected to use the phase-derived formula (matching the real code).
  6. Task 5.1: Roof mesh line reference corrected to 1565–1577 with `stall.add(roof)` at line 1578.
  7. Tasks 5.3/5.5: `onPointerMove` now declared as a stub in the outer scope so `destroyMarketScene` can remove the listener.
  8. Task 5.8: `camera.position.set` and `camera.lookAt` lines restored in the walk button replacement handler.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3"] },
    { "id": 3, "tasks": ["2.4"] },
    { "id": 4, "tasks": ["2.5", "3.1"] },
    { "id": 5, "tasks": ["3.2", "3.3", "3.4"] },
    { "id": 6, "tasks": ["3.5"] },
    { "id": 7, "tasks": ["3.6", "3.7", "4.1"] },
    { "id": 8, "tasks": ["4.2", "4.3", "5.1"] },
    { "id": 9, "tasks": ["5.2"] },
    { "id": 10, "tasks": ["5.3", "5.4"] },
    { "id": 11, "tasks": ["5.5", "5.6"] },
    { "id": 12, "tasks": ["5.7", "5.8"] },
    { "id": 13, "tasks": ["5.9"] },
    { "id": 14, "tasks": ["6"] },
    { "id": 15, "tasks": ["7.1", "7.2", "7.3", "7.4", "7.5"] }
  ]
}
```
