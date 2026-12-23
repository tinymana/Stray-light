import { Game } from './game.js';
const fail = m => { const s = document.getElementById('status'); s.textContent = m; s.hidden = false; };
try {
  await new Promise(r => setTimeout(r, 30)); // let the title paint first
  window.game = new Game(); document.body.classList.add('ready');
} catch (e) { console.error(e); fail(/webgl/i.test(e.message) ? 'This game needs WebGL. Turn on hardware acceleration in your browser and reload.' : 'Something went wrong while starting: ' + e.message); }
