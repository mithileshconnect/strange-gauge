// look/looks.js: LOOKS = light and grade as data. Own code; airScene needs three.js, the rest is plain data.
// A look is not a preset to paste on every story. It is one set of decisions made by the same rules, which were read out of the files of our film
// "The Empty Bed" (blender/look.py, look2.py, world.json), not remembered:
//   1. Key and air are opposite in temperature. Night: cool key (moon 0.66 0.76 1.0), warm practical lamps (1.0 0.58 0.26).
//      Morning: warm key (sun 1.0 0.78 0.52), cool air (0.62 0.66 0.74). Shade is therefore never brown or grey: it takes the colour of the air.
//   2. The air has two colours: the sky colour from above, the floor's bounce from below. One flat ambient colour makes a room look like plastic.
//   3. Exposure puts a key-lit white surface just under white. Whites stay white; the frame is not tinted as a whole.
//   4. No grade. One display transform (Khronos PBR Neutral, look/view.js) and an exposure, exactly as the film was rendered. Colour is decided where the film
//      decided it: in the paint (look/paint.js: every large surface is toned to sat 0.6-0.8, val 0.74-0.85) and in the lights. An earlier version of this file
//      raised saturation and contrast in the grade to imitate the film on the host's exponential tone curve; that made every lit colour a primary. Do not do that.
//   5. Haze has the colour of the air and stays thin (max 0.10 to 0.15). Light through an opening is shown as a shaft.
//   6. The set carries a thin, selective ink line (look/ink.js): near silhouettes get it, creases a hairline, background architecture nearly none. Light and material carry the form.
// Fields: key [r, g, b] linear colour of the key light, keyI its strength, sky / ground [r, g, b] air light from above / below (linear), air = strength of the air
//   light, haze { color, density per m, max }, expo = exposure as a linear gain (1 = a key-lit white wall sits just under white with keyI 5 to 6), bloom (lamps and
//   glints only), vig, ao [strength, radius m], puppet { key, amb } = the tint of the drawn characters in light and in shade, ink = parameters of look/ink.js, night 0 / 1.
export const LOOKS = {
  // The Empty Bed, MORNING: low warm sun in stripes through the bars, cool air, the lamps still on
  eb_morning: { key: [1.0, .80, .56], keyI: 5.2, sky: [.62, .70, .92], ground: [.62, .40, .36], air: 0.3, haze: { color: [.46, .46, .44], density: .006, max: .12 },
    expo: 1.0, bloom: 0.25, vig: 0.1, ao: [0.8, 1.6],
    puppet: { key: [1.0, .93, .82], amb: [.72, .76, .92] }, ink: {}, night: 0, label: 'low warm sun in stripes, cool air' },
  // The Empty Bed, NIGHT: hard blue-white moon as the one shadow light, warm caged bulbs, blue-violet air
  eb_night: { key: [.66, .76, 1.0], keyI: 4.4, sky: [.30, .36, .70], ground: [.26, .20, .30], air: 0.32, haze: { color: [.20, .24, .46], density: .010, max: .15 },
    expo: 1.2, bloom: 0.35, vig: 0.12, ao: [0.8, 1.6],
    puppet: { key: [.86, .92, 1.0], amb: [.62, .66, .95] }, ink: {}, night: 1, label: 'hard blue-white moon, warm bulbs, blue-violet air' },
  // A top-lit hall by day: the sun through a glass roof (patches with the shadows of the glazing bars), cool sky air from above, the floor's warm bounce from below
  skylight_day: { key: [1.0, .90, .72], keyI: 5.6, sky: [.58, .68, .96], ground: [.60, .38, .28], air: 0.34, haze: { color: [.52, .46, .42], density: .008, max: .12 },
    expo: 1.0, bloom: 0.25, vig: 0.1, ao: [0.8, 1.6],
    puppet: { key: [1.0, .95, .86], amb: [.74, .78, .94] }, ink: {}, night: 0, label: 'sun through a glass roof, cool air, warm floor bounce' },
  // The same hall at dusk: a low orange sun through the roof, violet air (red walls go black under pure blue air, so the air keeps some red)
  skylight_dusk: { key: [1.0, .50, .22], keyI: 4.2, sky: [.50, .42, .80], ground: [.40, .24, .24], air: 0.4, haze: { color: [.16, .18, .34], density: .012, max: .16 },
    expo: 1.15, bloom: 0.3, vig: 0.12, ao: [0.8, 1.6],
    puppet: { key: [.84, .86, 1.0], amb: [.52, .56, .86] }, ink: {}, night: 0, label: 'low orange sun, violet air' },
  // A city street at dawn: low peach sun along the street, blue air, lit gas lamps
  street_dawn: { key: [1.0, .66, .40], keyI: 3.4, sky: [.34, .42, .78], ground: [.30, .26, .30], air: 0.3, haze: { color: [.62, .52, .62], density: .006, max: .5 },
    expo: 1.1, bloom: 0.3, vig: 0.1, ao: [0.8, 1.6],
    puppet: { key: [1.0, .9, .8], amb: [.72, .76, 1.0] }, ink: {}, night: .4, label: 'low peach sun, blue air, gas lamps still lit' },
  // A workshop in the late afternoon: low amber sun in stripes through steel windows, blue evening air, warm lamps already on
  workshop_evening: { key: [1.0, .80, .60], keyI: 6.6, sky: [.42, .52, .88], ground: [.44, .40, .40], air: .58, haze: { color: [.44, .42, .46], density: .018, max: .14 },
    expo: 1.15, bloom: .3, vig: .1, ao: [.9, 1.2],
    puppet: { key: [1.0, .93, .82], amb: [.74, .78, .94] }, ink: {}, night: 0, label: 'low amber sun through steel windows, blue evening air, warm lamps' },
};

// the air light as a small scene for a PMREM bake: sky colour above, bounce colour below
export function airScene(THREE, sky, ground) {
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(new THREE.Color(...sky), new THREE.Color(...ground), 1));
  s.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), new THREE.MeshLambertMaterial({ side: THREE.BackSide, color: 0xffffff }))); return s;
}
