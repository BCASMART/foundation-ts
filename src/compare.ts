import { Comparison, Same, Ascending, Descending, Nullable, Bytes, TSDataLike, UINT8_MAX } from "./types";

// core imports
import { $defined, $isarray, $ismethod, $isstring, $ok, __isURL } from "./core";
import { $string, $normspaces, $ascii } from "./stringcore";
import * as __core from "./core";
import { __bytesView, __checkBytes } from "./bytescore";
import { __jsDateTimestamp } from "./datecore";
import { TSError } from "./tserrors";

// other foundation imports
import { TSDate } from "./tsdate";

// ================== comparison functions =========================
export const $numcompare: typeof __core.$numcompare = __core.$numcompare ;
export const $versioncompare: typeof __core.$versioncompare = __core.$versioncompare ;

export function $numorder(a:number, b:number):NonNullable<Comparison> {
	if (a === b) { return Same ; }
    // we enforce a simple rule here. NaN is condidered as an undefined number
    // and we supose that we have no number here, just like undefined or null
    const na = _isnan(a), nb = _isnan(b) ;
    if (na && nb) { return Same ; }
    if (na) { return Ascending ; }
    if (nb) { return Descending ; }
    return a < b ? Ascending : Descending ;
}

export type DateCompareable = Nullable<number|string|Date|TSDate> ;

export function $datecompare(a:DateCompareable, b:DateCompareable) : Comparison 
{
    if (!$ok(a) || !$ok(b)) { return undefined ; }
	
    if (a === b) { return Same ; }
    if (typeof a === 'number' && typeof b === 'number') { return $numcompare(a, b) ; }
        
    if (a instanceof Date) { return _heterogenDateCompare(a, b!) ; }
    if (b instanceof Date) { return _inverseComparison(_heterogenDateCompare(b,a!)) ; }

    if ($isstring(a)) { a = new TSDate(a) ; }
    if (a instanceof TSDate) { return _heterogenTimestampCompare(a.timestamp, 0, b) ; }

    if ($isstring(b)) { b = new TSDate(b) ; }
    if (b instanceof TSDate) { return _inverseComparison(_heterogenTimestampCompare(b.timestamp, 0, a)) ; }

    return undefined ;
}

export function $arraycompare(a:Nullable<any[]>, b:Nullable<any[]>):Comparison {
    if (!$ok(a) || !$ok(b)) { return undefined ; }
    if (a === b) { return Same ; }
    const na = a!.length, nb = b!.length ;
    let i = 0 ;
    while (i < na && i < nb) {
        const c = $compare(a![i], b![i]) ;
        if (c !== Same) { return c ; }
        i++ ;
    }
    return $numcompare(na, nb) ; // same common part: the shortest is the smallest
}

export function $dateorder(a:DateCompareable, b:DateCompareable):NonNullable<Comparison>
{ return _okorder(a, b, $datecompare) ; }

// The byte functions ($bytescompare(), $bytesorder(), $bytesequal()) only accept byte containers: a plain array
// of bytes, an Uint8Array (thus a Buffer), an ArrayBuffer, a TSData and, at run time, an Uint8ClampedArray,
// a DataView or a SharedArrayBuffer. Each binary container is read through an Uint8Array view (no copy, see
// __bytesView()). Anything else (a number, a string, an array-like, a Set, an Uint16Array...) is never equal
// to anything, not even to itself, and is not comparable. A plain array holding an element which is not a byte
// is a programming error: it always throws a TSError, whatever the other argument (unless null or undefined).
// Unlike $equal() and $compare(), these functions compare the bytes whatever their container
export function $bytescompare(a:Nullable<TSDataLike>, b:Nullable<TSDataLike>):Comparison {
    if (!$ok(a) || !$ok(b)) { return undefined ; }
    const pa = Array.isArray(a), pb = Array.isArray(b) ;
    if (a === b) {
        const accepted = pa ? _checkPlainBytes('$bytescompare()', a) : __bytesView(a) !== undefined ;
        return accepted ? Same : undefined ;
    }
    const va:Bytes|undefined = pa ? a : __bytesView(a), vb:Bytes|undefined = pb ? b : __bytesView(b) ;
    if (va === undefined || vb === undefined) {
        _checkPlainArguments('$bytescompare()', a, b, pa, pb, false) ;
        return undefined ;
    }
    if (!pa && !pb) { return _uint8Compare(va as Uint8Array, vb as Uint8Array) ; }
    const ret = _arrayLikeCompare(va, vb) ;
    // every element of each plain array is checked (a first), whatever the lengths and even after the first
    // difference, unless the plain array was found equal to an Uint8Array, which only holds bytes
    _checkPlainArguments('$bytescompare()', va, vb, pa, pb, ret === Same) ;
    return ret ;
}

