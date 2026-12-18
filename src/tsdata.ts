import { __tsdataBytes, Ascending, Bytes, Comparison, Descending, Nullable, Same, TSDataLike, TSEndianness, uint, uint16, uint32, uint8, UINT8_MAX } from "./types" ;

// core imports
import { $lse, $tounsigned } from "./numbercore";
import { $capacityForCount, $isarray, $isnumber, $isunsigned, $ok } from "./core";
import { __hex2, __isNewLine, __isStrictWhiteSpace, __isWhiteSpace } from "./string_tables";
import { $bufferFromArrayBuffer, __bufferFromBytes, __bytesView, __checkedByte, __decodeBase64OrNull, __uint8ArrayFromBytes } from "./bytescore";
import { TSError } from "./tserrors";

// other foundation imports
import { $crc16, $crc32, $hash, TSHashOptions, $slowhash, HashMethod } from "./crypto";
import { $arrayBufferFromBytes, $dataAspect, $uint8ArrayFromBytes, $encodeBase64, $arrayFromBytes, $dataXOR, $encodeBytesToHexa, $encodeBase64URL, $bufferFromHexaString, __uint8ArrayFromStringOrDataLike } from "./data";
import type { $fullWriteBuffer, $readBuffer, $writeBuffer, TSWriteBufferOptions } from "./fs";
import { $charset, EncodingOrCharset, TSCharset } from "./tscharset";
import { TSClone, TSLeafInspect, TSObject } from "./tsobject";

/**
 * TSData is a mutable buffer-like class. You cannot directly access the contained bytes in a TSData.
 * If you need to have a direct access to the binary content of a TSData you can do it by using 
 * the internalStorage or mutableBuffer instance vars
 */

 const customInspectSymbol = Symbol.for('nodejs.util.inspect.custom') ;

// The file functions of fs.ts, registered by fs.ts when it is loaded: tsdata.ts does not import fs.ts at
// runtime (fs.ts imports tsdata.ts), so that TSData stays out of the fs <-> tsdata import cycle
interface TSDataFileFunctions {
    readBuffer:typeof $readBuffer ;
    writeBuffer:typeof $writeBuffer ;
    fullWriteBuffer:typeof $fullWriteBuffer ;
}
let __tsdataFileFunctions:TSDataFileFunctions | undefined = undefined ;

/** @internal — called once by fs.ts with its file functions (see TSData.fromFile(), writeToFile() and fullWriteToFile()) */
export function __registerTSDataFileFunctions(f:TSDataFileFunctions):void { __tsdataFileFunctions = f ; }

function _fileFunctions(fn:string):TSDataFileFunctions {
    if (__tsdataFileFunctions === undefined) { TSError.throw(`${fn}(): the fs module is not loaded`) ; }
    return __tsdataFileFunctions ;
}

export interface TSDataOptions {
    dontCopySourceBuffer?:boolean | null;
    fillWithZeros?:boolean | null;
    allocMethod?:((n:number) => Buffer) | null ;
} ;

export class TSData implements Iterable<number>, TSObject, TSLeafInspect, TSClone<TSData> {
    protected _len:number ;
    protected _buf:Buffer ;
    private readonly _allocFn:(n:number) => Buffer ;
    private _dataView:DataView|undefined = undefined ;

    // cached mutableBuffer view (see the getter). It is a live view onto `_buf`,
    // so in-place byte changes are reflected for free ; it only becomes stale
    // when the significant length or the backing buffer identity changes, which
    // is exactly what `_mbLen` / `_mbBuf` fingerprint. No mutating method needs
    // to know about this cache.
    private _mbView:Buffer|undefined = undefined ;
    private _mbLen:number = -1 ;
    private _mbBuf:Buffer|undefined = undefined ;

    // ============================ TSDATA creation =============================================
    constructor (source?:Nullable<number|TSDataLike>, opts:TSDataOptions={}) 
    {
        this._allocFn = _allocFunction(opts) ;

        if (!$ok(source)) { source = 0 ; }
        
        if (source instanceof TSData) {
            this._len = source._len ;
            this._buf = this._allocFn(source.capacity) ;
            if (this._len > 0)  { source._buf.copy(this._buf, 0, 0, this._len) ; }
        }
        else if (source instanceof Buffer) {
            // no copy here
            this._len = source.length ;
            if (opts.dontCopySourceBuffer) { this._buf = source as Buffer ; }
            else {
                this._buf = this._allocFn($capacityForCount(this._len as uint)) ;
                (source as Buffer).copy(this._buf) ;
            }
        }
        else if (source instanceof ArrayBuffer) {
            this._len = source.byteLength ;
            if (opts.dontCopySourceBuffer) { this._buf = $bufferFromArrayBuffer(source) ; }
            else {
                this._buf = this._allocFn($capacityForCount(this._len as uint)) ;
                $bufferFromArrayBuffer(source).copy(this._buf) ;
            }
        }
        else if ($isarray(source) || source instanceof Uint8Array) {
            const slen = (source as Bytes).length ;
            this._len = 0 ;
            this._buf = this._allocFn($capacityForCount(slen)) ;
            this._splice('TSData.constructor()', 0, 0, source as Bytes, 0, slen) ;
        }
        else if ($isnumber(source)) {
            const capacity = $capacityForCount(source) 
            this._len = 0 ;
            this._buf = this._allocFn(capacity) ;
        }
        else {
            TSError.throw('TSData.constructor() : Bad parameters', { arguments:Array.from(arguments)}) ;
        }
    }

    public static fromFile(src:Nullable<string>):TSData|null {
        TSError.assertNotInBrowser('TSData.fromFile') ;
        const b = _fileFunctions('TSData.fromFile').readBuffer(src) ;
        return $ok(b) ? new TSData(b, { dontCopySourceBuffer:true }) : null ;
    }

