// @ts-nocheck
// =============================================================================
// Minimal UTF-8 TextEncoder / TextDecoder for the QuickJS test bundle.
//
// NOT installed as globals: `test/quickjs-build.mjs` injects them (esbuild
// `inject`) only into the polyfills bundle, because the URL polyfill (whatwg-url)
// needs them at load time. The library and its tests must keep working without
// TextEncoder / TextDecoder, which QuickJS does not have.
// =============================================================================

export class TextEncoder {
    get encoding() { return 'utf-8' ; }
    encode(s = '') {
        const out = [] ;
        // for...of gives the code points, a lone surrogate being given alone
        for (const ch of String(s)) {
            const c = ch.codePointAt(0) ;
            _pushUTF8(out, c >= 0xd800 && c <= 0xdfff ? 0xfffd : c) ; // a lone surrogate gives U+FFFD
        }
        return new Uint8Array(out) ;
    }
}

function _pushUTF8(out, c) {
    if (c < 0x80) { out.push(c) ; }
    else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)) ; }
    else if (c < 0x10000) { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)) ; }
    else { out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)) ; }
}

export class TextDecoder {
    constructor(label = 'utf-8', opts = {}) {
        if (!/^utf-?8$/i.test(String(label))) { throw new RangeError(`unsupported encoding ${label}`) ; }
        this.ignoreBOM = !!opts.ignoreBOM ;
    }
    get encoding() { return 'utf-8' ; }
    decode(input) {
        if (input === undefined) { return '' ; }
        const b = _bytes(input) ;
        let s = '' ;
        let i = (!this.ignoreBOM && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) ? 3 : 0 ;
        while (i < b.length) {
            const [cp, len] = _decodeSequence(b, i) ;
            s += String.fromCodePoint(cp) ;
            i += len ;
        }
        return s ;
    }
}

function _bytes(input) {
    if (input instanceof Uint8Array) { return input ; }
    if (ArrayBuffer.isView(input)) { return new Uint8Array(input.buffer, input.byteOffset, input.byteLength) ; }
    return new Uint8Array(input) ;
}

// [number of continuation bytes, first code point bits, lower and upper bounds of the second byte] of a
// lead byte, null if invalid (WHATWG Encoding Standard, UTF-8 decoder: the bounds of the second byte refuse
// the overlong forms, the surrogates and the code points above U+10FFFF)
function _lead(c) {
    if (c >= 0xc2 && c <= 0xdf) { return [1, c & 31, 0x80, 0xbf] ; }
    if (c === 0xe0) { return [2, c & 15, 0xa0, 0xbf] ; }
    if (c === 0xed) { return [2, c & 15, 0x80, 0x9f] ; }
    if (c >= 0xe1 && c <= 0xef) { return [2, c & 15, 0x80, 0xbf] ; }
    if (c === 0xf0) { return [3, c & 7, 0x90, 0xbf] ; }
    if (c === 0xf4) { return [3, c & 7, 0x80, 0x8f] ; }
    if (c >= 0xf1 && c <= 0xf3) { return [3, c & 7, 0x80, 0xbf] ; }
    return null ;
}

// [code point, consumed bytes] of the sequence starting at i. Like the WHATWG decoder, an invalid or
// truncated sequence gives one U+FFFD for the bytes read so far, the unexpected byte being read again
function _decodeSequence(b, i) {
    const c = b[i] ;
    if (c < 0x80) { return [c, 1] ; }
    const lead = _lead(c) ;
    if (!lead) { return [0xfffd, 1] ; }
    const [n, first, lower, upper] = lead ;
    let cp = first ;
    for (let j = 1 ; j <= n ; j++) {
        const x = b[i + j] ; // undefined at the end of the data
        const lo = j === 1 ? lower : 0x80 ;
        const hi = j === 1 ? upper : 0xbf ;
        if (!(x >= lo && x <= hi)) { return [0xfffd, j] ; }
        cp = (cp << 6) | (x & 63) ;
    }
    return [cp, n + 1] ;
}
