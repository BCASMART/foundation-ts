import { $lse } from "./commons";
import { $defined, $isfunction, $ismethod, $isstring, $length, $ok, $value, $valueornull } from "./core";
import { $charset, EncodingOrCharset, TSCharset } from "./tscharset";
import { TSData } from "./tsdata";
import { TSError } from "./tserrors";
import { Bytes, Nullable, TSDataLike, uint32, uint8 } from "./types";
import { __checkBytes, __checkedByte } from "./bytescheck";
import { __hex2, FoundationHexaBytesLower, FoundationHexaBytesUpper } from "./string_tables";
import { $declareMethods } from "./object";

export interface DataInterval {
    start?:number|null ;
    end?:number|null ;
}
export interface DataConversionOptions extends DataInterval {
    forceCopy?: boolean | null ;
}

// ===================== conversions to Buffer ==============================
// The hexadecimal texts hold an even number of hexadecimal digits, in either case and nothing else (no '0x',
// no white space between the digits). The white spaces (space, tab, CR and LF, like in base64) at the start
// and at the end of the text are ignored: a text of white spaces only gives no byte, like ''.
// $bufferFromHexaString(), $uint8ArrayFromHexaString() and $arrayBufferFromHexaString() return null for an
// invalid text, $decodeHexa() throws a TSError
export function $bufferFromHexaString(source:Nullable<string>): Nullable<Buffer>
{ return _bufferFromHex(source) ; }

export function $decodeHexa(source:string):Buffer
{ 
    const ret = _bufferFromHex(source) ;
    if ($ok(ret)) { return ret ; }
    TSError.throw("$decodeHexa() function cannot decode given buffer") ;
}

export function $bufferFromArrayBuffer(a: ArrayBuffer): Buffer 
{ return ArrayBuffer.isView(a) ? Buffer.from(a.buffer, a.byteOffset, a.byteLength) : Buffer.from(a); }

export function $bufferFromBytes(source:Bytes, opts?:Nullable<DataConversionOptions>): Buffer
{ return __bufferFromBytes('$bufferFromBytes()', source, $value(opts, {})) ; }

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

export function $bufferFromDataLike(source:TSDataLike, options?:DataConversionOptions): Buffer
{ return __bufferFromDataLike('$bufferFromDataLike()', source, options) ; }

/** @internal — $bufferFromDataLike() reporting a non byte element under the name fn */
export function __bufferFromDataLike(fn:string, source:TSDataLike, options?:DataConversionOptions): Buffer
{
    const [src, opts] = _toBytesOpts(source, options) ;
    return __bufferFromBytes(fn, src, opts) ;
}


// ===================== conversions to Uint8Array ==============================

export { $bufferFromArrayBuffer as $uint8ArrayFromArrayBuffer }

export function $uint8ArrayFromHexaString(source:Nullable<string>, foundationCode?:Nullable<boolean>): Nullable<Uint8Array>
{ return _foundationFromHex(source, _Uint8ArrayAlloc, !foundationCode ? Uint8Array.fromHex : undefined) ; }

export function $uint8ArrayFromBytes(source:Bytes, opts?:Nullable<DataConversionOptions>): Uint8Array
{ return __uint8ArrayFromBytes('$uint8ArrayFromBytes()', source, $value(opts, {})) ; }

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

export function $uint8ArrayFromDataLike(source:TSDataLike, options?:DataConversionOptions): Uint8Array
{ return __uint8ArrayFromDataLike('$uint8ArrayFromDataLike()', source, options) ; }

/** @internal — $uint8ArrayFromDataLike() reporting a non byte element under the name fn */
export function __uint8ArrayFromDataLike(fn:string, source:TSDataLike, options?:DataConversionOptions): Uint8Array
{
    const [src, opts] = _toBytesOpts(source, options) ;
    return __uint8ArrayFromBytes(fn, src, opts) ;
}

// ===================== conversions to Bytes ==============================
export { $bufferFromArrayBuffer as $bytesFromArrayBuffer }

export function $bytesFromDataLike(source:TSDataLike, opts?:Nullable<DataConversionOptions>): Bytes
{ return __bytesFromDataLike('$bytesFromDataLike()', source, $value(opts, {})) ; }

