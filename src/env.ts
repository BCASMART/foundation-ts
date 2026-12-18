import { Nullable, StringDictionary, TSDataLike, TSDictionary } from "./types";

// core imports
import { $string } from "./stringcore";
import { $toint } from "./numbercore";
import { $count, $ftrim, $isarray, $isnumber, $isstring, $ok, $strlen, $value, $valueornull, __isURL } from "./core";
import { TSError } from "./tserrors";
import { __parsenv, type __EnvTypedInterpretation, type TSEnvOptions } from "./envcore";

// other foundation imports
import { DefaultsConfigurationOptions } from "./tsdefaults";
import { $exit, $logheader, $logterm } from "./utils";
import { $ascii, $normspaces } from "./strings";
import { TSExtendedLeafNode, TSLeafNode, TSObjectNode, TSParser, TSParserActionContext } from "./tsparser";
import { TSURL } from "./tsurl";
import { $charset } from "./tscharset";


export type { TSEnvOptions } ;
/** @deprecated use TSEnvOptions */
export type $envOptions = TSEnvOptions ;

/**
 * This method does not accepts multiline comments but accepts substitution paterns like ${aVariableName} in
 * any value NOT surrounded by simple quotes ('').
*/
export function $env(source:Nullable<string|TSDataLike>, opts?:Nullable<TSEnvOptions>):StringDictionary|null {
    const o = $value(opts, {}) ;
    return __parsenv(_envText(source, o), o, undefined, $logterm) as StringDictionary|null ;
}

// the text of a .env source: a string as it is, data decoded with opts.encoding
function _envText(source:Nullable<string|TSDataLike>, opts:TSEnvOptions):string|null|undefined {
    return !$ok(source) || $isstring(source) ? source as string|null|undefined : $charset(opts?.encoding).stringFromData(source!) ;
}

export interface TSParsedEnvOptions extends DefaultsConfigurationOptions {
    parser:Nullable<TSDictionary<TSLeafNode>>
    merge?:TSDictionary | null ;
    reference?:TSDictionary | null ;
    acceptsUnparsed?: boolean | null ;
}
/** @deprecated use TSParsedEnvOptions */
export type $parsedEnvOptions = TSParsedEnvOptions ;

/* WARNING: dont pass process.env in merge here, 
            because it's not a real Dictionary 
            and all values will turn as strings
            even parsed onces 
*/
export function $parsedenv(source:Nullable<string|TSDataLike>, opts:TSParsedEnvOptions):TSDictionary|null {
    const tmp = {...opts} ;
    delete tmp['parser'] ;
    delete tmp['acceptsUnparsed'] ;
    return _parsenv('$parsedenv', source, opts.parser, !!opts.acceptsUnparsed, {...tmp}) ;
}

function _parsenv(fn:string, source:Nullable<string|TSDataLike>, parserDefinition:Nullable<TSDictionary<TSLeafNode>>, acceptsUncheckedItems:boolean, opts:TSEnvOptions):TSDictionary|null {
    const parser = $ok(parserDefinition) ? _envParser(fn, parserDefinition!, acceptsUncheckedItems) : undefined ;
    const typed:Nullable<__EnvTypedInterpretation> = $ok(parser) ?
        (unary, debug) => parser!.interpret(unary, { context:TSParserActionContext.env, errors:debug ? [] : undefined }) :
        undefined ;
    return __parsenv(_envText(source, opts), opts, typed, $logterm) ;
}

