// ===================== bytes core manipulation ==============================
// base64 (and base64url) decoding, its reference check and the pure-JS encoder,
// the checked conversions of Bytes to Buffer, Uint8Array, uint8[], ArrayBuffer and Blob,
// and the checks of the bytes held by plain arrays and the byte views of the binary containers

import { __tsdataBytes, Bytes, Nullable, uint8, UINT8_MAX } from "./types";

// core imports
import { $ok } from "./core";
import { $lse } from "./numbercore";
import { TSError } from "./tserrors";

// ===================== bytes checking ==============================
// For TypeScript an uint8[] only holds bytes, but at run time a plain array can hold anything. Its elements
// are checked when they are read as bytes: Buffer.from() or an Uint8Array silently truncated them (258 -> 2,
// -1 -> 255, 2.7 -> 2, '1' -> 1)

/** @internal — source[i] if it is a byte (an integer from 0 to 255), otherwise throws a TSError */
export function __checkedByte(fn:string, source:ArrayLike<any>, i:number):uint8 {
    const v = source[i] ;
    // NaN fails v >= 0, Infinity fails v <= UINT8_MAX, 2.7 fails v % 1 === 0 (and -0 is accepted as 0)
    if (typeof v !== 'number' || !(v >= 0 && v <= UINT8_MAX && v % 1 === 0)) { __throwNotAByte(fn, i, v) ; }
    return v as uint8 ;
}

/** @internal — checks source[start, end[ when source is a plain array */
export function __checkBytes(fn:string, source:Bytes, start:number, end:number):void {
    if (source instanceof Uint8Array) { return ; }
    for (let i = start ; i < end ; i++) { __checkedByte(fn, source, i) ; }
}

/** @internal */
export function __throwNotAByte(fn:string, index:number, value:any):never {
    TSError.throw(`${fn}: element #${index} (${_valueDescription(value)}) is not a byte (an integer from 0 to 255).`, { index:index, value:value }) ;
}

// ===================== byte containers ==============================

const _EMPTY_BYTES = new Uint8Array(0) ;

/** @internal — an Uint8Array view (no copy) on the bytes of a binary byte container: an Uint8Array (thus
 *  a Buffer) as it is, an ArrayBuffer, a SharedArrayBuffer, an Uint8ClampedArray, a DataView or the logical
 *  bytes of a TSData (its capacity is ignored). Undefined for anything else: a plain array (to be checked
 *  by the caller), a typed array which does not hold bytes (eg. an Uint16Array), a string, an array-like... */
export function __bytesView(x:any):Uint8Array|undefined {
    if (x instanceof Uint8Array) { return x ; }
    if (x instanceof ArrayBuffer || (typeof SharedArrayBuffer === 'function' && x instanceof SharedArrayBuffer)) {
        return x.byteLength === 0 ? _EMPTY_BYTES : new Uint8Array(x) ; // a detached ArrayBuffer has no bytes (no TypeError)
    }
    if (x instanceof Uint8ClampedArray || x instanceof DataView) {
        return x.byteLength === 0 ? _EMPTY_BYTES : new Uint8Array(x.buffer, x.byteOffset, x.byteLength) ;
    }
    return typeof x === 'object' && x !== null && typeof x[__tsdataBytes] === 'function' ? x[__tsdataBytes]() : undefined ;
}

function _valueDescription(v:any):string {
    if (typeof v === 'string') { return `'${v}'` ; } // '1' must not look like 1
    try { return String(v) ; }
    catch { return typeof v ; } // eg. an object without prototype
}

const base64KeyStr    = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const base64URLKeyStr = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

// Native Node's Buffer carries C++ base64 / hex codecs that are worth the
// (zero-copy) Uint8Array <-> Buffer bridge — up to ~50x faster than a JS scan on
// real payloads. The browser 'buffer' polyfill only ships JS codecs that are
// *slower* than the loops in this file, so there we stay pure-JS. Support for
// the 'base64url' encoding name is a reliable native-only marker.
/** @internal — true when Buffer has the native (C++) base64 codecs (Node) */
export const __nativeBase64Codec:boolean = typeof Buffer !== 'undefined'
                   && typeof Buffer.isEncoding === 'function'
                   && Buffer.isEncoding('base64url') ;

