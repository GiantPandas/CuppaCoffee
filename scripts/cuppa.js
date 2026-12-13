// Cuppa: the hero. A glass mug of living coffee — the coffee inside him is his health.
// He walks the staff side of the bar, tilts to pour himself into cups, and leans back
// to catch espresso from the brass urn. This script is his body and puppetry; the
// rules of the shift live in ShiftManager.
import * as THREE from 'three';
import { Node3D, Input } from 'draum';

const DECK_H = 0.26;          // top of the barista riser he stands on
const MUG_H = 0.74;           // his height
const POUR_TILT = 0.62;       // radians of a proper pour lean

export class Cuppa extends Node3D {
  speed = 2.7;
  sprintMul = 1.65;    // hold sprint (Shift / right trigger) to cover ground faster
  minX = -4.1;
  maxX = 3.5;
  minZ = -2.95;
  maxZ = -0.66;

  // driven by ShiftManager / play
  fill = 1;
  pouring = 0;        // 0..1 pour lean amount
  brewLean = 0;       // 0..1 leaning back to be filled
  stunned = 0;
  canMove = true;
  dead = false;

  ready() {
    this.position.y = DECK_H;

    const glass = new THREE.MeshPhysicalMaterial({
      color: '#cfe3df', transparent: true, opacity: 0.34, roughness: 0.1, metalness: 0,
      clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide, depthWrite: false,
    });
    const ceramic = new THREE.MeshStandardMaterial({ color: '#f1e5d1', roughness: 0.45, metalness: 0 });
    const coffee = new THREE.MeshStandardMaterial({
      color: '#4f2c14', roughness: 0.28, metalness: 0.05, emissive: '#200e05', emissiveIntensity: 0.25,
    });
    const dark = new THREE.MeshStandardMaterial({ color: '#2b1c10', roughness: 0.3 });

    // tilt pivot sits at the front bottom edge so he tips over it like a real mug
    this.tiltPivot = new THREE.Group();
    this.tiltPivot.position.set(0, 0, 0.28);
    this.add(this.tiltPivot);
    const body = new THREE.Group();
    body.position.set(0, 0, -0.28);
    this.tiltPivot.add(body);
    this.body = body;

    // glass wall
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, MUG_H, 40, 1, true), glass);
    wall.position.y = MUG_H / 2;
    wall.renderOrder = 3;
    body.add(wall);

    // ceramic base disc (grounds him, casts a shadow)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.055, 36), ceramic);
    base.position.y = 0.028;
    base.castShadow = true;
    body.add(base);

    // ceramic rim: it gives his silhouette a readable outline
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.024, 10, 44), ceramic);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = MUG_H;
    rim.castShadow = true;
    body.add(rim);

    // ceramic handle
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.042, 12, 30, Math.PI * 1.25), ceramic);
    handle.position.set(0.4, 0.44, 0);
    handle.rotation.z = -Math.PI * 0.62;
    handle.castShadow = true;
    body.add(handle);

    // the coffee inside him — his health made visible
    this.liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.278, 1, 34), coffee);
    this.liquid.castShadow = true;
    body.add(this.liquid);
    this.setFill(this.fill);

    // face on the glass: eyes with highlights, a mood mouth, blush
    const eyeGeo = new THREE.SphereGeometry(0.038, 16, 12);
    this.eyes = [];
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, dark);
      eye.position.set(sx * 0.115, 0.53, 0.295);
      body.add(eye);
      this.eyes.push(eye);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.35 }));
      glint.position.set(sx * 0.115 + 0.015, 0.545, 0.325);
      body.add(glint);
      eye.userData.glint = glint; // Object3D userData is fine on raw three objects
    }
    // X eyes for the dead
    this.xEyes = new THREE.Group();
    this.xEyes.visible = false;
    for (const sx of [-1, 1]) {
      for (const a of [Math.PI / 4, -Math.PI / 4]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.016), dark);
        bar.position.set(sx * 0.115, 0.53, 0.31);
        bar.rotation.z = a;
        this.xEyes.add(bar);
      }
    }
    body.add(this.xEyes);

    const mouthGeo = new THREE.TorusGeometry(0.055, 0.013, 8, 20, Math.PI);
    this.mouths = {};
    const smile = new THREE.Mesh(mouthGeo, dark);
    smile.rotation.z = Math.PI; // lower half: a smile
    smile.position.set(0, 0.44, 0.315);
    const frown = new THREE.Mesh(mouthGeo, dark);
    frown.position.set(0, 0.42, 0.315);
    const flat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.014, 0.014), dark);
    flat.position.set(0, 0.43, 0.315);
    const oh = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), dark);
    oh.scale.set(1, 1.25, 0.5);
    oh.position.set(0, 0.43, 0.31);
    this.mouths = { happy: smile, worried: frown, focus: flat, sip: oh };
    for (const m of Object.values(this.mouths)) { m.visible = false; body.add(m); }

    this.blushMat = new THREE.MeshStandardMaterial({ color: '#e88a7a', transparent: true, opacity: 0.5, roughness: 0.8 });
    this.blush = new THREE.Group();
    for (const sx of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CircleGeometry(0.038, 14), this.blushMat);
      b.position.set(sx * 0.19, 0.455, 0.27);
      b.rotation.y = sx * 0.5;
      this.blush.add(b);
    }
    this.blush.visible = false;
    body.add(this.blush);

    // anchors the manager aims streams and steam at
    this.spout = new THREE.Object3D();
    this.spout.position.set(0, MUG_H - 0.01, 0.31);
    body.add(this.spout);
    this.mouthAnchor = new THREE.Object3D();
    this.mouthAnchor.position.set(0, MUG_H, 0);
    body.add(this.mouthAnchor);
    this.steamAnchor = new THREE.Object3D();
    this.steamAnchor.position.set(0, MUG_H + 0.05, 0);
    body.add(this.steamAnchor);

    this.mood = 'ok';
    this.setMood('ok');
    this._v = new THREE.Vector3();
    this.blinkT = 2 + Math.random() * 3;
    this.blinking = 0;
    this.movePhase = 0;
    this.time = 0;
    this.deathT = 0;
    this.fillAtDeath = 1;

    // persistent steam wisps off his rim, rate follows his level
    const steam = this.tree.find('Steam');
    if (steam) {
      this.steamEmitter = steam.addEmitter({
        getPos: () => this.steamAnchor.getWorldPosition(this._v),
        rate: 5,
        opts: { size: 0.19, life: 1.2, vy: 0.32, spread: 0.07, opacity: 0.45, color: '#e9dcc6', jitter: 0.12 },
      });
    }
  }

  setFill(f) {
    this.fill = Math.max(0, Math.min(1, f));
    const h = Math.max(0.001, this.fill * (MUG_H - 0.1));
    this.liquid.scale.y = h;
    this.liquid.position.y = 0.055 + h / 2;
    this.liquid.visible = this.fill > 0.004;
  }

  setMood(m) {
    this.mood = m;
    const dead = m === 'dead';
    this.xEyes.visible = dead;
    for (const e of this.eyes) { e.visible = !dead; if (e.userData.glint) e.userData.glint.visible = !dead; }
    for (const [k, mesh] of Object.entries(this.mouths)) mesh.visible = !dead && k === m;
    this.blush.visible = m === 'happy' || m === 'sip';
  }

  getSpoutWorld() { return this.spout.getWorldPosition(this._v); }
  getMouthWorld() { return this.mouthAnchor.getWorldPosition(this._v.clone()); }
  getSteamWorld() { return this.steamAnchor.getWorldPosition(this._v); }

  die(cause) {
    if (this.dead) return;
    this.dead = true;
    this.cause = cause;
    this.fillAtDeath = this.fill;
    this.deathT = 0;
    this.setMood('dead');
    if (this.steamEmitter) this.steamEmitter.rate = 0;
  }

  reset() {
    this.dead = false;
    this.cause = null;
    this.deathT = 0;
    this.stunned = 0;
    this.pouring = 0;
    this.brewLean = 0;
    this.canMove = true;
    this.fillAtDeath = 1;
    this.tiltPivot.rotation.set(0, 0, 0);
    this.rotation.set(0, 0, 0); // the death topple writes here; a retry must stand him up
    this.position.set(this.position.x, DECK_H, this.position.z);
    this.setMood('ok');
  }

  process(dt) {
    this.time += dt;

    if (this.dead) {
      // topple over and drain out
      this.deathT += dt;
      const k = Math.min(this.deathT / 0.9, 1);
      const ease = 1 - (1 - k) * (1 - k);
      this.rotation.z = -Math.PI / 2 * ease;
      this.position.y = DECK_H - 0.02 * ease;
      this.setFill(this.fillAtDeath * (1 - ease));
      if (k >= 1 && this.deathT < 2) {
        // a last little settle wobble
        this.rotation.z = -Math.PI / 2 + Math.sin((this.deathT - 0.9) * 9) * 0.03 * Math.max(0, 1 - (this.deathT - 0.9));
      }
      return;
    }

    // walking along the bar
    let ax = 0, az = 0;
    if (this.canMove) {
      ax = (Input.isActionPressed('right') ? 1 : 0) - (Input.isActionPressed('left') ? 1 : 0);
      // W/↑ steps into the screen (away from the counter, toward the urn); S/↓ toward it
      az = (Input.isActionPressed('back') ? 1 : 0) - (Input.isActionPressed('forward') ? 1 : 0);
      const len = Math.hypot(ax, az);
      if (len > 1) { ax /= len; az /= len; }
    }
    if (ax || az) {
      const spd = this.speed * (Input.isActionPressed('sprint') ? this.sprintMul : 1);
      this.position.x = THREE.MathUtils.clamp(this.position.x + ax * spd * dt, this.minX, this.maxX);
      this.position.z = THREE.MathUtils.clamp(this.position.z + az * spd * dt, this.minZ, this.maxZ);
      this.movePhase += dt * 9.5 * (spd > this.speed ? 1.3 : 1); // quicker bob while sprinting
      this.position.y = DECK_H + Math.abs(Math.sin(this.movePhase)) * 0.028;
    } else {
      this.position.y += (DECK_H - this.position.y) * (1 - Math.exp(-10 * dt));
      this.movePhase = 0;
    }

    // lean into pours, tip back to be brewed, wobble when stunned
    const pourTarget = POUR_TILT * this.pouring;
    const brewTarget = -0.15 * this.brewLean;
    const cur = this.tiltPivot.rotation.x;
    this.tiltPivot.rotation.x = cur + (pourTarget + brewTarget - cur) * (1 - Math.exp(-12 * dt));
    let zTilt = ax ? -ax * 0.1 : Math.sin(this.time * 1.7) * 0.015;
    if (this.pouring > 0.1) zTilt += Math.sin(this.time * 26) * 0.012 * this.pouring;
    if (this.stunned > 0) {
      this.stunned -= dt;
      zTilt = Math.sin(this.time * 30) * 0.07 * Math.max(0, this.stunned);
    }
    this.tiltPivot.rotation.z += (zTilt - this.tiltPivot.rotation.z) * (1 - Math.exp(-14 * dt));

    // blinking
    this.blinkT -= dt;
    if (this.blinkT <= 0) { this.blinking = 0.13; this.blinkT = 2.2 + Math.random() * 3.6; }
    if (this.blinking > 0) this.blinking -= dt;
    const eyeY = this.blinking > 0 ? 0.12 : 1;
    for (const e of this.eyes) {
      e.scale.y += (eyeY - e.scale.y) * (1 - Math.exp(-25 * dt));
      if (e.userData.glint) e.userData.glint.visible = this.blinking <= 0;
    }
  }
}