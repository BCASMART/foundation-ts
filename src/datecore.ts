/************************************************************************************
 * PRIVATE FUNCTIONS AND CONSTANTS FOR DATE-TIME AND DURATION CALCULATIONS
 ************************************************************************************/

import { Nullable } from "./types";

// core imports
import { $isint, $ok } from "./core";
import { TSError } from "./tserrors";

const TSDaysInMonth = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] ;
const TSDaysInPreviousMonth = [0, 0, 0, 0, 31, 61, 92, 122, 153, 184, 214, 245, 275, 306, 337] ;


/** @internal */
export const TSDaysFrom00000229To20010101 = 730792 ;
/** @internal */
export const TSDaysFrom00010101To20010101 = 730485 ;

/** @internal */
export const TSSecsFrom00010101To20010101 = 63113904000 ;
/** @internal */
export const TSSecsFrom19700101To20010101 = 978307200 ;     // conversion from EPOCH to our internal timestamp system


/** @internal */
export const TSMaxTimeStamp               = 8639031196799 ; // corresponds to the end of the year of 100 000 000 days 
/** @internal */
export const TSMinTimeStamp               = -TSSecsFrom00010101To20010101 ; // first available date is 01/01/0001

/** @internal */
export const TSMinYear                    = 1 ;             // the year of TSMinTimeStamp
/** @internal */
export const TSMaxYear                    = 275760 ;        // the year of TSMaxTimeStamp 
                                                            // from EPOCH in the future 
                                                            // (max date is 31/12/275760 23:59:59)

// zero left padding of UNSIGNED INTEGERS ONLY, already validated by the callers
const TSPad2 = Array.from({length:100}, (_, i) => i < 10 ? '0'+i : ''+i) ;
/** @internal */
export function __pad2(v:number) : string { return v < 100 ? TSPad2[v] : ''+v ; }
/** @internal */
export function __pad3(v:number) : string {
    if (v >= 100) { return ''+v ; }
    if (v >= 10)  { return '0'+v ; }
    return '00'+v ;
}
/** @internal */
export function __pad4(v:number) : string {
    if (v >= 1000) { return ''+v ; }
    if (v >= 100)  { return '0'+v ; }
    if (v >= 10)   { return '00'+v ; }
    return '000'+v ;
}
/** @internal */
export function __pad6(v:number) : string {
    if (v >= 100000) { return ''+v ; }
    if (v >= 10000)  { return '0'+v ; }
    if (v >= 1000)   { return '00'+v ; }
    if (v >= 100)    { return '000'+v ; }
    if (v >= 10)     { return '0000'+v ; }
    return '00000'+v ;
}

/** @internal - a finite or infinite (not NaN) number truncated and clamped to [TSMinTimeStamp, TSMaxTimeStamp] */
export function __insetTimestamp(ts:number) : number { return Math.min(Math.max(TSMinTimeStamp, Math.trunc(ts)), TSMaxTimeStamp) ; }

/** @internal */
export interface DComp {
    year: number ;
    month: number ;
    day: number ;
    hour: number ;
    minute: number ;
    second: number ;
    dayOfWeek?:number ;
}

/** @internal - get an integer or infinite param for date methods or functions */
export function __dateParam(fn:string, param:string, value:any, infinityAccepted: Nullable<boolean> = false, floatAccepted:Nullable<boolean> = false) : number {
    if (!$ok(value)) { return 0 ; }
    if (typeof value !== 'number' || Number.isNaN(value)) { __dateParamError(fn, param, value, 'is not a number') ; }
    if (!Number.isFinite(value)) {
        if (infinityAccepted) { return value ; }
        __dateParamError(fn, param, value, 'is not finite') ;
    }
    if (!floatAccepted && !Number.isSafeInteger(value)) { __dateParamError(fn, param, value, 'is not a safe integer') ; }
    return value
}

/** @internal — get date components from a timestamp, truncated and clamped (±Infinity included). NaN is not tested here */
export function __components(ts: number) : DComp {
    const timestamp = __insetTimestamp(ts) ;
    let Z =                  Math.floor(timestamp/86400) + TSDaysFrom00000229To20010101 ;
    let gg =                 Z - 0.25 ;
    let CENTURY =            Math.floor(gg/36524.25) ;
    let CENTURY_MQUART =     CENTURY - Math.floor(CENTURY/4) ;
    let ALLDAYS =            gg + CENTURY_MQUART ;
    let Y =                  Math.floor(ALLDAYS / 365.25) ;
    let Y365 =               Math.floor(Y * 365.25) ;
    let DAYS_IN_Y =          CENTURY_MQUART + Z - Y365 ;
    let MONTH_IN_Y =         Math.floor((5 * DAYS_IN_Y + 456)/153) ;
    
    return {
        day:Math.floor(DAYS_IN_Y - Math.floor((153*MONTH_IN_Y - 457) / 5)),
        hour:__hourFromTimestamp(timestamp),
        minute:__minuteFromTimestamp(timestamp),
        second:__secondFromTimestamp(timestamp),
        dayOfWeek:(Z + 2) % 7,
        month:MONTH_IN_Y > 12 ? MONTH_IN_Y - 12 : MONTH_IN_Y,
        year: MONTH_IN_Y > 12 ? Y + 1 : Y
    } ;
}

