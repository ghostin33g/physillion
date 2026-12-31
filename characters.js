/* BACKGROUND CHARACTERS - who can appear and how they move.
   motion: "static"     slides in from a side, stays, slides out
           "horizontal" travels across the screen from one side to the other
           "float"      slides in, drifts around smoothly, slides out
           "orbit"      slides in, circles around a point, slides out
   scale : size multiplier.  Every character enters from the left or right edge.
   lines : optional. Things only this character says (jokes, not real quotes). Without it, the stage lines in bubbles.js are used. */
window.PHYSILLION_CHARACTERS = {
  string1: { img: "characters/string1.png", motion: "horizontal", scale: 1.25 },
  string2: { img: "characters/string2.png", motion: "float",      scale: 1 },
  electron: { img: "characters/electron.png", motion: "float",      scale: 1 },
  higgs: { img: "characters/higgs.png", motion: "float",      scale: 1 },
  proton: { img: "characters/proton.png", motion: "float",      scale: 1 },
  photon: { img: "characters/photon.png", motion: "float",      scale: 1 },

  /* ----- physicists (v1.2) ----- */
  newton: { img: "characters/newton.svg", motion: "static", scale: 1.2, lines: [
    "I am not late. I am an object at rest.", "Every action has an equal and opposite reaction. That includes group chats.", "Who keeps throwing apples?"] },
  einstein: { img: "characters/einstein.svg", motion: "static", scale: 1.2, lines: [
    "25 seconds? In whose frame?", "My hair is a geodesic. It takes the shortest path to chaos.", "Same time tomorrow? Define same."] },
  curie: { img: "characters/curie.svg", motion: "static", scale: 1.2, lines: [
    "It's not a night light. Please put it down.", "One Nobel is nice. Two is a set.", "My notebook is in a lead box. Best diary lock ever."] },
  galileo: { img: "characters/galileo.svg", motion: "static", scale: 1.2, lines: [
    "I found four moons and all I got was house arrest", "It's not spying if it's Jupiter", "And yet it loads."] },
  feynman: { img: "characters/feynman.svg", motion: "static", scale: 1.2, lines: [
    "If the drawing has a squiggle, it counts as physics", "This positron is just an electron who forgot the way", "I summed over every answer you could have typed"] },
  noether: { img: "characters/noether.svg", motion: "static", scale: 1.2, lines: [
    "Every symmetry gives you something to keep", "Your score is not conserved. I checked.", "Shift time all you want, energy still knows"] },
  bohr: { img: "characters/bohr.svg", motion: "orbit", scale: 1.2, lines: [
    "You can be here, or here, but never in between", "Jumped a level, lost a photon, worth it", "My model is wrong and still on every logo"] },
  wu: { img: "characters/wu.svg", motion: "static", scale: 1.2, lines: [
    "The universe is left-handed. I have the cobalt to prove it.", "Mirror, mirror, you are wrong", "They said parity was safe. I had a cold lab and free time."] },
  chandra: { img: "characters/chandra.svg", motion: "static", scale: 1.2, lines: [
    "1.4 solar masses. After that, we need to talk.", "I solved it on the boat", "Everyone has a limit. Mine is famous."] },
  rubin: { img: "characters/rubin.svg", motion: "static", scale: 1.2, lines: [
    "The edge is spinning too fast. Someone is hiding mass.", "Most of the universe did not show up for the photo", "Flat curve, big problem"] },

  /* ----- everything else (v1.2) ----- */
  neutrino: { img: "characters/neutrino.svg", motion: "horizontal", scale: .8, lines: ["Just passing through", "I went through you a second ago. You didn't even notice.", "Changed my flavor on the way here"] },
  gluon: { img: "characters/gluon.svg", motion: "float", scale: 1, lines: ["Pull harder. I dare you.", "I work in a very strong team"] },
  atom: { img: "characters/atom.svg", motion: "float", scale: 1.1, lines: ["99.9% empty and still full of myself", "I lost an electron. Are you positive?"] },
  cell: { img: "characters/cell.svg", motion: "float", scale: 1.1, lines: ["Physicists see me as a sphere. I have feelings.", "Dividing is how I multiply"] },
  germ: { img: "characters/germ.svg", motion: "float", scale: .9, lines: ["At my size, water is honey", "Low Reynolds number lifestyle"] },
  neuron: { img: "characters/neuron.svg", motion: "static", scale: 1.1, lines: ["You knew this one yesterday. My bad.", "It's on the tip of my axon"] },
  cat: { img: "characters/cat.svg", motion: "static", scale: 1.1, lines: ["Nobody asked for my consent form", "I observed myself. It's fine.", "Stop opening the box"] },
  mountain: { img: "characters/mountain.svg", motion: "static", scale: 1.3, lines: ["Any taller and I would sink. Look it up.", "They measured G with one of us"] },
  satellite: { img: "characters/satellite.svg", motion: "orbit", scale: 1.1, lines: ["I've been falling for 20 years", "My clock runs 38 microseconds fast a day. You're welcome for the map."] },
  cosmicray: { img: "characters/cosmicray.svg", motion: "horizontal", scale: .9, lines: ["Sorry about your bit flip", "Longest commute ever and I hit a cloud"] },
  moon: { img: "characters/moon.svg", motion: "orbit", scale: 1, lines: ["I'm leaving. 3.8 cm a year.", "There's no dark side. You just never visit."] },
  earth: { img: "characters/earth.svg", motion: "float", scale: 1.1, lines: ["Mostly harmless", "One star. Good one though."] },
  sun: { img: "characters/sun.svg", motion: "static", scale: 1.3, lines: ["That light is 8 minutes old. So is this joke.", "99.8% of the mass, 100% of the drama"] },
  saturn: { img: "characters/saturn.svg", motion: "float", scale: 1.3, lines: ["I would float in a bathtub. Nobody has a bathtub.", "I liked it so I put a ring on myself"] },
  comet: { img: "characters/comet.svg", motion: "horizontal", scale: 1, lines: ["See you in 76 years", "My tail points away from the sun, not behind me"] },
  redgiant: { img: "characters/redgiant.svg", motion: "static", scale: 1.6, lines: ["I'm not angry, I ran out of hydrogen", "Personal space? Never heard of it."] },
  whitedwarf: { img: "characters/whitedwarf.svg", motion: "float", scale: .8, lines: ["A teaspoon of me weighs tonnes. Rude to ask.", "Retired. Just cooling."] },
  pulsar: { img: "characters/pulsar.svg", motion: "float", scale: 1, lines: ["They thought I was aliens", "Tick. Tick. Tick. Tick."] },
  blackhole: { img: "characters/blackhole.svg", motion: "float", scale: 1.2, lines: ["I don't suck. I just curve.", "Your wrong answers are in here somewhere", "Come closer, take your time"] },
  galaxy: { img: "characters/galaxy.svg", motion: "float", scale: 1.3, lines: ["Collision with Andromeda, pencil it in", "I've turned maybe 60 times. Still dizzy."] },
  darkmatter: { img: "characters/darkmatter.svg", motion: "float", scale: 1.2, lines: ["You can't see me", "I hold this galaxy together and get zero credit"] },
};

/* Which characters can appear on each stage (1 = Planck scale ... 10 = Galactic scale). */
window.PHYSILLION_STAGE_CHARACTERS = {
  1:  ["string1", "string2", "string1", "string2", "noether"],
  2:  ["photon", "proton", "electron", "neutrino", "gluon", "feynman", "wu"],
  3:  ["higgs", "atom", "electron", "bohr", "curie"],
  4:  ["cell", "germ", "neuron", "curie"],
  5:  ["newton", "einstein", "cat", "noether", "feynman"],
  6:  ["mountain", "satellite", "cosmicray", "wu"],
  7:  ["moon", "earth", "satellite", "galileo"],
  8:  ["sun", "saturn", "comet", "galileo", "newton"],
  9:  ["redgiant", "whitedwarf", "pulsar", "chandra"],
  10: ["galaxy", "blackhole", "darkmatter", "rubin", "einstein"]
};
