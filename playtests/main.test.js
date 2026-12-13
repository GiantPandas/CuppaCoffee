// Playtests for the shift rules: starting, serving, overflow death, brewing, winning.
import { test } from 'draum/test';

test('the shift starts and a customer walks in', async (t) => {
  t.click('#startbtn');
  await t.wait(0.2);
  const m = t.find('Shift');
  t.expect(m.state).toBe('play');
  await t.until(() => t.find('Shift').customersSpawned >= 1, { within: 4 });
});

test('cuppa pours a cup to the green line and serves it', async (t) => {
  t.click('#startbtn');
  const m = t.find('Shift');
  const hero = t.find('Cuppa');
  await t.until(() => m.getFirstWaiting(), { within: 8 });
  const c = m.getFirstWaiting();
  hero.position.x = c.getCupX();
  hero.position.z = -0.9;
  // hold pour past the serve threshold, then let go; serving happens on release
  const dur = (c.target + 4) / m.pourRate;
  t.key('Space', dur);
  await t.wait(dur * 0.6);
  await t.shot();
  await t.wait(dur * 0.4 + 0.6);
  t.expect(m.cups).toBe(1);
  t.expect(t.tree.ui.$('#cups').textContent).toBe('1');
});

test('overpouring a cup ends the shift', async (t) => {
  t.click('#startbtn');
  const m = t.find('Shift');
  const hero = t.find('Cuppa');
  await t.until(() => m.getFirstWaiting(), { within: 8 });
  const c = m.getFirstWaiting();
  hero.position.x = c.getCupX();
  hero.position.z = -0.9;
  m.hp = m.hpMax; // full tank, so the cup overflows before he runs dry
  t.key('Space', 7); // 20/s for 7 s is far past the rim
  await t.until(() => m.state === 'dead', { within: 8 });
  t.expect(t.tree.ui.$('#deadMsg').textContent.length).toBeGreaterThan(10);
});

test('a green catch at the urn refills cuppa', async (t) => {
  t.click('#startbtn');
  const m = t.find('Shift');
  const hero = t.find('Cuppa');
  hero.position.x = -3.05;
  hero.position.z = -2.85;
  m.hp = 40;
  hero.setFill(0.4);
  t.press('pour');   // start the brew
  await t.wait(2.5); // inside the green window (2.24 s – 3.07 s)
  await t.shot();
  t.press('pour');   // catch it
  await t.wait(0.2);
  t.expect(m.brew).toBe(null);
  t.expect(m.hp).toBeGreaterThan(m.hpMax * 0.9); // one good brew fills the tank
});

test('surviving the shift raises the engraved trophy', async (t) => {
  t.click('#startbtn');
  const m = t.find('Shift');
  m.timeLeft = 1.0;
  await t.until(() => m.state === 'won', { within: 3 });
  await t.wait(1.4);
  await t.shot();
  t.expect(m.trophy).not.toBe(null);
  t.expect(m.trophy.cups).toBe(m.cups);
});

test('the sound panel mutes and unmutes through the master gain', async (t) => {
  const s = t.find('Sound');
  t.expect(s.muted).toBe(false);
  t.expect(t.tree.host.audio.volume).toBeGreaterThan(0);
  t.click('#muteBtn');
  await t.wait(0.1);
  t.expect(s.muted).toBe(true);
  t.expect(t.tree.host.audio.volume).toBe(0);
  t.click('#muteBtn');
  await t.wait(0.1);
  t.expect(s.muted).toBe(false);
  t.expect(t.tree.host.audio.volume).toBeGreaterThan(0);
  // the panel reaches the radio through this group, so mute rescales music live
  t.expect(t.tree.getNodesInGroup('music').length).toBe(1);
});

test('W steps away from the counter and S toward it', async (t) => {
  t.click('#startbtn');
  const hero = t.find('Cuppa');
  const z0 = hero.position.z;
  t.key('KeyW', 0.5); // timed presses, so the two never stack
  await t.wait(0.6);
  t.expect(hero.position.z < z0 - 0.5).toBe(true); // into the screen: away from the bar
  t.key('KeyS', 0.7);
  await t.wait(0.8);
  t.expect(hero.position.z > z0 + 0.4).toBe(true); // back toward the counter
});

test('a retry stands Cuppa back up after he toppled', async (t) => {
  t.click('#startbtn');
  const m = t.find('Shift');
  const hero = t.find('Cuppa');
  hero.die('dry');
  await t.wait(1.2); // the death topple finishes lying on his side
  t.expect(Math.abs(hero.rotation.z) > 1).toBe(true);
  m.state = 'dead';
  m.reset();
  await t.wait(0.3);
  t.expect(Math.abs(hero.rotation.z) < 0.01).toBe(true);
});

test('the pour stream is particles that switch on and off with the pour', async (t) => {
  t.click('#startbtn');
  const m = t.find('Shift');
  t.expect(m.pourStream.rate).toBe(0); // idle: no droplets before anyone pours
  await t.until(() => m.getFirstWaiting(), { within: 8 });
  const c = m.getFirstWaiting();
  const hero = t.find('Cuppa');
  hero.position.x = c.getCupX();
  hero.position.z = -0.9;
  t.hold('pour');
  await t.wait(0.4);
  t.expect(m.pourStream.rate).toBeGreaterThan(0); // droplets in flight
  await t.shot();
  t.release('pour');
  await t.wait(0.2);
  t.expect(m.pourStream.rate).toBe(0); // and they stop the moment he lets go
});

test('holding sprint covers more ground than walking', async (t) => {
  t.click('#startbtn');
  const hero = t.find('Cuppa');
  hero.position.x = -3.0; // x has room to walk and sprint without hitting the clamps
  t.hold('right');
  await t.wait(0.6);
  const x1 = hero.position.x;
  t.hold('sprint');
  await t.wait(0.6);
  const x2 = hero.position.x;
  t.expect(x1 + 3.0 > 1).toBe(true);               // walked a good step
  t.expect(x2 - x1 > (x1 + 3.0) * 1.4).toBe(true); // same time, much more ground sprinting
});

test('background music defaults to a quiet 15% bed', async (t) => {
  const m = t.find('Music');
  t.expect(m.volume).toBe(0.15);
  t.expect(m.tracks.join(',')).toBe('theme1,theme2');
  // headless has no audio context at all, so playback is silent by design: what this
  // locks is the config and that the retry loop survives a missing context without errors
  t.click('#startbtn');
  await t.wait(0.6);
  t.expect(m.src).toBe(null);
});