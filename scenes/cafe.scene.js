// Cuppa: the café scene — lights, environment, and the actors. The room itself is built
// by CafeRoom; the rules live in ShiftManager; the camera is a CameraRig.
import { node, Node3D, WorldEnvironment, SpotLight3D, OmniLight3D } from 'draum';
import { CafeRoom } from '../scripts/cafe.js';
import { SteamSystem } from '../scripts/steam.js';
import { Cuppa } from '../scripts/cuppa.js';
import { CameraRig } from '../scripts/camera_rig.js';
import { ShiftManager } from '../scripts/shift.js';
import { SoundControl } from '../scripts/sound_control.js';
import { Music } from '../scripts/music.js';

export default node(Node3D, { name: 'Cafe' }, [
  node(WorldEnvironment, {
    background: ['#1c130d', '#0c0805'],
    ambientColor: '#ffd9b3',
    ambientEnergy: 0.56,
    groundColor: '#40291a',
    fog: { color: '#1e150e', near: 7, far: 20 },
    environment: 'studio',
    environmentIntensity: 0.22,
    exposure: 1.15,
  }),

  // the warm key light over the counter (the only shadow-caster)
  node(SpotLight3D, {
    name: 'CounterSpot', position: [0, 3.05, 0.35], target: [0, 0.6, -0.1],
    angle: 0.95, energy: 28, color: '#ffd2a0', shadows: true, range: 9,
  }),
  // a pool of warm light on the brew corner
  node(SpotLight3D, {
    name: 'BrewSpot', position: [-3.05, 2.95, -2.3], target: [-3.05, 1.0, -3.3],
    angle: 0.62, energy: 14, color: '#ffc27d', shadows: false, range: 7,
  }),
  // pendant bulbs over the counter (meshes hang at the same spots in CafeRoom)
  node(OmniLight3D, { name: 'PendantL', position: [-2.2, 2.45, 0.05], energy: 4.2, range: 5.4, color: '#ffc98f', shadows: false }),
  node(OmniLight3D, { name: 'PendantC', position: [0, 2.45, 0.05], energy: 4.2, range: 5.4, color: '#ffc98f', shadows: false }),
  node(OmniLight3D, { name: 'PendantR', position: [2.2, 2.45, 0.05], energy: 4.2, range: 5.4, color: '#ffc98f', shadows: false }),
  // cool evening from the window, and a welcome at the door
  node(OmniLight3D, { name: 'WindowGlow', position: [3.7, 2.0, -3.9], energy: 0.9, range: 4.5, color: '#8fb0e8', shadows: false }),
  node(OmniLight3D, { name: 'DoorGlow', position: [5.2, 2.3, 2.45], energy: 0.7, range: 2.8, color: '#ffbe78', shadows: false }),
  // a soft warm accent that follows Cuppa (repositioned by ShiftManager)
  node(OmniLight3D, { name: 'HeroGlow', position: [0.4, 1.45, -0.75], energy: 1.15, range: 2.4, color: '#ffb877', shadows: false }),
  // soft room fills: the foreground floor and the door approach sit outside every
  // other light's reach, and without these they render as a black hole
  node(OmniLight3D, { name: 'RoomFill', position: [1.2, 2.7, 2.9], energy: 2.4, range: 6.5, color: '#ffc98f', shadows: false }),
  node(OmniLight3D, { name: 'LeftFill', position: [-3.6, 2.7, 1.8], energy: 1.1, range: 5.5, color: '#ffc98f', shadows: false }),

  node(CafeRoom, { name: 'Room' }),
  node(SteamSystem, { name: 'Steam' }),
  node(Cuppa, { name: 'Cuppa', position: [0.4, 0.26, -1.2] }),
  node(CameraRig, { name: 'Camera', position: [1.2, 2.6, 5.0], fov: 48 }),
  node(ShiftManager, { name: 'Shift' }),
  node(SoundControl, { name: 'Sound' }),
  node(Music, { name: 'Music' }),
]);