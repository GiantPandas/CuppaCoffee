// The café itself: floor, walls, the barista riser, the main counter, the back bar with
// the brass brew urn (interactive), a chrome espresso machine and grinder (scenery),
// menu board, night window, shelves, lamps, door, pastry dome and corner plant.
// Everything is built from raw three.js primitives with shared procedural textures.
import * as THREE from 'three';
import { Node3D } from 'draum';
import { woodTexture, plasterTexture, menuTexture, nightTexture, ringArtTexture } from './textures.js';

export class CafeRoom extends Node3D {
  // where ShiftManager checks for brewing and aims the espresso stream
  brewSpot = { x: -3.05, z: -2.85 };
  spoutTip = new THREE.Vector3(-3.05, 1.1, -3.18);
  wandTip = new THREE.Vector3(-0.9, 1.0, -3.48);
  urnVent = new THREE.Vector3(-3.05, 1.88, -3.6);

  ready() {
    const floorTex = woodTexture('floor', '#7a4f2e', '#43290f', 7, 99);
    floorTex.repeat.set(5, 4);
    const deckTex = woodTexture('deck', '#8a5f3a', '#553418', 5, 202);
    deckTex.repeat.set(3, 1.4);
    const panelTex = woodTexture('panel', '#5a3a22', '#33200e', 6, 303);
    panelTex.repeat.set(2, 1);
    const barTex = woodTexture('bar', '#4a3120', '#2a1a0c', 5, 404);
    barTex.repeat.set(3, 1);

    const M = {
      floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78 }),
      deck: new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.75 }),
      panel: new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.7 }),
      bar: new THREE.MeshStandardMaterial({ map: barTex, roughness: 0.72 }),
      plaster: new THREE.MeshStandardMaterial({ map: plasterTexture(), roughness: 0.95 }),
      ceiling: new THREE.MeshStandardMaterial({ color: '#33241a', roughness: 0.9 }),
      beam: new THREE.MeshStandardMaterial({ color: '#2c1e14', roughness: 0.85 }),
      stone: new THREE.MeshStandardMaterial({ color: '#e8dcc6', roughness: 0.35 }),
      walnut: new THREE.MeshStandardMaterial({ color: '#4a3120', roughness: 0.65 }),
      trimWood: new THREE.MeshStandardMaterial({ color: '#8a5f3a', roughness: 0.6 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#c7ccd2', roughness: 0.26, metalness: 0.85 }),
      copper: new THREE.MeshStandardMaterial({ color: '#b87352', roughness: 0.32, metalness: 0.9 }),
      brass: new THREE.MeshStandardMaterial({ color: '#c9a44e', roughness: 0.3, metalness: 0.9 }),
      darkMetal: new THREE.MeshStandardMaterial({ color: '#3a3f45', roughness: 0.4, metalness: 0.6 }),
      black: new THREE.MeshStandardMaterial({ color: '#20242a', roughness: 0.45 }),
      ceramic: new THREE.MeshStandardMaterial({ color: '#faf4e8', roughness: 0.35 }),
      coffee: new THREE.MeshStandardMaterial({ color: '#5c3317', roughness: 0.3, emissive: '#2a1408', emissiveIntensity: 0.4 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#eaf2f2', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false }),
      terracotta: new THREE.MeshStandardMaterial({ color: '#b56a4a', roughness: 0.8 }),
      leafA: new THREE.MeshStandardMaterial({ color: '#4a7a3e', roughness: 0.8 }),
      leafB: new THREE.MeshStandardMaterial({ color: '#5f9450', roughness: 0.8 }),
      soil: new THREE.MeshStandardMaterial({ color: '#2e1f14', roughness: 1 }),
      shadeGreen: new THREE.MeshStandardMaterial({ color: '#2e4034', roughness: 0.5, side: THREE.DoubleSide }),
      bulb: new THREE.MeshStandardMaterial({ color: '#fff2d8', emissive: '#ffd9a0', emissiveIntensity: 2.6, roughness: 0.4 }),
      chalkWood: new THREE.MeshStandardMaterial({ color: '#6a4a2e', roughness: 0.6 }),
    };

    const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = false, recv = false) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = cast;
      m.receiveShadow = recv;
      this.add(m);
      return m;
    };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const cyl = (rt, rb, h, s = 20) => new THREE.CylinderGeometry(rt, rb, h, s);

    // ---------- room shell ----------
    add(new THREE.PlaneGeometry(11.2, 9.1), M.floor, 0, 0, 0.25, -Math.PI / 2, 0, 0, false, true);
    add(new THREE.PlaneGeometry(11.2, 3.3), M.plaster, 0, 1.65, -4.3, 0, 0, 0, false, true);
    add(new THREE.PlaneGeometry(9.1, 3.3), M.plaster, -5.6, 1.65, 0.25, 0, Math.PI / 2, 0, false, true);
    add(new THREE.PlaneGeometry(9.1, 3.3), M.plaster, 5.6, 1.65, 0.25, 0, -Math.PI / 2, 0, false, true);
    add(new THREE.PlaneGeometry(11.2, 9.1), M.ceiling, 0, 3.3, 0.25, Math.PI / 2);
    add(box(11.2, 0.16, 0.24), M.beam, 0, 3.2, -1.7);
    add(box(11.2, 0.16, 0.24), M.beam, 0, 3.2, 1.3);
    // wainscot + trim on the three walls
    add(box(11.2, 1.0, 0.08), M.walnut, 0, 0.5, -4.25, 0, 0, 0, false, true);
    add(box(11.2, 0.05, 0.11), M.trimWood, 0, 1.02, -4.25);
    add(box(0.08, 1.0, 9.1), M.walnut, -5.55, 0.5, 0.25);
    add(box(0.11, 0.05, 9.1), M.trimWood, -5.55, 1.02, 0.25);
    add(box(0.08, 1.0, 9.1), M.walnut, 5.55, 0.5, 0.25);
    add(box(0.11, 0.05, 9.1), M.trimWood, 5.55, 1.02, 0.25);

    // ---------- the barista riser (Cuppa stands on it) ----------
    add(box(8.4, 0.26, 2.92), M.deck, -0.3, 0.13, -1.84, 0, 0, 0, true, true);
    add(box(8.4, 0.28, 0.05), M.trimWood, -0.3, 0.14, -0.395);

    // ---------- main counter ----------
    add(box(7.4, 0.07, 0.8), M.stone, 0, 0.625, 0.05, 0, 0, 0, true, true); // top, y=0.66, face z=0.45
    // front panel stands 1cm proud of the stone lip (face z=0.46) and is inset 2cm at
    // each end (x ±3.68 vs the slab's ±3.7): every face plane in this corner is now
    // distinct — the old flush panel/slab faces were the tabletop-edge shimmer, and
    // their shared side plane was the fight at the left leg
    add(box(7.36, 0.56, 0.05), M.panel, 0, 0.34, 0.435);                      // front panel, face z=0.46
    for (let i = 0; i < 15; i++) {                                            // vertical slats
      add(box(0.1, 0.48, 0.02), M.trimWood, -3.36 + i * 0.48, 0.34, 0.47);    // face z=0.48
    }
    // end caps top out at y=0.62, inside the slab's thickness (0.59..0.66), and their
    // front sits well behind every panel plane (face z=0.43)
    add(box(0.07, 0.62, 0.76), M.walnut, -3.685, 0.31, 0.05);
    add(box(0.07, 0.62, 0.76), M.walnut, 3.685, 0.31, 0.05);

    // ---------- back bar ----------
    add(box(9.6, 0.9, 0.7), M.bar, -0.2, 0.45, -3.7, 0, 0, 0, false, true);
    add(box(9.8, 0.06, 0.78), M.stone, -0.2, 0.93, -3.7, 0, 0, 0, false, true); // top y=0.96
    for (let i = 0; i < 9; i++) {
      add(box(0.5, 0.7, 0.03), M.trimWood, -4.4 + i * 1.1, 0.45, -3.335);
    }

    // ---------- the brass brew urn (interactive) at x=-3.05 ----------
    const UX = -3.05, UZ = -3.6;
    add(cyl(0.3, 0.32, 0.05, 28), M.darkMetal, UX, 0.985, UZ);
    add(cyl(0.25, 0.25, 0.6, 30), M.brass, UX, 1.31, UZ, 0, 0, 0, true);
    add(new THREE.TorusGeometry(0.252, 0.022, 10, 34), M.copper, UX, 1.06, UZ, Math.PI / 2);
    add(new THREE.TorusGeometry(0.252, 0.022, 10, 34), M.copper, UX, 1.54, UZ, Math.PI / 2);
    const dome = add(new THREE.SphereGeometry(0.25, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.brass, UX, 1.61, UZ);
    dome.scale.y = 0.62;
    add(cyl(0.028, 0.028, 0.07, 12), M.darkMetal, UX, 1.79, UZ);
    add(new THREE.SphereGeometry(0.045, 14, 10), M.brass, UX, 1.84, UZ);
    // glow ring at the base — brightens while brewing
    this.urnGlowMat = new THREE.MeshStandardMaterial({ color: '#ff8a4a', emissive: '#ff7a3a', emissiveIntensity: 0.3, roughness: 0.5 });
    add(new THREE.TorusGeometry(0.27, 0.014, 8, 30), this.urnGlowMat, UX, 1.015, UZ, Math.PI / 2);
    // pressure gauge with a live needle
    add(cyl(0.075, 0.075, 0.03, 20), M.ceramic, UX, 1.42, UZ + 0.245, Math.PI / 2);
    add(new THREE.TorusGeometry(0.075, 0.012, 8, 22), M.brass, UX, 1.42, UZ + 0.25);
    const needleGeo = box(0.013, 0.072, 0.008);
    needleGeo.translate(0, 0.03, 0); // pivot at the gauge centre
    this.gaugeNeedle = add(needleGeo, M.black, UX, 1.42, UZ + 0.265);
    this.gaugeNeedle.rotation.z = 2.4;
    // the tap: pipe out of the body, elbow, down-spout over the brew spot
    add(cyl(0.032, 0.032, 0.17, 14), M.copper, UX, 1.24, UZ + 0.335, Math.PI / 2);
    add(new THREE.SphereGeometry(0.048, 14, 12), M.copper, UX, 1.24, UZ + 0.42);
    add(cyl(0.026, 0.026, 0.13, 12), M.brass, UX, 1.175, UZ + 0.42);
    // little lever on the tap
    add(cyl(0.014, 0.014, 0.11, 8), M.darkMetal, UX + 0.09, 1.31, UZ + 0.38);
    add(new THREE.SphereGeometry(0.028, 10, 8), M.black, UX + 0.09, 1.37, UZ + 0.38);

    // ---------- chrome espresso machine (scenery) at x=-1.3 ----------
    const EX = -1.3;
    add(box(0.72, 0.46, 0.44), M.chrome, EX, 1.19, -3.62, 0, 0, 0, true);
    add(box(0.74, 0.06, 0.46), M.copper, EX, 1.3, -3.62);
    add(box(0.66, 0.04, 0.4), M.chrome, EX, 1.44, -3.62);
    add(cyl(0.042, 0.038, 0.065, 14), M.ceramic, EX - 0.15, 1.49, -3.6);
    add(cyl(0.042, 0.038, 0.065, 14), M.ceramic, EX + 0.12, 1.49, -3.66);
    add(cyl(0.06, 0.06, 0.11, 16), M.chrome, EX - 0.12, 1.05, -3.42);           // group head
    add(cyl(0.024, 0.024, 0.2, 10), M.black, EX - 0.12, 1.0, -3.3, Math.PI / 2); // portafilter handle
    add(cyl(0.013, 0.013, 0.3, 8), M.chrome, EX + 0.32, 1.12, -3.5, 0, 0, -0.55); // steam wand
    add(box(0.62, 0.035, 0.22), M.darkMetal, EX, 0.975, -3.42);                  // drip tray
    add(cyl(0.055, 0.055, 0.025, 16), M.ceramic, EX + 0.15, 1.3, -3.395, Math.PI / 2); // gauge
    for (let i = 0; i < 3; i++) {
      const cols = ['#e85a4a', '#8be07c', '#e8c05a'];
      add(new THREE.SphereGeometry(0.022, 10, 8),
        new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.55, roughness: 0.4 }),
        EX - 0.24 + i * 0.09, 1.38, -3.395);
    }
    add(box(0.6, 0.015, 0.02),
      new THREE.MeshStandardMaterial({ color: '#ff9a5a', emissive: '#ff8a4a', emissiveIntensity: 1.1 }),
      EX, 0.99, -3.405); // warm under-glow

    // ---------- coffee grinder at x=-0.35 ----------
    add(box(0.24, 0.42, 0.28), M.darkMetal, -0.35, 1.17, -3.66, 0, 0, 0, true);
    add(cyl(0.13, 0.09, 0.24, 18), M.glass, -0.35, 1.5, -3.66);
    add(cyl(0.1, 0.08, 0.13, 16), M.coffee, -0.35, 1.45, -3.66);
    add(box(0.1, 0.12, 0.06), M.chrome, -0.35, 1.02, -3.48);

    // ---------- chalkboard menu on the back wall ----------
    add(new THREE.PlaneGeometry(2.5, 1.45), new THREE.MeshStandardMaterial({ map: menuTexture(), roughness: 0.9 }), 1.15, 2.3, -4.27);
    add(box(2.66, 0.09, 0.07), M.chalkWood, 1.15, 3.07, -4.26);
    add(box(2.66, 0.09, 0.07), M.chalkWood, 1.15, 1.53, -4.26);
    add(box(0.09, 1.62, 0.07), M.chalkWood, -0.185, 2.3, -4.26);
    add(box(0.09, 1.62, 0.07), M.chalkWood, 2.485, 2.3, -4.26);
    add(box(2.5, 0.05, 0.14), M.chalkWood, 1.15, 1.47, -4.2); // chalk tray
    add(cyl(0.012, 0.012, 0.07, 8), M.ceramic, 1.0, 1.51, -4.18, 0, 0, Math.PI / 2);
    add(cyl(0.012, 0.012, 0.07, 8), new THREE.MeshStandardMaterial({ color: '#e8c98f', roughness: 0.9 }), 1.3, 1.51, -4.18, 0, 0, Math.PI / 2);

    // ---------- the night window on the back wall right ----------
    add(new THREE.PlaneGeometry(1.7, 1.3), new THREE.MeshStandardMaterial({ map: nightTexture(), roughness: 0.9, emissive: '#22304f', emissiveIntensity: 0.55 }), 3.9, 2.05, -4.27);
    const frameWood = new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 0.6 });
    add(box(1.86, 0.08, 0.09), frameWood, 3.9, 2.74, -4.26);
    add(box(1.86, 0.08, 0.09), frameWood, 3.9, 1.36, -4.26);
    add(box(0.08, 1.46, 0.09), frameWood, 3.05, 2.05, -4.26);
    add(box(0.08, 1.46, 0.09), frameWood, 4.75, 2.05, -4.26);
    add(box(0.05, 1.3, 0.04), frameWood, 3.9, 2.05, -4.24);   // mullions
    add(box(1.7, 0.05, 0.04), frameWood, 3.9, 2.05, -4.24);
    add(box(1.9, 0.06, 0.18), frameWood, 3.9, 1.33, -4.18);   // sill
    // a little plant on the sill
    add(cyl(0.05, 0.04, 0.08, 12), M.terracotta, 4.45, 1.4, -4.15);
    add(new THREE.SphereGeometry(0.07, 10, 8), M.leafA, 4.45, 1.5, -4.15).scale.set(1, 0.75, 1);

    // ---------- framed coffee-ring art above the urn ----------
    for (const [fx, fy, fw, fh, which] of [[-4.75, 2.25, 0.56, 0.68, 0], [-4.12, 2.42, 0.46, 0.56, 1]]) {
      add(box(fw, fh, 0.05), M.chalkWood, fx, fy, -4.26);
      add(new THREE.PlaneGeometry(fw - 0.12, fh - 0.12),
        new THREE.MeshStandardMaterial({ map: ringArtTexture(which), roughness: 0.9 }), fx, fy, -4.225);
    }

    // ---------- pendant lamps over the counter (lights themselves live in the scene) ----------
    for (const px of [-2.2, 0, 2.2]) {
      add(cyl(0.011, 0.011, 0.72, 6), M.darkMetal, px, 2.94, 0.05);
      add(cyl(0.04, 0.04, 0.05, 10), M.brass, px, 2.6, 0.05);
      add(new THREE.ConeGeometry(0.21, 0.23, 24, 1, true), M.shadeGreen, px, 2.52, 0.05);
      add(new THREE.SphereGeometry(0.055, 14, 10), M.bulb, px, 2.45, 0.05);
    }

    // ---------- door + mat on the right wall ----------
    add(box(0.1, 2.2, 0.12), M.walnut, 5.56, 1.1, 1.93);
    add(box(0.1, 2.2, 0.12), M.walnut, 5.56, 1.1, 2.97);
    add(box(0.1, 0.12, 1.16), M.walnut, 5.56, 2.26, 2.45);
    add(box(0.05, 2.1, 0.95), M.bar, 5.585, 1.05, 2.45);
    add(new THREE.SphereGeometry(0.045, 12, 10), M.brass, 5.53, 1.05, 2.85);
    add(new THREE.PlaneGeometry(1.3, 0.9), new THREE.MeshStandardMaterial({ color: '#4a3628', roughness: 1 }), 4.85, 0.012, 2.45, -Math.PI / 2);

    // ---------- shelves on the right wall ----------
    add(box(0.34, 0.05, 2.2), M.trimWood, 5.4, 1.75, 0.7, 0, 0, 0, false, true);
    add(box(0.34, 0.05, 1.7), M.trimWood, 5.4, 2.35, 0.45, 0, 0, 0, false, true);
    const jarContents = [M.coffee, new THREE.MeshStandardMaterial({ color: '#e8d9b8', roughness: 0.9 }), M.leafA];
    [-0.1, 0.5, 1.1].forEach((jz, i) => {
      add(cyl(0.085, 0.085, 0.24, 16), M.glass, 5.4, 1.9, jz);
      add(cyl(0.07, 0.07, 0.15, 14), jarContents[i], 5.4, 1.85, jz);
      add(cyl(0.09, 0.09, 0.03, 16), M.brass, 5.4, 2.035, jz);
    });
    for (let i = 0; i < 3; i++) add(cyl(0.06, 0.05, 0.05, 14), M.ceramic, 5.4, 1.8 + i * 0.055, 1.62);
    add(cyl(0.07, 0.06, 0.1, 12), M.terracotta, 5.4, 2.42, -0.1);
    add(new THREE.SphereGeometry(0.1, 10, 8), M.leafB, 5.4, 2.53, -0.1).scale.set(1, 0.7, 1);
    add(cyl(0.07, 0.07, 0.3, 14), M.glass, 5.4, 2.53, 0.9);
    for (let i = 0; i < 4; i++) add(cyl(0.045, 0.045, 0.03, 12), new THREE.MeshStandardMaterial({ color: '#c99a5e', roughness: 0.7 }), 5.4, 2.42 + i * 0.045, 0.9);

    // ---------- pastry dome on the counter ----------
    add(cyl(0.21, 0.23, 0.025, 26), M.ceramic, 2.95, 0.672, 0.12);
    const croissant = add(new THREE.TorusGeometry(0.075, 0.034, 10, 24, Math.PI * 1.35),
      new THREE.MeshStandardMaterial({ color: '#c98a3e', roughness: 0.55 }), 2.9, 0.705, 0.1);
    croissant.rotation.x = Math.PI / 2;
    const croissant2 = add(new THREE.TorusGeometry(0.055, 0.026, 10, 20, Math.PI * 1.3),
      new THREE.MeshStandardMaterial({ color: '#d99a4e', roughness: 0.55 }), 3.02, 0.7, 0.18);
    croissant2.rotation.x = Math.PI / 2;
    croissant2.rotation.z = 1.2;
    const macCols = ['#d98aa0', '#8ac98a', '#e8d9a0'];
    for (let i = 0; i < 3; i++) {
      add(cyl(0.042, 0.042, 0.028, 14), new THREE.MeshStandardMaterial({ color: macCols[i], roughness: 0.6 }), 2.98, 0.69 + i * 0.03, 0.02);
    }
    const domeGlass = add(new THREE.SphereGeometry(0.23, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.glass, 2.95, 0.685, 0.12);
    domeGlass.renderOrder = 2;
    add(new THREE.SphereGeometry(0.028, 10, 8), M.brass, 2.95, 0.925, 0.12);

    // ---------- tip jar, napkins, sugar on the counter ----------
    add(cyl(0.075, 0.075, 0.17, 18), M.glass, -3.25, 0.745, 0.15);
    for (let i = 0; i < 4; i++) {
      add(cyl(0.032, 0.032, 0.007, 12), M.brass, -3.25 + (i % 2 ? 0.02 : -0.02), 0.68 + i * 0.012, 0.15 + (i % 2 ? 0.015 : -0.01), 0.1 * i, 0, 0.2);
    }
    add(box(0.14, 0.17, 0.09), M.darkMetal, -0.55, 0.745, 0.3);
    add(box(0.1, 0.06, 0.02), M.ceramic, -0.55, 0.84, 0.3);
    add(cyl(0.045, 0.045, 0.1, 14), M.glass, 0.35, 0.71, 0.32);
    add(cyl(0.038, 0.038, 0.07, 12), new THREE.MeshStandardMaterial({ color: '#f5efe2', roughness: 0.9 }), 0.35, 0.695, 0.32);
    add(cyl(0.047, 0.047, 0.02, 14), M.darkMetal, 0.35, 0.77, 0.32);

    // ---------- big corner plant, front left ----------
    const PX = -4.9, PZ = 3.5;
    add(cyl(0.22, 0.28, 0.34, 18), M.terracotta, PX, 0.17, PZ, 0, 0, 0, true);
    add(new THREE.TorusGeometry(0.225, 0.03, 8, 22), M.terracotta, PX, 0.33, PZ, Math.PI / 2);
    add(cyl(0.2, 0.2, 0.02, 16), M.soil, PX, 0.32, PZ);
    add(cyl(0.035, 0.045, 0.75, 8), new THREE.MeshStandardMaterial({ color: '#5a4630', roughness: 0.9 }), PX, 0.68, PZ, 0, 0, 0.06);
    const leafGeo = new THREE.SphereGeometry(0.21, 9, 7);
    const leaves = [[0, 1.14, 0.05, 1.15], [0.26, 1.0, -0.1, 0.95], [-0.24, 1.05, 0.12, 1.0], [0.1, 1.32, -0.16, 0.85], [-0.14, 1.28, 0.16, 0.9], [0.02, 0.92, 0.24, 0.8]];
    leaves.forEach(([lx, ly, lz, s], i) => {
      const leaf = add(leafGeo, i % 2 ? M.leafA : M.leafB, PX + lx, ly, PZ + lz, 0.3 * (i % 3), i * 1.3, 0.2, true);
      leaf.scale.set(s, s * 0.62, s);
    });
  }

  /** Live pressure gauge + glow on the brew urn; called by ShiftManager while brewing. */
  setBrew(t01, active) {
    this.gaugeNeedle.rotation.z = 2.4 - t01 * 4.8;
    this.urnGlowMat.emissiveIntensity = active ? 0.5 + t01 * 2.6 : 0.3;
  }
}