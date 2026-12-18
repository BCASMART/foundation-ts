// Leaf module (see core.ts): it may only import, at runtime, types.ts, string_tables.ts, tserrors.ts and
// other *core.ts modules, without any cycle between them (checked by `npm run verify-cores`).
// Not exported from index.ts: every function here is re-exported, with the same name and the same
// function object, by its historical module.
import { int, INT_MAX, INT_MAX_BIG, INT_MIN, INT_MIN_BIG, Nullable, TSDataLike, uint, UINT_MAX, UINT_MAX_BIG, UINT_MIN, UINT_MIN_BIG } from "./types";

// core imports
import { $isint, $isunsigned, $ok, $strlen, $value } from "./core";

export function $toint(v:Nullable<string|number|bigint>, defaultValue:int=<int>0) : int // NOSONAR: we keep string|number|bigint union here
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

export function $unsignedornull(n:Nullable<string|number|bigint>) : uint | null
{
	if (!$ok(n)) { return null ; }
	else if (typeof n === 'string') { n = Number.parseInt(<string>n, 10) ; }
    else if (typeof n === 'bigint') {
        return n >= UINT_MIN_BIG && n <= UINT_MAX_BIG ? Number(n) as uint : null ;
    }
	return $isunsigned(n) ? n as uint : null ;
}

export function $unsigned(v:Nullable<string|number|bigint>, defaultValue:uint=<uint>0) : uint
{ return $value($unsignedornull(v), defaultValue) ; }

export function $intornull(n:Nullable<string|number|bigint>) : int | null // NOSONAR: union used only here, no alias needed
{
	if (!$ok(n)) { return null ; }
	else if (typeof n === 'string') { n = Number.parseInt(n, 10) ; }
    else if (typeof n === 'bigint') {
        return n >= INT_MIN_BIG && n <= INT_MAX_BIG ? Number(n) as int : null ;
    
    }
	return $isint(n) ? <int>n : null ;
}

export function $int(n:Nullable<string|number|bigint>, defaultValue:int=<int>0) : int
{ return $value($intornull(n), defaultValue) ; }

export function $lse<T>(s:Nullable<string | TSDataLike | ArrayLike<T>>, start?:Nullable<number>, end?:Nullable<number>) : [uint, uint, uint, uint] {
    if (!$ok(s)) { return [0, 0, 0, 0] as [uint, uint, uint, uint];}
    const len = s instanceof ArrayBuffer ? s.byteLength : s!.length ;
    start = $tounsigned(start);
    end = Math.min($tounsigned(end, len as uint), len) ;
    return [len, start, end, Math.max(end-start, 0)] as [uint, uint, uint, uint] ;
}
