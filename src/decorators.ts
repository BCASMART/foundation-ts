import { Nullable } from "./types";

// core imports
import { $count, $isfunction, $isnumber, $ok } from "./core";
import { TSError } from "./tserrors";

// other foundation imports
import { $map } from "./array";
import { $memoize, TSCache, TSMemoizeOptions } from "./tscache";
import { $ellapsed, $exclusive, $inspect, $logterm, $mark, $singleflight, $writeterm, TSSingleFlightOptions } from "./utils";

export type TSTraceOutput = (s:string) => void ;

export interface TSTraceOptions {
    log?:TSTraceOutput | null ;   // outputs a line (default: TSTracer.defaultLog)
    write?:TSTraceOutput | null ; // outputs a string without line feed (default: TSTracer.defaultWrite)
    label?:string | null ;        // the name of the traced method in the traces (default: Class.method)
    slowerThan?:number | null ;   // only traces the calls lasting at least slowerThan ms, and the errors (default: all the calls)
}

/**
 * A @TSTrace decorator. It can be used as a legacy decorator (with the `experimentalDecorators`
 * TypeScript option) or as a standard (TypeScript 5) method decorator.
 */
export interface TSTraceDecorator {
    (target:any, name:string|symbol, descriptor:PropertyDescriptor):PropertyDescriptor ;
    <F extends Function>(method:F, context:ClassMethodDecoratorContext):F ;
}

/**
 * A method decorator returned by a decorator called with its options (eg. `@TSMemoize({ ttl:60 })`), legacy
 * (with the `experimentalDecorators` TypeScript option) or standard (TypeScript 5)
 */
export interface TSMethodDecorator {
    (target:any, name:string|symbol, descriptor:PropertyDescriptor):PropertyDescriptor ;
    <F extends Function>(method:F, context:ClassMethodDecoratorContext):F ;
}

let __traceIndex = 0 ;
let __defaultLog:TSTraceOutput ;      // initialized just after TSTracer
let __defaultWrite:TSTraceOutput ;

export class TSTracer {
    public static readonly originalLog:TSTraceOutput = (s:string) => $logterm(s) ;
    public static readonly originalWrite:TSTraceOutput = (s:string) => $writeterm(s) ;

    // the number of the next trace
    public static get index():number { return __traceIndex ; }
    public static resetIndex() { __traceIndex = 0 ; }

    // the outputs used by the traced methods without specific log or write options
    public static get defaultLog():TSTraceOutput { return __defaultLog ; }
    public static get defaultWrite():TSTraceOutput { return __defaultWrite ; }

    // an absent, null or undefined output restores the original one
    public static setDefaults(opts:Nullable<Omit<TSTraceOptions, 'label'>>) {
        __defaultLog = opts?.log ?? TSTracer.originalLog ;
        __defaultWrite = opts?.write ?? TSTracer.originalWrite ;
    }
    public static resetDefaults() { TSTracer.setDefaults(null) ; }
}
TSTracer.resetDefaults() ;

/**
 * Traces the calls of a method, its parameters, its result (or its error) and its execution time.
 * The result of an asynchronous method (a thenable) is traced when it's settled.
 * With the slowerThan option (ms), only the calls lasting at least slowerThan ms (when settled, for a
 * promise) and the errors are traced, after the call; only these traces take a trace index.
 *
 *      @TSTrace                                    // default outputs
 *      @TSTrace({ log:myLogger, label:'find' })    // specific outputs or name
 *      @TSTrace({ slowerThan:100 })                // only the calls of 100 ms or more
 */
export function TSTrace(target:any, name:string|symbol, descriptor:PropertyDescriptor):PropertyDescriptor ;
export function TSTrace<F extends Function>(method:F, context:ClassMethodDecoratorContext):F ;
export function TSTrace(opts?:Nullable<TSTraceOptions>):TSTraceDecorator ;
export function TSTrace(...args:any[]):any { return _decoratorEntry(args, _traceDecorate) ; }

/**
 * Computes a getter once: its value is then defined as an own property of the instance (non enumerable,
 * configurable, not writable), so the next readings are plain property readings. On a static getter, the
 * value is kept by the class. Decorating anything else than a getter throws a TSError.
 *
 *      @TSLazy get table():Table { return buildTable(this.source) ; }
 */
