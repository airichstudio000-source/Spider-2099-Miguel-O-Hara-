import * as THREE from 'three';
import { CITY_CONFIG, blockToWorld } from './CityConfig.js';

function buildVehicleMesh(kind, colorHex) {
  const v = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.25 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.6 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

  if (kind === 'bus') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.8, 10.5), bodyMat);
    body.position.y = 1.85;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.76, 1.05, 9.4), cabinMat);
    glass.position.y = 2.35;
    v.add(body, glass);
  } else if (kind === 'van') {
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.3, 5.8), bodyMat);
    cargo.position.set(0, 1.55, -0.4);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.65, 2.0), bodyMat);
    cab.position.set(0, 1.25, 2.9);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.75, 1.6), cabinMat);
    win.position.set(0, 1.55, 3.0);
    v.add(cargo, cab, win);
  } else {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.95, 4.6), bodyMat);
    lower.position.y = 0.78;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.75, 2.3), cabinMat);
    upper.position.set(0, 1.55, -0.2);
    v.add(lower, upper);
    if (colorHex === 0xfacc15) {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.25, 0.35),
        new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.4 })
      );
      sign.position.set(0, 2.05, 0.2);
      v.add(sign);
    }
  }

  const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.32, 12);
  wheelGeo.rotateZ(Math.PI * 0.5);
  const halfW = kind === 'bus' ? 1.32 : kind === 'van' ? 1.18 : 1.02;
  const zOffsets = kind === 'bus' ? [-3.4, 3.4] : [-1.55, 1.55];
  for (const wx of [-halfW, halfW]) {
    for (const wz of zOffsets) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.45, wz);
      v.add(w);
    }
  }

  return v;
}

export function createVehiclesSystem(scene, options = {}) {
  const group = new THREE.Group();
  group.name = 'Vehicles_NY_Expanded';

  const maxVehicles = options.maxVehicles ?? CITY_CONFIG.mobile.maxActiveVehicles;
  const step = CITY_CONFIG.blockSize + CITY_CONFIG.avenueWidth;
  const halfX = Math.floor(CITY_CONFIG.gridBlocksX / 2);
  const halfZ = Math.floor(CITY_CONFIG.gridBlocksZ / 2);

  const colors = [0xfacc15, 0xfacc15, 0xf8fafc, 0x94a3b8, 0x1e293b, 0xb91c1c, 0x2563eb];
  const vehicles = [];

  for (let i = 0; i < maxVehicles; i++) {
    const alongX = i % 2 === 0;
    const laneIndex = (i * 3) % (CITY_CONFIG.gridBlocksX + 1) - halfX;
    const roadOffset = blockToWorld(laneIndex, 0).x + CITY_CONFIG.blockSize * 0.5 + CITY_CONFIG.avenueWidth * 0.25;

    const kindRoll = i % 10;
    const kind = kindRoll === 0 ? 'bus' : kindRoll < 3 ? 'van' : 'car';
    const colorHex = kind === 'bus' ? 0xe2e8f0 : colors[i % colors.length];

    const mesh = buildVehicleMesh(kind, colorHex);
    const dir = (i % 4 < 2) ? 1 : -1;
    const spanLimit = ((Math.max(halfX, halfZ) + 1) * step);
    const posAlong = (((i * 73) % (spanLimit * 2)) - spanLimit);

    if (alongX) {
      mesh.position.set(posAlong, 0, roadOffset + (dir > 0 ? 4 : -4));
      mesh.rotation.y = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    } else {
      mesh.position.set(roadOffset + (dir > 0 ? -4 : 4), 0, posAlong);
      mesh.rotation.y = dir > 0 ? 0 : Math.PI;
    }

    group.add(mesh);
    vehicles.push({
      mesh,
      alongX,
      dir,
      speed: (kind === 'bus' ? 11 : 15 + (i % 7) * 1.4) * dir,
      limit: spanLimit,
    });
  }

  scene.add(group);

  function update(dt) {
    for (const v of vehicles) {
      if (v.alongX) {
        v.mesh.position.x += v.speed * dt;
        if (v.mesh.position.x > v.limit) v.mesh.position.x = -v.limit;
        if (v.mesh.position.x < -v.limit) v.mesh.position.x = v.limit;
      } else {
        v.mesh.position.z += v.speed * dt;
        if (v.mesh.position.z > v.limit) v.mesh.position.z = -v.limit;
        if (v.mesh.position.z < -v.limit) v.mesh.position.z = v.limit;
      }
    }
  }

  return { group, count: vehicles.length, update };
}
