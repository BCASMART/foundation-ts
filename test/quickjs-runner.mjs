// @ts-nocheck
// =============================================================================
// QuickJS (quickjs-ng) driver for `npm run test:quickjs`.
//
//     node test/quickjs-build.mjs && qjs --std -m test/quickjs-runner.mjs
//
// Installs the few globals QuickJS lacks and the tests need, then loads the
// bundles built by `test/quickjs-build.mjs` and runs the browser-safe suite on
// the QuickJS engine. Exits 0 if all the tests passed, 1 otherwise, 2 if the run
// could not be done. `--std` is required: it gives the `std` and `os` globals.
//
// The polyfill list is kept minimal on purpose: a missing Web API that the
// library itself uses (Intl, TextEncoder, structuredClone, fetch, ...) is NOT
// added here, so that the tests show how the library behaves without it.
// =============================================================================

const std = globalThis.std ;
const os  = globalThis.os ;
if (!std || !os) {
    print('quickjs-runner.mjs must be run with `qjs --std -m test/quickjs-runner.mjs`') ;
    throw new Error('missing std / os globals') ;
}
const g = globalThis ;

// --- environment -----------------------------------------------------------------
// Nothing to fake: without `process.versions.node`, $inbrowser() (src/core.ts) is
// true, so the library uses its portable code (no fs, no process.stdout), and
// $browserOS() takes the OS from the `os.platform` of `qjs --std`. There is no
// `window` nor `document` here, like in a web worker.

// --- timers ------------------------------------------------------------------------
// QuickJS only has them in its `os` module ; the global ones also pass the extra
// arguments to the callback ($timeout() uses setTimeout(reject, ms, exception)).
if (typeof g.setTimeout !== 'function') {
    g.setTimeout = (fn, ms = 0, ...args) => os.setTimeout(() => fn(...args), Math.max(0, Number(ms) || 0)) ;
    g.clearTimeout = (h) => { if (h !== undefined && h !== null) { os.clearTimeout(h) ; } } ;
}
if (typeof g.setInterval !== 'function') {
    g.setInterval = (fn, ms = 0, ...args) => os.setInterval(() => fn(...args), Math.max(0, Number(ms) || 0)) ;
    g.clearInterval = (h) => { if (h !== undefined && h !== null) { os.clearInterval(h) ; } } ;
}

