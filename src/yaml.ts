import { Nullable } from "./types" ;

// core imports
import { $isint } from "./core" ;
import { TSError } from "./tserrors" ;

/**
 * A small YAML 1.2 serializer (block style) for the JSON data model.
 *
 * What is serialized follows exactly the JSON.stringify() rules: toJSON() is honoured
 * (Date -> ISO string...), Number/String/Boolean wrappers are unwrapped, undefined,
 * functions and symbols are skipped in objects and become null in arrays, NaN and
 * ±Infinity become null. A bigint (without toJSON()) throws a TSError (JSON.stringify()
 * throws a TypeError) and so does a cyclic structure. At top level, undefined, a function
 * or a symbol gives a null document (JSON.stringify() returns undefined).
 *
 * Strings are written plain only when no YAML 1.2 nor YAML 1.1 reader can take them
 * for something else (conservative rules, see _yamlPlain()), as literal block scalars
 * (|, |- or |+) when they are multi-line and a block scalar can carry them, and
 * double-quoted with JSON escapes otherwise. Keys follow the same rules (no block
 * scalar) and keys longer than 1000 characters are written as explicit keys (? key).
 */
export interface TSYAMLOptions {
    indent?:number|null ;   // integer from 1 to 8, default 2
}

export function $yaml(value:any, opts?:Nullable<TSYAMLOptions>):string {
    const indent = opts?.indent ?? 2 ;
    if (!$isint(indent, 1, 8)) {
        TSError.throw(`$yaml(): indent should be an integer from 1 to 8`, { indent:indent }) ;
    }
    const ctx:YAMLContext = { indent:indent, offset:Math.max(indent, 2), stack:new Set() } ;
    const node = _yamlNode(value, '', ctx) ?? _YAML_NULL ;
    const lines:string[] = node.head === null ? node.body : [node.head] ;
    if (node.head !== null) { _yamlAppend(lines, node.body, indent) ; }
    return lines.join('\n') + '\n' ;
}

// ============ private functions ===============

interface YAMLContext {
    indent:number ;         // indentation of nested mappings and sequences
    offset:number ;         // offset of the items of a sequence from their dash
    stack:Set<any> ;        // the objects and arrays being serialized, for cycle detection
}

// head is the text written after 'key:' or '-' (a scalar or a block scalar header) and
// body the following lines, relative to column 0. A mapping or a sequence has a null head.
interface YAMLNode {
    head:string|null ;
    body:string[] ;
}

