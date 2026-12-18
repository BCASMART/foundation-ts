// Leaf module with core primitive functions. 
// It must only import (at runtime) leaf modules 
// like types.ts, string_tables.ts ... so that other core modules and tserrors.ts 
// stays out of any import cycle. 
// Not exported from index.ts: every function here is re-exported, with the same
// and the same function object, by its historical module 
// (commons, compare, number, strings, utils).
import { Ascending, Bytes, Comparison, Descending, INT_MAX, INT_MIN, NormativeStringEncoding, Nullable, StringEncoding, TSDataLike, uint, UINT_MAX, Same } from "./types";

// core imports
import { FoundationStringEncodingsMap, FoundationWhiteSpacesNumberCodeSet, FoundationWhiteSpacesStringCodeSet } from "./string_tables";

// other foundation types imports
import type { TSData } from "./tsdata";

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


export function $hasproperties(obj:any, properties:Nullable<string[]>)
{
    if (!$isobject(obj) || !$count(properties)) { return false ; } // if obj is undefined or null it's not an object
    for (let p of properties!) { if (!p.length || !(p in obj)) return false ; }
    return true ;
}

// own enumerable keys only : getOwnPropertyNames() would also return non-enumerable
// own properties, e.g. an Array's own "length" — $objectcount([1,2,3]) must stay 3.
export function $keys<T>(o:Nullable<T>):Array<keyof T> { return $ok(o) ? Object.keys(o!) as (keyof T)[] : [] ; }

export function $objectcount(o:any) : number 
{
    if (o instanceof Map) { return o.size ; }
    return $isobject(o) ? $keys(o).length : 0 ;
}

export function $numcompare(a:number, b:number):Comparison {
    if (_isnan(a) || _isnan(b)) { return undefined ; }
    if (a === b) { return Same ; }
    return a < b ? Ascending : Descending ;
}

