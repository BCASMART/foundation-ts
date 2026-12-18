/************************************************************************************
 * CORE OF THE .env TEXT FORMAT : INTERPRETATION OF A TEXT WITHOUT ANY TYPED PARSER
 * Leaf module
 ************************************************************************************/
import { Nullable, StringDictionary, TSDictionary, uint, unichar } from "./types";

// core imports
import { $defined, $issafekey, $ok, $strlen } from "./core";
import { $lines, $rtrim, $string } from "./stringcore";
import { $unsigned } from "./numbercore";
import { __hex4, __hexaValue, __isStrictWhiteSpace } from "./string_tables";

// other foundation type imports
import type { DefaultsConfigurationOptions } from "./tsdefaults";

export interface TSEnvOptions extends DefaultsConfigurationOptions  {
    merge?:StringDictionary | null ;     // environment to be merged with interpreted variables.
                                         // if merge is process.env, new values are overwriting process.env
    reference?:StringDictionary | null ; // reference can be process.env
} ;

/** @internal */
export type __EnvTypedInterpretation = (unary:TSDictionary, debug:boolean) => TSDictionary|null ;

/** @internal — receives the debug messages (written in the $logterm() format) */
export type __EnvLogger = (message:string) => void ;

function _noLog(_message:string):void { /* the debug messages are ignored without a logger */ }

/**
 * @internal
 * Interprets the text of a .env source (merging the variables in opts.merge if any). When typed is given, the
 * interpreted variables are also passed to it and its result is merged in the returned dictionary.
 * On any failure, the merged dictionary is restored and null is returned. The debug messages (opts.debug)
 * are given to log, if any.
 */
export function __parsenv(text:Nullable<string>, opts:TSEnvOptions, typed:Nullable<__EnvTypedInterpretation>, log?:Nullable<__EnvLogger>):TSDictionary|null {
    const ret:TSDictionary = $ok(opts?.merge) ? opts!.merge! : {} ;
    const backup = $ok(opts?.merge) ? new EnvMergeBackup(ret) : undefined ;
    const unary:Nullable<TSDictionary> = $ok(typed) ? {} : undefined ;
    const ctx = _envParsingContext(opts, log) ;
    if (!$ok(text)) { 
        if (ctx.debug) { ctx.log("&R&w $env(): called with a null or undefined source  &0") ; }
        return ret ;
    }
    const lines = $lines(text) ;
    if (!_interpretEnvLines(lines, ret, unary, backup, ctx)) { backup?.restore() ; return null ; } // restore the merged dictionary
    if (!$ok(typed)) { return ret ; }

    const parsedUnary = typed!(unary!, ctx.debug) ;
    if ($ok(parsedUnary)) { return {...ret, ...parsedUnary!} ; }
    backup?.restore() ; // restore our previous environment before merging
    return null ;
}

interface EnvParsingContext {
    reference:TSDictionary ;
    underscoreMax:uint ;
    variableMax:uint ;
    debug:boolean ;
    log:__EnvLogger ;
}

function _envParsingContext(opts:TSEnvOptions, log:Nullable<__EnvLogger>):EnvParsingContext {
    const variableMax = Math.min(Math.max(1, $unsigned(opts?.variableMax, 64 as uint)), 256) as uint ;
    return {
        reference:$ok(opts?.reference) ? opts!.reference! : {},
        underscoreMax:Math.min(Math.max(1, $unsigned(opts?.underscoreMax, 2 as uint)), 8, variableMax) as uint,
        variableMax:variableMax,
        debug:!!opts?.debug,
        log:$ok(log) ? log : _noLog
    } ;
}

// keeps track of the modifications made to a merged environment in order to restore it
class EnvMergeBackup {
    private readonly previous:Array<{k:string, p:any}> = [] ;
    private readonly toBeDeleted:string[] = [] ;
    public constructor(private readonly env:TSDictionary) {}

    public save(key:string) {
        if ($defined(this.env[key])) { this.previous.push({k:key, p: this.env[key]}); }
        else { this.toBeDeleted.push(key) ; }    
    }

    public restore() {
        this.toBeDeleted.forEach(k => delete this.env[k]) ;
        this.previous.forEach(def => this.env[def.k] = def.p) ;
    }
}

