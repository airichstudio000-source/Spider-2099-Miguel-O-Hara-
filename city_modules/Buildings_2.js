import * as THREE from 'three';
import { CITY_CONFIG, blockToWorld } from './CityConfig.js';

function createFacadeTexture(styleIndex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const palettes = [
    { wall: '#c96f53', trim: '#eadbc8', win: '#2d3e50', glint: '#7fa3bf' },
    { wall: '#d6c7b2', trim: '#efe7da', win: '#2b3a4a', glint: '#88a9c3' },
    { wall: '#b88b6a', trim: '#e6d5c1', win: '#243447', glint: '#789cb8' },
    { wall: '#7f98a8', trim: '#cbd5e1', win: '#1e293b', glint: '#93c5fd' },
    { wall: '#c49a76', trim: '#f1e5d1', win: '#293845', glint: '#84a6bf' },
  ];
  const p = palettes[styleIndex % palettes.length];

  ctx.fillStyle = p.wall;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cols = 6;
  const rows = 14;
  const padX = 14;
  const padY = 16;
  const cellW = (canvas.width - padX * 2) / cols;
  const cellH = (canvas.height - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    const y = padY + r * cellH;
    ctx.fillStyle = p.trim;
    ctx.fillRect(0, y + cellH - 5, canvas.width, 3);

    for (let c = 0; c < cols; c++) {
      const x = padX + c * cellW;
      const winW = cellW * 0.56;
      const winH = cellH * 0.58;
      const wx = x + (cellW - winW) * 0.5;
      const wy = y + (cellH - winH) * 0.4;

      ctx.fillStyle = p.trim;
      ctx.fillRect(wx - 2, wy - 2, winW + 4, winH + 4);

      const lit = ((r * 7 + c * 13 + styleIndex) % 11) === 0;
      ctx.fillStyle = lit ? '#fef08a' : p.win;
      ctx.fillRect(wx, wy, winW, winH);

      ctx.fillStyle = lit ? 'rgba(255,255,255,0.35)' : p.glint;
      ctx.beginPath();
      ctx.moveTo(wx + 2, wy + winH - 2);
      ctx.lineTo(wx + winW * 0.65, wy + 2);
      ctx.lineTo(wx + winW * 0.85, wy + 2);
      ctx.lineTo(wx + winW * 0.2, wy + winH - 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStorefrontBand(width, depth, styleIndex) {
  const g = new THREE.Group();
  const awningColors = [0x15803d, 0xb91c1c, 0x1d4ed8, 0xb45309, 0x0f766e];
  const awningMat = new THREE.MeshStandardMaterial({
    color: awningColors[styleIndex % awningColors.length],
    roughness: 0.75,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.2,
    metalness: 0.4,
  });

  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 4.2, 0.3), glassMat);
  frontGlass.position.set(0, 2.3, depth * 0.5 + 0.08);
  g.add(frontGlass);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.55, 1.8), awningMat);
  awning.position.set(0, 4.4, depth * 0.5 + 0.9);
  awning.rotation.x = 0.22;
  g.add(awning);

  return g;
}

function createWaterTower() {
  const tower = new THREE.Group();
  const legMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 5.5, 6), legMat);
    leg.position.set(Math.cos(a) * 1.8, 2.75, Math.sin(a) * 1.8);
    tower.add(leg);
  }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 4.2, 16), woodMat);
  tank.position.y = 7.4;
  tower.add(tank);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.55, 2.1, 16), roofMat);
  cone.position.y = 10.55;
  tower.add(cone);

  return tower;
}

