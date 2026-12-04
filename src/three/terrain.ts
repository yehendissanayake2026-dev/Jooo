import * as THREE from 'three';
import { ZoneId } from '@/src/types/world';

export const WORLD_RADIUS = 118;
export const TERRAIN_SIZE = 320;

export function getRiverCenterX(z: number): number {
  return 11 + Math.sin(z * 0.045) * 6;
}

export function groundHeightAt(x: number, z: number): number {
  // Base gentle organic rolling hills
  let h =
    Math.sin(x * 0.032) * Math.cos(z * 0.028) * 1.45 +
    Math.sin(x * 0.075 + z * 0.05) * 0.45;

  // Hengyue Sect plateau (North-West: around -50, -40)
  const dxSect = x - -48;
  const dzSect = z - -38;
  const distSect = Math.hypot(dxSect, dzSect);
  if (distSect < 34) {
    const t = THREE.MathUtils.smoothstep(34 - distSect, 0, 16);
    h = THREE.MathUtils.lerp(h, 4.8, t);
  }

  // Falling Star Ruins cratered basin (South-West: around -55, 58)
  const dxRuins = x - -56;
  const dzRuins = z - 58;
  const distRuins = Math.hypot(dxRuins, dzRuins);
  if (distRuins < 34) {
    const t = THREE.MathUtils.smoothstep(34 - distRuins, 0, 18);
    h = THREE.MathUtils.lerp(h, -1.6 + Math.sin(x * 0.14) * 0.35, t);
  }

  // Shallow river channel running north-south near x = 11 (bridged at z = 0)
  const riverX = getRiverCenterX(z);
  const distRiver = Math.abs(x - riverX);
  if (distRiver < 7.5 && Math.abs(z) < 95) {
    const bank = THREE.MathUtils.smoothstep(7.5 - distRiver, 0, 4.5);
    h -= bank * 2.2;
  }

  // Outer natural mountain ring beyond playable radius
  const radial = Math.hypot(x, z);
  if (radial > WORLD_RADIUS - 8) {
    const rim = Math.min(1, (radial - (WORLD_RADIUS - 8)) / 36);
    const ridgeNoise = Math.sin(x * 0.09) * Math.cos(z * 0.09) * 4.5 + 4.5;
    h += rim * rim * (24 + ridgeNoise);
  }

  return h;
}

export function getZoneAt(x: number, z: number): ZoneId {
  if (Math.hypot(x - -48, z - -38) < 35) return 'hengyue_sect';
  if (Math.hypot(x - -56, z - 58) < 38) return 'falling_ruins';
  if (x > 16) return 'whispering_forest';
  return 'central_valley';
}

export function createTerrainMesh(maxAnisotropy: number): THREE.Mesh {
  const segments = 140;
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z);
    pos.setY(i, y);

    const zone = getZoneAt(x, z);
    const riverDist = Math.abs(x - getRiverCenterX(z));
    if (y < -1.1 && riverDist < 6.5) {
      c.setHex(0x1f2b33); // wet riverbed slate
    } else if (Math.hypot(x, z) > WORLD_RADIUS - 4) {
      c.setHex(0x28303b); // dark mountain granite
    } else if (zone === 'hengyue_sect') {
      c.setHex(0x3a424d); // sect flagstone slate
    } else if (zone === 'falling_ruins') {
      c.setHex(0x2b252c); // scorched obsidian ash
    } else if (zone === 'whispering_forest') {
      c.setHex(0x1e3529); // deep spirit moss
    } else {
      c.setHex(0x25382e); // valley grass
    }
    // subtle elevation shading
    c.offsetHSL(0, 0, (Math.sin(x * 0.12) + Math.cos(z * 0.12)) * 0.015);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d4d8dc';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      const px = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const py = (Math.sin(i * 78.233) * 43758.5453) % 1;
      const x = Math.abs(px) * 256;
      const y = Math.abs(py) * 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, y, 3, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: tex,
    roughness: 0.9,
    metalness: 0.04,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

export function createStoneTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#58616e';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(20,24,30,0.45)';
    ctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = offset; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
