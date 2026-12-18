// P2 : edge cases of several modules, using the fixtures of test/boundaries.ts. 
// The bugs these tests found were fixed in 1.8.14 (see Releasenotes.md).

import * as commons from "../src/commons";
import { $bytes, $fpad, $meters, $round, $unit } from "../src/number";
import { $camelCase, $left, $lines, $normspaces, $right, $snakeCase } from "../src/strings";
import { FoundationEncodingsAliases } from "../src/string_tables";
import { TSMaxTimeStamp, TSMinTimeStamp } from "../src/datecore";
import { $components, $components2date, $datetimeDescription, $duration2String, $durationcomponents, $durationDescription, $isostring2components, $parsedate, $parsedatetime, TSDateForm } from "../src/tsdatecomp";
import { $dayOfWeekFromTimestamp, $dayOfYear, $hourFromTimestamp, $isleap, $secondFromTimestamp, $timestamp, $weekOfYear, TSDate } from "../src/tsdate";
import { $timeBetweenDates } from "../src/date";
import { TSError } from "../src/tserrors";
import { $default, $tmp, TSDefaults } from "../src/tsdefaults";
import { TSInterval } from "../src/tsinterval";
import { TSRangeSet } from "../src/tsrangeset";
import { TSList } from "../src/tslist";
import { TSRange } from "../src/tsrange";
import { PhoneValidity, TSPhoneNumber } from "../src/tsphonenumber";
import { TSCountry } from "../src/tscountry";
import { $sqllike, $valuesForKeyPath, TSQualifier } from "../src/tsqualifier";
import { TSTest, TSTestGroup, TSUnaryTest } from "../src/tstester";
import { $datecompare, $equal } from "../src/compare";
import { TSData } from "../src/tsdata";
import { $bufferFromDataLike, $bytesFromDataLike, $dataAspect, $uint32ArrayFromUint8Array, $uint8ArrayFromDataLike } from "../src/data";
import { $transliterateCP } from "../src/transliteration";
import { TSParser } from "../src/tsparser";
import { $commonInitializationVectorCopy, $cryptoProvider, $password, $random, $setCommonItializationVector, $setCryptoProvider } from "../src/crypto";
import { TSCrypto } from "../src/tscrypto";
import { $env } from "../src/env";
import { TSFusionTemplate, TSHTMLTemplate } from "../src/tsfusion";
import { Ascending, Descending, Same, TIMER_MAX_DELAY, TSUnicity } from "../src/types";
import { $map } from "../src/array";
import { $inbrowser, $insp, $logterm, $sleep, $timeout } from "../src/utils";
import { $commonstats, $createDirectory, $fullWriteBuffer, $isfile, $path, $removeDirectory } from "../src/fs";
import { TSCache } from "../src/tscache";
import { TSRequest } from "../src/tsrequest";
import { TSColor } from "../src/tscolor";
import { TSCharset } from "../src/tscharset";
import { execFileSync } from "child_process"; // NOSONAR: no 'node:' prefix, like the library
import { join } from "path";                // NOSONAR: idem
import "../src/date";
import { $normalizeurl, TSURL } from "../src/tsurl";
import { AllEdgeValues, CollectionShapes, IntegerBoundaries, NonFiniteNumbers, StringEdges } from "./boundaries";

// the values which no $is...() guard must throw on (the proxies with traps which throw are left out:
// their errors are the caller's ones)
const __adversarialValues:[string, any][] = [
    ...AllEdgeValues.map((v, i):[string, any] => [`edge #${i}`, v]),
    ['null prototype', Object.create(null)], ['boxed number', new Number(1)], ['boxed string', new String('a')], // NOSONAR: boxed on purpose
    ['boxed boolean', new Boolean(true)], ['big bigint', 2n ** 70n], ['transparent proxy', new Proxy({}, {})],     // NOSONAR: idem
    ['array proxy', new Proxy([1], {})], ['frozen object', Object.freeze({ a:1 })], ['invalid date', new Date(Number.NaN)],
    ['throwing toString', { toString() { throw new Error('toString') ; } }], ['sparse array', [, 1]], // NOSONAR: sparse on purpose
] ;

// the day of the timestamp if its components do not give the same timestamp
function _unbuildableDay(ts:number):string[] {
    const c = $components(ts) ;
    const day = `${c.year}-${c.month}-${c.day}` ;
    try { return $timestamp(c.year, c.month, c.day, c.hour, c.minute, c.second) === ts ? [] : [day] ; }
    catch { return [`${day} refused`] ; }
}

// each compiled module is loaded alone in a fresh node process (index.js would install all the prototype
// extensions). The script can load another compiled module with src('name'). The result of the script is
// written after the last '@@' of its output
function _moduleAlone(module:string, code:string):[any, string] {
    const dir = join(__dirname, '../src') ;
    const script = `const src = (n) => require(${JSON.stringify(dir)} + '/' + n) ; const m = src(${JSON.stringify(module)}) ;
                    (async () => { ${code} })().then(r => process.stdout.write('@@' + JSON.stringify(r))) ;` ;
    const out = execFileSync(process.execPath, ['--no-warnings', '-e', script], { encoding:'utf8' }) ;
    const i = out.lastIndexOf('@@') ;
    return [JSON.parse(out.slice(i + 2)), out.slice(0, i)] ; // don't replace this by $jsonparse(). Data comes from a script written by the test itself
}