export function createBuildingsSystem(scene, colliders = [], options = {}) {
  const group = new THREE.Group();
  group.name = 'Buildings_NY_Expanded';

  const facadeTextures = [0, 1, 2, 3, 4].map(createFacadeTexture);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.5, metalness: 0.2 });

  const isParkBlock = (bx, bz) =>
    CITY_CONFIG.parkBlocks.some((p) => p.bx === bx && p.bz === bz);

  const halfX = Math.floor(CITY_CONFIG.gridBlocksX / 2);
  const halfZ = Math.floor(CITY_CONFIG.gridBlocksZ / 2);

  let builtCount = 0;

  for (let bx = -halfX; bx <= halfX; bx++) {
    for (let bz = -halfZ; bz <= halfZ; bz++) {
      if (isParkBlock(bx, bz)) continue;

      const center = blockToWorld(bx, bz);
      const usable = CITY_CONFIG.blockSize - CITY_CONFIG.sidewalkWidth * 2;
      const distFromCenter = Math.hypot(bx, bz);

      const subCols = 2;
      const subRows = (Math.abs(bx + bz) % 2 === 0) ? 2 : 3;
      const gap = 3.2;
      const parcelW = (usable - gap * (subCols - 1)) / subCols;
      const parcelD = (usable - gap * (subRows - 1)) / subRows;

      for (let ix = 0; ix < subCols; ix++) {
        for (let iz = 0; iz < subRows; iz++) {
          const seed = Math.abs(
            (bx + 31) * 73856093 ^ (bz + 29) * 19349663 ^ (ix + 7) * 83492791 ^ (iz + 13) * 2971215073
          );
          const styleIdx = seed % facadeTextures.length;

          const tallBoost = distFromCenter < 3.2 ? 38 : distFromCenter < 5.2 ? 22 : 10;
          const height = 22 + (seed % 46) + ((seed >> 4) % tallBoost);

          const w = parcelW * (0.88 + ((seed >> 2) % 12) * 0.01);
          const d = parcelD * (0.88 + ((seed >> 5) % 12) * 0.01);

          const px = center.x - usable * 0.5 + parcelW * 0.5 + ix * (parcelW + gap);
          const pz = center.z - usable * 0.5 + parcelD * 0.5 + iz * (parcelD + gap);

          const wallTex = facadeTextures[styleIdx].clone();
          wallTex.needsUpdate = true;
          wallTex.repeat.set(Math.max(1, Math.round(w / 18)), Math.max(1, Math.round(height / 22)));

          const wallMat = new THREE.MeshStandardMaterial({
            map: wallTex,
            roughness: 0.72,
            metalness: 0.08,
          });

          const bGroup = new THREE.Group();
          bGroup.position.set(px, 0, pz);

          const mainMesh = new THREE.Mesh(new THREE.BoxGeometry(w, height, d), wallMat);
          mainMesh.position.y = height * 0.5;
          if (options.enableShadows !== false && builtCount < 180) {
            mainMesh.castShadow = true;
            mainMesh.receiveShadow = true;
          }
          bGroup.add(mainMesh);

          if (height > 48) {
            const topW = w * 0.66;
            const topD = d * 0.66;
            const topH = 9 + (seed % 10);
            const setback = new THREE.Mesh(new THREE.BoxGeometry(topW, topH, topD), crownMat);
            setback.position.y = height + topH * 0.5;
            bGroup.add(setback);
          }

          const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.8, d * 0.98), roofMat);
          roof.position.y = height + 0.4;
          bGroup.add(roof);

          if (height < 52 && (seed % 4 === 0)) {
            const wt = createWaterTower();
            wt.position.set((seed % 2 === 0 ? 1 : -1) * w * 0.2, height + 0.8, 0);
            bGroup.add(wt);
          }

          if (height < 65) {
            bGroup.add(createStorefrontBand(w, d, styleIdx));
          }

          group.add(bGroup);
          builtCount++;

          colliders.push({
            type: 'building',
            minX: px - w * 0.5,
            maxX: px + w * 0.5,
            minZ: pz - d * 0.5,
            maxZ: pz + d * 0.5,
            height,
            center: new THREE.Vector3(px, height * 0.5, pz),
          });
        }
      }
    }
  }

  scene.add(group);
  return { group, builtCount };
  }
