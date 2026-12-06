// @ts-nocheck
// =============================================================================
// esbuild bundles for `npm run test:quickjs` (QuickJS / quickjs-ng, `qjs`).
//
// Two ES modules are written into tdist/test/ (ignored by git), both loaded by
// `test/quickjs-runner.mjs` which is run with `qjs --std -m`:
//
//  - quickjs-globals.mjs : the Web API polyfills which need an npm package
//    (see test/shims/quickjs-globals.mjs), loaded first ;
//  - quickjs.test.mjs    : test/quickjs-entry.ts, the browser-safe subset of the
//    suite (same groups as test/browser.test.ts), exporting runQuickJSTests().
//
// The test bundle is built exactly like the browser one (test/browser-build.mjs):
// the Node built-ins the library imports are replaced by the same browser
// polyfills, the server-side ones are stubbed empty, `Buffer` / `process` /
// `global` are injected, and `buffer` is the unpatched feross Buffer.
// Only the output format differs (ESM instead of an IIFE, so that the runner can
// import it after having installed its polyfills).
// =============================================================================
import { build } from 'esbuild' ;
import { nodeModulesPolyfillPlugin } from 'esbuild-plugins-node-modules-polyfill' ;
import { dirname, resolve } from 'node:path' ;
import { fileURLToPath } from 'node:url' ;

const here = dirname(fileURLToPath(import.meta.url)) ;
const root = resolve(here, '..') ;
const outdir = resolve(root, 'tdist/test') ;

const common = {
    bundle:    true,
    format:    'esm',
    platform:  'browser',
    target:    'es2022',
    keepNames: true,   // the @TSTrace decorator asserts on runtime class / function .name
    sourcemap: false,  // QuickJS does not use source maps
    logLevel:  'info',
    define:    { 'global': 'globalThis' },
} ;

// 1. the polyfills which need an npm package. whatwg-url uses TextEncoder /
// TextDecoder at load time: they are injected into this bundle only, and are
// NOT made global (the library must work without them). `neutral` platform: the
// `browser` variant of its dependency @exodus/bytes requires a native TextDecoder
// knowing 'latin1', its default variant has pure JS fallbacks.
await build({
    ...common,
    platform:    'neutral',
    mainFields:  ['module', 'main'],
    entryPoints: [resolve(here, 'shims/quickjs-globals.mjs')],
    outfile:     resolve(outdir, 'quickjs-globals.mjs'),
    inject:      [resolve(here, 'shims/quickjs-text-codec.mjs')],
}) ;

// 2. the tests, same shims and polyfills as test/browser-build.mjs
const nodeBuiltinShims = {
    name: 'fts-node-builtin-shims',
    setup(build) {
        const bufferShim = resolve(here, 'shims/node-buffer.mjs') ;
        build.onResolve({ filter: /^(node:)?buffer$/ }, () => ({ path: bufferShim })) ;
    },
} ;

await build({
    ...common,
    entryPoints: [resolve(here, 'quickjs-entry.ts')],
    outfile:     resolve(outdir, 'quickjs.test.mjs'),
    tsconfig:    resolve(root, 'tsconfig.test.json'),
    plugins: [
        nodeBuiltinShims,
        nodeModulesPolyfillPlugin({
            globals: { Buffer: true, process: true },
            modules: {
                child_process: 'empty',
                fs:      'empty',
                http:    'empty',
                https:   'empty',
                net:     'empty',
                tls:     'empty',
                zlib:    'empty',
                crypto:  true,
                process: true,
                stream:  true,
                path:    true,
                os:      true,
                util:    true,
                assert:  true,
                events:  true,
            },
        }),
    ],
}) ;
