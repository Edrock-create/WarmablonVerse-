export const gameInput = {
  movement: { x: 0, y: 0 },
  keyboard: { x: 0, y: 0 },
  sprint: false,
  runToggle: false,
  crouch: false,
  look: { x: 0, y: 0.14 },
  camZoom: 1.0, // 0.65 (close) .. 1.95 (wide)
  liveCamYaw: 0, // updated every frame by CameraRig for camera-relative movement
  actions: {
    interact: false,
    pulse: false,
    jumpQueued: false,
    interactQueued: false,
    pulseQueued: false,
    mindCheckQueued: false,
  },
};

/** Returns combined touch + keyboard movement clamped to length 1. */
export function getMoveVector(): { x: number; y: number; mag: number } {
  const x = gameInput.movement.x + gameInput.keyboard.x;
  const y = gameInput.movement.y + gameInput.keyboard.y;
  const mag = Math.hypot(x, y);
  if (mag > 1) {
    return { x: x / mag, y: y / mag, mag: 1 };
  }
  return { x, y, mag };
}