    public static fromString(source:Nullable<string>, encoding?:Nullable<EncodingOrCharset>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):TSData {
        const [, start, end,] = $lse(source, sourceStart, sourceEnd) ;
        return start < end ? $charset(encoding, TSCharset.binaryCharset()).dataFromString(source!, start, end) : new TSData() ;
    }

    public static fromHexaString(source:Nullable<string>):TSData|null {
        const buffer = $bufferFromHexaString(source) ;
        return $ok(buffer) ? new TSData(buffer, { dontCopySourceBuffer:true }) : null ;
    }

    public static fromBase64String(source:Nullable<string>):TSData|null {
        const buffer = $ok(source) ? __decodeBase64OrNull(source!) : null ; // null for an invalid text
        return $ok(buffer) ? new TSData(buffer, { dontCopySourceBuffer:true }) : null ;
    }

    public static fromBase64URLString(source:Nullable<string>):TSData|null {
        const buffer = $ok(source) ? __decodeBase64OrNull(source!) : null ; // null for an invalid text
        return $ok(buffer) ? new TSData(buffer, { dontCopySourceBuffer:true }) : null ;
    }


    // ============ TSLeafInspect conformance =============== 
    public leafInspect(): string { return '<'+$dataAspect(this.mutableBuffer, { name:this.constructor.name, prefix: '', suffix:'', separator:'', showLength:false, transformFn: (n) => __hex2(n) })+'>' }
    
    // @ts-ignore
    [customInspectSymbol](depth:number, inspectOptions:any, inspect:any) {
        return this.leafInspect()
    }

    // ============================ STANDARD JS ENUMERATION =============================================
    // a plain iterator is several times faster than a generator. As before, the bytes are read
    // when they are iterated (a change made during the iteration is seen)
    public [Symbol.iterator]():IterableIterator<number> {
        let i = 0 ;
        const iterator:IterableIterator<number> = {
            next: ():IteratorResult<number> => i < this._len ? { value:this._buf[i++], done:false } : { value:undefined, done:true },
            [Symbol.iterator]() { return iterator ; }
        } ;
        return iterator ;
    }

    // ============================ POTENTIALLY MUTABLE OPERATIONS =============================================

    public splice(targetStart:number, deleteCount:number, source?:Nullable<TSDataLike>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>, paddingByte?:Nullable<number>):this {
        return this._splice('TSData.splice()', targetStart, deleteCount, source, sourceStart, sourceEnd, paddingByte) ;
    }
    
    public appendByte(source:uint8):this {
        this._willGrow(1) ;
        this._buf[this._len++] = source & 0xff ;
        return this ;
    }

    public appendBytes(source:Nullable<Bytes>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):this {
        if (_isWholeAppend(source, sourceStart, sourceEnd) && source.buffer !== this._buf.buffer) { return this._appendWholeBytes(source) ; }
        return $ok(source) ? this._splice('TSData.appendBytes()', this._len, 0, source, sourceStart, sourceEnd) : this ;
    }

    public appendData(source:Nullable<TSDataLike>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):this {
        if (_isWholeAppend(source, sourceStart, sourceEnd) && source.buffer !== this._buf.buffer) { return this._appendWholeBytes(source) ; }
        return $ok(source) ? this._splice('TSData.appendData()', this._len, 0, source, sourceStart, sourceEnd) : this ;
    }

    public appendString(source:Nullable<string>, encoding?:Nullable<EncodingOrCharset>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):this {
        const [,start,end,] = $lse(source, sourceStart, sourceEnd) ;
        if (start < end) {
            const b = $charset(encoding, TSCharset.binaryCharset()).stringToBytes(source!, start, end) ;
            this.appendBytes(b) ;
        }
        return this ;
    }
    
    public appendASCII(source:Nullable<string>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):this {
        const [, start, end, len] = $lse(source, sourceStart, sourceEnd) ;
        if (start < end) {
            this._willGrow(len) ;
            // the latin1 encoding writes the low byte of each UTF-16 code unit, like charCodeAt(i) & 0xff
            this._len += this._buf.write(source!.substring(start, end), this._len, len, 'latin1') ;
        }
        return this ;
    }

    public replaceBytes(source:Nullable<Bytes>, targetStart?:Nullable<number>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):this {
        const [, start, end, len] = $lse(source, sourceStart, sourceEnd) ;
        return this._splice('TSData.replaceBytes()', $tounsigned(targetStart), len, source, start, end) ;
    }

    public replaceData(source:Nullable<TSDataLike>, targetStart?:Nullable<number>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):this {
        const [, start, end, len] = $lse(source, sourceStart, sourceEnd) ;
        return this._splice('TSData.replaceData()', $tounsigned(targetStart), len, source, start, end) ; // we remove 
    }

    public replaceString(source:Nullable<string>, targetStart?:Nullable<number>, encoding?:Nullable<EncodingOrCharset>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):this {
        const datasource = $ok(source) ? $charset(encoding, TSCharset.binaryCharset()).bufferFromString(source!, sourceStart, sourceEnd) : null ;
        const [, start, end, len] = $lse(datasource) ;
        return this._splice('TSData.replaceString()', $tounsigned(targetStart), len, datasource, start, end) ; 
    }

