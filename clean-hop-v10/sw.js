/* Offline copy of the game - the logic lives in src/sw.js; this shim only
   exists because a service worker's reach never extends above its own
   folder, and the game page is at the root. */
importScripts('src/sw.js');
