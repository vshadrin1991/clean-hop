/* Энергопрыжок - offline copy of the game.
   Every file is served from the device first. When any file changes, bump
   VERSION so installed copies pick up the update on their next online visit. */
var VERSION = 'clean-hop-v10-19';
var FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'css/style.css', 'dic/rus.json', 'dic/bel.json', 'src/sw-register.js',
  'src/helpers.js',
  'src/dom.js',
  'src/audio.js',
  'src/animals.js',
  'src/sprites.js',
  'src/layout.js',
  'src/world.js',
  'src/effects.js',
  'src/flow.js',
  'src/eggs.js',
  'src/input.js',
  'src/sim.js',
  'src/render.js',
  'src/main.js',
  'logo/icon-180.png', 'logo/icon-192.png', 'logo/icon-512.png',
  'assets/sprites/balloon.svg',
  'assets/sprites/cattail.svg', 'assets/sprites/cirrus.svg',
  'assets/sprites/cloud-1.svg', 'assets/sprites/cloud-2.svg',
  'assets/sprites/cloud-3.svg', 'assets/sprites/deco-berrybush.svg',
  'assets/sprites/deco-daisy.svg', 'assets/sprites/deco-grasstuft.svg',
  'assets/sprites/deco-seedling.svg', 'assets/sprites/deco-toadstool.svg',
  'assets/sprites/factory-chimney.svg', 'assets/sprites/factory-plant.svg',
  'assets/sprites/factory-tanks.svg', 'assets/sprites/factory-towers.svg',
  'assets/sprites/factory-works.svg', 'assets/sprites/farwork-1.svg',
  'assets/sprites/farwork-2.svg', 'assets/sprites/fg-cattails.svg',
  'assets/sprites/fg-grass.svg', 'assets/sprites/flag.svg',
  'assets/sprites/flower.svg', 'assets/sprites/gadget-charger.svg',
  'assets/sprites/gadget-charger-lit.svg',
  'assets/sprites/gadget-fan.svg', 'assets/sprites/gadget-fan-lit.svg',
  'assets/sprites/gadget-garland.svg', 'assets/sprites/gadget-garland-lit.svg',
  'assets/sprites/gadget-iron.svg', 'assets/sprites/gadget-iron-lit.svg',
  'assets/sprites/gadget-tv.svg', 'assets/sprites/gadget-tv-lit.svg',
  'assets/sprites/island-1.svg',
  'assets/sprites/island-2.svg', 'assets/sprites/island-3.svg',
  'assets/sprites/island-4.svg', 'assets/sprites/island-5.svg',
  'assets/sprites/island-1-m.svg', 'assets/sprites/island-2-m.svg',
  'assets/sprites/island-3-m.svg', 'assets/sprites/island-4-m.svg',
  'assets/sprites/island-5-m.svg',
  'assets/sprites/island-lamp.svg', 'assets/sprites/island-lamp-lit.svg',
  'assets/sprites/jetty.svg',
  'assets/sprites/lily-pad.svg', 'assets/sprites/lily-pad-flower.svg',
  'assets/sprites/meadow-bush.svg',
  'assets/sprites/meadow-log.svg', 'assets/sprites/meadow-tree.svg',
  'assets/sprites/power-strip.svg',
  'assets/sprites/pylon.svg',
  'assets/sprites/school.svg', 'assets/sprites/school-be.svg',
  'assets/sprites/shore-bench.svg',
  'assets/sprites/shore-bush.svg',
  'assets/sprites/shore-lamp.svg', 'assets/sprites/shore-lamp-lit.svg',
  'assets/sprites/shore-pine.svg',
  'assets/sprites/shore-poles.svg', 'assets/sprites/shore-tree.svg',
  'assets/sprites/signpost.svg', 'assets/sprites/solar-panel.svg',
  'assets/sprites/sun-spark.svg',
  'assets/sprites/turbine-blades.svg', 'assets/sprites/turbine-tower.svg'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION)
      .then(function (cache) { return cache.addAll(FILES); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== VERSION; })
                               .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(e.request);
    })
  );
});