    public getInt8(byteOffset:number = 0):number { return this._checkedDataView(byteOffset, 1).getInt8(byteOffset) ; }
    public getUint8(byteOffset:number = 0):number { return this._checkedDataView(byteOffset, 1).getUint8(byteOffset) ; }
    public getInt16(byteOffset:number = 0, littleEndian?:Nullable<boolean>):number { return this._checkedDataView(byteOffset, 2).getInt16(byteOffset, !!littleEndian) ; }
    public getUint16(byteOffset:number = 0, littleEndian?:Nullable<boolean>):number { return this._checkedDataView(byteOffset, 2).getUint16(byteOffset, !!littleEndian) ; }
    public getInt32(byteOffset:number = 0, littleEndian?:Nullable<boolean>):number { return this._checkedDataView(byteOffset, 4).getInt32(byteOffset, !!littleEndian) ; }
    public getUint32(byteOffset:number = 0, littleEndian?:Nullable<boolean>):number { return this._checkedDataView(byteOffset, 4).getUint32(byteOffset, !!littleEndian) ; }
    public getFloat32(byteOffset:number = 0, littleEndian?:Nullable<boolean>):number { return this._checkedDataView(byteOffset, 4).getFloat32(byteOffset, !!littleEndian) ; }
    public getFloat64(byteOffset:number = 0, littleEndian?:Nullable<boolean>):number { return this._checkedDataView(byteOffset, 8).getFloat64(byteOffset, !!littleEndian) ; }
    public getBigInt64(byteOffset:number = 0, littleEndian?:Nullable<boolean>):bigint { return this._checkedDataView(byteOffset, 8).getBigInt64(byteOffset, !!littleEndian) ; }
    public getBigUint64(byteOffset:number = 0, littleEndian?:Nullable<boolean>):bigint { return this._checkedDataView(byteOffset, 8).getBigUint64(byteOffset, !!littleEndian) ; }

    public setInt8(byteOffset:number, value:number) {
        byteOffset = this._mayGrowAtOffset(byteOffset, 1) ; 
        this._internalDataView.setInt8(byteOffset, value) ; 
    }
    public setUint8(byteOffset:number, value:number) {
        byteOffset = this._mayGrowAtOffset(byteOffset, 1) ; 
        this._internalDataView.setUint8(byteOffset, value) ; 
    }
    public setInt16(byteOffset:number, value:number, littleEndian?:Nullable<boolean>) {
        byteOffset = this._mayGrowAtOffset(byteOffset, 2) ; 
        this._internalDataView.setInt16(byteOffset, value, !!littleEndian) ; 
    }    
    public setUint16(byteOffset:number, value:number, littleEndian?:Nullable<boolean>)  {
        byteOffset = this._mayGrowAtOffset(byteOffset, 2) ; 
        this._internalDataView.setUint16(byteOffset, value, !!littleEndian) ; 
    }
    public setInt32(byteOffset:number, value:number, littleEndian?:Nullable<boolean>) {
        byteOffset = this._mayGrowAtOffset(byteOffset, 4) ; 
        this._internalDataView.setInt32(byteOffset, value, !!littleEndian) ; 
    }
    public setUint32(byteOffset:number, value:number, littleEndian?:Nullable<boolean>) {
        byteOffset = this._mayGrowAtOffset(byteOffset, 4) ; 
        this._internalDataView.setUint32(byteOffset, value, !!littleEndian) ; 
    }
    public setFloat32(byteOffset:number, value:number, littleEndian?:Nullable<boolean>) {
        byteOffset = this._mayGrowAtOffset(byteOffset, 4) ; 
        this._internalDataView.setFloat32(byteOffset, value, !!littleEndian) ; 
    }
    public setFloat64(byteOffset:number, value:number, littleEndian?:Nullable<boolean>) {
        byteOffset = this._mayGrowAtOffset(byteOffset, 8) ; 
        this._internalDataView.setFloat64(byteOffset, value, !!littleEndian) ; 
    }
    public setBigInt64(byteOffset:number, value:bigint, littleEndian?:Nullable<boolean>) {
        byteOffset = this._mayGrowAtOffset(byteOffset, 8) ; 
        this._internalDataView.setBigInt64(byteOffset, value, !!littleEndian) ; 
    }
    public setBigUint64(byteOffset:number, value:bigint, littleEndian?:Nullable<boolean>) {
        byteOffset = this._mayGrowAtOffset(byteOffset, 8) ; 
        this._internalDataView.setBigUint64(byteOffset, value, !!littleEndian) ; 
    }


    public removeTraillingNewLines():this
    { while (this._len > 0 && __isNewLine(this._buf[this._len-1])) { this._len -- ; } ; return this ;}

    public removeTraillingSpaces():this
    { while (this._len > 0 && __isWhiteSpace(this._buf[this._len-1])) { this._len -- ; } ; return this ;}

    public removeTraillingStrictSpaces():this
    { while (this._len > 0 && __isStrictWhiteSpace(this._buf[this._len-1])) { this._len -- ; } ; return this ;}

    public removeTraillingZeros():this
    { while (this._len > 0 && this._buf[this._len-1] === 0) { this._len -- ; } ; return this ;}

    public truncateBy(n:number):this {
        if (!$isunsigned(n)) { TSError.throw(`TSData.truncateBy(${n}) is not valid.`, { data:this, truncateBy:n}) ; }
        this.length = n >= this._len ? 0 : this._len - n ;
        return this ;
    }

    public get mutableBuffer():Buffer {
        if (this._mbView === undefined || this._mbLen !== this._len || this._mbBuf !== this._buf) {
            this._mbView = this._len === this._buf.length ? this._buf : this._buf.subarray(0, this._len) ;
            this._mbLen = this._len ;
            this._mbBuf = this._buf ;
        }
        return this._mbView ;
    }
    public get internalStorage():[Buffer, number] { return [this._buf, this._len] ; } // use that to your own risk

