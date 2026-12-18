import { INT_MAX, url, UUIDVersion, isodate, Address, Nullable, Bytes, TSDictionary } from "./types";

// core imports
import { $ftrim } from "./core";
import { TSError } from "./tserrors";
import * as __core from "./core";
import * as __numbercore from "./numbercore";
import * as __stringcore from "./stringcore";

// other foundation imports
import { $equal } from "./compare";
import { $components, $componentsarevalid, $parsedatetime, TSDateComp, TSDateForm, __components2string, __isoform } from "./tsdatecomp";
import { $country } from "./tsdefaults";
import { TSData } from "./tsdata";
import { TSDate } from "./tsdate";
import { TSCountryLike } from "./tscountry";
import { PhoneValidity, TSPhoneNumber } from "./tsphonenumber";
import { TSURL, TSURLParseOptions } from "./tsurl";

// module-local direct bindings aliases of core helpers used in this file
const _ok = __core.$ok ;
const _defined = __core.$defined ;
const _isarray = __core.$isarray ;
const _isfunction = __core.$isfunction ;
const _ismethod = __core.$ismethod ;
const _isobject = __core.$isobject ;
const _issafekey = __core.$issafekey ;
const _length = __core.$length ;
const _value = __core.$value ;
const _valueornull = __core.$valueornull ;
const _keys = __core.$keys ;

// these functions now live in core.ts 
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
export const $toint: typeof __numbercore.$toint = __numbercore.$toint ;
export const $tounsigned: typeof __numbercore.$tounsigned = __numbercore.$tounsigned ;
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
export const $hasproperties: typeof __core.$hasproperties = __core.$hasproperties ;
export const $keys: typeof __core.$keys = __core.$keys ;
export const $objectcount: typeof __core.$objectcount = __core.$objectcount ;
export const $isipv4: typeof __core.$isipv4 = __core.$isipv4 ;
export const $isipv6: typeof __core.$isipv6 = __core.$isipv6 ;
export const $isipaddress: typeof __core.$isipaddress = __core.$isipaddress ;
export const $version2number: typeof __core.$version2number = __core.$version2number ;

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

export function $phonenumber(s:Nullable<string>, country?:Nullable<TSCountryLike>): TSPhoneNumber | null
{ return TSPhoneNumber.fromString(s, country) ; }

export function $isophone(s:Nullable<string>, country?:Nullable<TSCountryLike>): string | null
{ return _valueornull(TSPhoneNumber.fromString(s, country)?.toString()) ;}

export function $url(s:Nullable<string>, opts?:Nullable<TSURLParseOptions>) : url | null
{ return _valueornull(TSURL.url(s, opts)?.href); }

export type IsoDateFormat = TSDateForm.ISO8601C | TSDateForm.ISO8601L | TSDateForm.ISO8601

/**
 * The ISO 8601 string of a date, or null for any argument from which no date can be created: null or
 * undefined, an invalid string or one with a year out of [TSMinYear, TSMaxYear], an
 * invalid Date, or a Date whose (local) year is out of these bounds. This null is intended: unlike
 * the TSDate constructor, $isodate() does not clamp a Date to TSDate.pastDate or TSDate.futureDate
 */
export function $isodate(s:Nullable<Date|TSDate|string>, format:Nullable<IsoDateFormat>=TSDateForm.ISO8601) : isodate | null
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

// these functions now live in numbercore.ts and stringcore.ts
export const $unsignedornull: typeof __numbercore.$unsignedornull = __numbercore.$unsignedornull ;
export const $unsigned: typeof __numbercore.$unsigned = __numbercore.$unsigned ;
export const $intornull: typeof __numbercore.$intornull = __numbercore.$intornull ;
export const $int: typeof __numbercore.$int = __numbercore.$int ;
export const $lse: typeof __numbercore.$lse = __numbercore.$lse ;

export type { TSStringOptions, $stringOptions } from "./stringcore" ;
export const $string: typeof __stringcore.$string = __stringcore.$string ;
export const $strings: typeof __stringcore.$strings = __stringcore.$strings ;
export const $email: typeof __stringcore.$email = __stringcore.$email ;
export const $UUID: typeof __stringcore.$UUID = __stringcore.$UUID ;

