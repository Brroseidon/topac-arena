// Antalya Açık Dünya Çarpışma (Sliding AABB + Cylinder) ve Sınır Sistemi
export const WORLD_BOUNDS = {
  minX: -132,
  maxX: 132,
  minZ: -108,
  maxZ: 126,
};

export class WorldCollider {
  constructor() {
    this.boxes = [];     // { minX, maxX, minZ, maxZ, maxY }
    this.cylinders = []; // { x, z, r, maxY }
  }

  addBox(cx, cz, width, depth, maxY = 20) {
    const hw = width * 0.5;
    const hd = depth * 0.5;
    this.boxes.push({
      minX: cx - hw,
      maxX: cx + hw,
      minZ: cz - hd,
      maxZ: cz + hd,
      maxY,
    });
  }

  addBoxBounds(minX, maxX, minZ, maxZ, maxY = 20) {
    this.boxes.push({ minX, maxX, minZ, maxZ, maxY });
  }

  addCylinder(x, z, r, maxY = 20) {
    this.cylinders.push({ x, z, r, maxY });
  }

  isClear(x, z, pad = 0.8) {
    if (
      x < WORLD_BOUNDS.minX + pad ||
      x > WORLD_BOUNDS.maxX - pad ||
      z < WORLD_BOUNDS.minZ + pad ||
      z > WORLD_BOUNDS.maxZ - pad
    ) return false;
    for (const b of this.boxes) {
      if (x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) return false;
    }
    for (const c of this.cylinders) {
      if (Math.hypot(x - c.x, z - c.z) < c.r + pad) return false;
    }
    return true;
  }

  resolve(pos, radius = 0.65) {
    // World boundary clamp
    pos.x = Math.max(WORLD_BOUNDS.minX + radius, Math.min(WORLD_BOUNDS.maxX - radius, pos.x));
    pos.z = Math.max(WORLD_BOUNDS.minZ + radius, Math.min(WORLD_BOUNDS.maxZ - radius, pos.z));

    // Iterative sliding resolution so player glides smoothly along corners & walls
    for (let iter = 0; iter < 3; iter++) {
      for (const b of this.boxes) {
        if (pos.y > b.maxY) continue;
        const nearX = Math.max(b.minX, Math.min(b.maxX, pos.x));
        const nearZ = Math.max(b.minZ, Math.min(b.maxZ, pos.z));
        const dx = pos.x - nearX;
        const dz = pos.z - nearZ;
        const d2 = dx * dx + dz * dz;
        if (d2 >= radius * radius) continue;

        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          const push = radius - d;
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
        } else {
          // Inside box: push out along shortest axis
          const dl = Math.abs(pos.x - b.minX);
          const dr = Math.abs(b.maxX - pos.x);
          const dt = Math.abs(pos.z - b.minZ);
          const db = Math.abs(b.maxZ - pos.z);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) pos.x = b.minX - radius;
          else if (m === dr) pos.x = b.maxX + radius;
          else if (m === dt) pos.z = b.minZ - radius;
          else pos.z = b.maxZ + radius;
        }
      }

      for (const c of this.cylinders) {
        if (pos.y > c.maxY) continue;
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const minD = c.r + radius;
        const d = Math.hypot(dx, dz);
        if (d < minD) {
          const nx = d > 1e-4 ? dx / d : 1;
          const nz = d > 1e-4 ? dz / d : 0;
          pos.x = c.x + nx * minD;
          pos.z = c.z + nz * minD;
        }
      }
    }
  }
}
