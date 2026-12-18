import { Ascending, Comparison, Descending, Nullable, Same } from "./types";

// core imports
import { $count, $isarray, $isint, $isnumber, $ok } from "./core";
import { TSError } from "./tserrors";

// other foundation imports
import { TSList, TSListConstructor, TSListNode } from "./tslist";
import { __registerTSRangeSetClass, $comformsToInterval, Interval, TSBadRange, TSRange } from "./tsrange";

export type RangesLike = number|TSRange|Interval|TSRangeSet|number[] ;

type trrs = TSRange|number|Interval|Array<number> ;
type trrsa = Array<trrs> ;

/**
 * A sorted set of integer indexes (like NSIndexSet), stored as sorted, disjoint and not touching non empty
 * TSRange instances. Like TSRange and TSInterval, it is not meant for continuous values.
 *
 * Operands (RangesLike) of all the methods: an integer number n (the index n, ie. the range [n, n+1[),
 * a TSRange, a [location, length] array, an Interval (its range, eg. a TSInterval) or another TSRangeSet.
 * A non-integer number (5.5, NaN, ±Infinity), an invalid array or any other value is an invalid operand.
 *
 * - predicates (containsLocation(), contains(), intersects(), containedIn(), continuousWith(), isEqual())
 *   never throw: they return false for null, undefined or an invalid operand.
 * - operations (union(), intersection(), subtraction(), complement()) return a new set and mutators (unionWith(),
 *   intersectWith(), subtractFrom()) change the set: with null or undefined, operations return a copy and mutators
 *   change nothing; they throw a TSError naming the called method for an invalid operand.
 * - an empty or invalid range, or an empty set, is a valid operand holding no index: it adds or removes nothing,
 *   and intersecting with it empties the set. This differs on purpose from TSRange.unionRange(), where an empty
 *   range takes part with its location: an index set only holds indexes.
 * - an empty set has no location: its range is TSBadRange(), so it is not valid (and it is empty).
 *
 * unionWidth(), intersectWidth(), substractFrom() and substraction() are deprecated aliases of unionWith(),
 * intersectWith(), subtractFrom() and subtraction().
 */
export class TSRangeSet extends TSList<TSRange> implements Interval {

	public constructor(v?:Nullable<TSRangeSet|trrs|trrsa>) {
		super() ;
		if ($ok(v)) {
			if (v instanceof TSRangeSet) {
				// clone the ranges: _removeRange() mutates node data in place, so a
				// set built from another (clone(), union(), substraction(), …) must
				// not share TSRange instances with its source.
				v.forEach(r => super.add(r.clone())) ; // super here is just like this. This is JS at its best OOD.
				return ;
			}
            // all ranges are validated before the first one is added. Then they are sorted
            // and merged in one pass (adding them one by one was quadratic)
            this._appendRanges(_sortedRangesMerge(_rangesFromArray(_rangeSetArgumentsArray(v!)).sort((a, b) => a.location - b.location))) ;
		}
	}

	public override get length():number { 
		let n:number = 0 ;
		this.forEach(r => n += r.length) ;
		return n ;
	}

	// -------- forbid these super class methods ---------------
   
    /*
        // THIS 3 METHOD CANNOT BE OVERWRITTEN. JUST DON'T USE THEM.

	    public insert(data:TSRange, before?:TSListNode<TSRange>):TSListNode<TSRange> ;
	    public add(data:TSRange):TSListNode<TSRange> :
	    public removeNode(node:TSListNode<TSRange>) ;
    */

	// --------- interval protocol conformance -------------
	public get hasSignificantRange():boolean { return $ok(this.first) ; } 
	public get range():TSRange {
		if (this.hasSignificantRange) {
			const loc = this.first!.data.location ;
			return new TSRange(loc, this.last!.data.maxRange - loc) ; // super here is just like this. This is JS at its best OOD. 
		}
		return TSBadRange() ;
	}

