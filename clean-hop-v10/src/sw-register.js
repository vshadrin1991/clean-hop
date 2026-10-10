/* Offline copy: after one visit over https the game keeps itself on the device,
   so a Home Screen icon starts it with no connection at all. Browsers only allow
   this on secure pages (https or localhost); anywhere else it quietly skips. */
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}