function _envParser(fn:string, parserDefinition:TSDictionary<TSLeafNode>, acceptsUncheckedItems:boolean):TSParser {
    const parserStructure:TSObjectNode = { _mandatory: true, _acceptsUncheckedItems:acceptsUncheckedItems } ;
    const nameSet = new Set<string>() ;
    let n = 0 ;
    for (let [name, d] of Object.entries(parserDefinition)) {
        name = $ftrim(name) ;
        if (name.length === 0) { TSError.throw(`${fn}(): found empty name definition`, parserDefinition) ; }
        if (_normarg(name) !== name || name.length < 2) { TSError.throw(`${fn}(): found bad name for env var '${name}'`, parserDefinition) ; }
        if (nameSet.has(name)) { TSError.throw(`${fn}(): found duplicate name definition '${name}'`, parserDefinition) ; }
        nameSet.add(name) ;
        const localParser = $isstring(d) || $ok((d as any)._type) ? TSParser.define(d) : undefined ;
        // an unknown type gives an invalid parser, not a null one
        if (!localParser?.isValid) { TSError.throw(`${fn}(): bad parser definition for env var '${name}'`, parserDefinition) ; }
        (parserStructure as any)[name] = d ; 
        n++ ;
    }
    if (n === 0) { TSError.throw(`${fn}(): no definition found in environment parser`, parserDefinition) ; }
    const parser = TSParser.define(parserStructure) ;
    if (!$ok(parser)) { TSError.throw(`${fn}(): impossible to define environment parser structure`, parserDefinition) ; }
    return parser! ;
}

export type TSArgumentDictionary = TSDictionary<TSArgument|TSLeafNode> ;

export interface TSArgument {
    struct:TSLeafNode ;
    noDoubleDash?:boolean | null ;
    defaultValue?:any ;
    short?:string | null ;
    negative?:string | null ;
    negativeShort?:string | null ;
}

export interface TSArgsOptions {
    errors?:string[] | null ;
    arguments?:URL|TSURL|string[] | null ;
    processName?:string | null ;
    exitError?:number | null ;
}
// if an url is specfied, we take the arguments from it
// if there's nothin we try from the process itself
export function $args(definition:TSArgumentDictionary, opts?:Nullable<TSArgsOptions>):[TSDictionary|null, string[]] {
    const isURL = __isURL(opts?.arguments) || opts?.arguments instanceof TSURL ;
    const url:Nullable<TSURL> = isURL ? _argumentsURL(opts!.arguments as URL|TSURL) : undefined ;

    const vargs:any = typeof process !== 'undefined' ? process?.argv : undefined ; // no process in a browser
    const isvargs = !isURL && $isarray(vargs) ;
    const passedargs = $isarray(opts?.arguments) ;

    const ctx:ArgsDefinitionContext = {
        definition:definition,
        prefix:isURL ? '':'-',
        ref:new Map(),
        nameSet:new Set<string>(),
        parserStructure:{ _mandatory: true },
        defaults:[]
    } ;
    
    let n = 0 ;
    for (let [name, d] of Object.entries(definition)) { 
        _defineArgument(ctx, name, d) ; // throws if the argument cannot be defined
        n++ ;
    }
    if (n === 0) { TSError.throw("$args(): no arguments defined", definition) ; }

    const parser = TSParser.define(ctx.parserStructure) ;
    let dict:TSDictionary|null = null ;
    let args:string[] = [] ;

    if (!$ok(parser)) { TSError.throw("$args(): unable to generate parser", { structure:ctx.parserStructure, errors:opts?.errors}) }
    if (isURL) {
        // we parse an url query
        dict = parser!.interpret(_dictionaryFromURLQuery(url!, ctx.ref, opts?.errors), { errors:opts?.errors, context:'url' }) ;
    }
    if (isvargs || passedargs) {
        // we parse a process args array
        [dict, args] = _interpretVarArgs(parser!, passedargs ? opts?.arguments as string[] : process?.argv?.slice(2), ctx.ref, opts?.errors) ;
    }
    if ($isnumber(opts?.exitError) && opts.exitError !== 0) {
        $argCheck($toint(opts.exitError), opts.errors, opts.processName) ;
    }
    if ($ok(dict)) {
        ctx.defaults.forEach(c => { if (!$ok(dict![c.name])) { dict![c.name] = c.value ; }})
    }
    return [dict, args] ;
}

export function $argCheck(exitStatus:number, errors:Nullable<string[]|TSArgsOptions>, processName?:Nullable<string>) {
    const err = _argErrors(errors) ;
    const n = $count(err) ;
    if (n > 0) {
        $logheader(`${$strlen(processName)?processName:'process'} did encounter ${n > 1 ? 'errors' : 'an error'}`, undefined, '&r', '&o') ;
        $logterm(`&y${err!.join('.\n')}.&0\n`) ;
        if (exitStatus !== 0) { $exit(exitStatus) ; }
    }
}

