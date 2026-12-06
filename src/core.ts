// Leaf module holding the primitive helpers needed by tserrors.ts. It must only import (at
// runtime) leaf modules (types.ts, string_tables.ts) so that tserrors.ts stays out of any
// import cycle. Not exported from index.ts: every function here is re-exported, with the same
// name and the same function object, by its historical module (commons, strings, utils).
import { Bytes, int, INT_MAX, INT_MAX_BIG, INT_MIN, INT_MIN_BIG, NormativeStringEncoding, Nullable, StringEncoding, TSDataLike, uint, UINT_MAX, UINT_MAX_BIG, UINT_MIN, UINT_MIN_BIG } from "./types";
import type { TSData } from "./tsdata";
import { FoundationStringEncodingsMap, FoundationWhiteSpacesNumberCodeSet, FoundationWhiteSpacesStringCodeSet } from "./string_tables";

export function $defined<T>(o: T): o is Exclude<T, undefined>
{ return o !== undefined ; }

export function $ok<T>(o: T): o is NonNullable<T>
{ return o !== null && o !== undefined ; }

export function $isobject(o: any): o is object
{ return $ok(o) && typeof o === 'object' ; }

export function $isfunction(o:any):o is Function { return typeof o === 'function' ; }

export function $isint(o:any, minimum:number = INT_MIN, maximum:number = INT_MAX) : o is number
{ return typeof o === 'number' && Number.isSafeInteger(<number>o) && <number>o >= minimum && <number>o <= maximum; }

export function $isunsigned(o:any, maximum:number=UINT_MAX) : o is number
{ return typeof o === 'number' && Number.isSafeInteger(<number>o) && <number>o >= 0 && <number>o <= maximum ; }

export function $length(s: Nullable<string | TSDataLike | Blob>) : number
{ 
    if (typeof s === 'string') { return s.length ; }
    if (!$ok(s)) { return 0 ; }
    if (Array.isArray(s) || s instanceof Uint8Array) { return s.length ; } // the most frequent ones first
    if (s instanceof ArrayBuffer) { return s.byteLength ; }
    return __isBlob(s) ? s.size : (<Bytes|TSData>s).length ;
}

// `globalThis.X` and not `typeof X`: Node defines some of its globals (eg. Blob) with a getter
// which `typeof X` calls each time (4 times slower)

/** @internal true if `v` is an URL, false (without throwing) where there is no URL class */
export function __isURL(v:any): v is URL
{ const U = globalThis.URL ; return typeof U === 'function' && v instanceof U ; }

/** @internal true if `v` is a Blob (or a File), false (without throwing) where there is no Blob class (eg. QuickJS) */
export function __isBlob(v:any): v is Blob
{ const B = globalThis.Blob ; return typeof B === 'function' && v instanceof B ; }

/** @internal */
export function $strlen(s: Nullable<string>) : number
{ return typeof s === 'string' ? s.length : 0 ; }

export function $isproperty(obj:any, prop:string):boolean
{ return prop.length > 0 && $isobject(obj) && (prop in obj) ; }

export function $ismethod(obj:any, meth:Nullable<string|symbol>):boolean
{ return (typeof meth === 'symbol' || $strlen(meth) > 0) && $ok(obj) && $isfunction(obj[meth!]) ; }

export function $value<T>(o:Nullable<T>, v:T):T
{ return $ok(o) ? o : v ; }

export function $valueornull<T>(o:Nullable<T>):T|null
{ return $ok(o) ? o : null ;}

export function $valueorundefine<T>(o:Nullable<T>):T|undefined
{ return $ok(o) ? o : undefined ;}

export function $isstring(o: any): o is string
{ return typeof o === 'string' ; }

export function $iswhitespace(s: Nullable<string|number>) : boolean
{
    if (typeof s === 'string') { return FoundationWhiteSpacesStringCodeSet.has(s) ; }
    return $ok(s) && FoundationWhiteSpacesNumberCodeSet.has(s) ;
}

export function $isnumber(o: any): o is number
{ return typeof o === 'number' && Number.isFinite(o) ; }

export function $isbool(o: any): o is boolean
{ return typeof o === 'boolean' ; }

export function $isarray(o:any) : o is any[]
{ return Array.isArray(o) ; }

export function $isiterable(o:any) : boolean 
{ return $isarray(o) || $ismethod(o, Symbol.iterator) ;}

// '__proto__', 'constructor' and 'prototype' are never read or written from external data: writing
// obj['__proto__'] changes the prototype of obj, and these keys give access to the functions which
// build the objects. A key which is not a string (eg. a symbol) is not a safe key either
const __unsafeKeys:ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']) ;
export function $issafekey(k:any):boolean { return typeof k === 'string' && !__unsafeKeys.has(k) ; }

export function $totype<T>(v:any):T|null { return  $ok(v) ? <T>v : null ; }

export function $capacityForCount(count:number):uint
{
    count = count <= 0 ? 0 : Math.ceil(count) ;
    // plain arithmetic: 32 bits bitwise operators would overflow from about 1.43e9
    return (count < 128 ? __capacitiesForCounts[count] : Math.floor((count + Math.floor(count / 2)) / 256) * 256 + 256) as uint; 
}