    /** @internal — its logical bytes (a view, no copy), for the byte functions of compare.ts (see __bytesView()) */
    public [__tsdataBytes]():Buffer { return this.mutableBuffer ; }
    
    public set length(n:number) {
        if (!$isunsigned(n)) { TSError.throw(`TSData.length = ${n} is not valid.`, { data:this, length:n}) ; }
        if (n > this._len) { 
            this._willGrow(n-this._len) ; 
            // always zeroed: even with Buffer.alloc, the bytes after a truncation are not
            // (and the length used to stay unchanged with the fillWithZeros option)
            this._buf.fill(0, this._len, n) ;
            this._len = n ;
        }
        else { this._len = n ; }
    }

    // ============================ IMMUTABLE OPERATIONS =============================================

    public get capacity():number { return this._buf.length ; }    
    public get length():number   { return this._len ; }
    public get byteLength():number { return this._len ; }

    public clone():TSData { return new TSData(this, { allocMethod:this._allocFn }) ; }

    public get buffer():Buffer {
        const ret = Buffer.allocUnsafe(this._len) ;
        if (this._len) { this._buf.copy(ret, 0, 0, this._len) ; }
        return ret ;
    }

    public entries(): IterableIterator<[number, number]> { return this.mutableBuffer.entries() ; }
    public keys():    IterableIterator<number>           { return this.mutableBuffer.keys() ; }
    public values():  IterableIterator<number>           { return this.mutableBuffer.values() ; }

    // a searched plain array holding a non byte element throws a TSError (even if the data is empty),
    // like every method taking bytes
    public includes(value:Nullable<TSDataLike | number | string>, encoding?:Nullable<EncodingOrCharset>): boolean // NOSONAR: union used only here, no alias needed
    {
        const data = this._searched('TSData.includes()', value, encoding) ;
        return $ok(data) && this._index(data!, 0 as uint) !== -1 ; 
    }

    public startsWith(value:Nullable<TSData | number | string>, encoding?:Nullable<EncodingOrCharset>):boolean 
    { 
        const data = this._searched('TSData.startsWith()', value, encoding) ;
        return $ok(data) && this._matchesAt(data!, 0) ;
    }

    public endsWith(value:Nullable<TSDataLike | number | string>, encoding?:Nullable<EncodingOrCharset>):boolean {
        const data = this._searched('TSData.endsWith()', value, encoding) ;
        return $ok(data) && this._matchesAt(data!, this._len - _searchedLength(data)) ;
    }

    public indexOf(value:Nullable<TSDataLike | number | string>, byteOffset?:Nullable<number>, encoding?:Nullable<EncodingOrCharset>): number {
        const data = this._searched('TSData.indexOf()', value, encoding) ;
        return $ok(data) ? this._index(data!, $tounsigned(byteOffset)) : -1 ;
    }
    
    public lastIndexOf(value:Nullable<TSDataLike | number | Uint8Array>, byteOffset?:Nullable<number>, encoding?:Nullable<EncodingOrCharset>): number {
        const data = this._searched('TSData.lastIndexOf()', value, encoding) ;
        return $ok(data) ? this._rindex(data!, $tounsigned(byteOffset, (this._len - 1) as uint)) : -1 ;
    }

    // with slice, you get a new TSData which holds a copy of the sliced data
    // TSData does not implements subarray() because of its mutable nature...
    public slice(sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):TSData {
        const [, start, end, len] = $lse(this, sourceStart, sourceEnd) ;
        if (len) {
            const ret = new TSData(len, {allocMethod:this._allocFn}) ;
            ret._len = len ;
            if (len > 0) { this._buf.copy(ret._buf, 0, start, end) ; }
            return ret ;
        }
        return new TSData(0) ;
    }

    public uint8ArraySlice(sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>):Uint8Array {
        const [, start, end, len] = $lse(this, sourceStart, sourceEnd) ;
        const ret = new Uint8Array(len)
        if (len) { ret.set(this._buf.subarray(start, end)) ; } // not copy(): the browsers Buffer refuses an Uint8Array target
        return ret ;
    } 
    
    public copy(targetBuffer: Buffer|Uint8Array|TSData, targetStart?:Nullable<number>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>): number {
        const [, start, end, len] = $lse(this, sourceStart, sourceEnd) ;
        if (len) {
            targetStart = $tounsigned(targetStart) ;
            if (targetBuffer instanceof Buffer) { return this._buf.copy(targetBuffer, targetStart, start, end) ; }
            if (targetBuffer instanceof Uint8Array) { return _copyToUint8Array(this._buf, targetBuffer, targetStart, start, end) ; }
            targetBuffer.replaceBytes(this._buf, targetStart, start, end) ;
            return len ;
        }
        return 0 ;
    }
    
    public writeToFile(path:string, opts?:TSWriteBufferOptions):boolean { 
        TSError.assertNotInBrowser('TSData.writeToFile') ;
        return _fileFunctions('TSData.writeToFile').writeBuffer(path, this, opts) ; 
    }

    // second part of the return tupple may contains the path of the precedent version of the data
    public fullWriteToFile(path:string, opts:TSWriteBufferOptions):[boolean, string|null] { 
        TSError.assertNotInBrowser('TSData.fullWriteToFile') ;
        return _fileFunctions('TSData.fullWriteToFile').fullWriteBuffer(path, this, opts) ; 
    }

    public equals(otherBuffer: Uint8Array): boolean { return this._isEqualTo('TSData.equals()', otherBuffer) ; }

