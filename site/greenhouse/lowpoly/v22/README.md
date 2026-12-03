# V22 — Adult side-profile prototype

V21 rejected by user. This isolated prototype is a full redraw, not an in-place production replacement. Original SVG limb shapes with Bézier contours, separate rear hair/head/torso/upper arm/forearm/hand/thigh/shin/boot, explicit joint coordinates, 192px canvas plus 96px alpha-threshold and color-quantized preview. Only one design. 1.60m is a target mapping, not yet integrated into the game physics.

## Reference study
- https://regalis11.github.io/BaroModDoc/Editors/CharacterEditor.html — separate limb sprites, source rectangles, origins, joint anchors, colliders and depth.
- https://zixianz.com/missions/barotrauma/ — Europa Moe standalone character preview tool.
- https://steamcommunity.com/sharedfiles/filedetails/?id=2850994195 — visual comparison of female side-profile costumes.
- https://www.slynyrd.com/pixelblog-catalogue — #49 anatomy, #50 walk cycle, #29 anime faces/hair.
- https://saint11.org/blog/pixel-art-tutorials/ — pixel art fundamentals.

## Actual verification
Local Chromium loaded exact HTML via set_content (file URL restricted); idle desktop and portrait mobile screenshot; 24-frame walk and run GIFs exported; 240 samples each idle/walk/run, 5760 fixed-length checks, max error 2.85e-14 source pixels, planted foot vertical target error 0, no page errors. This does not establish physical ground contact in moving world coordinates, garment collision, animation fidelity, or full-game performance. The page uses SVG rasterization per frame for the prototype only; a future production version needs cached sprite atlases. Public Pages deployment not verified. The reference mod art is not copied or redistributed. V21 game remains unchanged pending visual acceptance.
