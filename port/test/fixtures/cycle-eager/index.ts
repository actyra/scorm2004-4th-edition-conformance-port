// Negative fixture: the barrel is right, but Zone is initialized eagerly (when its module loads), so its
// initializer reaches Fixed before Fixed's module has run. test/module-cycle.test.ts expects the import
// to fail.
export * from "./Zone.ts";
export * from "./Fixed.ts";
