// The café radio: the tracks in music/ play as a quiet bed under everything else,
// cycling through the playlist forever. Default level is 15% — music stays background;
// the master gain (sound panel) still scales it, so muting really mutes the music too.
// Browsers keep audio off until the first click or key, and the engine decodes files
// asynchronously, so a track only starts once both are ready: process() retries.
import { Node3D } from 'draum';

export class Music extends Node3D {
  volume = 0.15;                 // background bed level, default 15%
  tracks = ['theme1', 'theme2']; // sound names in game.js (the music/ folder)

  ready() {
    this.index = 0;
    this.gen = 0;      // generation guard: a stale onended must not chain a new track
    this.src = null;
    this.gain = null;
    this.addToGroup('music');
  }

  // The engine applies its master scalar once, when a sound starts, so a looping
  // track would freeze its level and ignore the sound panel. Route music through our
  // own gain node instead: SoundControl pushes every panel change to applyLevel().
  playNext() {
    const src = this.tree.host.audio.play(this.tracks[this.index % this.tracks.length], { volume: 1 });
    if (!src) return false; // audio locked or buffers still decoding: process() retries
    this.src = src;
    this.index++;
    const audio = this.tree.host.audio;
    const ctx = audio.listener && audio.listener.context;
    if (ctx) {
      src.disconnect(); // drop the engine's frozen-gain chain; we own the level now
      this.gain = ctx.createGain();
      this.gain.connect(ctx.destination);
      src.connect(this.gain);
    }
    this.applyLevel();
    const gen = ++this.gen;
    src.onended = () => {
      // onended also fires on stop(): only chain while this generation is still alive
      if (gen !== this.gen || this.exitT) return;
      this.src = null;
      this.playNext();
    };
    return true;
  }

  process() {
    if (!this.src && !this.exitT) this.playNext();
  }

  // bed level × live master: the panel's slider and mute move music mid-track
  applyLevel() {
    if (this.gain) this.gain.gain.value = this.volume * this.tree.host.audio.volume;
  }

  exitTree() {
    this.exitT = true; // orphan any pending chain so a scene reload does not double-play
    this.gen++;
    if (this.src) { try { this.src.stop(); } catch { /* already stopped */ } }
    this.src = null;
    if (this.gain) { try { this.gain.disconnect(); } catch { /* gone already */ } }
    this.gain = null;
  }
}