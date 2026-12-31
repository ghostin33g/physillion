/* PHYSILLION QUESTIONS - edit by hand, add as many as you like.
   en       : question shown in English
   ko       : question shown in Korean
   lib      : optional, where library.js finds examples for this question
   common   : optional, answers too obvious to be rare (Wikipedia page titles). They always get the lowest points
   tiers    : optional, needs short: fixed points for each symbol
   keywords : what the player's Wikipedia page must contain. ALL keywords must be found.
              The text searched = page title + short description + intro paragraph + visible categories.
                "a|b|c"  -> a string: matches if ANY of a, b, c appears (case-insensitive, partial words ok)
                /regex/i -> a regular expression (do not use the g flag) */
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
window.PHYSILLION_QUESTIONS = [
  { en: "Name a physicist born before 17th century", ko: "17세기 이전에 태어난 물리학자 이름 대기", lib: { born: [-3000, 1600] },
    keywords: ["physicist|natural philosopher",/\b(?:1[0-5]\d\ds?|1600|\d{1,3}s?) births\b|\b(?:1st|2nd|3rd|[4-9]th|1[0-6]th)-century births\b|\bBC births\b/i] },   // "1879 births" category
   { en: "Name a physicist born in the 17th century", ko: "17세기에 태어난 물리학자 이름 대기", lib: { born: [1601, 1700] },
    keywords: ["physicist|natural philosopher", /\b(160[1-9]|16[1-9]\d|1700) births\b/i] }, 
  { en: "Name a physicist born in the 18th century", ko: "18세기에 태어난 물리학자 이름 대기", lib: { born: [1701, 1800] },
    keywords: ["physicist|natural philosopher", /\b(170[1-9]|17[1-9]\d|1800) births\b/i] }, 
  { en: "Name a physicist born in the 19th century", ko: "19세기에 태어난 물리학자 이름 대기", lib: { born: [1801, 1900] },
    keywords: ["physicist", /\b(180[1-9]|18[1-9]\d|1900) births\b/i] },   // "1879 births" category
  { en: "Name a physicist born in the 20th century", ko: "20세기에 태어난 물리학자 이름 대기", lib: { born: [1901, 2000] },
    keywords: ["physicist", /\b(190[1-9]|19[1-9]\d|2000) births\b/i] },   // "1879 births" category
  { en: "Name a physics equation", ko: "물리학 방정식 하나 대기", lib: { cat: "eq" },
    keywords: ["equation|formula|law|equivalence", "physic|mechanic|relativ|electromagnet|thermodynam|quantum|gravit"] },
   { en: "Name a physics theory", ko: "물리학 이론 하나 대기", lib: { cat: "thr" },
    keywords: ["equation|formula|law|equivalence|theory", "physic|mechanic|relativ|electromagnet|thermodynam|quantum|gravit"] },
  { en: "Name a function used in Physics", ko: "물리학에서 쓰이는 함수 이름 대기", lib: { cat: "fn" },
    keywords: ["function|polynomial|operator|distribution", "physic|quantum|mechanic|wave|oscillat|differential equation"] },
  { en: "Name a stellar object", ko: "천체 이름 대기", lib: { cat: "star" },
    keywords: [/\b(planet|star|moon|comet|nebula|galaxy|black hole|asteroid|supernova|pulsar|quasar|satellite)\b/i,
               "astronom|solar system|space|cosmos|universe|galaxy|constellation|astrophys"] },
  { en: "Name a fundamental constant of physics", ko: "물리학에 쓰이는 기본 상수 이름 대기", lib: { cat: "const" },
    keywords: ["constant", "physic|fundamental|universal"] },
  { en: "Name a physics laboratory", ko: "물리학 연구소 이름 대기", lib: { cat: "lab" },
    keywords: ["laborator|institute|observatory|accelerator|research centre|research center|facility",
               "physic|particle|nuclear|accelerat|gravitational|quantum"] },
  { en: "Name a physics experiment", ko: "물리학 실험 이름 대기", lib: { cat: "exp" },
    keywords: ["experiment|pendulum|prism|chamber|radiation|effect|scattering|interferomet|diffraction|apparatus",
               "physic|optic|light|particle|quantum|radiation|gravit|mechanic"] },
   { en: "Name a subfield of physics", ko: "물리학의 하위분야 이 대기", lib: { cat: "field" },
    keywords: ["study|dynamics|mechanics",
               "physic|quantum|thermodynam|entropy|relativ|astrophys|stellar|star"] },
  { en: "Name an Inequality or limit in Physics", ko: "물리학 부등식 또는 한계 이름 대기", lib: { cat: "lim" },
    keywords: ["inequalit|bound|limit|uncertainty|principle|theorem",
               "physic|quantum|thermodynam|entropy|relativ|astrophys|stellar|star"] },
  { en: "Name a historical physics theory / hypothesis that has been refuted", ko: "지금은 반박된 물리학 가설 하나 대기", lib: { cat: "dead" },
    keywords: [/superseded|obsolete|discredited|disproved|refuted|abandoned|falsified|rejected|outdated|debunked/i,
           "theory|hypothesis|model|ether|aether|principle",
           "physic|heat|light|motion|gravit|astronom|cosmolog|mechanic|electr|atom|matter"] },
  { en: "Name a 'space' used in physics", ko: "물리학에 쓰이는 '공간' 이름 대기", lib: { list: "Phase space|Hilbert space|Minkowski space|Momentum space|Configuration space|Fock space|Euclidean space|Spacetime|Anti-de Sitter space|De Sitter space|Position and momentum spaces|Outer space" },
    keywords: [/\bspaces?\b/i,
           "physic|quantum|mechanic|relativ|dynamical|thermodynam|field theory"] },
   { en: "Name a force used in physics", ko: "물리학에 쓰이는 힘 이름 대기", lib: { cat: "force" },
    keywords: [/\bforces?\b/i,
           "physic|mechanic|newton|motion|interaction|acceleration|particle"] },
   { en: "Name a method used in physics", ko: "물리학에 쓰이는 방법 이름 대기", lib: { cat: "method" },
    keywords: ["method|technique|approximation|algorithm|simulation|perturbation",
           "physic|quantum|mechanic|numerical|computational|differential equation"] },
   { en: "Name a unit used in physics", ko: "물리학에 쓰이는 단위 이름 대기", lib: { cat: "unit" },
    keywords: [/\bunits?\b/i,
           /\bSI\b|international system|measur|physic|energy|force|length|mass|pressure|charge|distance|temperature|magnetic/i] },
  { en: "Name an experimental tool used in physics", ko: "물리학에 쓰이는 도구 이름 대기", lib: { cat: "inst" },
    keywords: ["instrument|device|detector|apparatus|spectrometer|meter|counter|interferometer|accelerator|chamber|oscilloscope|microscope|telescope|laser|sensor|equipment",
           "physic|measur|experiment|particle|laborator|radiation|light|electric"] },
  { en: "Name an unsolved theory or hypothesis in physics", ko: "물리학에서 아직 검증되지 않은 이론이나 가설 대기", lib: { cat: "open" },
    keywords: [/unsolved problems in physics|beyond the standard model|hypothetical|speculative|conjectur|unverified|undetected|yet to be|not (yet|been) (observed|detected|confirmed|proven)/i,
           "physic|quantum|cosmolog|particle|gravit|relativ|universe"] },
  { en: "Name a variable in physics usually denoted with 'alpha'", ko: "물리학에서 알파로 보통 표기되는 변수 대기", lib: { list: "Fine-structure constant|Angular acceleration|Alpha particle|Polarizability|Thermal diffusivity|Attenuation coefficient|Right ascension|Angle of attack" },
    keywords: [/\u03b1|\u{1D6FC}|\balpha\b|\\alpha/iu,
           "physic|acceleration|constant|coefficient|angle|angular|particle|thermal|optic|astronom|polari|electr"] },
  { en: "Name a variable in physics usually denoted with 'a'", ko: "물리학에서 'a'로 보통 표기되는 변수 대기", lib: { list: "Acceleration|Semi-major and semi-minor axes|Scale factor (cosmology)|Lattice constant|Bohr radius" },
    keywords: [/(denoted|symbol|represented|written|labell?ed|usually|commonly)[^.;]{0,60}[\s"“'‘(]a[\s"”'’),.;]|\b(acceleration|semi-major axis|scale factor|lattice (constant|parameter)|bohr radius)\b/i,
           "physic|acceleration|axis|scale|constant|radius|orbit|cosmolog|distance|length|crystal"] },

  /* ---------- added in v1.2 ---------- */
  // physicists
  { en: "Name a winner of the Nobel Prize in Physics", ko: "노벨 물리학상 수상자 이름 대기", lib: { flag: "n" },
    keywords: [/Nobel laureates in Physics/i] },
  { en: "Name a woman physicist", ko: "여성 물리학자 이름 대기", lib: { flag: "w" },
    keywords: ["physicist", /\bwom[ae]n\b|\bfemale\b/i, /\bbirths\b|living people/i] },
  { en: "Name a German physicist", ko: "독일 물리학자 이름 대기", lib: { land: "de" },
    keywords: [/\bGerman\b[^.\n]{0,60}(physicist|physics)/i, /\bbirths\b|living people/i] },
  { en: "Name a French physicist", ko: "프랑스 물리학자 이름 대기", lib: { land: "fr" },
    keywords: [/\bFrench\b[^.\n]{0,60}(physicist|physics)/i, /\bbirths\b|living people/i] },
  { en: "Name a British physicist", ko: "영국 물리학자 이름 대기", lib: { land: "gb" },
    keywords: [/\b(British|English|Scottish|Welsh)\b[^.\n]{0,60}(physicist|physics)/i, /\bbirths\b|living people/i] },
  { en: "Name an American physicist", ko: "미국 물리학자 이름 대기", lib: { land: "us" },
    keywords: [/\bAmerican\b[^.\n]{0,60}(physicist|physics)/i, /\bbirths\b|living people/i] },
  { en: "Name an Italian physicist", ko: "이탈리아 물리학자 이름 대기", lib: { land: "it" },
    keywords: [/\bItalian\b[^.\n]{0,60}(physicist|physics)/i, /\bbirths\b|living people/i] },
  { en: "Name a physicist from Asia", ko: "아시아 출신 물리학자 이름 대기", lib: { land: "jp in cn" },
    keywords: [/\b(Japanese|Indian|Chinese|Taiwanese|Korean|Pakistani|Bangladeshi|Vietnamese|Iranian|Israeli|Turkish|Singaporean|Indonesian|Filipino|Sri Lankan)\b[^.\n]{0,60}(physicist|physics)/i, /\bbirths\b|living people/i] },
  { en: "Name a Russian or Soviet physicist", ko: "러시아 또는 소련 물리학자 이름 대기", lib: { land: "ru" },
    keywords: [/\b(Russian|Soviet)\b[^.\n]{0,60}(physicist|physics)/i, /\bbirths\b|living people/i] },
  { en: "Name an astronomer or astrophysicist", ko: "천문학자 또는 천체물리학자 이름 대기", lib: { desc: "astronomer|astrophysicist|cosmologist" },
    keywords: ["astronomer|astrophysicist|cosmologist", /\bbirths\b|living people/i] },

  // particles and matter
  { en: "Name a particle", ko: "입자 이름 대기", lib: { cat: "part" },
    keywords: [/\b(particles?|quasiparticles?|bosons?|fermions?|leptons?|quarks?|hadrons?|mesons?|baryons?)\b/i,
               /elementary particle|subatomic|quasiparticle|composite particle|hypothetical (elementary |particle)|standard model|\b(bosons|fermions|leptons|quarks|hadrons|mesons|baryons|nucleons|quasiparticles)\b/i] },
  { en: "Name a chemical element (or its symbol)", ko: "화학 원소 이름 또는 기호 대기", short: ELEMENTS, tiers: ELEMENT_TIERS, lib: { cat: "elem" },
    keywords: [/\bis (a|the) [^.\n]{0,30}chemical element|(^|\n)chemical elements\b/i, "atomic number"] },
  { en: "Name a state or phase of matter", ko: "물질의 상태 이름 대기", common: ["Solid", "Liquid", "Gas"], lib: { cat: "state" },
    keywords: [/states? of matter|phases? of matter|condensed matter|phases of|exotic matter/i, "matter|material|liquid|solid|gas"] },

  // laws and ideas
  { en: "Name a law of physics", ko: "물리 법칙 이름 대기", lib: { cat: "law" },
    keywords: [/\blaws?\b/i, "physic|mechanic|thermodynam|electr|magnet|optic|gravit|motion|gas|radiation|fluid"] },
  { en: "Name an 'effect' in physics", ko: "물리학의 '효과' 이름 대기", lib: { name: "effect$" },
    keywords: [/\beffects?\b/i, "physic|quantum|light|wave|electr|magnet|optic|relativ|fluid|thermo"] },
  { en: "Name a quantum phenomenon", ko: "양자 현상 이름 대기", lib: { cat: "qm" },
    keywords: ["quantum", /phenomen|effect|entangle|tunnel|superposition|decoheren|fluctuat|uncertainty|condensate|superconduct|superfluid|teleport|principle/i] },
  { en: "Name an optical phenomenon", ko: "광학 현상 이름 대기", lib: { cat: "phen" },
    keywords: [/\b(light|optic\w*|waves?|luminescence|radiation)\b/i, /optical phenomen|phenomen|effect|scattering|refract|reflect|diffract|interferen|luminescence|polari[sz]/i] },
  { en: "Name a paradox or thought experiment in physics", ko: "물리학의 역설 또는 사고 실험 이름 대기", lib: { cat: "para" },
    keywords: [/paradox|thought experiment/i, "physic|quantum|relativ|thermodynam|mechanic|cosmolog|entropy|motion"] },
  { en: "Name something conserved or symmetric in physics", ko: "물리학의 보존량 또는 대칭 이름 대기", lib: { list: "Energy|Momentum|Angular momentum|Electric charge|Baryon number|Lepton number|Parity (physics)|CPT symmetry|Supersymmetry|T-symmetry|Isospin|Strangeness" },
    keywords: [/conserv|symmetr|invarian/i, "physic|quantum|mechanic|particle|relativ"] },
  { en: "Name a dimensionless number used in physics", ko: "물리학에 쓰이는 무차원 수 이름 대기", lib: { list: "Reynolds number|Mach number|Fine-structure constant|Prandtl number|Froude number|Nusselt number|Rayleigh number|Strouhal number|Weber number|Péclet number" },
    keywords: [/dimensionless/i, "physic|fluid|flow|quantum|mechanic|heat|constant|speed"] },
  { en: "Name a unit named after a scientist", ko: "과학자의 이름을 딴 단위 이름 대기", lib: { list: "Newton (unit)|Joule|Watt|Pascal (unit)|Hertz|Volt|Ohm|Farad|Henry (unit)|Tesla (unit)|Weber (unit)|Coulomb|Siemens (unit)|Becquerel|Gray (unit)|Sievert|Kelvin|Ampere|Gauss (unit)|Oersted|Curie (unit)|Angstrom" },
    keywords: [/\bunits?\b/i, /named (after|for|in hono(u)?r)|in hono(u)?r of|eponym|units? .{0,40}named|William Thomson/i] },

  // machines, books and space
  { en: "Name a particle accelerator or nuclear reactor", ko: "입자 가속기 또는 원자로 이름 대기", lib: { list: "Large Hadron Collider|Tevatron|Relativistic Heavy Ion Collider|Super Proton Synchrotron|Cyclotron|Synchrotron|Betatron|Chicago Pile-1|Tokamak|ITER|Joint European Torus|Wendelstein 7-X" },
    keywords: [/accelerator|collider|cyclotron|synchrotron|storage ring|reactor|tokamak|stellarator/i, "physic|particle|nuclear|fusion|beam"] },
  { en: "Name a physics book or paper", ko: "물리학 책 또는 논문 이름 대기", lib: { cat: "book" },
    keywords: [/\b(books?|papers?|textbooks?|treatise|journal|lectures)\b/i, "physic|quantum|relativ|cosmolog|mechanic|astronom|optic|universe", /\b\d{3,4}s? (\S+ )?(non-fiction |science )?(books|papers|works|documents|in science)|physics (books|textbooks|papers|journals)|science books|astronomy books|physics journal|treatise|works by/i] },
  { en: "Name a moon in the Solar System", ko: "태양계의 위성 이름 대기", lib: { cat: "moon" },
    keywords: [/\bmoons? of\b|\bmoons\b|natural satellite/i, /\bmoons? of (Mars|Jupiter|Saturn|Uranus|Neptune|Pluto|Eris|Haumea|Earth)|natural satellite|Earth'?s only/i] },
  { en: "Name a constellation", ko: "별자리 이름 대기", lib: { cat: "cons" },
    keywords: [/(^|\n)[^\n]{0,30}constellations\b/i] },
  { en: "Name a galaxy, nebula or star cluster", ko: "은하, 성운 또는 성단 이름 대기", lib: { cat: "deep" },
    keywords: [/\b(galax(y|ies)|nebulae?|star clusters?|globular clusters?|open clusters?|supernova remnants?)\b/i, /^(?![\s\S]*\n[^\n]{0,30}constellations\b)/i, /constellation|light-years|parsec|messier|NGC|local group/i] },
  { en: "Name a space probe or space telescope", ko: "우주 탐사선 또는 우주망원경 이름 대기", lib: { cat: "craft" },
    keywords: [/spacecraft|space probe|space telescope|space observatory|lander|orbiter|\brover\b|artificial satellite/i, /launched|mission|NASA|ESA|JAXA|ISRO|CNSA|Soviet|Roscosmos/i] },
  { en: "Name an asteroid, comet or dwarf planet", ko: "소행성, 혜성 또는 왜행성 이름 대기", lib: { list: "Halley's Comet|Ceres (dwarf planet)|Pluto|Eris (dwarf planet)|Haumea|Makemake|4 Vesta|2 Pallas|99942 Apophis|101955 Bennu|162173 Ryugu|433 Eros|Comet Hale–Bopp|Sedna (dwarf planet)|Quaoar" },
    keywords: [/\b(asteroids?|comets?|dwarf planets?|minor planet|trans-neptunian)\b/i, /orbit|asteroid belt|kuiper|solar system|perihelion/i] },
];