export function TSLazy(target:any, name:string|symbol, descriptor:PropertyDescriptor):PropertyDescriptor ;
export function TSLazy<T>(getter:(this:any) => T, context:ClassGetterDecoratorContext):(this:any) => T ;
export function TSLazy(...args:any[]):any {
    const d = _decoration(args) ;
    if (d.kind !== 'getter' || !$isfunction(d.fn)) { TSError.throw('@TSLazy can only decorate a getter', { name:String(d.name) }) ; }
    const getter = d.fn, name = d.name ;
    const lazy = function(this:any) {
        const v = getter.call(this) ;
        // not on a prototype, nor through super (a getter of a subclass gives the value)
        if (!_isPrototype(this) && _accessorOf(this, name) === lazy && Object.isExtensible(this)) {
            Object.defineProperty(this, name, { value:v, enumerable:false, configurable:true, writable:false }) ;
        }
        return v ;
    } ;
    return _decorated(d, lazy) ;
}

/**
 * Binds a method to its instance: obj.method is always the same function bound to obj (eg. to give it
 * to addEventListener() then to removeEventListener()). The bound function is created at the first reading
 * and kept as an own property of the instance. Read on the prototype, the method is not bound.
 *
 *      @TSBound onClick(e:Event) { this.clicks++ ; }      // button.addEventListener('click', view.onClick)
 */
export function TSBound(target:any, name:string|symbol, descriptor:PropertyDescriptor):PropertyDescriptor ;
export function TSBound<F extends Function>(method:F, context:ClassMethodDecoratorContext):F ;
export function TSBound(...args:any[]):any {
    const d = _decoration(args) ;
    _checkMethod(d, '@TSBound') ;
    const method = d.fn, name = d.name ;
    const accessor = _boundAccessor(method, name, d.descriptor?.enumerable ?? false) ;
    if (!d.context) { return accessor ; }
    // standard: a method cannot become an accessor. The accessor replaces it on its class (or prototype),
    // found at the first initialization
    let installed = false ;
    d.context.addInitializer(function(this:any) {
        if (installed) { return ; }
        installed = true ;
        const owner = _ownerOf(this, name, method) ;
        if (owner) { Object.defineProperty(owner, name, accessor) ; }
    }) ;
    return method ;
}

/**
 * Runs the calls of a method one at a time (see $exclusive()), with one queue per instance (one for the
 * class for a static method): the calls on two instances can run at the same time.
 *
 *      @TSExclusive async save():Promise<void> { ... }    // the saves of an object never overlap
 */
export function TSExclusive(target:any, name:string|symbol, descriptor:PropertyDescriptor):PropertyDescriptor ;
export function TSExclusive<F extends Function>(method:F, context:ClassMethodDecoratorContext):F ;
export function TSExclusive(...args:any[]):any {
    const d = _decoration(args) ;
    _checkMethod(d, '@TSExclusive') ;
    const method = d.fn ;
    return _decorated(d, _perReceiver(d.isStatic, () => $exclusive(method))) ;
}

/**
 * The simultaneous calls of a method with the same key (by default the first argument) share the same
 * pending promise (see $singleflight()), per instance (per class for a static method).
 *
 *      @TSSingleFlight async user(id:string):Promise<User> { ... }
 *      @TSSingleFlight({ key:(a, b) => `${a}/${b}` }) async item(a:string, b:string) { ... }
 */
export function TSSingleFlight(target:any, name:string|symbol, descriptor:PropertyDescriptor):PropertyDescriptor ;
export function TSSingleFlight<F extends Function>(method:F, context:ClassMethodDecoratorContext):F ;
export function TSSingleFlight(opts?:Nullable<TSSingleFlightOptions>):TSMethodDecorator ;
export function TSSingleFlight(...args:any[]):any {
    return _decoratorEntry(args, (d:TSDecoration, opts:TSSingleFlightOptions) => {
        _checkMethod(d, '@TSSingleFlight') ;
        const method = d.fn ;
        return _decorated(d, _perReceiver(d.isStatic, () => $singleflight(method, opts))) ;
    }) ;
}

export interface TSMemoizeDecoratorOptions<K = any, V = any> extends TSMemoizeOptions<K, V> {
    shared?:boolean | null ;    // one cache for all the instances (default: one cache per instance)
}

/**
 * Caches the results of a method like $memoize(), with one cache per instance, created at its first call
 * and freed with the instance. A static method has one cache for the class, and the shared option gives one
 * cache for all the instances: these caches need a ttl, a maxCount or a maxSize option. The sweepInterval
 * option cannot be used with a cache per instance. These errors throw a TSError when decorating.
 * The cache is given by $memoized(), and $clearmemo() clears the caches of an instance (or of a class).
 *
 *      @TSMemoize({ maxCount:100, ttl:60 }) 
        public async etablissement(siret:string):Promise<Etab|null> { … }
 */
