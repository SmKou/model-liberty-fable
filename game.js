/* Cotton and Tide — four lives in the Supe Valley, c. 2600 BCE.
   A small historical-fiction simulation. Plain JavaScript, no dependencies. */
(function () {
'use strict';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const chance = p => Math.random() < p;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const YEARS = 5;

let S = null; // the current life

/* ---------- the turning year ---------- */

const SEASONS = [
  { name: 'Time of High Water', blurb: 'Rain in the far mountains swells the river. The valley floor is hot and the canals run full.' },
  { name: 'Time of Sowing', blurb: 'The water draws back and leaves dark, wet earth. Digging sticks come out of the rafters.' },
  { name: 'Time of Mist', blurb: 'Grey mist lies on the coast for weeks. The sun is a pale disc, and the dry hills above the valley turn briefly green.' },
  { name: 'Time of Gathering', blurb: 'The fields are heavy. Carriers walk the valley paths in both directions and the plazas fill.' }
];

/* ---------- the four lives ---------- */

const ROLES = {
  fisher: {
    title: 'The Fisher', name: 'Gull-Caller', where: 'On the shore, where the river meets the sea',
    pitch: 'Read the sea, keep the nets whole, and carry dried fish inland for the cotton that nets are made of.',
    intro: [
      `You are Gull-Caller, and you have smelled of fish since the day you were born. Your people live on the windy shore where the river dies in the surf, in a settlement that will one day be called Áspero by people who never knew its name.`,
      `The sea feeds the whole valley: small silver fish beyond counting, dried on racks and carried inland on people's backs. But a net is made of cotton, and cotton grows only where the river can be led onto the land. So the shore needs the fields, and the fields need the shore.`
    ],
    ambition: 'Give fish to the valley feasts four times.',
    ambitionMet: s => (s.flags.offerings || 0) >= 4,
    mouths: 4, food: 8, inv: { nets: 3, cotton: 1 },
    foodLabel: 'Dried fish',
    find: `Four and a half thousand years later, someone brushing dry sand from a refuse heap lifts out a scrap of knotted cotton net, a gourd float still tied to it, and the bones of a great many very small fish.`
  },
  farmer: {
    title: 'The Cotton Grower', name: 'Deep-Root', where: 'In the middle valley, beside the canals',
    pitch: 'Keep the canal sound, choose what to sow, and trade cotton to the shore for fish through good rivers and bad.',
    intro: [
      `You are Deep-Root. Your household works two fields on the valley floor, a morning's walk below the great mounds. Around you the land is desert: bare rock and sand where rain almost never falls. Everything green here is green because someone dug a channel to it.`,
      `You grow squash, beans and sweet potato to eat, and cotton to trade. The shore people will give good dried fish for cotton, because without it they have no nets. How much the river brings each year is decided far away in the mountains, by weather you never see.`
    ],
    ambition: 'Bring in twenty loads of cotton over five years.',
    ambitionMet: s => (s.flags.cottonTotal || 0) >= 20,
    mouths: 4, food: 9, inv: { canal: 3, cotton: 2 },
    foodLabel: 'Food stores',
    find: `Four and a half thousand years later, a sieve of excavated soil gives up cotton seeds, squash rinds and a guava pip, dry as the day they were dropped. The canal you tended is harder to find. Later farmers dug their own along the same line.`
  },
  builder: {
    title: 'The Mound Builder', name: 'Nine-Baskets', where: 'At the great mounds of the upper valley',
    pitch: 'Cut reeds, weave them into carrying bags, fill them with stone, and raise a new terrace before the dedication.',
    intro: [
      `You are Nine-Baskets, named for what you could carry in a day when you were young and showing off. You live beside the great mounds — the place later people will call Caral — and your work is to make them greater.`,
      `The method is old and clever. You cut reeds, knot them into open-mesh bags, fill each bag with river stones, carry it up, and set it in place, bag and all. Bag by bag a terrace rises. The temple's stores feed the builders, more or less. A new terrace has been promised, to be dedicated five years from now.`
    ],
    ambition: 'Set forty-eight measures of the new terrace with your own hands.',
    ambitionMet: s => (s.inv.built || 0) >= 48,
    mouths: 3, food: 6, inv: { reeds: 2, bags: 0, built: 0 },
    foodLabel: 'Food stores',
    find: `Four and a half thousand years later, an archaeologist cuts into the mound and finds your bags still in place, reed mesh still holding its stones. Because reeds live a single season, their age can be measured. It is how anyone knows how old the mound is.`
  },
  keeper: {
    title: 'The Keeper of Cords', name: 'Counts-the-Cords', where: 'In the temple storerooms, at the centre of things',
    pitch: 'Manage the temple stores and the mood of the valley. Feed the builders, hold the feasts, and watch the sea.',
    intro: [
      `You are Counts-the-Cords. You keep the temple's stores, and you keep the knotted cords that remember them: so many loads of fish, so much cotton, so many days of labour owed and given.`,
      `You command no warriors, because there are none. People come to the mounds because the feasts are good, the flutes are sweet, and the stores are shared fairly in lean years. If they stop believing that, they will simply walk away to another settlement. Everything you do rests on their goodwill.`
    ],
    ambition: 'Raise the terrace past sixty measures and end with the valley in harmony (50 or more).',
    ambitionMet: s => s.mound >= 60 && s.harmony >= 50,
    mouths: 4, food: 14, inv: { cotton: 6 },
    foodLabel: 'Temple stores',
    find: `Four and a half thousand years later, on a stairway buried under later building, someone finds a bundle of cotton cords wound around small sticks, knotted in a pattern nobody alive can read.`
  }
};

const LABELS = { food: 'stores', health: 'vigour', standing: 'esteem', harmony: 'harmony', mound: 'terrace',
  nets: 'nets', cotton: 'cotton', canal: 'canal', reeds: 'reeds', bags: 'bags', built: 'your work' };
const INV_NAMES = { nets: 'Nets', cotton: 'Cotton', canal: 'Canal', reeds: 'Reeds', bags: 'Shicra bags', built: 'Set by you' };

function add(k, n) {
  if (k === 'food') S.food = clamp(S.food + n, 0, 40);
  else if (k === 'health') S.health = clamp(S.health + n, 0, 10);
  else if (k === 'standing') S.standing = clamp(S.standing + n, 0, 20);
  else if (k === 'harmony') S.harmony = clamp(S.harmony + n, 0, 100);
  else if (k === 'mound') S.mound = clamp(S.mound + n, 0, 100);
  else S.inv[k] = clamp((S.inv[k] || 0) + n, 0, (k === 'nets' || k === 'canal') ? 5 : 99);
}
function snap() { return Object.assign({ food: S.food, health: S.health, standing: S.standing, harmony: S.harmony, mound: S.mound }, S.inv); }
function diff(before) {
  const now = snap(), out = [];
  for (const k in now) {
    const d = now[k] - (before[k] || 0);
    if (d) out.push(`<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${Math.abs(d)} ${LABELS[k] || k}</span>`);
  }
  return out.length ? `<span class="delta">${out.join(' ')}</span>` : '';
}
function tracked(fn) { const b = snap(); const text = fn(S); return text + ' ' + diff(b); }

const riverWord = r => r === 'low' ? 'thin and low' : r === 'high' ? 'in heavy flood' : 'full and steady';
function forecast() {
  if (S.year >= YEARS) return 'What lies beyond this year, the signs do not say.';
  if (S.ninoYear === S.year + 1) return 'The signs for the coming year are bad: a warm sea, rain on the desert, and a river in ruinous flood.';
  return `The signs say next year's river will run ${riverWord(S.rivers[S.year])}.`;
}
const tradeRate = () => S.sea > 70 ? 3 : S.sea > 40 ? 2 : 1;

/* ---------- labours ---------- */

const rest = { id: 'rest', name: 'Rest and mend yourself', desc: 'Sleep, eat slowly, sit in the shade. Restores vigour.',
  run: () => { add('health', 2); return 'You let the days go by. Your body thanks you for it.'; } };

const ACTIONS = {
  fisher: [
    { id: 'cast', name: 'Cast the nets', desc: 'The catch depends on the sea and on how sound your nets are. Wears the nets.',
      can: s => s.inv.nets >= 1 ? '' : 'Your nets are rags. Mend them first.',
      run: s => {
        const c = Math.round((3 + s.inv.nets * 1.6) * s.sea / 100 * (0.8 + Math.random() * 0.4));
        add('food', c); add('nets', -1);
        return c >= 6 ? 'The nets come in so heavy that it takes four of you to drag them up the sand. The drying racks are full for days.'
          : c >= 3 ? 'A fair catch. Enough to eat and some to dry.'
          : c >= 1 ? 'You haul for days and bring in a few thin baskets.' : 'The nets come up empty, again and again.';
      } },
    { id: 'shell', name: 'Gather shellfish on the rocks', desc: 'Mussels and clams at low tide. A small, sure return.',
      run: s => { add('food', s.nino ? rnd(1, 2) : rnd(2, 3)); return 'You work the rocks at low tide with a stone blade and a basket, and come home with wet feet and something for the pot.'; } },
    { id: 'mend', name: 'Mend and knot the nets', desc: 'Uses 1 cotton. Makes the nets much sounder.',
      can: s => s.inv.cotton < 1 ? 'You have no cotton to twist into cord.' : s.inv.nets >= 5 ? 'The nets are as sound as nets can be.' : '',
      run: () => { add('cotton', -1); add('nets', 2); return 'You sit with the others in the lee of a wall, twisting cotton into cord and knotting the torn places closed. It is slow work, and good for talk.'; } },
    { id: 'trade', name: 'Carry dried fish up the valley', desc: 'Give 5 fish for cotton. Inland fruit and roots do you good.',
      can: s => s.food >= 5 ? '' : 'You have too little dried fish to be worth the walk.',
      run: s => {
        add('food', -5); add('cotton', (s.season === 3 ? 3 : 2) + (s.flags.partner ? 1 : 0)); add('health', 1);
        return `You walk inland with a load of dried fish on your back, the river on one side and bare desert on the other. ${s.flags.partner ? 'Your partner has cotton set aside for you.' : 'The growers bargain cheerfully.'} They feed you sweet potato and guava before you turn for home.`;
      } },
    { id: 'offer', name: 'Give fish to the valley feast', desc: 'Give 4 fish. Earns esteem and feeds the builders at the mounds.',
      can: s => s.food >= 4 ? '' : 'You cannot spare that much.',
      run: s => { add('food', -4); add('standing', 2); add('harmony', 2); add('mound', 1); s.flags.offerings = (s.flags.offerings || 0) + 1;
        return 'Your baskets go up the valley with the others. You are told that your fish were eaten in the round plaza to the sound of flutes, and that your name was spoken.'; } },
    rest
  ],
  farmer: [
    { id: 'canal', name: 'Clear and bank the canal', desc: 'Dig out silt, pack the walls. A sound canal matters most when the river is low.',
      can: s => s.inv.canal >= 5 ? 'The canal is as sound as you can make it.' : '',
      run: () => { add('canal', 2); return 'You stand in the channel up to your knees, lifting out silt with a wooden blade and packing the banks with stones and mud.'; } },
    { id: 'sowc', name: 'Sow a field with cotton', desc: 'Time of Sowing only. Cotton is for trade, not for eating.',
      can: s => s.season !== 1 ? 'This is not the season for sowing.' : s.fields.length >= 2 ? 'Both your fields are sown.' : '',
      run: s => { s.fields.push('cotton'); return 'You walk the wet ground with a digging stick, a hole at each pace, three seeds in each hole. This field is for cotton.'; } },
    { id: 'sowf', name: 'Sow a field with food crops', desc: 'Time of Sowing only. Squash, beans and sweet potato for your own pot.',
      can: s => s.season !== 1 ? 'This is not the season for sowing.' : s.fields.length >= 2 ? 'Both your fields are sown.' : '',
      run: s => { s.fields.push('food'); return 'Squash on the mounds, beans between, sweet potato along the edge where the soil is loose. This field will feed you.'; } },
    { id: 'tend', name: 'Weed and water the fields', desc: 'Time of Mist only. Improves the harvest of everything you sowed.',
      can: s => s.season !== 2 ? 'There is nothing to tend in this season.' : !s.fields.length ? 'You sowed nothing this year.' : s.tend >= 2 ? 'The fields are as well kept as they can be.' : '',
      run: s => { s.tend++; return 'You open and close the little earth gates so that every row drinks, and pull the weeds that drink beside them.'; } },
    { id: 'harvest', name: 'Bring in the harvest', desc: 'Time of Gathering only. Whatever is left standing goes to the birds.',
      can: s => s.season !== 3 ? 'The crops are not ready.' : !s.fields.length ? 'You sowed nothing this year.' : s.harvested ? 'The harvest is already in.' : '',
      run: s => {
        const c = s.inv.canal;
        let w = s.river === 'low' ? (c >= 4 ? 0.8 : c >= 2 ? 0.5 : 0.3) : s.river === 'good' ? (c >= 2 ? 1 : 0.6) : (c >= 2 ? 1.1 : 0.7);
        if (s.ninoHit) w *= 0.6;
        let cot = 0, food = 0;
        s.fields.forEach(f => { if (f === 'cotton') cot += Math.max(1, Math.round(4 * w) + s.tend + (s.flags.brown ? 1 : 0)); else food += Math.max(1, Math.round(7 * w) + 2 * s.tend); });
        if (s.flags.blight && cot) { cot = Math.max(1, cot - 2); s.flags.blight = false; }
        add('cotton', cot); add('food', food); s.harvested = true; s.flags.cottonTotal = (s.flags.cottonTotal || 0) + cot;
        return w >= 1 ? 'A good year. The whole household carries from first light, and the cotton bolls are fat and white.'
          : w >= 0.6 ? 'A middling year. You bring in what the water allowed.' : 'A thin, hard harvest. Too little water reached the roots, and it shows in every basket.';
      } },
    { id: 'trade', name: 'Carry cotton to the shore', desc: 'Trade up to 3 cotton for dried fish. You get more when the sea is rich.',
      can: s => s.inv.cotton >= 1 ? '' : 'You have no cotton to carry.',
      run: s => { const n = Math.min(3, s.inv.cotton), r = tradeRate(); add('cotton', -n); add('food', n * r);
        return r === 3 ? 'The shore is loud with birds and the racks are full. The fishers are generous with a cotton grower, and you walk home bent under dried fish.'
          : r === 2 ? 'The fishers give a fair measure of dried fish for your cotton.' : 'The racks on the shore are nearly bare. The fishers want your cotton badly but have little to give for it.'; } },
    { id: 'lomas', name: 'Forage the mist-meadows', desc: 'When mist or rain greens the dry hills: snails, wild roots, sometimes a deer.',
      can: s => (s.season === 2 || s.nino) ? '' : 'The hills are bare rock in this season.',
      run: s => { add('food', s.nino ? rnd(4, 5) : rnd(2, 4)); return s.nino ? 'The rain that ruins the valley has made the desert hills bloom as no one living has seen. You fill your baskets.' : 'You climb into the fog where the hills have gone green for a few weeks, and come down with snails, roots, and wet hair.'; } },
    { id: 'offer', name: 'Burn cotton at the fire altar', desc: 'Give 2 cotton as an offering. Earns esteem.',
      can: s => s.inv.cotton >= 2 ? '' : 'You have too little cotton to offer.',
      run: s => { add('cotton', -2); add('standing', s.flags.brown ? 2 : 1); add('harmony', 2); return 'In the small round room a fire burns in a pit, fed with air through a channel under the floor. Your cotton goes into it. People watch you give it, and remember.'; } },
    { id: 'labour', name: 'Give labour at the mounds', desc: 'Haul stone for the new terrace. Tiring, but you are fed and well thought of.',
      run: () => { add('mound', 2); add('standing', 1); add('food', 2); add('health', -1); return 'You walk up to the mounds and carry stone with the builders. They feed you fish stew and send you home with a share.'; } },
    rest
  ],
  builder: [
    { id: 'reeds', name: 'Cut reeds in the marsh', desc: 'Raw material for bags. Fewer reeds grow when the river is low.',
      run: s => { add('reeds', s.river === 'low' ? 3 : 4); return 'You wade into the river marsh with a stone blade and come out with bundles of reed on your shoulder and mud to the thigh.'; } },
    { id: 'weave', name: 'Knot reeds into shicra bags', desc: 'Turns up to 4 reeds into 4 open-mesh carrying bags.',
      can: s => s.inv.reeds >= 2 ? '' : 'You need more reeds first.',
      run: s => { const n = Math.min(4, s.inv.reeds); add('reeds', -n); add('bags', n); return 'Twist, loop, knot. Your hands know the mesh so well that you can watch the children while you make it.'; } },
    { id: 'haul', name: 'Fill bags and set them in the terrace', desc: 'Uses up to 3 bags. Each one raises the terrace. Heavy work.',
      can: s => s.inv.bags >= 1 ? '' : 'You have no bags to fill.',
      run: s => { const n = Math.min(3, s.inv.bags); add('bags', -n); add('built', 2 * n); add('mound', 2 * n); const hurt = chance(0.4); if (hurt) add('health', -1);
        return `You fill each bag with river stones, get it onto your back with a strap across your forehead, and climb. The bag is set in place just as it is, stones and all.${hurt ? ' By the end your knees are shaking.' : ''}`; } },
    { id: 'plaster', name: 'Plaster and paint a finished wall', desc: 'Skilled work that people notice. Needs fresh wall that you have built.',
      can: s => s.inv.built >= 8 * ((s.flags.plastered || 0) + 1) ? '' : 'There is no fresh wall of yours ready for plaster.',
      run: s => { s.flags.plastered = (s.flags.plastered || 0) + 1; add('standing', 1); add('mound', 1); return 'You smooth wet clay over the stone face with the flat of your hand, then wash it with yellow. From the valley floor it catches the evening light.'; } },
    { id: 'garden', name: 'Work your garden plot', desc: 'A little food of your own, for when the temple shares run thin.',
      run: s => { add('food', s.nino ? 2 : rnd(3, 4)); return 'You tend your own squash and beans on a strip by the canal.'; } },
    rest
  ],
  keeper: [
    { id: 'shares', name: 'Gather the harvest shares', desc: 'Time of Gathering only, once a year. The valley fills the stores, with some grumbling.',
      can: s => s.season !== 3 ? 'The shares come in at the Time of Gathering.' : s.flags.sharesYear === s.year ? 'This year\'s shares are already knotted into the cords.' : '',
      run: s => { s.flags.sharesYear = s.year; const bad = s.river === 'low' || s.ninoHit; add('food', bad ? 6 : 12); add('cotton', bad ? 6 : 10); add('harmony', -3);
        return bad ? 'The carriers come in with light loads and tight faces. You knot what there is into the cords and do not press for more.' : 'Load after load is set down in the storerooms. Each one becomes a knot on a cord.'; } },
    { id: 'carriers', name: 'Send cotton to the shore for fish', desc: 'Uses 3 cotton. Brings back much more when the sea is rich.',
      can: s => s.inv.cotton >= 3 ? '' : 'The stores hold too little cotton.',
      run: s => { add('cotton', -3); add('food', s.sea > 70 ? 12 : s.sea > 40 ? 8 : 3);
        return s.sea > 70 ? 'The carriers come back up the valley in a long, heavily laden line.' : s.sea > 40 ? 'The carriers return with a fair weight of dried fish.' : 'The carriers return nearly empty. The shore has little to give.'; } },
    { id: 'labour', name: 'Call labour to the terrace', desc: 'Uses 5 stores to feed the builders. Raises the terrace. People tire of being called.',
      can: s => s.food >= 5 ? '' : 'You cannot feed a work gathering from these stores.',
      run: s => { add('food', -5); add('mound', s.harmony >= 40 ? 8 : 4); add('harmony', -2);
        return s.harmony >= 40 ? 'They come from every settlement in the valley, eat well, and carry stone until the terrace is visibly higher.' : 'Fewer come than you called for, and they work without singing.'; } },
    { id: 'feast', name: 'Hold a feast in the round plaza', desc: 'Uses 5 stores. Flutes, dancing, full bellies. Restores harmony.',
      can: s => s.food >= 5 ? '' : 'There is too little in the stores for a feast.',
      run: () => { add('food', -5); add('harmony', 9); add('standing', 1); return 'The sunken plaza fills. Flutes carved from pelican bone answer one another across the circle, and for a night nobody in the valley is hungry or alone.'; } },
    { id: 'altar', name: 'Tend the fire altar', desc: 'Burn 1 cotton as an offering. A small, steadying rite.',
      can: s => s.inv.cotton >= 1 ? '' : 'There is no cotton to burn.',
      run: () => { add('cotton', -1); add('harmony', 4); return 'You feed the small fire in its round room, and the people who see the smoke are reassured that things are being done properly.'; } },
    { id: 'watch', name: 'Watch the sea and the sky', desc: 'Read the signs for the year to come.',
      run: s => { s.flags.watched = true; if (s.flags.watchYear !== s.year) { s.flags.watchYear = s.year; add('standing', 1); }
        return `You talk for days with carriers from the shore and walkers from the mountains, and watch where the sun rises against the standing stone. ${forecast()}`; } },
    { id: 'traders', name: 'Send traders to far lands', desc: 'Uses 5 cotton. They return in two seasons, perhaps with wonders.',
      can: s => s.flags.tradersBack ? 'Your traders are still on the road.' : s.inv.cotton >= 5 ? '' : 'It takes 5 cotton to provision a trading party.',
      run: s => { add('cotton', -5); s.flags.tradersBack = s.turn + 2; return 'A small party sets out with fine cotton cloth on their backs. Some will go north along the coast, some over the mountains toward the forest.'; } },
    rest
  ]
};

/* ---------- events ---------- */

const EVENTS = [
  { id: 'whale', roles: ['fisher', 'farmer', 'builder'], title: 'The stranded whale',
    text: s => s.role === 'fisher' ? 'At dawn there is a shape on the beach the size of a house. A whale has come ashore in the night, and the gulls have already found it.' : 'A runner comes up the valley shouting that a whale lies on the beach. Half your neighbours are already tying up their carrying cloths.',
    choices: [
      { t: 'Go and cut your share', fn: s => { if (s.role === 'fisher') { add('food', 6); return 'You work on it for three days with everyone you know. Nothing is wasted.'; } add('food', 4); add('health', -1); return 'It is a long, hot walk to the shore and a heavier walk back, but you come home with meat and fat.'; } },
      { t: 'Stay with your own work', fn: () => { add('health', 1); return 'You stay. The settlement is quiet for a few days, and you sleep well.'; } }
    ] },
  { id: 'neighbour', title: 'Empty baskets',
    text: s => s.role === 'keeper' ? 'A family from across the river stands at the storeroom door. Their own stores have failed, and they do not quite meet your eye.' : 'A neighbouring family\'s stores have failed. They do not ask outright. They only happen to visit at the hour you are eating.',
    choices: [
      { t: 'Share generously', hint: '3 stores', can: s => s.food >= 3, fn: () => { add('food', -3); add('standing', 2); add('harmony', 3); return 'You fill their baskets. Nobody says much, but this is the kind of thing that gets remembered for a generation.'; } },
      { t: 'Share a little', hint: '1 store', can: s => s.food >= 1, fn: () => { add('food', -1); add('standing', 1); return 'You give what you feel you can. They thank you.'; } },
      { t: 'You have nothing to spare', fn: () => { add('standing', -1); return 'They nod and leave. People notice.'; } }
    ] },
  { id: 'fever', roles: ['fisher', 'farmer', 'builder'], title: 'Fever in the house',
    text: 'The youngest child of your household lies hot and glassy-eyed on the reed mat and will not eat.',
    choices: [
      { t: 'Send for the woman who knows plants', hint: '2 stores', can: s => s.food >= 2, fn: () => { add('food', -2); if (chance(0.8)) return 'She comes with a bundle of leaves and bark, and stays two nights. The fever breaks.'; add('health', -1); return 'She does what she can. The child recovers slowly, and you wear yourself thin with worry.'; } },
      { t: 'Sit up the nights yourself', fn: () => { add('health', -2); return 'You keep the child cool with wet cotton, night after night. The fever breaks at last. You are hollow with tiredness.'; } },
      { t: 'Carry an offering to the fire altar', hint: '1 store', can: s => s.food >= 1, fn: () => { add('food', -1); if (chance(0.5)) { add('standing', 1); return 'When you return the child is sitting up and asking for squash. People say your offering was well received.'; } add('health', -2); return 'The fever runs its long course anyway, and you nurse the child through it on top of the walk.'; } }
    ] },
  { id: 'highland', title: 'Walkers from the mountains',
    text: 'Three strangers come down the valley path with dust to their knees. They carry dried meat, lumps of coloured stone, and news. Their speech is nearly, but not quite, like yours.',
    choices: [
      { t: 'Trade with them', hint: '3 stores', can: s => s.food >= 3, fn: () => { add('food', -3); add('health', 1); add('standing', 1); return 'You come away with dried meat, a little salt, and a green stone bead that everyone wants to hold.'; } },
      { t: 'Feed them and ask for news', hint: '1 store', can: s => s.food >= 1, fn: () => { add('food', -1); add('harmony', 3); return `They eat like people who have walked for days, and they talk. ${forecast()}`; } },
      { t: 'Point them toward the mounds', fn: () => 'They thank you and walk on up the valley.' }
    ] },
  { id: 'pelican', title: 'The pelican\'s wing',
    text: s => s.role === 'fisher' ? 'You find a pelican dead above the tide line, wings whole. The flute-makers at the mounds prize these long hollow bones.' : 'A carrier from the shore offers you the wing bones of a pelican, long and hollow, for almost nothing. The flute-makers at the mounds prize them.',
    choices: [
      { t: 'Send the bones to the flute-makers', fn: () => { add('standing', 1); add('harmony', 2); return 'Some seasons later, at a feast, you hear a new flute among the others and know which one it is.'; } },
      { t: 'Keep them for your own tools', fn: s => { if (s.role === 'fisher') { add('nets', 1); return 'Split and ground down, they make the finest netting needles you have ever owned.'; } add('food', 1); return 'You make needles and awls, and trade a few away for a meal.'; } }
    ] },
  { id: 'water', roles: ['fisher', 'farmer', 'builder'], title: 'A quarrel over water',
    text: 'Two kin groups are shouting at each other across a canal about whose turn it is to open the gate. There is a good deal of noise. Nobody reaches for a weapon, because nobody owns such a thing.',
    choices: [
      { t: 'Propose turns, counted on a knotted cord', fn: () => { if (chance(0.65)) { add('harmony', 5); add('standing', 1); return 'They argue about the cord for a while instead of the water, which is progress. Then they agree.'; } add('standing', -1); return 'Both sides tell you to mind your own gate.'; } },
      { t: 'Stand with your own kin', fn: () => { add('standing', 1); add('harmony', -4); return 'Your kin are glad of you. The other side will remember this.'; } },
      { t: 'Keep well out of it', fn: () => 'You find something to do elsewhere. It blows over, more or less.' }
    ] },
  { id: 'burial', title: 'An elder is buried',
    text: 'An old woman who knew everyone\'s grandparents has died. She will be wrapped in cotton cloth and reed matting and laid in the ground with the things she used.',
    choices: [
      { t: 'Give toward the wrapping and the meal', hint: '2 stores', can: s => s.food >= 2, fn: () => { add('food', -2); add('standing', 2); return 'Your gift is laid out where it can be seen. Her family holds your hands for a long time.'; } },
      { t: 'Help carry and dig', fn: () => { add('health', -1); add('standing', 1); return 'It is heavy, hot work, done slowly and with care.'; } },
      { t: 'Stay away', fn: () => { add('standing', -1); return 'You are missed, and people say so.'; } }
    ] },
  { id: 'orphan', roles: ['fisher', 'farmer', 'builder'], when: s => s.year <= 3, title: 'A child without a hearth',
    text: 'A girl of about ten, daughter of a cousin who died, has been passing from house to house. She is quick, and she watches everything.',
    choices: [
      { t: 'Take her into your household', hint: 'one more mouth, one more pair of hands', fn: s => { s.mouths++; s.flags.helper = true; add('standing', 2); return 'She eats like a gull at first. Within a season she is doing half a grown person\'s work and correcting yours.'; } },
      { t: 'Let another household take her', fn: () => 'An aunt up the valley takes her in. Nobody here is left without a hearth for long.' }
    ] },
  { id: 'shells', title: 'Red shells from the north',
    text: 'A trader unwraps a cloth. Inside are pieces of thorny shell, red as the inside of a mouth, from warm seas many weeks\' walk to the north. Nothing like them lives on this coast.',
    choices: [
      { t: 'Trade for a bead', hint: '4 stores', can: s => s.food >= 4, fn: () => { add('food', -4); add('standing', 2); return 'You wear it at your throat. People look at it before they look at you.'; } },
      { t: 'Only listen to the tales', fn: () => { add('harmony', 1); return 'He tells of forests that never end and rivers too wide to see across. Perhaps half of it is true.'; } }
    ] },
  { id: 'flutes', title: 'The night of flutes',
    text: 'There is a gathering in the sunken round plaza tonight. Fires are lit on the rim, the flute players are tuning against one another, and people have walked in from every settlement.',
    choices: [
      { t: 'Dance until the sky pales', fn: () => { add('health', -1); add('standing', 1); add('harmony', 3); return 'You dance the circle until your legs give out, and are greeted by name for weeks afterward.'; } },
      { t: 'Bring food to share', hint: '2 stores', can: s => s.food >= 2, fn: () => { add('food', -2); add('standing', 2); return 'Your basket goes around the circle and comes back empty.'; } },
      { t: 'Listen a while, then sleep', fn: () => { add('health', 1); return 'You fall asleep to the sound of flutes carrying across the valley.'; } }
    ] },

  /* fisher */
  { id: 'f_dark', roles: ['fisher'], when: s => s.sea > 60, title: 'The dark water',
    text: 'A shoal has come in so thick that the sea beyond the surf looks black. The old hands say to set every net overnight. They also say the sea lions will know about it.',
    choices: [
      { t: 'Set every net overnight', fn: () => { if (chance(0.65)) { add('food', 8); add('nets', -1); return 'By morning the nets are almost too heavy to move. Every rack on the shore is covered.'; } add('food', 3); add('nets', -2); return 'The sea lions got there first. They ate well, and tore the mesh to ribbons doing it.'; } },
      { t: 'Fish it the ordinary way', fn: () => { add('food', 3); return 'You take a good day\'s catch and keep your nets whole.'; } }
    ] },
  { id: 'f_partner', roles: ['fisher'], title: 'A bond up the valley',
    text: 'A cotton grower from the middle valley proposes a lasting arrangement: your fish for her cotton, every year, sealed now with a gift.',
    choices: [
      { t: 'Seal it with a gift of fish', hint: '3 fish', can: s => s.food >= 3, fn: s => { add('food', -3); s.flags.partner = true; return 'You eat together to seal it. From now on your cotton is set aside before you arrive.'; } },
      { t: 'Keep your trading free', fn: () => 'She shrugs and says the offer stands with someone else.' }
    ] },
  { id: 'f_raft', roles: ['fisher'], title: 'Beyond the breakers',
    text: 'Your cousin has lashed bundles of reed into a raft and swears it will ride out past the surf, where the big fish are. He wants a second paddler.',
    choices: [
      { t: 'Go out with him', fn: () => { if (chance(0.6)) { add('food', 7); add('standing', 1); return 'Past the breakers the water is deep and quiet. You come back with fish as long as your arm, and half the shore watching.'; } add('health', -2); add('nets', -1); return 'A wave takes the raft sideways and rolls it. You reach the beach coughing, without the net you took.'; } },
      { t: 'Stay where your feet touch sand', fn: () => 'He goes out with someone else, and comes back wet and very pleased with himself.' }
    ] },
  { id: 'f_warm', roles: ['fisher'], when: s => s.nino > 0 || s.warn, title: 'Strangers in the warm water',
    text: 'The warm water has brought creatures nobody has names for: flat pale crabs, and long fish with strange colours on them. The usual catch is gone.',
    choices: [
      { t: 'Eat what the sea sends', fn: () => { if (chance(0.6)) { add('food', 4); return 'They taste odd, but they are food.'; } add('health', -2); return 'Something in that catch was bad. The whole household is sick for days.'; } },
      { t: 'Dry them and trade them inland as curiosities', fn: () => { add('cotton', 1); return 'An inland family gives you cotton for them, mostly so they can show the neighbours.'; } },
      { t: 'Leave them alone', fn: () => 'You throw them back and go hungry with your caution intact.' }
    ] },
  { id: 'f_lady', roles: ['fisher'], title: 'A woman of rank',
    text: 'A great woman of the shore has died. She will be buried on the mound with shell beads at her neck and carved bone pins in her mantle, and her family is asking the divers for the finest shells.',
    choices: [
      { t: 'Dive for the finest shells', fn: () => { add('health', -1); add('standing', 2); return 'You go down into cold water again and again until you have a handful worth giving. They are strung and laid on her breast.'; } },
      { t: 'Give dried fish for the funeral meal', hint: '3 fish', can: s => s.food >= 3, fn: () => { add('food', -3); add('standing', 1); return 'Your fish feeds the mourners who have walked in from up the valley.'; } },
      { t: 'Keep to your nets', fn: () => 'You watch the procession climb the mound from a distance.' }
    ] },

  /* farmer */
  { id: 'a_pest', roles: ['farmer'], when: s => s.season === 2 && s.fields.includes('cotton'), title: 'Grubs in the cotton',
    text: 'You turn a leaf and find it crawling. Fat green grubs are into the cotton, and there are more every morning.',
    choices: [
      { t: 'Pick them off by hand, row by row', fn: () => { add('health', -1); return 'It takes the whole household many days, bent double. The cotton is saved.'; } },
      { t: 'Light smoky fires upwind', fn: s => { if (chance(0.5)) return 'Whether it was the smoke or the turn of the weather, the grubs are gone within days.'; s.flags.blight = true; return 'The smoke makes your eyes run and troubles the grubs not at all. You will lose part of the crop.'; } },
      { t: 'Ask the neighbours and feed them for it', hint: '2 stores', can: s => s.food >= 2, fn: () => { add('food', -2); add('harmony', 2); return 'Many hands clear the field in two days. You will be asked to return the favour.'; } }
    ] },
  { id: 'a_breach', roles: ['farmer'], when: s => s.season <= 1, title: 'A breach in the night',
    text: 'You wake to the sound of water where water should not be. The canal bank has given way above your field.',
    choices: [
      { t: 'Run out now and pack it with stones and reeds', fn: () => { add('health', -1); return 'You work in the dark, waist-deep and shouting for help, and by dawn the bank is holding.'; } },
      { t: 'Wait for light and the neighbours', fn: () => { add('canal', -2); add('harmony', 1); return 'By morning the gap is as wide as a doorway. It takes the whole kin group to close it, and the canal is the worse for it.'; } }
    ] },
  { id: 'a_brown', roles: ['farmer'], title: 'Tawny cotton',
    text: 'A traveller shows you seed from a cotton that grows brown, the colour of a deer\'s flank, with no dyeing. The weavers at the temple, she says, would give a great deal for coloured thread.',
    choices: [
      { t: 'Trade for the seed', hint: '2 stores', can: s => s.food >= 2, fn: s => { add('food', -2); s.flags.brown = true; return 'From now on part of each cotton field comes up tawny. It yields well, and your offerings at the altar are noticed.'; } },
      { t: 'White cotton has always been good enough', fn: () => 'She wraps the seed up again and walks on.' }
    ] },
  { id: 'a_credit', roles: ['farmer'], when: s => s.inv.cotton >= 2 && s.turn < 17, title: 'A fisher asks for credit',
    text: 'A fisher from the shore, a man you know slightly, stands at your field wall. His nets have rotted through. He asks for cotton now, and promises fish when his nets are whole again.',
    choices: [
      { t: 'Give him the cotton on his word', hint: '2 cotton', fn: s => { add('cotton', -2); s.flags.debtDue = s.turn + 2; return 'He takes it with both hands. Whether you see fish for it is now up to him and the sea.'; } },
      { t: 'Cotton for fish, same day, as always', fn: () => { add('standing', -1); return 'He goes on to the next field. Word of it gets back to the shore.'; } }
    ] },
  { id: 'a_maize', roles: ['farmer'], title: 'The traveller\'s grain',
    text: 'A walker from the mountains pays for a meal with a handful of hard, many-coloured kernels. They grow on a tall grass, he says, and can be roasted or chewed. A few families in the valley have tried it.',
    choices: [
      { t: 'Plant them in a corner of the field', fn: () => { if (chance(0.5)) { add('food', 3); add('standing', 1); return 'A few stalks come up taller than you are. The neighbours come to look, and the roasted kernels are sweet.'; } return 'A few thin stalks come up and the birds have the rest. It was worth trying.'; } },
      { t: 'Roast them tonight', fn: () => { add('food', 1); return 'They are hard on the teeth and rather good.'; } }
    ] },

  /* builder */
  { id: 'b_hurry', roles: ['builder'], title: 'The overseer is in a hurry',
    text: 'The woman who directs the work says the terrace is behind. She wants bags filled fast with whatever is nearest: loose gravel and half loads, as long as the wall goes up.',
    choices: [
      { t: 'Do it her way', fn: s => { add('built', 4); add('mound', 4); s.flags.hasty = true; return 'The wall goes up at a pace that surprises everyone. You try not to think about what is inside it.'; } },
      { t: 'Keep filling bags properly', fn: () => { add('standing', 1); return 'You go on choosing good angular stone and packing each bag tight. She scowls, but the older builders nod.'; } }
    ] },
  { id: 'b_fill', roles: ['builder'], title: 'Before the room is buried',
    text: 'An old room on the mound is to be filled with stone and buried under the new terrace. Before it is closed, people leave things inside: a basket, a lock of hair, a small figure of unbaked clay.',
    choices: [
      { t: 'Leave a basket of food', hint: '2 stores', can: s => s.food >= 2, fn: () => { add('food', -2); add('harmony', 3); add('standing', 1); return 'You set it down in the corner. The first bags go in on top of it before the light has changed.'; } },
      { t: 'Shape a clay figure and leave that', fn: () => { add('standing', 1); return 'You press a small person out of wet clay, with hair and a necklace, and set it facing the door. It will stay there a long time.'; } },
      { t: 'Just fill the room', fn: () => 'You have bags to carry. The room disappears under stone.' }
    ] },
  { id: 'b_fall', roles: ['builder'], title: 'A fallen carrier',
    text: 'Ahead of you on the ramp a young man\'s foot turns under his load. He goes down hard, and his bag of stones rolls back toward the people behind.',
    choices: [
      { t: 'Get him down the mound, then carry his load', fn: () => { add('health', -1); add('standing', 2); return 'You carry him down on your back, and afterward his stones up. His mother brings you food for days.'; } },
      { t: 'Shout for the healers and keep the line moving', fn: () => { add('built', 2); add('mound', 2); return 'Others see to him. The line closes up and the work goes on.'; } }
    ] },
  { id: 'b_cornet', roles: ['builder'], title: 'One player short',
    text: 'The musicians who will play at the dedication are one short. The instrument is a short horn made from a hollowed leg bone. Someone has told them you have good lungs.',
    choices: [
      { t: 'Learn it in the evenings', fn: () => { add('health', -1); add('standing', 2); return 'It sounds like a dying sea lion for most of a season. Then one evening it stops sounding like that.'; } },
      { t: 'Your evenings are for sleeping', fn: () => { add('health', 1); return 'They find a boy with more wind than sense. You sleep.'; } }
    ] },
  { id: 'b_stair', roles: ['builder'], title: 'The stair beneath',
    text: 'Digging to seat the new wall, you break through into an older stairway, plastered and painted, buried by builders long dead. On one step sits a small basket holding shell beads and a twist of cotton.',
    choices: [
      { t: 'Leave it, and add something of your own', fn: () => { add('harmony', 3); add('standing', 1); return 'You set a knotted reed beside the basket and cover both. The mound has been built over and over, and now you are part of it.'; } },
      { t: 'Take the beads', fn: () => { if (chance(0.5)) { add('standing', -2); return 'Someone saw you. Nobody strikes you or drives you out. They simply stop speaking when you come near, which is worse.'; } add('food', 4); return 'Nobody saw. A trader gives you a good weight of food for them and asks no questions.'; } },
      { t: 'Fetch the keeper of cords', fn: () => { add('standing', 1); return 'She looks for a long time, says a few words over the basket, and has the stair covered with care.'; } }
    ] },

  /* keeper */
  { id: 'k_count', roles: ['keeper'], title: 'The count that does not match',
    text: 'Your cords say twelve loads of cotton went down to the shore. The shore\'s cords say ten arrived. The head carrier says the knots must be wrong.',
    choices: [
      { t: 'Recount in the open, with both sets of cords', fn: () => { add('harmony', 3); return 'It takes a whole day in front of everyone. Two loads turn out to have been left at a settlement on the way, in good faith. People like having seen it settled.'; } },
      { t: 'Accuse the carrier', fn: () => { if (chance(0.6)) { add('food', 3); add('standing', 1); return 'He blusters, then produces the missing loads from his sister\'s house.'; } add('harmony', -6); return 'He is innocent, and loudly so, and has many cousins.'; } },
      { t: 'Let it pass', fn: () => { add('harmony', -1); return 'You untie two knots and say nothing. The carriers notice that the cords can be made to forget.'; } }
    ] },
  { id: 'k_rival', roles: ['keeper'], title: 'The feast across the river',
    text: 'The settlement on the far bank has raised its own mound, and this season its feast was bigger than yours. Some of your builders have been seen carrying stone over there.',
    choices: [
      { t: 'Answer with a greater feast', hint: '6 stores', can: s => s.food >= 6, fn: () => { add('food', -6); add('harmony', 8); return 'It is talked about for a year. Your builders come back, a little sheepish.'; } },
      { t: 'Propose one shared ceremony for both mounds', fn: () => { if (chance(0.6)) { add('harmony', 5); add('standing', 1); return 'The two processions meet at the river and cross together. It was your idea, and everyone knows it.'; } add('harmony', -2); return 'They send back a polite answer that means no.'; } },
      { t: 'Let people carry stone where they like', fn: () => { add('harmony', -3); add('mound', -3); return 'Your terrace stands idle for a while. The far bank\'s grows.'; } }
    ] },
  { id: 'k_shore', roles: ['keeper'], title: 'The shore asks for more',
    text: 'The headwoman of the fishers has walked up the valley herself. The sea has been lean, she says, and nets wear out whether or not they catch anything. She wants more cotton for each load of fish.',
    choices: [
      { t: 'Agree to her measure', hint: '3 cotton', can: s => s.inv.cotton >= 3, fn: () => { add('cotton', -3); add('harmony', 4); return 'She goes home satisfied, and the fish keeps coming.'; } },
      { t: 'Hold to the old measure', fn: () => { add('harmony', -4); return 'She accepts it, stiffly. The next loads of fish are noticeably the small ones.'; } },
      { t: 'Walk down and eat with the fishers', hint: '2 stores', can: s => s.food >= 2, fn: () => { add('food', -2); add('harmony', 3); add('standing', 1); return 'You sit on the sand, eat what they eat, and see the nets for yourself. The measure is adjusted a little, and the grievance a great deal.'; } }
    ] },
  { id: 'k_sea', roles: ['keeper'], when: s => s.nino > 0, title: 'What has angered the sea?',
    text: 'The sea is warm and empty, rain has fallen on the desert, and people are frightened. A crowd stands below the mound and wants to be told what has gone wrong and what you mean to do about it.',
    choices: [
      { t: 'Burn fine cloth at the altar', hint: '3 cotton', can: s => s.inv.cotton >= 3, fn: () => { add('cotton', -3); add('harmony', 6); return 'The smoke goes up thick and white. It changes nothing in the sea, but a good deal in the crowd.'; } },
      { t: 'Open the stores', hint: '6 stores', can: s => s.food >= 6, fn: () => { add('food', -6); add('harmony', 10); add('standing', 1); return 'You hand out dried fish from the temple steps until the crowd has become a queue. This is what the stores are for.'; } },
      { t: 'Tell them the cords remember such years, and that they end', fn: s => { if (s.flags.watched) { add('harmony', 8); add('standing', 2); return 'You have watched the signs, and you can say when the old people last saw this and how it ended. They believe you because you plainly know.'; } add('harmony', -3); return 'It is true, but you have not watched the signs closely enough to say it with any weight. They hear only words.'; } }
    ] },
  { id: 'k_carver', roles: ['keeper'], title: 'The young carver',
    text: 'A youth with clay under his fingernails wants to model figures on the new wall: fish, dancers, perhaps a toad, which calls the water. He will need feeding while he works.',
    choices: [
      { t: 'Feed him and give him the wall', hint: '2 stores', can: s => s.food >= 2, fn: () => { add('food', -2); add('standing', 1); add('harmony', 3); return 'People climb the mound just to look. Children put their hands in the fish\'s mouths.'; } },
      { t: 'The wall stays plain', fn: () => 'He goes away to model his toad somewhere else.' }
    ] },
  { id: 'k_water', roles: ['keeper'], title: 'Two heads of kin',
    text: 'The heads of two kin groups stand in front of you, each certain the other has been taking water out of turn. Both look to you, since you keep the cords.',
    choices: [
      { t: 'Settle it from the cords of past years', fn: () => { add('harmony', 4); add('standing', 1); return 'You lay out the old cords and read the turns back for six years. Neither is fully pleased, which suggests it is fair.'; } },
      { t: 'Favour the larger group, who owe you labour', fn: () => { add('mound', 3); add('harmony', -4); return 'The larger group sends carriers to the terrace in thanks. The smaller one sends nothing, and says a good deal.'; } },
      { t: 'Make them feast each other until they agree', fn: () => { if (chance(0.6)) { add('harmony', 6); return 'By the second night they are singing. By the third they have worked out the turns themselves.'; } add('harmony', -3); return 'They eat each other\'s food in complete silence and go home angrier.'; } }
    ] }
];

/* ---------- running a life ---------- */

function newGame(role) {
  const R = ROLES[role];
  const ninoYear = chance(0.9) ? rnd(2, 4) : 0;
  const rivers = [];
  for (let y = 1; y <= YEARS; y++) { const r = Math.random(); rivers.push(y === 1 ? 'good' : r < 0.22 ? 'low' : r < 0.8 ? 'good' : 'high'); }
  if (ninoYear) rivers[ninoYear - 1] = 'high';
  S = { role, year: 1, season: 0, turn: 0, sea: 60, nino: 0, ninoHit: false, warn: false, ninoYear, rivers, river: 'good',
    mound: 0, harmony: 60, food: R.food, health: 8, standing: 3, mouths: R.mouths, inv: Object.assign({}, R.inv),
    flags: {}, used: [], fields: [], tend: 0, harvested: false, quaked: false,
    signs: [], feed: [], acted: 0, stage: 'act', event: null, over: null };
  beginSeason();
  return S;
}

function beginSeason() {
  const s = S, n = [SEASONS[s.season].blurb], far = s.role !== 'fisher';
  s.feed = []; s.acted = 0; s.stage = 'act'; s.event = null;

  if (s.season === 0) {
    s.ninoHit = false; s.fields = []; s.tend = 0; s.harvested = false;
    if (s.ninoYear === s.year) { s.nino = 3; s.ninoHit = true; }
    s.river = s.rivers[s.year - 1];
    if (s.nino) {
      n.push('<b>Rain is falling on the desert</b>, here, where a child can grow up without once seeing it. The river comes down brown and roaring and tears at its banks. The sea has turned warm, and the fish are gone.');
      if (s.role === 'fisher') { const b = snap(); add('food', -2); n.push('The rain rots the fish on your drying racks. ' + diff(b)); }
    } else n.push(s.river === 'low' ? 'The river comes down <b>thin</b> this year. The mountains have kept their rain.' : s.river === 'high' ? 'The river comes down in <b>heavy flood</b>, brown with silt and too strong for some of the canal banks.' : 'The river comes down <b>full and steady</b>.');
    if (s.role === 'farmer') { const b = snap(); add('canal', s.river === 'high' ? -2 : -1); n.push((s.river === 'high' ? 'The flood has torn at your canal.' : 'A year of silt has settled in your canal.') + ' ' + diff(b)); }
  }
  s.warn = s.ninoYear === s.year + 1 && s.season === 3;
  s.sea = s.nino ? rnd(10, 22) : s.warn ? rnd(38, 48) : clamp([55, 62, 88, 72][s.season] + rnd(-10, 10), 0, 100);

  if (s.warn) n.push(far ? '<b>Carriers from the shore bring uneasy talk:</b> warm water, crabs nobody recognises, the diving birds leaving their roosts.' : '<b>Something is wrong with the sea.</b> The water in the shallows is warm, crabs nobody has a name for are crawling on the rocks, and the diving birds are leaving their roosts.');
  else if (s.nino && s.season > 0) n.push(far ? 'The shore sends word that the sea is still warm and empty.' : 'The sea is still warm, clear and empty. Dead birds lie along the tide line.');
  else if (!s.nino) n.push(s.sea > 75 ? (far ? 'Carriers say the sea is cold and crowded with fish.' : 'The sea is cold and green and loud with diving birds. The small silver fish are running thick.')
    : s.sea > 50 ? (far ? 'Carriers say the sea is giving steadily.' : 'The sea is giving steadily.') : (far ? 'Carriers say the shoals are thin this season.' : 'The shoals are thin and far from shore.'));

  if (!s.quaked && s.turn > 2 && chance(0.07)) {
    s.quaked = true; const b = snap(); let t = '<b>In the night the ground shakes.</b> Dust rises off the mounds and every dog in the valley howls. ';
    if (s.flags.hasty) { add('mound', -5); add('standing', -2); t += 'A stretch of new wall slumps and spills gravel, and everyone knows whose hurried section it was.'; }
    else if (s.role === 'builder') { add('standing', 1); t += 'In the morning the terrace stands. The stone-filled bags have shifted against one another and settled, as they were meant to.'; }
    else if (s.role === 'farmer') { add('canal', -1); t += 'A length of your canal bank has slumped into the channel.'; }
    else { add('harmony', -3); t += 'In the morning the mounds stand, their bag-built cores shifted and settled. People are shaken all the same.'; }
    n.push(t + ' ' + diff(b));
  }
  if (s.flags.tradersBack && s.turn >= s.flags.tradersBack) {
    s.flags.tradersBack = 0; const b = snap();
    if (chance(0.75)) { add('standing', 3); add('harmony', 6); n.push('<b>Your traders return</b>, thin and triumphant, with red thorny shells from the far north, bright seeds from the forest beyond the mountains, and stories enough for a year of feasts. ' + diff(b)); }
    else { add('harmony', -1); n.push('<b>Your traders return</b> footsore and empty-handed. The passes were closed, they say, and the cloth went for food along the way. ' + diff(b)); }
  }
  if (s.flags.debtDue && s.turn >= s.flags.debtDue) {
    s.flags.debtDue = 0; const b = snap();
    if (!s.nino && chance(0.8)) { add('food', 7); add('standing', 1); n.push('The fisher you trusted arrives with a load of dried fish on his back, and a little over for the waiting. ' + diff(b)); }
    else n.push('The fisher you trusted sends word that the sea has given him nothing to pay with. Perhaps another year.');
  }
  s.signs = n;
  save();
}

const slots = () => S.health <= 3 ? 1 : 2;

function act(id) {
  const a = ACTIONS[S.role].find(x => x.id === id);
  if (!a || S.stage !== 'act' || (a.can && a.can(S))) return;
  S.feed.push(`<p><b>${a.name}.</b> ${tracked(a.run)}</p>`);
  S.acted++;
  if (S.acted >= slots()) afterActions();
}

function afterActions() {
  const pool = EVENTS.filter(e => !S.used.includes(e.id) && (!e.roles || e.roles.includes(S.role)) && (!e.when || e.when(S)));
  if (pool.length && chance(0.62)) { S.event = pool[rnd(0, pool.length - 1)]; S.used.push(S.event.id); S.stage = 'event'; }
  else endSeason();
}

function choose(i) {
  const e = S.event, c = e && e.choices[i];
  if (!c || S.stage !== 'event' || (c.can && !c.can(S))) return;
  S.feed.push(`<p class="ev"><b>${e.title}.</b> <i>${c.t}.</i> ${tracked(c.fn)}</p>`);
  endSeason();
}

function endSeason() {
  const s = S, b = snap(), n = [];
  if (s.role === 'builder') { const r = s.nino ? 1 : s.harmony >= 40 ? 2 : 1; add('food', r); n.push(r > 1 ? 'The temple sends the builders their share of fish and squash.' : 'The temple\'s share for the builders is thin this season.'); }
  if (s.flags.helper) { add('food', 1); n.push('The girl you took in brings home more than she eats.'); }
  const eaters = s.role === 'keeper' ? 'The temple household' : 'Your household';
  if (s.food >= s.mouths) {
    add('food', -s.mouths); n.push(`${eaters} eats.`);
    if (s.season === 3 && s.health < 10) add('health', 1);
  } else {
    const short = s.mouths - s.food; s.food = 0;
    if (s.role === 'keeper') { add('harmony', -6); add('health', -1); n.push('<b>The storerooms are empty.</b> People see the carriers come away with nothing, and talk.'); }
    else { add('health', short * 2 >= s.mouths ? -2 : -1); n.push('<b>There is not enough to eat.</b> You give the children the larger share and go without.'); }
  }
  if (s.role === 'keeper') { add('harmony', s.nino ? -4 : -1); if (s.harmony >= 60) add('mound', 1); }
  else { add('harmony', rnd(-2, 2) - (s.nino ? 4 : 0)); add('mound', s.harmony > 50 ? 3 : 1); }
  if (s.season === 3 && s.role === 'farmer' && s.fields.length && !s.harvested) n.push('The crop you left standing goes to the birds.');
  s.feed.push(`<p class="end">${n.join(' ')} ${diff(b)}</p>`);

  if (s.nino) { s.nino--; if (!s.nino) s.feed.push('<p class="end"><b>The cold water is coming back.</b> The first birds have returned to the rocks, and the old people say the worst is over.</p>'); }
  if (s.health <= 0) s.over = 'dead';
  else if (s.role === 'keeper' && s.harmony <= 10) s.over = 'scattered';
  else if (s.year === YEARS && s.season === 3) s.over = 'end';
  s.stage = 'done';
}

function next() {
  if (S.over) return;
  S.turn++; S.season++;
  if (S.season > 3) { S.season = 0; S.year++; }
  beginSeason();
}

function result() {
  const s = S, R = ROLES[s.role], alive = s.over === 'end';
  const stars = [
    [alive, s.role === 'keeper' ? 'The people stayed' : 'You lived to see the dedication'],
    [alive && s.health >= 6 && s.food >= s.mouths * 2, s.role === 'keeper' ? 'The stores are full and you are well' : 'Your household is fed and strong'],
    [s.standing >= 12, 'You are held in high esteem'],
    [alive && R.ambitionMet(s), R.ambition]
  ];
  return { stars, count: stars.filter(x => x[0]).length };
}

/* ---------- persistence ---------- */

const store = (typeof localStorage !== 'undefined') ? localStorage : null;
function save() { try { store && store.setItem('supe-save', JSON.stringify(S)); } catch (e) {} }
function load() { try { return store && JSON.parse(store.getItem('supe-save')); } catch (e) { return null; } }
function clearSave() { try { store && store.removeItem('supe-save'); } catch (e) {} }
function chronicle() { try { return (store && JSON.parse(store.getItem('supe-chronicle'))) || []; } catch (e) { return []; } }
function record(entry) { try { const c = chronicle(); c.push(entry); store && store.setItem('supe-chronicle', JSON.stringify(c)); } catch (e) {} }

if (typeof module !== 'undefined') module.exports = { newGame, act, choose, next, result, ACTIONS, EVENTS, ROLES, slots, get S() { return S; } };
if (typeof document === 'undefined') return;

/* ---------- the picture of the valley ---------- */

function scene(season, mound, nino, river) {
  const sky = ['#f4c98a', '#f5dfa8', '#cdd5d2', '#f1b67c'][season], mist = season === 2;
  const sea = nino ? '#6d9a86' : '#1f6f78', tiers = 1 + Math.min(4, Math.floor(mound / 22));
  let m = '';
  for (let i = 0; i < tiers; i++) { const w = 150 - i * 27, h = 13; m += `<rect x="${560 - w / 2}" y="${150 - (i + 1) * h}" width="${w}" height="${h}" fill="${i % 2 ? '#d6ae63' : '#dfbb74'}" stroke="#8a6a3a" stroke-width="1"/>`; }
  m += `<rect x="554" y="${150 - tiers * 13}" width="12" height="${tiers * 13}" fill="#b98f4c"/>`;
  let rain = '';
  if (nino) for (let i = 0; i < 40; i++) rain += `<line x1="${i * 21 + 6}" y1="${(i * 37) % 120}" x2="${i * 21 - 2}" y2="${(i * 37) % 120 + 22}" stroke="#5c7f8a" stroke-width="1" opacity=".55"/>`;
  const green = ['#7c9a4a', '#a9a55c', '#5f8f4a', '#b9a44a'][season], rw = river === 'low' ? 3 : river === 'high' ? 10 : 6;
  return `<svg viewBox="0 0 800 220" role="img" aria-label="The valley: the sea on the left, the river, fields, and the stepped mound">
  <rect width="800" height="220" fill="${sky}"/>
  <circle cx="650" cy="46" r="22" fill="${mist ? '#eef0ea' : '#fff3c4'}" opacity="${mist || nino ? .6 : 1}"/>
  <path d="M330 130 L430 62 L500 104 L590 40 L680 96 L740 58 L800 90 L800 150 L330 150Z" fill="#b58d6a"/>
  <path d="M250 140 L360 100 L470 128 L600 96 L800 124 L800 160 L250 160Z" fill="#cba77a"/>
  <rect y="140" width="800" height="80" fill="#e4c892"/>
  <path d="M800 168 C640 160 520 186 380 176 S210 190 150 184 L150 196 C230 200 300 190 380 190 S640 176 800 184Z" fill="${green}" opacity=".9"/>
  <path d="M800 175 C640 168 520 192 380 183 S210 196 150 190" fill="none" stroke="${nino ? '#8a6f4a' : '#3d8a94'}" stroke-width="${rw}" stroke-linecap="round"/>
  ${m}
  <ellipse cx="560" cy="160" rx="26" ry="7" fill="#c9a460" stroke="#8a6a3a"/>
  <path d="M0 150 C60 144 120 156 175 150 L150 220 L0 220Z" fill="${sea}"/>
  <path d="M10 170 q14 -6 28 0 t28 0 M40 195 q14 -6 28 0 t28 0" fill="none" stroke="#fff" stroke-width="1.5" opacity=".5"/>
  <path d="M60 180 q18 10 40 0" fill="none" stroke="#6b4b22" stroke-width="4" stroke-linecap="round"/>
  <g fill="#a9824d"><rect x="186" y="160" width="12" height="8"/><rect x="204" y="164" width="12" height="8"/><rect x="194" y="174" width="12" height="8"/></g>
  ${mist ? '<rect y="70" width="800" height="34" fill="#fff" opacity=".45"/><rect y="118" width="800" height="26" fill="#fff" opacity=".4"/><rect x="0" y="150" width="420" height="30" fill="#fff" opacity=".3"/>' : ''}
  ${rain}</svg>`;
}

/* ---------- screens ---------- */

const $ = id => document.getElementById(id);
const app = $('app');
function show(html) { app.innerHTML = html; window.scrollTo(0, 0); }

const DISCLAIMER = `<b>A note on accuracy.</b> This is historical fiction, not history. The people of the Supe Valley left no writing, and nobody knows their language, their names, their beliefs, or how they governed themselves. The setting follows published archaeology as best a small game can, but every character, name, conversation and motive here is invented, and scholars disagree about a good deal of the rest.`;

function titleScreen() {
  const c = chronicle(), lived = new Set(c.map(x => x.role)), saved = load();
  const cards = Object.keys(ROLES).map(k => { const R = ROLES[k]; const best = c.filter(x => x.role === k).reduce((m, x) => Math.max(m, x.count), -1);
    return `<button class="card" data-role="${k}"><span class="where">${R.where}</span><span class="ctitle">${R.title}</span><span class="pitch">${R.pitch}</span>
      <span class="marks">${best < 0 ? 'Not yet lived' : 'Best life: ' + '●'.repeat(best) + '○'.repeat(4 - best)}</span></button>`; }).join('');
  show(`<header class="hero">${scene(3, lived.size * 25, false, 'good')}
    <h1>Cotton and Tide</h1><p class="sub">Four lives in the Supe Valley, on the desert coast of Peru, around 2600 BCE</p></header>
  <p class="lede">While the first pyramids were going up in Egypt, people on the far side of the world were raising stepped mounds of their own in a river valley in the desert. They had no pottery, no metal, no writing and, as far as anyone can tell, no war. They had cotton, fish, and each other. Choose a life and live five years of it.</p>
  <p class="note">${DISCLAIMER} <a href="#" id="about">What is known, guessed, and invented</a></p>
  ${saved && !saved.over ? `<p><button class="primary" id="resume">Continue as ${ROLES[saved.role].name} (year ${saved.year})</button></p>` : ''}
  <div class="cards">${cards}</div>
  ${c.length ? `<h2>The valley remembers</h2><ul class="chron">${c.slice(-8).reverse().map(x => `<li><b>${ROLES[x.role].name}</b>, ${ROLES[x.role].title.toLowerCase().replace('the ', '')}: ${x.line}</li>`).join('')}</ul>` : ''}
  ${lived.size >= 4 ? '<p><button class="primary" id="epi">Epilogue: what became of the valley</button></p>' : c.length ? `<p class="muted">Live all four lives to read what became of the valley (${lived.size} of 4).</p>` : ''}`);
  app.querySelectorAll('.card').forEach(b => b.onclick = () => introScreen(b.dataset.role));
  $('about').onclick = e => { e.preventDefault(); aboutScreen(); };
  if ($('resume')) $('resume').onclick = () => { S = saved; play(); };
  if ($('epi')) $('epi').onclick = epilogue;
}

function introScreen(role) {
  const R = ROLES[role];
  show(`<header class="hero small">${scene(0, 10, false, 'good')}</header>
  <h2>${R.title}</h2>${R.intro.map(p => `<p>${p}</p>`).join('')}
  <div class="how"><b>How a life goes.</b> You live five years of four seasons. Each season you have strength for two labours (one, if your vigour falls to 3 or less). Then your household eats ${R.mouths} from the stores. Watch the signs at the top of each season: the sea and the river decide more than you do.
  <br><b>Your ambition:</b> ${R.ambition}</div>
  <p><button class="primary" id="go">Begin</button> <button id="back">Choose another life</button></p>`);
  $('go').onclick = () => { newGame(role); play(); };
  $('back').onclick = titleScreen;
}

function statusBar() {
  const s = S, R = ROLES[s.role];
  const chips = [`<span class="chip"><i>${R.foodLabel}</i> ${s.food} <small>(eat ${s.mouths})</small></span>`,
    `<span class="chip ${s.health <= 3 ? 'bad' : ''}"><i>Vigour</i> <span class="pips" aria-label="${s.health} of 10">${'●'.repeat(s.health)}${'○'.repeat(10 - s.health)}</span></span>`,
    `<span class="chip"><i>Esteem</i> ${s.standing}</span>`];
  for (const k in s.inv) chips.push(`<span class="chip"><i>${INV_NAMES[k] || k}</i> ${s.inv[k]}${k === 'nets' || k === 'canal' ? '<small>/5</small>' : ''}</span>`);
  if (s.role === 'farmer') chips.push(`<span class="chip"><i>Fields</i> ${s.fields.length ? s.fields.map(f => f === 'food' ? 'food crops' : 'cotton').join(', ') + (s.harvested ? ' (harvested)' : s.tend ? ` (tended ×${s.tend})` : '') : 'unsown'}</span>`);
  chips.push(`<span class="chip valley"><i>Valley harmony</i> ${s.harmony}</span>`, `<span class="chip valley"><i>New terrace</i> ${s.mound}%</span>`);
  return `<div class="when"><b>Year ${s.year} of ${YEARS}</b> · ${SEASONS[s.season].name} · <span class="muted">${R.name}</span></div><div class="chips">${chips.join('')}</div>`;
}

function play() {
  const s = S;
  let body = '';
  if (s.stage === 'act') {
    body = `<h3>Labour ${s.acted + 1} of ${slots()}${slots() === 1 ? ' <small>(you are too weak for more)</small>' : ''}</h3><div class="acts">` +
      ACTIONS[s.role].map(a => { const why = a.can ? a.can(s) : ''; return `<button class="act" data-a="${a.id}" ${why ? 'disabled' : ''}><b>${a.name}</b><span>${why || a.desc}</span></button>`; }).join('') + '</div>';
  } else if (s.stage === 'event') {
    const e = s.event;
    body = `<div class="event"><h3>${e.title}</h3><p>${typeof e.text === 'function' ? e.text(s) : e.text}</p><div class="acts">` +
      e.choices.map((c, i) => { const ok = !c.can || c.can(s); return `<button class="act" data-c="${i}" ${ok ? '' : 'disabled'}><b>${c.t}</b>${c.hint ? `<span>${ok ? 'Costs ' + c.hint : 'You cannot afford this (' + c.hint + ')'}</span>` : ''}</button>`; }).join('') + '</div></div>';
  } else {
    body = `<p><button class="primary" id="next">${s.over ? 'See how this life is remembered' : 'On to the next season'}</button></p>`;
  }
  const y = window.scrollY, fresh = s.stage === 'act' && s.acted === 0;
  app.innerHTML = `<header class="hero small">${scene(s.season, s.mound, s.nino > 0, s.river)}</header>
    <div class="status">${statusBar()}</div>
    <div class="signs">${s.signs.map(t => `<p>${t}</p>`).join('')}</div>
    <div class="feed" aria-live="polite">${s.feed.join('')}</div>${body}
    <p class="foot"><a href="#" id="quit">Leave this life</a> · <span class="muted">Historical fiction. See the note on accuracy on the title page.</span></p>`;
  window.scrollTo(0, fresh ? 0 : y);
  app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { act(b.dataset.a); play(); });
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { choose(+b.dataset.c); play(); });
  if ($('next')) $('next').onclick = () => { if (S.over) ending(); else { next(); play(); } };
  $('quit').onclick = e => { e.preventDefault(); if (confirm('Leave this life? You can continue it later from the title page.')) titleScreen(); };
}

