// ShiftManager: the rules of the shift. Cuppa's coffee is his health (hp): pouring into a
// customer's cup spends it, brewing at the brass urn restores it. Die by running dry, by
// overpouring a customer past the rim, or by letting a brew boil over. Survive the shift
// and the trophy gets engraved with the number of cups poured.
import * as THREE from 'three';
import { Node3D, Input } from 'draum';
import customerScene from '../scenes/customer.scene.js';
import { Trophy } from './trophy.js';
import { DOOR } from './customer.js';

const SLOTS = [-1.8, 0, 1.8];
const STREAM_LIFE = 0.42; // seconds a droplet lives: aimStream tunes speed to length / this

export class ShiftManager extends Node3D {
  // tunables (class fields: the studio inspector can edit them live)
  shiftLength = 120;
  startHp = 180;       // 90% of the tank: room for ~2.5 cups before a brew (2x the old 92)
  hpMax = 200;         // tank size, in coffee units (old: 100 — double the room for error)
  pourRate = 20;        // units per second poured from Cuppa into a cup
  brewTime = 3.2;       // seconds for the pressure to reach the top
  brewTrickle = 18;     // hp per second while brewing
  brewBonus = 140;      // hp awarded for a green-zone catch: trickle + bonus ≈ a full tank
  greenLo = 0.7;
  greenHi = 0.96;
  overflowFill = 97;    // past this the cup runs over — and so does Cuppa
  spawnFirst = 1.2;
  spawnGapMin = 4.8;
  spawnGapMax = 7.6;
  maxActive = 3;
  patienceMin = 21;
  patienceMax = 29;
  serveTol = 6;         // fill at/above target-serveTol counts as served
  perfectTol = 3;
  reachX = 1.05;        // how close to a slot he must be to pour
  brewRadius = 0.95;

  // state
  state = 'title';      // title | play | dead | won
  hp = 92;
  timeLeft = 120;
  cups = 0;
  perfects = 0;
  missed = 0;
  customersSpawned = 0;
  brew = null;          // { t } while a brew is running
  trophy = null;

  ready() {
    this.hero = this.tree.find('Cuppa');
    this.steam = this.tree.find('Steam');
    this.room = this.tree.find('Room');
    this.rig = this.tree.find('Camera');
    this.heroLight = this.tree.find('HeroGlow');

    this.hero.canMove = false;
    this.hero.setFill(this.startHp / this.hpMax);
    this.hp = this.startHp;
    this.timeLeft = this.shiftLength;
    this.spawnT = this.spawnFirst;

    // the pour streams are particles now (note #8): droplets aimed along the segment
    // every tick, physics in SteamSystem's pool; rate stays 0 while idle
    this._pourPos = new THREE.Vector3();
    this._brewPos = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    const drop = {
      life: STREAM_LIFE, gravity: 0, size: 0.055, grow: -0.5, opacity: 0.9,
      spread: 0.06, vyJitter: 0, jitter: 0.03, color: '#7a4a26',
    };
    this.pourOpts = { ...drop };
    this.brewOpts = { ...drop, color: '#8a5527' };
    this.pourStream = this.steam.addEmitter({ getPos: () => this._pourPos, rate: 0, opts: this.pourOpts });
    this.brewStream = this.steam.addEmitter({ getPos: () => this._brewPos, rate: 0, opts: this.brewOpts });

    // ambient steam: the urn's vent and the scenic machine's wand
    this.urnSteam = this.steam.addEmitter({
      pos: this.room.urnVent, rate: 2.2,
      opts: { size: 0.14, life: 1.35, vy: 0.32, spread: 0.05, opacity: 0.36, color: '#e9dcc6' },
    });
    this.steam.addEmitter({
      pos: this.room.wandTip, rate: 1.0,
      opts: { size: 0.1, life: 1.0, vy: 0.28, spread: 0.04, opacity: 0.24, color: '#e9dcc6' },
    });

    // overlay buttons
    const bind = (id, fn) => {
      const el = document.getElementById(id);
      // onclick, not addEventListener: ui.html elements persist across scene
      // reloads, and a second ready() must replace the handler, not stack one
      if (el) el.onclick = fn;
    };
    bind('startbtn', () => this.startShift());
    bind('retry', () => this.reset());
    bind('again', () => this.reset());

    this.pourTargetRef = null;
    this.wasPouring = false;
    this.glugAcc = 0;
    this.bubAcc = 0;
    this.splashAcc = 0;
    this.flashT = 0;
    this.moodTimer = 0;
    this.deadDelay = 0;
    this.wonDelay = 0;
    this.ui = this.tree.ui;
  }