// char code -> sextet value ; both the '+/' and the '-_' alphabets resolve, everything else maps to -1
const _base64Sextets: Int8Array = (() => {
    const t = new Int8Array(256).fill(-1) ;
    for (let i = 0 ; i < 64 ; i++) { t[base64KeyStr.codePointAt(i)!] = i ; }
    t[0x2D /* - */] = 62 ; t[0x5F /* _ */] = 63 ;
    return t ;
})() ;

// The texts decoded by $decodeBase64(), $decodeBase64URL() and the 'base64' / 'base64url' charsets, the
// same in Node (native codec) and in the browsers or QuickJS (pure JS decoder):
//   - the characters of both alphabets ('+/' and '-_'), even mixed in a text,
//   - ASCII spaces, tabs and line breaks (eg. MIME lines) anywhere,
//   - no '=' padding, or the right one at the end (the text then has a multiple of 4 characters).
// Any other character (eg. '!', '%', a non ASCII one, an '=' inside the text), a wrong padding or a single
// last character (6 bits cannot give a byte) throws a TSError. __base64InvalidIndex() is the reference check
export function $decodeBase64(input: string): Uint8Array    { return _decodeBase64('$decodeBase64()', input) ; }
export function $decodeBase64URL(input: string): Uint8Array { return _decodeBase64('$decodeBase64URL()', input) ; }

function _decodeBase64(fn: string, input: string): Uint8Array {
    if (!input.length) { return new Uint8Array(0) ; }
    // wrapped so the result is a plain Uint8Array, not a pooled Buffer view
    return _nativeBase64(input) ? new Uint8Array(_nativeDecodeBase64(fn, input, 0)) : _pureDecodeBase64(fn, input, 0) ;
}

// the pure JS decoder is faster on a short text (no Buffer to create and copy)
function _nativeBase64(input: string): boolean { return __nativeBase64Codec && input.length >= 64 ; }

/** @internal — base64 (or base64url) decoding for the library functions (a Buffer under Node): an invalid
 * text throws a TSError reported under the name fn, with its index in input shifted by offset */
export function __decodeBase64(fn: string, input: string, offset: number): Uint8Array
{ return _nativeBase64(input) ? _nativeDecodeBase64(fn, input, offset) : _pureDecodeBase64(fn, input, offset) ; }

/** @internal — $decodeBase64() giving null instead of a TSError for an invalid text */
export function __decodeBase64OrNull(input: string): Uint8Array | null {
    try { return _decodeBase64('', input) ; }
    catch { return null ; }
}

// Both decoders skip a character out of the alphabets (Buffer also stops at an '=' and truncates a non
// latin1 character to its low byte), so each skipped character removes at least one byte: a text with
// the length of bytes expected from its size (and only latin1 characters for Buffer) is valid. Otherwise
// the reference check tells (spaces are allowed) and throws
const _nonLatin1Regex = /[\u0100-\uFFFF]/ ; // immediate on a one-byte string

function _nativeDecodeBase64(fn: string, input: string, offset: number): Buffer {
    const b = Buffer.from(input, 'base64') ;
    if (b.length !== _base64ByteLength(input) || _nonLatin1Regex.test(input)) { _checkBase64(fn, input, offset) ; }
    return b ;
}

/** @internal — the pure-JS decoder used when no native base64 codec is available */
export function __pureDecodeBase64(input: string): Uint8Array { return _pureDecodeBase64('$decodeBase64()', input, 0) ; }

function _pureDecodeBase64(fn: string, input: string, offset: number): Uint8Array {
    const n = input.length ;
    const out = new Uint8Array((n * 3) >> 2) ; // upper bound on the byte count
    let acc = 0, bits = 0, size = 0, skipped = 0 ;
    for (let i = 0 ; i < n ; i++) {
        const cc = input.codePointAt(i)! ;
        const v = cc < 256 ? _base64Sextets[cc] : -1 ;
        if (v < 0) { skipped++ ; continue ; } // checked below
        acc = (acc << 6) | v ;
        bits += 6 ;
        if (bits >= 8) { bits -= 8 ; out[size++] = (acc >>> bits) & 0xff ; }
    }
    // with no skipped character, only a single last character is invalid
    if (skipped > 0 ? size !== _base64ByteLength(input) : n % 4 === 1) { _checkBase64(fn, input, offset) ; }
    return size === out.length ? out : out.subarray(0, size) ;
}

