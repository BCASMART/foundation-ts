
import { $address, $array, $count, $defined, $dict, $email, $fusion, $hasproperties, $includesdict, $int, $intornull, $isdate, $isemail, $isipaddress, $isipv4, $isipv6, $isiterable, $iswhitespace, $isurl, $isuuid, $jsonobj, $keys, $lengthin, $objectcount, $objectMap, $ok, $partial, $string, $strings, $toint, $totype, $tounsigned, $unsigned, $unsignedornull, $url, $UUID, TSStringOptions, $symbol2string, $version2number } from "../src/commons";
import { TSDate } from "../src/tsdate";
import { INT_MAX, INT_MIN, UINT_MAX, UUIDv1, UUIDv4 } from "../src/types";
import { TSTest } from '../src/tstester';
import { $uuid } from "../src/crypto";
import { $length, $strlen } from "../src/core";
import { HTMLContent } from "../src/strings";
import { FoundationWhiteSpaces } from "../src/string_tables";
import { TSDateForm } from "../src/tsdatecomp";
import { $equal, $objectsequal } from "../src/compare";

export const commonsGroups = [

TSTest.group("Commons — misc predicates & helpers", async (group) => {

    group.unary('$string() of objects whose toString() does not return a string, of registered symbols', async (t) => {
        // valueOf() is the last resort: a string or a number counts, anything else gives an empty string
        t.expect0($string({ toString:() => 42, valueOf:() => 'from valueOf' })).is('from valueOf') ;
        t.expect1($string({ toString:() => null, valueOf:() => 7.5 })).is('7.5') ;
        t.expect2($string({ toString:() => 42, valueOf:() => ({}) })).is('') ;
        t.expect3($string({ toString:() => { throw new Error('x') ; }, valueOf:() => 3 })).is('3') ;
        t.expect4($string(Symbol.for('registered'))).is('registered') ;
        t.expect5($symbol2string(Symbol.for('registered'))).is('registered') ;
        t.expect6($symbol2string(Symbol())).is('') ;
    }) ;

    group.unary('$strlen() counts real strings only', async (t) => {
        t.expect0($strlen('abc')).is(3) ;
        t.expect1($strlen('')).is(0) ;
        t.expect2($strlen('😀é')).is(3) ;                          // UTF-16 code units, like String.length
        t.expect3($strlen(null)).is(0) ;
        t.expect4($strlen(undefined)).is(0) ;
        // non-string values coming from JS give 0 where $length() would count them
        t.expect5($strlen(12345 as any)).is(0) ;
        t.expect6($strlen(['a', 'b'] as any)).is(0) ;
        t.expect7($length(['a', 'b'] as any)).is(2) ;
        t.expect8($strlen(new Uint8Array(4) as any)).is(0) ;
        t.expect9($strlen(new String('abc') as any)).is(0) ;     // NOSONAR -- a String object is deliberately tested here
        t.expectA($strlen(new HTMLContent('<b>x</b>') as any)).is(0) ;
        t.expectB($length(new HTMLContent('<b>x</b>') as any)).is(8) ;
        t.expectC($strlen({ length:5 } as any)).is(0) ;
        t.expectD($strlen(true as any)).is(0) ;
    }) ;

    group.unary('$iswhitespace()', async (t) => {
        t.expect0($iswhitespace(' ')).true() ;
        t.expect1($iswhitespace('\t')).true() ;
        t.expect2($iswhitespace(' ')).true() ;
        t.expect3($iswhitespace('a')).false() ;
        t.expect4($iswhitespace('  ')).false() ;          // set holds single code points
        t.expect5($iswhitespace(0x20)).true() ;           // by code point
        t.expect6($iswhitespace(0x41)).false() ;
        t.expect7($iswhitespace(null)).false() ;
        t.expect8($iswhitespace(undefined)).false() ;
    }) ;

    group.unary('$isiterable()', async (t) => {
        t.expect0($isiterable([1, 2])).true() ;
        t.expect1($isiterable('str')).true() ;
        t.expect2($isiterable(new Set())).true() ;
        t.expect3($isiterable(new Map())).true() ;
        t.expect4($isiterable({})).false() ;
        t.expect5($isiterable(42)).false() ;
        t.expect6($isiterable(null)).false() ;
    }) ;

    // [input, expected] tables shared by $isipv4(), $isipv6() and $isipaddress() tests
    const IPV4_CASES:[any, boolean][] = [
        ['0.0.0.0', true],
        ['255.255.255.255', true],
        ['192.168.1.1', true],
        ['010.001.001.001', true],          // leading zeros are accepted in plain IPv4 addresses
        ['000.0.0.0', true],
        ['  10.0.0.255  ', true],           // trimmed
        ['\u00a0192.168.1.1\u2028', true],  // Unicode spaces are trimmed too
        ['256.1.1.1', false],
        ['1.2.3.300', false],
        ['1.2.3', false],
        ['1.2.3.4.5', false],
        ['1..2.3', false],
        ['1.2.3.4.', false],
        ['a.b.c.d', false],
        ['1.2.3.4a', false],
        ['-1.2.3.4', false],
        ['0x1.2.3.4', false],
        ['1. 2.3.4', false],
        ['', false],
        [192168, false],
        [null, false],
        [undefined, false],
        [{}, false],
    ] ;
    const IPV6_CASES:[any, boolean][] = [
        ['1:2:3:4:5:6:7:8', true],
        ['2001:0db8:85a3:0000:0000:8a2e:0370:7334', true],
        ['::', true],
        ['::1', true],
        ['1::', true],
        ['1:2:3:4:5:6::8', true],
        ['2001:db8::ff00:42:8329', true],
        ['1:2:3:4:5:6:7::', true],          // 7 groups and '::' is the maximum
        ['1:2:3:4:5:6:7:8::', false],
        ['1:2:3:4:5:6:7:8:9', false],
        ['1:2:3:4:5:6:7', false],
        ['ABCD:ef01::Ab', true],            // case insensitive
        ['12345::', false],                 // 5 hexadecimal digits
        ['1g::', false],
        ['1::2::3', false],                 // only one '::'
        [':::', false],
        [':1::2', false],
        ['1::2:', false],
        ['::ffff:192.168.1.1', true],       // final IPv4 address
        ['1:2:3:4:5:6:1.2.3.4', true],
        ['::1.2.3.4', true],
        ['1:2:3:4:5:6:7:1.2.3.4', false],   // too many groups
        ['1.2.3.4::1', false],              // the IPv4 address must be at the end
        ['::ffff:192.168.01.1', false],     // no leading zeros in the final IPv4 address
        ['::ffff:256.1.1.1', false],
        ['fe80::1%eth0', true],             // zone index
        ['fe80::1%', false],
        ['fe80::1%a b', true],              // spaces are accepted inside a zone index
        ['fe80::1%a\nb', false],            // but not line terminators
        ['  ::1  ', true],                  // trimmed
        ['192.168.1.1', false],
        ['', false],
        [42, false],
        [null, false],
    ] ;

    group.unary('$isipv4()', async (t) => {
        IPV4_CASES.forEach(([v, expected], i) => t.expect($isipv4(v), `v4-${i}`).is(expected)) ;
    }) ;

    group.unary('$isipv6()', async (t) => {
        IPV6_CASES.forEach(([v, expected], i) => t.expect($isipv6(v), `v6-${i}`).is(expected)) ;
    }) ;

    group.unary('$isipaddress()', async (t) => {
        t.expect0($isipaddress('192.168.1.1')).true() ;
        t.expect1($isipaddress('  10.0.0.255  ')).true() ;         // trimmed
        t.expect2($isipaddress('::1')).true() ;
        t.expect3($isipaddress('2001:db8::ff00:42:8329')).true() ;
        t.expect4($isipaddress('999.1.1.1')).false() ;
        t.expect5($isipaddress('not an ip')).false() ;
        t.expect6($isipaddress(123 as any)).false() ;
        // $isipaddress() must always be equivalent to $isipv4() || $isipv6()
        [...IPV4_CASES, ...IPV6_CASES].forEach(([v], i) => t.expect($isipaddress(v), `ip-${i}`).is($isipv4(v) || $isipv6(v))) ;
    }) ;

    group.unary('$version2number()', async (t) => {
        const V = $version2number ;
        t.expect0(V("1.3.0")).is(100030000999) ;
        t.expect1(V("v1.10.0-beta.2")).is(100100000202) ;
        t.expect2(V("2.4")).is(200040000999) ;
        t.expect3(V("3")).is(300000000999) ;
        t.expect4(V("abc")).is(0) ;
        t.expect5(V("")).is(0) ;
        t.expect6(V(null)).is(0) ;
        t.expect7(V(undefined)).is(0) ;
        t.expect8(V("1.2.300")).gt(V("1.2.99")) ;
        t.expect9(V("1.2.99")).gt(V("1.2.3")) ;
        t.expectA(V("1.10.0")).gt(V("1.9.12")) ;
        // pre-releases: alpha < beta < rc < final < next patch pre-release
        t.expectB(V("1.2.0-alpha.3")).lt(V("1.2.0-beta")) ;
        t.expectC(V("1.2.0-beta")).lt(V("1.2.0-rc.1")) ;
        t.expectD(V("1.2.0-rc.1")).lt(V("1.2.0")) ;
        t.expectE(V("1.2.0")).lt(V("1.2.1-dev")) ;
        t.expectF(V("1.2.0-alpha.3")).is(100020000103) ;
        t.expectG(V("1.2.0-beta")).is(100020000200) ;
        t.expectH(V("1.2.0-rc.1")).is(100020000301) ;
        t.expectI(V("1.2.1-dev")).is(100020001000) ;
        t.expectJ(V("1.2.3beta2")).is(V("1.2.3-beta.2")) ;
        t.expectK(V("1.2.3-B2")).is(V("1.2.3-beta.2")) ;
        t.expectL(V("1.2.3-a")).is(V("1.2.3-alpha.0")) ;
        t.expectM(V("1.2.3-snapshot.7")).is(100020003007) ;
        // not anchored: the first version found is used
        t.expectN(V("Build 1.3.4")).is(100030004999) ;
        // a build metadata or a following text is not a pre-release
        t.expectO(V("1.2.3+build.45")).is(100020003999) ;
        t.expectP(V("1.2.3 (build 45)")).is(100020003999) ;
        // limits
        t.expectQ(V("10000.0.0")).is(0) ;
        t.expectR(V("1.10000")).is(0) ;
        t.expectS(V("1.2.10000")).is(0) ;
        t.expectT(V("1.2.3-beta.100")).is(0) ;
        t.expectU(V("1.2.3-beta.99")).is(100020003299) ;
        t.expectV(V("9999.9999.9999")).is(999999999999999) ;
        t.expectW(V("9999.9999.9999") <= Number.MAX_SAFE_INTEGER).true() ;
    }) ;

    group.unary('$version2number() bounds, tags, short forms and builds', async (t) => {
        const V = $version2number ;
        const N = (major:number, minor:number, patch:number, pre:number) => ((major * 10000 + minor) * 10000 + patch) * 1000 + pre ;
        // bounds
        t.expect(V("9999.0.0"), 'bnd-1').is(N(9999, 0, 0, 999)) ;
        t.expect(V("10000.0.0"), 'bnd-2').is(0) ;
        t.expect(V("1.9999"), 'bnd-3').is(N(1, 9999, 0, 999)) ;
        t.expect(V("1.10000"), 'bnd-4').is(0) ;
        t.expect(V("1.2.9999"), 'bnd-5').is(N(1, 2, 9999, 999)) ;
        t.expect(V("1.2.10000"), 'bnd-6').is(0) ;
        t.expect(V("1.2.3-rc.99"), 'bnd-7').is(N(1, 2, 3, 399)) ;
        t.expect(V("1.2.3-rc.100"), 'bnd-8').is(0) ;
        t.expect(V("1.2.3 beta 100"), 'bnd-9').is(0) ;
        t.expect(V("9999.9999.9999") <= Number.MAX_SAFE_INTEGER, 'bnd-10').true() ;
        // case and separators
        const beta2 = N(1, 2, 3, 202) ;
        for (let s of ["1.2.3-BETA.2", "1.2.3-Beta.2", "1.2.3-beta2", "1.2.3.beta.2", "1.2.3beta-2", "1.2.3 beta 2", "1.2.3   beta   2", "1.2.3 Beta.2", "1.2.3 BETA-2", "1.2.3 beta2"]) {
            t.expect(V(s), `sep '${s}'`).is(beta2) ;
        }
        t.expect(V("1.2.3-RC.1"), 'case-1').is(N(1, 2, 3, 301)) ;
        t.expect(V("1.2.3 RC1"), 'case-2').is(N(1, 2, 3, 301)) ;
        t.expect(V("1.2.3 rc"), 'case-3').is(N(1, 2, 3, 300)) ;
        t.expect(V("1.2.3 Alpha"), 'case-4').is(N(1, 2, 3, 100)) ;
        // short forms: attached or after '-' or '.', never after a space
        t.expect(V("1.2.3a1"), 'short-1').is(N(1, 2, 3, 101)) ;
        t.expect(V("1.2.3-a.1"), 'short-2').is(N(1, 2, 3, 101)) ;
        t.expect(V("1.2.3.b2"), 'short-3').is(N(1, 2, 3, 202)) ;
        t.expect(V("1.2.3-B"), 'short-4').is(N(1, 2, 3, 200)) ;
        t.expect(V("1.2.3 a 1"), 'short-5').is(N(1, 2, 3, 999)) ;
        t.expect(V("1.2.3 b2"), 'short-6').is(N(1, 2, 3, 999)) ;
        // unknown words: a pre-release when attached, ignored after a space
        t.expect(V("1.2.3-dev.4"), 'word-1').is(N(1, 2, 3, 4)) ;
        t.expect(V("1.2.3 dev 4"), 'word-2').is(N(1, 2, 3, 999)) ;
        t.expect(V("1.2.3 betamax"), 'word-3').is(N(1, 2, 3, 999)) ;
        // builds are ignored by $version2number(), and 'build' is never a short beta tag
        t.expect(V("1.2.3 build 45"), 'build-1').is(V("1.2.3")) ;
        t.expect(V("1.2.3build45"), 'build-2').is(N(1, 2, 3, 999)) ;
        t.expect(V("1.2.3b45"), 'build-3').is(N(1, 2, 3, 245)) ;
        t.expect(V("1.2.3 build45"), 'build-4').is(N(1, 2, 3, 999)) ;
        t.expect(V("1.2.3-build.45"), 'build-5').is(N(1, 2, 3, 999)) ;
        t.expect(V("1.2.3 (BUILD 45)"), 'build-6').is(N(1, 2, 3, 999)) ;
        t.expect(V("1.2.3+abc"), 'build-7').is(N(1, 2, 3, 999)) ;
        t.expect(V("1.2.3-rc.1+7"), 'build-8').is(N(1, 2, 3, 301)) ;
        t.expect(V("1.2.3 beta 2 (build 45)"), 'build-9').is(beta2) ;
        t.expect(V("2.4 build 3"), 'build-10').is(N(2, 4, 0, 999)) ;
        t.expect(V("3+1"), 'build-11').is(N(3, 0, 0, 999)) ;
        // text around the version
        t.expect(V("Build 1.3.4"), 'text-1').is(N(1, 3, 4, 999)) ;
        t.expect(V("version v2.0.0-beta"), 'text-2').is(N(2, 0, 0, 200)) ;
        t.expect(V("1.2.3 (stable)"), 'text-3').is(N(1, 2, 3, 999)) ;
        t.expect(V("V1.2.3"), 'text-4').is(V("1.2.3")) ;
        // invalid versions
        for (let s of [null, undefined, '', '   ', 'abc', 'v']) {
            t.expect(V(s), `invalid '${s}'`).is(0) ;
        }
        // not anchored: '.1.2' contains the version 1.2
        t.expect(V(".1.2"), 'anchor-1').is(N(1, 2, 0, 999)) ;
    }) ;

    group.unary('$version2number() has no catastrophic backtracking', async (t) => {
        const n = 50_000 ;
        const inputs = [
            '1.2.3' + ' '.repeat(n) + 'x',
            '1.2.3' + ' '.repeat(n) + '(x',
            '1.2.3' + ' '.repeat(n) + '(' + ' '.repeat(n) + 'build' + ' '.repeat(n) + 'x',
            '1.2.3+' + ' '.repeat(n) + 'x',
            '1.2.3+build' + ' '.repeat(n) + 'x',
            '1.2.3' + ' '.repeat(n) + 'beta' + ' '.repeat(n) + 'x',
            '1.2.3' + 'build'.repeat(n / 5),
            '1.2.3' + '('.repeat(n),
            '1.2.3' + '+'.repeat(n),
        ] ;
        inputs.forEach((s, i) => {
            const start = performance.now() ;
            // 'beta' after spaces is a beta, 'buildbuild...' is an unknown attached tag, everything else is ignored
            const pre = i === 5 ? 200 : (i === 6 ? 0 : 999) ;
            t.expect($version2number(s), `redos-${i}`).is($version2number('1.2.3') - 999 + pre) ;
            t.expect(performance.now() - start, `redos-time-${i}`).lt(50) ;
        }) ;
    }) ;

    group.unary('IP address validation has no catastrophic backtracking', async (t) => {
        // with the former IPv6 regex, this input took several tens of seconds
        const evil = '::1%a' + ' '.repeat(100_000) + '\nX' ;
        const start = performance.now() ;
        t.expect0($isipv6(evil)).false() ;
        t.expect1($isipaddress(evil)).false() ;
        t.expect2(performance.now() - start).lt(100) ;
    }) ;

    group.unary('$address()', async (t) => {
        t.expect0($address({ city:'Paris', country:'FR' })).is({ city:'Paris', country:'FR' as any }) ;
        t.expect1($address({ city:' Lyon ', country:'france', zipCode:'69000' } as any))
         .is({ city:'Lyon', country:'FR' as any, zipCode:'69000' } as any) ;   // city trimmed, country normalised
        t.expect2($address({ city:'', country:'FR' } as any)).null() ;
        t.expect3($address({ city:'X', country:'ZZ' } as any)).null() ;         // unknown country
        t.expect4($address(null)).null() ;
        t.expect5($address('x' as any)).null() ;
    }) ;

    group.unary('$array() / $totype() / $lengthin()', async (t) => {
        t.expect0($array(1, 2, 3)).is([1, 2, 3]) ;
        t.expect1($array()).is([]) ;
        t.expect2($totype<string>('hi')).is('hi') ;
        t.expect3($totype<string>(null)).null() ;
        t.expect4($totype<string>(undefined)).null() ;
        t.expect5($lengthin('abc', 1, 5)).true() ;
        t.expect6($lengthin('abc', 4)).false() ;
        t.expect7($lengthin('abcdef', 0, 3)).false() ;
        t.expect8($lengthin(null, 0, 3)).true() ;               // length 0
        t.expect9($lengthin(Buffer.from([1, 2]), 2, 2)).true() ;
    }) ;

    group.unary('$objectMap()', async (t) => {
        t.expect0($objectMap({ a:1, b:2 })).is(new Map([['a', 1], ['b', 2]])) ;
        t.expect1($objectMap(new Map<any, any>([[1, 'x'], [2, 'y']]))).is(new Map([['1', 'x'], ['2', 'y']])) ;
        t.expect2($objectMap(null)).is(new Map()) ;
        const doubled = $objectMap({ a:1, b:2, c:3 }, (k, v) => [k === 'b' ? undefined : `${k}${k}`, v * 2]) ;
        t.expect3(doubled).is(new Map([['aa', 2], ['cc', 6]])) ;   // 'b' dropped (undefined key)
        t.expect4($objectMap({ x:undefined })).is(new Map()) ;     // undefined value dropped
    }) ;
}),

TSTest.group("Commons interpretation functions", async (group) => {
    const A = "1984-06-11";
    const AT = new TSDate(A);
    const S = "1966-04-13T12:05:22";
    const D = new Date(1966, 3, 13, 12, 5, 22);
    const TD = new TSDate(1966, 4, 13, 12, 5, 22);
    const DICT = {a:'a', b:'b', c:'c'};
    const SUB = {a:'a', c:'c'};
    const DICT_B = {a:'A', d:'D', e:null, f:undefined, g:function() {}, h:[0,1]} ;
    const DICT_C = {...DICT_B, c:null, b:undefined} ;
    const U = $uuid() ;

    group.unary("$ok() function", async(t) => {
        t.expect0($ok(undefined)).false() ;
        t.expect1($ok(null)).false() ;
        t.expect2($ok(false)).true() ;
        t.expect3($ok(true)).true() ;
        t.expect4($ok({})).true() ;
        t.expect5($ok(0)).true() ;
        t.expect6($ok(1)).true() ;
        t.expect7($ok(1.5)).true() ;
        t.expect8($ok(Number.NaN)).true() ;
        t.expect9($ok(Infinity)).true() ;
        t.expectA($ok(-Infinity)).true() ;
    }) ;

    group.unary("$defined() function", async(t) => {
        t.expect0($defined(undefined)).false() ;
        t.expect1($defined(null)).true() ;
        t.expect2($defined(false)).true() ;
        t.expect3($defined(true)).true() ;
        t.expect4($defined({})).true() ;
        t.expect5($defined(0)).true() ;
        t.expect6($defined(1)).true() ;
        t.expect7($defined(1.5)).true() ;
        t.expect8($defined(Number.NaN)).true() ;
        t.expect9($defined(Infinity)).true() ;
        t.expectA($defined(-Infinity)).true() ;
    }) ;

    group.unary("$intornull() function", async(t) => {
        t.expect1($intornull(null)).null();
        t.expect2($intornull(undefined)).null();
        t.expect3($intornull(Number.NaN)).null();
        t.expect4($intornull(Number.MAX_SAFE_INTEGER)).null();
        t.expect5($intornull(Number.MIN_SAFE_INTEGER)).null();
        t.expect6($intornull(INT_MIN)).is(INT_MIN);
        t.expect7($intornull(INT_MAX)).is(INT_MAX);
        t.expect8($intornull(0)).is(0);
        t.expect9($intornull(1001)).is(1001);
        t.expectA($intornull(-333.0)).is(-333);
        t.expectB($intornull(-111.5)).null();
        t.expectC($intornull('78,2')).is(78);
        t.expectD($intornull('78.2')).is(78);
        t.expectE($intornull('45A')).is(45);
        t.expectF($intornull('   111   A')).is(111);
        t.expectG($intornull('45.5A')).is(45);
        t.expectH($intornull('-4 5c')).is(-4);
        t.expectI($intornull('- 4 5c')).null();    
    }) ;

    group.unary("$unsignedornull() function", async(t) => {
        t.expect1($unsignedornull(null)).null();
        t.expect2($unsignedornull(undefined)).null();
        t.expect3($unsignedornull(Number.NaN)).null();
        t.expect4($unsignedornull(Number.MAX_SAFE_INTEGER)).null();
        t.expect5($unsignedornull(UINT_MAX)).is(UINT_MAX);
        t.expect6($unsignedornull(0)).is(0);
        t.expect7($unsignedornull(1001)).is(1001);
        t.expect8($unsignedornull(-333.0)).null();
        t.expect8($unsignedornull(333.0)).is(333);
        t.expect8($unsignedornull(333.5)).null();
        t.expect9($unsignedornull('78,2')).is(78);
        t.expectA($unsignedornull('78.2')).is(78);
        t.expectB($unsignedornull('45A')).is(45);
        t.expectC($unsignedornull('   111   A')).is(111);
        t.expectD($unsignedornull('45.5A')).is(45);
        t.expectE($unsignedornull('-4 5c')).null();
        t.expectF($unsignedornull('- 4 5c')).null();
    }) ;

    group.unary("$int() function", async(t) => {
        t.expect0($int(null)).is(0);
        t.expect1($int(undefined)).is(0);
        t.expect2($int(Number.NaN)).is(0);
        t.expect3($int(Number.MAX_SAFE_INTEGER)).is(0);
        t.expect4($int(INT_MAX)).is(INT_MAX);
        t.expect5($int(0)).is(0);
        t.expect6($int(-1)).is(-1);
        t.expect7($int(1.3)).is(0);
        t.expect8($int(-1.2)).is(0);
        t.expect9($int(Infinity)).is(0);
        t.expectA($int(-Infinity)).is(0);
        t.expectB($int(1.5)).is(0);
        t.expectC($int(1.6)).is(0);
        t.expectD($int(Number.MIN_SAFE_INTEGER)).is(0);
        t.expectE($int(INT_MIN)).is(INT_MIN);
    }) ;

    group.unary("$unsigned() function", async(t) => {
        t.expect0($unsigned(null)).is(0);
        t.expect1($unsigned(undefined)).is(0);
        t.expect2($unsigned(Number.NaN)).is(0);
        t.expect3($unsigned(Number.MAX_SAFE_INTEGER)).is(0);
        t.expect4($unsigned(UINT_MAX)).is(UINT_MAX);
        t.expect5($unsigned(0)).is(0);
        t.expect6($unsigned(-1)).is(0);
        t.expect7($unsigned(1.3)).is(0);
        t.expect8($unsigned(-1.2)).is(0);
        t.expect9($unsigned(Infinity)).is(0);
        t.expectA($unsigned(-Infinity)).is(0);
        t.expectB($unsigned(1.5)).is(0);
        t.expectC($unsigned(1.6)).is(0);
    }) ;

    group.unary("$toint() function", async(t) => {
        t.expect0($toint(null)).is(0);
        t.expect1($toint(undefined)).is(0);
        t.expect2($toint(Number.NaN)).is(0);
        t.expect3($toint(Number.MAX_SAFE_INTEGER)).is(INT_MAX);
        t.expect4($toint(INT_MAX)).is(INT_MAX);
        t.expect5($toint(0)).is(0);
        t.expect6($toint(-1)).is(-1);
        t.expect7($toint(1.3)).is(1);
        t.expect8($toint(-1.2)).is(-1);
        t.expect9($toint(Infinity)).is(INT_MAX);
        t.expectA($toint(-Infinity)).is(INT_MIN);
        t.expectB($toint(1.5)).is(1);
        t.expectC($toint(1.6)).is(1);
        t.expectD($toint(Number.MIN_SAFE_INTEGER)).is(INT_MIN);
        t.expectE($toint(INT_MIN)).is(INT_MIN);
        t.expectF($toint(UINT_MAX)).is(INT_MAX);
        t.expectG($toint(-UINT_MAX)).is(INT_MIN);
        t.expectH($toint(-1.5)).is(-1);
        t.expectI($toint(-1.6)).is(-1);
        // safe integers in the ]int32, uint32] range must be kept as-is (not int32-wrapped)
        t.expectJ($toint(3000000000)).is(3000000000);
        t.expectK($toint(3000000000.7)).is(3000000000);
        t.expectL($toint(-3000000000)).is(-3000000000);
        t.expectM($toint(4294967295)).is(4294967295);
    }) ;

    group.unary("$tounsigned() function", async(t) => {
        t.expect0($tounsigned(null)).is(0);
        t.expect1($tounsigned(undefined)).is(0);
        t.expect2($tounsigned(Number.NaN)).is(0);
        t.expect3($tounsigned(Number.MAX_SAFE_INTEGER)).is(UINT_MAX);
        t.expect4($tounsigned(UINT_MAX)).is(UINT_MAX);
        t.expect5($tounsigned(0)).is(0);
        t.expect6($tounsigned(-1)).is(0);
        t.expect7($tounsigned(1.3)).is(1);
        t.expect8($tounsigned(-1.2)).is(0);
        t.expect9($tounsigned(Infinity)).is(UINT_MAX);
        t.expectA($tounsigned(-Infinity)).is(0);
        t.expectB($tounsigned(1.5)).is(1);
        t.expectC($tounsigned(1.6)).is(1);
        // safe integers in the ]int32, uint32] range must be kept as-is (not int32-wrapped to a negative then clamped to 0)
        t.expectD($tounsigned(3000000000)).is(3000000000);
        t.expectE($tounsigned(3000000000.7)).is(3000000000);
        t.expectF($tounsigned(4294967295)).is(4294967295);
    }) ;

    group.unary("$isdate(d) function", async(t) => {
        t.expect0($isdate(A)).true() ;
        t.expect1($isdate(S)).true() ;
        t.expect2($isdate(D)).true() ;
        t.expect3($isdate(AT)).true() ;
        t.expect4($isdate(TD)).true() ;
        t.expect6($isdate(FoundationWhiteSpaces+A+FoundationWhiteSpaces)).true() ;
        t.expect7($isdate(FoundationWhiteSpaces+A+FoundationWhiteSpaces+".")).false() ;
        t.expect8($isdate(FoundationWhiteSpaces+S+FoundationWhiteSpaces)).true() ;
       
        t.register("D.toISOString", D.toISOString()) ;
        t.register("TD.toISOString", TD.toISOString()) ;
       
        t.expect9($isdate(D.toISOString())).true() ;
        t.expectA($isdate(FoundationWhiteSpaces+TD.toISOString()+FoundationWhiteSpaces)).true() ;
        t.expectB($isdate(FoundationWhiteSpaces+TD.toIsoString()+FoundationWhiteSpaces)).true() ;
        t.expectC($isdate(FoundationWhiteSpaces+TD.toIsoString(TSDateForm.ISO8601C)+FoundationWhiteSpaces)).true() ;
        t.expectD($isdate(FoundationWhiteSpaces+TD.toIsoString(TSDateForm.ISO8601L)+FoundationWhiteSpaces)).true() ;
        
        t.expectU($isdate(5)).false() ;
        t.expectV($isdate({})).false() ;
        t.expectW($isdate(FoundationWhiteSpaces)).false() ;
        t.expectX($isdate("")).false() ;
        t.expectY($isdate(null)).false() ;
        t.expectZ($isdate(undefined)).false() ;
    }) ;

    group.unary("$keys() function", async(t) => {
        t.expect1($keys(DICT)).is(['a', 'b', 'c']) ;
        t.expect2($keys(DICT_B)).is(['a', 'd', 'e', 'f', 'g', 'h']) ;
        t.expect3($keys(DICT_C)).is(['a', 'd', 'e', 'f', 'g', 'h', 'c', 'b']) ;
        // 4, 5, 6 : regression test: $keys() used to use Object.getOwnPropertyNames() 
        // which would leak an Array's own, non-enumerable "length". 
        // New implementation only returns enumerable keys.
        t.expect4($keys([10, 20, 30])).is(['0', '1', '2']) ;
        t.expect5($keys([10, 20, 30]).length).is(3) ;
        t.expect6($objectcount([10, 20, 30])).is(3) ;
    }) ;

    group.unary("$dict() function", async(t) => {
        t.expect1($dict(DICT, ['a', 'c'])).is(SUB) ;
        t.expect2($dict(DICT, ['a', 'c', 'd' as any])).is(SUB) ; // force TS to ignore 'd' because it knows this key is not in DICT
    }) ;

    group.unary("$partial() function", async(t) => {
        // default filter drops null/undefined/functions, keeps everything else (incl. arrays)
        const [p1, n1] = $partial(DICT_B) ;
        t.expect0(p1).is({ a:'A', d:'D', h:[0,1] }) ;
        t.expect1(n1).is(3) ;

        const [p2, n2] = $partial(DICT_B, { properties:['a', 'd'] }) ;
        t.expect2(p2).is({ a:'A', d:'D' }) ;
        t.expect3(n2).is(2) ;

        const [p3,] = $partial(DICT_B, { filter:(v:any) => typeof v === 'string' ? v.toLowerCase() : undefined }) ;
        t.expect4(p3).is({ a:'a', d:'d' }) ;

        t.expect5($partial(null)).is([{}, 0]) ;

        // regression guard : the options object passed in must not be mutated
        // (_fillObject() used to clone+mutate opts internally ; it now reads
        // properties/filter into locals instead of writing defaults back).
        // NOTE: compare Object.keys(), not JSON.stringify() — a naive fix that
        // still writes a default *function* (e.g. opts.filter = ...) back onto
        // opts would add a key invisible to JSON.stringify (functions are
        // dropped), so this check would silently miss it otherwise.
        const opts = { properties:['a'] as any } ;
        $partial(DICT_B, opts) ;
        t.expect6(Object.keys(opts)).is(['properties']) ;

        // the same opts object can be reused across calls without leaking state
        const shared:any = {} ;
        const [r1,] = $partial({ a:1 }, shared) ;
        const [r2,] = $partial({ b:2 }, shared) ;
        t.expect7(r1).is({ a:1 }) ;
        t.expect8(r2).is({ b:2 }) ;
        t.expect9(shared).is({}) ;
    }) ;

    group.unary("$includesdict() function", async(t) => {
        t.expect1($includesdict(DICT, SUB)).true() ;
        t.expect2($includesdict(DICT, SUB, ['c'])).true() ;
        t.expect3($includesdict(DICT, SUB, ['a', 'd'])).true() ; // because 'd' key is absent on both dicts
        t.expect4($includesdict(DICT, { a:'not-the-right-value' })).false() ; // value mismatch
        t.expect5($includesdict({}, {})).false() ;                            // nothing to check -> false
        t.expect6($includesdict(null, { a:1 })).false() ;                     // null source -> false
    }) ;

    group.unary("$fusion() and $partial(): count, arguments and fusionObjects", async(t) => {
        // the number is the number of properties of the result, like $partial()
        t.expect0($fusion({ x:1, y:1 }, { x:2, y:2 })).is([{ x:2, y:2 }, 2]) ;
        t.expect1($fusion({ x:1 }, { y:2 })).is([{ x:1, y:2 }, 2]) ;
        t.expect2($fusion(null, { y:2 })).is([{ y:2 }, 1]) ;
        // arguments which are not objects with properties throw (a string used to give its characters)
        for (const [i, v] of ['abc', 5, true, [1, 2], new Date(0), new Map(), new Set(), (() => 1) as any].entries()) {
            t.expect(() => $fusion(v, { b:1 }), `fa-${i}`).toThrow() ;
            t.expect(() => $fusion({ b:1 }, v), `fb-${i}`).toThrow() ;
            t.expect(() => $partial(v), `pa-${i}`).toThrow() ;
        }
        class Car { public brand = 'R' ; }
        t.expect3($partial(new Car())).is([{ brand:'R' }, 1]) ;   // a class instance is accepted
        t.expect4($fusion(undefined, null)).is([{}, 0]) ;
        // fusionObjects() only applies to plain objects (Dates became {})
        const merge = (a:object, b:object) => ({ ...a, ...b }) ;
        const [f] = $fusion({ d:new Date(0), o:{ x:1 } }, { d:new Date(1000), o:{ y:2 } }, { fusionObjects:merge }) ;
        t.expect5((f as any).d instanceof Date && (f as any).d.getTime() === 1000).true() ;
        t.expect6((f as any).o).is({ x:1, y:2 }) ;
    }) ;

    group.unary("$fusion() function", async(t) => {
        const [fusion1,] = $fusion(DICT, DICT_B) ;
        t.expect1(fusion1).is({a:'A', b:'b', c:'c', d:'D', h:[0,1]}) ;

        const [fusion2,] = $fusion(DICT, DICT_C) ;
        t.expect2(fusion2).is({a:'A', b:'b', c:'c', d:'D', h:[0,1]}) ;

        // custom array / object fusion callbacks
        const [fusion3,] = $fusion({ h:[1, 2], o:{ x:1 } }, { h:[3, 4], o:{ y:2 } }, {
            fusionArrays:(a, b) => [...a, ...b],
            fusionObjects:(a, b) => ({ ...a, ...b }),
        }) ;
        t.expect3(fusion3).is({ h:[1, 2, 3, 4], o:{ x:1, y:2 } }) ;

        // a non-string property name is rejected
        t.expect4(() => $fusion({ a:1 }, { b:2 }, { B:{ properties:[Symbol('nope')] as any } }))
            .throws(/valid string properties/) ;

        // regression guard : $fusion() passes opts.A straight through to
        // $partial()/_fillObject() with no pre-clone of its own, so opts.A and
        // opts.B must not come back mutated (_fillObject() used to clone+mutate
        // its own opts internally, which incidentally protected this object too).
        // NOTE: Object.keys(), not JSON.stringify() — see $partial() test above
        // for why (a leaked default *function* is invisible to JSON.stringify).
        const optsA = { properties:['a'] as any } ;
        const optsB = { properties:['a'] as any } ;
        $fusion({ a:1, b:2 }, { a:10, b:20 }, { A:optsA, B:optsB }) ;
        t.expect5(Object.keys(optsA)).is(['properties']) ;
        t.expect6(Object.keys(optsB)).is(['properties']) ;
    }) ;

    group.unary("$intornull() / $unsignedornull() / $toint() / $tounsigned() — bigint inputs", async(t) => {
        const HUGE = 10n ** 40n ;

        t.expect0($intornull(7n)).is(7) ;
        t.expect1($intornull(HUGE)).null() ;
        t.expect2($intornull(-HUGE)).null() ;

        t.expect3($unsignedornull(7n)).is(7) ;
        t.expect4($unsignedornull(-3n)).null() ;
        t.expect5($unsignedornull(HUGE)).null() ;

        t.expect6($toint(7n)).is(7) ;
        t.expect7($toint(HUGE)).is(0) ;
        t.expect8($toint(HUGE, 42 as any)).is(42) ;

        t.expectA($tounsigned(7n as any)).is(7) ;
        t.expectB($tounsigned(-5n as any)).is(0) ;
        t.expectC($tounsigned(HUGE as any)).is(0) ;
    }) ;

    group.unary("$jsonobj() — symbol / function fall-through", async(t) => {
        t.expect0($jsonobj(Symbol('x'))).undef() ;
        t.expect1($jsonobj(() => 1)).undef() ;
        t.expect2($jsonobj(null)).null() ;
        t.expect3($jsonobj(42)).is(42) ;
        t.expect4($jsonobj({ a:1 })).is({ a:1 }) ;   // object case
        t.expect5($jsonobj(true)).is(true) ;         // boolean case
    }) ;

    group.unary("commons — remaining small branches", async(t) => {
        // $objectcount / $count with Map & Set operands
        t.expect0($objectcount(new Map([['a', 1], ['b', 2]]))).is(2) ;
        t.expect1($count(new Set([1, 2, 3]))).is(3) ;

        // $isurl via the URL instance arm
        t.expect2($isurl(new URL('http://example.org/'))).true() ;

        // $hasproperties: empty prop name and missing property
        t.expect3($hasproperties({ a:1 }, [''])).false() ;
        t.expect4($hasproperties({ a:1 }, ['b'])).false() ;

        // $UUID with a non-string argument
        t.expect5($UUID(123 as any)).null() ;

        // $toint / string branch
        t.expect6($toint('42abc')).is(42) ;

        // $objectMap default callback: a key that stringifies to '' -> [undefined, v]
        t.expect7($objectMap(new Map<any, any>([[undefined, 1], ['k', 2]]))).is(new Map([['k', 2]])) ;

        // $fusion: null operands and a function-valued property (default filter -> undefined)
        t.expect8($fusion(null, { x:1 })[0]).is({ x:1 }) ;
        t.expect9($fusion({ x:1 }, null)[0]).is({ x:1 }) ;
        t.expectA($fusion(null, null)[0]).is({}) ;
        t.expectB($fusion({ a:1 }, { b:() => 1 })[0]).is({ a:1 }) ;   // function value filtered out
    }) ;

    group.unary("$isurl() function", async(t) => {
        t.expect0($isurl('http://example.com')).true() ;
        t.expect1($isurl('//example.com')).false() ;
        t.expect3('example.com'.isUrl()).false() ;
        t.expect4($isurl('ftps://example.com', {acceptedProtocols:['file', 'FTPS', 'ftp']})).true() ;
        t.expect5($isurl(null)).false() ;
        t.expect6($isurl(undefined)).false() ;
        t.expect7($isurl('')).false() ;
        t.expect8($isurl(5)).false() ;
        t.expect9($isurl({})).false() ;
        t.expectA($isurl('http://example.com/')).true() ;
        t.expectB($isurl('https://example.com')).true() ;
        t.expectC($isurl('https://example.com/')).true() ;
        t.expectD($isurl('http://example.com:8000')).true() ;
        t.expectE($isurl('http://example.com:8000/')).true() ;
        t.expectF($isurl('http://example.com:8000/toto')).true() ;
        t.expectG($isurl('http://example.com:8000/toto', { acceptedProtocols:['file', 'fpt']})).true() ;
        t.expectH($isurl('http://127.0.0.1')).true() ;
        t.expectI($isurl('http://127.0.0.1/')).true() ;
        t.expectJ($isurl('http://localhost')).true() ;
        t.expectK($isurl('http://localhost/')).true() ;
        t.expectL($isurl('http://52.33.204.12')).true() ;
        t.expectM($isurl('http://52.33.2040.12')).false() ;
        t.expectN($isurl('http://520.33.204.12')).false() ;
        t.expectO($isurl('http://52.330.204.12')).false() ;
        t.expectP($isurl('http://52.33.204.1200')).false() ;
        t.expectQ($isurl('http://localhost/tutu?titi=1')).true() ;
        t.expectR($isurl('http://localhost/tutu?titi=1', {refusesParameters:true})).false() ;

    }) ;
    group.unary("$url() function", async(t) => {
        t.expect0($url('http://example.com')).is('http://example.com/') ;
        t.expect1($url('https://example.com')).is('https://example.com/') ;
        t.expect3($url('//example.com')).null() ;
        t.expect4($url('//example')).null() ;
        t.expect5($url('/example.com')).null() ;
        t.expect6($url('/example')).null() ;
        t.expect7($url('example')).null() ;
        t.expect8($url('http://example.com', {acceptedProtocols:['file', 'fpt']})).is('http://example.com/') ;
        t.expect9($url('file://example.com', {acceptedProtocols:['file', 'fpt']})).is('file://example.com/') ;
        t.expectA($url('ftp://example.com', {acceptedProtocols:['file', 'ftps', 'ftp']})).is('ftp://example.com/') ;
        t.expectB($url('ftps://example.com', {acceptedProtocols:['file', 'FTPS', 'ftp']})).is('ftps://example.com/') ;
        t.expectC($url('ftps://example.com/', {acceptedProtocols:['file', 'FTPS', 'ftp']})).is('ftps://example.com/') ;
        t.expect9($url('file://example.com/titi', {acceptedProtocols:['file', 'fpt']})).is('file://example.com/titi') ;
    })

    group.unary("$isemail() and $email() functions", async(t) => {
        t.expect0($email('a@b.ca')).is('a@b.ca') ;
        t.expect1($email('A@B.CA')).is('a@b.ca') ;
        t.expect2($email('@b')).null() ;
        t.expect3($email('myEmail;toto@yahoo.fr')).null() ;
        t.expect4($email('\"myEmail;toto\"@yahoo.fr')).is('\"myemail;toto\"@yahoo.fr') ;
        t.expect5($email('myEmailtoto@yah:oo.fr')).is('myemailtoto@yah:oo.fr') ;
        t.expect6($email('myEmailtoto@yahoo.c;om')).null() ;
        t.expect7($email('a@b.c')).null() ;
        t.expect8($email('a@b.')).null() ;
        t.expect9($email('a@b')).null() ;
        t.expectA($isemail('a@b.ca')).true() ;
        t.expectB($isemail('A@B.CA')).true() ;
        t.expectC($isemail('@b')).false() ;
        t.expectD($isemail('myEmail;toto@yahoo.fr')).false() ;
        t.expectE('\"myEmail;toto\"@yahoo.fr'.isEmail()).true() ;
        t.expectF($isemail('myEmailtoto@yah:oo.fr')).true() ;
        t.expectG($isemail('myEmailtoto@yahoo.c;om')).false() ;
        t.expectH($isemail(null)).false() ;
        t.expectI($isemail(undefined)).false() ;
        t.expectJ($isemail('')).false() ;
        t.expectK($isemail(5)).false() ;
        t.expectL($isemail({})).false() ;
        t.expectM($isemail('a@b.c')).false() ;
        t.expectN($isemail('a@b.')).false() ;
        t.expectO($isemail('a@b')).false() ;
    }) ;

    group.unary("$isemail() / $email() : ReDoS safety and domain edge cases", async(t) => {
        // catastrophic-backtracking regression guard : this shape (long dot-free
        // domain run + a char the pattern can never consume) took >3s past n=26
        // before the domain sub-pattern was changed from (label\.{0,1})+ (dot
        // optional on every repetition, so a dot-free run can be re-partitioned
        // 2^(n-1) ways) to (label\.)* (dot mandatory per repetition, so there is
        // exactly one way to partition any given string). If this ever regresses,
        // this single call will hang the whole test run rather than just failing.
        const evilInput = "a@" + "a".repeat(2000) + "<" ;
        const t0 = Date.now() ;
        const evilResult = $isemail(evilInput) ;
        const elapsed = Date.now() - t0 ;
        t.expect0(evilResult).false() ;
        t.expect1(elapsed < 200).true() ;

        // trailing dot after the domain is invalid, consistent with 'a@b.' already
        // being invalid : fixed as a side effect of the ReDoS patch (the old regex's
        // final [\d\.]+ alternative let a lone trailing '.' satisfy the domain).
        t.expect2($isemail('a@b.com.')).false() ;
        t.expect3($email('a@b.com.')).null() ;
        t.expect4($isemail('toto@yahoo.fr.')).false() ;

        // a single-label domain (no dot at all) is now accepted once its own
        // length already satisfies the final segment ; the old regex accidentally
        // required a spurious first outer-group iteration before it.
        t.expect5($isemail('abcdef@ba')).true() ;
        t.expect6($email('abcdef@ba')).is('abcdef@ba') ;
        t.expect7($isemail('"AB"@BA')).true() ;
        t.expect8($email('"AB"@BA')).is('"ab"@ba') ;

        // still invalid : the last label of a domain needs at least 2 characters
        t.expect9($isemail('abcdef@b')).false() ;

        // quadratic backtracking regression guard : the old final [\d.]+ alternative
        // overlapped the (label\.)* repetitions, so "a@" + "1.".repeat(n) + "!" had
        // O(n^2) possible partitions (1.3 s for n = 20000). The domain is now either
        // labels or a strict IPv4 address, and the email length is bounded to 254.
        const trap = "a@" + "1.".repeat(25000) + "!" ; // 50003 characters
        const t1 = Date.now() ;
        const trapResult = $isemail(trap) ;
        const trapElapsed = Date.now() - t1 ;
        t.expectA(trapResult).false() ;
        t.expectB(trapElapsed < 100).true() ;
        const shortTrap = "a@" + "1.".repeat(120) + "!" ; // under the 254 limit, rejected by the regexes themselves
        t.expectC($isemail(shortTrap)).false() ;

        // an IPv4 address is a valid domain, other numeric domains are not
        t.expectD($email('a@1.2.3.4')).is('a@1.2.3.4') ;
        t.expectE($isemail('john.doe@192.168.0.1')).true() ;
        t.expectF($isemail('a@1.2.3')).false() ;
        t.expectG($isemail('a@1.2.3.4.')).false() ;
        t.expectH($isemail('abcdef@b.1')).false() ;
        t.expectI($isemail('abcdef@..1')).false() ;
        t.expectJ($isemail('abcdef@b..cd')).false() ;
        t.expectK($isemail('a@@b.cd')).false() ;
        t.expectL($email('John.Doe@Sub.Example.COM')).is('john.doe@sub.example.com') ;
        t.expectM($isemail('"a@b"@example.com')).true() ;

        // RFC 5321 maximum length : 254 characters (after trimming)
        const email254 = 'a'.repeat(248) + '@b.com' ;
        const email255 = 'a'.repeat(249) + '@b.com' ;
        t.expectN(email254.length).is(254) ;
        t.expectO($email(email254)).is(email254) ;
        t.expectP($email(email255)).null() ;
        t.expectQ($isemail(email255)).false() ;
        t.expectR($email('  ' + email254 + ' ')).is(email254) ;
    }) ;

    group.unary("$isuuid() and $UUID() functions", async(t) => {
        t.expect0(U.isUUID()).true() ;
        t.expect1($isuuid('3C244E6D-A03E-4D45-A87C-B1E1F967B362')).true() ;
        t.expect2($isuuid('3C244E6D-A03E-4D45-A87C-B1E1F967B36')).false() ;
        t.expect3($isuuid('3C244E6D-A03E-4D45-A87C-B1E1H967B362')).false() ;
        t.expect4($isuuid(null)).false() ;
        t.expect5($isuuid(undefined)).false() ;
        t.expect6($isuuid('')).false() ;
        t.expect7($isuuid(5)).false() ;
        t.expect8($isuuid({})).false() ;
        t.expect9($isuuid('a14ceb40-ac4f-11ed-b648-67a97617e043')).true() ;
        t.expectA($isuuid('a14ceb40-ac4f-11ed-b648-67a97617e043', UUIDv1)).true() ;
        t.expectB($isuuid('a14ceb40-ac4f-11ed-b648-67a97617e043', UUIDv4)).false() ;
        t.expectC($isuuid('3C244E6D-A03E-4D45-A87C-B1E1F967B362', UUIDv1)).true() ;
        t.expectD($isuuid('3C244E6D-A03E-4D45-A87C-B1E1F967B362', UUIDv4)).true() ;
        t.expectE($isuuid('3C244E6D-A03E-5D45-A87C-B1E1F967B362', UUIDv4)).false() ;
        t.expectF($isuuid('3C244E6D-A03E-4D45-187C-B1E1F967B362', UUIDv4)).false() ;

        t.expectX($UUID('3C244E6D-A03E-4D45-A87C-B1E1F967B362')).is('3C244E6D-A03E-4D45-A87C-B1E1F967B362') ;
        t.expectY($UUID('3C244E6D-A03E-4D45-A87C-B1E1F967B36')).null() ;
        t.expectZ($UUID('3C244E6D-A03E-4D45-A87C-B1E1H967B362')).null() ;
    }) ;

    group.unary("$strings() function", async(t) => {
        t.expect0($strings()).is([]) ;
        t.expect1($strings(null)).is([]) ;
        t.expect2($strings(undefined)).is([]) ;
        t.expect3($strings("")).is(['']) ;
        t.expect4($strings([""])).is(['']) ;
        t.expect5($strings("44")).is(['44']) ;
        t.expect6($strings(["44"])).is(['44']) ;
        t.expect7($strings(null, '1', undefined, ["2"], null, ['3', '4'], '5', [], ['6'])).is(['1', '2', '3', '4', '5', '6']) ;
        t.expect8($strings([])).is([]) ;
        t.expect9($strings(null, [], undefined, null,[])).is([]) ;
    }) ;

    group.unary("$string() function", async(t) => {
        const conversionOptions:TSStringOptions = {
            trueValue: "YES",
            falseValue: "NO",
            nullRepresentation: "<null>",
            undefinedRepresentation: "<undefined>",
            objectToStringConversion: (v:any) => {
                const toPrimitive = v[Symbol.toPrimitive] ;
                if (typeof toPrimitive === 'function') {
                    try {
                        const p = toPrimitive.call(v, 'string') ;
                        if (typeof p === 'string') { return p ; }
                        if (typeof p === 'symbol') { return $symbol2string(p) ; }
                    }
                    catch { /* v's [Symbol.toPrimitive] misbehaved : fall through to valueOf() */ }
                }
                const valueOf = v.valueOf ;
                if (typeof valueOf === 'function') {
                    try {
                        const p = valueOf.call(v) ;
                        if (typeof p === 'string') { return p ; }
                        if (typeof p === 'number') { return $string(p) ; }
                    }
                    catch { /* nothing left to try */ }
                }
                return '<no representation>' ;
            },
        } ;
        t.expect0($string("abc")).is("abc") ;
        t.expect1($string("")).is("") ;
        t.expect2($string(undefined)).is("") ;
        t.expect3($string(null)).is("") ;
        t.expect4($string(42)).is("42") ;
        t.expect5($string(-3.5)).is("-3.5") ;
        t.expect6($string(42n)).is("42") ;
        t.expect7($string(true)).is("true") ;
        t.expect8($string(false)).is("false") ;
        t.expect9($string(true, conversionOptions)).is("YES") ;
        t.expectA($string(false, conversionOptions)).is("NO") ;
        t.expectB($string(undefined, conversionOptions)).is("<undefined>") ;
        t.expectC($string(null, conversionOptions)).is("<null>") ;
        t.expectD($string(new Set(), conversionOptions)).is("<no representation>") ;
        t.expectE($string({ a:1 }, conversionOptions)).is("<no representation>") ;
        t.expectF($string([1, 2, 3])).is("1,2,3") ;
        t.expectG($string({ toString:() => "custom" })).is("custom") ;
        t.expectH($string({ a:1 })).is("[object Object]") ;
        // symbols: the description / registered key is returned, not "Symbol(x)"
        t.expectI($string(Symbol("foo"))).is("foo") ;
        t.expectJ($string(Symbol())).is("") ;
        t.expectH($string(Symbol.for("global-key"))).is("global-key") ;
    }) ;

    group.unary('$objectsequal() function', async(t) => {
        const a = {
            ammo: 100000,
            contact: {
              birthday: "1966-04-13T00:00:00.000Z",
              completeName: 'John Doe',
              firstName: 'John',
              lang: 'en',
              lastName: 'Doe'
            },
            kind: 'four',
            name: 'A test object'
        } ;
        const b = {
            name: 'A test object',
            contact: {
              lastName: 'Doe',
              firstName: 'John',
              lang: 'en',
              birthday: "1966-04-13T00:00:00.000Z",
              completeName: 'John Doe'
            },
            ammo: 100000            
        }
        t.expect0($objectsequal(undefined,undefined)).true() ;
        t.expect1($objectsequal(null,null)).true() ;

        t.expect2($objectsequal(undefined,null)).false() ;
        t.expect3($objectsequal(null,undefined)).false() ;

        t.expect4($objectsequal(a,a)).true() ;
        t.expect5($objectsequal(b,b)).true() ;

        t.expect6($objectsequal(a,b)).false() ;
        t.expect7($objectsequal(b,a)).false() ;

        t.expectA($objectsequal({},{})).true() ;
        t.expectB($objectsequal({},undefined)).false() ;
        t.expectC($objectsequal({},null)).false() ;
        t.expectD($objectsequal(undefined,{})).false() ;
        t.expectE($objectsequal(null,{})).false() ;
                
        t.expectF($objectsequal(a,null)).false() ;
        t.expectG($objectsequal(a,undefined)).false() ;
        t.expectH($objectsequal(a,{})).false() ;
        t.expectI($objectsequal(null,a)).false() ;
        t.expectJ($objectsequal(undefined,a)).false() ;
        t.expectK($objectsequal({},a)).false() ;

        (b as any).kind = 'four' ;
        t.expectL($objectsequal(a,b)).true() ;
        t.expectM($objectsequal(b,a)).true() ;

        (b as any).kind = null ;
        t.expectN($objectsequal(a,b)).false() ;
        t.expectO($objectsequal(b,a)).false() ;

        (b as any).kind = undefined ;
        t.expectP($objectsequal(a,b)).false() ;
        t.expectQ($objectsequal(b,a)).false() ;

        (a as any).kind = null ;
        t.expectR($objectsequal(a,b)).false() ;
        t.expectS($objectsequal(b,a)).false() ;

        (a as any).kind = undefined ;
        t.expectT($objectsequal(a,b)).true() ;
        t.expectU($objectsequal(b,a)).true() ;

        delete (a as any).kind ;
        t.expectV($objectsequal(a,b)).true() ;
        t.expectW($objectsequal(b,a)).true() ;
        
        delete (b as any).kind ;
        t.expectX($objectsequal(a,b)).true() ;
        t.expectY($objectsequal(b,a)).true() ;

    }) ;

    group.unary('$equal() function used as $objectequals()', async(t) => {
        const a = {
            ammo: 100000,
            contact: {
              birthday: "1966-04-13T00:00:00.000Z",
              completeName: 'John Doe',
              firstName: 'John',
              lang: 'en',
              lastName: 'Doe'
            },
            kind: 'four',
            name: 'A test object'
        } ;
        const b = {
            name: 'A test object',
            contact: {
              lastName: 'Doe',
              firstName: 'John',
              lang: 'en',
              birthday: "1966-04-13T00:00:00.000Z",
              completeName: 'John Doe'
            },
            ammo: 100000            
        }
        t.expect0($equal(undefined,undefined)).true() ;
        t.expect1($equal(null,null)).true() ;

        t.expect2($equal(undefined,null)).false() ;
        t.expect3($equal(null,undefined)).false() ;

        t.expect4($equal(a,a)).true() ;
        t.expect5($equal(b,b)).true() ;

        t.expect6($equal(a,b)).false() ;
        t.expect7($equal(b,a)).false() ;

        t.expectA($equal({},{})).true() ;
        t.expectB($equal({},undefined)).false() ;
        t.expectC($equal({},null)).false() ;
        t.expectD($equal(undefined,{})).false() ;
        t.expectE($equal(null,{})).false() ;
                
        t.expectF($equal(a,null)).false() ;
        t.expectG($equal(a,undefined)).false() ;
        t.expectH($equal(a,{})).false() ;
        t.expectI($equal(null,a)).false() ;
        t.expectJ($equal(undefined,a)).false() ;
        t.expectK($equal({},a)).false() ;

        (b as any).kind = 'four' ;
        t.expectL($equal(a,b)).true() ;
        t.expectM($equal(b,a)).true() ;

        (b as any).kind = null ;
        t.expectN($equal(a,b)).false() ;
        t.expectO($equal(b,a)).false() ;

        (b as any).kind = undefined ;
        t.expectP($equal(a,b)).false() ;
        t.expectQ($equal(b,a)).false() ;

        (a as any).kind = null ;
        t.expectR($equal(a,b)).false() ;
        t.expectS($equal(b,a)).false() ;

        (a as any).kind = undefined ;
        t.expectT($equal(a,b)).true() ;
        t.expectU($equal(b,a)).true() ;

        delete (a as any).kind ;
        t.expectV($equal(a,b)).true() ;
        t.expectW($equal(b,a)).true() ;
        
        delete (b as any).kind ;
        t.expectX($equal(a,b)).true() ;
        t.expectY($equal(b,a)).true() ;

    })




}),

] ;
