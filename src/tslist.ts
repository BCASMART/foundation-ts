import { Ascending, Comparison, Descending, Nullable, Same } from "./types";

// core imports
import { $string } from "./stringcore";
import { $ok, $strlen } from "./core";
import { TSError } from "./tserrors";
import { $freeze } from "./object";

// other foundation imports
import { $jsonobj } from "./commons";
import { $compare, $equal} from "./compare"
import { TSFusionEnumeration } from "./tsfusionnode";
import { TSClone, TSCollection, TSObject } from "./tsobject";


// The list iterator inherits the global Iterator class where it exists (Node 22+, Chrome 122+, Firefox 131+,
// Safari 18.4+), so that the iterator helpers (map(), filter(), take(), toArray()...) are available as with a
// generator. Elsewhere, it inherits Object: there, generators have no iterator helpers either.
const TSListIteratorBase = (typeof Iterator === 'function' ? Iterator : Object) as unknown as new () => object ;

// Iterates the data of a list from its first node. It replaces a generator, being 1.5 to 3 times faster
// (except on very short lists with Safari). Like the generator, it reads the next node only when next() is
// called (so the list may be modified during the iteration with the same results), and return() and throw()
// close it.
class TSListIterator<T> extends TSListIteratorBase {
    private _node:TSListNode<T> | null = null ;
    private _started = false ;
    private _done = false ;

    public constructor(private readonly _first:TSListNode<T> | null) { super() ; }

    public next():IteratorResult<T, void> {
        if (this._done) { return { value:undefined, done:true } ; }
        this._node = this._started ? (this._node?.next ?? null) : this._first ;
        this._started = true ;
        if (!this._node) { return this._close(undefined) ; }
        return { value:this._node.data, done:false } ;
    }

    public return(value?:any):IteratorResult<T, any> { return this._close(value) ; }

    public throw(e?:any):IteratorResult<T, void> { this._close(undefined) ; throw e ; }

    public [Symbol.iterator]():this { return this ; }

    private _close(value:any):IteratorResult<T, any> {
        this._done = true ;
        this._node = null ;
        return { value:value, done:true } ;
    }
}

// Friend accessors of the private list reference of the nodes (set by TSListNode's static block), used
// only by TSList. The reference is an ECMAScript private field: it is not enumerable, so it does not appear
// in JSON.stringify(), Object.keys(), util.inspect() or the structural comparisons, and cannot be modified
// from outside. _nodeList() returns undefined for a value which is not a TSListNode.
let _nodeList:(node:any) => TSList<any> | null | undefined ;
let _setNodeList:(node:TSListNode<any>, list:TSList<any> | null) => void ;

export class TSListNode<T> implements TSObject {
	public next: TSListNode<T> | null = null;
	public prev: TSListNode<T> | null = null;
	#list: TSList<T> | null = null ; // the list holding the node (null when the node is in no list)

	constructor(public data: T) {}