/** @internal — $bytesFromDataLike() reporting a non byte element under the name fn */
export function __bytesFromDataLike(fn:string, source:TSDataLike, opts?:Nullable<DataConversionOptions>): Bytes
{
    if (!$ok(opts)) { opts = {}; }
    if (source instanceof TSData || source instanceof ArrayBuffer || opts.forceCopy) { return __bufferFromDataLike(fn, source, opts) ; }
    const [sourceLen, start, end] = $lse(source, opts.start, opts.end) ;
    if (source instanceof Uint8Array) { return start > 0 || end < sourceLen ? source.subarray(start, end) : source ; }
    // a plain array is checked, and returned as it is when the interval covers it
    __checkBytes(fn, source, start, end) ;
    return start > 0 || end < sourceLen ? source.slice(start, end) : source ;
}

/** @internal — the bytes of a TSDataLike, without copy and without checking a plain array:
 *  for the functions which check the elements while they read them */
export function __uncheckedBytesFromDataLike(source:TSDataLike): Bytes {
    if (source instanceof TSData) { return source.mutableBuffer ; }
    return source instanceof ArrayBuffer ? $bufferFromArrayBuffer(source) : source ;
}

// ===================== conversions to array of uint8[] ==============================

export function $arrayFromBytes(source:Bytes, opts?:Nullable<DataConversionOptions>): uint8[]
{ return _arrayFromBytes('$arrayFromBytes()', source, $value(opts, {})) ; }

export function $arrayFromDataLike(source:TSDataLike, options?:Nullable<DataConversionOptions>): uint8[]
{
    const [src, opts] = _toBytesOpts(source, $value(options, {})) ;
    return _arrayFromBytes('$arrayFromDataLike()', src, opts) ;
}

function _arrayFromBytes(fn:string, source:Bytes, opts:DataConversionOptions): uint8[]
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


// ===================== conversions to ArrayBuffer ==============================
// WARNING: opts.forceCopy is useless here since we always have a copy
export function $arrayBufferFromBytes(source: Bytes, opts?:Nullable<DataConversionOptions>): ArrayBuffer
{ return _arrayBufferFromBytes('$arrayBufferFromBytes()', source, $value(opts, {})) ; }

function _arrayBufferFromBytes(fn:string, source: Bytes, opts:DataConversionOptions): ArrayBuffer {
    const [, start, end, len] = $lse(source, opts.start, opts.end) ;
    const ret = new ArrayBuffer(len);

    if (len > 0) {
        const view = new Uint8Array(ret);
        if (source instanceof Uint8Array) { view.set(source.subarray(start, end)) ; }
        else { _copyCheckedBytes(fn, source, start, end, view) ; }
    }
    return ret ;
}

export function $arrayBufferFromHexaString(source: Nullable<string>): Nullable<ArrayBuffer> {
    const u8 = _foundationFromHex(source, n => new Uint8Array(n)) ;
    if (!$ok(u8)) { return u8 as Nullable<ArrayBuffer> ; }
    return u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer ;
}

export function $arrayBufferFromDataLike(source:TSDataLike, opts?:Nullable<DataConversionOptions>): ArrayBuffer
{
    opts = $value(opts, {}) ;
    if (source instanceof ArrayBuffer) {
        const [sourceLen, start, end,] = $lse(source, opts.start, opts.end) ;
        return !opts.forceCopy && start === 0 && end === sourceLen ? source : source.slice(start, end) ;
    }
    else if (source instanceof TSData) { source = source.mutableBuffer ; }
    return _arrayBufferFromBytes('$arrayBufferFromDataLike()', source, opts) ;
}

// ===================== conversions to Blob ==============================
export async function $arrayBufferFromBlob(source:Blob):Promise<ArrayBuffer|null> {
    if (!$ok(source)) { return null ;}
    try { return await source.arrayBuffer() ; }
    catch { return null ; }
} 

export async function $bufferFromBlob(source:Blob):Promise<Buffer|null> {
    const data = await $arrayBufferFromBlob(source) ;
    return $ok(data) ? $bufferFromArrayBuffer(data!) : null ;
}

export async function $uint8ArrayFromBlob(source:Blob):Promise<Uint8Array|null> {
    if ($ismethod(source, 'bytes')) {
        try { return $valueornull(await (source as any).bytes()) ; }
        catch { return null ; }    
    }
    return await $bufferFromBlob(source) as Uint8Array | null ;
}

export function $blobFromBytes(source:Bytes): Blob
{ return _blobFromBytes('$blobFromBytes()', source) ; }

