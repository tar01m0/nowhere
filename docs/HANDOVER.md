# NOWHERE handover
Goal: single-player liminal-space FPS with immersive audiovisual feedback. Three.js 0.175.0, Vite, no server. v0.3 prototype is the baseline. Procedural assets, simple viewmodel, no enemies. Next: improve lighting, PBR materials, furniture and spatial audio; consider licensed GLB assets and ambient occlusion. Browser rendering and performance remain unverified. Keep modules independent and avoid expanding scope prematurely.

## v0.4 rendering experiment
Added separate postprocessing module with GTAOPass and OutputPass, direct-render fallback, CDN import map and resize handling. Adjusted fixture shadows, ambient fill and procedural surface bump/roughness. Materials are still generated, not scanned. Browser/WebGL and Vite build have not been verified. Next: test render path, fix any compatibility errors, introduce licensed scanned textures and believable furniture. No gameplay changes intended.

## v0.5 survival slice
Added survival.js with five randomized fictional entities, simple patrol/pursuit, line-of-sight collision checks, health damage, four ammunition pickups, randomized green exit, and win/loss retry. Starting ammunition 12 loaded + 24 spare; pickups add 12. Existing controls preserved. Enemy and supply models are procedural placeholders; no external weapon/hand assets or recorded audio yet. No navmesh; enemies may get stuck. Browser playtesting and balancing pending. Map geometry remains fixed.

## Rebuild 001 (experimental branch, not production)
Replace the rectangular arena with a union of explicitly authored connected rooms and corridors; collision/spawn coordinates share the layout. Exit is a fixed framed door at the terminal wall, interaction via E. Lights align to actual ceiling cells; some fixtures are unlit. Existing survival loop retained. Gun, enemies, surfaces and audio remain procedural placeholders. No scanned assets or baked GI introduced; browser rendering, collision and balance require verification. Do not merge until playtested.

## v0.6.0 DEV BUILD
Public playtest candidate: connected rooms, fixed exit with E interaction, static local lighting instead of camera-dependent relocation, enemy hit tilt and persistent fall pose, persistent version label. Static lights currently have no dynamic shadows; GTAO remains. Models and game progression remain placeholders. Browser verification pending.

## v0.7.0 DEV BUILD — Lighting Lab
Standalone entry point at lighting-lab.html, linked from the game menu. It has a fixed office and corridor with three repeatable camera views, procedural surfaces shared with the game, fluorescent/warm/off light presets, exposure and fill controls, and switches for projected shadows and surface textures. It renders on demand. No external art assets were added.
Vite now resolves a pinned Three.js 0.175.0 dependency and builds both HTML entry points. The source pages retain CDN import maps for static serving. Both pages display the build number at the bottom right.
Verification: npm ci and npm run build passed. Chrome/SwiftShader smoke tests on the built output exercised game launch, pointer lock and movement input, Lab navigation, all Lab controls, deterministic reset, resize and the persistent version label. Gameplay completion and hardware GPU performance remain to be evaluated.

## v0.7.1 DEV BUILD — VHS preview
Added an opt-in VHS filter to Lighting Lab. The effect adds softened detail, color bleed, grain, scan lines and subtle tracking drift. It filters the preview canvas and leaves the controls and version label sharp. Comparison reset turns the filter off. Reduced-motion mode uses a static frame.
Chrome/SwiftShader verification on the built output covered pixel changes with VHS enabled, exact restoration when disabled or reset, animated and reduced-motion modes, resize, and game navigation. Hardware GPU performance remains unmeasured.

## v0.7.2 DEV BUILD — Playtest handoff
Lighting Lab can open the playable game with its VHS choice. The game menu and pause screen offer the same switch, and retry retains the choice through the page URL. The shared VHS pass runs after game tone mapping and ambient occlusion. HUD and version remain legible outside the pass.
Verified on the Vite build in Chrome/SwiftShader: Lab handoff, pointer lock, movement input, visible filter change while paused, resume, and restoring the filter after reload.

## v0.8.0 DEV BUILD — Weapon Lab
Standalone weapon test range linked from the game menu. It includes a fictional viewmodel, magazine inspection with no ammo counter, discard/retain reload comparison, synthetic cues for jams and recovery, a reactive target, and test controls for damage feedback and incapacitation. This is a Lab prototype; the campaign weapon and enemy behavior remain as in the previous build.
Verified with Node for magazine state transitions and with Chrome/SwiftShader for pointer lock, movement input, target reaction, jam/recovery, reload and inspection, scheduled audio cues, and damage/reset. Audio quality and combat balance require playtesting.

