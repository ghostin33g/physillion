/* PHYSILLION QUESTIONS - edit by hand, add as many as you like.
   en       : question shown in English
   ko       : question shown in Korean
   lib      : which part of the library holds the right answers (see library.js). They count at once, without internet.
                cat = the categories that answer the question     more = categories that count too, but are never shown as examples
   forms    : what a player may leave out, * = the typed text. "hall" finds "Hall effect" because of  "* effect"
   not      : pages that only repeat the question, so they are no answer ("Particle" for "Name a particle")
   short    : optional, symbols that may be typed instead of the name (Au -> Gold)
   common   : optional, answers too obvious to be rare (Wikipedia page titles). They always get the lowest points
   tiers    : optional, needs short: fixed points for each symbol
   keywords : for answers the library does not know: what their Wikipedia page must contain. ALL keywords must be found.
              The text searched = page title + short description + intro paragraph + visible categories. The first keyword says what kind
              of thing it is, so it has to come in the first 800 letters of the intro (not with  far: true).
                "a|b|c"  -> a string: a word that starts with a, b or c (capitals never matter)
                /regex/i -> a regular expression (do not use the g flag)
              A page about a person only counts for questions about people, and the other way around (judge.js). */
// Chemical symbols: for a question with  short: ELEMENTS  the player may type the symbol (Au) instead of the name (Gold).
const ELEMENTS = {
  H: "Hydrogen", He: "Helium", Li: "Lithium", Be: "Beryllium", B: "Boron", C: "Carbon", N: "Nitrogen", O: "Oxygen", F: "Fluorine", Ne: "Neon",
  Na: "Sodium", Mg: "Magnesium", Al: "Aluminium", Si: "Silicon", P: "Phosphorus", S: "Sulfur", Cl: "Chlorine", Ar: "Argon", K: "Potassium", Ca: "Calcium",
  Sc: "Scandium", Ti: "Titanium", V: "Vanadium", Cr: "Chromium", Mn: "Manganese", Fe: "Iron", Co: "Cobalt", Ni: "Nickel", Cu: "Copper", Zn: "Zinc",
  Ga: "Gallium", Ge: "Germanium", As: "Arsenic", Se: "Selenium", Br: "Bromine", Kr: "Krypton", Rb: "Rubidium", Sr: "Strontium", Y: "Yttrium", Zr: "Zirconium",
  Nb: "Niobium", Mo: "Molybdenum", Tc: "Technetium", Ru: "Ruthenium", Rh: "Rhodium", Pd: "Palladium", Ag: "Silver", Cd: "Cadmium", In: "Indium", Sn: "Tin",
  Sb: "Antimony", Te: "Tellurium", I: "Iodine", Xe: "Xenon", Cs: "Caesium", Ba: "Barium", La: "Lanthanum", Ce: "Cerium", Pr: "Praseodymium", Nd: "Neodymium",
  Pm: "Promethium", Sm: "Samarium", Eu: "Europium", Gd: "Gadolinium", Tb: "Terbium", Dy: "Dysprosium", Ho: "Holmium", Er: "Erbium", Tm: "Thulium", Yb: "Ytterbium",
  Lu: "Lutetium", Hf: "Hafnium", Ta: "Tantalum", W: "Tungsten", Re: "Rhenium", Os: "Osmium", Ir: "Iridium", Pt: "Platinum", Au: "Gold", Hg: "Mercury (element)",
  Tl: "Thallium", Pb: "Lead", Bi: "Bismuth", Po: "Polonium", At: "Astatine", Rn: "Radon", Fr: "Francium", Ra: "Radium", Ac: "Actinium", Th: "Thorium",
  Pa: "Protactinium", U: "Uranium", Np: "Neptunium", Pu: "Plutonium", Am: "Americium", Cm: "Curium", Bk: "Berkelium", Cf: "Californium", Es: "Einsteinium", Fm: "Fermium",
  Md: "Mendelevium", No: "Nobelium", Lr: "Lawrencium", Rf: "Rutherfordium", Db: "Dubnium", Sg: "Seaborgium", Bh: "Bohrium", Hs: "Hassium", Mt: "Meitnerium", Ds: "Darmstadtium",
  Rg: "Roentgenium", Cn: "Copernicium", Nh: "Nihonium", Fl: "Flerovium", Mc: "Moscovium", Lv: "Livermorium", Ts: "Tennessine", Og: "Oganesson"
};
// Points for elements (tier codes from rarity.js), from the ones everybody says to the ones hardly anybody remembers or looks up.
const ELEMENT_TIERS = {
  U: "H He C N O F Ne Na Mg Al Si P S Cl K Ca Ti Fe Ni Cu Zn Ag Sn I Pt Au Hg Pb U Og",
  R: "Li Be B Ar Cr Mn Co As Se Br Kr Pd Sb Xe W Os Ir Bi Rn Ra Pu",
  L: "V Ga Ge Sr Zr Mo Tc Rh Cd Te Cs Ba Ta Tl Po At Fr Th Mc Ts",
  F: "Sc Rb Y Nb Ru In Nd Pm Gd Hf Re Ac Pa Np Am Cm Cf Es Nh Fl Lv",
  M: "La Ce Pr Sm Eu Dy Ho Yb Lu Lr Rg Cn",
  O: "Tb Er Tm Bk Fm Md No Rf Db Sg Bh Hs Mt Ds"
};
// Symbols of constants and units: the same idea, for  short: CONSTANTS / UNITS / NAMED_UNITS
const CONSTANTS = {
  c: "Speed of light", G: "Gravitational constant", h: "Planck constant", "ħ": "Planck constant", hbar: "Planck constant", e: "Elementary charge", k: "Boltzmann constant", kB: "Boltzmann constant",
  NA: "Avogadro constant", R: "Gas constant", "ε0": "Vacuum permittivity", e0: "Vacuum permittivity", epsilon0: "Vacuum permittivity", "μ0": "Vacuum permeability", mu0: "Vacuum permeability", "π": "Pi", "σ": "Stefan–Boltzmann constant", "α": "Fine-structure constant",
  F: "Faraday constant", a0: "Bohr radius", "R∞": "Rydberg constant", "Λ": "Cosmological constant", H0: "Hubble's law", "μB": "Bohr magneton", "μN": "Nuclear magneton", g: "Standard gravity", ke: "Coulomb constant", me: "Electron mass",
  lP: "Planck length", "Φ0": "Magnetic flux quantum", RK: "Von Klitzing constant", KJ: "Josephson constant", G0: "Conductance quantum", Z0: "Impedance of free space", "θW": "Weinberg angle", "δ": "Feigenbaum constants"
};
const NAMED_UNITS = {
  N: "Newton (unit)", J: "Joule", W: "Watt", Pa: "Pascal (unit)", Hz: "Hertz", V: "Volt", "Ω": "Ohm", F: "Farad", H: "Henry (unit)", T: "Tesla (unit)", Wb: "Weber (unit)", C: "Coulomb", S: "Siemens (unit)", Bq: "Becquerel",
  Gy: "Gray (unit)", Sv: "Sievert", K: "Kelvin", A: "Ampere", G: "Gauss (unit)", Oe: "Oersted", Ci: "Curie (unit)", "Å": "Angstrom", "°C": "Celsius", "°F": "Fahrenheit", "°R": "Rankine scale", Da: "Dalton (unit)", R: "Roentgen (unit)", Mx: "Maxwell (unit)",
  Torr: "Torr", D: "Debye", Jy: "Jansky", Np: "Neper", P: "Poise (unit)", Gal: "Gal (unit)", dB: "Decibel", Sverdrup: "Sverdrup"
};
const UNITS = { ...NAMED_UNITS,
  m: "Metre", kg: "Kilogram", s: "Second", mol: "Mole (unit)", cd: "Candela", lm: "Lumen (unit)", lx: "Lux", kat: "Katal", eV: "Electronvolt", u: "Dalton (unit)", ly: "Light-year", pc: "Parsec", au: "Astronomical unit", b: "Barn (unit)",
  dyn: "Dyne", erg: "Erg (unit)", atm: "Standard atmosphere (unit)", bar: "Bar (unit)", psi: "Pound per square inch", cal: "Calorie", hp: "Horsepower", "°": "Degree (angle)", rad: "Radian", sr: "Steradian", L: "Litre", min: "Minute", h: "Hour", d: "Day",
  km: "Kilometre", cm: "Centimetre", mm: "Millimetre", "μm": "Micrometre", nm: "Nanometre", fm: "Femtometre", g: "Gram", t: "Tonne", kWh: "Kilowatt-hour", ft: "Foot (unit)", in: "Inch", mi: "Mile", kn: "Knot (unit)", rem: "Roentgen equivalent man", BTU: "British thermal unit",
  kgf: "Kilogram-force", dpt: "Dioptre"
};
// Used by several questions
const PERSON = "physicist|natural philosoph|astronom|astrophysic|cosmologist|polymath", WHO = "* (physicist)|* (astronomer)|* (scientist)|* (mathematician)";
const PHYSICS = "physics|physicist|physical|astrophysic|geophysic|biophysic|mechanic|dynamic|thermodynam|aerodynam|hydrodynam|electrodynam|quantum|relativ|gravit|electr|magnet|optic|photon|light|atom|nucle|particle|fluid|wave|radiation|motion|energy|heat|temperature|cosmolog|astronom|acoustic";
const from = who => new RegExp("\\b(" + who + ")\\b[^.\\n]{0,60}(physicist|physics|astronom|astrophysic|cosmolog)", "i");
window.PHYSILLION_QUESTIONS = [
  { en: "Name a physicist born before the 17th century", ko: "17세기 이전에 태어난 물리학자 이름 대기", lib: { born: [-3000, 1600] }, forms: WHO,
    keywords: [PERSON + "|mathematic|scientist|engineer|inventor", /\b(?:1[0-5]\d\ds?|1600|\d{1,3}s?) births\b|\b(?:1st|2nd|3rd|[4-9]th|1[0-6]th)-century births\b|\bBC births\b/i] },   // "1879 births" category
  { en: "Name a physicist born in the 17th century", ko: "17세기에 태어난 물리학자 이름 대기", lib: { born: [1601, 1700] }, forms: WHO,
    keywords: [PERSON + "|mathematic|scientist|engineer|inventor", /\b(160[1-9]|16[1-9]\d|1700) births\b/i] },
  { en: "Name a physicist born in the 18th century", ko: "18세기에 태어난 물리학자 이름 대기", lib: { born: [1701, 1800] }, forms: WHO,
    keywords: [PERSON + "|scientist|engineer|inventor", /\b(170[1-9]|17[1-9]\d|1800) births\b/i] },
  { en: "Name a physicist born in the 19th century", ko: "19세기에 태어난 물리학자 이름 대기", lib: { born: [1801, 1900] }, forms: WHO,
    keywords: [PERSON, /\b(180[1-9]|18[1-9]\d|1900) births\b/i] },
  { en: "Name a physicist born in the 20th century", ko: "20세기에 태어난 물리학자 이름 대기", lib: { born: [1901, 2000] }, forms: WHO,
    keywords: [PERSON, /\b(190[1-9]|19[1-9]\d|2000) births\b/i] },
  { en: "Name a physics equation", ko: "물리학 방정식 하나 대기", lib: { cat: "eq", more: "law" },
    forms: "* equation|* equations|*'s equation|*'s equations|* formula|* law|*'s law|* relation", not: ["Equation", "Formula", "Law", "Scientific law", "Mathematics", "Physics"],
    keywords: [/\b(equations?|formulae?|formulas|laws?|equivalence|transformations?|identity|identities)\b/i, PHYSICS] },
  { en: "Name a physics theory", ko: "물리학 이론 하나 대기", lib: { cat: "thr", more: "dead open law" },
    forms: "* theory|theory of *|*'s theory|* model|* hypothesis|* interpretation|* theory of gravitation", not: ["Theory", "Scientific theory", "Physics", "Theoretical physics", "Hypothesis"],
    keywords: [/\b(equations?|formulae?|laws?|equivalence|theory|theories|hypothes[ie]s|model|interpretation|principle|conjecture)\b/i, PHYSICS] },
  { en: "Name a function used in Physics", ko: "물리학에서 쓰이는 함수 이름 대기", lib: { cat: "fn" },
    forms: "* function|* functions|*'s function|* polynomials|* distribution|* operator|* transform|* integral", not: ["Function (mathematics)", "Function", "Mathematics", "Physics", "Mathematical object"],
    keywords: ["function|polynomial|operator|distribution|transform|integral", PHYSICS + "|oscillat|differential equation|probability|engineering|signal"] },
  { en: "Name a stellar object", ko: "천체 이름 대기", lib: { cat: "star", more: "deep planet moon small cons" },
    forms: "* (star)|* star|* (planet)|* Galaxy|* Nebula|* (constellation)|* Cluster|* (moon)", not: ["Astronomical object", "Astronomy", "Universe", "Outer space"],
    keywords: [/\b(planets?|stars?|moons?|comets?|nebulae?|galax(y|ies)|black holes?|asteroids?|supernovae?|pulsars?|quasars?|natural satellites?|constellations?|star clusters?)\b/i,
               "astronom|solar system|constellation|astrophys|light-years|cosmolog|astronomical"] },
  { en: "Name a fundamental constant of physics", ko: "물리학에 쓰이는 기본 상수 이름 대기", short: CONSTANTS, lib: { cat: "const" },
    forms: "* constant|*'s constant|* constants|* number|* (constant)", not: ["Physical constant", "Constant", "Constant (mathematics)", "Dimensionless physical constant", "Physics"],
    keywords: ["constant", "physic|fundamental|universal"] },
  { en: "Name a physics laboratory", ko: "물리학 연구소 이름 대기", lib: { cat: "lab", more: "acc" },
    forms: "* Laboratory|* National Laboratory|* Institute|* Observatory|* Laboratories|* Center|* Research Institute", not: ["Laboratory", "Research institute", "Observatory", "Physics", "Institute"],
    keywords: ["laborator|institute|observator|accelerator|research centre|research center|facility|synchrotron|collider|space agency|telescope",
               "physic|particle|nuclear|accelerat|gravitational|quantum|astronom|astrophysic|space|energy|fusion"] },
  { en: "Name a physics experiment", ko: "물리학 실험 이름 대기", lib: { cat: "exp", more: "para acc" },
    forms: "* experiment|*'s experiment|* experiments|* test", not: ["Experiment", "Physics", "Science", "Experimental physics"],
    keywords: ["experiment|pendulum|prism|chamber|radiation|effect|scattering|interferomet|diffraction|apparatus|detector|observatory|test",
               "physic|optic|light|particle|quantum|radiation|gravit|mechanic|neutrino|electr|magnet"] },
  { en: "Name a subfield of physics", ko: "물리학의 하위분야 이름 대기", lib: { cat: "field" },
    forms: "* physics|* mechanics|* dynamics|* theory|* science|* optics", not: ["Physics", "Science", "Natural science", "Outline of physics", "Mathematics"],
    keywords: [/\b(study|studies|studied|branch|branches|field|subfield|discipline|science|dynamics|mechanics|physics)\b/i,
               "physics|quantum|thermodynam|entropy|relativ|astrophys|stellar|star|optic|mechanics|astronom"] },
  { en: "Name an Inequality or limit in Physics", ko: "물리학 부등식 또는 한계 이름 대기", lib: { cat: "lim" },
    forms: "* limit|*'s limit|* inequality|* bound|* theorem|* principle|* radius|* criterion|* temperature", not: ["Limit (mathematics)", "Inequality (mathematics)", "Limit", "Physics"],
    keywords: ["inequalit|bound|limit|uncertainty|principle|theorem|criterion|maximum|minimum|threshold|critical",
               PHYSICS + "|entropy|stellar|star"] },
  { en: "Name a historical physics theory / hypothesis that has been refuted", ko: "지금은 반박된 물리학 가설 하나 대기", lib: { cat: "dead" },
    forms: "* theory|theory of *|*'s theory|* model|* hypothesis|* theory of gravitation|* theory of light", not: ["Superseded theories in science", "Theory", "Hypothesis", "Pseudoscience", "History of science"],
    keywords: [/superseded|obsolete|discredited|disproved|disproven|refuted|abandoned|falsified|rejected|outdated|debunked|once (thought|believed)|no longer (accepted|believed)|pseudoscien/i,
           "theory|theories|hypothes|model|ether|aether|principle|concept|belief|idea",
           "physic|heat|light|motion|gravit|astronom|cosmolog|mechanic|electr|atom|matter|energy|planet"] },
  { en: "Name a 'space' used in physics", ko: "물리학에 쓰이는 '공간' 이름 대기", lib: { cat: "space" },
    forms: "* space|*'s space|* spacetime|* (physics)", not: ["Space", "Physics", "NASA"],
    keywords: [/\bspaces?\b|spacetime|space-time/i,
           "physics|quantum|mechanic|relativ|dynamical|thermodynam|field theory|geometr|mathemat|universe"] },
  { en: "Name a force used in physics", ko: "물리학에 쓰이는 힘 이름 대기", lib: { cat: "force", list: "Newton (unit)|Newton's law of universal gravitation|Newton's laws of motion" },
    forms: "* force|*'s force|* forces|* interaction|* (physics)|* (force)", not: ["Force", "Physics", "Fundamental interaction", "Interaction"],
    keywords: [/\bforces?\b/i,
           "physics|mechanic|newton|motion|interaction|acceleration|particle|fluid|electr|magnet|gravit"] },
  { en: "Name a method used in physics", ko: "물리학에 쓰이는 방법 이름 대기", lib: { cat: "method" },
    forms: "* method|*'s method|* methods|* approximation|* technique|* spectroscopy|* analysis|* algorithm", not: ["Method", "Methodology", "Physics", "Mathematics"],
    keywords: ["method|technique|approximation|algorithm|simulation|perturbation|spectroscop|microscop|measurement|analysis|imaging|tomograph|interferomet|procedure",
           PHYSICS + "|numerical|computational|differential equation|mathemat|chemi|material|statistic"] },
  { en: "Name a unit used in physics", ko: "물리학에 쓰이는 단위 이름 대기", short: UNITS, lib: { cat: "unit", more: "named" },
    forms: "* (unit)|* unit|* units|* scale|* (mass)", not: ["Unit of measurement", "Unit", "Units", "International System of Units", "Physics", "Measurement"],
    keywords: [/\bunits?\b|\bscale\b/i,
           /\bSI\b|international system|measur|physics|energy|force|length|mass|pressure|charge|distance|temperature|magnetic|time|volume|area|angle|frequency|power|speed|radiation|information/i] },
  { en: "Name an experimental tool used in physics", ko: "물리학에 쓰이는 도구 이름 대기", lib: { cat: "inst", more: "acc" },
    forms: "* (instrument)|* (device)|* detector|* meter|* telescope|* microscope|* apparatus|* interferometer|* chamber", not: ["Tool", "Measuring instrument", "Experiment", "Physics", "Scientific instrument", "Laboratory"],
    keywords: ["instrument|device|detector|apparatus|spectrometer|meter|counter|interferometer|accelerator|chamber|oscilloscope|microscope|telescope|laser|sensor|equipment|machine|tool|generator|glassware|component",
           "physic|measur|experiment|particle|laborator|radiation|light|electr|scien|astronom|mechanic|temperature"] },
  { en: "Name an unsolved theory or hypothesis in physics", ko: "물리학에서 아직 검증되지 않은 이론이나 가설 대기", lib: { cat: "open" },
    forms: "* problem|* hypothesis|* theory|* paradox|* conjecture|* (physics)", not: ["Hypothesis", "Theory", "List of unsolved problems in physics", "Physics", "Problem"],
    keywords: [/unsolved problems in (physics|astronomy)|beyond the standard model|hypothetical|speculative|conjectur|unverified|undetected|yet to be|unproven|unsolved|unexplained|not (yet|been) (observed|detected|confirmed|proven)/i,
           "physic|quantum|cosmolog|particle|gravit|relativ|universe|astronom"] },
  { en: "Name a variable in physics usually denoted with 'alpha'", ko: "물리학에서 알파로 보통 표기되는 변수 대기", lib: { cat: "alpha" }, far: true,
    forms: "* constant|* coefficient|* (physics)|* parameter|* angle|* number", not: ["Alpha", "Greek alphabet", "Physics"],
    keywords: [/\u03b1|\u{1D6FC}|\balpha\b|\\alpha/iu,
           "physic|acceleration|constant|coefficient|angle|angular|particle|thermal|optic|astronom|polari|electr|nucle"] },
  { en: "Name a variable in physics usually denoted with 'a'", ko: "물리학에서 'a'로 보통 표기되는 변수 대기", lib: { cat: "a" }, far: true,
    forms: "* (physics)|* coefficient|* parameter|* constant|* radius|* number", not: ["A", "Physics", "Variable (mathematics)"],
    keywords: [/(denoted|symbol|represented|written|labell?ed|usually|commonly)[^.;]{0,60}[\s"“'‘(]a[\s"”'’),.;]|\b(acceleration|semi-major axis|scale factor|lattice (constant|parameter)|bohr radius|amplitude|surface area)\b/i,
           "physic|acceleration|axis|scale|constant|radius|orbit|cosmolog|distance|length|crystal|wave|energy"] },

  /* ---------- added in v1.2 ---------- */
  // physicists
  { en: "Name a winner of the Nobel Prize in Physics", ko: "노벨 물리학상 수상자 이름 대기", lib: { flag: "n" }, forms: WHO,
    keywords: [/Nobel laureates in Physics/i] },
  { en: "Name a woman physicist", ko: "여성 물리학자 이름 대기", lib: { flag: "w" }, forms: WHO,
    keywords: [PERSON, /\bwom[ae]n\b|\bfemale\b/i] },
  { en: "Name a German physicist", ko: "독일 물리학자 이름 대기", lib: { land: "de" }, forms: WHO, keywords: [from("German")] },
  { en: "Name a French physicist", ko: "프랑스 물리학자 이름 대기", lib: { land: "fr" }, forms: WHO, keywords: [from("French")] },
  { en: "Name a British physicist", ko: "영국 물리학자 이름 대기", lib: { land: "gb" }, forms: WHO, keywords: [from("British|English|Scottish|Welsh|Northern Irish")] },
  { en: "Name an American physicist", ko: "미국 물리학자 이름 대기", lib: { land: "us" }, forms: WHO, keywords: [from("American")] },
  { en: "Name an Italian physicist", ko: "이탈리아 물리학자 이름 대기", lib: { land: "it" }, forms: WHO, keywords: [from("Italian")] },
  { en: "Name a physicist from Asia", ko: "아시아 출신 물리학자 이름 대기", lib: { land: "jp in cn as" }, forms: WHO,
    keywords: [from("Japanese|Indian|Chinese|Taiwanese|Hong Kong|Korean|Pakistani|Bangladeshi|Vietnamese|Iranian|Persian|Iraqi|Arab|Israeli|Turkish|Singaporean|Malaysian|Indonesian|Filipino|Thai|Sri Lankan|Nepalese|Lebanese|Syrian|Jordanian|Palestinian|Saudi|Uzbek\\w*|Kazakh\\w*|Mongolian|Armenian|Azerbaijani")] },
  { en: "Name a Russian or Soviet physicist", ko: "러시아 또는 소련 물리학자 이름 대기", lib: { land: "ru" }, forms: WHO, keywords: [from("Russian|Soviet")] },
  { en: "Name an astronomer or astrophysicist", ko: "천문학자 또는 천체물리학자 이름 대기", lib: { flag: "a" }, forms: WHO,
    keywords: ["astronomer|astrophysicist|cosmologist|astronomy|astrophysics|cosmology"] },

  // particles and matter
  { en: "Name a particle", ko: "입자 이름 대기", lib: { cat: "part" },
    forms: "* particle|* boson|* quark|* meson|* baryon|* (particle)|* neutrino|* lepton|* (physics)", not: ["Particle", "Particle physics", "Standard Model", "Physics", "Matter", "List of particles"],
    keywords: [/\b(particles?|quasiparticles?|bosons?|fermions?|leptons?|quarks?|hadrons?|mesons?|baryons?|nucle(us|i|ons?))\b/i,
               /elementary particle|subatomic|quasiparticle|composite particle|hypothetical (elementary |particle)|standard model|\b(bosons|fermions|leptons|quarks|hadrons|mesons|baryons|nucleons|quasiparticles)\b/i] },
  { en: "Name a chemical element (or its symbol)", ko: "화학 원소 이름 또는 기호 대기", short: ELEMENTS, tiers: ELEMENT_TIERS, lib: { cat: "elem" }, forms: "* (element)|* (chemical element)",
    keywords: [/\bis (a|the) [^.\n]{0,30}chemical element|(^|\n)chemical elements\b/i, "atomic number"] },
  { en: "Name a state or phase of matter", ko: "물질의 상태 이름 대기", common: ["Solid", "Liquid", "Gas"], lib: { cat: "state" },
    forms: "* (state of matter)|* (physics)|* matter|* state|* phase|* condensate|* liquid|* gas", not: ["State of matter", "Phase (matter)", "Matter", "Phase transition", "Physics", "Condensed matter physics"],
    keywords: [/states? of matter|phases? of matter|condensed matter|phases of|exotic matter|\bphase\b/i, "matter|material|liquid|solid|gas|fluid"] },

  // laws and ideas
  { en: "Name a law of physics", ko: "물리 법칙 이름 대기", lib: { cat: "law" },
    forms: "* law|*'s law|*'s laws|law of *|laws of *|* principle|*'s principle|conservation of *", not: ["Law", "Scientific law", "Physics", "Principle"],
    keywords: [/\b(laws?|principle|conservation|theorem|rule)\b/i, "physics|physicist|mechanic|thermodynam|electr|magnet|optic|gravit|motion|gas|radiation|fluid|quantum|relativ|astronom"] },
  { en: "Name an 'effect' in physics", ko: "물리학의 '효과' 이름 대기", lib: { cat: "eff", more: "phen qm" },
    forms: "* effect|*'s effect|* phenomenon|* effects", not: ["Effect", "Phenomenon", "Causality", "Physics", "List of effects"],
    keywords: [/\beffects?\b|phenomen/i, "physics|physicist|quantum|light|wave|electr|magnet|optic|relativ|fluid|thermo|gravit|acoustic|friction|nuclear|astronom"] },
  { en: "Name a quantum phenomenon", ko: "양자 현상 이름 대기", lib: { cat: "qm" },
    forms: "quantum *|* effect|* (physics)|* principle|* condensate", not: ["Quantum", "Quantum mechanics", "Physics", "Phenomenon", "Introduction to quantum mechanics"],
    keywords: ["quantum", /phenomen|effect|entangle|tunnel|superposition|decoheren|fluctuat|uncertainty|condensate|superconduct|superfluid|teleport|principle/i] },
  { en: "Name an optical phenomenon", ko: "광학 현상 이름 대기", lib: { cat: "phen" },
    forms: "* (optics)|* (optical phenomenon)|* effect|* scattering|* reflection|* light|* (physics)", not: ["Optical phenomenon", "Optics", "Phenomenon", "Physics"],
    keywords: [/\b(light|optic\w*|waves?|luminescence|radiation)\b/i, /optical phenomen|phenomen|effect|scattering|refract|reflect|diffract|interferen|luminescence|polari[sz]/i] },
  { en: "Name a paradox or thought experiment in physics", ko: "물리학의 역설 또는 사고 실험 이름 대기", lib: { cat: "para" },
    forms: "* paradox|*'s paradox|* thought experiment|* experiment|*'s demon|*'s cat|* (thought experiment)", not: ["Paradox", "Thought experiment", "Physical paradox", "Physics", "Experiment"],
    keywords: [/paradox|thought experiment|gedanken/i, "physic|quantum|relativ|thermodynam|mechanic|cosmolog|entropy|motion|universe|gravit"] },
  { en: "Name something conserved or symmetric in physics", ko: "물리학의 보존량 또는 대칭 이름 대기", lib: { cat: "sym" },
    forms: "* symmetry|conservation of *|* conservation|* number|* (physics)|* invariance|* charge", not: ["Conservation law", "Symmetry", "Symmetry (physics)", "Physics", "Invariant (physics)"],
    keywords: [/conserv|symmetr|invarian/i, "physics|quantum|mechanic|particle|relativ|electr|energy"] },
  { en: "Name a dimensionless number used in physics", ko: "물리학에 쓰이는 무차원 수 이름 대기", lib: { cat: "dim" },
    forms: "* number|* coefficient|* ratio|* factor|* (physics)|* constant", not: ["Dimensionless quantity", "Number", "Ratio", "Dimensionless numbers in fluid mechanics", "Physics"],
    keywords: [/dimensionless|unitless|pure number|\bratio\b/i, "physic|fluid|flow|quantum|mechanic|heat|constant|speed|optic|wave|material|energy"] },
  { en: "Name a unit named after a scientist", ko: "과학자의 이름을 딴 단위 이름 대기", short: NAMED_UNITS, lib: { cat: "named" },
    forms: "* (unit)|* unit|* units|* scale|degree *", not: ["Unit of measurement", "Unit", "International System of Units", "Physics"],
    keywords: [/\bunits?\b|\bscale\b/i, /named (after|for|in hono(u)?r)|in hono(u)?r of|eponym|units? .{0,40}named|William Thomson/i] },

  // machines, books and space
  { en: "Name a particle accelerator or nuclear reactor", ko: "입자 가속기 또는 원자로 이름 대기", lib: { cat: "acc" },
    forms: "* Collider|* reactor|* Reactor|* (tokamak)|* accelerator|* Nuclear Power Plant|* synchrotron", not: ["Particle accelerator", "Nuclear reactor", "Accelerator", "Physics", "Nuclear power", "Particle physics"],
    keywords: [/accelerator|collider|cyclotron|synchrotron|storage ring|reactor|tokamak|stellarator|nuclear power (plant|station)/i, "physic|particle|nuclear|fusion|beam"] },
  { en: "Name a physics book or paper", ko: "물리학 책 또는 논문 이름 대기", lib: { cat: "book" },
    forms: "* (book)|* (journal)|* (textbook)|the *", not: ["Book", "Textbook", "Scientific journal", "Physics", "Scientific literature"],
    keywords: [/\b(books?|papers?|textbooks?|treatise|journal|lectures)\b/i, "physic|quantum|relativ|cosmolog|mechanic|astronom|optic|universe", /\b\d{3,4}s? (\S+ )?(non-fiction |science )?(books|papers|works|documents|in science)|physics (books|textbooks|papers|journals)|science books|astronomy books|physics journal|treatise|works by/i] },
  { en: "Name a moon in the Solar System", ko: "태양계의 위성 이름 대기", lib: { cat: "moon" }, forms: "* (moon)|* (satellite)|* moon", not: ["Natural satellite", "Moonlet", "Solar System", "Regular moon", "Irregular moon"],
    keywords: [/\bmoons? of\b|\bmoons\b|natural satellite|\bsatellites? of\b/i, /\b(moons?|satellites?) of (Mars|Jupiter|Saturn|Uranus|Neptune|Pluto|Eris|Haumea|Makemake|Earth|\d+)|natural satellite|Earth'?s only/i] },
  { en: "Name a constellation", ko: "별자리 이름 대기", lib: { cat: "cons" }, forms: "* (constellation)", not: ["Constellation", "Former constellations", "Asterism (astronomy)"],
    keywords: [/(^|\n)[^\n]{0,30}constellations\b/i] },
  { en: "Name a galaxy, nebula or star cluster", ko: "은하, 성운 또는 성단 이름 대기", lib: { cat: "deep" },
    forms: "* Galaxy|* Nebula|* Cluster|* (galaxy)|* (nebula)|* (star cluster)|* Supercluster", not: ["Galaxy", "Nebula", "Star cluster", "Open cluster", "Globular cluster", "Galaxy cluster"],
    keywords: [/\b(galax(y|ies)|nebulae?|star clusters?|globular clusters?|open clusters?|supernova remnants?|clouds?)\b/i, /^(?![\s\S]*\n[^\n]{0,30}constellations\b)/i, /constellation|light-years|parsec|messier|NGC|local group/i] },
  { en: "Name a space probe or space telescope", ko: "우주 탐사선 또는 우주망원경 이름 대기", lib: { cat: "craft" },
    forms: "* (spacecraft)|* (satellite)|* (rover)|* Space Telescope|* probe|* program|* spacecraft|* mission", not: ["Space probe", "Space telescope", "Spacecraft", "Satellite", "Telescope", "NASA"],
    keywords: [/spacecraft|space probe|space telescope|space observatory|lander|orbiter|\brover\b|artificial satellite|space station|satellites? (launched|orbiting)|flyby/i, /launched|mission|NASA|ESA|JAXA|ISRO|CNSA|Soviet|Roscosmos/i] },
  { en: "Name an asteroid, comet or dwarf planet", ko: "소행성, 혜성 또는 왜행성 이름 대기", lib: { cat: "small" },
    forms: "* (dwarf planet)|* (asteroid)|Comet *|*'s Comet|* (comet)", not: ["Asteroid", "Comet", "Dwarf planet", "Minor planet", "Asteroid belt", "Kuiper belt", "Oort cloud", "Solar System"],
    keywords: [/\b(asteroids?|comets?|dwarf planets?|minor planets?|trans-neptunian|meteoroid)\b/i, /orbit|asteroid belt|kuiper|solar system|perihelion|apollo|near-earth/i, /asteroids?|comets?|dwarf planets?|minor planets?|trojans?|objects?\b/i] },
];
