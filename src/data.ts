import { Bytes, Nullable, TSDataLike, uint32, uint8 } from "./types";

// core imports
import { $lse } from "./numbercore";
import * as __bytescore from "./bytescore";
import { $defined, $isfunction, $ismethod, $isstring, $length, $ok, $value, $valueornull } from "./core";
import { __hex2, FoundationHexaBytesLower, FoundationHexaBytesUpper } from "./string_tables";
import { TSError } from "./tserrors";
import { __checkBytes, __checkedByte } from "./bytescore";
import { $declareMethods } from "./object";
import type { DataConversionOptions } from "./bytescore";

// other foundation imports
import { $charset, EncodingOrCharset, TSCharset } from "./tscharset";
import { TSData } from "./tsdata";


export type { DataConversionOptions, DataInterval } from "./bytescore" ;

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

export const $bufferFromArrayBuffer: typeof __bytescore.$bufferFromArrayBuffer = __bytescore.$bufferFromArrayBuffer ;

export function $bufferFromBytes(source:Bytes, opts?:Nullable<DataConversionOptions>): Buffer
{ return __bytescore.__bufferFromBytes('$bufferFromBytes()', source, $value(opts, {})) ; }

/** @internal */
export const __bufferFromBytes: typeof __bytescore.__bufferFromBytes = __bytescore.__bufferFromBytes ;

export function $bufferFromDataLike(source:TSDataLike, options?:Nullable<DataConversionOptions>): Buffer
{ return __bufferFromDataLike('$bufferFromDataLike()', source, $value(options, {})) ; }

/** @internal — $bufferFromDataLike() reporting a non byte element under the name fn */
export function __bufferFromDataLike(fn:string, source:TSDataLike, options?:DataConversionOptions): Buffer
{
    const [src, opts] = _toBytesOpts(source, options) ;
    return __bytescore.__bufferFromBytes(fn, src, opts) ;
}


// ===================== conversions to Uint8Array ==============================

export { $bufferFromArrayBuffer as $uint8ArrayFromArrayBuffer }

export function $uint8ArrayFromHexaString(source:Nullable<string>, foundationCode?:Nullable<boolean>): Nullable<Uint8Array>
{ return _foundationFromHex(source, _Uint8ArrayAlloc, !foundationCode ? Uint8Array.fromHex : undefined) ; }

export function $uint8ArrayFromBytes(source:Bytes, opts?:Nullable<DataConversionOptions>): Uint8Array
{ return __bytescore.__uint8ArrayFromBytes('$uint8ArrayFromBytes()', source, $value(opts, {})) ; }

/** @internal */
export const __uint8ArrayFromBytes: typeof __bytescore.__uint8ArrayFromBytes = __bytescore.__uint8ArrayFromBytes ;

export function $uint8ArrayFromDataLike(source:TSDataLike, options?:Nullable<DataConversionOptions>): Uint8Array
{ return __uint8ArrayFromDataLike('$uint8ArrayFromDataLike()', source, $value(options, {})) ; }

export interface StringOrDataConversionOptions extends DataConversionOptions {
    encoding?: EncodingOrCharset | null ;
}

// we also have an internal version __uint8ArrayFromStringOrDataLike() that takes a function name as the first argument and no data conversion options.
export function $uint8ArrayFromStringOrDataLike(source:string|TSDataLike, options?:Nullable<StringOrDataConversionOptions>): Uint8Array
{ 
    const opts = $value(options, {}) ;
    if ($isstring(source)) {
        return $charset(opts.encoding, TSCharset.binaryCharset()).uint8ArrayFromString(source, opts.start, opts.end) ;
    }
    return __uint8ArrayFromDataLike('$uint8ArrayFromStringOrDataLike()', source, opts) ;
}

/** @internal — $uint8ArrayFromDataLike() reporting a non byte element under the name fn */
export function __uint8ArrayFromDataLike(fn:string, source:TSDataLike, options?:DataConversionOptions): Uint8Array
{
    const [src, opts] = _toBytesOpts(source, options) ;
    return __bytescore.__uint8ArrayFromBytes(fn, src, opts) ;
}

