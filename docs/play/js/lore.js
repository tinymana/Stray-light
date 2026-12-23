// Names and field notes for everything you can document.
const A = ['Ve','Ka','Or','Thal','Is','Mor','Quel','Ny','Bra','Ae','Sor','Ul','Xi','Hes','Dru','Pel','Jor','Ta','Eri','Cal','Oph','Zu','Lum','Fen'];
const B = ['ra','lo','ven','dri','mi','the','sa','nu','ka','ri','bo','la','ze','no','ta','ly'];
const C = ['s','th','n','ra','x','dis','mar','va','on','us','ne','lia','gar','phe','ros','m'];
export const word = r => r.pick(A) + (r.chance(.6) ? r.pick(B) : '') + r.pick(C);
export const planetName = r => word(r) + (r.chance(.3) ? ' ' + r.pick(['II','III','IV','Minor','Prime','Major','V']) : '');
export const cityName = r => r.pick(['Port ','New ','Saint ','','','Upper ','Fort ','']) + word(r) + r.pick(['ville',' City',' Harbor','ton','','burg',' Falls']);

const adj = {
  flora: ['Whispering','Glass','Sleeping','Velvet','Hooked','Lantern','Widow\'s','Hollow','Singing','Ashen','Weeping','Crowned','Tangled','Salt','Moon'],
  fauna: ['Long-necked','Ember-backed','Shy','Marbled','Thunder','Paper','Rust','Dappled','Lesser','Greater','Striped','Blind','Gilded','Drifting','Quiet'],
};
const plant = { conifer:['Pine','Spire','Fir'], broadleaf:['Oak','Canopy','Elm'], palm:['Palm','Frond'], mushroom:['Cap','Shroom','Parasol'], crystal:['Shardbloom','Prism','Facet'],
  spire:['Needle','Pillar'], rock:['Boulder','Stone'], fern:['Fern','Plume'], bulb:['Lamp','Bulb','Bell'], tentacle:['Grasper','Curl','Feeler'], coral:['Coral','Antler'], kelp:['Kelp','Ribbon'],
  cactus:['Barrel','Cactus'], dead:['Snag','Husk'], fan:['Fan','Lace'], tube:['Pipe','Chimney'], flower:['Blossom','Star','Poppy'] };
const beast = { grazer:['Grazer','Ox','Elk'], strider:['Strider','Stilt','Giraffid'], crab:['Scuttler','Crab','Plateback'], bird:['Gull','Kite','Swift'], ray:['Skyray','Manta','Glider'], jelly:['Jelly','Bell','Drifter'],
  fish:['Minnow','Darter','Shoalfin'], whale:['Whale','Titan','Songfish'], serpent:['Leviathan','Eel','Wyrm'], dragon:['Dragon','Drake','Wyvern'] };
export const floraName = (r, k) => k === 'rock' ? r.pick(['Basal','Pitted','Banded','Frost','Iron','Pumice']) + ' ' + r.pick(['boulder','erratic','outcrop']) : k === 'crystal' ? r.pick(['Violet','Resonant','Cold','Humming','Dawn']) + ' ' + r.pick(plant.crystal).toLowerCase() : r.pick(adj.flora) + ' ' + r.pick(plant[k] || ['Weed']).toLowerCase();
export const faunaName = (r, k) => r.pick(adj.fauna) + ' ' + r.pick(beast[k] || ['Beast']).toLowerCase();