export function TSMemoize(target:any, name:string|symbol, descriptor:PropertyDescriptor):PropertyDescriptor ;
export function TSMemoize<F extends Function>(method:F, context:ClassMethodDecoratorContext):F ;
export function TSMemoize(opts?:Nullable<TSMemoizeDecoratorOptions>):TSMethodDecorator ;
export function TSMemoize(...args:any[]):any { return _decoratorEntry(args, _memoizeDecorate) ; }

/**
 * The cache of a method decorated by @TSMemoize for this instance (for a class: of its static method; the
 * shared cache for an instance), or null if the method is not memoized or its cache does not exist yet (a
 * cache per instance is created at its first call, as the shared cache of a standard decorator)
 */
export function $memoized<K = any, V = any>(obj:any, name:string|symbol):TSCache<K, V>|null {
    for (let o = obj ; _isObjectKey(o) ; o = Object.getPrototypeOf(o)) {
        const c = __memoCaches.get(o)?.get(name) ;
        if (c) { return c ; }
    }
    return null ;
}

// clears the caches of the methods decorated by @TSMemoize for this instance (for a class: the caches of
// its static methods). Returns the number of cleared caches
export function $clearmemo(obj:any):number {
    const caches = _isObjectKey(obj) ? __memoCaches.get(obj) : undefined ;
    if (!caches) { return 0 ; }
    for (const c of caches.values()) { c.clear() ; }
    return caches.size ;
}

// ====================== private functions ======================

// a decoration, legacy (target, name, descriptor) or standard (value, context)
interface TSDecoration {
    kind:string ;                   // 'method', 'getter'...
    name:string|symbol ;
    isStatic:boolean ;
    fn:any ;                        // the decorated method or getter
    target?:any ;                   // legacy: the prototype (or the class for a static member)
    descriptor?:PropertyDescriptor ;// legacy
    context?:any ;                  // standard
}

// legacy decorator: (target, name, descriptor). standard decorator: (method, context)
function _isDecoratorCall(args:any[]):boolean {
    return (args.length === 3 && typeof args[2] === 'object') || (args.length === 2 && _isStandardContext(args[1])) ;
}

function _isStandardContext(context:any):boolean { return typeof context === 'object' && $ok(context) && typeof context.kind === 'string' ; }

// a decorator with options, used as @D or as @D(options)
function _decoratorEntry<O>(args:any[], decorate:(d:TSDecoration, opts:O) => any):any {
    return _isDecoratorCall(args) ? decorate(_decoration(args), {} as O) : (...dargs:any[]) => decorate(_decoration(dargs), args[0] ?? {}) ;
}

function _decoration(args:any[]):TSDecoration {
    if (_isStandardContext(args[1])) {
        const context = args[1] ;
        return { kind:context.kind, name:context.name, isStatic:!!context.static, fn:args[0], context:context } ;
    }
    const [target, name, descriptor] = args as [any, string|symbol, PropertyDescriptor|undefined] ;
    const isGetter = $isfunction(descriptor?.get) ;
    return { kind:isGetter ? 'getter' : 'method', name:name, isStatic:typeof target === 'function', fn:isGetter ? descriptor!.get : descriptor?.value, target:target, descriptor:descriptor } ;
}

// the result of a decorator: the replacement (standard) or the descriptor holding it (legacy)
function _decorated(d:TSDecoration, replacement:any):any {
    if (d.context) { return replacement ; }
    if (d.kind === 'getter') { d.descriptor!.get = replacement ; }
    else { d.descriptor!.value = replacement ; }
    return d.descriptor ;
}

function _checkMethod(d:TSDecoration, decorator:string):void {
    if (d.kind !== 'method' || !$isfunction(d.fn)) { TSError.throw(`${decorator} can only decorate a method`, { name:String(d.name) }) ; }
}

function _isObjectKey(o:any):boolean { return o !== null && (typeof o === 'object' || typeof o === 'function') ; }

// true for the prototype of a class (an instance only inherits its constructor)
function _isPrototype(o:any):boolean {
    return typeof o === 'object' && o !== null && Object.hasOwn(o, 'constructor') && o.constructor?.prototype === o ;
}

// the getter giving the property name of o (the first one found in its prototype chain)
function _accessorOf(o:any, name:string|symbol):any {
    for (let p = o ; p ; p = Object.getPrototypeOf(p)) {
        const desc = Object.getOwnPropertyDescriptor(p, name) ;
        if (desc) { return desc.get ; }
    }
    return undefined ;
}

