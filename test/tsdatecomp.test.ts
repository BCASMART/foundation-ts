import { TSMaxTimeStamp, TSMaxYear, TSMinTimeStamp, TSMinYear, __pad2, __pad3, __pad4, __pad6 } from "../src/datecore"
import { TSDate, TSDay, TSHour, TSMinute} from "../src/tsdate";
import { TSDateComp, TSDateCompLike, $components, $components2date, $components2string, $components2StringWithOffset, $components2stringformat, $components2timestamp, $componentsarevalid, $componentshavetime, $datetimeDescription, $duration, $duration2String, $durationcomponents, $durationDescription, $durationNumber2StringFormat, $isostring2components, $parsedate, $parsedatetime, $parsetime, $timecomponents, $timezoneOffsetWithComponents, TSDateForm, TSDurationComp } from "../src/tsdatecomp";
import { uint } from "../src/types";
import { TSTest } from '../src/tstester';
import { $timeBetweenDates } from "../src/date";
import { TSColor } from "../src/tscolor";
import { TSError } from "../src/tserrors";

export const dateCompGroups = [
    TSTest.group("Testing duration functions", async (group) => {

        const Z:TSDurationComp = $durationcomponents(0) ;
        const A:TSDurationComp = { days:3 as uint, hours:2 as uint, minutes:25 as uint, seconds: 10 as uint} ;
        
        group.unary('$components() function', async (t) => {
            const D = new TSDate(1945, 5, 8, 23, 1, 0) ; // armistice signature
            const comp = D.toComponents() ;
            const time = D.timestamp ;
            const past = TSDate.pastDate.toComponents() ;
            const future = TSDate.futureDate.toComponents() ;
            t.expect0($components(D)).is(comp) ;
            t.expect1($components(D.toDate())).is(comp) ;
            t.expect2(D.toDate().toComponents()).is(comp) ;
            t.expect3($components(time)).is(comp) ;
            t.expect4($components2timestamp(comp)).is(time) ;
            t.expect5($components(Number.NEGATIVE_INFINITY)).is(past) ;
            t.expect6($components(Number.MIN_SAFE_INTEGER)).is(past) ;
            t.expect7($components(Number.MAX_SAFE_INTEGER)).is(future) ;
            t.expect8($components(Number.MAX_VALUE)).is(future) ;
            t.expect9($components(Number.POSITIVE_INFINITY)).is(future) ;

            function _rt(nr:number, obj:any, inverse:boolean = false) {
                const e = t.expect(() => $components(obj), 'ERR'+nr) ;
                if (inverse) { e.notToThrow() ; } else { e.toThrow() ; }
            }
            _rt(0, {}) ;
            _rt(1, 'tryme') ;
            _rt(2, true) ;
            _rt(3, Symbol('localSymbol')) ;
            _rt(4, BigInt(0)) ;
            _rt(5, TSColor.rgb('red')) ;
            _rt(6, undefined, true) ;
            _rt(7, null, true)
            _rt(8, Number.NaN) ;
            // an invalid Date throws a TSError (it gave NaN fields before 1.8.14), like in $timecomponents()
            const ib = (e:any) => e instanceof TSError && e.message === '$components(): invalid Date argument' ;
            t.expectA(() => $components(new Date(Number.NaN))).toThrow(ib) ;
            t.expectB(() => new Date(Number.NaN).toComponents()).toThrow(ib) ;
        }) ;

        group.unary('$durationcomponents() function', async (t) => {
            t.expect0(Z).def() ;
            t.expect1(Z.days).is(0) ;
            t.expect2(Z.hours).is(0) ;
            t.expect3(Z.minutes).is(0) ;
            t.expect4(Z.seconds).is(0) ;
    
            const n = $duration(A) ;
            const N = $durationcomponents(n) ;
            t.expectA(N).def() ;
            t.expectB(N.days).is(3) ;
            t.expectC(N.hours).is(2) ;
            t.expectD(N.minutes).is(25) ;
            t.expectE(N.seconds).is(10) ;
        }) ;

        TSTest.group("$durationDescription() function", async (group) => {
            const D = new TSDate(1945, 5, 8, 23, 1, 0) ; // armistice signature
            const T = 5*TSDay+31*TSHour+59*TSMinute+1 ;
            const R = D.dateByAddingTime(T) ;
            group.unary('asserting base data is correct', async (t) => {
                t.expect1($timeBetweenDates(D, R)).is(T) ;
                t.expect2($timeBetweenDates(R, D)).is(-T) ;
            }) ;
            group.unary('asserting common errors', async(t) => {
                t.expect1($durationDescription(-T)).toBe('') ;
                t.expect2($durationDescription(0)).toBe('') ;
                t.expect3($durationDescription(Number.NaN)).toBe('') ;
                t.expect4($durationDescription(1.56)).toBe('') ;
                t.expect5($durationDescription(Number.POSITIVE_INFINITY)).toBe('') ;
                t.expect6($durationDescription(Number.NEGATIVE_INFINITY)).toBe('') ;
            }) ;
            group.unary('asserting representation is correct', async(t) => {
                t.expect0($durationDescription(T)).toBe('6 jours 7 heures 59 minutes 1 seconde') ;
                t.expect1(T.toDurationDescription()).toBe('6 jours 7 heures 59 minutes 1 seconde') ;
                t.expect2($durationDescription(T, { depth:'days' })).toBe('6 jours') ;
                t.expect2($durationDescription(T, { depth:'hours' })).toBe('6 jours 8 heures') ;
                t.expect3($durationDescription(T, { depth:'minutes' })).toBe('6 jours 7 heures 59 minutes') ;
                t.expect4($durationDescription(T+29, { depth:'minutes' })).toBe('6 jours 8 heures') ;
                t.expect5($durationDescription(T+89, { depth:'minutes' })).toBe('6 jours 8 heures 1 minute') ;
                t.expect6($durationDescription(T, { depth:'hours-cut' })).toBe('6 jours 7 heures') ;
                t.expect7($durationDescription(T, { depth:'hours', noDays:true })).toBe('152 heures') ;
                t.expect8($durationDescription(T, { depth:'hours-cut', noDays:true })).toBe('151 heures') ;
                t.expect9($durationDescription(T, { noDays:true } )).toBe('151 heures 59 minutes 1 seconde') ;
    
                t.expectA(T.toDurationDescription({ locale:"en" })).toBe('6 days 7 hours 59 minutes 1 second') ;
                t.expectB(T.toDurationDescription({ depth:'days', locale:"en" })).toBe('6 days') ;
                t.expectC(T.toDurationDescription({ depth:'hours', locale:"en" })).toBe('6 days 8 hours') ;
                t.expectD(T.toDurationDescription({ depth:'minutes', locale:"en" })).toBe('6 days 7 hours 59 minutes') ;
                
                t.expectZ(T.toDurationDescription({ locale:"el" })).toBe('6 ημέρες 7 ώρες 59 λεπτά 1 δευτερόλεπτο') ;
            }) ;
        }) ;
    
        const B:TSDurationComp = { days:0 as uint, hours:2 as uint, minutes:25 as uint, seconds: 10 as uint} ;
        const C:TSDurationComp = { days:3 as uint, hours:2 as uint, minutes:25 as uint, seconds: 0 as uint} ;
        const D:TSDurationComp = { days:0 as uint, hours:2 as uint, minutes:25 as uint, seconds: 0 as uint} ;
        const E:TSDurationComp = { days:0 as uint, hours:2 as uint, minutes:0 as uint, seconds: 0 as uint} ;
        const F:TSDurationComp = { days:3 as uint, hours:0 as uint, minutes:0 as uint, seconds: 0 as uint} ;
        const G:TSDurationComp = { days:0 as uint, hours:0 as uint, minutes:25 as uint, seconds: 0 as uint} ;
        const H:TSDurationComp = { days:0 as uint, hours:0 as uint, minutes:0 as uint, seconds: 10 as uint} ;
    
        group.unary('Duration standard format', async (t) => {
            t.expect0($duration2String(A)).is("3-02:25:10") ;
            t.expect1($duration2String(B)).is("02:25:10") ;
            t.expect2($duration2String(D)).is("02:25") ;
            t.expect3($duration2String(E)).is("02:00") ;
            t.expect4($duration2String(F)).is("3-00:00") ;
            t.expect5($duration2String(G)).is("00:25") ;
            t.expect6($duration2String(H)).is("00:00:10") ;
            t.expect7($duration2String(Z)).is("00:00") ;
            t.expectA($duration(A).toDurationString()).is("3-02:25:10") ;
            t.expectB($duration(B).toDurationString()).is("02:25:10") ;
            t.expectC($duration(D).toDurationString()).is("02:25") ;
            t.expectD($duration(E).toDurationString()).is("02:00") ;
            t.expectE($duration(F).toDurationString()).is("3-00:00") ;
            t.expectF($duration(G).toDurationString()).is("00:25") ;
            t.expectG($duration(H).toDurationString()).is("00:00:10") ;
            t.expectH($duration(Z).toDurationString()).is("00:00") ;
        }) ;
    
        const F1 = "%(%d jours%[, %]%)%[%≤%h heures%≥%<%≤%{,%b et%} %≥%m minutes%{ et %s secondes%}%>%]" ;
    
        group.unary('Duration complex format', async (t) => {
        
            t.register('format', F1) ;
            t.expect0($duration2String(A, F1)).is("3 jours, 2 heures, 25 minutes et 10 secondes") ;
            t.expect1($duration2String(B, F1)).is("2 heures, 25 minutes et 10 secondes") ;
            t.expect2($duration2String(C, F1)).is("3 jours, 2 heures et 25 minutes") ;
            t.expect3($duration2String(D, F1)).is("2 heures et 25 minutes") ;
            t.expect4($duration2String(E, F1)).is("2 heures") ;
            t.expect5($duration2String(F, F1)).is("3 jours") ;
            t.expect6($duration2String(G, F1)).is("25 minutes") ; 
            t.expect7($duration2String(H, F1)).is("0 minutes et 10 secondes") ;
            t.expect8($duration2String(Z, F1)).is("") ; 
            t.expectA($duration(A).toDurationString(F1)).is("3 jours, 2 heures, 25 minutes et 10 secondes") ;
            t.expectB($duration(B).toDurationString(F1)).is("2 heures, 25 minutes et 10 secondes") ;
            t.expectC($duration(C).toDurationString(F1)).is("3 jours, 2 heures et 25 minutes") ;
            t.expectD($duration(D).toDurationString(F1)).is("2 heures et 25 minutes") ;
            t.expectE($duration(E).toDurationString(F1)).is("2 heures") ;
            t.expectF($duration(F).toDurationString(F1)).is("3 jours") ;
            t.expectG($duration(G).toDurationString(F1)).is("25 minutes") ; 
            t.expectH($duration(H).toDurationString(F1)).is("0 minutes et 10 secondes") ;
            t.expectI($duration(Z).toDurationString(F1)).is("") ; 
        }) ;
    }),


    TSTest.group("Predefined date-time output", async (group) => {
        const DT = new TSDate(1945, 5, 8, 23, 1, 35) ;
        const DJ = new Date(1945, 4, 8, 23, 1, 35) ;
        const C = TSDate.zulu().toComponents() ;
        const s = $components2StringWithOffset(C, {
            milliseconds:0 as uint,
            forceZ:true
        }) ;
        const s2 = $components2StringWithOffset(C, {
            milliseconds:0 as uint,
        }) ;
        group.unary('$datetimeDescription() function', async t => {
            t.expect0($datetimeDescription(DT, 'date', 'fr')).is('08/05/1945') ;
            t.expect1($datetimeDescription(DT, 'short-date', 'fr')).is('08/05/45') ;
            t.expect2($datetimeDescription(DT, 'date-time', 'fr')).is('08/05/1945 23:01:35') ;
            t.expect3($datetimeDescription(DT, 'short-date-time', 'fr')).is('08/05/45 23:01:35') ;
            t.expect4($datetimeDescription(DT, 'date-short-time', 'fr')).is('08/05/1945 23:01') ;
            t.expect5($datetimeDescription(DT, 'short-date-short-time', 'fr')).is('08/05/45 23:01') ;
            
            t.expectA($datetimeDescription(DJ, 'date', 'fr')).is('08/05/1945') ;
            t.expectB($datetimeDescription(DJ, 'short-date', 'fr')).is('08/05/45') ;
            t.expectC($datetimeDescription(DJ, 'date-time', 'fr')).is('08/05/1945 23:01:35') ;
            t.expectD($datetimeDescription(DJ, 'short-date-time', 'fr')).is('08/05/45 23:01:35') ;
            t.expectE($datetimeDescription(DJ, 'date-short-time', 'fr')).is('08/05/1945 23:01') ;
            t.expectF($datetimeDescription(DJ, 'short-date-short-time', 'fr')).is('08/05/45 23:01') ;

            t.expectG($datetimeDescription(DT, 'date', 'fr', TSHour+30)).is('09/05/1945') ;
            t.expectH($datetimeDescription(DT, 'date-time', 'fr', TSHour+30)).is('09/05/1945 00:02:05') ;
            t.expectI($datetimeDescription(DJ, 'date', 'fr', TSHour+30)).is('09/05/1945') ;
            t.expectJ($datetimeDescription(DJ, 'date-time', 'fr', TSHour+30)).is('09/05/1945 00:02:05') ;

        }) ;
        group.unary(`Complex iso string milliseconds output"`, async (t) => {
            const p = s.lastIndexOf('.') ;
            t.expect0(s.slice(p)).is('.000Z') ;
            t.expect1(s2.slice(p)).is('.000+00:00') ;
        }) ;
        group.unary('$timezoneOffsetWithComponents() function', async t => {
            const TZD = new TSDate(2024, 7, 8, 23, 1, 35) ;
            // without Intl (eg. QuickJS), the time zones cannot be honoured: null instead of a wrong 0
            t.expect0($timezoneOffsetWithComponents('Europe/Paris', TZD.toComponents())).is(typeof Intl !== 'undefined' ? 120 : null) ;
            t.expect1($timezoneOffsetWithComponents('UTC', TZD.toComponents())).is(0) ;           // everywhere
            t.expect2($timezoneOffsetWithComponents('Not/AZone', TZD.toComponents())).null() ;    // unknown time zone, it was 0
            // the years 1 to 99 are not taken as 1901 to 1999 (they have the 1850 local mean time offset)
            const Y = (y:number) => $timezoneOffsetWithComponents('America/New_York', { year:y, month:6, day:1, hour:12, minute:0, second:0 } as TSDateComp) ;
            t.expect3([Y(1), Y(50), Y(99)]).is([Y(1850), Y(1850), Y(1850)]) ;
        }) ;
    }),

    TSTest.group("tsdatecomp — time components & parsing", async (group) => {
        const d = new TSDate(1945, 5, 8, 23, 1, 35) ;

        group.unary('$timecomponents() / $componentshavetime()', async (t) => {
            t.expect0($timecomponents(d.timestamp)).is({ hour:23, minute:1, second:35 }) ;
            t.expect1($timecomponents(new Date(2020, 0, 1, 3, 4, 5))).is({ hour:3, minute:4, second:5 }) ;
            t.expect2($timecomponents(d)).is({ hour:23, minute:1, second:35 }) ;
            const now = $timecomponents(null) ;                                  // current time
            t.expect3(now.hour >= 0 && now.hour <= 23).true() ;
            t.expect4($componentshavetime($components(d))).true() ;
            t.expect5($componentshavetime($components(new TSDate(2020, 1, 1)))).false() ;
            t.expect6(() => $timecomponents(new Date(Number.NaN))).throws(/^\$timecomponents\(\): invalid Date argument$/) ;
            t.expect7(() => $timecomponents('12:00' as any)).throws((e:any) => e instanceof TSError) ;
        }) ;

        group.unary('$parsetime() — colon / dot forms', async (t) => {
            t.expect0($parsetime("14:30:05")).is({ hour:14, minute:30, second:5 }) ;
            t.expect1($parsetime("14:30")).is({ hour:14, minute:30, second:0 }) ;
            t.expect2($parsetime("14.30.05")).is({ hour:14, minute:30, second:5 }) ;   // dot separator
            t.expect3($parsetime("9:7")).is({ hour:9, minute:7, second:0 }) ;
            t.expect4($parsetime("  8 : 5 : 3 ")).is({ hour:8, minute:5, second:3 }) ; // whitespace tolerated
            t.expect5($parsetime("07")).is({ hour:7, minute:0, second:0 }) ;
        }) ;

        group.unary('$parsetime() — packed number forms', async (t) => {
            t.expect0($parsetime("7")).is({ hour:7, minute:0, second:0 }) ;
            t.expect1($parsetime("900")).is({ hour:9, minute:0, second:0 }) ;          // HMM
            t.expect2($parsetime("1430")).is({ hour:14, minute:30, second:0 }) ;       // HHMM
            t.expect3($parsetime("0930")).is({ hour:9, minute:30, second:0 }) ;
            t.expect4($parsetime("143005")).is({ hour:14, minute:30, second:5 }) ;     // HHMMSS
            t.expect5($parsetime("235959")).is({ hour:23, minute:59, second:59 }) ;
        }) ;

        group.unary('$parsetime() — rejects out-of-range / malformed', async (t) => {
            t.expect0($parsetime(null)).null() ;
            t.expect1($parsetime("")).null() ;
            t.expect2($parsetime("nonsense")).null() ;
            t.expect3($parsetime("24:00")).null() ;
            t.expect4($parsetime("14:60")).null() ;
            t.expect5($parsetime("14:30:60")).null() ;
            t.expect6($parsetime("1260")).null() ;          // 12:60 packed
            t.expect7($parsetime("99:99:99")).null() ;
            t.expect8($parsetime("1:2:3:4")).null() ;       // too many parts
            t.expect9($parsetime("12:5:")).null() ;         // trailing separator
            t.expectA($parsetime("-1:00")).null() ;
        }) ;

        group.unary('$parsedate()', async (t) => {
            t.expect0($parsedate("2020-03-15", TSDateForm.ISO8601)).is({ year:2020, month:3, day:15, hour:0, minute:0, second:0 }) ;
            t.expect1($parsedate("garbage")).null() ;
            t.expect2($parsedate(null)).null() ;
            t.expect3($parsedate("15/03/2020")).is({ year:2020, month:3, day:15, hour:0, minute:0, second:0 }) ;
            t.expect4($parsedate("2020.03.15", TSDateForm.Computer)).is({ year:2020, month:3, day:15, hour:0, minute:0, second:0 }) ;
        }) ;

        group.unary('$parsedatetime() Standard — date + time forms', async (t) => {
            const D = { year:2020, month:3, day:15 } ;
            t.expect0($parsedatetime("15/03/2020 14:30:05")).is({ ...D, hour:14, minute:30, second:5 }) ;
            t.expect1($parsedatetime("15/03/2020 14:30")).is({ ...D, hour:14, minute:30, second:0 }) ;
            t.expect2($parsedatetime("15/03/2020 14")).is({ ...D, hour:14, minute:0, second:0 }) ;
            t.expect3($parsedatetime("15/03/2020 143005")).is({ ...D, hour:14, minute:30, second:5 }) ; // packed time
            t.expect4($parsedatetime("15/03/2020")).is({ ...D, hour:0, minute:0, second:0 }) ;
            t.expect5($parsedatetime("15-03-2020 9.7.3")).is({ ...D, hour:9, minute:7, second:3 }) ;    // '-' & '.' separators
            t.expect6($parsedatetime("15.03.20")).is({ ...D, hour:0, minute:0, second:0 }) ;           // 2-digit year
        }) ;

        group.unary('$parsedatetime() English & Computer forms', async (t) => {
            const D = { year:2020, month:3, day:15 } ;
            t.expect0($parsedatetime("03/15/2020 14:30:05", TSDateForm.English)).is({ ...D, hour:14, minute:30, second:5 }) ;
            t.expect1($parsedatetime("03-15-2020", TSDateForm.English)).is({ ...D, hour:0, minute:0, second:0 }) ;
            t.expect2($parsedatetime("2020/03/15 14:30:05", TSDateForm.Computer)).is({ ...D, hour:14, minute:30, second:5 }) ;
            t.expect3($parsedatetime("2020/03", TSDateForm.Computer)).null() ;     // Computer needs full date
        }) ;

        group.unary('$parsedatetime() packed all-in-one number', async (t) => {
            const D = { year:2020, month:3, day:15, hour:0, minute:0, second:0 } ;
            t.expect0($parsedatetime("15032020")).is(D) ;                          // DDMMYYYY
            t.expect1($parsedatetime("150320")).is(D) ;                            // DDMMYY
            t.expect2($parsedatetime("03152020", TSDateForm.English)).is(D) ;      // MMDDYYYY
            t.expect3($parsedatetime("20200315", TSDateForm.Computer)).is(D) ;     // YYYYMMDD
        }) ;

        group.unary('$parsedatetime() completes missing month / year with today', async (t) => {
            const now = new Date() ;
            const y = now.getFullYear(), mo = now.getMonth() + 1 ;
            t.expect0($parsedatetime("15/03")).is({ year:y, month:3, day:15, hour:0, minute:0, second:0 }) ;
            t.expect1($parsedatetime("15")).is({ year:y, month:mo, day:15, hour:0, minute:0, second:0 }) ;
        }) ;

        group.unary('$parsedatetime() rejects invalid dates / times', async (t) => {
            t.expect0($parsedatetime("garbage")).null() ;
            t.expect1($parsedatetime(null)).null() ;
            t.expect2($parsedatetime("32/03/2020")).null() ;
            t.expect3($parsedatetime("15/13/2020")).null() ;
            t.expect4($parsedatetime("15/03/2020 25:00")).null() ;
            t.expect5($parsedatetime("15/03/2020 12:70")).null() ;
        }) ;

        group.unary('TSDate.fromString() with a non-ISO form + time', async (t) => {
            t.expect0(TSDate.fromString("15/03/2020 14:30:05")?.toIsoString()).is("2020-03-15T14:30:05") ;
            t.expect1(TSDate.fromString("03/15/2020 14:30:05", TSDateForm.English)?.toIsoString()).is("2020-03-15T14:30:05") ;
            t.expect2(TSDate.fromString("2020/03/15 14:30:05", TSDateForm.Computer)?.toIsoString()).is("2020-03-15T14:30:05") ;
            t.expect3(TSDate.fromString("15/03/2020")?.toIsoString()).is("2020-03-15T00:00:00") ;
        }) ;

        group.unary('$components2string() in the non-ISO forms', async (t) => {
            const D = { year:2020, month:3, day:5, hour:0, minute:0, second:0 } as TSDateComp ;
            const T = { ...D, hour:14, minute:30, second:5 } as TSDateComp ;
            t.expect0($components2string(D)).is("05/03/2020") ;
            t.expect1($components2string(T, TSDateForm.Standard)).is("05/03/2020-14:30:05") ;
            t.expect2($components2string(D, TSDateForm.English)).is("03/05/2020") ;
            t.expect3($components2string(T, TSDateForm.English)).is("03/05/2020-14:30:05") ;
            t.expect4($components2string(D, TSDateForm.Computer)).is("2020/03/05") ;          // the day had 4 digits
            t.expect5($components2string(T, TSDateForm.Computer)).is("2020/03/05-14:30:05") ;
            t.expect6($parsedate($components2string(D, TSDateForm.Computer), TSDateForm.Computer)).is(D) ;
            // what $components2string() writes with a time can be read again: a '-' is accepted between the date and the time
            for (const form of [TSDateForm.Standard, TSDateForm.English, TSDateForm.Computer]) {
                t.expect($parsedatetime($components2string(T, form), form), `round trip ${form}`).is(T) ;
                t.expect($parsedatetime($components2string(D, form), form), `date round trip ${form}`).is(D) ;
            }
            t.expect7($parsedatetime("05-03-2020-14:30")).is({ ...D, hour:14, minute:30 }) ;
            t.expect8($parsedatetime("2020.03.05-14", TSDateForm.Computer)).is({ ...D, hour:14 }) ;
            t.expect9($parsedate("05/03/2020-14:30")).null() ;          // no time for $parsedate(), as with a space
            t.expectA($parsedatetime("05/03-14:30")).null() ;           // a time needs a complete date, as with a space
            t.expectB($parsedatetime("05/03/2020-")).null() ;
            t.expectC($parsedatetime("05/03/2020-14:30:61")).null() ;
            t.expectD($parsedatetime("05/03/2020--14:30")).null() ;
        }) ;
    }),

    TSTest.group("tsdatecomp — $components2stringformat directives", async (group) => {
        const c = $components(new TSDate(1945, 5, 8, 23, 1, 35)) ;
        const F = (fmt:string, loc?:any) => $components2stringformat(c, fmt, loc) ;

        group.unary('individual directives', async (t) => {
            t.expect0(F("%Y")).is("1945") ;
            t.expect1(F("%y")).is("45") ;
            t.expect2(F("%m")).is("05") ;
            t.expect3(F("%d")).is("08") ;
            t.expect4(F("%e", "fr")).is("8") ;
            t.expect5(F("%H:%M:%S")).is("23:01:35") ;
            t.expect6(F("%p")).is("23:01") ;
            t.expect7(F("%A", "fr")).is("mardi") ;
            t.expect8(F("%a", "en")).is("Tue.") ;
            t.expect9(F("%B", "fr")).is("mai") ;
            t.expectA(F("%b", "de")).is("Mai") ;
            t.expectB(F("100%% done")).is("100% done") ;
            t.expectC(F("%Z")).is("%Z") ;                                        // unknown directive passes through
        }) ;

        group.unary('remaining individual directives', async (t) => {
            t.expect0(F("%z")).is("1945") ;
            t.expect1(F("%n")).is("5") ;
            t.expect2(F("%E")).is("8e") ;
            t.expect3(F("%E", "en")).is("8th") ;
            t.expect4(F("%f")).is("2") ;                     // Tuesday, 0 = Sunday
            t.expect5(F("%F", "fr")).is("1") ;               // Tuesday, 0 = Monday in France
            t.expect6(F("%I")).is("11") ;                    // 24h -> padded 12h (%I and %J used to be swapped)
            t.expect7(F("%K")).is("11") ;
            t.expect8(F("%J")).is("23") ;
            t.expect9(F("%N")).is("1") ;
            t.expectA(F("%T")).is("35") ;
            t.expectB(F("%P")).is("PM") ;
            t.expectC(F("%q")).is("128") ;
            t.expectD(F("%r")).is("128") ;
            t.expectE(F("%v", "fr")).is("19") ;
            t.expectF(F("%w", "fr")).is("19") ;
            t.expectG(F("%x", "fr")).is("08/05/45") ;
            t.expectH(F("%X", "fr")).is("08/05/1945") ;
            t.expectI(F("%t", "fr")).is("23:01:35") ;
            const morning = $components2stringformat($components(new TSDate(2001, 1, 3, 9, 5, 7)), "%I %J %K %P") ;
            t.expectJ(morning).is("09 9 9 AM") ;             // morning branch of %I / %J / %K / %P
            // 12 hour clock: 0 is 12 AM, 12 is 12 PM (midday used to be AM and 0 to give 0)
            const h12 = [0, 11, 12, 13, 23].map(h => $components2stringformat($components(new TSDate(2001, 1, 3, h, 0, 0)), "%I %J %K %P")) ;
            t.expectK(h12).is(["12 0 12 AM", "11 11 11 AM", "12 12 12 PM", "01 13 1 PM", "11 23 11 PM"]) ;
        }) ;

        group.unary('predefined formats & invalid components', async (t) => {
            t.expect0(F("date-time", "fr")).is("08/05/1945 23:01:35") ;
            t.expect1(F("short-time", "fr")).is("23:01") ;
            t.expect2(F("time", "fr")).is("23:01:35") ;
            // invalid components used to give null: they now throw a TSError, like the other $components2...() functions
            t.expect3(() => $components2stringformat({ year:0, month:99, day:1, hour:0, minute:0, second:0 } as any, "%Y")).throws(/^\$components2stringformat\(\): wrong TSDateComp argument$/) ;
        }) ;
    }),

    TSTest.group("tsdatecomp — $durationDescription & $durationNumber2StringFormat", async (group) => {
        group.unary('$durationDescription() depths & options', async (t) => {
            t.expect0($durationDescription({ days:3, hours:13, minutes:0, seconds:0 } as any, { depth:'days' })).is("4 jours") ;
            t.expect1($durationDescription({ days:3, hours:5, minutes:0, seconds:0 } as any, { depth:'days' })).is("3 jours") ;
            t.expect2($durationDescription({ days:1, hours:2, minutes:40, seconds:0 } as any, { depth:'hours' })).is("1 jour 3 heures") ;
            t.expect3($durationDescription({ days:0, hours:1, minutes:5, seconds:40 } as any, { depth:'minutes' })).is("1 heure 6 minutes") ;
            t.expect4($durationDescription({ days:0, hours:0, minutes:0, seconds:7 } as any, { depth:'seconds' })).is("7 secondes") ;
            t.expect5($durationDescription({ days:2, hours:3, minutes:0, seconds:0 } as any, { noDays:true })).is("51 heures") ;
            t.expect6($durationDescription({ days:1, hours:2, minutes:0, seconds:0 } as any, { locale:'en' })).is("1 day 2 hours") ;
            t.expect7($durationDescription({ days:0, hours:0, minutes:0, seconds:0 } as any)).is("") ;
            t.expect8($durationDescription(3725)).is("1 heure 2 minutes 5 secondes") ;
        }) ;

        group.unary('$durationNumber2StringFormat() & $duration2String() with format', async (t) => {
            t.expect0($durationNumber2StringFormat(93784)).is("1-02:03:04") ;
            t.expect1($durationNumber2StringFormat(null)).is("00:00") ;
            t.expect2(() => $durationNumber2StringFormat(-5)).throws(/positive finite number or 0/) ;
            t.expect3($durationNumber2StringFormat(93784, "%(%d days %)%H:%M:%S")).is("1 days 02:03:04") ;
            t.expect4($durationNumber2StringFormat(3600, "%(%d days %)%H:%M:%S")).is("01:00:00") ;
            t.expect5($duration2String({ days:0, hours:1, minutes:2, seconds:3 } as any, "%H h %M m")).is("01 h 02 m") ;
        }) ;

        group.unary('$durationNumber2StringFormat() day/hour directives & else-parts', async (t) => {
            const dur = 2 * 86400 + 3 * 3600 + 4 * 60 + 5 ;   // 2d 3h 4m 5s
            t.expect0($durationNumber2StringFormat(dur, "%D days")).is("02 days") ;              // %D 2-digit days
            t.expect1($durationNumber2StringFormat(dur, "%E days")).is("002 days") ;             // %E 3-digit days
            t.expect2($durationNumber2StringFormat(dur, "%i h")).is("51 h") ;                    // %i hours incl. days
            t.expect3($durationNumber2StringFormat(dur, "%I h")).is("51 h") ;                    // %I 2-digit
            t.expect4($durationNumber2StringFormat(dur, "%J h")).is("051 h") ;                   // %J 3-digit
            t.expect5($durationNumber2StringFormat(3600, "%(%d%p<%x>%)")).is("<%x>") ;           // _default(c) in else part
            t.expect6($durationNumber2StringFormat(3600, "%(%d%p100%%%)")).is("100%") ;          // _default('%') in else part
            t.expect7($durationNumber2StringFormat(30, "%(%dd%pno days%)")).is("no days") ;      // plain text else part
        }) ;

        group.unary('$durationNumber2StringFormat() with a trailing % in the else part of a seconds part', async (t) => {
            t.expect0($durationNumber2StringFormat(1, "x%{%b%")).is("x") ;          // there are seconds: the else part is not visible
            t.expect1($durationNumber2StringFormat(TSDay, "x%{%b%")).is("x%") ;     // no seconds: the else part is visible
            t.expect2($durationNumber2StringFormat(TSDay, "x%(%p%")).is("x") ;      // same behavior as a days part
            t.expect3($durationNumber2StringFormat(1, "x%(%p%")).is("x%") ;
        }) ;
        group.unary('$components2StringWithOffset() in the compact ISO 8601 form', async t => {
            const C = new TSDate(1945, 5, 8, 23, 1, 35).toComponents() ;
            const C8 = (m:number, ms?:number) => $components2StringWithOffset(C, { form:TSDateForm.ISO8601C, minutesOffset:m as any, milliseconds:ms as any }) ;
            // the compact form has Z, +HH or +HHMM offsets
            t.expect0(C8(0)).is('19450508T230135Z') ;
            t.expect1(C8(60)).is('19450508T230135+01') ;
            t.expect2(C8(-90)).is('19450508T230135-0130') ;
            t.expect3(C8(330)).is('19450508T230135+0530') ;
            t.expect4(C8(-90, 7)).is('19450508T230135.007-0130') ;
            t.expect5(C8(0, 0)).is('19450508T230135.000Z') ;
        }) ;

        group.unary('$durationDescription() rounded and cut depths', async t => {
            const d = TSDay + 13 * TSHour + 41 * TSMinute + 50 ; // 1d 13h 41m 50s
            const desc = (depth:any) => $durationDescription(d, { depth, locale:'en' }) ;
            t.expect0(desc('days')).is('2 days') ;                          // 13h41 is rounded to one more day
            t.expect1(desc('days-cut')).is('1 day') ;                       // ...and is ignored when cut
            t.expect2(desc('hours')).is('1 day 14 hours') ;
            t.expect3(desc('hours-cut')).is('1 day 13 hours') ;
            t.expect4(desc('minutes')).is('1 day 13 hours 42 minutes') ;
            t.expect5(desc('minutes-cut')).is('1 day 13 hours 41 minutes') ;
            // the rounding carries to the upper units
            t.expect6($durationDescription(23 * TSHour + 59 * TSMinute + 40, { depth:'minutes', locale:'en' })).is('1 day') ;
            t.expect7($durationDescription(23 * TSHour + 59 * TSMinute + 40, { depth:'minutes-cut', locale:'en' })).is('23 hours 59 minutes') ;
            // an unknown directive is kept
            t.expect8($durationNumber2StringFormat(3600, 'a%zb%H')).is('a%zb01') ;
        }) ;

        group.unary('$datetimeDescription() of components and timestamps', async t => {
            const D = new TSDate(1945, 5, 8, 23, 1, 35) ;
            t.expect0($datetimeDescription(D.toComponents(), 'date-time', 'fr')).is('08/05/1945 23:01:35') ;
            t.expect1($datetimeDescription(D.timestamp, 'date', 'fr')).is('08/05/1945') ;
            t.expect2($datetimeDescription(D.timestamp, 'date-time', 'fr', TSHour)).is('09/05/1945 00:01:35') ;
            t.expect3(() => $datetimeDescription('2020' as any, 'date')).throws(/^\$datetimeDescription\(\): invalid date argument$/) ;
        }) ;

        group.unary('$components2StringWithOffset() bad options', async t => {
            const C = new TSDate(1945, 5, 8, 23, 1, 35).toComponents() ;
            t.expect0(() => $components2StringWithOffset(C, { minutesOffset:7.5 as any })).toThrow(/time zone offset must be an integer/) ;
            t.expect1(() => $components2StringWithOffset(C, { minutesOffset:10 as any })).toThrow(/time zone offset must be multiple of 15/) ;
            t.expect2(() => $components2StringWithOffset(C, { milliseconds:1000 as uint })).toThrow(/milliseconds offset should be in 0...999 range/) ;
            t.expect3($components2StringWithOffset(C, { minutesOffset:-90 as any, milliseconds:999 as uint })).is('1945-05-08T23:01:35.999-01:30') ;
            // the offset is limited to ±18 hours (10 days used to give +240:00)
            t.expect4([1080, -1080].map(m => $components2StringWithOffset(C, { minutesOffset:m as any }))).is(['1945-05-08T23:01:35+18:00', '1945-05-08T23:01:35-18:00']) ;
            t.expect5(() => $components2StringWithOffset(C, { minutesOffset:1095 as any })).toThrow(/^\$components2StringWithOffset\(\): output time zone offset must be in the -1080...1080 minutes range/) ;
            t.expect6(() => $components2StringWithOffset(C, { minutesOffset:-14400 as any })).toThrow(/^\$components2StringWithOffset\(\): output time zone offset must be in/) ;
            // the caller's options are never modified (form and minutesOffset used to be written in them)
            const opts = { forceZ:true } ;
            t.expectA($components2StringWithOffset(C, opts)).is('1945-05-08T23:01:35Z') ;
            t.expectB(opts).is({ forceZ:true }) ;
            const fopts = Object.freeze({ milliseconds:5 as uint }) ;
            t.expectC($components2StringWithOffset(C, fopts)).is('1945-05-08T23:01:35.005+00:00') ;
            // a non object (from JavaScript) means no options (it raised a raw TypeError)
            t.expectD($components2StringWithOffset(C, 1.5 as any)).is('1945-05-08T23:01:35+00:00') ;
            // a null or non ISO 8601 form is ISO8601 (with a +HH:MM offset)
            t.expectE([null, TSDateForm.Standard, TSDateForm.English, TSDateForm.Computer, 99].map(f => $components2StringWithOffset(C, { form:f as any, minutesOffset:60 as any }))).is(Array(5).fill('1945-05-08T23:01:35+01:00')) ;
            t.expectF([TSDateForm.ISO8601, TSDateForm.ISO8601L].map(f => $components2StringWithOffset(C, { form:f as any, minutesOffset:60 as any }))).is(['1945-05-08T23:01:35+01:00', '001945-05-08T23:01:35+01:00']) ;
        }) ;
    }),
    TSTest.group("tsdatecomp — parsing failures", async (group) => {
        group.unary('a time is refused where none is wanted', async (t) => {
            t.expect0($parsedate('01/02/2024 12:00')).null() ;                          // standard form
            t.expect1($parsedate('2024-12-31T12:00:00', TSDateForm.ISO8601)).null() ;   // ISO form
            t.expect2($parsedate('20241231T120000', TSDateForm.ISO8601C)).null() ;      // compact ISO form
            t.expect3($parsedate('2024-12-31T12:00:00', TSDateForm.ISO8601L)).null() ;
            t.expect4(TSDate.fromDateString('01/02/2024 12:00')).null() ;
            // the same strings are accepted when a time is allowed
            t.expect5($parsedatetime('2024-12-31T12:00:00', TSDateForm.ISO8601)).is({ year:2024, month:12, day:31, hour:12, minute:0, second:0 }) ;
            t.expect6(TSDate.fromString('01/02/2024 12:00')?.toIsoString()).is('2024-02-01T12:00:00') ;
            t.expect7($parsedatetime('01/02 12:00')).null() ;                           // a time needs a complete date
        }) ;

        group.unary('invalid times and unknown forms', async (t) => {
            t.expect0($parsetime('1234567')).null() ;                                   // too many packed digits
            t.expect1($parsetime('25:00')).null() ;
            t.expect2($parsedatetime('01/02/2024 25:00')).null() ;
            t.expect3($parsedatetime('2024-12-31 12:61', TSDateForm.Computer)).null() ;
            t.expect4($parsedatetime('01/02/2024', 99 as TSDateForm)).null() ;          // not a parsing form
            t.expect5($parsedate('01/02/2024', -1 as TSDateForm)).null() ;
        }) ;

        group.unary('compact computer dates need their 8 digits', async (t) => {
            t.expect0($parsedate('20241231', TSDateForm.Computer)).is({ year:2024, month:12, day:31, hour:0, minute:0, second:0 }) ;
            t.expect1($parsedate('2024123', TSDateForm.Computer)).null() ;
            t.expect2($parsedate('241231', TSDateForm.Computer)).null() ;
            t.expect3($parsedate('2024-12', TSDateForm.Computer)).null() ;             // a day is mandatory
            t.expect4(TSDate.fromDateString('2024123', TSDateForm.Computer)).null() ;
        }) ;

        group.unary('$components2stringformat() keeps unknown directives', async (t) => {
            const C = $parsedate('01/02/2024')! ;
            t.expect0($components2stringformat(C, '%Z-%d')).is('%Z-01') ;
            t.expect1($components2stringformat(C, '%d%')).is('01%') ;                   // a final lonely '%'
        }) ;
    }),

    TSTest.group("tsdatecomp — $components2...() functions refuse invalid components (1.8.14)", async (group) => {
        const V = { year:2024, month:2, day:29, hour:23, minute:59, second:59 } as TSDateComp ;
        const invalids:[string, any][] = [
            ['null', null], ['month 13', { ...V, month:13 }], ['day 42', { ...V, day:42 }], ['hour 24', { ...V, hour:24 }],
            ['minute 60', { ...V, minute:60 }], ['Feb 29 of 2023', { ...V, year:2023 }], ['non integer day', { ...V, day:5.5 }],
            ['NaN year', { ...V, year:Number.NaN }],
            ...[0, -5, TSMaxYear + 1, 2023345].map(y => [`year ${y}`, { ...V, day:28, year:y }] as [string, any]),
        ] ;
        const isTSError = (e:any) => e instanceof TSError ;

        group.unary('each $components2...() function throws a TSError naming it', async (t) => {
            for (const [name, c] of invalids) {
                t.expect($componentsarevalid(c), `valid(${name})`).false() ;
                t.expect(() => $components2string(c), `string(${name})`).throws(isTSError) ;
                t.expect(() => $components2StringWithOffset(c), `with offset(${name})`).throws(isTSError) ;
                t.expect(() => $components2stringformat(c, '%Y'), `format(${name})`).throws(isTSError) ;
                t.expect(() => $components2date(c), `date(${name})`).throws(isTSError) ;
                t.expect(() => $components2timestamp(c), `timestamp(${name})`).throws(isTSError) ; // a year out of the bounds too (1.8.14)
            }
            const W = { ...V, day:42 } as TSDateComp ;
            t.expect0(() => $components2string(W)).throws(/^\$components2string\(\): wrong TSDateComp argument$/) ;
            t.expect1(() => $components2StringWithOffset(W)).throws(/^\$components2StringWithOffset\(\): wrong TSDateComp argument$/) ;
            t.expect2(() => $components2stringformat(W)).throws(/^\$components2stringformat\(\): wrong TSDateComp argument$/) ;
            t.expect3(() => $components2date(W)).throws(/^\$components2date\(\): wrong TSDateComp argument$/) ;
            // the year bounds are the years of TSDate.pastDate and TSDate.futureDate
            t.expect4([$components(TSMinTimeStamp).year, $components(TSMaxTimeStamp).year]).is([TSMinYear, TSMaxYear]) ;
            t.expect5([TSMinYear, TSMaxYear].map(y => $componentsarevalid({ ...V, day:28, year:y } as TSDateComp))).is([true, true]) ;
        }) ;

        group.unary('a missing (null or undefined) hour, minute or second is 0', async (t) => {
            const C:TSDateCompLike = { year:2024 as uint, month:2 as uint, day:29 as uint, minute:null } ;
            t.expect0($componentsarevalid(C)).true() ;
            t.expect1($componentshavetime(C)).false() ;
            t.expect2($components2timestamp(C)).is(new TSDate(2024, 2, 29).timestamp) ;
            t.expect3($components2string(C, TSDateForm.ISO8601)).is('2024-02-29T00:00:00') ;
            t.expect4($components2StringWithOffset(C)).is('2024-02-29T00:00:00+00:00') ;
            t.expect5($components2stringformat(C, '%d/%m/%Y %H:%M:%S')).is('29/02/2024 00:00:00') ;
            t.expect6($components2date(C).getHours()).is(0) ;
            t.expect7(TSDate.fromComponents(C)?.toIsoString()).is('2024-02-29T00:00:00') ;
            t.expect8($datetimeDescription(C, 'date-time', 'fr')).is('29/02/2024 00:00:00') ;
            t.expect9($componentshavetime({ ...C, second:5 })).true() ;
        }) ;

        group.unary('internal __pad2(), __pad3(), __pad4() and __pad6() functions', async (t) => {
            const V = [0, 5, 9, 10, 99, 100, 999, 1000, 9999, 10000, 275760] ;
            const P = (n:number) => V.map(v => String(v).padStart(n, '0')) ;
            t.expect2(V.map(__pad2)).is(P(2)) ;
            t.expect3(V.map(__pad3)).is(P(3)) ;
            t.expect4(V.map(__pad4)).is(P(4)) ;
            t.expect6(V.map(__pad6)).is(P(6)) ;
        }) ;
    }),
    TSTest.group("ISO 8601 parsing: fast path of the canonical forms (1.8.16)", async (group) => {
        const C = (year:number, month:number, day:number, hour = 0, minute = 0, second = 0) => ({ year, month, day, hour, minute, second }) ;

        group.unary("canonical forms accepted, with every time precision, '.000', the GMT zones and t/z", async (t) => {
            t.expect0($isostring2components('2024-02-29')).is(C(2024, 2, 29)) ;
            t.expect1($isostring2components('2024-02-29T12')).is(C(2024, 2, 29, 12)) ;
            t.expect2($isostring2components('2024-02-29T12:30')).is(C(2024, 2, 29, 12, 30)) ;
            t.expect3($isostring2components('2024-02-29T12:30:45')).is(C(2024, 2, 29, 12, 30, 45)) ;
            t.expect4($isostring2components('2024-02-29t12:30:45.000z')).is(C(2024, 2, 29, 12, 30, 45)) ;
            t.expect5(['Z', 'z', '+00', '+0000', '+00:00'].map(z => $isostring2components(`2024-02-29T23:59:59${z}`))).is(Array(5).fill(C(2024, 2, 29, 23, 59, 59))) ;
            t.expect6($isostring2components('0001-01-01T00:00:00')).is(C(1, 1, 1)) ;
            t.expect7($isostring2components('9999-12-31T23:59:59')).is(C(9999, 12, 31, 23, 59, 59)) ;
            t.expect8(TSDate.fromIsoString('2024-02-29T12:30:45Z')?.toIsoString()).is('2024-02-29T12:30:45') ;
        }) ;

        group.unary("invalid canonical strings refused", async (t) => {
            const refused = [
                '0000-01-01', '2023-02-29', '2024-00-10', '2024-13-01', '2024-01-00', '2024-01-32', '2024-04-31',
                '2024-01-01T24:00:00', '2024-01-01T23:60:00', '2024-01-01T23:59:60', '2024-01-01T23:59:61', '2024-01-01T99',
                '2024-01-01T12:30:45.001', '2024-01-01T12:30:45.0', '2024-01-01T12:30:45.0000', '2024-01-01T12:30:45,000',
                '2024-01-01T12:30:45+01:00', '2024-01-01T12:30:45-00:00', '2024-01-01T12:30:45+00:0', '2024-01-01T12:30:45ZZ',
                '2024-01-01T12:30:45UTC', '2024-01-01T', '2024-01-01TZ', '2024-01-01Z', '2024-01-01 12:30:45', '2024-01-01T12:30:',
                '2024-01-01T12:30:45T', '2024-0a-01', '2024-01-01T1a'
            ] ;
            t.expect0(refused.filter(s => $isostring2components(s) !== null)).is([]) ;
            t.expect1(refused.filter(s => TSDate.fromIsoString(s) !== null)).is([]) ;
        }) ;

        group.unary("non canonical forms still parsed by the general code", async (t) => {
            t.expect0($isostring2components(' 2024-02-29T12:30:45 ')).is(C(2024, 2, 29, 12, 30, 45)) ;
            t.expect1($isostring2components('\u00a02024-02-29\u2028')).is(C(2024, 2, 29)) ;
            t.expect2($isostring2components('2024-2-9T1:2:3')).is(C(2024, 2, 9, 1, 2, 3)) ;
            t.expect3($isostring2components('20240229T123045Z')).is(C(2024, 2, 29, 12, 30, 45)) ;
            t.expect4($isostring2components('024-02-29')).is(C(24, 2, 29)) ;
            t.expect5($isostring2components('02024-02-29')).is(C(2024, 2, 29)) ;
        }) ;

        group.unary("noTime option", async (t) => {
            t.expect0($isostring2components('2024-02-29', { noTime:true })).is(C(2024, 2, 29)) ;
            t.expect1($isostring2components('2024-02-29T12:30:45', { noTime:true })).null() ;
            t.expect2($parsedate('2024-02-29T00:00:00', TSDateForm.ISO8601)).null() ;
        }) ;
    }),
] ;