    // an empty set has no location: its range is TSBadRange(), so it is not valid (and it is empty),
    // like the intersection of two disjoint ranges given by TSRange.intersectionRange()
    public get isValid():boolean { return this.range.isValid ; }
	public get isEmpty():boolean { return this.range.isEmpty ; }

	public get location():number { return $ok(this.first) ? this.first!.data.location : Number.NaN ; }
	public get maxRange():number { return $ok(this.first) ? this.last!.data.maxRange : Number.NaN ; }

	public clone():TSRangeSet { return new TSRangeSet(this) ; }

	// appends to the set new TSRange instances, already sorted, disjoint and not touching
	private _appendRanges(ranges:TSRange[]):void {
		for (const r of ranges) { super.add(r) ; } // super here is just like this. This is JS at its best OOD.
	}

	// here r must be a valid range
	private _addRange(r:TSRange):void {
		let l = this.first ;
		while(l !== null) {
			if (l.data.continuousWith(r)) {
				l.data = l.data.unionRange(r) ;
				while(l?.next !== null && l.data.continuousWith(l.next.data)) {
					l.data = l.data.unionRange(l.next.data) ;
					super.removeNode(l.next) ; // super here is just like this. This is JS at its best OOD.
				}
				return ;
			}
			else if (r.maxRange < l.data.location) {
				super.insert(r.clone(), l) ; // never stores the caller's range, which _removeRange() may modify
				return ;
			}
			l = l.next ;
		}
		super.add(r.clone()) ; // never stores the caller's range, which _removeRange() may modify
	}

	// here r must be a valid range
	private _removeRange(r:TSRange):void {
		if (!this._intersectsRange(r)) { return ; }
		let l = this.first ;
		while (l !== null && r.maxRange >= l.data.location) {
			const inter = r.intersectionRange(l.data) ;
			if (l.data.isEqual(inter)) {
				const n = l.next ;
				super.removeNode(l) ; // super here is just like this. This is JS at its best OOD.
				l = n ;
			}
			else {
				if (!inter.isEmpty) { this._removeIntersection(l, inter) ; }
				l = l.next ;
			}
		}
	}

	// removes inter (a non empty part of l.data but not all of it) from node l
	private _removeIntersection(l:TSListNode<TSRange>, inter:TSRange):void {
		if (inter.location > l.data.location) {
			if (inter.maxRange < l.data.maxRange) {
				const upRange = new TSRange(inter.maxRange, l.data.maxRange - inter.maxRange) ;
				if (l.next) { super.insert(upRange, l.next) ; } // super here is just like this. This is JS at its best OOD.
				else { super.add(upRange) ; } // super here is just like this. This is JS at its best OOD.
			}
			l.data.length = inter.location - l.data.location ;
		}
		else if (inter.location === l.data.location) {
			l.data = new TSRange(inter.maxRange, l.data.maxRange - inter.maxRange) ;
		}
	}

	// here r must be a valid range
	private _intersectRange(r:TSRange):void {
		if (this.hasSignificantRange) {
			if (this.range.intersects(r)) {
				let l = this.first ;
				while (l && !l.data.intersects(r)) { let n = l.next ; super.removeNode(l) ; l = n ; } // super here is just like this. This is JS at its best OOD.
				let inter:TSRange ;
				while (l && (inter = r.intersectionRange(l.data)).length > 0) { // NOSONAR: intentional loop with assignment inside condition
					l.data = inter ;
					l = l.next ;
				}
				while (l) { let n = l.next ; super.removeNode(l) ; l = n ; } // super here is just like this. This is JS at its best OOD.
			}
			else {
				this.clear() ;
			}
		}
	}

	/** true if `loc` is an integer index of the set (a non-integer number, NaN or a non number is never contained) */
	public containsLocation(loc:Nullable<number>):boolean {
		return $isint(loc) && $ok(this.search(r => r.containsLocation(loc))) ;
	}

