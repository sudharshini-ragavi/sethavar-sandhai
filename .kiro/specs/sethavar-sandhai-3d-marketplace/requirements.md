# Requirements Document

## Introduction

Sethavar Sandhai ("Artisan Market") is an interactive 3D cultural heritage web application that places
users inside a procedurally built Tamil night marketplace. The scene contains six craft stalls staffed by
animated 3D shopkeepers, fifteen roaming customers, first-person and orbit camera modes, and a companion
HTML landing page with craft cards and modal popups. The application is built with Three.js (v0.187),
Vite, and vanilla JavaScript.

This document covers two categories of requirements:

- **Existing System Requirements** — the behaviour that is already implemented and must be preserved
  through any future change.
- **Improvement Requirements** — five targeted areas where reliability, accessibility, or usability must
  be raised to production quality.

---

## Glossary

- **Scene**: The Three.js `Scene` object that contains all 3D geometry, lights, and characters.
- **Stall**: One of the six procedurally built craft-stall `Group` objects placed in the Scene.
- **Shopkeeper**: An animated 3D humanoid character loaded from a GLB file and assigned to a specific Stall role.
- **Customer**: One of fifteen animated 3D humanoid characters that follow looping multi-stall routes.
- **Character**: Any Shopkeeper or Customer loaded from a GLB file.
- **Route**: The ordered array of `[x, z]` waypoints a Customer follows in a continuous loop.
- **Waypoint**: A single `[x, z]` coordinate in a Route.
- **Visiting**: The state in which a Customer pauses at a Stall and plays an observation animation.
- **OrbitControls**: The Three.js `OrbitControls` instance that lets users drag, zoom, and pan in overview mode.
- **WalkMode**: The first-person navigation mode powered by `PointerLockControls` and WASD / arrow-key input.
- **WalkControls**: The Three.js `PointerLockControls` instance used during WalkMode.
- **Raycaster**: The Three.js `Raycaster` used to detect which Stall the user clicks.
- **CraftModal**: The HTML overlay panel that displays a Stall's story, skills list, and icon.
- **CraftCard**: One of the six `<article class="craft-card">` elements in the HTML landing page.
- **SignTexture**: The `CanvasTexture` applied to a Stall's signboard mesh, bearing a Tamil shop name.
- **TamilFont**: Any OpenType/TrueType font that provides complete coverage of Unicode block U+0B80–U+0BFF (Tamil).
- **FallbackCharacter**: A placeholder mesh or billboard shown in place of a Character whose GLB failed to load.
- **HUD**: A heads-up-display overlay rendered in HTML that shows walk-mode control instructions.
- **LoadingIndicator**: An HTML element shown while the 3D Scene is initialising.
- **EmissiveGlow**: An increase in a mesh's `emissiveIntensity` to visually highlight it on hover.
- **WalkClamp**: The `THREE.MathUtils.clamp` calls that bound `camera.position.x` and `camera.position.z` during WalkMode.

---

## Requirements

### Requirement 1: Three.js Scene Initialisation

**User Story:** [Existing] As a visitor, I want the 3D night market to load automatically when I open the page, so
that I can explore the scene without any setup step.

#### Acceptance Criteria

1. WHEN the page finishes loading, THE Scene SHALL initialise with a dark background colour of `#080d1c`
   and exponential fog between distances 18 and 55.
2. THE Scene SHALL contain a hemisphere light, a directional moonlight with shadow maps of 2048 × 2048
   pixels, and an ambient fill light.
3. THE Renderer SHALL use ACES filmic tone-mapping with an exposure of 1.15 and PCF shadow maps.
4. WHEN the browser window is resized, THE Renderer SHALL update its pixel dimensions and THE camera
   aspect ratio SHALL be recalculated within one animation frame.
5. THE Scene SHALL include a moon mesh positioned at `(-13, 12, -14)` and 350 star points distributed
   across the sky volume.

---

### Requirement 2: Six Craft Stalls

**User Story:** [Existing] As a visitor, I want to see six distinct craft stalls in the market, so that each
traditional trade is represented with its own props and atmosphere.

#### Acceptance Criteria

1. THE Scene SHALL contain exactly six Stall `Group` objects, each with `userData.stallName` set to its
   display name.
2. THE Potter's Corner SHALL be positioned at world coordinates `(-7, 0, -5)` and SHALL contain a
   pottery wheel mesh, an unfinished clay pot mesh, stacked display pots, and two three-tier shelves.
