import { $arraycompare, $arrayequal, $bytescompare, $bytesequal, $bytesorder, $compare, $datecompare, $dateorder, $equal, $mapequal, $numcompare, $numorder, $order, $setequal, $unorderedEqual, $versioncompare, $visualcompare, $visualequal, $visualorder } from "../src/compare";
import { $arrayBufferFromBytes } from "../src/data";
import "../src/array" ;
import "../src/date" ;
import "../src/mapset" ;
import { TSColor } from "../src/tscolor";
import { TSCouple } from "../src/tscouple";
import { TSData } from "../src/tsdata";
import { TSRange } from "../src/tsrange";
import { TSDate } from "../src/tsdate";
import { TSError } from "../src/tserrors";
import { TSTest } from "../src/tstester";
import { Ascending, Descending, Same, UINT_MAX } from "../src/types";

/**
 * Group name: 'compare'
 */

export const compareGroups = TSTest.group("Comparison functions", async (group) => {
    const S1 = "Texte accentué avec ça et c'est shön";
    const S2 = "Texte accentue avec ca et c'est shon";
    const S = "1966-04-13T12:05:22";
    const B1 = Buffer.from(S1, 'utf8');
    const B2 = Buffer.from(S2, 'utf8');
    const A = "1984-06-11";
    const AT = new TSDate(A);
    const D = new Date(1966, 3, 13, 12, 5, 22);
    const T = new TSDate(1966, 4, 13, 12, 5, 22);
    const DM = new Date(1966, 3, 13, 12, 5, 22, 10);

    group.unary("$datecompare() function", async(t) => {
        t.expect1($datecompare(S, D)).is(Same);
        t.expect2($datecompare(S, T)).is(Same);
        t.expect3($datecompare(T, D)).is(Same);
        t.expect4($datecompare(S, null)).undef();
        t.expect5($datecompare(null, null)).undef();
        t.expect6($datecompare(null, D)).undef();
        t.expect7($datecompare(A, D)).is(Descending);
        t.expect8($datecompare(T, A)).is(Ascending);
        t.expect9($datecompare(D, DM)).is(Ascending) ;
        t.expectA($datecompare(DM, D)).is(Descending) ;
        t.expectB($datecompare(T, DM)).is(Ascending) ;
        t.expectC($datecompare(DM, T)).is(Descending) ;
        t.expectD($datecompare(DM, Number.NaN)).undef() ;
        t.expectE($datecompare(T, Number.NaN)).undef() ;
        t.expectF($datecompare(Number.NaN, D)).undef() ;
        t.expectG($datecompare(undefined, D)).undef() ;
        t.expectH($datecompare(D, null)).undef() ;
        t.expectI($datecompare(T, null)).undef() ;
        t.expectJ($datecompare(null, T)).undef() ;
        t.expectK(DM.compare(D)).is(Descending) ; // internaly use $datecompare() 
        t.expectL(T.compare(DM)).is(Ascending) ;  // idem
        t.expectM(D.compare(T)).is(Same) ;        // idem
        t.expectN(T.compare(D)).is(Same) ;        // idem
        t.expectO(D.isEqual(T)).true() ;          // idem
        t.expectP(T.isEqual(D)).true() ;          // idem
        t.expectO(DM.isEqual(T)).false() ;        // idem
        t.expectP(T.isEqual(DM)).false() ;        // idem
    }) ;

    group.unary("$compare() function", async(t) => {
        t.expect1($compare(1, 1)).is(Same);
        t.expect2($compare(1, 2)).is(Ascending);
        t.expect3($compare(0, -2)).is(Descending);
        t.expect4($compare(0, Number.NaN)).toBeUndefined();
        t.expect5($compare(Number.NaN, Number.NaN)).toBeUndefined();
        t.expect6($compare(Number.NaN, 0)).toBeUndefined();
        t.expect7($compare(S1, S1)).is(Same);
        t.expect8($compare(S1, S2)).is(Descending);
        t.expect9($compare(B1, B1)).is(Same);
        t.expectA($compare(B1, B2)).is(Descending);
        t.expectB($compare($arrayBufferFromBytes(B1), $arrayBufferFromBytes(B1))).is(Same);
        t.expectC($compare($arrayBufferFromBytes(B1), $arrayBufferFromBytes(B2))).is(Descending);
        t.expectD($compare(T, D)).is(Same);
        t.expectE($compare(D, null)).toBeUndefined();
        t.expectF($compare(null, null)).toBeUndefined();
        t.expectG($compare(null, D)).toBeUndefined();
        t.expectH($compare(AT, D)).is(Descending);
        t.expectI($compare(T, AT)).is(Ascending);
        t.expectJ($compare(['A', 'B'], [])).is(Descending);
        t.expectK($compare(['A', 'B'], ['A', 'BBB'])).is(Ascending);
        t.expectL($compare([T, D], [D, T])).is(Same);
    }) ;

    group.unary("$order() function", async(t) => {
        t.expect1($order(1, 1)).is(Same);
        t.expect2($order(1, 2)).is(Ascending);
        t.expect3($order(0, -2)).is(Descending);
        t.expect4($order(0, Number.NaN)).is(Descending);
        t.expect5($order(Number.NaN, Number.NaN)).is(Same);
        t.expect6($order(Number.NaN, 0)).is(Ascending);
        t.expect7($order(S1, S1)).is(Same);
        t.expect8($order(S1, S2)).is(Descending);
        t.expect9($order(B1, B1)).is(Same);
        t.expectA($order(B1, B2)).is(Descending);
        t.expectB($order($arrayBufferFromBytes(B1), $arrayBufferFromBytes(B1))).is(Same);
        t.expectC($order($arrayBufferFromBytes(B1), $arrayBufferFromBytes(B2))).is(Descending);
        t.expectD($order(T, D)).is(Same);
        t.expectE($order(D, null)).is(Descending);
        t.expectF($order(null, null)).is(Same);
        t.expectG($order(null, D)).is(Ascending);
        t.expectH($order(AT, D)).is(Descending);
        t.expectI($order(T, AT)).is(Ascending);
        t.expectJ($order(['A', 'B'], [])).is(Descending);
        t.expectK($order(['A', 'B'], ['A', 'BBB'])).is(Ascending);
        t.expectL($order([T, D], [D, T])).is(Same);
        /**
         * since NaN is considered as a non defined value, everything is larger
         * or smaller than NaN
         */
        t.expectM($order(Number.NaN, Infinity)).is(Ascending);
        t.expectN($order(Infinity, Number.NaN)).is(Descending);
        t.expectO($order(-Infinity, Number.NaN)).is(Descending);
        t.expectP($order(-Infinity, Infinity)).is(Ascending);
        t.expectQ($order(-Infinity, -Infinity)).is(Same);
        t.expectR($order(Infinity, Infinity)).is(Same);
        t.expectS($order(Infinity, -Infinity)).is(Descending);
        t.expectT($order(Number.NaN, -Infinity)).is(Ascending);
        t.expectU($order(undefined, -Infinity)).is(Ascending);
        t.expectV($order(null, -Infinity)).is(Ascending);
        t.expectW($order(undefined, null)).is(Same);
        t.expectX($order(undefined, undefined)).is(Same);
    }) ;

    group.unary("$equal() function", async(t) => {
        t.expectA($equal(1, 1)).true();
        t.expectB($equal(1, 2)).false();
        t.expectC($equal(0, Number.NaN)).false();
        t.expectD($equal(Number.NaN, Number.NaN)).false();
        t.expectE($equal(Number.NaN, 0)).false();
        t.expectF($equal(S1, S1)).true();
        t.expectG($equal(B1, B1)).true();
        t.expectH($equal(B1, B2)).false();
        t.expectI($equal(['A', 'B'], [])).false();
        t.expectJ($equal(['A', 'B'], ['A', 'BBB'])).false();
        t.expectK($equal(['A', 727], ['A', 727])).true();
        t.expectL($equal([T, D], [D, T])).true();
        t.expectM($arrayequal([T, D], [D, T])).true();
        t.expectN($equal(new Set([A, T]), new Set([A, T]))).true();
    }) ;

    group.unary("$numcompare() function", async(t) => {
        t.expect1($numcompare(1, 1)).is(Same);
        t.expect2($numcompare(1, 2)).is(Ascending);
        t.expect3($numcompare(0, -2)).is(Descending);
        t.expect4($numcompare(0, Number.NaN)).undef();
        t.expect5($numcompare(Number.NaN, Number.NaN)).undef();
        t.expect6($numcompare(Number.NaN, 0)).undef();
        t.expect7($numcompare(-Infinity, 0)).is(Ascending);
        t.expect8($numcompare(0, Infinity)).is(Ascending);
        t.expect9($numcompare(-Infinity, Number.NaN)).undef();
        t.expectA($numcompare(Number.NaN, Infinity)).undef();
        t.expectA($numcompare(-Infinity, Infinity)).is(Ascending);
        t.expectB($numcompare(Infinity, -Infinity)).is(Descending);
        t.expectB($numcompare(Infinity, UINT_MAX)).is(Descending);
        t.expectC($numcompare(100, -Infinity)).is(Descending);
        t.expectD($numcompare(Infinity, Infinity)).is(Same);
        t.expectE($numcompare(-Infinity, -Infinity)).is(Same);
        // anything that is not a number is not comparable (no coercion)
        t.expectF($numcompare("5" as any, 3)).undef();
        t.expectG($numcompare(3, "5" as any)).undef();
        t.expectH($numcompare(undefined as any, 3)).undef();
        t.expectI($numcompare(null as any, null as any)).undef();
    }) ;

    group.unary("$versioncompare() function", async(t) => {
        t.expect1($versioncompare("1.10.0", "1.9.12")).is(Descending);
        t.expect2($versioncompare("1.2.3", "v1.2.3")).is(Same);
        t.expect3($versioncompare("1.2.0-beta.2", "1.2.0")).is(Ascending);
        t.expect4($versioncompare("1.2.0-rc.1", "1.2.0-beta.9")).is(Descending);
        t.expect5($versioncompare("1.2.3beta2", "1.2.3-beta.2")).is(Same);
        // an invalid version is sorted before all the valid ones
        t.expect6($versioncompare("abc", "0.0.1-dev")).is(Ascending);
        t.expect7($versioncompare(null, "")).is(Same);
        t.expect8($versioncompare("1.0", undefined)).is(Descending);
        t.expect9(["1.2.0", "1.10.0", "1.2.0-rc.1", "1.9.12", "1.2.0-alpha"].sort($versioncompare as any)).is(["1.2.0-alpha", "1.2.0-rc.1", "1.2.0", "1.9.12", "1.10.0"]);
    }) ;

    group.unary("$versioncompare() builds, invalid versions and order properties", async(t) => {
        const C = $versioncompare ;
        // builds only break the ties
        t.expect(C("1.2.3 build 45", "1.2.3 build 86"), 'b-1').is(Ascending);
        t.expect(C("1.2.3-beta.2+45", "1.2.3-beta.2+86"), 'b-2').is(Ascending);
        t.expect(C("1.2.3", "1.2.3 build 0"), 'b-3').is(Same);
        t.expect(C("1.2.3-rc.1+7", "1.2.3-rc.1+8"), 'b-4').is(Ascending);
        t.expect(C("1.2.3-rc.1+8", "1.2.3"), 'b-5').is(Ascending);
        t.expect(C("1.2.3 build 999", "1.2.4"), 'b-6').is(Ascending);
        t.expect(C("2.4 build 3", "2.4.0"), 'b-7').is(Descending);
        t.expect(C("3+1", "3"), 'b-8').is(Descending);
        t.expect(C("3+1", "3.0.0 (build 1)"), 'b-9').is(Same);
        t.expect(C("1.2.3+abc", "1.2.3"), 'b-10').is(Same);
        t.expect(C("1.2.3build45", "1.2.3-build.45"), 'b-11').is(Same);
        t.expect(C("1.2.3b45", "1.2.3build45"), 'b-12').is(Ascending);
        // invalid versions
        t.expect(C("v", "0.0.1"), 'i-1').is(Ascending);
        t.expect(C("1.0", "   "), 'i-2').is(Descending);
        t.expect(C("abc", ".x"), 'i-3').is(Same);
        t.expect(C(undefined, "1.2.3-beta.100"), 'i-4').is(Same);

        // symmetry and transitivity
        const sample = [null, "abc", "0.0.1-dev", "1.2.0-alpha", "1.2.0 beta", "1.2.0-beta.2", "1.2.0-rc.1", "1.2.0-rc.1+7",
                        "1.2.0", "1.2.0 build 0", "1.2.0 build 45", "1.2.0+86", "1.2.1-dev", "1.9.12", "v1.10.0", "Build 2.0"] ;
        let asym = 0, intrans = 0 ;
        for (let a of sample) { for (let b of sample) {
            if ((C(a, b) as number) !== (-(C(b, a) as number) || 0)) { asym++ ; }
            for (let c of sample) {
                if ((C(a, b) as number) <= 0 && (C(b, c) as number) <= 0 && (C(a, c) as number) > 0) { intrans++ ; }
            }
        }}
        t.expect(asym, 'symmetry').is(0);
        t.expect(intrans, 'transitivity').is(0);

        // a complete sort of a mixed list
        const mixed = ["1.2.0+86", "Build 2.0", "1.2.0 beta", "abc", "1.9.12", "1.2.0-rc.1+7", "1.2.0-alpha.3", "v1.10.0",
                       "1.2.0", "0.0.1-dev", "1.2.0-beta.2", "1.2.1-dev", "1.2.0 build 45", "1.2.0-alpha", "1.2.0-rc.1"] ;
        t.expect(mixed.sort(C as any), 'sort').is(["abc", "0.0.1-dev", "1.2.0-alpha", "1.2.0-alpha.3", "1.2.0 beta", "1.2.0-beta.2",
            "1.2.0-rc.1", "1.2.0-rc.1+7", "1.2.0", "1.2.0 build 45", "1.2.0+86", "1.2.1-dev", "1.9.12", "v1.10.0", "Build 2.0"]);
    }) ;

    group.unary("$numorder() function", async(t) => {
        t.expect1($numorder(2, 1)).is(Descending);
        t.expect2($numorder(-Infinity, 2)).is(Ascending);
        t.expect3($numorder(Number.NaN, -Infinity)).is(Ascending);
        // anything that is not a number is ordered like NaN (an undefined number)
        t.expect4($numorder(undefined as any, 3)).is(Ascending);
        t.expect5($numorder(3, "5" as any)).is(Descending);
        t.expect6($numorder("abc" as any, Number.NaN)).is(Same);
        t.expect7($numorder({} as any, null as any)).is(Same);
    }) ;

    group.unary("$visualequal() function", async(t) => {
        t.expect1($visualequal(123, '  \n123\t')).true() ;
        t.expect2($visualequal('Je ne sais pas pourquoi la pluie ©', '  JE\n ñe\t  SAIS PaS pourquoi là Pluie (c)\t\t\t')).true() ;
    }) ;

    group.unary("$visualcompare() and $visualorder() function", async(t) => {
        t.expect1($visualcompare(123, '  \n123\t')).is(Same) ;
        t.expect2($visualcompare('Je ne sais pas pourquoi la pluie ©', '  Je\n ne\t  SAIS PaS pourquoi là Pluie (c)\t\t\t')).is(Same) ;
        t.expect3($visualcompare(1421, '009999')).is(Descending) ;
        t.expect3($visualcompare('à plus tard', 'B minus')).is(Ascending) ;
    }) ;

    group.unary("$unorderedEqual() function", async(t) => {
        t.expect1($unorderedEqual(['a', 'b', 1, 33, null], [null, 'b', 1, 'a', 33])).true() ;
        t.expect2($unorderedEqual(['a', 'b', 1, 33, null], [null, 'b', 1, 'a', 33, 33])).false() ;
        // Set operands (covers the `instanceof Set` branches)
        t.expect3($unorderedEqual(new Set(['a', 'b', 'c']), ['c', 'b', 'a'])).true() ;
        t.expect4($unorderedEqual(['a', 'b'], new Set(['b', 'a']))).true() ;
        t.expect5($unorderedEqual(new Set(['a', 'b']), new Set(['a', 'b', 'c']))).false() ;
        // each element must be present the same number of times (the duplicates used to be ignored)
        t.expect6($unorderedEqual([1, 1, 2], [1, 2, 2])).false() ;
        t.expect7($unorderedEqual([1, 1, 2], [2, 1, 1])).true() ;
        t.expect8($unorderedEqual([1, 1, 2], new Set([1, 2]))).false() ;       // a Set has each element once
        t.expect9($unorderedEqual([Number.NaN, 0], [-0, Number.NaN])).true() ;  // SameValueZero, like Set.has()
        const o = { a:1 } ;
        t.expectA($unorderedEqual([o, 2], [2, o])).true() ;
        t.expectB($unorderedEqual([{ a:1 }], [{ a:1 }])).false() ;              // objects are compared by reference
        t.expectC($unorderedEqual([], new Set())).true() ;
        t.expectD($unorderedEqual('ab' as any, ['a', 'b'])).false() ;
    }) ;

    group.unary("$datecompare() — number vs string and non-dateable operands", async(t) => {
        // a is a bare timestamp number, b is a date string -> b gets promoted to TSDate,
        // then compared as timestamps (returns a defined Comparison, never throws)
        t.expect0($datecompare(0, "1970-01-01T00:00:00")).def() ;
        t.expect1($datecompare(10, "1970-01-01T00:00:00")).def() ;
        t.expect2($datecompare(-5, "1970-01-01T00:00:10")).def() ;
        // neither operand is dateable -> undefined (final fall-through)
        t.expect3($datecompare(true as any, false as any)).undef() ;
    }) ;

    group.unary("$bytesorder() / $visualorder() functions", async(t) => {
        t.expect0($bytesorder(B1, B1)).is(Same) ;
        t.expect1($bytesorder(B2, B1)).is(Ascending) ;
        t.expect2($bytesorder(B1, B2)).is(Descending) ;
        t.expect3($bytesorder(null, B1)).is(Ascending) ;
        t.expect4($bytesorder(B1, null)).is(Descending) ;
        t.expect5($bytesorder(null, null)).is(Same) ;

        t.expect6($visualorder('abc', 'abc')).is(Same) ;
        t.expect7($visualorder(' ABC ', 'abc')).is(Same) ;         // visual normalisation
        t.expect8($visualorder('a', 'b')).is(Ascending) ;
        t.expect9($visualorder('b', 'a')).is(Descending) ;
        t.expectA($visualorder(null, 'a')).is(Ascending) ;
        t.expectB($visualorder('a', null)).is(Descending) ;
    }) ;

    group.unary("$order() throws on incomparable operands", async(t) => {
        t.expect0(() => $order({ a:1 }, { b:2 })).throws(/Impossible to order/) ;
    }) ;

    group.unary("comparison functions — remaining branches", async(t) => {
        const U1 = new URL('http://host/a') ;
        const U1b = new URL('http://host/a') ;
        const U2 = new URL('http://host/b') ;
        const ba = Buffer.from([1, 2, 3]) ;

        // $numorder identity shortcut
        t.expect0($numorder(3, 3)).is(Same) ;

        // $datecompare identity + number/number shortcuts
        t.expect1($datecompare(D, D)).is(Same) ;
        t.expect2($datecompare(5, 9)).is(Ascending) ;

        // $arraycompare
        t.expect3($arraycompare(null, [1])).undef() ;
        t.expect4($arraycompare(ba as any, ba as any)).is(Same) ;   // identity

        // $dateorder (all four outcomes)
        t.expect5($dateorder(T, D)).is(Same) ;
        t.expect6($dateorder(D, null)).is(Descending) ;
        t.expect7($dateorder(null, D)).is(Ascending) ;
        t.expect8($dateorder(null, null)).is(Same) ;

        // $bytescompare
        t.expect9($bytescompare(B1, null)).undef() ;
        t.expectA($bytescompare(ba, ba)).is(Same) ;                 // identity
        t.expectB($bytescompare(Buffer.from([1]), Buffer.from([1, 2]))).is(Ascending) ; // a shorter
        t.expect($bytescompare(Buffer.from([1, 2]), Buffer.from([1, 2])), 'bc-eq').is(Same) ; // equal, distinct refs
        t.expect($bytescompare(Buffer.from([1, 2, 3]), Buffer.from([1, 2])), 'bc-longer').is(Descending) ; // a longer

        // $compare: URL/URL, plain Uint8Array, other ArrayBuffer views
        t.expectC($compare(U1, U2)).is(Ascending) ;
        t.expectD($compare(U1, U1b)).is(Same) ;
        t.expectE($compare(new Uint8Array([1]), new Uint8Array([2]))).is(Ascending) ;
        t.expectF($compare(new Int8Array([1]), new Int8Array([2]))).is(Ascending) ;

        // $visualcompare branches
        t.expectG($visualcompare(null, 'x')).undef() ;
        const obj = { toString:() => 'z' } ;
        t.expectH($visualcompare(obj, obj)).is(Same) ;              // identity
        t.expectI($visualcompare(U1, U2)).is(Ascending) ;
        t.expectJ($visualcompare(5, '5')).is(Same) ;                // equal after stringify
        t.expect($visualcompare('x', 5), 'vc-b-nonstr').is(Descending) ; // b needs stringification ('X' > '5')

        // $bytesequal branches
        t.expectK($bytesequal(ba, ba)).true() ;                     // identity
        t.expectL($bytesequal(null, ba)).false() ;
        t.expectM($bytesequal(Buffer.from([1]), Buffer.from([1, 2]))).false() ; // length mismatch
        t.expectN($bytesequal(Buffer.from([1]), Buffer.from([2]))).false() ;    // byte mismatch

        // $equal URL/URL
        t.expectO($equal(U1, U1b)).true() ;
        t.expectP($equal(U1, U2)).false() ;

        // $arrayequal / $mapequal / $setequal / $unorderedEqual identity & null
        const arr = [1, 2] ; const map = new Map([['a', 1]]) ; const set = new Set([1]) ;
        t.expectQ($arrayequal(arr, arr)).true() ;
        t.expectR($arrayequal(null, arr)).false() ;
        t.expectS($mapequal(map, map)).true() ;
        t.expectT($mapequal(null, map)).false() ;
        t.expectU($mapequal(new Map([['a', 1]]), new Map([['a', 1], ['b', 2]]))).false() ; // b larger
        t.expectV($setequal(set, set)).true() ;
        t.expectW($unorderedEqual(arr, arr)).true() ;
        t.expectX($unorderedEqual(null, arr)).false() ;
    }) ;

    group.unary("$compare() between binary data and another kind of object (1.8.13)", async(t) => {
        const d = new TSData(Buffer.from([1, 2, 3])) ;
        const pairs:[any, string][] = [
            [Buffer.from([1, 2, 3]), 'Buffer'], [Buffer.from([1, 2, 4]), 'greater Buffer'], [new Uint8Array([1, 2]), 'shorter Uint8Array'],
            [new Uint8Array([1, 2, 3]).buffer, 'ArrayBuffer'],
        ] ;
        // a Buffer first used to throw a TypeError (Buffer.prototype.compare() refuses a TSData)
        for (const [b, label] of pairs) {
            t.expect($compare(b, d), label).is(-($compare(d, b) as number) || 0) ;
        }
        t.expect0($compare(Buffer.from([1, 2, 3]), d)).is(Same) ;
        t.expect1($compare(Buffer.from([1, 2, 4]), d)).is(Descending) ;
        t.expect2($compare(new Uint8Array([1, 2]), d)).is(Ascending) ;
        // still not comparable: no exception
        t.expect3($compare(Buffer.from([1, 2]), [1, 2])).undef() ;
        t.expect4($compare(Buffer.from([1, 2]), { a:1 })).undef() ;
        t.expect5($compare(Buffer.from([1, 2]), new Date())).undef() ;
        t.expect6($compare(new ArrayBuffer(2), 'ab')).undef() ;
        // binary data between themselves: unchanged
        t.expect7($compare(Buffer.from([1, 2]), new Uint8Array([1, 3]))).is(Ascending) ;
        t.expect8($compare(Buffer.from([1, 2]), Buffer.from([1, 2]))).is(Same) ;
    }) ;

    group.unary("$equal() / $compare() are symmetric between an array and an object (1.8.13)", async(t) => {
        const inverse = (c:any) => c === Ascending ? Descending : (c === Descending ? Ascending : c) ;
        const data = new TSData(Buffer.from([0, 1, 2])) ;
        const arrays:any[] = [[0, 1, 2], [0, 1], [0, 1, 2, 3], [0, 1, 3], [0, 0, 255], []] ;
        for (let i = 0 ; i < arrays.length ; i++) {
            const a = arrays[i] ;
            t.expect($equal(a, data), `$equal(array#${i}, data)`).is($equal(data, a)) ;
            t.expect($compare(a, data), `$compare(array#${i}, data)`).is(inverse($compare(data, a))) ;
        }
        // 1.8.14: a plain array holding a non byte element throws a TSError in both orders (TSData decides)
        const isTSError = (e:any) => e instanceof TSError ;
        const malformed:any[] = [[256, 1, 2], [0, 1, 2.7], ['0', 1, 2], [-1], [Number.NaN], [0, null]] ;
        for (let i = 0 ; i < malformed.length ; i++) {
            const a = malformed[i] ;
            t.expect(() => $equal(a, data), `$equal(malformed#${i}, data)`).throws(isTSError) ;
            t.expect(() => $equal(data, a), `$equal(data, malformed#${i})`).throws(isTSError) ;
            t.expect(() => $compare(a, data), `$compare(malformed#${i}, data)`).throws(isTSError) ;
            t.expect(() => $compare(data, a), `$compare(data, malformed#${i})`).throws(isTSError) ;
        }
        t.expect0($equal([0, 1, 2], data)).true() ;
        t.expect1($compare([0, 1, 2], data)).is(Same) ;
        t.expect2($compare([0, 1], data)).is(Ascending) ;
        t.expect3($compare([0, 1, 3], data)).is(Descending) ;
        t.expect4(() => $compare([256, 1, 2], data)).throws(/TSData\.compare\(\): element #0 \(256\) is not a byte/) ;
        t.expect5(() => $equal([256, 1, 2], data)).throws(/TSData\.isEqual\(\): element #0 \(256\) is not a byte/) ;
        // unchanged with the objects which do not compare themselves with arrays
        const objects:any[] = [new Date(2024, 0, 1), new TSDate(2024, 1, 1), new Set([1]), new Map([[1, 1]]), new TSRange(0, 3), new TSCouple(1, 2), TSColor.rgb(1, 2, 3)] ;
        for (let i = 0 ; i < objects.length ; i++) {
            const o = objects[i] ;
            t.expect($equal([1], o), `$equal([1], object#${i})`).false() ;
            t.expect($equal(o, [1]), `$equal(object#${i}, [1])`).false() ;
            t.expect($compare([1], o), `$compare([1], object#${i})`).undef() ;
            t.expect($compare(o, [1]), `$compare(object#${i}, [1])`).undef() ;
        }
        // arrays with arrays: unchanged
        t.expect6($equal([1, 2], [1, 2])).true() ;
        t.expect7($compare([1, 2], [1, 3])).is(Ascending) ;
        t.expect8($compare([1, 2, 3], [1, 2])).is(Descending) ;
        // a typed array is never equal to a number[]
        t.expect9($equal(Buffer.from([1, 2]), [1, 2])).false() ;
        t.expectA($equal([1, 2], Buffer.from([1, 2]))).false() ;
        t.expectB($equal(Uint8Array.from([1, 2]), [1, 2])).false() ;
        t.expectC($equal([1, 2], Uint8Array.from([1, 2]))).false() ;
        t.expectD($compare([1, 2], Buffer.from([1, 2]))).undef() ;
        t.expectE($compare([1, 2], Uint8Array.from([1, 2]))).undef() ;
        t.expectF($compare(Uint8Array.from([1, 2]), [1, 2])).undef() ;
    }) ;

    // 1.8.14: a plain array holding a non byte element throws a TSError (it returned false / undefined)
    group.unary("$bytescompare() / $bytesequal() with plain arrays holding non bytes (1.8.13, throws since 1.8.14)", async(t) => {
        const nb = (fn:string, i:number, v:string) => (e:any) => e instanceof TSError && e.message === `${fn}: element #${i} (${v}) is not a byte (an integer from 0 to 255).` ;
        const EQ = '$bytesequal()', CMP = '$bytescompare()' ;
        const x = [1, 256] as any ;
        t.expect0(() => $bytesequal([256] as any, [256] as any)).throws(nb(EQ, 0, '256')) ;
        t.expect1(() => $bytesequal([0, 1.5] as any, [0, 1.5] as any)).throws(nb(EQ, 1, '1.5')) ;
        t.expect2(() => $bytesequal(x, x)).throws(nb(EQ, 1, '256')) ;
        t.expect3($bytesequal([1, 2] as any, [1, 2] as any)).true() ;
        t.expect4($bytesequal([1, 2] as any, Uint8Array.from([1, 2]))).true() ;
        t.expect5(() => $bytesequal([1, 258] as any, Uint8Array.from([1, 2]))).throws(nb(EQ, 1, '258')) ;
        t.expect6(() => $bytescompare([256] as any, [0] as any)).throws(nb(CMP, 0, '256')) ;
        t.expect7(() => $bytescompare([1, 2] as any, [2, 300] as any)).throws(nb(CMP, 1, '300')) ;
        t.expect8(() => $bytescompare(x, x)).throws(nb(CMP, 1, '256')) ;
        t.expect9($bytescompare([1, 2] as any, [1, 3] as any)).is(Ascending) ;
        t.expectA($bytescompare(Uint8Array.from([1, 2, 3]), [1, 2] as any)).is(Descending) ;
        t.expectB(() => $bytescompare([0, 1, 2] as any, [0, 1, 2, 256] as any)).throws(nb(CMP, 3, '256')) ; // beyond the common part
        t.expectC($bytesequal(null, null)).true() ;
        const u = Uint8Array.from([1, 2]) ;
        t.expectD($bytescompare(u, u)).is(Same) ;
        t.expectE($bytesequal(u, u)).true() ;
    }) ;

    group.unary("$bytescompare() / $bytesequal() check every element of each plain array (1.8.14)", async(t) => {
        const nb = (fn:string, i:number, v:string) => (e:any) => e instanceof TSError && e.message === `${fn}: element #${i} (${v}) is not a byte (an integer from 0 to 255).` ;
        const desc = (v:any) => typeof v === 'string' ? `'${v}'` : String(v) ;
        const bad:any[] = [-1, 256, 1.5, Number.NaN, '1', null, undefined, {}] ;
        const fns:[string, (a:any, b:any) => any][] = [['$bytesequal()', $bytesequal], ['$bytescompare()', $bytescompare]] ;
        const others:any[] = [[0, 1, 2], [9, 9, 9], [0], [0, 1, 2, 3, 4], [], Uint8Array.from([0, 1, 2]), Buffer.from([7]), new Uint8Array(0)] ;
        let n = 0 ;
        for (const [fn, f] of fns) {
            for (const v of bad) {
                for (const pos of [0, 2, 4]) { // first, middle, last position
                    const a:any[] = [0, 1, 2, 3, 4] ; a[pos] = v ;
                    for (const o of others) {
                        t.expect(() => f(a, o), `${fn}-a-${desc(v)}-${pos}-${n}`).throws(nb(fn, pos, desc(v))) ;
                        t.expect(() => f(o, a), `${fn}-b-${desc(v)}-${pos}-${n}`).throws(nb(fn, pos, desc(v))) ;
                        n++ ;
                    }
                    t.expect(() => f(a, a), `${fn}-same-${desc(v)}-${pos}`).throws(nb(fn, pos, desc(v))) ;
                }
            }
            // the first argument is checked first, then the second one
            t.expect(() => f([0, 300], [-1, 0]), `${fn}-order`).throws(nb(fn, 1, '300')) ;
            t.expect(() => f([0, 1], [0, 1, 2, -1]), `${fn}-longer`).throws(nb(fn, 3, '-1')) ;
            t.expect(() => f([5, 1, 2, -1], [0]), `${fn}-afterdiff`).throws(nb(fn, 3, '-1')) ;
        }
        // valid arrays and typed arrays still work
        t.expect0($bytesequal([0, 255] as any, [0, 255] as any)).true() ;
        t.expect1($bytesequal([0, 255] as any, Buffer.from([0, 255]))).true() ;
        t.expect2($bytesequal(Uint8Array.from([0, 255]), [0, 254] as any)).false() ;
        t.expect3($bytesequal([] as any, new Uint8Array(0))).true() ;
        t.expect4($bytesequal([0] as any, [0, 1] as any)).false() ;
        t.expect5($bytescompare([0, 255] as any, Buffer.from([0, 255]))).is(Same) ;
        t.expect6($bytescompare([0, 254] as any, [0, 255] as any)).is(Ascending) ;
        t.expect7($bytescompare(Uint8Array.from([1]), [0, 255] as any)).is(Descending) ;
        t.expect8($bytescompare([] as any, [] as any)).is(Same) ;
        t.expect9($bytescompare(Buffer.from([1, 2]), Uint8Array.from([1, 2]))).is(Same) ;
        t.expectA($bytesequal(Buffer.from([1, 2]), Uint8Array.from([1, 3]))).false() ;
        // null / undefined are unchanged (no check of the other argument)
        t.expectB($bytesequal(null, [256] as any)).false() ;
        t.expectC($bytescompare([256] as any, undefined)).undef() ;
        t.expectD($bytesorder(null, [256] as any)).is(Ascending) ;
        t.expectE(() => $bytesorder([256] as any, [0] as any)).throws(nb('$bytescompare()', 0, '256')) ;
    }) ;

    // 1.8.14: only byte containers are accepted. A plain array is always checked first, whatever the other argument
    group.unary("$bytesequal() / $bytescompare() / $bytesorder() only accept byte containers (1.8.14)", async(t) => {
        const nb = (fn:string, i:number, v:string) => (e:any) => e instanceof TSError && e.message === `${fn}: element #${i} (${v}) is not a byte (an integer from 0 to 255).` ;
        const impossible = (e:any) => e instanceof TSError && e.message === 'Impossible to order elements A and B' ;
        const eq = $bytesequal as (a:any, b:any) => boolean ;
        const cmp = $bytescompare as (a:any, b:any) => any ;
        const ord = $bytesorder as (a:any, b:any) => any ;
        const nonContainers:[string, any][] = [
            ['0', 0], ['5', 5], ['NaN', Number.NaN], ["''", ''], ["'a'", 'a'], ['true', true], ['false', false], ['{}', {}],
            ['array-like', { length:2, 0:1, 1:2 }], ['function', (x:any, y:any) => x + y], ['Symbol', Symbol('s')], ['BigInt', BigInt(10)],
            ['Date', new Date(0)], ['RegExp', /a/], ['Map', new Map([[1, 2]])], ['Set', new Set([1, 2])],
            ['Int8Array', Int8Array.of(1, 2)], ['Uint16Array', Uint16Array.of(1, 2)], ['Int16Array', Int16Array.of(1, 2)],
            ['Uint32Array', Uint32Array.of(1, 2)], ['Int32Array', Int32Array.of(1, 2)], ['Float32Array', Float32Array.of(1, 2)],
            ['Float64Array', Float64Array.of(1, 2)], ['BigInt64Array', BigInt64Array.of(BigInt(1))],
        ] ;
        const containers:[string, any][] = [
            ['[1,2]', [1, 2]], ['[]', []], ['Uint8Array', Uint8Array.of(1, 2)], ['empty Uint8Array', new Uint8Array(0)],
            ['Buffer', Buffer.from([1, 2])], ['ArrayBuffer', Uint8Array.of(1, 2).buffer], ['TSData', new TSData(Buffer.from([1, 2]))],
            ['Uint8ClampedArray', Uint8ClampedArray.of(1, 2)], ['DataView', new DataView(Uint8Array.of(1, 2).buffer)],
        ] ;
        for (const [n, v] of nonContainers) {
            // never equal, even to itself, never comparable, never orderable
            t.expect(eq(v, v), `nc-eq-same-${n}`).false() ;
            t.expect(cmp(v, v), `nc-cmp-same-${n}`).undef() ;
            t.expect(() => ord(v, v), `nc-ord-same-${n}`).throws(impossible) ;
            for (const [m, w] of [...containers, ...nonContainers]) {
                if (v === w) { continue ; }
                t.expect(eq(v, w), `nc-eq-${n}-${m}`).false() ;
                t.expect(eq(w, v), `nc-eq-${m}-${n}`).false() ;
                t.expect(cmp(v, w), `nc-cmp-${n}-${m}`).undef() ;
                t.expect(cmp(w, v), `nc-cmp-${m}-${n}`).undef() ;
                t.expect(() => ord(v, w), `nc-ord-${n}-${m}`).throws(impossible) ;
                t.expect(() => ord(w, v), `nc-ord-${m}-${n}`).throws(impossible) ;
            }
            // null and undefined are unchanged
            t.expect(eq(null, v), `nc-eq-null-${n}`).false() ;
            t.expect(cmp(v, undefined), `nc-cmp-undef-${n}`).undef() ;
            t.expect(ord(null, v), `nc-ord-null-${n}`).is(Ascending) ;
            t.expect(ord(v, undefined), `nc-ord-undef-${n}`).is(Descending) ;
        }

        // a malformed plain array throws in both positions, whatever the other argument
        const bad = [1, 256] ;
        for (const [m, w] of [['same', bad] as [string, any], ...containers, ...nonContainers]) {
            t.expect(() => eq(bad, w), `bad-eq-a-${m}`).throws(nb('$bytesequal()', 1, '256')) ;
            t.expect(() => eq(w, bad), `bad-eq-b-${m}`).throws(nb('$bytesequal()', 1, '256')) ;
            t.expect(() => cmp(bad, w), `bad-cmp-a-${m}`).throws(nb('$bytescompare()', 1, '256')) ;
            t.expect(() => cmp(w, bad), `bad-cmp-b-${m}`).throws(nb('$bytescompare()', 1, '256')) ;
            t.expect(() => ord(bad, w), `bad-ord-a-${m}`).throws(nb('$bytescompare()', 1, '256')) ;
            t.expect(() => ord(w, bad), `bad-ord-b-${m}`).throws(nb('$bytescompare()', 1, '256')) ;
        }
        t.expect0(eq(null, null)).true() ;
        t.expect1(eq(undefined, undefined)).true() ;
        t.expect2(eq(null, undefined)).false() ;
        t.expect3(cmp(null, null)).undef() ;
        t.expect4(ord(null, undefined)).is(Same) ;
        t.expect5(ord(null, bad)).is(Ascending) ;
        t.expect6(ord(bad, null)).is(Descending) ;
    }) ;

    group.unary("$bytesequal() / $bytescompare() / $bytesorder() between every kind of byte container (1.8.14)", async(t) => {
        const eq = $bytesequal as (a:any, b:any) => boolean ;
        const cmp = $bytescompare as (a:any, b:any) => any ;
        const ord = $bytesorder as (a:any, b:any) => any ;
        const inv = (c:any) => c === Same ? Same : (c === Ascending ? Descending : Ascending) ;
        const kinds:[string, (b:number[]) => any][] = [
            ['array', b => [...b]],
            ['Uint8Array', b => Uint8Array.from(b)],
            ['unaligned Uint8Array', b => { const u = new Uint8Array(b.length + 1) ; u.set(b, 1) ; return u.subarray(1) ; }],
            ['Buffer', b => Buffer.from(b)],
            ['ArrayBuffer', b => Uint8Array.from(b).buffer],
            ['TSData', b => new TSData(Buffer.from(b))],
            ['TSData with a larger capacity', b => { const d = new TSData(b.length + 50) ; d.appendBytes(b as any) ; d.appendBytes([7, 7] as any) ; d.length = b.length ; return d ; }],
            ['Uint8ClampedArray', b => Uint8ClampedArray.from(b)],
            ['DataView', b => { const u = new Uint8Array(b.length + 3) ; u.set(b, 3) ; return new DataView(u.buffer, 3, b.length) ; }],
        ] ;
        if (typeof SharedArrayBuffer === 'function') {
            kinds.push(['SharedArrayBuffer', b => { const s = new SharedArrayBuffer(b.length) ; new Uint8Array(s).set(b) ; return s ; }]) ;
        }
        const big:number[] = [] ; for (let i = 0 ; i < 1000 ; i++) { big.push((i * 7) % 256) ; }
        const changed = (i:number, v:number) => { const c = [...big] ; c[i] = v ; return c ; } ;
        const cases:[string, number[], number[], number][] = [
            ['equal', [1, 2, 3], [1, 2, 3], Same],
            ['prefix', [1, 2], [1, 2, 3], Ascending],
            ['different byte', [1, 2, 4], [1, 2, 3], Descending],
            ['empty', [], [], Same],
            ['empty prefix', [], [0], Ascending],
            ['first byte', [255], [0, 0], Descending],
            ['big equal', big, [...big], Same],
            ['big prefix', big.slice(0, 999), big, Ascending],
            ['big middle byte', changed(500, 255), big, Descending],
            ['big last byte', big, changed(999, 255), Ascending],
        ] ;
        for (const [ka, fa] of kinds) {
            for (const [kb, fb] of kinds) {
                for (const [c, x, y, expected] of cases) {
                    const a = fa(x), b = fb(y), n = `${ka}-${kb}-${c}` ;
                    t.expect(eq(a, b), `eq-${n}`).is(expected === Same) ;
                    t.expect(eq(b, a), `eq-rev-${n}`).is(expected === Same) ;
                    t.expect(cmp(a, b), `cmp-${n}`).is(expected) ;
                    t.expect(cmp(b, a), `cmp-rev-${n}`).is(inv(expected)) ;
                    t.expect(ord(a, b), `ord-${n}`).is(expected) ;
                }
            }
            const a = fa([1, 2]) ;
            t.expect(eq(a, a), `eq-same-${ka}`).true() ;
            t.expect(cmp(a, a), `cmp-same-${ka}`).is(Same) ;
        }
        // only the logical bytes of a TSData are compared
        const d = new TSData(100) ; d.appendBytes([1, 2, 3] as any) ;
        t.expect0(eq(d, [1, 2, 3])).true() ;
        t.expect1(cmp(d, Uint8Array.of(1, 2, 3, 0))).is(Ascending) ;
        d.length = 2 ;
        t.expect2(eq(d, [1, 2])).true() ;
        t.expect3(cmp(d, [1, 2, 3])).is(Ascending) ;
        // a detached ArrayBuffer is empty (no TypeError)
        const ab = new ArrayBuffer(2) ;
        if (typeof (ab as any).transfer === 'function') {
            (ab as any).transfer() ;
            t.expect4(eq(ab, [])).true() ;
            t.expect5(cmp(ab, [1])).is(Ascending) ;
        }
    }) ;

    group.unary("$equal()/$compare() with binary views (1.8.14)", async(t) => {
        const inv = (c:any) => c === Same || c === undefined ? c : (c === Ascending ? Descending : Ascending) ;
        // the typed arrays used to be read as copies of their elements truncated to bytes, and a DataView as empty
        t.expect0($equal(Uint16Array.of(300), Uint8Array.of(44))).false() ;
        t.expect1($compare(Uint16Array.of(300), Uint8Array.of(44))).undef() ;
        t.expect2($equal(Int8Array.of(-1), Uint8Array.of(255))).false() ;
        t.expect3($compare(Int8Array.of(-1), Uint8Array.of(255))).undef() ;
        t.expect4($equal(Uint16Array.of(300), Uint16Array.of(44))).false() ;
        t.expect5($compare(Uint16Array.of(300), Uint16Array.of(44))).is(Descending) ;
        t.expect6($equal(new DataView(Uint8Array.of(1).buffer), new DataView(Uint8Array.of(9, 9).buffer))).false() ;
        t.expect7($compare(new DataView(Uint8Array.of(1).buffer), new DataView(Uint8Array.of(9, 9).buffer))).is(Ascending) ;
        t.expect8($compare(Uint8Array.of(1, 2).buffer, new DataView(Uint8Array.of(1, 2).buffer))).is(Same) ;
        t.expect9($equal(new DataView(Uint8Array.of(1, 2).buffer), new Uint8Array(0))).false() ;

        // byte containers of any kinds are equal or compared by their bytes, in both orders
        const kinds:[string, (b:number[]) => any][] = [
            ['Uint8Array', b => Uint8Array.from(b)],
            ['Uint8Array with an offset', b => { const u = new Uint8Array(b.length + 1) ; u.set(b, 1) ; return u.subarray(1) ; }],
            ['Buffer', b => Buffer.from(b)],
            ['Uint8ClampedArray', b => Uint8ClampedArray.from(b)],
            ['ArrayBuffer', b => Uint8Array.from(b).buffer],
            ['DataView with an offset', b => { const u = new Uint8Array(b.length + 3) ; u.fill(9) ; u.set(b, 3) ; return new DataView(u.buffer, 3, b.length) ; }],
        ] ;
        if (typeof SharedArrayBuffer === 'function') {
            kinds.push(['SharedArrayBuffer', b => { const s = new SharedArrayBuffer(b.length) ; new Uint8Array(s).set(b) ; return s ; }]) ;
        }
        const big:number[] = [] ; for (let i = 0 ; i < 1000 ; i++) { big.push((i * 7) % 256) ; }
        const bigChanged = [...big] ; bigChanged[999] = 255 ;
        const cases:[string, number[], number[], number][] = [
            ['equal', [1, 2, 3], [1, 2, 3], Same],
            ['prefix', [1, 2], [1, 2, 3], Ascending],
            ['different byte', [1, 2, 4], [1, 2, 3], Descending],
            ['empty', [], [], Same],
            ['empty prefix', [], [0], Ascending],
            ['big equal', big, [...big], Same],
            ['big last byte', big, bigChanged, Ascending],
        ] ;
        for (const [ka, fa] of kinds) {
            for (const [kb, fb] of kinds) {
                for (const [c, x, y, expected] of cases) {
                    const a = fa(x), b = fb(y), n = `${ka}-${kb}-${c}` ;
                    t.expect($equal(a, b), `eq-${n}`).is(expected === Same) ;
                    t.expect($equal(b, a), `eq-rev-${n}`).is(expected === Same) ;
                    t.expect($compare(a, b), `cmp-${n}`).is(expected) ;
                    t.expect($compare(b, a), `cmp-rev-${n}`).is(inv(expected)) ;
                }
            }
            // a byte container and a typed array which does not hold bytes are never equal nor comparable
            for (const other of [Uint16Array.of(1, 2), Int8Array.of(1, 2), Float64Array.of(1, 2)]) {
                const n = `${ka}-${other[Symbol.toStringTag]}` ;
                t.expect($equal(fa([1, 2]), other), `eq-${n}`).false() ;
                t.expect($equal(other, fa([1, 2])), `eq-rev-${n}`).false() ;
                t.expect($compare(fa([1, 2]), other), `cmp-${n}`).undef() ;
                t.expect($compare(other, fa([1, 2])), `cmp-rev-${n}`).undef() ;
            }
            // unchanged: a plain array is not equal to a byte container, nor comparable to it
            t.expect($equal(fa([1, 2]), [1, 2]), `eq-array-${ka}`).false() ;
            t.expect($equal([1, 2], fa([1, 2])), `eq-rev-array-${ka}`).false() ;
            t.expect($compare(fa([1, 2]), [1, 2]), `cmp-array-${ka}`).undef() ;
        }

        // the other typed arrays are compared element by element (their values), with a typed array of the same type
        t.expectA($equal(Uint16Array.of(300), Uint16Array.of(300))).true() ;
        t.expectB($compare(Uint16Array.of(300), Uint16Array.of(300))).is(Same) ;
        t.expectC($compare(Uint16Array.of(300), Uint16Array.of(301))).is(Ascending) ;
        t.expectD($compare(Uint16Array.of(300, 1), Uint16Array.of(300))).is(Descending) ;
        t.expectE($equal(Int8Array.of(-1), Int8Array.of(-1))).true() ;
        t.expectF($compare(Int8Array.of(-1), Int8Array.of(1))).is(Ascending) ; // not 255 > 1
        t.expectG($equal(Int32Array.of(-70000, 5), Int32Array.of(-70000, 5))).true() ;
        t.expectH($compare(Uint32Array.of(0xFFFFFFFF), Uint32Array.of(1))).is(Descending) ;
        t.expectI($equal(BigInt64Array.of(BigInt(-1)), BigInt64Array.of(BigInt(-1)))).true() ;
        t.expectJ($compare(BigInt64Array.of(BigInt(-1)), BigInt64Array.of(BigInt(2)))).is(Ascending) ;
        t.expectK($equal(new Uint16Array(0), new Uint16Array(0))).true() ;
        t.expectL($compare(new Float32Array(0), Float32Array.of(1))).is(Ascending) ;
        // the same semantic as $equal() and $compare() for numbers: -0 is 0, NaN is not equal to NaN nor comparable
        t.expectM($equal(Float64Array.of(-0), Float64Array.of(0))).true() ;
        t.expectN($compare(Float64Array.of(-0), Float64Array.of(0))).is(Same) ;
        t.expectO($equal(Float64Array.of(1.5), Float64Array.of(1.5))).true() ;
        t.expectP($compare(Float64Array.of(1.5), Float64Array.of(2.5))).is(Ascending) ;
        t.expectQ($equal(Float64Array.of(Number.NaN), Float64Array.of(Number.NaN))).false() ;
        t.expectR($compare(Float64Array.of(Number.NaN), Float64Array.of(Number.NaN))).undef() ;
        t.expectS($compare(Float32Array.of(1, Number.NaN), Float32Array.of(1, 2))).undef() ;
        t.expectT($compare(Float32Array.of(1, Number.NaN), Float32Array.of(2, 2))).is(Ascending) ; // 1 < 2 decides first
        const f = Float64Array.of(Number.NaN) ;
        t.expectU($equal(f, f)).true() ; // the same instance, like any object
        t.expectV($equal(Float64Array.of(1, 2), Float64Array.of(1, 2).subarray(0, 1))).false() ;
        // two different types are never equal nor comparable, even with the same values or the same bytes
        const others:any[] = [Uint16Array.of(1), Int16Array.of(1), Int8Array.of(1), Uint32Array.of(1), Int32Array.of(1), Float32Array.of(1), Float64Array.of(1)] ;
        const F16 = (globalThis as any).Float16Array ;
        if (typeof F16 === 'function') {
            others.push(F16.of(1)) ;
            t.expectW($equal(F16.of(1.5), F16.of(1.5))).true() ;
            t.expectX($compare(F16.of(1.5), F16.of(-1.5))).is(Descending) ;
        }
        for (const a of others) {
            for (const b of others) {
                const same = a[Symbol.toStringTag] === b[Symbol.toStringTag], n = `${a[Symbol.toStringTag]}-${b[Symbol.toStringTag]}` ;
                t.expect($equal(a, b), `types-eq-${n}`).is(same) ;
                t.expect($compare(a, b), `types-cmp-${n}`).is(same ? Same : undefined) ;
            }
        }
        t.expectY($equal(new Uint16Array(0), new Int16Array(0))).false() ;
        t.expectZ($compare(new Uint16Array(0), new Uint8Array(0))).undef() ;
    }) ;
}) ;
