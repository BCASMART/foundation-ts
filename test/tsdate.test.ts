import { $ok } from "../src/commons";
import { $timeBetweenDates } from '../src/date'
import { TSMaxTimeStamp, TSMinTimeStamp , TSSecsFrom19700101To20010101, TSSecsFrom00010101To20010101, } from "../src/datecore";
import { 
    TSDate, 
    TSHour,
    TSMinute,
    $timestamp,
    $dayOfWeekFromTimestamp,
    TSDay,
    $timestampWithoutTime,
    TSWeek,
    $weekOfYear
} from "../src/tsdate";
import { $components2timestamp, TSDateComp, TSDateForm } from "../src/tsdatecomp";
import { Ascending, Comparison, Descending, Same, uint } from "../src/types";
import { TSTest } from '../src/tstester';
import { TSInterval } from "../src/tsinterval";
import { TSError } from "../src/tserrors";
import { $dateorder } from "../src/compare";
import { $insp } from "../src/utils";

export const dateGroups = [
    TSTest.group("Testing code $dayOfWeek() function", async (group) => {
        const T = $timestamp(2022,3,28) ;
        for (let i = 0 ; i < 7 ; i++) {
            group.unary(`day of week of ${new TSDate(T+i*TSDay)} should be ${(i+1)%7}`, async(t) => { 
                t.expect($dayOfWeekFromTimestamp(T+TSDay*i), `EDOW ${i}`).is((i+1)%7) ; 
            });
        }     
        for (let i = 0 ; i < 7 ; i++) {
            group.unary(`french day of week of ${new TSDate(T+i*TSDay)} should be ${i}`, async (t) => { 
                t.expect($dayOfWeekFromTimestamp(T+TSDay*i,1), `FDOW ${i}`).is(i) ; 
            });
        }     
    }),
    TSTest.group("Testing $timestampWithoutTime() function", async (group) => {
        const T = $timestamp(2022,3,28, 16, 45, 12) ;
        const U = T + 0.25 ;
        const t0 = T - (T % TSDay) ;
        const V = $timestamp(1945,5,8, 23, 1, 0) ;
        const v1 = $timestamp(1945,5,8, 0, 0, 0) ;
        const W = V - 0.25 ;
    
        group.unary('verifying $timestampWithoutTime()', async (t) => {
            t.expect($timestampWithoutTime(T), "with positive TS").is(t0) ;
            t.expect($timestampWithoutTime(U), "with positive non integer TS").is(t0) ;
            t.expect($timestampWithoutTime(V), "with negative TS").is(v1) ;
            t.expect($timestampWithoutTime(W), "with non integer negative TS").is(v1) ;
        }) ;
    
    }),
    TSTest.group("Testing TSDate creation", async (group) => {
        const ISO  = "1966-04-13T12:05:22" ;
        const ISO2 = "1966-04-13T12:05:22+00:02" ;
        const ISOS = [
            "1966-04-13T12:05:22Z", 
            "1966-04-13T12:05:22+00", "1966-04-13T12:05:22+0000", "1966-04-13T12:05:22+00:00", 
            "19660413T120522", "19660413T120522Z",
            "19660413T120522+00", "19660413T120522+0000", "19660413T120522+00:00"
        ] ;
        const SHORTS = ["20110413", "2011-04-13", "11-04-13"]
        const SHORT = "2011-04-13T00:00:00"
        const A = new TSDate(ISO) ;
        const B = new TSDate(1966, 4, 13, 12, 5, 22) ;
        const D = new Date(1966, 3, 13, 12, 5, 22) ;
        const TD = new TSDate(D) ;
        const ZD = TSDate.fromZulu(D) ;
        const Y = new TSDate() ;  // created without TZ at the local time
        const Z = TSDate.zulu() ; // created at GMT Time
        const mFormat = "%Y/%m/%d-%H:%M" ;
        group.unary(`expect date ${ISO} to be correctly created`, async (t) => {
            t.expect(A.toIsoString()).is(ISO);
        });
    
        group.unary(`expect date ${ISO2} NOT BE CREATED because of TZ +2`, async (t) => {
            t.expect(!$ok(TSDate.fromIsoString(ISO2))).true();
        });
    
        group.unary(`expect other ISO formated date for the same moment to be correctly created`, async (t) => {
            for (let d of ISOS) {
                t.expect((new TSDate(d)).toIsoString(), `1:${d}`).is(ISO);
                t.expect(TSDate.fromIsoString(d)?.toIsoString(), `2:${d}`).is(ISO);
            }
        });
    
        group.unary(`expect other short ISO formated date for the same day to be correctly created`, async (t) => {
            for (let d of SHORTS) {
                const td = new TSDate(d) ;
                t.expect(td.toIsoString(), `1:${d}`).is(SHORT);
                t.expect(TSDate.fromIsoString(d)?.toIsoString(), `2:${d}`).is(SHORT);
            }
        });
    
        group.unary(`expect same dates created by Y,M,D,H,M,S parameters to be correct`, async (t) => {
            t.expect0(B.toIsoString()).is(ISO);
            t.expect1(TD.toIsoString()).is(ISO);
        });
    
        group.unary(`expect same date with non integer timestamp to be the same`, async (t) => {
            // because A.timestamp is negative, we substract our fractional part
            const NI = new TSDate(A.timestamp-0.22) ;
            const NM = new TSDate(A.timestamp-0.5) ;
            const NS = new TSDate(A.timestamp-0.78) ;
            t.expect0(A.isEqual(NI)).true();
            t.expect1(A.isEqual(NM)).true();
            t.expect2(A.isEqual(NS)).true();
        });
    
        group.unary(`expect sames dates to be equal`, async (t) => {
            t.expect0(A.isEqual(B)).true();
            t.expect1(B.isEqual(A)).true();
            t.expect2(A.isEqual(TD)).true();
            t.expect3(TD.isEqual(A)).true();
        });
    
        group.unary(`expect zulu created date and date representations to be within a minute`, async (t) => {
            t.expect(TD.toString(mFormat)).is(ZD?.toLocaleString(mFormat));
        });
    
        group.unary(`expect new TSDate timestamp of 01/01/2001 to be 0`, async (t) => {
            const REF = new TSDate(2001, 1, 1) ;
            t.expect(REF.timestamp).is(0);
        });
        
        group.unary(`expect new TSDate timestamp of 01/01/1970 (EPOCH) to be ${-TSSecsFrom19700101To20010101}`, async (t) => {
            const E = new TSDate(1970, 1, 1) ;
            t.expect(E.timestamp).is(-TSSecsFrom19700101To20010101);
        });
    
        group.unary(`expect new TSDate timestamp of 01/01/0001 to be ${-TSSecsFrom00010101To20010101}`, async (t) => {
            const BC = new TSDate(1, 1, 1) ;
            const BC2 = TSDate.pastDate ;
            t.expect0(BC.timestamp).is(-TSSecsFrom00010101To20010101);
            t.expect1(BC.isEqual(BC2)).true();
            t.expect2(BC2.isEqual(BC)).true();
        });
    
        group.unary(`expecting finding max time stamp for future date`, async (t) => {
            t.expect(TSDate.futureDate.timestamp).is(TSMaxTimeStamp);
        });
    
        group.unary(`expect current date created Date.now() not to be null`, async (t) => {
            t.expect($ok(Z)).true();
        });
    
        group.unary(`expect new TSDate().toString() and TSDate.zulu().toLocaleString() to be in the same minute interval`, async (t) => {        
            t.expect(Y.toString(mFormat)).is(Z.toLocaleString(mFormat));
        });
    }),
    TSTest.group("Testing TSDate manipulation", async (group) => {
        const D = new TSDate(1945, 5, 8, 23, 1, 0) ; // armistice signature
        const ED = new Date(1945,4,8,23,1,0) ;
        const E = new TSDate(ED) ;
        const tf = "%H:%M" ;
        const df = "%Y/%m/%d" ;
        const dtf = `${df}-${tf}` ;
        const full = `${dtf}:%S` ;
        const comp:TSDateComp = { year:1945 as uint, month:5 as uint, day:8 as uint, hour:23 as uint, minute:1 as uint, second:0 as uint } ; 
        const ts = $timestamp(1945, 5, 8, 23, 1, 0) ;

        group.unary('d.year', async (t) => { t.expect(D.year).is(1945) ; });
        group.unary('d.month', async (t) => { t.expect(D.month).is(5) ; });
        group.unary('d.day', async (t) => { t.expect(D.day).is(8) ; });
        group.unary('d.hour', async (t) => { t.expect(D.hour).is(23) ; });
        group.unary('d.minute', async (t) => { t.expect(D.minute).is(1) ; });
        group.unary('d.second', async (t) => { t.expect(D.second).is(0) ; });
        
        group.unary('timestamp', async t => {
            t.expect0($components2timestamp(comp)).is(ts) ;
            t.expect1(D.timestamp).is(ts) ;
            t.expect2(ED.timestamp).is(ts) ;
            t.expect2(E.timestamp).is(ts) ;
        });
        group.unary('d.dateWithoutTime()', async (t) => {
            t.expect(D.dateWithoutTime().toString(full)).is('1945/05/08-00:00:00') ;
        });
        group.unary('d.week(offset = 1)', async (t) => { t.expect(D.week(1)).is(19) ; });
        group.unary('d.dayOfYear()', async (t) => { t.expect(D.dayOfYear()).is(128) ; });
        group.unary('d.dayOfWeek()', async (t) => { t.expect(D.dayOfWeek()).is(2) ; });
        group.unary('d.dayOfWeek(offset = 1)', async (t) => { t.expect(D.dayOfWeek(1)).is(1) ; });
        group.unary('d.lastDayOfMonth()', async (t) => { t.expect(D.lastDayOfMonth()).is(31) ; });
    
        group.unary('d.dateByAdding(1,2,3,4,5,6) / $timeBetweenDates()', async (t) => {
            const R = D.dateByAdding(1,2,3,4,5,6) ;
            t.expect0(R.toString(full)).is('1946/07/12-03:06:06') ;
            const T = R.timeSinceDate(D) ;
            t.expect1($timeBetweenDates(D, R)).is(T) ;
            t.expect2($timeBetweenDates(R, D)).is(-T) ;
            // we don't test full differences on both Date objects because we may have one hour diff due to improbable time saving 
            // t.expect3($timeBetweenDates(R.toDate(), D.toDate())).is(-T) ;
            t.expect4($timeBetweenDates(R, D.toDate())).is(-T) ;
            t.expect5($timeBetweenDates(R.toDate(), D)).is(-T) ;
            // IDEM
            // t.expect6(R.toDate().timeSinceDate(D.toDate())).is(T) ;
        });
        group.unary('d.dateByAddingWeeks(3) / $timeBetweenDates()', async (t) => {
            const R = D.dateByAddingWeeks(3) ;
            const T = 3 * TSWeek ;
            t.expect0(R.toString(full)).is('1945/05/29-23:01:00') ;
            t.expect1(R.timeSinceDate(D)).is(T) ;
            t.expect2($timeBetweenDates(R.toDate(), D.toDate())).is(-T) ;
            t.expect3($timeBetweenDates(R, D.toDate())).is(-T) ;
            t.expect4($timeBetweenDates(R.toDate(), D)).is(-T) ;
            t.expect5(R.toDate().timeSinceDate(D.toDate())).is(T) ;
        });
        group.unary('d.dateByAddingTime(31:59:13) / $timeBetweenDates()', async (t) => {
            const T = 31*TSHour+59*TSMinute+13 ;
            const R = D.dateByAddingTime(T) ;
            t.expect0(R.toString(full)).is('1945/05/10-07:00:13') ;
            t.expect1(R.timeSinceDate(D)).is(T) ;
            t.expect2($timeBetweenDates(R.toDate(), D.toDate())).is(-T) ;
            t.expect3($timeBetweenDates(R, D.toDate())).is(-T) ;
            t.expect4($timeBetweenDates(R.toDate(), D)).is(-T) ;
            t.expect5(R.toDate().timeSinceDate(D.toDate())).is(T) ;
        });
        group.unary('$timeBetweenDates() parameter type dispatch', async (t) => {
            // number / number : plain subtraction, sign symmetric
            t.expect0($timeBetweenDates(100, 250)).is(150) ;
            t.expect1($timeBetweenDates(250, 100)).is(-150) ;
            t.expect2($timeBetweenDates(100, 250)).is(-$timeBetweenDates(250, 100)) ;

            // string / string : parsed as TSDate
            t.expect3($timeBetweenDates('2024-01-01T00:00:00', '2024-01-02T00:00:00')).is(TSDay) ;
            t.expect4($timeBetweenDates('2024-01-02T00:00:00', '2024-01-01T00:00:00')).is(-TSDay) ;

            // ±Infinity collapses to TSDate.futureDate/past()
            t.expect5($timeBetweenDates(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY)).is(0) ;
            t.expect6($timeBetweenDates(Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY)).gt(0) ;
            t.expect7($timeBetweenDates(Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY)).lt(0) ;

            // null/undefined => first arg is TSDate.pastDate, second is TSDate.futureDate
            t.expect8($timeBetweenDates(null, null)).gt(0) ;
            t.expect9($timeBetweenDates(undefined, undefined)).gt(0) ;

            // NaN is explicitly rejected
            t.expectA(() => $timeBetweenDates(Number.NaN, 0)).toThrow(/NaN/) ;
            t.expectB(() => $timeBetweenDates(0, Number.NaN)).toThrow(/NaN/) ;

            // unsupported types are rejected (were silently mishandled before)
            t.expectC(() => $timeBetweenDates(true as any, 0)).toThrow(/type boolean/) ;
            t.expectD(() => $timeBetweenDates({} as any, 0)).toThrow(/type object/) ;
            t.expectE(() => $timeBetweenDates(10n as any, 0)).toThrow(/type bigint/) ;
            t.expectF(() => $timeBetweenDates(0, Symbol() as any)).toThrow(/type symbol/) ;

            // supported object forms still work
            const d0 = new TSDate(2024, 1, 1) ;
            const d1 = d0.dateByAddingHours(1) ;
            t.expectG($timeBetweenDates(d0, d1)).is(TSHour) ;
            t.expectH($timeBetweenDates(d1, d0)).is(-TSHour) ;
        }) ;
        group.unary('timeSinceDate() follows $timeBetweenDates() (1.8.14)', async (t) => {
            // d.timeSinceDate(x) === $timeBetweenDates(x, d) for Date and TSDate, whatever the type of x
            const td = new TSDate(2024, 2, 29, 12, 30, 15) ;
            const jd = new Date(2023, 6, 14, 8, 0, 0) ;
            const args:any[] = [null, undefined, 0, 123456789, -5e9, '2024-01-01T00:00:00', '2001-01-01', 
                                new TSDate(1945, 5, 8, 23, 1, 0), new Date(2030, 0, 1), td, jd, 
                                TSDate.pastDate, TSDate.futureDate, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY] ;
            const both:any[] = [td, jd] ;   // TSDate and Date receivers
            both.forEach((d, j) => {
                args.forEach((x, i) => { t.expect(d.timeSinceDate(x), `tsd-${j}-${i}`).is($timeBetweenDates(x, d)) ; }) ;
            }) ;
            // null or undefined is the first (past) date: d - TSDate.pastDate
            t.expect0(td.timeSinceDate(null)).is(td.timestamp - TSDate.pastDate.timestamp) ;
            t.expect1(td.timeSinceDate(undefined)).is(td.timestamp - TSDate.pastDate.timestamp) ;
            t.expect2(jd.timeSinceDate(null)).is(new TSDate(jd).timestamp - TSDate.pastDate.timestamp) ;
            t.expect3(jd.timeSinceDate(undefined)).is($timeBetweenDates(null, jd)) ;
            t.expect4(td.timeSinceDate(Number.POSITIVE_INFINITY)).is(td.timestamp - TSDate.futureDate.timestamp) ;
            t.expect5(td.timeSinceDate(Number.NEGATIVE_INFINITY)).is(td.timestamp - TSDate.pastDate.timestamp) ;
            // mixed Date / TSDate and valid inputs keep their former results
            t.expect6(td.timeSinceDate(jd)).is(td.timestamp - jd.timestamp) ;
            t.expect7(jd.timeSinceDate(td)).is(jd.timestamp - td.timestamp) ;
            t.expect8(jd.timeSinceDate(new Date(jd.getTime() - 90_000))).is(90) ;
            t.expect9(td.timeSinceDate(td.dateByAddingHours(-2))).is(2 * TSHour) ;
            // wrong types and NaN throw the same TSErrors as $timeBetweenDates(), naming the method called
            const te = (m:string) => (e:any) => e instanceof TSError && e.message === m ;
            both.forEach((d, j) => {
                const fn = d instanceof TSDate ? 'TSDate.timeSinceDate' : 'Date.timeSinceDate' ;
                t.expect(() => d.timeSinceDate(true as any), `tse-${j}-a`).throws(te(`${fn}(): cannot handle value of type boolean as date parameter`)) ;
                t.expect(() => d.timeSinceDate({} as any), `tse-${j}-b`).throws(te(`${fn}(): cannot handle value of type object as date parameter`)) ;
                t.expect(() => d.timeSinceDate(10n as any), `tse-${j}-c`).throws(te(`${fn}(): cannot handle value of type bigint as date parameter`)) ;
                t.expect(() => d.timeSinceDate(Number.NaN), `tse-${j}-d`).throws(te(`${fn}(): cannot handle NaN as numbers`)) ;
            }) ;
        }) ;
        group.unary('toString() without format, toTSDate() and from() infinite dates', async (t) => {
            // without format nor locale, toString() gives the ISO string, with a locale only the locale's default format
            t.expect0(D.toString()).is('1945-05-08T23:01:00') ;
            t.expect1(D.toString(undefined, 'en')).is(D.toString('', 'en')) ;
            t.expect2(D.toString(undefined, 'en')).is('05/08/1945 23:01:00') ;
            t.expect3(D.toTimezoneString('UTC')).is('08/05/1945-23:01:00') ;    // the Standard form in the UTC time zone
            t.expect4(D.toTSDate().isEqual(D)).true() ;
            t.expect5(TSDate.from(Number.POSITIVE_INFINITY)?.isEqual(TSDate.futureDate)).true() ;
            t.expect6(TSDate.from(Number.NEGATIVE_INFINITY)?.isEqual(TSDate.pastDate)).true() ;
            t.expect7(TSDate.from(TSDate.FUTURE)?.isEqual(TSDate.futureDate)).true() ;
            t.expect8(TSDate.from(TSDate.PAST)?.isEqual(TSDate.pastDate)).true() ;
        }) ;
        group.unary('d.firstDateOfYear()', async (t) => {
            t.expect(D.firstDateOfYear().toString(full)).is("1945/01/01-00:00:00") ;
        });
        group.unary('d.lastDateOfYear()', async (t) => { 
            t.expect(D.lastDateOfYear().toString(full)).is("1945/12/31-00:00:00") ; 
        });
        group.unary('d.firstDateOfMonth()', async (t) => { 
            t.expect(D.firstDateOfMonth().toString(full)).is("1945/05/01-00:00:00") ; 
        });
        group.unary('d.lastDateOfMonth()', async (t) => { 
            t.expect(D.lastDateOfMonth().toString(full)).is("1945/05/31-00:00:00") ; 
        });
        group.unary('d.firstDateOfWeek(offset=0)', async (t) => { 
            t.expect(D.firstDateOfWeek().toString(full)).is("1945/05/06-00:00:00") ; 
        });
        group.unary('d.firstDateOfWeek(offset=1)', async (t) => { 
            t.expect(D.firstDateOfWeek(1).toString(full)).is("1945/05/07-00:00:00") ; 
        });
        group.unary('d.daysSinceDate(startOfYear)', async (t) => { 
            t.expect(D.daysSinceDate(D.firstDateOfYear())).is(127) ; 
        });
        group.unary('d.daysSinceDate() of any date argument, like timeSinceDate()', async (t) => { 
            t.expect0(D.daysSinceDate(new Date(1945, 0, 1, 23, 59, 59))).is(127) ;
            t.expect1(D.daysSinceDate('1945-05-09T01:00:00')).is(-1) ;
            t.expect2(D.daysSinceDate(null)).is(D.daysSinceDate(TSDate.pastDate)) ;
            t.expect3(() => D.daysSinceDate(new Date(Number.NaN))).throws((e:any) => e instanceof TSError) ;
        });
        group.unary('d.toEpoch()', async (t) => { t.expect(D.toEpoch()).is(-777862740) ; }) ;
        group.unary('d.toEpochTimestamp() (alias of toEpoch())', async (t) => { t.expect(D.toEpochTimestamp()).is(D.toEpoch()) ; }) ;
        group.unary('d.toDate()', async (t) => { t.expect(D.toDate()).is(ED) ; }) ;
        group.unary('d.toIsoString()', async (t) => { t.expect(D.toIsoString()).is("1945-05-08T23:01:00") ; }) ;
        group.unary('d.toIsoString(ISO8601C)', async (t) => { t.expect(D.toIsoString(TSDateForm.ISO8601C)).is("19450508T230100") ; }) ;
        group.unary('d.toIsoString(ISO8601L)', async (t) => { t.expect(D.toIsoString(TSDateForm.ISO8601L)).is("001945-05-08T23:01:00") ; }) ;
        group.unary('d.toIsoString() of a null or non ISO 8601 form is ISO8601', async (t) => {
            // toIsoString(null) gave the standard form
            t.expect([null, undefined, TSDateForm.Standard, TSDateForm.English, TSDateForm.Computer, 99].map(f => D.toIsoString(f as any))).is(Array(6).fill("1945-05-08T23:01:00")) ;
        }) ;
        
        const C = new TSDate(1966, 4, 13, 12, 5, 22) ;
        group.unary('d.compare(>date)', async (t) => { t.expect(D.compare(C)).is(Ascending) ; }) ;
        group.unary('d.compare(=same var)', async (t) => { t.expect(D.compare(D)).is(Same) ; }) ;
        group.unary('d.compare(=other date)', async (t) => { t.expect(D.compare(E)).is(Same) ; }) ;
        group.unary('d.compare(<date)', async (t) => { t.expect(D.compare(D.firstDateOfYear())).is(Descending) ; }) ;
    
        group.unary('d.isEqual(>date)', async (t) => { t.expect(!D.isEqual(C)).true() ; }) ;
        group.unary('d.isEqual(=same var)', async (t) => { t.expect(D.isEqual(D)).true() ; }) ;
        group.unary('d.isEqual(=other date)', async (t) => { t.expect(D.isEqual(E)).true() ; }) ;
        group.unary('d.isEqual(<date)', async (t) => { t.expect(!D.isEqual(D.firstDateOfYear())).true() ; }) ;

        group.unary('ISOString compatibility', async(t) => {
            const RD = new Date(Date.UTC(1945,4,8,23,1,0)) ;
            const ref = RD.toISOString() ;
            t.expect0(D.toISOString()).is(ref) ;
            t.expect1(E.toISOString()).is(ref) ;
        });
    }),

    TSTest.group("Testing TSDate output format", async (group) => {
        const D1 = new TSDate(1945, 5, 8, 23, 1, 3) ; // nearly 3 seconds after armistice signature
        const D2 = new TSDate(2024, 7, 22, 17, 19, 18) ;
        const f = "%A, %e %B %Y à %Hh%M" ;
        group.unary(`unconditional output format`, async (t) => { 
            t.register('format', f) ; 
            t.expect0(D1.toString(f)).is("mardi, 8 mai 1945 à 23h01") ; 
            // without Intl (eg. QuickJS), the time zone cannot be honoured: the date is written in UTC
            const intl = typeof Intl !== 'undefined' ;
            t.expect1(D2.toTimezoneString('Europe/Paris', f)).is(intl ? "lundi, 22 juillet 2024 à 19h19" : "lundi, 22 juillet 2024 à 17h19") ; 
            t.expect2(D2.toTimezoneString('Not/AZone', f)).is("lundi, 22 juillet 2024 à 17h19") ; // an unknown time zone also gives UTC
        }) ;
    
        const cf = "%A, %e %B %Y%[ à %Hh%M et %T secondes%]" ;
        group.unary('conditional output format', async (t) => {
            t.register('format', cf) ; 
            t.expect0(D1.toString(cf)).is("mardi, 8 mai 1945 à 23h01 et 3 secondes") ; 
            t.expect1(D1.dateWithoutTime().toString(cf)).is("mardi, 8 mai 1945") ;
            const intl = typeof Intl !== 'undefined' ; // see above
            t.expect2(D2.toTimezoneString('Europe/Paris', cf)).is(intl ? "lundi, 22 juillet 2024 à 19h19 et 18 secondes" : "lundi, 22 juillet 2024 à 17h19 et 18 secondes") ; 
            t.expect3(D2.dateWithoutTime().toTimezoneString('Europe/Paris', cf)).is(intl ? "lundi, 22 juillet 2024 à 02h00 et 0 secondes" : "lundi, 22 juillet 2024") ;
        }) ;
    }),

    TSTest.group("Testing dates comparison", async(group) => {

        group.unary('Testing primitive equlity and comparison', async (t) => {            
            /*
                The primitive conversion in == does not occur if both terms
                are objects which is ... causing distress !
            */

            const D = new TSDate(1945, 5, 8, 23, 1, 0) ; // armistice signature
            const ED = new Date(1945,4,8,23,1,0) ;
            const E = new TSDate(ED) ;
            const D1 = new TSDate(1945, 5, 8, 23, 1, 3) ; // nearly 3 seconds after armistice signature
            const D0 = new TSDate(1945, 5, 8, 23, 0, 45) ; // 15 seconds before armistice signature
    
            t.expect0(D).is(E) ;
            t.expect1(E).is(D) ;
            t.expect2(D == E).false() ; // JS BUG : should return YES with
                                        // implicit primitive conversion since >= and <= does it
            t.expect3((D as any) == E.timestamp).true() ; // and here we have a conversion
            t.expect4(D.timestamp == (E as any)).true() ; // since one of the term is a number
            t.expect5(+D == +E).true() ;    // we have a conversion too
            t.expect6(+D === +E).true() ;   // idem

            t.expect7(D >= E).true() ;      // idem
            t.expect8(D <= E).true() ;      // idem
            t.expect9((D1 as any) - (D as any)).is(D1.timeSinceDate(D)) ;   // idem
            t.expectA(D > E).false() ;      // idem
            t.expectB(D < E).false() ;      // idem
            t.expectC(D < D1).true() ;      // idem
            t.expectD(D < D0).false() ;     // idem
            t.expectE(D > D1).false() ;     // idem
            t.expectF(D > D0).true() ;      // idem

            t.expectG(D === E).false() ;    // that is OK because === compares "objects' references" here

            // now we use internal compare and isEqual methods
            t.expectH(D.compare(E)).is(Same) ;  
            t.expectI(E.compare(D)).is(Same) ;
            t.expectJ(E.compare(ED)).is(Same) ;
            t.expectK(D.compare(ED)).is(Same) ;

            t.expectL(D.compare(D1)).is(Ascending) ;
            t.expectM(D1.compare(D)).is(Descending) ;

            t.expectN(D).is(E) ;  
            t.expectO(E).is(D) ;  
            t.expectP(E).is(ED) ;  
            t.expectQ(D).is(ED) ;  

            t.expectR(D).lt(D1) ;
            t.expectS(D1).gt(D) ;

            t.expectT(D).lte(E) ;
            t.expectU(D).gte(E) ;

            // now we use internal isEqual methods

        }) ;
    
        const dateCouples:DCouple[] = [
            { start:'2024-02-15T10:55:00', end:'2024-02-29T10:55:00', dox:0, o1:4, rs:7 },
            { start:'2024-02-15T11:00:00', end:'2024-02-29T11:00:00', dox:1, o1:5, rs:6 },
            { start:'2024-02-15T11:01:00', end:'2024-02-29T11:01:00', dox:2, o1:6, rs:5 },
            { start:'2024-02-15T11:02:00', end:'2024-02-29T11:02:00', dox:3, o1:7, rs:4 },
            { start:'2024-02-15T11:03:00', end:'2024-02-29T11:03:00', dox:4, o1:8, rs:3 },
            { start:'2024-02-15T11:05:00', end:'2024-02-29T11:05:00', dox:5, o1:9, rs:2 },
            { start:'2024-02-15T11:32:00', end:'2024-02-29T11:32:00', dox:6, o1:10, rs:1 },
            { start:'2024-02-15T13:10:00', end:'2024-02-29T13:10:00', dox:7, o1:11, rs:0 },
            { start:'2024-02-13T13:50:00', end:'2024-02-27T13:50:00', dox:8, o1:0, rs:11 },
            { start:'2024-02-13T13:56:00', end:'2024-02-27T13:56:00', dox:9, o1:1, rs:10 },
            { start:'2024-02-13T13:59:00', end:'2024-02-27T13:59:00', dox:10, o1:2, rs:9 },
            { start:'2024-02-13T14:28:00', end:'2024-02-27T14:28:00', dox:11, o1:3, rs:8 },
        ] ;
        group.unary('start-end-ascending sort', async (t) => {
            const sorted = [...dateCouples].sort(startEndAscending) ;
            for (let i = 0 ; i < sorted.length ; i++) {
                t.expect(sorted[i].o1, `o[${i}]`).is(i) ;
            }
        }) ;

        group.unary('descending-start-sort', async (t) => {
            const sorted = [...dateCouples].sort(descendingStart) ;
            for (let i = 0 ; i < sorted.length ; i++) {
                t.expect(sorted[i].rs, `rs[${i}]`).is(i) ;
            }
        }) ;
        group.unary('descending-end-sort', async (t) => {
            const sorted = [...dateCouples].sort(descendingEnd) ;
            for (let i = 0 ; i < sorted.length ; i++) {
                t.expect(sorted[i].rs, `re[${i}]`).is(i) ;
            }
        }) ;


    }),

    TSTest.group("TSDate — static factories, granular accessors, conversions", async (group) => {
        const D = new TSDate(2020, 3, 15, 10, 20, 30) ;

        group.unary('static factories', async (t) => {
            t.expect0(TSDate.epochDate.toIsoString()).is('1970-01-01T00:00:00') ;
            t.expect1(TSDate.isDateSource(D)).true() ;
            t.expect2(TSDate.isDateSource(new Date())).true() ;
            t.expect3(TSDate.isDateSource('2020-03-15')).true() ;
            t.expect4(TSDate.isDateSource(1234567)).true() ;
            t.expect5(TSDate.isDateSource({})).false() ;
            t.expect6(TSDate.from(D.timestamp)?.timestamp).is(D.timestamp) ;
            t.expect7(TSDate.from('1966-04-13T12:05:22')?.toIsoString()).is('1966-04-13T12:05:22') ;
            t.expect8(TSDate.from(new Date(2020, 2, 15))?.toIsoString()).is('2020-03-15T00:00:00') ;
            t.expect9(TSDate.from(null)).null() ;
            t.expectA(TSDate.from('garbage')).null() ;
            t.expectB(TSDate.fromTimeStamp(D.timestamp)?.timestamp).is(D.timestamp) ;
            t.expectC(TSDate.fromDate(new Date(2020, 2, 15))?.toIsoString()).is('2020-03-15T00:00:00') ;
            t.expectD(TSDate.fromDate(null)).null() ;
            t.expectE(TSDate.fromDateString('15/03/2020')?.toIsoString()).is('2020-03-15T00:00:00') ;
            t.expectF(TSDate.fromDateString('nope')).null() ;
            // isDateSource(v) is exactly TSDate.from(v) !== null
            const sources = [D, 0, Infinity, -Infinity, NaN, new Date(), new Date(Number.NaN), new Date(-8.64e15), '2020-03-15', 'garbage', 'past', 'future', 'zulu', '', null, undefined, {}, [], true] ;
            t.expectG(sources.filter(v => TSDate.isDateSource(v) !== (TSDate.from(v as any) !== null))).is([]) ;
            t.expectH(TSDate.from(D)).is(D) ;
        }) ;

        group.unary('predicates', async (t) => {
            t.expect0(new TSDate(2020, 1, 1).isLeap()).true() ;      // 2020 is a leap year
            t.expect1(new TSDate(2021, 1, 1).isLeap()).false() ;
            t.expect2(TSDate.futureDate.isFuture()).true() ;
            t.expect3(TSDate.pastDate.isPast()).true() ;
            t.expect4(D.isFuture()).false() ;
            t.expect5(D.isPast()).false() ;
            t.expect6(D.isFinite()).true() ;
            t.expect7(TSDate.futureDate.isFinite()).false() ;
            t.expect8(TSDate.pastDate.isFinite()).false() ;
        }) ;

        group.unary('granular dateByAdding* helpers', async (t) => {
            t.expect0(D.dateByAddingYears(2).toIsoString()).is('2022-03-15T10:20:30') ;
            t.expect1(D.dateByAddingMonths(-2).toIsoString()).is('2020-01-15T10:20:30') ;
            t.expect2(D.dateByAddingDays(10).toIsoString()).is('2020-03-25T10:20:30') ;
            t.expect3(D.dateByAddingMinutes(5).toIsoString()).is('2020-03-15T10:25:30') ;
            t.expect4(D.dateByAddingSeconds(30).toIsoString()).is('2020-03-15T10:21:00') ;
        }) ;

        group.unary('numeric & Date conversions', async (t) => {
            t.expect0(D.valueOf()).is(D.timestamp) ;
            t.expect1(D.toNumber()).is(D.timestamp) ;
            t.expect2(+D).is(D.timestamp) ;
            t.expect3(D.toArray()).is([D]) ;
            const ud = D.toUTCDate() ;
            t.expect4(ud instanceof Date).true() ;
            t.expect5(ud.getUTCFullYear()).is(2020) ;
            t.expect6(ud.getUTCHours()).is(10) ;
        }) ;
    }),
    TSTest.group("TSDate — constructor guards, dateByAdding edges, $timestamp & $weekOfYear", async (group) => {
        group.unary('constructor rejects malformed arguments', async (t) => {
            t.expect0(() => new TSDate(2020, 13, 1)).throws() ;
            t.expect1(() => new (TSDate as any)(2020, 1, 1, 5, 0, 0, 0)).throws(/^TSDate\.constructor\(\): Wrong number \(7\) of arguments$/) ; // 7 args
            t.expect2(() => new TSDate(2020, 1, 1, 25, 0, 0)).throws() ;            // bad hours
            t.expect3(() => new (TSDate as any)(1, 2)).throws(/^TSDate\.constructor\(\): Wrong number \(2\) of arguments$/) ; // 2 args
            t.expect4(() => new TSDate({} as any)).throws() ;                       // bad unique argument
            t.expect5(() => new (TSDate as any)(2020, 13, 1, 1, 0, 0, 0)).throws(/^TSDate\.constructor\(\): Wrong number \(7\) of arguments$/) ; // the number is checked first
            t.expect6(() => new TSDate(2020, 1, 1, 0, 0, 1.5)).throws(/^TSDate\.constructor\(\): Bad hours/) ;   // fractional seconds
            t.expect7(() => new TSDate(Symbol('s') as any)).throws(/^TSDate\.constructor\(\): bad unique argument$/) ; // used to be a TypeError
            t.expect8(new TSDate(2020, 1, 1, 10, null, undefined).toIsoString()).is('2020-01-01T10:00:00') ; // a missing time component is 0
            t.expect9(new TSDate(2020, 1, 1, 5).toIsoString()).is('2020-01-01T05:00:00') ;              // 3 to 6 arguments
            t.expectA(new TSDate(2020, 1, 1, 5, 7).toIsoString()).is('2020-01-01T05:07:00') ;
            t.expectB(() => new TSDate(2020, 1, 1, 5, 60)).throws(/^TSDate\.constructor\(\): Bad hours/) ;
        }) ;

        group.unary('dateByAdding month/year boundary & day clamping', async (t) => {
            const D = new TSDate(2020, 3, 15, 10, 20, 30) ;
            t.expect0(D.dateByAdding(0, -5).toIsoString()).is('2019-10-15T10:20:30') ;      // months < 1 -> previous year
            t.expect1(new TSDate(2020, 1, 1).dateByAdding(-3000).isPast()).true() ;          // years < 1 -> past()
            t.expect2(new TSDate(2020, 1, 31).dateByAdding(0, 1).toIsoString()).is('2020-02-29T00:00:00') ; // clamp to leap Feb
            t.expect3(new TSDate(2021, 1, 31).dateByAdding(0, 1).toIsoString()).is('2021-02-28T00:00:00') ; // clamp to non-leap Feb
            t.expect4(() => D.dateByAdding(1.5)).throws() ;                                  // non-integer argument
            // an infinite argument, in any position, gives futureDate or pastDate. NaN and opposite infinites throw
            const inf = (i:number, v:number) => D.dateByAdding(...([0, 0, 0, 0, 0, 0].map((x, j) => j === i ? v : x) as [number, number, number, number, number, number])) ;
            t.expect5([0, 1, 2, 3, 4, 5].every(i => inf(i, Infinity) === TSDate.futureDate && inf(i, -Infinity) === TSDate.pastDate)).true() ;
            t.expect6(() => D.dateByAdding(0, 0, Number.NaN)).throws(/^TSDate\.dateByAdding\(\): parameter days is not a number$/) ;
            t.expect7(() => D.dateByAdding(Infinity, -Infinity)).throws(/^TSDate\.dateByAdding\(\)/) ;
            t.expect8([D.dateByAddingYears(Infinity), D.dateByAddingMonths(-Infinity)]).is([TSDate.futureDate, TSDate.pastDate]) ;
            // null or undefined is 0: without any (non null) argument, the date itself is returned
            t.expect9([D.dateByAdding(), D.dateByAdding(null), D.dateByAdding(null, undefined, null)].every(x => x === D)).true() ;
            t.expectA([D.dateByAdding(undefined, 2), D.dateByAdding(0, null, 3)].map(x => x.toIsoString())).is(['2020-05-15T10:20:30', '2020-03-18T10:20:30']) ;
            // and the shortcuts return the date itself for null or undefined
            const shortcuts = ['Years', 'Months', 'Weeks', 'Days', 'Hours', 'Minutes', 'Seconds', 'Time'] ;
            t.expectB(shortcuts.every(m => (D as any)['dateByAdding'+m](null) === D && (D as any)['dateByAdding'+m](undefined) === D && (D as any)['dateByAdding'+m]() === D)).true() ;
        }) ;

        group.unary('$timestamp() argument validation', async (t) => {
            t.expect0(() => $timestamp(2020, 2, 30)).throws(/^\$timestamp\(\): wrong day definition arguments$/) ;
            t.expect1(() => $timestamp(2020, 1, 1, 25, 0, 0)).throws(/^\$timestamp\(\): wrong time arguments$/) ;
            t.expect2(() => $timestamp(2020, 1, 1, 0, 0, 1.5)).throws(/^\$timestamp\(\): wrong time arguments$/) ;   // only integer seconds
        }) ;

        group.unary('$weekOfYear() ISO edge weeks', async (t) => {
            t.expect0($weekOfYear(new TSDate(2021, 1, 1).timestamp, 1)).is(53) ;   // belongs to previous year's week 53
            t.expect1($weekOfYear(new TSDate(2020, 12, 31).timestamp, 1)).is(53) ;
            t.expect2($weekOfYear(new TSDate(2018, 12, 31).timestamp, 1)).is(1) ;  // week 53 collapses to week 1
            // a negative offset is normalized like the positive one (-6 is 1, -1 is 6...)
            const tss = [0, 1, 2, 3, 4, 5, 6, 30, 200, 364].map(i => new TSDate(2021, 1, 1).timestamp + i * TSDay) ;
            t.expect3(tss.filter(ts => [-13, -7, -6, -1, 8].some(o => $weekOfYear(ts, o) !== $weekOfYear(ts, ((o % 7) + 7) % 7) || $dayOfWeekFromTimestamp(ts, o) !== $dayOfWeekFromTimestamp(ts, ((o % 7) + 7) % 7)))).is([]) ;
            t.expect4([$dayOfWeekFromTimestamp(tss[0], -6), $dayOfWeekFromTimestamp(tss[0], 1)]).is([4, 4]) ;
            t.expect5(() => $weekOfYear(tss[0], 1.5)).throws(/^\$weekOfYear\(\): parameter offset is not a safe integer$/) ;
            t.expect6(() => $dayOfWeekFromTimestamp(tss[0], Number.NaN)).throws(/^\$dayOfWeekFromTimestamp\(\): parameter offset is not a number$/) ;
        }) ;

        group.unary('Date prototype extensions', async (t) => {
            const d = new Date(2021, 5, 1) ;
            t.expect0(d.toArray()).is([d]) ;
            t.expect1(d.toDate()).is(d) ;
            t.expect2(d.toTSDate() instanceof TSDate).true() ;
        }) ;
    }),
    TSTest.group("TSDate shared first and last dates and epoch (1.8.14)", async (group) => {
        group.unary("pastDate, futureDate and epochDate are shared and frozen instances", async (t) => {
            t.expect0([TSDate.pastDate === TSDate.pastDate, TSDate.futureDate === TSDate.futureDate, TSDate.epochDate === TSDate.epochDate]).is([true, true, true]) ;
            t.expect1([TSDate.pastDate.toIsoString(), TSDate.futureDate.toIsoString(), TSDate.epochDate.toIsoString()]).is(['0001-01-01T00:00:00', '275760-12-31T23:59:59', '1970-01-01T00:00:00']) ;
            t.expect2([TSDate.pastDate.isEqual(new TSDate(TSDate.PAST)), TSDate.futureDate.isEqual(new TSDate(TSDate.FUTURE)), TSDate.epochDate.isEqual(new TSDate(TSDate.EPOCH))]).is([true, true, true]) ;
            t.expect3([TSDate.pastDate instanceof TSDate, Object.isFrozen(TSDate.pastDate), Object.isFrozen(TSDate.futureDate), Object.isFrozen(TSDate.epochDate)]).is([true, true, true, true]) ;
            t.expect4(TSDate.pastDate.dateByAddingWeeks(1).isEqual(new TSDate(1, 1, 8))).true() ;   // a shared date works like any date
            // the deprecated methods give the same instances
            t.expect5([TSDate.past() === TSDate.pastDate, TSDate.future() === TSDate.futureDate, TSDate.epoch() === TSDate.epochDate]).is([true, true, true]) ; // NOSONAR: deprecated on purpose
        }) ;

        group.unary("the bounds given by the framework are the shared instances", async (t) => {
            t.expect0([TSDate.from(TSDate.PAST), TSDate.from(-Infinity)].every(d => d === TSDate.pastDate)).true() ;
            t.expect1([TSDate.from(TSDate.FUTURE), TSDate.from(Infinity)].every(d => d === TSDate.futureDate)).true() ;
            // like from(), fromEpoch() and fromTimeStamp() clamp ±Infinity (they gave null) ; NaN still gives null
            t.expectA([TSDate.fromEpoch(Infinity), TSDate.fromTimeStamp(Infinity)].every(d => d === TSDate.futureDate)).true() ;
            t.expectB([TSDate.fromEpoch(-Infinity), TSDate.fromTimeStamp(-Infinity)].every(d => d === TSDate.pastDate)).true() ;
            t.expectC([TSDate.fromEpoch(Number.NaN), TSDate.fromTimeStamp(Number.NaN)]).is([null, null]) ;
            const i = new TSInterval(null, null) ;
            t.expect2([i.start === TSDate.pastDate, i.end === TSDate.futureDate]).is([true, true]) ;
            t.expect3(new TSDate(TSDate.PAST) !== TSDate.pastDate).true() ;     // a constructor always makes a new instance
        }) ;

        group.unary("the computed dates reuse the shared instances and the date itself", async (t) => {
            const d = new TSDate(2024, 3, 1) ;
            const dt = new TSDate(2024, 3, 15, 10, 20, 30) ;
            // TSDate is immutable: a computation which gives the same date returns the date itself
            t.expect0([d.dateByAddingTime(0), d.dateByAddingDays(0), d.dateByAdding(0, 0, 0), d.toTSDate(), d.dateWithoutTime(), d.firstDateOfMonth()].every(x => x === d)).true() ;
            t.expect1(dt.dateWithoutTime() !== dt && dt.dateWithoutTime().isEqual(new TSDate(2024, 3, 15))).true() ;
            // the computations which reach a bound give the shared bound
            t.expect2([TSDate.pastDate.dateByAddingDays(-1), TSDate.pastDate.dateByAddingTime(-1e12), d.dateByAdding(-3000, 0, 0)].every(x => x === TSDate.pastDate)).true() ;
            t.expect3([TSDate.futureDate.dateByAddingDays(1), TSDate.futureDate.dateByAddingWeeks(1), d.dateByAddingTime(1e15)].every(x => x === TSDate.futureDate)).true() ;
            t.expect4([TSDate.fromEpoch(0), TSDate.fromTimeStamp(TSDate.epochDate.timestamp), TSDate.fromComponents({ year:1970, month:1, day:1, hour:0, minute:0, second:0 } as TSDateComp)].every(x => x === TSDate.epochDate)).true() ;
            t.expect5([TSDate.fromTimeStamp(-1e15), TSDate.fromTimeStamp(1e15)]).is([TSDate.pastDate, TSDate.futureDate]) ;
            // and the other computations are still right
            t.expect6(d.dateByAddingWeeks(1).isEqual(new TSDate(2024, 3, 8))).true() ;
            t.expect7(d.dateByAddingWeeks(-2).isEqual(new TSDate(2024, 2, 16))).true() ;
            t.expect8([d.dateByAddingDays(1), d.dateByAddingHours(25), d.dateByAddingMinutes(60), d.dateByAddingSeconds(1)].map(x => x.toIsoString()))
                .is(['2024-03-02T00:00:00', '2024-03-02T01:00:00', '2024-03-01T01:00:00', '2024-03-01T00:00:01']) ;
            t.expect9([dt.firstDateOfYear(), dt.lastDateOfYear(), dt.firstDateOfMonth(), dt.lastDateOfMonth(), dt.firstDateOfWeek(1)].map(x => x.toIsoString()))
                .is(['2024-01-01T00:00:00', '2024-12-31T00:00:00', '2024-03-01T00:00:00', '2024-03-31T00:00:00', '2024-03-11T00:00:00']) ;
            t.expectA(TSDate.fromTimeStamp(dt.timestamp + 0.7)?.isEqual(dt)).true() ;   // the subseconds are still trashed
            // the time is rounded to the nearest second, halves away from zero
            t.expectB([0.4, 0.5, 1.5, -0.5, -1.5, 2.6, -2.6].map(s => d.dateByAddingTime(s).timestamp - d.timestamp)).is([0, 1, 2, -1, -2, 3, -3]) ;
            t.expectC(d.dateByAddingTime(0.4)).is(d) ;
            // the products of the other methods which are not exact integers give the right date
            t.expectD([d.dateByAddingHours(0.1), d.dateByAddingMinutes(1.15), d.dateByAddingDays(1 / 3)].map(x => x.timestamp - d.timestamp)).is([360, 69, 28800]) ;
            t.expectE([d.dateByAddingTime(Infinity), d.dateByAddingTime(-Infinity), d.dateByAddingTime(1e300)]).is([TSDate.futureDate, TSDate.pastDate, TSDate.futureDate]) ;
            // NaN and the non numbers are refused
            t.expectF(() => d.dateByAddingTime(Number.NaN)).throws((e:any) => e instanceof TSError) ;
            t.expectG(() => d.dateByAddingTime('10' as any)).throws((e:any) => e instanceof TSError) ;
            t.expectH(() => d.dateByAddingHours(Number.NaN)).throws((e:any) => e instanceof TSError) ;
            // the error names the method called (it used to be dateByAddingTime())
            t.expectI(['Weeks', 'Days', 'Hours', 'Minutes', 'Seconds'].map(m => { try { (d as any)['dateByAdding'+m](Number.NaN) ; return '' ; } catch (e:any) { return e.message ; } }))
                .is([['Weeks', 'weeks'], ['Days', 'days'], ['Hours', 'hours'], ['Minutes', 'mn'], ['Seconds', 'seconds']].map(([m, p]) => `TSDate.dateByAdding${m}(): parameter ${p} is not a number`)) ;
        }) ;
    }),
    TSTest.group("Date methods with an invalid Date (1.8.14)", async (group) => {
        const bad = () => new Date(Number.NaN) ;
        const good = new Date(2024, 1, 29, 12, 0, 0) ;
        group.unary("inspection and timestamp", async (t) => {
            t.expect0(bad().leafInspect()).is('Invalid Date') ;
            t.expect1($insp(bad())).is('Invalid Date') ;
            t.expect2($insp({ d:bad(), a:[bad()] })).is('{ d: Invalid Date, a: [ Invalid Date ] }') ;
            t.expect3(Number.isNaN(bad().timestamp)).true() ;
            t.expect4(good.leafInspect()).is(good.toISOString()) ;          // valid dates are unchanged
            t.expect5(good.timestamp).is(TSDate.fromDate(good)!.timestamp) ;
            t.expect6([new Date(-8.64e15).timestamp, new Date(8.64e15).timestamp]).is([TSMinTimeStamp, TSDate.fromDate(new Date(8.64e15))!.timestamp]) ; // clamped to the TSDate bounds
        }) ;
        group.unary("comparisons", async (t) => {
            const d = bad() ;
            t.expect0(d.isEqual(d)).true() ;                                 // the same object
            t.expect1(d.isEqual(bad())).false() ;
            t.expect2(d.isEqual(good) || good.isEqual(d)).false() ;
            t.expect3(d.isEqual(new TSDate()) || new TSDate().isEqual(d)).false() ;
            t.expect4(d.compare(d)).is(Same) ;
            t.expect5([d.compare(bad()), d.compare(good), good.compare(d)]).is([undefined, undefined, undefined]) ;
            t.expect6(d.compare(new TSDate())).undef() ;
            t.expect7(new TSDate().compare(d)).undef() ;
        }) ;
        group.unary("conversions and time differences", async (t) => {
            const d = bad() ;
            t.expect0(d.toArray()).is([d]) ;
            t.expect1(d.toDate()).is(d) ;
            t.expect2(d.toTSDate()).null() ;
            // toComponents() throws a TSError (it gave NaN fields before 1.8.14), and NaN components stay invalid
            t.expect3(() => d.toComponents()).toThrow((e:any) => e instanceof TSError && e.message === '$components(): invalid Date argument') ;
            const N = Number.NaN ;
            t.expect4(TSDate.fromComponents({ year:N, month:N, day:N, hour:N, minute:N, second:N, dayOfWeek:N } as TSDateComp)).null() ;
            // $timeBetweenDates() and timeSinceDate() throw a TSError with an invalid Date, in both positions,
            // like with a NaN number (timeSinceDate() gave NaN before 1.8.14)
            // (the message names the function or the method called)
            const ibf = (fn:string) => (e:any) => e instanceof TSError && e.message === `${fn}(): cannot handle invalid Date as date parameter` ;
            const ib = ibf('$timeBetweenDates') ;
            const ibm = (x:any) => ibf(x instanceof TSDate ? 'TSDate.timeSinceDate' : 'Date.timeSinceDate') ;
            t.expect5(() => d.timeSinceDate(good)).throws(ibm(d)) ;
            const partners:any[] = [good, new TSDate(), 0, '2024-01-01', null, undefined, bad()] ;
            partners.forEach((p, i) => {
                t.expect(() => $timeBetweenDates(d, p), `itb-${i}-a`).throws(ib) ;
                t.expect(() => $timeBetweenDates(p, d), `itb-${i}-b`).throws(ib) ;
                t.expect(() => d.timeSinceDate(p), `its-${i}-a`).throws(ibm(d)) ;
                if (p instanceof Date || p instanceof TSDate) { t.expect(() => (p as any).timeSinceDate(d), `its-${i}-b`).throws(ibm(p)) ; }
            }) ;
            t.expect6(() => $timeBetweenDates(d, d)).throws(ib) ;
            t.expect7(() => $timeBetweenDates(Number.NaN, good)).throws((e:any) => e instanceof TSError && e.message === '$timeBetweenDates(): cannot handle NaN as numbers') ;
        }) ;
    }),
] ;

interface DCouple {
    start:string ;
    end:string ;
    dox:number ;
    o1:number ;
    rs:number ;
} ;

function startEndAscending(A:DCouple, B:DCouple):NonNullable<Comparison> 
{ 
    const comp = $dateorder(A.start, B.start) ;
    return comp === Same ? $dateorder(A.end, B.end) : comp ;
}

function descendingStart(A:DCouple, B:DCouple) {
    return $dateorder(B.start, A.start) ;
}
function descendingEnd(A:DCouple, B:DCouple) {
    return $dateorder(B.start, A.start) ;
}