3. THE Weaver's Courtyard SHALL be positioned at `(7, 0, -5)` and SHALL contain a handloom frame with
   warp threads, five hanging saree pivots, six fabric rolls, and stacked folded fabrics.
4. THE Blacksmith's Forge SHALL be positioned at `(0, 0, 6)` and SHALL contain a brick furnace mesh with
   fire geometry, a chimney, an anvil on a wooden stand, coal pieces, and tong meshes.
5. THE Flower and Garland Stall SHALL be positioned at `(-14, 0, -5)` and SHALL contain at least three
   flower baskets filled with individual petal-geometry flowers, three hanging garland Groups, and a
   wooden display counter.
6. THE Traditional Snacks Stall SHALL be positioned at `(14, 0, -5)` and SHALL contain serving trays
   with murukku, thattai, adhirasam, and banana-chip meshes, plus two brass storage jars.
7. THE Basketry and Handicrafts Stall SHALL be positioned at `(0, 0, 19)` and SHALL contain at least
   three woven-basket meshes, a rolled bamboo mat, and a palm-leaf fan mesh.
8. EACH Stall SHALL display a Tamil SignTexture on its signboard mesh rendered at 1024 × 256 pixels with
   a golden border and the correct Tamil shop name for that index.
9. EACH Stall SHALL contain at least one `PointLight` lantern light with flicker animation driven by the
   animation loop.

---

### Requirement 3: Environmental Animations

**User Story:** [Existing] As a visitor, I want the market environment to feel alive, so that the stalls convey the
atmosphere of a working night market.

#### Acceptance Criteria

1. WHILE the Scene is running, THE pottery wheel SHALL rotate continuously around its local Y axis each
   animation frame.
2. WHILE the Scene is running, THE unfinished clay pot mesh SHALL oscillate in scale on the Y axis with
   amplitude 0.025 synchronised with the wheel rotation.
3. WHILE the Scene is running, EACH of the five saree pivots in THE Weaver's Courtyard SHALL sway on the
   Z and Y axes with a unique phase offset.
4. WHILE the Scene is running, THE three flower garland Groups in THE Flower and Garland Stall SHALL
   oscillate on the Z axis with a frequency of 1.1 radians per second.
5. WHILE the Scene is running, THE Blacksmith's Forge chimney SHALL emit a continuous particle system of
   at least 20 smoke mesh particles that rise, expand, and fade over a lifespan of 3.2–4.7 seconds.
6. WHILE the Scene is running, THE Blacksmith's Forge SHALL emit at least 15 spark mesh particles that
   travel outward from the furnace opening and fade within 0.55–1.2 seconds.
7. WHILE the Scene is running, THE Traditional Snacks Stall SHALL emit at least 12 steam particles above
   the serving trays that rise and fade with sinusoidal drift.
8. WHILE the Scene is running, THE basketry palm-leaf fan SHALL oscillate on the Z and Y axes with a
   period of approximately 4.8 seconds.
9. WHILE the Scene is running, EACH Stall lantern PointLight SHALL flicker at a combined frequency of
   two sinusoidal terms (5 and 11 radians per second) within ±5% of its base intensity.
10. WHILE the Scene is running, THE market string lights along the central walkway SHALL flicker
    independently with a base intensity of 5.5 and variation within ±4%.

---

### Requirement 4: String Lights and Decorative Banners

**User Story:** [Existing] As a visitor, I want to see traditional string lights and colourful bunting above the
market walkway, so that the scene has the festive appearance of a Tamil night market.

#### Acceptance Criteria

1. THE Scene SHALL contain eight wooden support poles positioned symmetrically on both sides of the
   central walkway at z-positions −9, −3, 3, and 9.
2. THE Scene SHALL contain four wire curves (CatmullRomCurve3) spanning the walkway at the same
   z-positions, each carrying three warm-white bulb meshes and two PointLights.
3. THE Scene SHALL contain decorative triangular banner flags suspended between the four pairs of
   facing support poles that align with the four wire-curve z-positions (z = −9, −3, 3, 9) on both
   sides of the walkway, using at least five distinct colours.

---

### Requirement 5: Six Animated Shopkeepers

**User Story:** [Existing] As a visitor, I want to see each stall staffed by an animated shopkeeper character, so
that the market feels occupied and each craft is visually demonstrated.

