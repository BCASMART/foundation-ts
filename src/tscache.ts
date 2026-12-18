import { Nullable, TIMER_MAX_DELAY } from "./types";

// core imports
import { $isfunction, $isnumber, $ok } from "./core";
import { TSSecsFrom19700101To20010101 } from "./datecore";

// other foundation imports
import { TSDate } from "./tsdate";
import { TSError } from "./tserrors";

/**
 * TSCache is a cache whose keys can be any value (compared like the keys of a Map, objects by identity)
 * and whose values are kept as they are (they are not copied). Its rules can be combined:
 *   - a time to live (ttl, in seconds), absolute (from the time the item is set) or sliding (each
 *     reading delays the expiration), which can be given for each item, as well as an end of life (a Date,
 *     a TSDate or a TSDate timestamp, never delayed). The ttlFromValue() option can also give the life of an
 *     item from its value (eg. a token giving its own lifetime), notably for getOrSet() and $memoize()
 *   - a maximum number of items (maxCount) and/or a maximum size (maxSize, the size of an item being
 *     given by the sizeOf() function, 1 by default)
 *   - the policy used to evict items when the cache is full: 'lru' (the least recently used item),
 *     'fifo' (the oldest set item) or 'lfu' (the least frequently used item, the least recently used
 *     one for the same frequency). The expired items are always evicted first.
 * All the operations are made in constant time, except the removal of the expired items which is lazy
 * (an expired item is removed when it is read) and made by a periodic sweep if sweepInterval is set.
 * getOrSet() computes a missing value only once, even if several calls ask for it at the same time, and
 * can give a value which has just expired while computing the new one (staleWhileRevalidate option).
 */
export type TSCachePolicy = 'lru' | 'fifo' | 'lfu' ;
export type TSCacheEvictionReason = 'expired' | 'evicted' | 'deleted' | 'replaced' ;

export interface TSCacheOptions<K, V> {
    ttl?:number | null ;                           // Time to live in seconds (0 or absent: no expiration)
    sliding?: boolean | null ;                     // Each reading delays the expiration of the item
    maxCount?: number | null ;                     // Maximum number of items
    maxSize?: number | null ;                      // Maximum total size of the items (see sizeOf)
    sizeOf?:((value:V, key:K) => number) | null ;  // Size of an item (default: 1)
    ttlFromValue?:((value:V, key:K) => Nullable<TSCacheLifetime>) | null ; // Life of an item, used when set() has no ttl nor expires option (undefined or null: the ttl option)
    /** @deprecated use ttlFromValue (ttlFromValue wins if both are given) */
    ttlOf?:((value:V, key:K) => Nullable<TSCacheLifetime>) | null ;
    policy?:TSCachePolicy | null ;           // Eviction policy when the cache is full (default: 'lru')
    staleWhileRevalidate?:number | null ;    // Seconds during which getOrSet() gives an expired value while computing the new one
    sweepInterval?:number | null ;           // Seconds between two removals of the expired items (0 or absent: none)
    onEvict?:((key:K, value:V, reason:TSCacheEvictionReason) => void) | null ;
    now?:(() => number) | null ;             // Clock in milliseconds (default: Date.now), eg. for tests
}

// the end of life of an item: a Date, a TSDate or a TSDate timestamp (seconds from 2001-01-01 UTC)
export type TSCacheExpiration = Date | TSDate | number ;

// the life of an item returned by the ttlFromValue() option: a ttl in seconds (0: no expiration) or an end of life
// (a number is always a ttl here, never a TSDate timestamp)
export type TSCacheLifetime = number | Date | TSDate ;

export interface TSCacheSetOptions {
    ttl?:number | null ;                     // Time to live of this item in seconds (0: no expiration)
    expires?:TSCacheExpiration | null ;      // End of life of this item, instead of a ttl (never delayed by the sliding expiration)
    size?:number | null ;                    // Size of this item (default: sizeOf())
}

export interface TSCacheStats {
    hits:number ;           // readings which found a value
    misses:number ;         // readings which found no value
    evictions:number ;      // items evicted because the cache was full
    expirations:number ;    // expired items removed
    loads:number ;          // values computed by getOrSet()
}

