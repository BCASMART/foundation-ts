import { Ascending, Comparison, Descending, Nullable, Same } from "./types";

// core imports
import { $count, $isint, $isnumber, $ok } from "./core";
import { TSMaxTimeStamp, TSMinTimeStamp } from "./datecore";
import { TSError } from "./tserrors";

// other foundation imports
import { $jsonobj } from "./commons";
import { Interval, TSBadRange, TSRange } from "./tsrange" ;
import { TSDate } from "./tsdate";
import { TSCouple, TSCoupleConstructor } from "./tscouple";

/************************************************
 *  Like TSRange, intervals are half-open: [start, end[ 
 *  (the start is included, the end is excluded) and a
 *  null bound means infinite: [start, +inf[, ]-inf, end[
 *  To include an end date, add one second to it.
 *
 *  WARNING: range conformance methods and containing 
 *  and intersectionning methods compare the dates with
 *  their timestamps, so at the second
 *
 *  The bounds are stored as given: TSDate.pastDate and
 *  TSDate.futureDate are (finite) dates, only null is an
 *  infinite bound. But the comparisons (isEqual(),
 *  compare(), thus $equal() and $compare()) compare the
 *  timestamps of start and end, a null start being
 *  TSDate.pastDate and a null end TSDate.futureDate:
 *  (null, d) is equal to (TSDate.pastDate, d) and
 *  (d, null) to (d, TSDate.futureDate). For compare(),
 *  a start at TSDate.pastDate and an end at
 *  TSDate.futureDate are infinite bounds, like null.
 *  hasSameRange() compares the ranges: an interval with
 *  a null bound has no range (unlike an extreme date)
 ************************************************/
/**
 * A bound of an interval: a TSDate, a Date (converted in a TSDate) or null (or undefined) for an infinite bound
 */
export type TSIntervalBound = Nullable<TSDate|Date> ;

export class TSInterval extends TSCouple<Nullable<TSDate>, Nullable<TSDate>> implements Interval
{
    // like TSRange.make() and TSRange.fromArray(), null is returned for invalid parameters (see $isintervalparams()):
    // a bound which is not a TSDate, a valid Date or null, or an end date anterior to the start date (it used to throw)
    public static make(a:TSIntervalBound, b:TSIntervalBound):TSInterval | null
    { return $isintervalparams(a, b) ? new TSInterval(a, b) : null ; }

    public static fromArray(a:Nullable<TSIntervalBound[]>):TSInterval | null
    { return $count(a) === 2 ? TSInterval.make(a![0], a![1]) : null ; }

    // like TSRange, an interval with an end date anterior to its start date cannot be created. A Date bound is
    // converted in a TSDate (it used to be kept as a Date), any other value than a TSDate, a valid Date or null throws.
    // The other bounds are kept as given (TSDate.pastDate and TSDate.futureDate are not changed in null)
    public constructor(first:TSIntervalBound, second:TSIntervalBound) {
        const [a, okA] = _intervalBound(first) ;
        const [b, okB] = _intervalBound(second) ;
        if (!okA || !okB) {
            TSError.throw('TSInterval.constructor(): bad bound (a TSDate, a valid Date or null is expected)', { first:first, second:second }) ;
        }
        super(a, b) ;
        if (!this.isValid) {
            TSError.throw('TSInterval.constructor(): second provided date is anterior to the first one', { first:first, second:second }) ;
        }
    }

    get start():TSDate { return $ok(this.first) ? this.first! : TSDate.pastDate ; }
	get end():TSDate { return $ok(this.second) ? this.second! : TSDate.futureDate ; }

    // first and second can be changed: the clone of an interval made invalid is not checked (it used to throw)
	public override clone():TSInterval { 
        const ret = new TSInterval(null, null) ;
        ret.first = this.first ;
        ret.second = this.second ;
        return ret ;
    }

    get hasSignificantRange():boolean {
		if ($ok(this.first) && $ok(this.second)) {
            const s = this.start.timestamp ;
            const e = this.end.timestamp ;
            return $isint(s) && $isint(e) && s < e ;
        }
        return false ;
	}
    
    // an interval is valid if it is not inverted ([start, end[ with start <= end), whatever its infinite bounds are
    // (it used to be invalid without a start date). first and second can be changed, so it is checked here too
    // an invalid interval contains nothing, intersects nothing and is continuous with nothing
    public get isValid():boolean {
        return !$ok(this.first) || !$ok(this.second) || this.first!.timestamp <= this.second!.timestamp ;
    }
	public get isEmpty():boolean { return $ok(this.first) && $ok(this.second) && this.start.timestamp === this.end.timestamp ; }

	get range():TSRange { return this.hasSignificantRange ? new TSRange(this.start, this.end) : TSBadRange() ; }

