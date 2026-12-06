import * as THREE from 'three';
import { CITY_CONFIG, blockToWorld } from './CityConfig.js';

export function createTreesSystem(scene, options = {}) {
  const group = new THREE.Group();
  group.name = 'Trees_NY_Expanded';

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 3.8, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });

  const crownGeo = new THREE.IcosahedronGeometry(3.2, 1);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x4f8a3b, roughness: 0.82 });

  const trunkMatrices = [];
  const crownMatrices = [];
  const crownColors = [];
  const leafPalette = [0x4f8a3b, 0x5f9c46, 0x3f7830, 0x74a84c];

  const halfX = Math.floor(CITY_CONFIG.gridBlocksX / 2);
  const halfZ = Math.floor(CITY_CONFIG.gridBlocksZ / 2);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let bx = -halfX; bx <= halfX; bx++) {
    for (let bz = -halfZ; bz <= halfZ; bz++) {
      const center = blockToWorld(bx, bz);
      const isPark = CITY_CONFIG.parkBlocks.some((p) => p.bx === bx && p.bz === bz);
      const halfB = CITY_CONFIG.blockSize * 0.5 - 3.2;

      if (isPark) {
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * Math.PI * 2;
          const r = 22 + (i % 4) * 6.5;
          const tx = center.x + Math.cos(a) * r;
          const tz = center.z + Math.sin(a) * r;
          const scale = 0.95 + (i % 5) * 0.14;

          dummy.position.set(tx, 1.9 * scale, tz);
          dummy.scale.set(scale, scale, scale);
          dummy.rotation.set(0, i * 0.7, 0);
          dummy.updateMatrix();
          trunkMatrices.push(dummy.matrix.clone());

          dummy.position.set(tx, 5.4 * scale, tz);
          dummy.scale.set(scale * 1.15, scale * 0.95, scale * 1.15);
          dummy.updateMatrix();
          crownMatrices.push(dummy.matrix.clone());

          color.setHex(leafPalette[i % leafPalette.length]);
          crownColors.push(color.clone());
        }
      } else {
        const perSide = 6;
        for (let s = 0; s < perSide; s++) {
          const offset = -halfB + ((s + 0.5) / perSide) * (halfB * 2);
          const spots = [
            [center.x + offset, center.z - halfB],
            [center.x + offset, center.z + halfB],
            [center.x - halfB, center.z + offset],
            [center.x + halfB, center.z + offset],
          ];
          spots.forEach(([tx, tz], idx) => {
            const hSeed = Math.abs((bx * 17 + bz * 31 + s * 13 + idx * 7) % 5);
            const scale = 0.82 + hSeed * 0.1;

            dummy.position.set(tx, 1.9 * scale, tz);
            dummy.scale.set(scale, scale, scale);
            dummy.rotation.set(0, s + idx, 0);
            dummy.updateMatrix();
            trunkMatrices.push(dummy.matrix.clone());

            dummy.position.set(tx, 5.1 * scale, tz);
            dummy.scale.set(scale * 0.95, scale * 0.88, scale * 0.95);
            dummy.updateMatrix();
            crownMatrices.push(dummy.matrix.clone());

            color.setHex(leafPalette[(bx + bz + s + idx) % leafPalette.length]);
            crownColors.push(color.clone());
          });
        }
      }
    }
  }

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trunkMatrices.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, crownMatrices.length);
  if (options.enableShadows !== false) {
    crowns.castShadow = true;
    crowns.receiveShadow = true;
  }

  trunkMatrices.forEach((m, i) => trunks.setMatrixAt(i, m));
  crownMatrices.forEach((m, i) => {
    crowns.setMatrixAt(i, m);
    crowns.setColorAt(i, crownColors[i]);
  });

  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;

  group.add(trunks, crowns);
  scene.add(group);
  return { group, treeCount: crownMatrices.length };
}