// returns false if one line is not valid
function _interpretEnvLines(lines:string[], ret:TSDictionary, unary:Nullable<TSDictionary>, backup:Nullable<EnvMergeBackup>, ctx:EnvParsingContext):boolean {
    for (let i = 0, n = lines.length ; i < n ; i++) {
        const [key, value] = _interpretEnvLine(ret, $rtrim(lines[i]), i + 1, ctx) ;
        if (key === 'void') { continue ; }
        if (!key.length) { return false ; }
        if (!$issafekey(key)) { continue ; } // '__proto__', 'constructor' and 'prototype' are ignored
        backup?.save(key) ;
        ret[key] = value ;
        if ($ok(unary)) { unary![key] = value ; }
    }
    return true ;
}

function _interpretEnvLine(env:TSDictionary, line:string, index:number, ctx:EnvParsingContext):[string, string] {
    return new EnvLineParser(env, line, index, ctx).parse() ;
}

const _ENV_DOUBLE_QUOTE = 0x22 as unichar ;
const _ENV_DOLLAR       = 0x24 as unichar ;
const _ENV_QUOTE        = 0x27 as unichar ;
const _ENV_ZERO         = 0x30 as unichar ;
const _ENV_NINE         = 0x39 as unichar ;
const _ENV_EQ           = 0x3D as unichar ;
const _ENV_A            = 0x41 as unichar ;
const _ENV_Z            = 0x5A as unichar ;
const _ENV_BACKSLASH    = 0x5C as unichar ;
const _ENV_UNDERSCORE   = 0x5F as unichar ;
const _ENV_LOWER_U      = 0x75 as unichar ;
const _ENV_LCB          = 0x7B as unichar ;
const _ENV_RCB          = 0x7D as unichar ;

// backslashed characters in values (\u is treated apart, all other characters stand for themselves)
const _envEscapedChars:{[c:number]:string} = { 0x62:'\b', 0x66:'\f', 0x6E:'\n', 0x72:'\r', 0x74:'\t' } ;

enum EnvValueState {
    Text = "TEXT",
    Substitution = "SUBS",
    SubstitutionLetter = "SUBL",
    SubstitutionVar = "SUBV",
    Backslash = "BACK",
    Unicode = "HEXA",
    Stop = "STOP"
} ;

function _envUpper(c:number):unichar { return (c & 0x00df) as unichar ; }
function _envIsLetter(c:number) { c = _envUpper(c) ; return c >= _ENV_A && c <= _ENV_Z ; }
function _envIsVarChar(c:number) { return c === _ENV_UNDERSCORE || _envIsLetter(c) || (c >= _ENV_ZERO && c <= _ENV_NINE) ; }
function _envIsSpace(c:number) { return __isStrictWhiteSpace(c) ; }

// parses one line of a .env file. All the parsing methods return false on error
class EnvLineParser {
    private readonly len:number ;
    private p = 0 ;                                 // current position in line
    private vl = 0 ;                                // current variable length
    private last:unichar|undefined = undefined ;    // the quote surrounding the value if any
    private state = EnvValueState.Text ;           // value automat state
    private p0 = 0 ;                                // start of the current text part of the value
    private v = '' ;                                // the value
    private uc = 0 ;                                // \u unicode char
    private us = 0 ;                                // \u unicode char digits

    public constructor(
        private readonly env:TSDictionary,
        private readonly line:string,
        private readonly index:number,
        private readonly ctx:EnvParsingContext
    ) { this.len = line.length ; }

    // returns ['void', ''] for empty or commentary lines and ['', ''] on error
    public parse():[string, string] {
        this._skipSpaces() ; // space at start of line
        if (this._atEndOrComment()) { return ['void', ''] ; } // empty line or line with only commentaries
        if (!this._parseExport()) { return ['', ''] ; }
        const keyStart = this.p ;
        if (!this._parseKey()) { return ['', ''] ; }
        const afterKey = this.p ;
        if (!this._parseEqualSign()) { return ['', ''] ; }
        if (this.p === this.len) { return [this.line.slice(keyStart, afterKey), ''] ; }
        if (!this._parseValue() || !this._parseLineEnd()) { return ['', ''] ; }
        return [this.line.slice(keyStart, afterKey), this.v] ;
    }

    private _code(pos:number):number { return this.line.charCodeAt(pos) ; } // NOSONAR: the parser moves one UTF-16 code unit at a time (a code point would duplicate the low surrogate of an escaped astral character)