// like $order(), two values which cannot be compared (eg. something else than a byte container) throw a TSError
export function $bytesorder(a:Nullable<TSDataLike>, b:Nullable<TSDataLike>):NonNullable<Comparison>
{ return _order(a, b, $bytescompare) ; }


// each entry is a type acceptor and the comparison function used when both values are accepted.
// The order of the entries matters: the first entry accepting both values wins
type _TypedComparator = [accepts:(x:any) => boolean, compare:(a:any, b:any) => Comparison] ;

const _typedComparators:_TypedComparator[] = [
    [x => typeof x === 'number',                        $numcompare],
    [__isURL,                                           (a, b) => _strcompare(a.href, b.href)],
    [$isstring,                                         _strcompare],
    [x => x instanceof Date || x instanceof TSDate,     $datecompare],
    [_isBinary,                                         _binaryCompare],
] ;

/**
 * Compares two values of the same nature (undefined if they are not comparable). A plain array is only comparable
 * to a plain array and a binary value to another binary value: byte containers (Uint8Array, Buffer, Uint8ClampedArray,
 * ArrayBuffer, SharedArrayBuffer, DataView) are compared by their bytes, another typed array element by element and
 * only with a typed array of the same type. Thus `$compare([1,2], Uint8Array.of(1,2))` is undefined. An object
 * with a compare() method (eg. a TSData, which accepts a TSData, a plain byte array and every byte container) decides
 * itself: thus a TSData and a byte container are compared by their bytes.
 * To compare bytes whatever their container, use $bytescompare() or $bytesorder()
 */
export function $compare(a:any, b:any):Comparison {
    if (!$ok(a) || !$ok(b)) { return undefined ; }
    if (a === b) { return Same ; }

    for (const [accepts, compare] of _typedComparators) {
        if (accepts(a) && accepts(b)) { return compare(a, b) ; }
    }

    // an array and an object which compares itself with arrays (eg. a TSData): the object decides in both
    // orders (Array.compare() refuses any non array). Not a typed array: Buffer.compare() throws on an array
    if ($isarray(a) && !$isarray(b) && !ArrayBuffer.isView(b) && $ismethod(b, 'compare')) { return _inverseComparison(b.compare(a)) ; }

    // binary data (a typed array or an ArrayBuffer) and another kind of object: that object decides in both
    // orders (eg. a TSData), otherwise they are not comparable. Buffer.prototype.compare() is not called:
    // it throws a TypeError on anything else than a typed array
    if (_isBinary(a)) { return !_isBinary(b) && $ismethod(b, 'compare') ? _inverseComparison(b.compare(a)) : undefined ; }

    // Array, Set, Map are now conform to TSObject
    return $ismethod(a, 'compare') ? a.compare(b) : _mapOrSetCompare(a, b) ;
}

// like the Map.compare() and Set.compare() methods, which are only defined when mapset.ts is loaded
// (checked last in $compare(): the other comparisons are not slowed down)
function _mapOrSetCompare(a:any, b:any):Comparison {
    if (a instanceof Map) { return b instanceof Map && $mapequal(a, b) ? Same : undefined ; }
    return a instanceof Set && b instanceof Set && $setequal(a, b) ? Same : undefined ;
}

