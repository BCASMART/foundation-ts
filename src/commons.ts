import { $equal } from "./compare";
import { $components, $componentsarevalid, $parsedatetime, TSDateComp, TSDateForm, __components2string, __isoform } from "./tsdatecomp";
import { $country } from "./tsdefaults";
import { int, INT_MAX, UINT_MAX, uint, email, url, UUID, UUIDVersion, isodate, Address, Nullable, Bytes, INT_MIN_BIG, INT_MAX_BIG, UINT_MIN_BIG, UINT_MAX_BIG, TSDataLike, TSDictionary, EMAIL_MIN_LENGTH, EMAIL_MAX_LENGTH, UUID_LENGTH } from "./types";
import { TSData } from "./tsdata";
import { TSDate } from "./tsdate";
import { $ftrim } from "./core";
import { TSError } from "./tserrors";
import { TSCountryLike } from "./tscountry";
import { PhoneValidity, TSPhoneNumber } from "./tsphonenumber";
import { TSURL, TSURLParseOptions } from "./tsurl";
import * as __core from "./core";

// module-local aliases of core helpers used in this file: direct bindings instead of
// `(0, exports.$x)(…)` loads through the re-exports below (hot paths)
const _ok = __core.$ok ;
const _defined = __core.$defined ;
const _isarray = __core.$isarray ;
const _isfunction = __core.$isfunction ;
const _isint = __core.$isint ;
const _ismethod = __core.$ismethod ;
const _isobject = __core.$isobject ;
const _issafekey = __core.$issafekey ;
const _isunsigned = __core.$isunsigned ;
const _length = __core.$length ;
const _value = __core.$value ;
const _valueornull = __core.$valueornull ;
const _count = __core.$count ;
const _tounsigned = __core.$tounsigned ;

// these primitive helpers now live in core.ts 
export const $defined: typeof __core.$defined = __core.$defined ;
export const $ok: typeof __core.$ok = __core.$ok ;
export const $isint: typeof __core.$isint = __core.$isint ;
export const $isunsigned: typeof __core.$isunsigned = __core.$isunsigned ;
export const $isobject: typeof __core.$isobject = __core.$isobject ;
export const $isfunction: typeof __core.$isfunction = __core.$isfunction ;
export const $isproperty: typeof __core.$isproperty = __core.$isproperty ;
export const $ismethod: typeof __core.$ismethod = __core.$ismethod ;
export const $length: typeof __core.$length = __core.$length ;
export const $value: typeof __core.$value = __core.$value ;
export const $toint: typeof __core.$toint = __core.$toint ;
export const $tounsigned: typeof __core.$tounsigned = __core.$tounsigned ;
export const $valueornull: typeof __core.$valueornull = __core.$valueornull ;
export const $valueorundefine: typeof __core.$valueorundefine = __core.$valueorundefine ;
export const $isstring: typeof __core.$isstring = __core.$isstring ;
export const $iswhitespace: typeof __core.$iswhitespace = __core.$iswhitespace ;
export const $isnumber: typeof __core.$isnumber = __core.$isnumber ;
export const $isbool: typeof __core.$isbool = __core.$isbool ;
export const $isarray: typeof __core.$isarray = __core.$isarray ;
export const $isiterable: typeof __core.$isiterable = __core.$isiterable ;
export const $issafekey: typeof __core.$issafekey = __core.$issafekey ;
export const $totype: typeof __core.$totype = __core.$totype ;
export const $capacityForCount: typeof __core.$capacityForCount = __core.$capacityForCount ;
export const $count: typeof __core.$count = __core.$count ;
export const $encoding: typeof __core.$encoding = __core.$encoding ;

export function $objectcount(o:any) : number 
{
    if (o instanceof Map) { return o.size ; }
    return _isobject(o) ? $keys(o).length : 0 ;
}

export function $isdate(o:any) : o is Date | TSDate | string
{ return (o instanceof Date || o instanceof TSDate || typeof o === 'string') && _ok($isodate(o)) ; }

export function $isemail(o:any) : o is string 
{ return typeof o === 'string' && _ok($email(o)) ; }

export function $isurl(o:any, opts?:Nullable<TSURLParseOptions>) : o is TSURL | URL | string
{ return (o instanceof TSURL) || (__core.__isURL(o) && _ok(TSURL.from(o, opts))) || (typeof o === 'string' && _ok(TSURL.url(o, opts))) ; }