/** @internal — a string converted by the charset encoding (binary by default), else $uint8ArrayFromDataLike() reporting a non byte element under the name fn */
export function __uint8ArrayFromStringOrDataLike(fn:string, source:string|TSDataLike, encoding?:Nullable<EncodingOrCharset>):Uint8Array
{
    return $isstring(source) ?
           $charset(encoding, TSCharset.binaryCharset()).uint8ArrayFromString(source) :
           __uint8ArrayFromDataLike(fn, source) ;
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
{ return __bytescore.__arrayFromBytes('$arrayFromBytes()', source, $value(opts, {})) ; }

export function $arrayFromDataLike(source:TSDataLike, options?:Nullable<DataConversionOptions>): uint8[]
{
    const [src, opts] = _toBytesOpts(source, $value(options, {})) ;
    return __bytescore.__arrayFromBytes('$arrayFromDataLike()', src, opts) ;
}


// ===================== conversions to ArrayBuffer ==============================
// WARNING: opts.forceCopy is useless here since we always have a copy
export function $arrayBufferFromBytes(source: Bytes, opts?:Nullable<DataConversionOptions>): ArrayBuffer
{ return __bytescore.__arrayBufferFromBytes('$arrayBufferFromBytes()', source, $value(opts, {})) ; }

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
    return __bytescore.__arrayBufferFromBytes('$arrayBufferFromDataLike()', source, opts) ;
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
{ return __bytescore.__blobFromBytes('$blobFromBytes()', source) ; }

export function $blobFromDataLike(source: TSDataLike): Blob { 
    if (source instanceof ArrayBuffer) { return new Blob([source]) ; }
    if (source instanceof TSData) { return new Blob([source.mutableBuffer as BlobPart]) ; }
    return __bytescore.__blobFromBytes('$blobFromDataLike()', source) ;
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

// the base64 decoders, __base64InvalidIndex() and the pure-JS encoder live in bytescore.ts
/** @internal */
export const __decodeBase64: typeof __bytescore.__decodeBase64 = __bytescore.__decodeBase64 ;
/** @internal */
export const __decodeBase64OrNull: typeof __bytescore.__decodeBase64OrNull = __bytescore.__decodeBase64OrNull ;
/** @internal */
export const __pureDecodeBase64: typeof __bytescore.__pureDecodeBase64 = __bytescore.__pureDecodeBase64 ;
/** @internal */
export const __base64InvalidIndex: typeof __bytescore.__base64InvalidIndex = __bytescore.__base64InvalidIndex ;
/** @internal */
export const __pureEncodeBase64: typeof __bytescore.__pureEncodeBase64 = __bytescore.__pureEncodeBase64 ;
export const $decodeBase64: typeof __bytescore.$decodeBase64 = __bytescore.$decodeBase64 ;
export const $decodeBase64URL: typeof __bytescore.$decodeBase64URL = __bytescore.$decodeBase64URL ;
const _nativeBuffer = __bytescore.__nativeBase64Codec ;
const _pureEncodeBase64 = __bytescore.__pureEncodeBase64 ;
const _nonLatin1Regex = /[\u0100-\uFFFF]/ ; // immediate on a one-byte string

export function $encodeBase64(source: TSDataLike | string, encoding?:Nullable<EncodingOrCharset>): string
{ return __encodeBase64('$encodeBase64()', source, false, encoding) ; }

export function $encodeBase64URL(source: TSDataLike | string, encoding?:Nullable<EncodingOrCharset>): string
{ return __encodeBase64('$encodeBase64URL()', source, true, encoding) ; }

/** @internal — $encodeBase64() or $encodeBase64URL() reporting a non byte element under the name fn */
export function __encodeBase64(fn:string, source: TSDataLike | string, url: boolean, encoding?:Nullable<EncodingOrCharset>): string {
    const input = __uint8ArrayFromStringOrDataLike(fn, source, encoding) ;
    if (_nativeBuffer) {
        const b = Buffer.from(input.buffer, input.byteOffset, input.length) ; // zero-copy view
        return b.toString(url ? 'base64url' : 'base64') ; // 'base64url' emits no '=' padding
    }
    return _pureEncodeBase64(input, url) ;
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

export function $encodeHexa(source:TSDataLike, toLowerCase?:Nullable<boolean>):string
{
    // toLowerCase used to be forgotten for a TSData and an ArrayBuffer
    if (source instanceof TSData) { return _encodeBytesToHexa('$encodeHexa()', source.mutableBuffer, toLowerCase) ; }
    else if (source instanceof ArrayBuffer) { return _encodeBytesToHexa('$encodeHexa()', $bufferFromArrayBuffer(source), toLowerCase) ; }
    return _encodeBytesToHexa('$encodeHexa()', source, toLowerCase) ;
}

export function $encodeBytesToHexa(source:Bytes, toLowerCase?:Nullable<boolean>):string
{ return _encodeBytesToHexa('$encodeBytesToHexa()', source, toLowerCase) ; }

function _encodeBytesToHexa(fn:string, source:Bytes, toLowerCase?:Nullable<boolean>):string {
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
    showLength?: boolean | null;
    transformFn?: (n: number) => string;
}

const __dataAspectDefaultOptions: BufferAspectOptions = {
    prefix: '[',
    suffix: ']',
    separator: ',',
    showLength: true
};


export function $dataAspect(source: Bytes | Uint16Array | Uint32Array, opts?: Nullable<BufferAspectOptions>) {
    opts = $ok(opts) ? { ...__dataAspectDefaultOptions, ...opts } : { ...__dataAspectDefaultOptions } ; // partial options used to lose the defaults
    opts.showLength ??= __dataAspectDefaultOptions.showLength ;
    const fn = $isfunction(opts.transformFn) ? opts.transformFn : (n: number) => n.toString();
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
        hexaString:          (this: any, toLowerCase?:Nullable<boolean>) => string;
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
        hexaString:   (this: any, toLowerCase?:Nullable<boolean>) => string;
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
    hexaString(this: any, toLowerCase?:Nullable<boolean>): string { return $encodeBytesToHexa(this, toLowerCase) ; }, // since Buffer is a subclass of Uint8Array, also available on buffer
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
    hexaString(this: any, toLowerCase?:Nullable<boolean>): string { return $encodeBytesToHexa($bufferFromArrayBuffer(this), toLowerCase) ; },
    XOR(this:TSDataLike, other:TSDataLike) { return $dataXOR(this, other) ; },
}) ;

$declareMethods(String, {
    decodeBase64(this: string): Uint8Array { return $decodeBase64(this); },
    decodeBase64URL(this: string): Uint8Array { return $decodeBase64URL(this); },
    base64String(this: string,  encoding?:Nullable<EncodingOrCharset>): string { return $encodeBase64(this, encoding); },
    base64URL(this: string, encoding?:Nullable<EncodingOrCharset>): string { return $encodeBase64URL(this, encoding); },
}) ;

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