export function $count<T=any>(a: Nullable<ArrayLike<T> | Set<T>>) : number
{
    if (a instanceof Set) { return a.size ; }
    return $ok(a) ? (<ArrayLike<T>>a).length : 0 ;
}

// unknown encoding returns utf8
export function $encoding(e:Nullable<StringEncoding>):NormativeStringEncoding {
    if ($strlen(e) === 0 || e === 'utf8') { return 'utf8' ; }
    return $value(FoundationStringEncodingsMap.get(e!), 'utf8') ;
}

// full-trim
export function $ftrim(s: Nullable<string>): string {
    if (typeof s !== 'string' || !s.length) { return ''; } // a non string (eg. an array, from JavaScript) used to throw
    const str = s! ; const n = str.length ;
    let i = 0 ;
    while (i < n && FoundationWhiteSpacesNumberCodeSet.has(str.codePointAt(i)!)) { i++ ; }
    if (i === n) { return '' ; }
    let j = n ;
    while (FoundationWhiteSpacesNumberCodeSet.has(str.codePointAt(j - 1)!)) { j-- ; }
    return i === 0 && j === n ? str : str.slice(i, j) ;
}

export enum TSBrowserOS {
    notInBrowser,
    unknownOS,
    android,
    iOS,
    linux,
    macOS,
    tvOS,
    windows,
    chromeOS
} ;

/**
 * The OS of the browser (or of the JavaScript engine) running the library, or `notInBrowser`
 * under Node (and Bun or Deno, which emulate Node). Computed once, then cached in `$browserOS.os`
 * (set it to undefined to compute it again). Never throws. See `__browserOSFromGlobals()`.
 */
export function $browserOS(): TSBrowserOS {
    let os = ($browserOS as any).os ;
    if (os === undefined) { os = ($browserOS as any).os = __browserOSFromGlobals(globalThis) ; }
    return os ;
}

/**
 * true when the library does not run under Node (nor Bun or Deno): in a browser page, in a web
 * worker or in another JavaScript engine (eg. QuickJS). The library then uses its portable code
 * (no file system, no `process`).
 */
export function $inbrowser():boolean { return $browserOS() !== TSBrowserOS.notInBrowser ; }

/**
 * @internal
 * The detection done by `$browserOS()` on `globalThis`, for any object describing a global object
 * (the tests give fake ones). Never throws.
 * - a DOM (`window` and `document`) is a browser, even in Node (jsdom, Electron) ;
 * - otherwise `process.versions.node` means Node (or Bun, or Deno 2) ;
 * - otherwise (web workers, QuickJS...) the OS comes from `navigator.userAgentData.platform`,
 *   then from `navigator.userAgent` and `navigator.platform`, then from QuickJS `os.platform`
 *   (`qjs --std`), else it is `unknownOS`.
 */
export function __browserOSFromGlobals(g:any):TSBrowserOS {
    let node = false ;
    try {
        const win = g?.window ;
        const dom = $isobject(win) && $isobject(g.document) ;
        node = !dom && typeof g?.process?.versions?.node === 'string' ;
        if (node) { return TSBrowserOS.notInBrowser ; }
        const nav = (dom ? (win as any).navigator : undefined) ?? g?.navigator ;
        return _osFromNavigator(nav) ?? _osFromQuickJS(g) ?? TSBrowserOS.unknownOS ;
    }
    catch { return node ? TSBrowserOS.notInBrowser : TSBrowserOS.unknownOS ; } // a getter which throws
}

function _osFromNavigator(nav:any):TSBrowserOS|undefined {
    if (!$isobject(nav)) { return undefined ; }
    const n = nav as any ;
    const touch = typeof n.maxTouchPoints === 'number' && n.maxTouchPoints > 1 ;
    const platform = n.userAgentData?.platform ; // User-Agent Client Hints (Chromium)
    const os = typeof platform === 'string' ? _osFromPlatformName(platform.toLowerCase(), touch) : undefined ;
    if (os !== undefined) { return os ; }
    const agent = `${typeof n.userAgent === 'string' ? n.userAgent : ''} ${typeof n.platform === 'string' ? n.platform : ''}`.toLowerCase() ;
    if (/windows|win32|win64|wow64|wince/.test(agent)) { return TSBrowserOS.windows ; }
    if (agent.includes('android')) { return TSBrowserOS.android ; } // before linux
    if (/\bcros\b/.test(agent)) { return TSBrowserOS.chromeOS ; }  // before linux
    if (/appletv|apple tv|tvos/.test(agent)) { return TSBrowserOS.tvOS ; }
    if (/iphone|ipad|ipod/.test(agent)) { return TSBrowserOS.iOS ; } // before macOS ("like Mac OS X")
    // Safari on iPadOS says it is a Mac: only the touch screen tells them apart
    if (/macintosh|mac os|macintel|macppc/.test(agent)) { return touch ? TSBrowserOS.iOS : TSBrowserOS.macOS ; }
    if (/linux|ubuntu|debian|fedora|centos|red hat|suse/.test(agent)) { return TSBrowserOS.linux ; } // not the other unixes
    return undefined ;
}