export function $blobFromDataLike(source: TSDataLike): Blob { 
    if (source instanceof ArrayBuffer) { return new Blob([source]) ; }
    if (source instanceof TSData) { return new Blob([source.mutableBuffer as BlobPart]) ; }
    return _blobFromBytes('$blobFromDataLike()', source) ;
}

function _blobFromBytes(fn:string, source:Bytes): Blob {
    const data = source instanceof Uint8Array ? source : _copyCheckedBytes(fn, source, 0, source.length, new Uint8Array(source.length)) ;
    return new Blob([data as BlobPart]) ;
}

// ===================== conversions to Uint32 ==============================
export function $uint32ArrayFromDataLike(source:TSDataLike,  isLittleEndian?:Nullable<boolean>, complete?:Nullable<boolean>): uint32[] {
    return $uint32ArrayFromUint8Array(__uint8ArrayFromDataLike('$uint32ArrayFromDataLike()', source), isLittleEndian, complete) ;
}

export function $uint32ArrayFromUint8Array(source:Uint8Array, isLittleEndian?:Nullable<boolean>, complete?:Nullable<boolean>):uint32[] {
    const littleEndian = !!isLittleEndian ;
    const remainder = source.length % 4 ;
    const compl = !!complete && remainder > 0 ? 1 : 0 ;
    const len = Math.trunc(source.length / 4) ;
    const dv = new DataView(source.buffer, source.byteOffset, source.byteLength);
    const ret = new Array<number>(len+compl) ;

    for (let i = 0 ; i < len ; i++) {
        ret[i] = dv.getUint32(i << 2, littleEndian) as uint32;
    }
    if (compl > 0) {
        const n = len << 2 ;
        ret[len] = 0 ;
        if (littleEndian) {
            for (let i = 0 ; i < remainder ; i++) { ret[len] |= source[n+i] << (i<<3) ; }
        }
        else {
            for (let i = 0 ; i < remainder ; i++) { ret[len] |= source[n+i] << (24-(i<<3)) ; }
        }
        ret[len] >>>= 0 ; // the bitwise operations give an int32
    }    
    return ret as uint32[] ;
}


// ===================== Base64 conversions ==============================

const base64KeyStr    = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const base64URLKeyStr = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

// Native Node's Buffer carries C++ base64 / hex codecs that are worth the
// (zero-copy) Uint8Array <-> Buffer bridge — up to ~50x faster than a JS scan on
// real payloads. The browser 'buffer' polyfill only ships JS codecs that are
// *slower* than the loops in this file, so there we stay pure-JS. Support for
// the 'base64url' encoding name is a reliable native-only marker.
const _nativeBuffer = typeof Buffer !== 'undefined'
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
function _nativeBase64(input: string): boolean { return _nativeBuffer && input.length >= 64 ; }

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

export function $encodeBase64(source: TSDataLike | string, encoding?:Nullable<EncodingOrCharset>): string
{ return __encodeBase64('$encodeBase64()', source, false, encoding) ; }

export function $encodeBase64URL(source: TSDataLike | string, encoding?:Nullable<EncodingOrCharset>): string
{ return __encodeBase64('$encodeBase64URL()', source, true, encoding) ; }

