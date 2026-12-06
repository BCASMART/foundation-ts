/**
 * TSDate is a timestamp (commencing at 01/01/2001) date class
 * meant to manipulate dates without any TZ (even if creation
 * with GMT representation exist and toLocaleString() method
 * offers representation in current TZ).
 * 
 * TSDate instances are immutable which means you cannot change
 * their content after creation
 */
import { 
    TSSecsFrom19700101To20010101, 
    TSMinTimeStamp, TSMaxTimeStamp, TSMinYear, TSMaxYear,
    __timestamp, __timestampWithoutTime, __weekOfYear,
    __secondFromTimestamp, __minuteFromTimestamp, __hourFromTimestamp,
    __dateParam, __dayOfWeek, __dayisvalid, __timeisvalid, __isleap,
    __components, __addYmdHms, __addTime, __lastDayOfMonth, __dayOfYear, __insetTimestamp
 } from "./datecore" ;

import { $components, $isostring2components, $parsedate, $parsedatetime, __validComponents, TSDateComp, TSDateCompLike, TSDateForm, $components2string, __components2string, __isoform, $components2date, $components2stringformat, $components2StringWithOffset, $timezoneOffsetWithComponents } from "./tsdatecomp"
import { IsoDateFormat, $toint } from "./commons";
import { $ftrim, $isint, $isnumber, $isstring, $ok, $value } from "./core";
import { $datecompare, $numcompare, DateCompareable } from "./compare";
import { Comparison, isodate, Nullable, Same, uint } from "./types";
import { TSClone, TSLeafInspect, TSObject } from "./tsobject";
import { LocaleInfo } from "./tsdefaults";
import { TSError } from "./tserrors";
import { $freeze } from "./object";

const customInspectSymbol = Symbol.for('nodejs.util.inspect.custom') ;

// these constants are declared before the TSDate class: its static dates (TSDate.pastDate...) use them
export const TSMinute	= 60 ;
export const TSHour 	= 3600 ;
export const TSDay 	    = 86400 ;
export const TSWeek 	= 604800 ;

export class TSDate implements TSObject, TSLeafInspect, TSClone<TSDate> {
	private readonly _timestamp: number ;
    public static readonly FUTURE = 'future' ;
    public static readonly PAST = 'past' ;
    public static readonly ZULU = 'zulu' ;
    public static readonly EPOCH = 'epoch' ;

    // TSDate instances are immutable: the first and last dates and the epoch are shared instances
    // (TSDate.past(), TSDate.future() and TSDate.epoch() used to create a new date at each call)
    private static readonly __past   = _sharedDate(TSDate.prototype, TSMinTimeStamp) ;
    private static readonly __future = _sharedDate(TSDate.prototype, TSMaxTimeStamp) ;
    private static readonly __epoch  = _sharedDate(TSDate.prototype, -TSSecsFrom19700101To20010101) ;

    public static get pastDate()   : TSDate { return TSDate.__past ; }
    public static get futureDate() : TSDate { return TSDate.__future ; }
    public static get epochDate()  : TSDate { return TSDate.__epoch ; }
	// =================== constructors ==========================
    /**
     *  WARNING : TSDate string intializer takes ISO 8601 representation
     *            without any timezone OR the GMT timezone represented
     *            as a final :
     *              - z or Z
     *              - +00 or +0000 or +00:00
     * 
     *           Caution in using GMT time zone as a local time. You cannot
     *           do that in instancing a TSDate with a Date. In that case, 
     *           the local time is used. By exception, if you want to instanciate
     *           a TSDate from a Date and get its GMT representation, you can use
     *           
     *              myNewDate = TSDate.fromZulu(myJavascriptDate) ;
     * 
     *          For the same reason, new TSDate() creates a date at the current local
     *          date and time. If you want to do the same at the GMT time zone, you can
     *          use TSDate.zulu()
     *
     *  new TSDate(year, month, day[, hours[, minutes[, seconds]]]) takes 3 to 6 arguments: a missing, null or
     *  undefined time component is 0. It throws a TSError for a wrong number of arguments (checked first), for
     *  invalid components (a year out of [TSMinYear, TSMaxYear], a wrong day, a wrong or fractional time) and for
     *  a bad unique argument (an invalid Date included).
     */
    constructor(year: number, month: number, day: number, hours?: Nullable<number>, minutes?: Nullable<number>, seconds?: Nullable<number>); // a missing, null or undefined time component is 0
    constructor(interval: number);
    constructor(date: Date);
    constructor(date: TSDate);
    constructor(stringDate: string); // format ISO-8601 without any TZ or only GMT (Zulu time)
    constructor(nullDate: null);
    constructor();
    constructor() {
        const n = arguments.length;
        if (n >= 2) { this._timestamp = _timestampFromComponents(Array.from(arguments)) ; } // the number of arguments is checked there
        else { this._timestamp = _timestampFromValue(arguments[0]) ; } // n === 1 || n === 0 (undefined argument)
    }

