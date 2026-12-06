// @ts-nocheck
// =============================================================================
// Web API polyfills for the QuickJS test run, which need an npm package and are
// therefore bundled by `test/quickjs-build.mjs` into tdist/test/quickjs-globals.mjs
// (the polyfills which only need QuickJS itself are in test/quickjs-runner.mjs).
//
// Each one is installed only if QuickJS does not already have it.
//  - URL / URLSearchParams: the library declares methods on URLSearchParams when
//    tsrequest.ts is loaded, and TSURL / TSRequest / $query() are built on them.
//    whatwg-url is the reference implementation (the one jsdom uses, already in
//    node_modules as a dependency of jsdom).
// =============================================================================
import { URL, URLSearchParams } from 'whatwg-url' ;

const g = globalThis ;
if (typeof g.URL !== 'function') { g.URL = URL ; }
if (typeof g.URLSearchParams !== 'function') { g.URLSearchParams = URLSearchParams ; }