// an item of the cache. The items are chained in a doubly linked list (lru, fifo: from the next one to
// evict to the last one used or set) or in the lists of their frequency bucket (lfu), so that a use or an
// eviction never reorders the map (a delete then a set of the same key in a Map leaves holes which make the
// later operations of V8 slower and slower until the next rehash)
class TSCacheNode<K, V> {
    public prev:TSCacheNode<K, V>|null = null ;     // lru, fifo: the list of the cache ; lfu: the list of the bucket
    public next:TSCacheNode<K, V>|null = null ;
    public dead = false ;                           // removed (or being replaced) item
    public seq = 0 ;                                // rank in the order of the iterations (sorts the expired items)
    public constructor(
        public readonly key:K,
        public readonly value:V,
        public ttl:number,          // ms, 0 for no expiration (used by the sliding expiration)
        public expires:number,      // ms, Infinity for no expiration
        public readonly size:number
    ) {}
}

// lfu policy: an item also knows its frequency bucket, and is chained in the order of insertion (for the iterations)
class TSCacheLFUNode<K, V> extends TSCacheNode<K, V> {
    public bucket:TSCacheBucket<K, V>|null = null ;
    public frequency = 1 ;                          // number of readings + 1
    public older:TSCacheLFUNode<K, V>|null = null ;
    public newer:TSCacheLFUNode<K, V>|null = null ;
}

// lfu policy: the items of the same frequency, least recently used first. The buckets are chained by increasing frequency
class TSCacheBucket<K, V> {
    public head:TSCacheLFUNode<K, V>|null = null ;
    public tail:TSCacheLFUNode<K, V>|null = null ;
    public constructor(public readonly frequency:number, public prev:TSCacheBucket<K, V>|null, public next:TSCacheBucket<K, V>|null) {}
}

const LRU = 0, FIFO = 1, LFU = 2 ;

export class TSCache<K = any, V = any> {
    private readonly _items = new Map<K, TSCacheNode<K, V>>() ;
    private readonly _pending = new Map<K, Promise<V>>() ;         // the values being computed by getOrSet()
    private readonly _ttl:number ;
    private readonly _sliding:boolean ;
    private readonly _maxCount:number ;
    private readonly _maxSize:number ;
    private readonly _sizeOf:(value:V, key:K) => number ;
    private readonly _ttlFromValue?:(value:V, key:K) => Nullable<TSCacheLifetime> ;
    private readonly _staleTime:number ;
    private readonly _onEvict?:(key:K, value:V, reason:TSCacheEvictionReason) => void ;
    private readonly _now:() => number ;
    private readonly _kind:number ;
    private _head:TSCacheNode<K, V>|null = null ;   // lru, fifo: the next item to evict
    private _tail:TSCacheNode<K, V>|null = null ;   // lru, fifo: the last item used (lru) or set
    private _first:TSCacheBucket<K, V>|null = null ; // lfu: the bucket of the lowest frequency
    private _oldest:TSCacheLFUNode<K, V>|null = null ; // lfu: the order of insertion
    private _newest:TSCacheLFUNode<K, V>|null = null ;
    private readonly _ends:number[] = [] ;          // a binary min-heap of the ends (expiration + stale time) of the
    private readonly _ending:TSCacheNode<K, V>[] = [] ; // items which expire. An entry is outdated if its item is dead or
                                                    // has another end now (sliding expiration): it is dropped when met
    private _seq = 0 ;
    private _count = 0 ;                            // the number of live items (the map may hold a dead item being replaced)
    private _totalSize = 0 ;
    private _earliestEnd = Infinity ;  // no expired item before it (the top of the heap, or less)
    private _timer:any = undefined ;
    private _stats:TSCacheStats = _emptyStats() ;
    public readonly policy:TSCachePolicy ;