    /** @deprecated use TSDate.pastDate */
    public static past()   : TSDate { return TSDate.__past ; }
    /** @deprecated use TSDate.futureDate */
    public static future() : TSDate { return TSDate.__future ; }
    /** @deprecated use TSDate.epochDate */
    public static epoch()  : TSDate { return TSDate.__epoch ; }

    public static zulu()   : TSDate { return new TSDate(TSDate.ZULU) ; }

    // exactly TSDate.from(value) !== null, without creating any date (a string is parsed once)
    public static isDateSource(value:any):boolean {
        if (value instanceof TSDate || $isnumber(value) || value === Number.POSITIVE_INFINITY || value === Number.NEGATIVE_INFINITY) { return true ; }
        if (value instanceof Date) { return !Number.isNaN(value.getTime()) ; }
        return typeof value === 'string' && (value === TSDate.FUTURE || value === TSDate.PAST || $ok($parsedatetime(value, TSDateForm.ISO8601))) ;
    }

    // this specific method takes a Date representation 
    // in Zulu timezone. Like a timestamp, a Date out of the TSDate bounds gives TSDate.pastDate or TSDate.futureDate
    public static fromZulu(s:Nullable<Date>) : TSDate | null {
        if (!(s instanceof Date) || Number.isNaN(s.getTime())) { return null ; } // a non Date (from JavaScript) used to throw
        return this.__fromTimestamp($timestamp(s.getUTCFullYear(), s.getUTCMonth()+1, s.getUTCDate(), s.getUTCHours(), s.getUTCMinutes(), s.getUTCSeconds())) ;
    }

    // like a timestamp, ±Infinity gives TSDate.futureDate or TSDate.pastDate ; NaN gives null
    public static fromEpoch(t:Nullable<number>) : TSDate | null {
        if (t === Number.POSITIVE_INFINITY || t === Number.NEGATIVE_INFINITY) { return this.__fromTimestamp(t) ; }
        return $isnumber(t) ? this.__fromTimestamp(Math.trunc(t!) - TSSecsFrom19700101To20010101) : null ;
    }

    public static from(date:Nullable<number|string|Date|TSDate>) : TSDate | null {
        if (!$ok(date)) { return null ; }
        if (date instanceof TSDate) { return date ; }
        if (date === TSDate.FUTURE) { return TSDate.__future ; }
        if (date === TSDate.PAST) { return TSDate.__past ; }
        if (date === Number.POSITIVE_INFINITY || date === Number.NEGATIVE_INFINITY || $isnumber(date)) { return this.__fromTimestamp(date as number) ; }
        if (date instanceof Date) { return this.fromDate(date) ; }
        return this.fromIsoString(date) ;
    }

    // ±Infinity gives TSDate.futureDate or TSDate.pastDate ; NaN gives null
    public static fromTimeStamp(t:Nullable<number>) : TSDate | null {
        if (t === Number.POSITIVE_INFINITY || t === Number.NEGATIVE_INFINITY) { return this.__fromTimestamp(t) ; }
        return $isnumber(t) ? this.__fromTimestamp($insettimestamp(t)) : null ;
    }
    
    // an invalid Date (eg. new Date(NaN)) gives null
    public static fromDate(d:Nullable<Date>) : TSDate | null
    { return d instanceof Date && !Number.isNaN(d.getTime()) ? new TSDate(d) : null ; }
    
