import { $declareAccessor, $declareMethod, $declareMethods, $deepFreeze, $freeze, TSConstructor } from "../src/object";
import { TSTest } from "../src/tstester";
import "../src/date";   // declares the Date.prototype.timestamp accessor
import "../src/mapset"; // declares the Set.prototype.length accessor
import "../src/array";  // declares the Array.prototype methods
import "../src/strings";  // declares the String.prototype methods
import "../src/number";   // declares the Number.prototype methods
import "../src/data";     // declares the Uint8Array and ArrayBuffer methods
import { $inbrowser } from "../src/utils";

// %HasFastProperties() of V8 (node only), or null if the natives syntax cannot be enabled here
function _v8FastPropertiesFunction():((o:object) => boolean)|null {
    if ($inbrowser()) { return null ; }
    try {
        const v8 = (globalThis as any).process?.getBuiltinModule?.('v8') ;
        if (!v8) { return null ; }
        v8.setFlagsFromString('--allow-natives-syntax') ;
        // the function must be compiled after the flag is set
        return new Function('o', 'return %HasFastProperties(o)') as (o:object) => boolean ;
    }
    catch { return null ; }
}

// $declareMethod() / $declareAccessor() throw plain strings (the file is kept
// independent from tserrors) ; t.expect(fn).toThrow() handles that.

