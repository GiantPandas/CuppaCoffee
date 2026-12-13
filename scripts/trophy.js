// The end-of-shift trophy: polished gold on a walnut base, with an engraved brass
// plate carrying the number of cups Cuppa poured. It still holds coffee, and it steams.
import * as THREE from 'three';
import { Node3D } from 'draum';
import { brassPlateTexture } from './textures.js';

export class Trophy extends Node3D {
  cups = 0;

  ready() {
    const gold = new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.24, metalness: 0.95, side: THREE.DoubleSide });
    const goldDark = new THREE.MeshStandardMaterial({ color: '#a87c2c', roughness: 0.32, metalness: 0.95 });
    const walnut = new THREE.MeshStandardMaterial({ color: '#4a3120', roughness: 0.55 });
    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      this.add(m);
      return m;
    };

    // base + steps
    add(new THREE.BoxGeometry(0.42, 0.1, 0.42), walnut, 0, 0.05, 0);
    add(new THREE.BoxGeometry(0.34, 0.03, 0.34), goldDark, 0, 0.115, 0);
    add(new THREE.CylinderGeometry(0.13, 0.16, 0.05, 24), walnut, 0, 0.155, 0);
    // stem
    add(new THREE.CylinderGeometry(0.032, 0.05, 0.16, 14), gold, 0, 0.26, 0);
    add(new THREE.SphereGeometry(0.055, 16, 12), goldDark, 0, 0.33, 0);
    // bowl, lathed from a profile
    const pts = [
      new THREE.Vector2(0.015, 0), new THREE.Vector2(0.09, 0.005), new THREE.Vector2(0.115, 0.04),
      new THREE.Vector2(0.085, 0.09), new THREE.Vector2(0.055, 0.13), new THREE.Vector2(0.09, 0.17),
      new THREE.Vector2(0.16, 0.24), new THREE.Vector2(0.195, 0.33), new THREE.Vector2(0.2, 0.42),
      new THREE.Vector2(0.185, 0.48), new THREE.Vector2(0.172, 0.5),
    ];
    add(new THREE.LatheGeometry(pts, 36), gold, 0, 0.36, 0);
    // handles: half-rings bulging outward at the bowl's widest upper wall, ends
    // meeting it (raised from 0.62 where they floated clear of the profile — note)
    for (const s of [-1, 1]) {
      const h = add(new THREE.TorusGeometry(0.075, 0.017, 10, 22, Math.PI), gold, s * 0.185, 0.74, 0);
      h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    }
    // the coffee it still holds
    add(new THREE.CylinderGeometry(0.168, 0.168, 0.01, 26),
      new THREE.MeshStandardMaterial({ color: '#5c3317', roughness: 0.2, emissive: '#2a1408', emissiveIntensity: 0.5 }), 0, 0.8, 0);
    // engraved plate on the base front
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18),
      new THREE.MeshStandardMaterial({ map: brassPlateTexture(this.cups), metalness: 0.55, roughness: 0.38 }));
    plate.position.set(0, 0.052, 0.212);
    this.add(plate);

    this.scale.setScalar(0.78);
    this.time = 0;
    this.sparkAcc = 0;
    this._v = new THREE.Vector3();
    const steam = this.tree.find('Steam');
    if (steam) {
      this.steamEmitter = steam.addEmitter({
        getPos: () => this.localToWorld(this._v.set(0, 0.84, 0)),
        rate: 2.4,
        opts: { size: 0.1, life: 1.1, vy: 0.26, spread: 0.05, opacity: 0.3, color: '#e9dcc6' },
      });
    }
  }

  exitTree() {
    if (this.steamEmitter) this.steamEmitter.stop();
  }

  process(dt) {
    this.time += dt;
    // No self-spin here: the ceremony camera orbits the trophy (0.42 rad/s), and a
    // second rotation on the object at a similar rate put two motions in frame that
    // disagreed — parts looked anchored while others carried the camera (notes #9/#10).
    // One motion source: the orbit. The plate faces the orbit's starting side anyway.
    // gold sparkles drifting off the rim
    this.sparkAcc += dt;
    const steam = this.tree.find('Steam');
    if (steam && this.sparkAcc > 0.4) {
      this.sparkAcc = 0;
      const a = Math.random() * Math.PI * 2;
      const p = this.localToWorld(new THREE.Vector3(Math.sin(a) * 0.16, 0.82, Math.cos(a) * 0.16));
      steam.burst(p, 2, { color: '#ffd98a', size: 0.045, life: 0.8, vy: 0.35, gravity: -0.25, spread: 0.1, opacity: 0.9 });
    }
  }
}