    // usage TSDate.fromComponents(myComponents)
	// a missing (null or undefined) hour, minute or second is 0.
	// components with a year out of [TSMinYear, TSMaxYear] are invalid and give null
	public static fromComponents(comp:Nullable<TSDateCompLike>) : TSDate | null {
		const c = __validComponents(comp) ;
		if (!$ok(c)) { return null ; }
		
		// the components are validated above: we use their unchecked timestamp
		return this.__fromTimestamp(__timestamp(c.year, c.month, c.day, c.hour, c.minute, c.second)) ;
	}

    public static fromIsoString(s:Nullable<string>) : TSDate | null {
        if (!$ok(s)) { return null ; }
        return this.fromComponents($parsedatetime(s, TSDateForm.ISO8601)) ;
    }

	// usage TSDate.fromString(aString[, parsing form])
	public static fromString(s:Nullable<string>, form:TSDateForm=TSDateForm.Standard) : TSDate | null {
		return this.fromComponents($parsedatetime(s, form)) ;
	} 

	// usage TSDate.fromDateString(aString[, parsing form]).
	// this function only parse day date string (no time should be included in the string)
	public static fromDateString(s:Nullable<string>, form:TSDateForm=TSDateForm.Standard) : TSDate | null {
		return this.fromComponents($parsedate(s, form)) ;
	} 

    private static __fromTimestamp(t: number, reference?:TSDate): TSDate {
        if (t === Number.NEGATIVE_INFINITY || t <= TSMinTimeStamp) { return TSDate.__past ; }
        if (t === Number.POSITIVE_INFINITY || t >= TSMaxTimeStamp) { return TSDate.__future ; }
        if (t === -TSSecsFrom19700101To20010101) { return TSDate.__epoch ; }
        return $ok(reference) && t === reference.timestamp ? reference : new TSDate(t) ;
    }

	// ================= instance methods ========================
	public clone():this { return this ; } // no clone on immutable objects
    public toTSDate(): this { return this ; }

    public get timestamp():number { return this._timestamp ; }
    public valueOf():number { return this._timestamp ; }

    public [Symbol.toPrimitive](hint: "number" | "string" | "default") {
        return hint === 'string' ? this.toIsoString() : this._timestamp ;
    }

    public isLeap() : boolean { return __isleap(__components(this._timestamp).year); }
    public isFuture() : boolean { return this._timestamp >= TSMaxTimeStamp ; }
    public isPast() : boolean { return this._timestamp <= TSMinTimeStamp ; }
    public isFinite() : boolean { return !this.isPast() && !this.isFuture() ; }

	public dateWithoutTime() { return TSDate.__fromTimestamp($timestampWithoutTime(this._timestamp), this) ; }
    // returns time in seconds since d (d is the first argument of $timeBetweenDates(), see the rules there:
    // null or undefined is TSDate.pastDate, an invalid Date or a NaN number throws a TSError)
    public timeSinceDate(d:DateCompareable) : number { return __timeBetweenDates('TSDate.timeSinceDate', d, this) ; }

    public get year() : number   { return __components(this._timestamp).year ; }
    public get month() : number  { return __components(this._timestamp).month ; }
    public get day() : number    { return __components(this._timestamp).day; }
    public get hour() : number   { return __hourFromTimestamp(this._timestamp) ; }
    public get minute() : number { return __minuteFromTimestamp(this._timestamp) ; }
    public get second() : number { return __secondFromTimestamp(this._timestamp) ; }

    public week(offset?:Nullable<number>) : number { return __weekOfYear('TSDate.week', this._timestamp, offset) ; }
	public dayOfYear() : number { return __dayOfYear(this._timestamp) ; }
    public dayOfWeek(offset?:Nullable<number>) : number { return __dayOfWeek('TSDate.dayOfWeek', this._timestamp, offset) ; }
    
    public lastDayOfMonth() : number { 
        let c = __components(this._timestamp) ; 
        return __lastDayOfMonth(c.year, c.month); 
    }

	public dateByAdding(
        y?:Nullable<number>, mo?:Nullable<number>, d?:Nullable<number>, 
        h?:Nullable<number>, mn?:Nullable<number>, s?:Nullable<number>): TSDate 
    { return TSDate.__fromTimestamp(__addYmdHms('TSDate.dateByAdding', this._timestamp, y, mo, d, h, mn, s), this) ; }

    public dateByAddingYears(years?:Nullable<number>): TSDate
    { return TSDate.__fromTimestamp(__addYmdHms('TSDate.dateByAddingYears', this._timestamp, years, 0, 0, 0, 0, 0), this) ; }

