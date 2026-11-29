// NexusCAD Offline Binary STL, OBJ & Project JSON Exporter/Importer (v1.0)
import { Vec3, Mat4 } from './cad_math.js';
import { CSG } from './cad_csg.js';

export function exportBinarySTL(objects, filename = 'nexuscad_assembly.stl') {
  let totalTris = 0;
  const baked = [];

  for (const obj of objects) {
    if (!obj.visible || !obj.meshData) continue;
    const mat = Mat4.compose(obj.position, obj.rotation, obj.scale);
    const pos = obj.meshData.positions;
    const count = pos.length / 9;
    totalTris += count;
    baked.push({ mat, pos, count });
  }

  const buffer = new ArrayBuffer(84 + totalTris * 50);
  const view = new DataView(buffer);
  const header = 'NexusCAD Offline Pro 3D Binary STL';
  for (let i = 0; i < 80; i++) {
    view.setUint8(i, i < header.length ? header.charCodeAt(i) : 0);
  }
  view.setUint32(80, totalTris, true);

  let offset = 84;
  for (const item of baked) {
    const { mat, pos } = item;
    for (let i = 0; i < pos.length; i += 9) {
      const a = mat.transformPoint(new Vec3(pos[i], pos[i+1], pos[i+2]));
      const b = mat.transformPoint(new Vec3(pos[i+3], pos[i+4], pos[i+5]));
      const c = mat.transformPoint(new Vec3(pos[i+6], pos[i+7], pos[i+8]));
      const n = b.sub(a).cross(c.sub(a)).normalize();

      view.setFloat32(offset, n.x, true); offset += 4;
      view.setFloat32(offset, n.y, true); offset += 4;
      view.setFloat32(offset, n.z, true); offset += 4;

      for (const v of [a, b, c]) {
        view.setFloat32(offset, v.x, true); offset += 4;
        view.setFloat32(offset, v.y, true); offset += 4;
        view.setFloat32(offset, v.z, true); offset += 4;
      }
      view.setUint16(offset, 0, true); offset += 2;
    }
  }
  triggerDownload(new Blob([buffer], { type: 'application/octet-stream' }), filename);
}

export function exportOBJ(objects, filename = 'nexuscad_assembly.obj') {
  let out = '# NexusCAD Offline Pro 3D OBJ Export\n';
  let vOffset = 1;

  for (const obj of objects) {
    if (!obj.visible || !obj.meshData) continue;
    out += `o ${obj.name.replace(/\s+/g, '_')}\n`;
    const mat = Mat4.compose(obj.position, obj.rotation, obj.scale);
    const pos = obj.meshData.positions;
    const triCount = pos.length / 9;

    for (let i = 0; i < pos.length; i += 3) {
      const v = mat.transformPoint(new Vec3(pos[i], pos[i+1], pos[i+2]));
      out += `v ${v.x.toFixed(4)} ${v.y.toFixed(4)} ${v.z.toFixed(4)}\n`;
    }
    for (let t = 0; t < triCount; t++) {
      const i0 = vOffset + t * 3;
      out += `f ${i0} ${i0 + 1} ${i0 + 2}\n`;
    }
    vOffset += triCount * 3;
  }
  triggerDownload(new Blob([out], { type: 'text/plain' }), filename);
}

export function parseSTL(arrayBuffer) {
  const view = new DataView(arrayBuffer);
  const tris = [];
  let isAscii = false;

  if (arrayBuffer.byteLength >= 84) {
    const triCount = view.getUint32(80, true);
    if (84 + triCount * 50 !== arrayBuffer.byteLength) {
      isAscii = true;
    } else {
      let offset = 84;
      for (let i = 0; i < triCount; i++) {
        offset += 12; // skip normal
        const a = new Vec3(view.getFloat32(offset, true), view.getFloat32(offset+4, true), view.getFloat32(offset+8, true)); offset += 12;
        const b = new Vec3(view.getFloat32(offset, true), view.getFloat32(offset+4, true), view.getFloat32(offset+8, true)); offset += 12;
        const c = new Vec3(view.getFloat32(offset, true), view.getFloat32(offset+4, true), view.getFloat32(offset+8, true)); offset += 12;
        offset += 2;
        tris.push([a, b, c]);
      }
    }
  } else {
    isAscii = true;
  }

  if (isAscii) {
    const text = new TextDecoder().decode(arrayBuffer);
    const matches = [...text.matchAll(/vertex\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)\s+([+-]?\d*\.?\d+(?:[eE][+-]?\d+)?)/g)];
    for (let i = 0; i + 2 < matches.length; i += 3) {
      const toV = (m) => new Vec3(parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]));
      tris.push([toV(matches[i]), toV(matches[i+1]), toV(matches[i+2])]);
    }
  }

  return CSG.fromTriangles(tris);
}

export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