// Binary values in $equal() and $compare(). A byte container (an Uint8Array, thus a Buffer, an Uint8ClampedArray,
// an ArrayBuffer, a SharedArrayBuffer or a DataView) is read as its bytes through an Uint8Array view (no copy, see
// __bytesView()): two byte containers of any types are equal or compared by their bytes, like $bytesequal() does.
// Another typed array (Int8Array, Uint16Array, Float64Array, BigInt64Array...) holds numbers or bigints, not bytes:
// it is only equal or comparable to a typed array of the same type, element by element, with the semantic of
// $equal() and $compare() for numbers (NaN is not equal to NaN nor comparable, -0 and 0 are equal).
// (an Uint8Array view of a typed array used to copy its elements truncated to bytes, and a DataView had no bytes)
function _isBinary(v:any):boolean {
    return ArrayBuffer.isView(v) || v instanceof ArrayBuffer || (typeof SharedArrayBuffer === 'function' && v instanceof SharedArrayBuffer) ;
}

// two binary values (see _isBinary())
function _binaryCompare(a:any, b:any):Comparison {
    const va = __bytesView(a), vb = __bytesView(b) ;
    if (va !== undefined && vb !== undefined) { return _uint8Compare(va, vb) ; }
    return va === undefined && vb === undefined && _sameTypedArrays(a, b) ? _elementsCompare(a, b) : undefined ;
}

// two typed arrays which are not byte containers have the same type (eg. two Uint16Array)
function _sameTypedArrays(a:any, b:any):boolean { return a[Symbol.toStringTag] === b[Symbol.toStringTag] ; }

export function $order(a:any, b:any): NonNullable<Comparison>
{ 
	if (a === b) { return Same ; }
    if (typeof a === 'number' && typeof b === 'number') { return $numorder(a, b) ; }
    return _order(a, b, $compare) ; 
}

export function $visualcompare(a:any, b:any):Comparison {
    if (!$ok(a) || !$ok(b)) { return undefined ; }
	if (a === b) { return Same ; }
	if (__isURL(a) && __isURL(b)) { a = a.href ; b = b.href ; }

    if (!$isstring(a)) { a = $string(a) ; }
    if (!$isstring(b)) { b = $string(b) ; }
	if (a === b) { return Same ; }

    return _strcompare(_visualStringKey(a), _visualStringKey(b)) ;
}

export function $visualorder(a:any, b:any):NonNullable<Comparison>
{ return a === b ? Same : _order(a, b, $visualcompare) ; }

// ================== equality functions =========================

/**
 * see $bytescompare() for the accepted arguments.
 * Unlike $equal(), compares the bytes whatever their container (eg. `$bytesequal([1,2], Uint8Array.of(1,2))` is true)
 */
export function $bytesequal(a:Nullable<TSDataLike>, b:Nullable<TSDataLike>):boolean {
	if (!$ok(a) || !$ok(b)) { return a === b ; }
    const pa = Array.isArray(a), pb = Array.isArray(b) ;
	if (a === b) { return pa ? _checkPlainBytes('$bytesequal()', a) : __bytesView(a) !== undefined ; } // a non container is not equal to itself
    const va:Bytes|undefined = pa ? a : __bytesView(a), vb:Bytes|undefined = pb ? b : __bytesView(b) ;
    if (va !== undefined && vb !== undefined && _containersEqual(va, vb, pa, pb)) { return true ; }
    // every element of each plain array is checked (a first), whatever the lengths and even after the first difference
    _checkPlainArguments('$bytesequal()', a, b, pa, pb, false) ;
    return false ;
}