export function $isphonenumber(o:any, country?:Nullable<TSCountryLike>) : o is TSPhoneNumber | string
{ return o instanceof TSPhoneNumber || (typeof o === 'string' && TSPhoneNumber.validity(o, country) === PhoneValidity.OK) ; }

export function $isuuid(o:any, version?:Nullable<UUIDVersion> /* default version is UUIDv1 */) : o is string
{ return typeof o === 'string' && _ok($UUID(o, version)) ; }

// a very restrictive test excluding arrays of numbers or other kind of object
export function $isdataobject(o:any) : o is TSData | Uint8Array | ArrayBuffer
{ return o instanceof TSData || o instanceof Uint8Array || o instanceof ArrayBuffer ; }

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

export function $hasproperties(obj:any, properties:Nullable<string[]>)
{
    if (!_isobject(obj) || !_count(properties)) { return false ; } // if obj is undefined or null it's not an object
    for (let p of properties!) { if (!p.length || !(p in obj)) return false ; }
    return true ;
}

export function $intornull(n:Nullable<string|number|bigint>) : int | null // NOSONAR: union used only here, no alias needed
{
	if (!_ok(n)) { return null ; }
	else if (typeof n === 'string') { n = Number.parseInt(n, 10) ; }
    else if (typeof n === 'bigint') {
        return n >= INT_MIN_BIG && n <= INT_MAX_BIG ? Number(n) as int : null ;
    
    }
	return _isint(n) ? <int>n : null ;
}

export function $int(n:Nullable<string|number|bigint>, defaultValue:int=<int>0) : int
{ return _value($intornull(n), defaultValue) ; }

// the smallest email is a@b.xx where xx is the domain name, and the longest one
// has 254 characters (RFC 5321), which also bounds the validation time
export function $email(s:Nullable<string>) : email | null
{
    const v = $ftrim(s) ;
    if (v.length < EMAIL_MIN_LENGTH || v.length > EMAIL_MAX_LENGTH || !_isEmailString(v)) { return null ; }
    return v.toLowerCase() as email ;
}

export function $phonenumber(s:Nullable<string>, country?:Nullable<TSCountryLike>): TSPhoneNumber | null
{ return TSPhoneNumber.fromString(s, country) ; }

export function $isophone(s:Nullable<string>, country?:Nullable<TSCountryLike>): string | null
{ return _valueornull(TSPhoneNumber.fromString(s, country)?.toString()) ;}

export function $url(s:Nullable<string>, opts?:Nullable<TSURLParseOptions>) : url | null
{ return _valueornull(TSURL.url(s, opts)?.href); }

export function $UUID(s:Nullable<string>, version?:Nullable<UUIDVersion> /* default version is UUIDv1 */) : UUID | null
{
    if (typeof s !== 'string') { return null ; }
    const regex = version === 4 ? __uuidV4Regex : __uuidV1Regex ;
    return _regexvalidatedstring<UUID>(regex, s, UUID_LENGTH, UUID_LENGTH) ;
}

export type IsoDateFormat = TSDateForm.ISO8601C | TSDateForm.ISO8601L | TSDateForm.ISO8601

/**
 * The ISO 8601 string of a date, or null for any argument from which no date can be created: null or
 * undefined, an invalid string (or one with a year out of [TSMinYear, TSMaxYear], eg. '0000-01-01'), an
 * invalid Date, or a Date whose (local) year is out of these bounds. This null is intended: unlike
 * the TSDate constructor, $isodate() does not clamp a Date to TSDate.pastDate or TSDate.futureDate
 */
export function $isodate(s:Nullable<Date|TSDate|string>, format:IsoDateFormat=TSDateForm.ISO8601) : isodate | null
{
    let cps:TSDateComp|null = null ;
    if (_ok(s)) {
        if (s instanceof Date) { cps = Number.isNaN(s.getTime()) ? null : $components(s) ; } // an invalid Date used to give 'XXXX-XX-XXTXX:XX:XX'
        else if (s instanceof TSDate) { cps = s.toComponents() ; }
        else if (typeof s === 'string') {
            // we parse the string to verify it, in the given form (a Standard, English or Computer string is converted) ;
            // a null or unknown form parses an ISO 8601 string, like the default one (it parsed nothing)
            const pform = typeof format === 'number' && TSDateForm[format] !== undefined ? format : TSDateForm.ISO8601 ;
            cps = $parsedatetime($ftrim(s), pform) ;
        }
    }
    // a null or non ISO 8601 output form is ISO8601
    return $componentsarevalid(cps) ? <isodate>__components2string(cps as TSDateComp, __isoform(format)) : null ;
}
export function $address(a:Nullable<Address>) : Address | null 
{
    if (!_isobject(a)) { return null ; }
    const city = $ftrim(a?.city) ;
    const country = $country(a?.country) ;
    if (typeof city !== 'string' || city.length === 0 || !_ok(country)) { return null ; }

    let ret:Address = {...a!} ;
    ret.city = city! ;
    ret.country = country! ;

    return ret ;
}