#### Acceptance Criteria

1. THE Scene SHALL contain exactly six Shopkeeper Characters, each loaded from a GLB file hosted on the
   external CDN, with roles: potter, weaver, blacksmith, flowerVendor, snackVendor, basketVendor.
2. WHEN a Shopkeeper GLB loads successfully, THE Character SHALL be normalised to a target height of
   1.3 units (1.45 for flowerVendor, snackVendor, basketVendor) using mesh scale correction.
3. WHILE the Scene is running, THE potter Shopkeeper SHALL animate both forearms toward the wheel
   surface with alternating pressure, head tilted down, and a slight forward spine lean.
4. WHILE the Scene is running, THE weaver Shopkeeper SHALL animate both arms in a lateral weaving motion
   at 3.2 rad/s and SHALL hold the weaving shuttle prop in the right hand.
5. WHILE the Scene is running, THE blacksmith Shopkeeper SHALL animate the right arm in a hammer-strike
   arc at 3.2 rad/s and SHALL hold the hammer prop in the right hand.
6. WHILE the Scene is running, THE flowerVendor Shopkeeper SHALL animate both forearms in a gentle
   alternating flower-arranging motion at 2.1 rad/s.
7. WHILE the Scene is running, THE snackVendor Shopkeeper SHALL animate the right arm in a serving
   extension motion at 1.7 rad/s.
8. WHILE the Scene is running, THE basketVendor Shopkeeper SHALL animate both forearms in a weaving
   motion at 2.6 rad/s with a forward spine lean.
9. FOR ALL six Shopkeeper Characters, bone animations SHALL be applied directly to bone rotation
   without using Three.js AnimationMixer.

---

### Requirement 6: Fifteen Moving Customers

**User Story:** [Existing] As a visitor, I want to watch customers walk around and visit stalls, so that the market
feels like a living, inhabited space.

#### Acceptance Criteria

1. THE Scene SHALL contain exactly 15 Customer Characters distributed across three GLB model variants
   (Female_Adult_01, Male_Adult_02, Male_Adult_16 cycling by index mod 3).
2. EACH Customer SHALL follow a complete looping Route that visits all six Stalls in sequence: Potter →
   Flower → Weaver → Snacks → Blacksmith → Basketry → back to Potter.
3. WHEN a Customer reaches the Waypoint closest to a Stall viewing spot (within 1.25 world units), THE
   Customer SHALL pause for 2.5–4.1 seconds and face the Stall's lookAt coordinate.
4. WHILE a Customer is paused at a Stall, THE Customer SHALL play a head-glance and body-sway
   observation animation.
5. WHILE a Customer is moving, THE Customer SHALL play a walk cycle animation (leg swing at 8 rad/s)
   and a vertical bob of amplitude 0.025 units.
6. WHILE two Customers are within 1.55 world units of each other and travelling in the same direction,
   THE Customer System SHALL apply a lateral side-step force to reduce overlap.
7. EACH Customer Route SHALL be offset in phase by its index so that no two Customers start at the same
   Waypoint, distributing them around the market.

---

### Requirement 7: Camera Controls

**User Story:** [Existing] As a visitor, I want both an overview camera and a first-person walk mode, so that I can
appreciate the whole scene and also experience it at ground level.

#### Acceptance Criteria

1. THE OrbitControls SHALL be active by default with damping factor 0.06, minimum distance 8, maximum
   distance 30, and maximum polar angle π/2.05 (preventing going below ground).
2. WHEN the user clicks the "Enter the Market" button, THE Scene SHALL switch to WalkMode by locking
   the pointer and placing the camera at `(0, 1.7, 13)` looking toward the origin.
3. WHILE WalkMode is active, THE WalkControls SHALL move the camera in response to W/A/S/D and arrow
   keys at a speed of 5 units per second; each direction (forward, backward, left, right) is controlled
   independently, and any combination of directions may be active simultaneously, one axis at a time.
4. WHEN WalkMode is exited (Escape key or button click), THE camera SHALL return to the overview
   position `(13, 10, 17)` and OrbitControls SHALL be re-enabled.
5. WHILE WalkMode is active, THE camera height SHALL be fixed at 1.7 units.

---

### Requirement 8: Stall Click Detection and Craft Modal

**User Story:** [Existing] As a visitor, I want to click a stall in the 3D scene to learn about its craft, so that
I can discover the story and skills behind each traditional trade.

