window.CADSample = (() => {
  function getFlangeEntities() {
    const id = window.uid;
    return [
      { id: id(), type: 'rect', layerId: '0', x: -80, y: -50, w: 160, h: 100, lineType: 'continuous', lineWidth: 0.35 },
      { id: id(), type: 'circle', layerId: '0', cx: 0, cy: 0, r: 28, lineType: 'continuous', lineWidth: 0.35 },
      { id: id(), type: 'circle', layerId: 'hidden', cx: 0, cy: 0, r: 34, lineType: 'dashed', lineWidth: 0.18 },
      { id: id(), type: 'circle', layerId: '0', cx: -60, cy: -32, r: 6, lineType: 'continuous', lineWidth: 0.25 },
      { id: id(), type: 'circle', layerId: '0', cx: 60, cy: -32, r: 6, lineType: 'continuous', lineWidth: 0.25 },
      { id: id(), type: 'circle', layerId: '0', cx: 60, cy: 32, r: 6, lineType: 'continuous', lineWidth: 0.25 },
      { id: id(), type: 'circle', layerId: '0', cx: -60, cy: 32, r: 6, lineType: 'continuous', lineWidth: 0.25 },
      { id: id(), type: 'line', layerId: 'center', x1: -95, y1: 0, x2: 95, y2: 0, lineType: 'center', lineWidth: 0.18 },
      { id: id(), type: 'line', layerId: 'center', x1: 0, y1: -65, x2: 0, y2: 65, lineType: 'center', lineWidth: 0.18 },
      { id: id(), type: 'dim', layerId: 'dim', x1: -80, y1: 50, x2: 80, y2: 50, offset: 18, lineWidth: 0.18 },
      { id: id(), type: 'dim', layerId: 'dim', x1: 80, y1: -50, x2: 80, y2: 50, offset: -18, lineWidth: 0.18 },
      { id: id(), type: 'leader', layerId: 'dim', points: [{ x: 60, y: 32 }, { x: 96, y: 62 }], text: '4-Φ12 通し穴', height: 7, arrowStyle: 'arrow', lineWidth: 0.18 },
      { id: id(), type: 'text', layerId: 'dim', x: -80, y: -72, text: 'FLANGE PLATE A-101 (SUS304)', height: 7 }
    ];
  }
  return { getFlangeEntities };
})();