export function $unsignedornull(n:Nullable<string|number|bigint>) : uint | null
{
	if (!_ok(n)) { return null ; }
	else if (typeof n === 'string') { n = Number.parseInt(<string>n, 10) ; }
    else if (typeof n === 'bigint') {
        return n >= UINT_MIN_BIG && n <= UINT_MAX_BIG ? Number(n) as uint : null ;
    }
	return _isunsigned(n) ? n as uint : null ;
}

export function $unsigned(v:Nullable<string|number|bigint>, defaultValue:uint=<uint>0) : uint
{ return _value($unsignedornull(v), defaultValue) ; }

export interface TSStringOptions {
    objectToStringConversion: (v:any) => string ;
    nullRepresentation:string ;
    undefinedRepresentation:string ;
    trueValue: string ;
    falseValue: string ;
}
/** @deprecated use TSStringOptions */
export type $stringOptions = TSStringOptions ;

const __default$stringOptions: TSStringOptions = {
    // mirrors what `${v}` / String(v) actually do — ToPrimitive with hint
    // "string" — but never throws, and is stricter than the real algorithm
    // about what counts as a usable answer at each step, since none of these
    // methods are trusted to respect the contract their name implies :
    //   1. [Symbol.toPrimitive]('string') : only a string or a symbol counts.
    //      A symbol is routed back through $string()'s own symbol case rather
    //      than used directly, since `${aSymbol}` throws. Anything else
    //      (including a number — it did not honour the 'string' hint we gave
    //      it) is trashed : we don't trust a hint-ignoring answer.
    //   2. toString() : only a string counts — its entire contract is to
    //      return one, and every standard/native object that has a callable
    //      toString (own or inherited, right down to boxed Boolean/BigInt/
    //      Symbol) already does. Anything else is trashed.
    //   3. valueOf() : last resort ; a string or a number counts (the two
    //      shapes real wrapper objects hand back), anything else — including
    //      the default Object.prototype.valueOf, which just returns the
    //      object itself — is trashed.
    // A method that throws is treated exactly like one that returned nothing
    // usable : move on to the next. None of the three accepted result types
    // (string/symbol/number) ever depend on TSStringOptions to format, so the
    // bare recursive $string(p) below needs no options forwarded.
    objectToStringConversion: (v:any):string => {
        const p = _safecall(v, Symbol.toPrimitive, 'string') ;
        if (typeof p === 'string') { return p ; }
        if (typeof p === 'symbol') { return $symbol2string(p) ; }

        const s = _safecall(v, 'toString') ;
        if (typeof s === 'string') { return s ; }

        const n = _safecall(v, 'valueOf') ;
        if (typeof n === 'string') { return n ; }
        return typeof n === 'number' ? ''+n : '' ; // fastest number conversion (see $string() for details)
    },
    nullRepresentation: '',
    undefinedRepresentation: '',
    trueValue: 'true',
    falseValue: 'false'
} ;

export function $string(v:any, options?:TSStringOptions) : string {
    const opts = options ?? __default$stringOptions ;
    const t = typeof(v) ;
    switch (t) {
        case 'string': return v ;
        case 'symbol': return $symbol2string(v) ; // exports the symbol local or global key xxx instead of 'Symbol(xxx)
        case 'undefined': return opts.undefinedRepresentation ;
        case 'object':
            if (v === null) { return opts.nullRepresentation ; }
            // a boxed Boolean (`new Boolean(...)`/`Object(true)`) is the one wrapper
            // whose plain-object route (toString() -> "true"/"false") would silently
            // bypass trueValue/falseValue ; boxed Number/BigInt/String have no such
            // customizable representation to bypass, so only this one needs
            // intercepting before it ever reaches objectToStringConversion.
            if (v instanceof Boolean) { return v.valueOf() ? opts.trueValue : opts.falseValue ; } // NOSONAR: here we check an object, so instanceof is necessary
            return opts.objectToStringConversion(v) ;
        case 'boolean': return v ? opts.trueValue : opts.falseValue ;
        case 'number': return ''+v ; // fastest way to convert a number to string (twice as fast as calling v.toString() or String(v))
        default: return v.toString() ; // Function, BigInt and Number have a toString() method
    }
}