    public readInt8(offset:number = 0): number         { return this.getInt8(offset) ; }
    public readUInt8(offset:number = 0): number        { return this.getUint8(offset) ; }
    public readInt16LE(offset:number = 0): number      { return this.getInt16(offset, TSEndianness.LE) ; }
    public readInt16BE(offset:number = 0): number      { return this.getInt16(offset, TSEndianness.BE) ; }
    public readUInt16LE(offset:number = 0): number     { return this.getUint16(offset, TSEndianness.LE) ; }
    public readUInt16BE(offset:number = 0): number     { return this.getUint16(offset, TSEndianness.BE) ; }
    public readInt32LE(offset:number = 0): number      { return this.getInt32(offset, TSEndianness.LE) ; }
    public readInt32BE(offset:number = 0): number      { return this.getInt32(offset, TSEndianness.BE) ; }
    public readUInt32LE(offset:number = 0): number     { return this.getUint32(offset, TSEndianness.LE) ; }
    public readUInt32BE(offset:number = 0): number     { return this.getUint32(offset, TSEndianness.BE) ; }
    public readBigInt64LE(offset:number = 0): bigint   { return this.getBigInt64(offset, TSEndianness.LE) ; }
    public readBigInt64BE(offset:number = 0): bigint   { return this.getBigInt64(offset, TSEndianness.BE) ; }
    public readBigUInt64LE(offset:number = 0): bigint  { return this.getBigUint64(offset, TSEndianness.LE) ; }
    public readBigUInt64BE(offset:number = 0): bigint  { return this.getBigUint64(offset, TSEndianness.BE) ; }
    public readFloatLE(offset:number = 0): number      { return this.getFloat32(offset, TSEndianness.LE) ; }
    public readFloatBE(offset:number = 0): number      { return this.getFloat32(offset, TSEndianness.BE) ; }
    public readDoubleLE(offset:number = 0): number     { return this.getFloat64(offset, TSEndianness.LE) ; }
    public readDoubleBE(offset:number = 0): number     { return this.getFloat64(offset, TSEndianness.BE) ; }

    public writeInt8(value: number, offset:number = 0):this        { this.setInt8(offset, value) ; return this ; }
    public writeUInt8(value: number, offset:number = 0):this       { this.setUint8(offset, value) ; return this ; }
    public writeInt16LE(value: number, offset:number = 0):this     { this.setInt16(offset, value, TSEndianness.LE) ; return this ; }
    public writeInt16BE(value: number, offset:number = 0):this     { this.setInt16(offset, value, TSEndianness.BE) ; return this ; }
    public writeUInt16LE(value: number, offset:number = 0):this    { this.setUint16(offset, value, TSEndianness.LE) ; return this ; } 
    public writeUInt16BE(value: number, offset:number = 0):this    { this.setUint16(offset, value, TSEndianness.BE) ; return this ; }   
    public writeInt32LE(value: number, offset:number = 0):this     { this.setInt32(offset, value, TSEndianness.LE) ; return this ; }
    public writeInt32BE(value: number, offset:number = 0):this     { this.setInt32(offset, value, TSEndianness.BE) ; return this ; }
    public writeUInt32LE(value: number, offset:number = 0):this    { this.setUint32(offset, value, TSEndianness.LE) ; return this ; }   
    public writeUInt32BE(value: number, offset:number = 0):this    { this.setUint32(offset, value, TSEndianness.BE) ; return this ; }   
    public writeBigInt64LE(value:bigint, offset:number = 0):this   { this.setBigInt64(offset, value, TSEndianness.LE) ; return this ; }
    public writeBigInt64BE(value:bigint, offset:number = 0):this   { this.setBigInt64(offset, value, TSEndianness.BE) ; return this ; }
    public writeBigUInt64LE(value:bigint, offset:number = 0):this  { this.setBigUint64(offset, value, TSEndianness.LE) ; return this ; }
    public writeBigUInt64BE(value:bigint, offset:number = 0):this  { this.setBigUint64(offset, value, TSEndianness.BE) ; return this ; }
    public writeFloatLE(value: number, offset:number = 0):this     { this.setFloat32(offset, value, TSEndianness.LE) ; return this ; }
    public writeFloatBE(value: number, offset:number = 0):this     { this.setFloat32(offset, value, TSEndianness.BE) ; return this ; }
    public writeDoubleLE(value: number, offset:number = 0):this    { this.setFloat64(offset, value, TSEndianness.LE) ; return this ; }
    public writeDoubleBE(value: number, offset:number = 0):this    { this.setFloat64(offset, value, TSEndianness.BE) ; return this ; }

    public appendInt8(value: number):this        { this.setInt8(this._len, value) ; return this ; }
    public appendUInt8(value: number):this       { this.setUint8(this._len, value) ; return this ; }
    public appendInt16LE(value: number):this     { this.setInt16(this._len, value, TSEndianness.LE) ; return this ; }
    public appendInt16BE(value: number):this     { this.setInt16(this._len, value, TSEndianness.BE) ; return this ; }
    public appendUInt16LE(value: number):this    { this.setUint16(this._len, value, TSEndianness.LE) ; return this ; } 
    public appendUInt16BE(value: number):this    { this.setUint16(this._len, value, TSEndianness.BE) ; return this ; }   
    public appendInt32LE(value: number):this     { this.setInt32(this._len, value, TSEndianness.LE) ; return this ; }
    public appendInt32BE(value: number):this     { this.setInt32(this._len, value, TSEndianness.BE) ; return this ; }
    public appendUInt32LE(value: number):this    { this.setUint32(this._len, value, TSEndianness.LE) ; return this ; }   
    public appendUInt32BE(value: number):this    { this.setUint32(this._len, value, TSEndianness.BE) ; return this ; }   
    public appendBigInt64LE(value:bigint):this   { this.setBigInt64(this._len, value, TSEndianness.LE) ; return this ; }
    public appendBigInt64BE(value:bigint):this   { this.setBigInt64(this._len, value, TSEndianness.BE) ; return this ; }
    public appendBigUInt64LE(value:bigint):this  { this.setBigUint64(this._len, value, TSEndianness.LE) ; return this ; }
    public appendBigUInt64BE(value:bigint):this  { this.setBigUint64(this._len, value, TSEndianness.BE) ; return this ; }
    public appendFloatLE(value: number):this     { this.setFloat32(this._len, value, TSEndianness.LE) ; return this ; }
    public appendFloatBE(value: number):this     { this.setFloat32(this._len, value, TSEndianness.BE) ; return this ; }
    public appendDoubleLE(value: number):this    { this.setFloat64(this._len, value, TSEndianness.LE) ; return this ; }
    public appendDoubleBE(value: number):this    { this.setFloat64(this._len, value, TSEndianness.BE) ; return this ; }

