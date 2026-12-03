import { renderer } from './core.js';
import { createSurfaceMaterials, mat } from './surface-materials.js';

const { wall, floor, ceil } = createSurfaceMaterials(renderer);
const trim = mat(0x55492e);
export { mat, wall, floor, ceil, trim };