    // returns the number of skipped spaces
    private _skipSpaces():number {
        const start = this.p ;
        while (this.p < this.len && _envIsSpace(this._code(this.p))) { this.p ++ ; }
        return this.p - start ;
    }

    private _atEndOrComment():boolean { return this.p === this.len || this.line.charAt(this.p) === '#' ; }

    private _parseExport():boolean {
        if (this.line.slice(this.p, this.p+6) !== "export") { return true ; }
        this.p += 6 ; 
        const ws = this._skipSpaces() ; // space after export
        if (this._atEndOrComment()) {
            if (this.ctx.debug) { this.ctx.log(`&R&w $env(): line #${this.index} only contains 'export' keyword  &0`) ; }
            return false ;
        }
        if (!ws) {
            if (this.ctx.debug) { this.ctx.log(`&R&w $env(): line #${this.index} 'export' keyword must be followed at least one space character  &0`) ; }
            return false ;
        }
        return true ;
    }

    private _parseKey():boolean {
        while (this.p < this.len && this._code(this.p) === _ENV_UNDERSCORE) {
            this.vl++ ; if (this.vl > this.ctx.underscoreMax) { return this._underscoreOverload(this.p, "var") ; }
            this.p++ ;
        }
        if (this.p === this.len) { return this._incompleteLine("underscore var only") ; }
        
        if (!_envIsLetter(this._code(this.p))) { return this._badchar(this.p, "var start") ; }
        this.vl++ ; if (this.vl > this.ctx.variableMax) { return this._variableOverload(this.p, "var #1") ; }
        this.p ++ ; if (this.p === this.len) { return this._incompleteLine("NO = sign #1") ; }
        
        while (this.p < this.len && _envIsVarChar(this._code(this.p))) {
            this.vl++ ; if (this.vl > this.ctx.variableMax) { return this._variableOverload(this.p, "var #2") ; }
            this.p ++ ; 
        }
        return true ;
    }

    private _parseEqualSign():boolean {
        this._skipSpaces() ; // space before =
        if (this.p === this.len) { return this._incompleteLine("NO = sign #2") ; }
        if (this._code(this.p) !== _ENV_EQ) { return this._badchar(this.p, "NO =") ; }
        this.p++ ;
        this._skipSpaces() ; // space after =
        return true ;
    }

    private _parseValue():boolean {
        const c0 = this._code(this.p) ;
        if (c0 === _ENV_DOUBLE_QUOTE || c0 === _ENV_QUOTE) { 
            this.last = c0 as unichar ; 
            this.p ++ ; if (this.p === this.len) { return this._incompleteLine("value never started") ; }
        }
        this.p0 = this.p ;
        while (this.p < this.len && this.state !== EnvValueState.Stop) {
            if (!this._parseValueChar(this._code(this.p))) { return false ; }
            this.p++ ; 
        }
        if (this.state === EnvValueState.Text) {
            if ($ok(this.last)) { return this._incompleteLine(`NO string value end (${this.last})`) ; } // when decoding '' or "" values, we need to be in stop state at the end
            this.v += this.line.slice(this.p0, this.p) ; 
            return true ;
        }
        return this.state === EnvValueState.Stop || this._incompleteLine(`BAD state ${this.state}`) ;
    }

    // after the value, we only accept spaces and commentaries
    private _parseLineEnd():boolean {
        this._skipSpaces() ;
        if (this.p < this.len && this.line.charAt(this.p) !== '#') { return this._badchar(this.p, '#') ; }
        return true ;
    }

    private _parseValueChar(c:number):boolean {
        switch (this.state) {
            case EnvValueState.Text:               return this._textChar(c) ;
            case EnvValueState.Backslash:          return this._backslashedChar(c) ;
            case EnvValueState.Unicode:            return this._unicodeChar(c) ;
            case EnvValueState.Substitution:       return this._substitutionStartChar(c) ;
            case EnvValueState.SubstitutionLetter: return this._substitutionLetterChar(c) ;
            case EnvValueState.SubstitutionVar:    return this._substitutionVarChar(c) ;
            default:                                return true ;
        }
    }

    private _textChar(c:number):boolean {
        if ($ok(this.last) && c === this.last) { this._endTextPart(EnvValueState.Stop) ; }
        else if (c === _ENV_BACKSLASH) { this._endTextPart(EnvValueState.Backslash) ; }
        else if (c === _ENV_DOLLAR && this.last !== _ENV_QUOTE) { this._endTextPart(EnvValueState.Substitution) ; }
        return true ;
    }