    public base64String():string { return $encodeBase64(this.mutableBuffer) ; }
    public base64URL():string { return $encodeBase64URL(this.mutableBuffer) ; }
    public toBase64(): string { return this.base64String() ; }
    public toBase64URL(): string { return this.base64URL() ; }

    public crc16():uint16 { return $crc16(this) ; }
    public crc32():uint32 { return $crc32(this) ; }

    public XOR(other:TSDataLike):Buffer { return $dataXOR(this, other) ; }
    
    public hash(method?: Nullable<HashMethod>):string|null { return $hash(this, method) ; }
    public slowhash(options?: TSHashOptions):string|Uint8Array { return $slowhash(this, options) ; }

    public [Symbol.toPrimitive](hint: "number" | "string" | "default") {
        return hint === 'number' ? Number.NaN : TSCharset.binaryCharset().stringFromData(this) ;
    }

    // ============ TSObject conformance =============== 
    public toString(encoding?: Nullable<EncodingOrCharset>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>): string 
    { return $charset(encoding, TSCharset.binaryCharset())!.stringFromData(this, sourceStart, sourceEnd) ; }
    
    public hexaString(toLowerCase?:Nullable<boolean>):string { return $encodeBytesToHexa(this.mutableBuffer, toLowerCase) ; }
    public toHexa(toLowerCase?:Nullable<boolean>): string { return this.hexaString(toLowerCase) ; }

	public toJSON(): any { return this.mutableBuffer.toJSON() ; }

    public toBytes(sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>): Bytes
    { return this.toBuffer(sourceStart, sourceEnd) ; }
    
    public toArray(sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>): number[] { 
        const [, start, end] = $lse(this, sourceStart, sourceEnd) ;
        return $arrayFromBytes(this._buf, { start:start, end:end, forceCopy:true } ) ; 
    }
    
    public toArrayBuffer(sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>): ArrayBuffer { 
        const [, start, end] = $lse(this, sourceStart, sourceEnd) ;
        return $arrayBufferFromBytes(this._buf, {start:start, end:end, forceCopy:true }) ; 
    }

    public toUint8Array(sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>): Uint8Array { 
        const [, start, end] = $lse(this, sourceStart, sourceEnd) ;
        return $uint8ArrayFromBytes(this._buf, { start:start, end:end, forceCopy:true } ) ; 
    }

    public toBuffer(sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>): Buffer {
        const [, start, end, len] = $lse(this, sourceStart, sourceEnd) ;
        const ret = Buffer.allocUnsafe(len) ;
        if (len > 0) { this._buf.copy(ret, 0, start, end) ; }
        return ret ;
    }

    // a plain array holding a non byte element throws a TSError, like every method taking bytes.
    // A byte container (an Uint8Array, an ArrayBuffer, a SharedArrayBuffer, an Uint8ClampedArray or a DataView)
    // is compared by its bytes, without copy. Anything else is not comparable (undefined) and not equal (false)
    public compare(other:any) : Comparison { return this._compareTo('TSData.compare()', other) ; }

    public compareToData(other:Nullable<TSDataLike|Uint8ClampedArray|DataView|SharedArrayBuffer>) : Comparison
    { return $ok(other) ? this._compareTo('TSData.compareToData()', other) : undefined ; }

    public isEqual(other:any) : boolean { return this._isEqualTo('TSData.isEqual()', other) ; }

    public isEqualToData(other:Nullable<TSDataLike|Uint8ClampedArray|DataView|SharedArrayBuffer>) : boolean
    { return $ok(other) && this._isEqualTo('TSData.isEqualToData()', other) ; }

    // ============ private methods =============== 
    private _compareTo(fn:string, other:any) : Comparison {
        if (this === other) { return Same ; }
        else if (other instanceof TSData) { return Buffer.compare(this.mutableBuffer, other.mutableBuffer) as Comparison ; }
        else if (other instanceof Uint8Array) { return Buffer.compare(this.mutableBuffer, other) as Comparison ; }
        // a plain array is not converted: its elements would be truncated (256 compared as 0)
        else if ($isarray(other)) { return _compareToArray(fn, this.mutableBuffer, other) ; }
        // an ArrayBuffer, a SharedArrayBuffer, an Uint8ClampedArray or a DataView: two views, no copy
        const view = __bytesView(other) ;
        return view === undefined ? undefined : Buffer.compare(this.mutableBuffer, view) as Comparison ;
    }

