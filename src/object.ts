// =============================================================================
// #WARNING: This file must remain independant from all other foundation-ts file
// =============================================================================

export type TSConstructor<T = unknown> = new (...args: any[]) => T;

export interface TSClassElementDeclaration {
    element:string ;
    enumerable?:boolean | null ;
    configurable?:boolean | null ;
}

export interface TSClassMethodDeclaration extends TSClassElementDeclaration {
    implementation:Function ;
    writable?:boolean | null ;
}

export function $declareMethod<T>(cls:TSConstructor<T>, decl:TSClassMethodDeclaration):void 
{
    _assertDeclare(cls, decl, 'method') ;

    if (!_localOK(decl?.implementation)) {
        throw new Error(`Impossible to declare non-implemented method '${decl.element}()' to class '${cls.name}'`) ;
    }
    if (typeof decl?.implementation !== 'function') {
        throw new TypeError(`Wrong implementation for method set '${decl?.element}'() to class '${cls.name}'`) ;
    }

    _ensureFastPrototype(cls.prototype) ;
    Object.defineProperty(cls.prototype, decl!.element!, { value:decl!.implementation, enumerable:!!decl?.enumerable, configurable:!!decl?.configurable, writable:!!decl?.writable }) ;
}

/**
 * Declares several methods on an existing class (String, Number, Map...) with the
 * same property descriptor as native methods: not enumerable (so invisible to
 * for...in loops) but writable and configurable, like a plain prototype assignment.
 * Each implementation is type checked against the class interface declaration.
 */
export function $declareMethods<T>(cls:TSConstructor<T>, methods:{ [K in Exclude<keyof T, keyof Object>]?: T[K] }):void
{
    for (const element of Object.keys(methods)) {
        $declareMethod(cls, { element:element, implementation:(methods as any)[element], writable:true, configurable:true }) ;
    }
}

export interface TSClassAccessorDeclaration extends TSClassElementDeclaration {
    getter?:()=>any ;
    setter?:(v:any)=>void ;
}

export function $declareAccessor<T>(cls:TSConstructor<T>, decl:TSClassAccessorDeclaration):void
{
    _assertDeclare(cls, decl, 'accessor') ;
    if (!_localOK(decl?.getter) && !_localOK(decl?.setter)) {
        throw new Error(`Impossible to declare non-implemented accessor '${decl?.element}' to class '${cls.name}'`) ;
    }
    if (_localOK(decl?.getter) && typeof decl?.getter !== 'function') {
        throw new TypeError(`Wrong implementation for accessor get '${decl?.element}'() to class '${cls.name}'`) ;
    }
    if (_localOK(decl?.setter) && typeof decl?.setter !== 'function') {
        throw new TypeError(`Wrong implementation for accessor set '${decl?.element}'() to class '${cls.name}'`) ;
    }
    _ensureFastPrototype(cls.prototype) ;
    Object.defineProperty(
        cls.prototype, 
        decl!.element!, 
        { 
            get:decl?.getter ?? undefined, 
            set:decl?.setter ?? undefined, 
            enumerable:!!decl?.enumerable, configurable:!!decl?.configurable 
        }
    ) ;      
} 

// Shallow freezes `v` if it is an object which is not already frozen, and returns `v` itself.
export function $freeze<T>(v:T):T {
    if (v !== null && (typeof v === 'object' || typeof v === 'function') && !Object.isFrozen(v)) { Object.freeze(v) ; }
    return v ;
}

// Shallow deep-freezes `v` recursively (actually deep freezes plain objects and arrays)
// and return it (an already frozen object is not visited again)
export function $deepFreeze<T>(v:T):T {
    if (v !== null && typeof v === 'object' && !Object.isFrozen(v)) {
        const proto = Object.getPrototypeOf(v) ;
        if (Array.isArray(v) || proto === Object.prototype || proto === null) {
            $freeze(v) ;
            for (const k of Object.keys(v)) { $deepFreeze((v as any)[k]) ; }
        }
    }
    return v ;
}

// ===== private functions ===================================
function _assertDeclare<T>(cls:TSConstructor<T>, decl:TSClassElementDeclaration, type:string):void
{
    if (!_localOK(cls)) { throw new Error(`Impossible to declare ${type} ${decl?.element} on undefined class.`) ; }
    if (!_localOK(decl?.element) || decl?.element?.length === 0) { throw new Error(`Impossible to declare unknown ${type} on class ${cls.name}.`) ; }
}

function _localOK(v:any) { return v !== null && v !== undefined ; }

// V8 (Node, Chrome, Edge) puts a prototype in the slow dictionary mode ("prototype setup mode") when
// it becomes the prototype of another object, eg. when an application declares `class X extends String`
// or calls Object.create(String.prototype). V8 makes it fast again only when an inline cache loads a
// property through an OBJECT inheriting from it, never through a primitive receiver ('abc'.slice(),
// (1).toFixed()), so String.prototype or Number.prototype would stay slow for the whole life of the
// process (native string methods 1.5 to 20 times slower). Loading a property through an object
// inheriting from the prototype, from a function called enough times to own a feedback vector (V8
// allocates it after about 8 calls), flags the prototype "should be fast" for good: it then stays
// fast whatever is done later (new methods, accessors, subclasses). Done once per prototype (~5 us).
// No change of behaviour: nothing is added to the prototype, only `constructor` is read; harmless in
// the other engines (SpiderMonkey, JavaScriptCore).
// WARNING: do not reduce the 32 calls nor inline _touchPrototype() in top level code: below 10 calls
// (or 20 inlined loop iterations) it silently stops working.
const _fastPrototypes = new WeakSet<object>() ;
function _ensureFastPrototype(proto:object):void {
    if (!_localOK(proto) || _fastPrototypes.has(proto)) { return ; }
    _fastPrototypes.add(proto) ;
    const o = Object.create(proto) ;
    for (let i = 0 ; i < 32 ; i++) { _touchPrototype(o) ; }
}
function _touchPrototype(o:any):any { return o.constructor ; }

// =============================================================================
// #WARNING: This file must remain independant from all other foundation-ts file
// =============================================================================