/** @internal — the timestamp of already validated components, without any check */
export function __timestamp(year: number, month: number, day: number, hours: number, minutes: number, seconds: number) : number {
    if (month < 3) { month += 12; year--; }

    let leaps = Math.floor(year/4) - Math.floor(year/100) + Math.floor(year/400);

    return Math.floor((day + TSDaysInPreviousMonth[month] + 365 * year + leaps - TSDaysFrom00000229To20010101) * 86400) + hours * 3600 + minutes * 60 + seconds ;
}

/** @internal — true for an invalid Date (eg. new Date(NaN)) */
export function __isInvalidJsDate(d:any):boolean { return d instanceof Date && Number.isNaN(d.getTime()) ; }

/** @internal — how to describe a Date in a protected way */
export function __jsDateDescription(d:Date) : string { return __isInvalidJsDate(d) ? 'Invalid Date' : d.toISOString() ; }

/** @internal — the LOCAL components of a valid Date */
export function __jsDateComponents(d:Date) : DComp {
    return {
        year:d.getFullYear(),
        month:d.getMonth()+1,
        day:d.getDate(),
        hour:d.getHours(),
        minute:d.getMinutes(),
        second:d.getSeconds(),
        dayOfWeek:d.getDay()
    } ;
}

/** @internal — the timestamp of the LOCAL components of a Date (NaN for an invalid Date), clamped to [TSMinTimeStamp,
 *  TSMaxTimeStamp]. The components of a valid Date are always valid (and its years are not limited to the TSDate ones) */
export function __jsDateTimestamp(d:Date) : number {
    if (Number.isNaN(d.getTime())) { return Number.NaN ; }
    return __insetTimestamp(__timestamp(d.getFullYear(), d.getMonth()+1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds())) ;
}

// the time (value x multiplier, in seconds) is rounded to the nearest second, halves away from zero (so that
// adding -1.5 and 1.5 seconds are symmetric): the products are often not exact integers (0.1 hour is
// 360.00000000000006 seconds, 1.15 minute 68.99999999999999). An infinite time, or any result beyond the
// bounds, gives TSMaxTimeStamp or TSMinTimeStamp; NaN (or a non number) throws
export function __addTime(fn: string, param:string, ts: number, v?:Nullable<number>, multiplier: number = 1) : number {
    const value   = __dateParam(fn, param, v, true, true) ;
    if (value === Number.POSITIVE_INFINITY) { return TSMaxTimeStamp ; }
    if (value === Number.NEGATIVE_INFINITY) { return TSMinTimeStamp ; }

    const time = value * multiplier ; // may overflow to +/-Infinity with huge values, which the clamp below handles
    const t = Math.sign(time) * Math.round(Math.abs(time)) ;
    const result = ts + t ;
    if (result >= TSMaxTimeStamp) { return TSMaxTimeStamp ; }
    if (result <= TSMinTimeStamp) { return TSMinTimeStamp ; }
    return result ;
}


/** @internal - ts parameter is not checked here. Need to be done before calling this function */
export function __addYmdHms(fn:string, ts: number, // NOSONAR: this function is meant to have those 8 parameters
                            y?:Nullable<number>, mo?:Nullable<number>, d?:Nullable<number>, 
                            h?:Nullable<number>, mn?:Nullable<number>, s?:Nullable<number>) : number 
{
    let years     = __dateParam(fn, "years", y, true) ;
    let months    = __dateParam(fn, "months", mo, true) ;
    const days    = __dateParam(fn, "days", d, true) ;
    const hours   = __dateParam(fn, "hours", h, true) ;
    const minutes = __dateParam(fn, "minutes", mn, true) ;
    const seconds = __dateParam(fn, "seconds", s, true) ;

    const args = [years, months, days, hours, minutes, seconds] ; // NOSONAR: too short to be converted to set
    
    const pinf = args.includes(Number.POSITIVE_INFINITY) ;
    const ninf = args.includes(Number.NEGATIVE_INFINITY) ;
    
    if (pinf && ninf) {
        TSError.throw(`${fn}(): infinite parameters of opposite signs`, { years:y, months:mo, days:d, hours:h, minutes:mn, seconds:s }) ;
    }
    
    if (pinf) { return TSMaxTimeStamp ; }
    if (ninf) { return TSMinTimeStamp ; }

    ts += days*86400+hours*3600+minutes*60+seconds ;
    if (!years && !months) { return ts ; }
    const bounded = Math.min(Math.max(TSMinTimeStamp, ts), TSMaxTimeStamp) ;
    if (bounded !== ts) { return bounded ; } // out of bounds before adding years and months
    let comp = __components(ts) ;

    const yearsInMonths = Math.trunc(Math.abs(months) / 12) ;
    years += Math.sign(months) * yearsInMonths ;
    months -= Math.sign(months) * yearsInMonths * 12 ;

    years += comp.year ;
    months += comp.month ;
    
    if (months > 12) { years ++ ; months -= 12 ; }
    if (months < 1)  { years -- ; months += 12 ; }
    if (years < TSMinYear)   { return TSMinTimeStamp ; }
    if (years > TSMaxYear) { return TSMaxTimeStamp ; }

    if (comp.day > TSDaysInMonth[months]) {
        comp.day = months == 2 && __isleap(years) ? 29 : TSDaysInMonth[months] ;
    }
    return __timestamp(years, months, comp.day, comp.hour, comp.minute, comp.second) ;
}