    private _isEqualTo(fn:string, other:any) : boolean {
        if (this === other) { return true ; }
        if (other instanceof TSData) { 
            if (other._len !== this._len) { return false ; } 
            return Buffer.compare(this.mutableBuffer, other.mutableBuffer) === 0 ;
        }
        else if (other instanceof Uint8Array /* includes Buffer */) {
            if (other.length !== this._len) { return false ; } 
            return Buffer.compare(this.mutableBuffer, other) === 0 ;
        }
        else if ($isarray(other)) { return _isEqualToArray(fn, this.mutableBuffer, other) ; }
        // an ArrayBuffer, a SharedArrayBuffer, an Uint8ClampedArray or a DataView: the length first, then two views (no copy)
        const view = __bytesView(other) ;
        return view?.length === this._len && Buffer.compare(this.mutableBuffer, view) === 0 ;
    }

    // the searched value, or null if it cannot be found (nothing searched, an empty data, an invalid number).
    // A plain array is checked first: a non byte element throws a TSError, even if the data is empty
    private _searched(fn:string, value:Nullable<TSDataLike | number | string>, encoding?:Nullable<EncodingOrCharset>):Uint8Array|number|null {
        if ($isarray(value)) {
            const bytes = __uint8ArrayFromBytes(fn, value) ;
            return this._len ? bytes : null ;
        }
        if ($ok(value) && this._len) {
            if (typeof value === 'number') { return $isunsigned(value) ? value : null ; }
            return __uint8ArrayFromStringOrDataLike(fn, value, encoding) ;
        }
        return null ;
    }

    private _splice(fn:string, targetStart:number, deleteCount:number, source?:Nullable<TSDataLike>, sourceStart?:Nullable<number>, sourceEnd?:Nullable<number>, paddingByte?:Nullable<number>):this {
        if ($isarray(source)) {
            // a plain array is checked (and copied) before any change: a non byte element
            // throws a TSError and leaves the data unchanged
            const [, s, e] = $lse(source, sourceStart, sourceEnd) ;
            source = __bufferFromBytes(fn, source, { start:s, end:e }) ;
            sourceStart = 0 ; sourceEnd = source.length ;
        }
        const view = $ok(source) ? __bytesView(source) : undefined ;
        if (view?.buffer === this._buf.buffer) {
            // the source shares our memory (this or a view on our ArrayBuffer): it would be
            // modified while being read, so the bytes to insert are copied first
            const [, s, e] = $lse(view, sourceStart, sourceEnd) ;
            source = Buffer.from(view.subarray(s, e)) ;
            sourceStart = 0 ; sourceEnd = source.length ;
        }
        const [, start, end, len] = $lse(source, sourceStart, sourceEnd) ;
        const padding = Math.min($tounsigned(paddingByte), UINT8_MAX) ;
        targetStart = $tounsigned(targetStart) ;
        deleteCount = $tounsigned(deleteCount) ;

        if (targetStart + deleteCount >= this._len) {
            // here delete count is unsignificant because if we delete something, 
            // it's all the end of the buffer, so, all we have to do 
            // is to add the content of our source at the insertion point
            if (targetStart + len > this._len) { this._willGrow(targetStart + len - this._len) ; }
            if (this._len < targetStart) { this._buf.fill(padding, this._len, targetStart) ; } // fill intermediate part with padding character (0 if unspecified)
            this._insideCopy(source!, start, end, targetStart) ; 
            this._len = targetStart + len ;
        }
        else if (deleteCount >= len) {
            // here we replace a part of our data by another one and we may have to delete 
            // a part of our data after the copy 
            this._insideCopy(source!, start, end, targetStart) ;
            if (deleteCount > len) {
                this._buf.copy(this._buf, targetStart + len, targetStart + deleteCount, this._len) ; // overlapping copies are handled
                this._len -= deleteCount - len ; 
            }
        }
        else {
            // here deleteCount < len, so we will have to insert data
            const glen = len - deleteCount ; // always > 0 
            this._willGrow(glen) ;
            this._insideCopy(source!, start, start+deleteCount, targetStart) ;

            this._buf.copy(this._buf, targetStart + len, targetStart + deleteCount, this._len) ; // overlapping copies are handled
            this._insideCopy(source!, start+deleteCount, end, targetStart+deleteCount) ;
            this._len += glen ;
        }
        return this ;
    }
    

    private _index(value:number | Uint8Array, byteOffset:uint):number {
        if (!this._len) { return - 1 ;}
        const slen = _searchedLength(value) ;
        if (slen <= 0 || byteOffset + slen > this._len) { return -1 ; }
        return this.mutableBuffer.indexOf(_searchable(value!), byteOffset) ;
    }

    private _rindex(value:number | Uint8Array, byteOffset:uint):number {
        if (!this._len) { return - 1 ;}
        const slen = _searchedLength(value) ;
        if (byteOffset >= this._len) { byteOffset = (this._len - 1) as uint ;}
        if (slen <= 0) { return -1 ; }
        return this.mutableBuffer.lastIndexOf(_searchable(value!), byteOffset) ;
    }

    // true if value is found at position i (a byte or a non empty sequence of bytes)
    private _matchesAt(value:number | Uint8Array, i:number):boolean {
        if (typeof value === 'number') { return i >= 0 && i < this._len && value <= UINT8_MAX && this._buf[i] === value ; }
        const slen = value.length ;
        return slen > 0 && i >= 0 && i + slen <= this._len && this._buf.compare(value, 0, slen, i, i + slen) === 0 ;
    }

    // the fast path of appendBytes() and appendData() for their most frequent call: a whole Uint8Array (or
    // Buffer) which does not share our memory. Same result as _splice(), without its tuples and conversions,
    // and with a byte loop for the small sources (TypedArray.set() has a high fixed cost)
    private _appendWholeBytes(source:Uint8Array):this {
        const n = source.length ;
        if (n > 0) {
            this._willGrow(n) ;
            const buf = this._buf ;
            if (n <= 32) { for (let i = 0, o = this._len ; i < n ; i++, o++) { buf[o] = source[i] ; } }
            else { buf.set(source, this._len) ; }
            this._len += n ;
        }
        return this ;
    }