    public daysInterval():TSInterval {
        if ($ok(this.first)) {
            if ($ok(this.second)) {
                let s = this.start.dateWithoutTime() ;
                if (this.isEmpty) { return new TSInterval(s, s) ; }
                let e = this.end.dateWithoutTime() ;
                if (s.isEqual(e)) { e = e.dateByAdding(0,0,1) ; }
                return new TSInterval(s, e) ;                
            }
            return new TSInterval(this.start.dateWithoutTime(), null) ;
        }
        return $ok(this.second) ? new TSInterval(null, this.end.dateWithoutTime()) : new TSInterval(null, null) ; 

    }

    public hasSameRange(other:Nullable<TSInterval>):boolean {
        return this.hasSignificantRange && $ok(other) && other.hasSignificantRange && this.range.isEqual(other.range) ;
        // intervals with a null bound never have the same range (nor null or undefined), even if they are equal
        // to an interval with extreme dates (which has a range)
    }
	
    // like TSRange.containsLocation(), false for null, undefined or a value without a numeric timestamp
    public containsDate(aDate:TSIntervalBound):boolean {
        if (!this.isValid || this.isEmpty) { return false ; } // an empty interval contains nothing, like an empty TSRange

        const d = aDate instanceof Date ? TSDate.fromDate(aDate) : aDate ;
        const loc = d?.timestamp ;
        if (!$isnumber(loc)) { return false ; }

        if (this.hasSignificantRange) { return this.range.containsLocation(loc) ; }
        else if ($ok(this.first)) { return loc >= this.start.timestamp ; }
        else if ($ok(this.second)) { return loc < this.end.timestamp ; }
        
        return true ; // a both way infinite interval always contains any date
    }

    public intersects(other:Nullable<TSInterval>):boolean {
        if (!$ok(other) || !this.isValid || !other.isValid || this.isEmpty || other.isEmpty) { return false ; } // like TSRange (null too)
        else if (this.hasSignificantRange) {
            if (other.hasSignificantRange) { return this.range.intersects(other.range) ; }
            else if ($ok(other.first)) { return other.start.timestamp < this.end.timestamp  ; }
            else if ($ok(other.second)) { return other.end.timestamp > this.start.timestamp ; }
            return true ; // intersection with a both way infinite interval is always true
        }
        else if (other.hasSignificantRange) {
            return other.intersects(this) ;
        }
        else if ($ok(this.first)) {
            return $ok(other.second) ? other.end.timestamp > this.start.timestamp : true ;
        }
        else if ($ok(this.second)) {
            return $ok(other.first) ? this.end.timestamp > other.start.timestamp : true ;
        }
        return true ; // intersection with a both way infinite interval is always true
    }
    
    public contains(other:Nullable<TSInterval>):boolean {
        if (!$ok(other) || !this.isValid || !other.isValid || this.isEmpty) { return false ; } // an empty interval contains nothing, nor null
        // like TSRange, an empty interval is contained if its date is (it used to be never contained)
        if (other.isEmpty) { return this.containsDate(other.start) ; }
        if (this.hasSignificantRange) {
            return other.hasSignificantRange && this.range.contains(other.range) ;
        }
        else if ($ok(this.first)) {
            return $ok(other.first) && this.start.timestamp <= other.start.timestamp ;
        }
        else if ($ok(this.second)) {
            return $ok(other.second) && other.end.timestamp <= this.end.timestamp ;
        }
        return true ; // a both ways infinite interval always contains any intervals
    }

    public containedIn(other:Nullable<TSInterval>):boolean { return $ok(other) && other.contains(this) ; }

    // like TSRange.continuousWith(): the intervals intersect or touch, or one of them is an empty interval
    // (a date) inside the other one, ie. their intersection exists
    // (an empty interval strictly inside the other one used to be not continuous with it). False for null, like TSRange
    public continuousWith(other:Nullable<TSInterval>) : boolean {
		return $ok(other) && this.intersectionInterval(other) !== null ;
	}

    // smallest interval containing both intervals, even if they are disjoint (like TSRange.unionRange()).
    // A bound is infinite (null) if one of the two bounds is infinite, else it's the earliest start
    // and the latest end. Empty intervals take part with their date ([b,b] U [c,d[ = [b,d[ for b < c).
    // Difference with TSRange.unionRange(): returns null (instead of a bad range) if one of the intervals
    // is not valid. Like TSRange, the union of two empty intervals keeps their dates (an empty interval
    // at that date if they are equal, [b,c[ if they are not).
    // A new TSInterval is returned, made with the (immutable) TSDate instances of this and other.
    // Like TSRange, a null (or undefined) other gives a copy of this (null if this is not valid)
    public unionInterval(other:Nullable<TSInterval>):TSInterval|null {
        if (!$ok(other)) { return this._validCopy() ; }
        if (!this.isValid || !other.isValid) { return null ; }
        return new TSInterval(TSInterval._unionBound(this.first, other.first, false), TSInterval._unionBound(this.second, other.second, true)) ;
    }