    public constructor(options:TSCacheOptions<K, V> = {}) {
        this._ttl = _seconds('ttl', options.ttl) ;
        this._staleTime = _seconds('staleWhileRevalidate', options.staleWhileRevalidate) ;
        this._maxCount = _limit('maxCount', options.maxCount) ;
        this._maxSize = _limit('maxSize', options.maxSize) ;
        this._sliding = !!options.sliding ;
        this._sizeOf = $isfunction(options.sizeOf) ? options.sizeOf! : () => 1 ;
        const lifeOf = _lifeOf(options) ;
        if (lifeOf) { this._ttlFromValue = lifeOf ; }
        this.policy = $ok(options.policy) ? options.policy! : 'lru' ;
        this._kind = _policyKind(this.policy, options) ;
        if ($isfunction(options.onEvict)) { this._onEvict = options.onEvict! ; }
        this._now = $isfunction(options.now) ? options.now! : Date.now ;
        const sweep = _seconds('sweepInterval', options.sweepInterval) ;
        if (sweep > TIMER_MAX_DELAY) { TSError.throw(`TSCache: sweepInterval must not exceed ${TIMER_MAX_DELAY/1000} seconds`, { value:options.sweepInterval }) ; }
        if (sweep > 0) {
            this._timer = setInterval(() => this.removeExpired(), sweep) ;
            this._timer?.unref?.() ; // the sweep does not keep node running
        }
    }

    // ===== reading
    // the value of a key, or undefined if it is absent or expired. It is a use of the item (lru, lfu, sliding expiration)
    public get(key:K):V|undefined {
        const e = this._fresh(key) ;
        if (!e) { this._stats.misses++ ; return undefined ; }
        this._stats.hits++ ;
        this._use(e) ;
        return e.value ;
    }

    // the value of a key without using the item (no lru, lfu or sliding expiration change)
    public peek(key:K):V|undefined { return this._fresh(key)?.value ; }

    // true if the key has a value which is not expired (it is not a use of the item)
    public has(key:K):boolean { return $ok(this._fresh(key)) ; }

    // ===== writing
    // returns false if the item is not stored, its size being greater than maxSize
    public set(key:K, value:V, options?: Nullable<TSCacheSetOptions>):boolean {
        if (!$ok(options)) { options = {}; }
        const size = $ok(options.size) ? options.size! : this._sizeOf(value, key) ;
        if (!$isnumber(size) || size < 0) { TSError.throw('TSCache.set(): the size of an item must be a positive number', { key:key, size:size }) ; }
        const previous = this._detachLive(key) ;
        if (previous && previous.value !== value && this._onEvict) { this._onEvict(key, previous.value, 'replaced') ; }
        let ttl = 0, expires = Infinity, now = 0 ;
        if (this._ttl > 0 || this._ttlFromValue || $ok(options.expires) || $ok(options.ttl)) {
            now = this._now() ;
            [ttl, expires] = this._lifetime(key, value, options, now) ;
        }
        if (size > this._maxSize || expires <= now) { // too big or already expired
            this._forget(key) ;
            return false ;
        }
        this._makeRoom(size) ;
        // a callback (onEvict() during the replacement or the evictions, ttlFromValue()) which sets this same key: the
        // item it set is silently replaced, without callback (the set() which runs wins). Before 1.8.14, this
        // case left two items counted for the same key
        if (this._onEvict || this._ttlFromValue) { this._detachLive(key) ; }
        let e:TSCacheNode<K, V> ;
        if (this._kind === LFU) { e = this._newLFUNode(key, value, ttl, expires, size) ; }
        else { e = new TSCacheNode<K, V>(key, value, ttl, expires, size) ; this._append(e) ; }
        this._items.set(key, e) ; // overwrites the dead previous item in place, if any (no hole in the map)
        this._count++ ;
        this._totalSize += size ;
        if (expires !== Infinity) { this._expiring(e) ; }
        return true ;
    }

    public delete(key:K):boolean {
        const e = this._items.get(key) ;
        if (!e || e.dead) { return false ; }
        this._remove(e, 'deleted') ;
        return true ;
    }

    public clear():void {
        // a snapshot: onEvict() may set items again, which would be visited (and removed) again, endlessly.
        // The items already removed by a callback are skipped (before 1.8.14, they were removed twice)
        for (const e of this._snapshot()) { if (!e.dead) { this._remove(e, 'deleted') ; } }
    }