export function $array<T=any>(...values:T[]):T[] { return values ; }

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

export interface TSPartialOptions<T,U> {
    properties?:Array<keyof T | keyof U> | null,
    filter?: ((v:T[keyof T]) => T[keyof T]|U[keyof U]|undefined) | null;
}
/** @deprecated use TSPartialOptions */
export type $partialOptions<T,U> = TSPartialOptions<T,U> ;

// default filter supress undefined, null values and functions (methods for real class instances)
// if properties is not set, we use all the object keys to apply the filter
// source is an object with properties or null or undefined. 
// Passing a parameter which is not an object with properties throws an error
export function $partial<T,U>(source:Nullable<T>, opts?:Nullable<TSPartialOptions<T,U>>):[U, number]
{
    _checkFusionArgument('partial', source) ;
    let ret:any = {} ;
    let n = 0 ;
    if (_ok(source)) {
        n = _fillObject<T,U>('partial', ret, source, _value(opts, {})) ;
    }
    return [ret as U, n] ;
}

export function $dict<T = object>(source:Nullable<T>, keys?:Nullable<Array<keyof T>>):TSDictionary {    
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
export function $objectMap<T = object>(source:Nullable<T>, callback?:Nullable<(key:any, value: any) => [string|undefined, any]>):Map<string, any> {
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
        const keys = _keys(source) ;
        for (let key of keys) {
            const [k, v] = callback!(key as string, (source as T)[key]) ;
            if (_defined(k) && _defined(v)) { map.set(k, v) ;}
        }    
    }
    return map ;
}

export function $includesdict(source:Nullable<object>, dict:TSDictionary, keys?:Nullable<string[]>):boolean {
    if (_ok(source)) {
        keys = _ok(keys) ? keys : _keys(dict) as string[] ;
        if (keys.length) {
            const v = source as TSDictionary ;
            for (let k of keys) { if (!$equal(v[k], dict[k])) { return false ; }}
            return true ;
        }
    }
    return false ;
}

// undefined or null values are not present in the destination object
// when fusioning, B.values are replacing A.values. if properties options are set, 
// only the given properties of A and B are fusionned
// by default there is no fusion of array or sub-object properties.
// you can turn that on by providing a fusionArray and a fusionObject method
export interface TSObjectFusionOptions<T,U> {
    A?:TSPartialOptions<T,U> | null,
    B?:TSPartialOptions<T,U> | null
    fusionArrays?:((a:Array<any>, b:Array<any>) => Array<any>) | null,
    fusionObjects?:((a:object, b:object) => object) | null
}
/** @deprecated use TSObjectFusionOptions */
export type $fusionOptions<T,U> = TSObjectFusionOptions<T,U> ;

export function $fusion<T,U>(A:Nullable<T>, B:Nullable<U>, opts?:Nullable<TSObjectFusionOptions<T,U>>):[Partial<T> & Partial<U>, number]
{
    _checkFusionArgument('fusion', A) ;
    _checkFusionArgument('fusion', B) ;
    if (!_ok(opts)) { opts = {} ; }
    if (!_ok(A)) { return _ok(B) ? $partial(B, opts.B as any) : [{}, 0] }
    else if (!_ok(B)) { return $partial(A, opts.A as any) ; }

    let [ret,] = $partial(A, opts.A) ;
    let fopts:FillObjectOptions<T,U> = _ok(opts.B) ? { ... opts.B!} : {} ;
    if (_ok(opts.fusionArrays)) { fopts.fusionArrays = opts.fusionArrays ; }
    if (_ok(opts.fusionObjects)) { fopts.fusionObjects = opts.fusionObjects ; }
    _fillObject<T,U>('fusion', ret, B, fopts) ;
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

export const $symbol2string: typeof __stringcore.$symbol2string = __stringcore.$symbol2string ;

/** @internal */
export const __uuidV1Regex: typeof __stringcore.__uuidV1Regex = __stringcore.__uuidV1Regex ;
/** @internal */
export const __uuidV4Regex: typeof __stringcore.__uuidV4Regex = __stringcore.__uuidV4Regex ;

// ===== private functions ===================================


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
    const properties = _ok(opts.properties) ? opts.properties : _keys(source) as Array<keyof T | keyof U> ;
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
