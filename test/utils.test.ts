import { inspect } from "util";  
import { $browserOS, $exclusive, $hexadump, $inbrowser, $insp, $inspect, $jsonparse, $jsonstrip, $logterm, $mark, $noop, $pmap, $singleflight, $sleep, $stack, $term, $termclean, $writeterm, TSBrowserOS } from "../src/utils";
import { TSTest, __unexpectedExceptionText } from '../src/tstester';
import { $isobject, __browserOSFromGlobals } from "../src/core";
import { TSDate } from "../src/tsdate";
import { TSRange } from "../src/tsrange";
import { TSColor } from "../src/tscolor";
import { TSData } from "../src/tsdata";
import { TSCountry } from "../src/tscountry";
import { TSCharset } from "../src/tscharset";
import { $fusion, $issafekey } from "../src/commons";
import { $env } from "../src/env";
import { TSError } from "../src/tserrors";
import { $dictionaryFromMap } from "../src/mapset";
import { TSParser } from "../src/tsparser";
import { TSQualifier } from "../src/tsqualifier";
import { TSFusionTemplate } from "../src/tsfusion";

function stringifyMe(e: any) { return `${e}`; }

export const utilsGroups =TSTest.group("Other utils functions", async (group) => {
    if ($inbrowser() && typeof document !== 'undefined') {
        group.unary("$logterm() / $writeterm() in the HTML console", async (t) => {
            // while the element exists, all the terminal output goes into it : keep this short.
            // In a real browser the test page already has its console : it is renamed meanwhile.
            const pageConsole = document.getElementById('ftsconsole') ;
            if (pageConsole) { pageConsole.id = 'ftsconsole-saved' ; }
            const c = document.createElement('div') ;
            c.id = 'ftsconsole' ;
            document.body.appendChild(c) ;
            let html = '' ;
            try {
                $writeterm('&ra <b> & "c"&0') ;
                $logterm(' end\nnext', 1) ;
                for (let i = 0 ; i < 2000 ; i++) { $logterm('x') ; } // used to be quadratic (the whole innerHTML was rewritten)
                html = c.innerHTML ;
            }
            finally { 
                c.remove() ; 
                if (pageConsole) { pageConsole.id = 'ftsconsole' ; }
            }
            t.expect0(html.startsWith('a &lt;b&gt; &amp; "c" end<br>next1<br>x<br>')).true() ;
            t.expect1(html.split('<br>').length).is(2003) ;
        }) ;
    }
    const v0 = "Ceci est un test  RED  ";
    const vl = "&Z&0Ceci est un &!test&0&Y&r  RED  &0";
    const vl2 = "&Z&0Ceci est un &!test&0&Y&r  RED  \x1b[0m";
    const v2 = "\x1b[2J\x1b[H\x1b[0mCeci est un \x1b[1mtest\x1b[0m\x1b[43m\x1b[31m  RED  \x1b[0m";
    const v3 = "\x1b[2J\x1b[H\x1b[0mCeci est un \x1b[1mtest\x1b[0m\x1b[43\x1b[31m  RED  \x1b[0m";
    const v4 = "Ceci est un test\x1b[43  RED  ";
    const v5 = "&Y&0\x1b[2J&\x1b[H\x1b[0mCeci est& un && \x1b[1mtest\x1b[0m\x1b[43\x1b[31m  RED  \x1b[0m";
    const v6 = "&Ceci est& un & test\x1b[43  RED  ";

    const leaf = { leaf: 'common leaf' };
    const leaf2 = { leaf: 'common leaf2' };
    const set = new Set<any>();
    const map = new Map<any, any>();
    const uint8array = TSCharset.binaryCharset().uint8ArrayFromString('ABCDEFG\u0001') ;
    const uint16array = new Uint16Array([1, 2, 614]) ;
    const uint32array = new Uint32Array([1, 2, 614, 100000]) ;
    const ab = new ArrayBuffer(4) ;
    const ab8 = new Uint8Array(ab) ;
    ab8[0] = 7 ;
    ab8[1] = 11  ;
    ab8[2] = 128 ;
    ab8[3] = 255 ;   

    const ab2 = new ArrayBuffer(8) ;
    const ab16 = new Uint16Array(ab2) ;
    ab16[0] = 7 ;
    ab16[1] = 42  ;
    ab16[2] = 1542 ;
    ab16[3] = 25000 ;   

    set.add(leaf);
    set.add(leaf2);
    map.set('L1', leaf);
    map.set('L2', leaf2);

    let tree: any = {
        one: 1,
        two: 'two',
        abuf: ab,
        abuf2: ab2,
        buf: Buffer.from('ABCDEFG\u0001'),
        data: new TSData(uint8array),
        array8: uint8array,
        array16: uint16array,
        array32: uint32array,
        leaf: leaf,
        list: ['l', 'e', 'a', 'f', leaf],
        date: new TSDate(),
        date2: new Date(),
        range: new TSRange(1, 5),
        color: TSColor.rgb('red'),
        country: TSCountry.country("GB"),
        sub1: {
            sub: 1,
            sub2: {
                sub: 2,
                leaf: leaf,
                undef: undefined,
                fn: stringifyMe,
                nil: null,
                sub3: {
                    sub: 3,
                    flag: false,
                    sub4: {
                        sub: 4,
                        flag: true
                    },
                    sub4a: [
                        'sub4a',
                        leaf2,
                    ]
                }
            }
        },
        set: set,
        map: map
    }
    tree.sub1.sub2.parent = tree.sub1;
    tree.sub1.sub2.root = tree;
    tree.sub1.sub2.sub3.root = tree;
    tree.sub1.sub2.sub3.parent = tree.sub1.sub2;

    group.unary('$hexadump() reports a plain array element which is not a byte under its name', async(t) => {
        const nb = (fn:string) => (e:any) => e?.message === `${fn}: element #1 (300) is not a byte (an integer from 0 to 255).` ;
        t.expect0(() => $hexadump([65, 300] as any)).throws(nb('$hexadump()')) ;
    }) ;

    group.unary('$inbrowser() function', async(t) => {
        const g:any = globalThis ;
        if ($inbrowser()) {
            // a page has a DOM, a web worker or QuickJS has none, and none of them is Node
            if (typeof window !== 'undefined') { t.expect1(typeof document === 'undefined').false() ; }
            if (typeof document === 'undefined') { t.expect3(typeof g.process?.versions?.node).is('undefined') ; }
        }
        else {
            t.expect2(typeof document === 'undefined').true() ;
            t.expect4(typeof g.process?.versions?.node).is('string') ;
        }
        // the result is cached, and it is the detection done on the global object
        t.expect5($browserOS()).is($browserOS()) ;
        t.expect6(__browserOSFromGlobals(globalThis)).is($browserOS()) ;
        if ($isobject(g.std) && $isobject(g.os) && String(g.navigator?.userAgent).startsWith('quickjs')) { // QuickJS
            t.expect7($inbrowser()).true() ;
            t.expect8([TSBrowserOS.linux, TSBrowserOS.macOS, TSBrowserOS.windows].includes($browserOS())).true() ;
        }
    }) ;

    group.unary('__browserOSFromGlobals() detection', async(t) => {
        const nav = (userAgent:string, more?:object) => ({ navigator:{ userAgent, ...more } }) ;
        const dom = (userAgent:string, more?:object) => ({ window:nav(userAgent, more), document:{} }) ;
        const node = { process:{ versions:{ node:'24.22.1' } } } ;
        const cases:[any, TSBrowserOS, string][] = [
            [node,                                                      TSBrowserOS.notInBrowser, 'Node'],
            [{ ...node, navigator:{ userAgent:'Node.js/24' } },         TSBrowserOS.notInBrowser, 'Node 21+ (navigator)'],
            [{ process:{ versions:{ node:'24.3.0', bun:'1.3.0' } } },   TSBrowserOS.notInBrowser, 'Bun'],
            [{ ...node, ...dom('Mozilla/5.0 (Windows NT 10.0; Win64; x64)') }, TSBrowserOS.windows, 'jsdom or Electron'],
            [{ process:{ env:{} }, ...dom('Mozilla/5.0 (X11; Linux x86_64)') }, TSBrowserOS.linux, 'page with a process polyfill'],
            [{},                                                        TSBrowserOS.unknownOS, 'empty global object'],
            [null,                                                      TSBrowserOS.unknownOS, 'null'],
            [{ window:{} },                                             TSBrowserOS.unknownOS, 'window without document'],
            [dom('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'), TSBrowserOS.macOS, 'Safari macOS'],
            [dom('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', { maxTouchPoints:5 }), TSBrowserOS.iOS, 'Safari iPadOS (desktop UA)'],
            [dom('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'), TSBrowserOS.iOS, 'iPhone'],
            [dom('AppleCoreMedia/1.0.0.21J354 (Apple TV; U; CPU OS 17_0 like Mac OS X; en_us)'), TSBrowserOS.tvOS, 'Apple TV'],
            [dom('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36'), TSBrowserOS.android, 'Android'],
            [dom('Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'), TSBrowserOS.chromeOS, 'ChromeOS'],
            [dom('Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0'), TSBrowserOS.linux, 'Firefox Linux'],
            [dom('Mozilla/5.0 (X11; FreeBSD amd64; rv:120.0) Gecko/20100101 Firefox/120.0'), TSBrowserOS.unknownOS, 'FreeBSD'],
            [dom('Mozilla/5.0 (X11; Linux x86_64)', { userAgentData:{ platform:'Windows' } }), TSBrowserOS.windows, 'client hints first'],
            [dom('Mozilla/5.0 (Windows NT 10.0)', { userAgentData:{ platform:'' } }), TSBrowserOS.windows, 'empty client hints'],
            [dom('', { platform:'MacIntel' }),                          TSBrowserOS.macOS, 'navigator.platform'],
            [nav('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'),          TSBrowserOS.windows, 'web worker'],
            [{ navigator:{ userAgent:'quickjs-ng/0.18.0' } },          TSBrowserOS.unknownOS, 'QuickJS without --std'],
            [{ navigator:{ userAgent:'quickjs-ng/0.18.0' }, std:{}, os:{ platform:'darwin' } }, TSBrowserOS.macOS, 'QuickJS --std'],
            [{ std:{}, os:{ platform:'linux' } },                       TSBrowserOS.linux, 'QuickJS (bellard)'],
            [{ get window() { throw new Error('denied') ; } },          TSBrowserOS.unknownOS, 'throwing getter'],
            [{ process:{ versions:{ node:'24' } }, get window() { return undefined ; }, get navigator() { throw new Error('denied') ; } }, TSBrowserOS.notInBrowser, 'Node, throwing navigator'],
        ] ;
        for (const [g, os, label] of cases) { t.expect(__browserOSFromGlobals(g), label).is(os) ; }
    }) ;

    group.unary('__unexpectedExceptionText() keeps the message whatever the stack format', async(t) => {
        const err = (stack:string|undefined, message = 'bad thing', name = 'TypeError') => {
            const e = new Error(message) ; e.name = name ;
            Object.defineProperty(e, 'stack', { value:stack, configurable:true }) ;
            return e ;
        } ;
        t.expect0(__unexpectedExceptionText(err('TypeError: bad thing\n    at f (a.js:1:1)'))).is('TypeError: bad thing\n    at f (a.js:1:1)') ; // V8
        t.expect1(__unexpectedExceptionText(err('f@a.js:1:1\n@a.js:2:1\n'))).is('TypeError: bad thing\nf@a.js:1:1\n@a.js:2:1') ;      // SpiderMonkey, JavaScriptCore
        t.expect2(__unexpectedExceptionText(err('    at f (a.js:1:1)\n'))).is('TypeError: bad thing\n    at f (a.js:1:1)') ;            // QuickJS
        t.expect3(__unexpectedExceptionText(err(undefined))).is('TypeError: bad thing') ;
        t.expect4(__unexpectedExceptionText(err('f@a.js:1:1', ''))).is('TypeError\nf@a.js:1:1') ;
        t.expect5(__unexpectedExceptionText(err('a\nb\nc\nd\ne\nf\ng')).split('\n').length).is(6) ;
        t.expect6(__unexpectedExceptionText('a string')).is($inspect('a string')) ;
        // the real stack of this engine
        const e = new RangeError('real one') ;
        t.expect7(__unexpectedExceptionText(e).startsWith('RangeError: real one')).true() ;
    }) ;

    group.unary("$sleep() function", async (t) => {
        const start = $mark();
        await $sleep(150);
        const end = $mark();
        // setTimeout never fires early, so the meaningful assertion is the lower
        // bound ; the upper bound only guards against $sleep() hanging and must
        // stay loose enough for a loaded event loop / a slow headless engine.
        t.expect0(end-start).gte(0.145) ;
        t.expect1(end-start).lte(0.5) ;
    });

    group.unary("$pmap() order and concurrency", async (t) => {
        const items = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] ;
        let n = 0 ;
        for (const concurrency of [1, 3, Infinity]) {
            let pending = 0, max = 0 ;
            const res = await $pmap(items, async (x, i) => {
                max = Math.max(max, ++pending) ;
                await $sleep(1 + Math.floor(Math.random() * 4)) ;
                pending-- ;
                return x * 10 + i ;
            }, { concurrency:concurrency }) ;
            t.expect(res, `res-${n}`).is([0, 11, 22, 33, 44, 55, 66, 77, 88, 99]) ;
            t.expect(max, `max-${n++}`).is(Math.min(concurrency, items.length)) ;
        }
    }) ;

    group.unary("$pmap() inputs, sync values and invalid concurrency", async (t) => {
        t.expect0(await $pmap(null, x => x)).is([]) ;
        t.expect1(await $pmap([], x => x, { concurrency:null })).is([]) ;
        t.expect2(await $pmap(new Set(['a', 'b']), (x, i) => x + i, { concurrency:1 })).is(['a0', 'b1']) ;
        let pulled = 0 ;
        function *gen() { for (let i = 0 ; i < 5 ; i++) { pulled++ ; yield i ; } }
        t.expect3(await $pmap(gen(), x => x * 2, { concurrency:2 })).is([0, 2, 4, 6, 8]) ;
        t.expect4(pulled).is(5) ;
        // a synchronous throw stops everything at once : item 2 is never pulled
        pulled = 0 ;
        await t.expect5(() => $pmap(gen(), x => { if (x === 1) { throw new Error('sync') ; } return x ; })).rejects('sync') ;
        t.expect6(pulled).is(2) ;
        let calls = 0 ;
        for (const concurrency of [0, -1, 1.5, NaN]) {
            await t.expect7(() => $pmap([1], () => calls++, { concurrency:concurrency })).rejects(e => e instanceof TSError && e.message === '$pmap(): concurrency must be an integer >= 1 or Infinity') ;
        }
        t.expect8(calls).is(0) ;
    }) ;

    group.unary("$exclusive()", async (t) => {
        const events:string[] = [] ;
        const run = $exclusive(async (name:string, ms:number) => {
            events.push(`+${name}`) ;
            await $sleep(ms) ;
            if (name === 'b') { throw new Error('b failed') ; }
            events.push(`-${name}`) ;
            return name ;
        }) ;
        const sync = $exclusive((x:number) => { if (x < 0) { throw new Error('negative') ; } return x ; }) ;
        const [a, b, c] = [run('a', 10), run('b', 1), run('c', 1)] ;
        await t.expect0(b).rejects('b failed') ;
        t.expect1(await a).is('a') ;
        t.expect2(await c).is('c') ;       // a rejection does not block the queue
        t.expect3(events).is(['+a', '-a', '+b', '+c', '-c']) ;
        await t.expect4(sync(-1)).rejects('negative') ;  // a synchronous throw is a rejection
        t.expect5(await sync(2)).is(2) ;
    }) ;

    group.unary("$singleflight()", async (t) => {
        let calls = 0 ;
        const load = $singleflight(async (id:string, n:number) => { const c = ++calls ; await $sleep(1) ; if (n < 0) { throw new Error('bad') ; } return `${id}${c}` ; }) ;
        const p1 = load('a', 1), p2 = load('a', 2), p3 = load('b', 1) ;
        t.expect0(p1 === p2).true() ;      // same key (the first argument): the same pending promise
        t.expect1(p1 === p3).false() ;
        t.expect2([await p1, await p3]).is(['a1', 'b2']) ;
        t.expect3(await load('a', 1)).is('a3') ;  // forgotten once settled
        const e1 = load('e', -1) ;
        t.expect4(load('e', 1) === e1).true() ;
        await t.expect5(e1).rejects('bad') ;
        t.expect6(await load('e', 1)).is('e5') ; // forgotten after a rejection too
        const sum = $singleflight((a:number, b:number) => a + b, { key:(a:number, b:number) => `${a}+${b}` }) ;
        t.expect7(sum(1, 2)).is(3) ;       // not a promise: returned as it is
    }) ;

    group.unary("$pmap() fails fast", async (t) => {
        const unhandled:any[] = [] ;
        const onUnhandled = (e:any) => { unhandled.push(e) ; } ;
        const proc = (globalThis as any).process ;
        const nodeLike = typeof proc?.on === 'function' ;
        const browserLike = !nodeLike && typeof (globalThis as any).addEventListener === 'function' ;
        if (nodeLike) { proc.on('unhandledRejection', onUnhandled) ; }
        else if (browserLike) { (globalThis as any).addEventListener('unhandledrejection', onUnhandled) ; }

        let pulled = 0 ;
        function *gen() { for (let i = 0 ; i < 10 ; i++) { pulled++ ; yield i ; } }
        const started:number[] = [] ;
        let rejectLate:(e:any) => void = () => {} ;
        const late = new Promise<number>((_, rej) => { rejectLate = rej ; }) ;
        // 0 rejects after the failure, 1 succeeds, 2 rejects first
        await t.expect0(() => $pmap(gen(), async x => {
            started.push(x) ;
            if (x === 0) { return late ; }
            await $sleep(1) ;
            if (x === 2) { throw new Error('boom2') ; }
            return x ;
        }, { concurrency:2 })).rejects('boom2') ;
        rejectLate(new Error('late')) ;
        await $sleep(10) ;
        t.expect1(started).is([0, 1, 2]) ;
        t.expect2(pulled).is(3) ;
        t.expect3(unhandled.length).is(0) ;

        if (nodeLike) { proc.off('unhandledRejection', onUnhandled) ; }
        else if (browserLike) { (globalThis as any).removeEventListener('unhandledrejection', onUnhandled) ; }
    }) ;

    group.unary("$term() && $termclean() functions()", async (t) => {
        if ($inbrowser()) {
            t.expect0($term(vl)).is(v0);
            t.expect0($term(vl2)).is(v0);
        }
        else {
            t.expect0($term(vl)).is(v2);
            t.expect1($term(vl2)).is(v2);
        }
        t.expect2($termclean(v2)).is(v0);
        t.expect3($termclean(vl)).is(v0);
        t.expect4($termclean(v3)).is(v4);
        t.expect5($termclean(v5)).is(v6);
        // unknown '&?' escape sequence -> exercises the default branch of the escape switch
        t.expect6(typeof $term('&Q text')).is('string') ;
    });

    group.unary("$noop() / $stack() / $hexadump()", async (t) => {
        t.expect0($noop()).undef() ;

        const st = $stack() ;
        if (!$inbrowser()) {
            // structured call-frame stacks rely on Error.prepareStackTrace, a V8/Node-only API
            t.expect1(Array.isArray(st)).true() ;
            t.expect2((st as any[]).length).gt(0) ;
            t.expect3(typeof (st as any[])[0].getFileName === 'function').true() ;
        }
        else {
            t.expect1(!!st).true() ;   // some stack representation is returned (a string under SpiderMonkey)
        }

        // $hexadump just needs to run over a buffer holding '&', printable, and high bytes
        t.expect4($hexadump(Buffer.from([0x26, 0x41, 0x42, 0xff, 0x00, 0x7f, 0x80]))).undef() ;
        t.expect5($hexadump(null)).undef() ;
    }) ;

    group.unary("$jsonstrip() && $jsonparse() functions", async (t) => {
        // $jsonstrip() removes // and /* */ comments but keeps them inside strings
        t.expect0($jsonstrip(null)).is("") ;
        t.expect1($jsonstrip("")).is("") ;
        t.expect2($jsonstrip(`{"a":1} // trailing`)).is(`{"a":1} `) ;
        t.expect3($jsonstrip(`{ /* c */ "a":1 }`)).is(`{  "a":1 }`) ;
        t.expect4($jsonstrip(`{"u":"http://x/y","s":"a//b"}`)).is(`{"u":"http://x/y","s":"a//b"}`) ;
        t.expect5($jsonstrip(`{"s":"a\\"b//c"}`)).is(`{"s":"a\\"b//c"}`) ;   // escaped quote inside the string
        t.expect6($jsonstrip("[1] /* unclosed")).is("[1] ") ;

        // $jsonparse() : trims, optionally strips comments, returns undefined on failure
        t.expect7($jsonparse(`  {"a":1,"b":[2,3]}  `)).is({ a:1, b:[2,3] }) ;
        t.expect8($jsonparse(`{"a":1} // x`, true)).is({ a:1 }) ;
        t.expect9($jsonparse(`{"a":1} // x`)).undef() ;   // no strip -> invalid JSON
        t.expectA($jsonparse(null)).undef() ;
        t.expectB($jsonparse("   ")).undef() ;
        t.expectC($jsonparse("not json")).undef() ;
        t.expectD($jsonparse(TSData.fromString(`/*c*/[1,2,3]`), true)).is([1,2,3]) ;   // UTF-8 data source

        // the optional reviver is forwarded to JSON.parse()
        const dateReviver = (k:string, v:any) => k === 'd' ? new Date(v) : v ;
        const revived = $jsonparse(`{"d":"2020-01-02T00:00:00.000Z","n":5}`, false, dateReviver) ;
        t.expectE(revived?.d instanceof Date).true() ;
        t.expectF(revived?.n).is(5) ;
        // reviver + comment stripping together
        t.expectG($jsonparse(`/*c*/{"d":"2020-01-02T00:00:00.000Z"}`, true, dateReviver)?.d instanceof Date).true() ;
        // a throwing reviver is swallowed like any other parse failure
        t.expectH($jsonparse(`{"a":1}`, false, () => { throw new Error('boom') ; })).undef() ;
        // reviver can drop keys (returning undefined)
        t.expectI($jsonparse(`{"a":1,"secret":2}`, false, (k:string, v:any) => k === 'secret' ? undefined : v)).is({ a:1 }) ;
    }) ;

    group.description("==========================================");
    if ($inbrowser()) {
        group.description("Utils functions test is running in browser");
        group.description("==========================================");
    }
    else {
        group.description("Utils functions test is running in node.js");
        group.description("==========================================");

        // we don't run this test in browser mode because $insp() and $inspect() are the same in this context
        group.unary("$insp() function", async (t) => {
            t.expect($insp(tree).normalizeSpaces()).is(inspect(tree, false, 10).normalizeSpaces());
            // primitive values, including a symbol (it used to throw a TypeError)
            t.expect0($insp(Symbol('s'))).is('Symbol(s)') ;
            t.expect1($insp(10n)).is('10') ;
            t.expect2($insp({ a:[1, new Set(['x'])], m:new Map([['k', true]]) }).normalizeSpaces()).is(inspect({ a:[1, new Set(['x'])], m:new Map([['k', true]]) }, false, 10).normalizeSpaces()) ;
            t.description("-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.-.");
        });
    }

    group.unary("unsafe keys: '__proto__', 'constructor' and 'prototype' are never read nor written", async (t) => {
        const plain = (o:any) => Object.getPrototypeOf(o) === Object.prototype ;
        t.expect0([$issafekey('a'), $issafekey('__proto__'), $issafekey('constructor'), $issafekey('prototype'), $issafekey(Symbol('x')), $issafekey('Constructor')]).is([true, false, false, false, false, true]) ;
        // $jsonparse() removes them at all levels, even written with \u escapes
        const evil = '{"a":{"__proto__":{"x":1},"constructor":{"prototype":{"y":2}},"b":[{"prototype":3,"c":4}]},"\\u005f_proto__":{"z":3},"ok":2}' ;
        const v = $jsonparse(evil) ;
        t.expect1(v).is({ a:{ b:[{ c:4 }] }, ok:2 }) ;
        t.expect2(plain(v) && plain(v.a) && v.a.x === undefined && v.z === undefined).true() ;
        // the caller's reviver never receives them, and keeps its this and its other arguments
        const seen:string[] = [] ;
        const r = $jsonparse('{"constructor":1,"n":2,"o":{"m":3}}', false, function(this:any, k:string, val:any) { seen.push(k) ; return typeof val === 'number' && this ? val * 10 : val ; }) ;
        t.expect3(r).is({ n:20, o:{ m:30 } }) ;
        t.expect4(seen.includes('constructor')).false() ;
        t.expect5($jsonparse('{"text":"a constructor and a prototype","p":"https://x.org"}')).is({ text:'a constructor and a prototype', p:'https://x.org' }) ;
        // $fusion() (it used to change the prototype of the result)
        const [f] = $fusion({ a:1 }, JSON.parse('{"__proto__":{"polluted":1},"constructor":2,"b":2}')) ; // don't replace this by $jsonparse()
                                                                                                         // we want to create a real __proto__ property

        t.expect6([f, plain(f), (f as any).polluted]).is([{ a:1, b:2 }, true, undefined]) ;
        // .env files, maps, TSParser dictionaries and unchecked items, TSQualifier key paths
        t.expect7($env('A=1\nconstructor=2\n__proto__=3\nB=4')).is({ A:'1', B:'4' }) ;
        t.expect8($dictionaryFromMap(new Map<string, number>([['a', 1], ['__proto__', 2], ['prototype', 3]]))).is({ a:1 }) ;
        const dictParser = TSParser.define({ _keysType:'string', _valueItemsType:'int' })! ;
        const raw:any = { a:1 } ; Object.defineProperty(raw, '__proto__', { value:{ x:5 }, enumerable:true }) ; raw.constructor = 3 ;
        const d = dictParser.interpret(raw) ;
        t.expect9([d, plain(d)]).is([{ a:1 }, true]) ;
        const objParser = TSParser.define({ a:'int' })! ;
        const o = objParser.interpret(raw, { acceptsUncheckedItems:true }) ;
        t.expectA([o, plain(o)]).is([{ a:1 }, true]) ;
        t.expectB(TSParser.define({ a:'int' })!.parse('{"a":1,"__proto__":{"x":1}}')).is({ a:1 }) ;
        const derrs:string[] = [] ;
        TSParser.define({ a:'int', constructor:'string' } as any, derrs) ;
        t.expectC(derrs).is(["forbidden key 'constructor' for object node definition"]) ;
        t.expectD(TSQualifier.OK<any>('constructor.name').validateValue({ a:1 })).false() ;
        // fusion templates cannot read them
        const fe:string[] = [] ;
        const res = TSFusionTemplate.fromString('[{{o.constructor}}][{{o.__proto__}}][{{s.length}}]')!.fusionWithDataContext({ o:{}, s:'abc' }, {}, fe) ;
        t.expectE(res).is('[][][3]') ;
        t.expectF(fe.filter(e => e.includes('cannot be read in a fusion template')).length).is(2) ;
        t.expectG((new URLSearchParams('a=1&__proto__=2&constructor=3') as any).query()).is({ a:'1' }) ;
    }) ;

    group.unary("$jsonparse(): probable comments are stripped first, the other ones after a failure", async (t) => {
        t.expect0($jsonparse('// header\n{ "a":1, /* x */ "b":[1, // y\n 2] }', true)).is({ a:1, b:[1, 2] }) ; // found first
        t.expect1($jsonparse('{"a":/*x*/1,"b":2/*y*/}', true)).is({ a:1, b:2 }) ;  // not seen first: found by the failure
        t.expect2($jsonparse('{"u":"https://x.org/a//b","t":"a // b /* c */"}', true)).is({ u:'https://x.org/a//b', t:'a // b /* c */' }) ; // false positive
        t.expect3($jsonparse('{"a":1} // end', false)).undef() ;                       // strip is false
        const seen:string[] = [] ;
        t.expect4($jsonparse('{ "a":1, // c\n "b":2 }', true, (k:string, v:any) => { seen.push(k) ; return v ; })).is({ a:1, b:2 }) ;
        t.expect5(seen).is(['a', 'b', '']) ;                                           // the reviver is called once per key
    }) ;

    group.unary("$jsonparse(): comments stripped only when needed, unsafe keys written with \\u escapes", async (t) => {
        // with strip, a text with comments (even containing the unsafe words) is still parsed
        const commented = '{\n  // the constructor\n  "a":1, /* __proto__ and prototype */ "u":"http://x.org/*y*/",\n  "s":"a//b" // end\n}' ;
        t.expect0($jsonparse(commented, true)).is({ a:1, u:'http://x.org/*y*/', s:'a//b' }) ;
        t.expect1($jsonparse(commented)).undef() ;                       // strip=false is unchanged
        t.expect2($jsonparse('{"a":1} /* x', false)).undef() ;
        t.expect3($jsonparse('{"a":"//", "b":"/*"}', true)).is({ a:'//', b:'/*' }) ;
        t.expect4($jsonparse(' /* only */ ', true)).undef() ;
        // the caller's reviver is called exactly once per key, comments present or not
        for (const [i, src] of [commented, $jsonstrip(commented)].entries()) {
            const seen:string[] = [] ;
            const v = $jsonparse(src, true, (k:string, val:any) => { seen.push(k) ; return val ; }) ;
            t.expect(v, `r${i}a`).is({ a:1, u:'http://x.org/*y*/', s:'a//b' }) ;
            t.expect(seen, `r${i}b`).is(['a', 'u', 's', '']) ;
        }
        // a failing reviver is not called again on the stripped text
        let calls = 0 ;
        t.expect5($jsonparse('{"a":1}', true, () => { calls++ ; throw new Error('x') ; })).undef() ;
        t.expect6(calls).is(1) ;
        // escapes: "constructor" written with \u is removed, "é" kept, "Constructor" is not unsafe
        t.expect7($jsonparse('{"\\u0063onstructor":1,"\\u00e9t\\u00E9":"\\u20ac","Constructor":2}')).is({ 'été':'€', Constructor:2 }) ;
        t.expect8($jsonparse('{"pr\\u006Ftotype":1,"_\\u005Fproto__":{"x":1},"\\u0041":2}', true)).is({ A:2 }) ;
        t.expect9($jsonparse('{"x":{"constructo\\u0072":1, "y":"\\u00e9"}} // c', true)).is({ x:{ y:'é' } }) ;
    }) ;

});