  // ---------- helpers ----------

  getFirstWaiting() {
    for (const c of this.tree.getNodesInGroup('customer')) {
      if (c.state === 'waiting') return c;
    }
    return null;
  }

  findPourTarget() {
    let best = null;
    let bestDx = Infinity;
    for (const c of this.tree.getNodesInGroup('customer')) {
      if (c.state !== 'waiting') continue;
      const dx = Math.abs(c.getCupX() - this.hero.position.x);
      if (dx <= this.reachX && dx < bestDx) { best = c; bestDx = dx; }
    }
    return best;
  }

  addHp(v, noKill = false) {
    this.hp = THREE.MathUtils.clamp(this.hp + v, noKill ? 1 : 0, this.hpMax);
    this.hero.setFill(this.hp / this.hpMax);
  }

  // Point an emitter's origin at `a` and its droplets' velocity along a→b: speed is
  // length / lifetime, so particles land on the mouth just as their life runs out.
  aimStream(opts, pos, a, b) {
    pos.copy(a);
    this._dir.subVectors(b, a);
    const len = this._dir.length();
    if (len < 0.001) return;
    this._dir.divideScalar(len);
    const speed = len / STREAM_LIFE;
    opts.vx = this._dir.x * speed;
    opts.vy = this._dir.y * speed;
    opts.vz = this._dir.z * speed;
  }

