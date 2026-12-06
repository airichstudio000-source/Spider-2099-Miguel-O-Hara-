import * as THREE from 'three';

export function resolveHorizontalCollision(pos, radius, colliders) {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (pos.y > c.height + 0.5) continue;

    const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = radius - dist;
      pos.x += (dx / dist) * overlap;
      pos.z += (dz / dist) * overlap;
    }
  }
}

export function getGroundHeightAt(x, z, colliders) {
  let highest = 0;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ) {
      if (c.height > highest) highest = c.height;
    }
  }
  return highest;
}

export function findNearestSwingAnchor(fromPos, colliders, maxRange = 95) {
  let best = null;
  let bestScore = Infinity;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.height < 14) continue;
    const anchorY = Math.min(c.height, Math.max(fromPos.y + 18, c.height * 0.78));
    const anchor = new THREE.Vector3(c.center.x, anchorY, c.center.z);
    const d = fromPos.distanceTo(anchor);
    if (d <= maxRange && anchor.y > fromPos.y + 4) {
      const score = d + Math.abs(anchor.y - (fromPos.y + 24)) * 0.5;
      if (score < bestScore) {
        bestScore = score;
        best = anchor;
      }
    }
  }
  return best;
}
