import { $keys } from '../src/commons';
import { Ascending, Descending, Same } from '../src/types';
import { TSArea, TSAssertFormat, TScm2Pixels, TSCompareSizes, TSDocumentFormats, TSEqualPoints, TSEqualSizes, TSInches2Pixels, TSmm2Pixels, TSPixels2cm, TSPixels2Inches, TSPixels2mm, TSRect, TSRectEdge } from '../src/tsgeometry';
import { TSError } from '../src/tserrors';
import { TSTest } from '../src/tstester';
import { $inspect } from '../src/utils';

// a matcher for toThrow(): a TSError with this exact message
const tsError = (message:string) => (e:any) => e instanceof TSError && e.message === message ;

export const geometryGroups = TSTest.group("Geometry functions and classes", async (group) => {
    group.unary("TSRect inspection, TSAssertFormat() with a too large size", async(t) => {
        const r = new TSRect(1, 2, 3, 4) ;
        t.expect0($inspect(r)).is(r.toString()) ;
        t.expectA(r.toString()).is('{ x:1, y:2, w:3, h:4 }') ; // it was '{ x = 1, y = 2), w:3, h:4 }'
        t.expect1(TSAssertFormat({ w:1e9, h:1000 })).is(TSDocumentFormats.max) ;
        t.expect2(TSAssertFormat({ w:1e9, h:1000 }, { maximalSize:{ w:2000, h:2000 } })).is({ w:2000, h:2000 }) ;
        t.expect3(() => TSAssertFormat({ w:1e9, h:1000 }, { oversizeRaise:true })).throws('TSAssertFormat(): size format too large') ;
    }) ;

    const A = new TSRect(10.5, 20.5, 3.5, 7.2) ;
    const B = new TSRect([10.5, 20.5, 3.5, 7.2]) ;
    const C = new TSRect(A) ;
    const D = new TSRect(A.origin, 3.5, 7.2) ;
    const E = new TSRect(10.5, 20.5, A.size) ;
    const F = new TSRect(A.origin, A.size) ;
    const G = new TSRect(0, 0, TSmm2Pixels(210), TSmm2Pixels(297)) ;
    const H = new TSRect('a4') ;
    const FA = new TSRect({x:10.5, y:20.5, w:3.5, h:7.2})
    const FB = new TSRect(B.frame)

    group.unary("TSRect creation", async(t) => {
        t.expect0(A).is(B) ;
        t.expect1(A).is(C) ;
        t.expect2(A).is(D) ;
        t.expect3(A).is(E) ;
        t.expect4(A).is(F) ;
        t.expect5(G).is(H) ;
        t.expect6(FA).is(A) ;
        t.expect7(FB).is(B) ;
    }) ;

    group.unary("TSRect.closedPolygon()", async(t) => {
        let p = A.closedPolygon() ;
        t.expect0(p[0]).is({x:10.5, y:20.5}) ;
        t.expect1(p[1]).is({x:14, y:20.5}) ;
        t.expect2(p[2]).is({x:14, y:27.7}) ;
        t.expect3(p[3]).is({x:10.5, y:27.7}) ;
        t.expect4(p[4]).is({x:10.5, y:20.5}) ;

        p = A.closedPolygon(true) ;
        t.expectA(p[0]).is({x:10.5, y:20.5}) ;
        t.expectB(p[1]).is({x:10.5, y:27.7}) ;
        t.expectC(p[2]).is({x:14, y:27.7}) ;
        t.expectD(p[3]).is({x:14, y:20.5}) ;
        t.expectE(p[4]).is({x:10.5, y:20.5}) ;
    }) ;

    group.unary("TSRect.contains()", async(t) => {
        t.expect0(B.contains({x:A.midX, y:A.midY})).true() ;
        t.expect1(B.contains([A.midX, A.midY])).true() ;
        t.expect2(B.contains([A.midX, Number.NaN])).false() ;
        t.expect3(B.contains([Number.NaN, A.midY])).false() ;
        t.expect4(B.contains([Number.NaN, Number.NaN])).false() ;
        t.expect5(B.contains({x:0, y:A.midY})).false() ;
        t.expect6(B.contains([0, A.midY])).false() ;
        t.expect7(B.contains(A)).true() ;
        t.expect8(A.contains(B)).true() ;
        t.expect9(G.integralRect().contains(H)).true() ;
        t.expectA(G.integralRect().contains([H.x, H.y])).true() ;
        t.expectB(G.integralRect().contains([H.x, H.y, H.w, H.h])).true() ;
        t.expectC(A.integralRect().contains(A)).true() ;
    }) ;

    group.unary("TSRect.integralRect()", async(t) => {
        t.expect0(A.integralRect()).is(new TSRect(10,20,4,8))
        t.expect1(A.integralRect().integralRect()).is(new TSRect(10,20,4,8))
    }) ;

    group.unary("TSRect.intersection()", async(t) => {
        t.expect0(A.integralRect().intersection(A)).is(A) ;
        t.expect1(A.intersection(A.integralRect())).is(A) ;
        t.expect2(G.intersection(new TSRect(10,15,1000,2000))).is(new TSRect(10,15,G.width-10, G.height-15)) ;
        t.expect3(G.intersection([10,15,1000,2000])).is(new TSRect(10,15,G.width-10, G.height-15)) ;
        t.expect4(G.intersection(new TSRect(1000,1000,1000,2000))).is(new TSRect()) ;
        t.expect5(G.intersection([1000,1000,1000,2000])).is(new TSRect()) ;
        // intersection() throws when the passed array parameter is not a valid TSRect (it returned an empty rect)
        const badArray = tsError('TSRect.intersection(): invalid rect array parameter') ;
        t.expect6(() => G.intersection([10,15,1000,Number.NaN])).toThrow(badArray) ;
        t.expect7(() => G.intersection([10,15,Number.NaN,2000])).toThrow(badArray) ;
        t.expect8(() => G.intersection([10, Number.NaN, 1000, 2000])).toThrow(badArray) ;
        t.expect9(() => G.intersection([Number.NaN,15,1000,2000])).toThrow(badArray) ;
    }) ;

    group.unary("TSRect.intersects()", async(t) => {
        t.expect0(A.integralRect().intersects(A)).true() ;
        t.expect1(A.intersects(A.integralRect())).true() ;
        t.expect2(A.intersects(new TSRect(10,15,1000,2000))).true() ;
        t.expect3(G.intersects(new TSRect(1000,1000,1000,2000))).false() ;
        t.expect4(A.intersects([10,15,1000,2000])).true() ;
        t.expect5(A.intersects([10,Number.NaN,1000,2000])).false() ;
        t.expect6(G.intersects([1000,1000,1000,2000])).false() ;
        t.expect7(G.intersects([1000,1000,Number.NaN,2000])).false() ;
    }) ;

    group.unary("TSRect.union()", async(t) => {
        t.expect0(A.integralRect().union(A)).is(A.integralRect()) ;
        t.expect1(A.union(A.integralRect())).is(A.integralRect()) ;
        t.expect2(G.union(new TSRect(10,15,1000,2000))).is(new TSRect(0,0,1010, 2015)) ;
        t.expect3(G.union(new TSRect(1000,1000,1000,2000))).is(new TSRect(0,0,2000,3000)) ;
        t.expect4(G.union([10,15,1000,2000])).is(new TSRect(0,0,1010, 2015)) ;
        t.expect5(G.union([1000,1000,1000,2000])).is(new TSRect(0,0,2000,3000)) ;

        // an empty operand is ignored ; 2 empty rects give the canonical empty rect (0, 0, 0, 0) in both directions
        const e1 = new TSRect(5, 5, 0, 0), e2 = new TSRect(100, 100, 0, 10) ;
        t.expect6(e1.union(e2)).is(new TSRect(0, 0, 0, 0)) ;
        t.expect7(e2.union(e1)).is(new TSRect(0, 0, 0, 0)) ;
        t.expect8(e2.union(G)).is(G) ;
        t.expect9(G.union(e2)).is(G) ;
        t.expectB(e1.union([100, 100, 0, 10])).is(new TSRect(0, 0, 0, 0)) ;
        t.expectC(e1.union(null)).is(e1) ;                                // null: still a copy of this rect

        // union() throws when the passed array parameter is not a valid TSRect
        t.expectA(() => G.union([10,15,Number.NaN,2000])).toThrow(tsError('TSRect.union(): invalid rect array parameter')) ;
    }) ;

    group.unary("geometry unit conversions & size/point helpers", async(t) => {
        t.expect0(TSPixels2cm(TScm2Pixels(4))).is(4) ;
        t.expect1(TSPixels2mm(TSmm2Pixels(40))).is(40) ;
        t.expect2(TSPixels2Inches(TSInches2Pixels(2))).is(2) ;
        t.expect3(TSEqualPoints({ x:1, y:2 }, { x:1, y:2 })).true() ;
        t.expect4(TSEqualPoints({ x:1, y:2 }, { x:1, y:3 })).false() ;
        t.expect5(TSEqualSizes({ w:3, h:4 }, { w:3, h:4 })).true() ;
        t.expect6(TSEqualSizes({ w:3, h:4 }, { w:3, h:5 })).false() ;
        t.expect7(TSArea({ w:3, h:4 })).is(12) ;
        t.expect8(TSCompareSizes({ w:2, h:2 }, { w:3, h:3 })).is(Ascending) ;
        t.expect9(new TSRect(10, 20, 100, 40).toString().length).gt(0) ;
    }) ;

    group.unary("TSRect getters, clone(), toArray() && toJSON()", async(t) => {
        const R = new TSRect(10, 20, 100, 40) ;
        t.expect0(R.minX).is(10) ;
        t.expect1(R.minY).is(20) ;
        t.expect2(R.maxX).is(110) ;
        t.expect3(R.maxY).is(60) ;
        t.expect4(R.midX).is(60) ;
        t.expect5(R.midY).is(40) ;
        t.expect6(R.width).is(100) ;
        t.expect7(R.height).is(40) ;
        t.expect8(R.origin).is({ x:10, y:20 }) ;
        t.expect9(R.size).is({ w:100, h:40 }) ;
        t.expectA(R.frame).is({ x:10, y:20, w:100, h:40 }) ;
        t.expectB(R.isEmpty).false() ;
        t.expectC(new TSRect(10, 20, 0, 40).isEmpty).true() ;
        t.expectD(new TSRect(10, 20, 100, 0).isEmpty).true() ;
        t.expectE(new TSRect().isEmpty).true() ;
        // toArray() sends [x, y, w, h]
        t.expectF(R.toArray()).is([10, 20, 100, 40]) ;
        t.expectG(R.toJSON()).is({ x:10, y:20, w:100, h:40 }) ;
        const c = R.clone() ;
        t.expectH(c).is(R) ;
        t.expectI(c === R).false() ;
        c.x = 999 ;
        t.expectJ(R.minX).is(10) ;   // clone is independent
    }) ;

    group.unary("TSRect.offset() && inset()", async(t) => {
        const R = new TSRect(10, 20, 100, 40) ;
        t.expect0(R.offset(5, -3)).is(new TSRect(15, 17, 100, 40)) ;
        t.expect1(R.offset(0, 0)).is(R) ;
        t.expect2(R.offsetRect(-10, -20)).is(new TSRect(0, 0, 100, 40)) ;
        // inset() with a positive amount actually grows the rect (negative amount shrinks it)
        t.expect3(R.inset(10, 5)).is(new TSRect(0, 15, 120, 50)) ;
        t.expect4(R.inset(-10, -5)).is(new TSRect(20, 25, 80, 30)) ;
        t.expect5(R.insetRect(0, 0)).is(R) ;

        t.expect6(() => R.offset(Number.NaN, 0)).toThrow() ;
        t.expect7(() => R.inset(-60, 0)).toThrow() ;   // would make width negative
    }) ;

    group.unary("TSRect.divide()", async(t) => {
        const R = new TSRect(10, 20, 100, 40) ;   // maxX 110, maxY 60

        let [slice, rem] = R.divide(30, TSRectEdge.TSMinXEdge) ;
        t.expect0(slice).is(new TSRect(10, 20, 30, 40)) ;
        t.expect1(rem).is(new TSRect(40, 20, 70, 40)) ;

        [slice, rem] = R.divide(200, TSRectEdge.TSMinXEdge) ;   // amount > width
        t.expect2(slice).is(new TSRect(10, 20, 100, 40)) ;
        t.expect3(rem).is(new TSRect(110, 20, 0, 40)) ;

        [slice, rem] = R.divide(10, TSRectEdge.TSMinYEdge) ;
        t.expect4(slice).is(new TSRect(10, 20, 100, 10)) ;
        t.expect5(rem).is(new TSRect(10, 30, 100, 30)) ;

        [slice, rem] = R.divide(30, TSRectEdge.TSMaxXEdge) ;
        t.expect6(slice).is(new TSRect(80, 20, 30, 40)) ;
        t.expect7(rem).is(new TSRect(10, 20, 70, 40)) ;

        [slice, rem] = R.divide(10, TSRectEdge.TSMaxYEdge) ;
        t.expect8(slice).is(new TSRect(10, 50, 100, 10)) ;
        t.expect9(rem).is(new TSRect(10, 20, 100, 30)) ;

        [slice, rem] = R.divide(Number.POSITIVE_INFINITY, TSRectEdge.TSMinXEdge) ;   // amount clamped to max(w,h)
        t.expectA(slice).is(new TSRect(10, 20, 100, 40)) ;
        t.expectB(rem).is(new TSRect(110, 20, 0, 40)) ;

        [slice, rem] = R.divide(-5, TSRectEdge.TSMinXEdge) ;   // negative amount clamped to 0
        t.expectC(slice).is(new TSRect(10, 20, 0, 40)) ;
        t.expectD(rem).is(new TSRect(10, 20, 100, 40)) ;

        t.expectE(() => R.divide(10, 99 as TSRectEdge)).toThrow() ;   // invalid edge
    }) ;

    group.unary("TSRect.containsPoint(), containsRect() && containedIn()", async(t) => {
        const R = new TSRect(10, 20, 100, 40) ;
        t.expect0(R.containsPoint({ x:60, y:40 })).true() ;
        t.expect1(R.containsPoint([60, 40])).true() ;
        t.expect2(R.containsPoint([10, 20])).true() ;          // border is inside
        t.expect3(R.containsPoint([9, 40])).false() ;
        t.expect4(R.containsPoint([60, 40, 1, 1])).false() ;   // a 4-element array is not a point

        t.expect5(R.containsRect(new TSRect(20, 30, 10, 10))).true() ;
        t.expect6(R.containsRect([20, 30, 10, 10])).true() ;
        t.expect7(R.containsRect([200, 200, 10, 10])).false() ;
        t.expect8(R.containsRect([60, 40])).false() ;          // a 2-element array is not a rect

        t.expect9(R.containedIn(new TSRect(0, 0, 200, 200))).true() ;
        t.expectA(R.containedIn([0, 0, 200, 200])).true() ;
        t.expectB(R.containedIn(R)).true() ;
        t.expectC(R.containedIn(new TSRect(0, 0, 50, 50))).false() ;
        t.expectD(R.containedIn(null)).false() ;
        t.expectE(R.containedIn([0, 0, Number.NaN, 200])).false() ;   // invalid array -> false, no throw
    }) ;

    group.unary("TSRect method aliases match their canonical method exactly", async(t) => {
        const R = new TSRect(10, 20, 100, 40) ;
        const other = new TSRect(50, 30, 200, 100) ;

        t.expect0(R.containedInRect(other)).is(R.containedIn(other)) ;
        t.expect1(R.intersectsRect(other)).is(R.intersects(other)) ;
        t.expect2(R.intersectionRect(other)).is(R.intersection(other)) ;
        t.expect3(R.unionRect(other)).is(R.union(other)) ;
        t.expect4(R.offsetRect(5, -3)).is(R.offset(5, -3)) ;
        t.expect5(R.insetRect(10, 5)).is(R.inset(10, 5)) ;
        t.expect6(R.integralRect()).is(R.integral()) ;
        t.expect7(R.divideRect(30, TSRectEdge.TSMinXEdge)).is(R.divide(30, TSRectEdge.TSMinXEdge)) ;

        // and each alias must produce the geometrically correct answer, not
        // just "whatever the canonical method happens to return"
        t.expect8(R.intersectionRect(other)).is(new TSRect(50, 30, 60, 30)) ;
        t.expect9(R.unionRect(other)).is(new TSRect(10, 20, 240, 110)) ;
    }) ;

    group.unary("TSRect.compare()", async(t) => {
        const R = new TSRect(10, 20, 100, 40) ;
        const A = new TSRect(0, 0, 10, 10) ;     // area 100
        const B = new TSRect(5, 5, 10, 10) ;     // area 100, origin > A on both axis
        const C = new TSRect(0, 0, 5, 5) ;       // area 25
        const D = new TSRect(0, 7, 10, 10) ;     // area 100, same minX as A
        const A2 = new TSRect(0, 5, 10, 10) ;    // area 100
        const E = new TSRect(5, 0, 10, 10) ;     // area 100, origin not comparable to A2

        t.expect0(R.compare(R)).is(Same) ;
        t.expect1(R.compare(R.clone())).is(Same) ;
        t.expect2(A.compare(B)).is(Ascending) ;
        t.expect3(B.compare(A)).is(Descending) ;
        t.expect4(C.compare(A)).is(Ascending) ;      // smaller area
        t.expect5(A.compare(C)).is(Descending) ;
        t.expect6(A.compare(D)).is(Ascending) ;      // same area, same minX, A above D
        t.expect7(A2.compare(E)).undef() ;     // same area, origins not comparable
        t.expect8(R.compare('not a rect' as any)).undef() ;
        t.expect9(R.compare(null as any)).undef() ;
    }) ;

    group.unary("TSRect creation with formats", async(t) => {
        const formatKeys = $keys(TSDocumentFormats) ;
        for (let f of formatKeys) {
            const newRect = new TSRect(f) ;
            t.expect(newRect.size,f).is(TSDocumentFormats[f]) ;
        }
    }) ;

    group.unary("TSAssertFormat() function", async(t) => {
        const mini = TSDocumentFormats['min'] ;
        const maxi = TSDocumentFormats['max'] ;
        const dflt = TSDocumentFormats['a4'] ;
        t.expect0(TSAssertFormat({w:2,h:105})).is(mini) ;
        t.expect1(TSAssertFormat({w:105,h:2})).is(mini) ;
        t.expect2(TSAssertFormat({w:2,h:2})).is(mini) ;
        t.expect3(TSAssertFormat({w:2,h:200000})).is(mini) ;
        t.expect4(TSAssertFormat({w:200000,h:2})).is(mini) ;
        t.expect5(TSAssertFormat({w:200000,h:200000})).is(maxi) ;
        t.expect6(TSAssertFormat({w:0,h:0})).is(mini) ;
        t.expect7(TSAssertFormat({w:1000,h:-1})).is(dflt) ;
        t.expect8(TSAssertFormat({w:-1,h:1000})).is(dflt) ;
        t.expect9(TSAssertFormat({w:200000,h:-1})).is(dflt) ;
        t.expectA(TSAssertFormat({w:-1,h:200000})).is(dflt) ;
        t.expectB(TSAssertFormat({w:20000,h:200000})).is(maxi) ;
        t.expectC(TSAssertFormat({w:200000,h:20000})).is(maxi) ;
        t.expectD(TSAssertFormat({w:-100,h:-100})).is(dflt) ;
        t.expectE(TSAssertFormat({w:20000,h:Number.NaN})).is(dflt) ;
        t.expectF(TSAssertFormat({w:Number.NaN,h:20000})).is(dflt) ;
        t.expectG(TSAssertFormat({w:Number.NaN,h:Number.NaN})).is(dflt) ;
        t.expectH(TSAssertFormat({w:20000,h:Infinity})).is(maxi) ;
        t.expectI(TSAssertFormat({w:Infinity,h:20000})).is(maxi) ;
        t.expectJ(TSAssertFormat({w:10,h:Infinity})).is(mini) ;
        t.expectK(TSAssertFormat({w:Infinity,h:10})).is(mini) ;
    }) ;


    group.unary('TSRect constructor with an unknown document format', async (t) => {
        t.expect0(() => new TSRect(1, 2, 'unknown' as any)).throws(/bad \[number, number, size or format\] parameters/) ;
        t.expect1(() => new TSRect({ x:1, y:2 }, 'unknown' as any)).throws(/is not a TSSize/) ;
        t.expect2(() => new TSRect('unknown' as any)).throws(/bad document format/) ;
        t.expect3(new TSRect(1, 2, 'a4').width).is(TSDocumentFormats.a4.w) ;
    }) ;

    group.unary('TSRect constructor and inset() parameter errors', async (t) => {
        const R = TSRect as any ;
        t.expect0(() => new R(1, 2, 3, 4, 5)).toThrow(tsError('TSRect.constructor(): too much arguments')) ;
        t.expect1(() => new R(1, 2, 3, -4)).toThrow(tsError('TSRect.constructor(): one or more bad number parameter')) ;   // negative height
        t.expect2(() => new R(42)).toThrow(tsError('TSRect.constructor(): should have a TSRect, a TSFrame or a document format parameter')) ;
        t.expect3(() => new R([1, 2, 3])).toThrow(tsError('TSRect.constructor(): bad rect definition array parameter')) ;
        t.expect4(() => new R(42, { w:1, h:1 })).toThrow(tsError('TSRect.constructor(): 1st parameter is not a TSPoint')) ;
        t.expect5(() => new R({ x:0, y:0 }, 'unknown')).toThrow(tsError('TSRect.constructor(): 2nd parameter is not a TSSize')) ;
        t.expect6(() => new R('a', 'b', 'c')).toThrow(tsError('TSRect.constructor(): bad TSPoint, TSSize or number parameter')) ;
        t.expect7(() => new R({ x:0, y:0 }, 1, -1)).toThrow(tsError('TSRect.constructor(): bad [point, number, number] parameters')) ;
        const r = new TSRect(10, 10, 20, 20) ;
        t.expect8(() => r.inset('1' as any, 1)).toThrow(tsError('TSRect.inset(): invalid inset parameter')) ;
        t.expect9(r.inset(2, 3)).is(new TSRect(8, 7, 24, 26)) ;
        t.expectA(() => r.offset(1, Number.NaN)).toThrow(tsError('TSRect.offset(): invalid offset parameter')) ;
        t.expectB(() => r.divide(1, 99 as TSRectEdge)).toThrow(tsError('TSRect.divide(): bad edge parameter')) ;
        t.expectC(() => new R('unknown')).toThrow(tsError('TSRect.constructor(): bad document format parameter')) ;
        t.expectD(() => new R({ x:0, y:0, w:-1, h:1 })).toThrow(tsError('TSRect.constructor(): bad TSFrame parameter')) ;
    }) ;

    group.unary('TSAssertFormat() errors', async (t) => {
        t.expect0(() => TSAssertFormat('unknown' as any, { invalidSizeRaise:true })).toThrow('TSAssertFormat(): invalid size format') ;
        t.expect1(TSAssertFormat('unknown' as any)).is(TSDocumentFormats.a4) ;                      // default size
        t.expect2(TSAssertFormat(null, { defaultSize:TSDocumentFormats.a5 })).is(TSDocumentFormats.a5) ;
        t.expect3(() => TSAssertFormat({ w:2, h:105 }, { undersizeRaise:true })).toThrow(tsError('TSAssertFormat(): size format too small')) ;
        t.expect4(() => TSAssertFormat({ w:1e9, h:105 }, { oversizeRaise:true })).toThrow(tsError('TSAssertFormat(): size format too large')) ;
        t.expect5(TSAssertFormat({ w:1e9, h:1e9 })).is(TSDocumentFormats.max) ;
        // undersizeRaise only concerns too small formats and oversizeRaise too large ones (oversizeRaise used to throw 'too small')
        t.expect6(TSAssertFormat({ w:2, h:105 }, { oversizeRaise:true })).is(TSDocumentFormats.min) ;
        t.expect7(TSAssertFormat({ w:1e9, h:105 }, { undersizeRaise:true })).is(TSDocumentFormats.max) ;
        t.expect8(() => TSAssertFormat({ w:2, h:1e9 }, { undersizeRaise:true })).toThrow(tsError('TSAssertFormat(): size format too small')) ;
        t.expect9(() => TSAssertFormat({ w:2, h:105 }, { undersizeRaise:true, oversizeRaise:true })).toThrow(tsError('TSAssertFormat(): size format too small')) ;
        t.expectA(TSAssertFormat({ w:2, h:105 })).is(TSDocumentFormats.min) ;              // defaults unchanged
        t.expectB(TSAssertFormat({ w:1e9, h:105 })).is(TSDocumentFormats.max) ;
        t.expectC(TSAssertFormat('a4', { undersizeRaise:true, oversizeRaise:true })).is(TSDocumentFormats.a4) ;
    }) ;

    group.unary('TSDocumentFormats is deeply frozen', async (t) => {
        const isTypeError = (e:any) => e instanceof TypeError ;
        const a4w = TSDocumentFormats.a4.w ;
        t.expect0(Object.isFrozen(TSDocumentFormats)).true() ;
        t.expect1($keys(TSDocumentFormats).every(k => Object.isFrozen(TSDocumentFormats[k]))).true() ;
        t.expect2(() => { (TSDocumentFormats as any).a4.w = 1 ; }).toThrow(isTypeError) ;          // strict mode
        t.expect3(() => { (TSDocumentFormats as any).a4 = { w:1, h:1 } ; }).toThrow(isTypeError) ;
        t.expect4(() => { (TSDocumentFormats as any).foo = { w:1, h:1 } ; }).toThrow(isTypeError) ;
        t.expect5(() => { (TSAssertFormat('a5') as any).h = 1 ; }).toThrow(isTypeError) ;          // returned by reference
        t.expect6(TSDocumentFormats.a4.w).is(a4w) ;
        t.expect7(TSDocumentFormats.a4).is({ w:TSmm2Pixels(210), h:TSmm2Pixels(297) }) ;
        t.expect8(TSDocumentFormats.a5).is({ w:TSmm2Pixels(148), h:TSmm2Pixels(210) }) ;
        t.expect9((TSDocumentFormats as any).foo).undef() ;
        t.expectA(new TSRect('a4').size).is(TSDocumentFormats.a4) ;                                // still usable
    }) ;

    group.unary('TSRect.intersects() with bad parameters', async (t) => {
        const r = new TSRect(0, 0, 10, 10) ;
        t.expect0(r.intersects(null)).false() ;
        t.expect1(r.intersects(undefined)).false() ;
        t.expect2(r.intersects([1, 2])).false() ;              // not a rect definition
        t.expect3(r.intersects(['a', 'b', 'c', 'd'] as any)).false() ;
        t.expect4(r.intersects([1, 2, 3, 4])).true() ;
    }) ;

    group.unary('TSRect.union() && intersection() operands and errors', async (t) => {
        const r = new TSRect(0, 0, 10, 10) ;
        const frame = { x:5, y:5, w:10, h:10 } ;
        t.expect0(r.union(null)).is(r) ;
        t.expect1(r.union(undefined)).is(r) ;
        t.expect2(r.union(null) !== r).true() ;                          // always a copy
        t.expect3(r.intersection(null)).is(r) ;                          // no constraint: a copy of the rect
        t.expect4(r.intersection(undefined)).is(r) ;
        t.expect5(r.intersection(null) !== r).true() ;
        t.expect6(r.union(frame)).is(new TSRect(0, 0, 15, 15)) ;          // TSFrame operands
        t.expect7(r.intersection(frame)).is(new TSRect(5, 5, 5, 5)) ;
        t.expect8(r.unionRect(frame)).is(new TSRect(0, 0, 15, 15)) ;
        t.expect9(r.intersectionRect(frame)).is(new TSRect(5, 5, 5, 5)) ;

        const U = (v:any) => () => r.union(v) ;
        const I = (v:any) => () => r.intersection(v) ;
        const uArray = tsError('TSRect.union(): invalid rect array parameter') ;
        const uParam = tsError('TSRect.union(): invalid parameter') ;
        const iArray = tsError('TSRect.intersection(): invalid rect array parameter') ;
        const iParam = tsError('TSRect.intersection(): invalid parameter') ;
        t.expectA(U([1, 2])).toThrow(uArray) ;
        t.expectB(U([1, 2, 3, -4])).toThrow(uArray) ;
        t.expectC(U(['a', 'b', 'c', 'd'])).toThrow(uArray) ;
        t.expectD(U(42)).toThrow(uParam) ;
        t.expectE(U('a4')).toThrow(uParam) ;
        t.expectF(U({ x:1, y:2 })).toThrow(uParam) ;                       // a point is not a rect
        t.expectG(U({ w:1, h:2 })).toThrow(uParam) ;                       // a size is not a rect
        t.expectH(U({ x:1, y:2, w:-1, h:2 })).toThrow(uParam) ;            // invalid TSFrame
        t.expectI(I([1, 2, 3])).toThrow(iArray) ;
        t.expectJ(I([1, 2, 3, Number.NaN])).toThrow(iArray) ;
        t.expectK(I(42)).toThrow(iParam) ;
        t.expectL(I('a4')).toThrow(iParam) ;
        t.expectM(I({ x:1, y:2 })).toThrow(iParam) ;
        t.expectN(I({ x:'a', y:2, w:1, h:2 })).toThrow(iParam) ;
        t.expectO(() => r.intersectionRect(42 as any)).toThrow(iParam) ;  // aliases have the canonical message
        t.expectP(() => r.unionRect([1] as any)).toThrow(uArray) ;
    }) ;

    group.unary('TSRect.intersection() with empty rects or without common area', async (t) => {
        const big = new TSRect(0, 0, 1000, 1000) ;
        const flat = new TSRect(5, 5, 0, 2000) ;                          // empty (no width)
        const zero = new TSRect() ;
        // the result is either contained in both rects or the canonical empty rect (0, 0, 0, 0)
        t.expect0(flat.intersection(big)).is(zero) ;                      // it was (5, 5, 0, 2000) (and (5, 5, 0, 995) before)
        t.expect1(big.intersection(flat)).is(zero) ;                      // commutative
        t.expect2(new TSRect(5000, 5000, 0, 0).intersection(big)).is(zero) ;   // disjoint empty rect: its origin is not kept
        t.expect3(big.intersection([5000, 5000, 0, 0])).is(zero) ;
        t.expect4(big.intersection(new TSRect(2000, 2000, 10, 10))).is(zero) ;  // disjoint non empty rects
        t.expect5(big.intersection(new TSRect(1000, 0, 10, 10))).is(zero) ;     // touching rects
        t.expect6(zero.intersection(zero)).is(zero) ;
        t.expect7(new TSRect(3, 4, 0, 0).intersection(null)).is(new TSRect(3, 4, 0, 0)) ;   // null: a copy, even if empty
        t.expect8(big.intersection(new TSRect(10, 20, 30, 40))).is(new TSRect(10, 20, 30, 40)) ;
        // intersection().isEmpty <=> !intersects()
        const cases:TSRect[] = [flat, zero, new TSRect(2000, 2000, 10, 10), new TSRect(1000, 0, 10, 10), new TSRect(999, 999, 10, 10)] ;
        t.expect9(cases.every(c => big.intersection(c).isEmpty === !big.intersects(c) && c.intersection(big).isEmpty === !c.intersects(big))).true() ;
    }) ;

    group.unary('TSRect predicates with TSFrame, point-like or invalid operands', async (t) => {
        const r = new TSRect(10, 20, 100, 40) ;   // maxX 110, maxY 60
        const inFrame = { x:20, y:30, w:10, h:10 } ;
        const outFrame = { x:200, y:200, w:10, h:10 } ;
        const bigFrame = { x:0, y:0, w:200, h:200 } ;

        // TSFrame operands
        t.expect0(r.contains(inFrame)).true() ;                           // a TSFrame is tested as a rect
        const longFrame = { x:20, y:30, w:1000, h:10 } ;
        t.expect1(r.contains(longFrame)).false() ;                        // its origin is inside, not the rect
        t.expect2(r.containsRect(inFrame)).true() ;
        t.expect3(r.containsRect(outFrame)).false() ;
        t.expect4(r.containedIn(bigFrame)).true() ;
        t.expect5(r.containedInRect(inFrame)).false() ;
        t.expect6(r.intersects(inFrame)).true() ;
        t.expect7(r.intersectsRect(outFrame)).false() ;
        t.expect8(r.isEqual(r.frame)).false() ;                           // isEqual() only accepts a TSRect
        t.expect9(r.containsRect({ x:20, y:30, w:-1, h:10 })).false() ;   // invalid TSFrame

        // point-like operands
        t.expectA(r.containsPoint({ x:110, y:60 })).true() ;
        t.expectB(r.containsPoint(inFrame)).true() ;                      // read as a point (its origin)
        t.expectC(r.containsPoint(longFrame)).true() ;
        t.expectD(r.containsPoint({ x:'20', y:'30' } as any)).false() ;   // coordinates must be numbers
        t.expectE(r.contains({ x:'20', y:'30' } as any)).false() ;
        t.expectF(r.containsPoint([20, Number.POSITIVE_INFINITY])).false() ;
        t.expectG(r.containsRect({ x:20, y:30 } as any)).false() ;        // a point is not a rect
        t.expectH(r.contains([20, 30, 1])).false() ;                      // a 3-element array is nothing

        // null guards and wrong types: false, never an exception
        t.expectI(r.containsPoint(null)).false() ;
        t.expectJ(r.containsPoint(undefined)).false() ;
        t.expectK(r.containsRect(null)).false() ;
        t.expectL(r.containsRect(undefined)).false() ;
        t.expectM(r.contains(null)).false() ;
        const bad:any[] = [42, 'a4', {}, { w:10, h:10 }, { x:20, y:30 }, true, () => 1] ;
        t.expectN(bad.map(v => r.intersects(v))).is(bad.map(_ => false)) ;      // it returned true
        t.expectO(bad.map(v => r.containedIn(v))).is(bad.map(_ => false)) ;     // it threw a TypeError
        t.expectP(bad.map(v => r.containsRect(v))).is(bad.map(_ => false)) ;
        t.expectQ(bad.filter(v => typeof v !== 'object').map(v => r.containsPoint(v))).is([false, false, false, false]) ;
        t.expectR(new TSRect(20, 30, 0, 0).containedIn(r)).false() ;      // an empty rect is never contained
    }) ;
}) ;