/**
 * Tests the equality of two values of the same nature. A plain array is only equal to a plain array and a binary
 * value to another binary value: byte containers (Uint8Array, Buffer, Uint8ClampedArray, ArrayBuffer,
 * SharedArrayBuffer, DataView) are compared by their bytes, another typed array element by element and only with
 * a typed array of the same type. Thus `$equal([1,2], Uint8Array.of(1,2))` is false. An object with an isEqual()
 * method (eg. a TSData, which accepts a TSData, a plain byte array and every byte container) decides itself: thus a
 * TSData and a byte container are compared by their bytes.
 * To compare bytes whatever their container, use $bytesequal()
 */
export function $equal(a:any, b:any):boolean {
	if (a === b) { return true ; }
	if (typeof a === 'number' && typeof b === 'number') { return a === b ; } // in order to cover NaN inequality and infinity equality
	if (!$ok(a) || !$ok(b)) { return false ; }

    if (__isURL(a) && __isURL(b)) { return a.href === b.href ; }

    // an array and an object which compares itself with arrays (eg. a TSData): the object decides in both
    // orders (Array.isEqual() refuses any non array)
    if ($isarray(a) && !$isarray(b) && $ismethod(b, 'isEqual')) { return b.isEqual(a) ; }

    // Set, Map and Array are now conform to TSObject
    if ($ismethod(a, 'isEqual')) { return a.isEqual(b) ; }
    // like the Map.isEqual() and Set.isEqual() methods, which are only defined when mapset.ts is loaded
    if (a instanceof Map) { return b instanceof Map && $mapequal(a, b) ; }
    if (a instanceof Set) { return b instanceof Set && $setequal(a, b) ; }
    if ($ismethod(b, 'isEqual')) { return b.isEqual(a) ; }

    return _binaryEqual(a, b) ?? ($objectsequal(a, b) || _dateEqual(a, b)) ;
}

function _dateEqual(a:any, b:any):boolean {
    if (a instanceof Date) { return _isDateEqual(a, b) ; }
    return b instanceof Date && _isDateEqual(b, a) ;
}

function _isDateEqual(x:Date, y:any):boolean {
    if (y instanceof Date) { return x.getTime() === y.getTime() ; }
    return y instanceof TSDate && $datecompare(x, y) === Same ;
}

function _binaryEqual(a:any, b:any):boolean|undefined {
    if (!_isBinary(a) || !_isBinary(b)) { return undefined ; }
    const va = __bytesView(a), vb = __bytesView(b) ;
    if (va !== undefined && vb !== undefined) { return _uint8Equal(va, vb) ; }
    return va === undefined && vb === undefined && _sameTypedArrays(a, b) && _arrayLikeEqual(a, b) ;
}

export function $objectsequal(a:Nullable<object>, b:Nullable<object>) {
	if (a === b) { return true ; }
	if (!$ok(a) || !$ok(b)) return false ;

	if (Object.getPrototypeOf(a) === Object.prototype && Object.getPrototypeOf(b) === Object.prototype) {
		// we may have different expressed keys with undefined as value...
		// eg: {a:1, b:undefined} equals {a:1}, so the keys of both objects are checked
		for (let k of Object.getOwnPropertyNames(a)) { if (!$equal((a as any)[k], (b as any)[k])) return false ; }
		for (let k of Object.getOwnPropertyNames(b)) { if (!Object.hasOwn(a!, k) && !$equal(undefined, (b as any)[k])) return false ; }
		return true ;
    }
    return false ;
}

export function $arrayequal(a:Nullable<any[]>, b:Nullable<any[]>):boolean {
    if (a === b) { return true ; }
    if (!$ok(a) || !$ok(b)) { return false ; }
    const n = a!.length ;
    if (n !== b!.length) return false ;
    for(let i = 0 ; i < n ; i++) { if (!$equal(a![i], b![i])) return false ; }
    return true ;
}