// the number of bytes of a valid text without spaces of this length, -1 if there is none
function _base64ByteLength(input: string): number {
    const n = input.length ;
    let padding = 0 ;
    while (padding < 2 && padding < n && input.codePointAt(n - 1 - padding) === 0x3D /* = */) { padding++ ; }
    const significant = n - padding ;
    return significant % 4 === 1 || (padding > 0 && n % 4 !== 0) ? -1 : (significant * 3) >> 2 ;
}

/** @internal — index of the first character which makes source[start..end[ an invalid base64 (or base64url)
 * text, or -1. The accepted texts are described above $decodeBase64() */
export function __base64InvalidIndex(source: string, start: number, end: number): number {
    let significant = 0, padding = 0, last = -1 ;
    for (let i = start ; i < end ; i++) {
        const c = source.codePointAt(i)! ;
        if (c === 0x20 || c === 0x0A || c === 0x0D || c === 0x09) { continue ; }
        if (c === 0x3D /* = */) { padding++ ; }
        else if (padding > 0 || c > 0x7F || _base64Sextets[c] < 0) { return i ; } // nothing but '=' after the padding
        else { significant++ ; }
        if (padding > 2) { return i ; }
        last = i ;
    }
    const valid = significant % 4 !== 1 && (padding === 0 || (significant + padding) % 4 === 0) ;
    return valid ? -1 : last ;
}

function _checkBase64(fn: string, input: string, offset: number): void {
    const i = __base64InvalidIndex(input, 0, input.length) ;
    if (i < 0) { return ; }
    const c = input.codePointAt(i)! ;
    const kind = c === 0x3D || (c < 0x80 && _base64Sextets[c] >= 0) ? 'misplaced' : 'invalid' ; // a wrong padding or length
    TSError.throw(`${fn}: ${kind} base64 character '${String.fromCodePoint(c)}' at index ${i + offset}`, { index:i + offset }) ;
}

/** @internal — the pure-JS encoder used when no native base64 codec is available */
export function __pureEncodeBase64(input: Uint8Array, url: boolean): string {
    const alphabet = url ? base64URLKeyStr : base64KeyStr ;
    const len = input.length ;
    let out = "" ;
    let i = 0 ;
    for ( ; i + 3 <= len ; i += 3) {
        const c = (input[i] << 16) | (input[i + 1] << 8) | input[i + 2] ;
        out += alphabet[(c >>> 18) & 63] + alphabet[(c >>> 12) & 63] + alphabet[(c >>> 6) & 63] + alphabet[c & 63] ;
    }
    const rem = len - i ;
    if (rem === 1) {
        const c = input[i] << 16 ;
        out += alphabet[(c >>> 18) & 63] + alphabet[(c >>> 12) & 63] + (url ? "" : "==") ;
    }
    else if (rem === 2) {
        const c = (input[i] << 16) | (input[i + 1] << 8) ;
        out += alphabet[(c >>> 18) & 63] + alphabet[(c >>> 12) & 63] + alphabet[(c >>> 6) & 63] + (url ? "" : "=") ;
    }
    return out ;
}

// ===================== Bytes conversions ==============================
export interface DataInterval {
    start?:number|null ;
    end?:number|null ;
}
export interface DataConversionOptions extends DataInterval {
    forceCopy?: boolean | null ;
}

export function $bufferFromArrayBuffer(a: ArrayBuffer): Buffer 
{ return ArrayBuffer.isView(a) ? Buffer.from(a.buffer, a.byteOffset, a.byteLength) : Buffer.from(a); }