export function $array<T=any>(...values:T[]):T[] { return values ; }

export function $strings(...values: Array<Nullable<string[] | string>>) : string[]
{
    // for now we try to avoid single parameter string[] or string copy
    switch (values.length) {
        case 0: 
            return [] ;
        case 1: 
            if (typeof values[0] === 'string') { return values as string[] ; }
            return _isarray(values[0]) ? values[0] : [] ;
        default:{
            const ret:string[] = [] ;
            values.forEach(v => {
                if (typeof v === 'string') { ret.push(v) ; }
                else if (_isarray(v)) { v.forEach(s => ret.push(s))}
            });
            return ret ;        
        }
    }
}


export function $lse<T>(s:Nullable<string | TSDataLike | ArrayLike<T>>, start?:Nullable<number>, end?:Nullable<number>) : [uint, uint, uint, uint] {
    if (!_ok(s)) { return [0, 0, 0, 0] as [uint, uint, uint, uint];}
    const len = s instanceof ArrayBuffer ? s.byteLength : s!.length ;
    start = _tounsigned(start);
    end = Math.min(_tounsigned(end, len as uint), len) ;
    return [len, start, end, Math.max(end-start, 0)] as [uint, uint, uint, uint] ;
}

export function $lengthin(s: Nullable<string | Bytes | TSData>, min:number=0, max:number=INT_MAX) : boolean
{ const l = _length(s) ; return l >= min && l <= max ; }

export function $jsonobj(v:any): any
{

    if (!_ok(v)) { return v ; }
    if (_ismethod(v, 'toJSON')) { return v.toJSON() ; }

	switch(typeof v) {
		case 'object':
		case 'boolean':
		case 'number':
		case 'bigint':
		case 'string':
			return v ;
		default:
            // JSON.stringify() on symbol returns undefined, so keep it that way
			return undefined ;
	} 
}

// own enumerable keys only : getOwnPropertyNames() would also return non-enumerable
// own properties, e.g. an Array's own "length" — $objectcount([1,2,3]) must stay 3.
export function $keys<T>(o:Nullable<T>):Array<keyof T> { return _ok(o) ? Object.keys(o!) as (keyof T)[] : [] ; }

export interface TSPartialOptions<T,U> {
    properties?:Array<keyof T | keyof U>,
    filter?: (v:T[keyof T]) => T[keyof T]|U[keyof U]|undefined;
}
/** @deprecated use TSPartialOptions */
export type $partialOptions<T,U> = TSPartialOptions<T,U> ;

// default filter supress undefined, null values and functions (methods for real class instances)
// if properties is not set, we use all the object keys to apply the filter
// a is an object with properties (a plain object or a class instance) or null or undefined. A string,
// a number, an array, a Date, a Map... throws an error (eg. a string used to give its characters)
export function $partial<T,U>(a:Nullable<T>, opts:TSPartialOptions<T,U>={}):[U, number]
{
    _checkFusionArgument('partial', a) ;
    let ret:any = {} ;
    let n = 0 ;
    if (_ok(a)) {
        n = _fillObject<T,U>('partial', ret, a, opts) ;
    }
    return [ret as U, n] ;
}

export function $dict<T = object>(source:Nullable<T>, keys?:Array<keyof T>):TSDictionary {    
    const ret:TSDictionary = {} ;
    if (_ok(source)) { 
        _fillObject<object,TSDictionary>('dict', ret, source, { properties:keys as any[] }) ;
    }
    return ret ;
}

// WARNING: we only discard key, value pair if undefined is returned by 
//          the callback function on any value of the tupple 
//          default callback function transform key to string and discards
//          the entry if the returned key is null, undefined or an empty string
export function $objectMap<T = object>(source:Nullable<T>, callback?:(key:any, value: any) => [string|undefined, any]):Map<string, any> {
    if (!_ok(callback)) { 
        callback = function(k:string, v:any) {
            const tk = $string(k) ; 
            return tk.length > 0 ? [tk, v] : [undefined, v] ; 
        } ; 
    }
    const map = new Map<string, any>() ;

    if (source instanceof Map) {
        const entries = (source as Map<any, any>).entries() ;
        for (let [k0, v0] of entries) {
            const [k, v] = callback!(k0, v0) ;
            if (_defined(k) && _defined(v)) { map.set(k, v) ;}
        }
    }
    else {
        const keys = $keys(source) ;
        for (let key of keys) {
            const [k, v] = callback!(key as string, (source as T)[key]) ;
            if (_defined(k) && _defined(v)) { map.set(k, v) ;}
        }    
    }
    return map ;
}

