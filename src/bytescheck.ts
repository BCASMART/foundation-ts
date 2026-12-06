import { TSError } from "./tserrors";
import { __tsdataBytes, Bytes, uint8, UINT8_MAX } from "./types";

// ===================== bytes checking ==============================
// Internal module (not exported by index.ts) with no dependency on data.ts or compare.ts,
// so that both of them (and other modules) can use it without an import cycle.

// For TypeScript an uint8[] only holds bytes, but at run time a plain array can hold anything. Its elements
// are checked when they are read as bytes: Buffer.from() or an Uint8Array silently truncated them (258 -> 2,
// -1 -> 255, 2.7 -> 2, '1' -> 1). A typed array (Uint8Array, Buffer) only holds bytes and is never scanned.

/** @internal — source[i] if it is a byte (an integer from 0 to 255), otherwise a TSError naming the function fn */
export function __checkedByte(fn:string, source:ArrayLike<any>, i:number):uint8 {
    const v = source[i] ;
    // the same test as $isunsigned(v, UINT8_MAX), without its calls (it runs for each element):
    // NaN fails v >= 0, Infinity fails v <= UINT8_MAX, 2.7 fails v % 1 === 0 (and -0 is accepted as 0)
    if (typeof v !== 'number' || !(v >= 0 && v <= UINT8_MAX && v % 1 === 0)) { __throwNotAByte(fn, i, v) ; }
    return v as uint8 ;
}

/** @internal — checks source[start, end[ when source is a plain array (nothing is done for a typed array) */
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
