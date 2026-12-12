import { createRequire } from 'node:module';

const localRequire = createRequire(import.meta.url);
const picomatch = localRequire('picomatch');

export default picomatch;
