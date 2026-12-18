import { Comparison, Same } from "./types";

// core imports
import { __jsDateDescription, __jsDateTimestamp } from "./datecore";
import { $numcompare } from "./core";
import { $declareAccessor, $declareMethods } from "./object";

// other foundation imports
import { $datecompare, DateCompareable } from "./compare";
import { $components, TSDateComp } from "./tsdatecomp";
import { TSObject } from "./tsobject";
import { TSDate, __timeBetweenDates } from "./tsdate";

// returns time in seconds between two dates
// WARNING: time between system Date objects takes TZ and DST into account and, as it should, TSDate does not 
// throws a TSError if one of the dates is an invalid Date (eg. new Date(NaN)), like for a NaN number
export function $timeBetweenDates(pa:DateCompareable, pb:DateCompareable) : number
{ return __timeBetweenDates("$timeBetweenDates", pa, pb) ; } // implemented in tsdate.ts, also used by Date and TSDate timeSinceDate() methods

declare global {
    export interface Date extends TSObject {
        leafInspect:   (this:Date) => string ;

        // ============ TSDate compatibility =============== 
        timestamp:      number ;
        toComponents:  (this:Date) => TSDateComp ;
        toDate:        (this:Date) => Date ;
        toTSDate:      (this:Date) => TSDate|null ;

        // returns time in seconds since other, like $timeBetweenDates(other, this) (same argument rules: null or
        // undefined is TSDate.pastDate, an invalid Date - this one included - or a NaN number throws a TSError)
        // WARNING: time between system Date objects takes TZ and DST into account 
        timeSinceDate: (this:Date, other:DateCompareable) => number ;

        // ============ TSObject conformance signature modification =============== 
        toArray:       (this:Date) => Date[] ;
    }
}

// An invalid Date (eg. new Date(NaN)) never throws here: leafInspect() gives 'Invalid Date' (like String()
// and node's util.inspect(), where toISOString() throws) and its timestamp is NaN (like its getTime()).
// A valid Date out of the TSDate bounds has its timestamp clamped to [TSMinTimeStamp, TSMaxTimeStamp]
$declareMethods(Date, {
    leafInspect(this:Date):string { return __jsDateDescription(this) ; },
}) ;

$declareAccessor(Date, { element:'timestamp', configurable:true, getter:function(this:Date):any { 
    // not a Date (eg. Date.prototype itself): $components() throws its TSError, as it always did
    return this instanceof Date ? __jsDateTimestamp(this) : $components(this) ; 
}})

$declareMethods(Date, {
    isEqual(this:Date, other:any):boolean { 
        if (this === other) { return true ; }
        if (other instanceof Date) { return this.getTime() === other.getTime() ; }
        if (other instanceof TSDate) { return $datecompare(this, other) === Same ; }
        return false ;
    },

    compare(this:Date, other:any):Comparison {
        if (this === other) { return Same ; }
        if (other instanceof Date) { return $numcompare(this.getTime(), other.getTime()) ; }
        if (other instanceof TSDate) { return $datecompare(this, other) ; }
        return undefined ;
    },

    toArray(this:Date):Date[] { return [this] ; },
    timeSinceDate(this:Date, other:DateCompareable):number { return __timeBetweenDates("Date.timeSinceDate", other, this) ; },
    toComponents(this:Date) { return $components(this) ; },
    toDate(this:Date):Date { return this ; },
    toTSDate(this:Date):TSDate|null { return TSDate.fromDate(this) ; },
}) ;
