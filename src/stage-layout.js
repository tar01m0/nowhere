export const CELL = 2.5;
export const areas = Object.freeze({
  lobby: { height: 2.85, floor: 'lobby', wall: 'lobby', ceiling: 'ceiling' },
  passage: { height: 2.70, floor: 'lobby', wall: 'lobby', ceiling: 'ceiling' },
  hall: { height: 4.85, floor: 'hall', wall: 'hall', ceiling: 'ceiling' },
  service: { height: 2.55, floor: 'service', wall: 'service', ceiling: 'darkCeiling' },
  exchange: { height: 3.45, floor: 'exchange', wall: 'exchange', ceiling: 'darkCeiling' },
});

export const cellKey = (column, row) => column + ',' + row;
export const worldX = column => (column - 6) * CELL;
export const worldZ = row => (row - 16) * CELL;
export const cellAt = (x, z) => cellKey(Math.round(x / CELL + 6), Math.round(z / CELL + 16));