export function $mapequal(a:Nullable<Map<any,any>>, b:Nullable<Map<any,any>>): boolean {
    if (a === b) { return true ; }
    if (!$ok(a) || !$ok(b)) { return false ; }
    // we may have different expressed keys with undefined as value...
    // eg: MapA{a:1, b:undefined} equals MapB{a:1} since MapB.get('b') returns undefined,
    // so the keys of both maps are checked
    for (let k of a!.keys()) { if (!$equal(a!.get(k), b!.get(k))) return false ; }
    for (let k of b!.keys()) { if (!a!.has(k) && !$equal(undefined, b!.get(k))) return false ; }
    return true ;
}   

export function $setequal(sa:Nullable<Set<any>>, sb:Nullable<Set<any>>):boolean {
    if (sa === sb) { return true ; }
    if (!$ok(sa) || !$ok(sb) || sa!.size !== sb!.size) { return false ; }
    // no Set.prototype.toArray() here: it is only defined when mapset.ts is loaded
    for (const e of sa!) { if (!sb!.has(e)) { return false ; } }
    return true ;
}


// the same elements, in any order, each one the same number of times (a Set has each element once).
// Like the Set.has() method, the elements are compared with the SameValueZero equality (objects by reference).
// (the duplicates used to be ignored: [1, 1, 2] and [1, 2, 2] were equal)
export function $unorderedEqual(sa:Nullable<any[]|Set<any>>, sb:Nullable<any[]|Set<any>>):boolean {
    if (sa === sb) { return true ; }
	if (!$ok(sa) || !$ok(sb)) { return false ; }
    const a = _unorderedItems(sa!), b = _unorderedItems(sb!) ;
    if (!$ok(a) || !$ok(b)) { return false ; }
    if (sa instanceof Set && sb instanceof Set) { return $setequal(sa, sb) ; }
    if (a!.length !== b!.length) { return false ; }
    const counts = new Map<any, number>() ;
    for (const e of a!) { counts.set(e, (counts.get(e) ?? 0) + 1) ; }
    for (const e of b!) {
        const n = counts.get(e) ;
        if (!n) { return false ; }
        counts.set(e, n - 1) ;
    }
    return true ;
}

function _unorderedItems(v:any):any[]|undefined {
    if ($isarray(v)) { return v ; }
    return v instanceof Set ? [...v] : undefined ;
}

export function $visualequal(a:any, b:any):boolean {
    if (a === b) { return true ; }
    if (!$ok(a) || !$ok(b)) { return false ; }
    if (!$isstring(a)) { a = $string(a) ; }
    if (!$isstring(b)) { b = $string(b) ; }
    if (a === b) { return true ; }
	return _visualStringKey(a) === _visualStringKey(b) ;
}

// the key compared by $visualequal(): two non null and non undefined values are visually equal
// if and only if their visual keys are equal (so a Set of keys can replace a list of visualequal() calls)
export function $visualkey(v:any):string { return _visualStringKey($isstring(v) ? v : $string(v)) ; }

function _visualStringKey(s:string):string { return $ascii($normspaces(s)).toUpperCase() ; }

// Why not implementing an epsilon equal or a near equal function

// ================= private functions
function _order(a:any, b:any, comparisonFn:(a:any,b:any)=>Comparison):NonNullable<Comparison> {
    if (!$ok(a)) { return $ok(b) ? Ascending : Same ; }
    else if (!$ok(b)) { return $ok(a) ? Descending : Same ; }
    else {
        const comp = comparisonFn(a,b) ;
        if (!$defined(comp)) {
            TSError.throw("Impossible to order elements A and B", { A:a, B:b }) ;
        }
        return comp! ;
    }
}

function _heterogenDateCompare(a:Date, b:Date|TSDate|string|number):Comparison {
    if (b instanceof Date) { return $numcompare(a.getTime(), b.getTime()) }
    return _heterogenTimestampCompare(__jsDateTimestamp(a), a.getMilliseconds() / 1000, b) ; // sub-second parts are compared in seconds
}

