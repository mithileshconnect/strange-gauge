# Character style bible — Strange Gauge

**Locked house style (never changes):** the engine rig (`cast/figure.js`) draws every figure as a flat 2D cartoon puppet with a bold dark ink outline living in the 3D world — a round warm-white head (warm lavender shade on the shadow side, light rim) about 1/3.3 of the height, always-frontal drawn face with big readable eyes/brows/mouth; a rounded bell or barrel body with the costume painted flat on it; thin dark noodle limbs with drawn mittens/gloves and boots; outline ~6.5 % of head width; adults ~1.72 m, differences only by build and posture (max half a head); figures take the scene's key and ambient light, cast real shadows, and the head is never brighter than the clouds. Never change the construction, head shape or limb style.

## Costume palette (from `brand/palette.json`)

| use | colour | hex |
|---|---|---|
| main coat / jacket, buffer beam, signal arm | Signal Red | `#D8332B` |
| work coat, overalls, depot doors, signal box paint | Rail Teal | `#1E6E78` |
| buttons, buckles, lamp trim, watch chain, badges | Brass Gold | `#F2A93B` |
| shirts, aprons, headlamp disc, collar | Lantern Cream | `#FFE7B8` |
| trousers, shadow panels, navy, boots | Night Steel `#142235` / near-black `#1b1a20` | `#142235` |

Patterns: stripes (railway overalls, signal arm), polka-dot neckerchief (old driver), checked wool (check jackets), gingham (cook). Era: 1860–1910 railway.

## Cast (recurring role types)

Ready defs live in `engine/cast/costumes.js` (`CAST`) and `engine/cast/costumes_civil.js` (`CAST_CIVIL`). `packs/cast/costumes.js` copies the engine file and adds `CHANNEL_CAST` (channel role names → ready defs). Use ready defs unchanged unless a row says "re-dress".

| role | ready def it starts from | build | costume / colours | headwear / hair | facial hair | gloves / boots | trait |
|---|---|---|---|---|---|---|---|
| **The Old Driver** (recurring lead / witness) | `OLD` (unchanged) | short, slightly bowed legs, round body | striped overalls with bib, brass suspender buttons, patches, red polka neckerchief, watch chain | tall puffy striped hickory cap pushed back, tilted; big white sideburns | white sideburns, bushy white brows | brown leather gloves with cuffs, black boots | round brass goggles on a strap over the cap |
| **The Fireman** (strongman, does the physical fix) | `FIREMAN` (unchanged) | tall and wide, big egg body | leather apron over cream shirt, soot smears | small dark-blue knitted cap on top; black curls at the ears | none | dark gloves, black boots | two soot smears on the cheeks |
| **The Young Stoker** (apprentice, asks "why?") | `STOKER` (unchanged) | medium | navy-striped sailor shirt, denim bib overalls, brass buttons, patch | no hat; spiky straw-blond hair | none | dark gloves, black boots | soot on the cheeks |
| **The Engineer** (office / drawing office / lab) | `ENGINEER` (unchanged) | medium | teal work coat with lapels, cream collar, brick-red tie | no hat, hair combed back | none | white mittens, brown shoes | chocolate bar in the breast pocket |
| **The Veteran Engineer** (grey-beard consultant) | `engineer_scarf` from `CAST_CIVIL` | medium | navy wool coat over mustard knit, orange scarf tails | swept grey hair, round tortoiseshell glasses | short grey beard | dark gloves, brown boots | round glasses + orange scarf |
| **The Baron** (rival / railway owner) | `TYCOON` (unchanged) | short and wide, barrel | burgundy tailcoat, gold waistcoat, double watch chain | tall grey top hat with gold band | big black waxed moustache | white gloves | top hat always tilted |
| **The Tunnel Miner** | `worker_miner` from `CAST_CIVIL` | short, stocky | yellow waxed coat, two rows of buttons, clay smudge | brown felt hat with a brass lamp | none | dark gloves, black boots | brass lamp on the hat |
| **The Camp Cook** (comic relief, time-keeper) | `cook_camp` from `CAST_CIVIL` | round, cheerful | blue gingham shirt, white apron, tea towel | tall white toque | none | — | wooden spoon, rosy cheeks |
| **The Signalman** | `driver_green` from `CAST_CIVIL` | medium | green zip overalls, pen in chest pocket, name tag | green cap with a white patch; brown sideburns | sideburns | — | pen + name tag |
| **The Inspector / Official** | `GUARD` (unchanged, for state/army scenes) | tall, thin | red tunic, white cross belts, navy trousers | tall black shako with gold star, red plume | — | white gloves | deadpan face |

Crowd / passengers / crew: `CAST_CIVIL` groups `race`, `peaks`, `line`, `town` and `CAST` (e.g. `lady_flowers`, `gent_flatcap`, `worker_big`, `worker_small`, `cashier`) — ready to use.

## Rules line for later sessions

Locked: round white head, frontal drawn face, bell/barrel body with flat painted costume, thin dark limbs, bold ink outline, fixed proportions. Free: palette, costume pieces, headwear/hair, facial hair, one strong trait, build within adult range.

## Check status
- Costume sheet render (`?m=cast/costumes_demo&who=old,fireman,stoker,engineer,tycoon,guard`) is **pending** — engine renders are parked by the user. Run it when rendering resumes and show it next to `qc/smoke/t2.50.jpg`.
