// The drawing camera: a slow drift over the title screen, a gentle follow of Cuppa
// during the shift (with a closer framing when he is at the urn), and an orbiting
// close-up of the trophy after a survived shift.
import * as THREE from 'three';
import { Camera3D } from 'draum';

export class CameraRig extends Camera3D {
  fov = 48;
  mode = 'title'; // title | play | ceremony
  ceremonyCenter = new THREE.Vector3(0, 0.98, 0.05);

  ready() {
    this._pos = this.position.clone();
    this._look = new THREE.Vector3(0, 1.0, -0.6);
    this._desiredPos = new THREE.Vector3();
    this._desiredLook = new THREE.Vector3();
    this.time = 0;
    this.orbit = 0.6;
    this.hero = null;
  }

  process(dt) {
    this.time += dt;
    const t = this.time;
    if (!this.hero || !this.hero.getParent()) this.hero = this.tree.find('Cuppa');

    if (this.mode === 'ceremony') {
      this.orbit += dt * 0.42;
      const r = 1.65;
      this._desiredPos.set(
        this.ceremonyCenter.x + Math.sin(this.orbit) * r,
        this.ceremonyCenter.y + 0.5,
        this.ceremonyCenter.z + Math.cos(this.orbit) * r,
      );
      this._desiredLook.copy(this.ceremonyCenter);
    } else if (this.mode === 'title') {
      const a = t * 0.1;
      this._desiredPos.set(Math.sin(a) * 2.2, 2.45 + Math.sin(t * 0.13) * 0.12, 4.7 + Math.cos(a) * 0.5);
      this._desiredLook.set(0, 1.35, -1.4);
    } else {
      // play: follow Cuppa gently; lean in toward the urn when he brews there
      const hx = this.hero ? this.hero.position.x : 0;
      const hz = this.hero ? this.hero.position.z : -1.2;
      const brewing = hx < -2.0 && hz < -2.0;
      if (brewing) {
        this._desiredPos.set(-0.6, 2.6, 3.4);
        this._desiredLook.set(-2.7, 1.0, -2.7);
      } else {
        const fx = THREE.MathUtils.clamp(hx * 0.45, -1.5, 1.5);
        this._desiredPos.set(2.4 + fx * 0.35, 3.35, 5.7);
        this._desiredLook.set(fx, 0.85, -0.9);
      }
    }

    const k = this.mode === 'ceremony' ? 3 : this.mode === 'title' ? 1.2 : 2.2;
    this._pos.lerp(this._desiredPos, 1 - Math.exp(-k * dt));
    this._look.lerp(this._desiredLook, 1 - Math.exp(-(k + 0.6) * dt));
    this.position.copy(this._pos);
    this.lookAt(this._look);
  }
}