	/**
	 * true if every index of `v` is in the set. An empty range is contained if its location is,
	 * an invalid range or an empty set is never contained. false for an invalid operand (never throws).
	 */
	public contains(v:Nullable<RangesLike>):boolean {
		const op = _operand(v) ;
		if (!op || !this.hasSignificantRange) { return false ; }
		if (op instanceof TSRangeSet) {
			return op.hasSignificantRange && this.range.contains(op.range) && _sortedRangesContain([...this], [...op]) ;
		}
		if (!op.isValid) { return false ; }
		if (op.isEmpty) { return this.containsLocation(op.location) ; } // an empty range is contained if its location is
		return $ok(this.search(r => r.contains(op))) ;
	}

	/**
	 * true if the set and `v` have at least one common index (an empty or invalid range, or an empty set,
	 * intersects nothing). false for an invalid operand (never throws).
	 */
	public intersects(v:Nullable<RangesLike>):boolean {
		const op = _operand(v) ;
		if (!op || !this.hasSignificantRange) { return false ; }
		if (op instanceof TSRangeSet) {
			return op.hasSignificantRange && this.range.intersects(op.range) && $ok(op.search(r => this._intersectsRange(r))) ;
		}
		return this._intersectsRange(op) ;
	}

	/**
	 * true if every index of the set is in `v` (`containedIn(n)` is true only for the set {n}).
	 * An empty set is contained in nothing. false for an invalid operand (never throws).
	 */
	public containedIn(v:Nullable<RangesLike>):boolean {
		const op = _operand(v) ;
		if (!op || !this.hasSignificantRange) { return false ; }
		return op instanceof TSRangeSet ? op.contains(this) : op.contains(this.range) ;
	}

	/**
	 * true if one of the ranges of the set intersects or touches one of the ranges of `v`, so that their
	 * union joins them (like TSRange.continuousWith(), an empty range is a location, continuous with a range
	 * containing or touching it). false for an invalid operand (never throws).
	 */
	public continuousWith(v:Nullable<RangesLike>):boolean {
		const op = _operand(v) ;
		if (!op || !this.hasSignificantRange) { return false ; }
		if (op instanceof TSRangeSet) { return $ok(op.search(o => this._continuousWithRange(o))) ; }
		return this._continuousWithRange(op) ;
	}

	private _intersectsRange(r:TSRange):boolean { return r.hasSignificantRange && $ok(this.search(l => l.intersects(r))) ; }
	private _continuousWithRange(r:TSRange):boolean { return r.isValid && $ok(this.search(l => l.continuousWith(r))) ; }

	/** adds the indexes of `v` to the set. null or undefined changes nothing. Throws a TSError for an invalid operand */
	public unionWith(v:Nullable<RangesLike>):void { this._unionWith(v, 'unionWith') ; }

	/** removes the indexes of `v` from the set. null or undefined changes nothing. Throws a TSError for an invalid operand */
	public subtractFrom(v:Nullable<RangesLike>):void { this._subtractFrom(v, 'subtractFrom') ; }

	/**
	 * keeps only the indexes of the set which are in `v`: an empty or invalid range, or an empty set, empties the set.
	 * null or undefined changes nothing. Throws a TSError for an invalid operand
	 */
	public intersectWith(v:Nullable<RangesLike>):void { this._intersectWith(v, 'intersectWith') ; }

	/** @deprecated - wrong name - use unionWith() */
	public unionWidth(v:Nullable<RangesLike>):void { this._unionWith(v, 'unionWidth') ; }

	/** @deprecated - wrong name - use subtractFrom() */
	public substractFrom(v:Nullable<RangesLike>):void { this._subtractFrom(v, 'substractFrom') ; }

	/** @deprecated - wrong name - use intersectWith() */
	public intersectWidth(v:Nullable<RangesLike>):void { this._intersectWith(v, 'intersectWidth') ; }