    // ===== computed values
    // the value of a key, computed by loader() (once, even for simultaneous calls) if it is absent or expired.
    // With the staleWhileRevalidate option, a value which expired less than staleWhileRevalidate seconds ago
    // is given at once, the new value being computed in the background (an error of this computation keeps
    // the stale value until the end of its stale time)
    public async getOrSet(key:K, loader:(key:K) => V|Promise<V>, options?: Nullable<TSCacheSetOptions>):Promise<V> {
        if (!$ok(options)) { options = {}; }
        const e = this._items.get(key) ;
        if (e && !e.dead) {
            const now = e.expires === Infinity ? 0 : this._now() ;
            if (now < e.expires) { this._stats.hits++ ; this._use(e) ; return e.value ; }
            if (now < e.expires + this._staleTime) {
                this._stats.hits++ ;
                this._load(key, loader, options).catch(() => { /* the stale value is kept */ }) ;
                return e.value ;
            }
            this._expire(e) ;
        }
        this._stats.misses++ ;
        return this._load(key, loader, options) ;
    }

    // ===== items
    public get size():number { this.removeExpired() ; return this._count ; }
    public get totalSize():number { this.removeExpired() ; return this._totalSize ; }
    public get stats():TSCacheStats { return { ...this._stats } ; }
    public resetStats():void { this._stats = _emptyStats() ; }

    // the not expired items, in their eviction order (the first one would be evicted first, except for lfu
    // where it is the order of insertion)
    public *entries():IterableIterator<[K, V]> {
        const now = this._now() ;
        // a snapshot: a get() during the iteration moves the item at the end of the list (lru), where it
        // would be visited again, endlessly
        for (const e of this._snapshot()) { if (now < e.expires) { yield [e.key, e.value] ; } }
    }
    public *keys():IterableIterator<K> { for (const [k] of this.entries()) { yield k ; } }
    public *values():IterableIterator<V> { for (const [, v] of this.entries()) { yield v ; } }
    public [Symbol.iterator]():IterableIterator<[K, V]> { return this.entries() ; }

    // removes the expired items (and the stale ones). Returns the number of removed items
    public removeExpired():number {
        if (this._earliestEnd === Infinity) { return 0 ; }
        const now = this._now() ;
        if (now < this._earliestEnd) { return 0 ; }
        // the expired items are taken from the heap, then removed in the order of the iterations. A set()
        // made by an onEvict() callback during this removal does not start a nested removal of the expired
        // items (they have already been taken from the heap), as it could before 1.8.14
        const expired:TSCacheNode<K, V>[] = [] ;
        for (let e = this._top() ; e && now >= this._ends[0] ; e = this._top()) { this._pop() ; expired.push(e) ; }
        this._earliestEnd = this._ends.length ? this._ends[0] : Infinity ;
        if (expired.length > 1) { expired.sort((a, b) => a.seq - b.seq) ; }
        let n = 0 ;
        for (const e of expired) {
            if (!e.dead && now >= e.expires + this._staleTime) { this._expire(e) ; n++ ; } // not removed by a callback
        }
        return n ;
    }

    // stops the periodic sweep. The cache can still be used
    public close():void {
        if ($ok(this._timer)) { clearInterval(this._timer) ; this._timer = undefined ; }
    }

    // ===== private methods
    // the ttl (ms, used by the sliding expiration: 0 for an end date) and the expiration time (ms) of a new item
    // in this order: the options of set(), the ttlFromValue() option, the ttl option
    private _lifetime(key:K, value:V, options:TSCacheSetOptions, now:number):[number, number] {
        if ($ok(options.expires)) {
            if ($ok(options.ttl)) { TSError.throw('TSCache.set(): ttl and expires options cannot be given together', { options:options }) ; }
            return [0, _expirationTime(options.expires!)] ;
        }
        if ($ok(options.ttl)) { return _ttlLifetime(_seconds('ttl', options.ttl), now) ; }
        const life = this._ttlFromValue?.(value, key) ;
        if (life instanceof Date || life instanceof TSDate) { return [0, _expirationTime(life)] ; }
        if (!$ok(life)) { return _ttlLifetime(this._ttl, now) ; }
        if (!$isnumber(life) || life! < 0) { TSError.throw('TSCache: ttlFromValue() must return a positive number of seconds, a Date or a TSDate', { key:key, life:life }) ; }
        return _ttlLifetime(life! * 1000, now) ;
    }

