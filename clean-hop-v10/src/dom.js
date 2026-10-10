'use strict';

/* ==========================================================================
   1. DOM handles
   ========================================================================== */
var canvas = document.getElementById('game');
var ctx = canvas.getContext('2d', { alpha: false });
var elScore = document.getElementById('score');
var elBest = document.getElementById('best');
var elCleanFill = document.getElementById('cleanFill');
var elMeter = elCleanFill.parentNode;
var elCleanPct = document.getElementById('cleanPct');
var elEnergyExtra = document.getElementById('energyExtra');
var elMenu = document.getElementById('menu');
var elOver = document.getElementById('over');
var elPicker = document.getElementById('picker');
var elDiffRange = document.getElementById('diffRange');
var elDiffName = document.getElementById('diffName');
var elDiffPath = document.getElementById('diffPath');
var elLvlChip = document.getElementById('lvlChip');
var elMute = document.getElementById('mute');
var elPause = document.getElementById('pause');
var elPauseBtn = document.getElementById('pauseBtn');
var elFinal = document.getElementById('finalScore');
var elFinalEnergy = document.getElementById('finalEnergy');
var elFinalLeaves = document.getElementById('finalLeaves');
var elFinalBest = document.getElementById('finalBest');
var elNewBest = document.getElementById('newbest');
var elEcoMsg = document.getElementById('ecoMsg');
var elTipMsg = document.getElementById('tipMsg');
var elPauseTip = document.getElementById('pauseTip');
var elTipFace = document.getElementById('tipFace');
var elTipWho = document.getElementById('tipWho');
var elPauseFace = document.getElementById('pauseFace');
var elPauseWho = document.getElementById('pauseWho');
var elOverTitle = document.getElementById('overTitle');

/* ==========================================================================
   2. Saved state (localStorage can be unavailable - never let it throw)
   ========================================================================== */
var LS_BEST = 'cleanHop.best.v1', LS_MUTE = 'cleanHop.muted.v1';
var LS_CHAR = 'cleanHop.animal.v1', LS_LEVEL = 'cleanHop.level.v1';
var LS_HINT = 'cleanHop.stripHint.v1';
var best = 0;
function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