	private _unionWith(v:Nullable<RangesLike>, fn:string):void {
		if (!$ok(v)) { return ; }
		const op = _checkedOperand(v, fn) ;
		// a set is merged in one pass, a single range is inserted in place
		if (op instanceof TSRangeSet) { this._replaceRanges(_sortedRangesUnion([...this], [...op])) ; }
		else if (op.hasSignificantRange) { this._addRange(op) ; }
	}

	private _subtractFrom(v:Nullable<RangesLike>, fn:string):void {
		if (!$ok(v)) { return ; }
		const op = _checkedOperand(v, fn) ;
		if (op instanceof TSRangeSet) {
			if (op.hasSignificantRange && this.hasSignificantRange) { this._replaceRanges(_sortedRangesDifference([...this], [...op])) ; }
		}
		else if (op.hasSignificantRange) { this._removeRange(op) ; }
	}

	private _intersectWith(v:Nullable<RangesLike>, fn:string):void {
		if (!$ok(v)) { return ; }
		const op = _checkedOperand(v, fn) ;
		if (op instanceof TSRangeSet) { this._replaceRanges(_sortedRangesIntersection([...this], [...op])) ; }
		else if (op.hasSignificantRange) { this._intersectRange(op) ; }
		else { this.clear() ; }
	}

	/** a new set with the indexes of the set and those of `v`. null or undefined gives a copy. Throws a TSError for an invalid operand */
	public union(v:Nullable<RangesLike>):TSRangeSet {
		if (!$ok(v)) { return this.clone() ; }
		const op = _checkedOperand(v, 'union') ;
		if (op instanceof TSRangeSet) { return TSRangeSet._fromRanges(_sortedRangesUnion([...this], [...op])) ; }
		const ret = this.clone() ;
		if (op.hasSignificantRange) { ret._addRange(op) ; } // a single range is inserted in place
		return ret ;
	}

	/** a new set with the indexes of the set which are in `v`. null or undefined gives a copy. Throws a TSError for an invalid operand */
	public intersection(v:Nullable<RangesLike>):TSRangeSet {
		if (!$ok(v)) { return this.clone() ; }
		return TSRangeSet._fromRanges(_sortedRangesIntersection([...this], _operandRanges(_checkedOperand(v, 'intersection')))) ;
	}

	/** a new set with the indexes of the set which are not in `v`. null or undefined gives a copy. Throws a TSError for an invalid operand */
	public subtraction(v:Nullable<RangesLike>):TSRangeSet { return this._subtraction(v, 'subtraction') ; }

	/** @deprecated use subtraction() */
	public substraction(v:Nullable<RangesLike>):TSRangeSet { return this._subtraction(v, 'substraction') ; }

	private _subtraction(v:Nullable<RangesLike>, fn:string):TSRangeSet {
		if (!$ok(v)) { return this.clone() ; }
		return TSRangeSet._fromRanges(_sortedRangesDifference([...this], _operandRanges(_checkedOperand(v, fn)))) ;
	}

	/**
	 * the indexes of the reference `v` which are not in the set. Without reference (null or undefined), the reference
	 * is the range of the set (its gaps), and an empty set throws. An empty or invalid reference range, or an empty
	 * reference set, gives an empty set. Throws a TSError for an invalid operand
	 */
	public complement(v?:Nullable<RangesLike>):TSRangeSet {
		if (!$ok(v)) {
			if (!this.hasSignificantRange) {
				TSError.throw('TSRangeSet.complement(): call with no parameter on an empty range set', { parameter:v }) ;
			}
			return TSRangeSet._fromRanges(_sortedRangesDifference([this.range], [...this])) ;
		}
		return TSRangeSet._fromRanges(_sortedRangesDifference(_operandRanges(_checkedOperand(v, 'complement')), [...this])) ;
	}

	// ranges are new TSRange instances, sorted, disjoint and not touching
	private static _fromRanges(ranges:TSRange[]):TSRangeSet {
		const ret = new TSRangeSet() ;
		ret._appendRanges(ranges) ;
		return ret ;
	}

