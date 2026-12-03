# V20 adult side-view correction (in-place on v19 URL)

User explicitly rejected chibi and requested Barotrauma-like human proportions. V20 replaces the Q head rendering with original procedural side-profile facial planes, small profile eye, separate rear hair and front silhouette, 11 hair palette/style selections, existing hat overlay. Shared rig: 19+19 pixel legs; 15+14 pixel arms; pelvis 45.5 rather than 59.5; torso neck offset 30px rather than 24px; run lean .26 rad; existing clothing is rescaled around joint anchors. 90px template, 32px/m, 1.60m player collider and 61 wardrobe entries preserved. Same Hunter renderer used by player, NPCs, crowd atlas, ragdoll and wardrobe. Ragdoll angle limits updated to new bone lengths.

Reference: https://barotraumagame.com/gameplay-features/sneak-peek-character-overhaul/ and https://regalis11.github.io/BaroModDoc/Editors/CharacterEditor.html . Original project art only, no extracted game assets.

Verification performed: JavaScript syntax compilation; 120 samples each of idle, walk, run, crouch, leap, climb, grab, push, crawl, seat; 4800 lower-leg and forearm fixed-length checks; max numerical error 1.78e-14px, sampled grounded target error 0px in idle/walk/run/crouch with no terrain callback. Does not prove collision-free art or animation quality. Existing outfits are rescaled, not redrawn to final quality. New hair uses 11 combinations of palettes and shared cut shapes, not 11 completely independent silhouettes. Need browser screenshots, mobile tests, full ragdoll/crowd/performance regression and garment/hat clearance. Previous V19 benchmarks do not apply to V20. Public Pages deployment not verified. Character-review.html is a 24-look interactive real-renderer inspection page, not a screenshot.

Previous V19 baseline retained below for historical context (rejected by user):

# V19 Chibi modular character experiment

Based on V18; enlarged hand-authored pixel heads, compact body, shortened arm and leg segments, simplified clothing and trouser colors. All seven wardrobe slots retained; 61 selectable entries tested for distinct idle-render output independently, not all combinations. 24 residents and 32 infected look variants. 1.60m player collider retained. Local Chromium combined step/draw: 1000 infected, 324 visible at sample endpoint, median 11.7ms, p95 16.4ms, p99 22.5ms; no JS errors. Wardrobe apply/restore tested. Full pose envelope, ragdoll and environment contact after proportion change require further verification; visual style is an experiment, not user-approved final art.
Research: https://saint11.org/blog/pixel-art-tutorials/ ; https://libresprite.dev/guides/first-pixel-art-character/ .
