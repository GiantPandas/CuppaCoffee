// Cuppa — a little coffee mug works the espresso bar. The coffee inside him is his
// health: he pours himself into customers' cups and must brew himself refills at the
// brass urn behind the counter. Overpour a cup, run dry, or let a brew boil over — and
// the shift ends with you. Survive the shift and earn an engraved trophy.
export const game = {
  format: 1,
  name: 'Cuppa',
  main: 'scenes/cafe.scene.js',
  seed: 7,
  view: [1280, 720],
};

// Actions that scripts read: Input.isActionPressed('pour') / isActionJustPressed('pour').
export const input = {
  left: ['KeyA', 'ArrowLeft', 'pad:lx-', 'pad:left'],
  right: ['KeyD', 'ArrowRight', 'pad:lx+', 'pad:right'],
  forward: ['KeyW', 'ArrowUp', 'pad:ly-', 'pad:up'],
  back: ['KeyS', 'ArrowDown', 'pad:ly+', 'pad:down'],
  pour: ['Space', 'mouse:left', 'pad:a'],
  sprint: ['ShiftLeft', 'ShiftRight', 'pad:rt'],
  confirm: ['Enter', 'KeyE', 'pad:start'],
  restart: ['KeyR', 'pad:start', 'pad:b'],
};

// ZzFX parameter lists: [volume, randomness, frequency, attack, sustain, release, shape,
// shapeCurve, slide, deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, ...]
// shape: 0 sin, 1 triangle, 2 saw, 3 tan, 4 noisy, 5 square.
export const sounds = {
  confirm: [0.7, 0.02, 620, 0.005, 0.04, 0.13, 0, 1.3, , , 310, 0.05],
  bell: [0.85, 0.01, 1318, 0.004, 0.05, 0.32, 0, 1.4, , , 660, 0.07],
  ding: [1.0, 0.01, 1568, 0.004, 0.04, 0.3, 0, 1.5, , , 1047, 0.05],
  perfect: [0.9, 0.01, 1046, 0.004, 0.1, 0.4, 0, 2, , , 2093, 0.1],
  glug: [0.5, 0.35, 130, 0.008, 0.045, 0.08, 0, 1.2],
  bubble: [0.42, 0.45, 92, 0.01, 0.05, 0.07, 0, 1.4],
  hiss: [0.6, 0.3, 300, 0.01, 0.1, 0.25, 4, 1, , , , , , 0.4],
  splash: [0.7, 0.3, 220, 0.005, 0.06, 0.18, 4, 1, , , -28, 0.06, , 0.3],
  thud: [1.2, 0.08, 98, 0.004, 0.05, 0.24, 0, 1.15, , , -52, 0.05],
  angry: [0.8, 0.06, 392, 0.008, 0.06, 0.17, 2, 1, , , -131, 0.07],
  sip: [0.5, 0.2, 524, 0.01, 0.03, 0.1, 0, 1.4],
  boom: [1.35, 0.2, 68, 0.003, 0.14, 0.45, 4, 1, , , -34, 0.09, , 0.55],
  // background music from the music/ folder: a rotating playlist played by scripts/music.js
  theme1: 'music/Cuppa Coffee.ogg',
  theme2: 'music/Cuppa Coffee (1).ogg',
};