	// ranges are new TSRange instances, sorted, disjoint and not touching
	private _replaceRanges(ranges:TSRange[]):void {
		this.clear() ;
		this._appendRanges(ranges) ;
	}

	// ============ TSObject conformance =============== 
    public override isEqual(other:any) : boolean { 
		return this === other || (other instanceof TSRangeSet && super.isEqual(other)) ;
	}
    
    public override compare(other:any) : Comparison {
        if (this.isEqual(other)) { return Same ; }
        if ((other instanceof TSRange || other instanceof TSRangeSet) && this.hasSignificantRange && other.hasSignificantRange) {
            if (this.location >= other.maxRange) { return Descending ; }
            if (other.location >= this.maxRange) { return Ascending ;}
        }
        return undefined ;
    }
}

// lets TSRange.compare() recognize a TSRangeSet (and its subclasses) without importing this module (import cycle)
__registerTSRangeSetClass(TSRangeSet) ;

export interface TSRangeSetConstructor extends TSListConstructor<TSRange>
{
    new (v?:Nullable<TSRangeSet|trrs|trrsa>): TSRangeSet ;
}

// normalizes the TSRangeSet constructor parameter to an array (v is not a TSRangeSet)
function _rangeSetArgumentsArray(v:trrs|trrsa):trrsa {
    if ($isarray(v)) { return v as trrsa ; }
    if ($isnumber(v)) {
        if (!$isint(v)) { TSError.throw('TSRangeSet.constructor(): non integer number parameter', { parameter:v}) ; }
        return [new TSRange(v as number, 1)] ;
    }
    if ((v instanceof TSRange) || $comformsToInterval(v)) { return [v as trrs] ; }
    TSError.throw('TSRangeSet.constructor(): invalid parameter', { parameter:v}) ;
}

// v is the normalized constructor parameter, used in error messages
function _rangesFromArray(v:trrsa):TSRange[] {
    let u = v ;
    if ($count(u) === 2 && $isnumber(u[0]) && $isnumber(u[1])) {
        const r = TSRange.fromArray(u as Array<number>) ;
        if (!$ok(r)) { TSError.throw('TSRangeSet.constructor(): invalid range as array parameter', { parameter:v}) ; }
        u = [r!] ;
    }
    return u.map(e => _rangeFromElement(e, v)) ;
}

// the operand of a method as a range (possibly empty or invalid) or a range set, null if v is not a valid
// operand. An integer number n is the index n, ie. the range [n, n+1[
function _operand(v:any):TSRange|TSRangeSet|null {
    if (v instanceof TSRange || v instanceof TSRangeSet) { return v ; }
    if (typeof v === 'number') { return TSRange.make(v, 1) ; } // null for a non-integer number, NaN or ±Infinity
    if ($isarray(v)) { return TSRange.fromArray(v) ; }
    if ($comformsToInterval(v)) {
        const r = (v as Interval).range ;
        return r instanceof TSRange ? r : null ;
    }
    return null ;
}

// the operand of the operations and mutators: throws for an invalid operand (fn is the called public method)
function _checkedOperand(v:any, fn:string):TSRange|TSRangeSet {
    const op = _operand(v) ;
    if (!op) {
        TSError.throw(`TSRangeSet.${fn}(): ${$isarray(v) ? 'invalid range array parameter' : 'invalid parameter'}`, { parameter:v }) ;
    }
    return op! ;
}

// the non empty ranges of an operand
function _operandRanges(op:TSRange|TSRangeSet):TSRange[] {
    if (op instanceof TSRangeSet) { return [...op] ; }
    return op.hasSignificantRange ? [op] : [] ;
}