function _heterogenTimestampCompare(ats:number, mts:number, b:TSDate|string|number):Comparison {
    let ts = Number.NaN ;
    let ms = 0 ;
    if (b instanceof TSDate) { ts = b.timestamp ; }
    else if (typeof b === 'number') { ts = Math.floor(b) ; ms = b - ts ; } // floor: ms in [0, 1[ like the Date side, also for negative timestamps
    else { ts = (new TSDate(b)).timestamp ; }

    const c = $numcompare(ats, ts) ;
    return c === Same ? $numcompare(mts, ms) : c ;
}


function _inverseComparison(c:Comparison):Comparison {
    if (c === Ascending) { return Descending ; }
    return c === Descending ? Ascending : c ;
}


function _isnan(x:any):boolean { return typeof x !== 'number' || Number.isNaN(x) ; }

// true if x is a plain array, after checking each of its elements (a TSError naming fn is thrown on the
// first element which is not a byte). Nothing is done for another kind of value (eg. a typed array)
function _checkPlainBytes(fn:string, x:Bytes):boolean {
    if (!Array.isArray(x)) { return false ; }
    __checkBytes(fn, x, 0, x.length) ;
    return true ;
}

// checks the plain arrays among a and b (a first). When a and b were found equal (same: each element
// of one is strictly equal to the same element of the other), a plain array equal to an Uint8Array only
// holds bytes and of two equal plain arrays only the first one needs a check
function _checkPlainArguments(fn:string, a:any, b:any, pa:boolean, pb:boolean, same:boolean):void {
    if (pa && !(same && b instanceof Uint8Array)) { __checkBytes(fn, a, 0, a.length) ; }
    if (pb && !(same && (pa || a instanceof Uint8Array))) { __checkBytes(fn, b, 0, b.length) ; }
}

// Node's Buffer.compare() (native code) is up to 10 times faster than a 32 bits words loop from 1 KB. It is
// not used in the browsers: their Buffer (feross/buffer) is written in JavaScript and copies an Uint8Array argument
const _nativeBytesCompare:((a:Uint8Array, b:Uint8Array) => number)|undefined =
    typeof process === 'object' && typeof process?.versions?.node === 'string' && typeof Buffer === 'function' ?
    (a, b) => Buffer.compare(a, b) : undefined ;

// under this length, a byte loop is faster than Buffer.compare() or the creation of two Uint32Array views
const _WIDE_BYTES_LENGTH = 64 ;

// the index of the first different byte of two Uint8Array views (both at least n long) from 0, read 4 bytes at a
// time when both views are aligned on 4 bytes (the bytes order of a word does not matter to find a difference),
// otherwise byte per byte. n if the n first bytes are equal
function _firstDifference(a:Uint8Array, b:Uint8Array, n:number):number {
    let i = 0 ;
    if (n >= _WIDE_BYTES_LENGTH && ((a.byteOffset | b.byteOffset) & 3) === 0) {
        const m = n >>> 2 ;
        const wa = new Uint32Array(a.buffer, a.byteOffset, m), wb = new Uint32Array(b.buffer, b.byteOffset, m) ;
        let w = 0 ;
        while (w < m && wa[w] === wb[w]) { w++ ; }
        i = w << 2 ;
    }
    while (i < n && a[i] === b[i]) { i++ ; }
    return i ;
}

// two Uint8Array views (any byte container), without any check
function _uint8Equal(a:Uint8Array, b:Uint8Array):boolean {
    const n = a.length ;
    if (n !== b.length) { return false ; }
    if (n >= _WIDE_BYTES_LENGTH && _nativeBytesCompare) { return _nativeBytesCompare(a, b) === 0 ; }
    return _firstDifference(a, b, n) === n ;
}