export function $includesdict(source:Nullable<object>, dict:TSDictionary, keys?:string[]):boolean {
    if (_ok(source)) {
        keys = _ok(keys) ? keys : $keys(dict) as string[] ;
        if (keys.length) {
            const v = source as TSDictionary ;
            for (let k of keys) { if (!$equal(v[k], dict[k])) { return false ; }}
            return true ;
        }
    }
    return false ;
}

// undefined or null values are not present in the destination object
// when fusioning, b.values are replacing a.values. if properties options are set, 
// only the given properties of a and b are fusionned
// by default there is no fusion of array or sub-object properties.
// you can turn that on by providing a fusionArray and a fusionObject method
export interface TSObjectFusionOptions<T,U> {
    A?:TSPartialOptions<T,U>,
    B?:TSPartialOptions<T,U>
    fusionArrays?:(a:Array<any>, b:Array<any>) => Array<any>
    fusionObjects?:(a:object, b:object) => object
}
/** @deprecated use TSObjectFusionOptions */
export type $fusionOptions<T,U> = TSObjectFusionOptions<T,U> ;

export function $fusion<T,U>(a:Nullable<T>, b:Nullable<U>, opts:TSObjectFusionOptions<T,U> = {}):[Partial<T> & Partial<U>, number]
{
    _checkFusionArgument('fusion', a) ;
    _checkFusionArgument('fusion', b) ;
    if (!_ok(a)) { return _ok(b) ? $partial(b, opts.B as any) : [{}, 0] }
    else if (!_ok(b)) { return $partial(a, opts.A as any) ; }

    let [ret,] = $partial(a, opts.A) ;
    let fopts:FillObjectOptions<T,U> = _ok(opts.B) ? { ... opts.B!} : {} ;
    if (_ok(opts.fusionArrays)) { fopts.fusionArrays = opts.fusionArrays ; }
    if (_ok(opts.fusionObjects)) { fopts.fusionObjects = opts.fusionObjects ; }
    _fillObject<T,U>('fusion', ret, b, fopts) ;
    // the number of properties of the result, like $partial() (a property of a and b used to be counted twice)
    return [ret as any, Object.keys(ret as any).length] ;
}

// the arguments of $partial() and $fusion() are objects with properties, or null or undefined
function _checkFusionArgument(fn:string, v:any) {
    if (!_ok(v)) { return ; }
    if (typeof v !== 'object' || Array.isArray(v) || v instanceof Date || v instanceof Map || v instanceof Set || v instanceof RegExp || ArrayBuffer.isView(v) || v instanceof ArrayBuffer) {
        TSError.throw(`$${fn}() needs objects with properties (or null or undefined)`, { function:fn, argument:v }) ;
    }
}

// fusionObjects() only applies to plain objects (it also did to Dates or class instances, which became {})
function _isPlainObject(v:any):boolean {
    if (v === null || typeof v !== 'object') { return false ; }
    const p = Object.getPrototypeOf(v) ;
    return p === Object.prototype || p === null ;
}


export function $json(v:any, replacer: (number | string)[] | null = null, space: string | number = 2): string
{ return JSON.stringify(v, replacer, space) ; }

export function $symbol2string(v:symbol):string {
    const s = v.toString() ;
    if (s.startsWith('Symbol(') && s.endsWith(')')) {
        return s.slice(7, -1) ;
    }
    return _value(Symbol.keyFor(v), '') ;
}

// ===== private exported objects ============================
/** @internal */
export const __uuidV1Regex:RegExp   = /^[A-F\d]{8}-[A-F\d]{4}-[A-F\d]{4}-[A-F\d]{4}-[A-F\d]{12}$/i ;

/** @internal */
export const __uuidV4Regex:RegExp = /^[A-F\d]{8}-[A-F\d]{4}-4[A-F\d]{3}-[89AB][A-F\d]{3}-[A-F\d]{12}$/i ;