// the object of the prototype chain of o (o included) holding this value as its own property name
function _ownerOf(o:any, name:string|symbol, value:any):any {
    for (let p = o ; p ; p = Object.getPrototypeOf(p)) {
        if (Object.getOwnPropertyDescriptor(p, name)?.value === value) { return p ; }
    }
    return undefined ;
}

// a function made by make() for each receiver (instance), kept in a WeakMap, or a single function for a static method
function _perReceiver(isStatic:boolean, make:(receiver:any) => Function):Function {
    if (isStatic) { return make(undefined) ; }
    const functions = new WeakMap<object, Function>() ;
    let common:Function|undefined ; // for a receiver which is not an object (a detached call)
    return function(this:any, ...args:any[]) {
        let f:Function|undefined ;
        if (_isObjectKey(this)) {
            f = functions.get(this) ;
            if (!f) { f = make(this) ; functions.set(this, f) ; }
        }
        else {
            common ??= make(undefined) ;
            f = common ;
        }
        return f.apply(this, args) ;
    } ;
}

// ----- @TSBound
// the accessor of a bound method: the bound function is defined on the instance at the first reading
function _boundAccessor(method:Function, name:string|symbol, enumerable:boolean):PropertyDescriptor {
    const own = (o:any, v:any) => { Object.defineProperty(o, name, { value:v, enumerable:false, configurable:true, writable:true }) ; } ;
    const get = function(this:any) {
        if (_isPrototype(this)) { return method ; }
        const bound = method.bind(this) ;
        // through super, the instance gets the method of its subclass: the bound function is not kept
        if (_accessorOf(this, name) === get && Object.isExtensible(this)) { own(this, bound) ; }
        return bound ;
    } ;
    return { configurable:true, enumerable:enumerable, get:get, set:function(this:any, v:any) { own(this, v) ; } } ;
}

// ----- @TSMemoize
// the caches of the memoized methods, by instance (cache per instance), class (static) or prototype (shared)
const __memoCaches = new WeakMap<object, Map<string|symbol, TSCache>>() ;

function _registerMemo(owner:object, name:string|symbol, cache:TSCache):void {
    let caches = __memoCaches.get(owner) ;
    if (!caches) { caches = new Map() ; __memoCaches.set(owner, caches) ; }
    caches.set(name, cache) ;
}

function _isPositive(v:any):boolean { return $isnumber(v) && v > 0 ; }

function _memoizeDecorate(d:TSDecoration, opts:TSMemoizeDecoratorOptions):any {
    _checkMethod(d, '@TSMemoize') ;
    const method = d.fn, name = d.name ;
    const common = d.isStatic || !!opts.shared ;
    if (common && !_isPositive(opts.ttl) && !_isPositive(opts.maxCount) && !_isPositive(opts.maxSize)) {
        TSError.throw(`@TSMemoize: the ${d.isStatic ? 'static' : 'shared'} cache of ${String(name)} needs a ttl, a maxCount or a maxSize option`, { name:String(name) }) ;
    }
    if (!common) {
        if (_isPositive(opts.sweepInterval)) { TSError.throw(`@TSMemoize: the cache per instance of ${String(name)} cannot have a sweepInterval`, { name:String(name) }) ; }
        return _decorated(d, _perReceiver(false, (receiver:any) => {
            const m = $memoize(method, opts) ;
            if (receiver) { _registerMemo(receiver, name, m.cache) ; }
            return m ;
        })) ;
    }
    const memoized = $memoize(method, opts) ;
    if (d.target) { _registerMemo(d.target, name, memoized.cache) ; return _decorated(d, memoized) ; }
    // standard: the class (or prototype) holding the method is registered at the first call
    let registered = false ;
    const replacement = function(this:any, ...args:any[]) {
        if (!registered) {
            registered = true ;
            const owner = _ownerOf(this, name, replacement) ;
            if (owner) { _registerMemo(owner, name, memoized.cache) ; }
        }
        return memoized.apply(this, args) ;
    } ;
    return replacement ;
}

