// World picker, time slider, relic list and the optional film clip.
{
  const WORLDS = [
    ['living', 'Living', 'Red forests, grazing herds and very old trees. Nothing here wants to hurt you.', 'The orb in red grass among blue glowing mushrooms, with a red forest beyond.'],
    ['barren', 'Barren', 'No air, no life, no sound. Look for the shafts.', 'The orb over a shaft in an orange desert.'],
    ['city', 'Inhabited', 'Traffic, crowds, cameras and an air force. Watch how much attention you draw.', 'The orb above a city street at night.'],
    ['ocean', 'Ocean', 'No land at all. Dive past the whales and see how deep your shell can take you.', 'The orb beside a pale whale with coral growing on its back.'],
    ['dragon', 'Dragon', 'Knife-edge peaks, floating isles and ruined keeps. Bright, fast things get chased.', 'A dragon flies past a ruined keep under a pink sky.'],
    ['corrosive', 'Corrosive', 'The air dissolves metal and light. Keep moving, or find a cave.', 'The orb among purple tentacle plants under a yellow sky.'],
    ['hive', 'Hive', 'Saucers patrol a violet dusk around something enormous. It has been there for 600 years.', 'A giant mothership shines a beam onto a field of glowing mushrooms.'],
    ['frozen', 'Frozen', 'Seas stopped mid-wave under an aurora. Relics sleep in the ice caves.', 'The orb over a frozen sea with an aurora overhead.'],
    ['war', 'War', 'The people are gone. The machines never got the message.', 'The orb above the shattered towers of an abandoned city.'],
  ];
  const $ = id => document.getElementById(id), img = $('wi'), txt = $('wt'), box = $('wp');
  const show = i => {
    const [k, n, d, alt] = WORLDS[i];
    img.srcset = `img/worlds/${k}-800.webp 800w, img/worlds/${k}.webp 1600w`; img.src = `img/worlds/${k}.webp`; img.alt = alt;
    txt.innerHTML = `<b>${n}.</b> ${d}`;
    [...box.children].forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  };
  box.innerHTML = WORLDS.map(w => `<button type="button">${w[1]}</button>`).join('');
  [...box.children].forEach((b, i) => { b.onclick = () => show(i); b.onpointerenter = () => { new Image().src = `img/worlds/${WORLDS[i][0]}${innerWidth > 800 ? '' : '-800'}.webp`; }; });
  show(0);

  const era = $('era'), set = () => $('sl').style.setProperty('--x', era.value + '%'); era.oninput = set; set();

  $('gf').innerHTML = [
    ['#9fd8ff', 'Blink', 'Teleport through solid walls.'], ['#c79bff', 'Veil', 'Vanish. Nothing can lock on to you.'], ['#7dffe0', 'Shock pulse', 'Drop every machine around you.'],
    ['#bfe6ff', 'Stasis', 'Slow the world while you keep moving.'], ['#ff8a3a', 'Ember rush', 'Become a comet for a moment.'], ['#ffe08a', 'Mimic', 'Take the shape of a bird.'],
    ['#ff9ad0', 'Bloom', 'Charm every animal nearby. Even dragons.'], ['#4aa8ff', 'Abyss heart', 'Dive as deep as the ocean goes.'], ['#d8ff6a', 'Glass skin', 'Acid slides right off.'],
    ['#ffc84a', 'Warp drive', 'Leave this star for endless others.'], ['#ffffff', 'Time shift', 'Pull a planet into another era.'],
  ].map(([c, n, d]) => `<li style="--c:${c}"><b>${n}</b>${d}</li>`).join('');
}
