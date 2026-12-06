import * as THREE from 'three';
import { CITY_CONFIG, blockToWorld } from './CityConfig.js';
import { createBuildingsSystem } from './Buildings_2.js';

function createRoadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#4b5058';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2400; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = '#e5e7eb';
  ctx.lineWidth = 4;
  ctx.setLineDash([22, 22]);
  ctx.beginPath();
  ctx.moveTo(170, 0);
  ctx.lineTo(170, 512);
  ctx.moveTo(342, 0);
  ctx.lineTo(342, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCrosswalkGroup(width, depth) {
  const cw = new THREE.Group();
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const stripes = 8;
  const spacing = width / stripes;
  for (let i = 0; i < stripes; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(spacing * 0.52, 0.05, depth), stripeMat);
    s.position.set(-width * 0.5 + spacing * (i + 0.5), 0.04, 0);
    cw.add(s);
  }
  return cw;
}

function createParkBlockMesh(style, size) {
  const park = new THREE.Group();
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x6ba34e, roughness: 0.9 });
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.88 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe7e2d8, roughness: 0.78 });

  const lawn = new THREE.Mesh(new THREE.BoxGeometry(size, 0.35, size), grassMat);
  lawn.position.y = 0.175;
  lawn.receiveShadow = true;
  park.add(lawn);

  const p1 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.92, 0.08, 6.5), pathMat);
  p1.position.y = 0.36;
  park.add(p1);

  const p2 = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.08, size * 0.92), pathMat);
  p2.position.y = 0.36;
  park.add(p2);

  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(13, 13.5, 0.14, 24), pathMat);
  plaza.position.y = 0.38;
  park.add(plaza);

  if (style === 'arch_square') {
    const pierL = new THREE.Mesh(new THREE.BoxGeometry(4.2, 16, 4.5), stoneMat);
    pierL.position.set(-6.5, 8.3, 0);
    const pierR = new THREE.Mesh(new THREE.BoxGeometry(4.2, 16, 4.5), stoneMat);
    pierR.position.set(6.5, 8.3, 0);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(18.5, 3.8, 5.2), stoneMat);
    lintel.position.set(0, 17.8, 0);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(20, 1.4, 5.8), stoneMat);
    crown.position.set(0, 20.3, 0);
    park.add(pierL, pierR, lintel, crown);
  } else {
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.5, 6.5), stoneMat);
    base.position.y = 2.0;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(2.2, 11, 2.2), stoneMat);
    shaft.position.y = 9.2;
    park.add(base, shaft);
  }

  return park;
}

export function createCitySystem(scene, colliders = [], options = {}) {
  const group = new THREE.Group();
  group.name = 'City_NY_Expanded';

  const step = CITY_CONFIG.blockSize + CITY_CONFIG.avenueWidth;
  const totalSpan = Math.max(CITY_CONFIG.gridBlocksX, CITY_CONFIG.gridBlocksZ) * step + step * 2;

  const roadTex = createRoadTexture();
  roadTex.repeat.set(totalSpan / 36, totalSpan / 36);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.85,
    metalness: 0.05,
  });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(totalSpan, totalSpan), roadMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xc9c5bc, roughness: 0.86 });
  const halfX = Math.floor(CITY_CONFIG.gridBlocksX / 2);
  const halfZ = Math.floor(CITY_CONFIG.gridBlocksZ / 2);

  for (let bx = -halfX; bx <= halfX; bx++) {
    for (let bz = -halfZ; bz <= halfZ; bz++) {
      const center = blockToWorld(bx, bz);
      const parkSpec = CITY_CONFIG.parkBlocks.find((p) => p.bx === bx && p.bz === bz);

      if (parkSpec) {
        const parkMesh = createParkBlockMesh(parkSpec.style, CITY_CONFIG.blockSize);
        parkMesh.position.set(center.x, 0, center.z);
        group.add(parkMesh);
      } else {
        const sw = new THREE.Mesh(
          new THREE.BoxGeometry(CITY_CONFIG.blockSize, 0.3, CITY_CONFIG.blockSize),
          sidewalkMat
        );
        sw.position.set(center.x, 0.15, center.z);
        sw.receiveShadow = true;
        group.add(sw);
      }

      const cwDist = CITY_CONFIG.blockSize * 0.5 + CITY_CONFIG.avenueWidth * 0.5;
      const cwN = createCrosswalkGroup(CITY_CONFIG.avenueWidth * 0.85, 5.2);
      cwN.position.set(center.x, 0, center.z - cwDist);
      group.add(cwN);

      const cwW = createCrosswalkGroup(CITY_CONFIG.avenueWidth * 0.85, 5.2);
      cwW.rotation.y = Math.PI * 0.5;
      cwW.position.set(center.x - cwDist, 0, center.z);
      group.add(cwW);
    }
  }

  const buildingsResult = createBuildingsSystem(group, colliders, options);

  scene.add(group);
  return {
    group,
    step,
    totalSpan,
    builtCount: buildingsResult.builtCount,
  };
}