    public dateByAddingMonths(months?:Nullable<number>): TSDate
    { return TSDate.__fromTimestamp(__addYmdHms('TSDate.dateByAddingMonths', this._timestamp, 0, months, 0, 0, 0, 0), this) ; }

    public dateByAddingWeeks(weeks?:Nullable<number>): TSDate 
    { return TSDate.__fromTimestamp(__addTime('TSDate.dateByAddingWeeks', 'weeks', this._timestamp, weeks, TSWeek), this) ; }

    public dateByAddingDays(days?:Nullable<number>): TSDate
    { return TSDate.__fromTimestamp(__addTime('TSDate.dateByAddingDays', 'days', this._timestamp, days, TSDay), this) ; }
    
    public dateByAddingHours(hours?:Nullable<number>): TSDate 
    { return TSDate.__fromTimestamp(__addTime('TSDate.dateByAddingHours', 'hours', this._timestamp, hours, TSHour), this) ; } 

    public dateByAddingMinutes(mn?:Nullable<number>): TSDate 
    { return TSDate.__fromTimestamp(__addTime('TSDate.dateByAddingMinutes', 'mn', this._timestamp, mn, TSMinute), this) ; }

    public dateByAddingSeconds(seconds?:Nullable<number>): TSDate  // same of dateByAddingTime() but some people asked for it
    { return TSDate.__fromTimestamp(__addTime('TSDate.dateByAddingSeconds', 'seconds', this._timestamp, seconds), this) ; }
    
    // the time is rounded to the nearest second, halves away from zero; an infinite time (or a result beyond
    // the bounds) gives TSDate.futureDate or TSDate.pastDate, NaN (or a non number) throws
    public dateByAddingTime(time?:Nullable<number>) : TSDate  // same of dateByAddingTime() but some people asked for it
    { return TSDate.__fromTimestamp(__addTime('TSDate.dateByAddingTime', 'time', this._timestamp, time), this) ; }
    
	public firstDateOfYear():TSDate 
    { return TSDate.__fromTimestamp(__timestamp(__components(this._timestamp).year,1, 1, 0, 0, 0), this) ; }
    
    public lastDateOfYear():TSDate 
    { return TSDate.__fromTimestamp(__timestamp(__components(this._timestamp).year,12, 31, 0, 0, 0), this) ; }

    public firstDateOfMonth(): TSDate { 
        let c = __components(this._timestamp) ; 
        return TSDate.__fromTimestamp(__timestamp(c.year, c.month, 1, 0, 0, 0), this) ; 
    }
    
    public lastDateOfMonth() : TSDate  { 
        let c = __components(this._timestamp) ; 
        return TSDate.__fromTimestamp(__timestamp(c.year, c.month, __lastDayOfMonth(c.year, c.month), 0, 0, 0), this) ;
    }

	public firstDateOfWeek(offset?:Nullable<number>) : TSDate { 
		const ts = __timestampWithoutTime(this._timestamp) ;
		const dayOfWeek = __dayOfWeek('TSDate.firstDateOfWeek', ts, offset) ;
		return TSDate.__fromTimestamp(ts-dayOfWeek*TSDay, this) ;
	} ;

	// the number of days between the days (without time) of aDate and of this date. aDate follows the rules of
	// timeSinceDate(): null or undefined is TSDate.pastDate, an invalid Date or a NaN number throws a TSError
	public daysSinceDate(aDate:DateCompareable) : number {
		const a = _acceptableDateParameter('TSDate.daysSinceDate', aDate) ;
		const ts = a instanceof TSDate ? a.timestamp : new TSDate(a as any).timestamp ;
		return Math.trunc((__timestampWithoutTime(this._timestamp) - __timestampWithoutTime(ts)) / TSDay) ;
	}

	public toNumber() : number { return this._timestamp ; }
    public toEpoch() : number { return this._timestamp + TSSecsFrom19700101To20010101 ; }
    public toComponents() : TSDateComp { return __components(this._timestamp) as TSDateComp ; }

    /** @deprecated use toEpoch() instead */
    public toEpochTimestamp():number { return this.toEpoch() ; }

    public toDate() : Date { return $components2date(__components(this._timestamp) as TSDateComp) ; }
    public toUTCDate() : Date { return $components2date(__components(this._timestamp) as TSDateComp, undefined, true) ; }
    