  fmtTime(t) {
    const s = Math.max(0, Math.ceil(t));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  updateHud() {
    this.ui.set('#timer', this.fmtTime(this.timeLeft));
    this.ui.style('#timer', 'color', this.timeLeft <= 10 && this.state === 'play' ? '#f08a5e' : '#f5e8cf');
    const pct = Math.max(0, (this.hp / this.hpMax) * 100);
    this.ui.style('#healthFill', 'width', `${pct}%`);
    this.ui.style('#healthFill', 'background',
      pct < 30 ? 'linear-gradient(180deg,#e86a4a,#a83a22)' : 'linear-gradient(180deg,#9a6437,#5d3619)');
    this.ui.set('#cups', this.cups);
  }

  // ---------- flow ----------

  startShift() {
    if (this.state !== 'title') return;
    this.state = 'play';
    this.hero.canMove = true;
    this.rig.mode = 'play';
    this.ui.show('#title', false);
    for (const id of ['#healthPanel', '#timerPanel', '#cupsPanel', '#hint']) this.ui.show(id, true);
    this.tree.playSound('confirm');
    this.updateHud();
  }

  reset() {
    if (this.state !== 'dead' && this.state !== 'won') return;
    for (const c of this.tree.getNodesInGroup('customer')) c.queueFree();
    if (this.trophy) { this.trophy.queueFree(); this.trophy = null; }
    this.pourStream.rate = 0;
    this.brewStream.rate = 0;
    this.brew = null;
    this.room.setBrew(0, false);
    this.urnSteam.rate = 1.6;
    this.ui.show('#brewwrap', false);
    this.cups = 0;
    this.perfects = 0;
    this.missed = 0;
    this.customersSpawned = 0;
    this.hp = this.startHp;
    this.timeLeft = this.shiftLength;
    this.spawnT = this.spawnFirst;
    this.flashT = 0;
    this.moodTimer = 0;
    this.ui.style('#flash', 'opacity', '0');
    this.hero.reset();
    this.hero.canMove = true;
    this.hero.setFill(this.startHp / this.hpMax);
    if (this.hero.steamEmitter) this.hero.steamEmitter.rate = 5;
    this.rig.mode = 'play';
    this.ui.show('#dead', false);
    this.ui.show('#win', false);
    for (const id of ['#healthPanel', '#timerPanel', '#cupsPanel', '#hint']) this.ui.show(id, true);
    this.state = 'play';
    this.updateHud();
    this.tree.playSound('confirm');
  }

  die(cause, msgOverride) {
    if (this.state !== 'play') return;
    this.state = 'dead';
    this.pourStream.rate = 0;
    this.brewStream.rate = 0;
    this.hero.pouring = 0;
    this.hero.brewLean = 0;
    this.hero.canMove = false;
    this.pourTargetRef = null;
    this.wasPouring = false;
    if (this.brew) {
      this.brew = null;
      this.room.setBrew(0, false);
      this.urnSteam.rate = 1.6;
      this.ui.show('#brewwrap', false);
    }
    const msgs = {
      dry: "You poured yourself empty into a stranger's cup and stood there, dry and light, until the shelf went quiet.",
      spill: 'One cup too many. It ran over the rim — and out of you with it, across the counter and onto the floor.',
      boil: 'The brew boiled over while you hesitated. The urn remembers every mug that kept it waiting.',
    };
    this.ui.set('#deadMsg', msgOverride ?? msgs[cause] ?? msgs.dry);
    this.ui.set('#deadStats', `${this.cups} cup${this.cups === 1 ? '' : 's'} poured · ${this.missed} walked out`);
    this.flashT = 0.9;
    this.deadDelay = 1.5;

    const hp3 = this.hero.globalPosition;
    if (cause === 'boil') {
      this.tree.playSound('boom', { at: this.room.spoutTip });
      this.steam.burst(this.room.spoutTip, 16, { color: '#8a8a8a', size: 0.24, life: 1.3, vy: 0.5, spread: 0.3, opacity: 0.6 });
      this.steam.burst(this.room.spoutTip, 10, { color: '#ff9a4a', size: 0.1, life: 0.7, vy: 0.8, gravity: -1.5, spread: 0.4, opacity: 0.9 });
    } else if (cause === 'spill') {
      this.tree.playSound('splash', { at: hp3 });
      this.tree.playSound('thud');
      const p = this.pourTargetRef ? this.pourTargetRef.getCupMouthWorld() : hp3;
      this.steam.burst(p, 24, { color: '#6a3d1e', size: 0.14, life: 1.1, vy: 0.4, gravity: -2.5, spread: 0.5, opacity: 0.85 });
    } else {
      this.tree.playSound('thud');
      this.steam.burst(hp3, 10, { color: '#6a3d1e', size: 0.1, life: 0.8, vy: 0.3, gravity: -2, spread: 0.3, opacity: 0.7 });
    }
    this.hero.die(cause);
  }

  boilOver() {
    this.steam.burst(this.room.spoutTip, 12, { color: '#6a6a6a', size: 0.3, life: 1.6, vy: 0.7, spread: 0.4, opacity: 0.65 });
    this.die('boil');
  }

  winShift() {
    if (this.state !== 'play') return;
    this.state = 'won';
    this.timeLeft = 0;
    this.pourStream.rate = 0;
    this.brewStream.rate = 0;
    this.hero.pouring = 0;
    this.hero.brewLean = 0;
    this.hero.canMove = false;
    this.hero.setMood('happy');
    this.hero.position.x = 2.7; // steps aside so the camera can orbit the trophy alone
    this.hero.position.z = -1.35;
    this.pourTargetRef = null;
    if (this.brew) { this.brew = null; this.room.setBrew(0, false); this.urnSteam.rate = 1.6; }
    this.ui.show('#brewwrap', false);
    this.ui.show('#hint', false);
    for (const c of this.tree.getNodesInGroup('customer')) c.endShift();

    this.trophy = new Trophy();
    this.trophy.cups = this.cups;
    this.trophy.position.set(0, 0.66, 0.05);
    this.getParent().addChild(this.trophy);
    this.rig.mode = 'ceremony';
    this.rig.ceremonyCenter.set(0, 0.98, 0.05);

    // a small fanfare, then the panel
    const s = this.tree;
    s.playSound('ding', { volume: 0.7 });
    this.after(0.18, () => { if (this.state === 'won') s.playSound('ding', { pitch: 1.25, volume: 0.7 }); });
    this.after(0.36, () => { if (this.state === 'won') s.playSound('ding', { pitch: 1.5, volume: 0.7 }); });
    this.after(0.6, () => { if (this.state === 'won') s.playSound('perfect'); });
    this.after(1.0, () => {
      if (this.state !== 'won') return;
      this.ui.set('#winStats', `You poured ${this.cups} cup${this.cups === 1 ? '' : 's'} · ${this.perfects} perfect · ${this.missed} walked out. The trophy is engraved and waiting.`);
      this.ui.show('#win', true);
    });
    this.updateHud();
  }

  tryServe(c) {
    if (!c || c.state !== 'waiting') return;
    if (c.fill < c.target - this.serveTol) return;
    const perfect = Math.abs(c.fill - c.target) <= this.perfectTol;
    this.cups++;
    if (perfect) {
      this.perfects++;
      this.tree.playSound('perfect');
      this.steam.burst(c.getCupMouthWorld(), 10, { color: '#ffd98a', size: 0.05, life: 0.75, vy: 0.45, gravity: -0.3, spread: 0.16, opacity: 0.95 });
    } else {
      this.tree.playSound('ding');
      this.steam.burst(c.getCupMouthWorld(), 5, { color: '#ffd98a', size: 0.045, life: 0.6, vy: 0.4, gravity: -0.3, spread: 0.12, opacity: 0.85 });
    }
    c.startServe();
    this.hero.setMood('happy');
    this.moodTimer = 1.0;
    this.updateHud();
  }

  spawnCustomer(activeCount) {
    const occupied = [];
    for (const c of this.tree.getNodesInGroup('customer')) {
      if (c.state === 'walking' || c.state === 'waiting') occupied.push(c.slotX);
    }
    const free = SLOTS.filter((s) => !occupied.some((o) => Math.abs(o - s) < 0.5));
    if (!free.length) return false;
    const slotX = this.tree.random.pick(free);
    const c = customerScene.instantiate({
      slotX,
      patience: Math.round(this.tree.random.randfRange(this.patienceMin, this.patienceMax)),
      target: Math.round(this.tree.random.randfRange(62, 84)),
    });
    this.getParent().addChild(c);
    c.addToGroup('customer');
    this.customersSpawned++;
    c.on('expired', () => {
      this.missed++;
      this.tree.playSound('angry', { at: c.globalPosition });
    });
    this.tree.playSound('bell', { at: new THREE.Vector3(DOOR.x, 1.2, DOOR.z) });
    return true;
  }

  // ---------- the tick ----------

  process(dt) {
    // a warm accent light rides along with Cuppa so he reads against the room
    if (this.heroLight) {
      const gp = this.hero.globalPosition;
      this.heroLight.position.set(gp.x, gp.y + 1.2, gp.z + 0.45);
    }

    // damage flash decay, whatever the state
    if (this.flashT > 0) {
      this.flashT = Math.max(0, this.flashT - dt);
      this.ui.style('#flash', 'opacity', String(this.flashT * 0.9));
    }

    if (Input.isActionJustPressed('restart') && (this.state === 'dead' || this.state === 'won')) {
      this.reset();
      return;
    }

    if (this.state === 'title') {
      if (Input.isActionJustPressed('confirm')) this.startShift();
      return;
    }

    if (this.state === 'dead') {
      if (this.deadDelay > 0) {
        this.deadDelay -= dt;
        if (this.deadDelay <= 0) this.ui.show('#dead', true);
      }
      return;
    }

    if (this.state === 'won') {
      // the ceremony runs itself; the trophy and camera do the work
      return;
    }

    // ---- playing ----
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) { this.winShift(); return; }

    // spawning
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      let active = 0;
      for (const c of this.tree.getNodesInGroup('customer')) {
        if (c.state === 'walking' || c.state === 'waiting') active++;
      }
      if (active < this.maxActive) {
        const spawned = this.spawnCustomer(active);
        this.spawnT = spawned ? this.tree.random.randfRange(this.spawnGapMin, this.spawnGapMax) : 1.0;
      } else {
        this.spawnT = 1.0;
      }
    }