// ====================== private types, interfaces and constants ======================
interface TSArgumentParser {
    name:string ;
    positive?:boolean ; 
}

// ====================== private functions ============================================
interface ArgsDefinitionContext {
    definition:TSArgumentDictionary ;
    prefix:string ;                         // '-' for process arguments, '' for url queries
    ref:Map<string, TSArgumentParser> ;     // all the accepted keys (with their prefix)
    nameSet:Set<string> ;
    parserStructure:TSObjectNode ;
    defaults:Array<{name:string, value:any}> ;
}

interface ArgumentNames {
    short:string ;          // short version of the argument
    nname:string ;          // negative version of the argument
    nshort:string ;         // short negative version of the argument
    doubledash:boolean ;    // argument has a double dash version
}

function _argumentsURL(a:URL|TSURL):Nullable<TSURL> { return a instanceof TSURL ? a : TSURL.from(a) ; }

// throws if the argument cannot be defined
function _defineArgument(ctx:ArgsDefinitionContext, name:string, d:TSArgument|TSLeafNode) {
    name = $ftrim(name) ;
    if (name.length === 0) { TSError.throw('$arg(): found empty name definition', ctx.definition) ; }
    if (_normarg(name) !== name || name.length < 2) { TSError.throw(`$arg(): found bad name for argument '${name}'`, ctx.definition) ; }
    if (ctx.nameSet.has(name)) { TSError.throw(`$args(): argument '${name}' is declared twice`, ctx.definition) ; }
    // NOTE: if one of the argument's keys is already used, we get a bad structure definition error
    const defined = typeof d === 'string' ? _defineSimpleArgument(ctx, name, d) : _defineStructuredArgument(ctx, name, d) ;
    if (!defined) { TSError.throw(`bad structure definition for argument '${name}'`, { name:name, structure:d }) ; }
}

// returns false if the argument cannot be defined
function _defineSimpleArgument(ctx:ArgsDefinitionContext, name:string, d:TSLeafNode):boolean {
    const prefix = ctx.prefix ;
    if (ctx.ref.has(prefix+name) || (prefix.length > 0 && ctx.ref.has(prefix+prefix+name))) { return false ; }
    if (!TSParser.define(d)?.isValid) { return false ; }
    ctx.nameSet.add(name) ;
    (ctx.parserStructure as any)[name] = d ;
    const def:TSArgumentParser = { name:name, positive:d === 'boolean' || d === 'boolean!' ? true : undefined }
    ctx.ref.set(prefix+name, def) ; 
    if (prefix.length) { ctx.ref.set(prefix+prefix+name, def) ; } 
    return true ;
}

// returns false if the argument cannot be defined
function _defineStructuredArgument(ctx:ArgsDefinitionContext, name:string, d:TSArgument|TSLeafNode):boolean {
    const ds = $ok((d as any)._type) ? { struct:d as TSExtendedLeafNode } as TSArgument : d as TSArgument ;
    const short = $string(ds.short) ;
    const isBoolean = $isstring(ds.struct) ? 
                      ds.struct === 'boolean' || ds.struct === 'boolean!' : 
                      (ds.struct as TSExtendedLeafNode)._type === 'boolean' ;
    const names:ArgumentNames = {
        short:short,
        nname:isBoolean ? $string(ds.negative) : '',
        nshort:isBoolean ? $string(ds.negativeShort) : '',
        doubledash:!ds.noDoubleDash && ctx.prefix.length > 0
    } ;
    _checkArgumentNames(name, d, names) ;

    const positiveKeys = _positiveArgumentKeys(ctx.prefix, name, names) ;
    if ([...positiveKeys, ..._negativeArgumentKeys(ctx.prefix, names, true)].some(k => ctx.ref.has(k))) { return false ; }

    const parser = TSParser.define(ds.struct) ;
    if (!parser?.isValid) { return false ; }
    if (isBoolean && parser?.mandatory && names.nname.length === 0 && names.nshort.length === 0) {
        TSError.throw(`$args(): argument '${name}' cannot be mandatory and have no negative version`, { name:name, structure:d })
    }

    (ctx.parserStructure as any)[name] = ds.struct ;
    ctx.nameSet.add(name) ;
    if ($ok(ds.defaultValue)) { ctx.defaults.push({name:name, value:ds.defaultValue}) ; }
    const def:TSArgumentParser = { name:name, positive:isBoolean ? true : undefined } ;
    positiveKeys.forEach(k => ctx.ref.set(k, def)) ;
    const ndef:TSArgumentParser = { name:name, positive:isBoolean ? false : undefined } ;
    _negativeArgumentKeys(ctx.prefix, names, ctx.prefix.length > 0).forEach(k => ctx.ref.set(k, ndef)) ;
    return true ;
}