	public toIsoString(format:IsoDateFormat=TSDateForm.ISO8601) : isodate { 
        return <isodate>__components2string(__components(this._timestamp) as TSDateComp, __isoform(format)) ; // a TSDate always has valid components ; a null or non ISO 8601 form is ISO8601
    }
	
    public toISOString() : string {
        return $components2StringWithOffset(__components(this._timestamp) as TSDateComp, { forceZ:true, milliseconds:0 as uint }) ; 
    }
    
    // ============ TSObject conformance =============== 
    public compare(other:any) : Comparison {
        if (this === other) { return Same ; }
        if (other instanceof TSDate) { return $numcompare(this._timestamp, other.timestamp) ; }
        if (other instanceof Date) { return $datecompare(this, other) ; }
        return undefined ;
    }
    
    public isEqual(other:any) : boolean {
        if (this === other) { return true ; }
        if (other instanceof TSDate) { return this._timestamp === other.timestamp ; }
        if (other instanceof Date) { return $datecompare(other, this) === Same ; }
        return false ;
    }
	
    public toString(format?:Nullable<TSDateForm|string>, locale?:Nullable<LocaleInfo>) : string {
        if (!$ok(format) && !$ok(locale)) { return this.toIsoString() ;}
        return this._toString(false, format, locale) ;
    }

    public toLocaleString(format?:Nullable<TSDateForm|string>,locale?:Nullable<LocaleInfo>) : string {
        return this._toString(true, format, locale) ;
    }

    /**
     * The date written in the time zone `timezone` (an IANA name like 'Europe/Paris'). If this time
     * zone cannot be honoured (an unknown name, or an engine without Intl time zones, eg. QuickJS),
     * the date is written in UTC (see $timezoneOffsetWithComponents()).
     */
    public toTimezoneString(timezone:string, format?:Nullable<TSDateForm|string>, locale?:Nullable<LocaleInfo>):string {
        return this._toString(timezone, format, locale) ;
    }

    public toJSON(): string { return this.toIsoString() ; }
	public toArray():TSDate[] { return [this] ; }

    // ============ TSLeafInspect conformance =============== 
    public leafInspect(): string { return this.toISOString() ; }
    
    // @ts-ignore
    [customInspectSymbol](depth:number, inspectOptions:any, inspect:any) {
        return this.leafInspect()
    }
    
	// ============ Private methods =============== 
    private _toString(localTimeOrTZ:boolean|string, format?:Nullable<TSDateForm|string>, locale?:Nullable<LocaleInfo>   ) : string {
        let offset = 0 ; 
        if (typeof localTimeOrTZ == 'string') {
            offset = ($timezoneOffsetWithComponents($ftrim(localTimeOrTZ), $components(this._timestamp)) ?? 0) * TSMinute ; // UTC if the time zone cannot be honoured
        }
        else { 
            // here we use the local time zone offset
            offset = !localTimeOrTZ ? 0 : -(this.toUTCDate()).getTimezoneOffset() * TSMinute ; // the offset at this very instant 
        }

        if (!$ok(format) && $ok(locale)) { format = '' ; } // no format with a locale: the locale's default format
        if ($isstring(format)) {
            return $value($components2stringformat($components(this._timestamp+offset), format, locale), '') ;
        }
        if (!$ok(format)) { format = TSDateForm.Standard ; }
        return $components2string($components(this._timestamp + offset), format) ; 
    }
}

/***************************************************************************************************************
 * PUBLIC FUNCTIONS AND CONSTANTS
 ***************************************************************************************************************/


// the proleptic Gregorian calendar (ISO 8601), the one of the timestamps. Years 4, 400, 800 and 1200 used
// not to be leap years (as if the calendar changed in year 8 and in 1600): their 29th of February had a
// timestamp, but could not be created
export function $isleap(y: number) : boolean 
{ return $isint(y) &&__isleap(y) ; }

export function $dayisvalid(year: number, month: number, day: number) : boolean 
{ return __dayisvalid(year, month, day) && year >= TSMinYear && year <= TSMaxYear ; }

export function $timeisvalid(hour: number, minute: number, second: number) : boolean
{ return __timeisvalid(hour, minute, second) ; }