    const hero = this.hero;
    const brewDist = Math.hypot(hero.position.x - this.room.brewSpot.x, hero.position.z - this.room.brewSpot.z);
    const inBrewZone = brewDist < this.brewRadius;
    const pourJust = Input.isActionJustPressed('pour');
    const pourHeld = Input.isActionPressed('pour');

    if (this.brew) {
      // ---- brewing at the urn: press again inside the green zone, or it boils over ----
      const b = this.brew;
      b.t += dt;
      const t01 = Math.min(b.t / this.brewTime, 1);
      this.addHp(this.brewTrickle * dt);
      hero.brewLean = 1;
      hero.pouring = 0;
      hero.canMove = false;
      this.room.setBrew(t01, true);
      this.urnSteam.rate = 4 + t01 * 16;
      this.brewStream.rate = 95;
      this.aimStream(this.brewOpts, this._brewPos, this.room.spoutTip, hero.getMouthWorld());

      this.bubAcc += dt;
      if (this.bubAcc > 0.3) {
        this.bubAcc = 0;
        this.tree.playSound('bubble', { pitch: 0.85 + Math.random() * 0.5, volume: 0.7 });
      }

      this.ui.show('#brewwrap', true);
      this.ui.style('#brewFill', 'width', `${t01 * 100}%`);
      const inGreen = t01 >= this.greenLo && t01 <= this.greenHi;
      this.ui.set('#hint', inGreen ? 'NOW — press SPACE!' : 'brewing… watch the pressure');

      if (pourJust && b.t > 0.2) {
        if (inGreen) {
          // a clean catch: the bonus pour
          this.addHp(this.brewBonus);
          this.tree.playSound('perfect');
          const p = hero.getMouthWorld();
          this.steam.burst(p, 9, { color: '#ffd98a', size: 0.05, life: 0.7, vy: 0.5, gravity: -0.3, spread: 0.15, opacity: 0.95 });
          this.steam.burst(p, 6, { color: '#6a3d1e', size: 0.08, life: 0.5, vy: 0.3, gravity: -2, spread: 0.15, opacity: 0.7 });
          hero.setMood('happy');
          this.moodTimer = 0.9;
          this.endBrew();
        } else if (t01 < this.greenLo) {
          // caught too early: a weak pot, only the trickle kept
          this.tree.playSound('glug', { pitch: 0.7 });
          hero.setMood('worried');
          this.moodTimer = 0.7;
          this.endBrew();
        } else {
          // caught late but not yet boiled: scalded (never fatal on its own)
          this.addHp(-12, true);
          hero.stunned = 0.5;
          this.tree.playSound('hiss');
          this.flashT = 0.4;
          hero.setMood('worried');
          this.moodTimer = 0.9;
          this.endBrew();
        }
      } else if (t01 >= 1) {
        this.boilOver();
        return;
      }
    } else {
      // ---- free: move, pour, or start a brew ----
      hero.brewLean = 0;
      hero.canMove = true;
      this.ui.show('#brewwrap', false);

      if (pourJust && inBrewZone) {
        this.brew = { t: 0 };
        this.tree.playSound('hiss', { at: new THREE.Vector3(this.room.brewSpot.x, 1.2, this.room.brewSpot.z) });
        return;
      }

      const canPourHere = hero.position.z > -1.7;
      const target = canPourHere ? this.findPourTarget() : null;

      if (pourHeld && target && this.hp > 0.6) {
        // ---- pouring himself into a cup ----
        let amount = this.pourRate * dt;
        if (amount > this.hp) amount = this.hp;
        this.hp -= amount;
        hero.setFill(this.hp / this.hpMax);
        if (this.hp <= 0.05) {
          // he poured himself out: dry to the dregs
          this.pourTargetRef = target;
          this.die('dry');
          return;
        }
        target.fill += amount;
        target.setCupFill(target.fill, target.fill >= target.target - this.serveTol);
        hero.pouring = 1;
        this.pourTargetRef = target;
        this.wasPouring = true;
        this.pourStream.rate = 85;
        this.aimStream(this.pourOpts, this._pourPos, hero.getSpoutWorld(), target.getCupMouthWorld());

        this.splashAcc += dt;
        if (this.splashAcc > 0.12) {
          this.splashAcc = 0;
          this.steam.burst(target.getCupMouthWorld(), 2, { color: '#7a4a26', size: 0.05, life: 0.35, gravity: -1.5, vy: 0.25, spread: 0.12, opacity: 0.8 });
        }
        this.glugAcc += dt;
        if (this.glugAcc > 0.2) {
          this.glugAcc = 0;
          this.tree.playSound('glug', { pitch: 0.85 + Math.random() * 0.4, volume: 0.6 });
        }

        if (target.fill >= this.overflowFill) {
          // he poured too much of himself into the cup: it runs over — and so does he
          const p = target.getCupMouthWorld();
          this.steam.burst(p, 20, { color: '#6a3d1e', size: 0.13, life: 1.0, vy: 0.4, gravity: -2.5, spread: 0.45, opacity: 0.85 });
          this.pourTargetRef = target;
          this.die('spill');
          return;
        }

        const ready = target.fill >= target.target - this.serveTol;
        this.ui.set('#hint', target.fill > 90 ? 'STOP! nearly overflowing!'
          : ready ? 'good — let go to serve!'
          : `hold SPACE — ${Math.round(target.fill)} / ${target.target} · let go in the green`);
      } else {
        if (this.wasPouring) this.tryServe(this.pourTargetRef);
        this.wasPouring = false;
        hero.pouring = 0;
        this.pourStream.rate = 0;

        // contextual hints
        let hint;
        if (target) {
          hint = 'hold SPACE to pour into the cup';
        } else if (inBrewZone) {
          hint = this.hp < this.hpMax * 0.95 ? 'press SPACE to brew at the urn' : 'you are full — go serve someone!';
        } else if (this.hp < this.hpMax * 0.25) {
          hint = 'running dry! brew at the brass urn (back left)';
        } else {
          hint = 'keep the cups full — brew yourself to stay alive';
        }
        this.ui.set('#hint', hint);
      }
    }

    // mood drifts back to normal unless a happy moment is still playing
    if (this.moodTimer > 0) {
      this.moodTimer -= dt;
    } else if (!hero.dead) {
      hero.setMood(this.hp < this.hpMax * 0.3 ? 'worried' : 'ok');
    }

    this.updateHud();
  }

  endBrew() {
    this.brew = null;
    this.brewStream.rate = 0;
    this.room.setBrew(0, false);
    this.urnSteam.rate = 1.6;
    this.hero.brewLean = 0;
  }
}