    // the item of a key if it is not expired (an expired item is kept during its stale time). The clock is
    // only read for an item which expires
    private _fresh(key:K):TSCacheNode<K, V>|undefined {
        const e = this._items.get(key) ;
        if (e === undefined || e.dead) { return undefined ; }
        if (e.expires === Infinity) { return e ; }
        const now = this._now() ;
        if (now < e.expires) { return e ; }
        if (now >= e.expires + this._staleTime) { this._expire(e) ; }
        return undefined ;
    }

    // a use of an item: lru moves it at the end, lfu increases its frequency, sliding delays its expiration
    private _use(e:TSCacheNode<K, V>):void {
        if (this._sliding && e.ttl > 0) {
            e.expires = this._now() + e.ttl ;
            this._expiring(e) ;
        }
        if (this._kind === LRU) {
            if (e !== this._tail) { this._unlink(e) ; this._append(e) ; }
        }
        else if (this._kind === LFU) { this._promote(e as TSCacheLFUNode<K, V>) ; }
        // fifo: the order is the one of the insertions
    }

    private _load(key:K, loader:(key:K) => V|Promise<V>, options:TSCacheSetOptions):Promise<V> {
        const pending = this._pending.get(key) ;
        if (pending) { return pending ; }
        // the loader runs in a microtask: the promise is registered as pending before it runs (a loader
        // throwing at once would otherwise leave a rejected promise as pending forever)
        const p = Promise.resolve().then(async () => {
            try {
                const v = await loader(key) ;
                this._stats.loads++ ;
                this.set(key, v, options) ;
                return v ;
            }
            finally { this._pending.delete(key) ; }
        }) ;
        this._pending.set(key, p) ;
        return p ;
    }

    // evicts items until an item of this size can be added
    private _makeRoom(size:number):void {
        if (this._count < this._maxCount && this._totalSize + size <= this._maxSize) { return ; }
        this.removeExpired() ; // the expired items are always evicted first
        while (this._count > 0 && (this._count >= this._maxCount || this._totalSize + size > this._maxSize)) {
            const victim:TSCacheNode<K, V> = this._kind === LFU ? this._first!.head! : this._head! ; // the least (recently or frequently) used or the oldest item
            this._stats.evictions++ ;
            this._remove(victim, 'evicted') ;
        }
    }

    private _expire(e:TSCacheNode<K, V>):void {
        this._stats.expirations++ ;
        this._remove(e, 'expired') ;
    }

    private _remove(e:TSCacheNode<K, V>, reason?:TSCacheEvictionReason):void {
        this._detach(e) ;
        this._items.delete(e.key) ;
        if (reason && this._onEvict) { this._onEvict(e.key, e.value, reason) ; }
    }

    // removes the dead item of this key from the map, if any
    private _forget(key:K):void {
        if (this._items.get(key)?.dead) { this._items.delete(key) ; }
    }

    // the live item of a key, taken out of its list but left in the map (marked dead, it is absent for the
    // callbacks) until set() overwrites it: a delete then a set of the same key would leave a hole in the map
    private _detachLive(key:K):TSCacheNode<K, V>|undefined {
        const e = this._items.get(key) ;
        if (e === undefined || e.dead) { return undefined ; }
        this._detach(e) ;
        return e ;
    }

    // takes an item out of its list (the map is not changed)
    private _detach(e:TSCacheNode<K, V>):void {
        e.dead = true ;
        this._count-- ;
        this._totalSize -= e.size ;
        if (this._kind === LFU) {
            const n = e as TSCacheLFUNode<K, V>, b = n.bucket! ;
            this._pull(b, n) ;
            this._dropIfEmpty(b) ;
            if (n.older) { n.older.newer = n.newer ; } else { this._oldest = n.newer ; }
            if (n.newer) { n.newer.older = n.older ; } else { this._newest = n.older ; }
            n.older = n.newer = null ;
        }
        else { this._unlink(e) ; }
    }

