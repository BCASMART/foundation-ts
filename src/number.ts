import * as __core from "./core";
import { $isnumber, $value } from "./core";
import { FoundationNewLineNumberCodeSet, FoundationStricWhiteSpacesNumberCodeSet, FoundationWhiteSpacesNumberCodeSet } from "./string_tables";
import { TSDate } from "./tsdate";
import { $components, $durationcomponents, $durationDescription, TSDurationDescriptionOptions, $durationNumber2StringFormat, TSDateComp, TSDurationComp } from "./tsdatecomp";
import { $unitDefinition, LocaleInfo } from "./tsdefaults";
import { int, Nullable, uint } from "./types";
import { $declareMethods } from "./object";
import { __unit, type TSUnitOptions } from "./unitcore";

/** @deprecated use Math.trunc(a/b) instead */
export function $div(a: number, b: number) : number { return Math.trunc(a/b) ; }

/** @deprecated use Math.trunc(v) instead */
export function $icast(v:number):number { return Math.trunc(v) ; }

// these helpers now live in core.ts
export const $round: typeof __core.$round = __core.$round ;
export const $fpad2: typeof __core.$fpad2 = __core.$fpad2 ;
export const $fpad3: typeof __core.$fpad3 = __core.$fpad3 ;
export const $fpad4: typeof __core.$fpad4 = __core.$fpad4 ;
export const $fpad: typeof __core.$fpad = __core.$fpad ;
const _round = __core.$round ;
const _fpad = __core.$fpad ;
const _toint = __core.$toint ;
const _tounsigned = __core.$tounsigned ;

export type $unitOptions = TSUnitOptions ;


// default unit is m (for meters)
export function $unit(n: Nullable<number>, opts?:Nullable<$unitOptions>) { return __unit(n, opts) ; }

export function $bytes(n: Nullable<number>, decimalPlaces:number = 2, locale?:Nullable<LocaleInfo>) {
    const unit = $value($unitDefinition('byte', locale), { singular:'byte', plural:'bytes', unit:'B'}) ;
    if (unit.unit.length === 0) { unit.unit = 'B' ; }
    return __unit(n, { 
        decimalPlaces:decimalPlaces, 
        unit:unit.unit, 
        unitName:unit.singular,
        pluralUnitName:unit.plural, 
        minimalUnit:0, 
        ignoreZeroDecimals:true,
        ignoreMinimalUnitDecimals:true
    }) ;
}

export function $meters(n: Nullable<number>, decimalPlaces:number = 2) {
    return __unit(n, { decimalPlaces:decimalPlaces})
}

const FoundationHexaChars = '0123456789ABCDEF' ;
const FoundationHexaLowerChars = '0123456789abcdef' ;

// byte -> 2 hex chars, precomputed once for both cases
const FoundationHexaBytesUpper:string[] = new Array(256) ;
const FoundationHexaBytesLower:string[] = new Array(256) ;
for (let i = 0 ; i < 256 ; i++) {
    FoundationHexaBytesUpper[i] = FoundationHexaChars[i >> 4]      + FoundationHexaChars[i & 0xF] ;
    FoundationHexaBytesLower[i] = FoundationHexaLowerChars[i >> 4] + FoundationHexaLowerChars[i & 0xF] ;
}

declare global {
    export interface Number {
        bytes:              (this:number, decimalPlaces?:number, locale?:Nullable<LocaleInfo>) => string ;
        dateComponents:     (this:number) => TSDateComp ;
        durationComponents: (this:number) => TSDurationComp ;
        fpad:               (this:number, pad:number, failedChar?:string) => string ;
        fpad2:              (this:number, failedChar?:string) => string ;
        fpad3:              (this:number, failedChar?:string) => string ;
        fpad4:              (this:number, failedChar?:string) => string ;
        hexaValue:          (this:number) => number ; // returns -1 is the number representing an unicode character is not an hexadecimal one

        /** @deprecated use Math.trunc instead */
        icast:              (this:number) => number ;

        isNewLine:          (this:number) => boolean ;
        isWhiteSpace:       (this:number) => boolean ;
        isStrictWhiteSpace: (this:number) => boolean ;
        meters:             (this:number, decimalPlaces?:number) => string ;
        round:              (this:number, decimalPlaces?:number) => number ;
        singular:           (this:number) => boolean ;
        toDate:             (this:number) => Date|null ;
        toDurationString:   (this:number, format?:Nullable<string>) => string ;
        toDurationDescription: (this:number, opts?:Nullable<TSDurationDescriptionOptions>) => string ;
        toHex1:             (this:number, toLowerCase?:Nullable<boolean>) => string ;
        toHex2:             (this:number, toLowerCase?:Nullable<boolean>) => string ;
        toHex4:             (this:number, toLowerCase?:Nullable<boolean>) => string ;
        toHex8:             (this:number, toLowerCase?:Nullable<boolean>) => string ;
        toInt:              (this:number, defaultValue?:int) => int ;
        toTSDate:           (this:number) => TSDate|null ;
        toUnsigned:         (this:number, defaultValue?:uint) => uint ;
        unit:               (this:number, opts?:Nullable<TSUnitOptions>) => string ;
    }
}

