const COLUMNS = 5, ROWS = 4;
const FIRST = (ROWS - 1) * COLUMNS + 2;
const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function randomFromSeed(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function randomOrder(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function nearby(id) {
  const x = id % COLUMNS, z = Math.floor(id / COLUMNS);
  return directions.map(([dx, dz]) => [x + dx, z + dz])
    .filter(([cx, cz]) => cx >= 0 && cx < COLUMNS && cz >= 0 && cz < ROWS)
    .map(([cx, cz]) => cz * COLUMNS + cx);
}

function distances(graph, start) {
  const queue = [start], result = new Map([[start, 0]]);
  for (let i = 0; i < queue.length; i++) {
    for (const neighbor of graph[queue[i]]) {
      if (result.has(neighbor)) continue;
      result.set(neighbor, result.get(queue[i]) + 1);
      queue.push(neighbor);
    }
  }
  return result;
}

export function makeExpedition(seed) {
  const random = randomFromSeed(seed);
  const graph = Array.from({ length: COLUMNS * ROWS }, () => new Set());
  const edges = [];
  function connect(a, b) {
    graph[a].add(b);
    graph[b].add(a);
    edges.push([a, b]);
  }
  const seen = new Set([FIRST, FIRST - COLUMNS]);
  connect(FIRST, FIRST - COLUMNS);
  const path = [FIRST, FIRST - COLUMNS];
  while (path.length) {
    const from = path.at(-1);
    const choices = nearby(from).filter(id => !seen.has(id));
    if (!choices.length) {
      path.pop();
      continue;
    }
    const to = choices[Math.floor(random() * choices.length)];
    connect(from, to);
    seen.add(to);
    path.push(to);
  }
  const shortcuts = graph.flatMap((neighbors, a) => nearby(a)
    .filter(b => b > a && !neighbors.has(b) && a !== FIRST && b !== FIRST).map(b => [a, b]));
  for (const [a, b] of randomOrder(shortcuts, random).slice(0, 4)) connect(a, b);

  const fromStart = distances(graph, FIRST);
  const north = [...fromStart].filter(([id]) => id < COLUMNS);
  north.sort((a, b) => b[1] - a[1]);
  const exit = north[0][0];
  const center = id => [2 + (id % COLUMNS) * 4, 2 + Math.floor(id / COLUMNS) * 4];
  const cells = new Map();
  const layoutRooms = graph.map((_, id) => {
    const [x, z] = center(id);
    const area = id === exit ? 'exchange' : id !== FIRST && random() < .22 ? 'service' : 'lobby';
    return { id, x, z, area, distance: fromStart.get(id) };
  });
  function add(x, z, area) { cells.set(x + ',' + z, { x, z, area }); }
  for (const { x, z, area } of layoutRooms) {
    const clippedX = random() < .5 ? -1 : 1, clippedZ = random() < .5 ? -1 : 1;
    for (let a = -1; a <= 1; a++) {
      for (let b = -1; b <= 1; b++) {
        if (a === clippedX && b === clippedZ && area === 'lobby') continue;
        add(x + a, z + b, area);
      }
    }
  }
  for (const [a, b] of edges) {
    const [x, z] = center(a), [tx, tz] = center(b);
    const dx = Math.sign(tx - x), dz = Math.sign(tz - z);
    add(x + dx * 2, z + dz * 2, 'passage');
  }

  const remote = randomOrder(layoutRooms.filter(room => room.distance > 2 && room.id !== exit), random);
  const archetypes = ['hold', 'cover', 'rush', 'cover', 'hold'];
  const enemies = archetypes.map((type, index) => {
    const node = remote[index];
    return { x: node.x, z: node.z, room: node.id, type, helmet: index === 1 || index === 4 };
  });
  const fixtures = layoutRooms.map((room, index) => ({ ...room, live: room.id === FIRST || room.id === exit || index % 7 !== 0 }));
  const cover = layoutRooms.filter(room => room.id !== FIRST && room.id !== exit)
    .map(room => ({ x: room.x + (room.id % 2 ? -.58 : .58), z: room.z + .22,
      w: room.id % 3 === 0 ? 1.40 : 1.03, d: .68, h: room.id % 3 === 0 ? 1.39 : 1.79, room: room.id }));
  const lootRooms = remote.slice(4, 11);
  const loot = lootRooms.map((room, i) => ({
    x: room.x + (i % 2 ? .62 : -.62), z: room.z - .28, kind: i % 3 === 0 ? 'wire' : i % 3 === 1 ? 'salvage' : 'plate',
  }));
  const [exitX, exitZ] = center(exit);
  const [startX, startZ] = center(FIRST);
  loot.unshift({ x: startX + .38, z: startZ - .24, kind: 'wire' });
  const guard = enemies[1];
  loot.push({ x: guard.x - .68, z: guard.z - .32, kind: 'salvage', quantity: 3 });
  const wild = remote.at(-1);
  const spareCard = { x: wild.x, z: wild.z - .58 };
  return { seed, cells, graph, rooms: layoutRooms, center, enemies, cover, fixtures, loot,
    player: { x: startX, z: startZ }, phone: { x: exitX, z: exitZ - 1.37 }, spareCard, startRoom: FIRST, exitRoom: exit };
}