/**
 * The timestamp of a valid day and a valid time (a TSError is thrown otherwise). On purpose, the year is NOT
 * checked against [TSMinYear, TSMaxYear]: $timestamp() is also used to compute (and then clamp) the timestamps
 * of JS Dates out of these bounds, whereas components out of these years are invalid ($componentsarevalid())
 */
export function $timestamp(year: number, month: number, day: number, hours?:Nullable<number>, minutes?:Nullable<number>, seconds?:Nullable<number>) : number {
    hours = $value(hours,0) ;
    minutes = $value(minutes,0) ;
    seconds = $value(seconds,0) ;
    if (!__dayisvalid(year, month, day)) { 
        TSError.throw(`$timestamp(): wrong day definition arguments`, { arguments:Array.from(arguments) }) ;
     }
    if (!$timeisvalid(hours, minutes, seconds)) { 
        TSError.throw(`$timestamp(): wrong time arguments`, { arguments:Array.from(arguments) }) ;
    }
    return __timestamp(year, month, day, hours, minutes, seconds) ;
}


export function $secondFromTimestamp(ts: number) : uint { return <uint>__secondFromTimestamp($insettimestamp(ts)) ; }
export function $minuteFromTimestamp(ts: number) : uint { return <uint>__minuteFromTimestamp($insettimestamp(ts)) ; }
export function $hourFromTimestamp(ts: number) : uint { return <uint>__hourFromTimestamp($insettimestamp(ts)) ; }
export function $timestampWithoutTime(ts:number) : number { return __timestampWithoutTime($toint(ts)) ; }

export function $dayOfYear(timestamp:number) : number {
    timestamp = __insetTimestamp(__dateParam('$dayOfYear', 'timestamp', timestamp)) ;
    return __dayOfYear(timestamp) ;
}

// the offset may be any integer (a negative one is normalized like a positive one)
export function $dayOfWeekFromTimestamp(timestamp: number, offset?:Nullable<number>) {
    timestamp = __insetTimestamp(__dateParam('$dayOfWeekFromTimestamp', 'timestamp', timestamp)) ;
    return __dayOfWeek('$dayOfWeekFromTimestamp', timestamp, offset)
}

export function $weekOfYear(timestamp:number, offset?:Nullable<number>) : number {
    timestamp = __insetTimestamp(__dateParam('$weekOfYear', 'timestamp', timestamp)) ;
    return __weekOfYear('$weekOfYear', timestamp, offset) ;
}

export function $insettimestamp(ts:number) { return __insetTimestamp($toint(ts)) ; }

/***************************************************************************************************************
 * PRIVATE FUNCTIONS AND CONSTANTS
 ***************************************************************************************************************/


// (year, month, day[, hours[, minutes[, seconds]]]) TSDate constructor arguments
function _timestampFromComponents(args:any[]):number {
    const n = args.length ;
    // the number of arguments is checked first
    if (n < 3 || n > 6) { 
        TSError.throw(`TSDate.constructor(): Wrong number (${n}) of arguments`, { arguments:args }) ; 
    }
    // a year out of [TSMinYear, TSMaxYear] (eg. year 0) is invalid: no date can be defined by such components
    if (!$dayisvalid(args[0], args[1], args[2])) { 
        TSError.throw(`TSDate.constructor(): Bad year, month or day argument`, { arguments:args }) ; 
    }
    // a missing, null or undefined time component is 0
    const h = $value(args[3], 0), mn = $value(args[4], 0), s = $value(args[5], 0) ;
    if (!$timeisvalid(h, mn, s)) { 
        TSError.throw(`TSDate.constructor(): Bad hours, minutes or day seconds`, { arguments:args }) ; 
    }
    return __timestamp(args[0], args[1], args[2], h, mn, s) ; // validated above
}

