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