    // intersection of both intervals: the latest start and the earliest end, a bound being infinite (null)
    // only if both bounds are infinite. Like TSRange.intersectionRange(), the result is an EMPTY interval
    // when the intervals only touch ([a,b[ ∩ [b,c[ = [b,b]) or when one of them is an empty interval whose
    // date is in the other one or at its excluded end ([b,b] ∩ [a,b[ = [b,b]).
    // Returns null when TSRange.intersectionRange() returns a bad range: if one of the intervals is not
    // valid or if they are disjoint.
    // A new TSInterval is returned, made with the (immutable) TSDate instances of this and other.
    // Like TSRange, a null (or undefined) other gives a copy of this (null if this is not valid)
    public intersectionInterval(other:Nullable<TSInterval>):TSInterval|null {
        if (!$ok(other)) { return this._validCopy() ; }
        if (!this.isValid || !other.isValid) { return null ; }
        const start = TSInterval._intersectionBound(this.first, other.first, true) ;
        const end = TSInterval._intersectionBound(this.second, other.second, false) ;
        if ($ok(start) && $ok(end) && end!.timestamp < start!.timestamp) { return null ; } // disjoint intervals
        return new TSInterval(start, end) ;
    }

    private _validCopy():TSInterval|null { return this.isValid ? this.clone() : null ; } // same first and second

    // union bound: infinite (null) if one of the bounds is infinite, else the latest (or the earliest) one
    private static _unionBound(a:Nullable<TSDate>, b:Nullable<TSDate>, latest:boolean):TSDate|null {
        return $ok(a) && $ok(b) ? TSInterval._extremeDate(a!, b!, latest) : null ;
    }

    // intersection bound: infinite (null) only if both bounds are infinite, else the latest (or the earliest) finite one
    private static _intersectionBound(a:Nullable<TSDate>, b:Nullable<TSDate>, latest:boolean):TSDate|null {
        if (!$ok(a)) { return $ok(b) ? b! : null ; }
        return $ok(b) ? TSInterval._extremeDate(a!, b!, latest) : a! ;
    }

    private static _extremeDate(a:TSDate, b:TSDate, latest:boolean):TSDate {
        const bIsExtreme = latest ? b.timestamp > a.timestamp : b.timestamp < a.timestamp ;
        return bIsExtreme ? b : a ;
    }

    public override compare(other:any) : Comparison {
        if (this.isEqual(other)) { return Same ; }
        return other instanceof TSInterval ? this._compareInterval(other) : undefined ;
    }

    // an interval is before (or after) the other one if it ends before (or at) the start of the other one,
    // both bounds being finite: a null bound, a start at TSDate.pastDate and an end at TSDate.futureDate are infinite
    private _compareInterval(other:TSInterval) : Comparison {
        if (TSInterval._precedes(this, other)) { return Ascending ; }
        return TSInterval._precedes(other, this) ? Descending : undefined ;
    }

    private static _precedes(a:TSInterval, b:TSInterval):boolean {
        const end = a.end.timestamp, start = b.start.timestamp ;
        return end < TSMaxTimeStamp && start > TSMinTimeStamp && end <= start ;
    }

	// ============ TSObject conformance =============== 
	public override isEqual(other:any) : boolean
	{
        // a null start is TSDate.pastDate and a null end TSDate.futureDate (see the class comment)
        if (this === other) { return true ; }
        return (other instanceof TSInterval) && _sameBound(this.first, other.first, TSMinTimeStamp) && _sameBound(this.second, other.second, TSMaxTimeStamp) ;
    }
	public override toJSON():{start:Nullable<TSDate>, end:Nullable<TSDate>} { return {start:$jsonobj(this.first), end:$jsonobj(this.second)} ; }
	public override toArray():TSInterval[] { return [this] ; } // should we not return one or two dates here ?
}

export interface TSIntervalConstructor extends TSCoupleConstructor<Nullable<TSDate>, Nullable<TSDate>>
{
    new (first:Nullable<TSDate>, second:Nullable<TSDate>): TSInterval ;
}

/**
 * true if TSInterval.make(a, b) gives an interval: each bound is a TSDate, a valid Date or null (or undefined,
 * an infinite bound), and the end date is not anterior to the start date (an empty interval is valid)
 */
export function $isintervalparams(a:TSIntervalBound, b:TSIntervalBound):boolean {
    const [start, okA] = _intervalBound(a) ;
    const [end, okB] = _intervalBound(b) ;
    return okA && okB && (!$ok(start) || !$ok(end) || start!.timestamp <= end!.timestamp) ;
}

// same bound (a null bound being the timestamp infinite) for isEqual()
function _sameBound(a:Nullable<TSDate>, b:Nullable<TSDate>, infinite:number):boolean {
    return a === b || (a?.timestamp ?? infinite) === (b?.timestamp ?? infinite) ;
}

// the TSDate of a bound (null for an infinite bound) and whether the bound is valid
function _intervalBound(v:any):[TSDate|null, boolean] {
    if (v === null || v === undefined) { return [null, true] ; }
    if (v instanceof TSDate) { return [v, true] ; }
    const d = v instanceof Date ? TSDate.fromDate(v) : null ;
    return [d, $ok(d)] ;
}
