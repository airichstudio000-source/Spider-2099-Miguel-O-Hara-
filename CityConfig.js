// Expanded New York style city layout configuration matching the reference video feel
export const CITY_CONFIG = {
  gridBlocksX: 13,
  gridBlocksZ: 13,
  blockSize: 110,
  avenueWidth: 34,
  sidewalkWidth: 7.5,
  activeBlockRadius: 5,
  parkBlocks: [
    { bx: 0, bz: 0, style: 'arch_square' },
    { bx: -2, bz: 2, style: 'monument_green' },
    { bx: 3, bz: -2, style: 'plaza_park' },
    { bx: -3, bz: -3, style: 'monument_green' },
  ],
  sky: {
    zenithColor: 0x79aedc,
    horizonColor: 0xdce8f2,
    sunColor: 0xfff3d6,
    fogColor: 0xd5e3ee,
    fogDensity: 0.00115,
  },
  mobile: {
    defaultPixelRatioCap: 1.75,
    enableShadows: true,
    maxActiveVehicles: 140,
    maxActivePedestrians: 180,
  },
};

export function blockToWorld(bx, bz) {
  const step = CITY_CONFIG.blockSize + CITY_CONFIG.avenueWidth;
  return {
    x: bx * step,
    z: bz * step,
    step,
  };
}