/** @internal — $encodeBase64() or $encodeBase64URL() reporting a non byte element under the name fn */
export function __encodeBase64(fn:string, source: TSDataLike | string, url: boolean, encoding?:Nullable<EncodingOrCharset>): string {
    const charset = $charset(encoding, TSCharset.binaryCharset()) ;
    const input = $isstring(source) ? charset.uint8ArrayFromString(source) : __uint8ArrayFromDataLike(fn, source) ;
    if (_nativeBuffer) {
        const b = Buffer.from(input.buffer, input.byteOffset, input.length) ; // zero-copy view
        return b.toString(url ? 'base64url' : 'base64') ; // 'base64url' emits no '=' padding
    }
    return __pureEncodeBase64(input, url) ;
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


const FoundationHexaStringRegex = /^[0-9a-fA-F]*$/ ;
function _Uint8ArrayAlloc(n:number) { return new Uint8Array(n) ; }

function _foundationFromHex(source:Nullable<string>, allocate:(n:number)=>Uint8Array, systemFunction?:(s:string)=>Uint8Array): Nullable<Uint8Array>
{
    if (!$defined(source)) { return undefined ; }
    if (typeof source !== 'string') { return null ; }
    if (!systemFunction) { return __hexaToBytes(source, 0, source.length, allocate) ; }
    const start = __hexaFirst(source, 0, source.length), end = __hexaLast(source, start, source.length) ;
    if (start === end) { return allocate(0) ; }
    const s = start === 0 && end === source.length ? source : source.slice(start, end) ; // no copy without white space
    if (s.length % 2 !== 0 || !FoundationHexaStringRegex.test(s)) { return null ; }
    try { return systemFunction(s) ; }
    catch { return null ; }
}

// the white spaces ignored at the start and at the end of an hexadecimal text (the ones of base64)
function _isHexaBlank(c:number):boolean { return c === 0x20 || c === 0x0A || c === 0x0D || c === 0x09 ; }

/** @internal — the start of source[start..end[ without its leading white spaces */
export function __hexaFirst(source:string, start:number, end:number):number {
    while (start < end && _isHexaBlank(source.codePointAt(start)!)) { start++ ; }
    return start ;
}

/** @internal — the end of source[start..end[ without its trailing white spaces */
export function __hexaLast(source:string, start:number, end:number):number {
    while (end > start && _isHexaBlank(source.codePointAt(end - 1)!)) { end-- ; }
    return end ;
}

// hexadecimal digit code -> value, -1 for the other ASCII characters
const _hexaNibbles: Int8Array = (() => {
    const t = new Int8Array(128).fill(-1) ;
    for (let i = 0 ; i < 10 ; i++) { t[0x30 + i] = i ; }
    for (let i = 0 ; i < 6 ; i++) { t[0x41 + i] = 10 + i ; t[0x61 + i] = 10 + i ; }
    return t ;
})() ;

function _bufferFromHex(source:Nullable<string>): Nullable<Buffer> {
    if (!$defined(source)) { return undefined ; }
    return typeof source === 'string' ? __hexaToBuffer(source, 0, source.length) : null ;
}

/** @internal — __hexaToBytes() giving a Buffer. From 128 digits, the native codec of Node is about three
 * times faster: it stops at the first invalid character and reads a non latin1 one as its low byte, so
 * a text is valid if it gives all its bytes and holds only latin1 characters */
export function __hexaToBuffer(source:string, sourceStart:number, sourceEnd:number): Buffer | null {
    const start = __hexaFirst(source, sourceStart, sourceEnd), end = __hexaLast(source, start, sourceEnd) ;
    const len = end - start ;
    if (!_nativeBuffer || len < 128) { return _hexaDigitsToBytes(source, start, end, Buffer.alloc) as Buffer | null ; }
    if (len % 2 !== 0) { return null ; }
    const s = start === 0 && end === source.length ? source : source.slice(start, end) ;
    const b = Buffer.from(s, 'hex') ;
    return b.length * 2 === len && !_nonLatin1Regex.test(s) ? b : null ;
}

/** @internal — the bytes of the hexadecimal text source[start..end[ (see $bufferFromHexaString(): its white
 * spaces at the start and at the end are ignored) written in allocate(), or null */
export function __hexaToBytes(source:string, sourceStart:number, sourceEnd:number, allocate:(n:number)=>Uint8Array): Uint8Array | null {
    const start = __hexaFirst(source, sourceStart, sourceEnd) ;
    return _hexaDigitsToBytes(source, start, __hexaLast(source, start, sourceEnd), allocate) ;
}

// the bytes of source[start..end[, which must be an even number of hexadecimal digits and nothing else,
// written in allocate(), or null. The pure JS decoder (browsers, QuickJS, short texts), much faster than
// a validation followed by Buffer
function _hexaDigitsToBytes(source:string, start:number, end:number, allocate:(n:number)=>Uint8Array): Uint8Array | null {
    if ((end - start) % 2 !== 0) { return null ; }
    const bytes = allocate((end - start) >> 1) ;
    for (let i = start, j = 0 ; i < end ; i += 2) {
        const hi = source.codePointAt(i)!, lo = source.codePointAt(i + 1)! ;
        if ((hi | lo) > 0x7F) { return null ; }
        const v = (_hexaNibbles[hi] << 4) | _hexaNibbles[lo] ; // negative for a non hexadecimal character
        if (v < 0) { return null ; }
        bytes[j++] = v ;
    }
    return bytes ;
}

export function $encodeHexa(source:TSDataLike, toLowerCase?:boolean):string
{
    // toLowerCase used to be forgotten for a TSData and an ArrayBuffer
    if (source instanceof TSData) { return _encodeBytesToHexa('$encodeHexa()', source.mutableBuffer, toLowerCase) ; }
    else if (source instanceof ArrayBuffer) { return _encodeBytesToHexa('$encodeHexa()', $bufferFromArrayBuffer(source), toLowerCase) ; }
    return _encodeBytesToHexa('$encodeHexa()', source, toLowerCase) ;
}

export function $encodeBytesToHexa(source:Bytes, toLowerCase?:boolean):string
{ return _encodeBytesToHexa('$encodeBytesToHexa()', source, toLowerCase) ; }

function _encodeBytesToHexa(fn:string, source:Bytes, toLowerCase?:boolean):string {
    // The native Buffer hex codec (C++, single pass) beats the JS table loop once
    // the payload is big enough to amortize the zero-copy Uint8Array -> Buffer
    // bridge ; below that, and always with the browser polyfill, the loop wins.
    if (_nativeBuffer && source instanceof Uint8Array && source.length >= 32) {
        const b = source instanceof Buffer ? source
                : Buffer.from(source.buffer, source.byteOffset, source.length) ;
        const hex = b.toString('hex') ; // always lowercase
        return toLowerCase ? hex : hex.toUpperCase() ;
    }
    const len = $length(source) ;
    if (!len) { return '' ; }
    const table = toLowerCase ? FoundationHexaBytesLower : FoundationHexaBytesUpper ;
    const typed = source instanceof Uint8Array ; // only the elements of a plain array need a check
    let s = '' ;
    for (let i = 0 ; i < len ; i++) { s += table[typed ? source[i] : __checkedByte(fn, source, i)] ; }
    return s ;
}

// ===================== Data operations ==============================
export function $dataXOR(a:TSDataLike, b:TSDataLike):Buffer {
    const len = Math.max($length(a), $length(b)) ;
    const ret = Buffer.allocUnsafe(len) ;
    if (!len) { return ret ; }
    // the elements of a plain array are checked while they are read (a single pass)
    const ab = __uncheckedBytesFromDataLike(a) ;
    const bb = __uncheckedBytesFromDataLike(b) ;
    for (let i = 0 ; i < len ; i++) { ret[i] = _xorOperand(ab, i) ^ _xorOperand(bb, i) ; }
    return ret ;
}

// the byte at index i, 0 beyond the end (the shortest operand is completed with zeros)
function _xorOperand(bytes:Bytes, i:number):number {
    if (i >= bytes.length) { return 0 ; }
    return bytes instanceof Uint8Array ? bytes[i] : __checkedByte('$dataXOR()', bytes, i) ;
}

// ===================== Data description ==============================
interface BufferAspectOptions {
    prefix?: string;
    suffix?: string;
    name?: string;
    separator?: string;
    showLength?: boolean;
    transformFn?: (n: number) => string;
}

const __dataAspectDefaultOptions: BufferAspectOptions = {
    prefix: '[',
    suffix: ']',
    separator: ',',
    showLength: true
};


export function $dataAspect(source: Bytes | Uint16Array | Uint32Array, opts: BufferAspectOptions = {}) {
    opts = { ...__dataAspectDefaultOptions, ...opts } ; // partial options used to lose the defaults
    const fn = $isfunction(opts.transformFn) ? opts.transformFn! : (n: number) => n.toString();
    const hasPrefix = !!opts.prefix?.length ;
    let s = _dataAspectHeader(source, opts) ;
    if (hasPrefix) { s += opts.prefix! ; }
    if (source.length > 0) {
        if (hasPrefix) { s += ' ' ; }
        s += Array.from(source, v => fn(v)).join(opts.separator + ' ') ;
    }
    return opts.suffix?.length ? s + ` ${opts.suffix}` : s;
}

// the name and the length of the data, followed by a space if not empty
function _dataAspectHeader(source: Bytes | Uint16Array | Uint32Array, opts: BufferAspectOptions):string {
    let s = $ok(opts.name) ? opts.name! : source.constructor.name;
    if (opts.showLength) { s += `(${source.length})`; }
    return s.length > 0 ? s + ' ' : s ;
}

declare global {
    export interface String {
        base64String:    (this: string, encoding?:Nullable<EncodingOrCharset>) => string; // warning: default string encoding is Bynary
        base64URL:       (this: string, encoding?:Nullable<EncodingOrCharset>) => string; // idem
        decodeBase64:    (this: string) => Uint8Array;
        decodeBase64URL: (this: string) => Uint8Array;
    }

    // TypeScript does not know this valid static method
    export interface Uint8ArrayConstructor {
        fromHex(hexaString: string): Uint8Array;
    }
    export interface Uint8Array {
        leafInspect:         (this: any) => string;
        base64String:        (this: any) => string;
        base64URL:           (this: any) => string;
        hexaString:          (this: any, toLowerCase?:boolean) => string;
        isGenuineUint8Array: (this: any) => boolean ;
        XOR:                 (this: TSDataLike, other: TSDataLike) => Buffer;
    }
    export interface Uint16Array {
        leafInspect: (this: Uint16Array) => string;
    }
    export interface Uint32Array {
        leafInspect: (this: Uint32Array) => string;
    }
    export interface ArrayBuffer {
        leafInspect:  (this: any) => string;
        base64String: (this: any) => string;
        base64URL:    (this: any) => string;
        hexaString:   (this: any, toLowerCase?:boolean) => string;
        XOR:          (this: TSDataLike, other:TSDataLike) => Buffer;
    }
}
$declareMethods(Uint8Array, {
    isGenuineUint8Array(this:Uint8Array): boolean { return this.constructor.name === 'Uint8Array' ; }, 
    leafInspect(this: Uint8Array): string { 
        return this.constructor.name === 'Uint8Array' ? $dataAspect(this) : '<' + $dataAspect(this, { prefix: '', suffix: '', separator: '', showLength: false, transformFn: (n) => __hex2(n) }) + '>' ; 
    },
    base64String(this: Uint8Array): string { return $encodeBase64(this); }, // since Buffer is a subclass of Uint8Array, also available on buffer
    base64URL(this: Uint8Array): string { return $encodeBase64URL(this); }, //idem
    hexaString(this: any, toLowerCase?:boolean): string { return $encodeBytesToHexa(this, toLowerCase) ; }, // since Buffer is a subclass of Uint8Array, also available on buffer
    XOR(this:TSDataLike, other:TSDataLike) { return $dataXOR(this, other) ; },
}) ;

$declareMethods(Uint16Array, {
    leafInspect(this: Uint16Array): string { return $dataAspect(this); },
}) ;

$declareMethods(Uint32Array, {
    leafInspect(this: Uint32Array): string { return $dataAspect(this); },
}) ;

$declareMethods(ArrayBuffer, {
    leafInspect(this: any): string {
        const buf = $bufferFromArrayBuffer(this);
        return 'ArrayBuffer { [Uint8Contents]: <' + $dataAspect(buf, { prefix: '', suffix: '', separator: '', showLength: false, name: '', transformFn: (n) => __hex2(n, true) }) + '>, [byteLength]: ' + buf.length + ' }';
    },
    base64String(this: any): string { return $encodeBase64(this) ; },
    base64URL(this: any): string { return $encodeBase64URL(this) ; },
    hexaString(this: any, toLowerCase?:boolean): string { return $encodeBytesToHexa($bufferFromArrayBuffer(this), toLowerCase) ; },
    XOR(this:TSDataLike, other:TSDataLike) { return $dataXOR(this, other) ; },
}) ;

$declareMethods(String, {
    decodeBase64(this: string): Uint8Array { return $decodeBase64(this); },
    decodeBase64URL(this: string): Uint8Array { return $decodeBase64URL(this); },
    base64String(this: string,  encoding?:Nullable<EncodingOrCharset>): string { return $encodeBase64(this, encoding); },
    base64URL(this: string, encoding?:Nullable<EncodingOrCharset>): string { return $encodeBase64URL(this, encoding); },
}) ;

// ===================== bytes checking ==============================
// (the byte checks themselves are in bytescheck.ts)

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

// ===================== private functions ==============================

function _toBytesOpts(source:TSDataLike, opts?:Nullable<DataConversionOptions>): [Bytes, DataConversionOptions]
{
    if (!$ok(opts)) { opts = {}; }
    if (source instanceof ArrayBuffer) {
        return [$bufferFromArrayBuffer(source), opts] ; // a view: forceCopy is honoured by the Bytes conversion
    }
    else if (source instanceof TSData) {
        return [source.mutableBuffer, opts] ; 
    }
    return [source, opts] ;
}

