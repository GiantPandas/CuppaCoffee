// Steam / splash / sparkle particles: a pool of soft sprites with a few persistent
// emitters (the urn's vent, the hero's rim, the trophy's coffee) and one-shot bursts.
import * as THREE from 'three';
import { Node3D } from 'draum';
import { softCircleTexture } from './textures.js';

const POOL = 170;

export class SteamSystem extends Node3D {
  ready() {
    const tex = softCircleTexture();
    this.particles = [];
    for (let i = 0; i < POOL; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff,
      });
      const s = new THREE.Sprite(mat);
      s.visible = false;
      s.renderOrder = 6;
      this.add(s);
      this.particles.push({ s, alive: false, life: 0, max: 1, vel: new THREE.Vector3(), grav: 0, size: 0.2, grow: 1.4, op: 0.5, phase: 0 });
    }
    this.next = 0;
    this.emitters = [];
    this.time = 0;
  }

  /** One-shot burst of particles at a world point. */
  burst(pos, count, opts = {}) {
    for (let i = 0; i < count; i++) this.emit(pos, opts);
  }

  emit(pos, opts = {}) {
    // round-robin over the pool; reuse the oldest slot when full
    let p = null;
    for (let tries = 0; tries < POOL; tries++) {
      const cand = this.particles[this.next];
      this.next = (this.next + 1) % POOL;
      if (!cand.alive) { p = cand; break; }
    }
    if (!p) { p = this.particles[this.next]; this.next = (this.next + 1) % POOL; }
    const o = opts;
    p.alive = true;
    p.life = 0;
    p.max = (o.life ?? 1.5) * (0.75 + Math.random() * 0.5);
    p.grav = o.gravity ?? 0.25; // steam drifts up gently; splashes use negative gravity
    p.size = (o.size ?? 0.22) * (0.7 + Math.random() * 0.6);
    p.grow = o.grow ?? 1.7;
    p.op = o.opacity ?? 0.5;
    p.phase = Math.random() * Math.PI * 2;
    const spread = o.spread ?? 0.12;
    p.vel.set(
      (o.vx ?? 0) + (Math.random() - 0.5) * spread * 2,
      (o.vy ?? 0.34) + Math.random() * (o.vyJitter ?? 0.18),
      (o.vz ?? 0) + (Math.random() - 0.5) * spread * 2,
    );
    p.s.position.set(pos.x + (Math.random() - 0.5) * (o.jitter ?? 0.06), pos.y + (Math.random() - 0.5) * (o.jitter ?? 0.06), pos.z + (Math.random() - 0.5) * (o.jitter ?? 0.06));
    p.s.material.color.set(o.color ?? '#efe6d8');
    p.s.material.opacity = 0;
    p.s.scale.setScalar(p.size);
    p.s.visible = true;
  }

  /** Persistent emitter: pos is a Vector3 or a getPos() returning one. Returns {stop}. */
  addEmitter(def) {
    const e = { acc: 0, def, stopped: false };
    this.emitters.push(e);
    return {
      stop: () => {
        e.stopped = true;
        const i = this.emitters.indexOf(e);
        if (i >= 0) this.emitters.splice(i, 1);
      },
      get rate() { return def.rate; },
      set rate(v) { def.rate = v; },
    };
  }

  process(dt) {
    this.time += dt;
    for (const e of this.emitters) {
      if (e.stopped) continue;
      e.acc += e.def.rate * dt;
      const pos = typeof e.def.getPos === 'function' ? e.def.getPos() : e.def.pos;
      while (e.acc >= 1) {
        e.acc -= 1;
        if (pos) this.emit(pos, e.def.opts);
      }
    }
    for (const p of this.particles) {
      if (!p.alive) continue;
      p.life += dt;
      const t = p.life / p.max;
      if (t >= 1) {
        p.alive = false;
        p.s.visible = false;
        continue;
      }
      p.vel.y += p.grav * dt;
      p.s.position.x += (p.vel.x + Math.sin(this.time * 2.4 + p.phase) * 0.035) * dt;
      p.s.position.y += p.vel.y * dt;
      p.s.position.z += (p.vel.z + Math.cos(this.time * 2.1 + p.phase) * 0.03) * dt;
      p.s.material.opacity = p.op * Math.sin(Math.PI * t) ** 0.8;
      p.s.scale.setScalar(p.size * (1 + p.grow * t));
    }
  }
}