	static {
		_nodeList = (node:any) => (typeof node === 'object' && node !== null && #list in node) ? (node as TSListNode<any>).#list : undefined ;
		_setNodeList = (node:TSListNode<any>, list:TSList<any> | null) => { node.#list = list ; } ;
	}

	// the list holding the node, or null if it was removed from its list (or never inserted in a list)
	public get list():TSList<T> | null { return this.#list ; }

	// ============ TSObject conformance =============== 
	public isEqual(other:any) : boolean { 
		return this === other || (other instanceof TSListNode && $equal(other.data, this.data)) ;
	}
    public compare(other:any) : Comparison {
        if (this === other) { return Same ; } 
        return (other instanceof TSListNode) ? $compare(this.data, other.data) : undefined ;
    }
	public toJSON():any { return $jsonobj(this.data) ; }
	public toString():string { return $string(this.data) ; }
	public toArray():any[] { return [this.data] ; }
}

export interface TSListToStringOptions<T> {
	prefix?:string|null,
	separator?:string|null,
	suffix?:string|null,
	printer?:((data:T) => Nullable<string>)|null
}

export class TSList<T> implements TSObject, TSCollection<T>, TSFusionEnumeration, TSClone<TSList<T>>, Iterable<T> {
    // frozen: toString() never writes into its options
    private static readonly __defaultTSListToStringOptions:Readonly<TSListToStringOptions<any>> = $freeze({ prefix:'(', separator:',', suffix:')'}) ;
	private _f: TSListNode<T> | null = null ;
	private _l: TSListNode<T> | null = null ;
	private _n: number = 0 ;

	get length():number { return this._n ; }
	get count():number { return this._n ; }
	get first():TSListNode<T> | null { return this._f ;}
	get last():TSListNode<T> | null { return this._l ;}

    // null and undefined give an empty list. Another value which is not iterable throws a TSError.
    public constructor(list?:Nullable<Iterable<T>>) {
        if ($ok(list)) {
            if (typeof (list as any)[Symbol.iterator] !== 'function') {
                TSError.throw('TSList.constructor(): the source is not iterable', { source:list }) ;
            }
            for (let object of list!) { this.add(object) ; }
        }
    }

	public insert(data:T, before?:TSListNode<T>):TSListNode<T> {
		if (!this._f) {
			if ($ok(before)) { 
                TSError.throw('TSList.insert(): Try to insert data before a suposely existing node in an empty list', { data:data, before:before }) ;
            }
			const node = new TSListNode(data) ;
			_setNodeList(node, this) ;
			this._f = this._l = node ;
			this._n = 1 ;
			return node ;
		}
		// the node knows its list: checking that before belongs to this list takes a constant time
		if ($ok(before) && _nodeList(before) !== this) {
            TSError.throw('TSList.insert(): Try to insert data before a non existing node', { data:data, before:before }) ;
        }
		const node = new TSListNode(data) ;
		_setNodeList(node, this) ;
		if (!$ok(before) || before === this._f) {
			this._f.prev = node ;
			node.next = this._f ;
			this._f = node ;
			node.prev = null ;
		}
        else {
			const prev = before!.prev! ;
			prev.next = node ;
			node.prev = prev ;
			node.next = before! ;
			before!.prev = node ;
		}
		this._n ++ ;
		return node ;
	}

	public add(data:T):TSListNode<T> {
		if (!this._f) return this.insert(data) ;
		const node = new TSListNode(data) ;
		_setNodeList(node, this) ;
		this._l!.next = node ;
		node.prev = this._l ;
		this._l = node ;
		this._n ++ ;
		return node ;
	}

	// throws a TSError if the node does not belong to this list (node of another list, already removed,
	// never inserted, or not a TSListNode), instead of corrupting the lists
	public removeNode(node:TSListNode<T>) {
		if (_nodeList(node) !== this) {
			TSError.throw('TSList.removeNode(): the node does not belong to this list', { node:node }) ;
		}
		if (node === this._f) {
			this._f = node.next ;
			if (this._f) this._f.prev = null ;
			else this._l = null ;
		}
		else if (node === this._l) {
			this._l = node.prev ;
			if (this._l) this._l.next = null ;
			else this._f = null ; // should never occur
		}
		else {
			const previous = node.prev! ;
			const succ = node.next! ;
			previous.next = succ ;
			succ.prev = previous ;
		}
		this._n -- ;
		node.next = node.prev = null ; // remove useless pointers
		_setNodeList(node, null) ;
	}

	// unlinks all the nodes, which then belong to no list
	public clear() {
		let l = this._f ;
		while (l !== null) {
			const next:TSListNode<T> | null = l.next ;
			l.prev = l.next = null ;
			_setNodeList(l, null) ;
			l = next ;
		}
		this._f = this._l = null ;
		this._n = 0 ;
	}

	// the list methods use loops: they used to be recursive, so that long lists (about 8000 nodes) overflowed the stack
	public forEach(callback: (data: T) => void) {
		for (let node = this._f ; node ; node = node.next) { callback(node.data) ; }
	}

    // returns a TSListIterator, which behaves like the generator used before (and is still declared as one)
    public [Symbol.iterator]():Generator<T, void, unknown>
    { return new TSListIterator<T>(this._f) as unknown as Generator<T, void, unknown> ; }

	public searchNode(callback: (node: TSListNode<T>) => boolean): TSListNode<T> | null {
		for (let node = this._f ; node ; node = node.next) { if (callback(node)) { return node ; } }
		return null ;
	}

    public search(callback: (data: T) => boolean): TSListNode<T> | null {
        return this.searchNode((node: TSListNode<T>) => callback(node.data)) ;
	}

	// ============ TSClone conformance =============== 
    public clone():TSList<T> { 
        let copy = new TSList<T>() ;
        let node = this._f ;
        while (node) { copy.add(node.data) ;  node = node.next ;}
        return copy ;
    }

    // ============ TSObject conformance =============== 
    public isEqual(other:any) : boolean { 
		if (this === other) { return true ; }
		if (!(other instanceof TSList) || this._n !== other.count) { return false ; }
		let a = this._f ;
		let b = (other as TSList<T>).first ;
		while (a !== null && b !== null) {
			if (!a.isEqual(b)) { return false ; }
			a = a.next ;
			b = b.next ;
		}
		return a === null && b === null ;
	}

    public compare(other:any) : Comparison {
		if (this === other) { return Same ; }
		if (!(other instanceof TSList)) { return undefined ; }
		let a = this._f ;
		let b = (other as TSList<T>).first ;
		while (a !== null && b !== null) {
            const c =  a.compare(b) ;
            if (c !== Same) { return c ; }
            a = a.next ;
            b = b.next ;
        }
        if (a !== null) { return Descending ; }
        return b === null ? Same : Ascending ;
    }
	// the given options are never modified
	public toString(opts:TSListToStringOptions<T> = TSList.__defaultTSListToStringOptions):string {
		let s = $ok(opts.prefix) ? opts.prefix : '' ;
		const printer:(data:T) => Nullable<string> = $ok(opts.printer) ? opts.printer! : d => ($ok(d) ? (d as any).toString() : null) ;

		const sepa = $strlen(opts.separator) > 0 ? opts.separator : undefined ;
		for (let node = this._f ; node ; node = node.next) {
			const element = printer(node.data) ;
			if ($ok(element)) { s = s + element ; }
			if (node.next !== null && sepa) { s = s + sepa ; }
		}
		if ($strlen(opts.suffix)) { s = s + opts.suffix ; }
		return s ;
	}

	public toJSON():any[] { return this.toArray(e => $jsonobj(e)) ; }

	public toArray(map?:(data:T) => Nullable<any>):T[] {
		let array:T[] = [] ;
		for (let node = this._f ; node ; node = node.next) {
			if (map) {
				const v = map(node.data) ;
				if ($ok(v)) { array.push(v) ; }
			}
			else { array.push(node.data) ; }
		}
		return array ;
	}

    // ============ TSFusionEnumeration conformance =============== 
    public fusionEnumeration(): any[] { return this.toArray() ; }

    // ============ TSCollection conformance =============== 
    public getItems():T[] { return this.toArray() ; }

}

export type TSListConstructor<T> = new (data: T) => TSList<T>;