function _checkArgumentNames(name:string, d:TSArgument|TSLeafNode, names:ArgumentNames) {
    const { short, nname, nshort } = names ;
    if (nname.length === 1 || (nname.length > 1 && (_normarg(nname) !== nname || nname === name))) {
        TSError.throw(`$args(): bad definition for negative name version of argument '${name}'`, { name:name, structure:d })
    }
    if (short.length > 1 || (short.length === 1 && (_normarg(short) !== short || short === nshort))) {
        TSError.throw(`$args(): bad definition for short version of argument '${name}'`, { name:name, definition:d })
    }
    if (nshort.length > 1 || (nshort.length === 1 && (_normarg(nshort) !== nshort || short === nshort))) {
        TSError.throw(`$args(): bad definition for negative short version of argument '${name}'`, { name:name, structure:d })
    }
}

function _positiveArgumentKeys(prefix:string, name:string, names:ArgumentNames):string[] {
    const keys = [prefix+name] ;
    if (names.doubledash) { keys.push(prefix+prefix+name) ; }
    if (names.short.length === 1) { keys.push(prefix+names.short) ; }
    return keys ;
}

function _negativeArgumentKeys(prefix:string, names:ArgumentNames, withShortVersion:boolean):string[] {
    const keys:string[] = [] ;
    if (names.nname.length > 1) {
        keys.push(prefix+names.nname) ;
        if (names.doubledash) { keys.push(prefix+prefix+names.nname) ; }
    }
    if (withShortVersion && names.nshort.length === 1) { keys.push(prefix+names.nshort) ; }
    return keys ;
}

function _interpretVarArgs(parser:TSParser, args:Nullable<string[]>, ref:Map<string, TSArgumentParser>, errors:Nullable<string[]>):[TSDictionary|null, string[]] {
    let [dict, remains] = _argumentsFromVarArgs(args, ref, errors) ;
    if (!$ok(dict)) { return [dict, remains] ; }

    const interpretErrors:string[] = [] ; 
    dict = $valueornull(parser.interpret(dict, { errors:interpretErrors, context:TSParserActionContext.vargs })) as TSDictionary | null ; 
    if (!$ok(dict) && $ok(errors)) {
        interpretErrors.forEach(e => {
            // the root value is named value in the parser error messages (the errors detected by the root
            // object, like a missing mandatory argument, used to be named value and were lost here)
            const m = /^value\.(\S+)\s+(\S.*)$/.exec(e) ; // \s+ and \S are disjoint: no backtracking
            errors?.push($ok(m) ? `Argument '-${m![1]}' ${m![2]}` : e) ;
        }) ;
    }
    return [dict, remains] ;
}

// adds a value to an argument which can be repeated
function _addArgumentValue(dict:TSDictionary, name:string, value:any) {
    const v = dict[name] ;
    if (!$ok(v)) { dict[name] = value ; }
    else if ($isarray(v)) { v.push(value) ; }
    else { dict[name] = [v, value] ; }
}

function _dictionaryFromURLQuery(url:TSURL, ref:Map<string, TSArgumentParser>, errors:Nullable<string[]>):TSDictionary|null {
    let doomed = false ;
    const dict:TSDictionary = {} ;

    for (const [key, value] of url.searchParams) {
        if (key.length === 0 || !$ok(value)) { continue ; }
        const def = ref.get(key) ;
        if (!$ok(def)) { errors?.push(`Unknown argument '${key}'.`) ; doomed = true ; }
        else if ($ok(def!.positive)) { dict[def!.name] = def!.positive ? value :_inversedValue(value) ; }
        else { _addArgumentValue(dict, def!.name, value) ; }
    }

    return doomed ? null : dict ;
}

