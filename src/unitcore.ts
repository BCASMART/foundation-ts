import { Nullable } from "./types";

// core imports
import { $ftrim, $ok, $isunsigned } from "./core";

export interface TSUnitOptions {
    unitName?:string|null ;
    pluralUnitName?:string|null ;
    unit?:string|null ;
    minimalUnit?: number|null ;
    maximalUnit?: number|null ;
    decimalPlaces?:number|null ;
    ignoreZeroDecimals?:boolean | null ;
    ignoreMinimalUnitDecimals?:boolean | null ;
}

const TSUnitMultiples = ['y', 'z', 'a', 'f', 'p', 'n', 'µ', 'm', '', 'k', 'M', 'G', 'T', 'P', 'E', 'Z', 'Y'] ;
const TSLog1000 = Math.log(1000) ;

/** @internal */
export function __unit(n: Nullable<number>, opts?:Nullable<TSUnitOptions>) {
    const v = $ok(n) ? n! : 0 ;
    const sn = $ftrim(opts?.unitName) ;
    const su = $ftrim(opts?.unit) ;
    const sp = $ftrim(opts?.pluralUnitName) ;

    let unitName = sn ;
    if (unitName.length === 0) { unitName = su.length ? su : 'm' ; }
    const pluralUnitName = sp.length ? sp : unitName ;
    const minU = _unitBound(opts?.minimalUnit, -8, 0, -8) ;
    const maxU = _unitBound(opts?.maximalUnit, 0, 8, 8) ;
    let   dm = $isunsigned(opts?.decimalPlaces) ? Math.min(100, opts.decimalPlaces) : 2 ;
    if (v === 0 || !Number.isFinite(v)) { return _zeroOrNonFiniteUnit(v, dm, minU, pluralUnitName, opts) ; }
    const unit = su.length ? su : unitName.charAt(0) ;
    const i = Math.max(minU, Math.min(maxU, Math.floor(Math.log(Math.abs(v)) / TSLog1000))) ;
    if (i === minU && !!opts?.ignoreMinimalUnitDecimals) { dm = 0 ;}
    let suffix = unit ;
    if (i === 0) { suffix = v === 1 ? unitName : pluralUnitName ; }
    return ((0.0+v) / (0.0+Math.pow(1000, i))).toFixed(dm) + ' ' + TSUnitMultiples[i+8] + suffix ;
}

// a NaN bound gives the default, a float one is truncated, an infinite one is clamped
function _unitBound(b:Nullable<number>, min:number, max:number, def:number):number {
    return $ok(b) && !Number.isNaN(b!) ? Math.min(max, Math.max(min, Math.trunc(b!))) : def ;
}

// NaN used to give 'NaN undefinedm' and Infinity 'Infinity Ym'
function _zeroOrNonFiniteUnit(v:number, dm:number, minU:number, pluralUnitName:string, opts?:Nullable<TSUnitOptions>):string {
    if (v !== 0) { return `${v} ${pluralUnitName}` ; }
    if (dm === 0 || !!opts?.ignoreZeroDecimals || (minU === 0 && !!opts?.ignoreMinimalUnitDecimals)) { return '0 ' + pluralUnitName ; }
    return '0.'.padEnd(2+dm, '0') + ' ' + pluralUnitName ;
}