    // the live items, in the order of the iterations: the list (lru, fifo) or the order of insertion (lfu)
    private _snapshot():TSCacheNode<K, V>[] {
        const a:TSCacheNode<K, V>[] = [] ;
        if (this._kind === LFU) { for (let e = this._oldest ; e ; e = e.newer) { a.push(e) ; } }
        else { for (let e = this._head ; e ; e = e.next) { a.push(e) ; } }
        return a ;
    }

    // ----- lru, fifo list
    private _unlink(e:TSCacheNode<K, V>):void {
        if (e.prev) { e.prev.next = e.next ; } else { this._head = e.next ; }
        if (e.next) { e.next.prev = e.prev ; } else { this._tail = e.prev ; }
        e.prev = e.next = null ;
    }

    private _append(e:TSCacheNode<K, V>):void {
        e.seq = ++this._seq ;
        e.prev = this._tail ;
        e.next = null ;
        if (this._tail) { this._tail.next = e ; } else { this._head = e ; }
        this._tail = e ;
    }

    // ----- heap of the ends
    // an item which expires (set, or delayed by the sliding expiration). The new end is most often the
    // greatest one (same ttl): the push is then in constant time
    private _expiring(e:TSCacheNode<K, V>):void {
        const end = e.expires + this._staleTime ;
        const ends = this._ends, nodes = this._ending ;
        if (ends.length > 2 * this._count + 1024) { this._rebuild() ; }
        let i = ends.length ;
        ends.push(end) ; nodes.push(e) ;
        while (i > 0) {
            const p = (i - 1) >> 1 ;
            if (ends[p] <= end) { break ; }
            ends[i] = ends[p] ; nodes[i] = nodes[p] ; i = p ;
        }
        ends[i] = end ; nodes[i] = e ;
        if (end < this._earliestEnd) { this._earliestEnd = end ; }
    }

    // the item of the top of the heap, the outdated entries being dropped
    private _top():TSCacheNode<K, V>|undefined {
        const ends = this._ends, nodes = this._ending ;
        while (ends.length) {
            const e = nodes[0] ;
            if (!e.dead && e.expires + this._staleTime === ends[0]) { return e ; }
            this._pop() ;
        }
        return undefined ;
    }

    private _pop():void {
        const ends = this._ends, nodes = this._ending ;
        const end = ends.pop()!, e = nodes.pop()! ;
        const n = ends.length ;
        if (!n) { return ; }
        let i = 0 ;
        for (;;) {
            let c = 2 * i + 1 ;
            if (c >= n) { break ; }
            if (c + 1 < n && ends[c + 1] < ends[c]) { c++ ; }
            if (ends[c] >= end) { break ; }
            ends[i] = ends[c] ; nodes[i] = nodes[c] ; i = c ;
        }
        ends[i] = end ; nodes[i] = e ;
    }

    // keeps the entries which are not outdated (too many outdated entries, eg. with the sliding expiration)
    private _rebuild():void {
        const ends = this._ends, nodes = this._ending ;
        const kept:TSCacheNode<K, V>[] = [] ; // (an item delayed twice to the same end may be kept twice: harmless)
        for (let i = 0 ; i < ends.length ; i++) {
            const e = nodes[i] ;
            if (!e.dead && e.expires + this._staleTime === ends[i]) { kept.push(e) ; }
        }
        ends.length = 0 ; nodes.length = 0 ;
        kept.sort((a, b) => a.expires - b.expires) ; // a sorted array is a heap
        for (const e of kept) { ends.push(e.expires + this._staleTime) ; nodes.push(e) ; }
    }

    // ----- lfu buckets
    // a new lfu item, in the bucket of frequency 1 and at the end of the order of insertion
    private _newLFUNode(key:K, value:V, ttl:number, expires:number, size:number):TSCacheLFUNode<K, V> {
        const n = new TSCacheLFUNode<K, V>(key, value, ttl, expires, size) ;
        let b = this._first ;
        if (b?.frequency !== 1) {
            b = new TSCacheBucket<K, V>(1, null, b) ;
            if (this._first) { this._first.prev = b ; }
            this._first = b ;
        }
        this._push(b, n) ;
        n.seq = ++this._seq ;
        n.older = this._newest ;
        if (this._newest) { this._newest.newer = n ; } else { this._oldest = n ; }
        this._newest = n ;
        return n ;
    }