/** @internal */
export function __secondFromTimestamp(ts: number) : number { return (ts + TSSecsFrom00010101To20010101) % 60 ; }

/** @internal */
export function __minuteFromTimestamp(ts: number) : number { return Math.trunc(((ts + TSSecsFrom00010101To20010101) % 3600) /  60) ; }

/** @internal */
export function __hourFromTimestamp(ts: number)   : number { return Math.trunc(((ts + TSSecsFrom00010101To20010101) %  86400) /  3600) ; }

/** @internal */
export function __timestampWithoutTime(ts:number) : number {
    const overhead = (ts+TSSecsFrom00010101To20010101) % 86400 ; 
    return ts - overhead ;
}

/** @internal - using the proleptic Gregorian calendar */
export function __isleap(y: number) : boolean { return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ; }


/** @internal */
export function __dayisvalid(year: number, month: number, day: number) : boolean {
    if (!$isint(day) || !$isint(month) || !$isint(year) || 
        month < 1 || month > 12 ||
        day < 1 || day > 31) { return false ; }
    if (day > TSDaysInMonth[month]) { return month === 2 && day === 29 && __isleap(year) ; }
    return true ;
}

/** @internal */
export function __timeisvalid(hour: number, minute: number, second: number) : boolean {
    return ($isint(hour) && $isint(minute) && $isint(second) && hour >= 0 && hour < 24 && minute >= 0 && minute < 60 && second >= 0 && second < 60) ;
}

/** @internal - warning parameter ts is meant to be valid here */
export function __dayOfWeek(fn:string, ts: number, offset?: Nullable<number>) : number {
    offset = __weekOffset(fn, offset) ;
    return (Math.floor(ts/86400)+TSDaysFrom00010101To20010101 + 8 - offset) % 7;
}

/** @internal - warning parameter ts is meant to be valid here */
export function __dayOfYear(ts: number) : number {
    const c = __components(ts) ;
    let startOfYear = __timestamp(c.year, 1, 1, 0, 0, 0) ;
    return Math.trunc((ts - startOfYear) / 86400) + 1 ;
}

/** @internal - warning parameters are meant to be valid here */
export function __lastDayOfMonth(year:number, month:number) : number { 
    return (month === 2 && __isleap(year)) ? 29 : TSDaysInMonth[month]; 
}

/** @internal - warning parameter ts is meant to be valid here */
export function __weekOfYear(fn:string, ts: number, offset?: Nullable<number>) : number {
    offset = __weekOffset(fn, offset) ;
    let c = __components(ts);
    let ref = __yearReference(fn, c.year, offset) ;
    if (ts < ref) {
        ref = __yearReference(fn, c.year - 1, offset);
    }
    let week = Math.floor((ts - ref) / 604800) + 1 ;
    if (week === 53) {
        ref += 52 * 604800 ;
        c = __components(ref) ;
        if (c.day >= 29) { week = 1 ; }
    }
    return week ;
    
}

// ============== local private functions ===============
function __dateParamError(fn:string, param:string, value:any, reason:string) : never {
    TSError.throw(`${fn}(): parameter ${param} ${reason}`, { [param]:value }) ;
}
// the week starting day offset normalized in 0...6
function __weekOffset(fn:string, offset?:Nullable<number>) : number {
    offset = __dateParam(fn, "offset", offset) ; 
    return ((offset % 7) + 7) % 7 ;
}
function __yearReference(fn:string, y:number, offset:number) : number {
    const firstDayOfYear = __timestamp(y, 1, 1, 0, 0, 0) ;
    let d = __dayOfWeek(fn, firstDayOfYear, offset) ;
    d = (d <= 3 ? -d : 7-d ) ; 
    return firstDayOfYear + d * 86400 ;
}

