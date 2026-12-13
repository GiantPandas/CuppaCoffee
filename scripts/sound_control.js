// The sound panel: a master-volume slider and a mute button. Both drive the
// engine's master scalar (tree.host.audio.volume, 0..1), which scales every new
// playSound / AudioStreamPlayer3D; sounds already looping (the café radio) are
// rescaled live through their group. The setting persists in localStorage.
import { Node3D } from 'draum';

export class SoundControl extends Node3D {
  volume = 0.85; // master scale, 0..1
  muted = false;

  ready() {
    try {
      const saved = JSON.parse(localStorage.getItem('cuppa.sound') ?? 'null');
      if (saved && typeof saved.v === 'number') this.volume = Math.min(1, Math.max(0, saved.v));
      if (saved) this.muted = !!saved.m;
    } catch { /* storage blocked: the defaults stand */ }
    this.apply();

    // onclick / oninput replace any previous handler: ui.html elements persist
    // across scene reloads, and addEventListener would stack a second one
    const btn = document.getElementById('muteBtn');
    const slider = document.getElementById('volSlider');
    if (btn) {
      btn.onclick = () => { this.muted = !this.muted; this.apply(); this.save(); };
    }
    if (slider) {
      slider.oninput = () => {
        this.volume = Number(slider.value) / 100;
        if (this.volume > 0) this.muted = false; // dragging up un-mutes
        this.apply();
        this.save();
      };
    }
  }

  apply() {
    this.tree.host.audio.volume = this.muted ? 0 : this.volume;
    // the engine only samples its master when a sound starts, so anything already
    // looping (the café radio) gets told to rescale itself right now
    for (const m of this.tree.getNodesInGroup('music')) m.applyLevel();
    const btn = document.getElementById('muteBtn');
    const slider = document.getElementById('volSlider');
    if (btn) btn.textContent = this.muted || this.volume === 0 ? '🔇' : '🔊';
    if (slider) slider.value = String(Math.round(this.volume * 100));
  }

  save() {
    try { localStorage.setItem('cuppa.sound', JSON.stringify({ v: this.volume, m: this.muted })); } catch { /* ignore */ }
  }
}