// the order of two Uint8Array views (at equal common part, the shortest is the smallest), without any check
function _uint8Compare(a:Uint8Array, b:Uint8Array):Comparison {
    const na = a.length, nb = b.length, n = Math.min(na, nb) ;
    if (n >= _WIDE_BYTES_LENGTH && _nativeBytesCompare) { return _nativeBytesCompare(a, b) as Comparison ; }
    const i = _firstDifference(a, b, n) ;
    if (i < n) { return a[i] < b[i] ? Ascending : Descending ; }
    return _lengthsOrder(na, nb) ;
}

// two byte containers (pa, pb: a, b are plain arrays, otherwise Uint8Array views). A byte is never strictly equal
// to something else: the elements need a check only when a and b are both plain arrays. Found equal, a and b
// therefore only hold bytes
function _containersEqual(a:Bytes, b:Bytes, pa:boolean, pb:boolean):boolean {
    if (!pa && !pb) { return _uint8Equal(a as Uint8Array, b as Uint8Array) ; }
    return pa && pb ? _checkedEqual(a, b) : _arrayLikeEqual(a, b) ;
}

// element by element, without any check (a plain array and an Uint8Array view, or two typed arrays of the same type)
function _arrayLikeEqual(a:ArrayLike<any>, b:ArrayLike<any>):boolean {
    const n = a.length ;
    if (n !== b.length) { return false ; }
    for (let i = 0 ; i < n ; i++) { if (a[i] !== b[i]) { return false ; } }
    return true ;
}

// element by element, each element being a byte (the same test as $isunsigned(v, UINT8_MAX), without its calls)
function _checkedEqual(a:ArrayLike<any>, b:ArrayLike<any>):boolean {
    const n = a.length ;
    if (n !== b.length) { return false ; }
    for (let i = 0 ; i < n ; i++) {
        const v = a[i] ;
        if (v !== b[i] || typeof v !== 'number' || !(v >= 0 && v <= UINT8_MAX && v % 1 === 0)) { return false ; } // NaN fails v >= 0
    }
    return true ;
}

// the order of two byte sequences (at equal common part, the shortest is the smallest), without any check.
// Same means that each element of a is strictly equal to the same element of b (the caller relies on it)
function _arrayLikeCompare(a:ArrayLike<any>, b:ArrayLike<any>):Comparison {
    const na = a.length, nb = b.length, n = Math.min(na, nb) ;
    for (let i = 0 ; i < n ; i++) {
        const x = a[i], y = b[i] ;
        if (x !== y) { return x < y ? Ascending : Descending ; }
    }
    return _lengthsOrder(na, nb) ;
}

// the order of two typed arrays of the same type, element by element (at equal common part, the shortest is
// the smallest), like $compare() orders numbers or bigints: undefined if the first different elements are not
// comparable (a NaN)
function _elementsCompare(a:ArrayLike<number|bigint>, b:ArrayLike<number|bigint>):Comparison {
    const na = a.length, nb = b.length, n = Math.min(na, nb) ;
    for (let i = 0 ; i < n ; i++) {
        const x = a[i], y = b[i] ;
        if (x !== y) {
            if (x < y) { return Ascending ; }
            return x > y ? Descending : undefined ; // a NaN is not comparable
        }
    }
    return _lengthsOrder(na, nb) ;
}

// the order of two byte sequences with an equal common part: the shortest is the smallest
function _lengthsOrder(na:number, nb:number):Comparison {
    if (na === nb) { return Same ; }
    return na < nb ? Ascending : Descending ;
}

function _strcompare(a:string, b:string):Comparison {
    if (a === b) { return Same ; }
    return a < b ? Ascending : Descending ;
}

// null or undefined values are ordered first, two missing values are the Same
function _okorder<T>(a:Nullable<T>, b:Nullable<T>, compare:(a:T, b:T) => Comparison):NonNullable<Comparison> {
    if ($ok(a) && $ok(b)) { return compare(a, b)! ; }
    if ($ok(a)) { return Descending ; }
    return $ok(b) ? Ascending : Same ;
}