// ranges is a list of valid non empty ranges sorted by location. Returns new TSRange instances
// (never the given ones) where the intersecting or touching ranges are merged
function _sortedRangesMerge(ranges:TSRange[]):TSRange[] {
    const ret:TSRange[] = [] ;
    for (const r of ranges) {
        const n = ret.length ;
        if (n > 0 && r.location <= ret[n-1].maxRange) {
            const last = ret[n-1] ;
            if (r.maxRange > last.maxRange) { ret[n-1] = new TSRange(last.location, r.maxRange - last.location) ; }
        }
        else { ret.push(r.clone()) ; }
    }
    return ret ;
}

// a and b are sorted lists of disjoint and not touching ranges. Returns their union as new TSRange instances
function _sortedRangesUnion(a:TSRange[], b:TSRange[]):TSRange[] {
    const all:TSRange[] = [] ;
    let i = 0, j = 0 ;
    while (i < a.length || j < b.length) {
        if (j >= b.length || (i < a.length && a[i].location <= b[j].location)) { all.push(a[i++]) ; }
        else { all.push(b[j++]) ; }
    }
    return _sortedRangesMerge(all) ;
}

// a and b are sorted lists of disjoint and not touching ranges. Returns the parts of the ranges of a
// which are in no range of b, as new TSRange instances
function _sortedRangesDifference(a:TSRange[], b:TSRange[]):TSRange[] {
    const ret:TSRange[] = [] ;
    let j = 0 ;
    for (const r of a) {
        let current = r.location ;
        const end = r.maxRange ;
        while (j < b.length && b[j].maxRange <= current) { j++ ; }  // the ranges of b before r
        let k = j ;
        while (k < b.length && b[k].location < end) {
            if (b[k].location > current) { ret.push(new TSRange(current, b[k].location - current)) ; }
            current = Math.max(current, b[k].maxRange) ;
            if (current >= end) { break ; } // b[k] may also cut the next ranges of a
            k++ ;
        }
        if (current < end) { ret.push(new TSRange(current, end - current)) ; }
        j = k ;
    }
    return ret ;
}

// a and b are sorted lists of disjoint and not touching ranges. Returns true if each range of b is
// contained in a range of a
function _sortedRangesContain(a:TSRange[], b:TSRange[]):boolean {
    let i = 0 ;
    for (const r of b) {
        while (i < a.length && a[i].maxRange < r.maxRange) { i++ ; } // the first range of a which may contain r
        if (i >= a.length || a[i].location > r.location) { return false ; }
    }
    return true ;
}

// a and b are sorted lists of disjoint and not touching ranges.
// returns the sorted list of the non empty intersections of a range of a with a range of b
function _sortedRangesIntersection(a:TSRange[], b:TSRange[]):TSRange[] {
    const ret:TSRange[] = [] ;
    let i = 0, j = 0 ;
    while (i < a.length && j < b.length) {
        const inter = a[i].intersectionRange(b[j]) ;
        if (inter.length > 0) { ret.push(inter) ; }
        // the range ending first cannot intersect any further range of the other list
        if (a[i].maxRange < b[j].maxRange) { i++ ; } else { j++ ; }
    }
    return ret ;
}

function _rangeFromElement(e:trrs, v:trrsa):TSRange {
    let r:Nullable<TSRange> = undefined ;
    if (e instanceof TSRange) { r = e as TSRange ; }
    else if (typeof e === 'number') {   // a number n is the index n
        if (!$isint(e)) { TSError.throw('TSRangeSet.constructor(): invalid index parameter', { parameter:v}) ; }
        r = new TSRange(e, 1) ;
    }
    else if ($isarray(e)) { r = TSRange.fromArray(e as Array<number>) ; }
    else if ($comformsToInterval(e) && (e as Interval).hasSignificantRange) { r = (e as Interval).range ; }
    if (!$ok(r)) { TSError.throw('TSRangeSet.constructor(): invalid array parameter', { parameter:v}) ; }
    if (!r!.hasSignificantRange) { TSError.throw('TSRangeSet.constructor(): invalid range parameter', { parameter:v}) ; }
    return r! ;
}