    private _insideCopy(source:TSDataLike, start:number, end:number, targetStart:number) {
        if (start < end) {
            if (source instanceof ArrayBuffer) { $bufferFromArrayBuffer(source).copy(this._buf, targetStart, start, end) ;}
            else if (source instanceof Buffer || source instanceof TSData) { source.copy(this._buf, targetStart, start, end) ; }
            // _splice() changed a plain array into a Buffer: only an Uint8Array can remain here
            else { this._buf.set((source as Uint8Array).subarray(start, end), targetStart) ; }
        }
    }

    protected get _internalDataView():DataView {
        if (!$ok(this._dataView)) {
            this._dataView = new DataView(this._buf.buffer, this._buf.byteOffset, this._buf.byteLength) ;
        }
        return this._dataView ;
    }

    // this method checks that a [byteOffset, byteOffset + size[ read stays
    // inside the significant part of the data (ie [0, this._len[) and throws
    // otherwise. It prevents reading uninitialized capacity bytes through
    // the internal DataView (whose own bounds are the buffer capacity).
    protected _checkedDataView(byteOffset:number, size:number):DataView {
        if (!$isunsigned(byteOffset) || byteOffset + size > this._len) {
            TSError.throw(`TSData.get(${byteOffset}) out of bound [0,${this._len}]`, { data:this, offset:byteOffset, size:size }) ;
        }
        return this._internalDataView ;
    }

    // this method prepare a new buffer with padded 0
    // if necessary and set the new length depending on
    // offset + n ;
    protected _mayGrowAtOffset(offset:number, n:number):number {
        if (!$isunsigned(offset)) {
            TSError.throw(`TSData.set(${offset}) is not a valid offset.`, { data:this, offset:offset, size:n }) ;
        }
        const endPos = offset + n ;
        if (endPos > this._len) { 
            this._willGrow(endPos-this._len) ; 
            if (this._len < offset) { this._buf.fill(0, this._len, offset) ; }
            this._len = endPos ;
        }
        return offset ;
    }

    protected _willGrow(n:number) {
        if (n > 0 && this._len + n > this.capacity) {
            const newCapacity = $capacityForCount((this._len + n) as uint) ;
            let newBuffer = this._allocFn(newCapacity) ;
            if (this._len > 0) { this._buf.copy(newBuffer, 0, 0, this._len) ; }
            this._buf = newBuffer ;
            this._dataView = undefined ; // needs to be recalculated
            this._mbView = this._mbBuf = undefined ; // drop the stale view onto the old buffer
        }
    }

}
// true for a whole Uint8Array (or Buffer) without start and end: see TSData._appendWholeBytes()
function _isWholeAppend(source:any, start:Nullable<number>, end:Nullable<number>):source is Uint8Array
{ return source instanceof Uint8Array && start === undefined && end === undefined ; }

export type TSDataConstructor = new (source?:Nullable<TSDataLike|number>, opts?:TSDataOptions) => TSData;

// the Buffer of the browsers (feross/buffer) refuses a target which is not a Buffer in copy() (Node accepts an
// Uint8Array): the bytes are set, as many as the target can hold, like Buffer.copy() does
function _copyToUint8Array(source:Buffer, target:Uint8Array, targetStart:number, start:number, end:number):number {
    const n = Math.min(end - start, target.length - targetStart) ;
    if (n <= 0) { return 0 ; }
    target.set(source.subarray(start, start + n), targetStart) ;
    return n ;
}

// the Buffer of the browsers (feross/buffer) only searches a number, a string or a Buffer (Node also accepts
// an Uint8Array): a searched Uint8Array is given as a Buffer view on its bytes (no copy)
function _searchable(value:number | Uint8Array):number | Buffer {
    if (typeof value === 'number' || value instanceof Buffer) { return value ; }
    return Buffer.from(value.buffer, value.byteOffset, value.length) ;
}

// element by element, without conversion. Every element is checked (whatever the lengths, even after
// the first difference): an element which is not a byte throws a TSError naming the function fn
function _isEqualToArray(fn:string, buf:Buffer, a:any[]):boolean {
    const n = buf.length, m = a.length ;
    let equal = n === m ;
    for (let i = 0 ; i < m ; i++) { if (__checkedByte(fn, a, i) !== buf[i]) { equal = false ; } }
    return equal ;
}

// the order of Buffer.compare() (at equal common part, the shortest is the smallest). Every element
// is checked (even after the first difference): an element which is not a byte throws a TSError
function _compareToArray(fn:string, buf:Buffer, a:any[]):Comparison {
    const n = buf.length, m = a.length ;
    let ret:Comparison = undefined ;
    for (let i = 0 ; i < m ; i++) {
        const v = __checkedByte(fn, a, i) ;
        if (ret === undefined && i < n && v !== buf[i]) { ret = buf[i] < v ? Ascending : Descending ; }
    }
    if (ret !== undefined) { return ret ; }
    if (n === m) { return Same ; }
    return n < m ? Ascending : Descending ;
}

function _searchedLength(value: Nullable<TSData | number | Uint8Array>):number {
    if ($isnumber(value)) {
        return $isunsigned(value, UINT8_MAX) ? 1 : -1 ; 
    }
    return $ok(value) ? (<TSData|Uint8Array>value).length : -1 ; 
}

function _allocFunction(opts:TSDataOptions):(n:number) => Buffer {
    if ($ok(opts.allocMethod)) { return opts.allocMethod! ; }
    return opts.fillWithZeros ? Buffer.alloc : Buffer.allocUnsafe ;
}
