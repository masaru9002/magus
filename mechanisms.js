// the true facts a case is built around. the code picks one per date (same for everyone) and the case card
// has to use it as the hidden reason underneath the odd thing the reader sees.
// every line is [area, fact]. keep each fact true, checkable and short; add or delete lines freely.
const FACTS = [
  // food and plants
  [
    "food",
    "Bitter cassava has to be soaked, fermented or cooked for a long time, because raw it releases cyanide.",
  ],
  [
    "food",
    "Potatoes that turn green or sprout build up solanine, which tastes bitter and burns the throat, and cooking does not remove much of it.",
  ],
  [
    "food",
    "Cooked rice left out at room temperature can grow bacteria whose toxin survives reheating.",
  ],
  [
    "food",
    "Fish like tuna that sit warm for a while build up histamine, which causes a sudden flush and headache, does not smell bad and is not destroyed by cooking.",
  ],
  [
    "food",
    "Bananas and other fruit give off ethylene gas, so a ripe banana in a bowl makes the fruit around it ripen faster.",
  ],
  [
    "food",
    "Salt and sugar preserve food because they pull water out of microbes, which is why jam and salted fish keep for months.",
  ],
  [
    "food",
    "Yeast dies when the water is hotter than about 55 to 60 degrees Celsius, so dough made with water that is too hot never rises.",
  ],
  [
    "food",
    "Sourdough starters rise fast in warm kitchens and slow almost to a stop in cold ones.",
  ],
  [
    "food",
    "Cold numbs the sense of sweetness, so ice cream tastes much sweeter once it melts.",
  ],
  [
    "food",
    "Cut apples, avocados and potatoes turn brown because an enzyme reacts with air, and lemon juice slows it down.",
  ],
  [
    "food",
    "Coffee beans lose most of their aroma within weeks of roasting, and ground coffee goes stale even faster.",
  ],
  [
    "food",
    "Pickles and kimchi get their sourness from lactic acid bacteria that grow when vegetables are kept under salty brine without air.",
  ],
  [
    "food",
    "Rhubarb stalks are food but the leaves are poisonous because of the oxalic acid in them.",
  ],

  // materials and chemistry
  [
    "materials",
    "Solder made of tin and lead melts at about 183 degrees Celsius, far below the melting point of copper or steel.",
  ],
  [
    "materials",
    "Silver turns black because it reacts with sulfur in the air, and boiled eggs or rubber bands nearby make it tarnish faster.",
  ],
  [
    "materials",
    "Copper and brass turn green with verdigris when damp air and time get to them.",
  ],
  [
    "materials",
    "Iron rusts much faster near the sea because salt in the air helps the reaction along.",
  ],
  [
    "materials",
    "Bleach mixed with ammonia cleaners or with acids gives off toxic gas, which is why labels warn against mixing cleaners.",
  ],
  ["materials", "Quicklime gets very hot when water touches it."],
  [
    "materials",
    "Rags soaked in linseed oil can heat up and catch fire by themselves as the oil dries.",
  ],
  [
    "materials",
    "Dry ice turns straight into carbon dioxide gas, which is heavier than air and pools in low closed spaces.",
  ],
  [
    "materials",
    "Salt water freezes at a lower temperature than fresh water, so salted roads stay wet while plain puddles freeze.",
  ],
  [
    "materials",
    "Vinegar dissolves limescale but it also eats marble and limestone.",
  ],
  [
    "materials",
    "Concrete gets strong through a chemical reaction with water called curing, so concrete that dries out too fast stays weak.",
  ],
  [
    "materials",
    "Wood swells in humid weather, which is why doors and drawers stick in the rainy season.",
  ],
  [
    "materials",
    "Thermal paper receipts fade to blank in heat and sunlight, often within a few years.",
  ],
  [
    "materials",
    "Old lead paint wears into fine dust, and that dust is how most people end up exposed to it.",
  ],
  [
    "materials",
    "Neodymium magnets weaken for good when they get hot, and common grades start losing strength around 80 degrees Celsius.",
  ],
  [
    "materials",
    "Many fountain pen inks run in water while most ballpoint inks do not.",
  ],
  [
    "materials",
    "Paper made with acidic pulp yellows and turns brittle within decades, while acid-free paper lasts far longer.",
  ],
  [
    "materials",
    "Old window glass is not thicker at the bottom because it flowed. That comes from how the sheets were made and fitted.",
  ],
  [
    "materials",
    "Metal feels colder than wood at the same temperature because it pulls heat out of your hand faster.",
  ],

  // machines and the home
  [
    "home",
    "Water hammer is the bang in pipes when a tap or valve shuts suddenly and the moving water slams into it.",
  ],
  [
    "home",
    "Pipes and metal roofs tick and creak as they expand in the sun and shrink at night.",
  ],
  [
    "home",
    "Pendulum clocks run slow in hot weather because the rod gets longer and each swing takes more time.",
  ],
  [
    "home",
    "Guitars, violins and pianos go out of tune when temperature or humidity changes.",
  ],
  [
    "home",
    "Natural gas has no smell of its own, so suppliers add a chemical that smells like rotten eggs.",
  ],
  [
    "home",
    "After a few minutes in a room the nose stops noticing a smell, so the people living with a smell are the last to notice it.",
  ],
  [
    "home",
    "Sound carries farther across water and on cold still mornings because the air bends it back down.",
  ],
  [
    "home",
    "In a round or domed room a whisper can be heard clearly on the far side.",
  ],
  [
    "home",
    "Static electricity builds up in dry air, so winter shocks and clinging clothes are worse in heated rooms.",
  ],
  [
    "home",
    "A smoke alarm with a weak battery tends to chirp in the small hours, when the cold makes the battery sag.",
  ],
  [
    "home",
    "Lithium batteries swell as they age because gas builds up inside, and a swollen phone battery can push its case apart.",
  ],
  [
    "home",
    "A microwave oven can knock out nearby 2.4 GHz Wi-Fi while it runs.",
  ],
  [
    "home",
    "Phone GPS drifts between tall buildings because the signals bounce off the walls.",
  ],
  [
    "home",
    "Ships sit lower in fresh water than in salt water because salt water is denser.",
  ],
  [
    "home",
    "Water in a pipe expands when it freezes and can split the pipe, but the leak only shows after the thaw.",
  ],
  ["home", "A cracked bell sounds dull and flat instead of clear."],
  [
    "home",
    "Heavy rain upstream can flood a town downstream hours or a day later, after the sky there has already cleared.",
  ],

  // animals
  [
    "animals",
    "Swarming honeybees are usually gentle, because they are full of honey and have no hive to defend.",
  ],
  [
    "animals",
    "Honeybees that find food dance in the hive to tell the others which way and how far to fly.",
  ],
  [
    "animals",
    "Birds in cities with bright street lights and constant noise sing earlier and louder than country birds.",
  ],
  [
    "animals",
    "Migrating birds are drawn to bright lit towers on cloudy nights and circle them until they are exhausted.",
  ],
  [
    "animals",
    "Dogs hear sounds far above the range of human hearing, up to roughly 45,000 hertz.",
  ],
  ["animals", "Mosquitoes can breed in a bottle cap of standing water."],
  [
    "animals",
    "Termites eat wood from the inside and leave a thin shell, so infested timber sounds hollow when tapped.",
  ],
  [
    "animals",
    "Rats have front teeth that never stop growing, so they gnaw wood, cables and pipes to wear them down.",
  ],
  [
    "animals",
    "Ants follow chemical trails laid by scouts, and wiping or moving the trail sends them wandering.",
  ],
  [
    "animals",
    "Hens lay fewer eggs when the days get short, which is why some farmers put lights in the coop.",
  ],
  [
    "animals",
    "Homing pigeons can find their way back from hundreds of kilometres away.",
  ],
  [
    "animals",
    "Moths circle lamps most likely because artificial light confuses the way they steer by the moon.",
  ],
  [
    "animals",
    "Some bamboo flowers only once in several decades and then dies, and the sudden seeds make rat numbers explode.",
  ],
  [
    "animals",
    "Salmon return to the stream they were born in by following its smell.",
  ],
  [
    "animals",
    "Cicadas in parts of North America come up in huge numbers together only every 13 or 17 years.",
  ],

  // weather and land
  [
    "nature",
    "Fog forms when air cools to the point where water vapour condenses, which is why river valleys fill with fog in the morning.",
  ],
  [
    "nature",
    "Cold air sinks, so on clear still nights frost forms first in low hollows while the slopes above stay warmer.",
  ],
  ["nature", "Tides arrive about fifty minutes later each day."],
  [
    "nature",
    "At the coast the wind blows in from the sea by day and out from the land at night.",
  ],
  [
    "nature",
    "Hydrangea flowers turn blue in acid soil and pink in alkaline soil.",
  ],
  [
    "nature",
    "Tree roots seek water and can lift paving and crack or block drains.",
  ],
  [
    "nature",
    "Watering dry land too much, year after year, leaves salt in the soil until crops stop growing.",
  ],
  [
    "nature",
    "A compost heap can heat up past 60 degrees Celsius from microbes alone, hot enough to steam in cold weather.",
  ],
  [
    "nature",
    "Damp, warm walls grow black mould that creeps behind wallpaper and furniture before anyone sees it.",
  ],
  [
    "nature",
    "A pump that sputters and spits air usually means the water level in the well has dropped below its intake.",
  ],
  [
    "nature",
    "Thunder arrives about three seconds after the flash for every kilometre of distance.",
  ],
  ["nature", "A dark roof or road melts snow much faster than a pale one."],
  [
    "nature",
    "Sand grains in some dunes make a low booming sound when they slide.",
  ],
  [
    "nature",
    "Many seeds only sprout after a fire, because heat or smoke breaks their dormancy.",
  ],

  // phones, paperwork, language and local customs
  [
    "records",
    "Photos carry hidden metadata like the time, the phone model and often the GPS location.",
  ],
  [
    "records",
    "QR codes can still be read when up to about 30 percent of the pattern is damaged or covered, thanks to built-in error correction.",
  ],
  [
    "records",
    "The last digit of a barcode is a check digit, and a wrong digit makes the scanner reject it.",
  ],
  [
    "records",
    "In some countries a handwritten will is valid only if the person wrote all of it by hand, dated it and signed it.",
  ],
  [
    "records",
    "In some places a person who openly uses land for many years can end up with a legal claim to it.",
  ],
  [
    "records",
    "In some countries a path the public has walked for many years can legally become a public right of way.",
  ],
  [
    "records",
    "A free trial or subscription renews and charges by itself unless it is cancelled before the date.",
  ],
  [
    "records",
    "Online, the name that shows on an email or message can say anything, and the real address behind it is separate.",
  ],
];
const MECHANISMS = FACTS.map(([area, fact]) => ({ area, fact }));