export const edgeGroups = [
    TSTest.group("Edge cases — TSDate calendar and tsdatecomp", async (group) => {
        group.unary("ISO weeks around January 1st", async (t) => {
            const weeks = [[2020,12,31,53], [2021,1,1,53], [2021,1,3,53], [2021,1,4,1], [2015,12,31,53], [2016,1,3,53], 
                           [2024,12,30,1], [2025,12,29,1], [2026,1,1,1], [2027,1,1,53], [2027,1,3,53], [2027,1,4,1]] ;
            t.expect0(weeks.filter(([y, m, d, w]) => $weekOfYear(new TSDate(y, m, d).timestamp, 1) !== w)).is([]) ;
        }) ;

        group.unary("leap years, first and last dates", async (t) => {
            t.expect0([1600, 1700, 1900, 2000, 2024, 2100, 2023, 4, 400, 800, 1200, 1500, 0].map(y => $isleap(y)))
                .is([true, false, false, true, true, false, false, true, true, true, true, false, true]) ; // the proleptic Gregorian calendar
            t.expect1(new TSDate(1, 1, 1).toIsoString()).is('0001-01-01T00:00:00') ;
            t.expect2(new TSDate(9999, 12, 31, 23, 59, 59).toIsoString()).is('9999-12-31T23:59:59') ;
            t.expect3(TSDate.fromString('0000-01-01')).null() ;
            t.expect4($isostring2components('-0001-01-01')).null() ;
            t.expect5([$parsedatetime('29/02/2023'), $parsedatetime('30/02/2024')]).is([null, null]) ;
            t.expect6($parsedatetime('29/02/2024')?.day).is(29) ;
            t.expect7([$isostring2components('2024-01-01T24:00:00'), $isostring2components('2024-06-30T23:59:60Z')]).is([null, null]) ; // no 24:00, no leap second
            // the days around the end of February and of each year, from year 1 to 9999, rebuild their timestamp
            // (the 29th of February of the years 4, 400, 800 and 1200 could not: $isleap() refused it)
            const errors:string[] = [] ;
            for (let y = 1 ; y < 10000 ; y++) {
                for (const [m, d] of [[2, 28], [3, 1], [12, 31]]) {
                    const ts = $timestamp(y, m, d) ;
                    errors.push(..._unbuildableDay(ts), ..._unbuildableDay(ts + 86400)) ;
                }
            }
            t.expect8(errors).is([]) ;
            t.expect9(new TSDate(400, 2, 29).toIsoString()).is('0400-02-29T00:00:00') ;
            t.expectA(new TSDate(400, 6, 1).isLeap()).true() ;
            // components (or strings) with a year out of [TSMinYear, TSMaxYear] are invalid: no date can be defined by them
            const bad = /^TSDate\.constructor\(\): Bad year, month or day argument$/ ;
            t.expectB(() => new TSDate(0, 1, 1)).throws(bad) ;
            t.expectC(() => new TSDate(-1, 1, 1, 10, 0, 0)).throws(bad) ;
            t.expectD(() => new TSDate(275761, 1, 1)).throws(bad) ;
            t.expectE(() => new TSDate('0000-01-01')).throws(/^TSDate\.constructor\(\): bad unique argument$/) ;
            t.expectF(new TSDate(275760, 12, 31).toIsoString()).is('275760-12-31T00:00:00') ;
            const y0 = { year:0, month:1, day:1, hour:0, minute:0, second:0 } as any ;
            t.expectG([TSDate.fromComponents(y0), TSDate.fromComponents({ ...y0, year:275761 }), TSDate.fromIsoString('0000-01-01'), TSDate.fromString('01/01/0000'), $parsedatetime('01/01/0000'), $isostring2components('0000-01-01T10:00:00')])
                .is([null, null, null, null, null, null]) ;
            // but a timestamp, a Date (which is a timestamp) and the computations still give the bounds
            const d0 = new Date(0) ; d0.setFullYear(0, 0, 1) ;
            t.expectH([new TSDate(d0), TSDate.fromDate(d0), TSDate.fromZulu(new Date(-8.64e15)), TSDate.fromTimeStamp(TSMinTimeStamp - 1)].every(d => d?.isEqual(TSDate.pastDate))).true() ;
            t.expectI([TSDate.pastDate.dateByAdding(-1), TSDate.pastDate.dateByAdding(0, -1)].every(d => d === TSDate.pastDate)).true() ;
            t.expectJ([TSDate.futureDate.dateByAdding(1), TSDate.futureDate.dateByAdding(0, 1), new TSDate(2020, 1, 1).dateByAdding(300000)].every(d => d === TSDate.futureDate)).true() ;
            // the years 1 to 99 were 1901 to 1999 in Date: $components2date() and toDate() used new Date() and Date.UTC()
            t.expectK([TSDate.pastDate.toDate().getFullYear(), TSDate.pastDate.toUTCDate().getUTCFullYear()]).is([1, 1]) ;
            const years:number[] = [] ;
            for (let y = 1 ; y < 100 ; y++) {
                const d = new TSDate(y, 2, 28, 10, 20, 30) ;
                if (!new TSDate(d.toDate()).isEqual(d) || !TSDate.fromZulu(d.toUTCDate())?.isEqual(d) || d.toDate().getFullYear() !== y) { years.push(y) ; }
            }
            t.expectL(years).is([]) ;
            t.expectM(() => new TSDate(0, 2, 30)).throws((e:any) => e instanceof TSError) ;    // invalid components still throw
        }) ;

        // TSDate dates are local dates without time zone: a day always has 86400 seconds, even in a time zone which
        // changes its time that day. These tests are run in several time zones by test/tz-driver.mjs
        group.unary("daylight saving time changes", async (t) => {
            const errors:string[] = [] ;
            for (const [y, m, d] of [[2024, 3, 31], [2024, 10, 27], [2024, 3, 10], [2024, 11, 3]]) {
                if (new TSDate(y, m, d).dateByAdding(0, 0, 1).timestamp - new TSDate(y, m, d).timestamp !== 86400) { errors.push(`${y}-${m}-${d} day`) ; }
                for (let minutes = 0 ; minutes < 1440 ; minutes += 30) {
                    const [h, mn] = [Math.floor(minutes / 60), minutes % 60] ;
                    const date = new Date(y, m - 1, d, h, mn, 0) ;   // a missing local time is moved by the engine
                    const ts = new TSDate(date) ;
                    if (ts.hour !== date.getHours() || ts.minute !== date.getMinutes() || ts.day !== date.getDate()) { errors.push(`${date} -> ${ts}`) ; }
                    const back = new TSDate(new TSDate(y, m, d, h, mn, 0).toDate()) ;
                    if (date.getHours() === h && !back.isEqual(new TSDate(y, m, d, h, mn, 0))) { errors.push(`${y}-${m}-${d} ${h}:${mn} toDate()`) ; }
                }
            }
            t.expect0(errors).is([]) ;
        }) ;

        group.unary("the TSDate.from...() methods never throw", async (t) => {
            // they give null when no date can be made: an invalid Date (new Date(NaN)) used to throw in from() and
            // fromDate(), a non string in fromString() and fromDateString(), a non Date in fromZulu()
            const values = [...AllEdgeValues, new Date(Number.NaN), Object.create(null), { toString() { throw new Error('toString') ; } }] ;
            const methods = ['from', 'fromTimeStamp', 'fromDate', 'fromComponents', 'fromIsoString', 'fromString', 'fromDateString', 'fromZulu', 'fromEpoch'] ;
            const errors:string[] = [] ;
            for (const m of methods) {
                for (const [i, v] of values.entries()) {
                    try { (TSDate as any)[m](v) ; } catch (e) { errors.push(`TSDate.${m}(#${i}): ${e}`) ; }
                }
            }
            t.expect0(errors).is([]) ;
            t.expect1([TSDate.from(new Date(Number.NaN)), TSDate.fromDate(new Date(Number.NaN)), TSDate.fromZulu(new Date(Number.NaN))]).is([null, null, null]) ;
            t.expect2(TSDate.from(new Date(-8.64e15))?.isEqual(TSDate.pastDate)).true() ;      // the bounds are kept
            // the constructor cannot give null: it throws, with a message which says what is wrong
            t.expect3(() => new TSDate(new Date(Number.NaN))).throws(/^TSDate\.constructor\(\): bad unique argument$/) ;
        }) ;

        group.unary("durations of 0, huge, negative and non numbers", async (t) => {
            t.expect0($durationcomponents(0)).is({ days:0, hours:0, minutes:0, seconds:0 }) ;
            t.expect1($duration2String($durationcomponents(0))).is('00:00') ;
            t.expect2($durationDescription(0)).is('') ;
            t.expect3($durationcomponents(1e12)).is({ days:11574074, hours:1, minutes:46, seconds:40 }) ;
            t.expect4($duration2String($durationcomponents(1e12))).is('11574074-01:46:40') ;
            t.expect5(() => $durationcomponents(-90)).throws((e:any) => e instanceof TSError) ;
            t.expect6(() => $durationcomponents(Number.NaN)).throws((e:any) => e instanceof TSError) ; // it used to give 0 seconds
            t.expect7(() => $durationcomponents(Infinity)).throws((e:any) => e instanceof TSError) ; // it used to give absurd components
            t.expect8(() => $durationcomponents('a' as any)).throws(/^\$durationcomponents\(\): duration must be/) ; // it used to give 0 seconds
        }) ;
    }),

    TSTest.group("Edge cases — commons $is...() guards", async (group) => {
        group.unary("no guard throws on an edge or adversarial value", async (t) => {
            // $isophone() used to throw on an array (or an array-like object)
            const errors:string[] = [] ;
            const guards = Object.entries(commons).filter(([k, f]) => k.startsWith('$is') && typeof f === 'function') as [string, Function][] ;
            for (const [name, f] of guards) {
                for (const [label, v] of __adversarialValues) {
                    try { 
                        if (name === '$isproperty' || name === '$ismethod') { f(v, 'x') ; } else { f(v) ; }
                    } catch (e) { errors.push(`${name}(${label}): ${e}`) ; }
                }
            }
            t.expect0(guards.length > 20).true() ;
            t.expect1(errors).is([]) ;
        }) ;

        group.unary("boxed primitives, null prototypes and proxies", async (t) => {
            t.expect0([commons.$isstring(new String('a')), commons.$isnumber(new Number(1)), commons.$isbool(new Boolean(true))]).is([false, false, false]) ; // NOSONAR
            t.expect1(commons.$isobject(Object.create(null))).true() ;
            t.expect2([commons.$isarray(new Proxy([1], {})), commons.$isobject(new Proxy({}, {}))]).is([true, true]) ;
            t.expect3([commons.$isint(10n), commons.$isnumber(10n), commons.$isunsigned(-0)]).is([false, false, true]) ;
            t.expect4(IntegerBoundaries.map(n => commons.$isint(n))).is(IntegerBoundaries.map(n => Math.abs(n) < Number.MAX_SAFE_INTEGER)) ; // INT_MAX is MAX_SAFE_INTEGER - 1
            t.expect5(NonFiniteNumbers.map(n => commons.$isnumber(n))).is([false, false, false, true, true, true]) ;
            t.expect6([commons.$isiterable(CollectionShapes.emptySet), commons.$isiterable(StringEdges.empty), commons.$isiterable(new String('a'))]).is([true, true, true]) ; // NOSONAR
            t.expect7([commons.$isdate(new Date(Number.NaN)), commons.$isdate(new Date(0))]).is([false, true]) ;
            t.expect8(commons.$isodate(new Date(Number.NaN))).null() ;   // it used to give 'XXXX-XX-XXTXX:XX:XX'
            t.expect9([commons.$isophone(['+33145247000'] as any), commons.$isophone({ length:2 } as any)]).is([null, null]) ;
            const d0 = new Date(0) ; d0.setFullYear(0, 0, 1) ;            // no date can be created: null (intended)
            t.expectA([commons.$isodate('0000-01-01'), commons.$isodate(d0)]).is([null, null]) ;
            // $isodate() always produces ISO 8601: a null or non ISO 8601 form is ISO8601
            const d1 = new Date(2020, 2, 15, 10, 20, 30) ;
            t.expectB([null, undefined, TSDateForm.Standard, TSDateForm.English, TSDateForm.Computer, 99].map(f => commons.$isodate(d1, f as any))).is(Array(6).fill('2020-03-15T10:20:30')) ;
            t.expectC([TSDateForm.ISO8601C, TSDateForm.ISO8601L].map(f => commons.$isodate(d1, f as any))).is(['20200315T102030', '002020-03-15T10:20:30']) ;
            // the string is parsed in the given form (null or an unknown one parses ISO 8601, they gave null)
            t.expectD([commons.$isodate('2020-03-15T10:20:30', null as any), commons.$isodate('2020-03-15T10:20:30', 99 as any)]).is(['2020-03-15T10:20:30', '2020-03-15T10:20:30']) ;
            t.expectE([commons.$isodate('15/03/2020 10:20:30', TSDateForm.Standard as any), commons.$isodate('03/15/2020', TSDateForm.English as any)]).is(['2020-03-15T10:20:30', '2020-03-15T00:00:00']) ;
        }) ;
    }),

    TSTest.group("Edge cases — numbers formats", async (group) => {
        group.unary("$bytes() in several languages: the decimal separator is always a dot", async (t) => {
            const values = [0, 1, 2, 999, 1000, 1536, 1e6, -1536] ;
            t.expect0(values.map(v => $bytes(v, 2, 'fr'))).is(['0 octets', '1 octet', '2 octets', '999 octets', '1.00 ko', '1.54 ko', '1.00 Mo', '-1.54 ko']) ;
            t.expect1(values.map(v => $bytes(v, 2, 'en'))).is(['0 bytes', '1 byte', '2 bytes', '999 bytes', '1.00 kB', '1.54 kB', '1.00 MB', '-1.54 kB']) ;
            t.expect2(values.map(v => $bytes(v, 2, 'de'))).is(['0 Bytes', '1 Byte', '2 Bytes', '999 Bytes', '1.00 kB', '1.54 kB', '1.00 MB', '-1.54 kB']) ;
            t.expect3($bytes(1e30, 2, 'en')).is('1000000.00 YB') ;   // the greatest multiple is used
            t.expect4($bytes(Number.MAX_SAFE_INTEGER, 2, 'en')).is('9.01 PB') ;
        }) ;

        group.unary("$unit(), $meters(), $round() and $fpad() limits", async (t) => {
            t.expect5([$unit(Number.NaN), $unit(Infinity), $unit(-Infinity), $bytes(Number.NaN, 2, 'en')]).is(['NaN m', 'Infinity m', '-Infinity m', 'NaN bytes']) ; // NaN used to give 'NaN undefinedm'
            t.expect0([-0, 1e-30, 5e-324, -1].map(v => $unit(v))).is(['0.00 m', '0.00 ym', '0.00 ym', '-1.00 m']) ;
            t.expect1([$meters(1234.5678, 0), $meters(1234.5678, 6), $meters(1234.5678, -1), $meters(0, 0), $meters(null)]).is(['1 km', '1.234568 km', '1.23 km', '0 m', '0.00 m']) ;
            t.expect2([$round(1.005, 2), $round(-1.005, 2), $round(2.5), $round(-2.5), $round(1.23456, -1)]).is([1.01, -1.01, 3, -3, 0]) ;
            t.expect3(Number.isNaN($round(Number.NaN))).true() ;
            t.expect4([$fpad(5, 3), $fpad(-5, 3), $fpad(1.5, 3), $fpad(Number.NaN, 2), $fpad(12345, 2), $fpad(5, 3, 'ab'), $fpad(-5, 2, '?')]).is(['005', 'XXX', 'XXX', 'XX', '12345', '005', '??']) ;
        }) ;
    }),

    TSTest.group("Edge cases — strings", async (group) => {
        group.unary("$left() and $right() counts", async (t) => {
            const counts = [-1, 0, 1.5, 2.7, 3, 10, Number.NaN, Infinity, null] ;
            t.expect0(counts.map(n => $left('abc', n))).is(['a', 'a', 'a', 'ab', 'abc', 'abc', 'a', 'abc', 'a']) ; // a float is truncated, an invalid or null count gives 1
            t.expect1(counts.map(n => $right('abc', n))).is(['c', 'c', 'c', 'bc', 'abc', 'abc', 'c', 'abc', 'c']) ;
            t.expect2([$left('', 2), $left(null, 2), $right(undefined, 2)]).is(['', '', '']) ;
            // characters are counted, not UTF-16 code units: an astral character is not cut in two anymore
            t.expect3([$left('😀ab', 1), $left('a😀b', 2), $left('😀😀', 3), $right('ab😀', 1), $right('a😀b', 2), $right('😀😀', 1)]).is(['😀', 'a😀', '😀😀', '😀', '😀b', '😀']) ;
            t.expect4([$left('\uD83Da', 1), $right('a\uDE00', 1), $left(StringEdges.nfd, 1)]).is(['\uD83D', '\uDE00', 'e']) ; // lone surrogates, combining marks
        }) ;

        group.unary("$lines() separators", async (t) => {
            t.expect0($lines('a\r\nb\rc\nd')).is(['a', 'b', 'c', 'd']) ;
            t.expect1($lines('\na\n')).is(['', 'a', '']) ;
            t.expect2($lines('a b c\u0085d\u000Ce')).is(['a', 'b', 'c', 'd', 'e']) ;
            t.expect3($lines('a b c\u0085d', true)).is(['a b c\u0085d']) ;
            t.expect4([$lines('\r\n\r\n'), $lines('a\n\rb'), $lines('a\u000Bb')]).is([['', '', ''], ['a', '', 'b'], ['a\u000Bb']]) ; // \n\r is 2 separators, VT is not one
            t.expect5([$lines(''), $lines(null)]).is([[''], []]) ;
            t.expect6($lines(StringEdges.astral + '\n' + StringEdges.nfd)).is([StringEdges.astral, StringEdges.nfd]) ;
        }) ;

        group.unary("$normspaces() options", async (t) => {
            t.expect0($normspaces('  a \t\n b  ')).is('a b') ;
            t.expect1($normspaces('  a \t\n b  ', { strict:true })).is('a \n b') ;     // strict: new lines are kept
            t.expect2([$normspaces('a  b'), $normspaces('a  b', { strict:true })]).is(['a b', 'a b']) ;
            t.expect3($normspaces('a  b', { replacer:'_' })).is('a_b') ;
            t.expect4([$normspaces(StringEdges.empty), $normspaces(StringEdges.blank), $normspaces(null)]).is(['', '', '']) ;
        }) ;

        group.unary("$camelCase() and $snakeCase() of what is not an ASCII identifier", async (t) => {
            const sources = ['', '9lives', 'hello world', 'hello-world', 'Hello__World', 'été', 'ALL_CAPS', 'x', '--a--'] ;
            t.expect0(sources.map(s => $camelCase(s))).is(['', '9lives', 'helloworld', 'helloWorld', 'HelloWorld', 'ete', 'ALLCAPS', 'x', 'A']) ;
            t.expect1(['', '9lives', 'helloWorld', 'HTTPServer', 'été', 'ALL_CAPS', 'aB'].map(s => $snakeCase(s))).is(['', '9lives', 'helloworld', 'httpserver', 'ete', 'all_caps', 'ab']) ;
        }) ;
    }),

    TSTest.group("Edge cases — TSQualifier", async (group) => {
        group.unary("$sqllike() wildcards and special characters", async (t) => {
            t.expect0([$sqllike('a[b]', 'a[b]'), $sqllike('a\\b', 'a\\b'), $sqllike('a(b)|c', 'a(b)|c'), $sqllike('a^b$', 'a^b$')]).is([true, true, true, true]) ;
            t.expect1([$sqllike('', ''), $sqllike('', '%'), $sqllike('x', ''), $sqllike('', '_')]).is([true, true, false, false]) ;
            t.expect2([$sqllike('ÉTÉ', 'été'), $sqllike('abc', 'A%'), $sqllike('abc', '%B_')]).is([true, true, true]) ;   // case insensitive
            t.expect3([$sqllike(0, '0'), $sqllike(false, 'f%'), $sqllike(undefined, '%')]).is([true, true, false]) ;
            // % and _ match new lines and astral characters (they used not to)
            t.expect4([$sqllike('a\nb', 'a%b'), $sqllike('a\nb', 'a_b'), $sqllike('😀', '_'), $sqllike('a😀b', 'a_b')]).is([true, true, true, true]) ;
            // a backslash before %, _ or a backslash gives this character
            t.expect5([$sqllike('50%', '50\\%'), $sqllike('50x', '50\\%'), $sqllike('a_b', 'a\\_b'), $sqllike('axb', 'a\\_b')]).is([true, false, true, false]) ;
            t.expect6([$sqllike('a\\b', 'a\\\\b'), $sqllike('a\\b', 'a\\b'), $sqllike('a\\', 'a\\'), $sqllike('a/b', 'a/b')]).is([true, true, true, true]) ;
            t.expect7(TSQualifier.LIKE<any>('v', '50\\%').validateValue({ v:'50%' })).true() ;
        }) ;

        group.unary("$valuesForKeyPath() flattening, missing keys and unsafe keys", async (t) => {
            const v = { a:[{ b:null }, { b:{ c:1 } }, { b:[{ c:2 }, { c:[3, 4] }] }, { b:new Set([{ c:5 }]) }, 7, 'str'], n:null } ;
            t.expect0($valuesForKeyPath(v, 'a.b.c')).is([1, 2, 3, 4, 5]) ;
            t.expect1([$valuesForKeyPath(v, 'n.x'), $valuesForKeyPath(v, 'zz'), $valuesForKeyPath(v, ''), $valuesForKeyPath(v, 'a..b')]).is([[], [], [], []]) ;
            t.expect2([$valuesForKeyPath(v, 'a.__proto__'), $valuesForKeyPath(v, 'constructor')]).is([[], []]) ;
            t.expect3($valuesForKeyPath(null, 'a')).null() ;
            t.expect4($valuesForKeyPath('abc', 'length')).is([3]) ;
            t.expect5(TSQualifier.EQ<any>('a.b', 1).validateValue({ a:[{ b:2 }, { b:1 }] })).true() ;
            // a null element of an array used to throw a TypeError
            t.expect6($valuesForKeyPath({ a:[null, { b:1 }, undefined] }, 'a.b')).is([1]) ;
            t.expect7(TSQualifier.EQ<any>('a.b', 1).validateValue({ a:[null, { b:1 }] })).true() ;
        }) ;
    }),

    TSTest.group("Edge cases — phone numbers validity", async (group) => {
        group.unary("PhoneValidity of wrong numbers", async (t) => {
            const FR = TSCountry.country('FR')!, DE = TSCountry.country('DE')!, US = TSCountry.country('US')!, LU = TSCountry.country('LU')! ;
            const cases:[string, TSCountry|null, PhoneValidity][] = [
                ['', null, PhoneValidity.WrongLength], ['   ', null, PhoneValidity.WrongLength], ['+', null, PhoneValidity.WrongLength],
                ['+33', null, PhoneValidity.WrongLength], ['0', FR, PhoneValidity.WrongLength],
                ['+3314524700', null, PhoneValidity.WrongLength], ['+331452470000', null, PhoneValidity.WrongLength], // used to be CountryNotFound
                ['+999123456789', null, PhoneValidity.CountryNotFound],
                ['+33 1 45 AB 70 00', null, PhoneValidity.MalformedNumber], ['+33145247000x', null, PhoneValidity.MalformedNumber],
                ['+33..145247000', null, PhoneValidity.MalformedNumber],
                ['145247000', FR, PhoneValidity.MissingTrunkCode], ['--33145247000', null, PhoneValidity.MalformedNumber], // was MissingTrunkCode before 1.8.14
                ['+33145247000', DE, PhoneValidity.BadCountryNumber], ['+12025550123', FR, PhoneValidity.BadCountryNumber],
                ['0145247000', FR, PhoneValidity.OK], ['00 33 1 45 24 70 00', null, PhoneValidity.OK], ['(+33) 1 45 24 70 00', null, PhoneValidity.OK],
                ['+33 (0)1 45 24 70 00', null, PhoneValidity.OK], ['+33-1-45-24-70-00', null, PhoneValidity.OK], ['＋33145247000', null, PhoneValidity.OK],
                ['+33 145247000', null, PhoneValidity.OK], ['+1 202 555 0123', US, PhoneValidity.OK],
                ['2735', LU, PhoneValidity.OK], ['+3522735', null, PhoneValidity.OK], ['273', LU, PhoneValidity.WrongLength], // a short national number used to be refused
            ] ;
            t.expect0(cases.filter(([s, c, v]) => TSPhoneNumber.validity(s, c) !== v).map(([s]) => s)).is([]) ;
            t.expect1(cases.filter(([s, c, v]) => (TSPhoneNumber.fromString(s, c) !== null) !== (v === PhoneValidity.OK)).map(([s]) => s)).is([]) ;
            t.expect2(TSPhoneNumber.interpret('+33', null)).is(PhoneValidity.WrongLength) ;
            // exampleNumber() used to return null once in 6 for France (a dummy refused by the phone plan) and 
            // to build its number with the first part of the dummy twice
            const examples = Array.from({ length:30 }, () => TSPhoneNumber.exampleNumber(FR)) ;
            t.expect3(examples.filter(e => !e || !e.standardNumber.startsWith('+33 ')).length).is(0) ;
            // toString() with a format removes the whole trunk code (only its first character used to be removed)
            t.expect4(TSPhoneNumber.fromString('+36306130210')?.toString('+(%d) %n')).is('+(36) 306130210') ;
        }) ;
    }),

    TSTest.group("Edge cases — TSInterval clone()", async (group) => {
        group.unary("a clone is an independent interval", async (t) => {
            const [a, b, c] = [new TSDate(2024, 1, 1), new TSDate(2024, 2, 1), new TSDate(2024, 3, 1)] ;
            for (const i of [new TSInterval(a, b), new TSInterval(null, b), new TSInterval(a, null), new TSInterval(null, null), new TSInterval(a, a)]) {
                const k = i.clone() ;
                t.expect(k !== i && k instanceof TSInterval && k.isEqual(i) && i.compare(k) === 0 && k.isValid === i.isValid && k.isEmpty === i.isEmpty, `${i}`).true() ;
                const [first, second] = [i.first, i.second] ;
                k.first = null ; k.second = c ;
                t.expect(i.first === first && i.second === second, `${i} unchanged`).true() ;
            }
            // first and second can be changed so that the interval is invalid: its clone() used to throw
            const i = new TSInterval(a, b) ;
            i.first = c ;
            const k = i.clone() ;
            t.expect0([k.isValid, k.first === c, k.second === b, k.isEqual(i)]).is([false, true, true, true]) ;
        }) ;
    }),

    TSTest.group("Edge cases — TSURL hostnames", async (group) => {
        group.unary("a hostname which starts with an invalid character is refused", async (t) => {
            // these urls used to give an empty hostname and an href which could not be parsed again ('https:///[.com/')
            t.expect0(['https://[.com/', 'https://].com/', 'https://:a.-com/', 'http://{x}/'].map(u => TSURL.url(u))).is([null, null, null, null]) ;
            t.expect1(() => TSURL.url('https://[.com/', { throwsError:true })).throws(/bad hostname/) ;
            t.expect2(TSURL.url('http://a.b{c/x')?.href).is('http://a.b/%7Bc/x') ;   // the end of a valid hostname is still the path
        }) ;
    }),
    TSTest.group("Edge cases — 1.8.14 review", async (group) => {
        group.unary("$datecompare() between a Date and a fractional timestamp", async (t) => {
            const d = new Date(2024, 0, 1, 0, 0, 0, 500) ;
            const ts = d.timestamp ;
            t.expect0([$datecompare(d, ts+0.9), $datecompare(ts+0.9, d), $datecompare(d, ts+0.5), $datecompare(d, ts+0.4)]).is([Ascending, Descending, Same, Descending]) ;
        }) ;
        group.unary("$equal() checks the keys of both objects or maps", async (t) => {
            t.expect0([$equal({a:undefined}, {b:1}), $equal({a:1}, {a:1, toString:2}), $equal({a:1}, {a:1, b:undefined})]).is([false, false, true]) ;
            t.expect1([$equal(new Map<string,any>([['a',undefined]]), new Map([['b',1]])), $equal(new Map([['a',1]]), new Map<string,any>([['a',1],['b',undefined]]))]).is([false, true]) ;
        }) ;
        group.unary("the false constant in fusion templates", async (t) => {
            const procedures = { f:() => '' } ;
            t.expect0(TSFusionTemplate.fromString('A{{*f(false)}}B', { procedures })).OK() ;
            t.expect1(TSFusionTemplate.fromString('A{{*f(fals)}}B', { procedures })).null() ;
        }) ;
        group.unary("TSData.fromString() honours its range", async (t) => {
            t.expect0(TSData.fromString('hello', null, 1, 3)?.toString()).is('el') ;
        }) ;
        group.unary("a lone day in English form", async (t) => {
            t.expect0(['5', '12'].map(s => $parsedate(s, TSDateForm.English)?.day)).is([5, 12]) ;
        }) ;
        group.unary("numeric timestamps are truncated and clamped", async (t) => {
            t.expect0([$components(1.5).second, $components(TSMinTimeStamp-1).second]).is([1, 0]) ;
            t.expect1([$secondFromTimestamp(TSMinTimeStamp-1), $hourFromTimestamp(TSMinTimeStamp-1)]).is([0, 0]) ;
            t.expect2([$dayOfYear(TSMaxTimeStamp+1e9), $weekOfYear(TSMaxTimeStamp+30*86400)]).is([$dayOfYear(TSMaxTimeStamp), $weekOfYear(TSMaxTimeStamp)]) ;
            t.expect3($dayOfWeekFromTimestamp(TSMinTimeStamp-1)).is($dayOfWeekFromTimestamp(TSMinTimeStamp)) ;
        }) ;
        group.unary("toLocaleString() uses the time zone offset of the date itself", async (t) => {
            // around the daylight saving time changes, whatever the local time zone of the tests
            for (const d of [new TSDate(2024,3,31,1,30,0), new TSDate(2024,10,27,1,30,0), new TSDate(2024,3,10,7,30,0), new TSDate(2024,11,3,6,30,0)]) {
                const u = d.toUTCDate() ;
                const local = new TSDate(u.getFullYear(), u.getMonth()+1, u.getDate(), u.getHours(), u.getMinutes(), u.getSeconds()) ;
                t.expect(d.toLocaleString(TSDateForm.ISO8601), `${d}`).is(local.toString(TSDateForm.ISO8601)) ;
            }
        }) ;
        group.unary("TSRangeSet from an array of indexes", async (t) => {
            t.expect0(new TSRangeSet([1, 5, 9])).is(new TSRangeSet([[1,1], [5,1], [9,1]])) ;
            t.expect1(new TSRangeSet([1, 2, 3, new TSRange(7, 2)])).is(new TSRangeSet([[1,3], [7,2]])) ;
        }) ;
        group.unary("$durationDescription() of a fractional duration", async (t) => {
            t.expect0($durationDescription(90.5)).is($durationDescription(90)) ;
            t.expect1([$durationDescription(Number.NaN), $durationDescription(-1), $durationDescription(Infinity)]).is(['', '', '']) ;
        }) ;
        group.unary("TSData.splice() with a source sharing its memory", async (t) => {
            const d = new TSData(Buffer.from([1,2,3,4])) ;
            t.expect0(Array.from(d.splice(1, 1, d))).is([1,1,2,3,4,3,4]) ;
            const e = new TSData(Buffer.from([1,2,3,4])) ;
            t.expect1(Array.from(e.splice(0, 1, e.mutableBuffer.subarray(1, 3)))).is([2,3,2,3,4]) ;
        }) ;
        group.unary("TSData.lastIndexOf() behaves like Buffer.lastIndexOf()", async (t) => {
            t.expect0(new TSData(Buffer.from([1,2])).lastIndexOf(new Uint8Array([1,2]), 0)).is(0) ;
            t.expect1(new TSData(Buffer.from([1,2,1,2])).lastIndexOf(new Uint8Array([1,2]), 1)).is(Buffer.from([1,2,1,2]).lastIndexOf(Buffer.from([1,2]), 1)) ;
            const d = new TSData(Buffer.from([1,2,3])) ; d.length = 1 ; // the capacity still holds [2,3]
            t.expect2(d.lastIndexOf(new Uint8Array([1,2]))).is(-1) ;
        }) ;
        group.unary("TSData setters check their offset", async (t) => {
            const d = new TSData(Buffer.from([1,2])) ;
            t.expect0(() => d.setUint8(-1, 9)).throws('TSData.set(-1) is not a valid offset.') ;
            t.expect1(() => d.setUint16(Number.NaN, 9)).throws() ;
            t.expect2(() => d.setUint32(1.5, 9)).throws() ;
            t.expect3(Array.from(d)).is([1,2]) ;
            d.setUint8(3, 9) ;
            t.expect4(Array.from(d)).is([1,2,0,9]) ;
        }) ;
        group.unary("an ArrayBuffer source is copied when asked", async (t) => {
            const ab = new ArrayBuffer(2) ;
            $bufferFromDataLike(ab, { forceCopy:true })[0] = 99 ;
            $uint8ArrayFromDataLike(ab, { forceCopy:true })[1] = 99 ;
            ($bytesFromDataLike(ab, { forceCopy:true }) as Buffer)[0] = 99 ;
            new TSData(ab).setUint8(1, 99) ;
            t.expect0(Array.from(new Uint8Array(ab))).is([0,0]) ;
            new TSData(ab, { dontCopySourceBuffer:true }).setUint8(1, 7) ;
            t.expect1(Array.from(new Uint8Array(ab))).is([0,7]) ;
        }) ;
        group.unary("$bytesFromDataLike() honours its interval", async (t) => {
            t.expect0(Array.from($bytesFromDataLike(Uint8Array.from([1,2,3,4]), { start:1, end:3 }))).is([2,3]) ;
            t.expect1(Array.from($bytesFromDataLike([1,2,3,4] as any, { start:1, end:3 }))).is([2,3]) ;
            t.expect2(Array.from($bytesFromDataLike([1,2,3,256] as any, { start:1, end:3 }))).is([2,3]) ; // only the interval is checked
        }) ;
        group.unary("$uint32ArrayFromUint8Array() gives unsigned values", async (t) => {
            t.expect0($uint32ArrayFromUint8Array(Uint8Array.from([0x80]), false, true)).is([0x80000000]) ;
            t.expect1($uint32ArrayFromUint8Array(Uint8Array.from([0xff,0xff,0xff,0xff,0xff,0xff,0xff]), false, true)).is([0xffffffff, 0xffffff00]) ;
            t.expect2($uint32ArrayFromUint8Array(Uint8Array.from([0xff,0xff,0xff,0xff,0xff,0xff,0xff]), true, true)).is([0xffffffff, 0xffffff]) ;
        }) ;
        group.unary("$random() with a fractional maximum", async (t) => {
            let outside = 0 ;
            for (let i = 0 ; i < 200 ; i++) { if ($random(2.5) > 1) { outside++ ; } }
            t.expect0(outside).is(0) ;
            t.expect1($random(0.5)).is(0) ;
        }) ;
        group.unary("$setCommonItializationVector() keeps a copy", async (t) => {
            const iv = Buffer.alloc(16, 1) ;
            $setCommonItializationVector(iv) ;
            iv[0] = 9 ;
            try { t.expect0($commonInitializationVectorCopy()[0]).is(1) ; }
            finally { $setCommonItializationVector() ; }
        }) ;
        group.unary("$env() substitution names follow the key rules", async (t) => {
            t.expect0($env("_X=1\nY=${_X}")).is({ _X:'1', Y:'1' }) ;
            t.expect1($env("A=1\nY=${A}", { underscoreMax:1 })).is({ A:'1', Y:'1' }) ;
            t.expect2($env("A=1\nY=${___A}")).null() ;
        }) ;
        group.unary("$env() restores its merge dictionary on an invalid line", async (t) => {
            const m = { OLD:'o' } ;
            t.expect0($env("NEW=1\nOLD=2\n1bad=3", { merge:m })).null() ;
            t.expect1(m).is({ OLD:'o' }) ;
        }) ;
        group.unary("timer delays are bounded by TIMER_MAX_DELAY", async (t) => {
            t.expect0(() => $timeout(Promise.resolve(1), Infinity, null)).throws(/must not exceed/) ;
            t.expect1(() => new TSCache({ sweepInterval:30*86400 })).throws(/must not exceed/) ;
            t.expect2(() => new TSRequest('http://localhost', { timeout:TIMER_MAX_DELAY+1 })).throws(/must not exceed/) ;
            let thrown = false ;
            try { await $sleep(Infinity) ; } catch { thrown = true ; }
            t.expect3(thrown).true() ;
        }) ;
        group.unary("TSColor.hsl() saturation uses the lightness", async (t) => {
            t.expect0(TSColor.rgb(153, 51, 51).hsl()).is([0, 50, 40]) ;
        }) ;
        group.unary("TSURL user info is percent-encoded like URL.username and URL.password", async (t) => {
            const list = ['http://%E0@host/', 'http://u%3Ax:pw@host/', 'http://us%E0r:p%ZZ@host/x', 'http://%c3%a0:%C3%A0@h/', 'http://à:é@h/',
                          'http://u:@h/', 'http://:p@h/', 'http://@h/', 'http://:@h/', 'http://a:b:c@h/', 'http://a@b@h/', 'http://a b;=[]|^:p"q@h/'] ;
            const errors:string[] = [] ;
            for (const u of list) {
                const tu = TSURL.url(u) ;
                if (!tu || tu.href !== new URL(u).href || $normalizeurl(tu) !== $normalizeurl(new URL(u))) { errors.push(u) ; }
            }
            t.expect0(errors).is([]) ;
            t.expect1(commons.$isurl('http://%E0@host/')).true() ;
            t.expect2(TSURL.url('http://u%3Ax:pw@host/')!.auth).is('u%3Ax:pw') ;
        }) ;
        group.unary("TSColor numeric value is unsigned and round-trips whatever the alpha is", async (t) => {
            t.expect0(TSColor.rgb(10, 20, 30, 0).toUnsigned()).is(0xff0a141e) ;
            const bad = [0, 100, 127, 128, 255].filter(a => { const c = TSColor.rgb(10, 20, 30, a) ; return +c < 0 || !TSColor.rgb(c.toNumber()).isEqual(c) ; }) ;
            t.expect1(bad).is([]) ;
        }) ;
        group.unary("TSPhoneNumber national numbers accept separators", async (t) => {
            const list = ['06.12.34.56.78', '06-12-34-56-78', '06 12 34 56 78', '(06) 12 34 56 78', '(0)6 12 34 56 78'] ;
            t.expect0(list.filter(n => TSPhoneNumber.validity(n, 'FR') !== PhoneValidity.OK)).is([]) ;
            const ref = TSPhoneNumber.fromString('0612345678', 'FR')!.standardNumber ;
            t.expect1(list.filter(n => TSPhoneNumber.fromString(n, 'FR')?.standardNumber !== ref)).is([]) ;
            t.expect2(TSPhoneNumber.validity('06..12.34.56.78', 'FR')).is(PhoneValidity.MalformedNumber) ;
        }) ;
        group.unary("TSCountry.countryForVATNumber() knows the VAT prefixes which are not ISO codes", async (t) => {
            t.expect0([TSCountry.countryForVATNumber('EL123456789')?.alpha2Code, TSCountry.countryForVATNumber('GR123456789')?.alpha2Code]).is(['GR', 'GR']) ;
        }) ;
        group.unary("$insp() with a null-prototype object or a non integer depth", async (t) => {
            t.expect0($insp({ d:Object.assign(Object.create(null), { a:1 }) })).is('{ d: [Object: null prototype] { a: 1 } }') ;
            t.expect1([$insp({ a:{ b:{ c:1 } } }, Infinity), $insp({ a:{ b:1 } }, 1.5), $insp({ a:{ b:1 } }, -1)]).is(['{ a: { b: { c: 1 } } }', '{ a: { b: 1 } }', '{ a: [Object] }']) ;
        }) ;
        group.unary("$map() does not modify its options object", async (t) => {
            const o = { unicity:TSUnicity.Equality } ;
            t.expect0($map([1, 1, 2], Object.freeze({ unicity:TSUnicity.Equality }))).is([1, 2]) ;
            t.expect1($map([1, 1, 2], o)).is([1, 2]) ;
            t.expect2(Object.keys(o)).is(['unicity']) ;
        }) ;
        group.unary("TSQualifier.IN() / NIN(): a null value means an absent or null value whatever the list size", async (t) => {
            const a:any[] = [{ k:null }, { k:'a' }, { k:'b' }, {}] ;
            const f = (q:TSQualifier<any>) => q.filterValues(a) ;
            t.expect0(f(TSQualifier.IN<any>('k', [null]))).is([a[0], a[3]]) ;
            t.expect1(f(TSQualifier.IN<any>('k', [null, 'a']))).is([a[0], a[1], a[3]]) ;
            t.expect2(f(TSQualifier.NIN<any>('k', [null]))).is([a[1], a[2]]) ;
            t.expect3(f(TSQualifier.NIN<any>('k', [null, 'a']))).is([a[2]]) ;
            t.expect4(f(TSQualifier.IN<any>('k', [null, 'a', 'b']))).is(a) ;
            t.expect5(f(TSQualifier.IN<any>('k', [null, undefined]))).is(f(TSQualifier.EQ<any>('k', null))) ;
        }) ;
        group.unary("$unit() with a float, NaN or infinite minimal/maximal unit or too many decimal places", async (t) => {
            t.expect0([$unit(5e6, { maximalUnit:1.5 }), $unit(5, { minimalUnit:NaN }), $unit(5e6, { maximalUnit:NaN }), $unit(5e24, { maximalUnit:Infinity })]).is(['5000.00 km', '5.00 m', '5.00 Mm', '5.00 Ym']) ;
            t.expect1([$unit(5e-3, { minimalUnit:-0.5 }), $unit(5e-3, { minimalUnit:Infinity }), $unit(5e3, { maximalUnit:-Infinity })]).is(['0.01 m', '0.01 m', '5000.00 m']) ;
            t.expect2($unit(1, { decimalPlaces:101 })).is((1).toFixed(100) + ' m') ;
        }) ;
        group.unary("TSList.toString() prints a null or undefined element as an empty string", async (t) => {
            t.expect0([new TSList<string|null>(['a', null, 'b']).toString(), new TSList<any>([undefined, 'a']).toString(), new TSList<any>(['a', null]).toString()]).is(['(a,,b)', '(,a)', '(a,)']) ;
            t.expect1(new TSList<any>([1, { toString:() => 'x' }]).toString()).is('(1,x)') ;
        }) ;
        group.unary("expect().gte() / lte() fail on uncomparable values", async (t) => {
            // deliberate failures on a throwaway unary test, with a muted output
            const u = new TSUnaryTest(new TSTestGroup("g", async () => {}), "u", async () => {}) ;
            const out:any = typeof process !== 'undefined' ? process.stdout : undefined, origLog = console.log, origWrite = out?.write ;
            let res:boolean[] = [] ;
            console.log = (() => {}) as any ; if (out) { out.write = () => true ; }
            try { res = [u.expect(NaN).gte(5), u.expect('abc').lte(5), u.expect(5).gte(NaN), u.expect(5).gte(5), u.expect(6).gte(5), u.expect(4).lte(5)] ; }
            finally { console.log = origLog ; if (out) { out.write = origWrite ; } }
            t.expect0(res).is([false, false, false, true, true, true]) ;
        }) ;
        group.unary("TSTestGroup.unary() does not modify its options object", async (t) => {
            const g = new TSTestGroup("g", async () => {}, { silent:true, stopOnFirstFail:true }) ;
            const o = { name:'x' } ;
            g.unary("u", async () => {}, o) ;
            t.expect0(o).is({ name:'x' }) ;
            t.expect1(() => g.unary("v", async () => {}, Object.freeze({ name:'y' }))).doesNotThrow() ;
        }) ;
        group.unary("dateByAdding(): years or months added after days going out of bounds give the bound", async (t) => {
            const x = new TSDate(2000, 6, 15) ;
            t.expect0(x.dateByAdding(-1, 0, 1e12).isEqual(TSDate.futureDate)).true() ;
            t.expect1(x.dateByAdding(1, 0, -1e12).isEqual(TSDate.pastDate)).true() ;
        }) ;
        group.unary("TSDate.fromEpoch() truncates the epoch on both sides of 2001", async (t) => {
            t.expect0([TSDate.fromEpoch(1.7)!.toEpoch(), TSDate.fromEpoch(978307201.7)!.toEpoch(), TSDate.fromEpoch(-1.7)!.toEpoch()]).is([1, 978307201, -1]) ;
            t.expect1(TSDate.fromEpoch(Infinity)!.isEqual(TSDate.futureDate)).true() ;
        }) ;
        group.unary("$components2date() refuses invalid milliseconds", async (t) => {
            const c = $components(0) ;
            t.expect0(() => $components2date(c, NaN)).throws(/^\$components2date\(\): milliseconds should be in 0\.\.\.999 range$/) ;
            t.expect1(() => $components2date(c, 1000)).throws((e:any) => e instanceof TSError) ;
            t.expect2($components2date(c, 999, true).getUTCMilliseconds()).is(999) ;
        }) ;
        group.unary("TSDate.toString() / toLocaleString() without format use the given locale's default format", async (t) => {
            const x = new TSDate(2000, 6, 15) ;
            t.expect0([x.toString(null, 'en'), x.toLocaleString(undefined, 'en')]).is([x.toString('', 'en'), x.toLocaleString('', 'en')]) ;
            t.expect1(x.toString(TSDateForm.Standard, 'en')).is(x.toString(TSDateForm.Standard)) ;
        }) ;
        group.unary("error messages of firstDateOfWeek(), tmpDirectory and new TSRangeSet(<float>)", async (t) => {
            t.expect0(() => new TSDate(2000, 6, 15).firstDateOfWeek(NaN)).throws(/^TSDate\.firstDateOfWeek\(\): /) ;
            t.expect1(() => new TSRangeSet(5.5)).throws(/^TSRangeSet\.constructor\(\): /) ;
            let m = '' ; try { TSDefaults.defaults().tmpDirectory ; } catch (e:any) { m = e.message ; }
            t.expect2(m === '' || m.startsWith('unavailable TSDefaults.tmpDirectory()')).true() ;
        }) ;
        group.unary("$partial() and $dict() accept number keys", async (t) => {
            t.expect0(commons.$partial({ 1:'a', b:2 }, { properties:[1] })).is([{ '1':'a' }, 1]) ;
            t.expect1(commons.$dict({ 1:'a', b:2 }, [1])).is({ '1':'a' }) ;
        }) ;
        group.unary("$transliterateCP() of a negative or non integer code point", async (t) => {
            t.expect0([$transliterateCP(-1), $transliterateCP(65.5), $transliterateCP(-1, true), $transliterateCP(65.5, true)]).is(['', '', null, null]) ;
        }) ;
        group.unary("$dataAspect() with partial options keeps the other defaults", async (t) => {
            const opts = { showLength:false } ;
            t.expect0($dataAspect(Uint8Array.from([1, 2]), opts)).is('Uint8Array [ 1, 2 ]') ;
            t.expect1(opts).is({ showLength:false }) ;
        }) ;
        group.unary("TSParser.define() of an invalid root node gives null and its errors", async (t) => {
            const e:string[] = [] ;
            t.expect0(TSParser.define({ _type:'int', _default:'abc' }, e)).null() ;
            t.expect1(e).is(["Parser type 'int' cannot have abc as default value"]) ;
        }) ;
        group.unary("TSCountry alpha codes conversions are trimmed and case insensitive, english months for IE", async (t) => {
            t.expect0([TSCountry.alpha2CodeForAlpha3Code(' fra '), TSCountry.alpha3CodeForAlpha2Code('fr'), TSCountry.alpha3CodeForAlpha2Code(null)]).is(['FR', 'FRA', null]) ;
            t.expect1(TSCountry.country('IE')!.locales.months.slice(8)).is(['September', 'October', 'November', 'December']) ;
        }) ;
        group.unary("TSHTMLTemplate refuses an unknown fusion type or context", async (t) => {
            t.expect0(() => new TSHTMLTemplate(Buffer.from('<fusion path="a" type="bogus">'))).throws(/^Malformed template structure : unknown type 'bogus'/) ;
            t.expect1(() => new TSHTMLTemplate(Buffer.from('<fusion path="a" context="zz">'))).throws((e:any) => e instanceof TSError) ;
        }) ;
        group.unary("$capacityForCount() of very large counts does not overflow", async (t) => {
            t.expect0([commons.$capacityForCount(1000), commons.$capacityForCount(1.5e9), commons.$capacityForCount(2**31)]).is([1536, 2250000128, 3221225728]) ;
        }) ;
        group.unary("LIKE and $sqllike() with a number pattern", async (t) => {
            t.expect0([{ k:5 }, { k:'5' }, { k:6 }].filterWithQualifier(TSQualifier.LIKE<any>('k', 5 as any))).is([{ k:5 }, { k:'5' }]) ;
            t.expect1($sqllike(15, 15 as any)).true() ;
        }) ;
        group.unary("$timeBetweenDates() numbers are always truncated and clamped TSDate timestamps", async (t) => {
            t.expect0([$timeBetweenDates(1.5, 0), $timeBetweenDates(1.5, new TSDate(0))]).is([-1, -1]) ;
            t.expect1([$timeBetweenDates(0, 1e20), $timeBetweenDates(0, new TSDate(1e20))]).is([TSMaxTimeStamp, TSMaxTimeStamp]) ;
        }) ;
        group.unary("$default() never gives inherited or unsafe keys", async (t) => {
            t.expect0([$default('constructor'), $default('hasOwnProperty'), $default('__proto__'), $default('toString')]).is([undefined, undefined, undefined, undefined]) ;
        }) ;
        group.unary("TSCrypto.crc32() of a null source is the empty data CRC", async (t) => {
            t.expect0([TSCrypto.crc32(null), TSCrypto.crc32(new Uint8Array(0)), TSCrypto.crc16(null)]).is([0, 0, 0]) ;
        }) ;
        group.unary("$password() refuses a non unsigned integer length", async (t) => {
            t.expect0(() => $password(NaN)).throws(/unsigned integer/) ;
            t.expect1(() => $password(3.5)).throws(/unsigned integer/) ;
            t.expect2($password(8).length).is(8) ;
        }) ;
        group.unary("$fullWriteBuffer() removes its temporary file when an atomic write fails", async (t) => {
            if ($inbrowser()) { return ; }
            const folder = $path($tmp(), `fts-atomic-${Date.now()}`) ;
            t.expect0($createDirectory(folder)).true() ;
            const e:string[] = [] ;
            // a non buffer source makes fs.writeSync() throw after the temporary file creation
            t.expect1($fullWriteBuffer($path(folder, 'a.bin'), { byteLength:4 } as any, { attomically:true, errors:e })).is([false, null]) ;
            const tmp = /unable to write file '(.+)' \(/.exec(e[0])?.[1] ;
            t.expect2([e.length, tmp?.startsWith(folder)]).is([1, true]) ;
            t.expect3($isfile(tmp)).false() ;
            $removeDirectory(folder, true) ;
        }) ;
        group.unary("TSParser.encode() gives the normalized form of leaf values", async (t) => {
            const p = TSParser.define({ c:'country', n:'number', b:'boolean', l:'language' })! ;
            t.expect0(p.encode({ c:250, n:'12', b:'yes', l:' FR ' })).is({ c:'FR', n:12, b:true, l:'fr' }) ;
            t.expect1(p.encode({ c:' fra ', n:3, b:false, l:'fr' })).is({ c:'FR', n:3, b:false, l:'fr' }) ;
            // without _normalizesKeys, dictionary keys are kept as they are given
            t.expect2(TSParser.define({ _keysType:'country', _valueItemsType:'country' })!.encode({ fra:'fra' })).is({ fra:'FR' }) ;
        }) ;
        group.unary("TSTest log() methods give their arguments one by one to $logterm()", async (t) => {
            const u = new TSUnaryTest(new TSTestGroup("g", async () => {}), "u", async () => {}) ;
            const logs:string[] = [], origLog = console.log ;
            console.log = ((s:string) => { logs.push(s) ; }) as any ;
            try { u.log('x', 'a', 'b') ; $logterm('    xab') ; }
            finally { console.log = origLog ; }
            t.expect0(logs.length === 0 || logs[0] === logs[1]).true() ;
        }) ;
        group.unary("$datetimeDescription() checks its time zone offset (in seconds)", async (t) => {
            t.expect0($datetimeDescription(0, 'date-time', 'en', 3630)).is($datetimeDescription(3630, 'date-time', 'en')) ;
            t.expect1(() => $datetimeDescription(0, 'date-time', 'en', 1e6)).throws(/time zone offset/) ;
            t.expect2(() => $datetimeDescription(0, 'date-time', 'en', 0.5)).throws(/time zone offset/) ;
            t.expect3(() => $datetimeDescription(0, 'date-time', 'en', Number.NaN)).throws(/time zone offset/) ;
            t.expect4($datetimeDescription(0, 'date-time', 'en', -64800)).is($datetimeDescription(-64800, 'date-time', 'en')) ;
        }) ;
        group.unary("$commonstats() of a missing file returns a fresh object (1.8.15)", async (t) => {
            if ($inbrowser()) { return ; }
            const missing = $commonstats('/no/such/path/xyz') ;
            missing.exists = true ;
            t.expect0($commonstats('/no/such/path/xyz').exists).false() ;
            t.expect1($commonstats(null).exists).false() ;
        }) ;
        group.unary("shared tables and the crypto provider are frozen (1.8.15)", async (t) => {
            const tables:any[] = [TSCrypto.TSCRC16ARCTable, TSCrypto.TSCRC32Table, TSCrypto.K256, TSCrypto.K512, TSCrypto.HSHA1, TSCrypto.HSHA224, TSCrypto.HSHA256, TSCrypto.HSHA384, TSCrypto.HSHA512,
                                  FoundationEncodingsAliases, FoundationEncodingsAliases[0], FoundationEncodingsAliases[0].aliases] ;
            t.expect0(tables.every(a => Object.isFrozen(a))).true() ;
            // a modification throws in strict mode or is ignored
            $setCryptoProvider({}) ;
            try { ($cryptoProvider() as any).randomUUID = () => 'x' ; } catch { /* strict mode */ }
            t.expect1(Object.isFrozen($cryptoProvider())).true() ;
            t.expect2($cryptoProvider()).is({}) ;
        }) ;
        group.unary("TSColor hexadecimal CSS output without the Number prototype extensions (1.8.15)", async (t) => {
            const c = TSColor.fromString('#AbC')! ;
            t.expect0(c.toString({ shortestCSS:true })).is('#abc') ;
            t.expect1(c.toString({ shortestCSS:true, uppercase:true })).is('#ABC') ;
            t.expect2(TSColor.fromString('rgba(10,200,30,0.5)')!.toString({ rgbaCSSLike:true })).is('#0ac81e80') ;
            t.expect3(TSColor.fromString('rgba(10,200,30,0.5)')!.toString({ rgbaCSSLike:true, uppercase:true })).is('#0AC81E80') ;
        }) ;
        group.unary("modules imported alone do not need the prototype extensions of the other modules (1.8.15)", async (t) => {
            if ($inbrowser()) { return ; }
            const alone = _moduleAlone ;
            const envSource = 'A=caf\\u00e9\nexport B="${A}!"' ;
            t.expect0(alone('env', `return m.$env(${JSON.stringify(envSource)}) ;`)[0]).is({ A:'café', B:'café!' }) ;
            const [uuids] = alone('crypto', 'return [m.$slowuuid(), m.$slowuuid(true)] ;') ;
            t.expect1(/^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/.test(uuids[0])).true() ;
            t.expect2(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(uuids[1])).true() ;
            t.expect3(alone('tscharset', 'return m.TSCharset.allCharsetNames() ;')[0]).is(TSCharset.allCharsetNames()) ;
            t.expect4(alone('utils', 'm.$hexadump(Buffer.from("hello")) ; return 0 ;')[1].includes('00000000 68 65 6C 6C 6F 00')).true() ;
            t.expect5(alone('tsdata', `return [require("util").inspect(m.TSData.fromString("AB")), m.TSData.fromString("AB \\n").removeTraillingNewLines().length,
                                               m.TSData.fromString("A \\n").removeTraillingSpaces().length, m.TSData.fromString("A\\n ").removeTraillingStrictSpaces().length] ;`)[0]).is(['<TSData 41 42>', 3, 1, 2]) ;
            t.expect6(alone('tsserver_endpoints', 'try { new m.TSServerEndPoint("/a^b", { GET:async () => {} }) ; return "" ; } catch (e) { return e.message ; }')[0]).is("TSServerEndPoint.constructor(): found forbidden character '\\u005E' in path '/a^b'.") ;
            t.expect7(alone('tstester', 'const t = new m.TSTester("x") ; t.addGroup("G1", async g => { g.unary("u", async () => {}) ; }) ; await t.dumpGroupsList() ; return 0 ;')[1].includes('0001 ')).true() ;
            t.expect8(alone('tscolor', 'return [m.TSColor.fromString("#AbC").toString({ shortestCSS:true, uppercase:true }), m.TSColor.fromString("rgba(10,200,30,0.5)").toString({ rgbaCSSLike:true })] ;')[0]).is(['#ABC', '#0ac81e80']) ;
            t.expect9(alone('data', 'return [Buffer.from([0xab, 1]).leafInspect(), new Uint8Array([0xab, 1]).buffer.leafInspect(), m.$encodeHexa([0xab, 1]), m.$encodeHexa(new Uint8Array([0xab, 1]), true)] ;')[0])
                .is(['<Buffer AB 01>', 'ArrayBuffer { [Uint8Contents]: <ab 01>, [byteLength]: 2 }', 'AB01', 'ab01']) ;
            t.expectA(alone('compare', 'const p = () => new Map([[1, "a"]]), q = () => new Set([1, 2]) ; return [m.$equal(p(), p()), m.$compare(p(), p()), m.$equal(q(), q()), m.$compare(q(), q())] ;')[0]).is([true, 0, true, 0]) ;
            t.expectB(alone('tsfusion', 'return m.TSFusionTemplate.fromString("{{set.length}}/{{map.keysArray}}/{{set#:[{{_index}}:{{self}}]}}/{{map#:{{_index}}:{{key}}={{value}};}}").fusionWithDataContext({ set:new Set([1, 2, 3]), map:new Map([["a", 1], ["b", 2]]) }, {}) ;')[0]).is('3/a,b/[0:1][1:2][2:3]/0:a=1;1:b=2;') ;
            t.expectC([alone('tsgeometry', 'return [m.$comformsToPoint({ x:1, y:2 }), m.$conformsToSize({ w:1 }), m.TSCompareSizes({ w:2, h:3 }, { w:1, h:6 })] ;')[0], alone('tsurl', 'return [m.TSURL.url("http://192.168.0.1:8080/a").hostname, m.TSURL.url("http://[::1]/").host, m.TSURL.url("http://999.1.1.1/")] ;')[0]]).is([[true, false, 0], ['192.168.0.1', '[::1]', null]]) ;
            t.expectD(alone('envcore', `return m.__parsenv(${JSON.stringify(envSource)}, {}, undefined) ;`)[0]).is({ A:'café', B:'café!' }) ;
            t.expectE(alone('tsrange', 'return [new m.TSRange(1, 3).compare(new m.TSRange(10, 3)), new m.TSRange(10, 3).compare(new m.TSRange(1, 3))] ;')[0]).is([Ascending, Descending]) ;
            t.expectF(alone('fs', 'const p = m.$temporarypath("log") ; return [Array.from(m.$extset([" .JSON", ".", "x", "X", "json"])), p.startsWith(require("os").tmpdir()), m.$ext(p)] ;')[0]).is([['json', 'x'], true, 'log']) ;
            t.expectG(alone('datecore', 'return [m.__jsDateTimestamp(new Date(2001, 0, 1, 0, 0, 1, 500)), m.__jsDateTimestamp(new Date(Number.NaN)), m.__isInvalidJsDate(new Date(Number.NaN)), "timestamp" in Date.prototype] ;')[0]).is([1, null, true, false]) ;
        }) ;
        group.unary("modules imported alone after the import cycles reduction (1.8.16)", async (t) => {
            if ($inbrowser()) { return ; }
            const alone = _moduleAlone ;
            // compare.ts without date.ts (Date.prototype.isEqual() absent): the Dates are still compared by their time
            t.expect0(alone('compare', `const { TSDate } = src('tsdate') ;
                                        return [m.$equal(new Date(1000), new Date(1000)), m.$equal(new Date(1000), new Date(2000)),
                                                m.$equal(new Date(2001, 0, 1), new TSDate(2001, 1, 1)), m.$equal(new TSDate(2001, 1, 1), new Date(2001, 0, 1)),
                                                'isEqual' in Date.prototype] ;`)[0]).is([true, false, true, true, false]) ;
            // tsdata.ts without fs.ts: the file methods throw an explicit TSError
            t.expect1(alone('tsdata', `const r = [] ;
                                       for (const f of [() => m.TSData.fromFile('x'), () => m.TSData.fromString('A').writeToFile('x'), () => m.TSData.fromString('A').fullWriteToFile('x')]) {
                                           try { f() ; r.push('') ; } catch (e) { r.push(e.constructor.name + ': ' + e.message) ; }
                                       }
                                       return r ;`)[0]).is([
                'TSError: TSData.fromFile(): the fs module is not loaded',
                'TSError: TSData.writeToFile(): the fs module is not loaded',
                'TSError: TSData.fullWriteToFile(): the fs module is not loaded'
            ]) ;
            // fs.ts, then tsdata.ts: fs registers its functions, the file methods work
            t.expect2(alone('fs', `const { TSData } = src('tsdata') ;
                                   const p = require('path').join(require('os').tmpdir(), 'foundation-ts-alone-' + process.pid + '.bin') ;
                                   const d = TSData.fromString('h\u00e9llo') ;
                                   const written = d.writeToFile(p), read = TSData.fromFile(p) ;
                                   require('fs').unlinkSync(p) ;
                                   return [written, read !== null && read.isEqual(d)] ;`)[0]).is([true, true]) ;
            // strings.ts alone still declares all its String methods
            t.expect3(alone('strings', `const s = '2024-01-02' ;
                                        return [s.isDate(), s.toTSDate()?.toIsoString(), '+33 1 23 45 67 89'.toPhoneNumber('FR')?.toString(),
                                                'https://a.b/'.isUrl(), 'Caf\u00e9'.ascii(), typeof s.toDate] ;`)[0])
                .is([true, '2024-01-02T00:00:00', '+33 123456789', true, 'Cafe', 'function']) ;
            // the *core leaf modules work alone
            t.expect4(alone('stringcore', `return [m.$ascii('\u00c9lan'), m.$normspaces(' a  b ')] ;`)[0]).is(['Elan', 'a b']) ;
            t.expect5(alone('numbercore', `return [m.$toint('12'), m.$toint('x', 5), m.$unsigned('-3', 7)] ;`)[0]).is([12, 5, 7]) ;
            t.expect6(alone('bytescore', `return Array.from(m.$decodeBase64('SGVsbG8=')) ;`)[0]).is([72, 101, 108, 108, 111]) ;
        }) ;
    }),
] ;