#### Acceptance Criteria

1. WHEN the user clicks on any mesh within a Stall Group in overview mode, THE Raycaster SHALL identify
   the ancestor Stall Group by traversing `parent` until `userData.stallName` is found.
2. WHEN a Stall is identified by the Raycaster, THE Scene SHALL dispatch a `market-stall-selected`
   CustomEvent on `window` with `detail.name` set to the Stall's display name.
3. WHEN a `market-stall-selected` event is received, THE CraftModal SHALL open and display the matched
   craft's icon, name, story, skills list, and a preservation note.
4. WHEN the user clicks a CraftCard button in the HTML page, THE CraftModal SHALL open with the
   corresponding craft data identical to the 3D-triggered modal.
5. WHEN the CraftModal is open, THE CraftModal SHALL close when the user presses Escape, clicks the ✕
   button, or clicks the backdrop overlay.

---

### Requirement 9: HTML Landing Page

**User Story:** [Existing] As a visitor, I want a styled landing page with navigation, craft cards, and a mission
statement, so that I can understand the purpose of the site before or after exploring the 3D scene.

#### Acceptance Criteria

1. THE Landing Page SHALL contain a sticky top navigation bar with the brand name "SETHAVAR SANDHAI",
   links to Home, Explore Market, and Our Mission sections, and an "Enter the Market" anchor.
2. THE Landing Page SHALL contain a hero section with a headline, description, a primary call-to-action
   button linking to `#virtual-market`, and a CSS-only market scene illustration.
3. THE Landing Page SHALL contain a craft grid of exactly six CraftCard elements, each with the stall's
   icon, name, subtitle, description, and a "Discover this craft" button.
4. THE Landing Page SHALL contain a mission section with a heading and descriptive paragraph.
5. THE Landing Page SHALL contain a footer with the brand name, tagline, and attribution text.
6. THE Landing Page SHALL be responsive, independently adapting its layout at both the 850 px and
   600 px breakpoints; each breakpoint is mandatory and must produce a visually distinct layout change.

---

### Requirement 10: Asset Reliability — External GLB Loading

**User Story:** [Improvement] As a visitor, I want the 3D characters to load reliably and to see a clear status when
they are loading or unavailable, so that the page never appears broken regardless of network conditions.

#### Acceptance Criteria

1. WHILE a Character GLB is loading from the external CDN, THE Scene SHALL display a LoadingIndicator
   element (spinner or progress text) in the `#market-3d` container so the user knows the Scene is
   initialising.
2. IF a Character GLB request fails (network error or non-200 HTTP response), THEN THE Scene SHALL
   place a visible FallbackCharacter (a simple geometric placeholder, e.g. a coloured capsule or box)
   at that Character's intended spawn position so the stall area is not empty.
3. IF a Character GLB request fails, THEN THE Scene SHALL NOT throw an unhandled JavaScript exception
   and the rest of the Scene SHALL continue to render normally.
4. THE LoadingIndicator SHALL be hidden once all initial asset requests have either resolved or rejected.
5. WHERE local GLB assets are bundled in `public/models/`, THE Scene SHALL prefer local assets over the
   external CDN URL, falling back to the CDN only when the local file is absent.
6. FOR ALL Character slots (6 shopkeepers + 15 customers = 21 characters), IF any subset of GLB loads
   fail, THEN the remaining successfully loaded Characters SHALL animate and move correctly without
   errors.

---

### Requirement 11: Walk Mode Camera Bounds

**User Story:** [Improvement] As a visitor in walk mode, I want to reach every stall on foot, so that the first-person
exploration covers the entire market without invisible barriers blocking my path.

#### Acceptance Criteria

1. THE WalkClamp SHALL allow `camera.position.x` to reach at least −17 and +17 so the Flower Stall at
   x = −14 and the Snacks Stall at x = 14 are reachable with clearance.
2. THE WalkClamp SHALL allow `camera.position.z` to reach at least +22 so the Basketry Stall at z = 19
   is reachable with clearance.
3. WHILE WalkMode is active, THE camera SHALL be clamped to a bounding volume that prevents exiting the
   ground plane (y fixed at 1.7) and prevents travelling beyond the outer boundary of the Scene ground
   mesh (50 × 50 units), ensuring the minimum bound is no tighter than x ∈ [−22, 22], z ∈ [−14, 22].
