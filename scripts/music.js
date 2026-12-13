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
  }

  // starts the next track; false while audio is locked or buffers are still decoding
  playNext() {
    const src = this.tree.host.audio.play(this.tracks[this.index % this.tracks.length], { volume: this.volume });
    if (!src) return false; // audio locked or buffers still decoding: process() retries
    this.src = src;
    this.index++;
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

  exitTree() {
    this.exitT = true; // orphan any pending chain so a scene reload does not double-play
    this.gen++;
    if (this.src) { try { this.src.stop(); } catch { /* already stopped */ } }
    this.src = null;
  }
}