const N = {
  conifer: ['Sheds its needles upward. They drift for days before landing.','Each ring in the trunk records a storm.'],
  broadleaf: ['The leaves turn to follow bright objects. Right now they are following you.','Hosts an entire weather system under its canopy.'],
  palm: ['Bends flat in high wind and stands back up without complaint.','The fronds hum slightly out of tune with each other.'],
  mushroom: ['One organism. Every cap you can see is the same individual.','Glows brighter when something nearby is lonely, or possibly just warm.'],
  crystal: ['Grows one facet every century. This one is older than most languages.','Rings at a pitch you can feel but not hear.'],
  spire: ['Wind-carved over millions of years into something that looks deliberate.'],
  rock: ['Formed under heat, cooled in silence. A fine rock.','Contains tiny bubbles of an atmosphere that no longer exists.','Has not moved in four million years. You are the most exciting thing to happen to it.'],
  fern: ['Folds shut when a shadow crosses it. Your light has the opposite effect.','Older than flowers, and slightly smug about it.'],
  bulb: ['Stores daylight and releases it slowly through the night.','The glow attracts insects. It does not eat them. It simply enjoys company.'],
  tentacle: ['Reaches for movement. Harmless, but overly familiar.','Not technically a plant. Not technically anything else.'],
  coral: ['Built by millions of animals that never meet the architect.','Changes color with the tide.'],
  kelp: ['Climbs a hundred meters toward a sun it can barely sense.','Moves with a current that no longer flows here.'],
  cactus: ['Holds enough water for one very bad year.'], dead: ['Died standing. Still sheltering something.'],
  fan: ['Filters its meals from passing water with impossible patience.'], tube: ['Exhales warm gas every few hours, like a sleeping dog.'], flower: ['Opens for eleven minutes a day. Good timing.'],
  grazer: ['Travels in family groups and argues over seating.','Leaves perfectly geometric grazing patterns. Nobody knows why.'],
  strider: ['Sleeps standing, one leg at a time.','Its heart is the size of a small car.'],
  crab: ['Carries its home, its lunch and a surprising number of opinions.','Walks sideways around obstacles, including philosophical ones.'],
  bird: ['Mates for life and gossips for longer.','Navigates by magnetic field. You are ruining its afternoon.'],
  ray: ['Has never once touched the ground.','Feeds on airborne spores and rides thermals for weeks.'],
  jelly: ['No brain, no bones, no worries.','Its light pulses once for every one of yours.'],
  fish: ['The school thinks faster than any of its members.','Turns as one, as though it had rehearsed.'],
  whale: ['Its song was still echoing when you arrived. It may be centuries old.','Carries a small forest on its back.'],
  serpent: ['It noticed you long before you noticed it.','No complete specimen has ever been recorded. Only parts of a very long whole.'],
  dragon: ['Internal temperature exceeds your instruments. So does its temper.','Hoards reflective objects. You are a reflective object.'],
  cave: ['A shaft with warm air rising from it. Barren worlds should not breathe.','The surface is a lid. Something below has been kept.'],
  hidden: ['An entire living world, sealed under dead stone, with its own small sun. Nothing on the surface even hinted at it.'],
  city: ['Millions of lives, each convinced it is the main one. They are lovely. Do not let them see you.'],
  ruins: ['The streets still remember rush hour. Nothing else does.','Every clock stopped at the same minute. The trees did not.'],
  arch: ['A doorway with nothing on either side. Someone needed it very badly.','The keystone is missing, and it stands anyway.'],
  falls: ['The river has been falling here for nine million years and has not finished yet.'],
  airbase: ['They have been chasing lights like you for decades. One of the hangars is glowing.'],
  monolith: ['Made by no one on record. The inscriptions rearrange when you look away.','It points at a star that burned out long ago.'],
  wreck: ['A survey vessel. The last log reads: "It is beautiful here."','Hull torn from the inside. The escape pods are all gone. Good.'],
  bones: ['Whatever this was, it was larger than the hill it died on.'],
  skyisle: ['Held aloft by lodestone in its roots. Grass grows here that has never known the ground.'],
  nest: ['Warm. Recently used. The shells are thick enough to stop artillery.'],
  keep: ['A stronghold built by people who learned to live beneath dragons, and then didn\'t.'],
  vents: ['The ground exhales acid in a steady rhythm, like something asleep.'],
  temple: ['The staircases lead up to a surface that rose above them ten thousand years ago.'],
  smoker: ['Life without sunlight, fed by heat from the core. It never needed anyone\'s permission.'],
  fortress: ['Both sides built this. Neither remembers who built it first.'],
  mothership: ['It has been hovering here for six hundred years. It is not waiting for anyone. It lives here.'],
  hivespire: ['Transmits a single tone, answered from every horizon.'],
  henge: ['Ice does not form in circles. Someone was keeping time.'],
  elder: ['Every root on this world leads here. The forest is one thought, and this is where it happens.'],
  jet: ['Fast, loud, and flown by someone who will never be believed.'], heli: ['Searches in a tidy grid. You are not a tidy light.'],
  drone: ['Follows orders from a command centre that fell years ago.'], tank: ['Forty tonnes of certainty.'], turret: ['It fires at anything bright. Nothing personal.'],
  ufo: ['Moves like you do. You wonder whether you are related.'], car: ['Four wheels, two travellers, one ongoing disagreement about directions.'], person: ['They stopped, looked up, and for one moment forgot everything else.'],
  relic: ['Another light left this here, for whoever came after.'],
};
export const note = (r, k) => r.pick(N[k] || ['Catalogued. Meaning unclear.']);
export const headlines = [
  c => `${c} residents report "polite glowing ball" over downtown`,
  c => `Weather balloon again, says ${c} official who looked very tired`,
  c => `"It was watching us," claims ${c} man. "Kindly," he adds`,
  c => `Traffic slows in ${c} as drivers stop to film light in sky`,
  c => `${c} dog refuses to stop barking at sky, vindicated`,
  c => `Experts divided over ${c} orb; orb unavailable for comment`,
];
export const TYPE_INFO = {
  barren: { label: 'Barren world', line: 'Dead stone and no air. But warm breath rises from the shafts.', tip: 'Look for cave shafts. The living part of this world is underneath.' },
  eden: { label: 'Living world', line: 'Forests, herds and old, slow trees.', tip: 'Nothing here wants to hurt you. Document everything.' },
  terran: { label: 'Inhabited world', line: 'Intelligent life. Cities, roads, cameras, and an air force.', tip: 'Watch your Exposure. Slow down near cities, and go at night if you can.' },
  ocean: { label: 'Ocean world', line: 'No land at all. The deep is where everything lives.', tip: 'Dive. Watch your crush depth until your shell is stronger.' },
  draconic: { label: 'Dragon world', line: 'Knife-edge peaks, floating isles, and wings overhead.', tip: 'Dragons chase bright, fast things. Climb, dive or outrun them.' },
  corrosive: { label: 'Corrosive world', line: 'The air itself eats metal and light.', tip: 'Your hull dissolves out here. Caves are safe. Move quickly.' },
  war: { label: 'War world', line: 'The people are gone. The machines never got the message.', tip: 'Everything here shoots. Stay low between ridges and keep moving.' },
  hive: { label: 'Hive world', line: 'Saucers patrol a violet dusk around something enormous.', tip: 'The saucers are quick but short-sighted. The mothership holds a relic.' },
  frozen: { label: 'Frozen world', line: 'Seas stopped mid-wave under a green aurora.', tip: 'Cold and quiet. Relics sleep in the ice caves.' },
};