function _osFromPlatformName(p:string, touch:boolean):TSBrowserOS|undefined {
    switch (p) {
        case 'windows': return TSBrowserOS.windows ;
        case 'macos': return touch ? TSBrowserOS.iOS : TSBrowserOS.macOS ;
        case 'ios': case 'ipados': return TSBrowserOS.iOS ;
        case 'android': return TSBrowserOS.android ;
        case 'chrome os': case 'chromeos': case 'chromium os': return TSBrowserOS.chromeOS ;
        case 'linux': return TSBrowserOS.linux ;
        default: return undefined ; // '', 'Unknown'...
    }
}

// QuickJS (`qjs --std`) has `std` and `os` globals
function _osFromQuickJS(g:any):TSBrowserOS|undefined {
    if (!$isobject(g?.std) || !$isobject(g?.os)) { return undefined ; }
    switch (g.os.platform) {
        case 'linux': return TSBrowserOS.linux ;
        case 'darwin': return TSBrowserOS.macOS ;
        case 'win32': return TSBrowserOS.windows ;
        default: return undefined ;
    }
}

const __capacitiesForCounts = [
    /* 000 */   2,   2,   4,   4,   8,   8,   8,   8,
    /* 008 */  16,  16,  16,  16,  16,  16,  16,  16,
    /* 016 */  32,  32,  32,  32,  32,  32,  32,  32,
    /* 024 */  32,  32,  32,  32,  32,  32,  32,  32,
    /* 032 */  64,  64,  64,  64,  64,  64,  64,  64,
    /* 040 */  64,  64,  64,  64,  64,  64,  64,  64,
    /* 048 */  64,  64,  64,  64,  64,  64,  64,  64,
    /* 056 */ 128, 128, 128, 128, 128, 128, 128, 128,
    /* 064 */ 128, 128, 128, 128, 128, 128, 128, 128,
    /* 072 */ 128, 128, 128, 128, 128, 128, 128, 128,
    /* 080 */ 128, 128, 128, 128, 128, 128, 128, 128,
    /* 088 */ 128, 128, 128, 128, 128, 128, 128, 128,
    /* 096 */ 128, 128, 128, 128, 128, 128, 128, 128,
    /* 104 */ 256, 256, 256, 256, 256, 256, 256, 256,
    /* 112 */ 256, 256, 256, 256, 256, 256, 256, 256,
    /* 120 */ 256, 256, 256, 256, 256, 256, 256, 256] ;

export function $toint(v:Nullable<string|number|bigint>, defaultValue:int=<int>0) : int
{
    if (!$ok(v)) { return defaultValue ; }
    else if (typeof v === 'bigint') {
        v = v >= INT_MIN_BIG && v <= INT_MAX_BIG ? Number(v) : defaultValue ;
    }
    else if (typeof v === 'string') { v = Number.parseInt(v, 10) ; }
    return Number.isNaN(v) ? defaultValue : Math.max(INT_MIN, Math.trunc(Math.min(v, INT_MAX))) as int ;
}

export function $tounsigned(v:Nullable<string|number>, defaultValue:uint=<uint>0) : uint
{
    if (!$ok(v)) { return defaultValue ; }
    else if (typeof v === 'bigint') {
        v = v >= UINT_MIN_BIG && v <= UINT_MAX_BIG ? Number(v) : defaultValue ;
    }
    else if (typeof v === 'string') { v = Number.parseInt(v, 10) ; }
    return Number.isNaN(v) ? defaultValue : Math.max(UINT_MIN, Math.trunc(Math.min(v, UINT_MAX))) as uint ;
}

/**
 * rounds half away from zero to decimalPlaces (clamped in [-22, 22], default 0).
 * Values with nothing left to round (|v| scaled >= 2^52, non finite) are returned as is.
 */
export function $round(v:number, decimalPlaces?:Nullable<number>):number {
    const d = Math.max(-22, Math.min(22, $toint(decimalPlaces, 0 as int))) ;
    const p = Math.pow(10, Math.abs(d)) ; // exact for |d| <= 22
    const x = d >= 0 ? v * p : v / p ;
    if (!Number.isFinite(x) || Math.abs(x) >= 4503599627370496) { return v ; } // 2^52: no fractional part left
    const r = Math.sign(x) * Math.round(Math.abs(x) * (1 + Number.EPSILON)) ;
    return d >= 0 ? r / p : r * p ;
}

export function $fpad2(v: number, failedChar?:Nullable<string>) : string { return $fpad(v,2, failedChar) ; }
export function $fpad3(v: number, failedChar?:Nullable<string>) : string { return $fpad(v,3, failedChar) ; }
export function $fpad4(v: number, failedChar?:Nullable<string>) : string { return $fpad(v,4, failedChar) ; }
export function $fpad(v: number, pad:number, failedChar?:Nullable<string>) : string {
    if ($isunsigned(v)) { return v.toString().padStart(pad, '0') ; }
    return ''.padStart(pad, $strlen(failedChar) === 1 ? failedChar! : 'X') ;
}