// the unique (or absent) TSDate constructor argument
function _timestampFromValue(t:any):number {
    if (t === Number.POSITIVE_INFINITY) { return TSMaxTimeStamp ; }
    if (t === Number.NEGATIVE_INFINITY) { return TSMinTimeStamp ; }
    if ($isnumber(t)) { return $insettimestamp(t) ; } // we trash the seconds here by making ts an integer
    if (t instanceof TSDate) { return t.timestamp ; }

    let comps:TSDateComp|null = null ;
    if ($isstring(t)) {
        switch (t) {
            case TSDate.ZULU:   return Math.trunc(Date.now()/1000) - TSSecsFrom19700101To20010101 ;
            case TSDate.FUTURE: return TSMaxTimeStamp ;
            case TSDate.PAST:   return TSMinTimeStamp ;
            case TSDate.EPOCH:  return - TSSecsFrom19700101To20010101 ;
            default:            comps = $isostring2components(t) ; 
        }
    }
    else if (!$ok(t) || (t instanceof Date && !Number.isNaN(t.getTime()))) { comps = $components(t) ; } // an invalid Date is a bad argument

    if (!$ok(comps)) { 
        TSError.throw('TSDate.constructor(): bad unique argument', { argument:t }) ; // no interpolation: a Symbol cannot be converted
    }
    // a Date is a timestamp: out of the TSDate bounds, it gives TSDate.pastDate or TSDate.futureDate. A string out of
    // these bounds already gave null components ($components2timestamp() refuses the years out of these bounds)
    const c = comps as TSDateComp ;
    return __insetTimestamp($timestamp(c.year, c.month, c.day, c.hour, c.minute, c.second)) ;
}

/** @internal — the implementation of $timeBetweenDates() (exported by date.ts), also used by the timeSinceDate()
 *  methods of TSDate and Date: it lives here, so that TSDate needs no import of date.ts (no new circular import).
 *  Returns the time in seconds from pa to pb. The differences are computed here, never with timeSinceDate() */
export function __timeBetweenDates(fn:string, pa:DateCompareable, pb:DateCompareable) : number
{
    // fast paths: two TSDates, or two valid Dates
    if (pa instanceof TSDate && pb instanceof TSDate) { return pb.timestamp - pa.timestamp ; }
    if (pa instanceof Date && pb instanceof Date) {
        const ta = pa.getTime(), tb = pb.getTime() ;
        if (!Number.isNaN(ta) && !Number.isNaN(tb)) { return (tb - ta)/1000 ; } // otherwise, the TSError below
    }

    let a = _acceptableDateParameter(fn, pa) ;
    let b = _acceptableDateParameter(fn, pb, true) ;

    // a number is always a TSDate timestamp: truncated and clamped like in the TSDate constructor
    if (typeof a === 'number' && typeof b === 'number') { return __insetTimestamp(b) - __insetTimestamp(a) ; }
    if (a instanceof Date && b instanceof Date) { return (b.getTime() - a.getTime())/1000 ; }

    if (!(a instanceof TSDate)) { a = new TSDate(a as any) ;}
    if (!(b instanceof TSDate)) { b = new TSDate(b as any) ;}

    return b.timestamp - a.timestamp ;
}

/** @internal — true for an invalid Date (eg. new Date(NaN)), also used by date.ts */
export function __isInvalidDate(d:any):boolean { return d instanceof Date && Number.isNaN(d.getTime()) ; }

function _acceptableDateParameter(fn:string, a:DateCompareable, future:boolean = false):TSDate|Date|number {
    if (!$ok(a)) { return !future ? TSDate.pastDate : TSDate.futureDate ; }
    if (a === Number.POSITIVE_INFINITY) { return TSDate.futureDate ; }
    if (a === Number.NEGATIVE_INFINITY) { return TSDate.pastDate ; }
    if (__isInvalidDate(a)) { TSError.throw(`${fn}(): cannot handle invalid Date as date parameter`) ; }
    if (a instanceof Date || a instanceof TSDate) { return a ; }
    switch (typeof a) {
        case 'number': 
            if (Number.isNaN(a)) { TSError.throw(`${fn}(): cannot handle NaN as numbers`) ; }
            return a ;
        case 'string': 
            return new TSDate(a) ;
        default:
            TSError.throw(`${fn}(): cannot handle value of type ${typeof a} as date parameter`) ;
    }
}

// a shared (and frozen) TSDate, made without the constructor: the static dates of TSDate are created when the
// class is defined, so they must not depend on the imported functions which the constructor uses (these
// modules may not be loaded yet, because of the circular imports). The prototype is given by the class body:
// the TSDate binding of the module is not initialized yet when the static fields are
function _sharedDate(prototype:object, timestamp:number):TSDate {
    const ret = Object.create(prototype) ;
    ret._timestamp = timestamp ;
    return $freeze(ret) as TSDate ;
}
