import { int, Nullable, uint } from "./types";

// core imports
import * as __numbercore from "./numbercore";
import { $isnumber, $value } from "./core";
import { __hex1, __hex2, __hex4, __hex8, __hexaValue, __isNewLine, __isStrictWhiteSpace, __isWhiteSpace } from "./string_tables";
import { $declareMethods } from "./object";
import { __unit, type TSUnitOptions } from "./unitcore";

// other foundation imports
import { TSDate } from "./tsdate";
import { $components, $durationcomponents, $durationDescription, TSDurationDescriptionOptions, $durationNumber2StringFormat, TSDateComp, TSDurationComp } from "./tsdatecomp";
import { $unitDefinition, LocaleInfo } from "./tsdefaults";

/** @deprecated use Math.trunc(a/b) instead */
export function $div(a: number, b: number) : number { return Math.trunc(a/b) ; }

/** @deprecated use Math.trunc(v) instead */
export function $icast(v:number):number { return Math.trunc(v) ; }

// these helpers now live in numbercore.ts
export const $round: typeof __numbercore.$round = __numbercore.$round ;
export const $fpad2: typeof __numbercore.$fpad2 = __numbercore.$fpad2 ;
export const $fpad3: typeof __numbercore.$fpad3 = __numbercore.$fpad3 ;
export const $fpad4: typeof __numbercore.$fpad4 = __numbercore.$fpad4 ;
export const $fpad: typeof __numbercore.$fpad = __numbercore.$fpad ;
const _round = __numbercore.$round ;
const _fpad = __numbercore.$fpad ;
const _toint = __numbercore.$toint ;
const _tounsigned = __numbercore.$tounsigned ;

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
    hexaValue(this:number):number { return __hexaValue(this) ; },
    icast(this:number):number { return Math.trunc(this) ; },
    isNewLine(this:number):boolean { return __isNewLine(this) ; },
    isWhiteSpace(this:number):boolean { return __isWhiteSpace(this) ; },
    isStrictWhiteSpace(this:number):boolean { return __isStrictWhiteSpace(this) ; },
    meters(this:number, decimalPlaces?:number):string { return $meters(this, decimalPlaces) ; },
    round(this:number, decimalPlaces?:number):number { return _round(this, decimalPlaces) ; },
    singular(this:number):boolean { return this === 1 ; },
    toDate(this:number):Date|null { return $isnumber(this) ? new Date(this) : null ; },
    toDurationString(this:number, format?:Nullable<string>) { return $durationNumber2StringFormat(this, format) ; },
    toDurationDescription(this:number, opts?:Nullable<TSDurationDescriptionOptions>) { return $durationDescription(this, opts) ; },
// toHexN() : the receiver is coerced to uint32 with `>>> 0` (see __hexN() in string_tables.ts)
    toHex1(this:number, toLowerCase?:Nullable<boolean>):string { return __hex1(this, toLowerCase) ; },
    toHex2(this:number, toLowerCase?:Nullable<boolean>):string { return __hex2(this, toLowerCase) ; },
    toHex4(this:number, toLowerCase?:Nullable<boolean>):string { return __hex4(this, toLowerCase) ; },
    toHex8(this:number, toLowerCase?:Nullable<boolean>):string { return __hex8(this, toLowerCase) ; },
    toInt(this:number, defaultValue?:int):int { return _toint(this, defaultValue) ; },
    toTSDate(this:number):TSDate|null { return TSDate.fromTimeStamp(this) ; },
    toUnsigned(this:number, defaultValue?:uint):uint { return _tounsigned(this, defaultValue) ; },
    unit(this:number, opts?:Nullable<$unitOptions>):string { return __unit(this, opts) ; },
}) ;

