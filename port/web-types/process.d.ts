/**
 * The one Node name the port's sources use, for the browser build only (tsconfig.web.json): src/java/Random.ts
 * reads System.nanoTime() from process.hrtime.bigint(). In the browser the bundle defines process in its own
 * scope from performance.now() (scripts/build-port-bundle.ts). Kept out of tsconfig.json, which has @types/node.
 */
declare const process: { hrtime: { bigint(): bigint } };