// ----- @TSTrace
function _traceDecorate(d:TSDecoration, opts:TSTraceOptions):any {
    if (!$isfunction(d.fn) || (!d.context && d.kind === 'getter')) { return d.context ? d.fn : d.descriptor ; }
    const slowerThan = opts.slowerThan ;
    if ($ok(slowerThan) && (!$isnumber(slowerThan) || slowerThan! < 0)) { TSError.throw('@TSTrace: slowerThan must be a positive number of milliseconds', { slowerThan:slowerThan }) ; }
    let defaultLabel:(receiver:any) => string ;
    if (d.context) {
        // standard decorator: we only know the class of the receiver
        const methodName = String(d.name) ;
        defaultLabel = receiver => `${_className(receiver)}.${methodName}` ;
    }
    else {
        // legacy decorator: target is the prototype of the class (or the class itself for a static method)
        const label = `${_className(d.target)}.${String(d.name)}` ;
        defaultLabel = () => label ;
    }
    return _decorated(d, $ok(slowerThan) ? _slowTracedMethod(d.fn, opts, defaultLabel, slowerThan!) : _tracedMethod(d.fn, opts, defaultLabel)) ;
}

function _className(o:any):string { return typeof o === 'function' ? o.name : o?.constructor?.name ; }

// the first lines of a trace. Returns its index
function _traceStart(receiver:any, args:any[], opts:TSTraceOptions, defaultLabel:(receiver:any) => string):number {
    const log = opts.log ?? __defaultLog ;
    const index = __traceIndex++ ;
    log('&0') ;
    log(`&l---- trace &y${index} &l----`) ;
    (opts.write ?? __defaultWrite)(`&o${_traceLabel(opts.label ?? defaultLabel(receiver))}&w(&c${$count(args)?$map(args, (a) => $inspect(a)).join('&w, &c'):''}&w) `) ;
    return index ;
}

function _tracedMethod(method:Function, opts:TSTraceOptions, defaultLabel:(receiver:any) => string):Function {
    return function(this:any, ...args:any[]) {
        const log = opts.log ?? __defaultLog ;
        const t = $mark() ;
        const index = _traceStart(this, args, opts, defaultLabel) ;
        let res:any ;
        try { res = method.apply(this, args) ; }
        catch (e) {
            log(`&R&w did encounter error ${e} &0`) ;
            throw e ;
        }
        if (!_isThenable(res)) {
            log(`= &j${$inspect(res)}&0`) ;
            log(`&l---- executed in &o${$ellapsed(t)}&l ----&0`) ;
            return res ;
        }
        // other traces may happen before our result is settled, so we end our line now
        log('= &jpromise&0') ;
        return res.then((v:any) => {
            log(`&l---- trace &y${index}&l resolved = &j${$inspect(v)}&l in &o${$ellapsed(t)}&l ----&0`) ;
            return v ;
        }, (e:any) => {
            log(`&R&w trace ${index} did encounter error ${e} &0`) ;
            throw e ;
        }) ;
    }
}

// the slowerThan option: the call is traced after it is done (settled for a promise) if it lasted at least
// slowerThan ms or if it failed. The arguments are inspected at this time
function _slowTracedMethod(method:Function, opts:TSTraceOptions, defaultLabel:(receiver:any) => string, slowerThan:number):Function {
    return function(this:any, ...args:any[]) {
        const log = opts.log ?? __defaultLog ;
        const t = $mark() ;
        let res:any ;
        try { res = method.apply(this, args) ; }
        catch (e) {
            _traceStart(this, args, opts, defaultLabel) ;
            log(`&R&w did encounter error ${e} &0`) ;
            throw e ;
        }
        if (!_isThenable(res)) {
            if (($mark() - t) * 1000 >= slowerThan) {
                _traceStart(this, args, opts, defaultLabel) ;
                log(`= &j${$inspect(res)}&0`) ;
                log(`&l---- executed in &o${$ellapsed(t)}&l ----&0`) ;
            }
            return res ;
        }
        return res.then((v:any) => {
            if (($mark() - t) * 1000 >= slowerThan) {
                const index = _traceStart(this, args, opts, defaultLabel) ;
                log('= &jpromise&0') ;
                log(`&l---- trace &y${index}&l resolved = &j${$inspect(v)}&l in &o${$ellapsed(t)}&l ----&0`) ;
            }
            return v ;
        }, (e:any) => {
            const index = _traceStart(this, args, opts, defaultLabel) ;
            log('= &jpromise&0') ;
            log(`&R&w trace ${index} did encounter error ${e} &0`) ;
            throw e ;
        }) ;
    }
}

// the class name is in orange and the method name in pink
function _traceLabel(label:string):string {
    const i = label.lastIndexOf('.') ;
    return i < 0 ? `&p${label}` : `${label.slice(0, i)}&w.&p${label.slice(i + 1)}` ;
}

function _isThenable(v:any):boolean { return $ok(v) && $isfunction(v.then) ; }