function ending() {
  const s = S, R = ROLES[s.role], r = result();
  const how = s.over === 'dead' ? `${R.name} did not live to see the terrace dedicated. Hunger and hard seasons wore the body down, and in year ${s.year} it gave out. The household was taken in by kin, as households were.`
    : s.over === 'scattered' ? `The people stopped coming. There was no uprising and no battle. Family by family they carried their stone, their fish and their goodwill to other mounds, and in year ${s.year} ${R.name} was left keeping cords for storerooms that nobody filled.`
    : r.count === 4 ? `${R.name} stood near the front at the dedication, and was pointed out to children. For a generation or two, when people in the valley wanted to say that a thing was done properly, they said it was done the way ${R.name} did it.`
    : r.count === 3 ? `${R.name} stood in the crowd at the dedication with a full belly and a good name. It was a life most people in the valley would have been glad of.`
    : r.count === 2 ? `${R.name} was there at the dedication, somewhere in the middle of the crowd. The years had been hard in places, but they had been lived through.`
    : `${R.name} lived to see the dedication, thin and tired, from the back of the crowd. Not every life in the valley was an easy one, and this was one of the others.`;
  const line = s.over === 'dead' ? `died in year ${s.year}` : s.over === 'scattered' ? `the people drifted away in year ${s.year}` : ['endured', 'endured', 'got by', 'lived well', 'is remembered with honour'][r.count];
  record({ role: s.role, count: r.count, line }); clearSave();
  show(`<header class="hero small">${scene(3, s.mound, false, 'good')}</header>
  <h2>How ${R.name} is remembered</h2><p>${how}</p>
  <ul class="stars">${r.stars.map(x => `<li class="${x[0] ? 'yes' : 'no'}">${x[0] ? '●' : '○'} ${x[1]}</li>`).join('')}</ul>
  <p>The new terrace stood ${s.mound >= 100 ? 'complete, plastered and bright' : s.mound >= 60 ? 'most of the way to its full height' : 'unfinished, to be taken up again by whoever came next'}.</p>
  <p class="find">${R.find}</p>
  <p class="note">${DISCLAIMER}</p>
  <p><button class="primary" id="again">Choose another life</button></p>`);
  $('again').onclick = titleScreen;
}

