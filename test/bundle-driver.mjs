// @ts-nocheck
// =============================================================================
// jsdom driver for `npm run test:bundle`.
//
// Runs the browser bundle built by `node test/browser-build.mjs` (the same one as
// `npm run test:browsers`, with the unpatched feross Buffer and the other browser
// polyfills) inside a jsdom window, in Node, without launching any browser. It
// catches the differences between the browser polyfills and Node (eg. a Buffer
// method which refuses an Uint8Array) where no browser is available, eg. in a CI.
// It is still Node's V8, ICU and WebCrypto: the real browsers stay the reference.
// Exits 0 if all the tests passed, 1 otherwise, 2 if the run could not be done.
// =============================================================================
import { JSDOM } from 'jsdom' ;
import { readFileSync, existsSync } from 'node:fs' ;
import { dirname, resolve } from 'node:path' ;
import { fileURLToPath } from 'node:url' ;
import { webcrypto } from 'node:crypto' ;

const here = dirname(fileURLToPath(import.meta.url)) ;
const root = resolve(here, '..') ;
const bundlePath = resolve(root, 'tdist/test/browser.test.js') ;
const htmlPath = resolve(here, 'index.test.html') ;
const timeout = Number(process.env.FTS_BUNDLE_TIMEOUT ?? 120000) ;

if (!existsSync(bundlePath)) {
    console.error(`\x1b[31mmissing bundle ${bundlePath} -- run \`node test/browser-build.mjs\` first\x1b[0m`) ;
    process.exit(2) ;
}

// the page is loaded without its <script> (the bundle is evaluated below)
const html = readFileSync(htmlPath, 'utf8').replace(/<script[\s\S]*?<\/script>/gi, '') ;
const dom = new JSDOM(html, { runScripts:'outside-only', pretendToBeVisual:true, url:'http://localhost/' }) ;
const w = dom.window ;
// jsdom has no WebCrypto: the one of Node is given, like a browser has its own
if (!w.crypto?.subtle) { Object.defineProperty(w, 'crypto', { value:webcrypto, configurable:true }) ; }

let pageError = null ;
w.addEventListener('error', e => { pageError = e?.error?.stack ?? e?.message ?? String(e) ; }) ;

let printed = 0 ;
// the HTML console text, with its line breaks (jsdom has no innerText)
const consoleText = () => {
    const c = w.document.getElementById('ftsconsole') ;
    if (!c) { return '' ; }
    // a copy whose <br> become line breaks: its textContent drops the tags and decodes the entities
    const d = c.cloneNode(true) ;
    for (const br of d.querySelectorAll('br')) { br.replaceWith('\n') ; }
    return d.textContent ;
} ;
const printConsole = () => {
    const text = consoleText() ;
    if (text.length > printed) { process.stdout.write(text.slice(printed)) ; printed = text.length ; }
} ;

try { w.eval(readFileSync(bundlePath, 'utf8')) ; }
catch (e) { console.error(`\x1b[31mthe bundle did throw:\x1b[0m\n${e?.stack ?? e}`) ; process.exit(2) ; }

const start = Date.now() ;
const result = await new Promise(res => {
    const iv = setInterval(() => {
        printConsole() ;
        if (w.__ftsResult || Date.now() - start > timeout) { clearInterval(iv) ; res(w.__ftsResult) ; }
    }, 250) ;
}) ;
printConsole() ;

if (pageError) { console.error(`\x1b[31mpage exception:\x1b[0m\n${pageError}`) ; }
if (!result) {
    console.error(`\x1b[41m\x1b[37m  NO RESULT FROM THE BUNDLE WITHIN ${timeout}ms  \x1b[0m`) ;
    process.exit(1) ;
}
console.log(`\n\x1b[36mjsdom bundle: ${result.expectations} expectations, ${result.groups} groups, ${result.failed} failed group(s), ${result.failures} failed expectation(s)\x1b[0m`) ;
if (result.ok) { console.log('\x1b[42m\x1b[37m  ALL BUNDLE TESTS PASSED  \x1b[0m') ; process.exit(0) ; }
console.error('\x1b[41m\x1b[37m  BUNDLE TESTS FAILED  \x1b[0m') ;
process.exit(1) ;