    private _promote(e:TSCacheLFUNode<K, V>):void {
        const b = e.bucket! ;
        const f = ++e.frequency ;
        let nb = b.next ;
        if (nb?.frequency !== f) {
            nb = new TSCacheBucket<K, V>(f, b, nb) ;
            if (b.next) { b.next.prev = nb ; }
            b.next = nb ;
        }
        this._pull(b, e) ;
        this._push(nb, e) ;
        this._dropIfEmpty(b) ;
    }

    private _push(b:TSCacheBucket<K, V>, e:TSCacheLFUNode<K, V>):void {
        e.bucket = b ;
        e.prev = b.tail ;
        e.next = null ;
        if (b.tail) { b.tail.next = e ; } else { b.head = e ; }
        b.tail = e ;
    }

    private _pull(b:TSCacheBucket<K, V>, e:TSCacheLFUNode<K, V>):void {
        if (e.prev) { e.prev.next = e.next ; } else { b.head = e.next as TSCacheLFUNode<K, V>|null ; }
        if (e.next) { e.next.prev = e.prev ; } else { b.tail = e.prev as TSCacheLFUNode<K, V>|null ; }
        e.prev = e.next = null ;
    }

    private _dropIfEmpty(b:TSCacheBucket<K, V>):void {
        if (b.head) { return ; }
        if (b.prev) { b.prev.next = b.next ; } else { this._first = b.next ; }
        if (b.next) { b.next.prev = b.prev ; }
    }
}

// ===== named caches
const __caches = new Map<string, TSCache>() ;

// the cache of this name, created with these options if it does not exist (the options of an existing
// cache are not changed)
export function $cache<K = any, V = any>(name:string, options?:Nullable<TSCacheOptions<K, V>>):TSCache<K, V> {
    let c = __caches.get(name) ;
    if (!c) {
        c = new TSCache<K, V>($ok(options) ? options! : {}) ;
        __caches.set(name, c) ;
    }
    return c as TSCache<K, V> ;
}

export function $hascache(name:string):boolean { return __caches.has(name) ; }

// closes and forgets the cache of this name. Returns false if there is no such cache
export function $removecache(name:string):boolean {
    const c = __caches.get(name) ;
    if (!c) { return false ; }
    c.close() ;
    c.clear() ;
    return __caches.delete(name) ;
}

// clears all the named caches
export function $clearcaches():void { for (const c of __caches.values()) { c.clear() ; } }

// closes, clears and forgets all the named caches (eg. when a server stops)
export function $removecaches():void { for (const name of __caches.keys()) { $removecache(name) ; } }

// ===== memoized functions
export interface TSMemoizeOptions<K, V> extends Omit<TSCacheOptions<K, V>, 'ttlFromValue' | 'ttlOf'> {
    key?:((...args:any[]) => K)|null ; // The key of the arguments (default: the first argument)
    ttlFromValue?:((value:Awaited<V>, key:K) => Nullable<TSCacheLifetime>) | null ; // Life of a result (the resolved value for a promise)
    /** @deprecated use ttlFromValue (ttlFromValue wins if both are given) */
    ttlOf?:((value:Awaited<V>, key:K) => Nullable<TSCacheLifetime>) | null ;
}

/**
 * A function which caches the results of fn, the key of its arguments being given by the key option
 * (by default, the first argument: give a key function for a function with several arguments). A result
 * which is a rejected promise is removed from the cache. The cache of the function is its cache property.
 * A result which is a promise is cached at once (simultaneous calls share it) with the ttl option, then
 * ttlFromValue() is called with its resolved value: if it gives a life, the same promise is set again
 * with this life (no onEvict() call, the value being the same; a life already over removes it).
 * An error of ttlFromValue() at this time removes the promise from the cache.
 *
 *      const user = $memoize((id:string) => fetchUser(id), { maxCount:100, ttlFromValue:(u) => u ? 3600 : 30 }) ;
 */