function aboutScreen() {
  show(`<h2>What is known, guessed, and invented</h2>
  <p class="note">${DISCLAIMER}</p>
  <h3>Reasonably well supported by excavation</h3>
  <ul>
   <li>Large settlements with stepped platform mounds and sunken circular plazas stood in the Supe Valley and its neighbours from roughly 3000 to 1800 BCE. Archaeologists call the culture Caral-Supe or Norte Chico. Caral is the best-known inland site and Áspero is on the coast.</li>
   <li>The builders used <i>shicra</i>: open-mesh reed bags filled with stones and left in place as fill. The reeds have been radiocarbon dated.</li>
   <li>No pottery has been found from this period. Food remains include anchovies and sardines in great quantity, shellfish, squash, beans, sweet potato, guava and other plants, along with a great deal of cotton, fishing nets and gourds.</li>
   <li>Flutes made of pelican and condor bone and horns made of deer and llama bone were found at Caral, as were small figurines of unbaked clay and hearths fed by underfloor air channels.</li>
   <li>Shells of <i>Spondylus</i>, which lives in warmer water far to the north, and a few goods from the highlands and the eastern forests show long-distance contact.</li>
   <li>Excavators have found no fortifications and no clear weapons of war from this period.</li>
  </ul>
  <h3>Argued over by specialists</h3>
  <ul>
   <li>How society was organised, who was in charge, and whether they persuaded or compelled. The game's valley, held together by feasts and goodwill, is one interpretation.</li>
   <li>Whether the sea or the irrigated fields came first in importance, and how much maize mattered.</li>
   <li>Whether a knotted cord bundle found at Caral was a recording device like the much later Inca <i>quipu</i>. The Keeper of Cords assumes it was.</li>
   <li>Whether the absence of evidence for war means there was none.</li>
   <li>The roles and rank of women. A richly furnished burial of a woman at Áspero suggests some held high status.</li>
   <li>What part earthquakes, floods and El Niño played in the culture's decline.</li>
  </ul>
  <h3>Invented for this game</h3>
  <ul>
   <li>Every character, name and conversation. The English nicknames stand in for a language that is entirely lost.</li>
   <li>The names and number of the seasons, the trade rates, the yields, the odds of every event, and the five-year scale of a building project that in reality took generations.</li>
   <li>Details of daily custom: how disputes were settled, how the dead were mourned, what a feast was like, whether reed rafts went to sea this early.</li>
  </ul>
  <p>To learn more, look for the work of Ruth Shady Solís and the Caral Archaeological Zone, of Jonathan Haas and Winifred Creamer on the Norte Chico, and of Michael Moseley on the maritime foundations of Andean civilisation. They do not all agree with one another.</p>
  <p><button class="primary" id="back">Back</button></p>`);
  $('back').onclick = titleScreen;
}