function _inversedValue(v:string|number|boolean):string|boolean {
    if (typeof v === 'boolean') { return !v }
    if (v === 0 || v === '0') { return true ; }
    if (v === 1 || v === '1') { return false ; }
    v = $string(v) ;
    const s = $ftrim(v).toLowerCase() ;
    if (s === '1' || s === 'true' || s === 'yes' || s === 'y') { return false ; }
    if (s === '0' || s === 'false' || s === 'no' || s === 'n') { return true ; }
    return v as string ;
}

function _argumentsFromVarArgs(args:Nullable<string[]>, ref:Map<string, TSArgumentParser>, errors:Nullable<string[]>):[TSDictionary|null, string[]] {
    const finalArgs:string[] = [] ;
    let doomed = false ;

    // first we verify that all arguments are known
    // and we explode args like -cvf in -c -v -f
    args?.forEach(a => { if (!_explodeArgument(a, ref, finalArgs, errors)) { doomed = true ; } }) ;
    const remains:string[] = [] ;
    if (doomed) { return [null, remains] ; }
    
    let lastArg:string = '' ;
    let lastDef:TSArgumentParser|undefined = undefined ;
    const dict:TSDictionary = {} ;
    finalArgs.forEach( a => {
        if (lastArg.length) {
            if (a.startsWith('-')) { errors?.push(`Found no value for argument '${lastArg}'.`) ; doomed = true ; }
            else { _addArgumentValue(dict, lastDef!.name, a) ; }
            lastArg = '' ; lastDef = undefined ;
        }
        else if (a.startsWith('-')) {
            const def = ref.get(a)! ; // we know we have it
            if ($ok(def.positive)) { dict[def.name] = def.positive! ; }
            else { lastArg = a ; lastDef = def ; }
        }
        else { remains.push(a) ; }
    }) ;
    if (lastArg.length) { errors?.push(`Found no value for argument '${lastArg}'.`) ; doomed = true ; }

    return [doomed ? null:dict, remains] ;
}

// pushes the argument (exploded if needed) in finalArgs. Returns false if the argument is not valid
function _explodeArgument(a:string, ref:Map<string, TSArgumentParser>, finalArgs:string[], errors:Nullable<string[]>):boolean {
    if (!a.startsWith('-')) { finalArgs.push(a) ; return true ; }
    const len = a.length ; 
    if (len === 1) { errors?.push('Solitary dash (-) was found as an argument.') ; return false ; }
    if (a.startsWith('--')) {
        if (len === 2 ){ errors?.push('Solitary double dash (--) was found as an argument.') ; return false ; }
        if (!ref.has(a)) { errors?.push(`Unknown argument '${a}'.`) ; return false ; } 
        finalArgs.push(a) ;
        return true ;
    }
    if (ref.has(a)) { finalArgs.push(a) ; return true ; }
    return _explodeShortArguments(a, ref, finalArgs, errors) ;
}

// explodes args like -cvf in -c -v -f
function _explodeShortArguments(a:string, ref:Map<string, TSArgumentParser>, finalArgs:string[], errors:Nullable<string[]>):boolean {
    const len = a.length ; 
    let valid = true ;
    let fn = 1 ;
    for ( let i = 1 ; i < len ; i++) {
        if (!ref.has('-'+a[i])) { errors?.push(`Unknown argument '-${a[i]}'.`) ; valid = false ; continue ; }
        finalArgs.push('-'+a[i]) ;
        fn ++ ;
    }
    if (fn < len && len > 2) {
        errors?.push(`Unknown argument '${a}'.`) ; valid = false ;
    }
    return valid ;
}

function _normarg(s:Nullable<string>):string { return $ascii($normspaces(s, {strict:true, replacer:''})) ; }

function _argErrors(errors:Nullable<string[]|TSArgsOptions>):Nullable<string[]> {
    if ($isarray(errors)) { return errors as string[] ; }
    return $ok(errors) ? (errors as TSArgsOptions).errors : undefined ;
}