export const objectGroups = TSTest.group("object.ts prototype declaration helpers", async (group) => {

    group.unary("$declareMethod() installs a working, non-enumerable method by default", async(t) => {
        class A { public v = 21 ; }
        $declareMethod(A as TSConstructor, { element:'double', implementation:function(this:any) { return this.v * 2 ; } }) ;
        const a = new A() as any ;
        t.expect0(a.double()).is(42) ;
        // default descriptor: not enumerable, not configurable
        const desc = Object.getOwnPropertyDescriptor(A.prototype, 'double')! ;
        t.expect1(desc.enumerable).false() ;
        t.expect2(desc.configurable).false() ;
        t.expect3(Object.keys(a).includes('double')).false() ;
    }) ;

    group.unary("$declareMethod() honours enumerable / configurable flags", async(t) => {
        class B {}
        $declareMethod(B as TSConstructor, { element:'m', implementation:() => 1, enumerable:true, configurable:true }) ;
        const desc = Object.getOwnPropertyDescriptor(B.prototype, 'm')! ;
        t.expect0(desc.enumerable).true() ;
        t.expect1(desc.configurable).true() ;
    }) ;

    group.unary("$declareMethod() rejects bad declarations", async(t) => {
        class C {}
        const impl = () => 0 ;
        t.expect0(() => $declareMethod(undefined as any, { element:'x', implementation:impl })).toThrow() ;
        t.expect1(() => $declareMethod(C as TSConstructor, { element:'', implementation:impl })).toThrow() ;
        t.expect2(() => $declareMethod(C as TSConstructor, { element:'x', implementation:null as any })).toThrow() ;
        t.expect3(() => $declareMethod(C as TSConstructor, { element:'x', implementation:'nope' as any })).toThrow() ;
        // a valid one still works after the failures
        t.expect4(() => $declareMethod(C as TSConstructor, { element:'ok', implementation:impl })).notToThrow() ;
    }) ;

    group.unary("$declareAccessor() installs getter and/or setter", async(t) => {
        class D { public _x = 0 ; }
        $declareAccessor(D as TSConstructor, {
            element:'x',
            getter:function(this:any) { return this._x ; },
            setter:function(this:any, v:any) { this._x = v * 10 ; },
        }) ;
        const d = new D() as any ;
        d.x = 4 ;
        t.expect0(d.x).is(40) ;
        t.expect1(d._x).is(40) ;

        class E {}
        $declareAccessor(E as TSConstructor, { element:'ro', getter:() => 'read-only' }) ;
        const e = new E() as any ;
        t.expect2(e.ro).is('read-only') ;
        const desc = Object.getOwnPropertyDescriptor(E.prototype, 'ro')! ;
        t.expect3(typeof desc.get).is('function') ;
        t.expect4(desc.set).undef() ;
        t.expect5(desc.enumerable).false() ;
    }) ;

    group.unary("$declareAccessor() rejects bad declarations", async(t) => {
        class F {}
        t.expect0(() => $declareAccessor(undefined as any, { element:'x', getter:() => 1 })).toThrow() ;
        t.expect1(() => $declareAccessor(F as TSConstructor, { element:'', getter:() => 1 })).toThrow() ;
        t.expect2(() => $declareAccessor(F as TSConstructor, { element:'x' })).toThrow() ;                 // neither getter nor setter
        t.expect3(() => $declareAccessor(F as TSConstructor, { element:'x', getter:'nope' as any })).toThrow() ;
        t.expect4(() => $declareAccessor(F as TSConstructor, { element:'x', setter:42 as any })).toThrow() ;
    }) ;
    group.unary("foundation-ts accessors on built-in classes can be declared again", async(t) => {
        // this is what happens when 2 copies of foundation-ts are loaded in the same application:
        // the second copy declares again the same accessors, which must not throw
        const tsDesc = Object.getOwnPropertyDescriptor(Date.prototype, 'timestamp')! ;
        const lenDesc = Object.getOwnPropertyDescriptor(Set.prototype, 'length')! ;
        t.expect0(tsDesc.configurable).true() ;
        t.expect1(lenDesc.configurable).true() ;
        t.expect2(tsDesc.enumerable).false() ;
        t.expect3(lenDesc.enumerable).false() ;
        try {
            t.expect4(() => $declareAccessor(Date, { element:'timestamp', configurable:true, getter:() => 'second copy' })).notToThrow() ;
            t.expect5(() => $declareAccessor(Set, { element:'length', configurable:true, getter:() => -1 })).notToThrow() ;
            t.expect6((new Date(0) as any).timestamp).is('second copy') ;  // the last declaration wins
            t.expect7(new Set([1, 2]).length).is(-1) ;
        }
        finally {
            // restore the original accessors for the other tests
            Object.defineProperty(Date.prototype, 'timestamp', tsDesc) ;
            Object.defineProperty(Set.prototype, 'length', lenDesc) ;
        }
        t.expect8(new Set([1, 2]).length).is(2) ;
        t.expect9(new Date(0).timestamp).is(tsDesc.get!.call(new Date(0))) ;
    }) ;
    group.unary("$declareMethod() honours the writable flag", async(t) => {
        class W {}
        $declareMethod(W as TSConstructor, { element:'fixed', implementation:() => 1 }) ;
        $declareMethod(W as TSConstructor, { element:'free', implementation:() => 2, writable:true }) ;
        t.expect0(Object.getOwnPropertyDescriptor(W.prototype, 'fixed')!.writable).false() ;    // default
        t.expect1(Object.getOwnPropertyDescriptor(W.prototype, 'free')!.writable).true() ;
    }) ;

    group.unary("$declareMethods() declares methods like native ones", async(t) => {
        class G {
            public v = 21 ;
            declare double:() => number ;
            declare add:(n:number) => number ;
        }
        $declareMethods(G, {
            double(this:G) { return this.v * 2 ; },
            add(this:G, n:number) { return this.v + n ; },
        }) ;
        const g = new G() ;
        t.expect0(g.double()).is(42) ;
        t.expect1(g.add(1)).is(22) ;
        t.expect2(g.double.name).is('double') ;                  // methods are named after their key
        // same descriptor as native methods: not enumerable, writable and configurable
        const desc = Object.getOwnPropertyDescriptor(G.prototype, 'double')! ;
        t.expect3(desc.enumerable).false() ;
        t.expect4(desc.writable).true() ;
        t.expect5(desc.configurable).true() ;
        const keys:string[] = [] ;
        for (const k in g) { keys.push(k) ; }
        t.expect6(keys).is(['v']) ;                              // invisible to for...in loops
        // declaring again (eg. a second copy of foundation-ts) does not throw and the last one wins
        t.expect7(() => $declareMethods(G, { double(this:G) { return this.v * 3 ; } })).notToThrow() ;
        t.expect8(g.double()).is(63) ;
        // a bad implementation is still rejected
        t.expect9(() => $declareMethods(G, { add:null as any })).toThrow() ;
    }) ;

    group.unary("methods declared by foundation-ts on built-in classes", async(t) => {
        const desc = Object.getOwnPropertyDescriptor(Array.prototype, 'sum')! ;
        t.expect0(desc.enumerable).false() ;
        t.expect1(desc.writable).true() ;
        t.expect2(desc.configurable).true() ;
        const keys:string[] = [] ;
        for (const k in [10, 20]) { keys.push(k) ; }
        t.expect3(keys).is(['0', '1']) ;                         // no added method in for...in loops
        t.expect4([1, 2, 3].sum()).is(6) ;
        t.expect5([].last.name).is('last') ;
        // aliases share the implementation of the aliased method (Date.prototype.leafInspect is no
        // longer an alias of toISOString() since 1.8.14: it does not throw on an invalid Date)
        class H { a() { return 1 ; } }
        $declareMethods(H, { b:H.prototype.a } as any) ;
        t.expect6((H.prototype as any).b === H.prototype.a).true() ;
    }) ;

    // V8 puts a prototype in the slow dictionary mode when it becomes the prototype of another object
    // (eg. `class X extends String`) and makes it fast again only through objects, never through
    // primitives: $declareMethod() / $declareAccessor() keep the extended prototypes fast (node only)
    group.unary("built-in prototypes extended by foundation-ts keep fast properties in V8", async(t) => {
        const fast = _v8FastPropertiesFunction() ;
        if (!fast) { return ; }
        const protos:[string, object][] = [
            ['String', String.prototype], ['Array', Array.prototype], ['Number', Number.prototype],
            ['Date', Date.prototype], ['Map', Map.prototype], ['Set', Set.prototype],
            ['Uint8Array', Uint8Array.prototype], ['ArrayBuffer', ArrayBuffer.prototype]
        ] ;
        t.expect0(protos.filter(([, p]) => !fast(p)).map(([name]) => name)).is([]) ;
        // a class extending a built-in class after the library is loaded does not make it slow
        class XString extends String {}
        class XNumber extends Number {}
        t.expect1(new XString('a').length + new XNumber(2).valueOf()).is(3) ;
        t.expect2(fast(String.prototype)).true() ;
        t.expect3(fast(Number.prototype)).true() ;
        // control (the check itself works): a prototype never declared on goes to dictionary mode
        class P {}
        t.expect4(fast(P.prototype)).true() ;
        class XP extends P {}
        t.expect5(new XP() instanceof P).true() ;
        t.expect6(fast(P.prototype)).false() ;
    }) ;
    group.unary('$freeze()', async (t) => {
        class K { public a = { b:1 } ; }
        const o = { a:{ b:1 }, c:[1] }, arr = [1, [2]], fn = () => 1, k = new K(), re = /a/g, map = new Map() ;
        t.expect0($freeze(o) === o && Object.isFrozen(o)).true() ;                       // returns its argument
        t.expect1(Object.isFrozen(o.a) || Object.isFrozen(o.c)).false() ;                // shallow only
        t.expect2($freeze(arr) === arr && Object.isFrozen(arr) && !Object.isFrozen(arr[1])).true() ;
        t.expect3($freeze(fn) === fn && Object.isFrozen(fn)).true() ;
        t.expect4($freeze(k) === k && Object.isFrozen(k) && !Object.isFrozen(k.a)).true() ;
        t.expect5($freeze(re) === re && $freeze(map) === map && Object.isFrozen(re) && Object.isFrozen(map)).true() ;
        t.expect6(() => { (o as any).a = 2 ; }).toThrow((e:any) => e instanceof TypeError) ;
        const frozen = Object.freeze({ x:1 }) ;
        t.expect7($freeze(frozen) === frozen).true() ;                                    // already frozen: as is
        t.expect8([$freeze(1), $freeze('s'), $freeze(true), $freeze(null), $freeze(undefined)]).is([1, 's', true, null, undefined]) ;
        const sym = Symbol('s'), big = BigInt(1) ;
        t.expect9($freeze(sym) === sym && $freeze(big) === big).true() ;
    }) ;

    group.unary('$deepFreeze()', async (t) => {
        const isTypeError = (e:any) => e instanceof TypeError ;
        class K { public a = { b:1 } ; }
        const re = /a/g, map = new Map([['k', { v:1 }]]), set = new Set([{ v:2 }]), k = new K() ;
        const bare = Object.create(null) ; bare.x = { y:[1] } ;
        const src:any = { a:{ b:{ c:[1, { d:2 }, [3]] } }, re, map, set, k, bare } ;
        src.self = src ; src.a.b.up = src.a ;                                           // cycles
        t.expect0($deepFreeze(src) === src).true() ;                                    // returns its argument
        t.expect1([src, src.a, src.a.b, src.a.b.c, src.a.b.c[1], src.a.b.c[2], bare, bare.x, bare.x.y].every(o => Object.isFrozen(o))).true() ;
        t.expect2([re, map, set, k, k.a, map.get('k'), [...set][0]].some(o => Object.isFrozen(o))).false() ;
        t.expect3(() => { src.a.b.c[1].d = 3 ; }).toThrow(isTypeError) ;
        t.expect4(() => { src.z = 1 ; }).toThrow(isTypeError) ;
        t.expect5(src.a.b.c[1].d).is(2) ;
        re.lastIndex = 0 ;
        t.expect6([re.test('a'), re.test('a')]).is([true, false]) ;                     // lastIndex still writable
        map.set('l', { v:3 }) ; set.add({ v:4 }) ; k.a.b = 2 ;
        t.expect7([map.size, set.size, k.a.b]).is([2, 2, 2]) ;
        // an already frozen object is not visited again (its content is left as is)
        const inner = { e:1 } ;
        const frozen = Object.freeze({ inner }) ;
        t.expect8($deepFreeze({ frozen }).frozen === frozen).true() ;
        t.expect9(Object.isFrozen(inner)).false() ;
        const arr = [1, [2]] ;
        t.expectA($deepFreeze(arr) === arr && Object.isFrozen(arr) && Object.isFrozen(arr[1])).true() ;
        // primitives, null and undefined are returned as is
        t.expectB([$deepFreeze(1), $deepFreeze('s'), $deepFreeze(true), $deepFreeze(null), $deepFreeze(undefined)]).is([1, 's', true, null, undefined]) ;
        const fn = () => 1 ;
        t.expectC($deepFreeze(fn) === fn && !Object.isFrozen(fn)).true() ;              // functions are left as is
    }) ;
}) ;
