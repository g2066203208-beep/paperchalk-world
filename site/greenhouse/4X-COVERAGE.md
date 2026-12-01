# Atlas 4X systems coverage / V9
2026-12-01. Status: partial original 4X, not feature parity with Civilization VI.
Sources: https://www.civilopedia.net/ (standard and Gathering Storm concepts, including teams); https://apps.apple.com/us/app/unciv-4x-war-strategy-game/id6818719471 (Unciv feature catalog); https://mohawkgames.com/oldworld/gameplay/ (interlocking economy, orders, ambitions, events). Design reference only, no copied art/code. Research is a representative cross-check, not exhaustive internet enumeration.
## Coverage matrix (implementation vs remaining acceptance)
| System | V9 status | Missing / acceptance |
|---|---|---|
| World | 897 hexes, Earth silhouette, six terrains, fog, camera | Rivers, freshwater, biomes, natural wonders, map scenarios, true wrap, resource distribution fairness |
| Exploration | Scout, vision, movement, A* | Ruins, discovery bonuses, neutral camps, map encounters |
| Settlement | Founding, borders, city population | Growth choice, specialist assignment, shared tile ownership arbitration, razing, new capital |
| City management | Housing cap, amenity productivity modifier, food shortage, focus, loyalty production penalty | Actual citizens/specialists, distinct luxuries, religion, independent city loyalty revolt, occupation |
| Construction | 6 units, buildings, 3 districts, separate production progress, recruitment, 2 global wonders | District caps and reservations, city walls/ranged defense, districts adjacency visualization, building upgrades, wonder competition tests |
| Economy | Gold, production, upkeep, food, science, culture, 15-turn abstract trade | Trade path, caravans, piracy, blockade, taxes, market, resource exchanges, fiscal planning, lending |
| Resource economy | Three existing bonus resources, farm/mine | Strategic stockpiles, luxuries, industrial inputs, oil/fuel, stockpile consumption |
| Science | 12 technologies, prerequisites, unlocks | Full era progression, tech tree branching UI, eurekas, specialization, upgrades, space projects |
| Culture | Six laws, two policy slots, unlock and change cost | Full civic tree, government slots, culture pressure, tourism, works, great people |
| Military | Six unit types, terrain, HP, XP, fortification, control zone, siege, routing | Classes and counters, unit upgrade, siege engines, ranged line of sight, supply lines, corps, army formation, garrison, battle prediction |
| Navy | Land units can embark after sailing | Dedicated naval types, transport, landing, naval blockade, ocean vs coast, harbors and ocean path rules |
| Air | None | Airfields, aircraft, interception, range, fuel |
| Diplomacy | Team war, gold aid, unilateral paid 8-round truce | Contact, relationships, treaty proposals and AI acceptance, open borders, trade diplomacy, grievances, vassals, congress |
| Religion | None | Faith, pantheons, beliefs, spread, religious conflict |
| Minor factions | None | City-states, quests, influence, barbarians, neutral entities |
| Events | None | Dynamic incidents, disasters, response options, historical objectives |
| Victory | Team science, conquest, score | Cultural/religious/diplomatic victories, space projects, co-op missions |
| Multiplayer | Hotseat, experimental peer channel with host validation | Actual internet connection, TURN, lobby, rejoin, reconnect, persistence, guest command regression, spectator, simultaneous planning |
| UX | Mobile HUD, touch gestures, city/tech panels, result screen | True tech graph, in-game encyclopedia, onboarding, next action guidance, readable combat forecast, accessible modes, actual device validation |
| Performance | Viewport culling, static terrain cache, A* heap | Real-device frame-time, memory, thermal, battery, late-game rendering, network latency |
## V9 measured
Source blob a5e1bc87235ad0a1d8b8f66cd5781b7f42cf92d6. 932x430 Chromium mobile touch: open research, locked advanced tech, open city, choose science focus. Batch rules in same browser, rendering disabled: seed 241, 79 rounds, winner 2 (computer team), 11 cities, 44 units, 9 trade creations, 2 player policy unlocks, 1 truce, 2 new player cities, 123 successful player attacks, max rule turn 21ms. Seven checks: advanced lock, focus applied, unaffordable policy blocked, no declaration during truce, population <= housing, terminal state, all completed technologies satisfy prerequisites. Page errors zero. This is not frame-rate measurement. Wonder completion, advanced diplomacy negotiation, real device and online network not tested; truce is automatic paid ceasefire, not negotiated agreement. Trade abstract range rather than visible physical route. Culture policies are a first pass, not government/civic tree. No evidence that all listed gaps are implemented.
## Next dependency order
1. Strategic resources and production: resource extraction, stockpile, consumption, unit upgrades; separate tile work ownership; fix district reservations and city capture transfer.
2. Naval/land combined arms: embark, ship, ports, blockades, supply, siege, combat preview, animation and mobile command flow.
3. Diplomacy & neutral factions: relations, proposals, trade contracts, open borders, city-state influence, quests, incidents.
4. Era and victory expansion: data-driven tech/civic branches, government, religion, great people, tourism, projects and multiple team victory conditions.
5. Full QA: peaceful, aggressive, economy, naval, culture strategies across difficulty/seed; actual cross-device sessions, reconnection, device frame time, accessibility and screenshots/GIF.