const __VERSION_BASE = 10_000 ;   // each major, minor and patch component must be < 10 000
const __VERSION_FINAL = 999 ;     // pre-release part of a final (released) version
// the first version found in the string (not anchored, so 'Build 1.3.4' or 'v1.2' are accepted)
const __VersionRegex = /(\d+)(?:\.(\d+))?(?:\.(\d+))?/ ;
// a pre-release tag directly following the version, or after '-' or '.' (eg. '-beta.2', 'rc1', '.alpha', 'b2')
const __VersionAttachedPreRegex = /^[-.]?([A-Za-z]+)(?:[-.]?(\d+))?/ ;
// alpha, beta or rc (whole words) after one or more spaces (eg. ' beta 2', ' RC1'). The short forms are refused here.
const __VersionSpacedPreRegex = /^\s+(alpha|beta|rc)(?!\p{L})(?:(?:[-.]|\s+)?(\d+))?/iu ;
// a semver build number: '+45', '+build.45', '+ build 45'...
const __VersionPlusBuildRegex = /^\+\s*(?:build(?:[-.]|\s+)?)?(\d+)/i ;
// a build word: 'build45', '-build.45', 'build 45', '(build 45)'... (applied after the leading spaces are removed)
const __VersionWordBuildRegex = /^(?:[-.]|\(\s*)?build(?:[-.]|\s+)?(\d+)/i ;
const __VersionPreReleases = new Map<string, number>([['a', 100], ['alpha', 100], ['b', 200], ['beta', 200], ['rc', 300]]) ;

interface ParsedVersion { value:number ; build:number }
const __InvalidVersion:ParsedVersion = { value:0, build:0 } ;

// the build number following the version and its pre-release (0 if absent)
function __versionbuild(rest:string):number {
    let b:RegExpExecArray|null = null ;
    if (rest.startsWith('+')) { b = __VersionPlusBuildRegex.exec(rest) ; }
    else {
        const t = rest.trimStart() ;
        // '-' or '.' must directly follow the version (' -build45' is not a build)
        if (t.length === rest.length || !/^[-.]/.test(t)) { b = __VersionWordBuildRegex.exec(t) ; }
    }
    return b ? Number.parseInt(b[1], 10) : 0 ;
}

// parses the version string only once: its comparable value (see $version2number()) and its build number (0 if absent)
function __parseversion(version:Nullable<string>):ParsedVersion {
    if (typeof version !== 'string' || !version.length) { return __InvalidVersion ; }
    const m = __VersionRegex.exec(version) ;
    if (!m) { return __InvalidVersion ; }
    const [major, minor, patch] = [m[1], m[2], m[3]].map(s => s ? Number.parseInt(s, 10) : 0) ;
    if (major >= __VERSION_BASE || minor >= __VERSION_BASE || patch >= __VERSION_BASE) { return __InvalidVersion ; }

    let rest = version.slice(m.index + m[0].length) ;
    let pre = __VERSION_FINAL ;
    let p = __VersionAttachedPreRegex.exec(rest) ;
    // 'build' is never a pre-release tag (so '1.2.3build45' is a build, while '1.2.3b45' is a beta)
    if (p?.[1].toLowerCase() === 'build') { p = null ; }
    p ??= __VersionSpacedPreRegex.exec(rest) ;
    if (p) {
        const n = p[2] ? Number.parseInt(p[2], 10) : 0 ;
        if (n > 99) { return __InvalidVersion ; }
        pre = (__VersionPreReleases.get(p[1].toLowerCase()) ?? 0) + n ;
        rest = rest.slice(p[0].length) ;
    }
    return {
        value:((major * __VERSION_BASE + minor) * __VERSION_BASE + patch) * 1000 + pre,
        build:__versionbuild(rest)
    } ;
}

/**
 * Converts a version string into a number which can be compared to other versions numbers.
 *
 * The first version found in the string is used (eg. 'v1.2', 'Build 1.3.4'). Minor and patch
 * are 0 if absent. The number is `((major * 10000 + minor) * 10000 + patch) * 1000 + pre` where `pre`
 * (3 digits) encodes the pre-release tag following the version:
 *   - no tag (final version): 999
 *   - `alpha` or `a` followed by an optional number N: 100 + N
 *   - `beta` or `b` followed by an optional number N: 200 + N
 *   - `rc` followed by an optional number N: 300 + N
 *   - any other tag (`dev`, `snapshot`, `pre`...) followed by an optional number N: N
 * so that `alpha < beta < rc < final` for the same version.
 *
 * A tag may directly follow the version or be preceded by `-` or `.`, and may be followed by `-` or `.`
 * before its number (`1.2.3-beta.2`, `1.2.3beta2`, `1.2.3-b.2`). After one or more spaces, only the
 * whole words `alpha`, `beta` and `rc` are pre-release tags (`1.2.3 beta 2`, `1.2.3 RC1`): the short forms
 * `a` and `b` and any other word are then ignored, so `1.2.3 (build 45)` is a final version.
 *
 * A build number (`+45`, `+build.45`, `build45`, `build-45`, `build 45`, `(build 45)`...) is ignored
 * by this function: `1.2.3 build 45` and `1.2.3` give the same number. Use $versioncompare() to also
 * compare the builds of the same version.
 *
 * Limits: major, minor and patch must be < 10 000 and N must be <= 99.
 * The result is always <= Number.MAX_SAFE_INTEGER.
 *
 * @returns 0 for an invalid version (no version found or limits exceeded):
 * an invalid version is sorted before all the valid ones.
 */
export function $version2number(version:Nullable<string>):number
{ return __parseversion(version).value ; }

/**
 * Compares two versions strings using their $version2number() values (an invalid version
 * is sorted before all the valid ones, two invalid versions are the same). When these values
 * are the same, their build numbers are compared (an absent build number is 0), so that
 * `1.2.3 build 45` < `1.2.3 build 86` and `1.2.3-beta.2+45` < `1.2.3-beta.2+86`.
 * Each string is parsed only once.
 */
export function $versioncompare(a:Nullable<string>, b:Nullable<string>):Comparison {
    const va = __parseversion(a), vb = __parseversion(b) ;
    const c = $numcompare(va.value, vb.value) ;
    return c === Same ? $numcompare(va.build, vb.build) : c ;
}

export function $isipv4(o:any):o is string
{ return typeof o === 'string' && __IPV4Regex.test($ftrim(o)) ; }

export function $isipv6(o:any):o is string
{ return typeof o === 'string' && __IPV6Regex.test($ftrim(o)) ; }

export function $isipaddress(o:any):o is string
{ 
    if (typeof o !== 'string') { return false ; }
    o = $ftrim(o) ; 
    return __IPV4Regex.test(o) || __IPV6Regex.test(o) ; 
}

const __IPV4Regex = _ipv4Regex() ;
const __IPV6Regex = _ipv6Regex() ;

// IPv4 address: 4 decimal bytes, leading zeros accepted (eg. 010.001.1.1)
function _ipv4Regex():RegExp {
    const b = String.raw`(?:25[0-5]|2[0-4]\d|[01]?\d\d?)` ;
    return new RegExp(String.raw`^${b}(?:\.${b}){3}$`) ;
}

/**
 * IPv6 address: 8 groups of 1 to 4 hexadecimal digits, where a run of null groups
 * may be compressed with '::' and where the 2 last groups may be written as an IPv4
 * address (without leading zeros), followed by an optional zone index (eg. %eth0).
 * There is one alternative per number of groups before the '::' (or per form if no '::').
 * All groups are non capturing and all quantifiers are bounded except the zone index one,
 * which avoids any polynomial backtracking.
 * WARNING: the tested string must have been trimmed with $ftrim() before: the regex does
 * not handle leading or trailing spaces ($ftrim() removes all the \s characters)
 */
function _ipv6Regex():RegExp {
    const h = String.raw`[\da-f]{1,4}` ;
    const b = String.raw`(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)` ;
    const v4 = String.raw`${b}(?:\.${b}){3}` ;
    const forms = [
        `(?:${h}:){7}(?:${h}|:)`,
        `(?:${h}:){6}(?::${h}|${v4}|:)`,
        `(?:${h}:){5}(?:(?::${h}){1,2}|:${v4}|:)`,
        `(?:${h}:){4}(?:(?::${h}){1,3}|(?::${h})?:${v4}|:)`,
        `(?:${h}:){3}(?:(?::${h}){1,4}|(?::${h}){0,2}:${v4}|:)`,
        `(?:${h}:){2}(?:(?::${h}){1,5}|(?::${h}){0,3}:${v4}|:)`,
        `${h}:(?:(?::${h}){1,6}|(?::${h}){0,4}:${v4}|:)`,
        `:(?:(?::${h}){1,7}|(?::${h}){0,5}:${v4}|:)`,
    ] ;
    return new RegExp(`^(?:${forms.join('|')})(?:%.+)?$`, 'i') ;
}

function _isnan(x:any):boolean { return typeof x !== 'number' || Number.isNaN(x) ; }