export function $memoize<F extends (...args:any[]) => any>(fn:F, options:TSMemoizeOptions<any, ReturnType<F>> = {}):F & { cache:TSCache<any, ReturnType<F>> } {
    const cache = new TSCache<any, ReturnType<F>>(options as TSCacheOptions<any, ReturnType<F>>) ; // a promise is never given to ttlFromValue() (see below)
    const keyOf = $isfunction(options.key) ? options.key! : (...args:any[]) => args[0] ;
    const lifeOf = _lifeOf(options as TSCacheOptions<any, any>) ;
    const promiseOptions:TSCacheSetOptions = { ttl:options.ttl ?? 0 } ; // the life of a pending promise, without lifeOf()
    const memoized = function(this:any, ...args:any[]):ReturnType<F> {
        const key = keyOf(...args) ;
        if (cache.has(key)) { return cache.get(key)! ; }
        const v:ReturnType<F> = fn.apply(this, args) ;
        if (!((v as any) instanceof Promise)) { cache.set(key, v) ; return v ; }
        const forget = () => { if (cache.peek(key) === v) { cache.delete(key) ; } } ;
        if (!lifeOf) { cache.set(key, v) ; v.catch(forget) ; return v ; }
        cache.set(key, v, promiseOptions) ;
        v.then((r:any) => {
            if (cache.peek(key) !== v) { return ; }
            try {
                const life = lifeOf(r, key) ;
                if (!$ok(life)) { return ; }
                // the same value: no 'replaced' eviction
                cache.set(key, v, life instanceof Date || life instanceof TSDate ? { expires:life } : { ttl:life as number }) ;
            }
            catch { forget() ; }
        }, forget) ;
        return v ;
    } as F & { cache:TSCache<any, ReturnType<F>> } ;
    memoized.cache = cache ;
    return memoized ;
}

// ===== private functions
// the ttlFromValue() option, or its deprecated ttlOf() alias
function _lifeOf<K, V>(options:TSCacheOptions<K, V>):((value:V, key:K) => Nullable<TSCacheLifetime>) | undefined {
    if ($isfunction(options.ttlFromValue)) { return options.ttlFromValue! ; }
    return $isfunction(options.ttlOf) ? options.ttlOf! : undefined ; // NOSONAR: deprecated alias kept for compatibility
}

function _emptyStats():TSCacheStats { return { hits:0, misses:0, evictions:0, expirations:0, loads:0 } ; }

// the internal kind of a policy
function _policyKind(policy:TSCachePolicy, options:object):number {
    switch (policy) {
        case 'lru': return LRU ;
        case 'fifo': return FIFO ;
        case 'lfu': return LFU ;
        default: return TSError.throw(`TSCache: unknown policy '${policy}'`, { options:options }) ;
    }
}

// a duration in seconds, given in milliseconds
function _seconds(name:string, v:Nullable<number>):number {
    if (!$ok(v)) { return 0 ; }
    if (!$isnumber(v) || v! < 0) { TSError.throw(`TSCache: ${name} must be a positive number of seconds`, { value:v }) ; }
    return v! * 1000 ;
}

// the ttl and the expiration time of an item living ttl ms (0: no expiration)
function _ttlLifetime(ttl:number, now:number):[number, number] { return [ttl, ttl > 0 ? now + ttl : Infinity] ; }

// the time (ms from 1970-01-01, the one of Date.now()) of an end of life
function _expirationTime(d:TSCacheExpiration):number {
    let t = Number.NaN ;
    if (d instanceof Date) { t = d.getTime() ; }
    else if (d instanceof TSDate) { t = d.toEpoch() * 1000 ; }
    else if ($isnumber(d)) { t = (d + TSSecsFrom19700101To20010101) * 1000 ; }
    if (Number.isNaN(t)) { TSError.throw('TSCache.set(): expires must be a valid Date, TSDate or TSDate timestamp', { expires:d }) ; }
    return t ;
}

// a maximum count or size (Infinity if absent)
function _limit(name:string, v:Nullable<number>):number {
    if (!$ok(v)) { return Infinity ; }
    if (!$isnumber(v) || v! <= 0) { TSError.throw(`TSCache: ${name} must be a strictly positive number`, { value:v }) ; }
    return v! ;
}