function epilogue() {
  show(`<header class="hero small">${scene(2, 100, false, 'low')}</header>
  <h2>What became of the valley</h2>
  <p>The mounds were built, buried and built again for something like a thousand years, about as long as from the Norman conquest of England to the present day. A fisher, a grower, a builder and a keeper of cords lived and died there some forty generations in a row.</p>
  <p>Then, around 1800 BCE, the great centres emptied. Nobody knows quite why. There is evidence of earthquakes, of floods, and of sand blowing in over the fields. At Vichama, a late site near the coast, someone modelled rows of starving figures on a wall, ribs showing, and nearby a toad, perhaps for the water people were waiting for. The people themselves did not vanish. They moved to other valleys, took up pottery and maize, and became the ancestors of everything that followed in the Andes.</p>
  <p>The mounds stayed in plain sight for nearly four thousand years, taken for natural hills. Serious excavation at Caral began only in the 1990s, and the first radiocarbon dates, measured from the reed bags, were published in 2001. Almost everything said about these people has been worked out since then, and much of it is still being argued over.</p>
  <p>No word of their language survives, so no name they gave themselves or their valley is known.</p>
  <p class="note">${DISCLAIMER}</p>
  <p><button class="primary" id="back">Back to the valley</button></p>`);
  $('back').onclick = titleScreen;
}

titleScreen();
})();