    private _endTextPart(newState:EnvValueState) {
        this.v += this.line.slice(this.p0, this.p) ;
        this.state = newState ;
    }

    private _backslashedChar(c:number):boolean {
        this.state = EnvValueState.Text ;
        this.p0 = this.p + 1 ;
        if (c === _ENV_LOWER_U) { this.uc = 0 ; this.us = 0 ; this.state = EnvValueState.Unicode ; }
        else { this.v += _envEscapedChars[c] ?? String.fromCodePoint(c) ; }
        return true ;
    }

    private _unicodeChar(c:number):boolean {
        const hexa = __hexaValue(c) ;
        if (hexa < 0) { return this._badchar(this.p, String.raw`\u[${this.us}]`) ; }
        this.uc = (this.uc << 4) | hexa ;
        this.us ++ ;
        if (this.us === 4) {
            this.v += String.fromCodePoint(this.uc) ;
            this.state = EnvValueState.Text ;
            this.p0 = this.p + 1 ;
        }
        return true ;
    }

    private _substitutionStartChar(c:number):boolean {
        if (c !== _ENV_LCB) { return this._badchar(this.p, '{') ; }
        this.p0 = this.p + 1 ;
        this.vl = 0 ;
        this.state = EnvValueState.SubstitutionLetter ;
        return true ;
    }

    private _substitutionLetterChar(c:number):boolean {
        // a substitution name follows the same rules as a key name (see _parseKey())
        if (c === _ENV_UNDERSCORE) {
            this.vl++ ; if (this.vl > this.ctx.underscoreMax) { return this._underscoreOverload(this.p, "substitution") ; }
        }
        else if (_envIsLetter(c)) { 
            this.state = EnvValueState.SubstitutionVar ; 
            this.vl++ ; if (this.vl > this.ctx.variableMax) { return this._variableOverload(this.p, "substitution #1") ;}
        }
        else { return this._badchar(this.p, "substitution '_'") ; }
        return true ;
    }

    private _substitutionVarChar(c:number):boolean {
        if (c === _ENV_RCB) { this._substitute() ; }
        else if (!_envIsVarChar(c)) { return this._badchar(this.p, '}') ; }
        this.vl++ ; if (this.vl > this.ctx.variableMax) { return this._variableOverload(this.p, "substitution #2") ; }
        return true ;
    }

    private _substitute() {
        const variable = this.line.slice(this.p0, this.p) ;
        let variableValue:any = this.env[variable] ;
        if (!$ok(variableValue)) { variableValue = this.ctx.reference[variable] ; }
        variableValue = $string(variableValue) ;
        if ($strlen(variableValue) > 0) { this.v += variableValue! ; }
        this.state = EnvValueState.Text ;
        this.p0 = this.p + 1 ;
    }

    // ---------- errors (all these methods return false)
    private _tag(tag:string):string { return tag.length?' ['+tag+']':'' ; }

    private _badchar(pos:number, tag:string = ''):false {
        const c = this._code(pos) ;
        if (this.ctx.debug) { this.ctx.log(String.raw`&R&w $env(): found wrong character '${String.fromCodePoint(c)}' (\U${__hex4(c)}) at position ${pos+1} and line #${this.index}${this._tag(tag)}  &0`) ; }
        return false ;
    }

    private _underscoreOverload(pos:number, tag:string = ''):false {
        if (this.ctx.debug) { this.ctx.log(`&R&w $env(): found more than ${this.ctx.underscoreMax} '_' character in variable or substitution at position ${pos+1} and line #${this.index}${this._tag(tag)}  &0`) ; }
        return false ;
    }

    private _variableOverload(pos:number, tag:string = ''):false {
        if (this.ctx.debug) { this.ctx.log(`&R&w $env(): found variable or subsitution variable longer than than ${this.ctx.variableMax} at position ${pos+1} and line #${this.index}${this._tag(tag)}  &0`) ; }
        return false ;
    }

    private _incompleteLine(tag:string=''):false {
        if (this.ctx.debug) { this.ctx.log(`&R&w $env(): line #${this.index} is incomplete${this._tag(tag)}  &0\n&o"&y${this.line}&o"&0`) ; }
        return false ;
    }
}
