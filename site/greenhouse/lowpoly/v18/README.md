# V18 Modular character wardrobe

Based on V17's shared metric body and arm articulation. Separate hair/head assembly, hat, top, trousers, shoes/boots, gloves and accessory selections. Same 1.60m hunter, original appearance preserved as default and restore action. The live wardrobe uses the game skeletal renderer and can preview idle, walk, run, crouch and leap, then apply a look to the player. Selection data is saved in localStorage where available.

61 selectable entries across 7 slots (including empty hat/accessory and bare hands); 1,824,768 theoretical Cartesian combinations, not individually authored or tested. Local test changed each slot independently at the reference pose: 11/11, 8/8, 18/18, 8/8, 6/6, 4/4, 6/6 unique rendered results. 24 civilians use 24 looks; 1000 infected use a bounded 32-look pool to preserve cache efficiency. Original hunter face and hair are still bundled in each head asset, not separately skinned 3D mesh. Layer clipping in every possible outfit/motion combination has not been exhaustively verified. Outfit changes are cosmetic, not yet inventory equipment. Local Chromium combined fixed-step and draw timings p50 11.9ms, p95 18.8ms, p99 24.7ms, 323 visible at sample endpoint, zero JS errors. This is slower than V17; not a guaranteed display frame rate. Overall character art still not final.

## Controls

Open the top bar 换装 button; edit any slot, choose a motion preview, randomize or restore the canon hunter, then apply. Use city view for inspecting civilians.