4. WHEN WalkMode is active and the camera is at any position within interaction range (≤ 6 world units)
   of each of the six Stalls, THE user SHALL be able to walk directly to that position without the
   WalkClamp blocking them.
5. FOR ALL six Stalls, a property test SHALL verify that the stall's world-space coordinates fall
   strictly inside the updated WalkClamp bounding volume.

---

### Requirement 12: Interactive Hover Feedback

**User Story:** [Improvement] As a visitor, I want visual confirmation when my cursor is over a clickable stall, so
that I know which stalls are interactive before clicking.

#### Acceptance Criteria

1. WHEN the cursor moves over any mesh belonging to a Stall Group in overview mode, THE Scene SHALL
   identify the ancestor Stall and increase the roof mesh's `emissiveIntensity` by at least 0.4 above
   its resting value (EmissiveGlow).
2. WHEN the cursor moves away from a Stall mesh, THE roof EmissiveGlow SHALL return to its resting
   value within one animation frame.
3. WHILE the cursor is over a Stall mesh, THE renderer canvas cursor style SHALL be set to `pointer`.
4. WHEN no Stall mesh is under the cursor, THE renderer canvas cursor style SHALL revert to `grab` (or
   `grabbing` during active drag).
5. WHILE WalkMode is active, THE hover detection SHALL be disabled so that pointer-lock mode does not
   interfere with the cursor style.
6. WHEN two or more Stall meshes are under the cursor at the same time (overlapping geometry), THE
   EmissiveGlow SHALL be applied only to the nearest Stall, determined by minimum ray distance from
   the camera (closest geometry wins).

---

### Requirement 13: Reliable Tamil Text on Signboards

**User Story:** [Improvement] As a visitor, I want to read the Tamil name on each stall's signboard, so that the
cultural identity of each craft is correctly represented in its native script.

#### Acceptance Criteria

1. BEFORE any SignTexture canvas is rendered, THE System SHALL load at least one TamilFont (e.g. Noto
   Sans Tamil) using the FontFace API and add it to `document.fonts`, ensuring the font is fully loaded
   before `CanvasRenderingContext2D.fillText` is called.
2. WHEN a TamilFont is successfully loaded, EACH of the six SignTextures SHALL render the correct Tamil
   shop name using that font at a minimum font size of 38 px with the text fitting within the 1024 × 256
   canvas.
3. IF the TamilFont fails to load within 5 seconds, THEN EACH SignTexture SHALL fall back to rendering
   the English romanisation of the shop name using the available system font so the signboard is never
   blank.
4. FOR ALL six SignTextures, the rendered canvas SHALL contain at least one non-background-coloured pixel
   region in the text area, verifiable by sampling the canvas pixel data after rendering.
5. THE TamilFont loading SHALL occur before the stall geometry is added to the Scene so that the
   SignTextures are correct on first render without requiring a texture update.

---

### Requirement 14: General UX and Polish

**User Story:** [Improvement] As a visitor, I want a polished, complete page experience with clear feedback during
loading and contextual help in walk mode, so that the application feels production-ready.

#### Acceptance Criteria

1. THE HTML `<title>` element SHALL read "Sethavar Sandhai" rather than "Vite + JS".
2. THE file `src/counter.js` and unreferenced assets (`hero.png`, `vite.svg`, `javascript.svg`) SHALL be
   removed from the project so they do not inflate the build output.
3. WHILE the Scene is initialising (between page load and first successful render), THE LoadingIndicator
   SHALL be visible over the `#market-3d` container and SHALL display a user-readable message such as
   "Loading the market…".
4. WHEN the Scene has completed its first render frame, THE LoadingIndicator SHALL be hidden
   automatically without requiring user interaction.
5. WHEN WalkMode is activated, THE HUD SHALL appear over the `#market-3d` container and SHALL display
   the keys W / A / S / D for movement and Escape to exit.
6. WHEN WalkMode is exited, THE HUD SHALL be hidden.
7. THE HUD SHALL be styled to be legible against the dark Scene background and SHALL not obscure the
   "Exit Walk Mode" button.
8. WHEN both conditions hold simultaneously — the mobile viewport width is below 600 px AND
   pointer-lock is not supported by the browser — THE "Enter the Market" walk-mode button SHALL be
   hidden or replaced with a tooltip explaining that walk mode requires a desktop browser. If only one
   condition holds, the button remains unchanged.