// --- crypto.getRandomValues() / crypto.randomUUID() ----------------------------
// The library takes its random bytes from globalThis.crypto (src/crypto.ts).
// QuickJS has no crypto at all: the bytes are read from /dev/urandom (Linux, macOS).
// No crypto.subtle: QuickJS has none.
if (typeof g.crypto?.getRandomValues !== 'function') {
    const urandom = std.open('/dev/urandom', 'rb') ;
    if (!urandom) { throw new Error('cannot open /dev/urandom') ; }
    const getRandomValues = (a) => {
        if (!ArrayBuffer.isView(a) || a instanceof Float32Array || a instanceof Float64Array || a instanceof DataView) {
            throw new TypeError('getRandomValues: an integer TypedArray is expected') ;
        }
        if (a.byteLength > 65536) { throw new RangeError('getRandomValues: more than 65536 bytes requested') ; }
        if (a.byteLength > 0 && urandom.read(a.buffer, a.byteOffset, a.byteLength) !== a.byteLength) {
            throw new Error('getRandomValues: cannot read /dev/urandom') ;
        }
        return a ;
    } ;
    const randomUUID = () => {
        const b = getRandomValues(new Uint8Array(16)) ;
        b[6] = (b[6] & 0x0f) | 0x40 ; b[8] = (b[8] & 0x3f) | 0x80 ;
        const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('') ;
        return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}` ;
    } ;
    g.crypto = { ...g.crypto, getRandomValues, randomUUID } ; // spreading undefined gives nothing
}

// --- AbortController / AbortSignal ------------------------------------------------
// The browser polyfill of Node's `stream` (jspm, the same as in the browser bundle)
// reads them from the global object when it is loaded. Minimal implementation:
// abort(), aborted, reason, onabort, add/removeEventListener('abort').
if (typeof g.AbortController !== 'function') {
    class AbortSignal {
        aborted = false ;
        reason = undefined ;
        onabort = null ;
        _listeners = [] ;
        addEventListener(type, fn) { if (type === 'abort' && typeof fn === 'function') { this._listeners.push(fn) ; } }
        removeEventListener(type, fn) { if (type === 'abort') { this._listeners = this._listeners.filter(l => l !== fn) ; } }
        throwIfAborted() { if (this.aborted) { throw this.reason ; } }
        _abort(reason) {
            if (this.aborted) { return ; }
            this.aborted = true ;
            this.reason = reason !== undefined ? reason : new DOMException('This operation was aborted', 'AbortError') ;
            const event = { type:'abort', target:this } ;
            if (typeof this.onabort === 'function') { this.onabort(event) ; }
            for (const l of this._listeners.slice()) { l.call(this, event) ; } // a snapshot: a listener may remove itself
        }
        static abort(reason) { const c = new AbortController() ; c.abort(reason) ; return c.signal ; }
        static timeout(ms) {
            const c = new AbortController() ;
            g.setTimeout(() => c.abort(new DOMException('The operation timed out', 'TimeoutError')), ms) ;
            return c.signal ;
        }
    }
    class AbortController {
        constructor() { this.signal = new AbortSignal() ; }
        abort(reason) { this.signal._abort(reason) ; }
    }
    g.AbortController = AbortController ;
    g.AbortSignal = AbortSignal ;
}

// --- Blob / File -------------------------------------------------------------------
// The tests build Blobs and Files (data, multipart bodies) and the library tests
// `x instanceof Blob` in many places (eg. $length() in src/core.ts), which throws a
// ReferenceError where Blob does not exist. Minimal immutable implementation:
// parts are strings (UTF-8), ArrayBuffers, ArrayBufferViews or Blobs ; size, type,
// arrayBuffer(), bytes(), slice(). No text() (unused), no streams.
if (typeof g.Blob !== 'function') {
    const utf8 = (str) => {
        const out = [] ;
        for (const ch of String(str)) {
            let c = ch.codePointAt(0) ;
            if (c >= 0xd800 && c <= 0xdfff) { c = 0xfffd ; } // lone surrogate
            if (c < 0x80) { out.push(c) ; }
            else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)) ; }
            else if (c < 0x10000) { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)) ; }
            else { out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)) ; }
        }
        return new Uint8Array(out) ;
    } ;
    const toBytes = (p) => {
        if (p instanceof Blob) { return p._bytes ; }
        if (p instanceof ArrayBuffer) { return new Uint8Array(p.slice(0)) ; }
        if (ArrayBuffer.isView(p)) { return new Uint8Array(p.buffer.slice(p.byteOffset, p.byteOffset + p.byteLength)) ; }
        return utf8(p) ;
    } ;
    class Blob {
        constructor(parts = [], opts = {}) {
            const chunks = Array.from(parts, toBytes) ;
            const bytes = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0)) ;
            let pos = 0 ;
            for (const c of chunks) { bytes.set(c, pos) ; pos += c.length ; }
            this._bytes = bytes ;
            const t = String(opts?.type ?? '') ;
            this._type = /^[\x20-\x7e]*$/.test(t) ? t.toLowerCase() : '' ;
        }
        get size() { return this._bytes.length ; }
        get type() { return this._type ; }
        async arrayBuffer() { return this._bytes.slice().buffer ; }
        async bytes() { return this._bytes.slice() ; }
        slice(start = 0, end = this.size, type = '') {
            const b = new Blob([], { type }) ;
            b._bytes = this._bytes.slice(start, end) ;
            return b ;
        }
        get [Symbol.toStringTag]() { return 'Blob' ; }
    }
    class File extends Blob {
        constructor(parts, name, opts = {}) {
            super(parts, opts) ;
            this._name = String(name) ;
            this._lastModified = opts?.lastModified ?? Date.now() ;
        }
        get name() { return this._name ; }
        get lastModified() { return this._lastModified ; }
        get [Symbol.toStringTag]() { return 'File' ; }
    }
    g.Blob = Blob ;
    g.File = File ;
}

// --- the polyfills which need an npm package (URL, URLSearchParams...) -----------
// see test/shims/quickjs-globals.mjs
let code = 2 ;
try {
    await import('../tdist/test/quickjs-globals.mjs') ;
    const { runQuickJSTests } = await import('../tdist/test/quickjs.test.mjs') ;
    const res = await runQuickJSTests() ;
    print(`\n\x1b[36mQuickJS ${navigator?.userAgent ?? ''}: ${res.expectations} expectations, ${res.groups} groups, ${res.failed} failed group(s), ${res.failures} failed expectation(s)\x1b[0m`) ;
    if (res.failures === 0) { print('\x1b[42m\x1b[37m  ALL QUICKJS TESTS PASSED  \x1b[0m') ; code = 0 ; }
    else { print('\x1b[41m\x1b[37m  QUICKJS TESTS FAILED  \x1b[0m') ; code = 1 ; }
}
catch (e) {
    const detail = e?.stack ? `${e}\n${e.stack}` : e ;
    print(`\x1b[31mthe QuickJS run did throw:\x1b[0m\n${detail}`) ;
    code = 2 ;
}
std.exit(code) ;