$declareMethods(Number, {
    bytes(this:number, decimalPlaces?:number, locale?:Nullable<LocaleInfo>):string { 
        return $bytes(this, decimalPlaces, locale) ; 
    },
    dateComponents(this:number) { return $components(this) ; },
    durationComponents(this:number) { return $durationcomponents(this) ; },
    fpad(this:number, pad:number, failedChar?:string) { return _fpad(this, pad, failedChar) ; },
    fpad2(this:number, failedChar?:string) { return _fpad(this, 2, failedChar) ; },
    fpad3(this:number, failedChar?:string) { return _fpad(this, 3, failedChar) ; },
    fpad4(this:number, failedChar?:string) { return _fpad(this, 4, failedChar) ; },
    hexaValue(this:number):number {
        if (this >= 48 && this < 58)  { return this - 48 ; }
        if (this >= 65 && this < 71)  { return this - 55 ; }
        if (this >= 97 && this < 103) { return this - 87 ; }
        return -1 ;
    },
    icast(this:number):number { return Math.trunc(this) ; },
    isNewLine(this:number):boolean { return FoundationNewLineNumberCodeSet.has(this) ; },
    isWhiteSpace(this:number):boolean { return FoundationWhiteSpacesNumberCodeSet.has(this) ; },
    isStrictWhiteSpace(this:number):boolean { return FoundationStricWhiteSpacesNumberCodeSet.has(this) ; },
    meters(this:number, decimalPlaces?:number):string { return $meters(this, decimalPlaces) ; },
    round(this:number, decimalPlaces?:number):number { return _round(this, decimalPlaces) ; },
    singular(this:number):boolean { return this === 1 ; },
    toDate(this:number):Date|null { return $isnumber(this) ? new Date(this) : null ; },
    toDurationString(this:number, format?:Nullable<string>) { return $durationNumber2StringFormat(this, format) ; },
    toDurationDescription(this:number, opts?:Nullable<TSDurationDescriptionOptions>) { return $durationDescription(this, opts) ; },
// toHexN() : the receiver is coerced to uint32 with `>>> 0` (fast, and gives the
// two's-complement representation for negatives) instead of the full $tounsigned() check
    toHex1(this:number, toLowerCase?:Nullable<boolean>):string {
        return (toLowerCase ? FoundationHexaLowerChars : FoundationHexaChars)[(this >>> 0) & 0x0F] ;
    },
    toHex2(this:number, toLowerCase?:Nullable<boolean>):string {
        return (toLowerCase ? FoundationHexaBytesLower : FoundationHexaBytesUpper)[(this >>> 0) & 0xFF] ;
    },
    toHex4(this:number, toLowerCase?:Nullable<boolean>):string {
        const n = this >>> 0 ;
        const t = toLowerCase ? FoundationHexaBytesLower : FoundationHexaBytesUpper ;
        return t[(n >>> 8) & 0xFF] + t[n & 0xFF] ;
    },
    toHex8(this:number, toLowerCase?:Nullable<boolean>):string {
        const n = this >>> 0 ;
        const t = toLowerCase ? FoundationHexaBytesLower : FoundationHexaBytesUpper ;
        return t[(n >>> 24) & 0xFF] + t[(n >>> 16) & 0xFF] + t[(n >>> 8) & 0xFF] + t[n & 0xFF] ;
    },
    toInt(this:number, defaultValue?:int):int { return _toint(this, defaultValue) ; },
    toTSDate(this:number):TSDate|null { return TSDate.fromTimeStamp(this) ; },
    toUnsigned(this:number, defaultValue?:uint):uint { return _tounsigned(this, defaultValue) ; },
    unit(this:number, opts?:Nullable<$unitOptions>):string { return __unit(this, opts) ; },
}) ;