// ===== private functions ===================================
// calls v[method](...args) and returns its result, or undefined if v has no such
// method or if the call throws (a method that throws is treated like one that
// returned nothing usable). The method itself is read outside of the try block.
function _safecall(v:any, method:string|symbol, ...args:any[]):any {
    const fn = v[method] ;
    if (typeof fn !== 'function') { return undefined ; }
    try { return fn.apply(v, args) ; }
    catch { return undefined ; }
}


// BUG fixed:
// ===========================================================================
// An email is split on its last '@' (the domain part cannot contain any '@'), and its two parts
// are checked separately. Both regular expressions are linear: each label is a run of non-dot
// characters which must be followed by an actual '.', so there is only one way to partition a
// given string. The domain is either a dot separated list of labels whose last one has at least
// 2 characters, or an IPv4 address. It used to end with an alternative [\d.]+ which overlapped the
// labels (eg. "a@" + "1.".repeat(n) + "!" had a quadratic backtracking : 1.3 s for n = 20000).
const __emailLocalPartRegex:RegExp = /^(?:[^<>()[\]\s@".,;:]+(?:\.[^<>()[\]\s@".,;:]+)*|".+")$/ ;
const __emailDomainRegex:RegExp = /^(?:(?:[^<>()\s@".,;]+\.)*[^<>()\s@".,;:]{2,}|\d{1,3}(?:\.\d{1,3}){3})$/ ;

function _isEmailString(v:string):boolean {
    const i = v.lastIndexOf('@') ;
    return i > 0 && __emailLocalPartRegex.test(v.slice(0, i)) && __emailDomainRegex.test(v.slice(i + 1)) ;
}

function _regexvalidatedstring<T>(regex:RegExp, s:Nullable<string>, minLength?:Nullable<number>, maxLength?:number) : T | null 
{
	const v = $ftrim(s) ;
    const min = _value(minLength, 1) ;
    const max = _value(maxLength, UINT_MAX) ;
	if (v.length < min || v.length > max || !regex.test(v)) { return null ; }
	return <T><unknown>v ;
}

interface FillObjectOptions<T,U> extends TSPartialOptions<T,U> {
    fusionArrays?:(a:Array<any>, b:Array<any>) => Array<any>
    fusionObjects?:(a:object, b:object) => object
}

// shared across every _fillObject() call with no explicit filter (the common
// case for $partial/$dict/$fusion) instead of allocating a fresh arrow per call.
const _defaultFillObjectFilter = (v:any):any => _ok(v) && typeof v !== 'function' ? v : undefined ;

function _fillObject<T,U>(fn:string, destination:any, source:any, opts:FillObjectOptions<T,U>={}):number
{
    // read into locals instead of `opts = {...opts}` + writing defaults back :
    // $fusion() passes its caller's opts.A straight through (no pre-clone on
    // that path), so mutating `opts` in place would leak _fillObject's
    // internal defaults onto an object the caller still owns.
    const properties = _ok(opts.properties) ? opts.properties! : $keys(source) as Array<keyof T | keyof U> ;
    if (properties.length === 0) { return 0 ; }

    let ret = 0 ;
    const fusion_arrays = _isfunction(opts.fusionArrays) ;
    const fusion_objects = _isfunction(opts.fusionObjects) ;
    const filter = _isfunction(opts.filter) ? opts.filter! : _defaultFillObjectFilter ;

    for (let k of properties) {
        // a number key is a valid property name (as Object.keys() gives it, a string)
        const p = typeof k === 'number' ? String(k) : k ;
        if (typeof p !== 'string') {
            TSError.throw(`$${fn}() needs to have valid string properties`,
            { function:fn, source:source, destination:destination, options:opts}) ;
        }
        // an unsafe key is never read nor written (it used to change the prototype of the result)
        const v = _issafekey(p) ? filter(source[p]) : undefined ;
        if (_defined(v)) {
            destination[p] = _filledValue(destination[p], v, fusion_arrays, fusion_objects, opts) ;
            ret++ ;
        }
    }
    return ret ;
}

function _filledValue<T,U>(previous:any, v:any, fusionArrays:boolean, fusionObjects:boolean, opts:FillObjectOptions<T,U>):any {
    if (fusionArrays && _isarray(v) && _isarray(previous)) { return opts.fusionArrays!(previous, v) ; }
    if (fusionObjects && _isPlainObject(v) && _isPlainObject(previous)) { return opts.fusionObjects!(previous, v) ; }
    return v ;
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
