import { test as register } from 'node:test';

// draft-transitions.ts mounts the whole App over 200 times, about 45 s in one
// process. Its -1of4 to -4of4 entry files import it, and each registers every
// fourth test, so together they run each test once. Run directly, it runs all.
const [, part, parts] = (process.argv[1]?.match(/-(\d)of(\d)\.test\.ts$/) ?? [0, 1, 1]).map(Number);
let seen = 0;
export const test = ((...args: Parameters<typeof register>) => seen++ % parts === part - 1 ? register(...args) : undefined) as typeof register;