## v0.8.1 DEV BUILD — Combat and extraction pass
Fixed keyboard actions after interacting with the Weapon Lab controls and added drag-to-look with click-to-fire as a pointer-lock fallback. The range and the game share a more detailed fictional weapon model and layered synthesized shot and mechanical cues. The main game now has smoother movement and a visible magazine check.
Armed patrols visibly aim before firing, vary hit chance with distance and movement, and cannot fire through cover. Player damage uses a brief red pulse and a heartbeat at low health. Extraction requires two supply cases. Enemies and sounds are still procedural.
Verified in Chrome/SwiftShader: Lab keyboard focus, unlocked drag and click, scheduled sound layers, and a game fixture that checked return fire, damage, and escape gated by two collected cases. Sound quality and full-route balance are open playtest items.

## v0.8.2 DEV BUILD — Enemy profiles and camera feedback
Enemy decision logic and profile data live in src/enemy-ai. The patrol and lookout profiles select the same strategy with distinct perception, movement, and timing values; new strategies can register independently. The scene still owns geometry, line-of-sight queries, motion, and audiovisual effects.
Added a switchable bodycam-style look response in the game menu with subtle turn inertia, plus short-lived world-space muzzle smoke that grows denser with consecutive shots and disperses as the fictional weapon cools.
Verified profile differences, interruption on cover and hit reaction in Node. In Chrome/SwiftShader, exercised both look modes, smoke increasing with fire and fading, a lookout firing back, and the extraction gate.

## v0.8.3 DEV BUILD — Controls and pocket view
Added middle-click healing, F flashlight, G jam recovery, Q/E lean with wall clearance, Ctrl/C crouch and sprint slide, Tab character-mounted pockets, and X extraction. Ammunition is tracked per magazine in the main game; partial magazines go back to the end of the reserve queue. Pocket slots show magazines and first-aid supplies as objects without an ammo counter. Key remapping remains a future settings feature.

## v0.9.0 DEV BUILD — Payphone return
Replaced the exit-door objective with a public payphone. A telephone card can be found on the floor or recovered from a defeated opponent. The phone consumes one card and starts a digital dissolve, followed by a return scene at an ordinary night-time shelter. Supply cases remain optional ammunition and medical pickups.
Chrome/SwiftShader verification covered the new controls in the v0.8.3 iteration. The combined v0.9.0 build verified reachable card and phone positions, floor and enemy-drop pickup, the no-card gate, the X interaction and card consumption, the dissolve with VHS active, the visible arrival scene, and the final result.

