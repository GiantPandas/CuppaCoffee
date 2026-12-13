// A customer: walks in from the door, waits at a slot with an empty cup and a green
// target line, drains patience, and leaves happy (served) or huffing (ignored).
import * as THREE from 'three';
import { Node3D } from 'draum';

const BODY_COLORS = ['#c26a4a', '#5a7d9a', '#7a9a5a', '#9a6a9a', '#c2a04a', '#6ac2b0', '#b05a6a'];
const HEAD_COLORS = ['#f2d8b8', '#e8c090', '#d8a878', '#c89868', '#f0c8a0'];
const HAT_COLORS = ['#8a4a3a', '#3a5a7a', '#5a7a4a', '#7a5a8a'];
const HAIR_COLORS = ['#3a2a1e', '#5a4630', '#241a12', '#6a5a4a', '#8a6a4a'];
const CUP_S = 1.3; // resting scale of the customer cup: bigger reads from the game camera

export const DOOR = new THREE.Vector3(5.15, 0, 2.45);

export class Customer extends Node3D {
  slotX = 0;
  patience = 24;
  target = 75;      // the fill level they asked for (0..100)
  fill = 0;         // current fill in the same units
  state = 'walking'; // walking | waiting | served | leaving | angry
  speed = 1.55;

  ready() {
    const rnd = () => Math.random(); // seeded through the game clock
    const bodyColor = BODY_COLORS[Math.floor(rnd() * BODY_COLORS.length)];
    const headColor = HEAD_COLORS[Math.floor(rnd() * HEAD_COLORS.length)];
    this.scale.setScalar(0.74 + rnd() * 0.12); // small people, so the counter sightline stays open

    const cloth = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.75 });
    const skin = new THREE.MeshStandardMaterial({ color: headColor, roughness: 0.6 });

    const bodyMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.34, 6, 18), cloth);
    bodyMesh.position.y = 0.47;
    bodyMesh.castShadow = true;
    this.add(bodyMesh);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 18), skin);
    head.position.y = 1.06;
    head.castShadow = true;
    this.add(head);

    // hair cap over the top and back of the head (the camera mostly sees backs)
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.278, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: HAIR_COLORS[Math.floor(rnd() * HAIR_COLORS.length)], roughness: 0.85 }),
    );
    hair.position.set(0, 1.06, -0.02);
    hair.rotation.x = -0.42;
    this.add(hair);

    // eyes on the model's +z face (the node is turned to face the counter when waiting)
    const white = new THREE.MeshStandardMaterial({ color: '#fdfaf2', roughness: 0.35 });
    const dark = new THREE.MeshStandardMaterial({ color: '#241a12', roughness: 0.3 });
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), white);
      w.position.set(sx * 0.1, 1.1, 0.215);
      this.add(w);
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), dark);
      p.position.set(sx * 0.1, 1.1, 0.263);
      this.add(p);
    }

    // a bit of variety: beret or scarf sometimes
    if (rnd() > 0.62) {
      const hat = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 10),
        new THREE.MeshStandardMaterial({ color: HAT_COLORS[Math.floor(rnd() * HAT_COLORS.length)], roughness: 0.8 }));
      hat.scale.set(1, 0.38, 1);
      hat.position.y = 1.29;
      hat.rotation.z = 0.18;
      this.add(hat);
    } else if (rnd() > 0.5) {
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.06, 10, 22),
        new THREE.MeshStandardMaterial({ color: HAT_COLORS[Math.floor(rnd() * HAT_COLORS.length)], roughness: 0.85 }));
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 0.83;
      this.add(scarf);
    }

    // patience bar + cup live in a counter-rotated group so the body can turn toward
    // the camera while the cup stays square on the counter beside them
    this.props = new THREE.Group();
    this.add(this.props);
    this.invS = 1 / this.scale.x; // the cup lives on the counter, not in body scale
    this._qpi = new THREE.Quaternion();
    this._qpi.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    this._cv = new THREE.Vector3();

    this.bar = new THREE.Group();
    this.bar.position.set(0, 1.55, 0);
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.1),
      new THREE.MeshBasicMaterial({ color: '#1a1008', transparent: true, opacity: 0.72, depthWrite: false }));
    this.bar.add(bg);
    const fgGeo = new THREE.BoxGeometry(0.54, 0.068, 0.01);
    fgGeo.translate(0.27, 0, 0); // origin at the left edge so scale.x drains right-to-left
    this.barFillMat = new THREE.MeshBasicMaterial({ color: '#8be07c', depthWrite: false });
    this.barFg = new THREE.Mesh(fgGeo, this.barFillMat);
    this.barFg.position.set(-0.27, 0, 0.012);
    this.bar.add(this.barFg);
    this.bar.renderOrder = 7;
    this.props.add(this.bar);

    // the cup they wait for, on the counter to their side (visible from the camera),
    // in the props frame: world rotation is always π, so local +z maps to world -z.
    // Glass, not ceramic: the coffee column has to be visible through it, or the
    // player cannot read how full the cup is.
    this.cup = new THREE.Group();
    this.cup.position.set(-0.55, 0.66 * this.invS, 0.67);
    this.cup.scale.setScalar(0.001);
    const ceramic = new THREE.MeshStandardMaterial({ color: '#faf4e8', roughness: 0.35 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#e6f2ef', transparent: true, opacity: 0.2, roughness: 0.08, metalness: 0,
      side: THREE.DoubleSide, depthWrite: false,
    });
    const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.088, 0.15, 24, 1, true), glassMat);
    cupBody.position.y = 0.075;
    this.cup.add(cupBody);
    const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.089, 0.082, 0.016, 24), ceramic);
    cupBase.position.y = 0.008;
    this.cup.add(cupBase);
    const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.012, 8, 26), ceramic);
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.y = 0.15;
    this.cup.add(cupRim);
    this.cupLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.087, 1, 20),
      new THREE.MeshStandardMaterial({ color: '#4a2810', roughness: 0.25, emissive: '#3a1f0c', emissiveIntensity: 1.0 }));
    this.cupLiquid.position.y = 0.012;
    this.cup.add(this.cupLiquid);
    // the coffee surface, so fill reads from above too
    this.cupSurface = new THREE.Mesh(new THREE.CircleGeometry(0.0955, 20),
      new THREE.MeshStandardMaterial({ color: '#8a5527', roughness: 0.2, emissive: '#3a1f0c', emissiveIntensity: 0.6 }));
    this.cupSurface.rotation.x = -Math.PI / 2;
    this.cupSurface.visible = false;
    this.cup.add(this.cupSurface);
    // the green line they asked for: brighter, and it pulses once the cup is serveable
    const ringY = 0.015 + (this.target / 100) * 0.13;
    this.ringMat = new THREE.MeshStandardMaterial({ color: '#7cfc9a', emissive: '#4ecf68', emissiveIntensity: 0.85, roughness: 0.4 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.104, 0.009, 8, 28), this.ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ringY;
    this.cup.add(ring);
    this.cupReady = false;
    this.cupMouth = new THREE.Object3D();
    this.cupMouth.position.set(0, 0.14, 0);
    this.cup.add(this.cupMouth);
    this.props.add(this.cup);
    this.setCupFill(0);

    // walk-in start
    this.position.set(DOOR.x, 0, DOOR.z);
    this.rotation.y = Math.atan2(this.slotX - DOOR.x, 0.85 - DOOR.z);
    this.patienceMax = this.patience;
    this.st = 0;
    this.hop = 0;
    this.cupPop = -1;   // >=0 while the cup scales in
    this.cupGone = -1;  // >=0 while the cup fades out
    this.time = 0;
    this._v = new THREE.Vector3();
  }

  setCupFill(f, ready = false) {
    this.fill = f;
    this.cupReady = ready;
    const h = Math.max(0.0005, Math.min(f, 102) / 100 * 0.13);
    this.cupLiquid.scale.y = h;
    this.cupLiquid.position.y = 0.012 + h / 2;
    this.cupSurface.visible = h > 0.004;
    this.cupSurface.position.y = 0.012 + h;
    this.ringMat.emissiveIntensity = ready ? 1.5 : 0.85;
    // a nervous wobble as the cup nears the rim
    this.cup.rotation.z = f > 96 ? Math.sin(this.time * 42) * 0.05 : 0;
  }

  getCupMouthWorld() { return this.cupMouth.getWorldPosition(new THREE.Vector3()); }

  getCupX() { return this.cupMouth.getWorldPosition(this._cv).x; }

  startServe() {
    if (this.state !== 'waiting') return;
    this.state = 'served';
    this.st = 0;
    this.after(0.5, () => this.tree.playSound('sip', { at: this.globalPosition, volume: 0.8 }));
  }

  expire() {
    if (this.state !== 'waiting') return;
    this.state = 'angry';
    this.st = 0;
    this.cupGone = 0;
    this.emit('expired');
    const steam = this.tree.find('Steam');
    if (steam) steam.burst(this.getChest(), 10, { color: '#9a9a9a', size: 0.2, life: 0.9, vy: 0.4, opacity: 0.5 });
  }

  endShift() {
    // last call: everyone drifts out quietly
    if (this.state === 'waiting' || this.state === 'walking') {
      this.state = 'leaving';
      this.st = 0;
      this.cupGone = 0;
    }
  }

  getChest() {
    const v = this.globalPosition;
    v.y += 1.0 * this.scale.x;
    return v;
  }

  process(dt) {
    this.time += dt;
    this.st += dt;
    // keep the props frame square on the world (rotation π) whatever the body does
    this.props.rotation.y = Math.PI - this.rotation.y;
    const cam = this.tree.camera;
    if (cam) {
      this.bar.quaternion.copy(cam.quaternion).premultiply(this._qpi);
    }

    if (this.state === 'walking') {
      this.walkTo(this.slotX, 0.85, this.speed, dt);
      if (Math.hypot(this.position.x - this.slotX, this.position.z - 0.85) < 0.04) {
        this.state = 'waiting';
        this.st = 0;
        this.position.set(this.slotX, 0, 0.85);
        this.rotation.y = Math.PI - 0.42; // turned a touch toward the camera: three-quarter face
        this.cupPop = 0;
      }
    } else if (this.state === 'waiting') {
      this.patience -= dt;
      const frac = Math.max(0, this.patience / this.patienceMax);
      this.barFg.scale.x = Math.max(0.001, frac);
      this.barFillMat.color.set(frac > 0.5 ? '#8be07c' : frac > 0.25 ? '#e8c05a' : '#e86a4a');
      // idle sway and an occasional impatient tap-shift
      this.rotation.z = Math.sin(this.time * 2.2) * 0.03;
      if (frac < 0.25) this.rotation.x = Math.sin(this.time * 9) * 0.04;
      else this.rotation.x = 0;
      if (this.patience <= 0) this.expire();
    } else if (this.state === 'served') {
      // the cup glides up to them, tilts for a sip, happy hop, then out they go
      const k = Math.min(this.st / 0.45, 1);
      const e = 1 - (1 - k) * (1 - k);
      this.cup.position.set(-0.55 + 0.37 * e, (0.66 + 0.24 * e) * this.invS, 0.67 - 0.21 * e);
      this.cup.rotation.x = -0.75 * e;
      // turn to face the room while sipping — the one moment they show their face
      this.rotation.y += (0.35 - this.rotation.y) * (1 - Math.exp(-6 * dt));
      if (this.st > 0.45 && this.st < 0.75) this.position.y = Math.sin((this.st - 0.45) / 0.3 * Math.PI) * 0.09;
      else this.position.y = 0;
      if (this.st > 1.5) { this.state = 'leaving'; this.st = 0; }
    } else if (this.state === 'leaving' || this.state === 'angry') {
      const speed = this.state === 'angry' ? 2.3 : 1.5;
      this.rotation.z = 0;
      this.rotation.x = 0;
      this.walkTo(DOOR.x, DOOR.z, speed, dt);
      if (Math.hypot(this.position.x - DOOR.x, this.position.z - DOOR.z) < 0.15) {
        this.queueFree();
        return;
      }
    }

    // cup pop-in / fade-out
    if (this.cupPop >= 0 && this.cupPop < 1) {
      this.cupPop = Math.min(1, this.cupPop + dt * 3.4);
      const t = this.cupPop;
      const smooth = t * t * (3 - 2 * t);
      this.cup.scale.setScalar(Math.max(0.001, smooth * (1 + Math.sin(t * Math.PI) * 0.18) * CUP_S));
    }
    if (this.cupGone >= 0 && this.cupGone < 1) {
      this.cupGone = Math.min(1, this.cupGone + dt * 2.6);
      this.cup.scale.setScalar(Math.max(0.001, CUP_S * (1 - this.cupGone)));
    }
    // the target ring breathes while the cup sits in the serve window
    if (this.state === 'waiting' && this.cupReady) {
      this.ringMat.emissiveIntensity = 1.2 + Math.sin(this.time * 8) * 0.5;
    }
  }

  walkTo(tx, tz, speed, dt) {
    const dx = tx - this.position.x;
    const dz = tz - this.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.02) return;
    const step = Math.min(speed * dt, d);
    this.position.x += (dx / d) * step;
    this.position.z += (dz / d) * step;
    this.rotation.y = Math.atan2(dx, dz);
    this.hop += dt * 8.5;
    if (this.state !== 'served') this.position.y = Math.abs(Math.sin(this.hop)) * 0.05;
  }
}