const _YAML_NULL:YAMLNode = { head:'null', body:[] } ;
const _YAML_CHOMPING = ['|-', '|', '|+'] ;    // strip, clip, keep for 0, 1, more trailing new lines
const _YAML_KEY_MAX = 1000 ;    // YAML limits implicit keys to 1024 characters
const _YAML_INDICATOR_START = /^[-?:,[\]{}#&*!|>'"%@`\s]/ ;
const _YAML_NUMBER_LIKE = /^[-+]?\.?\d|^[-+]?\.(?:inf|nan|[\d._e+-]*)$/i ;   // '.' or '.e+1' are YAML 1.1 floats
const _YAML_RESERVED = /^(?:null|~|true|false|yes|no|on|off|y|n|<<|=)$/i ;

function _yamlAppend(target:string[], lines:string[], n:number):void {
    const pad = ' '.repeat(n) ;
    for (const l of lines) { target.push(l.length ? pad + l : l) ; }
}

// the JSON.stringify() SerializeJSONProperty steps
function _yamlJSONValue(value:any, key:string):any {
    if ((typeof value === 'object' && value !== null) || typeof value === 'bigint') {
        const f = value.toJSON ;
        if (typeof f === 'function') { value = f.call(value, key) ; }
    }
    return typeof value === 'object' && value !== null ? _yamlUnwrapped(value) : value ;
}

// the Number, String, Boolean and BigInt objects give their primitive value, like in JSON.stringify(). The
// tag is only a cheap filter: valueOf() of the matching prototype checks the real type (whatever the realm)
const _YAML_WRAPPERS:{[tag:string]:(v:any) => any} = {
    '[object Number]':  v => Number.prototype.valueOf.call(v),
    '[object String]':  v => String.prototype.valueOf.call(v),
    '[object Boolean]': v => Boolean.prototype.valueOf.call(v),
    '[object BigInt]':  v => BigInt.prototype.valueOf.call(v),
} ;
function _yamlUnwrapped(value:object):any {
    const unwrap = _YAML_WRAPPERS[Object.prototype.toString.call(value)] ;
    if (!unwrap) { return value ; }
    try { return unwrap(value) ; }
    catch { return value ; } // a Symbol.toStringTag lure: an ordinary object
}

function _yamlNode(value:any, key:string, ctx:YAMLContext):YAMLNode|undefined {
    value = _yamlJSONValue(value, key) ;
    switch (typeof value) {
        case 'string':  return _yamlString(value) ;
        case 'number':  return { head:Number.isFinite(value) ? String(value) : 'null', body:[] } ;
        case 'boolean': return { head:String(value), body:[] } ;
        case 'bigint':  return TSError.throw(`$yaml(): bigint values cannot be serialized`, { key:key }) ;
        case 'object':  return value === null ? _YAML_NULL : _yamlCollection(value, ctx) ;
        default:        return undefined ;
    }
}

function _yamlCollection(value:object, ctx:YAMLContext):YAMLNode {
    if (ctx.stack.has(value)) { TSError.throw(`$yaml(): cyclic structure`) ; }
    ctx.stack.add(value) ;
    try { return Array.isArray(value) ? _yamlSequence(value, ctx) : _yamlMapping(value, ctx) ; }
    finally { ctx.stack.delete(value) ; }
}

function _yamlSequence(value:any[], ctx:YAMLContext):YAMLNode {
    const n = value.length ;
    if (!n) { return { head:'[]', body:[] } ; }
    const body:string[] = [] ;
    for (let i = 0 ; i < n ; i++) {
        const node = _yamlNode(value[i], String(i), ctx) ?? _YAML_NULL ;
        if (node.head === null) {   // a mapping or a sequence starts on the dash line
            body.push('-' + ' '.repeat(ctx.offset - 1) + node.body[0]) ;
            _yamlAppend(body, node.body.slice(1), ctx.offset) ;
        }
        else {
            body.push(`- ${node.head}`) ;
            _yamlAppend(body, node.body, ctx.offset) ;
        }
    }
    return { head:null, body:body } ;
}

function _yamlMapping(value:object, ctx:YAMLContext):YAMLNode {
    const body:string[] = [] ;
    for (const k of Object.keys(value)) {
        const node = _yamlNode((value as any)[k], k, ctx) ;
        if (!node) { continue ; }
        const key = _yamlPlain(k) ? k : _yamlQuoted(k) ;
        let prefix = key + ':' ;
        if (key.length > _YAML_KEY_MAX) { body.push(`? ${key}`) ; prefix = ':' ; }
        body.push(node.head === null ? prefix : `${prefix} ${node.head}`) ;
        _yamlAppend(body, node.body, ctx.indent) ;
    }
    return body.length ? { head:null, body:body } : { head:'{}', body:[] } ;
}

function _yamlString(s:string):YAMLNode {
    if (_yamlPlain(s)) { return { head:s, body:[] } ; }
    if (!_yamlLiteral(s)) { return { head:_yamlQuoted(s), body:[] } ; }
    let trailing = 0 ;
    while (s.codePointAt(s.length - 1 - trailing) === 0x0a) { trailing++ ; }
    const header = _YAML_CHOMPING[Math.min(trailing, 2)] ;
    const content = trailing ? s.slice(0, -1) : s ;
    return { head:header, body:content.split('\n') } ;
}

// conservative: a plain scalar must not be read as null, a boolean, a number or a date
// by any YAML 1.2 (core schema) or YAML 1.1 reader, nor need any escape
function _yamlPlain(s:string):boolean {
    return s.length > 0 && !_yamlUnsafe(s, false) && !_YAML_INDICATOR_START.test(s) && !_YAML_NUMBER_LIKE.test(s)
        && !_YAML_RESERVED.test(s) && !s.startsWith('...') && !s.endsWith(' ') && !s.endsWith(':')
        && !s.includes(': ') && !s.includes(' #') ;
}

// a literal block scalar carries printable characters only, and its first
// non empty line cannot start with a space (we never write indentation indicators)
function _yamlLiteral(s:string):boolean {
    if (!s.includes('\n') || _yamlUnsafe(s, true)) { return false ; }
    let i = 0 ;
    while (s.codePointAt(i) === 0x0a) { i++ ; }
    return i < s.length && s.codePointAt(i) !== 0x20 ;
}

function _yamlUnsafeCode(c:number):boolean {
    return c < 0x20 || (c >= 0x7f && c <= 0xa0) || c === 0x2028 || c === 0x2029 || c === 0xfeff || c >= 0xfffe ;
}

// control characters, tabs, C1 characters, NBSP, line and paragraph separators,
// BOM, non-characters and lone surrogates need escapes
function _yamlUnsafe(s:string, allowNewLines:boolean):boolean {
    const n = s.length ;
    for (let i = 0 ; i < n ; i++) {
        const c = s.codePointAt(i)! ;
        if (c > 0xffff) { i++ ; } // a surrogate pair (a lone surrogate gives its own code)
        else if ((c >= 0xd800 && c <= 0xdfff) || (_yamlUnsafeCode(c) && !(allowNewLines && c === 0x0a))) { return true ; }
    }
    return false ;
}

// JSON escapes are valid YAML double-quoted escapes. We also escape the
// characters JSON.stringify() leaves as is but which are special in YAML.
function _yamlQuoted(s:string):string {
    return JSON.stringify(s).replace(/[\u007f-\u00a0\u2028\u2029\ufeff\ufffe\uffff]/g, c => String.raw`\u${c.codePointAt(0)!.toString(16).padStart(4, '0')}`) ;
}