/** @internal — $bufferFromBytes() for the library functions: a non byte element is reported under their name (fn) */
export function __bufferFromBytes(fn:string, source:Bytes, opts?:Nullable<DataConversionOptions>): Buffer
{
    if (!$ok(opts)) { opts = {}; }
    const [sourceLen, start, end, len] = $lse(source, opts.start, opts.end) ;

    if (source instanceof Uint8Array /* includes Buffer */) {
        if (opts.forceCopy) { return Buffer.from(source.subarray(start, end)) ; } // Buffer.from() copies a typed array
        if (source instanceof Buffer) { return start === 0 && end === sourceLen ? source : source.subarray(start, end) ; }
        return Buffer.from(source.buffer, source.byteOffset+start, len) ;
    }
    // Buffer.from(array) silently truncated the non byte elements (258 -> 2): we copy and check them in one loop
    return _copyCheckedBytes(fn, source, start, end, Buffer.allocUnsafe(len)) ;
}

/** @internal — $uint8ArrayFromBytes() reporting a non byte element under the name fn */
export function __uint8ArrayFromBytes(fn:string, source:Bytes, opts?:Nullable<DataConversionOptions>): Uint8Array
{
    if (!$ok(opts)) { opts = {}; }
    const [sourceLen, start, end, len] = $lse(source, opts.start, opts.end) ;
    if (source instanceof Uint8Array /* includes Buffer */) {
        if (opts.forceCopy) { return new Uint8Array(source.subarray(start, end)) ; } // a genuine Uint8Array copy, even from a Buffer
        return start === 0 && end === sourceLen ? source : source.subarray(start, end) ;
    }
    return _copyCheckedBytes(fn, source, start, end, new Uint8Array(len)) ;
}

/** @internal — $arrayFromBytes() reporting a non byte element under the name fn */
export function __arrayFromBytes(fn:string, source:Bytes, opts:DataConversionOptions): uint8[]
{
    const [sourceLen, start, end,] = $lse(source, opts.start, opts.end) ;
    const ret:uint8[] = [] ;

    if (source instanceof Uint8Array /* includes buffer */) {
        for (let i = start, j = 0; i < end; i++, j++) { ret[j] = source[i] as uint8 ; }
        return ret ;
    }
    if (!opts.forceCopy && start === 0 && end === sourceLen) {
        __checkBytes(fn, source, start, end) ; // returned as it is: only checked
        return source ;
    }
    // the part used to be sliced: we copy and check it in one loop
    for (let i = start, j = 0; i < end; i++, j++) { ret[j] = __checkedByte(fn, source, i) ; }
    return ret ;
}

/** @internal — $arrayBufferFromBytes() reporting a non byte element under the name fn */
export function __arrayBufferFromBytes(fn:string, source: Bytes, opts:DataConversionOptions): ArrayBuffer {
    const [, start, end, len] = $lse(source, opts.start, opts.end) ;
    const ret = new ArrayBuffer(len);

    if (len > 0) {
        const view = new Uint8Array(ret);
        if (source instanceof Uint8Array) { view.set(source.subarray(start, end)) ; }
        else { _copyCheckedBytes(fn, source, start, end, view) ; }
    }
    return ret ;
}

/** @internal — $blobFromBytes() reporting a non byte element under the name fn */
export function __blobFromBytes(fn:string, source:Bytes): Blob {
    const data = source instanceof Uint8Array ? source : _copyCheckedBytes(fn, source, 0, source.length, new Uint8Array(source.length)) ;
    return new Blob([data as BlobPart]) ;
}

// copies source[start, end[ (a plain array) at the start of target, checking each element.
// An Uint8Array keeps a written value unchanged only if it is a byte (256 -> 0, '1' -> 1, NaN -> 0),
// so comparing it with the source value checks the element at almost no cost (testing each element
// before writing it doubled the copy time). The faulty element is only looked for after the loop.
function _copyCheckedBytes<T extends Uint8Array>(fn:string, source:ArrayLike<any>, start:number, end:number, target:T):T {
    let changed = false ;
    try {
        for (let i = start, j = 0; i < end; i++, j++) {
            const v = source[i] ;
            target[j] = v ;
            if (target[j] !== v) { changed = true ; }
        }
    }
    catch { changed = true ; } // a Symbol or a BigInt cannot be written in an Uint8Array
    if (changed) { __checkBytes(fn, source as Bytes, start, end) ; } // throws for the first non byte element
    return target ;
}