## v0.9.1 DEV BUILD — Weapon close-ups
Rebuilt the original weapon and magazine as layered, beveled meshes with separate brushed finish and fine polymer grain. Added fictional cartridge and spent case props, visible case ejection on successful shots, and shared magazine models in character pockets. Weapon Lab has rotatable close-up views for all three items. Meshes, texture maps and reflection lighting are generated by the game code; no third-party models or textures were added.
Asset references checked 2026-12-03: [Quaternius Ultimate Guns Pack](https://quaternius.com/packs/ultimategun.html) and [Kenney Blaster Kit](https://kenney.nl/assets/blaster-kit) are CC0 model packs. [Poly Haven](https://polyhaven.com/license) offers CC0 material references such as [Metal Plate 02](https://polyhaven.com/a/metal_plate_02). These are candidates only and are not bundled with this build.

## v0.9.2 DEV BUILD — Magazine and chamber states
The first-person model, pocket view, and turntable use individually visible cartridges and a follower. Game and Weapon Lab share the same magazine, chamber, and stoppage states. Swapping a magazine preserves the chamber state. Mouse 3 or G cycles the fictional weapon, showing an unfired cartridge if one was ejected. The prototype represents a misfire only. Main-game healing moved to H; F remains the flashlight.
Verified state conservation and both reload paths in Node; Chrome verified empty reload, middle-click chambering, jam recovery on G, full magazine rendering, and the main-game live ejection and H healing inputs.

## v0.9.3 DEV BUILD — Magazine witness holes
Replaced the exposed cartridge stack with an opaque prop and numbered witness holes. Brass is visible at an opening only when the associated threshold is met. Weapon inspection and pocket views use the same prop. The Lab turntable includes a simulated round-count control for comparing the physical cues. Reference: [Beretta 92X Performance manual, illustration 5](https://dam.beretta.com/content/dam/beretta/manuals/pistols/92x-performance/2023/UM%2092X%20ENG%20A4.cleaned.pdf#page=16), cited for the appearance of witness holes.
Chrome verified that crossing a marked count changes the rendering, counts between the same two markings look identical, and the same model loads for inspection and the main-game pocket view.

## v0.10.0 DEV BUILD — Night Relay
Replaced the repetitive test maze with an authored reception, tall relay hall, low maintenance passage, and payphone exchange. One fixed guard offers a combat route; a card in the maintenance return area offers a no-combat route. Added signs, stereo telephone guidance, room-dependent sound and scanned surface maps. Both routes were verified using browser input without teleporting: guard route completed with a hit taken, maintenance route completed without firing or taking damage. Target pacing and presentation quality are open playtest items.

### Stage materials
Albedo, OpenGL normal and roughness maps from [Poly Haven, CC0](https://polyhaven.com/license), downloaded 2026-12-03 at 1K. Source images are unmodified. Color and material values are adjusted in Three.js.
- [Concrete Wall 003](https://polyhaven.com/a/concrete_wall_003) — Dimitrios Savva (photography), Rico Cilliers (processing).
- [Concrete Floor Worn 001](https://polyhaven.com/a/concrete_floor_worn_001) — Dimitrios Savva (photography), Rico Cilliers (processing).
- [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) — Rob Tuytel.

## v0.11.0 DEV BUILD — Still Line
Added an independent playtest based on a single target image. Three.js drives the camera, collisions, lighting, depth occlusion and the phone encounter. Built-in ImageGen provided the concept image and two alpha layers for the hooded figure and first-person hand. The figure moves and reacts, but is an image plane without a skeletal model. This experiment is linked from the main menu.

Stage surface: [Beige Wall 001, CC0](https://polyhaven.com/a/beige_wall_001) by Dimitrios Savva (photography) and Rico Cilliers (processing). 2K color and OpenGL normal JPEGs downloaded 2026-12-03, unmodified. Tint and normals are adjusted in Three.js.
Verified in Chrome: entering with pointer lock or drag fallback, waiting behind a wall and answering the phone without firing, shooting the figure before answering, and returning. The experiment is for visual direction and pacing; close-up skeletal animation is not included.

## v0.12.0 DEV BUILD — 廃区画 / 探索

The main game now deploys into seeded, connected 3D rooms and corridors with storage, loot, cover, three enemy combat profiles, a card and a return phone. Seeded runs can be loaded with `?seed=<uint32>`. Extraction transfers the cargo and surviving gear to the local browser stash. Defeat forfeits checked-out gear and current cargo. The base can sell materials and craft a helmet or grip. Aim, movement, dispersion and hit zones are shared game rules.

The first-person pistol and enemy actors use animated models by Quaternius, distributed under CC0. Pack sources are [Animated Guns Pack](https://quaternius.com/packs/animatedguns.html) and [Ultimate Modular Men Pack](https://quaternius.com/packs/ultimatemodularcharacters.html). The FBX/glTF files were converted or trimmed to GLB. The magazine, sight alignment and state visuals are adapted in the game. The stand-alone Lab magazine is an illustrative prop.

Current main-game controls use X for the flashlight and F for loot and the return phone.

## v0.12.1 DEV BUILD — Magazine inspection
Restyled the first-person gloves and sleeves. The support grip follows the deformed magazine and the round indicators are projected onto its surface. The pistol remains the CC0 Quaternius asset.

## v0.12.2 DEV BUILD — Magazine travel, recoil and wall junctions
Inspection now extracts the magazine along the grip axis before presenting it sideways, then reverses the same path. Repeated shots accumulate camera and aim recoil until the player leaves time for recovery. Wall segments use shared junctions with world-aligned vertical textures, preventing overlapping wall faces.
Inspection stays open until V is pressed again. Firing and ammunition actions are blocked until the magazine is fully reinserted.

## v0.13.0 DEV BUILD — Field playtest
Added a starter supply, shared interaction targeting and prompts, objective and cargo status, plus an optional guarded three-item cache. The menu links to a reproducible seed.
